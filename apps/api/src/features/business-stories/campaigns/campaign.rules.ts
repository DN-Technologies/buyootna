import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { Prisma, PrismaClient } from '@prisma/client';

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
 * The campaign a story is published into: one of the author's own, not
 * archived (404 for another business's, 400 for an archived one). Null
 * without one.
 */
export async function campaignFor(
  db: Db,
  campaignId: string | null | undefined,
  identityId: string,
): Promise<string | null> {
  if (!campaignId) return null;
  const campaign = await db.campaign.findFirst({
    where: { id: campaignId, businessIdentityId: identityId },
    select: { id: true, status: true },
  });
  if (!campaign) throw new NotFoundException(CAMPAIGN_TEXT.notFound);
  if (campaign.status === 'ARCHIVED') {
    throw new BadRequestException(CAMPAIGN_TEXT.archived);
  }
  return campaign.id;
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
