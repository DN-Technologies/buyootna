import type { TextStyle, ViewStyle } from 'react-native';

import { language } from '@/shared/i18n/language';

// Styles that follow the app's language. Plain constants: changing the
// language restarts the app, so the direction can't change while it runs.
const rtl = language !== 'en';

/** The way the layout runs, for a `direction` style or a choice in code. */
export const LAYOUT_DIR = rtl ? 'rtl' : 'ltr';

/** Text the app writes: right-to-left in Arabic, left-to-right in English. */
export const TEXT_DIR = { writingDirection: LAYOUT_DIR } as const;

/**
 * Text that may be in either language whatever the app's: typed by people
 * (descriptions, messages, reviews) or sent ready-made by the server.
 * In English each text reads in its own direction, from the line's start.
 * Centred text adds textAlign: 'center' after it (a class would lose).
 */
export const CONTENT_TEXT: TextStyle = rtl
  ? TEXT_DIR
  : { writingDirection: 'auto', textAlign: 'left' };

/**
 * Text that must start from the beginning of its line (the right edge in
 * Arabic, the left in English) even when it begins with a number or letters
 * of the other language ("600 د.ك", "Ebrahim"). Without an explicit
 * direction such lines hugged the far edge (QA, ad picker).
 */
export const RTL_TEXT: TextStyle = { ...TEXT_DIR, textAlign: 'auto' };

/**
 * Where a text input starts: the right in Arabic, the left in English. For
 * inputs only: React Native doesn't swap their left and right, as it does on
 * <Text> (docs/ai/context.md rule 6).
 */
export const INPUT_ALIGN = rtl ? 'right' : 'left';

/** INPUT_ALIGN as a class, for an input styled by className. */
// eslint-disable-next-line no-restricted-syntax -- rtl-ok: styles TextInputs (inputs are not swapped)
export const INPUT_ALIGN_CLASS = rtl ? 'text-right' : 'text-left';

/** An input's alignment and direction; in English it follows what is typed. */
export const INPUT_DIR = {
  writingDirection: rtl ? LAYOUT_DIR : 'auto',
  textAlign: INPUT_ALIGN,
} as const;

// Spreads into image styles as well as view ones
type Mirror = Pick<ViewStyle, 'transform'>;
const MIRRORED: Mirror = { transform: [{ scaleX: -1 }] };

// React Native flips rows and left / right by itself, but never a drawing.
/** For an icon drawn pointing the English way: flipped in Arabic. */
export const MIRROR_IN_RTL: Mirror = rtl ? MIRRORED : {};
/** For an icon drawn pointing the Arabic way: flipped in English. */
export const MIRROR_IN_LTR: Mirror = rtl ? {} : MIRRORED;

/** Feather's names for "back" and "go on", which point opposite ways. */
export const BACK_CHEVRON = rtl ? 'chevron-right' : 'chevron-left';
export const FORWARD_CHEVRON = rtl ? 'chevron-left' : 'chevron-right';
export const BACK_ARROW = rtl ? 'arrow-right' : 'arrow-left';

/** The same two as text: «‹» to open a row, «←» between the ends of a range. */
export const FORWARD_MARK = rtl ? '‹' : '›';
export const FORWARD_ARROW = rtl ? '←' : '→';
