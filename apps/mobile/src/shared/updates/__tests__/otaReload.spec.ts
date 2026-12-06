import * as Sentry from '@sentry/react-native';
import * as Updates from 'expo-updates';

import {
  autoReloadAllowed,
  checkLastReload,
  confirmReloadLanded,
  reloadIntoUpdate,
  resetOtaReloadForTests,
} from '../otaReload';

const mockStore = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (k: string) => mockStore.get(k) ?? null),
    setItem: jest.fn(async (k: string, v: string) => void mockStore.set(k, v)),
    removeItem: jest.fn(async (k: string) => void mockStore.delete(k)),
  },
}));
jest.mock('expo-updates', () => ({
  isEnabled: true,
  reloadAsync: jest.fn(),
}));
jest.mock('@sentry/react-native', () => ({
  captureMessage: jest.fn(),
  captureException: jest.fn(),
}));
jest.mock('@/shared/components/launch/LaunchAnimation', () => ({
  LAUNCH_NAVY: '#0B2239',
}));

const g = global as unknown as { __DEV__: boolean };
const pending = () => JSON.parse(mockStore.get('ota-reload-pending') ?? 'null');

describe('otaReload (the app restarts itself into an update)', () => {
  const dev = g.__DEV__;
  beforeEach(() => {
    g.__DEV__ = false;
    mockStore.clear();
    jest.clearAllMocks();
    resetOtaReloadForTests();
  });
  afterAll(() => {
    g.__DEV__ = dev;
  });

  it('reloads behind the launch navy, marked as pending', async () => {
    expect(await reloadIntoUpdate('launch')).toBe(true);
    expect(Updates.reloadAsync).toHaveBeenCalledWith({
      reloadScreenOptions: expect.objectContaining({
        backgroundColor: '#0B2239',
        spinner: expect.objectContaining({ enabled: true }),
      }),
    });
    expect(pending()).toMatchObject({ reason: 'launch' });
  });

  it('never in development', async () => {
    g.__DEV__ = true;
    expect(autoReloadAllowed()).toBe(false);
    expect(await reloadIntoUpdate('launch')).toBe(false);
    expect(Updates.reloadAsync).not.toHaveBeenCalled();
  });

  it("a reload that can't run: false, logged, no mark left", async () => {
    (Updates.reloadAsync as jest.Mock).mockRejectedValueOnce(new Error('no runtime'));
    expect(await reloadIntoUpdate('resume')).toBe(false);
    expect(Sentry.captureException).toHaveBeenCalled();
    expect(pending()).toBeNull();
  });

  it("a good reload: its restart keeps the mark until home clears it", async () => {
    await reloadIntoUpdate('launch');
    await checkLastReload(pending().at + 3000);
    expect(autoReloadAllowed()).toBe(true);
    expect(pending()).toMatchObject({ boots: 1 });
    confirmReloadLanded();
    await Promise.resolve();
    expect(pending()).toBeNull();
  });

  // Commit 09e8a363: a reload during launch crashed on open
  it('starting twice without reaching home stops auto-reloading', async () => {
    await reloadIntoUpdate('launch');
    const at = pending().at;
    await checkLastReload(at + 3000);
    await checkLastReload(at + 9000);
    expect(autoReloadAllowed()).toBe(false);
    expect(Sentry.captureMessage).toHaveBeenCalled();
    expect(mockStore.get('ota-reload-disabled')).toBe('1');
  });

  it('a mark found long after (no restart came) stops auto-reloading', async () => {
    await reloadIntoUpdate('launch');
    await checkLastReload(pending().at + 10 * 60 * 1000);
    expect(autoReloadAllowed()).toBe(false);
  });

  it('stays off on later starts', async () => {
    mockStore.set('ota-reload-disabled', '1');
    await checkLastReload();
    expect(autoReloadAllowed()).toBe(false);
    expect(await reloadIntoUpdate('launch')).toBe(false);
  });
});
