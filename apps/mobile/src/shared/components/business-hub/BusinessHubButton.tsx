import { Feather } from '@expo/vector-icons';
import { forwardRef } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { CENTRE_SIZE } from '@/shared/components/home-bar/layout';
import { FLOATING } from '@/shared/components/ui/floating';
import { t } from '@/shared/i18n';

import { badgeText, hubButtonLabel } from './hubItems';

interface BusinessHubButtonProps {
  // What needs an answer; null while loading or after an error (no number)
  count: number | null;
  onPress: () => void;
  onLayout?: () => void;
}

/**
 * «مركز العمل» in the bar's middle: the individual's map button's size,
 * border and shadow, with the red count of what needs an answer (none at
 * zero, and none until it's known).
 */
const BusinessHubButton = forwardRef<View, BusinessHubButtonProps>(
  function BusinessHubButton({ count, onPress, onLayout }, ref) {
    return (
      <View ref={ref} collapsable={false} onLayout={onLayout}>
        <TouchableOpacity
          testID="business-hub-button"
          accessibilityRole="button"
          accessibilityLabel={hubButtonLabel(count)}
          accessibilityHint={t('chat.hub.hint')}
          activeOpacity={0.7}
          onPress={onPress}
          className="items-center justify-center rounded-full"
          style={[
            {
              width: CENTRE_SIZE,
              height: CENTRE_SIZE,
              borderWidth: 0.5,
              borderColor: '#C5A36D',
            },
            FLOATING,
          ]}
        >
          <Feather name="briefcase" size={19} color="#15304D" />
        </TouchableOpacity>
        {!!count && (
          <View
            testID="business-hub-count"
            pointerEvents="none"
            className="absolute -end-[4px] -top-[4px] h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#BA0003] px-[4px]"
          >
            <Text
              className="font-cairo-bold text-[11px] leading-[18px] text-white"
              style={{ textAlign: 'center', includeFontPadding: false }}
              maxFontSizeMultiplier={1.1}
            >
              {badgeText(count)}
            </Text>
          </View>
        )}
      </View>
    );
  },
);

export default BusinessHubButton;
