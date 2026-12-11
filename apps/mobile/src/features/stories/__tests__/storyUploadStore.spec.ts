import { router } from 'expo-router';

import { publishStory, StoryPrepareError } from '../publishStory';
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

  // Owner: «إلغاء» while it uploads — nothing gets posted
  describe('cancelling while it uploads', () => {
    it('drops it and stops the upload itself; another can start at once', async () => {
      const jobs: { signal: AbortSignal; fail: (e: unknown) => void }[] = [];
      (publishStory as jest.Mock).mockImplementation(
        (_s, _m, _d, _p, _now, signal: AbortSignal) =>
          new Promise((_resolve, fail) => jobs.push({ signal, fail })),
      );
      // Both in the same millisecond (CI): they must still be told apart
      const clock = jest.spyOn(Date, 'now').mockReturnValue(1_800_000_000_000);
      const onPosted = jest.fn();
      useStoryUploadStore.getState().start(photo, {}, onPosted);
      expect(jobs[0].signal.aborted).toBe(false);

      useStoryUploadStore.getState().cancel();
      expect(useStoryUploadStore.getState().post).toBeNull();
      expect(jobs[0].signal.aborted).toBe(true);

      // The old one ending doesn't touch the new one
      expect(useStoryUploadStore.getState().start(photo, {})).toBe(true);
      jobs[0].fail(new Error('x'));
      await flush();
      expect(jobs[1].signal.aborted).toBe(false);
      expect(useStoryUploadStore.getState().post?.status).toBe('uploading');
      expect(onPosted).not.toHaveBeenCalled();
      useStoryUploadStore.getState().discard();
      clock.mockRestore();
    });

    it('a cancelled publish is not shown as failed', async () => {
      const { StoryCancelledError } = jest.requireActual('../publishStory');
      let fail: (e: unknown) => void = () => undefined;
      (publishStory as jest.Mock).mockImplementation(
        () => new Promise((_r, reject) => (fail = reject)),
      );
      useStoryUploadStore.getState().start(photo, {});
      useStoryUploadStore.getState().cancel();
      fail(new StoryCancelledError());
      await flush();
      expect(useStoryUploadStore.getState().post).toBeNull();
    });

    it('does nothing to a failed post (that one has «حذف»)', async () => {
      (publishStory as jest.Mock).mockRejectedValueOnce(new Error('x'));
      useStoryUploadStore.getState().start(photo, {});
      await flush();
      useStoryUploadStore.getState().cancel();
      expect(useStoryUploadStore.getState().post?.status).toBe('failed');
    });
  });

  describe('a video compressed first (app 1.8.0)', () => {
    const video = {
      kind: 'VIDEO' as const,
      uri: 'file://big.mov',
      type: 'video/quicktime' as const,
      sizeBytes: 40,
      durationMs: 30_000,
      poster: { uri: 'file://poster.jpg', sizeBytes: 1 },
    };
    const small = { ...video, uri: 'file://small.mp4', type: 'video/mp4' as const, sizeBytes: 10 };

    it('shows «preparing», then uploads the compressed file', async () => {
      let done: (m: typeof small) => void = () => undefined;
      const prepare = jest.fn(() => new Promise<typeof small>((r) => (done = r)));
      (publishStory as jest.Mock).mockResolvedValue({});
      useStoryUploadStore.getState().start(video, {}, undefined, prepare);
      expect(useStoryUploadStore.getState().post).toEqual(
        expect.objectContaining({ status: 'preparing', previewUri: 'file://poster.jpg' }),
      );
      // One at a time, compressing included
      expect(useStoryUploadStore.getState().start(video, {})).toBe(false);
      expect(publishStory).not.toHaveBeenCalled();
      done(small);
      await flush();
      expect(publishStory).toHaveBeenCalledWith(expect.anything(), small, {}, expect.any(Function), expect.any(Function), expect.any(AbortSignal));
      expect(useStoryUploadStore.getState().post).toBeNull();
    });

    it('a failed compression says why; a retry tries it again', async () => {
      const prepare = jest
        .fn()
        .mockRejectedValueOnce(new StoryPrepareError('تعذر تجهيز الفيديو، اختر فيديو آخر'))
        .mockResolvedValueOnce(small);
      (publishStory as jest.Mock).mockResolvedValue({});
      useStoryUploadStore.getState().start(video, {}, undefined, prepare);
      await flush();
      expect(useStoryUploadStore.getState().post).toEqual(
        expect.objectContaining({ status: 'failed', error: 'تعذر تجهيز الفيديو، اختر فيديو آخر' }),
      );
      expect(publishStory).not.toHaveBeenCalled();
      useStoryUploadStore.getState().retry();
      expect(useStoryUploadStore.getState().post?.status).toBe('preparing');
      await flush();
      expect(prepare).toHaveBeenCalledTimes(2);
      expect(publishStory).toHaveBeenCalledWith(expect.anything(), small, {}, expect.any(Function), expect.any(Function), expect.any(AbortSignal));
    });

    it('a failed upload after compressing: the retry sends the compressed file again', async () => {
      const prepare = jest.fn().mockResolvedValue(small);
      (publishStory as jest.Mock).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({});
      useStoryUploadStore.getState().start(video, {}, undefined, prepare);
      await flush();
      expect(useStoryUploadStore.getState().post?.status).toBe('failed');
      useStoryUploadStore.getState().retry();
      expect(useStoryUploadStore.getState().post?.status).toBe('uploading');
      await flush();
      expect(prepare).toHaveBeenCalledTimes(1);
      expect(publishStory).toHaveBeenLastCalledWith(expect.anything(), small, {}, expect.any(Function), expect.any(Function), expect.any(AbortSignal));
    });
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
