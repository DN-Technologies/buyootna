import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Sentry from '@sentry/react-native';
import * as Updates from 'expo-updates';

import { LAUNCH_NAVY } from '@/shared/components/launch/LaunchAnimation';

// Written just before a reload; cleared once the app has reached home
const PENDING_KEY = 'ota-reload-pending';
// Set when a reload didn't come back: this phone stops reloading by itself
const DISABLED_KEY = 'ota-reload-disabled';
// A pending mark this young at start means the reload didn't land
const STUCK_WITHIN_MS = 2 * 60 * 1000;

export type OtaReloadReason = 'launch' | 'resume';

let disabled = false;

/**
 * Whether the app may restart itself into a downloaded update (owner: the
 * app reloads, not the user). Never in development or without expo-updates,
 * nor on a phone where a reload once didn't come back.
 */
export function autoReloadAllowed(): boolean {
  return !__DEV__ && Updates.isEnabled && !disabled;
}

/**
 * Run once at startup: a pending mark left by a reload that never reached
 * home means it didn't land (the reason it was taken out before, commit
 * 09e8a363: a reload during launch crashed). Then this phone goes back to
 * applying updates on the next cold start, as before.
 */
export async function checkLastReload(now = Date.now()): Promise<void> {
  try {
    const [pending, off] = await Promise.all([
      AsyncStorage.getItem(PENDING_KEY),
      AsyncStorage.getItem(DISABLED_KEY),
    ]);
    if (off === '1') disabled = true;
    if (!pending) return;
    const mark = JSON.parse(pending) as {
      at?: number;
      reason?: string;
      boots?: number;
    };
    const boots = (mark.boots ?? 0) + 1;
    const fresh =
      typeof mark.at === 'number' && now - mark.at < STUCK_WITHIN_MS;
    // The reload's own restart: seconds later, the first start since. It
    // stays marked until home is reached (confirmReloadLanded)
    if (fresh && boots === 1) {
      await AsyncStorage.setItem(PENDING_KEY, JSON.stringify({ ...mark, boots }));
      return;
    }
    // Otherwise the reload didn't land: no restart came (the user opened
    // the app again later), or it started twice without reaching home
    await AsyncStorage.removeItem(PENDING_KEY);
    disabled = true;
    await AsyncStorage.setItem(DISABLED_KEY, '1');
    Sentry.captureMessage('OTA auto-reload did not reach home; disabled', {
      level: 'warning',
      extra: { mark },
    });
  } catch {
    // Storage unreadable: keep going, the reload stays allowed
  }
}

/** The app reached home: the last reload (if any) landed. */
export function confirmReloadLanded(): void {
  AsyncStorage.removeItem(PENDING_KEY).catch(() => undefined);
}

/**
 * Restarts into the downloaded update behind a native screen on the launch
 * navy (expo-updates 29's reload screen), so it looks like the splash.
 * Resolves false when it couldn't reload: the caller carries on as before.
 */
export async function reloadIntoUpdate(
  reason: OtaReloadReason,
): Promise<boolean> {
  if (!autoReloadAllowed()) return false;
  try {
    await AsyncStorage.setItem(
      PENDING_KEY,
      JSON.stringify({ at: Date.now(), reason }),
    );
    await Updates.reloadAsync({
      reloadScreenOptions: {
        backgroundColor: LAUNCH_NAVY,
        spinner: { enabled: true, color: '#FFFFFF', size: 'small' },
        fade: true,
      },
    });
    return true;
  } catch (error) {
    AsyncStorage.removeItem(PENDING_KEY).catch(() => undefined);
    Sentry.captureException(error, { tags: { ota_reload: reason } });
    return false;
  }
}

/** Test aid: back to a freshly started app. */
export function resetOtaReloadForTests() {
  disabled = false;
}
