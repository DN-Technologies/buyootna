import { formatPresence } from '../activity';

// formatTimeAgo in another language: «نشط الآن» must not hang on its words
jest.mock('@/shared/utils/helpers/time', () => ({
  formatTimeAgo: (iso: string) =>
    Date.now() - new Date(iso).getTime() < 60_000 ? 'now' : '3 hours ago',
}));

describe('formatPresence, whatever formatTimeAgo says', () => {
  it('reads نشط الآن for under a minute ago', () => {
    const seen = new Date(Date.now() - 20_000).toISOString();
    expect(formatPresence({ isOnline: false, lastSeenAt: seen })).toEqual({
      label: 'نشط الآن',
      isOnline: false,
    });
  });

  it('adds how long ago otherwise', () => {
    const seen = new Date(Date.now() - 3 * 3600_000).toISOString();
    expect(formatPresence({ isOnline: false, lastSeenAt: seen })?.label).toBe(
      'نشط 3 hours ago',
    );
  });
});
