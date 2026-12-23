// Build sets: a name and 1 to 3 named-build ids, with their own random id, edit secret and revision. The record, its
// bounds, storage key and page path, and the checks a set request must pass. Browser-safe: Web Crypto only, no node: modules.
import { z } from 'zod';
import type { BuildsError, SimulateError } from './api';
import { isPlainObject, issuesError, notAnObjectError } from './api-route';
import type { BuildOrderIssue } from './model';
import {
  NAMED_BUILD_ID_PATTERN,
  newNamedBuildId,
  storedNamedBuildSchema,
  type CreateNamedBuildResponse,
  type RandomBytes,
  type UpdateNamedBuildResponse,
} from './named-builds';
import { SAVED_NAME_MAX_CHARS, storedDataPatchSchema } from './saved-builds';

/** The format version stored in every build set. */
export const BUILD_SET_VERSION = 1;
export const BUILD_SET_MIN_MEMBERS = 1;
export const BUILD_SET_MAX_MEMBERS = 3;
/** The largest allowed set request, in UTF-8 bytes of its JSON; a larger one is a 413 (Build sets routes). */
export const BUILD_SET_MAX_BYTES = 4_096;
/** The form of a build-set id: 22 base64url characters, the same form as a named-build id. */
export const BUILD_SET_ID_PATTERN = NAMED_BUILD_ID_PATTERN;

/** Schema of a set request: a name, trimmed to 1..SAVED_NAME_MAX_CHARS characters, and 1 to 3 distinct named-build ids; no other field (Build sets routes). */
export const buildSetRequestSchema = z.strictObject({
  name: z
    .string({ error: 'must be a string' })
    .trim()
    .min(1, { error: 'must not be empty' })
    .max(SAVED_NAME_MAX_CHARS, { error: (found) => `${String(found.input).length} characters, more than ${SAVED_NAME_MAX_CHARS}` }),
  members: z
    .array(z.string({ error: 'must be a string' }).regex(NAMED_BUILD_ID_PATTERN, { error: 'must be a named-build id of 22 URL-safe characters' }), {
      error: 'must be an array',
    })
    .min(BUILD_SET_MIN_MEMBERS, { error: `must list at least ${BUILD_SET_MIN_MEMBERS} build` })
    .max(BUILD_SET_MAX_MEMBERS, { error: `must list at most ${BUILD_SET_MAX_MEMBERS} builds` })
    .refine((members) => new Set(members).size === members.length, { error: 'must not list a build twice' }),
});

/**
 * Schema of a build set as stored: the request fields plus its version, revision, timestamps, secret hash and the game
 * patch of its last create or update, absent on sets stored before the server stamped it.
 */
export const storedBuildSetSchema = z.object({
  version: z.literal(BUILD_SET_VERSION),
  ...buildSetRequestSchema.shape,
  revision: storedNamedBuildSchema.shape.revision,
  createdAt: storedNamedBuildSchema.shape.createdAt,
  updatedAt: storedNamedBuildSchema.shape.updatedAt,
  secretHash: storedNamedBuildSchema.shape.secretHash,
  dataPatch: storedDataPatchSchema,
});

/** The body of a set create or update (Build sets routes). */
export type BuildSetRequest = z.infer<typeof buildSetRequestSchema>;
/** A build set as stored, with its secret hash. */
export type StoredBuildSet = z.infer<typeof storedBuildSetSchema>;
/** A build set as GET returns it: the stored set without its secret hash, plus its id (Build sets routes). */
export type BuildSet = Omit<StoredBuildSet, 'secretHash'> & { id: string };
/** The 201 body of a set create, the only place its edit secret appears (Build sets routes). */
export type CreateBuildSetResponse = CreateNamedBuildResponse;
/** The 200 body of a set update (Build sets routes). */
export type UpdateBuildSetResponse = UpdateNamedBuildResponse;

/** A new random build-set id (Build sets routes). */
export const newBuildSetId = (random?: RandomBytes): string => newNamedBuildId(random);
/** The key prefix every build set of a deployment env is stored under. */
export const buildSetPrefix = (env: string): string => `${env}/build-sets/`;
/** The storage key of a build set in a deployment env. */
export const buildSetKey = (env: string, id: string): string => `${buildSetPrefix(env)}${id}.json`;

/** The set id a storage key names, or null for a key that is not `<env>/build-sets/<well-formed id>.json`. */
export function buildSetIdOfKey(env: string, key: string): string | null {
  const prefix = buildSetPrefix(env);
  if (!key.startsWith(prefix) || !key.endsWith('.json')) return null;
  const id = key.slice(prefix.length, -'.json'.length);
  return BUILD_SET_ID_PATTERN.test(id) ? id : null;
}

/** The ids of the build-set keys among `entries`, latest `time` first; any other key is skipped (Build sets routes). */
export function setIdsNewestFirst(env: string, entries: readonly { key: string; time: number }[]): string[] {
  return entries
    .map(({ key, time }) => ({ id: buildSetIdOfKey(env, key), time }))
    .filter((entry): entry is { id: string; time: number } => entry.id !== null)
    .sort((a, b) => b.time - a.time)
    .map(({ id }) => id);
}
/** The page path that opens a build set. */
export const buildSetPath = (id: string): string => `/apps/aoe4-build-order?s=${id}`;

type BuildSetCheck =
  | { ok: true; record: BuildSetRequest }
  | { ok: false; status: 400; error: SimulateError }
  | { ok: false; status: 413; error: BuildsError };

function requestIssue(found: z.core.$ZodIssue): BuildOrderIssue {
  if (found.code === 'unrecognized_keys') {
    return { code: 'syntax', message: `request body: ${found.keys.map((key) => `unknown field "${key}"`).join(', ')}` };
  }
  const where = found.path.map((part) => (typeof part === 'number' ? `[${part}]` : String(part))).join('');
  const code = found.code === 'too_big' || found.code === 'too_small' ? 'out-of-range' : found.code === 'custom' ? 'invalid' : 'syntax';
  return { code, message: `${where}: ${found.message}` };
}

/** The 400 body for a failed set request or set list query parse, one issue per field (Build sets routes). */
export function requestIssuesError(error: z.ZodError): SimulateError {
  // zod still runs the length checks of a field that has the wrong type, so only a field's first issue is kept.
  const firsts = error.issues.filter((found, index, all) => all.findIndex((other) => other.path.join('.') === found.path.join('.')) === index);
  return issuesError(firsts.map(requestIssue));
}

/**
 * Checks a set body into its record, or a 400 with issues or a 413 over BUILD_SET_MAX_BYTES (Build sets
 * routes). A body that is not an object is a 400 first; then the size is checked before the schema, so a body over the
 * limit is a 413 even when a field is also invalid.
 */
export function checkBuildSetRequest(body: unknown): BuildSetCheck {
  if (!isPlainObject(body)) return { ok: false, status: 400, error: notAnObjectError() };
  const bytes = new TextEncoder().encode(JSON.stringify(body)).length;
  if (bytes > BUILD_SET_MAX_BYTES) return { ok: false, status: 413, error: { error: `build set: ${bytes} bytes, more than ${BUILD_SET_MAX_BYTES}` } };
  const parsed = buildSetRequestSchema.safeParse(body);
  if (!parsed.success) return { ok: false, status: 400, error: requestIssuesError(parsed.error) };
  return { ok: true, record: parsed.data };
}
