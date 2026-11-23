import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteAsync } from 'expo-file-system/legacy';
import { Image } from 'expo-image';
import { clearVideoCacheAsync } from 'expo-video';

import {
  purgeExpiredStoryFiles,
  rememberStoryFiles,
  resetStoryCacheForTests,
  storyImageSource,
  storyVideoSource,
} from '../storyCache';

jest.mock('@react-native-async-storage/async-storage', () => {
  const store: Record<string, string> = {};
  return {
    getItem: jest.fn((k: string) => Promise.resolve(store[k] ?? null)),
    setItem: jest.fn((k: string, v: string) => {
      store[k] = v;
      return Promise.resolve();
    }),
  };
});
jest.mock('expo-file-system/legacy', () => ({ deleteAsync: jest.fn(() => Promise.resolve()) }));
jest.mock('expo-image', () => ({
  Image: { getCachePathAsync: jest.fn((k: string) => Promise.resolve(`/cache/${k}`)) },
}));
jest.mock('expo-video', () => ({
  clearVideoCacheAsync: jest.fn(() => Promise.resolve()),
  setVideoCacheSizeAsync: jest.fn(() => Promise.resolve()),
}));

const NOW = Date.parse('2026-11-23T12:00:00Z');

// Owner: kept on the phone for the story's 24 hours, then removed
describe('storyCache', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetStoryCacheForTests();
  });

  it('keys a story by its id, so a new signed link finds the saved file', () => {
    expect(storyImageSource({ id: 's1', mediaUrl: 'https://s3/a?sig=1' })).toEqual({
      uri: 'https://s3/a?sig=1',
      cacheKey: 'story:s1',
    });
    expect(storyVideoSource('https://s3/v.mp4')).toEqual({ uri: 'https://s3/v.mp4', useCaching: true });
  });

  it('removes an expired photo, keeps a live one', async () => {
    await rememberStoryFiles({ id: 'old', expiresAt: '2026-11-23T11:00:00Z', mediaType: 'IMAGE', posterUrl: null });
    await rememberStoryFiles({ id: 'live', expiresAt: '2026-11-23T20:00:00Z', mediaType: 'IMAGE', posterUrl: null });
    await purgeExpiredStoryFiles(NOW);
    expect(deleteAsync).toHaveBeenCalledWith('/cache/story:old', { idempotent: true });
    expect(deleteAsync).not.toHaveBeenCalledWith('/cache/story:live', expect.anything());
    expect(clearVideoCacheAsync).not.toHaveBeenCalled();
    expect(AsyncStorage.setItem).toHaveBeenCalled();
  });

  it('an expired video clears the player cache', async () => {
    await rememberStoryFiles({ id: 'v', expiresAt: '2026-11-23T11:00:00Z', mediaType: 'VIDEO', posterUrl: 'p' });
    await purgeExpiredStoryFiles(NOW);
    expect(clearVideoCacheAsync).toHaveBeenCalled();
  });

  it('a failing cache never throws', async () => {
    (Image.getCachePathAsync as jest.Mock).mockRejectedValueOnce(new Error('x'));
    await rememberStoryFiles({ id: 'bad', expiresAt: '2026-11-23T11:00:00Z', mediaType: 'IMAGE', posterUrl: null });
    await expect(purgeExpiredStoryFiles(NOW)).resolves.toBeUndefined();
  });
});
