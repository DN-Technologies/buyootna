/**
 * app.config.ts builds two apps: Buyootna (production) and, with
 * APP_VARIANT=beta, Buyootna Beta (docs/architecture/environments.md).
 * The production identity must never drift by accident: its resolved
 * config is pinned in a snapshot. Change the snapshot only on purpose.
 */
type Config = import('expo/config').ExpoConfig;

const load = (variant?: string): Config => {
  const saved = process.env.APP_VARIANT;
  if (variant) process.env.APP_VARIANT = variant;
  else delete process.env.APP_VARIANT;
  let config!: Config;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    config = require('../app.config').default as Config;
  });
  if (saved === undefined) delete process.env.APP_VARIANT;
  else process.env.APP_VARIANT = saved;
  return config;
};

describe('app.config', () => {
  it('production (no APP_VARIANT) is exactly the shipped identity', () => {
    expect(load()).toMatchSnapshot();
  });
});

describe('app.config Beta (APP_VARIANT=beta)', () => {
  it('is a separate app: name, bundle IDs, scheme, link domain', () => {
    const beta = load('beta');
    expect(beta.name).toBe('Buyootna Beta');
    expect(beta.ios?.bundleIdentifier).toBe('com.buyootna.app.beta');
    expect(beta.android?.package).toBe('com.constyoussef.buyootna.login.beta');
    expect(beta.scheme).toBe('buyootnabeta');
    expect(beta.ios?.associatedDomains).toEqual(['applinks:dev.buyootna.com']);
    expect(JSON.stringify(beta.android?.intentFilters)).toContain('dev.buyootna.com');
    // Same EAS project and runtime policy: channels keep the two apart
    expect(beta.extra?.eas?.projectId).toBe(load().extra?.eas?.projectId);
  });

  it("takes Google Sign-In's URL scheme from the Beta iOS client", () => {
    const saved = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID = '123-beta.apps.googleusercontent.com';
    const plugin = load('beta').plugins?.find(
      (p) => Array.isArray(p) && p[0] === '@react-native-google-signin/google-signin',
    ) as [string, { iosUrlScheme: string }];
    expect(plugin[1].iosUrlScheme).toBe('com.googleusercontent.apps.123-beta');
    if (saved === undefined) delete process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
    else process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID = saved;
  });
});
