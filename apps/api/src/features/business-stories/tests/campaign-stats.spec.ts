import { NotFoundException } from '@nestjs/common';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import { callArg } from '../../stories/tests/test-utils';
import {
  CampaignStatsService,
  recordCampaignViewers,
  saveCampaignResults,
} from '../campaigns/campaign-stats';

const NOW = new Date('2026-12-23T10:00:00.000Z');
const LIVE = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const ENDED = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const GONE = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

function setup() {
  const prisma = {
    campaign: { findFirst: jest.fn().mockResolvedValue({ id: 'cmp1' }) },
    story: {
      findMany: jest.fn().mockResolvedValue([
        {
          id: LIVE,
          status: 'ACTIVE',
          mediaType: 'IMAGE',
          publishedAt: new Date('2026-12-23T08:00:00.000Z'),
          expiresAt: new Date('2026-12-24T08:00:00.000Z'),
          caption: 'شقة',
        },
        {
          id: ENDED,
          status: 'DELETED',
          mediaType: 'VIDEO',
          publishedAt: new Date('2026-12-21T08:00:00.000Z'),
          expiresAt: new Date('2026-12-22T08:00:00.000Z'),
          caption: null,
        },
      ]),
    },
    campaignStoryResult: {
      findMany: jest.fn().mockResolvedValue([
        {
          storyId: GONE,
          mediaType: 'IMAGE',
          publishedAt: new Date('2026-11-20T08:00:00.000Z'),
          views: 40,
          interested: 3,
          details: 2,
          questions: 1,
          votes: 0,
          viewings: 1,
        },
        // Saved on a retry while its row is still there: counted once
        {
          storyId: LIVE,
          mediaType: 'IMAGE',
          publishedAt: null,
          views: 999,
          interested: 999,
          details: 0,
          questions: 0,
          votes: 0,
          viewings: 0,
        },
      ]),
    },
    campaignViewer: {
      count: jest.fn().mockResolvedValueOnce(50).mockResolvedValueOnce(10),
    },
    lead: {
      groupBy: jest.fn().mockResolvedValue([
        { status: 'INTERESTED', _count: { _all: 4 } },
        { status: 'QUALIFIED', _count: { _all: 2 } },
        { status: 'CONVERTED', _count: { _all: 1 } },
      ]),
    },
    storyView: {
      groupBy: jest.fn().mockResolvedValue([
        { storyId: LIVE, _count: { _all: 12 } },
        { storyId: ENDED, _count: { _all: 8 } },
      ]),
    },
    storyEvent: {
      groupBy: jest.fn().mockResolvedValue([
        { storyId: LIVE, kind: 'INTERESTED', _count: { _all: 2 } },
        { storyId: LIVE, kind: 'DETAILS_REQUESTED', _count: { _all: 1 } },
        { storyId: LIVE, kind: 'QUESTION', _count: { _all: 2 } },
        { storyId: ENDED, kind: 'POLL_VOTE', _count: { _all: 5 } },
        { storyId: ENDED, kind: 'VIEWING_REQUESTED', _count: { _all: 1 } },
        // Not a number of this tab
        { storyId: ENDED, kind: 'CARD_TAPPED', _count: { _all: 9 } },
      ]),
    },
  };
  const service = new CampaignStatsService(prisma as unknown as PrismaService);
  return { prisma, service };
}

describe('E2: campaign analytics', () => {
  it("another business's campaign: 404, nothing counted", async () => {
    const { prisma, service } = setup();
    prisma.campaign.findFirst.mockResolvedValue(null);
    await expect(service.stats('biz', 'cmp1', NOW)).rejects.toThrow(
      NotFoundException,
    );
    expect(prisma.campaign.findFirst).toHaveBeenCalledWith({
      where: { id: 'cmp1', businessIdentityId: 'biz' },
      select: { id: true },
    });
    expect(prisma.story.findMany).not.toHaveBeenCalled();
  });

  it('live, deleted and gone stories; totals are the sum of the stories', async () => {
    const { prisma, service } = setup();
    const stats = await service.stats('biz', 'cmp1', NOW);
    expect(stats.stories).toEqual([
      expect.objectContaining({
        storyId: LIVE,
        state: 'LIVE',
        views: 12,
        interested: 2,
        inquiries: 3,
        votes: 0,
        viewings: 0,
      }),
      expect.objectContaining({
        storyId: ENDED,
        state: 'DELETED',
        views: 8,
        votes: 5,
        viewings: 1,
      }),
      expect.objectContaining({
        storyId: GONE,
        state: 'GONE',
        views: 40,
        interested: 3,
        inquiries: 3,
        viewings: 1,
      }),
    ]);
    const sum = (
      f: 'views' | 'interested' | 'inquiries' | 'votes' | 'viewings',
    ) => stats.stories.reduce((n, s) => n + s[f], 0);
    expect(stats).toMatchObject({
      reach: 50,
      engaged: 10,
      engagementRate: 0.2,
      views: sum('views'),
      interested: sum('interested'),
      inquiries: sum('inquiries'),
      votes: sum('votes'),
      viewings: sum('viewings'),
      leads: 7,
      qualified: 3,
      converted: 1,
    });
    expect(stats.views).toBe(60);
    // Only its own published stories; leads of this campaign and business
    expect(callArg<{ where: object }>(prisma.story.findMany).where).toEqual({
      campaignId: 'cmp1',
      identityId: 'biz',
      status: { in: ['ACTIVE', 'DELETED'] },
      publishedAt: { not: null },
    });
    expect(callArg<{ where: object }>(prisma.lead.groupBy).where).toEqual({
      campaignId: 'cmp1',
      businessIdentityId: 'biz',
    });
    expect(
      (prisma.campaignViewer.count.mock.calls as unknown[][])[1][0],
    ).toEqual({
      where: { campaignId: 'cmp1', engagedAt: { not: null } },
    });
  });

  it('a new campaign: all zero, no story queries', async () => {
    const { prisma, service } = setup();
    prisma.story.findMany.mockResolvedValue([]);
    prisma.campaignStoryResult.findMany.mockResolvedValue([]);
    prisma.campaignViewer.count.mockReset().mockResolvedValue(0);
    prisma.lead.groupBy.mockResolvedValue([]);
    const stats = await service.stats('biz', 'cmp1', NOW);
    expect(stats).toMatchObject({
      reach: 0,
      engagementRate: 0,
      views: 0,
      leads: 0,
    });
    expect(stats.stories).toEqual([]);
    expect(prisma.storyView.groupBy).not.toHaveBeenCalled();
  });
});

describe('E2: recording', () => {
  it('views: one row per campaign, none without one', async () => {
    const db = { campaignViewer: { createMany: jest.fn() } };
    await recordCampaignViewers(
      db as never,
      [{ campaignId: 'cmp1' }, { campaignId: null }, { campaignId: 'cmp1' }],
      'viewer',
      NOW,
    );
    expect(db.campaignViewer.createMany).toHaveBeenCalledWith({
      data: [
        { campaignId: 'cmp1', viewerIdentityId: 'viewer', firstViewedAt: NOW },
      ],
      skipDuplicates: true,
    });
    db.campaignViewer.createMany.mockClear();
    await recordCampaignViewers(
      db as never,
      [{ campaignId: null }],
      'viewer',
      NOW,
    );
    expect(db.campaignViewer.createMany).not.toHaveBeenCalled();
  });

  it('saving results: for the given rows, campaign stories only, a retry updates', async () => {
    const db = { $executeRaw: jest.fn() };
    await saveCampaignResults(db as never, []);
    expect(db.$executeRaw).not.toHaveBeenCalled();
    await saveCampaignResults(db as never, [LIVE, ENDED]);
    const [sql, ...values] = db.$executeRaw.mock.calls[0] as [
      string[],
      ...unknown[],
    ];
    const text = sql.join('?');
    expect(text).toContain('INSERT INTO "CampaignStoryResult"');
    expect(text).toContain('s."campaignId" IS NOT NULL');
    expect(text).toContain('ON CONFLICT ("campaignId", "storyId") DO UPDATE');
    expect(JSON.stringify(values)).toContain(LIVE);
    expect(JSON.stringify(values)).toContain(ENDED);
  });
});
