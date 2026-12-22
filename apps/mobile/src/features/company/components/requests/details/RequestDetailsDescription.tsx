import { Text, View } from 'react-native';

import { t } from '@/shared/i18n';
import { CONTENT_TEXT, TEXT_DIR } from '@/shared/utils/rtlText';

export interface RequestDetailsDescriptionProps {
  description: string;
}

export default function RequestDetailsDescription({
  description,
}: RequestDetailsDescriptionProps) {
  return (
    <View className="mt-4">
      {/* Section Title */}
      <Text
        testID="request-details-description-title"
        className="mb-2 font-cairo-bold text-[14px] text-[#111111]"
        style={TEXT_DIR}
      >
        {t('activity.ads.description')}
      </Text>

      {/* Body Text */}
      <Text
        testID="request-details-description-body"
        className="font-cairo-regular text-[13px] leading-[22px] text-[#6B6A6A]"
        style={CONTENT_TEXT}
      >
        {description}
      </Text>
    </View>
  );
}
