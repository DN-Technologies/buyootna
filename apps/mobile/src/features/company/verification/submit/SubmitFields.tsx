import { Text, View } from 'react-native';

import FieldLabel from '@/features/company/components/invoice/FieldLabel';
import { serviceName } from '@/shared/data/serviceCatalog';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { activityText } from '../activities';
import {
  LockedDropdown,
  OfficeActivitiesDropdown,
  SpecialtyDropdown,
} from '../ActivitiesDropdown';
import {
  ExpiryField,
  LicenseFilePicker,
  LicenseNumberField,
  LockedTextField,
} from '../form';
import type { SubmitVerificationForm } from './useSubmitVerification';

// The fields of «تقديم طلب توثيق» (Figma 10541:181051) and of its renewal
// (10541:181415)

type Props = { form: SubmitVerificationForm };

/**
 * A first request's النشاط and number: an office ticks its activities, a
 * company's is its registered specialty, fixed (or, without one, picked).
 */
export function NewRequestFields({ form }: Props) {
  return (
    <>
      {form.isOffice ? (
        <OfficeActivitiesDropdown
          selected={form.activities}
          onChange={form.setActivities}
        />
      ) : form.specialty ? (
        <View className="gap-2">
          <LockedDropdown
            testID="verification-specialty-locked"
            label={t('companyApp.specialty')}
            value={serviceName(form.specialty)}
          />
          <Text
            className="font-cairo-regular text-[12px] text-[#6B6A6A]"
            style={{ lineHeight: 20, ...TEXT_DIR }}
          >
            {t('companyApp.verify.specialtyHint')}
          </Text>
        </View>
      ) : (
        <SpecialtyDropdown value={form.activity} onChange={form.setActivity} />
      )}
      <LicenseNumberField
        value={form.licenseNumber}
        onChange={form.setLicenseNumber}
        onBlur={form.touchLicense}
        error={form.licenseError}
      />
    </>
  );
}

/** A renewal's النشاط and number, as verified: locked. */
export function RenewalLockedFields({ form }: Props) {
  return (
    <>
      <LockedDropdown
        testID="verification-activity-locked"
        label={t('officeApp.profile.activity')}
        value={activityText(form.license?.licenseActivity)}
      />
      <LockedTextField
        testID="verification-license-number-locked"
        label={t('auth.business.licenseNumber')}
        value={form.license?.licenseNumber ?? ''}
      />
    </>
  );
}

/** «تاريخ انتهاء»: optional on a first request, required on a renewal. */
export function ExpiryInput({ form }: Props) {
  return (
    <ExpiryField
      required={form.renew}
      value={form.expiry}
      date={form.expiryDate}
      placeholder={
        form.renew ? (form.license?.licenseExpiry ?? undefined) : undefined
      }
      onChange={form.setExpiryPicked}
    />
  );
}

/**
 * «صورة الرخصة»: required on a first request (its *); a renewal keeps the
 * verified image unless a new one is picked.
 */
export function LicenseImageField({ form }: Props) {
  return (
    <View className="w-full gap-3">
      <FieldLabel text={t('companyApp.verify.licensePhoto')} required={!form.renew} />
      <View className="w-full gap-2">
        <LicenseFilePicker file={form.file} onPick={() => void form.pick()} />
        <Text
          className="w-full font-cairo-medium text-[12px] text-[#111111]"
          style={TEXT_DIR}
        >
          {t('officeApp.profile.licenseVerifies')}
        </Text>
      </View>
    </View>
  );
}
