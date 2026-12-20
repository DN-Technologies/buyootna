export const GOLD = '#C5A36D';

// Chats and the bell: a finger's 44pt each
export const ACTION_SIZE = 44;
export const ACTIONS_WIDTH = 2 * ACTION_SIZE + 1;
// Inside the pill: 3 all round, the photo, and ‹'s touch area
export const PILL_PADDING = 3;
export const PHOTO_SIZE = 37;
export const CHEVRON_WIDTH = 30;
// Open: the photo, the icons and ‹, with the 0.5pt border each side
export const AVATAR_PILL_OPEN_WIDTH =
  2 * PILL_PADDING + PHOTO_SIZE + 4 + ACTIONS_WIDTH + CHEVRON_WIDTH + 1;
// Two taps on the photo this close together switch profile (as Facebook)
export const DOUBLE_TAP_MS = 280;
// While something is unread, the closed ‹ nudges sideways every few seconds,
// as if it wanted to open
export const NUDGE_PX = 3;
export const NUDGE_STEP_MS = 70;
export const NUDGE_PAUSE_MS = 2600;
