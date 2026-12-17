// Business Stories B5 «تخفيض السعر»
import { router } from 'expo-router';

import { storyListingsService } from '@/shared/api/storyListings.service';
import { showAlert } from '@/shared/utils/alert';

import { offerPriceDropStory } from '../priceDrop/offerPriceDropStory';
import { percentOff, PRICE_DROP_TEXT } from '../priceDrop/strings';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
jest.mock('@/shared/api/storyListings.service', () => ({
  storyListingsService: { priceDrop: jest.fn() },
}));

const priceDrop = storyListingsService.priceDrop as jest.Mock;
const ad = { id: 'p1', label: 'شقة · حولي' };
type Button = { text: string; onPress?: () => void };
const buttons = () => (showAlert as jest.Mock).mock.calls[0][2] as Button[];

beforeEach(() => jest.clearAllMocks());

describe('offerPriceDropStory (B5)', () => {
  it('offers a story with both prices; «إنشاء قصة» opens the composer on the ad', async () => {
    priceDrop.mockResolvedValue({
      drop: { oldPrice: 100000, newPrice: 85000, percent: 15 },
      interestedClientIds: [],
    });
    await offerPriceDropStory(ad);
    expect((showAlert as jest.Mock).mock.calls[0][1]).toContain('من 100,000 إلى 85,000 د.ك');
    // Nothing opens by itself
    expect(router.push).not.toHaveBeenCalled();

    buttons().find((b) => b.text === PRICE_DROP_TEXT.create)?.onPress?.();
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/stories/new',
      params: { propertyId: 'p1', propertyLabel: 'شقة · حولي', priceDrop: '1' },
    });
  });

  it('no real drop (raised before, under 1%), or a failure: says nothing', async () => {
    priceDrop.mockResolvedValueOnce({ drop: null, interestedClientIds: [] });
    await offerPriceDropStory(ad);
    priceDrop.mockRejectedValueOnce(new Error('offline'));
    await offerPriceDropStory(ad);
    expect(showAlert).not.toHaveBeenCalled();
  });
});

it('the percent is never rounded up', () => {
  expect(percentOff(100000, 85000)).toBe(15);
  expect(percentOff(1000, 801)).toBe(19);
  expect(percentOff(100, 71)).toBe(29);
});
