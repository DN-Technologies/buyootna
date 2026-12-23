import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { callArg } from '../../stories/tests/test-utils';
import { assertReviewGate } from '../../stories/stories-publishing';
import {
  BIZ,
  membership,
  NOW,
  owner,
  setup,
  STORY,
  user,
} from './team.harness';

// Who may post and whose listing it is: the stories rules' own tests
jest.mock('../../stories/stories.rules', () => ({
  ...jest.requireActual<object>('../../stories/stories.rules'),
  assertCanPublish: jest.fn(),
  assertOwnListing: jest.fn(),
}));

const editor = user({ userId: 'u-editor' });
const draft = (over: Record<string, unknown> = {}) => ({
  id: STORY,
  identityId: BIZ,
  status: 'PENDING',
  reviewState: null,
  createdByUserId: 'u-editor',
  mediaType: 'IMAGE',
  mediaKey: 'k1',
  mediaBucket: null,
  mediaRegion: null,
  posterKey: null,
  posterSizeBytes: null,
  mediaContentType: 'image/jpeg',
  mediaSizeBytes: 100,
  expiresAt: new Date(NOW.getTime() + 60_000),
  caption: null,
  propertyId: null,
  createdAt: NOW,
  ...over,
});

function editorSetup() {
  const h = setup();
  h.prisma.businessMember.findUnique.mockResolvedValue(
    membership({ role: 'EDITOR' }),
  );
  h.prisma.story.findFirst.mockResolvedValue(draft());
  h.prisma.story.updateMany.mockResolvedValue({ count: 1 });
  (
    h.prisma as unknown as { businessMember: { findMany: jest.Mock } }
  ).businessMember.findMany.mockResolvedValue([{ userId: 'u-manager' }]);
  return h;
}

describe('F2: the publish gate', () => {
  it("an editor's draft goes out only by an approval of a draft in review", () => {
    expect(() => assertReviewGate(null)).not.toThrow();
    expect(() => assertReviewGate('APPROVED')).not.toThrow();
    for (const state of [
      'IN_REVIEW',
      'CHANGES_REQUESTED',
      'REJECTED',
    ] as const) {
      expect(() => assertReviewGate(state)).toThrow(ConflictException);
    }
    expect(() =>
      assertReviewGate('IN_REVIEW', { byUserId: 'u1' }),
    ).not.toThrow();
    expect(() => assertReviewGate(null, { byUserId: 'u1' })).toThrow(
      ConflictException,
    );
    expect(() =>
      assertReviewGate('CHANGES_REQUESTED', { byUserId: 'u1' }),
    ).toThrow(ConflictException);
  });
});

describe('F2: an editor sends a draft', () => {
  it('their own pending upload: file checked, kept 72 hours, logged, reviewers told', async () => {
    const { reviews, prisma, stories, notifications } = editorSetup();
    await expect(
      reviews.submit(editor, BIZ, STORY, { caption: 'شقة جديدة' }, NOW),
    ).resolves.toEqual({ id: STORY, reviewState: 'IN_REVIEW' });
    expect(callArg<{ where: object }>(prisma.story.findFirst).where).toEqual({
      id: STORY,
      identityId: BIZ,
      createdByUserId: 'u-editor',
    });
    expect(stories.verifyUploadedMedia).toHaveBeenCalled();
    const update = callArg<{ where: object; data: Record<string, unknown> }>(
      prisma.story.updateMany,
    );
    expect(update.where).toEqual({
      id: STORY,
      status: 'PENDING',
      reviewState: null,
    });
    expect(update.data).toMatchObject({
      reviewState: 'IN_REVIEW',
      caption: 'شقة جديدة',
      expiresAt: new Date(NOW.getTime() + 72 * 3600_000),
    });
    expect(prisma.storyReview.create).toHaveBeenCalledWith({
      data: {
        storyId: STORY,
        businessIdentityId: BIZ,
        byUserId: 'u-editor',
        action: 'SUBMITTED',
      },
    });
    // The owner (as the business) and the manager
    const told = notifications.create.mock.calls.map(
      (c: unknown[]) => c[0] as { userId: string; identityId?: string },
    );
    expect(told.map((t) => [t.userId, t.identityId])).toEqual([
      ['u-owner', BIZ],
      ['u-manager', undefined],
    ]);
  });

  it("another member's draft: 404; a draft already in review, live or expired: 409", async () => {
    const { reviews, prisma } = editorSetup();
    prisma.story.findFirst.mockResolvedValueOnce(null);
    await expect(reviews.submit(editor, BIZ, STORY, {}, NOW)).rejects.toThrow(
      NotFoundException,
    );
    for (const over of [
      { reviewState: 'IN_REVIEW' },
      { status: 'ACTIVE' },
      { expiresAt: new Date(NOW.getTime() - 1) },
    ]) {
      prisma.story.findFirst.mockResolvedValueOnce(draft(over));
      await expect(reviews.submit(editor, BIZ, STORY, {}, NOW)).rejects.toThrow(
        ConflictException,
      );
    }
  });

  it('sent back for changes: sent again (no new limit count)', async () => {
    const { reviews, prisma } = editorSetup();
    prisma.story.findFirst.mockResolvedValueOnce(
      draft({ reviewState: 'CHANGES_REQUESTED' }),
    );
    await reviews.submit(editor, BIZ, STORY, { caption: 'بعد التعديل' }, NOW);
    expect(prisma.story.count).not.toHaveBeenCalled();
    expect(callArg<{ where: object }>(prisma.story.updateMany).where).toEqual({
      id: STORY,
      status: 'PENDING',
      reviewState: 'CHANGES_REQUESTED',
    });
  });

  it('10 drafts waiting already: 409', async () => {
    const { reviews, prisma } = editorSetup();
    prisma.story.count.mockResolvedValueOnce(10);
    await expect(reviews.submit(editor, BIZ, STORY, {}, NOW)).rejects.toThrow(
      '10 قصص',
    );
  });

  it('a manager does not send drafts (they publish)', async () => {
    const { reviews, prisma } = editorSetup();
    prisma.businessMember.findUnique.mockResolvedValue(membership());
    await expect(reviews.submit(editor, BIZ, STORY, {}, NOW)).rejects.toThrow(
      ForbiddenException,
    );
  });
});

describe('F2: reviewing', () => {
  const inReview = () =>
    draft({ reviewState: 'IN_REVIEW', caption: 'نص', propertyId: 'p1' });

  it('approve: published through every publish check, with the approval', async () => {
    const { reviews, prisma, stories, notifications } = setup();
    prisma.story.findFirst.mockResolvedValue(inReview());
    await expect(
      reviews.decide(
        reviews.ownerReviewer(owner),
        STORY,
        'APPROVE',
        undefined,
        NOW,
      ),
    ).resolves.toEqual({ id: STORY, reviewState: 'APPROVED' });
    expect(stories.publish).toHaveBeenCalledWith(
      STORY,
      BIZ,
      { caption: 'نص', propertyId: 'p1' },
      NOW,
      { byUserId: 'u-owner' },
    );
    expect(notifications.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'u-editor',
        type: 'STORY_REVIEW_RESULT',
      }),
    );
  });

  it('reject: a reason, the story fails, its files go, logged', async () => {
    const { reviews, prisma, stories } = setup();
    prisma.story.findFirst.mockResolvedValue(inReview());
    prisma.story.updateMany.mockResolvedValue({ count: 1 });
    await reviews.decide(
      reviews.ownerReviewer(owner),
      STORY,
      'REJECT',
      'الصورة غير واضحة',
      NOW,
    );
    const update = callArg<{ where: object; data: Record<string, unknown> }>(
      prisma.story.updateMany,
    );
    expect(update.where).toEqual({
      id: STORY,
      status: 'PENDING',
      reviewState: 'IN_REVIEW',
    });
    expect(update.data).toMatchObject({
      status: 'FAILED',
      reviewState: 'REJECTED',
      reviewedByUserId: 'u-owner',
    });
    expect(prisma.storyReview.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'REJECTED',
        reason: 'الصورة غير واضحة',
      }) as unknown,
    });
    expect(stories.deleteMediaNow).toHaveBeenCalled();
    expect(stories.publish).not.toHaveBeenCalled();
  });

  it('changes: sent back, kept 72 more hours, nothing published', async () => {
    const { reviews, prisma, stories } = setup();
    prisma.story.findFirst.mockResolvedValue(inReview());
    prisma.story.updateMany.mockResolvedValue({ count: 1 });
    await reviews.decide(
      reviews.ownerReviewer(owner),
      STORY,
      'CHANGES',
      'غيّر النص',
      NOW,
    );
    expect(
      callArg<{ data: Record<string, unknown> }>(prisma.story.updateMany).data,
    ).toEqual({
      reviewState: 'CHANGES_REQUESTED',
      reviewedByUserId: 'u-owner',
      expiresAt: new Date(NOW.getTime() + 72 * 3600_000),
    });
    expect(stories.publish).not.toHaveBeenCalled();
    expect(stories.deleteMediaNow).not.toHaveBeenCalled();
  });

  it('no reason, or a draft not in review: refused; approving twice answers the same', async () => {
    const { reviews, prisma } = setup();
    prisma.story.findFirst.mockResolvedValue(inReview());
    const r = reviews.ownerReviewer(owner);
    await expect(reviews.decide(r, STORY, 'REJECT', ' ', NOW)).rejects.toThrow(
      'السبب',
    );
    prisma.story.findFirst.mockResolvedValue(
      draft({ reviewState: 'CHANGES_REQUESTED' }),
    );
    await expect(
      reviews.decide(r, STORY, 'APPROVE', undefined, NOW),
    ).rejects.toThrow(ConflictException);
    prisma.story.findFirst.mockResolvedValue(
      draft({ status: 'ACTIVE', reviewState: 'APPROVED' }),
    );
    await expect(
      reviews.decide(r, STORY, 'APPROVE', undefined, NOW),
    ).resolves.toEqual({
      id: STORY,
      reviewState: 'APPROVED',
    });
  });

  it("another business's or the owner's own story: 404", async () => {
    const { reviews, prisma } = setup();
    prisma.story.findFirst.mockResolvedValue(null);
    await expect(
      reviews.decide(
        reviews.ownerReviewer(owner),
        STORY,
        'APPROVE',
        undefined,
        NOW,
      ),
    ).rejects.toThrow(NotFoundException);
    prisma.story.findFirst.mockResolvedValue(
      draft({ reviewState: 'IN_REVIEW', createdByUserId: null }),
    );
    await expect(
      reviews.decide(
        reviews.ownerReviewer(owner),
        STORY,
        'APPROVE',
        undefined,
        NOW,
      ),
    ).rejects.toThrow(NotFoundException);
  });

  it('a manager reviews; never their own draft; an editor or a customer persona cannot', async () => {
    const { reviews, prisma } = setup();
    const manager = await reviews.managerReviewer(user(), BIZ);
    prisma.story.findFirst.mockResolvedValue(
      draft({ reviewState: 'IN_REVIEW', createdByUserId: 'u-member' }),
    );
    await expect(
      reviews.decide(manager, STORY, 'APPROVE', undefined, NOW),
    ).rejects.toThrow(ForbiddenException);
    prisma.businessMember.findUnique.mockResolvedValue(
      membership({ role: 'EDITOR' }),
    );
    await expect(reviews.managerReviewer(user(), BIZ)).rejects.toThrow(
      ForbiddenException,
    );
    expect(() => reviews.ownerReviewer(user())).toThrow(ForbiddenException);
  });

  it('the queue: drafts in review only, with a link to the file and the history', async () => {
    const { reviews, prisma, media } = setup();
    prisma.story.findMany.mockResolvedValue([inReview()]);
    (
      prisma as unknown as { identity: { findMany: jest.Mock } }
    ).identity.findMany = jest
      .fn()
      .mockResolvedValue([
        { userId: 'u-editor', individualData: { name: 'سارة' } },
      ]);
    prisma.storyReview.findMany.mockResolvedValue([
      {
        storyId: STORY,
        action: 'SUBMITTED',
        reason: null,
        byUserId: 'u-editor',
        createdAt: NOW,
      },
    ]);
    const queue = await reviews.ownerQueue(owner, NOW);
    expect(callArg<{ where: object }>(prisma.story.findMany).where).toEqual({
      identityId: BIZ,
      status: 'PENDING',
      reviewState: 'IN_REVIEW',
      expiresAt: { gt: NOW },
    });
    expect(media.linksFor).toHaveBeenCalled();
    expect(queue).toEqual([
      expect.objectContaining({
        id: STORY,
        mediaUrl: 'https://cdn/s.jpg',
        caption: 'نص',
        byName: 'سارة',
        submittedAt: NOW.toISOString(),
        history: [
          {
            action: 'SUBMITTED',
            reason: null,
            byMe: false,
            createdAt: NOW.toISOString(),
          },
        ],
      }),
    ]);
  });
});

describe('F2: an editor deletes drafts only', () => {
  it('a live story of theirs: 403; a draft: deleted', async () => {
    const { teamStories, prisma, stories } = setup();
    prisma.businessMember.findUnique.mockResolvedValue(
      membership({ role: 'EDITOR' }),
    );
    prisma.story.findFirst.mockResolvedValueOnce({ status: 'ACTIVE' });
    await expect(teamStories.remove(editor, BIZ, STORY, NOW)).rejects.toThrow(
      ForbiddenException,
    );
    prisma.story.findFirst.mockResolvedValueOnce({ status: 'PENDING' });
    await teamStories.remove(editor, BIZ, STORY, NOW);
    expect(stories.remove).toHaveBeenCalledWith(STORY, BIZ, NOW);
  });
});
