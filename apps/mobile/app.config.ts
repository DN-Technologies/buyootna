import type { ExpoConfig } from 'expo/config';

// The same wording for every plugin that writes these iOS permission texts
// (image picker, audio, story camera): whichever is applied last wins
const CAMERA_PERMISSION =
  'يحتاج التطبيق إلى الكاميرا لالتقاط صور وفيديوهات قصصك، وإرسال الصور في المحادثة، وإضافتها إلى إعلانك';
const MICROPHONE_PERMISSION =
  'يحتاج التطبيق إلى الميكروفون لتسجيل صوت فيديوهات قصصك والرسائل الصوتية في المحادثة';

const PRODUCTION_API_URL = 'https://api.buyootna.cloud';
const LOCAL_API_URL_PATTERN = /localhost|127\.0\.0\.1|10\.0\.2\.2/;

// Guards against exactly what happened before: EXPO_PUBLIC_API_URL left
// pointed at a local API in apps/mobile/.env, then baked into a real build.
// This file is evaluated on every single Expo/EAS CLI invocation (start,
// prebuild, run, build) -- both locally and inside EAS's cloud build
// servers -- so it's the one choke point that covers every path, no matter
// who or what triggers the build.
//
// EAS cloud builds already resolve EXPO_PUBLIC_API_URL from the build
// profile's own `env` in eas.json (confirmed: its log explicitly states
// the profile config wins over both .env and the EAS dashboard's
// "Environments" values), never from the local .env file -- so this can
// only ever fire for a genuinely local invocation.
function checkApiUrl(): void {
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;
  if (!apiUrl || !LOCAL_API_URL_PATTERN.test(apiUrl)) {
    return;
  }

  const banner = [
    '',
    '⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️',
    `  EXPO_PUBLIC_API_URL is set to a LOCAL address: ${apiUrl}`,
    '  This must point to the real API before shipping a build or demoing to anyone.',
    `  Fix: apps/mobile/.env -> EXPO_PUBLIC_API_URL=${PRODUCTION_API_URL}`,
    '⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️',
    '',
  ].join('\n');
  console.warn(banner);

  // Hard-fail only for commands that actually produce a distributable
  // artifact (a real device/simulator install, or a build) -- not
  // `expo start`, which only serves JS to an already-installed dev client
  // and is trivially fixed by pointing .env at the right URL and reloading.
  const isBuildCommand = process.argv.some((arg) =>
    ['run:ios', 'run:android', 'build', 'prebuild'].includes(arg),
  );
  if (isBuildCommand && !process.env.ALLOW_LOCAL_API_URL) {
    throw new Error(
      `Refusing to build with EXPO_PUBLIC_API_URL="${apiUrl}" (a local address). ` +
        `Set EXPO_PUBLIC_API_URL to ${PRODUCTION_API_URL} in apps/mobile/.env first, ` +
        `or set ALLOW_LOCAL_API_URL=1 to intentionally override this check.`,
    );
  }
}

checkApiUrl();

// Two apps from one codebase (docs/architecture/environments.md):
// Buyootna (production, the default) and, with APP_VARIANT=beta (eas.json's
// "beta" profile), Buyootna Beta: its own bundle IDs so it installs next
// to the real app, its own scheme and link domain, the dev server's API,
// and the "beta" update channel. Production's values below are unchanged
// (pinned by __tests__/appConfig.spec.ts).
const IS_BETA = process.env.APP_VARIANT === 'beta';
// The website's domains whose shared links open the app. buyootna.com (what
// the app shares) is new after 1.8.0: it's in the binary, so it takes effect
// with the next native build, not an OTA. Reels still share buyootna.cloud,
// which 1.8.0 opens; move them once that build is out
const LINK_HOSTS = IS_BETA ? ['dev.buyootna.com'] : ['buyootna.cloud', 'buyootna.com'];
// One thing's page on the site; +native-intent.tsx routes each
const LINK_PATHS = ['/reels/', '/companies/', '/offices/', '/properties/', '/property/'];
// Google Sign-In's iOS URL scheme is the iOS OAuth client ID reversed. The
// Beta app has its own client (EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID in the
// beta profile); production keeps its fixed one.
const PROD_GOOGLE_IOS_URL_SCHEME =
  'com.googleusercontent.apps.104779825495-f3h8u785nsrrodidi3k61ndknbs76i9l';
const betaGoogleIosUrlScheme = () => {
  const id = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.replace(
    /\.apps\.googleusercontent\.com$/,
    '',
  );
  return id ? `com.googleusercontent.apps.${id}` : PROD_GOOGLE_IOS_URL_SCHEME;
};

const config: ExpoConfig = {
  name: IS_BETA ? 'Buyootna Beta' : 'Buyootna',
  slug: 'buyootna',
  // 1.8.0 (2026-12-04, Apple restored the developer account): story video
  // compression (bitrateControl) and reel links open the app. OTAs from main
  // now reach 1.8.0 binaries only; 1.7.0 installs keep their last OTA.
  // 1.9.0 (2026-12-23): English. The iOS RTL plugin (withRtlFlags) stops
  // forcing RTL once a language is saved, and the «اللغة» row needs runtime
  // 1.9 or later (ENGLISH_MIN_RUNTIME). Once main is on 1.9.0, its OTAs
  // reach 1.9.0 binaries only; 1.8.0 fixes go through hotfix/* until then.
  version: '1.9.0',
  orientation: 'portrait',
  // Beta: the same logo over an orange «BETA» band, so testers never mix
  // it up with the real app (built from the production icons by
  // scripts/gen-beta-icons.js)
  icon: IS_BETA
    ? './src/assets/images/icon-beta.png'
    : './src/assets/images/icon.png',
  scheme: IS_BETA ? 'buyootnabeta' : 'buyootnamobile',
  userInterfaceStyle: 'automatic',
  // The iOS permission texts in English. iOS picks by the phone's language
  // for the app, not by the language chosen inside it
  locales: { en: './src/shared/i18n/native/en.json' },
  newArchEnabled: true,
  ios: {
    supportsTablet: true,
    bundleIdentifier: IS_BETA ? 'com.buyootna.app.beta' : 'com.buyootna.app',
    usesAppleSignIn: true,
    // A shared link to the site opens the app; which pages is the site's
    // side: /.well-known/apple-app-site-association (web landing)
    associatedDomains: LINK_HOSTS.map((host) => `applinks:${host}`),
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      NSLocationWhenInUseUsageDescription:
        'يستخدم التطبيق موقعك الجغرافي لتحديد مكانك وعرض العقارات والخدمات القريبة منك على الخريطة.',
      CFBundleLocalizations: ['ar', 'en'],
      CFBundleDevelopmentRegion: 'ar',
    },
  },
  android: {
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: IS_BETA
        ? './src/assets/images/android-icon-foreground-beta.png'
        : './src/assets/images/android-icon-foreground.png',
      backgroundImage: IS_BETA
        ? './src/assets/images/android-icon-background-beta.png'
        : './src/assets/images/android-icon-background.png',
      monochromeImage: './src/assets/images/android-icon-monochrome.png',
    },
    edgeToEdgeEnabled: true,
    predictiveBackGestureEnabled: false,
    package: IS_BETA
      ? 'com.constyoussef.buyootna.login.beta'
      : 'com.constyoussef.buyootna.login',
    // A shared link to the site opens the app (verified by the site's
    // /.well-known/assetlinks.json); src/app/+native-intent.tsx routes it
    intentFilters: [
      {
        action: 'VIEW',
        autoVerify: true,
        data: LINK_HOSTS.flatMap((host) =>
          LINK_PATHS.map((pathPrefix) => ({ scheme: 'https', host, pathPrefix })),
        ),
        category: ['BROWSABLE', 'DEFAULT'],
      },
    ],
    // Firebase config for FCM, which delivers Android push notifications
    // (expo-notifications). Client config only -- the FCM service-account
    // key lives in EAS credentials, never in the repo.
    googleServicesFile: './google-services.json',
  },
  web: {
    output: 'static',
    favicon: './src/assets/images/favicon.png',
  },
  plugins: [
    [
      '@react-native-google-signin/google-signin',
      {
        iosUrlScheme: IS_BETA
          ? betaGoogleIosUrlScheme()
          : PROD_GOOGLE_IOS_URL_SCHEME,
      },
    ],
    [
      '@rnmapbox/maps',
      {
        RNMapboxMapsImpl: 'mapbox',
      },
    ],
    'expo-router',
    [
      'expo-notifications',
      {
        // Android status-bar icon must be a white-on-transparent silhouette
        icon: './src/assets/images/android-icon-monochrome.png',
        color: '#15304D',
        // The chat message tone (pushes name it; Android plays it through
        // the "chat-messages" channel created in usePushRegistration)
        sounds: ['./src/assets/sounds/buyootna_message.wav'],
      },
    ],
    './plugins/withPrebuiltDsyms',
    './plugins/withRtlFlags',
    [
      '@sentry/react-native/expo',
      {
        url: 'https://sentry.io/',
        organization: 'buyootna',
        project: 'buyootna-mobile',
      },
    ],
    [
      'expo-splash-screen',
      {
        // Plain navy, the first frame of the launch animation
        // (src/assets/animations/launch.json). Transparent rather than no
        // image: Android 12+ would otherwise show the app icon.
        image: './src/assets/images/splash-blank.png',
        imageWidth: 200,
        resizeMode: 'contain',
        backgroundColor: '#0B2239',
        dark: {
          backgroundColor: '#0B2239',
        },
      },
    ],
    'expo-font',
    'expo-web-browser',
    '@react-native-community/datetimepicker',
    'expo-secure-store',
    [
      'expo-image-picker',
      {
        photosPermission: 'يحتاج التطبيق للوصول إلى صورك لإضافتها إلى إعلانك',
        cameraPermission:
          CAMERA_PERMISSION,
        microphonePermission:
          MICROPHONE_PERMISSION,
      },
    ],
    [
      'expo-audio',
      {
        microphonePermission:
          MICROPHONE_PERMISSION,
      },
    ],
    'expo-video',
    [
      // The in-app story camera (full-screen 9:16, tap for a photo, hold
      // for a video)
      'expo-camera',
      {
        cameraPermission:
          CAMERA_PERMISSION,
        microphonePermission:
          MICROPHONE_PERMISSION,
        recordAudioAndroid: true,
      },
    ],
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'يستخدم التطبيق موقعك الجغرافي لتحديد مكانك وعرض العقارات والخدمات القريبة منك على الخريطة.',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  runtimeVersion: {
    policy: 'appVersion',
  },
  updates: {
    url: 'https://u.expo.dev/8c909bc9-87c4-4996-bf82-12f7759cc30a',
    // The app already drives its own update check/fetch in src/app/index.tsx
    // (with tight timeouts and visible-only-when-a-real-update-exists UI) --
    // disabling the native module's own automatic check here avoids a
    // second, uncontrolled network round-trip racing it on every cold launch.
    checkAutomatically: 'NEVER',
  },
  extra: {
    router: {},
    eas: {
      projectId: '8c909bc9-87c4-4996-bf82-12f7759cc30a',
    },
  },
};

export default config;
