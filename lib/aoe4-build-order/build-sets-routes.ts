// Create, read, update and delete for build sets, over the create, read and write path in builds-routes.ts that
// named builds share. The routes never read a set's members.
import type { BuildsError, SimulateError } from './api';
import { methodNotAllowed, type RouteReply } from './api-route';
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
  readOrDeleteEditable,
  writeNextRevision,
  type EditableKind,
  type StoreGetter,
} from './builds-routes';
import { isNamedBuildId, type RandomBytes } from './named-builds';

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

/** Handles POST /build-sets: validates the body, makes a new id and edit secret, takes a rate-limit slot, then stores revision 1 stamped with deps.dataPatch (Build sets routes). */
export async function createBuildSetReply(
  req: { method: string | undefined; body: unknown; clientKey: string },
  deps: { store: StoreGetter; dataPatch: string; nowMs: number; random?: RandomBytes },
): Promise<RouteReply<CreateBuildSetResponse | BuildsError | SimulateError>> {
  if (req.method !== 'POST') return methodNotAllowed(req.method, ['POST']);
  const checked = checkBuildSetRequest(req.body);
  if (!checked.ok) return { status: checked.status, body: checked.error };
  return createEditable(BUILD_SET, { version: BUILD_SET_VERSION, ...checked.record, dataPatch: deps.dataPatch }, req, deps);
}

/** Handles GET and PUT of /build-sets/{id}, and DELETE outside production; a PUT replaces the whole name and member list and stamps deps.dataPatch (Build sets routes). */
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
  return writeNextRevision(BUILD_SET, { id: req.id, secret: credentials.secret, revision: credentials.revision, clientKey: req.clientKey }, deps, () => ({ ...checked.record, dataPatch: deps.dataPatch }));
}
