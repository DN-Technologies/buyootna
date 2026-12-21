import { Text, View } from 'react-native';

import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

interface CompanySignupProgressProps {
  step: number;
  totalSteps: number;
}

/**
 * «خطوة 2/1» over a bar (Figma 8782:31955): green from the right, a third
 * of the way on the first step and full on the last.
 */
export const CompanySignupProgress: React.FC<CompanySignupProgressProps> = ({
  step,
  totalSteps,
}) => {
  const filled = step >= totalSteps ? 1 : step / (totalSteps + 1);
  return (
    <View className="mb-3 w-full" style={{ gap: 5 }}>
      <Text
        testID="company-signup-progress"
        className="font-cairo-semibold text-[12px] leading-[14px] text-[#6B6A6A]"
        style={TEXT_DIR}
      >
        {t('auth.signup.step', { step, totalSteps })}
      </Text>
      {/* Right to left in this RTL app: the bar fills from the start */}
      <View className="h-1 w-full flex-row overflow-hidden rounded bg-[#D7D7D7]">
        <View
          testID="company-signup-progress-fill"
          className="h-full rounded bg-[#00A447]"
          style={{ width: `${filled * 100}%` }}
        />
      </View>
    </View>
  );
};
