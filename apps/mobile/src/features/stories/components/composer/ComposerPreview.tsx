import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import TemplateOverlay from '@/features/business-stories/templates/TemplateOverlay';
import type { StoryOverlay } from '@/shared/api/templates.service';
import { t } from '@/shared/i18n';

import type { StoryMedia } from '../../publishStory';
import {
  estimateStoryVideoBytes,
  formatMegabytes,
  type TrimRange,
} from '../../videoEditor';
import ComposerBottomBar from './ComposerBottomBar';
import ComposerChips, { type ComposerChipsProps } from './ComposerChips';
import ComposerTopBar from './ComposerTopBar';
import PreviewVideo from './PreviewVideo';
import { STORY_SCRIM } from './storyGlass';

export interface ComposerPreviewProps {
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
  // Business Stories B5 «تخفيض السعر» (flag on only)
  priceDrop?: ComposerChipsProps['priceDrop'];
  // Business Stories D2 «عملاء مطابقون» (flag on only)
  matches?: ComposerChipsProps['matches'];
  // Business Stories F3 «جدولة» (flag on only): the clock button, and the
  // chip once a time is chosen
  onSchedule?: () => void;
  schedule?: ComposerChipsProps['schedule'];
  earlyAccess?: ComposerChipsProps['earlyAccess'];
  investment?: ComposerChipsProps['investment'];
  // Business Stories E1 «ضمن حملة» (flag on only)
  campaign?: ComposerChipsProps['campaign'];
  // Business Stories F4 «قالب» (flag on only): its chip, and the template
  // drawn over the preview as viewers will see it
  template?: ComposerChipsProps['template'];
  overlay?: { value: StoryOverlay; price: number | null } | null;
}

/**
 * The chosen photo or video full screen (Figma 9519:29609 / 9519:31410):
 * the video's trim bar and sound on top (ComposerTopBar); what's set as
 * chips (ComposerChips), then the options, caption and send at the bottom
 * (ComposerBottomBar). Stories and reels both use it.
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
  publishLabel = t('stories.composer.publish'),
  compress,
  onAudience,
  audienceLabel = null,
  onPoll,
  pollLabel = null,
  onToggleQuestions,
  questionsOn = false,
  priceDrop,
  matches,
  onSchedule,
  schedule,
  earlyAccess,
  investment,
  campaign,
  template,
  overlay,
}: ComposerPreviewProps) {
  const insets = useSafeAreaInsets();
  const [seekTo, setSeekTo] = useState<number | null>(null);
  const busy = preparing || progress !== null;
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
      {media.kind === 'VIDEO' ? (
        <PreviewVideo uri={media.uri} trim={trim} muted={muted} seekTo={seekTo} />
      ) : (
        <Image
          testID="composer-preview"
          source={{ uri: media.uri }}
          contentFit="cover"
          cachePolicy="memory"
          style={StyleSheet.absoluteFill}
        />
      )}

      <ComposerTopBar
        media={media}
        topInset={insets.top}
        busy={busy}
        onDiscard={onDiscard}
        canTrim={canTrim}
        trim={trim}
        onTrim={onTrim}
        onSeek={setSeekTo}
        muted={muted}
        onToggleMuted={onToggleMuted}
        maxMs={maxMs}
        sizeLabel={sizeLabel}
        onSchedule={onSchedule}
        scheduled={!!schedule}
      />

      {overlay ? (
        <View className="px-[16px] pt-[12px]" pointerEvents="none">
          <TemplateOverlay overlay={overlay.value} price={overlay.price} />
        </View>
      ) : null}

      <View className="flex-1" pointerEvents="none" />

      <LinearGradient
        colors={['transparent', STORY_SCRIM]}
        className="px-[16px] pt-[32px]"
        style={{ paddingBottom: insets.bottom + 12, gap: 10 }}
      >
        <ComposerChips
          busy={busy}
          linkedLabel={linkedLabel}
          onUnlink={onUnlink}
          onAudience={onAudience}
          audienceLabel={audienceLabel}
          onPoll={onPoll}
          pollLabel={pollLabel}
          onToggleQuestions={onToggleQuestions}
          questionsOn={questionsOn}
          priceDrop={priceDrop}
          matches={matches}
          schedule={schedule}
          earlyAccess={earlyAccess}
          investment={investment}
          campaign={campaign}
          template={template}
        />
        <ComposerBottomBar
          busy={busy}
          preparing={preparing}
          progress={progress}
          caption={caption}
          onCaption={onCaption}
          linked={!!linkedLabel}
          onLink={onLink}
          onPublish={onPublish}
          publishLabel={publishLabel}
          onAudience={onAudience}
          audienceSet={!!audienceLabel}
          onToggleQuestions={onToggleQuestions}
          questionsOn={questionsOn}
          onPoll={onPoll}
          pollSet={!!pollLabel}
        />
      </LinearGradient>
    </View>
  );
}
