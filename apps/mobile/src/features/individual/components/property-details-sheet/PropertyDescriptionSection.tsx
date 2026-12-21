import { Text, View } from 'react-native';

import { t } from '@/shared/i18n';
import { CONTENT_TEXT } from '@/shared/utils/rtlText';

interface PropertyDescriptionSectionProps {
  description?: string;
}

export default function PropertyDescriptionSection({
  description,
}: PropertyDescriptionSectionProps) {
  if (!description) return null;

  return (
    <View className="mb-5 items-start">
      <Text className="mb-1 font-cairo-bold text-base text-[#6B6A6A]">
        {t('activity.ads.description')}
      </Text>
      <Text
        className="font-cairo text-sm leading-6 text-[#111111]"
        style={CONTENT_TEXT}
      >
        {description}
      </Text>
    </View>
  );
}
