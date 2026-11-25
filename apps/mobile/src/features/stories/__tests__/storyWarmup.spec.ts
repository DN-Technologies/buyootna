import { Image } from 'expo-image';

import { rememberStoryFiles } from '../storyCache';
import { resetStoryWarmupForTests, TRAY_WARM_RINGS, warmStory, warmTray } from '../storyWarmup';
import type { StoryAuthorStories, ViewerStory } from '../types';

jest.mock('expo-image', () => ({ Image: { loadAsync: jest.fn() } }));
jest.mock('../storyCache', () => ({
  ...jest.requireActual<object>('../storyCache'),
  rememberStoryFiles: jest.fn(() => Promise.resolve()),
}));

const loadAsync = Image.loadAsync as jest.Mock;
const flush = () => new Promise((r) => setImmediate(r));

const photo = (id: string): ViewerStory =>
  ({
    id,
    mediaType: 'IMAGE',
    mediaUrl: `https://s3.test/${id}.jpg`,
    posterUrl: null,
    expiresAt: '2026-11-26T10:00:00.000Z',
  }) as ViewerStory;
const clip = (id: string, poster = true): ViewerStory =>
  ({
    ...photo(id),
    mediaType: 'VIDEO',
    mediaUrl: `https://s3.test/${id}.mp4`,
    posterUrl: poster ? `https://s3.test/${id}-poster.jpg` : null,
  }) as ViewerStory;
const author = (id: string, stories: ViewerStory[], firstUnseenIndex = 0) =>
  ({ author: { identityId: id }, stories, firstUnseenIndex }) as unknown as StoryAuthorStories;

describe('storyWarmup', () => {
  beforeEach(() => {
    resetStoryWarmupForTests();
    jest.clearAllMocks();
    loadAsync.mockResolvedValue({});
  });

  it('loads a photo under the key the viewer reads, and registers it for expiry', () => {
    warmStory(photo('s1'));
    expect(loadAsync).toHaveBeenCalledWith({ uri: 'https://s3.test/s1.jpg', cacheKey: 'story:s1' });
    expect(rememberStoryFiles).toHaveBeenCalledWith(expect.objectContaining({ id: 's1' }));
  });

  it("loads a video's poster, never the video", () => {
    warmStory(clip('v1'));
    expect(loadAsync).toHaveBeenCalledWith({
      uri: 'https://s3.test/v1-poster.jpg',
      cacheKey: 'story-poster:v1',
    });
    loadAsync.mockClear();
    warmStory(clip('v2', false));
    expect(loadAsync).not.toHaveBeenCalled();
  });

  it('each story once; a failed one may be tried again', async () => {
    warmStory(photo('s1'));
    warmStory(photo('s1'));
    expect(loadAsync).toHaveBeenCalledTimes(1);
    loadAsync.mockRejectedValueOnce(new Error('offline'));
    warmStory(photo('s2'));
    await flush();
    warmStory(photo('s2'));
    expect(loadAsync).toHaveBeenCalledTimes(3);
  });

  it('never throws, even if loading cannot start', () => {
    loadAsync.mockImplementationOnce(() => {
      throw new Error('no native module');
    });
    expect(() => warmStory(photo('s1'))).not.toThrow();
  });

  it('the tray readies the story each of its first rings opens at', () => {
    const authors = [
      author('a1', [photo('a1s0'), photo('a1s1')], 1),
      author('a2', [clip('a2v0')]),
      // All seen: opens at the first
      author('a3', [photo('a3s0')], 5),
      author('a4', [photo('a4s0')]),
    ];
    warmTray(authors);
    expect(TRAY_WARM_RINGS).toBe(3);
    expect(loadAsync.mock.calls.map(([s]) => (s as { cacheKey: string }).cacheKey)).toEqual([
      'story:a1s1',
      'story-poster:a2v0',
      'story:a3s0',
    ]);
  });
});
