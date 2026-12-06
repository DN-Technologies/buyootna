import { act, renderHook } from '@testing-library/react-native';
import * as Updates from 'expo-updates';
import { AppState, TextInput } from 'react-native';

import { reloadIntoUpdate } from '../otaReload';
import { RESUME_AFTER_MS, useOtaResumeReload } from '../useOtaResumeReload';

jest.mock('expo-updates', () => ({
  checkForUpdateAsync: jest.fn(),
  fetchUpdateAsync: jest.fn(),
}));
let mockAllowed = true;
jest.mock('../otaReload', () => ({
  autoReloadAllowed: () => mockAllowed,
  reloadIntoUpdate: jest.fn(async () => true),
}));
let mockRoute = 'office-home';
jest.mock('@/shared/navigation/rootNavigation', () => ({
  getRootNavigationRef: () => ({ getCurrentRoute: () => ({ name: mockRoute }) }),
}));
let mockUploading = false;
jest.mock('@/features/stories/storyUploadStore', () => ({
  storyPostBusy: () => mockUploading,
  useStoryUploadStore: { getState: () => ({ post: null }) },
}));

describe('useOtaResumeReload (back after 10+ minutes: restart into an update)', () => {
  let onChange: (state: string) => void = () => undefined;
  let clock = 0;
  const now = () => clock;

  const leaveAndReturn = async (awayMs: number) => {
    act(() => onChange('background'));
    clock += awayMs;
    Object.defineProperty(AppState, 'currentState', { value: 'active', configurable: true });
    await act(async () => {
      onChange('active');
      await new Promise((r) => setTimeout(r, 0));
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    clock = 1_000_000;
    mockAllowed = true;
    mockRoute = 'office-home';
    mockUploading = false;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_, handler) => {
      onChange = handler as (state: string) => void;
      return { remove: jest.fn() } as never;
    });
    jest.spyOn(TextInput.State, 'currentlyFocusedInput').mockReturnValue(null as never);
    (Updates.checkForUpdateAsync as jest.Mock).mockResolvedValue({ isAvailable: true });
    (Updates.fetchUpdateAsync as jest.Mock).mockResolvedValue({ isNew: true });
    renderHook(() => useOtaResumeReload(now));
  });

  it('restarts into a new update after 10+ minutes away', async () => {
    await leaveAndReturn(RESUME_AFTER_MS);
    expect(Updates.checkForUpdateAsync).toHaveBeenCalled();
    expect(reloadIntoUpdate).toHaveBeenCalledWith('resume');
  });

  it('a short trip away does nothing', async () => {
    await leaveAndReturn(RESUME_AFTER_MS - 1000);
    expect(Updates.checkForUpdateAsync).not.toHaveBeenCalled();
    expect(reloadIntoUpdate).not.toHaveBeenCalled();
  });

  it('no update: no restart', async () => {
    (Updates.checkForUpdateAsync as jest.Mock).mockResolvedValue({ isAvailable: false });
    await leaveAndReturn(RESUME_AFTER_MS);
    expect(reloadIntoUpdate).not.toHaveBeenCalled();
  });

  it('never under a typing user', async () => {
    jest.spyOn(TextInput.State, 'currentlyFocusedInput').mockReturnValue({} as never);
    await leaveAndReturn(RESUME_AFTER_MS);
    expect(reloadIntoUpdate).not.toHaveBeenCalled();
  });

  it('never during a payment', async () => {
    mockRoute = 'checkout';
    await leaveAndReturn(RESUME_AFTER_MS);
    expect(reloadIntoUpdate).not.toHaveBeenCalled();
  });

  it('never during a story upload', async () => {
    mockUploading = true;
    await leaveAndReturn(RESUME_AFTER_MS);
    expect(reloadIntoUpdate).not.toHaveBeenCalled();
  });

  it('a slow download: the user has settled in, so it waits for next time', async () => {
    (Updates.fetchUpdateAsync as jest.Mock).mockImplementation(async () => {
      clock += 9000;
      return { isNew: true };
    });
    await leaveAndReturn(RESUME_AFTER_MS);
    expect(reloadIntoUpdate).not.toHaveBeenCalled();
  });

  it('not on a phone where auto-reload is off', async () => {
    mockAllowed = false;
    await leaveAndReturn(RESUME_AFTER_MS);
    expect(Updates.checkForUpdateAsync).not.toHaveBeenCalled();
  });
});
