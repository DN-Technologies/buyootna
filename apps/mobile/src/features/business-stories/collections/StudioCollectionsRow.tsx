import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Text, TouchableOpacity, View } from 'react-native';

import type { StoryCollection } from '@/shared/api/collections.service';
import { t } from '@/shared/i18n';
import { formatNumber } from '@/shared/utils/formatNumber';
import { TEXT_DIR } from '@/shared/utils/rtlText';

/**
 * Business Stories F5 in the studio: «مجموعة قصص» to make one, then the
 * published collections with their combined numbers.
 */
export default function StudioCollectionsRow({ collections }: { collections: StoryCollection[] }) {
  const router = useRouter();
  return (
    <View className="gap-2">
      <TouchableOpacity
        testID="studio-collection-new"
        accessibilityRole="button"
        activeOpacity={0.8}
        onPress={() => router.push('/stories/collection' as never)}
        className="h-10 flex-row items-center justify-center gap-2 rounded-full border border-[#15304D]"
      >
        <Feather name="layers" size={16} color="#15304D" />
        <Text className="font-cairo-semibold text-[13px] text-[#15304D]">{t('storyCollections.new')}</Text>
      </TouchableOpacity>
      {collections.map((c) => (
        <View
          key={c.id}
          testID={`studio-collection-${c.id}`}
          className="gap-0.5 rounded-md border border-[#ECECEC] bg-white px-3 py-2"
        >
          <Text style={TEXT_DIR} numberOfLines={1} className="font-cairo-semibold text-[13px] text-[#111111]">
            {c.title}
          </Text>
          <Text style={TEXT_DIR} className="font-cairo text-[11px] text-[#6B6A6A]">
            {[
              t('storyCollections.storiesCount', { count: c.stories.length }),
              t('storyCollections.stats', {
                views: formatNumber(c.views),
                interested: formatNumber(c.interested),
              }),
            ].join(' · ')}
          </Text>
        </View>
      ))}
    </View>
  );
}
