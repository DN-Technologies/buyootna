import { fireEvent, render } from '@testing-library/react-native';

import PendingStoryPreview from '../components/PendingStoryPreview';
import { type PendingStoryPost, useStoryUploadStore } from '../storyUploadStore';

const mockRouter = { back: jest.fn(), replace: jest.fn(), push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-video', () => ({
  useVideoPlayer: jest.fn(() => ({})),
  VideoView: 'VideoView',
}));
jest.mock('@/shared/api/stories.service', () => ({ storiesService: {} }));
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (select: (state: object) => unknown) =>
    select({ activeIdentity: { id: 'co-1' } }),
}));

const post = (over: Partial<PendingStoryPost> = {}): PendingStoryPost => ({
  id: 'p1',
  kind: 'IMAGE',
  previewUri: 'file:///photo.jpg',
  mediaUri: 'file:///photo.jpg',
  caption: 'شقة للبيع في السالمية',
  progress: 0.42,
  status: 'uploading',
  error: null,
  ...over,
});

// Owner: like WhatsApp, a story opens while it posts
describe('PendingStoryPreview', () => {
  beforeEach(() => jest.clearAllMocks());
  afterEach(() => useStoryUploadStore.setState({ post: null }));

  it('shows the photo, its caption and the upload percentage', async () => {
    useStoryUploadStore.setState({ post: post() });
    const screen = await render(<PendingStoryPreview />);
    expect(screen.getByTestId('pending-story-image').props.source).toEqual({
      uri: 'file:///photo.jpg',
    });
    expect(screen.getByTestId('pending-story-caption')).toHaveTextContent(
      'شقة للبيع في السالمية',
    );
    expect(screen.getByTestId('pending-story-status')).toHaveTextContent(
      'جاري النشر… 42%',
    );
    expect(screen.queryByTestId('pending-story-retry')).toBeNull();
  });

  it('plays a video from the phone while it is prepared', async () => {
    useStoryUploadStore.setState({
      post: post({ kind: 'VIDEO', mediaUri: 'file:///clip.mp4', status: 'preparing' }),
    });
    const screen = await render(<PendingStoryPreview />);
    expect(screen.getByTestId('pending-story-video')).toBeTruthy();
    expect(jest.requireMock('expo-video').useVideoPlayer).toHaveBeenCalledWith(
      { uri: 'file:///clip.mp4' },
      expect.any(Function),
    );
    expect(screen.getByTestId('pending-story-status')).toHaveTextContent(
      'جاري التجهيز…',
    );
  });

  it('once posted, becomes the live story in the viewer', async () => {
    useStoryUploadStore.setState({ post: post() });
    await render(<PendingStoryPreview />);
    useStoryUploadStore.setState({ post: null });
    await Promise.resolve();
    expect(mockRouter.replace).toHaveBeenCalledWith({
      pathname: '/stories/[authorId]',
      params: { authorId: 'co-1', source: 'mine' },
    });
  });

  it('a failed post: says why, and retries or deletes it (then closes)', async () => {
    useStoryUploadStore.setState({
      post: post({ status: 'failed', error: 'تعذر رفع الصورة، تحقق من الاتصال وحاول مرة أخرى' }),
    });
    const realRetry = useStoryUploadStore.getState().retry;
    const retry = jest.fn();
    useStoryUploadStore.setState({ retry });
    const screen = await render(<PendingStoryPreview />);
    expect(screen.getByTestId('pending-story-status')).toHaveTextContent('تعذر النشر');
    expect(screen.getByTestId('pending-story-error')).toHaveTextContent(
      'تعذر رفع الصورة، تحقق من الاتصال وحاول مرة أخرى',
    );

    await fireEvent.press(screen.getByTestId('pending-story-retry'));
    expect(retry).toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('pending-story-discard'));
    expect(useStoryUploadStore.getState().post).toBeNull();
    expect(mockRouter.back).toHaveBeenCalled();
    expect(mockRouter.replace).not.toHaveBeenCalled();
    useStoryUploadStore.setState({ retry: realRetry });
  });

  // Owner: «إلغاء النشر» while it uploads; nothing gets posted, it closes
  it('cancels the post while it uploads, then closes', async () => {
    useStoryUploadStore.setState({ post: post() });
    const screen = await render(<PendingStoryPreview />);
    expect(screen.queryByTestId('pending-story-retry')).toBeNull();
    await fireEvent.press(screen.getByTestId('pending-story-cancel'));
    expect(useStoryUploadStore.getState().post).toBeNull();
    expect(mockRouter.back).toHaveBeenCalled();
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it('offers no «إلغاء النشر» once the post failed', async () => {
    useStoryUploadStore.setState({ post: post({ status: 'failed' }) });
    const screen = await render(<PendingStoryPreview />);
    expect(screen.queryByTestId('pending-story-cancel')).toBeNull();
  });

  it('closes when nothing is being posted', async () => {
    await render(<PendingStoryPreview />);
    expect(mockRouter.back).toHaveBeenCalled();
  });
});
