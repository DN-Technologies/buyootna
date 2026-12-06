import * as Updates from 'expo-updates';
import { useEffect } from 'react';
import { AppState, TextInput } from 'react-native';

import { storyPostBusy, useStoryUploadStore } from '@/features/stories/storyUploadStore';
import { getRootNavigationRef } from '@/shared/navigation/rootNavigation';

import { autoReloadAllowed, reloadIntoUpdate } from './otaReload';

// Away this long before a return checks for an update (owner: 10 minutes)
export const RESUME_AFTER_MS = 10 * 60 * 1000;
// Restart only this soon after the return, before the user settles in
export const RESUME_WINDOW_MS = 8000;
const CHECK_TIMEOUT_MS = 6000;
const FETCH_TIMEOUT_MS = 20000;
// Screens never restarted under the user: a payment on its way
const KEEP_ROUTES = new Set(['checkout', 'payment-callback']);

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error('OTA step timed out')), ms);
    }),
  ]);
}

/** Whether restarting now would take nothing away from the user. */
export function safeToRestart(): boolean {
  if (TextInput.State.currentlyFocusedInput()) return false;
  if (storyPostBusy(useStoryUploadStore.getState().post)) return false;
  const route = getRootNavigationRef()?.getCurrentRoute?.()?.name ?? '';
  return !KEEP_ROUTES.has(route);
}

/**
 * Back in the app after 10+ minutes away: checks for an update and, when a
 * new one is downloaded within moments of the return, restarts into it
 * (owner: the app reloads, not the user). Never under a typing user, a
 * payment or a story upload; then the update waits for the next return or
 * launch. Mounted once, in the root layout.
 */
export function useOtaResumeReload(now: () => number = Date.now) {
  useEffect(() => {
    let leftAt: number | null = null;
    let running = false;

    const onReturn = async (returnedAt: number) => {
      running = true;
      try {
        const check = await withTimeout(
          Updates.checkForUpdateAsync(),
          CHECK_TIMEOUT_MS,
        );
        if (!check.isAvailable) return;
        const fetched = await withTimeout(
          Updates.fetchUpdateAsync(),
          FETCH_TIMEOUT_MS,
        );
        if (!fetched.isNew) return;
        if (now() - returnedAt > RESUME_WINDOW_MS) return;
        if (AppState.currentState !== 'active' || !safeToRestart()) return;
        await reloadIntoUpdate('resume');
      } catch {
        // No network, a timeout: the next return or launch tries again
      } finally {
        running = false;
      }
    };

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        leftAt = now();
        return;
      }
      if (state !== 'active' || leftAt === null) return;
      const away = now() - leftAt;
      leftAt = null;
      if (away < RESUME_AFTER_MS || running || !autoReloadAllowed()) return;
      void onReturn(now());
    });
    return () => subscription.remove();
  }, [now]);
}
