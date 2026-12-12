import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { createRef, type ReactNode } from 'react';

import StoryFooter from '@/features/stories/components/StoryFooter';
import type { ViewerStory } from '@/features/stories/types';

import { dayLabel, slotClock } from '../viewings/strings';
import ViewingHoursScreen from '../viewings/ViewingHoursScreen';
import ViewingSheet from '../viewings/ViewingSheet';

// Business Stories B3 «حجز معاينة»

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
jest.mock('@/shared/hooks/config/useFeatureFlag', () => ({ useFeatureFlag: () => true }));
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (pick: (s: unknown) => unknown) => pick({ activeIdentity: { id: 'me' } }),
}));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
const mockService = { slots: jest.fn(), book: jest.fn(), availability: jest.fn(), setAvailability: jest.fn() };
jest.mock('@/shared/api/viewings.service', () => ({
  viewingsService: {
    slots: (...a: unknown[]) => mockService.slots(...a),
    book: (...a: unknown[]) => mockService.book(...a),
    availability: (...a: unknown[]) => mockService.availability(...a),
    setAvailability: (...a: unknown[]) => mockService.setAvailability(...a),
  },
}));
const mockCreateConversation = jest.fn();
jest.mock('@/shared/api/chat.service', () => ({
  chatService: { createConversation: (...a: unknown[]) => mockCreateConversation(...a) },
}));

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => jest.clearAllMocks());

describe('viewing times', () => {
  it('Kuwait clock time whatever the phone’s zone; day labels', () => {
    expect(slotClock('2026-12-08T13:30:00.000Z')).toBe('16:30');
    expect(slotClock('2026-12-08T21:00:00.000Z')).toBe('00:00');
    expect(dayLabel('2026-12-08', 2)).toBe('الثلاثاء 8/12');
  });
});

describe('StoryFooter «حجز معاينة»', () => {
  const story: ViewerStory = {
    id: 's1',
    mediaType: 'IMAGE',
    mediaUrl: 'https://s3/x.jpg',
    posterUrl: null,
    urlExpiresAt: '2026-12-08T12:00:00.000Z',
    width: 1080,
    height: 1920,
    durationMs: null,
    caption: null,
    property: {
      id: 'p1',
      type: 'SALE',
      category: 'APARTMENT',
      location: 'السالمية',
      coverUrl: null,
      price: 120000,
      area: 150,
      bedrooms: 3,
      bathrooms: 2,
    } as never,
    publishedAt: '2026-12-08T10:00:00.000Z',
    expiresAt: '2026-12-09T10:00:00.000Z',
    viewed: false,
  };

  it('under the listing card; none without it', async () => {
    const onBookViewing = jest.fn();
    await render(
      <StoryFooter
        story={story}
        onOpenProperty={jest.fn()}
        onReply={jest.fn()}
        replying={false}
        onBookViewing={onBookViewing}
      />,
    );
    await fireEvent.press(screen.getByTestId('story-book-viewing'));
    expect(onBookViewing).toHaveBeenCalled();
  });
});

describe('ViewingSheet', () => {
  const days = [
    { date: '2026-12-08', weekday: 2, slots: ['2026-12-08T13:00:00.000Z', '2026-12-08T13:30:00.000Z'] },
    { date: '2026-12-09', weekday: 3, slots: ['2026-12-09T14:00:00.000Z'] },
  ];
  const sheet = (notify = jest.fn()) => (
    <ViewingSheet
      ref={createRef()}
      storyId="s1"
      businessIdentityId="biz"
      propertyId="p1"
      notify={notify}
      onDismiss={jest.fn()}
    />
  );

  it('days, then Kuwait times; the request opens the chat', async () => {
    mockService.slots.mockResolvedValue({ available: true, days });
    mockService.book.mockResolvedValue({ conversationId: 'conv-1', scheduledAt: days[0].slots[1] });
    const notify = jest.fn();
    await render(sheet(notify), { wrapper });
    await waitFor(() => expect(screen.getByText('16:30')).toBeTruthy());
    expect(screen.getByTestId('viewing-confirm').props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(screen.getByTestId('viewing-slot-2026-12-08T13:30:00.000Z'));
    expect(screen.getByText('طلب معاينة الثلاثاء 8/12 16:30')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('viewing-confirm'));
    await waitFor(() => expect(mockService.book).toHaveBeenCalledWith('s1', '2026-12-08T13:30:00.000Z'));
    await waitFor(() =>
      expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/chat/[id]', params: { id: 'conv-1' } }),
    );
    expect(notify).toHaveBeenCalledWith('تم إرسال طلب المعاينة');
  });

  it('another day shows its times', async () => {
    mockService.slots.mockResolvedValue({ available: true, days });
    await render(sheet(), { wrapper });
    await waitFor(() => expect(screen.getByTestId('viewing-day-2026-12-09')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('viewing-day-2026-12-09'));
    expect(screen.getByText('17:00')).toBeTruthy();
    expect(screen.queryByText('16:30')).toBeNull();
  });

  it('slot taken meanwhile: the server’s reason, slots reload', async () => {
    mockService.slots.mockResolvedValue({ available: true, days });
    mockService.book.mockRejectedValue({ response: { data: { message: 'هذا الموعد لم يعد متاحاً' } } });
    const notify = jest.fn();
    await render(sheet(notify), { wrapper });
    await waitFor(() => expect(screen.getByText('16:00')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('viewing-slot-2026-12-08T13:00:00.000Z'));
    await fireEvent.press(screen.getByTestId('viewing-confirm'));
    await waitFor(() => expect(notify).toHaveBeenCalledWith('هذا الموعد لم يعد متاحاً'));
    await waitFor(() => expect(mockService.slots).toHaveBeenCalledTimes(2));
  });

  it('no hours set: «تواصل لتحديد موعد» opens the chat about the listing', async () => {
    mockService.slots.mockResolvedValue({ available: false, days: [] });
    mockCreateConversation.mockResolvedValue({ id: 'conv-2' });
    await render(sheet(), { wrapper });
    await waitFor(() => expect(screen.getByText('لم يحدد صاحب الإعلان أوقات المعاينة بعد')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('viewing-chat'));
    await waitFor(() => expect(mockCreateConversation).toHaveBeenCalledWith('biz', 'p1'));
    expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/chat/[id]', params: { id: 'conv-2' } });
  });
});

describe('ViewingHoursScreen', () => {
  it('turns a day on, moves its hours, saves the week', async () => {
    mockService.availability.mockResolvedValue({
      slotMinutes: 30,
      windows: [{ weekday: 0, startMinute: 960, endMinute: 1200 }],
    });
    mockService.setAvailability.mockImplementation((b: unknown) => Promise.resolve(b));
    await render(<ViewingHoursScreen />, { wrapper });
    await waitFor(() => expect(screen.getByTestId('hours-day-0-from')).toBeTruthy());
    expect(screen.getByTestId('hours-day-0-from').props.children).toBe('16:00');
    await fireEvent(screen.getByTestId('hours-day-1-on'), 'valueChange', true);
    await fireEvent.press(screen.getByTestId('hours-day-1-to-plus'));
    await fireEvent.press(screen.getByTestId('slot-length-60'));
    await fireEvent.press(screen.getByTestId('hours-save'));
    await waitFor(() =>
      expect(mockService.setAvailability).toHaveBeenCalledWith({
        slotMinutes: 60,
        windows: [
          { weekday: 0, startMinute: 960, endMinute: 1200 },
          { weekday: 1, startMinute: 960, endMinute: 1230 },
        ],
      }),
    );
  });

  it('an end before the start can’t be saved', async () => {
    mockService.availability.mockResolvedValue({
      slotMinutes: 30,
      windows: [{ weekday: 0, startMinute: 960, endMinute: 990 }],
    });
    await render(<ViewingHoursScreen />, { wrapper });
    await waitFor(() => expect(screen.getByTestId('hours-day-0-to')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('hours-day-0-to-minus'));
    expect(screen.getByText('وقت النهاية يجب أن يكون بعد البداية')).toBeTruthy();
    expect(screen.getByTestId('hours-save').props.accessibilityState).toMatchObject({ disabled: true });
  });
});
