import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';

import type { ScheduledStory } from '@/shared/api/storySchedule.service';

import { countdown, whenLabel } from './schedule';
import { SCHEDULE_TEXT } from './strings';

interface Props {
  items: ScheduledStory[];
  onOpen: (story: ScheduledStory) => void;
  now?: number;
}

/**
 * Business Stories F3 «مجدولة» in the studio: each waiting story with when
 * it goes out (Kuwait time) and how long until then; a failed one with
 * «تعذر النشر». A tap opens its sheet (time, cancel; or why it failed).
 */
export default function StudioScheduledRow({ items, onOpen, now = Date.now() }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
    >
      {items.map((story) => {
        const failed = story.status === 'FAILED';
        const when = whenLabel(story.publishAt, now);
        return (
          <TouchableOpacity
            key={story.id}
            testID={`studio-scheduled-${story.id}`}
            accessibilityRole="button"
            accessibilityLabel={failed ? SCHEDULE_TEXT.failedTitle : SCHEDULE_TEXT.rowLabel(when)}
            activeOpacity={0.85}
            onPress={() => onOpen(story)}
            className="h-[160px] w-[100px] overflow-hidden rounded-[18px] bg-[#F1F5F9]"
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
                <Feather
                  name={failed ? 'alert-circle' : story.mediaType === 'VIDEO' ? 'video' : 'image'}
                  size={22}
                  color={failed ? '#DC2626' : '#94A3B8'}
                />
              </View>
            )}
            <View
              className="absolute start-[6px] top-[6px] flex-row items-center rounded-full px-[7px] py-[1px]"
              style={{ gap: 3, backgroundColor: failed ? '#DC2626' : 'rgba(0,0,0,0.45)' }}
            >
              <Feather name={failed ? 'alert-circle' : 'clock'} size={10} color="#FFFFFF" />
              <Text className="font-cairo-semibold text-[10px] leading-[16px] text-white">
                {failed ? SCHEDULE_TEXT.failedBadge : countdown(story.publishAt, now)}
              </Text>
            </View>
            {!failed && (
              <View className="absolute inset-x-[6px] bottom-[6px] items-center rounded-[10px] bg-black/55 px-[6px] py-[2px]">
                <Text
                  testID={`studio-scheduled-when-${story.id}`}
                  numberOfLines={1}
                  className="font-cairo-semibold text-[11px] leading-[18px] text-white"
                >
                  {when}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
