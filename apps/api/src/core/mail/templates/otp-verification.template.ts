import { otpEmailTemplate, type OtpEmailParams } from './otp-email.template';

export type OtpVerificationTemplateParams = OtpEmailParams;

/** See otp-email.template.ts: Arabic by default, English for English apps. */
export function otpVerificationTemplate(
  params: OtpVerificationTemplateParams,
): string {
  return otpEmailTemplate('verify', params);
}
