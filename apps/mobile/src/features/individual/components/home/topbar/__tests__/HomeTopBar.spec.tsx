import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

import HomeTopBar from '../HomeTopBar';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@react-navigation/native', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return { useFocusEffect: (effect: () => void) => useEffect(effect, [effect]) };
});
jest.mock('expo-image', () => ({ Image: 'Image' }));
// It reads the stories feed; its own spec covers it
jest.mock('@/features/stories/components/StoriesModeIcon', () => 'StoriesModeIcon');
jest.mock('react-native-gesture-handler', () => {
  const chain: Record<string, unknown> = {};
  for (const m of ['activeOffsetX', 'onEnd']) chain[m] = () => chain;
  return {
    GestureDetector: ({ children }: { children: unknown }) => children,
    Gesture: { Pan: () => chain },
  };
});
jest.mock('@/shared/hooks/auth/useIdentity', () => ({
  useIdentity: () => ({ avatarUrl: null }),
}));
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (select: (s: unknown) => unknown) =>
    select({ token: 't', activeIdentity: { id: 'me' } }),
}));
jest.mock('@/shared/api/pulse.service', () => ({
  pulseService: { getMine: jest.fn().mockResolvedValue([]) },
}));
jest.mock('@/shared/api/notifications.service', () => ({
  notificationsService: {
    getBadge: jest.fn().mockResolvedValue(0),
    getUnreadCount: jest.fn().mockResolvedValue(0),
  },
}));

const renderBar = () =>
  render(
    <HomeTopBar
      mode="home"
      onModeChange={jest.fn()}
      authSheetRef={{ current: null }}
      onSwitchProfile={jest.fn()}
    />,
  );

const measure = (screen: Awaited<ReturnType<typeof renderBar>>, width: number) =>
  act(() => {
    fireEvent(screen.getByTestId('home-bar'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width, height: 44 } },
    });
  });

describe('HomeTopBar', () => {
  const centre = (screen: Awaited<ReturnType<typeof renderBar>>) =>
    screen.getByTestId('home-bar-centre', { includeHiddenElements: true }).props
      .pointerEvents;

  it('on a phone the map steps aside while the pill is open', async () => {
    const screen = await renderBar();
    await measure(screen, 343);
    expect(centre(screen)).toBe('auto');

    await fireEvent.press(screen.getByTestId('avatar-pill-toggle'));
    await waitFor(() => expect(centre(screen)).toBe('none'));

    await fireEvent.press(screen.getByTestId('avatar-pill-toggle'));
    await waitFor(() => expect(centre(screen)).toBe('auto'));
  });

  it('on a tablet, where the open pill fits, the map stays', async () => {
    const screen = await renderBar();
    await measure(screen, 648);
    await fireEvent.press(screen.getByTestId('avatar-pill-toggle'));
    expect(centre(screen)).toBe('auto');
  });

  it('the map button opens the map', async () => {
    const screen = await renderBar();
    await fireEvent.press(screen.getByTestId('home-map-button'));
    expect(mockPush).toHaveBeenCalledWith('/map');
  });
});
