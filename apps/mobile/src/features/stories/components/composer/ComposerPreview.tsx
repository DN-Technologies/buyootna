import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';

import { QUESTIONS_TEXT } from '@/features/business-stories/questions/strings';

import type { StoryMedia } from '../../publishStory';
import { STORY_CAPTION_MAX } from '../../storyPhoto';
import {
  estimateStoryVideoBytes,
  formatMegabytes,
  type TrimRange,
} from '../../videoEditor';
import { STORY_GLASS, STORY_SCRIM } from './storyGlass';
import { playArrowXml } from './storyIconXml';
import VideoTrimBar from './VideoTrimBar';

interface ComposerPreviewProps {
  media: StoryMedia;
  canTrim: boolean;
  trim: TrimRange;
  onTrim: (range: TrimRange) => void;
  muted: boolean;
  onToggleMuted: () => void;
  caption: string;
  onCaption: (text: string) => void;
  linkedLabel: string | null;
  onLink: () => void;
  onUnlink: () => void;
  preparing: boolean;
  progress: number | null;
  onPublish: () => void;
  // Back to choosing another photo or video
  onDiscard: () => void;
  // For reels: the longest part that can be kept, and what send is called
  maxMs?: number;
  publishLabel?: string;
  // Stories: whether the video is compressed before upload (1.8.0 on); given,
  // the video shows about how big it uploads (WhatsApp style)
  compress?: boolean;
  // Business Stories A1 «الجمهور» (flag on only): the button, and the chip
  // naming a private audience (null = everyone)
  onAudience?: () => void;
  audienceLabel?: string | null;
  // Business Stories B2 «استطلاع» (flag on only): the button, and the chip
  // naming the poll added (null = none)
  onPoll?: () => void;
  pollLabel?: string | null;
  // Business Stories C3 «الأسئلة» (flag on only): the switch and its chip
  onToggleQuestions?: () => void;
  questionsOn?: boolean;
}

/** The chosen video, playing only its kept part, looped. */
function PreviewVideo({
  uri,
  trim,
  muted,
  seekTo,
}: {
  uri: string;
  trim: TrimRange;
  muted: boolean;
  seekTo: number | null;
}) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
    p.timeUpdateEventInterval = 0.1;
    p.play();
  });
  const [playing, setPlaying] = useState(true);
  const range = useRef(trim);
  range.current = trim;

  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);

  // Loops inside the kept part
  useEffect(() => {
    const sub = player.addListener('timeUpdate', ({ currentTime }) => {
      const { startMs, endMs } = range.current;
      if (currentTime * 1000 >= endMs || currentTime * 1000 < startMs - 250) {
        player.currentTime = startMs / 1000;
      }
    });
    const ended = player.addListener('playToEnd', () => {
      player.currentTime = range.current.startMs / 1000;
      player.play();
    });
    return () => {
      sub.remove();
      ended.remove();
    };
  }, [player]);

  // A handle moved: pause on that frame
  useEffect(() => {
    if (seekTo === null) return;
    player.pause();
    setPlaying(false);
    player.currentTime = seekTo / 1000;
  }, [player, seekTo]);

  const toggle = () => {
    if (playing) {
      player.pause();
    } else {
      player.play();
    }
    setPlaying(!playing);
  };

  return (
    <Pressable
      testID="composer-preview"
      accessibilityLabel={playing ? 'إيقاف' : 'تشغيل'}
      onPress={toggle}
      style={StyleSheet.absoluteFill}
    >
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
      />
      {!playing && (
        // Figma 9519:31497
        <View
          pointerEvents="none"
          className="absolute inset-0 items-center justify-center"
        >
          <View
            testID="composer-play"
            className="size-[64px] items-center justify-center rounded-full"
            style={{ backgroundColor: 'rgba(20,20,20,0.6)' }}
          >
            <SvgXml xml={playArrowXml} width={42.667} height={42.667} />
          </View>
        </View>
      )}
    </Pressable>
  );
}

/**
 * The chosen photo or video full screen (Figma 9519:29609 / 9519:31410):
 * the video's trim bar and sound on top; the caption, the listing (image+)
 * and send at the bottom.
 */
export default function ComposerPreview({
  media,
  canTrim,
  trim,
  onTrim,
  muted,
  onToggleMuted,
  caption,
  onCaption,
  linkedLabel,
  onLink,
  onUnlink,
  preparing,
  progress,
  onPublish,
  onDiscard,
  maxMs,
  publishLabel = 'نشر القصة',
  compress,
  onAudience,
  audienceLabel = null,
  onPoll,
  pollLabel = null,
  onToggleQuestions,
  questionsOn = false,
}: ComposerPreviewProps) {
  const insets = useSafeAreaInsets();
  const [seekTo, setSeekTo] = useState<number | null>(null);
  const busy = preparing || progress !== null;
  const isVideo = media.kind === 'VIDEO';
  // «0:20 • 4.8 MB»: about what goes up once cut (and compressed). Without
  // the trimmer the file goes as it is. Reels don't pass `compress`
  const sizeLabel =
    compress === undefined || media.kind !== 'VIDEO'
      ? null
      : formatMegabytes(
          canTrim && media.durationMs
            ? estimateStoryVideoBytes(media, trim, muted, compress)
            : media.sizeBytes,
        );

  return (
    <View className="flex-1 bg-black">
      {isVideo ? (
        <PreviewVideo
          uri={media.uri}
          trim={trim}
          muted={muted}
          seekTo={seekTo}
        />
      ) : (
        <Image
          testID="composer-preview"
          source={{ uri: media.uri }}
          contentFit="cover"
          cachePolicy="memory"
          style={StyleSheet.absoluteFill}
        />
      )}

      <LinearGradient
        colors={[STORY_SCRIM, 'transparent']}
        className="px-[12px]"
        style={{ paddingTop: insets.top + 16, paddingBottom: 24, gap: 8 }}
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
            onSeek={setSeekTo}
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
              <Text
                testID="composer-video-size"
                className="font-cairo-medium text-[12px] text-white"
              >
                {sizeLabel}
              </Text>
            </View>
          </View>
        ) : null}
      </LinearGradient>

      <View className="flex-1" pointerEvents="none" />

      <LinearGradient
        colors={['transparent', STORY_SCRIM]}
        className="px-[16px] pt-[32px]"
        style={{ paddingBottom: insets.bottom + 12, gap: 10 }}
      >
        {audienceLabel && onAudience && (
          <View className="flex-row">
            <TouchableOpacity
              testID="composer-audience-chip"
              onPress={onAudience}
              disabled={busy}
              accessibilityRole="button"
              className="h-[32px] max-w-full flex-row items-center rounded-full bg-white px-[12px]"
              style={{ gap: 6 }}
            >
              <Feather name="lock" size={14} color="#15304D" />
              <Text
                numberOfLines={1}
                className="shrink font-cairo-semibold text-[13px] text-[#15304D]"
              >
                {audienceLabel}
              </Text>
            </TouchableOpacity>
          </View>
        )}
        {questionsOn && onToggleQuestions && (
          <View className="flex-row">
            <TouchableOpacity
              testID="composer-questions-chip"
              onPress={onToggleQuestions}
              disabled={busy}
              accessibilityRole="button"
              className="h-[32px] max-w-full flex-row items-center rounded-full bg-white px-[12px]"
              style={{ gap: 6 }}
            >
              <Feather name="message-square" size={14} color="#15304D" />
              <Text className="shrink font-cairo-semibold text-[13px] text-[#15304D]">
                {QUESTIONS_TEXT.composerOn}
              </Text>
              <Feather name="x" size={14} color="#15304D" />
            </TouchableOpacity>
          </View>
        )}
        {pollLabel && onPoll && (
          <View className="flex-row">
            <TouchableOpacity
              testID="composer-poll-chip"
              onPress={onPoll}
              disabled={busy}
              accessibilityRole="button"
              className="h-[32px] max-w-full flex-row items-center rounded-full bg-white px-[12px]"
              style={{ gap: 6 }}
            >
              <Feather name="bar-chart-2" size={14} color="#15304D" />
              <Text
                numberOfLines={1}
                className="shrink font-cairo-semibold text-[13px] text-[#15304D]"
              >
                {pollLabel}
              </Text>
            </TouchableOpacity>
          </View>
        )}
        {linkedLabel && (
          <View className="flex-row">
            <View
              testID="composer-linked"
              className="h-[32px] max-w-full flex-row items-center rounded-full bg-white px-[12px]"
              style={{ gap: 6 }}
            >
              <Feather name="home" size={14} color="#15304D" />
              <Text
                numberOfLines={1}
                className="shrink font-cairo-semibold text-[13px] text-[#15304D]"
              >
                {linkedLabel}
              </Text>
              <TouchableOpacity
                testID="composer-unlink"
                onPress={onUnlink}
                hitSlop={8}
                accessibilityLabel="إزالة الإعلان"
              >
                <Feather name="x" size={14} color="#15304D" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View className="flex-row items-end" style={{ gap: 8 }}>
          {onAudience && (
            <TouchableOpacity
              testID="composer-audience"
              onPress={onAudience}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel="الجمهور"
              className="size-[42px] items-center justify-center rounded-[24px]"
              style={STORY_GLASS}
            >
              <Feather name={audienceLabel ? 'lock' : 'users'} size={19} color="#FFFFFF" />
              {audienceLabel && (
                <View
                  className="absolute size-[8px] rounded-full bg-[#C5A36D]"
                  style={{ top: 4, right: 4 }}
                />
              )}
            </TouchableOpacity>
          )}
          {onToggleQuestions && (
            <TouchableOpacity
              testID="composer-questions"
              onPress={onToggleQuestions}
              disabled={busy}
              accessibilityRole="switch"
              accessibilityState={{ checked: questionsOn }}
              accessibilityLabel={QUESTIONS_TEXT.composerToggle}
              className="size-[42px] items-center justify-center rounded-[24px]"
              style={STORY_GLASS}
            >
              <Feather name="message-square" size={19} color="#FFFFFF" />
              {questionsOn && (
                <View
                  className="absolute size-[8px] rounded-full bg-[#C5A36D]"
                  style={{ top: 4, right: 4 }}
                />
              )}
            </TouchableOpacity>
          )}
          {onPoll && (
            <TouchableOpacity
              testID="composer-poll"
              onPress={onPoll}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel="استطلاع"
              className="size-[42px] items-center justify-center rounded-[24px]"
              style={STORY_GLASS}
            >
              <Feather name="bar-chart-2" size={19} color="#FFFFFF" />
              {pollLabel && (
                <View
                  className="absolute size-[8px] rounded-full bg-[#C5A36D]"
                  style={{ top: 4, right: 4 }}
                />
              )}
            </TouchableOpacity>
          )}
          <TouchableOpacity
            testID="composer-listing"
            onPress={onLink}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="ربط بإعلان"
            className="size-[42px] items-center justify-center rounded-[24px]"
            style={STORY_GLASS}
          >
            <Image
              source={require('@/assets/icons/stories/image-plus.svg')}
              style={{ width: 20.5, height: 20.5 }}
              contentFit="contain"
            />
            {linkedLabel && (
              <View
                className="absolute size-[8px] rounded-full bg-[#C5A36D]"
                style={{ top: 4, right: 4 }}
              />
            )}
          </TouchableOpacity>

          <View
            className="min-h-[44px] flex-1 justify-center rounded-[24px] px-[16px]"
            style={STORY_GLASS}
          >
            <TextInput
              testID="composer-caption"
              value={caption}
              onChangeText={onCaption}
              editable={!busy}
              placeholder="اضافة شرح توضيحي...."
              placeholderTextColor="rgba(255,255,255,0.85)"
              maxLength={STORY_CAPTION_MAX}
              multiline
              className="max-h-[96px] py-[10px] font-cairo-semibold text-[14px] text-white"
              style={{ writingDirection: 'rtl', textAlign: 'right' }}
            />
          </View>

          <TouchableOpacity
            testID="composer-publish"
            onPress={onPublish}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel={publishLabel}
            className="size-[42px] items-center justify-center rounded-[24px] bg-[#15304D]"
          >
            {progress !== null ? (
              <Text
                testID="composer-progress"
                className="font-cairo-bold text-[11px] text-white"
              >
                {Math.round(progress * 100)}%
              </Text>
            ) : preparing ? (
              <ActivityIndicator testID="composer-preparing" color="#FFFFFF" size="small" />
            ) : (
              <Image
                source={require('@/assets/icons/stories/send.svg')}
                // Figma turns the arrow to point the way the text reads
                style={{ width: 24, height: 24, transform: [{ scaleX: -1 }] }}
                contentFit="contain"
              />
            )}
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </View>
  );
}
