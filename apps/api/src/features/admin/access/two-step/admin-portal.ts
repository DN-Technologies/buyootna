import { SetMetadata } from '@nestjs/common';

/**
 * The admin portal's own session (Super Admin plan P0-3, owner 2026-12-21):
 * after the password, the portal swaps the app's 7-day token for an 8-hour
 * one at POST /admin/session (with the 2-step code when the admin has set
 * 2-step up). Every /admin route needs that portal token; sign-ins to the
 * app keep their 7 days.
 */
export const ADMIN_PORTAL_TOKEN_TTL = '8h';
export const ADMIN_PORTAL_TOKEN_TTL_MS = 8 * 60 * 60 * 1000;

export const ADMIN_PORTAL_ENTRY_KEY = 'admin:portal-entry';
export const ADMIN_TWO_STEP_SETUP_KEY = 'admin:two-step-setup';

/** Takes the app's token: the route that starts a portal session. */
export const AdminPortalEntry = () => SetMetadata(ADMIN_PORTAL_ENTRY_KEY, true);

/**
 * Reachable with a portal token that hasn't passed 2-step, also once 2-step
 * is required: what an admin needs to set it up (and /admin/me).
 */
export const AllowedBeforeTwoStep = () =>
  SetMetadata(ADMIN_TWO_STEP_SETUP_KEY, true);

/** Off only with ADMIN_PORTAL_SESSION_REQUIRED=false: then the app's token opens /admin again, as before. */
export function portalSessionRequired(): boolean {
  return process.env.ADMIN_PORTAL_SESSION_REQUIRED !== 'false';
}

/**
 * When 2-step becomes required for every admin: ADMIN_TWO_STEP_REQUIRED_FROM
 * (an ISO date or time). Unset or unreadable: optional, nobody is blocked.
 */
export function twoStepRequiredFrom(): Date | null {
  const raw = process.env.ADMIN_TWO_STEP_REQUIRED_FROM?.trim();
  if (!raw) return null;
  const at = new Date(raw);
  return Number.isNaN(at.getTime()) ? null : at;
}

export function twoStepRequiredNow(now = new Date()): boolean {
  const from = twoStepRequiredFrom();
  return from !== null && now.getTime() >= from.getTime();
}
