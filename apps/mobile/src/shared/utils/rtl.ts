import * as Updates from 'expo-updates';
import { DevSettings, I18nManager } from 'react-native';

import { type Language, language, saveLanguage } from '@/shared/i18n/language';

let attempted = false;

function applyDirection(rtl: boolean): void {
  // allowRTL too: otherwise a phone set to Arabic lays English out RTL
  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
}

/**
 * Arabic lays out right-to-left, English left-to-right, whatever the phone's
 * language. RN reads its saved direction flags only when the JS context
 * starts, so when they don't match the language (a fresh install, where
 * nothing is saved yet) save them and reload once: the reloaded context
 * boots in the right direction, so this can never loop, and the mirrored
 * frames stay hidden behind the splash screen.
 *
 * Must be called at module scope (app/_layout.tsx), before first paint.
 */
export function ensureDirection(current: Language = language): void {
  const rtl = current !== 'en';
  if (attempted || I18nManager.isRTL === rtl) {
    return;
  }
  attempted = true;
  applyDirection(rtl);
  Updates.reloadAsync().catch(() => {
    // Best-effort: worst case the flags still apply on the next manual
    // restart (the pre-fix behavior).
  });
}

/**
 * Saves the language with its direction and restarts the app into it.
 * Throws when the choice can't be saved or the app can't restart.
 */
export async function switchLanguage(next: Language): Promise<void> {
  saveLanguage(next);
  applyDirection(next !== 'en');
  if (__DEV__) {
    // expo-updates can't reload a development build
    DevSettings.reload();
    return;
  }
  await Updates.reloadAsync();
}
