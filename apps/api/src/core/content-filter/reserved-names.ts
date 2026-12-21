import { BadRequestException } from '@nestjs/common';

/**
 * Names reserved for Buyootna itself («رسائل بيوتنا الرسمية»): no profile
 * (individual, company, office or individual provider) may be named or
 * renamed «بيوتنا», "Buyootna", «دعم بيوتنا», «إدارة بيوتنا» or anything
 * else made only of the brand and official-sounding words, in any spelling
 * variant. Otherwise someone could pose as the official chat.
 *
 * A name is reserved when, once folded (see foldName), it contains the
 * brand and everything else in it is only words from OFFICIAL_WORDS.
 * So «دعم بيوتنا», «Buyootna Support», «شركة بيوتنا» and «فريق-بيوتنا»
 * are refused, while a name with a distinctive word of its own («عقارات
 * بيوتنا الكويت») and the app's own default «مستخدم بيوتنا» stay allowed.
 */

/**
 * Words that, next to the brand and nothing else, make a name read as
 * Buyootna's own account. Folded the same way as the name: staff and
 * official terms, and generic business types (شركة، مكتب، عقارات...). A
 * name with a distinctive word of its own, such as a place («عقارات بيوتنا
 * الكويت», «بيوتنا الخالدية»), stays allowed.
 */
const OFFICIAL_WORDS: readonly string[] = [
  // Arabic, with and without «ال»
  'دعم',
  'الدعم',
  'فني',
  'الفني',
  'اداره',
  'الاداره',
  'فريق',
  'الفريق',
  'خدمه',
  'الخدمه',
  'خدمات',
  'عملاء',
  'العملاء',
  'رسمي',
  'الرسمي',
  'رسميه',
  'الرسميه',
  'حساب',
  'الحساب',
  'تطبيق',
  'التطبيق',
  'منصه',
  'المنصه',
  'مساعده',
  'المساعده',
  'مسؤول',
  'المسؤول',
  'مشرف',
  'المشرف',
  'موظف',
  'تواصل',
  'اتصال',
  'مركز',
  'اشعارات',
  'الاشعارات',
  'اخبار',
  'اعلانات',
  'رسائل',
  'من',
  'و',
  'ل',
  // Generic business types (owner, 2026-12-21): «شركة بيوتنا» and
  // «بيوتنا للعقارات» read as Buyootna's own too
  'شركة',
  'الشركة',
  'مكتب',
  'المكتب',
  'مؤسسة',
  'المؤسسة',
  'عقارات',
  'العقارات',
  'للعقارات',
  'عقاري',
  'العقاري',
  'عقارية',
  'العقارية',
  // English
  'support',
  'team',
  'admin',
  'administration',
  'management',
  'manager',
  'official',
  'help',
  'helpdesk',
  'care',
  'customer',
  'customers',
  'service',
  'services',
  'app',
  'staff',
  'news',
  'info',
  'contact',
  'the',
  'and',
  'of',
  'company',
  'office',
  'realty',
  'real',
  'estate',
  'properties',
  'property',
  'group',
];

/** Always allowed: the app's own default name for a person without one. */
const ALLOWED_NAMES: readonly string[] = ['مستخدم بيوتنا', 'Buyootna User'];

// Latin, Cyrillic and Greek letters that look alike, folded to Latin
const LOOK_ALIKES: Record<string, string> = {
  а: 'a',
  е: 'e',
  о: 'o',
  у: 'y',
  р: 'p',
  с: 'c',
  к: 'k',
  т: 't',
  н: 'h',
  в: 'b',
  ь: 'b',
  і: 'i',
  ї: 'i',
  α: 'a',
  β: 'b',
  ο: 'o',
  υ: 'u',
  τ: 't',
  ν: 'v',
  η: 'n',
  ι: 'i',
  ε: 'e',
  ү: 'y',
  // Leetspeak digits and symbols
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '@': 'a',
  $: 's',
  // Arabic look-alikes: Persian/Urdu forms and dotless letters
  ی: 'ي',
  ې: 'ي',
  ۍ: 'ي',
  ے: 'ي',
  ٸ: 'ي',
  ک: 'ك',
  ڪ: 'ك',
  ە: 'ه',
  ھ: 'ه',
  ۀ: 'ه',
  ہ: 'ه',
  ۃ: 'ه',
  ٮ: 'ب',
  ں: 'ن',
  ٹ: 'ت',
  ٺ: 'ت',
  ټ: 'ت',
  ۆ: 'و',
  ۇ: 'و',
  ۈ: 'و',
  ٶ: 'و',
};

/**
 * One name, folded so spelling tricks compare equal: compatibility forms
 * (Arabic presentation forms, full-width Latin) unfolded, case, diacritics,
 * tatweel and invisible marks dropped, alef/hamza/ya/ta marbuta forms and
 * look-alike letters merged, a letter repeated within a word counted once,
 * then everything but letters removed (spaces, dots, dashes, digits).
 */
export function foldName(name: string): string {
  return (
    name
      .normalize('NFKC')
      .toLowerCase()
      // Combining marks: Latin accents (after NFD) and Arabic diacritics,
      // the superscript alef and tatweel
      .normalize('NFD')
      .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '')
      // Zero-width and direction marks
      .replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff\u00ad]/g, '')
      .normalize('NFC')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/./gu, (c) => LOOK_ALIKES[c] ?? c)
      // Repeats inside a word first: across a space they are two words
      // («حساب بيوتنا» keeps both ب)
      .replace(/(\p{L})\1+/gu, '$1')
      .replace(/[^\p{L}]/gu, '')
  );
}

/**
 * The brand once folded: «بيوتنا» (with ا، ى or ه at the end) and the
 * Latin spellings "Buyootna", "Buyutna", "Beyootna", "Bayootna", "Buyoutna"
 * (b, up to two vowels, y, one or two vowels, then tna / tnah / tnh).
 */
const BRAND_FORMS: string[] = (() => {
  const vowels = ['a', 'e', 'i', 'o', 'u'];
  const upTo = (n: number): string[] =>
    n === 0
      ? ['']
      : [
          ...upTo(n - 1),
          ...upTo(n - 1).flatMap((p) => vowels.map((v) => p + v)),
        ];
  const zeroToTwo = [...new Set(upTo(2))];
  const oneToTwo = zeroToTwo.filter((v) => v.length > 0);
  const latin = zeroToTwo.flatMap((a) =>
    oneToTwo.flatMap((b) =>
      ['tna', 'tnah', 'tnh'].map((end) => `b${a}y${b}${end}`),
    ),
  );
  return ['بيوتنا', 'بيوتني', 'بيوتنه', ...latin];
})();

// As spelt, and folded («oo» once): a dot between letters keeps both
const BRAND = new Set([...BRAND_FORMS, ...BRAND_FORMS.map(foldName)]);
const OFFICIAL = new Set(OFFICIAL_WORDS.map(foldName));
const LONGEST = Math.max(...[...BRAND, ...OFFICIAL].map((w) => w.length));
const ALLOWED = new Set(ALLOWED_NAMES.map(foldName));

/** Whether a profile name is reserved for Buyootna (see the top). */
export function isReservedName(name: string | null | undefined): boolean {
  if (!name) return false;
  const folded = foldName(name);
  if (!folded || ALLOWED.has(folded)) return false;
  // Word break over the folded name: plain[i] = folded[0..i) is official
  // words only, branded[i] = the same with the brand at least once
  const plain: boolean[] = [true];
  const branded: boolean[] = [false];
  for (let i = 1; i <= folded.length; i++) {
    plain[i] = false;
    branded[i] = false;
    for (let j = Math.max(0, i - LONGEST); j < i; j++) {
      const word = folded.slice(j, i);
      if (OFFICIAL.has(word)) {
        if (plain[j]) plain[i] = true;
        if (branded[j]) branded[i] = true;
      }
      if (BRAND.has(word) && (plain[j] || branded[j])) branded[i] = true;
    }
  }
  return branded[folded.length];
}

/** The answer when a name is reserved. */
export function reservedNameError(): BadRequestException {
  return new BadRequestException({
    statusCode: 400,
    message: 'هذا الاسم محجوز لبيوتنا، يرجى اختيار اسم آخر',
    code: 'RESERVED_NAME',
  });
}

/**
 * Refuses a new or changed name that is reserved. `current` is the name on
 * file: keeping it unchanged is never refused, so a profile that already
 * has such a name (listed by the reserved-names report, renamed by nobody)
 * can still save the rest of its profile.
 */
export function assertNameNotReserved(
  name: string | null | undefined,
  current?: string | null,
): void {
  if (name === undefined || name === null) return;
  if (current !== undefined && current !== null) {
    if (name.trim() === current.trim()) return;
  }
  if (isReservedName(name)) throw reservedNameError();
}
