import { useRouter } from 'expo-router';
import { Text, TouchableOpacity, View } from 'react-native';

import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';

import { INSIGHTS_TEXT } from './strings';

/** «العملاء المحتملون» › the «المطابقة» card (D3), with the flag on only. */
export default function MatchingInsightsEntry() {
  const router = useRouter();
  if (!useFeatureFlag('business-stories')) return null;
  return (
    <TouchableOpacity
      testID="leads-matching-insights"
      activeOpacity={0.8}
      onPress={() => router.push('/matching-insights' as never)}
      className="mb-1 flex-row items-center gap-3 rounded-md border-[0.5px] border-[#C5A36D] bg-[#FBF6EC] px-3 py-3"
    >
      <View className="flex-1 gap-0.5">
        <Text className="text-left font-cairo-semibold text-[14px] text-[#15304D]">
          {INSIGHTS_TEXT.entryTitle}
        </Text>
        <Text className="text-left font-cairo text-[12px] text-[#6B6A6A]">
          {INSIGHTS_TEXT.entryBody}
        </Text>
      </View>
      <Text className="font-cairo-semibold text-[14px] text-[#15304D]">‹</Text>
    </TouchableOpacity>
  );
}
