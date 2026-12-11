import { readableLocation } from '../location';
import { tidyAddress } from '../placeAddress';

// Owner: «الموقع مكتوب بشكل معكوس». These are addresses as Mapbox gives them
describe('tidyAddress', () => {
  it.each([
    ['، قطعة 3، شارع 123 3، الفروانيه، الكويت', 'الفروانية، قطعة 3، شارع 123، منزل 3'],
    [
      '، قطعة 1، شارع عبد الله مطلق المسيلم ، جليب الشيوخ، الكويت',
      'جليب الشيوخ، قطعة 1، شارع عبد الله مطلق المسيلم',
    ],
    [
      '، قطعة 5، شارع 5 جادة 2 12، السالميه، الكويت',
      'السالمية، قطعة 5، شارع 5 جادة 2، منزل 12',
    ],
  ])('puts the area first: %s', (raw, tidy) => {
    expect(tidyAddress(raw)).toBe(tidy);
    // Already tidy: left alone
    expect(tidyAddress(tidy)).toBe(tidy);
  });

  it('keeps an address someone typed as it is', () => {
    expect(tidyAddress('السالمية • شمال غرب صليبيخات')).toBe('السالمية • شمال غرب صليبيخات');
    expect(tidyAddress('شارع 5 جادة 2، السالمية')).toBe('شارع 5 جادة 2، السالمية');
    expect(tidyAddress('  ')).toBe('');
    expect(tidyAddress(null)).toBe('');
  });

  it('is what profiles show, still hiding raw coordinates', () => {
    expect(readableLocation('، قطعة 3، الفروانيه، الكويت')).toBe('الفروانية، قطعة 3');
    expect(readableLocation('29.37643,47.98654')).toBe('');
  });
});
