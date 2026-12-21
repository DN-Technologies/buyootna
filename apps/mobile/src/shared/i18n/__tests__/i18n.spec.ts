import { createTranslator, t } from '..';
import { englishSupported } from '../language';

const resources = {
  ar: {
    translation: {
      ads: {
        saved: 'تم الحفظ. شكراً: لك',
        hello: 'مرحباً {{name}}',
        invoice: 'فاتورة {{no}}',
        office: 'مكتب',
        office_room: 'غرفة مكتب',
        count_one: 'إعلان واحد',
        count_two: 'إعلانان',
        count_few: '{{count}} إعلانات',
        count_many: '{{count}} إعلاناً',
        count_other: '{{count}} إعلان',
        photos_other: '{{count}} صور',
      },
    },
  },
  en: {
    translation: {
      ads: {
        saved: 'Saved. Thank you',
        hello: 'Hello {{name}}',
        office: 'Office',
        office_room: 'Study',
        count_one: '{{count}} ad',
        count_other: '{{count}} ads',
      },
    },
  },
};

describe('t', () => {
  const ar = createTranslator('ar', resources);
  const en = createTranslator('en', resources);

  it('is Arabic by default', () => {
    expect(t('settings.language.title')).toBe('اللغة');
  });

  it('reads named keys in each language, dots and colons in the text included', () => {
    expect(ar('ads.saved')).toBe('تم الحفظ. شكراً: لك');
    expect(en('ads.saved')).toBe('Saved. Thank you');
  });

  it('falls back to the Arabic without an English entry, values filled in', () => {
    expect(en('ads.invoice', { no: 'INV-1' })).toBe('فاتورة INV-1');
  });

  it('fills values in both languages, unescaped', () => {
    expect(ar('ads.hello', { name: 'A & B' })).toBe('مرحباً A & B');
    expect(en('ads.hello', { name: 'A & B' })).toBe('Hello A & B');
  });

  it('tells two meanings of a word apart by context', () => {
    expect(en('ads.office')).toBe('Office');
    expect(en('ads.office', { context: 'room' })).toBe('Study');
    expect(ar('ads.office', { context: 'room' })).toBe('غرفة مكتب');
  });

  it('counts in each language, a missing Arabic form reading _other', () => {
    const forms = (tr: typeof ar) =>
      [1, 2, 3, 11, 100].map((count) => tr('ads.count', { count }));
    expect(forms(ar)).toEqual(['إعلان واحد', 'إعلانان', '3 إعلانات', '11 إعلاناً', '100 إعلان']);
    expect(forms(en)).toEqual(['1 ad', '2 ads', '3 ads', '11 ads', '100 ads']);
    expect([1, 3].map((count) => ar('ads.photos', { count }))).toEqual(['1 صور', '3 صور']);
  });
});

describe('englishSupported', () => {
  it.each([
    ['1.8.0', false],
    ['1.9.0', true],
    ['1.10.0', true],
    ['2.0.0', true],
    [null, false],
    ['', false],
  ])('runtime %s: %s', (runtime, expected) => {
    expect(englishSupported(runtime, false)).toBe(expected);
  });
});
