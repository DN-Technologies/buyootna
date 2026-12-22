import type {
  Campaign,
  CampaignAction,
  CampaignStatus,
  CampaignStory,
} from '@/shared/api/campaigns.service';
import { t } from '@/shared/i18n';

import { kuwaitTime } from '../scheduling/schedule';

const MINUTE_MS = 60 * 1000;
const DAY_MINUTES = 24 * 60;
// Kuwait is UTC+3 all year (no daylight saving)
const KUWAIT_OFFSET_MS = 3 * 60 * MINUTE_MS;
const pad = (n: number) => String(n).padStart(2, '0');

/** The Kuwait calendar day of a time: «2026-12-25». */
export function kuwaitDayOf(iso: string): string {
  const k = new Date(new Date(iso).getTime() + KUWAIT_OFFSET_MS);
  return `${k.getUTCFullYear()}-${pad(k.getUTCMonth() + 1)}-${pad(k.getUTCDate())}`;
}

/** The day picked on the phone's calendar (its own date), as a day. */
export const dayOfPicked = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** A campaign starts at the start of its first Kuwait day… */
export const startOfDay = (day: string) => new Date(kuwaitTime(day, 0)).toISOString();
/** …and ends at the end of its last one. */
export const endOfDay = (day: string) =>
  new Date(kuwaitTime(day, DAY_MINUTES) - 1).toISOString();

/** «25/12/2026». */
export function dayLabel(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return `${d}/${m}/${y}`;
}

/** The phone's own date for a day (for the calendar to open on). */
export function pickedOf(day: string | null): Date | null {
  if (!day) return null;
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** «25/12/2026 – 15/1/2027», «من 25/12/2026», «حتى …» or «بدون تاريخ». */
export function datesLabel(c: Pick<Campaign, 'startsAt' | 'endsAt'>): string {
  const from = c.startsAt ? dayLabel(kuwaitDayOf(c.startsAt)) : null;
  const to = c.endsAt ? dayLabel(kuwaitDayOf(c.endsAt)) : null;
  if (from && to) return t('storyCampaigns.range', { from, to });
  if (from) return t('storyCampaigns.from', { date: from });
  if (to) return t('storyCampaigns.until', { date: to });
  return t('storyCampaigns.noDates');
}

export function statusLabel(status: CampaignStatus): string {
  switch (status) {
    case 'DRAFT':
      return t('storyCampaigns.status.draft');
    case 'SCHEDULED':
      return t('storyCampaigns.status.scheduled');
    case 'ACTIVE':
      return t('storyCampaigns.status.active');
    case 'PAUSED':
      return t('storyCampaigns.status.paused');
    case 'COMPLETED':
      return t('storyCampaigns.status.completed');
    case 'ARCHIVED':
      return t('storyCampaigns.status.archived');
  }
}

/** The pill's colours: navy while it runs, gold for a draft, grey after. */
export const STATUS_TONE: Record<CampaignStatus, { bg: string; fg: string }> = {
  DRAFT: { bg: '#FBF6EC', fg: '#8A6A2F' },
  SCHEDULED: { bg: '#EEF2F7', fg: '#15304D' },
  ACTIVE: { bg: '#15304D', fg: '#FFFFFF' },
  PAUSED: { bg: '#F1F5F9', fg: '#6B6A6A' },
  COMPLETED: { bg: '#F1F5F9', fg: '#6B6A6A' },
  ARCHIVED: { bg: '#F1F5F9', fg: '#9A9A9A' },
};

export function storyStateLabel(state: CampaignStory['state']): string {
  switch (state) {
    case 'LIVE':
      return t('storyCampaigns.state.live');
    case 'ENDED':
      return t('storyCampaigns.state.ended');
    case 'SCHEDULED':
      return t('storyCampaigns.state.scheduled');
  }
}

/** Campaigns the studio shows (not archived). */
export const openCampaigns = (campaigns: Campaign[]) =>
  campaigns.filter((c) => c.status !== 'ARCHIVED');

/**
 * Campaigns a story can go into now (E3): not paused, completed or
 * archived (the server refuses those for a story published now).
 */
export const joinableCampaigns = (campaigns: Campaign[]) =>
  campaigns.filter((c) => c.status === 'DRAFT' || c.status === 'SCHEDULED' || c.status === 'ACTIVE');

export const canJoin = (c: Pick<Campaign, 'status'>) =>
  c.status === 'DRAFT' || c.status === 'SCHEDULED' || c.status === 'ACTIVE';

/** The button for an action; «تشغيل» reads «جدولة» when it starts later. */
export function actionLabel(action: CampaignAction, c: Pick<Campaign, 'startsAt'>, now = Date.now()): string {
  switch (action) {
    case 'start':
      return c.startsAt && new Date(c.startsAt).getTime() > now
        ? t('storyCampaigns.actions.schedule')
        : t('storyCampaigns.actions.start');
    case 'pause':
      return t('storyCampaigns.actions.pause');
    case 'resume':
      return t('storyCampaigns.actions.resume');
    case 'complete':
      return t('storyCampaigns.actions.complete');
    case 'archive':
      return t('storyCampaigns.actions.archive');
  }
}

/** Asked before it's done: pausing, ending and archiving. */
export function actionConfirm(action: CampaignAction): string | null {
  switch (action) {
    case 'pause':
      return t('storyCampaigns.actions.pauseConfirm');
    case 'complete':
      return t('storyCampaigns.actions.completeConfirm');
    case 'archive':
      return t('storyCampaigns.actions.archiveConfirm');
    default:
      return null;
  }
}

export const closedListingsOf = (c: Pick<Campaign, 'listings'>) =>
  c.listings.filter((l) => !l.active).length;
