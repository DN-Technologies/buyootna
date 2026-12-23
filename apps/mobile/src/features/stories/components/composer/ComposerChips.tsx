import { EARLY_ACCESS_TEXT } from '@/features/business-stories/earlyAccess/strings';
import { INVESTMENT_TEXT } from '@/features/business-stories/investment/strings';
import { matchedClients } from '@/features/business-stories/matching/strings';
import { PRICE_DROP_TEXT } from '@/features/business-stories/priceDrop/strings';
import { QUESTIONS_TEXT } from '@/features/business-stories/questions/strings';
import { SCHEDULE_TEXT } from '@/features/business-stories/scheduling/strings';
import { t } from '@/shared/i18n';

import { ComposerChip } from './ComposerGlass';

export interface ComposerChipsProps {
  busy: boolean;
  linkedLabel: string | null;
  onUnlink: () => void;
  onAudience?: () => void;
  audienceLabel: string | null;
  onPoll?: () => void;
  pollLabel: string | null;
  onToggleQuestions?: () => void;
  questionsOn: boolean;
  // B5: the discount shown, and the clients who asked about the ad before
  priceDrop?: {
    percent: number | null;
    remove: () => void;
    interested: { count: number; on: boolean; onToggle: () => void } | null;
  };
  // D2: how many clients the linked ad suits; opens them
  matches?: { count: number; onPress: () => void } | null;
  // F3: when it's scheduled («تُنشر غداً 19:30»); opens the time, ✕ = now
  schedule?: { label: string; onPress: () => void; onClear: () => void } | null;
  // B7: «وصول مبكر» on a private story; opens the hours, ✕ = none
  earlyAccess?: { label: string; on: boolean; onPress: () => void; onClear: () => void } | null;
  // B8: «فرصة استثمارية» on a linked sale ad; opens the rent, ✕ = none
  investment?: { label: string; on: boolean; onPress: () => void; onClear: () => void } | null;
  // Business Stories F4 «قالب»
  template?: { label: string; on: boolean; onPress: () => void; onClear: () => void } | null;
  // E1 «ضمن حملة: …» once the business has a campaign; ✕ = none
  campaign?: { label: string; on: boolean; onPress: () => void; onClear: () => void } | null;
}

/**
 * What's set on the story, as white chips above the caption: when it's
 * scheduled (F3), a private
 * audience (A1), questions open (C3), the poll (B2), a price drop (B5), the
 * clients the linked listing suits (D2), investment figures (B8), the
 * campaign (E1), the linked listing.
 */
export default function ComposerChips({
  busy,
  linkedLabel,
  onUnlink,
  onAudience,
  audienceLabel,
  onPoll,
  pollLabel,
  onToggleQuestions,
  questionsOn,
  priceDrop,
  matches,
  schedule,
  earlyAccess,
  investment,
  template,
  campaign,
}: ComposerChipsProps) {
  return (
    <>
      {schedule && (
        <ComposerChip
          testID="composer-schedule-chip"
          icon="clock"
          label={schedule.label}
          onPress={schedule.onPress}
          disabled={busy}
          onRemove={{
            testID: 'composer-schedule-clear',
            label: SCHEDULE_TEXT.remove,
            onPress: schedule.onClear,
          }}
        />
      )}
      {audienceLabel && onAudience && (
        <ComposerChip
          testID="composer-audience-chip"
          icon="lock"
          label={audienceLabel}
          onPress={onAudience}
          disabled={busy}
        />
      )}
      {earlyAccess && (
        <ComposerChip
          testID="composer-early-access-chip"
          icon="star"
          label={earlyAccess.label}
          onPress={earlyAccess.onPress}
          disabled={busy}
          {...(earlyAccess.on
            ? {
                onRemove: {
                  testID: 'composer-early-access-clear',
                  label: EARLY_ACCESS_TEXT.remove,
                  onPress: earlyAccess.onClear,
                },
              }
            : {})}
        />
      )}
      {questionsOn && onToggleQuestions && (
        <ComposerChip
          testID="composer-questions-chip"
          icon="message-square"
          label={QUESTIONS_TEXT.composerOn}
          onPress={onToggleQuestions}
          disabled={busy}
          trailingX
        />
      )}
      {pollLabel && onPoll && (
        <ComposerChip
          testID="composer-poll-chip"
          icon="bar-chart-2"
          label={pollLabel}
          onPress={onPoll}
          disabled={busy}
        />
      )}
      {priceDrop?.interested && (
        <ComposerChip
          testID="composer-interested-chip"
          icon={priceDrop.interested.on ? 'lock' : 'users'}
          label={PRICE_DROP_TEXT.interested(priceDrop.interested.count)}
          onPress={priceDrop.interested.onToggle}
          disabled={busy}
          trailingX={priceDrop.interested.on}
        />
      )}
      {priceDrop?.percent ? (
        <ComposerChip
          testID="composer-price-drop"
          icon="trending-down"
          label={PRICE_DROP_TEXT.chip(priceDrop.percent)}
          onPress={priceDrop.remove}
          disabled={busy}
          trailingX
        />
      ) : null}
      {matches && (
        <ComposerChip
          testID="composer-matches-chip"
          icon="user-check"
          label={matchedClients(matches.count)}
          onPress={matches.onPress}
          disabled={busy}
        />
      )}
      {investment && (
        <ComposerChip
          testID="composer-investment-chip"
          icon="trending-up"
          label={investment.label}
          onPress={investment.onPress}
          disabled={busy}
          {...(investment.on
            ? {
                onRemove: {
                  testID: 'composer-investment-clear',
                  label: INVESTMENT_TEXT.remove,
                  onPress: investment.onClear,
                },
              }
            : {})}
        />
      )}
      {template && (
        <ComposerChip
          testID="composer-template-chip"
          icon="layout"
          label={template.label}
          onPress={template.onPress}
          disabled={busy}
          {...(template.on
            ? {
                onRemove: {
                  testID: 'composer-template-clear',
                  label: t('storyTemplates.remove'),
                  onPress: template.onClear,
                },
              }
            : {})}
        />
      )}
      {campaign && (
        <ComposerChip
          testID="composer-campaign-chip"
          icon="flag"
          label={campaign.label}
          onPress={campaign.onPress}
          disabled={busy}
          {...(campaign.on
            ? {
                onRemove: {
                  testID: 'composer-campaign-clear',
                  label: t('storyCampaigns.removeChip'),
                  onPress: campaign.onClear,
                },
              }
            : {})}
        />
      )}
      {linkedLabel && (
        <ComposerChip
          testID="composer-linked"
          icon="home"
          label={linkedLabel}
          onRemove={{ testID: 'composer-unlink', label: t('stories.composer.removeAd'), onPress: onUnlink }}
        />
      )}
    </>
  );
}
