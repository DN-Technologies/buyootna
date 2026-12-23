import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  audienceLabel,
  isPrivateChoice,
} from '@/features/business-stories/audience/audience';
import AudienceSheet from '@/features/business-stories/audience/AudienceSheet';
import { AUDIENCE_TEXT } from '@/features/business-stories/audience/strings';
import {
  EARLY_ACCESS_OPTIONS,
  hoursFrom,
  NO_EARLY_ACCESS,
} from '@/features/business-stories/earlyAccess/earlyAccess';
import { EARLY_ACCESS_TEXT } from '@/features/business-stories/earlyAccess/strings';
import { annualRentOf, yieldPctOf } from '@/features/business-stories/investment/investment';
import InvestmentEditorSheet from '@/features/business-stories/investment/InvestmentEditorSheet';
import { INVESTMENT_TEXT } from '@/features/business-stories/investment/strings';
import MatchesSheet from '@/features/business-stories/matching/MatchesSheet';
import PollEditorSheet from '@/features/business-stories/polls/PollEditorSheet';
import { POLL_TEXT } from '@/features/business-stories/polls/strings';
import { whenLabel } from '@/features/business-stories/scheduling/schedule';
import ScheduleSheet from '@/features/business-stories/scheduling/ScheduleSheet';
import { SCHEDULE_TEXT } from '@/features/business-stories/scheduling/strings';
import TemplateSheet from '@/features/business-stories/templates/TemplateSheet';
import RadioSelectionSheet from '@/shared/components/profile/RadioSelectionSheet';
import { t } from '@/shared/i18n';

import { STORY_VIDEO_BITRATE } from '../storyPhoto';
import StoryCamera from './camera/StoryCamera';
import { hasStoryCamera } from './camera/useStoryCamera';
import ComposerPreview from './composer/ComposerPreview';
import ComposerStart from './composer/ComposerStart';
import { useStoryComposer } from './composer/useStoryComposer';

/**
 * Posting a story (companies and offices): straight into the camera (the
 * gallery is in its corner), then the photo or video with its caption,
 * listing and (video) trim, then send. App builds without the in-app
 * camera keep «اضف قصة جديدة» and the system camera.
 */
export default function StoryComposer() {
  const c = useStoryComposer();
  const listingSheet = useRef<BottomSheetModal>(null);
  const audienceSheet = useRef<BottomSheetModal>(null);
  const matchesSheet = useRef<BottomSheetModal>(null);
  const pollSheet = useRef<BottomSheetModal>(null);
  const scheduleSheet = useRef<BottomSheetModal>(null);
  const earlyAccessSheet = useRef<BottomSheetModal>(null);
  const investmentSheet = useRef<BottomSheetModal>(null);
  const templateSheet = useRef<BottomSheetModal>(null);
  const campaignSheet = useRef<BottomSheetModal>(null);
  const [inAppCamera] = useState(hasStoryCamera);

  if (!c.isBusiness) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-black px-8">
        <StatusBar style="light" />
        <Text className="text-center font-cairo-semibold text-[16px] text-white">
          {t('stories.publisherOnly')}
        </Text>
        <TouchableOpacity testID="composer-close" onPress={c.close}>
          <Text className="font-cairo-semibold text-[14px] text-[#FFD084]">{t('common.back')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-black"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" />
      {c.media ? (
        <ComposerPreview
          media={c.media}
          canTrim={c.canTrim}
          compress={c.compress}
          trim={c.trim}
          onTrim={c.setTrim}
          muted={c.muted}
          onToggleMuted={() => c.setMuted(!c.muted)}
          caption={c.caption}
          onCaption={c.setCaption}
          linkedLabel={c.linkedLabel}
          onLink={() => listingSheet.current?.present()}
          onUnlink={c.unlink}
          preparing={c.preparing}
          progress={c.progress}
          onPublish={() => void c.publish()}
          onDiscard={c.clearMedia}
          {...(c.audienceOn
            ? {
                onAudience: () => audienceSheet.current?.present(),
                priceDrop: c.priceDrop,
                matches: c.matches.found?.total
                  ? {
                      count: c.matches.found.total,
                      onPress: () => matchesSheet.current?.present(),
                    }
                  : null,
                // Its own chip says who, when it's the interested ones
                audienceLabel: isPrivateChoice(c.audience) && !c.priceDrop.interested?.on
                  ? AUDIENCE_TEXT.chip(audienceLabel(c.audience))
                  : null,
                onPoll: () => pollSheet.current?.present(),
                pollLabel: c.poll ? POLL_TEXT.chip(c.poll.question) : null,
                onToggleQuestions: () => c.setQuestionsOn(!c.questionsOn),
                questionsOn: c.questionsOn,
                onSchedule: () => scheduleSheet.current?.present(),
                schedule: c.publishAt
                  ? {
                      label: SCHEDULE_TEXT.chip(whenLabel(c.publishAt, Date.now())),
                      onPress: () => scheduleSheet.current?.present(),
                      onClear: () => c.setPublishAt(null),
                    }
                  : null,
                ...(c.publishAt ? { publishLabel: SCHEDULE_TEXT.publishLabel } : {}),
                // B7: offered once the audience is private
                earlyAccess: isPrivateChoice(c.audience)
                  ? {
                      label: c.earlyAccessHours
                        ? EARLY_ACCESS_TEXT.chipOn(c.earlyAccessHours)
                        : EARLY_ACCESS_TEXT.chipOff,
                      on: !!c.earlyAccessHours,
                      onPress: () => earlyAccessSheet.current?.present(),
                      onClear: () => c.setEarlyAccessHours(null),
                    }
                  : null,
                // E1: offered once the business has a campaign
                campaign: c.campaign.offered
                  ? {
                      label: c.campaign.name
                        ? t('storyCampaigns.chip', { name: c.campaign.name })
                        : t('storyCampaigns.chipNone'),
                      on: !!c.campaign.campaignId,
                      onPress: () => campaignSheet.current?.present(),
                      onClear: c.campaign.clear,
                    }
                  : null,
                // F4 «قالب»: always offered
                template: {
                  label: c.overlay
                    ? t('storyTemplates.chipOn', { title: c.overlay.title })
                    : t('storyTemplates.chipOff'),
                  on: !!c.overlay,
                  onPress: () => templateSheet.current?.present(),
                  onClear: () => c.setOverlay(null),
                },
                overlay: c.overlay
                  ? { value: c.overlay, price: c.linkedPrice }
                  : null,
                // B8: offered once a sale ad is linked
                investment: c.investmentOffer
                  ? {
                      label: c.investment
                        ? INVESTMENT_TEXT.chipOn(
                            yieldPctOf(annualRentOf(c.investment), c.investmentOffer.price),
                          )
                        : INVESTMENT_TEXT.chipOff,
                      on: !!c.investment,
                      onPress: () => investmentSheet.current?.present(),
                      onClear: () => c.setInvestment(null),
                    }
                  : null,
              }
            : {})}
        />
      ) : inAppCamera ? (
        <StoryCamera
          preparing={c.preparing}
          onCaptured={(media) => void c.acceptCaptured(media)}
          onPickLibrary={() => void c.pickFromLibrary()}
          onClose={c.close}
          videoBitrate={STORY_VIDEO_BITRATE}
        />
      ) : (
        <ComposerStart
          preparing={c.preparing}
          onPickLibrary={() => void c.pickFromLibrary()}
          onTakePhoto={() => void c.takePhoto()}
          onClose={c.close}
        />
      )}

      <RadioSelectionSheet
        ref={listingSheet}
        title={t('stories.composer.linkAd')}
        options={c.listingOptions}
        selectedValue={c.propertyId}
        onSelect={c.setPropertyId}
      />
      {c.audienceOn && (
        <AudienceSheet ref={audienceSheet} value={c.audience} onChange={c.setAudience} />
      )}
      {c.audienceOn && (
        <MatchesSheet
          ref={matchesSheet}
          found={c.matches.found}
          picked={c.matches.picked}
          onDone={c.matches.pick}
        />
      )}
      {c.audienceOn && (
        <TemplateSheet
          ref={templateSheet}
          value={c.overlay}
          onChange={c.setOverlay}
          listing={c.templateListing}
        />
      )}
      {c.audienceOn && <PollEditorSheet ref={pollSheet} value={c.poll} onChange={c.setPoll} />}
      {c.investmentOffer && (
        <InvestmentEditorSheet
          // Starts again from each ad's own price and «مدخول العقار»
          key={c.propertyId}
          ref={investmentSheet}
          value={c.investment}
          onChange={c.setInvestment}
          price={c.investmentOffer.price}
          suggestedRent={c.investmentOffer.suggestedRent}
        />
      )}
      {c.audienceOn && (
        <RadioSelectionSheet
          ref={earlyAccessSheet}
          title={EARLY_ACCESS_TEXT.sheetTitle}
          options={EARLY_ACCESS_OPTIONS}
          selectedValue={c.earlyAccessHours ? String(c.earlyAccessHours) : NO_EARLY_ACCESS}
          onSelect={(value) => c.setEarlyAccessHours(hoursFrom(value))}
        />
      )}
      {c.campaign.offered && (
        <RadioSelectionSheet
          ref={campaignSheet}
          title={t('storyCampaigns.pickerTitle')}
          options={c.campaign.options}
          selectedValue={c.campaign.selectedValue}
          onSelect={c.campaign.pick}
        />
      )}
      {c.audienceOn && (
        <ScheduleSheet
          ref={scheduleSheet}
          value={c.publishAt}
          onChange={c.setPublishAt}
          onClear={() => c.setPublishAt(null)}
        />
      )}
    </KeyboardAvoidingView>
  );
}
