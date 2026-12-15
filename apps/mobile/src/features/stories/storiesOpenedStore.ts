import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { hasInstallStorage } from '@/shared/store/installStorage';

const STORAGE_KEY = 'stories-opened-v1';

// Profile id → the newest story's publishedAt when «القصص» was last opened
type OpenedAt = Record<string, string>;

interface StoriesOpenedState {
  openedAt: OpenedAt;
  loaded: boolean;
  load: () => Promise<void>;
  markOpened: (identityId: string, newest: string) => void;
}

/**
 * When each profile last opened «القصص» (kept on the phone), so the home's
 * icon animates only for stories published since. Per profile: one
 * profile's visit never quiets another's.
 */
export const useStoriesOpenedStore = create<StoriesOpenedState>((set, get) => ({
  openedAt: {},
  loaded: false,
  load: async () => {
    if (get().loaded) return;
    let saved: OpenedAt = {};
    try {
      if (hasInstallStorage()) {
        saved = JSON.parse((await AsyncStorage.getItem(STORAGE_KEY)) ?? '{}') as OpenedAt;
      }
    } catch {
      saved = {};
    }
    // A visit made while loading wins over the saved one
    set((s) => ({ openedAt: { ...saved, ...s.openedAt }, loaded: true }));
  },
  markOpened: (identityId, newest) => {
    const current = get().openedAt[identityId];
    // Only forward: an older list (a stale cache) never brings a story back
    if (current && Date.parse(current) >= Date.parse(newest)) return;
    const openedAt = { ...get().openedAt, [identityId]: newest };
    set({ openedAt });
    if (hasInstallStorage()) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(openedAt)).catch(() => {});
    }
  },
}));
