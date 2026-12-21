import { useState } from 'react';

import {
  localPhone,
  usePhoneVerification,
} from '@/shared/hooks/verification/usePhoneVerification';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';

import type { ToastKind } from './EditProfileToast';
import type { PhoneCodeState } from './PhoneCodeHint';

export const PHONE_NOT_VERIFIED_MESSAGE =
  t('officeApp.profile.verifyBeforeSave');
export const PHONE_VERIFIED_MESSAGE = t('officeApp.profile.phoneVerified');

const toKuwait = (local: string) => `+965${local}`;

/**
 * A company's / office's phone on «تعديل الملف الشخصي» (Figma 10629:85557):
 * a new number is proven first («ارسال رمز التحقق» → «تحقق من الرقم»), and
 * only then can the page be saved («يرجى التحقق من رقم الهاتف قبل حفظ
 * التغييرات.» otherwise). A saved number not yet proven can be proven too.
 */
export function useBusinessPhoneCheck({
  phone,
  accountPhone,
  savedPhoneUnverified,
  showToast,
}: {
  // The field's value (any form; the last 8 digits count)
  phone: string;
  accountPhone?: string | null;
  // The account's number is on file but was never proven
  savedPhoneUnverified: boolean;
  showToast: (kind: ToastKind, message: string) => void;
}) {
  const [proven, setProven] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const check = usePhoneVerification(async (verified) => {
    setProven(localPhone(verified));
    showToast('success', PHONE_VERIFIED_MESSAGE);
    // The API made it the account's phone
    await useAuthStore.getState().refreshProfile();
  });

  const local = localPhone(phone);
  const isNew = local !== '' && local !== localPhone(accountPhone);
  const needsProof = isNew && local !== proven;
  const savedNeedsProof = !isNew && savedPhoneUnverified && local !== proven;

  const state: PhoneCodeState = sending
    ? 'sending'
    : needsProof
      ? local.length === 8
        ? 'ready'
        : 'idle'
      : savedNeedsProof
        ? 'ready'
        : local !== '' && local === proven
          ? 'verified'
          : 'idle';

  const send = async () => {
    if (state !== 'ready') return;
    setSending(true);
    try {
      await check.start(toKuwait(local));
    } finally {
      setSending(false);
    }
  };

  return {
    state,
    send,
    // Save refuses while a new number isn't proven
    blocksSave: needsProof,
    check,
  };
}
