import { randomUUID } from 'crypto';

import { ConflictException } from '@nestjs/common';
import type { Prisma, StoryReviewState } from '@prisma/client';

import type { PrismaService } from '../../core/prisma/prisma.service';
import type { StorageService } from '../../core/storage/storage.service';
import { assertCleanContent } from '../../core/content-filter/content-filter';
import { lockKeys } from '../identities/persona-rules';
import {
  addPublicCopy,
  assertEarlyAccess,
} from '../business-stories/early-access/early-access';
import { campaignFor } from '../business-stories/campaigns/campaign.rules';
import { investmentOf } from '../business-stories/investment/investment.rules';
import {
  cleanOverlay,
  type StoryOverlay,
} from '../business-stories/templates/template.rules';
import { requirePriceDrop } from '../business-stories/listings/price-drop.rules';
import {
  assertMatchForListing,
  type ResolvedAudience,
  resolveStoryAudience,
} from '../business-stories/audience/story-audience.resolver';
import { CreateStoryUploadDto } from './dto/create-story-upload.dto';
import { PublishStoryDto } from './dto/publish-story.dto';
import type {
  AuthorStoryDto,
  StoryUploadSlotDto,
} from './dto/story-response.dto';
import type {
  StoriesMediaService,
  StoryLocation,
} from './stories-media.service';
import type { StoriesReads } from './stories-reads';
import {
  STORY_LIFETIME_MS,
  STORY_PUT_TTL_SECONDS,
  STORY_UPLOAD_WINDOW_MS,
} from './stories.constants';
import {
  invalidMedia,
  storyNotFound,
  storyStateChanged,
  uploadExpired,
  uploadIncomplete,
} from './stories.errors';
import {
  assertCanPublish,
  assertOwnListing,
  assertWithinLimits,
  deletedRowKeptUntil,
  storyLockKey,
} from './stories.rules';

/** A story's life as its author drives it: upload slot, publish, delete. */
export class StoriesPublishing {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: StoriesMediaService,
    private readonly storage: StorageService,
    private readonly reads: StoriesReads,
  ) {}

  /**
   * An upload slot: a pending story with server-chosen keys and a presigned
   * PUT (two for a video: the file and its poster). A newer slot replaces
   * the profile's older pending one (the cleanup job removes its files and
   * row). Replacing and creating happen under the profile's lock, so
   * concurrent requests leave exactly one pending slot.
   */
  async createUpload(
    identityId: string,
    dto: CreateStoryUploadDto,
    now: Date,
  ): Promise<StoryUploadSlotDto> {
    const [slot] = await this.createSlots(identityId, [dto], now);
    return slot;
  }

  /**
   * One upload slot per file (one for a story; several for a collection,
   * F5, with `collection` making its draft under the same lock). They
   * replace the profile's older pending slots, so a profile has at most
   * one pending story or one pending collection; all of them must fit the
   * limits. `collection.create` runs in the transaction first and returns
   * the collection id the new stories are tagged with.
   */
  async createSlots(
    identityId: string,
    dtos: CreateStoryUploadDto[],
    now: Date,
    collection?: {
      create: (tx: Prisma.TransactionClient) => Promise<string>;
    },
    // F1: a team member's upload; each person has their own pending one
    byUserId?: string,
  ): Promise<StoryUploadSlotDto[]> {
    await assertCanPublish(this.prisma, identityId);
    // Cheap early answer; repeated under the lock below
    await assertWithinLimits(this.prisma, identityId, now, dtos.length);

    const publishBefore = new Date(now.getTime() + STORY_UPLOAD_WINDOW_MS);
    // The stories bucket (UAE) when configured; the row remembers it
    const target = this.media.uploadTarget();
    const slots = dtos.map((dto) => {
      const storyId = randomUUID();
      const poster = dto.mediaType === 'VIDEO' ? dto.poster : undefined;
      return {
        dto,
        storyId,
        poster,
        mediaKey: this.media.mediaKeyFor(identityId, storyId, dto.contentType),
        posterKey: poster ? this.media.posterKeyFor(identityId, storyId) : null,
      };
    });

    await this.prisma.$transaction(async (tx) => {
      await lockKeys(tx, storyLockKey(identityId));
      await assertWithinLimits(tx, identityId, now, dtos.length);
      await tx.story.updateMany({
        where: {
          identityId,
          status: 'PENDING',
          createdByUserId: byUserId ?? null,
          // F2: a draft sent for review isn't a pending upload to replace
          reviewState: null,
        },
        data: { status: 'FAILED', failureReason: 'replaced', expiresAt: now },
      });
      const collectionId = collection ? await collection.create(tx) : null;
      for (const slot of slots) {
        await tx.story.create({
          data: {
            id: slot.storyId,
            identityId,
            status: 'PENDING',
            mediaType: slot.dto.mediaType,
            mediaKey: slot.mediaKey,
            mediaContentType: slot.dto.contentType,
            mediaSizeBytes: slot.dto.sizeBytes,
            posterKey: slot.posterKey,
            posterSizeBytes: slot.poster?.sizeBytes ?? null,
            expiresAt: publishBefore,
            ...(collectionId ? { collectionId } : {}),
            ...(byUserId ? { createdByUserId: byUserId } : {}),
            ...(target ?? {}),
          },
        });
      }
    });

    return Promise.all(
      slots.map(async ({ dto, storyId, poster, mediaKey, posterKey }) => {
        const [put, posterPut] = await Promise.all([
          this.media.presignUpload(
            storyId,
            mediaKey,
            dto.contentType,
            dto.sizeBytes,
            target,
          ),
          poster && posterKey
            ? this.media.presignUpload(
                storyId,
                posterKey,
                poster.contentType,
                poster.sizeBytes,
                target,
              )
            : Promise.resolve(null),
        ]);
        return {
          storyId,
          uploadUrlExpiresAt: new Date(
            now.getTime() + STORY_PUT_TTL_SECONDS * 1000,
          ).toISOString(),
          publishBefore: publishBefore.toISOString(),
          media: { method: 'PUT' as const, url: put.url, headers: put.headers },
          ...(posterPut
            ? {
                poster: {
                  method: 'PUT' as const,
                  url: posterPut.url,
                  headers: posterPut.headers,
                },
              }
            : {}),
        };
      }),
    );
  }

  /**
   * Publishes an uploaded story once the server has checked the file
   * itself. The S3 checks run first, outside any transaction; then, under
   * the profile's lock, the limits are counted again and the story is
   * activated only if it is still pending and within its upload window.
   * Repeating it returns the published story.
   */
  async publish(
    id: string,
    identityId: string,
    dto: PublishStoryDto,
    now: Date,
    // Business Stories F2: an editor's draft goes out only this way, with
    // its approval written in the same transaction
    review?: { byUserId: string },
  ): Promise<AuthorStoryDto> {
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
    if (story.status === 'ACTIVE') return this.reads.authorView(id, now);
    if (story.status === 'FAILED') {
      throw invalidMedia(story.failureReason, story.mediaType);
    }
    assertReviewGate(story.reviewState, review);
    if (story.expiresAt <= now) throw uploadExpired();
    assertCleanContent(
      dto.caption,
      dto.poll?.question,
      ...(dto.poll?.options ?? []),
    );

    await assertCanPublish(this.prisma, identityId);
    // Cheap early answer before reading S3; repeated under the lock below
    await assertWithinLimits(this.prisma, identityId, now);
    if (dto.propertyId) {
      await assertOwnListing(this.prisma, dto.propertyId, identityId);
    }
    // B5: the prices are the server's own, from the ad's history
    const drop = dto.priceDrop
      ? await requirePriceDrop(this.prisma, dto.propertyId, identityId, now)
      : null;
    // B8: the price is the ad's own; only the rent is the author's
    const investment = await investmentOf(this.prisma, dto, identityId);
    // F4: the template's text, through the content filter
    const overlay = dto.overlay ? cleanOverlay(dto.overlay) : null;
    // E1: one of its own campaigns, not archived
    const campaignId =
      (await campaignFor(this.prisma, dto.campaignId, identityId))?.id ?? null;
    assertMatchForListing(dto.audience, dto.propertyId);
    assertEarlyAccess(dto.earlyAccessHours, dto.audience);
    // A private story's people, checked before reading S3 (an empty
    // audience is refused); written with the publish below
    const audience = dto.audience
      ? await resolveStoryAudience(this.prisma, identityId, dto.audience)
      : null;

    const check = await this.verifyUploadedMedia(story, now);

    const count = await this.prisma.$transaction(async (tx) => {
      await lockKeys(tx, storyLockKey(identityId));
      await assertWithinLimits(tx, identityId, now);
      const activated = await activateStory(tx, {
        id,
        // Still pending and still inside its upload window; F2: a draft
        // only by its approval, anything else only if not a draft
        from: {
          status: 'PENDING',
          expiresAt: { gt: now },
          ...(review
            ? { reviewState: 'IN_REVIEW' }
            : { OR: [{ reviewState: null }, { reviewState: 'APPROVED' }] }),
        },
        media: check,
        ...(review
          ? {
              extra: {
                reviewState: 'APPROVED',
                reviewedByUserId: review.byUserId,
                publishedByUserId: review.byUserId,
              },
            }
          : {}),
        caption: dto.caption,
        propertyId: dto.propertyId,
        poll: dto.poll,
        questionsEnabled: dto.questionsEnabled,
        drop,
        investment,
        overlay,
        campaignId,
        audience,
        now,
      });
      // B7: the public copy, waiting for the end of the early access
      if (activated && dto.earlyAccessHours) {
        await addPublicCopy(tx, this.media, {
          originalId: id,
          hours: dto.earlyAccessHours,
          choices: { ...dto, investment, overlay },
          now,
        });
      }
      if (activated && review) {
        await tx.storyReview.create({
          data: {
            storyId: id,
            businessIdentityId: identityId,
            byUserId: review.byUserId,
            action: 'APPROVED',
          },
        });
      }
      return activated;
    });
    if (count === 0) {
      // A parallel publish won (return it), or the slot ended meanwhile
      const current = await this.prisma.story.findUnique({
        where: { id },
        select: { status: true, expiresAt: true },
      });
      if (current?.status === 'PENDING' && current.expiresAt <= now) {
        throw uploadExpired();
      }
      if (current?.status !== 'ACTIVE') throw storyStateChanged();
    }
    return this.reads.authorView(id, now);
  }

  /**
   * The server's own check of an uploaded file (type, size, a video's
   * length and codecs). A file that isn't there yet is a 409 the app
   * retries; a bad one fails the slot, its files go, and it's a 422.
   */
  async verifyUploadedMedia(
    story: UploadedStory,
    now: Date,
  ): Promise<MediaCheck> {
    const check =
      story.mediaType === 'VIDEO'
        ? await this.media.checkVideo(story)
        : await this.media.checkImage(story);
    if (!check.ok && check.missing) throw uploadIncomplete(story.mediaType);
    if (!check.ok) {
      await this.prisma.story.updateMany({
        where: { id: story.id, status: 'PENDING' },
        data: { status: 'FAILED', failureReason: check.reason, expiresAt: now },
      });
      // Now if possible; otherwise the cleanup retries until it succeeds
      await this.deleteMediaNow(story.id, this.media.keysOf(story), now, story);
      throw invalidMedia(check.reason, story.mediaType);
    }
    return {
      width: check.width,
      height: check.height,
      durationMs: check.durationMs ?? null,
    };
  }

  /**
   * The author removes a story (published, scheduled or still uploading). It leaves
   * every read at once and its files are deleted now; if S3 fails, the
   * cleanup retries until they are gone. A published story's row stays
   * until publishedAt + 24h so it keeps counting toward the 24-hour publish
   * limit (deleting doesn't free a slot). Repeating it is harmless.
   */
  async remove(id: string, identityId: string, now: Date): Promise<void> {
    const story = await this.prisma.story.findUnique({
      where: { id },
      select: {
        identityId: true,
        status: true,
        mediaKey: true,
        mediaBucket: true,
        mediaRegion: true,
        posterKey: true,
        publishedAt: true,
      },
    });
    if (!story || story.identityId !== identityId) throw storyNotFound();
    if (story.status === 'DELETED' || story.status === 'FAILED') return;

    await this.prisma.story.updateMany({
      // F3: cancelling a scheduled story is deleting it
      where: { id, status: { in: ['PENDING', 'ACTIVE', 'SCHEDULED'] } },
      data: {
        status: 'DELETED',
        deletedAt: now,
        expiresAt: deletedRowKeptUntil(story.publishedAt, now),
      },
    });
    // B7: its public copy, still waiting, goes with it (its files were
    // never made: the scheduler copies them when it publishes it)
    await this.prisma.story.updateMany({
      where: { earlyAccessOfId: id, status: 'SCHEDULED' },
      data: {
        status: 'DELETED',
        deletedAt: now,
        expiresAt: now,
        mediaDeletedAt: now,
      },
    });
    await this.deleteMediaNow(id, this.media.keysOf(story), now, story);
  }

  /**
   * Deletes a deleted / failed story's files and records it once all are
   * gone; whatever fails is left to the cleanup's retries.
   */
  async deleteMediaNow(
    id: string,
    keys: string[],
    now: Date,
    // In the story's own bucket
    location?: StoryLocation | null,
  ): Promise<void> {
    const { failed } = await this.media
      .storageFor(location)
      .deleteKeysReporting(keys);
    if (failed.length === 0) {
      await this.prisma.story.updateMany({
        where: { id, mediaDeletedAt: null },
        data: { mediaDeletedAt: now },
      });
    }
  }
}

/** What publish reads of a slot before checking its file. */
export type UploadedStory = StoryLocation & {
  id: string;
  mediaType: 'IMAGE' | 'VIDEO';
  mediaKey: string;
  mediaContentType: string;
  mediaSizeBytes: number;
  posterKey: string | null;
  posterSizeBytes: number | null;
};

/** The file's own size and length, from the server's check. */
export interface MediaCheck {
  width: number | null;
  height: number | null;
  durationMs: number | null;
}

/**
 * Makes a story live with what it's published with: its poll (B2), price
 * drop (B5) and private audience's people (A1) in the same transaction.
 * Only a story still in `from` changes, so a publish that lost a race (or a
 * scheduled story cancelled meanwhile) writes nothing: returns how many
 * rows went live (0 or 1). Run it in the transaction holding the profile's
 * lock, after the limits were counted there. Used by publish and by the
 * Business Stories F3 scheduler.
 */
export async function activateStory(
  tx: Prisma.TransactionClient,
  p: {
    id: string;
    from: Prisma.StoryWhereInput;
    media?: MediaCheck;
    caption?: string | null;
    propertyId?: string | null;
    poll?: { question: string; options: string[]; showResults?: boolean };
    questionsEnabled?: boolean;
    drop: { oldPrice: number; newPrice: number } | null;
    investment?: { annualRent: number } | null;
    // F4: the template drawn over it (already cleaned)
    overlay?: StoryOverlay | null;
    // E1: the campaign it is part of (a scheduled story already has it)
    campaignId?: string | null;
    audience: ResolvedAudience | null;
    now: Date;
    // Business Stories F2: the approval, written with the activation
    extra?: Prisma.StoryUpdateManyMutationInput;
  },
): Promise<number> {
  const { id, now, audience, drop } = p;
  const result = await tx.story.updateMany({
    where: { ...p.from, id },
    data: {
      status: 'ACTIVE',
      publishedAt: now,
      expiresAt: new Date(now.getTime() + STORY_LIFETIME_MS),
      ...(p.media
        ? {
            width: p.media.width,
            height: p.media.height,
            durationMs: p.media.durationMs,
          }
        : {}),
      caption: p.caption?.trim() || null,
      propertyId: p.propertyId ?? null,
      ...(p.questionsEnabled ? { questionsEnabled: true } : {}),
      ...(p.campaignId ? { campaignId: p.campaignId } : {}),
      ...(p.overlay
        ? { overlay: p.overlay as unknown as Prisma.InputJsonValue }
        : {}),
      ...(audience
        ? { audience: audience.audience, audienceSpec: audience.spec }
        : {}),
      ...(p.extra ?? {}),
    },
  });
  if (result.count === 0) return 0;
  // E3: its campaign was paused meanwhile: held with the rest of it
  if (p.campaignId) {
    await tx.story.updateMany({
      where: { id, campaign: { status: 'PAUSED' } },
      data: { campaignPausedAt: now },
    });
  }
  if (p.poll) {
    await tx.storyPoll.create({
      data: {
        storyId: id,
        question: p.poll.question,
        options: p.poll.options,
        showResults: p.poll.showResults ?? true,
      },
    });
  }
  if (drop) {
    await tx.storyPriceDrop.create({
      data: { storyId: id, oldPrice: drop.oldPrice, newPrice: drop.newPrice },
    });
  }
  if (p.investment) {
    await tx.storyInvestment.create({
      data: { storyId: id, annualRent: p.investment.annualRent },
    });
  }
  if (audience) {
    await tx.storyAudienceMember.createMany({
      data: audience.members.map((m) => ({ storyId: id, ...m })),
      skipDuplicates: true,
    });
  }
  return result.count;
}

// Business Stories F2
export const REVIEW_GATE_TEXT = 'القصة بانتظار المراجعة';

/**
 * Business Stories F2: an editor's draft (IN_REVIEW, CHANGES_REQUESTED,
 * REJECTED) is never published or scheduled except by its approval; an
 * approval only publishes a draft in review.
 */
export function assertReviewGate(
  state: StoryReviewState | null,
  review?: { byUserId: string },
): void {
  if (review ? state === 'IN_REVIEW' : !state || state === 'APPROVED') return;
  throw new ConflictException({
    statusCode: 409,
    message: REVIEW_GATE_TEXT,
    code: 'STORY_IN_REVIEW',
  });
}
