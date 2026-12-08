import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Text, TouchableOpacity, View } from 'react-native';

import type { StoryMedia } from '../../publishStory';
import type { TrimRange } from '../../videoEditor';
import { STORY_GLASS, STORY_SCRIM } from './storyGlass';
import VideoTrimBar from './VideoTrimBar';

interface Props {
  media: StoryMedia;
  topInset: number;
  busy: boolean;
  onDiscard: () => void;
  canTrim: boolean;
  trim: TrimRange;
  onTrim: (range: TrimRange) => void;
  onSeek: (ms: number) => void;
  muted: boolean;
  onToggleMuted: () => void;
  maxMs?: number;
  // «4.8 MB»: about what the video uploads; null for a photo or reels
  sizeLabel: string | null;
}

/**
 * The composer's top: ✕ (back to choosing), and for a video its trim bar
 * with sound, or only its size on builds without the trimmer.
 */
export default function ComposerTopBar({
  media,
  topInset,
  busy,
  onDiscard,
  canTrim,
  trim,
  onTrim,
  onSeek,
  muted,
  onToggleMuted,
  maxMs,
  sizeLabel,
}: Props) {
  const isVideo = media.kind === 'VIDEO';
  return (
    <LinearGradient
      colors={[STORY_SCRIM, 'transparent']}
      className="px-[12px]"
      style={{ paddingTop: topInset + 16, paddingBottom: 24, gap: 8 }}
      pointerEvents="box-none"
    >
      <View className="flex-row px-[6px]" pointerEvents="box-none">
        <TouchableOpacity
          testID="composer-change"
          onPress={onDiscard}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel="إلغاء"
          className="size-[40px] items-center justify-center rounded-full"
          style={STORY_GLASS}
        >
          <Image
            source={require('@/assets/icons/stories/close.svg')}
            style={{ width: 20, height: 20 }}
            contentFit="contain"
          />
        </TouchableOpacity>
      </View>
      {isVideo && canTrim && media.durationMs ? (
        <VideoTrimBar
          uri={media.uri}
          durationMs={media.durationMs}
          value={trim}
          onChange={onTrim}
          onSeek={onSeek}
          muted={muted}
          onToggleMuted={onToggleMuted}
          maxMs={maxMs}
          sizeLabel={sizeLabel ?? undefined}
        />
      ) : sizeLabel && isVideo ? (
        // No trimmer on this build: the file goes as it is
        <View className="mt-3 items-center">
          <View
            className="h-[24px] items-center justify-center rounded-full px-[12px]"
            style={STORY_GLASS}
          >
            <Text testID="composer-video-size" className="font-cairo-medium text-[12px] text-white">
              {sizeLabel}
            </Text>
          </View>
        </View>
      ) : null}
    </LinearGradient>
  );
}
