import { createTranslator, t } from '..';
import { englishSupported } from '../language';

const resources = {
  ar: {
    translation: {
      '{{count}} إعلان_one': 'إعلان واحد',
      '{{count}} إعلان_two': 'إعلانان',
      '{{count}} إعلان_few': '{{count}} إعلانات',
      '{{count}} إعلان_many': '{{count}} إعلاناً',
      '{{count}} إعلان_other': '{{count}} إعلان',
    },
  },
  en: {
    translation: {
      'تم الحفظ. شكراً: لك': 'Saved. Thank you',
      'مرحباً {{name}}': 'Hello {{name}}',
      مكتب: 'Office',
      مكتب_room: 'Study',
      '{{count}} إعلان_one': '{{count}} ad',
      '{{count}} إعلان_other': '{{count}} ads',
    },
  },
};

describe('t', () => {
  const ar = createTranslator('ar', resources);
  const en = createTranslator('en', resources);

  it('is Arabic by default: the text itself', () => {
    expect(t('اللغة')).toBe('اللغة');
  });

  it('translates to English, dots and colons in the text included', () => {
    expect(en('تم الحفظ. شكراً: لك')).toBe('Saved. Thank you');
  });

  it('stays Arabic without an English entry, values filled in', () => {
    expect(en('لا ترجمة هنا')).toBe('لا ترجمة هنا');
    expect(en('فاتورة {{no}}', { no: 'INV-1' })).toBe('فاتورة INV-1');
  });

  it('fills values in both languages, unescaped', () => {
    expect(ar('مرحباً {{name}}', { name: 'A & B' })).toBe('مرحباً A & B');
    expect(en('مرحباً {{name}}', { name: 'A & B' })).toBe('Hello A & B');
  });

  it('tells two meanings of a word apart by context', () => {
    expect(en('مكتب')).toBe('Office');
    expect(en('مكتب', { context: 'room' })).toBe('Study');
    expect(ar('مكتب', { context: 'room' })).toBe('مكتب');
  });

  it('counts in each language', () => {
    const forms = (tr: typeof ar) =>
      [1, 2, 3, 11, 100].map((count) => tr('{{count}} إعلان', { count }));
    expect(forms(ar)).toEqual(['إعلان واحد', 'إعلانان', '3 إعلانات', '11 إعلاناً', '100 إعلان']);
    expect(forms(en)).toEqual(['1 ad', '2 ads', '3 ads', '11 ads', '100 ads']);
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
