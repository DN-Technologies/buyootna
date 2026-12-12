import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import StoryFooter from '@/features/stories/components/StoryFooter';
import type { ViewerStory } from '@/features/stories/types';

import { useStoryInterest } from '../interest/useStoryInterest';

// Business Stories C1 «مهتم»

jest.mock('@/shared/hooks/config/useFeatureFlag', () => ({ useFeatureFlag: () => true }));
jest.mock('expo-image', () => {
  const { View } = jest.requireActual('react-native');
  return { Image: View };
});
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (pick: (s: unknown) => unknown) => pick({ activeIdentity: { id: 'me' } }),
}));
const mockService = {
  mine: jest.fn(),
  express: jest.fn(),
  withdraw: jest.fn(),
  interested: jest.fn(),
};
jest.mock('@/shared/api/storyInterest.service', () => ({
  storyInterestService: {
    mine: (...a: unknown[]) => mockService.mine(...a),
    express: (...a: unknown[]) => mockService.express(...a),
    withdraw: (...a: unknown[]) => mockService.withdraw(...a),
    interested: (...a: unknown[]) => mockService.interested(...a),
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

describe('StoryFooter «مهتم»', () => {
  it('a heart next to «إرسال رسالة», gold once tapped', async () => {
    const onToggle = jest.fn();
    await render(
      <StoryFooter
        story={story}
        onOpenProperty={jest.fn()}
        onReply={jest.fn()}
        replying={false}
        interest={{ on: false, onToggle }}
      />,
    );
    expect(screen.getByTestId('story-interest').props.accessibilityState).toMatchObject({
      selected: false,
    });
    expect(screen.getByTestId('story-reply')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('story-interest'));
    expect(onToggle).toHaveBeenCalled();
  });

  it('none without it (flag off, or the author’s own story)', async () => {
    await render(
      <StoryFooter story={story} onOpenProperty={jest.fn()} onReply={jest.fn()} replying={false} />,
    );
    expect(screen.queryByTestId('story-interest')).toBeNull();
  });
});

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('useStoryInterest', () => {
  beforeEach(() => jest.clearAllMocks());

  it('loads which stories are on; a tap shows at once and confirms', async () => {
    mockService.mine.mockResolvedValue(['s2']);
    mockService.express.mockResolvedValue(undefined);
    const notify = jest.fn();
    const { result } = await renderHook(() => useStoryInterest(['s1', 's2'], true, notify), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isInterested('s2')).toBe(true));
    expect(mockService.mine).toHaveBeenCalledWith(['s1', 's2']);

    await act(async () => result.current.toggle('s1', 'شركة النخبة'));
    // Optimistic, but after React Query cancels the running fetch: may land
    // a tick after the tap (flaky on a slow CI runner)
    await waitFor(() => expect(result.current.isInterested('s1')).toBe(true));
    expect(notify).toHaveBeenCalledWith('تم إبلاغ شركة النخبة باهتمامك');
    expect(mockService.express).toHaveBeenCalledWith('s1');

    mockService.withdraw.mockResolvedValue(undefined);
    await act(async () => result.current.toggle('s1', 'x'));
    expect(mockService.withdraw).toHaveBeenCalledWith('s1');
    expect(notify).toHaveBeenLastCalledWith('تم إلغاء الاهتمام');
  });

  it('a refusal goes back, with the reason (429: too many)', async () => {
    mockService.mine.mockResolvedValue([]);
    mockService.express.mockRejectedValue({ response: { status: 429 } });
    const notify = jest.fn();
    const { result } = await renderHook(() => useStoryInterest(['s1'], true, notify), { wrapper });
    await waitFor(() => expect(mockService.mine).toHaveBeenCalled());
    await act(async () => result.current.toggle('s1', 'x'));
    await waitFor(() => expect(notify).toHaveBeenLastCalledWith('حاولت كثيراً، حاول بعد قليل'));
    expect(result.current.isInterested('s1')).toBe(false);
  });

  it('asks nothing while off', async () => {
    await renderHook(() => useStoryInterest(['s1'], false, jest.fn()), { wrapper });
    expect(mockService.mine).not.toHaveBeenCalled();
  });
});
