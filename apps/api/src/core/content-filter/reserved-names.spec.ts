import {
  assertNameNotReserved,
  foldName,
  isReservedName,
} from './reserved-names';

describe('reserved names («رسائل بيوتنا الرسمية»)', () => {
  it('folds spelling tricks to one form', () => {
    expect(foldName('بَيُّوتَنَا')).toBe('بيوتنا');
    expect(foldName('بيـــوتنا')).toBe('بيوتنا');
    expect(foldName('ﺑﻴﻮﺗﻨﺎ')).toBe('بيوتنا'); // presentation forms
    expect(foldName('BUYOOTNA')).toBe('buyotna');
    expect(foldName('إدارة')).toBe('اداره');
  });

  describe('refused', () => {
    it.each([
      // The four names in the plan
      'بيوتنا',
      'Buyootna',
      'دعم بيوتنا',
      'إدارة بيوتنا',
      // Spaces, punctuation and order
      ' بيوتنا ',
      'بيو تنا',
      'ب ي و ت ن ا',
      'دعم-بيوتنا',
      'دعمبيوتنا',
      'بيوتنا دعم',
      'بيوتنا.',
      '«بيوتنا»',
      // Diacritics and tatweel
      'بَيُوتَنَا',
      'بيـــوتنا',
      'دَعْم بيوتنا',
      // Alef and hamza forms, ta marbuta / ha, alef maqsura
      'ادارة بيوتنا',
      'أدارة بيوتنا',
      'إدارة بيوتنآ',
      'اداره بيوتنا',
      'بيوتنى',
      'بئوتنا',
      // Repeated letters
      'بيووتناا',
      'Buyooootna',
      // Latin case and spellings
      'BUYOOTNA',
      'buyootna',
      'BuYoOtNa',
      'Buyutna',
      'Beyootna',
      'Bayootna',
      'Buy00tna',
      'B.u.y.o.o.t.n.a',
      'Buyootna Support',
      'Buyootna Team',
      'The Buyootna Team',
      'Buyootna Official',
      'Buyootna admin',
      // Look-alike letters: Cyrillic, full-width, Persian, presentation forms
      'Вuуооtnа',
      'Ｂｕｙｏｏｔｎａ',
      'بیوتنا',
      'ﺑﻴﻮﺗﻨﺎ',
      'ٮيوتنا',
      // Invisible marks
      'بيو\u200cتنا',
      'Buy\u200bootna',
      // Other official-sounding forms
      'فريق بيوتنا',
      'الدعم الفني بيوتنا',
      'خدمة عملاء بيوتنا',
      'بيوتنا الرسمية',
      'حساب بيوتنا الرسمي',
      'إدارة ودعم بيوتنا',
      'بيوتنا Buyootna',
      // Generic business types (owner decision)
      'شركة بيوتنا',
      'مكتب بيوتنا',
      'مكتب بيوتنا العقاري',
      'بيوتنا للعقارات',
      'عقارات بيوتنا',
      'مؤسسة بيوتنا العقارية',
      'Buyootna Realty',
      'Buyootna Real Estate',
      'Buyootna Properties',
      'Buyootna Group',
      'Buyootna Company',
    ])('%s', (name) => {
      expect(isReservedName(name)).toBe(true);
      expect(() => assertNameNotReserved(name)).toThrow(
        'هذا الاسم محجوز لبيوتنا',
      );
    });
  });

  describe('allowed', () => {
    it.each([
      // The app's own default name for a person without one
      'مستخدم بيوتنا',
      'مستخدم  بيوتنا',
      'Buyootna User',
      // A distinctive word of its own, such as a place
      'عقارات بيوتنا الكويت',
      'بيوتنا الخالدية',
      'مكتب بيوتنا السالمية العقاري',
      'Buyootna Kuwait Realty',
      // Ordinary names, and words near the brand
      'أحمد محمد',
      'بيتنا',
      'بيوت الكويت',
      'دعم',
      'إدارة الأملاك',
      'Support Team',
      '',
    ])('%s', (name) => {
      expect(isReservedName(name)).toBe(false);
      expect(() => assertNameNotReserved(name)).not.toThrow();
    });

    it('nothing sent is nothing to check', () => {
      expect(isReservedName(null)).toBe(false);
      expect(isReservedName(undefined)).toBe(false);
      expect(() => assertNameNotReserved(undefined)).not.toThrow();
      expect(() => assertNameNotReserved(null)).not.toThrow();
    });
  });

  it('keeps a name already on file, but refuses changing to another reserved one', () => {
    expect(() => assertNameNotReserved('بيوتنا', 'بيوتنا')).not.toThrow();
    expect(() => assertNameNotReserved(' بيوتنا', 'بيوتنا ')).not.toThrow();
    expect(() => assertNameNotReserved('دعم بيوتنا', 'بيوتنا')).toThrow();
    expect(() => assertNameNotReserved('بيوتنا', 'أحمد')).toThrow();
  });

  it('answers 400 with the RESERVED_NAME code', () => {
    try {
      assertNameNotReserved('بيوتنا');
      fail('expected a refusal');
    } catch (e) {
      const err = e as { getStatus(): number; getResponse(): unknown };
      expect(err.getStatus()).toBe(400);
      expect(err.getResponse()).toMatchObject({ code: 'RESERVED_NAME' });
    }
  });
});
