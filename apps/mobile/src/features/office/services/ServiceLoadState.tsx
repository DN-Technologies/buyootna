import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

/** Loading, or a retry when the services couldn't be loaded. */
export default function ServiceLoadState({
  failed,
  onRetry,
}: {
  failed: boolean;
  onRetry: () => void;
}) {
  if (!failed) {
    return (
      <View testID="office-services-loading" className="flex-1 items-center justify-center pb-24">
        <ActivityIndicator color="#15304D" />
      </View>
    );
  }
  return (
    <View className="flex-1 items-center justify-center gap-4 px-5 pb-24">
      <Text
        className="text-center font-cairo-medium text-[14px] text-[#6B6A6A]"
        style={TEXT_DIR}
      >
        {t('officeApp.services.loadFailed')}
      </Text>
      <TouchableOpacity
        testID="office-services-retry"
        accessibilityRole="button"
        onPress={onRetry}
        className="h-11 items-center justify-center rounded-[24px] bg-[#15304D] px-8"
      >
        <Text className="font-cairo-semibold text-[14px] text-white">{t('common.retry')}</Text>
      </TouchableOpacity>
    </View>
  );
}
