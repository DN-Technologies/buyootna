import { create } from 'zustand';

import { type PulseItem, pulseService } from '@/shared/api/pulse.service';
import { registerIdentityScopedStore } from '@/shared/store/identityScopedStores';

export type PulseStatus = 'idle' | 'loading' | 'ready' | 'error';

interface PulseState {
  // Whose pulse this is: one profile's never shows for another
  identityId: string | null;
  status: PulseStatus;
  items: PulseItem[];
  load: (identityId: string) => Promise<void>;
  clear: () => void;
}

// Counts loads, so an answer to an older one is dropped
let request = 0;

/**
 * The active profile's pulse (GET /pulse/me), loaded once for the pill's
 * notch and «مركز العمل» together. A reload of the same profile keeps what
 * it has on screen until the answer; a failed reload keeps it too.
 */
export const usePulseStore = create<PulseState>((set, get) => ({
  identityId: null,
  status: 'idle',
  items: [],

  load: async (identityId) => {
    const mine = ++request;
    const same = get().identityId === identityId && get().status === 'ready';
    if (!same) set({ identityId, status: 'loading', items: [] });
    try {
      const items = await pulseService.getMine();
      if (mine === request) set({ identityId, status: 'ready', items });
    } catch (e) {
      console.warn('Failed to load the pulse:', e);
      if (mine === request && !same) set({ status: 'error' });
    }
  },

  clear: () => {
    request++;
    set({ identityId: null, status: 'idle', items: [] });
  },
}));

registerIdentityScopedStore(() => usePulseStore.getState().clear());
