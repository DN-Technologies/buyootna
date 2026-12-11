import { fireEvent, render } from '@testing-library/react-native';

import { type PendingStoryPost, useStoryUploadStore } from '../storyUploadStore';
import StudioUploadCard from '../studio/StudioUploadCard';

jest.mock('expo-image', () => ({ Image: 'Image' }));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/shared/api/stories.service', () => ({ storiesService: {} }));

const post = (over: Partial<PendingStoryPost> = {}): PendingStoryPost => ({
  id: 'p1',
  kind: 'VIDEO',
  previewUri: 'file:///poster.jpg',
  mediaUri: 'file:///video.mp4',
  caption: null,
  progress: 0,
  status: 'uploading',
  error: null,
  ...over,
});

describe('StudioUploadCard', () => {
  beforeEach(() => jest.clearAllMocks());
  afterEach(() => useStoryUploadStore.setState({ post: null }));

  it('× cancels the post while it uploads or is prepared', async () => {
    useStoryUploadStore.setState({ post: post({ status: 'preparing' }) });
    const screen = await render(<StudioUploadCard />);
    await fireEvent.press(screen.getByTestId('studio-upload-cancel'));
    expect(useStoryUploadStore.getState().post).toBeNull();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('shows nothing when no story is being posted', async () => {
    const screen = await render(<StudioUploadCard />);
    expect(screen.queryByTestId('studio-upload-card')).toBeNull();
  });

  // Owner: after «نشر» the upload's percentage, WhatsApp style
  it('shows the upload percentage', async () => {
    useStoryUploadStore.setState({ post: post({ progress: 0.42 }) });
    const screen = await render(<StudioUploadCard />);
    expect(screen.getByTestId('studio-upload-progress')).toHaveTextContent('42%');
    expect(screen.getByText('جاري النشر…')).toBeTruthy();
  });

  it('while the video is compressed: «جاري التجهيز…», no percentage yet', async () => {
    useStoryUploadStore.setState({ post: post({ status: 'preparing' }) });
    const screen = await render(<StudioUploadCard />);
    expect(screen.getByText('جاري التجهيز…')).toBeTruthy();
    expect(screen.queryByTestId('studio-upload-progress')).toBeNull();
  });

  // Owner: like WhatsApp, the story opens while it posts
  it('opens the story while it uploads', async () => {
    useStoryUploadStore.setState({ post: post({ progress: 0.3 }) });
    const screen = await render(<StudioUploadCard />);
    await fireEvent.press(screen.getByTestId('studio-upload-card'));
    expect(mockPush).toHaveBeenCalledWith('/stories/pending');
  });

  // Its retry and delete are on the opened story
  it('a failed post shows «تعذر النشر» and opens the story too', async () => {
    useStoryUploadStore.setState({
      post: post({ status: 'failed', error: 'تعذر رفع الفيديو' }),
    });
    const screen = await render(<StudioUploadCard />);
    expect(screen.getByText('تعذر النشر')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('studio-upload-card'));
    expect(mockPush).toHaveBeenCalledWith('/stories/pending');
  });
});
