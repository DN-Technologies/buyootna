/** Business Stories F5 «مجموعة قصص»: one story per listing, all together. */
export const COLLECTION_LIMITS = {
  minStories: 2,
  maxStories: 10,
  titleMax: 60,
  // The business's collections listed in the studio
  listed: 20,
} as const;

export const COLLECTION_TEXT = {
  notFound: 'المجموعة غير موجودة',
  mismatch: 'قصص المجموعة لا تطابق ما رُفع، أعد إنشاء المجموعة',
  sameListing: 'لكل إعلان قصة واحدة في المجموعة',
  incomplete: 'تعذّر رفع إحدى قصص المجموعة، أعد إنشاء المجموعة',
  tooFew: 'المجموعة من قصتين إلى 10 قصص',
  titleRequired: 'اكتب عنوان المجموعة',
} as const;
