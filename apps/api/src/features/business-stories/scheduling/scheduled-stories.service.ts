import { assertReviewGate } from '../../stories/stories-publishing';
import { ConflictException, Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import { assertCleanContent } from '../../../core/content-filter/content-filter';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { lockKeys } from '../../identities/persona-rules';
import { StoriesMediaService } from '../../stories/stories-media.service';
import {
  invalidMedia,
  storyNotFound,
  storyStateChanged,
  uploadExpired,
} from '../../stories/stories.errors';
import {
  assertCanPublish,
  assertOwnListing,
  storyLockKey,
} from '../../stories/stories.rules';
import { StoriesService } from '../../stories/stories.service';
import {
  assertMatchForListing,
  resolveStoryAudience,
} from '../audience/story-audience.resolver';
import { assertEarlyAccess } from '../early-access/early-access';
import { campaignFor } from '../campaigns/campaign.rules';
import { investmentOf } from '../investment/investment.rules';
import { cleanOverlay } from '../templates/template.rules';
import { requirePriceDrop } from '../listings/price-drop.rules';
import {
  type RescheduleStoryDto,
  type ScheduledStoriesDto,
  type ScheduledStoryDto,
  type ScheduleOptions,
  type ScheduleStoryDto,
} from './schedule.dto';
import {
  checkPublishAt,
  failureOf,
  SCHEDULE_LIMITS,
  SCHEDULE_TEXT,
} from './schedule.rules';

type Actor = { userId: string; identityId: string };

const ROW_SELECT = {
  id: true,
  identityId: true,
  status: true,
  mediaType: true,
  mediaKey: true,
  posterKey: true,
  mediaBucket: true,
  mediaRegion: true,
  mediaDeletedAt: true,
  caption: true,
  publishAt: true,
  expiresAt: true,
  failureReason: true,
  schedule: { select: { options: true, claimedUntil: true } },
  // B7: a public copy has no files of its own until it goes live
  earlyAccessOfId: true,
  earlyAccessOf: {
    select: {
      mediaKey: true,
      posterKey: true,
      mediaBucket: true,
      mediaRegion: true,
      mediaDeletedAt: true,
    },
  },
} satisfies Prisma.StorySelect;

type Row = Prisma.StoryGetPayload<{ select: typeof ROW_SELECT }>;

/**
 * Business Stories F3 «جدولة», the author's side: an uploaded story is
 * checked as publish checks it (file, caption, listing, price drop,
 * audience) and waits as SCHEDULED until StorySchedulerService publishes
 * it at publishAt, checking everything again and working out the audience
 * then. The author lists them, moves one to another time or cancels it.
 */
@Injectable()
export class ScheduledStoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stories: StoriesService,
    private readonly media: StoriesMediaService,
  ) {}

  /**
   * Schedules an uploaded story (its slot, within the upload window).
   * Repeating it returns the scheduled story, as publish does.
   */
  async schedule(
    actor: Actor,
    id: string,
    dto: ScheduleStoryDto,
    now = new Date(),
  ): Promise<ScheduledStoryDto> {
    const { identityId } = actor;
    const story = await this.prisma.story.findUnique({
      where: { id },
      select: {
        id: true,
        identityId: true,
        status: true,
        mediaType: true,
        mediaKey: true,
        mediaBucket: true,
        mediaRegion: true,
        posterKey: true,
        posterSizeBytes: true,
        mediaContentType: true,
        mediaSizeBytes: true,
        expiresAt: true,
        failureReason: true,
        reviewState: true,
      },
    });
    if (
      !story ||
      story.identityId !== identityId ||
      story.status === 'DELETED'
    ) {
      throw storyNotFound();
    }
    if (story.status === 'SCHEDULED') return this.item(id, now);
    // F2: an editor's draft goes out only by its approval
    assertReviewGate(story.reviewState);
    if (story.status === 'ACTIVE') throw storyStateChanged();
    if (story.status === 'FAILED') {
      throw invalidMedia(story.failureReason, story.mediaType);
    }
    if (story.expiresAt <= now) throw uploadExpired();
    const publishAt = checkPublishAt(dto.publishAt, now);
    assertCleanContent(
      dto.caption,
      dto.poll?.question,
      ...(dto.poll?.options ?? []),
    );

    // Everything publish would refuse, refused now (and checked again at
    // publishAt): who may post, the ad, the price drop, the audience
    await assertCanPublish(this.prisma, identityId);
    let listingActive: boolean | undefined;
    if (dto.propertyId) {
      await assertOwnListing(this.prisma, dto.propertyId, identityId);
      const listing = await this.prisma.property.findUnique({
        where: { id: dto.propertyId },
        select: { status: true },
      });
      listingActive = listing?.status === 'ACTIVE';
    }
    if (dto.priceDrop) {
      await requirePriceDrop(this.prisma, dto.propertyId, identityId, now);
    }
    const investment = await investmentOf(this.prisma, dto, identityId);
    // E1: kept on the story now; it goes live in the campaign. A paused
    // campaign (E3) holds it until it resumes
    const campaign = await campaignFor(
      this.prisma,
      dto.campaignId,
      identityId,
      'scheduled',
    );
    assertMatchForListing(dto.audience, dto.propertyId);
    assertEarlyAccess(dto.earlyAccessHours, dto.audience);
    // Only to refuse an empty or foreign choice now; not kept: the people
    // are worked out at publishAt (decision 7's snapshot, taken then)
    if (dto.audience) {
      await resolveStoryAudience(this.prisma, identityId, dto.audience);
    }

    const check = await this.stories.verifyUploadedMedia(story, now);
    const options: ScheduleOptions = {
      ...(dto.propertyId ? { propertyId: dto.propertyId, listingActive } : {}),
      ...(dto.audience && dto.audience.mode !== 'EVERYONE'
        ? { audience: dto.audience }
        : {}),
      ...(dto.poll ? { poll: dto.poll } : {}),
      ...(dto.questionsEnabled ? { questionsEnabled: true } : {}),
      ...(dto.priceDrop ? { priceDrop: true } : {}),
      ...(investment ? { investment } : {}),
      ...(dto.overlay ? { overlay: cleanOverlay(dto.overlay) } : {}),
      ...(dto.earlyAccessHours
        ? { earlyAccessHours: dto.earlyAccessHours }
        : {}),
    };

    const count = await this.prisma.$transaction(async (tx) => {
      await lockKeys(tx, storyLockKey(identityId));
      const waiting = await tx.story.count({
        where: { identityId, status: 'SCHEDULED' },
      });
      if (waiting >= SCHEDULE_LIMITS.maxScheduled) {
        throw new ConflictException({
          statusCode: 409,
          message: SCHEDULE_TEXT.tooMany,
          code: 'STORY_SCHEDULE_LIMIT',
        });
      }
      const result = await tx.story.updateMany({
        // Still pending and still inside its upload window
        where: {
          id,
          status: 'PENDING',
          expiresAt: { gt: now },
          OR: [{ reviewState: null }, { reviewState: 'APPROVED' }],
        },
        data: {
          status: 'SCHEDULED',
          publishAt,
          expiresAt: publishAt,
          width: check.width,
          height: check.height,
          durationMs: check.durationMs,
          caption: dto.caption?.trim() || null,
          ...(campaign
            ? {
                campaignId: campaign.id,
                ...(campaign.paused ? { campaignPausedAt: now } : {}),
              }
            : {}),
        },
      });
      if (result.count === 0) return 0;
      await tx.storySchedule.create({
        data: {
          storyId: id,
          options: options as Prisma.InputJsonValue,
          createdByUserId: actor.userId,
        },
      });
      return result.count;
    });
    if (count === 0) {
      // A parallel request won (return it), or the slot ended meanwhile
      const current = await this.prisma.story.findUnique({
        where: { id },
        select: { status: true, expiresAt: true },
      });
      if (current?.status === 'PENDING' && current.expiresAt <= now) {
        throw uploadExpired();
      }
      if (current?.status !== 'SCHEDULED') throw storyStateChanged();
    }
    return this.item(id, now);
  }

  /** «مجدولة»: waiting stories, soonest first, then those that failed today. */
  async list(actor: Actor, now = new Date()): Promise<ScheduledStoriesDto> {
    const rows = await this.prisma.story.findMany({
      where: {
        identityId: actor.identityId,
        schedule: { isNot: null },
        OR: [
          { status: 'SCHEDULED' },
          { status: 'FAILED', expiresAt: { gt: now } },
        ],
      },
      select: ROW_SELECT,
      orderBy: [{ publishAt: 'asc' }, { id: 'asc' }],
      take: SCHEDULE_LIMITS.maxScheduled * 2,
    });
    const items = await Promise.all(rows.map((r) => this.toDto(r, now)));
    // Waiting ones first
    items.sort((a, b) =>
      a.status === b.status ? 0 : a.status === 'SCHEDULED' ? -1 : 1,
    );
    return {
      items,
      limits: {
        maxScheduled: SCHEDULE_LIMITS.maxScheduled,
        maxDaysAhead: SCHEDULE_LIMITS.maxAheadMs / (24 * 60 * 60 * 1000),
        minLeadMinutes: SCHEDULE_LIMITS.minLeadMs / (60 * 1000),
      },
    };
  }

  /**
   * Another time for a waiting story. Refused while an API instance is
   * publishing it; a run that started before is stopped by the revision.
   */
  async reschedule(
    actor: Actor,
    id: string,
    dto: RescheduleStoryDto,
    now = new Date(),
  ): Promise<ScheduledStoryDto> {
    const publishAt = checkPublishAt(dto.publishAt, now);
    await this.prisma.$transaction(async (tx) => {
      // The scheduler publishes under the same lock
      await lockKeys(tx, storyLockKey(actor.identityId));
      const story = await tx.story.findUnique({
        where: { id },
        select: {
          identityId: true,
          status: true,
          schedule: { select: { claimedUntil: true } },
        },
      });
      if (!story || story.identityId !== actor.identityId) {
        throw storyNotFound();
      }
      this.assertWaiting(story.status, story.schedule, now);
      const result = await tx.story.updateMany({
        where: { id, status: 'SCHEDULED' },
        data: { publishAt, expiresAt: publishAt },
      });
      if (result.count === 0) throw storyStateChanged();
      await tx.storySchedule.update({
        where: { storyId: id },
        data: {
          revision: { increment: 1 },
          claimedUntil: null,
          attempts: 0,
        },
      });
    });
    return this.item(id, now);
  }

  /**
   * «إلغاء الجدولة»: the story is deleted with its files, as deleting a
   * story is. A failed one is only taken off the list. A story that went
   * live meanwhile is a 409 (it's deleted from the studio, as any story).
   */
  async cancel(actor: Actor, id: string, now = new Date()): Promise<void> {
    const story = await this.prisma.story.findUnique({
      where: { id },
      select: {
        identityId: true,
        status: true,
        mediaKey: true,
        posterKey: true,
        mediaBucket: true,
        mediaRegion: true,
        schedule: { select: { claimedUntil: true } },
      },
    });
    if (!story || story.identityId !== actor.identityId || !story.schedule) {
      throw storyNotFound();
    }
    if (story.status === 'DELETED') return;
    if (story.status === 'FAILED') {
      await this.prisma.story.updateMany({
        where: { id, status: 'FAILED' },
        data: { expiresAt: now },
      });
      return;
    }
    this.assertWaiting(story.status, story.schedule, now);
    // One conditional change: the scheduler's publish (also conditional on
    // SCHEDULED) and this can't both happen
    const result = await this.prisma.story.updateMany({
      where: { id, status: 'SCHEDULED' },
      data: { status: 'DELETED', deletedAt: now, expiresAt: now },
    });
    if (result.count === 0) throw storyStateChanged();
    await this.stories.deleteMediaNow(id, this.media.keysOf(story), story, now);
  }

  private assertWaiting(
    status: string,
    schedule: { claimedUntil: Date | null } | null,
    now: Date,
  ): void {
    if (status === 'ACTIVE') {
      throw new ConflictException({
        statusCode: 409,
        message: SCHEDULE_TEXT.published,
        code: 'STORY_ALREADY_PUBLISHED',
      });
    }
    if (status !== 'SCHEDULED' || !schedule) {
      throw new ConflictException(SCHEDULE_TEXT.notScheduled);
    }
    if (schedule.claimedUntil && schedule.claimedUntil > now) {
      throw new ConflictException({
        statusCode: 409,
        message: SCHEDULE_TEXT.publishing,
        code: 'STORY_PUBLISHING',
      });
    }
  }

  private async item(id: string, now: Date): Promise<ScheduledStoryDto> {
    const row = await this.prisma.story.findUniqueOrThrow({
      where: { id },
      select: ROW_SELECT,
    });
    return this.toDto(row, now);
  }

  private async toDto(row: Row, now: Date): Promise<ScheduledStoryDto> {
    const options = (row.schedule?.options ?? {}) as ScheduleOptions;
    const waiting = row.status === 'SCHEDULED';
    // Hourly links (as the archive's): the author only, and never past
    // the story's time
    // A public copy (B7) shows its original's still: its own files are
    // copied only when it goes live
    const files = row.earlyAccessOfId
      ? row.earlyAccessOf && {
          ...row.earlyAccessOf,
          id: row.id,
          expiresAt: row.expiresAt,
        }
      : row;
    const links =
      waiting && files && !files.mediaDeletedAt
        ? await this.media.linksFor(files, now, { afterExpiry: true })
        : null;
    return {
      id: row.id,
      status: waiting ? 'SCHEDULED' : 'FAILED',
      publishAt: (row.publishAt ?? row.expiresAt).toISOString(),
      mediaType: row.mediaType,
      previewUrl: links
        ? row.mediaType === 'VIDEO'
          ? links.posterUrl
          : links.mediaUrl
        : null,
      previewUrlExpiresAt: links ? links.urlExpiresAt.toISOString() : null,
      caption: row.caption,
      linked: !!options.propertyId,
      private: !!options.audience,
      poll: !!options.poll,
      questions: !!options.questionsEnabled,
      priceDrop: !!options.priceDrop,
      investment: !!options.investment,
      earlyAccess: !!options.earlyAccessHours,
      publicCopy: !!row.earlyAccessOfId,
      failure: waiting ? null : failureOf(row.failureReason),
    };
  }
}
