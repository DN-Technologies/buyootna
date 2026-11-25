import { Image } from 'expo-image';

import { rememberStoryFiles, storyImageSource, storyPosterSource } from './storyCache';
import type { StoryAuthorStories, ViewerStory } from './types';

/**
 * Loads a story's photo (or a video's poster) before it is shown, saved on
 * the phone under the same key the viewer reads (`story:<id>`), so it shows
 * at once. `Image.prefetch` couldn't: it keys by link, and the viewer keys by
 * story, so what it fetched was never used.
 * Each story once per app run; a failure may be tried again.
 */
const warmed = new Set<string>();

export function warmStory(
  story: Pick<ViewerStory, 'id' | 'mediaType' | 'mediaUrl' | 'posterUrl' | 'expiresAt'> | undefined,
): void {
  if (!story || warmed.has(story.id)) return;
  const source =
    story.mediaType === 'VIDEO'
      ? story.posterUrl
        ? storyPosterSource(story.id, story.posterUrl)
        : null
      : storyImageSource(story);
  if (!source) return;
  warmed.add(story.id);
  // Removed from the phone when the story expires, like one that was shown
  void rememberStoryFiles(story).catch(() => undefined);
  // Only a head start: never lets a failed load reach the screen
  try {
    Image.loadAsync(source).catch(() => warmed.delete(story.id));
  } catch {
    warmed.delete(story.id);
  }
}

/** How many rings of the tray get their first story ready. */
export const TRAY_WARM_RINGS = 3;

/** The story each author opens at: the first unseen, else the first. */
export const openingStory = (a: StoryAuthorStories | undefined) =>
  a?.stories[Math.min(Math.max(a.firstUnseenIndex, 0), a.stories.length - 1)];

/** The tray's first rings: the story a tap opens is ready before the tap. */
export function warmTray(authors: StoryAuthorStories[]): void {
  for (const a of authors.slice(0, TRAY_WARM_RINGS)) warmStory(openingStory(a));
}

/** For tests. */
export const resetStoryWarmupForTests = () => warmed.clear();
