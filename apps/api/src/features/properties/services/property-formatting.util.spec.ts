import {
  formatProperties,
  PropertyFeedPayload,
} from './property-formatting.util';

const property = (overrides: Partial<PropertyFeedPayload>) =>
  ({
    id: 'p1',
    images: [],
    price: 1000,
    isFeatured: false,
    category: 'INVESTMENT',
    areaSize: 200,
    propertyIncome: null,
    beds: 3,
    baths: 2,
    location: 'السالمية',
    createdAt: new Date('2026-09-01'),
    publishedAt: new Date('2026-09-01'),
    phoneNumber: null,
    identity: null,
    ...overrides,
  }) as unknown as PropertyFeedPayload;

describe('formatProperties', () => {
  // «طرق التواصل» on the feed cards too
  it('a card says which buttons the ad shows, and drops the numbers with both off', () => {
    const [hidden] = formatProperties([
      property({
        showPhone: false,
        showWhatsapp: false,
        phoneNumber: '+96550000000',
        whatsappNumber: '+96550000000',
      }),
    ]);
    expect(hidden).toMatchObject({
      showPhone: false,
      showWhatsapp: false,
      phoneNumber: null,
      whatsappNumber: null,
    });

    const [callOnly] = formatProperties([
      property({
        showPhone: true,
        showWhatsapp: false,
        phoneNumber: '+96550000000',
      }),
    ]);
    expect(callOnly).toMatchObject({
      showPhone: true,
      phoneNumber: '+96550000000',
    });
  });

  // QA: «اظهار رقم الهاتف» off in settings still showed the number
  it("the owner's privacy switches hide that contact on every card", () => {
    const owned = (settings: object | null, type = 'INDIVIDUAL') =>
      property({
        showPhone: true,
        showWhatsapp: true,
        phoneNumber: '+96550000000',
        whatsappNumber: '+96550000000',
        identity: { id: 'i1', type, user: { settings } },
      } as never);

    const [both] = formatProperties([
      owned({ showPhone: false, showWhatsapp: false }),
    ]);
    expect(both).toMatchObject({
      showPhone: false,
      showWhatsapp: false,
      phoneNumber: null,
      whatsappNumber: null,
    });

    const [noCall] = formatProperties([
      owned({ showPhone: false, showWhatsapp: true }),
    ]);
    expect(noCall).toMatchObject({ showPhone: false, showWhatsapp: true });

    // Never changed: as the ad was published
    const [untouched] = formatProperties([owned(null)]);
    expect(untouched).toMatchObject({
      showPhone: true,
      phoneNumber: '+96550000000',
    });
  });

  it("returns the property's income, which the cards show as 'مدخول العقار'", () => {
    const [card] = formatProperties([property({ propertyIncome: 1500 })]);
    expect(card.propertyIncome).toBe(1500);
  });

  it('returns null when the ad has no income (the card then hides the row)', () => {
    const [card] = formatProperties([property({ propertyIncome: null })]);
    expect(card.propertyIncome).toBeNull();
  });

  it('returns the listing type and, for an exchange ad, its two years', () => {
    const [card] = formatProperties([
      property({ type: 'EXCHANGE', requestYear: 2021, requiredYear: 2023 }),
    ]);
    expect(card).toMatchObject({
      listingType: 'EXCHANGE',
      requestYear: 2021,
      requiredYear: 2023,
    });
  });
});
