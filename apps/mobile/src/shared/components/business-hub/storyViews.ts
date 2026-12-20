import type { PulseState } from '@/shared/components/pulse/usePulse';

import { HUB_TEXT } from './strings';
import type { HubNumber } from './types';

/**
 * «مشاهدات قصتك» from the pulse: the views on the live stories. With none
 * live it says so rather than 0.
 */
export function storyViewsNumber(pulse: PulseState): HubNumber {
  const story = pulse.items.find((i) => i.kind === 'myStory');
  return {
    key: 'storyViews',
    label: HUB_TEXT.storyViews,
    status: pulse.status === 'ready' ? 'ready' : pulse.status === 'error' ? 'error' : 'loading',
    value: story?.count,
    emptyLabel: HUB_TEXT.noStory,
    retry: pulse.reload,
  };
}
