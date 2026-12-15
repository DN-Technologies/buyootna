import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect } from 'react';

import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';
import { useAuthStore } from '@/shared/store/useAuthStore';

import {
  newestPublishedAt,
  type StoriesIndicator,
  storiesIndicatorState,
} from '../storiesIndicator';
import { useStoriesOpenedStore } from '../storiesOpenedStore';
import { useActiveIdentityId, useStoriesFeed } from './useStoriesQueries';

export const STORIES_INDICATOR_FLAG = 'stories-new-indicator';

/**
 * «القصص»'s icon state on the individual home. `open`: «القصص» is showing,
 * which counts as a visit (stories already in the list stop being «new»).
 * The feed lists unseen first, so its first page decides; a story watched
 * anywhere updates the cached feed, so the icon quiets down at once.
 */
export function useStoriesIndicator(open: boolean): StoriesIndicator {
  const enabled = useFeatureFlag(STORIES_INDICATOR_FLAG);
  const token = useAuthStore((s) => s.token);
  const identityId = useActiveIdentityId();
  const feed = useStoriesFeed();
  const { refetch } = feed;
  const authors = feed.data?.pages[0]?.authors;
  const { loaded, load, markOpened } = useStoriesOpenedStore();
  const lastOpenedAt = useStoriesOpenedStore((s) =>
    identityId ? (s.openedAt[identityId] ?? null) : null,
  );

  useEffect(() => {
    void load();
  }, [load]);

  // Back on the home: anything new since?
  useFocusEffect(
    useCallback(() => {
      if (enabled && token) void refetch();
    }, [enabled, token, refetch]),
  );

  // Opened, or new stories arrived while open
  useEffect(() => {
    if (!open || !identityId || !authors) return;
    const newest = newestPublishedAt(authors);
    if (newest) markOpened(identityId, newest);
  }, [open, identityId, authors, markOpened]);

  if (!enabled || !token || !identityId || !loaded || !authors) return 'none';
  return storiesIndicatorState(authors, lastOpenedAt);
}
