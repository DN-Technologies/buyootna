import { ConflictException } from '@nestjs/common';

export const LISTING_CLOSED_TEXT = 'العقار لم يعد متاحاً';

/**
 * Business Stories B6: «مهتم», «اطلب تفاصيل» and «حجز معاينة» on a story
 * whose listing was sold, rented or expired are refused (409). A listing
 * that isn't the author's any more is the caller's own case.
 */
export function assertListingOpen(
  listing: { status: string; identityId: string | null } | null,
  authorIdentityId: string,
): void {
  if (
    listing &&
    listing.identityId === authorIdentityId &&
    listing.status !== 'ACTIVE'
  ) {
    throw new ConflictException(LISTING_CLOSED_TEXT);
  }
}
