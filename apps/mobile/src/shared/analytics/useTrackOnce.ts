import { useEffect, useRef } from 'react';

import { useAuthStore } from '@/shared/store/useAuthStore';

import { track } from './analytics';
import type { AnalyticsEventName, AnalyticsEvents } from './catalogue';

/** Sends one event the first time the screen shows (a no-op while off). */
export function useTrackOnce<N extends AnalyticsEventName>(
  name: N,
  props: AnalyticsEvents[N] | null,
) {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current || !props) return;
    sent.current = true;
    track(name, props);
    // Once per mount: later prop changes are the same visit
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, props === null]);
}

const AUDIENCE = {
  INDIVIDUAL: 'individual',
  COMPANY: 'company',
  OFFICE: 'office',
  PROVIDER: 'provider',
} as const;

/** plans_viewed for whoever is looking (the active persona). */
export function useTrackPlansViewed() {
  const type = useAuthStore((s) => s.activeIdentity?.type);
  const audience = type ? AUDIENCE[type as keyof typeof AUDIENCE] : 'individual';
  useTrackOnce('plans_viewed', { audience: audience ?? 'individual' });
}
