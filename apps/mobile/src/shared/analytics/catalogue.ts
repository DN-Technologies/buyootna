/**
 * The product events the app may send (super-admin plan P2-1), the app's
 * copy of apps/api/src/features/analytics/events/analytics-catalogue.ts.
 * The API checks every property again and refuses anything else; its spec
 * checks the names below match its own. No free text ever: no message,
 * search term, name, phone or email.
 */
export interface AnalyticsEvents {
  app_opened: { coldStart: boolean };
  // An Expo Router route pattern (/(tabs)/properties/[id]), never an id
  screen_viewed: { screen: string };
  signup_started: { method: 'phone' | 'email' | 'apple' | 'google' };
  listing_contact_tapped: { propertyId: string; channel: 'call' | 'whatsapp' | 'chat' };
  listing_shared: { propertyId: string };
  plans_viewed: { audience: 'individual' | 'company' | 'office' | 'provider' };
  checkout_started: { product: 'package' | 'feature' | 'subscription' | 'plan'; amount?: number };
  notification_opened: { type: string; from: 'push' | 'list' };
}

export type AnalyticsEventName = keyof AnalyticsEvents;
