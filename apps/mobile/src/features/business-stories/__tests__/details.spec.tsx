import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import { createRef } from 'react';

import StoryFooter from '@/features/stories/components/StoryFooter';
import type { StoryPropertyLink, ViewerStory } from '@/features/stories/types';

import DetailsRequestSheet from '../details/DetailsRequestSheet';
import { useStoryDetails } from '../details/useStoryDetails';

// Business Stories C2 «اطلب تفاصيل»

jest.mock('@/shared/hooks/config/useFeatureFlag', () => ({ useFeatureFlag: () => true }));
jest.mock('expo-image', () => {
  const { View } = jest.requireActual('react-native');
  return { Image: View };
});
jest.mock('@gorhom/bottom-sheet', () => {
  const { TextInput, View } = require('react-native');
  const React = require('react');
  const BottomSheetModal = React.forwardRef((props: any, _ref: any) => <View>{props.children}</View>);
  BottomSheetModal.displayName = 'BottomSheetModal';
  return {
    __esModule: true,
    BottomSheetModal,
    BottomSheetBackdrop: () => null,
    BottomSheetView: ({ children, testID }: any) => <View testID={testID}>{children}</View>,
    BottomSheetTextInput: (props: any) => <TextInput {...props} />,
  };
});
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (pick: (s: unknown) => unknown) => pick({ activeIdentity: { id: 'me' } }),
}));
jest.mock('@tanstack/react-query', () => ({
  useQuery: () => ({ data: { effectivePhone: '96655502' } }),
}));
const mockRequest = jest.fn();
jest.mock('@/shared/api/storyInterest.service', () => ({
  storyInterestService: { requestDetails: (...a: unknown[]) => mockRequest(...a) },
}));

const card: StoryPropertyLink = {
  id: 'p1',
  type: 'SALE',
  category: 'APARTMENT',
  location: 'حولي',
  coverUrl: null,
  price: 85000,
  areaSize: 120,
  beds: 3,
  baths: 1,
};
const story = (property: StoryPropertyLink | null): ViewerStory => ({
  id: 's1',
  mediaType: 'IMAGE',
  mediaUrl: 'https://s3/x.jpg',
  posterUrl: null,
  urlExpiresAt: '2026-12-08T12:00:00.000Z',
  width: 1080,
  height: 1920,
  durationMs: null,
  caption: null,
  property,
  publishedAt: '2026-12-08T10:00:00.000Z',
  expiresAt: '2026-12-09T10:00:00.000Z',
  viewed: false,
});

describe('StoryFooter «اطلب تفاصيل»', () => {
  it('under the listing card, when offered', async () => {
    const onRequestDetails = jest.fn();
    await render(
      <StoryFooter
        story={story(card)}
        onOpenProperty={jest.fn()}
        onReply={jest.fn()}
        replying={false}
        onRequestDetails={onRequestDetails}
      />,
    );
    await fireEvent.press(screen.getByTestId('story-request-details'));
    expect(onRequestDetails).toHaveBeenCalled();
  });

  it('none without a listing card', async () => {
    await render(
      <StoryFooter
        story={story(null)}
        onOpenProperty={jest.fn()}
        onReply={jest.fn()}
        replying={false}
        onRequestDetails={jest.fn()}
      />,
    );
    expect(screen.queryByTestId('story-request-details')).toBeNull();
  });
});

describe('DetailsRequestSheet', () => {
  const renderSheet = (phone: string | null, onSend = jest.fn()) =>
    render(
      <DetailsRequestSheet
        ref={createRef()}
        name="سارة"
        phone={phone}
        sending={false}
        onSend={onSend}
        onDismiss={jest.fn()}
      />,
    );

  it('name and number read only; at least one topic before sending', async () => {
    const onSend = jest.fn();
    await renderSheet('96655502', onSend);
    expect(screen.getByText('سارة')).toBeTruthy();
    expect(screen.getByText('96655502')).toBeTruthy();
    expect(screen.getByTestId('details-send').props.accessibilityState).toMatchObject({
      disabled: true,
    });
    await fireEvent.press(screen.getByTestId('details-topic-PRICE'));
    await fireEvent.press(screen.getByTestId('details-topic-VIEWING'));
    await fireEvent.changeText(screen.getByTestId('details-note'), '  متى المعاينة؟ ');
    await fireEvent.press(screen.getByTestId('details-send'));
    expect(onSend).toHaveBeenCalledWith({
      topics: ['PRICE', 'VIEWING'],
      note: 'متى المعاينة؟',
      sharePhone: true,
    });
  });

  it('the number stays private when switched off, or when there is none', async () => {
    const onSend = jest.fn();
    await renderSheet('96655502', onSend);
    await fireEvent(screen.getByTestId('details-share-phone'), 'valueChange', false);
    await fireEvent.press(screen.getByTestId('details-topic-OTHER'));
    await fireEvent.press(screen.getByTestId('details-send'));
    expect(onSend).toHaveBeenCalledWith({ topics: ['OTHER'], sharePhone: false });

    const onSend2 = jest.fn();
    await renderSheet(null, onSend2);
    expect(screen.getByText('لا يوجد رقم في حسابك')).toBeTruthy();
    expect(screen.queryByTestId('details-share-phone')).toBeNull();
    await fireEvent.press(screen.getByTestId('details-topic-PRICE'));
    await fireEvent.press(screen.getByTestId('details-send'));
    expect(onSend2).toHaveBeenCalledWith({ topics: ['PRICE'], sharePhone: false });
  });
});

describe('useStoryDetails', () => {
  beforeEach(() => jest.clearAllMocks());

  it('sends, closes the sheet, says so and opens the chat', async () => {
    mockRequest.mockResolvedValue({ conversationId: 'conv-1', sent: true });
    const notify = jest.fn();
    const onSent = jest.fn();
    const { result } = await renderHook(() => useStoryDetails(true, notify));
    expect(result.current.phone).toBe('96655502');
    await act(() => result.current.send('s1', { topics: ['PRICE'], sharePhone: true }, onSent));
    expect(mockRequest).toHaveBeenCalledWith('s1', { topics: ['PRICE'], sharePhone: true });
    expect(onSent).toHaveBeenCalled();
    expect(notify).toHaveBeenCalledWith('تم إرسال طلبك');
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/chat/[id]', params: { id: 'conv-1' } });
  });

  it('a refusal shows the server’s reason and keeps the sheet', async () => {
    mockRequest.mockRejectedValue({ response: { data: { message: 'هذا الحساب غير متاح حالياً' } } });
    const notify = jest.fn();
    const onSent = jest.fn();
    const { result } = await renderHook(() => useStoryDetails(true, notify));
    await act(() => result.current.send('s1', { topics: ['PRICE'], sharePhone: true }, onSent));
    expect(notify).toHaveBeenCalledWith('هذا الحساب غير متاح حالياً');
    expect(onSent).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });
});
