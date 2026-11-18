import { router } from 'expo-router';

import { useAuthStore } from '@/shared/store/useAuthStore';

/**
 * «إضافة إعلان» from anywhere goes through the package step first (see
 * useStartNewAd), as the «+» in the tab bar does: «نشاطي»'s own «+», the
 * free-ad banners, the map's button… opened the form straight away (owner).
 * The individual tabs register the launcher (it owns the package sheets);
 * a guest, or no launcher, opens the form, which sends a guest to sign up.
 */
let launcher: (() => void) | null = null;

export function setNewAdLauncher(start: (() => void) | null) {
  launcher = start;
}

export function startNewAd() {
  if (launcher && useAuthStore.getState().token) {
    launcher();
    return;
  }
  router.push('/add-listing');
}
