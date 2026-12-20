import { AsyncLocalStorage } from 'node:async_hooks';

/** The app build a request came from (the mobile app's headers). */
export interface ClientBuild {
  platform: string | null;
  appVersion: string | null;
}

interface RequestContext {
  requestId: string;
  client?: ClientBuild;
}

const storage = new AsyncLocalStorage<RequestContext>();

/** Runs `fn` with this request's id visible to every log line it writes. */
export function runWithRequestId<T>(
  requestId: string,
  fn: () => T,
  client?: ClientBuild,
): T {
  return storage.run({ requestId, client }, fn);
}

/** The id of the request being handled, if any (none at startup or in jobs). */
export function currentRequestId(): string | undefined {
  return storage.getStore()?.requestId;
}

/** The app build of the request being handled, if it sent one. */
export function currentClientBuild(): ClientBuild | undefined {
  return storage.getStore()?.client;
}
