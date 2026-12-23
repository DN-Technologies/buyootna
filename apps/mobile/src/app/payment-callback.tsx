import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { checkoutSession } from '@/features/checkout/checkoutSession';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';

export default function PaymentCallbackScreen() {
  const router = useRouter();
  const { status, purpose } = useLocalSearchParams<{
    status?: string;
    invoiceId?: string;
    purpose?: string;
  }>();

  useEffect(() => {
    WebBrowser.dismissBrowser();

    // The «الدفع» screen is waiting on Tap and shows the outcome itself:
    // step back to it rather than show a second message
    if (checkoutSession.isOpen()) {
      if (router.canGoBack()) router.back();
      return;
    }

    if (!status) return;

    // "Feature this ad" payments return to My Activity, a company
    // subscription to the company plans, ad packages to /plans
    const isFeature = purpose === 'feature';
    const isSubscription = purpose === 'subscription';
    const returnTo = isFeature
      ? '/activity'
      : isSubscription
        ? '/company-plans'
        : '/plans';

    if (status === 'success') {
      showAlert(
        t('common.successTitle'),
        isFeature
          ? t('checkout.done.featured')
          : isSubscription
            ? t('checkout.done.subscription')
            : t('checkout.done.plan'),
        [
          {
            text: t('officeApp.ok'),
            onPress: () => router.replace(returnTo),
          },
        ],
      );
    } else {
      showAlert(t('common.error'), t('checkout.failedOrCancelled'), [
        {
          text: t('officeApp.ok'),
          onPress: () => router.replace(returnTo),
        },
      ]);
    }
  }, [router, status, purpose]);

  return (
    <View className="flex-1 items-center justify-center bg-white">
      <ActivityIndicator size="large" color="#15304D" />
      <Text className="font-cairo-medium mt-4 text-base text-gray-600">
        {t('checkout.fetching')}
      </Text>
    </View>
  );
}
