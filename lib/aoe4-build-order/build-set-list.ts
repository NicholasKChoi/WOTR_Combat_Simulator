// The set list behind GET /build-sets: a summary of every stored set and its members, filtered by name and civ and
// paged by offset, over a short per-store cache of the unfiltered summaries.
import { z } from 'zod';
import type { SimulateError } from './api';
import type { BuildStore, StoredWithEtag } from './build-store';
import { requestIssuesError, storedBuildSetSchema } from './build-sets';
import { CIV_IDS, DEFAULT_CIV, type CivId } from './model';
import { storedNamedBuildSchema } from './named-builds';

/** Sets per list page (Build sets routes). */
export const BUILD_SET_LIST_PAGE_SIZE = 20;
/** The most set ids one list fill summarizes, the first ones listSetIds returns (Build sets routes). */
export const BUILD_SET_LIST_MAX_SCANNED = 500;
/** How long a filled summary list answers every query of its store, in milliseconds (Build sets routes). */
export const BUILD_SET_LIST_CACHE_MS = 60_000;

export const BUILD_SET_LIST_QUERY_MAX_CHARS = 100;
// Sets summarized at once, so a full scan does not open hundreds of store reads together.
const READ_BATCH = 25;

/** Schema of the list query: an optional trimmed name filter, civ and decimal offset cursor; other parameters are ignored (Build sets routes). */
export const buildSetListQuerySchema = z.object(
  {
    q: z
      .string({ error: 'must be a string' })
      .trim()
      .max(BUILD_SET_LIST_QUERY_MAX_CHARS, { error: (found) => `${String(found.input).length} characters, more than ${BUILD_SET_LIST_QUERY_MAX_CHARS}` })
      .optional(),
    civ: z.enum(CIV_IDS, { error: `must be one of ${CIV_IDS.join(', ')}` }).optional(),
    cursor: z.string({ error: 'must be a string' }).regex(/^\d+$/, { error: 'must be decimal digits' }).optional(),
  },
  { error: 'must be an object' },
);

/** A parsed list query (Build sets routes). */
export type BuildSetListQuery = z.infer<typeof buildSetListQuerySchema>;

/** One listed set: never its secret hash, edit secret, revision or game patch (Build sets routes). */
export interface BuildSetSummary {
  id: string;
  name: string;
  // name and civ are null for a member the store no longer holds or cannot read.
  members: { id: string; name: string | null; civ: CivId | null }[];
  civs: CivId[];
  updatedAt: string;
}

/** The 200 body of a set list (Build sets routes). */
export interface BuildSetListResponse {
  sets: BuildSetSummary[];
  nextCursor: string | null;
  truncated: boolean;
}

type ListQueryCheck = { ok: true; query: BuildSetListQuery } | { ok: false; error: SimulateError };

/** Checks a list query into its parsed form, or the 400 body with issues (Build sets routes). */
export function checkBuildSetListQuery(query: unknown): ListQueryCheck {
  const parsed = buildSetListQuerySchema.safeParse(query);
  return parsed.success ? { ok: true, query: parsed.data } : { ok: false, error: requestIssuesError(parsed.error) };
}

// A record whose stored text is not JSON reads as absent; any other failure is a storage error.
async function readParsable(read: Promise<StoredWithEtag | null>, what: string): Promise<StoredWithEtag | null> {
  try {
    return await read;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    console.error(`builds: set list found unreadable ${what}`);
    return null;
  }
}

// The stored-build schema requires a civ, so a build stored with none would fail it; such a build is English.
function withDefaultCiv(value: unknown): unknown {
  if (typeof value !== 'object' || value === null) return value;
  const { buildOrder } = value as { buildOrder?: unknown };
  if (typeof buildOrder !== 'object' || buildOrder === null || 'civ' in buildOrder) return value;
  return { ...value, buildOrder: { ...buildOrder, civ: DEFAULT_CIV } };
}

async function memberSummary(store: BuildStore, id: string): Promise<BuildSetSummary['members'][number]> {
  const found = await readParsable(store.getNamed(id), `named build ${id}`);
  const parsed = found === null ? null : storedNamedBuildSchema.safeParse(withDefaultCiv(found.value));
  if (!parsed?.success) return { id, name: null, civ: null };
  return { id, name: parsed.data.buildOrder.name, civ: parsed.data.buildOrder.civ };
}

async function setSummary(store: BuildStore, id: string): Promise<BuildSetSummary | null> {
  const found = await readParsable(store.getSet(id), `build set ${id}`);
  if (found === null) return null;
  const parsed = storedBuildSetSchema.safeParse(found.value);
  if (!parsed.success) {
    console.error('builds: set list skipped a build set that failed its schema', { id });
    return null;
  }
  const members = await Promise.all(parsed.data.members.map((member) => memberSummary(store, member)));
  return {
    id,
    name: parsed.data.name,
    members,
    civs: CIV_IDS.filter((civ) => members.some((member) => member.civ === civ)),
    updatedAt: parsed.data.updatedAt,
  };
}

const newestFirst = (a: BuildSetSummary, b: BuildSetSummary): number => Date.parse(b.updatedAt) - Date.parse(a.updatedAt) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

interface Filled {
  filledAt: number;
  summaries: BuildSetSummary[];
  truncated: boolean;
}

const filledLists = new WeakMap<BuildStore, Filled>();
// Bumped by every clear. A fill keeps its result only when no clear ran since it began, even one that found no entry.
const clearCounts = new WeakMap<BuildStore, number>();

/** Drops the store's cached summary list, so the next list reads the store; a fill already in flight is not cached (Build sets routes). */
export function clearBuildSetListCache(store: BuildStore): void {
  filledLists.delete(store);
  clearCounts.set(store, (clearCounts.get(store) ?? 0) + 1);
}

async function fill(store: BuildStore, nowMs: number): Promise<Filled> {
  const clearsBefore = clearCounts.get(store) ?? 0;
  const ids = await store.listSetIds();
  const scanned = ids.slice(0, BUILD_SET_LIST_MAX_SCANNED);
  const summaries: BuildSetSummary[] = [];
  for (let start = 0; start < scanned.length; start += READ_BATCH) {
    const batch = await Promise.all(scanned.slice(start, start + READ_BATCH).map((id) => setSummary(store, id)));
    for (const summary of batch) if (summary !== null) summaries.push(summary);
  }
  const filled = { filledAt: nowMs, summaries: summaries.sort(newestFirst), truncated: ids.length > BUILD_SET_LIST_MAX_SCANNED };
  if ((clearCounts.get(store) ?? 0) === clearsBefore) filledLists.set(store, filled);
  return filled;
}

function matches(summary: BuildSetSummary, query: BuildSetListQuery): boolean {
  if (query.civ !== undefined && !summary.civs.includes(query.civ)) return false;
  const text = query.q?.toLowerCase();
  if (!text) return true;
  return summary.name.toLowerCase().includes(text) || summary.members.some((member) => member.name?.toLowerCase().includes(text) === true);
}

/** One page of the stored sets matching the query, `updatedAt` newest first then by id; a storage failure rejects (Build sets routes). */
export async function listBuildSets(store: BuildStore, query: BuildSetListQuery, nowMs: number): Promise<BuildSetListResponse> {
  const cached = filledLists.get(store);
  const { summaries, truncated } = cached !== undefined && nowMs - cached.filledAt < BUILD_SET_LIST_CACHE_MS ? cached : await fill(store, nowMs);
  const kept = summaries.filter((summary) => matches(summary, query));
  const offset = Number(query.cursor ?? '0');
  const next = offset + BUILD_SET_LIST_PAGE_SIZE;
  return { sets: kept.slice(offset, next), nextCursor: next < kept.length ? String(next) : null, truncated };
}
