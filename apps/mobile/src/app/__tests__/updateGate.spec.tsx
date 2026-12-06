import { act, render, screen } from '@testing-library/react-native';
import * as Updates from 'expo-updates';
import { InteractionManager } from 'react-native';

import InitialEntry from '@/app/index';
import { checkLastReload, reloadIntoUpdate } from '@/shared/updates/otaReload';

jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('nativewind', () => ({ verifyInstallation: jest.fn() }));
jest.mock('@/shared/components/launch/LaunchAnimation', () => ({ LAUNCH_NAVY: '#0B2239' }));
jest.mock('@/shared/components/launch/LaunchOverlay', () => ({
  useLaunchOverlay: (select: (s: object) => unknown) => select({ show: jest.fn() }),
}));
jest.mock('@/shared/components/ui/AppLogo', () => () => null);
jest.mock('@/shared/hooks/notifications/usePushRegistration', () => ({ finishLaunch: jest.fn() }));
jest.mock('@/shared/navigation/getIdentityHomeRoute', () => ({
  getIdentityHomeRoute: () => '/(individual)/home',
}));
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (select: (s: object) => unknown) =>
    select({ isLoading: true, activeIdentity: null }),
}));
jest.mock('expo-updates', () => ({
  isEnabled: true,
  checkForUpdateAsync: jest.fn(),
  fetchUpdateAsync: jest.fn(),
  useUpdates: () => ({ downloadProgress: 0.5 }),
}));
let mockAllowed = true;
jest.mock('@/shared/updates/otaReload', () => ({
  autoReloadAllowed: () => mockAllowed,
  checkLastReload: jest.fn(async () => undefined),
  confirmReloadLanded: jest.fn(),
  reloadIntoUpdate: jest.fn(async () => true),
}));

const g = global as unknown as { __DEV__: boolean };
const flush = () => act(() => new Promise((r) => setTimeout(r, 350)));

describe('the launch update gate (the app restarts itself into an update)', () => {
  const dev = g.__DEV__;
  beforeEach(() => {
    g.__DEV__ = false;
    mockAllowed = true;
    jest.clearAllMocks();
    jest
      .spyOn(InteractionManager, 'runAfterInteractions')
      .mockImplementation((task) => {
        (task as () => void)();
        return { cancel: jest.fn() } as never;
      });
    (Updates.checkForUpdateAsync as jest.Mock).mockResolvedValue({ isAvailable: true });
    (Updates.fetchUpdateAsync as jest.Mock).mockResolvedValue({ isNew: true });
  });
  afterAll(() => {
    g.__DEV__ = dev;
  });

  it('downloads a new update, then restarts into it', async () => {
    await render(<InitialEntry />);
    await flush();
    expect(checkLastReload).toHaveBeenCalled();
    expect(reloadIntoUpdate).toHaveBeenCalledWith('launch');
    expect(screen.getByText('جاري تطبيق التحديث…')).toBeTruthy();
  });

  it('nothing new: no restart, launch goes on', async () => {
    (Updates.checkForUpdateAsync as jest.Mock).mockResolvedValue({ isAvailable: false });
    await render(<InitialEntry />);
    await flush();
    expect(reloadIntoUpdate).not.toHaveBeenCalled();
    expect(screen.queryByText(/جاري/)).toBeNull();
  });

  it("can't reload: launch goes on, the update applies next cold start", async () => {
    (reloadIntoUpdate as jest.Mock).mockResolvedValueOnce(false);
    await render(<InitialEntry />);
    await flush();
    expect(reloadIntoUpdate).toHaveBeenCalled();
    expect(screen.queryByText('جاري تطبيق التحديث…')).toBeNull();
  });

  it('auto-reload off on this phone: downloads only, as before', async () => {
    mockAllowed = false;
    await render(<InitialEntry />);
    await flush();
    expect(Updates.fetchUpdateAsync).toHaveBeenCalled();
    expect(reloadIntoUpdate).not.toHaveBeenCalled();
  });
});
