import { router } from 'expo-router';

import { useAuthStore } from '@/shared/store/useAuthStore';

import { setNewAdLauncher, startNewAd } from '../newAdLauncher';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

// Owner: every «إضافة إعلان» asks for the package first, as the tab bar's «+»
describe('startNewAd', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setNewAdLauncher(null);
  });
  afterEach(() => useAuthStore.setState({ token: null }));

  it('runs the package step the tabs registered', () => {
    const launch = jest.fn();
    setNewAdLauncher(launch);
    useAuthStore.setState({ token: 't' });

    startNewAd();

    expect(launch).toHaveBeenCalledTimes(1);
    expect(router.push).not.toHaveBeenCalled();
  });

  it('a guest goes to the form (which sends them to sign up)', () => {
    setNewAdLauncher(jest.fn());
    useAuthStore.setState({ token: null });
    startNewAd();
    expect(router.push).toHaveBeenCalledWith('/add-listing');
  });

  it('without the tabs mounted, opens the form', () => {
    useAuthStore.setState({ token: 't' });
    startNewAd();
    expect(router.push).toHaveBeenCalledWith('/add-listing');
  });
});
