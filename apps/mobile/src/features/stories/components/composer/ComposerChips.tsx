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
}

/**
 * What's set on the story, as white chips above the caption: a private
 * audience (A1), questions open (C3), the poll (B2), the linked listing.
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
