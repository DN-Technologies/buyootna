import 'react-native-gesture-handler';
import 'react-native-reanimated';
import './globals.css';
import '@/shared/styles/nativewindInterop';

import {
  Almarai_400Regular,
  Almarai_700Bold,
} from '@expo-google-fonts/almarai';
import {
  Cairo_400Regular,
  Cairo_500Medium,
  Cairo_600SemiBold,
  Cairo_700Bold,
  useFonts,
} from '@expo-google-fonts/cairo';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import * as Sentry from '@sentry/react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import {
  SplashScreen,
  Stack,
  useNavigationContainerRef,
  useSegments,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Component, ReactNode, useEffect } from 'react';
import { Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AnalyticsTracker } from '@/shared/analytics/AnalyticsTracker';
import { favoritesService } from '@/shared/api/favorites.service';
import { queryClient } from '@/shared/api/queryClient';
import GlobalSignInPrompt from '@/shared/components/auth/GlobalSignInPrompt';
import BetaBadge from '@/shared/components/environment/BetaBadge';
import AdminGrantPopup from '@/shared/components/feedback/AdminGrantPopup';
import AppAlertModal from '@/shared/components/feedback/AppAlertModal';
import LaunchOverlay from '@/shared/components/launch/LaunchOverlay';
import { useAppBadge } from '@/shared/hooks/notifications/useAppBadge';
import {
  canAskForNotifications,
  usePushRegistration,
} from '@/shared/hooks/notifications/usePushRegistration';
import { FAVORITE_IDS_QUERY_KEY } from '@/shared/hooks/properties/useFavorites';
import { t } from '@/shared/i18n';
import {
  installNavigationDebounce,
  onNavigationStateChange,
} from '@/shared/navigation/installNavigationDebounce';
import { setRootNavigationRef } from '@/shared/navigation/rootNavigation';
import { useLateIdentityRedirect } from '@/shared/navigation/useLateIdentityRedirect';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { useOtaResumeReload } from '@/shared/updates/useOtaResumeReload';
import { ensureDirection } from '@/shared/utils/rtl';

// Guards every push/navigate/replace call in the app (both `router.push(...)`
// and `useRouter().push(...)` resolve to the same expo-router singleton this
// patches) against rapid duplicate taps stacking the same screen more than
// once. Must run before any screen can call router.push, so it's at module
// scope, not inside RootLayout.
installNavigationDebounce();

// Lays the app out in its language's direction (Arabic RTL, English LTR),
// reloading once if RN's saved flags say otherwise, e.g. on a fresh install
// (instead of a mirrored layout until the next manual restart). Also module
// scope: before first paint, while the splash still covers the screen.
ensureDirection();

// Screen-transition performance + breadcrumbs. The nav container ref gets
// registered on it once RootLayout mounts, below.
const routingInstrumentation = Sentry.reactNavigationIntegration({
  enableTimeToInitialDisplay: true,
});

// Enabled only once EXPO_PUBLIC_SENTRY_DSN is configured — a clean no-op
// locally until then, so this never breaks dev without Sentry set up.
Sentry.init({
  dsn: process.env.EXPO_PUBLIC_SENTRY_DSN || undefined,
  enabled: !!process.env.EXPO_PUBLIC_SENTRY_DSN,
  // Beta app's errors apart from production's (eas.json's beta profile
  // sets EXPO_PUBLIC_APP_ENV=beta; production builds leave it unset)
  environment: process.env.EXPO_PUBLIC_APP_ENV || 'production',
  enableNativeCrashHandling: true,
  tracesSampleRate: __DEV__ ? 1.0 : 0.2,
  integrations: [
    routingInstrumentation,
    // Traces outgoing API calls (apiClient's axios instance uses XHR under
    // RN, which traceXHR covers by default) and reports request timings.
    Sentry.reactNativeTracingIntegration(),
    // JS-thread stall tracking — surfaces real jank, not just crashes.
    Sentry.stallTrackingIntegration(),
  ],
});

// Prevent auto-hide, we will hide it manually once our custom animated splash mounts
SplashScreen.preventAutoHideAsync();

class RootErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: { componentStack?: string | null }) {
    Sentry.captureException(error, {
      extra: { componentStack: info.componentStack },
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
          }}
        >
          <Text style={{ fontSize: 16, textAlign: 'center' }}>
            {t('chat.app.crashed')}
          </Text>
        </View>
      );
    }
    return this.props.children;
  }
}

function RootLayout() {
  const loadPersistedAuth = useAuthStore((state) => state.loadPersistedAuth);
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);

  // Push token for security alerts (e.g. a login from another device),
  // asked for once the user is in the app, not over sign-in / sign-up
  const segments = useSegments();
  usePushRegistration(token, canAskForNotifications(segments));
  // The unread number on the app icon
  useAppBadge(token);
  // A business profile that loaded after launch fell back to individual
  useLateIdentityRedirect();
  // Back after 10+ minutes away: restarts into a new update (owner)
  useOtaResumeReload();
  const navigationRef = useNavigationContainerRef();
  // For resetToIdentityHome, which runs outside components
  useEffect(() => {
    setRootNavigationRef(navigationRef);
    return () => setRootNavigationRef(null);
  }, [navigationRef]);
  // Tells the tap debounce which screen is showing, so a screen left by any
  // means (a swipe back too) can be opened again
  useEffect(
    () =>
      navigationRef.addListener('state', () =>
        onNavigationStateChange(
          (navigationRef.getCurrentRoute() as { key?: string } | undefined)
            ?.key,
        ),
      ),
    [navigationRef],
  );

  const [loaded, error] = useFonts({
    Cairo_400Regular,
    Cairo_500Medium,
    Cairo_600SemiBold,
    Cairo_700Bold,
    Almarai_400Regular,
    Almarai_700Bold,
  });

  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync();
    }
  }, [loaded, error]);

  useEffect(() => {
    // Safely hydrate our authentication tokens from hardware storage
    loadPersistedAuth();
  }, [loadPersistedAuth]);

  useEffect(() => {
    if (token) {
      queryClient.prefetchQuery({
        queryKey: FAVORITE_IDS_QUERY_KEY,
        queryFn: async () => (await favoritesService.getFavoriteIds()).ids,
      });
    }
  }, [token]);

  // Register the router's nav container so Sentry can trace screen
  // transitions (routingInstrumentation is created once at module scope).
  useEffect(() => {
    routingInstrumentation.registerNavigationContainer(navigationRef);
  }, [navigationRef]);

  // Attach/clear the current user so crashes and traces are attributable
  // to a specific account instead of being anonymous.
  useEffect(() => {
    Sentry.setUser(
      user
        ? { id: user.id, email: user.email ?? undefined, username: user.name ?? undefined }
        : null,
    );
  }, [user]);

  if (!loaded && !error) {
    return null;
  }

  return (
    <RootErrorBoundary>
      <Sentry.TouchEventBoundary>
        <QueryClientProvider client={queryClient}>
          {/* Product events, behind analytics-events (super-admin plan P2-1) */}
          <AnalyticsTracker />
          <GestureHandlerRootView style={{ flex: 1 }}>
            <BottomSheetModalProvider>
              <SafeAreaProvider>
                <Stack screenOptions={{ headerShown: false }}>
                  <Stack.Screen name="index" />
                  <Stack.Screen name="(auth)" />
                  <Stack.Screen name="(individual)" />
                  <Stack.Screen name="(company)" />
                  <Stack.Screen name="(office)" />
                  {/* «مقدم خدمة فردي», behind the individual-providers flag */}
                  <Stack.Screen name="(provider)" />
                  <Stack.Screen name="property/[id]" />
                  {/* The map from home: a stack screen (not a hidden tab), so
                      the iOS swipe from the edge goes back too. The swipe is
                      limited to the edge, so panning the map isn't taken */}
                  <Stack.Screen
                    name="map"
                    options={{ gestureEnabled: true, fullScreenGestureEnabled: false }}
                  />
                  {/* Stories open over everything, full screen */}
                  <Stack.Screen
                    name="stories/[authorId]"
                    options={{ presentation: 'fullScreenModal', animation: 'fade' }}
                  />
                  <Stack.Screen
                    name="stories/new"
                    options={{ presentation: 'fullScreenModal' }}
                  />
                  {/* The story being posted, opened while it uploads */}
                  <Stack.Screen
                    name="stories/pending"
                    options={{ presentation: 'fullScreenModal', animation: 'fade' }}
                  />
                  <Stack.Screen
                    name="reels/index"
                    options={{ presentation: 'fullScreenModal', animation: 'fade' }}
                  />
                  <Stack.Screen
                    name="reels/new"
                    options={{ presentation: 'fullScreenModal' }}
                  />
                </Stack>
                <AppAlertModal />
                <AdminGrantPopup />
                {/* Buyootna Beta only: an orange line and «BETA» tag on every screen */}
                <BetaBadge />
                {/* «تسجيل الدخول» for a guest's tap from anywhere (favorites) */}
                <GlobalSignInPrompt />
                {/* The app is light everywhere, whatever the phone's theme:
                    with the phone in dark mode Android drew white clock and
                    battery icons on the white screens (QA). Dark screens
                    (launch, photo viewer) ask for light icons themselves. */}
                <StatusBar style="dark" />
                {/* Last, so it covers everything while home loads beneath */}
                <LaunchOverlay />
              </SafeAreaProvider>
            </BottomSheetModalProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </Sentry.TouchEventBoundary>
    </RootErrorBoundary>
  );
}

export default Sentry.wrap(RootLayout);
