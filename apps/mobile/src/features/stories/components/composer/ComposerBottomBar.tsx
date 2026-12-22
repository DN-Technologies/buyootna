import { Image } from 'expo-image';
import { ActivityIndicator, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { QUESTIONS_TEXT } from '@/features/business-stories/questions/strings';
import { t } from '@/shared/i18n';
import { INPUT_DIR, MIRROR_IN_RTL } from '@/shared/utils/rtlText';

import { STORY_CAPTION_MAX } from '../../storyPhoto';
import { GlassButton, GlassIcon } from './ComposerGlass';
import { STORY_GLASS } from './storyGlass';

export interface ComposerBottomBarProps {
  busy: boolean;
  preparing: boolean;
  progress: number | null;
  caption: string;
  onCaption: (text: string) => void;
  linked: boolean;
  onLink: () => void;
  onPublish: () => void;
  publishLabel: string;
  onAudience?: () => void;
  audienceSet: boolean;
  onToggleQuestions?: () => void;
  questionsOn: boolean;
  onPoll?: () => void;
  pollSet: boolean;
}

/** Send: the upload's progress, «preparing», or the arrow. */
function PublishButton({
  label,
  onPress,
  busy,
  preparing,
  progress,
}: {
  label: string;
  onPress: () => void;
  busy: boolean;
  preparing: boolean;
  progress: number | null;
}) {
  return (
    <TouchableOpacity
      testID="composer-publish"
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="size-[42px] items-center justify-center rounded-[24px] bg-[#15304D]"
    >
      {progress !== null ? (
        <Text testID="composer-progress" className="font-cairo-bold text-[11px] text-white">
          {Math.round(progress * 100)}%
        </Text>
      ) : preparing ? (
        <ActivityIndicator testID="composer-preparing" color="#FFFFFF" size="small" />
      ) : (
        <Image
          source={require('@/assets/icons/stories/send.svg')}
          // Figma turns the arrow to point the way the text reads
          style={{ width: 24, height: 24, ...MIRROR_IN_RTL }}
          contentFit="contain"
        />
      )}
    </TouchableOpacity>
  );
}

/**
 * The composer's bottom row: the option buttons (Business Stories ones
 * only when given), the listing (image+), the caption and send.
 */
export default function ComposerBottomBar({
  busy,
  preparing,
  progress,
  caption,
  onCaption,
  linked,
  onLink,
  onPublish,
  publishLabel,
  onAudience,
  audienceSet,
  onToggleQuestions,
  questionsOn,
  onPoll,
  pollSet,
}: ComposerBottomBarProps) {
  return (
    <View className="flex-row items-end" style={{ gap: 8 }}>
      {onAudience && (
        <GlassButton
          testID="composer-audience"
          label={t('bstories.audience.title')}
          onPress={onAudience}
          disabled={busy}
          set={audienceSet}
        >
          <GlassIcon name={audienceSet ? 'lock' : 'users'} />
        </GlassButton>
      )}
      {onToggleQuestions && (
        <GlassButton
          testID="composer-questions"
          label={QUESTIONS_TEXT.composerToggle}
          onPress={onToggleQuestions}
          disabled={busy}
          set={questionsOn}
          role="switch"
        >
          <GlassIcon name="message-square" />
        </GlassButton>
      )}
      {onPoll && (
        <GlassButton testID="composer-poll" label={t('bstories.polls.button')} onPress={onPoll} disabled={busy} set={pollSet}>
          <GlassIcon name="bar-chart-2" />
        </GlassButton>
      )}
      <GlassButton testID="composer-listing" label={t('stories.composer.linkAd')} onPress={onLink} disabled={busy} set={linked}>
        <Image
          source={require('@/assets/icons/stories/image-plus.svg')}
          style={{ width: 20.5, height: 20.5 }}
          contentFit="contain"
        />
      </GlassButton>

      <View className="min-h-[44px] flex-1 justify-center rounded-[24px] px-[16px]" style={STORY_GLASS}>
        <TextInput
          testID="composer-caption"
          value={caption}
          onChangeText={onCaption}
          editable={!busy}
          placeholder={t('stories.composer.captionPlaceholder')}
          placeholderTextColor="rgba(255,255,255,0.85)"
          maxLength={STORY_CAPTION_MAX}
          multiline
          className="max-h-[96px] py-[10px] font-cairo-semibold text-[14px] text-white"
          style={INPUT_DIR}
        />
      </View>

      <PublishButton
        label={publishLabel}
        onPress={onPublish}
        busy={busy}
        preparing={preparing}
        progress={progress}
      />
    </View>
  );
}
