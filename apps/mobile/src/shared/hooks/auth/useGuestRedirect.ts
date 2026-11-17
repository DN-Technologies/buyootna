import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { useAuthStore } from '@/shared/store/useAuthStore';

/**
 * A signed-in-only form (add-listing, add-alert, request-quote): a guest
 * who opens it goes to «اختيار نوع الحساب» instead. Only while the form is
 * the screen in front: the tabs keep a visited form mounted, and on تسجيل
 * خروج one in the background replaced whatever was open (المزيد) with the
 * account screen, leaving its back arrow nowhere to go (QA).
 *
 * Returns whether the form may show (signed in, auth loaded).
 */
export function useGuestRedirect(): boolean {
  const token = useAuthStore((state) => state.token);
  const isLoading = useAuthStore((state) => state.isLoading);

  useFocusEffect(
    useCallback(() => {
      if (!isLoading && !token) {
        router.replace('/(auth)/selection');
      }
    }, [token, isLoading]),
  );

  return !isLoading && !!token;
}
