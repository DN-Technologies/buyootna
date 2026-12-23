import apiClient from '@/shared/api/api';

import {
  __queuedForTests,
  __resetAnalyticsForTests,
  flushAnalytics,
  isAnalyticsEnabled,
  onAppStateChange,
  SESSION_GAP_MS,
  setAnalyticsEnabled,
  track,
  typeCode,
  uuid,
} from '../analytics';

const mockStorage: Record<string, string> = {};
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn((k: string) => Promise.resolve(mockStorage[k] ?? null)),
    setItem: jest.fn((k: string, v: string) => {
      mockStorage[k] = v;
      return Promise.resolve();
    }),
    removeItem: jest.fn((k: string) => {
      delete mockStorage[k];
      return Promise.resolve();
    }),
  },
}));
jest.mock('expo-updates', () => ({ runtimeVersion: '1.9.0' }));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.9.0' } },
}));
jest.mock('@/shared/api/api', () => ({
  __esModule: true,
  default: { post: jest.fn() },
}));

const mockPost = jest.mocked(apiClient.post);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

interface SentBody {
  anonId: string;
  platform: string;
  appVersion?: string;
  events: { eventId: string; name: string; sessionId: string; props: object }[];
}
const sent = (call = 0) => mockPost.mock.calls[call][1] as SentBody;

beforeEach(() => {
  __resetAnalyticsForTests();
  for (const k of Object.keys(mockStorage)) delete mockStorage[k];
  mockPost.mockReset();
  mockPost.mockResolvedValue({ data: { accepted: 1, rejected: [], enabled: true } });
});
afterEach(() => setAnalyticsEnabled(false));

describe('analytics queue', () => {
  it('notification types become the API\'s upper-snake code', () => {
    expect(typeCode('ALERT_MATCH')).toBe('ALERT_MATCH');
    expect(typeCode('chat-message')).toBe('CHAT_MESSAGE');
    expect(typeCode('123')).toBe('PUSH');
    expect(typeCode(undefined)).toBe('PUSH');
    expect(typeCode('x'.repeat(80))).toHaveLength(40);
  });

  it('ids are v4 UUIDs (the API checks them)', () => {
    for (let i = 0; i < 50; i++) expect(uuid()).toMatch(UUID);
  });

  it('keeps and sends nothing while the flag is off', async () => {
    track('app_opened', { coldStart: true });
    expect(__queuedForTests()).toHaveLength(0);
    await flushAnalytics();
    expect(mockPost).not.toHaveBeenCalled();
  });

  it('sends queued events with the install id and build', async () => {
    setAnalyticsEnabled(true);
    track('app_opened', { coldStart: true });
    track('listing_shared', { propertyId: uuid() });
    await flushAnalytics();
    expect(mockPost).toHaveBeenCalledTimes(1);
    expect(mockPost.mock.calls[0][0]).toBe('/analytics/events');
    const body = sent();
    expect(body.anonId).toMatch(UUID);
    expect(body.appVersion).toBe('1.9.0');
    expect(body.events.map((e) => e.name)).toEqual(['app_opened', 'listing_shared']);
    expect(body.events[0].eventId).toMatch(UUID);
    expect(body.events[0].sessionId).toBe(body.events[1].sessionId);
    expect(__queuedForTests()).toHaveLength(0);
    // The install id is kept for the next launch
    expect(mockStorage.analytics_anon_id).toBe(body.anonId);
  });

  it('sends at most 50 a batch', async () => {
    mockPost.mockClear();
    setAnalyticsEnabled(true);
    // 20 starts a send on its own; let it finish before counting
    for (let i = 0; i < 120; i++) track('screen_viewed', { screen: '/a' });
    await flushAnalytics();
    await flushAnalytics();
    const sizes = mockPost.mock.calls.map((c) => (c[1] as SentBody).events.length);
    expect(Math.max(...sizes)).toBeLessThanOrEqual(50);
    expect(sizes.reduce((a, b) => a + b, 0)).toBe(120);
  });

  it('keeps events when offline and sends the same ids later', async () => {
    setAnalyticsEnabled(true);
    track('plans_viewed', { audience: 'company' });
    mockPost.mockRejectedValueOnce(new Error('Network Error'));
    await flushAnalytics();
    expect(__queuedForTests()).toHaveLength(1);
    const id = __queuedForTests()[0].eventId;
    // Kept on the phone too
    expect(mockStorage.analytics_queue_v1).toContain(id);
    await flushAnalytics();
    expect(sent(1).events[0].eventId).toBe(id);
    expect(__queuedForTests()).toHaveLength(0);
  });

  it('drops a batch the server refuses (400) instead of resending it forever', async () => {
    setAnalyticsEnabled(true);
    track('app_opened', { coldStart: true });
    mockPost.mockRejectedValueOnce({ response: { status: 400 } });
    await flushAnalytics();
    expect(__queuedForTests()).toHaveLength(0);
  });

  it('keeps a batch on 429', async () => {
    setAnalyticsEnabled(true);
    track('app_opened', { coldStart: true });
    mockPost.mockRejectedValueOnce({ response: { status: 429 } });
    await flushAnalytics();
    expect(__queuedForTests()).toHaveLength(1);
  });

  it('turns itself off and clears the queue when the server says enabled: false', async () => {
    setAnalyticsEnabled(true);
    track('app_opened', { coldStart: true });
    mockPost.mockResolvedValueOnce({ data: { accepted: 0, rejected: [], enabled: false } });
    await flushAnalytics();
    expect(isAnalyticsEnabled()).toBe(false);
    expect(__queuedForTests()).toHaveLength(0);
    expect(mockStorage.analytics_queue_v1).toBeUndefined();
  });

  it('the flag going off clears what is waiting', () => {
    setAnalyticsEnabled(true);
    track('app_opened', { coldStart: true });
    setAnalyticsEnabled(false);
    expect(__queuedForTests()).toHaveLength(0);
  });

  it('starts a new session after 30 minutes away, not after a short one', () => {
    setAnalyticsEnabled(true);
    const t0 = 1_000_000;
    track('app_opened', { coldStart: true });
    const first = __queuedForTests()[0].sessionId;
    onAppStateChange(false, t0);
    expect(onAppStateChange(true, t0 + 5 * 60_000)).toBe(false);
    track('screen_viewed', { screen: '/a' });
    expect(__queuedForTests().at(-1)?.sessionId).toBe(first);
    onAppStateChange(false, t0 + 6 * 60_000);
    expect(onAppStateChange(true, t0 + 6 * 60_000 + SESSION_GAP_MS + 1)).toBe(true);
    track('screen_viewed', { screen: '/a' });
    expect(__queuedForTests().at(-1)?.sessionId).not.toBe(first);
  });

  it('flushes when the app goes to the background', async () => {
    setAnalyticsEnabled(true);
    track('app_opened', { coldStart: true });
    onAppStateChange(false);
    await flushAnalytics();
    expect(mockPost).toHaveBeenCalled();
  });
});
