import { randomUUID } from 'crypto';

import { BadRequestException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import type { StoriesMediaService } from '../../stories/stories-media.service';
import type { StoryMediaContentType } from '../../stories/stories.constants';
import type { StoryAudienceDto } from '../audience/story-audience.dto';
import type { ScheduleOptions } from '../scheduling/schedule.dto';

const HOUR_MS = 60 * 60 * 1000;

/**
 * Business Stories B7 «وصول مبكر»: how long the chosen clients have the
 * story to themselves before a copy goes up for everyone
 * (docs/business-stories/decisions.md 76–).
 */
export const EARLY_ACCESS_HOURS = [24, 48, 72] as const;
export type EarlyAccessHours = (typeof EARLY_ACCESS_HOURS)[number];

export const EARLY_ACCESS_TEXT = {
  needsAudience: 'الوصول المبكر يكون لجمهور خاص: اختر العملاء أولاً',
  badHours: 'اختر مدة الوصول المبكر: 24 أو 48 أو 72 ساعة',
};

/**
 * Refuses early access without a private audience (a story for everyone
 * has nobody to be early for). Nothing asked: nothing to check.
 */
export function assertEarlyAccess(
  hours: number | undefined,
  audience: StoryAudienceDto | undefined,
): void {
  if (hours === undefined) return;
  if (!EARLY_ACCESS_HOURS.includes(hours as EarlyAccessHours)) {
    throw new BadRequestException(EARLY_ACCESS_TEXT.badHours);
  }
  if (!audience || audience.mode === 'EVERYONE') {
    throw new BadRequestException(EARLY_ACCESS_TEXT.needsAudience);
  }
}

/** What the public copy is published with: the original's choices, for everyone. */
export interface EarlyAccessChoices {
  propertyId?: string | null;
  poll?: ScheduleOptions['poll'];
  questionsEnabled?: boolean;
  priceDrop?: boolean;
  // B8: the rent a year (the copy shows the same figures)
  investment?: { annualRent: number } | null;
  // F4: the same template over the copy
  overlay?: ScheduleOptions['overlay'] | null;
}

/**
 * Called in the transaction that makes the private original live: records
 * when it goes public and adds its copy, SCHEDULED for then, with its own
 * file keys (the scheduler copies the files when it publishes it, so
 * nothing is copied for a story deleted before then). The copy is a story
 * for everyone that F3's scheduler publishes like any other, checking
 * again the account, the ad and the limits; the ad must still be live.
 */
export async function addPublicCopy(
  tx: Prisma.TransactionClient,
  media: Pick<StoriesMediaService, 'mediaKeyFor' | 'posterKeyFor'>,
  p: {
    originalId: string;
    hours: EarlyAccessHours;
    choices: EarlyAccessChoices;
    now: Date;
  },
): Promise<void> {
  const publicAt = new Date(p.now.getTime() + p.hours * HOUR_MS);
  const original = await tx.story.update({
    where: { id: p.originalId },
    data: { publicAt },
    select: {
      identityId: true,
      identity: { select: { userId: true } },
      mediaType: true,
      mediaContentType: true,
      mediaSizeBytes: true,
      posterKey: true,
      posterSizeBytes: true,
      mediaBucket: true,
      mediaRegion: true,
      width: true,
      height: true,
      durationMs: true,
      caption: true,
      // E1: the copy is part of the same campaign
      campaignId: true,
    },
  });
  const copyId = randomUUID();
  const { identityId } = original;
  let listingActive: boolean | undefined;
  if (p.choices.propertyId) {
    const listing = await tx.property.findUnique({
      where: { id: p.choices.propertyId },
      select: { status: true },
    });
    listingActive = listing?.status === 'ACTIVE';
  }
  const options: ScheduleOptions = {
    ...(p.choices.propertyId
      ? { propertyId: p.choices.propertyId, listingActive }
      : {}),
    ...(p.choices.poll ? { poll: p.choices.poll } : {}),
    ...(p.choices.questionsEnabled ? { questionsEnabled: true } : {}),
    ...(p.choices.priceDrop ? { priceDrop: true } : {}),
    ...(p.choices.investment ? { investment: p.choices.investment } : {}),
    ...(p.choices.overlay ? { overlay: p.choices.overlay } : {}),
  };
  await tx.story.create({
    data: {
      id: copyId,
      identityId,
      status: 'SCHEDULED',
      mediaType: original.mediaType,
      mediaKey: media.mediaKeyFor(
        identityId,
        copyId,
        original.mediaContentType as StoryMediaContentType,
      ),
      mediaContentType: original.mediaContentType,
      mediaSizeBytes: original.mediaSizeBytes,
      posterKey: original.posterKey
        ? media.posterKeyFor(identityId, copyId)
        : null,
      posterSizeBytes: original.posterSizeBytes,
      mediaBucket: original.mediaBucket,
      mediaRegion: original.mediaRegion,
      width: original.width,
      height: original.height,
      durationMs: original.durationMs,
      caption: original.caption,
      campaignId: original.campaignId,
      publishAt: publicAt,
      expiresAt: publicAt,
      earlyAccessOfId: p.originalId,
      schedule: {
        create: {
          options: options as Prisma.InputJsonValue,
          createdByUserId: original.identity.userId,
        },
      },
    },
  });
}
