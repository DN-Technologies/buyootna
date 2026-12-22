import { BadRequestException } from '@nestjs/common';
import type { CampaignStatus } from '@prisma/client';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { PushService } from '../../../core/push/push.service';
import type { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import type { NotificationsService } from '../../notifications/notifications.service';
import { callArg } from '../../stories/tests/test-utils';
import { CampaignSchedulerService } from '../campaigns/campaign-scheduler.service';
import {
  ACTIONS_OF,
  type CampaignAction,
  CAMPAIGN_ACTIONS,
  dueStatus,
  nextStatus,
} from '../campaigns/campaign-states';
import { moveCampaign } from '../campaigns/campaigns.service';

const NOW = new Date('2026-12-23T10:00:00.000Z');
const PAST = new Date('2026-12-20T00:00:00.000Z');
const LATER = new Date('2026-12-30T00:00:00.000Z');

const c = (
  status: CampaignStatus,
  startsAt: Date | null = null,
  endsAt: Date | null = null,
) => ({ status, startsAt, endsAt });

describe('E3: the transition table', () => {
  // [from, action, startsAt, endsAt, to | 'refused']
  const table: [
    CampaignStatus,
    CampaignAction,
    Date | null,
    Date | null,
    CampaignStatus | 'refused',
  ][] = [
    ['DRAFT', 'start', null, null, 'ACTIVE'],
    ['DRAFT', 'start', PAST, LATER, 'ACTIVE'],
    ['DRAFT', 'start', LATER, null, 'SCHEDULED'],
    ['DRAFT', 'start', null, PAST, 'refused'],
    ['DRAFT', 'archive', null, null, 'ARCHIVED'],
    ['DRAFT', 'pause', null, null, 'refused'],
    ['SCHEDULED', 'complete', LATER, null, 'COMPLETED'],
    ['SCHEDULED', 'pause', LATER, null, 'refused'],
    ['ACTIVE', 'pause', null, null, 'PAUSED'],
    ['ACTIVE', 'complete', null, null, 'COMPLETED'],
    ['ACTIVE', 'archive', null, null, 'refused'],
    ['PAUSED', 'resume', null, LATER, 'ACTIVE'],
    ['PAUSED', 'resume', null, PAST, 'COMPLETED'],
    ['PAUSED', 'complete', null, null, 'COMPLETED'],
    ['COMPLETED', 'archive', null, null, 'ARCHIVED'],
    ['COMPLETED', 'resume', null, null, 'refused'],
    ['ARCHIVED', 'start', null, null, 'refused'],
  ];
  it.each(table)(
    '%s + %s (%s → %s) = %s',
    (from, action, startsAt, endsAt, to) => {
      const run = () => nextStatus(action, c(from, startsAt, endsAt), NOW);
      if (to === 'refused') expect(run).toThrow(BadRequestException);
      else expect(run()).toBe(to);
    },
  );

  it('every state offers exactly the actions it accepts', () => {
    for (const status of Object.keys(ACTIONS_OF) as CampaignStatus[]) {
      for (const action of CAMPAIGN_ACTIONS) {
        const offered = ACTIONS_OF[status].includes(action);
        let accepted = true;
        try {
          nextStatus(action, c(status, null, LATER), NOW);
        } catch {
          accepted = false;
        }
        expect([status, action, accepted]).toEqual([status, action, offered]);
      }
    }
  });

  it('the cron: starts at startsAt, completes at endsAt, else nothing', () => {
    expect(dueStatus(c('SCHEDULED', PAST, LATER), NOW)).toBe('ACTIVE');
    expect(dueStatus(c('SCHEDULED', PAST, PAST), NOW)).toBe('COMPLETED');
    expect(dueStatus(c('SCHEDULED', LATER), NOW)).toBeNull();
    expect(dueStatus(c('ACTIVE', null, PAST), NOW)).toBe('COMPLETED');
    expect(dueStatus(c('PAUSED', null, PAST), NOW)).toBe('COMPLETED');
    expect(dueStatus(c('ACTIVE', null, LATER), NOW)).toBeNull();
    expect(dueStatus(c('ACTIVE'), NOW)).toBeNull();
    expect(dueStatus(c('DRAFT', PAST, PAST), NOW)).toBeNull();
    expect(dueStatus(c('COMPLETED', null, PAST), NOW)).toBeNull();
  });
});

function txPrisma(count = 1) {
  const tx = {
    campaign: { updateMany: jest.fn().mockResolvedValue({ count }) },
    story: { updateMany: jest.fn().mockResolvedValue({ count: 2 }) },
  };
  const prisma = {
    $transaction: jest.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
  };
  return { tx, prisma: prisma as unknown as PrismaService };
}

describe('E3: moving a campaign', () => {
  it('pausing hides its stories (not already hidden)', async () => {
    const { tx, prisma } = txPrisma();
    await expect(
      moveCampaign(prisma, 'cmp1', 'ACTIVE', 'PAUSED', NOW),
    ).resolves.toBe(true);
    expect(tx.campaign.updateMany).toHaveBeenCalledWith({
      where: { id: 'cmp1', status: 'ACTIVE' },
      data: { status: 'PAUSED' },
    });
    expect(tx.story.updateMany).toHaveBeenCalledWith({
      where: { campaignId: 'cmp1', campaignPausedAt: null },
      data: { campaignPausedAt: NOW },
    });
  });

  it('leaving PAUSED (resumed or completed) shows them again', async () => {
    for (const to of ['ACTIVE', 'COMPLETED'] as const) {
      const { tx, prisma } = txPrisma();
      await moveCampaign(prisma, 'cmp1', 'PAUSED', to, NOW);
      expect(tx.story.updateMany).toHaveBeenCalledWith({
        where: { campaignId: 'cmp1', campaignPausedAt: { not: null } },
        data: { campaignPausedAt: null },
      });
    }
  });

  it('other moves leave the stories alone', async () => {
    const { tx, prisma } = txPrisma();
    await moveCampaign(prisma, 'cmp1', 'DRAFT', 'ACTIVE', NOW);
    expect(tx.story.updateMany).not.toHaveBeenCalled();
  });

  it('a campaign no longer in that state is not moved, nothing else changes', async () => {
    const { tx, prisma } = txPrisma(0);
    await expect(
      moveCampaign(prisma, 'cmp1', 'ACTIVE', 'PAUSED', NOW),
    ).resolves.toBe(false);
    expect(tx.story.updateMany).not.toHaveBeenCalled();
  });
});

describe('E3: the cron', () => {
  const due = (
    id: string,
    status: CampaignStatus,
    startsAt: Date | null,
    endsAt: Date | null,
  ) => ({
    id,
    name: `حملة ${id}`,
    status,
    startsAt,
    endsAt,
    businessIdentityId: 'biz',
    business: { userId: 'biz-user' },
  });

  function setup(flagOn = true) {
    const { tx, prisma } = txPrisma();
    const p = prisma as unknown as Record<string, unknown>;
    p.campaign = {
      findMany: jest
        .fn()
        .mockResolvedValue([
          due('a', 'SCHEDULED', PAST, LATER),
          due('b', 'PAUSED', null, PAST),
          due('c', 'ACTIVE', null, LATER),
        ]),
    };
    p.session = {
      findMany: jest.fn().mockResolvedValue([{ pushToken: 'tok' }]),
    };
    const flags = { isEnabled: jest.fn().mockResolvedValue(flagOn) };
    const notifications = { create: jest.fn() };
    const push = { sendToTokens: jest.fn() };
    const service = new CampaignSchedulerService(
      prisma,
      flags as unknown as FeatureFlagsService,
      notifications as unknown as NotificationsService,
      push as unknown as PushService,
    );
    return { tx, prisma: p, flags, notifications, push, service };
  }

  it('starts and completes what is due, and tells the business', async () => {
    const { tx, notifications, push, service } = setup();
    const result = await service.tick(NOW);
    expect(result).toEqual({ started: 1, completed: 1 });
    expect(tx.campaign.updateMany).toHaveBeenCalledWith({
      where: { id: 'a', status: 'SCHEDULED' },
      data: { status: 'ACTIVE' },
    });
    expect(tx.campaign.updateMany).toHaveBeenCalledWith({
      where: { id: 'b', status: 'PAUSED' },
      data: { status: 'COMPLETED' },
    });
    expect(notifications.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'biz-user',
        identityId: 'biz',
        type: 'CAMPAIGN_UPDATE',
        title: 'بدأت حملتك',
        body: '«حملة a»',
        data: { route: '/campaign/a', campaignId: 'a', status: 'ACTIVE' },
      }),
    );
    expect(notifications.create).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'انتهت حملتك', body: '«حملة b»' }),
    );
    expect(push.sendToTokens).toHaveBeenCalledWith(
      ['tok'],
      expect.objectContaining({ title: 'بدأت حملتك' }),
    );
  });

  it('asks only for what is due', async () => {
    const { prisma, service } = setup();
    await service.tick(NOW);
    const findMany = (prisma.campaign as { findMany: jest.Mock }).findMany;
    expect(callArg<{ where: object }>(findMany).where).toEqual({
      OR: [
        { status: 'SCHEDULED', startsAt: { lte: NOW } },
        { status: { in: ['ACTIVE', 'PAUSED'] }, endsAt: { lte: NOW } },
      ],
    });
  });

  it('moved by another instance first: no second notice', async () => {
    const { tx, notifications, service } = setup();
    tx.campaign.updateMany.mockResolvedValue({ count: 0 });
    expect(await service.tick(NOW)).toEqual({ started: 0, completed: 0 });
    expect(notifications.create).not.toHaveBeenCalled();
  });

  it('flag off for the business: it still moves, silently', async () => {
    const { tx, notifications, push, service } = setup(false);
    await service.tick(NOW);
    expect(tx.campaign.updateMany).toHaveBeenCalledTimes(2);
    expect(notifications.create).not.toHaveBeenCalled();
    expect(push.sendToTokens).not.toHaveBeenCalled();
  });
});
