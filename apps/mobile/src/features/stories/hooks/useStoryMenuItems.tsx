import { Feather } from '@expo/vector-icons';

import { TrashOutlineIcon } from '@/assets/icons/activity';
import { StarIcon } from '@/assets/icons/more';
import { t } from '@/shared/i18n';

import { MENU_RED, type StoryMenuItem } from '../components/StoryOptionsMenu';

/**
 * The ⋮ menu. The author's own story: take it out of the highlight it is
 * played from, or add it to one (not a private story: highlights are
 * public, Business Stories A1), and delete. Someone else's: block, report.
 */
export function storyMenuItems(params: {
  isMine: boolean;
  // Played from one of the author's own highlights
  inOwnHighlight: boolean;
  // A private story of the author's own (A1): how many it is for
  privateCount: number | undefined;
  onRemoveFromHighlight: () => void;
  onAddToHighlight: () => void;
  onDelete: () => void;
  onBlock: () => void;
  onReport: () => void;
}): StoryMenuItem[] {
  if (!params.isMine) {
    return [
      {
        key: 'block',
        label: t('stories.blockAccount'),
        icon: <Feather name="user-x" size={20} color="#FFFFFF" />,
        onPress: params.onBlock,
      },
      {
        key: 'report',
        label: t('stories.report'),
        icon: <Feather name="alert-triangle" size={20} color={MENU_RED} />,
        destructive: true,
        onPress: params.onReport,
      },
    ];
  }
  const highlight: StoryMenuItem | null = params.inOwnHighlight
    ? {
        key: 'remove-highlight',
        label: t('stories.highlight.remove'),
        icon: <Feather name="minus-circle" size={20} color="#FFFFFF" />,
        onPress: params.onRemoveFromHighlight,
      }
    : params.privateCount === undefined
      ? {
          key: 'add-highlight',
          label: t('stories.highlight.add'),
          icon: <StarIcon color="#FFFFFF" size={20} />,
          onPress: params.onAddToHighlight,
        }
      : null;
  return [
    ...(highlight ? [highlight] : []),
    {
      key: 'delete',
      label: t('stories.delete'),
      icon: <TrashOutlineIcon color={MENU_RED} size={20} />,
      destructive: true,
      onPress: params.onDelete,
    },
  ];
}
