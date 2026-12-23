import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { Prisma, PrismaClient } from '@prisma/client';

import { STATE_TEXT } from './campaign-states';

type Db = PrismaClient | Prisma.TransactionClient;

/** Business Stories E1 «الحملات». */
export const CAMPAIGN_LIMITS = {
  // Not archived: enough for any business, keeps the picker short
  maxCampaigns: 50,
  maxListings: 20,
  // The newest a campaign's screen shows
  maxStoriesShown: 100,
  nameMax: 60,
  descriptionMax: 500,
};

export const CAMPAIGN_TEXT = {
  notFound: 'الحملة غير موجودة',
  archived: 'هذه الحملة مؤرشفة، اختر حملة أخرى',
  tooMany: `يمكنك إنشاء ${CAMPAIGN_LIMITS.maxCampaigns} حملة على الأكثر`,
  listing: 'أحد الإعلانات المختارة غير متاح، اختر من إعلاناتك النشطة',
  dates: 'تاريخ نهاية الحملة يجب أن يكون بعد بدايتها',
};

/**
 * The campaign a story goes into: one of the author's own (404 for another
 * business's), not archived or completed (400). A paused one (E3) takes a
 * scheduled story, held until it resumes, but not one published now.
 * Null without one.
 */
export async function campaignFor(
  db: Db,
  campaignId: string | null | undefined,
  identityId: string,
  when: 'now' | 'scheduled' = 'now',
): Promise<{ id: string; paused: boolean } | null> {
  if (!campaignId) return null;
  const campaign = await db.campaign.findFirst({
    where: { id: campaignId, businessIdentityId: identityId },
    select: { id: true, status: true },
  });
  if (!campaign) throw new NotFoundException(CAMPAIGN_TEXT.notFound);
  if (campaign.status === 'ARCHIVED') {
    throw new BadRequestException(CAMPAIGN_TEXT.archived);
  }
  if (campaign.status === 'COMPLETED') {
    throw new BadRequestException(STATE_TEXT.completed);
  }
  const paused = campaign.status === 'PAUSED';
  if (paused && when === 'now') {
    throw new BadRequestException(STATE_TEXT.paused);
  }
  return { id: campaign.id, paused };
}

/** The dates in order, when both are set (400 otherwise). */
export function assertCampaignDates(
  startsAt: Date | null | undefined,
  endsAt: Date | null | undefined,
): void {
  if (startsAt && endsAt && endsAt.getTime() <= startsAt.getTime()) {
    throw new BadRequestException(CAMPAIGN_TEXT.dates);
  }
}
