import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Tabs } from 'expo-router';
import { useRef } from 'react';

import CompanyActionsSheet from '@/features/company/components/CompanyActionsSheet';
import { useWaitingRequestsCount } from '@/features/company/hooks/useWaitingRequestsCount';
import AuthGuardSheet from '@/shared/components/auth/AuthGuardSheet';
import CustomTabBar from '@/shared/components/navigation/CustomTabBar';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { presentSheet } from '@/shared/utils/presentSheet';

export default function CompanyLayout() {
  const token = useAuthStore((state) => state.token);

  // الطلبات's badge: the requests waiting for this company (owner)
  const waitingRequests = useWaitingRequestsCount();

  const actionsSheetRef = useRef<BottomSheetModal>(null);
  const authGuardSheetRef = useRef<BottomSheetModal>(null);

  const handleOpenPlusSheet = () => {
    if (!token) {
      presentSheet(authGuardSheetRef);
    } else {
      presentSheet(actionsSheetRef);
    }
  };

  return (
    <>
      <Tabs
        tabBar={(props) => (
          <CustomTabBar
            {...props}
            onOpenPlusSheet={handleOpenPlusSheet}
            badges={{ 'company-requests': waitingRequests }}
          />
        )}
        screenOptions={{
          headerShown: false,
        }}
        // See the matching comment in (individual)/_layout.tsx -- the
        // default 'firstRoute' backBehavior drops the real navigation
        // history, sending "Back" to Home from any pushed sub-screen.
        backBehavior="history"
      >
        <Tabs.Screen name="home" />
        <Tabs.Screen name="company-requests" />

        {/* The Center Add Button */}
        <Tabs.Screen name="add" />

        <Tabs.Screen name="company-chats" />
        <Tabs.Screen name="company-more" />
        {/* company-edit-profile / add-service / add-project / create-invoice
            live under (more)/, not as Tabs.Screen entries here -- matches
            (individual)/(more)/'s pattern: a route group with no explicit
            Tabs.Screen registration renders as a plain full-screen stack
            push instead of being wrapped by this Tabs navigator, so the
            floating CustomTabBar doesn't show on top of them. */}
      </Tabs>
      {/* Bottom sheets mounted outside Tabs so the backdrop covers the entire screen */}
      <CompanyActionsSheet ref={actionsSheetRef} />
      <AuthGuardSheet ref={authGuardSheetRef} />
    </>
  );
}
