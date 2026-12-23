import { HttpException, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { NotificationType, Prisma } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { PushService } from '../../../core/push/push.service';
import { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import { lockKeys } from '../../identities/persona-rules';
import { NotificationsService } from '../../notifications/notifications.service';
import { StoriesMediaService } from '../../stories/stories-media.service';
import { activateStory } from '../../stories/stories-publishing';
import {
  assertCanPublish,
  assertOwnListing,
  assertWithinLimits,
  storyLockKey,
} from '../../stories/stories.rules';
import { StoriesService } from '../../stories/stories.service';
import {
  assertMatchForListing,
  type ResolvedAudience,
  resolveStoryAudience,
} from '../audience/story-audience.resolver';
import { BUSINESS_STORIES_FLAG } from '../business-stories.flag';
import { addPublicCopy } from '../early-access/early-access';
import { requireInvestmentListing } from '../investment/investment.rules';
import { requirePriceDrop } from '../listings/price-drop.rules';
import type { ScheduleOptions } from './schedule.dto';
import {
  FAILURE_TEXT,
  failureCode,
  type FailureReason,
  SCHEDULE_LIMITS,
  SCHEDULE_TEXT,
  ScheduleFailure,
} from './schedule.rules';

/** A story this instance claimed: its id and the revision it claimed. */
export interface ClaimedStory {
  storyId: string;
  revision: number;
  attempts: number;
}

export type PublishOutcome = 'published' | 'failed' | 'skipped' | 'retry';

export interface TickResult {
  claimed: number;
  published: number;
  failed: number;
  skipped: number;
  retry: number;
}

/** Where the failure notice leads: a new story (the old one's files are gone). */
export const SCHEDULE_FAILED_ROUTE = '/stories/new';

const STORY_SELECT = {
  id: true,
  identityId: true,
  status: true,
  publishAt: true,
  caption: true,
  mediaKey: true,
  posterKey: true,
  mediaBucket: true,
  mediaRegion: true,
  identity: {
    select: {
      userId: true,
      user: { select: { isDisabled: true, isBlocked: true } },
    },
  },
  schedule: { select: { options: true, revision: true, attempts: true } },
  // B7: a public copy takes its files from its original when it goes live
  earlyAccessOfId: true,
  earlyAccessOf: {
    select: {
      status: true,
      mediaKey: true,
      posterKey: true,
      mediaBucket: true,
      mediaRegion: true,
      mediaDeletedAt: true,
    },
  },
} satisfies Prisma.StorySelect;

type DueStory = Prisma.StoryGetPayload<{ select: typeof STORY_SELECT }>;

interface Prepared {
  options: ScheduleOptions;
  drop: { oldPrice: number; newPrice: number } | null;
  audience: ResolvedAudience | null;
}

/**
 * Business Stories F3: publishes scheduled stories when their time comes.
 * Every minute each API instance claims a batch of due stories (a lease
 * written with one conditional UPDATE … FOR UPDATE SKIP LOCKED, so two
 * instances never take the same row), then for each one checks again what
 * publish checks (account, approval, subscription, the flag, the ad, the
 * price drop), works out its audience now, and makes it live under the
 * profile's lock after counting the limits there. The final change is
 * conditional on the story still being SCHEDULED at the claimed revision,
 * so a story is published at most once, whatever runs where. A failure
 * that won't go away marks it FAILED with why and tells its author; a
 * crash leaves the lease to run out and the next tick tries again (late,
 * not lost, up to SCHEDULE_LIMITS.maxLateMs).
 */
@Injectable()
export class StorySchedulerService {
  private readonly logger = new Logger(StorySchedulerService.name);
  // One tick at a time in this process (other instances are kept apart by
  // the claim)
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly stories: StoriesService,
    private readonly media: StoriesMediaService,
    private readonly flags: FeatureFlagsService,
    private readonly notifications: NotificationsService,
    private readonly push: PushService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async tick(now = new Date()): Promise<TickResult> {
    const result: TickResult = {
      claimed: 0,
      published: 0,
      failed: 0,
      skipped: 0,
      retry: 0,
    };
    if (this.running) return result;
    this.running = true;
    try {
      for (let i = 0; i < SCHEDULE_LIMITS.batchesPerTick; i++) {
        const claimed = await this.claim(now);
        result.claimed += claimed.length;
        for (const c of claimed) {
          result[await this.publishOne(c, now)] += 1;
        }
        if (claimed.length < SCHEDULE_LIMITS.batch) break;
      }
    } catch (error) {
      this.logger.error('Scheduled stories tick failed', error as Error);
    } finally {
      this.running = false;
    }
    if (result.claimed) {
      this.logger.log(
        `Scheduled stories: ${result.published} published, ${result.failed} failed, ${result.retry} to retry, ${result.skipped} skipped`,
      );
    }
    return result;
  }

  /**
   * Leases due stories to this instance. Rows another instance holds (a
   * live lease, or locked by its claim right now) are skipped.
   */
  async claim(now: Date): Promise<ClaimedStory[]> {
    const until = new Date(now.getTime() + SCHEDULE_LIMITS.claimMs);
    return this.prisma.$queryRaw<ClaimedStory[]>`
      UPDATE "StorySchedule" AS sc
      SET "claimedUntil" = ${until}, attempts = sc.attempts + 1,
          "updatedAt" = ${now}
      WHERE sc."storyId" IN (
        SELECT due."storyId"
        FROM "StorySchedule" AS due
        JOIN "Story" AS s ON s.id = due."storyId"
        WHERE s.status = 'SCHEDULED'
          AND s."publishAt" <= ${now}
          -- E3: held while its campaign is paused
          AND s."campaignPausedAt" IS NULL
          AND (due."claimedUntil" IS NULL OR due."claimedUntil" < ${now})
        ORDER BY s."publishAt" ASC
        LIMIT ${SCHEDULE_LIMITS.batch}
        FOR UPDATE OF due SKIP LOCKED
      )
      AND (sc."claimedUntil" IS NULL OR sc."claimedUntil" < ${now})
      RETURNING sc."storyId" AS "storyId", sc.revision AS revision,
                sc.attempts AS attempts`;
  }

  /** Publishes one claimed story, or fails it with why. Never throws. */
  async publishOne(c: ClaimedStory, now: Date): Promise<PublishOutcome> {
    let story: DueStory | null = null;
    try {
      story = await this.prisma.story.findUnique({
        where: { id: c.storyId },
        select: STORY_SELECT,
      });
      // Cancelled, moved to a later time, or published by another run
      if (
        !story ||
        story.status !== 'SCHEDULED' ||
        !story.schedule ||
        story.schedule.revision !== c.revision ||
        !story.publishAt ||
        story.publishAt > now
      ) {
        return 'skipped';
      }
      const prepared = await this.prepare(story, now);
      await this.copyOriginalFiles(story);
      const count = await this.prisma.$transaction(async (tx) => {
        await lockKeys(tx, storyLockKey(story!.identityId));
        // Moved while this ran: the revision tells (moving takes this lock)
        const current = await tx.storySchedule.findUnique({
          where: { storyId: c.storyId },
          select: { revision: true },
        });
        if (current?.revision !== c.revision) return 0;
        await this.orFail(
          'limit',
          assertWithinLimits(tx, story!.identityId, now),
        );
        const activated = await activateStory(tx, {
          id: c.storyId,
          from: { status: 'SCHEDULED' },
          caption: story!.caption,
          propertyId: prepared.options.propertyId,
          poll: prepared.options.poll,
          questionsEnabled: prepared.options.questionsEnabled,
          drop: prepared.drop,
          investment: prepared.options.investment ?? null,
          overlay: prepared.options.overlay ?? null,
          audience: prepared.audience,
          now,
        });
        // B7: scheduled with «وصول مبكر» (so private): its public copy
        if (
          activated &&
          prepared.options.earlyAccessHours &&
          prepared.audience
        ) {
          await addPublicCopy(tx, this.media, {
            originalId: c.storyId,
            hours: prepared.options.earlyAccessHours,
            choices: prepared.options,
            now,
          });
        }
        return activated;
      });
      if (count === 0) return 'skipped';
      await this.prisma.storySchedule.update({
        where: { storyId: c.storyId },
        data: { claimedUntil: null },
      });
      return 'published';
    } catch (error) {
      if (story && error instanceof ScheduleFailure) {
        return this.fail(story, error.reason, now);
      }
      this.logger.error(
        `Scheduled story ${c.storyId} not published (attempt ${c.attempts})`,
        error as Error,
      );
      // The lease runs out and the next tick tries again, a few times
      if (story && c.attempts >= SCHEDULE_LIMITS.maxAttempts) {
        return this.fail(story, 'error', now);
      }
      return 'retry';
    }
  }

  /**
   * Everything publish checks, checked again now, and the audience worked
   * out now (a client added to a list since is in it; one who left isn't).
   * Throws a ScheduleFailure saying why it can't go out.
   */
  private async prepare(story: DueStory, now: Date): Promise<Prepared> {
    const { identityId } = story;
    const options = (story.schedule?.options ?? {}) as ScheduleOptions;
    if (
      story.publishAt &&
      now.getTime() - story.publishAt.getTime() > SCHEDULE_LIMITS.maxLateMs
    ) {
      throw new ScheduleFailure('late');
    }
    const user = story.identity.user;
    if (user.isDisabled || user.isBlocked) {
      throw new ScheduleFailure('account');
    }
    // The flag is the feature's kill switch: off for the business, nothing
    // it scheduled goes out
    if (
      !(await this.flags.isEnabled(
        BUSINESS_STORIES_FLAG,
        story.identity.userId,
      ))
    ) {
      throw new ScheduleFailure('unavailable');
    }
    try {
      await assertCanPublish(this.prisma, identityId);
    } catch (error) {
      if (!(error instanceof HttpException)) throw error;
      const code = (error.getResponse() as { code?: string })?.code;
      throw new ScheduleFailure(
        code === 'SUBSCRIPTION_REQUIRED' ? 'subscription' : 'approval',
      );
    }
    if (options.propertyId) {
      await this.orFail(
        'listing',
        this.assertListing(options.propertyId, identityId, options),
      );
    } else if (options.priceDrop) {
      throw new ScheduleFailure('priceDrop');
    }
    // B8: still a live sale ad of the author's (its price is shown)
    if (options.investment) {
      await this.orFail(
        'investment',
        requireInvestmentListing(this.prisma, options.propertyId, identityId),
      );
    }
    const drop = options.priceDrop
      ? await this.orFail(
          'priceDrop',
          requirePriceDrop(this.prisma, options.propertyId, identityId, now),
        )
      : null;
    let audience: ResolvedAudience | null = null;
    const choice = options.audience;
    if (choice) {
      audience = await this.orFail(
        'audience',
        (async () => {
          assertMatchForListing(choice, options.propertyId);
          return resolveStoryAudience(this.prisma, identityId, choice);
        })(),
      );
    }
    return {
      options,
      drop: drop ? { oldPrice: drop.oldPrice, newPrice: drop.newPrice } : null,
      audience,
    };
  }

  /**
   * B7: a public copy gets its original's files now, copied on S3's side to
   * its own keys (so each story's files live and go with it alone). Its
   * original deleted meanwhile: it fails. Repeating it just copies again.
   */
  private async copyOriginalFiles(story: DueStory): Promise<void> {
    if (!story.earlyAccessOfId) return;
    const original = story.earlyAccessOf;
    if (!original || original.status === 'DELETED' || original.mediaDeletedAt) {
      throw new ScheduleFailure('original');
    }
    const storage = this.media.storageFor(original);
    await storage.copyKey(original.mediaKey, story.mediaKey);
    if (original.posterKey && story.posterKey) {
      await storage.copyKey(original.posterKey, story.posterKey);
    }
  }

  /** The ad: still the author's, and still live if it was live then. */
  private async assertListing(
    propertyId: string,
    identityId: string,
    options: ScheduleOptions,
  ): Promise<void> {
    await assertOwnListing(this.prisma, propertyId, identityId);
    if (options.listingActive) {
      const listing = await this.prisma.property.findUnique({
        where: { id: propertyId },
        select: { status: true },
      });
      if (listing?.status !== 'ACTIVE') throw new ScheduleFailure('listing');
    }
  }

  /** An HTTP refusal (400, 403, 404, 409, 429) becomes this failure. */
  private async orFail<T>(reason: FailureReason, work: Promise<T>): Promise<T> {
    try {
      return await work;
    } catch (error) {
      if (error instanceof HttpException) throw new ScheduleFailure(reason);
      throw error;
    }
  }

  /**
   * Marks it FAILED with why (only if it's still waiting), deletes its
   * files and tells its author. It stays in «مجدولة» for a day.
   */
  private async fail(
    story: DueStory,
    reason: FailureReason,
    now: Date,
  ): Promise<PublishOutcome> {
    try {
      const result = await this.prisma.story.updateMany({
        where: { id: story.id, status: 'SCHEDULED' },
        data: {
          status: 'FAILED',
          failureReason: failureCode(reason),
          expiresAt: new Date(now.getTime() + SCHEDULE_LIMITS.failedShownMs),
        },
      });
      if (result.count === 0) return 'skipped';
      await this.prisma.storySchedule.update({
        where: { storyId: story.id },
        data: { failedAt: now, claimedUntil: null },
      });
      // Best effort: the hourly cleanup retries a failed story's files
      try {
        await this.stories.deleteMediaNow(
          story.id,
          this.media.keysOf(story),
          story,
          now,
        );
      } catch (error) {
        this.logger.warn(
          `Scheduled story ${story.id}: files left for the cleanup (${String(error)})`,
        );
      }
      // A suspended account isn't told (it can't open the app)
      if (reason !== 'account') await this.tell(story, reason);
    } catch (error) {
      this.logger.error(
        `Scheduled story ${story.id}: recording the failure failed`,
        error as Error,
      );
    }
    return 'failed';
  }

  private async tell(story: DueStory, reason: FailureReason): Promise<void> {
    const userId = story.identity.userId;
    const notice = {
      title: SCHEDULE_TEXT.failedTitle,
      body: FAILURE_TEXT[reason],
    };
    const type = NotificationType.STORY_SCHEDULE_FAILED;
    await this.notifications.create({
      userId,
      identityId: story.identityId,
      type,
      ...notice,
      data: { route: SCHEDULE_FAILED_ROUTE, storyId: story.id, reason },
    });
    const sessions = await this.prisma.session.findMany({
      where: { userId, pushToken: { not: null } },
      select: { pushToken: true },
    });
    await this.push.sendToTokens(
      sessions.map((s) => s.pushToken).filter((t): t is string => !!t),
      {
        ...notice,
        // Opened as that company/office (openAsPersona)
        data: {
          type,
          route: SCHEDULE_FAILED_ROUTE,
          identityId: story.identityId,
        },
      },
    );
  }
}
