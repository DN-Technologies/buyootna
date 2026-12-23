import { BadRequestException } from '@nestjs/common';
import type { CampaignStatus } from '@prisma/client';

/**
 * Business Stories E3: what a business can do to its campaign, and where
 * each leads. The cron moves SCHEDULED → ACTIVE at `startsAt` and ACTIVE /
 * PAUSED → COMPLETED at `endsAt` (dueStatus).
 */
export const CAMPAIGN_ACTIONS = [
  'start',
  'pause',
  'resume',
  'complete',
  'archive',
] as const;
export type CampaignAction = (typeof CAMPAIGN_ACTIONS)[number];

export const STATE_TEXT = {
  notAllowed: 'لا يمكن تنفيذ هذا الإجراء على الحملة في حالتها الحالية',
  ended: 'تاريخ نهاية الحملة مضى، غيّره أولاً',
  archived: 'الحملة مؤرشفة، لا يمكن تعديلها',
  completed: 'انتهت هذه الحملة، اختر حملة أخرى',
  paused: 'الحملة متوقفة مؤقتاً، استأنفها أولاً أو جدول القصة',
};

/** Which actions each state offers (the app shows these as buttons). */
export const ACTIONS_OF: Record<CampaignStatus, CampaignAction[]> = {
  DRAFT: ['start', 'archive'],
  SCHEDULED: ['complete'],
  ACTIVE: ['pause', 'complete'],
  PAUSED: ['resume', 'complete'],
  COMPLETED: ['archive'],
  ARCHIVED: [],
};

interface Dated {
  status: CampaignStatus;
  startsAt: Date | null;
  endsAt: Date | null;
}

const passed = (at: Date | null, now: Date) =>
  !!at && at.getTime() <= now.getTime();

/**
 * The state an action leads to, or 400 when the campaign's state doesn't
 * offer it. «تشغيل» starts it now, or schedules it when it starts later;
 * resuming after its end date completes it.
 */
export function nextStatus(
  action: CampaignAction,
  c: Dated,
  now: Date,
): CampaignStatus {
  if (!ACTIONS_OF[c.status].includes(action)) {
    throw new BadRequestException(STATE_TEXT.notAllowed);
  }
  switch (action) {
    case 'start':
      if (passed(c.endsAt, now)) {
        throw new BadRequestException(STATE_TEXT.ended);
      }
      return c.startsAt && !passed(c.startsAt, now) ? 'SCHEDULED' : 'ACTIVE';
    case 'pause':
      return 'PAUSED';
    case 'resume':
      return passed(c.endsAt, now) ? 'COMPLETED' : 'ACTIVE';
    case 'complete':
      return 'COMPLETED';
    case 'archive':
      return 'ARCHIVED';
  }
}

/** Where the cron moves a campaign by its dates, or null to leave it. */
export function dueStatus(c: Dated, now: Date): CampaignStatus | null {
  if (c.status === 'SCHEDULED' && passed(c.startsAt, now)) {
    return passed(c.endsAt, now) ? 'COMPLETED' : 'ACTIVE';
  }
  if (
    (c.status === 'ACTIVE' || c.status === 'PAUSED') &&
    passed(c.endsAt, now)
  ) {
    return 'COMPLETED';
  }
  return null;
}
