import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { router, Tabs } from 'expo-router';
import { useRef } from 'react';

import { OfficeAddActionSheet } from '@/features/office/components/add';
import QuotaExhaustedSheet from '@/shared/components/add-listing/QuotaExhaustedSheet';
import AuthGuardSheet from '@/shared/components/auth/AuthGuardSheet';
import CustomTabBar from '@/shared/components/navigation/CustomTabBar';
import { useStartNewAd } from '@/shared/hooks/properties/useStartNewAd';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { presentSheet } from '@/shared/utils/presentSheet';

export default function OfficeLayout() {
  const token = useAuthStore((state) => state.token);

  const plusSheetRef = useRef<BottomSheetModal>(null);
  const quotaSheetRef = useRef<BottomSheetModal>(null);
  const authGuardSheetRef = useRef<BottomSheetModal>(null);

  const handleOpenPlusSheet = () => {
    if (!token) {
      presentSheet(authGuardSheetRef);
    } else {
      presentSheet(plusSheetRef);
    }
  };

  const handleOpenQuotaSheet = () => {
    presentSheet(quotaSheetRef);
  };

  // «إضافة إعلان»: which package first, then the form (see useStartNewAd)
  const newAd = useStartNewAd({
    openForm: () => router.push('/(office)/(listing)/office-add-listing'),
    onNoPackage: handleOpenQuotaSheet,
  });

  return (
    <>
      <Tabs
        tabBar={(props) => (
          <CustomTabBar {...props} onOpenPlusSheet={handleOpenPlusSheet} />
        )}
        screenOptions={{
          headerShown: false,
        }}
        backBehavior="history"
      >
        <Tabs.Screen name="office-home" />
        <Tabs.Screen name="office-properties" />

        {/* The Center Add Button */}
        <Tabs.Screen name="add" />

        <Tabs.Screen name="office-chats" />
        <Tabs.Screen name="office-more" />
        {/* office-edit-profile lives under (more)/, not as Tabs.Screen
            entries here -- matches (company)/(more)/'s pattern: a route group
            with its own Stack layout renders as a plain full-screen stack push
            instead of being wrapped by this Tabs navigator, so the floating
            CustomTabBar doesn't show on top of it. */}
      </Tabs>

      {/* Bottom sheets mounted outside Tabs so the backdrop covers the entire screen */}
      <OfficeAddActionSheet
        ref={plusSheetRef}
        onAddListing={() => void newAd.start()}
        // «إضافة خدمة» (Figma 4494:142055), full screen
        onAddService={() => router.push('/(office)/(listing)/office-add-service')}
      />

      <QuotaExhaustedSheet
        ref={quotaSheetRef}
        onBrowsePackages={() => router.push('/plans')}
      />
      <AuthGuardSheet ref={authGuardSheetRef} />
      {newAd.sheets}
    </>
  );
}
