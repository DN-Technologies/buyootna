import { otpEmailTemplate, type OtpEmailParams } from './otp-email.template';

export type AccountSuspendOtpTemplateParams = OtpEmailParams;

/** See otp-email.template.ts: Arabic by default, English for English apps. */
export function accountSuspendOtpTemplate(
  params: AccountSuspendOtpTemplateParams,
): string {
  return otpEmailTemplate('suspend', params);
}
