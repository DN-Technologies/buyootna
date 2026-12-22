import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { serviceName } from '@/shared/data/serviceCatalog';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import {
  LockedDropdown,
  OfficeActivitiesDropdown,
  SpecialtyDropdown,
} from '../ActivitiesDropdown';
import {
  ExpiryField,
  LicenseFilePicker,
  LicenseNumberField,
} from '../form';
import { CheckLargeIcon } from '../icons';
import type {
  VerificationField,
  VerificationRequest,
} from '../verification.service';
import { IssueBox, IssueText, LicenseFileRow } from '../VerificationParts';
import type { CompleteVerificationForm } from './useCompleteVerification';

// The cards of «استكمال بيانات طلب التوثيق» (Figma 10541:180969,
// 10541:181077): one per field sent back, then the accepted ones

export const FIELD_LABEL: Record<VerificationField, string> = {
  licenseFile: t('companyApp.verify.licensePhoto'),
  licenseNumber: t('auth.business.licenseNumber'),
  licenseActivity: t('officeApp.profile.activity'),
  licenseExpiry: t('companyApp.verify.expiry'),
};

/** "أ، ب وج" */
const joinArabic = (items: string[]) =>
  items.length < 2
    ? items.join('')
    : t('companyApp.verify.listAnd', { list: items.slice(0, -1).join(t('companyApp.verify.listSep')), last: items[items.length - 1] });

/** A field sent back: its title, a rule, the reason and the new value. */
function FieldCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="w-full gap-4 rounded-[6px] bg-[#F9FAFE] p-3.5">
      <View className="w-full gap-3">
        <Text
          className="font-cairo-bold text-[13px] text-[#111111]"
          style={{ lineHeight: 16, ...TEXT_DIR }}
        >
          {title}
        </Text>
        <View className="h-px w-full bg-[#ECECEC]" />
      </View>
      {children}
    </View>
  );
}

interface CardProps {
  form: CompleteVerificationForm;
  request: VerificationRequest;
  reason: string;
}

/**
 * The file that was sent and why, then the drop zone; once picked, the
 * file and «استبدال صورة الرخصة» (10541:181198).
 */
export function LicenseFileCard({ form, request, reason }: CardProps) {
  return (
    <FieldCard title={FIELD_LABEL.licenseFile}>
      <IssueBox>
        <LicenseFileRow
          url={request.licenseFileUrl}
          name={request.licenseFileName}
          size={request.licenseFileSize}
          mimeType={request.licenseFileType}
          date={request.submittedAt}
        />
        <IssueText>{reason}</IssueText>
      </IssueBox>
      <LicenseFilePicker file={form.file} onPick={() => void form.pick()} />
    </FieldCard>
  );
}

export function LicenseNumberCard({ form, request, reason }: CardProps) {
  return (
    <FieldCard title={FIELD_LABEL.licenseNumber}>
      <IssueBox>
        <Text
          className="w-full font-cairo-medium text-[14px] text-[#9C1E28]"
          style={{ lineHeight: 17, ...TEXT_DIR }}
        >
          {`${t('companyApp.verify.yourNumber')} `}
          <Text className="font-cairo-bold">“{request.licenseNumber}”</Text>
          {` ${reason}`}
        </Text>
      </IssueBox>
      <LicenseNumberField
        testID="verification-new-license-number"
        label={t('companyApp.verify.enterNumber')}
        required={false}
        value={form.licenseNumber}
        onChange={form.setLicenseNumber}
      />
    </FieldCard>
  );
}

/** An office ticks its activities; a company's is its specialty. */
export function ActivityCard({ form, request, reason }: CardProps) {
  return (
    <FieldCard title={FIELD_LABEL.licenseActivity}>
      <IssueBox>
        <IssueText>{reason}</IssueText>
      </IssueBox>
      {form.isOffice ? (
        <OfficeActivitiesDropdown
          label={t('companyApp.verify.pickActivity')}
          selected={form.officeActivities}
          onChange={form.setOfficeActivities}
        />
      ) : form.specialty ? (
        <LockedDropdown
          testID="verification-specialty-locked"
          label={t('companyApp.specialty')}
          value={serviceName(form.specialty)}
        />
      ) : (
        <SpecialtyDropdown
          value={form.activity || request.licenseActivity || ''}
          onChange={form.setActivity}
        />
      )}
    </FieldCard>
  );
}

export function ExpiryCard({ form, request, reason }: CardProps) {
  return (
    <FieldCard title={FIELD_LABEL.licenseExpiry}>
      <IssueBox>
        <IssueText>{reason}</IssueText>
      </IssueBox>
      <ExpiryField
        testID="verification-new-expiry"
        label={t('companyApp.verify.pickExpiry')}
        value={form.expiry}
        date={form.expiryDate}
        placeholder={request.licenseExpiry ?? undefined}
        onChange={form.setExpiryPicked}
      />
    </FieldCard>
  );
}

/** «بيانات أخرى مقبولة»: what stays as sent. */
export function AcceptedCard({ fields }: { fields: VerificationField[] }) {
  return (
    <View
      testID="verification-accepted"
      className="w-full flex-row items-start gap-1.5 rounded-[6px] bg-[#F9FAFE] px-3 pb-3 pt-2.5"
    >
      <CheckLargeIcon width={24} height={24} />
      <View className="flex-1 items-start gap-2">
        <Text
          className="font-cairo-bold text-[15px] text-[#111111]"
          style={{ lineHeight: 20, ...TEXT_DIR }}
        >
          {t('companyApp.verify.otherAccepted')}
        </Text>
        <Text
          className="w-full font-cairo-medium text-[14px] text-[#6B6A6A]"
          style={{ lineHeight: 17, ...TEXT_DIR }}
        >
          {fields.length > 1
            ? t('companyApp.verify.acceptedMany', { fields: joinArabic(fields.map((field) => FIELD_LABEL[field])) })
            : t('companyApp.verify.acceptedOne', { fields: joinArabic(fields.map((field) => FIELD_LABEL[field])) })}
        </Text>
      </View>
    </View>
  );
}
