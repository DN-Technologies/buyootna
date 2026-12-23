import { currentRequestLanguage } from '../observability/request-context';
import type { AppLanguage } from './app-language';
import { apiText } from './api-text';

interface PlanText {
  name: string;
  features?: string[];
  badge?: string | null;
  discountText?: string | null;
  // Admin-written English name (Plan only); empty falls back to the lookup
  nameEn?: string | null;
}

/**
 * A plan as an English app reads it: the admin's English name when set,
 * else the Arabic through src/i18n (plans.json), else as written.
 * Arabic apps get the plan unchanged.
 */
export function planInLanguage<T extends PlanText>(
  plan: T,
  lng: AppLanguage = currentRequestLanguage(),
): T {
  if (lng !== 'en') return plan;
  const text = apiText();
  const en = (value: string) => text.toEnglish(value);
  return {
    ...plan,
    name: plan.nameEn?.trim() || en(plan.name),
    ...(plan.features ? { features: plan.features.map(en) } : {}),
    ...(plan.badge ? { badge: en(plan.badge) } : {}),
    ...(plan.discountText ? { discountText: en(plan.discountText) } : {}),
  };
}
