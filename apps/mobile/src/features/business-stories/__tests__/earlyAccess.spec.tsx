import { fireEvent, render, screen } from '@testing-library/react-native';

import ComposerChips from '@/features/stories/components/composer/ComposerChips';

import { EARLY_ACCESS_OPTIONS, hoursFrom, hoursLeft } from '../earlyAccess/earlyAccess';
import EarlyAccessBadge from '../earlyAccess/EarlyAccessBadge';
import { EARLY_ACCESS_TEXT } from '../earlyAccess/strings';

// Business Stories B7 «وصول مبكر»

const NOW = Date.parse('2026-12-21T16:00:00.000Z');
const inHours = (h: number) => new Date(NOW + h * 3_600_000).toISOString();

describe('B7: the hours', () => {
  it('the sheet offers none, 24, 48 and 72 hours', () => {
    expect(EARLY_ACCESS_OPTIONS.map((o) => o.label)).toEqual(['لا', '24 ساعة', '48 ساعة', '72 ساعة']);
    expect(hoursFrom('48')).toBe(48);
    expect(hoursFrom('none')).toBeNull();
    expect(hoursFrom('36')).toBeNull();
  });

  it('hours left, rounded up, and nothing once it is time', () => {
    expect(hoursLeft(inHours(47.2), NOW)).toBe(48);
    expect(hoursLeft(inHours(0.1), NOW)).toBe(1);
    expect(hoursLeft(inHours(0), NOW)).toBeNull();
    expect(hoursLeft(undefined, NOW)).toBeNull();
  });

  it('says the hours in Arabic', () => {
    expect(EARLY_ACCESS_TEXT.forEveryoneIn(1)).toBe('للجميع بعد ساعة');
    expect(EARLY_ACCESS_TEXT.forEveryoneIn(2)).toBe('للجميع بعد ساعتين');
    expect(EARLY_ACCESS_TEXT.forEveryoneIn(5)).toBe('للجميع بعد 5 ساعات');
    expect(EARLY_ACCESS_TEXT.forEveryoneIn(47)).toBe('للجميع بعد 47 ساعة');
  });
});

describe('B7: on the story', () => {
  it('a member sees «حصري لك»', async () => {
    await render(<EarlyAccessBadge publicAt={inHours(30)} isMine={false} now={NOW} />);
    expect(screen.getByText('حصري لك')).toBeTruthy();
  });

  it('its author sees when it goes up for everyone', async () => {
    await render(<EarlyAccessBadge publicAt={inHours(30)} isMine now={NOW} />);
    expect(screen.getByText('للجميع بعد 30 ساعة')).toBeTruthy();
  });

  it('nothing on a story without early access, or once it is time', async () => {
    await render(<EarlyAccessBadge isMine={false} now={NOW} />);
    expect(screen.queryByTestId('story-early-access')).toBeNull();
    await render(<EarlyAccessBadge publicAt={inHours(-1)} isMine now={NOW} />);
    expect(screen.queryByTestId('story-early-access')).toBeNull();
  });
});

describe('B7: the composer chip', () => {
  const base = {
    busy: false,
    linkedLabel: null,
    onUnlink: jest.fn(),
    audienceLabel: null,
    pollLabel: null,
    questionsOn: false,
  };

  it('off: «وصول مبكر: لا» opens the hours, no ✕', async () => {
    const onPress = jest.fn();
    await render(
      <ComposerChips
        {...base}
        earlyAccess={{ label: EARLY_ACCESS_TEXT.chipOff, on: false, onPress, onClear: jest.fn() }}
      />,
    );
    await fireEvent.press(screen.getByTestId('composer-early-access-chip'));
    expect(onPress).toHaveBeenCalled();
    expect(screen.queryByTestId('composer-early-access-clear')).toBeNull();
  });

  it('on: its hours, and ✕ takes it off', async () => {
    const onClear = jest.fn();
    await render(
      <ComposerChips
        {...base}
        earlyAccess={{ label: EARLY_ACCESS_TEXT.chipOn(48), on: true, onPress: jest.fn(), onClear }}
      />,
    );
    expect(screen.getByText('وصول مبكر · 48 ساعة')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('composer-early-access-clear'));
    expect(onClear).toHaveBeenCalled();
  });

  it('none offered for a story for everyone', async () => {
    await render(<ComposerChips {...base} earlyAccess={null} />);
    expect(screen.queryByTestId('composer-early-access-chip')).toBeNull();
  });
});
