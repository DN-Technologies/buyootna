import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma, StoryReviewState } from '@prisma/client';
import { NotificationType } from '@prisma/client';

import { assertCleanContent } from '../../../core/content-filter/content-filter';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { PushService } from '../../../core/push/push.service';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import { NotificationsService } from '../../notifications/notifications.service';
import { StoriesMediaService } from '../../stories/stories-media.service';
import {
  assertCanPublish,
  assertOwnListing,
} from '../../stories/stories.rules';
import { StoriesService } from '../../stories/stories.service';
import { TeamService } from './team.service';
import { REVIEW_LIMITS, REVIEW_TEXT } from './team.rules';

export interface ReviewHistoryItem {
  action: 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'CHANGES_REQUESTED';
  reason: string | null;
  // «أنت» in the app when it's the caller
  byMe: boolean;
  createdAt: string;
}

export interface ReviewItem {
  id: string;
  mediaType: 'IMAGE' | 'VIDEO';
  mediaUrl: string;
  posterUrl: string | null;
  caption: string | null;
  propertyId: string | null;
  // The editor's name (their customer profile), or null
  byName: string | null;
  submittedAt: string;
  history: ReviewHistoryItem[];
}

const DRAFT_SELECT = {
  id: true,
  identityId: true,
  status: true,
  reviewState: true,
  createdByUserId: true,
  mediaType: true,
  mediaKey: true,
  mediaBucket: true,
  mediaRegion: true,
  posterKey: true,
  posterSizeBytes: true,
  mediaContentType: true,
  mediaSizeBytes: true,
  expiresAt: true,
  caption: true,
  propertyId: true,
  createdAt: true,
} satisfies Prisma.StorySelect;

type Draft = Prisma.StoryGetPayload<{ select: typeof DRAFT_SELECT }>;

/** Who reviews: the owner on its persona, or an active manager. */
interface Reviewer {
  userId: string;
  businessId: string;
  ownerUserId: string;
}

/**
 * Business Stories F2 «مراجعة القصص». An editor uploads a draft (F1's
 * upload), sends it for review with its caption and listing; the owner or
 * a manager approves (it goes out now, the approval written with it),
 * rejects (its files go) or sends it back for changes (the editor sends it
 * again). Every step is in `StoryReview`. A draft in review or sent back
 * keeps its files for 72 hours; the cleanup removes it after that.
 */
@Injectable()
export class ReviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stories: StoriesService,
    private readonly media: StoriesMediaService,
    private readonly team: TeamService,
    private readonly notifications: NotificationsService,
    private readonly push: PushService,
  ) {}

  // ── The editor ───────────────────────────────────────────────────────

  async submit(
    user: RequestUser,
    businessId: string,
    storyId: string,
    dto: { caption?: string; propertyId?: string },
    now = new Date(),
  ): Promise<{ id: string; reviewState: StoryReviewState }> {
    const actor = await this.team.actor(user, businessId, 'submit');
    const story = await this.prisma.story.findFirst({
      where: {
        id: storyId,
        identityId: businessId,
        createdByUserId: user.userId,
      },
      select: DRAFT_SELECT,
    });
    if (!story) throw new NotFoundException();
    if (
      story.status !== 'PENDING' ||
      (story.reviewState !== null &&
        story.reviewState !== 'CHANGES_REQUESTED') ||
      story.expiresAt <= now
    ) {
      throw new ConflictException({
        statusCode: 409,
        message: REVIEW_TEXT.notDraft,
        code: 'STORY_NOT_DRAFT',
      });
    }
    assertCleanContent(dto.caption);
    await assertCanPublish(this.prisma, businessId);
    if (dto.propertyId) {
      await assertOwnListing(this.prisma, dto.propertyId, businessId);
    }
    // The file must be there before anyone is asked to look at it
    const check = await this.stories.verifyUploadedMedia(story, now);
    if (story.reviewState === null) {
      const waiting = await this.prisma.story.count({
        where: {
          identityId: businessId,
          status: 'PENDING',
          reviewState: { in: ['IN_REVIEW', 'CHANGES_REQUESTED'] },
        },
      });
      if (waiting >= REVIEW_LIMITS.maxWaiting) {
        throw new ConflictException({
          statusCode: 409,
          message: REVIEW_TEXT.tooMany,
          code: 'STORY_REVIEW_LIMIT',
        });
      }
    }
    const moved = await this.prisma.story.updateMany({
      where: { id: storyId, status: 'PENDING', reviewState: story.reviewState },
      data: {
        reviewState: 'IN_REVIEW',
        caption: dto.caption?.trim() || null,
        propertyId: dto.propertyId ?? null,
        width: check.width,
        height: check.height,
        durationMs: check.durationMs,
        expiresAt: new Date(now.getTime() + REVIEW_LIMITS.windowMs),
      },
    });
    if (moved.count === 0) {
      throw new ConflictException({
        statusCode: 409,
        message: REVIEW_TEXT.notDraft,
        code: 'STORY_NOT_DRAFT',
      });
    }
    await this.prisma.storyReview.create({
      data: {
        storyId,
        businessIdentityId: businessId,
        byUserId: user.userId,
        action: 'SUBMITTED',
      },
    });
    await this.tellReviewers(actor.ownerUserId, businessId, user.userId);
    return { id: storyId, reviewState: 'IN_REVIEW' };
  }

  // ── The reviewers ────────────────────────────────────────────────────

  /** The owner's queue, on its company or office persona. */
  async ownerQueue(
    owner: RequestUser,
    now = new Date(),
  ): Promise<ReviewItem[]> {
    return this.queue(this.ownerReviewer(owner), now);
  }

  /** A manager's queue for a business they're in. */
  async managerQueue(
    user: RequestUser,
    businessId: string,
    now = new Date(),
  ): Promise<ReviewItem[]> {
    return this.queue(await this.managerReviewer(user, businessId), now);
  }

  async decide(
    reviewer: Reviewer,
    storyId: string,
    decision: 'APPROVE' | 'REJECT' | 'CHANGES',
    reason: string | undefined,
    now = new Date(),
  ): Promise<{ id: string; reviewState: StoryReviewState }> {
    const story = await this.prisma.story.findFirst({
      where: { id: storyId, identityId: reviewer.businessId },
      select: DRAFT_SELECT,
    });
    if (!story || !story.createdByUserId) throw new NotFoundException();
    if (story.status !== 'PENDING' || story.reviewState !== 'IN_REVIEW') {
      // Repeating an approval returns the same answer
      if (decision === 'APPROVE' && story.reviewState === 'APPROVED') {
        return { id: storyId, reviewState: 'APPROVED' };
      }
      throw new ConflictException({
        statusCode: 409,
        message: REVIEW_TEXT.notInReview,
        code: 'STORY_NOT_IN_REVIEW',
      });
    }
    if (story.createdByUserId === reviewer.userId) {
      throw new ForbiddenException(REVIEW_TEXT.ownDraft);
    }
    const editorId = story.createdByUserId;

    if (decision === 'APPROVE') {
      // Every publish check again (limits, subscription, listing, file),
      // and the approval in the same transaction as going live
      await this.stories.publish(
        storyId,
        reviewer.businessId,
        {
          ...(story.caption ? { caption: story.caption } : {}),
          ...(story.propertyId ? { propertyId: story.propertyId } : {}),
        },
        now,
        { byUserId: reviewer.userId },
      );
      await this.tellEditor(editorId, 'APPROVED', null);
      return { id: storyId, reviewState: 'APPROVED' };
    }

    const why = reason?.trim() ?? '';
    if (
      why.length < REVIEW_LIMITS.reasonMin ||
      why.length > REVIEW_LIMITS.reasonMax
    ) {
      throw new BadRequestException(REVIEW_TEXT.reason);
    }
    assertCleanContent(why);
    const state: StoryReviewState =
      decision === 'REJECT' ? 'REJECTED' : 'CHANGES_REQUESTED';
    const moved = await this.prisma.$transaction(async (tx) => {
      const result = await tx.story.updateMany({
        where: { id: storyId, status: 'PENDING', reviewState: 'IN_REVIEW' },
        data:
          state === 'REJECTED'
            ? {
                status: 'FAILED',
                failureReason: 'rejected',
                reviewState: state,
                reviewedByUserId: reviewer.userId,
                expiresAt: now,
              }
            : {
                reviewState: state,
                reviewedByUserId: reviewer.userId,
                expiresAt: new Date(now.getTime() + REVIEW_LIMITS.windowMs),
              },
      });
      if (result.count === 0) return 0;
      await tx.storyReview.create({
        data: {
          storyId,
          businessIdentityId: reviewer.businessId,
          byUserId: reviewer.userId,
          action: state,
          reason: why,
        },
      });
      return result.count;
    });
    if (moved === 0) {
      throw new ConflictException({
        statusCode: 409,
        message: REVIEW_TEXT.notInReview,
        code: 'STORY_NOT_IN_REVIEW',
      });
    }
    if (state === 'REJECTED') {
      // Now if possible; otherwise the cleanup takes them
      await this.stories.deleteMediaNow(
        storyId,
        this.media.keysOf(story),
        story,
        now,
      );
    }
    await this.tellEditor(editorId, state, why);
    return { id: storyId, reviewState: state };
  }

  ownerReviewer(owner: RequestUser): Reviewer {
    if (owner.identityType !== 'COMPANY' && owner.identityType !== 'OFFICE') {
      throw new ForbiddenException();
    }
    return {
      userId: owner.userId,
      businessId: owner.identityId,
      ownerUserId: owner.userId,
    };
  }

  async managerReviewer(
    user: RequestUser,
    businessId: string,
  ): Promise<Reviewer> {
    const actor = await this.team.actor(user, businessId, 'review');
    return { userId: user.userId, businessId, ownerUserId: actor.ownerUserId };
  }

  /** A draft's history, oldest first (for its editor and its reviewers). */
  async history(
    storyIds: string[],
    viewerUserId: string,
  ): Promise<Map<string, ReviewHistoryItem[]>> {
    const rows = storyIds.length
      ? await this.prisma.storyReview.findMany({
          where: { storyId: { in: storyIds } },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          select: {
            storyId: true,
            action: true,
            reason: true,
            byUserId: true,
            createdAt: true,
          },
        })
      : [];
    const out = new Map<string, ReviewHistoryItem[]>();
    for (const r of rows) {
      const list = out.get(r.storyId) ?? [];
      if (list.length < REVIEW_LIMITS.history) {
        list.push({
          action: r.action as ReviewHistoryItem['action'],
          reason: r.reason,
          byMe: r.byUserId === viewerUserId,
          createdAt: r.createdAt.toISOString(),
        });
      }
      out.set(r.storyId, list);
    }
    return out;
  }

  // ── Helpers ──────────────────────────────────────────────────────────

  private async queue(reviewer: Reviewer, now: Date): Promise<ReviewItem[]> {
    const drafts = await this.prisma.story.findMany({
      where: {
        identityId: reviewer.businessId,
        status: 'PENDING',
        reviewState: 'IN_REVIEW',
        expiresAt: { gt: now },
      },
      // Sent longest ago first (its 72 hours started then)
      orderBy: [{ expiresAt: 'asc' }, { id: 'asc' }],
      take: REVIEW_LIMITS.maxWaiting,
      select: DRAFT_SELECT,
    });
    const editors = await this.prisma.identity.findMany({
      where: {
        userId: { in: [...new Set(drafts.map((d) => d.createdByUserId!))] },
        type: 'INDIVIDUAL',
      },
      select: { userId: true, individualData: { select: { name: true } } },
    });
    const history = await this.history(
      drafts.map((d) => d.id),
      reviewer.userId,
    );
    return Promise.all(
      drafts.map(async (d: Draft) => {
        const links = await this.media.linksFor(d, now);
        const steps = history.get(d.id) ?? [];
        return {
          id: d.id,
          mediaType: d.mediaType,
          mediaUrl: links.mediaUrl,
          posterUrl: links.posterUrl,
          caption: d.caption,
          propertyId: d.propertyId,
          byName:
            editors.find((e) => e.userId === d.createdByUserId)?.individualData
              ?.name ?? null,
          submittedAt:
            [...steps].reverse().find((s) => s.action === 'SUBMITTED')
              ?.createdAt ?? d.createdAt.toISOString(),
          history: steps,
        };
      }),
    );
  }

  /** The owner (on the business's persona) and the active managers. */
  private async tellReviewers(
    ownerUserId: string,
    businessId: string,
    editorId: string,
  ) {
    const managers = await this.prisma.businessMember.findMany({
      where: {
        businessIdentityId: businessId,
        status: 'ACTIVE',
        role: 'MANAGER',
      },
      select: { userId: true },
    });
    const notice = {
      title: REVIEW_TEXT.requestTitle,
      body: REVIEW_TEXT.requestBody,
    };
    const targets = [
      {
        userId: ownerUserId,
        identityId: businessId,
        route: '/stories/reviews',
      },
      ...managers
        .filter((m) => m.userId !== editorId)
        .map((m) => ({
          userId: m.userId,
          identityId: undefined,
          route: `/stories/reviews?businessId=${businessId}`,
        })),
    ];
    for (const t of targets) {
      await this.notify(
        t.userId,
        NotificationType.STORY_REVIEW_REQUEST,
        notice,
        t.route,
        t.identityId,
      );
    }
  }

  private async tellEditor(
    editorId: string,
    state: StoryReviewState,
    reason: string | null,
  ) {
    const notice =
      state === 'APPROVED'
        ? { title: REVIEW_TEXT.approvedTitle, body: REVIEW_TEXT.approvedBody }
        : state === 'REJECTED'
          ? { title: REVIEW_TEXT.rejectedTitle, body: reason ?? '' }
          : { title: REVIEW_TEXT.changesTitle, body: reason ?? '' };
    await this.notify(
      editorId,
      NotificationType.STORY_REVIEW_RESULT,
      notice,
      '/stories/memberships',
    );
  }

  private async notify(
    userId: string,
    type: NotificationType,
    notice: { title: string; body: string },
    route: string,
    identityId?: string,
  ) {
    await this.notifications.create({
      userId,
      type,
      ...notice,
      ...(identityId ? { identityId } : {}),
      data: { route, ...(identityId ? { identityId } : {}) },
    });
    const sessions = await this.prisma.session.findMany({
      where: { userId, pushToken: { not: null } },
      select: { pushToken: true },
    });
    await this.push.sendToTokens(
      sessions.map((s) => s.pushToken).filter((t): t is string => !!t),
      {
        ...notice,
        data: { type, route, ...(identityId ? { identityId } : {}) },
      },
    );
  }
}
