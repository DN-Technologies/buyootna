/** Business Stories F1/F2: the team services over mocked Prisma. */
import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { PushService } from '../../../core/push/push.service';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import type { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import type { NotificationsService } from '../../notifications/notifications.service';
import type { StoriesService } from '../../stories/stories.service';
import type { StoriesMediaService } from '../../stories/stories-media.service';
import { TeamStoriesService } from '../team/team-stories.service';
import { ReviewService } from '../team/review.service';
import { TeamService } from '../team/team.service';

export const BIZ = '11111111-1111-4111-8111-111111111111';
export const MEMBER_ID = '22222222-2222-4222-8222-222222222222';
export const STORY = '33333333-3333-4333-8333-333333333333';
export const NOW = new Date('2026-12-24T10:00:00.000Z');

export const user = (over: Partial<RequestUser> = {}): RequestUser =>
  ({
    userId: 'u-member',
    identityId: 'member-individual',
    identityType: 'INDIVIDUAL',
    ...over,
  }) as RequestUser;
export const owner = user({
  userId: 'u-owner',
  identityId: BIZ,
  identityType: 'OFFICE',
});

export const membership = (over: Record<string, unknown> = {}) => ({
  id: MEMBER_ID,
  role: 'MANAGER',
  status: 'ACTIVE',
  business: {
    type: 'OFFICE',
    userId: 'u-owner',
    user: { isDisabled: false, isBlocked: false },
  },
  ...over,
});

export function setup() {
  const prisma = {
    $transaction: jest.fn(),
    businessMember: {
      findUnique: jest.fn().mockResolvedValue(membership()),
      findFirst: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn().mockResolvedValue({ id: MEMBER_ID }),
      update: jest.fn().mockResolvedValue({ id: MEMBER_ID }),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    businessMemberEvent: {
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
    },
    user: { findFirst: jest.fn() },
    identity: {
      findUnique: jest.fn().mockResolvedValue({
        officeData: { name: 'مكتب النخبة', logoUrl: null },
      }),
    },
    session: { findMany: jest.fn().mockResolvedValue([{ pushToken: 'tok' }]) },
    story: {
      findFirst: jest.fn().mockResolvedValue({ id: STORY }),
      findMany: jest.fn().mockResolvedValue([]),
      updateMany: jest.fn(),
      groupBy: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
    },
    storyReview: {
      create: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
    },
  };
  prisma.$transaction.mockImplementation((arg: unknown) =>
    typeof arg === 'function'
      ? (arg as (tx: typeof prisma) => unknown)(prisma)
      : Promise.all(arg as unknown[]),
  );
  const flags = { isEnabled: jest.fn().mockResolvedValue(true) };
  const notifications = { create: jest.fn() };
  const push = { sendToTokens: jest.fn() };
  const team = new TeamService(
    prisma as unknown as PrismaService,
    flags as unknown as FeatureFlagsService,
    notifications as unknown as NotificationsService,
    push as unknown as PushService,
  );
  const stories = {
    createSlots: jest.fn().mockResolvedValue([{ storyId: STORY }]),
    publish: jest.fn().mockResolvedValue({ id: STORY }),
    remove: jest.fn(),
    verifyUploadedMedia: jest
      .fn()
      .mockResolvedValue({ width: 1080, height: 1920, durationMs: null }),
    deleteMediaNow: jest.fn(),
  };
  const media = {
    linksFor: jest.fn().mockResolvedValue({
      mediaUrl: 'https://cdn/s.jpg',
      posterUrl: null,
      urlExpiresAt: new Date('2026-12-25T00:00:00.000Z'),
    }),
    keysOf: jest.fn().mockReturnValue(['k1']),
  };
  const reviews = new ReviewService(
    prisma as unknown as PrismaService,
    stories as unknown as StoriesService,
    media as unknown as StoriesMediaService,
    team,
    notifications as unknown as NotificationsService,
    push as unknown as PushService,
  );
  const teamStories = new TeamStoriesService(
    prisma as unknown as PrismaService,
    stories as unknown as StoriesService,
    team,
    reviews,
  );
  return {
    prisma,
    flags,
    notifications,
    push,
    team,
    stories,
    media,
    reviews,
    teamStories,
  };
}
