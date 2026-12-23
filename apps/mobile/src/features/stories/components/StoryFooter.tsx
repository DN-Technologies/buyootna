import { Feather } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { AUDIENCE_TEXT } from '@/features/business-stories/audience/strings';
import { DETAILS_TEXT } from '@/features/business-stories/details/strings';
import InterestButton from '@/features/business-stories/interest/InterestButton';
import InvestmentFiguresPanel from '@/features/business-stories/investment/InvestmentFiguresPanel';
import { INVESTMENT_TEXT } from '@/features/business-stories/investment/strings';
import { QUESTIONS_TEXT } from '@/features/business-stories/questions/strings';
import { VIEWINGS_TEXT } from '@/features/business-stories/viewings/strings';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';
import { t } from '@/shared/i18n';
import { CONTENT_TEXT } from '@/shared/utils/rtlText';

import type { ViewerStory } from '../types';
import { eyeXml, shareXml } from './composer/storyIconXml';
import StoryPropertyCard, { hasStoryCard } from './StoryPropertyCard';

// Figma's glassy circles over the story
const GLASS = {
  borderWidth: 0.83,
  borderColor: '#FFFFFF',
  backgroundColor: 'rgba(255,255,255,0.1)',
} as const;

interface StoryFooterProps {
  story: ViewerStory;
  onOpenProperty: (propertyId: string) => void;
  onReply: () => void;
  replying: boolean;
  // The author looking at its own story: views and share, no reply
  own?: {
    viewCount: number;
    onViewers: () => void;
    onShare: () => void;
    // Business Stories A1: a private story, and how many it is for
    privateCount?: number;
  };
  // Business Stories C1 «مهتم» (someone else's story, flag on)
  interest?: { on: boolean; onToggle: () => void };
  // Business Stories C2 «اطلب تفاصيل» under the card (someone else's)
  onRequestDetails?: () => void;
  // Business Stories B3 «حجز معاينة» (someone else's story with a listing card)
  onBookViewing?: () => void;
  // Business Stories C3 «الأسئلة»: «اسأل» (questions open, someone else's
  // story), «أسئلة وأجوبة · n» (public answers), and on its own story the
  // waiting ones, opening the inbox
  questions?: {
    onAsk?: () => void;
    publicCount: number;
    onPublic: () => void;
    inbox?: { pending: number; onPress: () => void };
  };
}

/** A white pill under the card: «اطلب تفاصيل», «اسأل», «أسئلة وأجوبة»… */
function Pill({
  testID,
  icon,
  label,
  onPress,
}: {
  testID: string;
  icon: React.ComponentProps<typeof Feather>['name'];
  label: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      className="h-10 flex-row items-center justify-center gap-2 rounded-full bg-white px-4"
    >
      <Feather name={icon} size={16} color="#15304D" />
      <Text className="font-cairo-semibold text-[13px] text-[#15304D]">{label}</Text>
    </TouchableOpacity>
  );
}

/** The caption, the linked listing, and a reply that opens the chat. */
export default function StoryFooter({
  story,
  onOpenProperty,
  onReply,
  replying,
  own,
  interest,
  onRequestDetails,
  onBookViewing,
  questions,
}: StoryFooterProps) {
  // Business Stories B1: the listing as a card instead of the pill
  const cardsOn = useFeatureFlag('business-stories');
  const card =
    cardsOn && story.property && hasStoryCard(story.property)
      ? story.property
      : null;
  // B6: sold, rented or expired: nothing to ask about or book
  const open = !!card && !card.closed;
  return (
    <View className="gap-3">
      {!!story.caption && (
        <Text
          testID="story-caption"
          className="font-cairo-medium text-[14px] leading-[22px] text-white"
          style={CONTENT_TEXT}
        >
          {story.caption}
        </Text>
      )}
      {/* B8: the figures over the card, while the ad is on the market */}
      {open && card.investment && <InvestmentFiguresPanel figures={card.investment} />}
      {card && <StoryPropertyCard property={card} onOpen={onOpenProperty} />}
      {(open && (onRequestDetails || onBookViewing)) || questions ? (
        <View className="flex-row flex-wrap gap-2">
          {open && onRequestDetails && (
            <Pill
              testID="story-request-details"
              icon="help-circle"
              label={card.investment ? INVESTMENT_TEXT.requestInfo : DETAILS_TEXT.button}
              onPress={onRequestDetails}
            />
          )}
          {open && onBookViewing && (
            <Pill
              testID="story-book-viewing"
              icon="calendar"
              label={VIEWINGS_TEXT.button}
              onPress={onBookViewing}
            />
          )}
          {questions?.onAsk && (
            <Pill testID="story-ask" icon="message-square" label={QUESTIONS_TEXT.ask} onPress={questions.onAsk} />
          )}
          {questions && questions.publicCount > 0 && (
            <Pill
              testID="story-public-answers"
              icon="list"
              label={QUESTIONS_TEXT.publicAnswers(questions.publicCount)}
              onPress={questions.onPublic}
            />
          )}
          {questions?.inbox && (
            <Pill
              testID="story-questions-inbox"
              icon="inbox"
              label={QUESTIONS_TEXT.inboxPill(questions.inbox.pending)}
              onPress={questions.inbox.onPress}
            />
          )}
        </View>
      ) : null}
      <View className="flex-row items-center gap-2">
        {story.property && !card && (
          <TouchableOpacity
            testID="story-open-property"
            onPress={() => story.property && onOpenProperty(story.property.id)}
            activeOpacity={0.8}
            className="h-11 flex-row items-center gap-2 rounded-full bg-white px-4"
          >
            <Feather name="home" size={16} color="#15304D" />
            <Text className="font-cairo-semibold text-[14px] text-[#15304D]">
              {t('stories.viewAd')}
            </Text>
          </TouchableOpacity>
        )}
        {own ? (
          // Figma 9519:30105: the views on one side, share on the other
          <View className="flex-1 flex-row items-center justify-between">
            {own.privateCount !== undefined && (
              <View
                testID="story-private"
                className="h-[32px] flex-row items-center rounded-full px-[12px]"
                style={[GLASS, { gap: 6 }]}
              >
                <Feather name="lock" size={13} color="#FFFFFF" />
                <Text className="font-cairo-semibold text-[13px] text-white">
                  {AUDIENCE_TEXT.privateBadge(own.privateCount)}
                </Text>
              </View>
            )}
            <TouchableOpacity
              testID="story-viewers"
              onPress={own.onViewers}
              activeOpacity={0.8}
              accessibilityLabel={t('stories.viewers.countLabel', { n: own.viewCount })}
              className="h-[42px] min-w-[78px] flex-row items-center justify-center rounded-full px-[14px]"
              style={[GLASS, { gap: 8 }]}
            >
              <Text className="font-cairo-semibold text-[14px] text-white">
                {own.viewCount}
              </Text>
              <SvgXml xml={eyeXml} width={24} height={24} />
            </TouchableOpacity>
            <TouchableOpacity
              testID="story-share"
              onPress={own.onShare}
              activeOpacity={0.8}
              accessibilityLabel={t('stories.share')}
              className="size-[42px] items-center justify-center rounded-full"
              style={GLASS}
            >
              <SvgXml xml={shareXml} width={24} height={24} />
            </TouchableOpacity>
          </View>
        ) : (
          <>
          {interest && !card?.closed && <InterestButton on={interest.on} onPress={interest.onToggle} />}
          <TouchableOpacity
            testID="story-reply"
            onPress={onReply}
            disabled={replying}
            activeOpacity={0.8}
            className="h-11 flex-1 flex-row items-center justify-center gap-2 rounded-full border border-white/60"
          >
            <Feather name="message-circle" size={16} color="#FFFFFF" />
            <Text className="font-cairo-semibold text-[14px] text-white">
              {t('stories.sendMessage')}
            </Text>
          </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}
