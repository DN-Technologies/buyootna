import { groupPublishOptions, type PublishOption } from '../plans.service';

const gold = (slotId: string, adsRemaining = 1, until = ''): PublishOption => ({
  type: 'PLAN_SLOT',
  slotId,
  title: 'باقة الذهبية',
  subtitle: `متبقي لديك ${adsRemaining} إعلان في هذه الباقة${until ? ` · ${until}` : ''}`,
  planName: 'الذهبية',
  color: '#15304D',
  adsRemaining,
  durationDays: 30,
  maxImagesPerAd: 15,
  featuredDays: 7,
  prioritySearch: true,
});

const free: PublishOption = {
  ...gold('FREE_QUOTA'),
  type: 'FREE_QUOTA',
  title: 'الإعلان المجاني الترحيبي',
  subtitle: 'متبقي لديك 1 إعلان مجاني',
  planName: 'مجاني',
  featuredDays: 0,
};

describe('groupPublishOptions', () => {
  // Owner: «اختر الباقة» listed «باقة الذهبية · متبقي 1» five times
  it('merges the same package bought several times into one row', () => {
    const out = groupPublishOptions(
      ['a', 'b', 'c', 'd', 'e'].map((id) => gold(id)),
    );
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({
      slotId: 'a',
      adsRemaining: 5,
      subtitle: 'متبقي لديك 5 إعلان في هذه الباقة',
    });
  });

  it('keeps different packages, and the free ad, apart', () => {
    const silver = { ...gold('s'), title: 'باقة الفضية', planName: 'الفضية' };
    const out = groupPublishOptions([free, gold('a'), silver, gold('b', 2)]);
    expect(out.map((o) => o.slotId)).toEqual(['FREE_QUOTA', 'a', 's']);
    expect(out[1].adsRemaining).toBe(3);
  });

  it('keeps slots that end on different days apart, with their dates', () => {
    const out = groupPublishOptions([
      gold('a', 1, 'صالحة حتى 1 ديسمبر 2026'),
      gold('b', 1, 'صالحة حتى 1 ديسمبر 2026'),
      gold('c', 1, 'صالحة حتى 5 يناير 2027'),
    ]);
    expect(out).toHaveLength(2);
    expect(out[0].subtitle).toBe(
      'متبقي لديك 2 إعلان في هذه الباقة · صالحة حتى 1 ديسمبر 2026',
    );
  });
});
