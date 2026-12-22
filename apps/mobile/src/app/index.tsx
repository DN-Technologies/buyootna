import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Updates from 'expo-updates';
import { verifyInstallation } from 'nativewind';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  InteractionManager,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { LAUNCH_NAVY } from '@/shared/components/launch/LaunchAnimation';
import { useLaunchOverlay } from '@/shared/components/launch/LaunchOverlay';
import AppLogo from '@/shared/components/ui/AppLogo';
import { finishLaunch } from '@/shared/hooks/notifications/usePushRegistration';
import { t } from '@/shared/i18n';
import { getIdentityHomeRoute } from '@/shared/navigation/getIdentityHomeRoute';
import { useAuthStore } from '@/shared/store/useAuthStore';
import {
  autoReloadAllowed,
  checkLastReload,
  confirmReloadLanded,
  reloadIntoUpdate,
} from '@/shared/updates/otaReload';

// A dead/slow network must never block launch indefinitely -- give each OTA
// step a ceiling, then fall through to the already-installed app.
const CHECK_TIMEOUT_MS = 6000;
const FETCH_TIMEOUT_MS = 20000;

// The reload waits for the screen to settle: reloading in the first launch
// effect, splash still up, crashed on open (commit 09e8a363)
const SETTLE_MS = 300;

const settled = () =>
  new Promise<void>((resolve) => {
    InteractionManager.runAfterInteractions(() => {
      setTimeout(resolve, SETTLE_MS);
    });
  });

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error('OTA step timed out')), ms);
    }),
  ]);
}

/**
 * Silently checks for a pending OTA update on cold launch, entirely behind
 * the native splash screen -- most opens have no new update, and the user
 * should never see anything different from a normal launch in that case.
 * Only once a real update is found do we switch to a visible progress
 * screen (on the splash's own navy so the switch is seamless) showing
 * live download percentage via useUpdates().
 *
 * Once downloaded, the app restarts itself into it (owner: the app reloads,
 * not the user): «جاري تطبيق التحديث…», then reloadIntoUpdate behind a
 * native navy screen. Not straight away: a reload in the first launch
 * effect, with the splash still up, crashed on open (commit 09e8a363), so
 * it waits for the screen to settle, and otaReload stops reloading on a
 * phone where one didn't come back. Then (or if it can't reload) the update
 * applies on the next cold start, as before.
 *
 * Silently gives up and lets launch continue on any error, timeout, or
 * when there's simply nothing to update (dev builds, no update found).
 */
function UpdateGate({ onDone }: { onDone: () => void }) {
  const [isDownloadingUpdate, setIsDownloadingUpdate] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const { downloadProgress } = Updates.useUpdates();

  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (__DEV__ || !Updates.isEnabled) {
        onDone();
        return;
      }

      // Was the last reload a good one? (stops reloading if not)
      await checkLastReload();
      try {
        const result = await withTimeout(
          Updates.checkForUpdateAsync(),
          CHECK_TIMEOUT_MS,
        );
        if (cancelled) return;

        if (!result.isAvailable) {
          // The common case: nothing new. Never show any UI for this --
          // proceed exactly like a normal launch.
          return;
        }

        // A real update exists -- only now do we switch to a visible
        // progress screen and actually fetch it.
        setIsDownloadingUpdate(true);
        const fetched = await withTimeout(
          Updates.fetchUpdateAsync(),
          FETCH_TIMEOUT_MS,
        );
        if (cancelled || !fetched.isNew || !autoReloadAllowed()) return;
        setIsApplying(true);
        await settled();
        if (cancelled) return;
        // Resolves false if it can't reload: launch carries on below
        if (await reloadIntoUpdate('launch')) {
          cancelled = true; // Reloading: nothing else runs here
          return;
        }
      } catch {
        // No network, no update, check/download timed out, etc.
      } finally {
        if (!cancelled) onDone();
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [onDone]);

  // The native splash's plain navy while silently checking, so nothing
  // changes on screen; it only diverges once a download is genuinely
  // happening.
  return (
    <View style={styles.updateContainer}>
      <StatusBar style="light" />
      {isDownloadingUpdate && (
        <>
          <AppLogo width={96} height={96} variant="icon" />
          <ActivityIndicator
            size="small"
            color="#FFFFFF"
            style={styles.updateSpinner}
          />
          <Text style={styles.updateText}>
            {isApplying
              ? t('chat.app.applying')
              : t('chat.app.downloading', { n: Math.round((downloadProgress ?? 0) * 100) })}
          </Text>
        </>
      )}
    </View>
  );
}

function InitialSplashSequence() {
  const showLaunch = useLaunchOverlay((s) => s.show);
  const isLoading = useAuthStore((state) => state.isLoading);
  const activeIdentity = useAuthStore((state) => state.activeIdentity);

  // The launch animation plays over the app (LaunchOverlay, in the root
  // layout), so home can open and render beneath it
  useEffect(() => {
    verifyInstallation();
    showLaunch();
  }, [showLaunch]);

  // Route once persisted auth/identity has been hydrated, so we land on the
  // correct experience (individual/company/office) instead of always the
  // individual home
  useEffect(() => {
    if (!isLoading) {
      router.replace(getIdentityHomeRoute(activeIdentity?.type));
      // A push that started the app opens now, on top of home. Not cleared
      // on unmount: the replace above is what unmounts this screen
      setTimeout(finishLaunch, 0);
      // Home reached: a reload into an update (if any) landed
      confirmReloadLanded();
    }
  }, [isLoading, activeIdentity]);

  // Navy under the overlay, should hydration outlast the animation
  return (
    <View style={styles.launchBackground}>
      <StatusBar style="light" />
    </View>
  );
}

export default function InitialEntry() {
  const [updateChecked, setUpdateChecked] = useState(false);
  const handleUpdateDone = useCallback(() => setUpdateChecked(true), []);

  if (!updateChecked) {
    return <UpdateGate onDone={handleUpdateDone} />;
  }

  return <InitialSplashSequence />;
}

const styles = StyleSheet.create({
  launchBackground: {
    flex: 1,
    backgroundColor: LAUNCH_NAVY,
  },
  updateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: LAUNCH_NAVY,
  },
  updateSpinner: {
    marginTop: 24,
  },
  updateText: {
    marginTop: 12,
    fontFamily: 'Cairo_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
});
