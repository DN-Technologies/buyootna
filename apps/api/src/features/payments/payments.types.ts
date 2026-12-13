/** What a charge pays for, when it isn't a plan (carried through Tap's redirect). */
export type PaymentPurpose = 'feature' | 'subscription';

export const PAYMENT_PURPOSES: readonly string[] = ['feature', 'subscription'];

export interface TapPhonePayload {
  country_code: string;
  number: string;
}

export interface TapChargeResponse {
  id?: string;
  status?: string;
  transaction?: {
    url?: string;
  };
  errors?: Array<{
    description?: string;
  }>;
  reference?: {
    transaction?: string;
    order?: string;
  };
}

/** «طريقة الدفع» and «كود الخصم» from the payment screen, on any charge. */
export interface CheckoutOptions {
  method?: string;
  discountCode?: string;
  // The package by id: the only way to pick one that isn't told apart by its
  // regular-ad count (an office's «1 اعلان مميز» has none)
  packageId?: string;
}

/** What the payment screen shows before paying (POST /payments/quote). */
export interface CheckoutQuote {
  title: string;
  subtitle: string;
  price: number;
  discount: number;
  total: number;
  currency: 'KWD';
  discountCode: string | null;
  methods: string[];
}

/** What POST /payments/charge and /payments/feature-charge return. */
export interface ChargeResult {
  checkoutUrl: string | null | undefined;
  invoiceId: string;
  status: 'PAID' | 'PENDING';
  /** PAID as the one free ad while Tap is down (payment-outage.ts). */
  gift?: boolean;
}

export const DAY_MS = 24 * 60 * 60 * 1000;

export function newInvoiceNo() {
  return `INV-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
}

/** Invoices are due 7 days after they're issued. */
export function invoiceDueDate() {
  return new Date(Date.now() + 7 * DAY_MS);
}
