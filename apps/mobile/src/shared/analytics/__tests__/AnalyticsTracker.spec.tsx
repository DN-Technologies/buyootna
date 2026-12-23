import { render } from '@testing-library/react-native';

import * as analytics from '../analytics';
import { AnalyticsTracker, screenOf } from '../AnalyticsTracker';

let mockFlagOn = false;
let mockSegments: string[] = ['(individual)', '(tabs)'];
jest.mock('@/shared/hooks/config/useFeatureFlag', () => ({
  useFeatureFlag: (key: string) => key === 'analytics-events' && mockFlagOn,
}));
jest.mock('expo-router', () => ({ useSegments: () => mockSegments }));
jest.mock('../analytics', () => ({
  track: jest.fn(),
  setAnalyticsEnabled: jest.fn(),
  onAppStateChange: () => false,
}));

const mockTrack = jest.mocked(analytics.track);
const mockSetEnabled = jest.mocked(analytics.setAnalyticsEnabled);

beforeEach(() => {
  mockTrack.mockReset();
  mockSetEnabled.mockReset();
  mockFlagOn = false;
  mockSegments = ['(individual)', '(tabs)'];
});

describe('AnalyticsTracker', () => {
  it('the screen is the route pattern, never an id', () => {
    expect(screenOf(['property', '[id]'])).toBe('/property/[id]');
    expect(screenOf([])).toBe('/');
  });

  it('sends nothing while analytics-events is off', async () => {
    await render(<AnalyticsTracker />);
    expect(mockSetEnabled).toHaveBeenCalledWith(false);
    expect(mockTrack).not.toHaveBeenCalled();
  });

  it('sends app_opened once and a screen_viewed per route', async () => {
    mockFlagOn = true;
    const view = await render(<AnalyticsTracker />);
    expect(mockSetEnabled).toHaveBeenCalledWith(true);
    expect(mockTrack).toHaveBeenCalledWith('app_opened', { coldStart: true });
    expect(mockTrack).toHaveBeenCalledWith('screen_viewed', { screen: '/(individual)/(tabs)' });
    mockSegments = ['property', '[id]'];
    await view.rerender(<AnalyticsTracker />);
    expect(mockTrack).toHaveBeenCalledWith('screen_viewed', { screen: '/property/[id]' });
    expect(mockTrack.mock.calls.filter((c) => c[0] === 'app_opened')).toHaveLength(1);
  });
});
