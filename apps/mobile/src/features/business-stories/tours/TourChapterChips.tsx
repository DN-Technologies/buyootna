import { useEffect, useRef, useState } from 'react';
import { type Animated, ScrollView, Text, TouchableOpacity } from 'react-native';

import { t } from '@/shared/i18n';

import { currentChapter, formatAt, type TourChapter } from './tour';

interface Props {
  chapters: TourChapter[];
  // The story clock (0 → 1) and the video's length, for the stop playing
  progress: Animated.Value;
  durationMs: number;
  onSeek: (atMs: number) => void;
}

/**
 * Business Stories B4 «جولة فيديو»: the rooms as chips under the story's
 * progress bar. The one playing is highlighted; a tap jumps there.
 */
export default function TourChapterChips({ chapters, progress, durationMs, onSeek }: Props) {
  const [current, setCurrent] = useState(() => currentChapter(chapters, 0));
  const last = useRef(current);
  useEffect(() => {
    const id = progress.addListener(({ value }) => {
      const at = currentChapter(chapters, value * durationMs);
      if (at !== last.current) {
        last.current = at;
        setCurrent(at);
      }
    });
    return () => progress.removeListener(id);
  }, [progress, chapters, durationMs]);

  return (
    <ScrollView
      testID="story-tour-chips"
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 6, paddingHorizontal: 12 }}
    >
      {chapters.map((c, i) => {
        const on = i === current;
        return (
          <TouchableOpacity
            key={c.atMs}
            testID={`story-tour-chip-${i}`}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={t('storyTour.jumpTo', { label: c.label })}
            activeOpacity={0.8}
            onPress={() => {
              last.current = i;
              setCurrent(i);
              onSeek(c.atMs);
            }}
            className={`flex-row items-center gap-1 rounded-full px-3 py-1 ${on ? 'bg-white' : 'bg-black/40'}`}
          >
            <Text className={`font-cairo-bold text-[12px] ${on ? 'text-[#15304D]' : 'text-white'}`}>{c.label}</Text>
            <Text className={`font-cairo text-[11px] ${on ? 'text-[#6B6A6A]' : 'text-white/80'}`}>{formatAt(c.atMs)}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
