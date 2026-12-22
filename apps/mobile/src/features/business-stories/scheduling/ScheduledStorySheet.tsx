import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useRouter } from 'expo-router';
import { forwardRef } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { EARLY_ACCESS_TEXT } from '@/features/business-stories/earlyAccess/strings';
import { INVESTMENT_TEXT } from '@/features/business-stories/investment/strings';
import ClientSheet, { SheetButton } from '@/features/company-clients/components/ClientSheet';
import type { ScheduledStory } from '@/shared/api/storySchedule.service';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { whenLabel } from './schedule';
import { SCHEDULE_TEXT } from './strings';

interface Props {
  story: ScheduledStory | null;
  onChangeTime: () => void;
  onCancel: (id: string) => void;
  busy: boolean;
}

const NAVY = '#15304D';

/** What it goes out with, in words («مرتبطة بإعلان · خاصة»). */
function extras(story: ScheduledStory): string | null {
  const parts = [
    // B7: the copy for everyone of an early-access story / one that has it
    story.publicCopy && EARLY_ACCESS_TEXT.publicCopy,
    story.earlyAccess && EARLY_ACCESS_TEXT.withEarlyAccess,
    story.linked && SCHEDULE_TEXT.withListing,
    story.private && SCHEDULE_TEXT.withAudience,
    story.poll && SCHEDULE_TEXT.withPoll,
    story.questions && SCHEDULE_TEXT.withQuestions,
    story.priceDrop && SCHEDULE_TEXT.withPriceDrop,
    story.investment && INVESTMENT_TEXT.withInvestment,
    story.tour && t('storyTour.withTour'),
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : null;
}

/**
 * Business Stories F3: one scheduled story in the studio. Waiting: when
 * (Kuwait time), what it goes out with, «تغيير الوقت» and «إلغاء
 * الجدولة» (after a confirm). Failed: why, «قصة جديدة» and «إخفاء».
 */
const ScheduledStorySheet = forwardRef<BottomSheetModal, Props>(
  ({ story, onChangeTime, onCancel, busy }, ref) => {
    const router = useRouter();
    const close = () => {
      if (ref && 'current' in ref) ref.current?.dismiss();
    };
    const failed = story?.status === 'FAILED';
    const line = (text: string, testID?: string, muted = false) => (
      <Text
        testID={testID}
        className={`text-left font-cairo text-[14px] ${muted ? 'text-[#6B6A6A]' : 'text-[#111111]'}`}
        style={TEXT_DIR}
      >
        {text}
      </Text>
    );

    return (
      <ClientSheet
        ref={ref}
        testID="scheduled-story-sheet"
        title={failed ? SCHEDULE_TEXT.failedTitle : SCHEDULE_TEXT.storyTitle}
      >
        {story && (
          <View className="gap-3 pt-2">
            {failed ? (
              <>
                {line(story.failure?.message ?? SCHEDULE_TEXT.failedTitle, 'scheduled-story-reason')}
                {line(SCHEDULE_TEXT.failedHint, undefined, true)}
                <View className="flex-row">
                  <SheetButton
                    testID="scheduled-story-new"
                    label={SCHEDULE_TEXT.newStory}
                    onPress={() => {
                      close();
                      onCancel(story.id);
                      router.push('/stories/new' as never);
                    }}
                  />
                </View>
                <TouchableOpacity
                  testID="scheduled-story-dismiss"
                  accessibilityRole="button"
                  className="items-center py-2"
                  onPress={() => {
                    close();
                    onCancel(story.id);
                  }}
                >
                  <Text className="font-cairo-semibold text-[14px]" style={{ color: NAVY }}>
                    {SCHEDULE_TEXT.dismiss}
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                {line(
                  `${whenLabel(story.publishAt, Date.now())} ${SCHEDULE_TEXT.kuwaitTime}`,
                  'scheduled-story-when',
                )}
                {story.caption ? line(story.caption, undefined, true) : null}
                {extras(story) ? line(extras(story)!, 'scheduled-story-extras', true) : null}
                <View className="flex-row">
                  <SheetButton
                    testID="scheduled-story-change"
                    label={SCHEDULE_TEXT.changeTime}
                    disabled={busy}
                    onPress={onChangeTime}
                  />
                </View>
                <TouchableOpacity
                  testID="scheduled-story-cancel"
                  accessibilityRole="button"
                  disabled={busy}
                  className="items-center py-2"
                  onPress={() =>
                    showAlert(SCHEDULE_TEXT.cancelConfirmTitle, SCHEDULE_TEXT.cancelConfirmBody, [
                      { text: SCHEDULE_TEXT.keep, style: 'cancel' },
                      {
                        text: SCHEDULE_TEXT.cancelYes,
                        style: 'destructive',
                        onPress: () => {
                          close();
                          onCancel(story.id);
                        },
                      },
                    ])
                  }
                >
                  <Text className="font-cairo-semibold text-[14px] text-[#DC2626]">
                    {SCHEDULE_TEXT.cancel}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        )}
      </ClientSheet>
    );
  },
);

ScheduledStorySheet.displayName = 'ScheduledStorySheet';

export default ScheduledStorySheet;
