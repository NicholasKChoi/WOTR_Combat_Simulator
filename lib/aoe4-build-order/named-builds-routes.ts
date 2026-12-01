// Create, read, update, rename and delete for named (editable) builds, over the create, read and write path in
// builds-routes.ts that build sets share.
import type { BuildsError, SimulateError } from './api';
import { isPlainObject, issuesError, methodNotAllowed, notAnObjectError, type RouteReply } from './api-route';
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
import {
  isNamedBuildId,
  namedBuildPath,
  newNamedBuildId,
  storedNamedBuildSchema,
  type CreateNamedBuildResponse,
  type NamedBuild,
  type RandomBytes,
  type RenameNamedBuildRequest,
  type StoredNamedBuild,
  type UpdateNamedBuildResponse,
} from './named-builds';
import { checkSaveBuildRequest, nameLengthIssue } from './saved-builds';
import type { BuildOrderCatalog } from './schema';

const NAMED_BUILD: EditableKind<StoredNamedBuild> = {
  schema: storedNamedBuildSchema,
  newId: newNamedBuildId,
  create: (store, id, json) => store.createNamed(id, json),
  get: (store, id) => store.getNamed(id),
  replace: (store, id, json, etag) => store.replaceNamed(id, json, etag),
  remove: (store, id) => store.deleteNamed(id),
  path: namedBuildPath,
  texts: { notFound: 'no named build with that id', changed: 'the build has changed since that revision', unreadable: 'the stored build could not be read' },
  logs: {
    collision: 'builds: named id collision',
    unreadable: 'builds: stored build failed its schema',
    revisionMismatch: 'builds: named build revision mismatch',
    etagConflict: 'builds: named build store etag conflict',
  },
};

/** Handles POST /named-builds: validates the body, makes a new id and edit secret, takes a rate-limit slot, then stores revision 1 (Named builds routes). */
export async function createNamedBuildReply(
  req: { method: string | undefined; body: unknown; clientKey: string },
  deps: { store: StoreGetter; catalog: BuildOrderCatalog; nowMs: number; random?: RandomBytes },
): Promise<RouteReply<CreateNamedBuildResponse | BuildsError | SimulateError>> {
  if (req.method !== 'POST') return methodNotAllowed(req.method, ['POST']);
  const checked = checkSaveBuildRequest(req.body, deps.catalog);
  if (!checked.ok) return { status: checked.status, body: checked.error };
  return createEditable(NAMED_BUILD, checked.record, req, deps);
}

async function updateNamedBuild(
  req: { id: string; body: unknown; authorization: string | undefined; ifMatch: string | undefined; clientKey: string },
  deps: { store: StoreGetter; catalog: BuildOrderCatalog; nowMs: number },
): Promise<RouteReply<UpdateNamedBuildResponse | BuildsError | SimulateError>> {
  const credentials = checkWriteCredentials(req);
  if (!credentials.ok) return credentials.reply;
  const checked = checkSaveBuildRequest(req.body, deps.catalog);
  if (!checked.ok) return { status: checked.status, body: checked.error };
  return writeNextRevision(NAMED_BUILD, { id: req.id, secret: credentials.secret, revision: credentials.revision, clientKey: req.clientKey }, deps, () => checked.record);
}

type NameCheck = { ok: true; name: string } | { ok: false; error: SimulateError };

function checkRenameRequest(body: unknown): NameCheck {
  if (!isPlainObject(body)) return { ok: false, error: notAnObjectError() };
  const { name } = body as Partial<RenameNamedBuildRequest>;
  if (typeof name !== 'string') return { ok: false, error: issuesError([{ code: 'syntax', message: 'name: must be a string' }]) };
  const trimmed = name.trim();
  if (trimmed.length === 0) return { ok: false, error: issuesError([{ code: 'out-of-range', message: 'name: must not be empty' }]) };
  const tooLong = nameLengthIssue(trimmed);
  if (tooLong !== undefined) return { ok: false, error: issuesError([tooLong]) };
  return { ok: true, name: trimmed };
}

async function renameNamedBuild(
  req: { id: string; body: unknown; authorization: string | undefined; ifMatch: string | undefined; clientKey: string },
  deps: { store: StoreGetter; nowMs: number },
): Promise<RouteReply<UpdateNamedBuildResponse | BuildsError | SimulateError>> {
  const credentials = checkWriteCredentials(req);
  if (!credentials.ok) return credentials.reply;
  const checked = checkRenameRequest(req.body);
  if (!checked.ok) return { status: 400, body: checked.error };
  return writeNextRevision(NAMED_BUILD, { id: req.id, secret: credentials.secret, revision: credentials.revision, clientKey: req.clientKey }, deps, (stored) => ({
    buildOrder: { ...stored.buildOrder, name: checked.name },
  }));
}

/** Handles GET, PUT and PATCH (rename) of /named-builds/{id}, and DELETE outside production (Named builds routes). */
export async function namedBuildReply(
  req: { method: string | undefined; id: unknown; body: unknown; authorization: string | undefined; ifMatch: string | undefined; clientKey: string },
  deps: { store: StoreGetter; catalog: BuildOrderCatalog; env: string | null; nowMs: number },
): Promise<RouteReply<NamedBuild | UpdateNamedBuildResponse | BuildsError | SimulateError>> {
  const disallowed = disallowedMethod(req.method, ['GET', 'PUT', 'PATCH'], deps.env);
  if (disallowed) return disallowed;
  if (!isNamedBuildId(req.id)) return editableNotFound(NAMED_BUILD);
  if (req.method === 'PUT') return updateNamedBuild({ ...req, id: req.id }, deps);
  if (req.method === 'PATCH') return renameNamedBuild({ ...req, id: req.id }, deps);
  return readOrDeleteEditable(NAMED_BUILD, { method: req.method, id: req.id }, deps);
}
