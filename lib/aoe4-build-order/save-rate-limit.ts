// The fixed-window save limit and set-list limit per client. The counters live in the BuildStore, because serverless
// instances share no memory.
import type { IncomingHttpHeaders } from 'node:http';
import type { BuildStore } from './build-store';
import { base64UrlSha256 } from './saved-builds';

/** The per-client write budget, maxSaves per windowSeconds, shared by saves, named-build creates, updates and renames, and build-set creates and updates (Named builds routes, Build sets routes). */
export const SAVE_RATE_LIMIT = Object.freeze({ maxSaves: 30, windowSeconds: 3600 });
/** The per-client set-list budget, maxLists per windowSeconds, counted apart from the write budget (Build sets routes). */
export const LIST_RATE_LIMIT = Object.freeze({ maxLists: 120, windowSeconds: SAVE_RATE_LIMIT.windowSeconds });

const CLIENT_KEY_LENGTH = 16;
const WINDOW_MS = SAVE_RATE_LIMIT.windowSeconds * 1000;

/** A taken slot, or a refusal with the seconds to wait before retrying. */
export type SlotResult = { ok: true } | { ok: false; retryAfterSeconds: number };

/** A short hash of the client's address, from x-forwarded-for or else the socket, that keys its counter. */
export async function clientKey(req: { headers: IncomingHttpHeaders; socket: { remoteAddress?: string } }): Promise<string> {
  const forwarded = req.headers['x-forwarded-for'];
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0].trim();
  const source = first || req.socket.remoteAddress || 'unknown';
  return (await base64UrlSha256(source)).slice(0, CLIENT_KEY_LENGTH);
}

async function takeSlot(store: BuildStore, counterKey: string, limit: number, nowMs: number): Promise<SlotResult> {
  const windowStart = Math.floor(nowMs / WINDOW_MS) * WINDOW_MS;
  const update = await store.bumpCounter(counterKey, windowStart, limit);
  if (update === 'contended') return { ok: false, retryAfterSeconds: 1 };
  if (update !== 'refused') return { ok: true };
  return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((windowStart + WINDOW_MS - nowMs) / 1000)) };
}

/** Counts one write against the client's window: ok, or a refusal with the seconds to wait before retrying (Builds routes). */
export function takeSaveSlot(store: BuildStore, clientKey: string, nowMs: number): Promise<SlotResult> {
  return takeSlot(store, clientKey, SAVE_RATE_LIMIT.maxSaves, nowMs);
}

/** Counts one set list against the client's list window, on its own counter, with the same result as takeSaveSlot (Build sets routes). */
export function takeListSlot(store: BuildStore, clientKey: string, nowMs: number): Promise<SlotResult> {
  // The file store names this counter `<env>/rate-limit/list:<clientKey>.json`; a colon is not valid in a Windows
  // file name, but it is on Linux, macOS and WSL, where the file store runs.
  return takeSlot(store, `list:${clientKey}`, LIST_RATE_LIMIT.maxLists, nowMs);
}
