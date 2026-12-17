/**
 * What an ad shows of its numbers, from its «طرق التواصل»: with both «اتصال»
 * and «واتساب» off, no number leaves the server (the app shows only
 * «مراسلة»). With one on, the number stays: WhatsApp uses it too.
 */
export function adNumbersVisible(ad: {
  showPhone?: boolean | null;
  showWhatsapp?: boolean | null;
}): boolean {
  return ad.showPhone !== false || ad.showWhatsapp !== false;
}

/** The owner's «الخصوصية» switches (UserSettings); null: never changed. */
export interface OwnerContactPrefs {
  showPhone?: boolean | null;
  showWhatsapp?: boolean | null;
}

/** The office's «ادارة الاعلانات» switch; null: not an office. */
export interface OfficeContactPrefs {
  adsAllowCall?: boolean | null;
}

/**
 * The owner's «اظهار رقم الهاتف» / «اظهار رقم الواتساب» switched off hides
 * that way of contact on every one of their ads, whatever each ad was
 * published with (QA: the number still showed, and was in the ad's data).
 * The switches live in the individual app's settings, so they cover ads
 * posted as an individual; a company or office has its own contact number.
 *
 * An office's «السماح بالاتصال المباشر» off hides «اتصال» on all its ads.
 * Offices have no WhatsApp, so no number is left to send.
 */
export function adContactWithOwnerPrefs<
  T extends {
    showPhone?: boolean | null;
    showWhatsapp?: boolean | null;
    phoneNumber?: string | null;
    whatsappNumber?: string | null;
  },
>(
  ad: T,
  identityType: string | null | undefined,
  owner: OwnerContactPrefs | null | undefined,
  office?: OfficeContactPrefs | null,
) {
  const applies = identityType === 'INDIVIDUAL' && !!owner;
  const officeOff = identityType === 'OFFICE' && office?.adsAllowCall === false;
  const showPhone =
    ad.showPhone !== false &&
    !officeOff &&
    !(applies && owner.showPhone === false);
  const showWhatsapp =
    ad.showWhatsapp !== false &&
    !officeOff &&
    !(applies && owner.showWhatsapp === false);
  const numbersVisible = adNumbersVisible({ showPhone, showWhatsapp });
  return {
    showPhone,
    showWhatsapp,
    phoneNumber: numbersVisible ? (ad.phoneNumber ?? null) : null,
    whatsappNumber: numbersVisible ? (ad.whatsappNumber ?? null) : null,
    numbersVisible,
  };
}

// For Prisma selects: the owner's switches, through the ad's identity
export const OWNER_CONTACT_PREFS_SELECT = {
  settings: { select: { showPhone: true, showWhatsapp: true } },
} as const;
