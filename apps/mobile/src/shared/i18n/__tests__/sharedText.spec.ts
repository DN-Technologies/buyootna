// The shared helpers in English, and their Arabic as it always was
const MINUTE = 60_000;
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

function helpers(lng: 'ar' | 'en') {
  let mods!: {
    time: typeof import('@/shared/utils/helpers/time');
    activity: typeof import('@/shared/utils/helpers/activity');
    chatDate: typeof import('@/shared/utils/chatDate');
    property: typeof import('@/shared/utils/helpers/property');
  };
  jest.isolateModules(() => {
    jest.doMock('@/shared/i18n/language', () => ({
      ...jest.requireActual('@/shared/i18n/language'),
      language: lng,
    }));
    /* eslint-disable @typescript-eslint/no-require-imports -- loaded after the mock */
    mods = {
      time: require('@/shared/utils/helpers/time'),
      activity: require('@/shared/utils/helpers/activity'),
      chatDate: require('@/shared/utils/chatDate'),
      property: require('@/shared/utils/helpers/property'),
    };
    /* eslint-enable @typescript-eslint/no-require-imports */
  });
  return mods;
}

describe('shared text', () => {
  const ar = helpers('ar');
  const en = helpers('en');

  it('counts how long ago: Arabic keeps its singular, English has plurals', () => {
    const times = [1, 2, 5, 60, 120, 24 * 60, 3 * 24 * 60, 40 * 24 * 60, 400 * 24 * 60];
    expect(times.map((m) => ar.time.formatTimeAgo(ago(m * MINUTE)))).toEqual([
      'منذ دقيقة',
      'منذ 2 دقيقة',
      'منذ 5 دقيقة',
      'منذ ساعة',
      'منذ 2 ساعة',
      'منذ يوم',
      'منذ 3 يوم',
      'منذ شهر',
      'منذ سنة',
    ]);
    expect(times.map((m) => en.time.formatTimeAgo(ago(m * MINUTE)))).toEqual([
      'A minute ago',
      '2 minutes ago',
      '5 minutes ago',
      'An hour ago',
      '2 hours ago',
      'A day ago',
      '3 days ago',
      'A month ago',
      'A year ago',
    ]);
  });

  it('says who is active', () => {
    const seen = { isOnline: false, lastSeenAt: ago(3 * 60 * MINUTE) };
    expect(ar.activity.formatPresence(seen)?.label).toBe('نشط منذ 3 ساعة');
    expect(en.activity.formatPresence(seen)?.label).toBe('Active 3 hours ago');
    expect(en.activity.formatResponseTime({ medianSeconds: 60, sampleSize: 5 })).toBe('Within minutes');
  });

  it('writes chat times and days in the language', () => {
    const date = new Date(2026, 11, 5, 14, 5);
    expect(ar.chatDate.formatMessageTime(date.toISOString())).toBe('2:05 م');
    expect(en.chatDate.formatMessageTime(date.toISOString())).toBe('2:05 PM');
    expect(en.chatDate.formatDayLabel(new Date())).toBe('Today');
    expect(en.chatDate.formatDayLabel(date)).toBe('5 December 2026');
  });

  it('names deals, categories and dates', () => {
    expect(en.property.getArabicTypeLabel('RENT')).toBe('For rent');
    expect(en.property.getArabicCategoryLabel('APARTMENT')).toBe('Apartment');
    expect(ar.property.getArabicCategoryLabel('APARTMENT')).toBe('شقة');
    expect(en.property.formatArabicDate('2026-12-05T10:00:00Z')).toBe('5 December 2026');
    expect(ar.property.formatArabicDate('2026-12-05T10:00:00Z')).toBe('5 ديسمبر 2026');
  });
});
