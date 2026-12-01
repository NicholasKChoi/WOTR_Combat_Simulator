// The saved-build routes, the error replies every builds route shares, and the create, read and write path that
// named builds and build sets share. The order of the write checks is the contract: the first failing check answers,
// and an update takes its rate-limit slot before the edit secret is compared.
import type { z } from 'zod';
import type { BuildsError, SaveBuildResponse, SimulateError } from './api';
import { methodNotAllowed, type RouteReply } from './api-route';
import type { BuildStore, PutResult, ReplaceResult, StoredWithEtag } from './build-store';
import {
  editSecretHash,
  NAMED_BUILD_CACHE_CONTROL,
  newEditSecret,
  parseEditSecret,
  parseIfMatchRevision,
  revisionEtag,
  sameSecretHash,
  type CreateNamedBuildResponse,
  type RandomBytes,
  type UpdateNamedBuildResponse,
} from './named-builds';
import { takeSaveSlot } from './save-rate-limit';
import { checkSaveBuildRequest, isSavedBuildId, savedBuildId, savedBuildPath, savedBuildSchema, type SavedBuild } from './saved-builds';
import type { BuildOrderCatalog } from './schema';

/** Resolves the BuildStore on demand, so a storage failure inside a route becomes a 503 reply. */
export type StoreGetter = () => Promise<BuildStore>;

/** A reply with a status, optional headers and an `{ error }` body (Builds routes, Named builds routes, Build sets routes). */
export const errorReply = (status: number, error: string, headers?: Record<string, string>): RouteReply<BuildsError> => ({ status, ...(headers && { headers }), body: { error } });
/** The 503 reply for a storage failure; logs the cause (Builds routes, Named builds routes, Build sets routes). */
export const storageUnavailable = (cause: unknown): RouteReply<BuildsError> => {
  console.error('builds: storage failed', cause);
  return errorReply(503, 'storage is unavailable; try again later');
};
/** The 500 reply for an id or edit secret that could not be created; logs the cause (Builds routes, Named builds routes, Build sets routes). */
export const idFailure = (cause: unknown): RouteReply<BuildsError> => {
  console.error('builds: id generation failed', cause);
  return errorReply(500, 'the build id could not be created');
};
const notFound = (): RouteReply<BuildsError> => errorReply(404, 'no saved build with that id');

// The 429 for a client whose save slot was refused, or null once the slot is taken.
export async function refusedSaveSlot(store: BuildStore, clientKey: string, nowMs: number): Promise<RouteReply<BuildsError> | null> {
  const slot = await takeSaveSlot(store, clientKey, nowMs);
  if (slot.ok) return null;
  return errorReply(429, 'too many saves from this client; try again later', { 'Retry-After': String(slot.retryAfterSeconds) });
}

// DELETE is allowed only outside production; the 405 names the methods the deployment allows, or null when allowed.
export function disallowedMethod(method: string | undefined, methods: readonly string[], env: string | null): RouteReply<BuildsError> | null {
  const allowed = env !== null && env !== 'production' ? [...methods, 'DELETE'] : methods;
  return method !== undefined && allowed.includes(method) ? null : methodNotAllowed(method, allowed);
}

/** Handles POST /builds: validates the body, makes the content-addressed id, takes a rate-limit slot, then stores the build (Builds routes). */
export async function saveBuildReply(
  req: { method: string | undefined; body: unknown; clientKey: string },
  deps: { store: StoreGetter; catalog: BuildOrderCatalog; nowMs: number; makeId?: (record: SavedBuild) => Promise<string> },
): Promise<RouteReply<SaveBuildResponse | BuildsError | SimulateError>> {
  if (req.method !== 'POST') return methodNotAllowed(req.method, ['POST']);
  const checked = checkSaveBuildRequest(req.body, deps.catalog);
  if (!checked.ok) return { status: checked.status, body: checked.error };

  let id: string;
  try {
    id = await (deps.makeId ?? savedBuildId)(checked.record);
  } catch (cause) {
    return idFailure(cause);
  }

  try {
    const store = await deps.store();
    const refused = await refusedSaveSlot(store, req.clientKey, deps.nowMs);
    if (refused) return refused;
    const put = await store.putBuild(id, checked.json);
    return { status: put === 'created' ? 201 : 200, body: { id, path: savedBuildPath(id) } };
  } catch (cause) {
    return storageUnavailable(cause);
  }
}

async function readSavedBuild(store: BuildStore, id: string): Promise<RouteReply<(SavedBuild & { id: string }) | BuildsError>> {
  const stored = await store.getBuild(id);
  if (stored === null) return notFound();
  const parsed = savedBuildSchema.safeParse(stored);
  if (!parsed.success) {
    console.error('builds: stored build failed its schema', parsed.error);
    return errorReply(500, 'the stored build could not be read');
  }
  return { status: 200, headers: { 'Cache-Control': 'public, max-age=31536000, immutable' }, body: { ...parsed.data, id } };
}

/** Handles GET of /builds/{id}, and DELETE outside production (Builds routes). */
export async function savedBuildReply(
  req: { method: string | undefined; id: unknown },
  deps: { store: StoreGetter; env: string | null },
): Promise<RouteReply<(SavedBuild & { id: string }) | BuildsError>> {
  const disallowed = disallowedMethod(req.method, ['GET'], deps.env);
  if (disallowed) return disallowed;
  if (!isSavedBuildId(req.id)) return notFound();

  try {
    const store = await deps.store();
    if (req.method === 'GET') return await readSavedBuild(store, req.id);
    await store.deleteBuild(req.id);
    return { status: 204 };
  } catch (cause) {
    return storageUnavailable(cause);
  }
}

/** A stored record the shared path can edit: it carries its revision and the hash of its edit secret. */
interface EditableRecord {
  revision: number;
  updatedAt: string;
  secretHash: string;
}

/** One kind of editable record (named builds, build sets): its stored schema, store methods, page path, and reply and log texts. */
export interface EditableKind<Stored extends EditableRecord> {
  schema: z.ZodType<Stored>;
  newId(random?: RandomBytes): string;
  create(store: BuildStore, id: string, json: string): Promise<PutResult>;
  get(store: BuildStore, id: string): Promise<StoredWithEtag | null>;
  replace(store: BuildStore, id: string, json: string, etag: string): Promise<ReplaceResult>;
  remove(store: BuildStore, id: string): Promise<void>;
  path(id: string): string;
  texts: { notFound: string; changed: string; unreadable: string };
  logs: { collision: string; unreadable: string; revisionMismatch: string; etagConflict: string };
}

type StoredRead<Stored> = { ok: true; stored: Stored; etag: string } | { ok: false; reply: RouteReply<BuildsError> };

/** The 404 of an editable kind, for a malformed id or one with no record. */
export const editableNotFound = <Stored extends EditableRecord>(kind: EditableKind<Stored>): RouteReply<BuildsError> => errorReply(404, kind.texts.notFound);

/** Makes a new id and edit secret, takes a rate-limit slot, then stores `record` as revision 1 (Named builds routes, Build sets routes). */
export async function createEditable<Stored extends EditableRecord>(
  kind: EditableKind<Stored>,
  record: object,
  req: { clientKey: string },
  deps: { store: StoreGetter; nowMs: number; random?: RandomBytes },
): Promise<RouteReply<CreateNamedBuildResponse | BuildsError>> {
  let credentials: { id: string; editSecret: string; secretHash: string };
  try {
    const id = kind.newId(deps.random);
    const editSecret = newEditSecret(deps.random);
    credentials = { id, editSecret, secretHash: await editSecretHash(editSecret) };
  } catch (cause) {
    return idFailure(cause);
  }
  const { id, editSecret, secretHash } = credentials;
  const now = new Date(deps.nowMs).toISOString();
  const json = JSON.stringify({ ...record, revision: 1, createdAt: now, updatedAt: now, secretHash });

  try {
    const store = await deps.store();
    const refused = await refusedSaveSlot(store, req.clientKey, deps.nowMs);
    if (refused) return refused;
    if ((await kind.create(store, id, json)) === 'exists') {
      console.error(kind.logs.collision);
      return errorReply(500, 'the build id could not be created');
    }
    return { status: 201, headers: { ETag: revisionEtag(1) }, body: { id, path: kind.path(id), editSecret, revision: 1, updatedAt: now } };
  } catch (cause) {
    return storageUnavailable(cause);
  }
}

async function readStored<Stored extends EditableRecord>(kind: EditableKind<Stored>, store: BuildStore, id: string): Promise<StoredRead<Stored>> {
  const found = await kind.get(store, id);
  if (found === null) return { ok: false, reply: editableNotFound(kind) };
  const parsed = kind.schema.safeParse(found.value);
  if (!parsed.success) {
    console.error(kind.logs.unreadable, parsed.error);
    return { ok: false, reply: errorReply(500, kind.texts.unreadable) };
  }
  return { ok: true, stored: parsed.data, etag: found.etag };
}

/** GET of a well-formed id, never cached and never showing the secret hash, or DELETE of it (Named builds routes, Build sets routes). */
export async function readOrDeleteEditable<Stored extends EditableRecord>(
  kind: EditableKind<Stored>,
  req: { method: string | undefined; id: string },
  deps: { store: StoreGetter },
): Promise<RouteReply<(Omit<Stored, 'secretHash'> & { id: string }) | BuildsError>> {
  try {
    const store = await deps.store();
    if (req.method !== 'GET') {
      await kind.remove(store, req.id);
      return { status: 204 };
    }
    const read = await readStored(kind, store, req.id);
    if (!read.ok) return read.reply;
    const { secretHash: _secretHash, ...shown } = read.stored;
    return {
      status: 200,
      headers: { 'Cache-Control': NAMED_BUILD_CACHE_CONTROL, ETag: revisionEtag(read.stored.revision) },
      body: { ...shown, id: req.id },
    };
  } catch (cause) {
    return storageUnavailable(cause);
  }
}

type WriteCredentials = { ok: true; secret: string; revision: number } | { ok: false; reply: RouteReply<BuildsError> };

/** The edit secret from a Bearer Authorization (else 401) and the revision from If-Match (else 428), in that order (Named builds routes, Build sets routes). */
export function checkWriteCredentials(req: { authorization: string | undefined; ifMatch: string | undefined }): WriteCredentials {
  const secret = parseEditSecret(req.authorization);
  if (secret === null) return { ok: false, reply: errorReply(401, 'an edit secret is required', { 'WWW-Authenticate': 'Bearer' }) };
  const revision = parseIfMatchRevision(req.ifMatch);
  if (revision === null) return { ok: false, reply: errorReply(428, 'If-Match with the current revision is required') };
  return { ok: true, secret, revision };
}

/** Writes the next revision once a write's request checks pass: slot, read, secret, revision, then a compare-and-swap (Named builds routes, Build sets routes). */
export async function writeNextRevision<Stored extends EditableRecord>(
  kind: EditableKind<Stored>,
  req: { id: string; secret: string; revision: number; clientKey: string },
  deps: { store: StoreGetter; nowMs: number },
  change: (stored: Stored) => Partial<Stored>,
): Promise<RouteReply<UpdateNamedBuildResponse | BuildsError>> {
  try {
    const store = await deps.store();
    const refused = await refusedSaveSlot(store, req.clientKey, deps.nowMs);
    if (refused) return refused;
    const read = await readStored(kind, store, req.id);
    if (!read.ok) return read.reply;
    if (!sameSecretHash(await editSecretHash(req.secret), read.stored.secretHash)) return errorReply(403, 'the edit secret does not match');
    if (req.revision !== read.stored.revision) {
      console.error(kind.logs.revisionMismatch, { id: req.id, ifMatch: req.revision, stored: read.stored.revision });
      return errorReply(412, kind.texts.changed);
    }

    const updatedAt = new Date(deps.nowMs).toISOString();
    const next: Stored = { ...read.stored, ...change(read.stored), revision: read.stored.revision + 1, updatedAt };
    if ((await kind.replace(store, req.id, JSON.stringify(next), read.etag)) === 'conflict') {
      console.error(kind.logs.etagConflict, { id: req.id, revision: read.stored.revision });
      return errorReply(412, kind.texts.changed);
    }
    return {
      status: 200,
      headers: { ETag: revisionEtag(next.revision) },
      body: { id: req.id, path: kind.path(req.id), revision: next.revision, updatedAt },
    };
  } catch (cause) {
    return storageUnavailable(cause);
  }
}
