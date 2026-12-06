import { fireEvent, render } from '@testing-library/react-native';

import { showAlert } from '@/shared/utils/alert';

import { type PendingStoryPost, useStoryUploadStore } from '../storyUploadStore';
import StudioUploadCard from '../studio/StudioUploadCard';

jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/shared/api/stories.service', () => ({ storiesService: {} }));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));

const post = (over: Partial<PendingStoryPost> = {}): PendingStoryPost => ({
  id: 'p1',
  kind: 'VIDEO',
  previewUri: 'file:///poster.jpg',
  progress: 0,
  status: 'uploading',
  error: null,
  ...over,
});

describe('StudioUploadCard', () => {
  beforeEach(() => jest.clearAllMocks());
  afterEach(() => useStoryUploadStore.setState({ post: null }));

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

  it('a failed post offers to try again or delete it', async () => {
    useStoryUploadStore.setState({
      post: post({ status: 'failed', error: 'تعذر رفع الفيديو' }),
    });
    const screen = await render(<StudioUploadCard />);
    expect(screen.getByText('تعذر النشر')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('studio-upload-card'));
    const [title, message, buttons] = (showAlert as jest.Mock).mock.calls[0];
    expect(title).toBe('تعذر نشر القصة');
    expect(message).toBe('تعذر رفع الفيديو');
    expect(buttons.map((b: { text: string }) => b.text)).toEqual([
      'إعادة المحاولة',
      'حذف',
      'إلغاء',
    ]);
  });
});
