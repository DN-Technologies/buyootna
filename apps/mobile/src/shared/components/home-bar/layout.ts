import { AVATAR_PILL_OPEN_WIDTH } from '@/shared/components/avatar-pill/constants';

// Every piece of the bar: the least a finger needs
export const BAR_HEIGHT = 44;
export const CENTRE_SIZE = 44;
export const BAR_GAP = 8;
// On a tablet the sides stop growing here, where the open pill fits too
const SIDE_MAX = 172;

/**
 * The bar's widths. Both sides are always equal, so what's between them sits
 * exactly in the middle. The switch never moves: on a phone the open pill
 * takes the centre's room (hidesCentre), as wide as that room allows.
 */
export function homeBarLayout(barWidth: number) {
  const side = Math.min((barWidth - CENTRE_SIZE - 2 * BAR_GAP) / 2, SIDE_MAX);
  const pillOpen = Math.max(
    side,
    Math.min(AVATAR_PILL_OPEN_WIDTH, barWidth - side - BAR_GAP),
  );
  const hidesCentre = barWidth - side - pillOpen < CENTRE_SIZE + 2 * BAR_GAP;
  return { side, pillOpen, hidesCentre };
}
