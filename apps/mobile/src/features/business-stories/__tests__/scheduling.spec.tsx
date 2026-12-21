import { fireEvent, render } from '@testing-library/react-native';
import { createRef } from 'react';

import { publishStory } from '@/features/stories/publishStory';
import type { ScheduledStory } from '@/shared/api/storySchedule.service';
import { showAlert } from '@/shared/utils/alert';

import {
  countdown,
  minutesOn,
  partsOf,
  scheduleDays,
  toPublishAt,
  whenLabel,
} from '../scheduling/schedule';
import ScheduledStorySheet from '../scheduling/ScheduledStorySheet';
import ScheduleSheet from '../scheduling/ScheduleSheet';
import StudioScheduledRow from '../scheduling/StudioScheduledRow';

// Business Stories F3 «جدولة»

jest.mock('@gorhom/bottom-sheet', () => {
  const { ScrollView, TextInput, View } = require('react-native');
  const React = require('react');
  const BottomSheetModal = React.forwardRef((props: any, ref: any) => {
    React.useImperativeHandle(ref, () => ({ present: jest.fn(), dismiss: jest.fn() }));
    return <View>{props.children}</View>;
  });
  BottomSheetModal.displayName = 'BottomSheetModal';
  return {
    __esModule: true,
    BottomSheetModal,
    BottomSheetBackdrop: () => null,
    BottomSheetView: ({ children }: { children: React.ReactNode }) => <View>{children}</View>,
    BottomSheetScrollView: ScrollView,
    BottomSheetTextInput: TextInput,
  };
});
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});
jest.mock('expo-image', () => {
  const { View } = jest.requireActual('react-native');
  return { Image: View };
});
const mockRouter = { push: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));

// 23:50 in Kuwait on Sunday 20 December (20:50 UTC)
const NOW = Date.parse('2026-12-20T20:50:00.000Z');

beforeEach(() => jest.clearAllMocks());

describe('schedule times (Kuwait, UTC+3)', () => {
  it('a Kuwait day and minute is sent as UTC, and read back the same', async () => {
    expect(toPublishAt('2026-12-21', 19 * 60 + 30)).toBe('2026-12-21T16:30:00.000Z');
    expect(toPublishAt('2026-12-21', 0)).toBe('2026-12-20T21:00:00.000Z');
    expect(partsOf('2026-12-20T21:00:00.000Z')).toEqual({ date: '2026-12-21', minute: 0 });
  });

  it('at least 5 minutes ahead: 23:50 leaves nothing today, so the list starts tomorrow', async () => {
    expect(minutesOn('2026-12-20', NOW)).toEqual([]);
    const days = scheduleDays(NOW);
    expect(days[0]).toEqual({ date: '2026-12-21', weekday: 1 });
    // To 30 days ahead, the last day only up to the same time
    expect(days[days.length - 1].date).toBe('2027-01-19');
    expect(minutesOn('2027-01-19', NOW).at(-1)).toBe(23 * 60 + 45);
    expect(minutesOn('2027-01-20', NOW)).toEqual([]);
  });

  it('earlier in the day, today keeps its times from 5 minutes on', async () => {
    // 12:02 Kuwait
    const noon = Date.parse('2026-12-20T09:02:00.000Z');
    expect(minutesOn('2026-12-20', noon)[0]).toBe(12 * 60 + 15);
  });

  it('labels: today, tomorrow, else the weekday and date; short countdowns', async () => {
    const noon = Date.parse('2026-12-20T09:00:00.000Z');
    expect(whenLabel('2026-12-20T16:00:00.000Z', noon)).toBe('اليوم 19:00');
    expect(whenLabel('2026-12-21T16:00:00.000Z', noon)).toBe('غداً 19:00');
    expect(whenLabel('2026-12-22T16:00:00.000Z', noon)).toBe('الثلاثاء 22/12 19:00');
    expect(countdown('2026-12-20T09:25:00.000Z', noon)).toBe('بعد 25 د');
    expect(countdown('2026-12-20T12:00:00.000Z', noon)).toBe('بعد 3 س');
    expect(countdown('2026-12-22T09:00:00.000Z', noon)).toBe('بعد 2 يوم');
    expect(countdown('2026-12-20T09:00:30.000Z', noon)).toBe('الآن');
  });
});

describe('ScheduleSheet', () => {
  it('offers only allowed times; the choice is sent as UTC', async () => {
    const onChange = jest.fn();
    const ref = createRef<any>();
    const screen = await render(<ScheduleSheet ref={ref} value={null} onChange={onChange} now={() => NOW} />);
    // Today (no time left) isn't offered
    expect(screen.queryByTestId('schedule-day-2026-12-20')).toBeNull();
    expect(screen.getByText('غداً')).toBeTruthy();
    // Nothing picked yet
    expect(screen.getByTestId('schedule-confirm')).toBeDisabled();
    await fireEvent.press(screen.getByTestId('schedule-hour-19'));
    await fireEvent.press(screen.getByTestId('schedule-minute-30'));
    expect(screen.getByText('جدولة غداً 19:30')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('schedule-confirm'));
    expect(onChange).toHaveBeenCalledWith('2026-12-21T16:30:00.000Z');
  });

  it('opens on the time chosen before; «النشر الآن» takes it off', async () => {
    const onClear = jest.fn();
    const screen = await render(
      <ScheduleSheet
        value="2026-12-22T16:00:00.000Z"
        onChange={jest.fn()}
        onClear={onClear}
        now={() => NOW}
      />,
    );
    expect(screen.getByText('جدولة الثلاثاء 22/12 19:00')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('schedule-clear'));
    expect(onClear).toHaveBeenCalled();
  });
});

const scheduled = (over: Partial<ScheduledStory> = {}): ScheduledStory => ({
  id: 'st1',
  status: 'SCHEDULED',
  publishAt: '2026-12-21T16:30:00.000Z',
  mediaType: 'IMAGE',
  previewUrl: 'https://m',
  previewUrlExpiresAt: null,
  caption: 'عرض الليلة',
  linked: true,
  private: true,
  poll: false,
  questions: false,
  priceDrop: false,
  failure: null,
  ...over,
});

describe('studio «مجدولة»', () => {
  it('each story with when and how long until; a failed one says so', async () => {
    const onOpen = jest.fn();
    const screen = await render(
      <StudioScheduledRow
        now={NOW}
        onOpen={onOpen}
        items={[
          scheduled(),
          scheduled({
            id: 'f1',
            status: 'FAILED',
            previewUrl: null,
            failure: { reason: 'listing', message: 'الإعلان المرتبط بها لم يعد متاحاً' },
          }),
        ]}
      />,
    );
    expect(screen.getByTestId('studio-scheduled-when-st1')).toHaveTextContent('غداً 19:30');
    expect(screen.getByText('بعد 20 س')).toBeTruthy();
    expect(screen.getByText('تعذر النشر')).toBeTruthy();
    expect(screen.queryByTestId('studio-scheduled-when-f1')).toBeNull();
    await fireEvent.press(screen.getByTestId('studio-scheduled-f1'));
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'f1' }));
  });

  it('a waiting one: what it goes out with, change the time, cancel after a confirm', async () => {
    const onCancel = jest.fn();
    const onChangeTime = jest.fn();
    const screen = await render(
      <ScheduledStorySheet
        story={scheduled()}
        busy={false}
        onCancel={onCancel}
        onChangeTime={onChangeTime}
      />,
    );
    expect(screen.getByTestId('scheduled-story-extras')).toHaveTextContent('مرتبطة بإعلان · خاصة');
    await fireEvent.press(screen.getByTestId('scheduled-story-change'));
    expect(onChangeTime).toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('scheduled-story-cancel'));
    expect(onCancel).not.toHaveBeenCalled();
    const buttons = (showAlert as jest.Mock).mock.calls[0][2] as {
      text: string;
      onPress?: () => void;
    }[];
    expect((showAlert as jest.Mock).mock.calls[0][0]).toBe('إلغاء الجدولة؟');
    buttons.find((b) => b.text === 'إلغاء الجدولة')?.onPress?.();
    expect(onCancel).toHaveBeenCalledWith('st1');
  });

  it('a failed one: why, and a new story', async () => {
    const onCancel = jest.fn();
    const screen = await render(
      <ScheduledStorySheet
        story={scheduled({
          status: 'FAILED',
          failure: { reason: 'subscription', message: 'انتهى اشتراك شركتك' },
        })}
        busy={false}
        onCancel={onCancel}
        onChangeTime={jest.fn()}
      />,
    );
    expect(screen.getByTestId('scheduled-story-reason')).toHaveTextContent('انتهى اشتراك شركتك');
    await fireEvent.press(screen.getByTestId('scheduled-story-new'));
    expect(onCancel).toHaveBeenCalledWith('st1');
    expect(mockRouter.push).toHaveBeenCalledWith('/stories/new');
  });
});

describe('publishStory with a time', () => {
  it('uploads as usual, then schedules instead of publishing', async () => {
    const service = {
      createUpload: jest.fn().mockResolvedValue({
        storyId: 's1',
        media: { method: 'PUT', url: 'u', headers: {} },
        uploadUrlExpiresAt: new Date(NOW + 600_000).toISOString(),
        publishBefore: new Date(NOW + 1_800_000).toISOString(),
      }),
      uploadToSlot: jest.fn().mockResolvedValue(200),
      publish: jest.fn(),
      schedule: jest.fn().mockResolvedValue({ id: 's1', status: 'SCHEDULED' }),
    };
    await publishStory(
      service as never,
      { kind: 'IMAGE', uri: 'file://p.jpg', type: 'image/jpeg', sizeBytes: 10 },
      { caption: 'عرض', publishAt: '2026-12-21T16:30:00.000Z' },
      undefined,
      () => NOW,
    );
    expect(service.schedule).toHaveBeenCalledWith('s1', {
      caption: 'عرض',
      publishAt: '2026-12-21T16:30:00.000Z',
    });
    expect(service.publish).not.toHaveBeenCalled();
  });
});
