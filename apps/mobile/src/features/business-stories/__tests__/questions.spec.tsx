import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';
import { createRef, type ReactNode } from 'react';

import StoryFooter from '@/features/stories/components/StoryFooter';
import type { ViewerStory } from '@/features/stories/types';
import type { InboxQuestion } from '@/shared/api/storyQuestions.service';

import AnswerSheet from '../questions/AnswerSheet';
import AskSheet from '../questions/AskSheet';
import { useStoryQuestions } from '../questions/useStoryQuestions';

// Business Stories C3 «الأسئلة»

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
jest.mock('@/shared/hooks/config/useFeatureFlag', () => ({ useFeatureFlag: () => true }));
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (pick: (s: unknown) => unknown) => pick({ activeIdentity: { id: 'me' } }),
}));
const mockService = { forStories: jest.fn(), ask: jest.fn() };
jest.mock('@/shared/api/storyQuestions.service', () => ({
  storyQuestionsService: {
    forStories: (...a: unknown[]) => mockService.forStories(...a),
    ask: (...a: unknown[]) => mockService.ask(...a),
  },
}));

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
  property: null,
  publishedAt: '2026-12-08T10:00:00.000Z',
  expiresAt: '2026-12-09T10:00:00.000Z',
  viewed: false,
};

const footer = (questions: Parameters<typeof StoryFooter>[0]['questions']) => (
  <StoryFooter
    story={story}
    onOpenProperty={jest.fn()}
    onReply={jest.fn()}
    replying={false}
    questions={questions}
  />
);

describe('StoryFooter «الأسئلة»', () => {
  it('«اسأل» and «أسئلة وأجوبة · n» on someone else’s story', async () => {
    const onAsk = jest.fn();
    const onPublic = jest.fn();
    await render(footer({ onAsk, publicCount: 2, onPublic }));
    await fireEvent.press(screen.getByTestId('story-ask'));
    expect(onAsk).toHaveBeenCalled();
    expect(screen.getByText('أسئلة وأجوبة · 2')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('story-public-answers'));
    expect(onPublic).toHaveBeenCalled();
    expect(screen.queryByTestId('story-questions-inbox')).toBeNull();
  });

  it('closed with no public answers: nothing', async () => {
    await render(footer({ publicCount: 0, onPublic: jest.fn() }));
    expect(screen.queryByTestId('story-ask')).toBeNull();
    expect(screen.queryByTestId('story-public-answers')).toBeNull();
  });

  it('the author’s own story: the waiting count opens the inbox', async () => {
    const onPress = jest.fn();
    await render(footer({ publicCount: 0, onPublic: jest.fn(), inbox: { pending: 3, onPress } }));
    await fireEvent.press(screen.getByText('الأسئلة · 3'));
    expect(onPress).toHaveBeenCalled();
  });
});

describe('AskSheet', () => {
  it('sends the trimmed question once written', async () => {
    const onSend = jest.fn();
    await render(<AskSheet ref={createRef()} sending={false} onSend={onSend} onDismiss={jest.fn()} />);
    expect(screen.getByTestId('ask-send').props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.changeText(screen.getByTestId('ask-body'), '  كم السعر؟ ');
    await fireEvent.press(screen.getByTestId('ask-send'));
    expect(onSend).toHaveBeenCalledWith('كم السعر؟', expect.any(Function));
  });
});

const question = (over: Partial<InboxQuestion> = {}): InboxQuestion => ({
  id: 'q1',
  body: 'كم السعر؟',
  state: 'PENDING',
  answer: null,
  answeredAt: null,
  createdAt: '2026-12-08T10:00:00.000Z',
  asker: { identityId: 'c', name: 'سارة', avatarUrl: null },
  story: { id: 's1', caption: null, live: true },
  canAnswer: true,
  canAnswerPublicly: true,
  ...over,
});

describe('AnswerSheet', () => {
  it('in the chat by default; publicly when chosen', async () => {
    const onAnswer = jest.fn();
    await render(
      <AnswerSheet
        ref={createRef()}
        question={question()}
        busy={false}
        onAnswer={onAnswer}
        onHide={jest.fn()}
        onDismiss={jest.fn()}
      />,
    );
    expect(screen.getByText('سارة')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('answer-body'), '120 ألف');
    await fireEvent.press(screen.getByTestId('answer-send'));
    expect(onAnswer).toHaveBeenLastCalledWith('PRIVATE', '120 ألف', expect.any(Function));
    await fireEvent.press(screen.getByTestId('answer-public'));
    await fireEvent.press(screen.getByTestId('answer-send'));
    expect(onAnswer).toHaveBeenLastCalledWith('PUBLIC', '120 ألف', expect.any(Function));
  });

  it('story ended: publicly can’t be chosen', async () => {
    await render(
      <AnswerSheet
        ref={createRef()}
        question={question({ canAnswerPublicly: false, story: { id: 's1', caption: null, live: false } })}
        busy={false}
        onAnswer={jest.fn()}
        onHide={jest.fn()}
        onDismiss={jest.fn()}
      />,
    );
    expect(screen.getByTestId('answer-public').props.accessibilityState).toMatchObject({
      disabled: true,
    });
    expect(screen.getByText('انتهت القصة: الرد في المحادثة فقط')).toBeTruthy();
  });

  it('past the 7 days: no answering, hide still there', async () => {
    const onHide = jest.fn();
    await render(
      <AnswerSheet
        ref={createRef()}
        question={question({ canAnswer: false, canAnswerPublicly: false })}
        busy={false}
        onAnswer={jest.fn()}
        onHide={onHide}
        onDismiss={jest.fn()}
      />,
    );
    expect(screen.queryByTestId('answer-body')).toBeNull();
    expect(screen.getByTestId('answer-too-late')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('answer-hide'));
    expect(onHide).toHaveBeenCalled();
  });
});

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('useStoryQuestions', () => {
  beforeEach(() => jest.clearAllMocks());

  it('loads each story’s state; asking says it was sent', async () => {
    mockService.forStories.mockResolvedValue([
      { storyId: 's1', enabled: true, mine: false, publicCount: 1, pendingCount: null },
    ]);
    mockService.ask.mockResolvedValue(undefined);
    const notify = jest.fn();
    const onSent = jest.fn();
    const { result } = await renderHook(() => useStoryQuestions(['s1'], true, notify), { wrapper });
    await waitFor(() => expect(result.current.stateOf('s1')?.enabled).toBe(true));
    await act(async () => result.current.ask('s1', 'كم السعر؟', onSent));
    await waitFor(() => expect(notify).toHaveBeenCalledWith('تم إرسال سؤالك'));
    expect(mockService.ask).toHaveBeenCalledWith('s1', 'كم السعر؟');
    expect(onSent).toHaveBeenCalled();
  });

  it.each([
    [429, 'أرسلت أسئلة كثيرة على هذه القصة، حاول بعد قليل'],
    [409, 'الأسئلة مغلقة على هذه القصة'],
    [500, 'تعذر إرسال سؤالك، حاول مرة أخرى'],
  ])('a refusal (%p) says why', async (status, message) => {
    mockService.forStories.mockResolvedValue([]);
    mockService.ask.mockRejectedValue({ response: { status } });
    const notify = jest.fn();
    const { result } = await renderHook(() => useStoryQuestions(['s1'], true, notify), { wrapper });
    await act(async () => result.current.ask('s1', 'س', jest.fn()));
    await waitFor(() => expect(notify).toHaveBeenCalledWith(message));
  });

  it('asks nothing while off', async () => {
    await renderHook(() => useStoryQuestions(['s1'], false, jest.fn()), { wrapper });
    expect(mockService.forStories).not.toHaveBeenCalled();
  });
});
