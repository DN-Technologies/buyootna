import { matchedClients } from '@/features/business-stories/matching/strings';
import { PRICE_DROP_TEXT } from '@/features/business-stories/priceDrop/strings';
import { QUESTIONS_TEXT } from '@/features/business-stories/questions/strings';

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
}

/**
 * What's set on the story, as white chips above the caption: a private
 * audience (A1), questions open (C3), the poll (B2), a price drop (B5), the
 * clients the linked listing suits (D2), the linked listing.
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
}: ComposerChipsProps) {
  return (
    <>
      {audienceLabel && onAudience && (
        <ComposerChip
          testID="composer-audience-chip"
          icon="lock"
          label={audienceLabel}
          onPress={onAudience}
          disabled={busy}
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
      {linkedLabel && (
        <ComposerChip
          testID="composer-linked"
          icon="home"
          label={linkedLabel}
          onRemove={{ testID: 'composer-unlink', label: 'إزالة الإعلان', onPress: onUnlink }}
        />
      )}
    </>
  );
}
