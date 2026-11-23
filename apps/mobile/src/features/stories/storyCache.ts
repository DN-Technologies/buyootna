import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteAsync } from 'expo-file-system/legacy';
import { Image } from 'expo-image';
import { clearVideoCacheAsync, setVideoCacheSizeAsync, type VideoSource } from 'expo-video';

import type { ViewerStory } from './types';

/**
 * Story files are kept on the phone for the story's 24 hours (owner: speed,
 * WhatsApp style), then removed. A stable cache key per story means a new
 * signed link still finds the saved file. Videos use the player's own cache,
 * capped in size and cleared once a cached story has expired.
 */
const REGISTRY_KEY = 'story-cache-v1';
const VIDEO_CACHE_BYTES = 200 * 1024 * 1024;

type Registry = Record<string, { expiresAt: number; video?: boolean }>;

export const storyImageKey = (id: string) => `story:${id}`;
export const storyPosterKey = (id: string) => `story-poster:${id}`;

/** The photo (or a video's poster) with its stable cache key. */
export const storyImageSource = (story: Pick<ViewerStory, 'id' | 'mediaUrl'>) => ({
  uri: story.mediaUrl,
  cacheKey: storyImageKey(story.id),
});
export const storyPosterSource = (id: string, posterUrl: string) => ({
  uri: posterUrl,
  cacheKey: storyPosterKey(id),
});
/** A video, cached by the player while it lasts. */
export const storyVideoSource = (url: string): VideoSource => ({ uri: url, useCaching: true });

let registry: Registry | null = null;
const load = async (): Promise<Registry> => {
  if (registry) return registry;
  try {
    registry = JSON.parse((await AsyncStorage.getItem(REGISTRY_KEY)) ?? '{}') as Registry;
  } catch {
    registry = {};
  }
  return registry;
};
const save = async () => {
  try {
    await AsyncStorage.setItem(REGISTRY_KEY, JSON.stringify(registry ?? {}));
  } catch {
    // Best effort: the next purge finds it again
  }
};

/** Notes a shown story's files, to remove them when it expires. */
export async function rememberStoryFiles(
  story: Pick<ViewerStory, 'id' | 'expiresAt' | 'mediaType' | 'posterUrl'>,
): Promise<void> {
  const r = await load();
  const expiresAt = Date.parse(story.expiresAt) || Date.now() + 24 * 3600_000;
  if (r[story.id]) return;
  r[story.id] = { expiresAt, ...(story.mediaType === 'VIDEO' ? { video: true } : {}) };
  await save();
}

let videoCacheSized = false;

// Never lets cache upkeep break the viewer (a missing native call, a
// locked file): it's tried again next time
const quietly = async <T>(work: () => Promise<T> | T): Promise<T | null> => {
  try {
    return await work();
  } catch {
    return null;
  }
};

/**
 * Removes what belongs to expired stories: their photos and posters, and —
 * if any was a video — the player's cache (it can't drop one file).
 */
export async function purgeExpiredStoryFiles(now = Date.now()): Promise<void> {
  if (!videoCacheSized) {
    videoCacheSized = true;
    await quietly(() => setVideoCacheSizeAsync(VIDEO_CACHE_BYTES));
  }
  const r = await load();
  const expired = Object.entries(r).filter(([, v]) => v.expiresAt <= now);
  if (!expired.length) return;
  let video = false;
  for (const [id, entry] of expired) {
    video ||= !!entry.video;
    for (const key of [storyImageKey(id), storyPosterKey(id)]) {
      const path = await quietly(() => Image.getCachePathAsync(key));
      if (path) await quietly(() => deleteAsync(path, { idempotent: true }));
    }
    delete r[id];
  }
  if (video) await quietly(() => clearVideoCacheAsync());
  await save();
}

/** For tests: forget the loaded registry. */
export const resetStoryCacheForTests = () => {
  registry = null;
  videoCacheSized = false;
};
