import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

import { useAuthStore } from '@/shared/store/useAuthStore';

import { useCompanyVerification } from './useCompanyVerification';
import VerificationButton from './VerificationButton';
import VerificationDetailsSheet from './VerificationDetailsSheet';
import VerificationResultSheet from './VerificationResultSheet';
import { consumeVerificationSent, verificationRoutes } from './verificationRoutes';

// «حسابك موثق بنجاح» shows once per approved request
const SEEN_KEY = (requestId: string) =>
  `verification-approved-seen:${requestId}`;

/**
 * The company card's «طلب التوثيق» button and its sheets:
 * - none: «طلب توثيق» opens the «تقديم طلب توثيق» page; back here,
 *   «تم إرسال طلبك بنجاح»
 * - under review: «طلبك قيد المراجعة» opens «تفاصيل طلب التوثيق»
 * - sent back: «استكمال البيانات» opens the page to fix the fields
 * - verified: «حساب موثق» (greyed), and «حسابك موثق بنجاح» the first time
 * - licence expiring within 30 days: «تحديث البيانات» opens the renewal
 */
export default function CompanyVerificationAction() {
  const router = useRouter();
  const refreshProfile = useAuthStore((state) => state.refreshProfile);
  // An office has its own routes
  const isOffice = useAuthStore((s) => s.activeIdentity?.type === 'OFFICE');
  const routes = verificationRoutes(isOffice);
  const { identityId, request, state, refetch } = useCompanyVerification();

  const sentSheetRef = useRef<BottomSheetModal>(null);
  const detailsSheetRef = useRef<BottomSheetModal>(null);
  const verifiedSheetRef = useRef<BottomSheetModal>(null);

  // The admin may have decided since: check again on each visit. Back
  // from the submit page after sending: «تم إرسال طلبك بنجاح»
  useFocusEffect(
    useCallback(() => {
      if (identityId) refetch();
      if (consumeVerificationSent()) sentSheetRef.current?.present();
    }, [identityId, refetch]),
  );

  const approvedId =
    state === 'verified' && request?.status === 'APPROVED' ? request.id : null;
  useEffect(() => {
    if (!approvedId) return;
    let cancelled = false;
    (async () => {
      try {
        if (await AsyncStorage.getItem(SEEN_KEY(approvedId))) return;
        await AsyncStorage.setItem(SEEN_KEY(approvedId), '1');
      } catch {
        return;
      }
      if (cancelled) return;
      // The «موثق» badge next to the name comes with the profile
      refreshProfile();
      verifiedSheetRef.current?.present();
    })();
    return () => {
      cancelled = true;
    };
  }, [approvedId, refreshProfile]);

  const onPress = () => {
    switch (state) {
      case 'none':
        router.push(routes.submit as never);
        break;
      case 'pending':
        detailsSheetRef.current?.present();
        break;
      case 'changes-requested':
        router.push(routes.complete as never);
        break;
      case 'renewal-due':
        router.push(routes.renew as never);
        break;
      default:
        break;
    }
  };

  return (
    <>
      <VerificationButton state={state} onPress={onPress} />
      <VerificationResultSheet ref={sentSheetRef} variant="sent" />
      <VerificationDetailsSheet ref={detailsSheetRef} request={request} />
      <VerificationResultSheet ref={verifiedSheetRef} variant="verified" />
    </>
  );
}
