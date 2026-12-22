import type {
  CheckoutPurpose,
  PaymentMethod,
  PaymentStatusResponse,
} from '@/shared/api/payments.service';
import { t } from '@/shared/i18n';
import { latinDigits } from '@/shared/utils/latinDigits';

/** «5 د.ك», «3.75 د.ك», «-2 د.ك»: KWD keeps up to 3 decimals (fils). */
export function formatKwd(amount: number, negative = false): string {
  const value = Number(amount.toFixed(3)).toString();
  return t('common.amountKwd', { amount: `${negative && amount > 0 ? '-' : ''}${value}` });
}

/** The first «ملخص الدفع» line, by what is bought. */
export function priceLabel(purpose: CheckoutPurpose): string {
  if (purpose === 'subscription') return t('checkout.price.subscription');
  if (purpose === 'feature') return t('checkout.price.feature');
  return t('checkout.price.plan');
}

/**
 * The methods to offer: what the server offers, in the design's order,
 * with Apple Pay only on iOS and Google Pay only on Android.
 */
export function methodsForPlatform(
  offered: PaymentMethod[],
  os: string,
): PaymentMethod[] {
  const order: PaymentMethod[] = ['apple_pay', 'google_pay', 'card', 'knet'];
  return order.filter((method) => {
    if (!offered.includes(method)) return false;
    if (method === 'apple_pay') return os === 'ios';
    if (method === 'google_pay') return os === 'android';
    return true;
  });
}

const dayMonth = (iso: string) =>
  latinDigits(new Date(iso).toLocaleDateString('ar-KW-u-nu-latn', {
    day: 'numeric',
    month: 'long',
  }));

/** «تم الدفع بنجاح»'s text (Figma 5576:144886), from what was bought. */
export function successMessage(
  purpose: CheckoutPurpose,
  status: Partial<PaymentStatusResponse>,
): string {
  if (purpose === 'subscription') {
    const plan = status.planDetails || t('checkout.success.subscription');
    return status.endsAt
      ? t('checkout.success.planUntil', { plan, date: dayMonth(status.endsAt) })
      : t('checkout.success.plan', { plan });
  }
  if (purpose === 'feature') {
    return status.endsAt
      ? t('checkout.success.featuredUntil', { date: dayMonth(status.endsAt) })
      : t('checkout.success.featured');
  }
  const plan = status.planName
    ? t('checkout.success.namedPlan', { name: status.planName })
    : t('checkout.success.thePlan');
  return t('checkout.success.plan', { plan });
}
