// Create, list, read, update and delete for build sets, over the create, read and write path in builds-routes.ts that
// named builds share. Only the list reads a set's members, for their names and civs.
import type { BuildsError, SimulateError } from './api';
import { methodNotAllowed, type RouteReply } from './api-route';
import { checkBuildSetListQuery, clearBuildSetListCache, listBuildSets, type BuildSetListResponse } from './build-set-list';
import type { BuildStore } from './build-store';
import {
  buildSetPath,
  checkBuildSetRequest,
  newBuildSetId,
  storedBuildSetSchema,
  BUILD_SET_VERSION,
  type BuildSet,
  type CreateBuildSetResponse,
  type StoredBuildSet,
  type UpdateBuildSetResponse,
} from './build-sets';
import {
  checkWriteCredentials,
  createEditable,
  disallowedMethod,
  editableNotFound,
  errorReply,
  readOrDeleteEditable,
  storageUnavailable,
  writeNextRevision,
  type EditableKind,
  type StoreGetter,
} from './builds-routes';
import { isNamedBuildId, NAMED_BUILD_CACHE_CONTROL, type RandomBytes } from './named-builds';
import { takeListSlot } from './save-rate-limit';

const BUILD_SET: EditableKind<StoredBuildSet> = {
  schema: storedBuildSetSchema,
  newId: newBuildSetId,
  create: (store, id, json) => store.createSet(id, json),
  get: (store, id) => store.getSet(id),
  replace: (store, id, json, etag) => store.replaceSet(id, json, etag),
  remove: (store, id) => store.deleteSet(id),
  path: buildSetPath,
  texts: { notFound: 'no build set with that id', changed: 'the build set has changed since that revision', unreadable: 'the stored build set could not be read' },
  logs: {
    collision: 'builds: build set id collision',
    unreadable: 'builds: stored build set failed its schema',
    revisionMismatch: 'builds: build set revision mismatch',
    etagConflict: 'builds: build set store etag conflict',
  },
};

// Runs a write, then clears the set list cache of the store it used when the write answered `success`.
async function clearingListOn<Body>(success: number, store: StoreGetter, write: (store: StoreGetter) => Promise<RouteReply<Body>>): Promise<RouteReply<Body>> {
  let used: BuildStore | undefined;
  const reply = await write(async () => (used = await store()));
  if (reply.status === success && used !== undefined) clearBuildSetListCache(used);
  return reply;
}

// GET /build-sets: the query is checked before any store access, then a list slot is taken.
async function listReply(req: { query: unknown; clientKey: string }, deps: { store: StoreGetter; nowMs: number }): Promise<RouteReply<BuildSetListResponse | BuildsError | SimulateError>> {
  const checked = checkBuildSetListQuery(req.query);
  if (!checked.ok) return { status: 400, body: checked.error };
  try {
    const store = await deps.store();
    const slot = await takeListSlot(store, req.clientKey, deps.nowMs);
    if (!slot.ok) return errorReply(429, 'too many set lists from this client; try again later', { 'Retry-After': String(slot.retryAfterSeconds) });
    return { status: 200, headers: { 'Cache-Control': NAMED_BUILD_CACHE_CONTROL }, body: await listBuildSets(store, checked.query, deps.nowMs) };
  } catch (cause) {
    return storageUnavailable(cause);
  }
}

/**
 * Handles GET /build-sets, a page of the stored sets on its own list slot, and POST /build-sets: validates the body,
 * makes a new id and edit secret, takes a rate-limit slot, then stores revision 1 stamped with deps.dataPatch and
 * clears the set list cache (Build sets routes).
 */
export async function createBuildSetReply(
  req: { method: string | undefined; body: unknown; query: unknown; clientKey: string },
  deps: { store: StoreGetter; dataPatch: string; nowMs: number; random?: RandomBytes },
): Promise<RouteReply<BuildSetListResponse | CreateBuildSetResponse | BuildsError | SimulateError>> {
  if (req.method === 'GET') return listReply(req, deps);
  if (req.method !== 'POST') return methodNotAllowed(req.method, ['GET', 'POST']);
  const checked = checkBuildSetRequest(req.body);
  if (!checked.ok) return { status: checked.status, body: checked.error };
  const record = { version: BUILD_SET_VERSION, ...checked.record, dataPatch: deps.dataPatch };
  return clearingListOn(201, deps.store, (store) => createEditable(BUILD_SET, record, req, { ...deps, store }));
}

/** Handles GET and PUT of /build-sets/{id}, and DELETE outside production; a PUT replaces the whole name and member list, stamps deps.dataPatch and clears the set list cache (Build sets routes). */
export async function buildSetReply(
  req: { method: string | undefined; id: unknown; body: unknown; authorization: string | undefined; ifMatch: string | undefined; clientKey: string },
  deps: { store: StoreGetter; dataPatch: string; env: string | null; nowMs: number },
): Promise<RouteReply<BuildSet | UpdateBuildSetResponse | BuildsError | SimulateError>> {
  const disallowed = disallowedMethod(req.method, ['GET', 'PUT'], deps.env);
  if (disallowed) return disallowed;
  if (!isNamedBuildId(req.id)) return editableNotFound(BUILD_SET);
  if (req.method !== 'PUT') return readOrDeleteEditable(BUILD_SET, { method: req.method, id: req.id }, deps);

  const credentials = checkWriteCredentials(req);
  if (!credentials.ok) return credentials.reply;
  const checked = checkBuildSetRequest(req.body);
  if (!checked.ok) return { status: checked.status, body: checked.error };
  const write = { id: req.id, secret: credentials.secret, revision: credentials.revision, clientKey: req.clientKey };
  return clearingListOn(200, deps.store, (store) => writeNextRevision(BUILD_SET, write, { ...deps, store }, () => ({ ...checked.record, dataPatch: deps.dataPatch })));
}
