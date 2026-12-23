import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { ScrollView, Text, View } from 'react-native';

import type { CampaignStory } from '@/shared/api/campaigns.service';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { whenLabel } from '../scheduling/schedule';
import { storyStateLabel } from './campaign';

const BADGE: Record<CampaignStory['state'], string> = {
  LIVE: '#15304D',
  SCHEDULED: 'rgba(0,0,0,0.45)',
  ENDED: '#6B6A6A',
};

/**
 * A campaign's stories (E1 «القصص»): waiting ones first, then the newest;
 * each with «منشورة», «مجدولة» (and when) or «انتهت».
 */
export default function CampaignStoriesRow({
  stories,
  now = Date.now(),
}: {
  stories: CampaignStory[];
  now?: number;
}) {
  if (stories.length === 0) {
    return (
      <Text testID="campaign-no-stories" style={TEXT_DIR} className="font-cairo text-[13px] text-[#6B6A6A]">
        {t('storyCampaigns.noStories')}
      </Text>
    );
  }
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
      {stories.map((story) => (
        <View
          key={story.id}
          testID={`campaign-story-${story.id}`}
          className="h-[140px] w-[88px] overflow-hidden rounded-[16px] bg-[#F1F5F9]"
        >
          {story.previewUrl ? (
            <Image
              source={{ uri: story.previewUrl }}
              cachePolicy="memory"
              contentFit="cover"
              style={{ width: '100%', height: '100%' }}
            />
          ) : (
            <View className="flex-1 items-center justify-center">
              <Feather name={story.mediaType === 'VIDEO' ? 'video' : 'image'} size={20} color="#94A3B8" />
            </View>
          )}
          <View
            className="absolute start-[6px] top-[6px] rounded-full px-[7px] py-[1px]"
            style={{ backgroundColor: BADGE[story.state] }}
          >
            <Text
              testID={`campaign-story-state-${story.id}`}
              className="font-cairo-semibold text-[10px] leading-[16px] text-white"
            >
              {storyStateLabel(story.state)}
            </Text>
          </View>
          {story.state === 'SCHEDULED' && story.publishAt && (
            <View className="absolute inset-x-[6px] bottom-[6px] items-center rounded-[10px] bg-black/55 px-[6px] py-[2px]">
              <Text numberOfLines={1} className="font-cairo-semibold text-[10px] leading-[16px] text-white">
                {whenLabel(story.publishAt, now)}
              </Text>
            </View>
          )}
        </View>
      ))}
    </ScrollView>
  );
}
