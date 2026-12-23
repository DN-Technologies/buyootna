import { AsyncLocalStorage } from 'node:async_hooks';
import type { AppLanguage } from '../i18n/app-language';

/** The app build a request came from (the mobile app's headers). */
export interface ClientBuild {
  platform: string | null;
  appVersion: string | null;
}

interface RequestContext {
  requestId: string;
  client?: ClientBuild;
  // Who sent the request (req.ip honours `trust proxy`), for the admin audit log
  ip?: string;
  userAgent?: string;
  // Set by the admin permissions guard: the admin's roles for this request
  adminRoleKeys?: string[];
  // The app's language (X-App-Language), for emails and SMS sent meanwhile
  language?: AppLanguage;
}

const storage = new AsyncLocalStorage<RequestContext>();

/** Runs `fn` with this request's id visible to every log line it writes. */
export function runWithRequestId<T>(
  requestId: string,
  fn: () => T,
  extra: Omit<RequestContext, 'requestId'> = {},
): T {
  return storage.run({ requestId, ...extra }, fn);
}

/** The id of the request being handled, if any (none at startup or in jobs). */
export function currentRequestId(): string | undefined {
  return storage.getStore()?.requestId;
}

/** The app build of the request being handled, if it sent one. */
export function currentClientBuild(): ClientBuild | undefined {
  return storage.getStore()?.client;
}

/** The caller's IP and user agent, if a request is being handled. */
export function currentRequestOrigin(): { ip?: string; userAgent?: string } {
  const store = storage.getStore();
  return { ip: store?.ip, userAgent: store?.userAgent };
}

/** Notes the admin's roles for the rest of this request (audit rows carry them). */
export function setRequestAdminRoles(roleKeys: string[]): void {
  const store = storage.getStore();
  if (store) store.adminRoleKeys = roleKeys;
}

/** The app language of the request being handled; Arabic outside one. */
export function currentRequestLanguage(): AppLanguage {
  return storage.getStore()?.language ?? 'ar';
}

export function currentRequestAdminRoles(): string[] | undefined {
  return storage.getStore()?.adminRoleKeys;
}
