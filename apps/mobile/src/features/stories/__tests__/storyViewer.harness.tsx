/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Shared set-up for the StoryViewer specs (StoryViewer.*.spec.tsx): the
 * module mocks, the fixtures and the state the mocked hooks read.
 *
 * Import everything the spec needs from here, StoryViewer and the mocked
 * services included, and nothing from those modules directly: jest.mock
 * only covers modules loaded after it, and this file loads them after its
 * mocks.
 */
import { act, fireEvent } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { FeedAuthor, ViewerStory } from '../types';

jest.mock('@gorhom/bottom-sheet');

export const mockRouter = {
  back: jest.fn(),
  push: jest.fn(),
  replace: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('@react-navigation/native', () => ({ useIsFocused: () => true }));

jest.mock('expo-image', () => {
  const mockReact = jest.requireActual<typeof import('react')>('react');
  const Image = Object.assign(
    (props: Record<string, unknown>) => mockReact.createElement('Image', props),
    { loadAsync: jest.fn().mockResolvedValue({}) },
  );
  return { Image };
});

// Swipes are tested in storyNavigation.spec (swipeAction)
jest.mock('react-native-gesture-handler', () => {
  const chain: Record<string, unknown> = {};
  for (const m of ['runOnJS', 'minDistance', 'onEnd']) chain[m] = () => chain;
  return {
    GestureDetector: ({ children }: { children: ReactNode }) => children,
    Gesture: { Pan: () => chain },
  };
});

type MineQuery = {
  data: { stories: (ViewerStory & { viewCount: number })[] } | undefined;
  isLoading: boolean;
  isFetched: boolean;
  refetch: jest.Mock;
};
type Viewer = {
  identityId: string;
  type: 'INDIVIDUAL';
  name: string;
  avatarUrl: null;
  isVerified: boolean;
  viewedAt: string;
};

/** What the mocked hooks and components read; tests set it. */
export const mockState: {
  identityId: string;
  authors: FeedAuthor[];
  mine: MineQuery;
  viewers: Viewer[];
  // The player itself is tested in StoryVideo.spec; here, what the viewer
  // tells it and does with its signals
  video: Record<string, unknown> | null;
} = {
  identityId: 'viewer-1',
  authors: [],
  mine: { data: undefined, isLoading: false, isFetched: false, refetch: jest.fn() },
  viewers: [],
  video: null,
};

jest.mock('../components/StoryVideo', () => {
  const mockReact = jest.requireActual<typeof import('react')>('react');
  return (props: Record<string, unknown>) => {
    mockState.video = props;
    return mockReact.createElement('StoryVideo', { testID: 'story-video', ...props });
  };
});

jest.mock('@/shared/api/stories.service', () => ({
  storiesService: { recordViews: jest.fn(), report: jest.fn(), remove: jest.fn() },
}));
jest.mock('@/shared/api/chat.service', () => ({
  chatService: { createConversation: jest.fn() },
}));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
export const mockBlock = jest.fn();
jest.mock('@/shared/hooks/blocks/useBlocks', () => ({
  BLOCK_CONSEQUENCES: 'لن يتمكن من مراسلتك',
  useBlockFlow: () => ({ block: mockBlock, askToBlock: jest.fn(), askToUnblock: jest.fn() }),
}));
export const { showAlert: mockShowAlert } = jest.requireMock('@/shared/utils/alert');

export const mockRefetch = jest.fn();
export const mockMarkViewed = jest.fn();
// The archive and highlights (studio sources) aren't used by these stories
jest.mock('../hooks/useStoryHighlights', () => {
  const idle = {
    data: undefined,
    stories: [],
    isLoading: false,
    isFetched: true,
    refetch: jest.fn(),
  };
  return {
    useStoryArchive: () => idle,
    useMyHighlights: () => idle,
    useAuthorHighlights: () => idle,
    useHighlightMutations: () => ({ update: { mutate: jest.fn() } }),
  };
});
// The view queue refreshes the lists' rings after sending
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
}));

// Business Stories off: the listing shows as today's «عرض الإعلان» pill
jest.mock('@/shared/hooks/config/useFeatureFlag', () => ({
  useFeatureFlag: () => false,
}));
jest.mock('@/features/business-stories/details/useStoryDetails', () => ({
  useStoryDetails: () => ({ phone: null, sending: false, send: jest.fn() }),
}));
jest.mock('@/features/business-stories/interest/useStoryInterest', () => ({
  useStoryInterest: () => ({ isInterested: () => false, toggle: jest.fn() }),
  useInterestedPeople: () => ({ data: undefined, isLoading: false }),
}));
jest.mock('@/features/business-stories/viewings/useViewings', () => ({
  useStoryViewing: () => ({ slots: { data: undefined, isLoading: false }, book: { isPending: false }, chatInstead: jest.fn() }),
}));
jest.mock('@/features/business-stories/questions/useStoryQuestions', () => ({
  useStoryQuestions: () => ({ stateOf: () => null, ask: jest.fn(), asking: false }),
  usePublicAnswers: () => ({ data: undefined, isLoading: false }),
}));
jest.mock('@/features/business-stories/polls/useStoryPolls', () => ({
  useStoryPolls: () => ({ pollOf: () => null, vote: jest.fn() }),
  usePollVoters: () => ({ data: undefined, isLoading: false }),
}));

jest.mock('../hooks/useStoriesQueries', () => ({
  storiesKeys: { rings: () => ['rings'] },
  useActiveIdentityId: () => mockState.identityId,
  useStoriesFeed: () => ({ authors: mockState.authors, refetch: mockRefetch }),
  useAuthorStories: () => ({
    data: undefined,
    isLoading: false,
    isFetched: true,
    refetch: jest.fn(),
  }),
  useMarkStoryViewed: () => mockMarkViewed,
  useMyStories: () => mockState.mine,
  useStoryViewers: () => ({
    viewers: mockState.viewers,
    total: mockState.viewers.length,
    isLoading: false,
    hasNextPage: false,
    fetchNextPage: jest.fn(),
  }),
}));

jest.mock('@/shared/hooks/auth/useIdentity', () => ({
  useIdentity: () => ({
    activeIdentity: { id: 'co-me', type: 'COMPANY' },
    displayName: 'شركتي',
    avatarUrl: null,
    isVerified: true,
  }),
}));

// Loaded after the mocks above (see the top of this file)
const viewer = require('../components/StoryViewer') as typeof import('../components/StoryViewer');
export const StoryViewer = viewer.default;
export const { STORY_IMAGE_MS, STORY_LINK_MARGIN_MS, STORY_VIEW_AFTER_MS } = viewer;
export const { storiesService } = require('@/shared/api/stories.service') as typeof import('@/shared/api/stories.service');
export const { chatService } = require('@/shared/api/chat.service') as typeof import('@/shared/api/chat.service');

export const story = (id: string, over: Partial<ViewerStory> = {}): ViewerStory => ({
  id,
  mediaType: 'IMAGE',
  mediaUrl: `https://s3.test/${id}.jpg`,
  posterUrl: null,
  // Far ahead unless a test is about expiring links
  urlExpiresAt: '2099-01-01T00:00:00.000Z',
  width: 1080,
  height: 1920,
  durationMs: null,
  caption: `caption ${id}`,
  property: null,
  publishedAt: '2026-10-20T10:00:00.000Z',
  expiresAt: '2026-10-21T10:00:00.000Z',
  viewed: false,
  ...over,
});

export const author = (
  id: string,
  stories: ViewerStory[],
  firstUnseenIndex = 0,
): FeedAuthor => ({
  author: {
    identityId: id,
    type: 'COMPANY',
    name: `شركة ${id}`,
    logoUrl: null,
    isVerified: true,
  },
  followed: false,
  hasUnseen: true,
  firstUnseenIndex,
  latestPublishedAt: '2026-10-20T10:00:00.000Z',
  stories,
});

// expo-image passes the loaded image's size (a 4:3 photo here)
export const loadImage = (
  screen: { getByTestId: (id: string) => unknown },
  size = { width: 1200, height: 900 },
) =>
  act(() => {
    fireEvent(screen.getByTestId('story-image') as never, 'load', {
      source: size,
    });
  });

/**
 * The set-up every StoryViewer spec shares; call it inside its top
 * describe. Two authors in the feed: a1 (one seen story, one unseen) and
 * a2 (one story linked to a listing).
 */
export function setupStoryViewer() {
  beforeEach(() => {
    // Only the clocks are fake: on Node 22 (CI) React's scheduled work runs
    // on setImmediate, and faking it left render() waiting forever
    jest.useFakeTimers({ doNotFake: ['setImmediate', 'queueMicrotask', 'nextTick'] });
    jest.clearAllMocks();
    mockState.identityId = 'viewer-1';
    mockState.authors = [
      author('a1', [story('s1', { viewed: true }), story('s2')], 1),
      author('a2', [story('s3', { property: { id: 'p1', type: 'SALE', category: 'APARTMENT', location: 'حولي', coverUrl: null } })]),
    ];
    (storiesService.recordViews as jest.Mock).mockResolvedValue(undefined);
  });
  afterEach(() => jest.useRealTimers());
}
