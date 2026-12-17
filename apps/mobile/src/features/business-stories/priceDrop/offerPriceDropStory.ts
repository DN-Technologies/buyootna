import { router } from 'expo-router';

import { storyListingsService } from '@/shared/api/storyListings.service';
import { showAlert } from '@/shared/utils/alert';

import { PRICE_DROP_TEXT as T } from './strings';

/**
 * Business Stories B5: an ad's price was just lowered: offers a «تخفيض
 * السعر» story, if the server finds a real drop. Only an offer; the ad is
 * saved whatever happens here, so a failure says nothing.
 */
export async function offerPriceDropStory(ad: { id: string; label: string }): Promise<void> {
  try {
    const { drop } = await storyListingsService.priceDrop(ad.id);
    if (!drop) return;
    showAlert(T.label, T.offer(drop.oldPrice, drop.newPrice), [
      { text: T.notNow, style: 'cancel' },
      {
        text: T.create,
        onPress: () =>
          router.push({
            pathname: '/stories/new',
            params: { propertyId: ad.id, propertyLabel: ad.label, priceDrop: '1' },
          } as never),
      },
    ]);
  } catch {
    // The offer is an extra
  }
}
