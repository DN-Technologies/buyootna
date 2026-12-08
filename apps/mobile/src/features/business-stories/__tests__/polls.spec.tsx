import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';
import { createRef, type ReactNode } from 'react';

import type { StoryPoll } from '@/shared/api/storyPolls.service';

import { EMPTY_POLL, percentages, readyPoll } from '../polls/poll';
import PollEditorSheet from '../polls/PollEditorSheet';
import StoryPollSticker from '../polls/StoryPollSticker';
import { useStoryPolls } from '../polls/useStoryPolls';

// Business Stories B2 «استطلاع»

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
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (pick: (s: unknown) => unknown) => pick({ activeIdentity: { id: 'me' } }),
}));
const mockService = { forStories: jest.fn(), vote: jest.fn(), voters: jest.fn() };
jest.mock('@/shared/api/storyPolls.service', () => ({
  storyPollsService: {
    forStories: (...a: unknown[]) => mockService.forStories(...a),
    vote: (...a: unknown[]) => mockService.vote(...a),
    voters: (...a: unknown[]) => mockService.voters(...a),
  },
}));

const poll = (over: Partial<StoryPoll> = {}): StoryPoll => ({
  storyId: 's1',
  question: 'شقة أو فيلا؟',
  options: ['شقة', 'فيلا'],
  showResults: true,
  mine: false,
  myVote: null,
  total: null,
  counts: null,
  ...over,
});

describe('poll helpers', () => {
  it('percentages add up to 100', () => {
    expect(percentages([1, 1, 1])).toEqual([34, 33, 33]);
    expect(percentages([3, 1])).toEqual([75, 25]);
    expect(percentages([0, 0])).toEqual([0, 0]);
  });

  it('a draft is ready once trimmed, 2–4 different answers, none empty', () => {
    expect(readyPoll(EMPTY_POLL)).toBeNull();
    expect(readyPoll({ question: ' سؤال ', options: [' أ', 'ب '], showResults: false })).toEqual({
      question: 'سؤال',
      options: ['أ', 'ب'],
      showResults: false,
    });
    expect(readyPoll({ question: 'س', options: ['أ', ' أ'], showResults: true })).toBeNull();
    expect(readyPoll({ question: 'س', options: ['أ', ''], showResults: true })).toBeNull();
    expect(readyPoll({ question: 'س', options: ['1', '2', '3', '4', '5'], showResults: true })).toBeNull();
  });
});

describe('StoryPollSticker', () => {
  it('before voting: one button per answer, no results', async () => {
    const onVote = jest.fn();
    await render(<StoryPollSticker poll={poll()} onVote={onVote} />);
    expect(screen.getByText('شقة أو فيلا؟')).toBeTruthy();
    expect(screen.queryByTestId('story-poll-bar-0')).toBeNull();
    await fireEvent.press(screen.getByTestId('story-poll-option-1'));
    expect(onVote).toHaveBeenCalledWith(1);
  });

  it('after voting: percentages, its answer marked, no second vote', async () => {
    const onVote = jest.fn();
    await render(
      <StoryPollSticker poll={poll({ myVote: 0, counts: [3, 1], total: 4 })} onVote={onVote} />,
    );
    expect(screen.getByText('75%')).toBeTruthy();
    expect(screen.getByText('25%')).toBeTruthy();
    expect(screen.getByText('✓ شقة')).toBeTruthy();
    expect(screen.getByTestId('story-poll-option-1').props.accessibilityState).toMatchObject({
      disabled: true,
    });
  });

  it('results hidden by the author: only the chosen answer shows', async () => {
    await render(<StoryPollSticker poll={poll({ myVote: 1, showResults: false })} onVote={jest.fn()} />);
    expect(screen.getByText('✓ فيلا')).toBeTruthy();
    expect(screen.queryByText(/%/)).toBeNull();
  });

  it('the author: results and «عرض المصوّتين»', async () => {
    const onVoters = jest.fn();
    await render(
      <StoryPollSticker
        poll={poll({ mine: true, counts: [1, 1], total: 2 })}
        onVote={jest.fn()}
        onVoters={onVoters}
      />,
    );
    expect(screen.getByText('صوتان · عرض المصوّتين')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('story-poll-voters'));
    expect(onVoters).toHaveBeenCalled();
  });
});

describe('PollEditorSheet', () => {
  it('adds a poll once it has a question and two answers; results on by default', async () => {
    const onChange = jest.fn();
    await render(<PollEditorSheet ref={createRef()} value={null} onChange={onChange} />);
    expect(screen.getByTestId('poll-save').props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.changeText(screen.getByTestId('poll-question'), 'شقة أو فيلا؟');
    await fireEvent.changeText(screen.getByTestId('poll-option-0'), 'شقة');
    await fireEvent.changeText(screen.getByTestId('poll-option-1'), 'فيلا');
    await fireEvent.press(screen.getByTestId('poll-save'));
    expect(onChange).toHaveBeenCalledWith({
      question: 'شقة أو فيلا؟',
      options: ['شقة', 'فيلا'],
      showResults: true,
    });
  });

  it('up to four answers, a third can be removed, results can be hidden', async () => {
    const onChange = jest.fn();
    await render(<PollEditorSheet ref={createRef()} value={null} onChange={onChange} />);
    await fireEvent.press(screen.getByTestId('poll-add-option'));
    await fireEvent.press(screen.getByTestId('poll-add-option'));
    expect(screen.getByTestId('poll-option-3')).toBeTruthy();
    expect(screen.queryByTestId('poll-add-option')).toBeNull();
    await fireEvent.press(screen.getByTestId('poll-option-remove-3'));
    await fireEvent.press(screen.getByTestId('poll-option-remove-2'));
    // Two left: they can't be removed
    expect(screen.queryByTestId('poll-option-remove-0')).toBeNull();
    await fireEvent(screen.getByTestId('poll-show-results'), 'valueChange', false);
    await fireEvent.changeText(screen.getByTestId('poll-question'), 'س');
    await fireEvent.changeText(screen.getByTestId('poll-option-0'), 'أ');
    await fireEvent.changeText(screen.getByTestId('poll-option-1'), 'ب');
    await fireEvent.press(screen.getByTestId('poll-save'));
    expect(onChange).toHaveBeenCalledWith({ question: 'س', options: ['أ', 'ب'], showResults: false });
  });

  it('an added poll opens as it was and can be removed', async () => {
    const onChange = jest.fn();
    await render(
      <PollEditorSheet
        ref={createRef()}
        value={{ question: 'س', options: ['أ', 'ب'], showResults: true }}
        onChange={onChange}
      />,
    );
    expect(screen.getByTestId('poll-question').props.value).toBe('س');
    await fireEvent.press(screen.getByTestId('poll-remove'));
    expect(onChange).toHaveBeenCalledWith(null);
  });
});

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('useStoryPolls', () => {
  beforeEach(() => jest.clearAllMocks());

  it('loads the polls; a vote shows at once, then the server’s results', async () => {
    mockService.forStories.mockResolvedValue([poll()]);
    mockService.vote.mockResolvedValue(poll({ myVote: 1, counts: [2, 1], total: 3 }));
    const { result } = await renderHook(() => useStoryPolls(['s1', 's2'], true, jest.fn()), {
      wrapper,
    });
    await waitFor(() => expect(result.current.pollOf('s1')).not.toBeNull());
    expect(mockService.forStories).toHaveBeenCalledWith(['s1', 's2']);
    expect(result.current.pollOf('s2')).toBeNull();

    await act(async () => result.current.vote('s1', 1));
    expect(mockService.vote).toHaveBeenCalledWith('s1', 1);
    await waitFor(() => expect(result.current.pollOf('s1')?.counts).toEqual([2, 1]));
    expect(result.current.pollOf('s1')?.myVote).toBe(1);
  });

  it('results hidden: says the vote counted', async () => {
    mockService.forStories.mockResolvedValue([poll({ showResults: false })]);
    mockService.vote.mockResolvedValueOnce(poll({ showResults: false, myVote: 0 }));
    const notify = jest.fn();
    const { result } = await renderHook(() => useStoryPolls(['s1'], true, notify), { wrapper });
    await waitFor(() => expect(result.current.pollOf('s1')).not.toBeNull());
    await act(async () => result.current.vote('s1', 0));
    await waitFor(() =>
      expect(notify).toHaveBeenCalledWith('تم تسجيل صوتك، النتائج يراها صاحب القصة فقط'),
    );
  });

  it('a failed vote goes back, with a message', async () => {
    mockService.forStories.mockResolvedValue([poll()]);
    mockService.vote.mockRejectedValue(new Error('x'));
    const notify = jest.fn();
    const { result } = await renderHook(() => useStoryPolls(['s1'], true, notify), { wrapper });
    await waitFor(() => expect(result.current.pollOf('s1')).not.toBeNull());
    await act(async () => result.current.vote('s1', 0));
    await waitFor(() => expect(notify).toHaveBeenCalledWith('تعذر تسجيل صوتك، حاول مرة أخرى'));
    expect(result.current.pollOf('s1')?.myVote).toBeNull();
  });

  it('the author and someone who voted can’t vote', async () => {
    mockService.forStories.mockResolvedValue([
      poll({ storyId: 's1', mine: true }),
      poll({ storyId: 's2', myVote: 0 }),
    ]);
    const { result } = await renderHook(() => useStoryPolls(['s1', 's2'], true, jest.fn()), {
      wrapper,
    });
    await waitFor(() => expect(result.current.pollOf('s2')).not.toBeNull());
    await act(async () => {
      result.current.vote('s1', 0);
      result.current.vote('s2', 1);
    });
    expect(mockService.vote).not.toHaveBeenCalled();
  });

  it('asks nothing while off', async () => {
    await renderHook(() => useStoryPolls(['s1'], false, jest.fn()), { wrapper });
    expect(mockService.forStories).not.toHaveBeenCalled();
  });
});
