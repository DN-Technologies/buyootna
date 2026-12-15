import { newestPublishedAt, storiesIndicatorState } from '../storiesIndicator';

const author = (hasUnseen: boolean, latestPublishedAt: string) => ({
  hasUnseen,
  latestPublishedAt,
});

describe('storiesIndicatorState', () => {
  it('is plain with nothing left to watch', () => {
    expect(storiesIndicatorState([], null)).toBe('none');
    expect(
      storiesIndicatorState([author(false, '2026-12-15T10:00:00Z')], null),
    ).toBe('none');
  });

  it('animates for unwatched stories before the first visit', () => {
    expect(
      storiesIndicatorState([author(true, '2026-12-15T10:00:00Z')], null),
    ).toBe('animate');
  });

  it('animates for a story published since the last visit', () => {
    expect(
      storiesIndicatorState(
        [author(true, '2026-12-15T09:00:00Z'), author(true, '2026-12-15T11:00:00Z')],
        '2026-12-15T10:00:00Z',
      ),
    ).toBe('animate');
  });

  it('rests on the ring when the unwatched ones were already shown', () => {
    expect(
      storiesIndicatorState(
        [author(true, '2026-12-15T10:00:00Z'), author(false, '2026-12-15T12:00:00Z')],
        '2026-12-15T10:00:00Z',
      ),
    ).toBe('static');
  });
});

describe('newestPublishedAt', () => {
  it('picks the newest story, whatever the order', () => {
    expect(
      newestPublishedAt([
        author(true, '2026-12-15T09:00:00Z'),
        author(false, '2026-12-15T12:00:00Z'),
        author(true, '2026-12-15T10:00:00Z'),
      ]),
    ).toBe('2026-12-15T12:00:00Z');
    expect(newestPublishedAt([])).toBeNull();
  });
});
