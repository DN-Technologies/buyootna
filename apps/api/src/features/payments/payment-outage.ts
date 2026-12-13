import { BadRequestException } from '@nestjs/common';

/**
 * While Tap refuses charges (an invalid key, the gateway down), checkout
 * says sorry and points to WhatsApp instead of showing Tap's raw error, and
 * a plan purchase gets one free ad, once per account (owner, 2026-12-13).
 * It needs no switch: once Tap accepts charges again, nothing here runs.
 */

/** The app's support WhatsApp (the contact page's number). */
export const SUPPORT_WHATSAPP = '96599507399';

/** In the error body, so the app can show its sorry popup. */
export const PAYMENT_DOWN_CODE = 'PAYMENT_GATEWAY_DOWN';

/** Shown as is by app versions that predate the popup. */
export const PAYMENT_DOWN_MESSAGE = `نعتذر، الدفع الإلكتروني متوقف مؤقتاً بسبب عطل لدى بوابة الدفع. تواصل معنا عبر واتساب ${SUPPORT_WHATSAPP} وسنساعدك.`;

/** The gift invoice's details; also how a second gift is refused. */
export const OUTAGE_GIFT_DETAILS = 'هدية — تعطل الدفع: إعلان واحد';

/** Tap refused to create the charge, for whatever reason. */
export class PaymentGatewayDownException extends BadRequestException {
  constructor() {
    super({
      statusCode: 400,
      error: 'Bad Request',
      message: PAYMENT_DOWN_MESSAGE,
      code: PAYMENT_DOWN_CODE,
      whatsapp: SUPPORT_WHATSAPP,
    });
  }
}
