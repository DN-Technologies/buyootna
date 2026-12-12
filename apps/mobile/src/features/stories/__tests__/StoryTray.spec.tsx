import { fireEvent, render } from '@testing-library/react-native';

import { DEFAULT_AVATARS } from '@/shared/utils/defaultProfileImages';
import { nameInitials } from '@/shared/utils/nameInitials';

import StoryTray from '../components/StoryTray';
import { useStoryUploadStore } from '../storyUploadStore';
import type { FeedAuthor } from '../types';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (effect: () => void) => effect(),
}));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('../storyWarmup', () => ({ warmTray: jest.fn() }));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
jest.mock('../publishStory', () => ({ publishStory: jest.fn(), storyPublishErrorMessage: jest.fn() }));
jest.mock('@/shared/api/stories.service', () => ({ storiesService: {} }));

let mockAuthors: FeedAuthor[] = [];
const mockRefetch = jest.fn();
const mockRefetchMine = jest.fn();
let mockMine: { stories: { id: string }[] } | undefined;
jest.mock('../hooks/useStoriesQueries', () => ({
  useStoriesFeed: () => ({
    authors: mockAuthors,
    refetch: mockRefetch,
    loadMore: jest.fn(),
  }),
  useMyStories: () => ({ data: mockMine, refetch: mockRefetchMine }),
}));

// An individual by default; provider tests switch to a company
let mockIdentity: { id: string; type: string } = { id: 'me', type: 'INDIVIDUAL' };
jest.mock('@/shared/hooks/auth/useIdentity', () => ({
  useIdentity: () => ({
    activeIdentity: mockIdentity,
    isBusiness: mockIdentity.type !== 'INDIVIDUAL',
    displayName: 'شركتي',
    avatarUrl: null,
    isVerified: true,
  }),
}));

const author = (id: string, hasUnseen: boolean): FeedAuthor => ({
  author: {
    identityId: id,
    type: 'OFFICE',
    name: `مكتب ${id}`,
    logoUrl: null,
    isVerified: false,
  },
  followed: false,
  hasUnseen,
  firstUnseenIndex: 0,
  latestPublishedAt: '2026-10-20T10:00:00.000Z',
  stories: [],
});

describe('StoryTray', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIdentity = { id: 'me', type: 'INDIVIDUAL' };
    mockMine = undefined;
  });

  it('is hidden while there are no stories', async () => {
    mockAuthors = [];
    const screen = await render(<StoryTray />);
    expect(screen.queryByTestId('story-tray')).toBeNull();
  });

  it("keeps the feed's order, with gold rings for unseen and grey for seen", async () => {
    mockAuthors = [author('a1', true), author('a2', false)];
    const screen = await render(<StoryTray />);
    expect(screen.getByText('مكتب a1')).toBeTruthy();
    expect(screen.getByTestId('story-ring-a1-unseen')).toBeTruthy();
    expect(screen.getByTestId('story-ring-a2-seen')).toBeTruthy();
    const names = screen.getAllByText(/^مكتب /).map((n) => n.props.children);
    expect(names).toEqual(['مكتب a1', 'مكتب a2']);
  });

  it('a ring opens the viewer at that author, from the feed', async () => {
    mockAuthors = [author('a1', true)];
    const screen = await render(<StoryTray />);
    await fireEvent.press(screen.getByTestId('story-ring-a1'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/stories/[authorId]',
      params: { authorId: 'a1', source: 'feed' },
    });
  });

  it('gets the first rings ready before a tap', async () => {
    const { warmTray } = jest.requireMock<{ warmTray: jest.Mock }>('../storyWarmup');
    mockAuthors = [author('a1', true), author('a2', false)];
    await render(<StoryTray />);
    expect(warmTray).toHaveBeenCalledWith(mockAuthors);
  });

  it('refreshes when the screen comes into focus', async () => {
    mockAuthors = [];
    await render(<StoryTray />);
    expect(mockRefetch).toHaveBeenCalled();
  });

  it("a provider without a logo shows its account's default picture", async () => {
    mockAuthors = [author('a1', true)];
    const screen = await render(<StoryTray />);
    expect(screen.getByTestId('story-ring-a1-default').props.source).toEqual(
      DEFAULT_AVATARS[mockAuthors[0].author.type],
    );
  });

  describe('«قصتك» for companies and offices', () => {
    beforeEach(() => {
      mockIdentity = { id: 'co-1', type: 'COMPANY' };
    });

    it('shows even with an empty feed, so the provider can post', async () => {
      mockAuthors = [];
      const screen = await render(<StoryTray />);
      expect(screen.getByTestId('story-tray')).toBeTruthy();
      expect(screen.getByText('قصتك')).toBeTruthy();
    });

    // App 1.8.0: a video is compressed before its upload
    it('a video being compressed shows «جاري التجهيز…», with no % yet', async () => {
      mockAuthors = [];
      useStoryUploadStore.setState({
        post: {
          id: 'p',
          kind: 'VIDEO',
          previewUri: 'file://poster.jpg',
          mediaUri: 'file://video.mp4',
          caption: null,
          progress: 0,
          status: 'preparing',
          error: null,
        },
      });
      const screen = await render(<StoryTray />);
      expect(screen.getByTestId('story-preparing')).toBeTruthy();
      expect(screen.getByText('جاري التجهيز…')).toBeTruthy();
      expect(screen.queryByTestId('story-posting')).toBeNull();
      useStoryUploadStore.setState({ post: null });
    });

    // WhatsApp style: a story being posted shows on «قصتك»
    // Owner: like WhatsApp, tapping it opens the story while it posts
    it('a story being posted shows its progress, and opens while it posts or failed', async () => {
      mockAuthors = [];
      const post = {
        id: 'p',
        kind: 'IMAGE' as const,
        previewUri: 'file://p.jpg',
        mediaUri: 'file://p.jpg',
        caption: null,
        progress: 0.42,
        status: 'uploading' as const,
        error: null,
      };
      useStoryUploadStore.setState({ post });
      const screen = await render(<StoryTray />);
      expect(screen.getByTestId('story-posting')).toHaveTextContent('42%');
      expect(screen.getByText('جاري النشر…')).toBeTruthy();
      await fireEvent.press(screen.getByTestId('story-ring-mine'));
      expect(mockPush).toHaveBeenLastCalledWith('/stories/pending');

      useStoryUploadStore.setState({ post: { ...post, status: 'failed', error: 'تعذر رفع الصورة' } });
      await screen.rerender(<StoryTray />);
      expect(screen.getByTestId('story-post-failed')).toBeTruthy();
      await fireEvent.press(screen.getByTestId('story-ring-mine'));
      expect(mockPush).toHaveBeenLastCalledWith('/stories/pending');
      useStoryUploadStore.setState({ post: null });
    });

    it('without stories, tapping it opens the composer', async () => {
      mockAuthors = [];
      mockMine = { stories: [] };
      const screen = await render(<StoryTray />);
      expect(screen.getByTestId('story-ring-mine-seen')).toBeTruthy();
      await fireEvent.press(screen.getByTestId('story-ring-mine'));
      expect(mockPush).toHaveBeenCalledWith('/stories/new');
    });

    it('with stories, tapping it opens them; + still posts a new one', async () => {
      mockAuthors = [];
      mockMine = { stories: [{ id: 's1' }] };
      const screen = await render(<StoryTray />);
      expect(screen.getByTestId('story-ring-mine-unseen')).toBeTruthy();
      await fireEvent.press(screen.getByTestId('story-ring-mine'));
      expect(mockPush).toHaveBeenCalledWith({
        pathname: '/stories/[authorId]',
        params: { authorId: 'co-1', source: 'mine' },
      });
      await fireEvent.press(screen.getByTestId('story-add'));
      expect(mockPush).toHaveBeenLastCalledWith('/stories/new');
    });

    it('its own stories refresh on focus too', async () => {
      await render(<StoryTray />);
      expect(mockRefetchMine).toHaveBeenCalled();
    });

    it('individuals get no «قصتك»', async () => {
      mockIdentity = { id: 'me', type: 'INDIVIDUAL' };
      mockAuthors = [author('a1', true)];
      const screen = await render(<StoryTray />);
      expect(screen.queryByText('قصتك')).toBeNull();
      expect(mockRefetchMine).not.toHaveBeenCalled();
    });
  });
});
