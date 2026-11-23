import { router } from 'expo-router';

import { publishStory } from '../publishStory';
import { useStoryUploadStore } from '../storyUploadStore';

jest.mock('../publishStory', () => ({
  ...jest.requireActual('../publishStory'),
  publishStory: jest.fn(),
}));
jest.mock('@/shared/api/stories.service', () => ({ storiesService: {} }));
const mockSubscription = jest.fn(() => false);
jest.mock('@/features/company/utils/subscriptionRequired', () => ({
  handleSubscriptionRequired: (...args: unknown[]) => mockSubscription(...(args as [])),
}));

const photo = { kind: 'IMAGE' as const, uri: 'file://p.jpg', type: 'image/jpeg' as const, sizeBytes: 1 };
const flush = () => new Promise((r) => setTimeout(r, 0));

// WhatsApp style: the composer closes at once and the author's ring shows it
describe('storyUploadStore', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useStoryUploadStore.getState().discard();
  });

  it('posts in the background with its progress, then refreshes the stories', async () => {
    let report: (f: number) => void = () => undefined;
    let finish: () => void = () => undefined;
    (publishStory as jest.Mock).mockImplementation(
      (_s, _m, _d, onProgress: (f: number) => void) =>
        new Promise<void>((resolve) => {
          report = onProgress;
          finish = resolve;
        }),
    );
    const onPosted = jest.fn();
    expect(useStoryUploadStore.getState().start(photo, { caption: 'x' }, onPosted)).toBe(true);
    expect(useStoryUploadStore.getState().post).toEqual(
      expect.objectContaining({ status: 'uploading', previewUri: 'file://p.jpg', progress: 0 }),
    );
    // One at a time
    expect(useStoryUploadStore.getState().start(photo, {})).toBe(false);

    report(0.5);
    expect(useStoryUploadStore.getState().post?.progress).toBe(0.5);
    finish();
    await flush();
    expect(useStoryUploadStore.getState().post).toBeNull();
    expect(onPosted).toHaveBeenCalled();
  });

  it('a failed post waits with why; «إعادة المحاولة» sends it again, «حذف» drops it', async () => {
    (publishStory as jest.Mock).mockRejectedValueOnce({ response: { data: { code: 'STORY_LIMIT' } } });
    useStoryUploadStore.getState().start(photo, {});
    await flush();
    expect(useStoryUploadStore.getState().post).toEqual(
      expect.objectContaining({ status: 'failed', error: 'وصلت للحد الأقصى من القصص، حاول لاحقاً' }),
    );

    (publishStory as jest.Mock).mockResolvedValueOnce({});
    useStoryUploadStore.getState().retry();
    expect(publishStory).toHaveBeenCalledTimes(2);
    await flush();
    expect(useStoryUploadStore.getState().post).toBeNull();

    (publishStory as jest.Mock).mockRejectedValueOnce(new Error('x'));
    useStoryUploadStore.getState().start(photo, {});
    await flush();
    useStoryUploadStore.getState().discard();
    expect(useStoryUploadStore.getState().post).toBeNull();
  });

  it('no subscription: the plans prompt, and nothing left on the ring', async () => {
    mockSubscription.mockReturnValueOnce(true);
    (publishStory as jest.Mock).mockRejectedValueOnce({ response: { data: { code: 'SUBSCRIPTION_REQUIRED' } } });
    useStoryUploadStore.getState().start(photo, {});
    await flush();
    expect(mockSubscription).toHaveBeenCalledWith(expect.anything(), router);
    expect(useStoryUploadStore.getState().post).toBeNull();
  });
});
