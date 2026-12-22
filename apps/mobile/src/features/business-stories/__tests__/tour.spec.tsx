import { act, fireEvent, render } from '@testing-library/react-native';
import { Animated } from 'react-native';

import { canAddAt, currentChapter, formatAt, keptChapters } from '@/features/business-stories/tours/tour';
import TourChapterChips from '@/features/business-stories/tours/TourChapterChips';

describe('«جولة فيديو» helpers (B4)', () => {
  it('writes the time as m:ss', () => {
    expect(formatAt(0)).toBe('0:00');
    expect(formatAt(5_400)).toBe('0:05');
    expect(formatAt(60_000)).toBe('1:00');
  });

  it('refuses a 13th stop or one less than a second from another', () => {
    const one = [{ atMs: 5000, label: 'أ' }];
    expect(canAddAt(one, 7000)).toBe('ok');
    expect(canAddAt(one, 5500)).toBe('tooClose');
    const twelve = Array.from({ length: 12 }, (_, i) => ({ atMs: i * 2000, label: String(i) }));
    expect(canAddAt(twelve, 50_000)).toBe('tooMany');
  });

  it('sends times in the kept part of the video, sorted, the ones cut off left out', () => {
    const rooms = [
      { atMs: 25_000, label: 'السطح' },
      { atMs: 12_000, label: ' المطبخ ' },
      { atMs: 2_000, label: 'المدخل' },
    ];
    expect(keptChapters(rooms, { startMs: 10_000, endMs: 20_000 })).toEqual([
      { atMs: 2_000, label: 'المطبخ' },
    ]);
    expect(keptChapters(rooms, null)).toHaveLength(3);
  });

  it('the stop playing is the last one started', () => {
    const rooms = [
      { atMs: 2000, label: 'أ' },
      { atMs: 8000, label: 'ب' },
    ];
    expect(currentChapter(rooms, 0)).toBe(-1);
    expect(currentChapter(rooms, 2000)).toBe(0);
    expect(currentChapter(rooms, 9000)).toBe(1);
  });
});

describe('TourChapterChips (B4)', () => {
  const chapters = [
    { atMs: 0, label: 'المدخل' },
    { atMs: 10_000, label: 'الصالة' },
  ];

  it('a tap jumps to the room', async () => {
    const onSeek = jest.fn();
    const screen = await render(
      <TourChapterChips chapters={chapters} progress={new Animated.Value(0)} durationMs={20_000} onSeek={onSeek} />,
    );
    expect(screen.getByText('0:10')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('story-tour-chip-1'));
    expect(onSeek).toHaveBeenCalledWith(10_000);
    expect(screen.getByTestId('story-tour-chip-1').props.accessibilityState).toEqual({ selected: true });
  });

  it('follows the story clock', async () => {
    const progress = new Animated.Value(0);
    const screen = await render(
      <TourChapterChips chapters={chapters} progress={progress} durationMs={20_000} onSeek={jest.fn()} />,
    );
    expect(screen.getByTestId('story-tour-chip-0').props.accessibilityState).toEqual({ selected: true });
    await act(async () => {
      progress.setValue(0.6);
    });
    expect(screen.getByTestId('story-tour-chip-1').props.accessibilityState).toEqual({ selected: true });
    expect(screen.getByTestId('story-tour-chip-0').props.accessibilityState).toEqual({ selected: false });
  });
});
