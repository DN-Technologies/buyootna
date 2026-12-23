import { useSegments } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';

import { onAppStateChange, setAnalyticsEnabled, track } from './analytics';

export const ANALYTICS_FLAG = 'analytics-events';

/** The route pattern, e.g. /(tabs)/properties/[id]: never an id or text. */
export function screenOf(segments: readonly string[]): string {
  return `/${segments.join('/')}`;
}

/**
 * Mounted once at the root, inside the query provider: follows the
 * analytics-events flag, and sends app_opened (start, and back after 30
 * minutes) and screen_viewed (each route change). Renders nothing.
 */
export function AnalyticsTracker() {
  const on = useFeatureFlag(ANALYTICS_FLAG);
  const segments = useSegments();
  const screen = screenOf(segments);
  const opened = useRef(false);

  useEffect(() => {
    setAnalyticsEnabled(on);
    if (on && !opened.current) {
      opened.current = true;
      track('app_opened', { coldStart: true });
    }
  }, [on]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') onAppStateChange(false);
      else if (state === 'active' && onAppStateChange(true)) {
        track('app_opened', { coldStart: false });
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (on && segments.length > 0) track('screen_viewed', { screen });
  }, [on, screen, segments.length]);

  return null;
}
