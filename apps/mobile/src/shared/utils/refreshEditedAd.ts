import type { QueryClient } from '@tanstack/react-query';

// Every list that shows ads (their cards carry the price, photos and
// contact numbers)
const AD_LIST_KEYS = [
  'homeProperties',
  'saleProperties',
  'rentProperties',
  'exchangeProperties',
  'myActivity',
  'officeMarket',
  'favorites',
  'userProperties',
];

/**
 * After an ad is edited: its page reloads before it's shown again, and every
 * list reloads. Nothing was refreshed, so the ad page and the cards kept the
 * old data, and «اتصال» dialled the old number (QA).
 */
export function refreshEditedAd(queryClient: QueryClient, id: string) {
  // Reset, not just stale: the old details are never shown again
  void queryClient.resetQueries({ queryKey: ['property', id] });
  void queryClient.resetQueries({ queryKey: ['editListingProperty', id] });
  for (const key of AD_LIST_KEYS) {
    void queryClient.invalidateQueries({ queryKey: [key] });
  }
}
