import { createVideoPlayer, type VideoPlayer } from 'expo-video';

import { storyVideoSource } from './storyCache';

/**
 * The next video story, buffering while the current one plays, so it starts
 * at once (it loaded only when it came on screen). One at a time; the story
 * that comes up takes it, anything else releases it.
 */
let preloaded: { id: string; player: VideoPlayer } | null = null;

const release = () => {
  try {
    preloaded?.player.release();
  } catch {
    // Already released
  }
  preloaded = null;
};

export function preloadStoryVideo(id: string, url: string): void {
  if (preloaded?.id === id) return;
  release();
  try {
    const player = createVideoPlayer(storyVideoSource(url));
    player.loop = false;
    player.muted = true;
    preloaded = { id, player };
  } catch {
    preloaded = null;
  }
}

/** The preloaded player for this story, handed over once (or null). */
export function takePreloadedStoryVideo(id: string): VideoPlayer | null {
  if (preloaded?.id !== id) return null;
  const { player } = preloaded;
  preloaded = null;
  player.muted = false;
  return player;
}

export function releasePreloadedStoryVideo(): void {
  release();
}
