import { useState } from 'react';

import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';

import { joinActivities, splitActivities } from '../activities';
import { licenseNumberLengthError } from '../format';
import { pickLicenseFile } from '../pickLicense';
import { useRegisteredSpecialty } from '../RegisteredSpecialty';
import { useCompanyVerification } from '../useCompanyVerification';
import {
  type LicenseFile,
  type VerificationField,
  verificationService,
} from '../verification.service';

export const FIELDS: VerificationField[] = [
  'licenseFile',
  'licenseNumber',
  'licenseActivity',
  'licenseExpiry',
];

/**
 * «استكمال بيانات طلب التوثيق»'s form: what the admin sent back, the new
 * values for those fields only, and sending them again.
 */
export function useCompleteVerification(onSent: () => void) {
  const { identityId, request, invalidate } = useCompanyVerification();
  const isOffice = useAuthStore((s) => s.activeIdentity?.type === 'OFFICE');
  // The registered specialty is what gets verified: shown fixed
  const specialty = useRegisteredSpecialty();

  const [file, setFile] = useState<LicenseFile | null>(null);
  const [licenseNumber, setLicenseNumber] = useState('');
  const [activity, setActivity] = useState('');
  // An office ticks its activities; starts from what it sent
  const [ticked, setTicked] = useState<string[] | null>(null);
  const officeActivities = ticked ?? splitActivities(request?.licenseActivity);
  const [expiry, setExpiry] = useState('');
  const [expiryDate, setExpiryDate] = useState<Date | null>(null);
  const [sending, setSending] = useState(false);

  const issues = request?.issues ?? {};
  const asked = FIELDS.filter((field) => issues[field]);
  const accepted = FIELDS.filter((field) => !issues[field]);
  // A general note, unless it's the same text as every field's
  const note =
    issues.note && asked.some((field) => issues[field] !== issues.note)
      ? issues.note
      : undefined;

  const pick = async () => {
    const picked = await pickLicenseFile();
    if (picked) setFile(picked);
  };

  const setExpiryPicked = (text: string, date: Date) => {
    setExpiry(text);
    setExpiryDate(date);
  };

  // What's still missing, in the order the cards are shown
  const missing = (): string | null => {
    if (issues.licenseFile && !file) return t('companyApp.verify.replacePhoto');
    if (issues.licenseNumber && !licenseNumber.trim()) {
      return t('companyApp.verify.needNumber');
    }
    // 5 to 10 digits (owner)
    if (issues.licenseNumber) {
      const lengthError = licenseNumberLengthError(licenseNumber);
      if (lengthError) return lengthError;
    }
    if (issues.licenseActivity && isOffice && officeActivities.length === 0) {
      return t('companyApp.verify.chooseActivity');
    }
    if (issues.licenseActivity && !isOffice && !specialty && !activity) {
      return t('companyApp.verify.needActivity');
    }
    if (issues.licenseExpiry && !expiry) return t('companyApp.verify.needExpiry');
    return null;
  };

  const resend = async () => {
    if (!identityId || sending) return;
    const why = missing();
    if (why) {
      showAlert(t('common.notice'), why);
      return;
    }
    setSending(true);
    try {
      await verificationService.resubmit(identityId, {
        licenseNumber: issues.licenseNumber ? licenseNumber.trim() : undefined,
        licenseActivity: issues.licenseActivity
          ? isOffice
            ? joinActivities(officeActivities)
            : (specialty ?? activity)
          : undefined,
        licenseExpiry: issues.licenseExpiry ? expiry : undefined,
        licenseExpiryDate: issues.licenseExpiry ? expiryDate : undefined,
        file: issues.licenseFile ? file : undefined,
      });
      await invalidate();
      onSent();
    } catch (error) {
      showAlert(t('common.error'), getApiErrorMessage(error, t('companyApp.verify.sendFailed')));
    } finally {
      setSending(false);
    }
  };

  return {
    request,
    issues,
    accepted,
    note,
    isOffice,
    specialty,
    file,
    pick,
    licenseNumber,
    setLicenseNumber,
    activity,
    setActivity,
    officeActivities,
    setOfficeActivities: setTicked,
    expiry,
    expiryDate,
    setExpiryPicked,
    sending,
    resend,
  };
}

export type CompleteVerificationForm = ReturnType<
  typeof useCompleteVerification
>;
