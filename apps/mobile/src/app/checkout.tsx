import { useLocalSearchParams } from 'expo-router';

import CheckoutScreen from '@/features/checkout/CheckoutScreen';
import { useTrackOnce } from '@/shared/analytics/useTrackOnce';
import type { CheckoutPurpose } from '@/shared/api/payments.service';

/**
 * «الدفع»: /checkout?purpose=plan&planSlug=…&adsCount=… (or &packageId=…),
 * purpose=subscription&companyPlanId=…, or
 * purpose=feature&propertyId=…&featurePackageId=….
 */
export default function CheckoutRoute() {
  const params = useLocalSearchParams<{
    purpose?: string;
    planSlug?: string;
    adsCount?: string;
    packageId?: string;
    companyPlanId?: string;
    propertyId?: string;
    featurePackageId?: string;
  }>();
  const purpose: CheckoutPurpose =
    params.purpose === 'subscription' || params.purpose === 'feature'
      ? params.purpose
      : 'plan';
  const adsCount = Number(params.adsCount);
  useTrackOnce('checkout_started', {
    product: params.packageId ? 'package' : purpose,
  });

  return (
    <CheckoutScreen
      params={{
        purpose,
        planSlug: params.planSlug,
        adsCount: Number.isFinite(adsCount) && adsCount > 0 ? adsCount : undefined,
        packageId: params.packageId || undefined,
        companyPlanId: params.companyPlanId,
        propertyId: params.propertyId,
        featurePackageId: params.featurePackageId,
      }}
    />
  );
}
