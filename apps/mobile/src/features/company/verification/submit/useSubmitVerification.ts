import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';

import { joinActivities } from '../activities';
import { licenseNumberLengthError } from '../format';
import { pickLicenseFile } from '../pickLicense';
import { useRegisteredSpecialty } from '../RegisteredSpecialty';
import { useCompanyVerification } from '../useCompanyVerification';
import { type LicenseFile, verificationService } from '../verification.service';
import { markVerificationSent } from '../verificationRoutes';

/**
 * «تقديم طلب توثيق»'s form. With `?mode=renew` («تحديث البيانات») only the
 * new expiry (required) and maybe a new image are sent; النشاط and the
 * number stay as verified.
 */
export function useSubmitVerification() {
  const router = useRouter();
  const renew = useLocalSearchParams<{ mode?: string }>().mode === 'renew';
  const isOffice = useAuthStore((s) => s.activeIdentity?.type === 'OFFICE');
  const { identityId, data, invalidate } = useCompanyVerification();
  // The registered specialty is what gets verified: shown fixed
  const specialty = useRegisteredSpecialty();

  const [activities, setActivities] = useState<string[]>([]);
  const [activity, setActivity] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  // The 5–10 digits message shows once the field was left or sent
  const [licenseTouched, setLicenseTouched] = useState(false);
  const [expiry, setExpiry] = useState('');
  const [expiryDate, setExpiryDate] = useState<Date | null>(null);
  const [file, setFile] = useState<LicenseFile | null>(null);
  const [sending, setSending] = useState(false);

  const licenseError = licenseTouched
    ? licenseNumberLengthError(licenseNumber)
    : null;

  const pick = async () => {
    const picked = await pickLicenseFile();
    if (picked) setFile(picked);
  };

  const setExpiryPicked = (text: string, date: Date) => {
    setExpiry(text);
    setExpiryDate(date);
  };

  // What's missing, in the order the fields are shown
  const missing = (): string | null => {
    if (renew) return expiry ? null : t('companyApp.verify.pickNewExpiry');
    if (isOffice && activities.length === 0) return t('companyApp.verify.chooseActivity');
    if (!licenseNumber.trim()) return t('companyApp.verify.numberRequired');
    if (!file) return t('companyApp.verify.photoRequired');
    return null;
  };

  const send = async () => {
    if (!identityId || sending) return;
    if (!renew && licenseNumberLengthError(licenseNumber)) {
      setLicenseTouched(true);
      return;
    }
    const why = missing();
    if (why) {
      showAlert(t('common.notice'), why);
      return;
    }
    setSending(true);
    try {
      await verificationService.submit(
        identityId,
        renew
          ? {
              kind: 'RENEWAL',
              licenseExpiry: expiry,
              licenseExpiryDate: expiryDate,
              file,
            }
          : {
              licenseNumber: licenseNumber.trim(),
              licenseActivity: isOffice
                ? joinActivities(activities)
                : (specialty ?? (activity || undefined)),
              licenseExpiry: expiry || undefined,
              licenseExpiryDate: expiryDate,
              file,
            },
      );
      await invalidate();
      // Back on the More tab, «تم إرسال طلبك بنجاح» shows over it
      // (10541:180950)
      markVerificationSent();
      router.back();
    } catch (error) {
      showAlert(t('common.error'), getApiErrorMessage(error, t('companyApp.verify.sendFailed')));
    } finally {
      setSending(false);
    }
  };

  return {
    renew,
    isOffice,
    // The renewal needs the verified licence first
    loading: renew && !data,
    license: data?.license ?? null,
    specialty,
    activities,
    setActivities,
    activity,
    setActivity,
    licenseNumber,
    setLicenseNumber,
    touchLicense: () => setLicenseTouched(true),
    licenseError,
    expiry,
    expiryDate,
    setExpiryPicked,
    file,
    pick,
    sending,
    send,
  };
}

export type SubmitVerificationForm = ReturnType<typeof useSubmitVerification>;
