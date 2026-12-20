import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';

import type { PulseItem } from '@/shared/api/pulse.service';
import { useAuthStore } from '@/shared/store/useAuthStore';

import { type PulseStatus, usePulseStore } from './pulseStore';

const NONE: PulseItem[] = [];

export interface PulseState {
  status: PulseStatus;
  items: PulseItem[];
  reload: () => void;
}

/**
 * The active profile's pulse as the pill's notch and «مركز العمل» read it:
 * only the active profile's, else nothing (loading).
 */
export function usePulseState(): PulseState {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const owner = usePulseStore((s) => s.identityId);
  const status = usePulseStore((s) => s.status);
  const items = usePulseStore((s) => s.items);
  const load = usePulseStore((s) => s.load);
  const reload = useCallback(() => {
    if (identityId) void load(identityId);
  }, [identityId, load]);
  const mine = !!identityId && owner === identityId;
  return {
    status: mine ? status : 'loading',
    items: mine ? items : NONE,
    reload,
  };
}

/**
 * The active profile's pulse (what's going on, most pressing first) for the
 * home pill's notch. Reloaded on focus; an API without it leaves it empty.
 */
export function usePulse(): PulseItem[] {
  const token = useAuthStore((s) => s.token);
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const load = usePulseStore((s) => s.load);
  const clear = usePulseStore((s) => s.clear);
  const { items } = usePulseState();

  useFocusEffect(
    useCallback(() => {
      if (!token || !identityId) {
        clear();
        return;
      }
      void load(identityId);
    }, [token, identityId, load, clear]),
  );

  return token ? items : NONE;
}
