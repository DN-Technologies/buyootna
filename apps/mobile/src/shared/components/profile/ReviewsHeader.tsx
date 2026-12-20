import { Feather } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';

/**
 * «التقييمات» with «الترتيب حسب» across from it, on an office's and a
 * company's profile. The only sort there (owner): ReviewsSummarySection,
 * right below, gets no onSortPress.
 */
export default function ReviewsHeader({ onOpenSort }: { onOpenSort: () => void }) {
  return (
    <View className="mb-4 flex-row items-center justify-between">
      <Text className="font-cairo-semibold text-[14px] text-[#6B6A6A]">
        {t('profile.reviewsTab')}
      </Text>
      <TouchableOpacity
        testID="reviews-sort"
        accessibilityRole="button"
        activeOpacity={0.7}
        onPress={onOpenSort}
        hitSlop={10}
        className="flex-row items-center gap-1.5"
      >
        <Feather name="sliders" size={14} color="#6B6A6A" />
        <Text
          numberOfLines={1}
          className="font-cairo-medium text-xs text-[#6B6A6A]"
        >
          {t('common.sortBy')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
