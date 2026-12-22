import type { ReactNode } from 'react';
import { Text, TouchableOpacity } from 'react-native';

import { t } from '@/shared/i18n';

import { BookEditIcon, ClockBlueIcon, VerifyWhiteIcon } from './icons';
import type { VerificationState } from './useCompanyVerification';

// The card's second button by state: «طلب توثيق» (Figma 11312:200011),
// «طلبك قيد المراجعة» (10541:179964), «استكمال البيانات» (10541:180114),
// «حساب موثق» (10665:35520, greyed: nothing to do) and «تحديث البيانات»
// (10665:35698, the licence expires within 30 days)
const LOOK: Record<
  VerificationState,
  { label: string; bg: string; color: string; size: number; icon?: ReactNode }
> = {
  none: { label: t('companyApp.verify.request'), bg: '#D9E2EE', color: '#15304D', size: 14 },
  pending: {
    label: t('companyApp.verify.underReview'),
    bg: '#E0EAF9',
    color: '#1849A9',
    size: 13,
    icon: <ClockBlueIcon width={14} height={14} />,
  },
  'changes-requested': {
    label: t('companyApp.verify.complete'),
    bg: '#FFF9DA',
    color: '#B97500',
    size: 14,
    icon: <BookEditIcon width={18} height={18} />,
  },
  verified: {
    label: t('companyApp.verify.verified'),
    bg: '#A6A6A6',
    color: '#FFFFFF',
    size: 14,
    icon: <VerifyWhiteIcon width={13.263} height={14} />,
  },
  'renewal-due': {
    label: t('companyApp.verify.update'),
    bg: '#FFF9DA',
    color: '#B97500',
    size: 14,
    icon: <BookEditIcon width={18} height={18} />,
  },
};

export default function VerificationButton({
  state,
  onPress,
}: {
  state: VerificationState;
  onPress: () => void;
}) {
  const look = LOOK[state];
  // Verified: shown, not pressed
  const disabled = state === 'verified';
  return (
    <TouchableOpacity
      testID={`verification-button-${state}`}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      activeOpacity={0.7}
      onPress={onPress}
      className="h-9 flex-1 flex-row items-center justify-center gap-1 rounded-[24px] px-2"
      style={{ backgroundColor: look.bg }}
    >
      {/* The icon sits right of the label: first in RTL */}
      {look.icon}
      <Text
        numberOfLines={1}
        className="font-cairo-bold"
        style={{ color: look.color, fontSize: look.size }}
      >
        {look.label}
      </Text>
    </TouchableOpacity>
  );
}
