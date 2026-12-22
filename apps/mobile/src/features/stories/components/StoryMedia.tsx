import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { t } from '@/shared/i18n';

import { rememberStoryFiles, storyImageSource } from '../storyCache';
import { storyFit } from '../storyFrame';
import type { ViewerStory } from '../types';
import StoryVideo from './StoryVideo';

interface StoryMediaProps {
  story: ViewerStory;
  // The story clock is running: a video plays
  playing: boolean;
  restartKey: number;
  // Business Stories B4: a jump to a tour's room
  seek?: { ms: number; key: number } | null;
  loaded: boolean;
  failed: boolean;
  onReady: () => void;
  onWaiting: () => void;
  onError: () => void;
}

/** The story's photo or video, with its loading and failed states. */
export default function StoryMedia({
  story,
  playing,
  restartKey,
  seek,
  loaded,
  failed,
  onReady,
  onWaiting,
  onError,
}: StoryMediaProps) {
  // A 9:16 photo fills the screen; until its size is known, it fits inside
  const [fit, setFit] = useState<'cover' | 'contain'>('contain');

  return (
    <>
      {story.mediaType === 'VIDEO' ? (
        <StoryVideo
          key={story.id}
          storyId={story.id}
          url={story.mediaUrl}
          posterUrl={story.posterUrl}
          playing={playing}
          restartKey={restartKey}
          seek={seek}
          onReady={() => {
            void rememberStoryFiles(story);
            onReady();
          }}
          onWaiting={onWaiting}
          onError={onError}
        />
      ) : (
        <Image
          testID="story-image"
          source={storyImageSource(story)}
          // Kept on the phone for the story's 24 hours, then removed
          // (storyCache): reopening it is instant
          cachePolicy="memory-disk"
          contentFit={fit}
          recyclingKey={story.id}
          style={StyleSheet.absoluteFill}
          onLoad={(e) => {
            setFit(storyFit(e.source.width, e.source.height));
            void rememberStoryFiles(story);
            onReady();
          }}
          onError={onError}
        />
      )}
      {!loaded && !failed && (
        <View style={StyleSheet.absoluteFill} className="items-center justify-center" pointerEvents="none">
          <ActivityIndicator color="#FFFFFF" />
        </View>
      )}
      {failed && (
        <View style={StyleSheet.absoluteFill} className="items-center justify-center" pointerEvents="none">
          <Text className="font-cairo-medium text-[14px] text-white">
            {t('stories.loadOneFailed')}
          </Text>
        </View>
      )}
    </>
  );
}
