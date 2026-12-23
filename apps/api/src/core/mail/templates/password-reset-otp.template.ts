import { otpEmailTemplate, type OtpEmailParams } from './otp-email.template';

export type PasswordResetOtpTemplateParams = OtpEmailParams;

/** See otp-email.template.ts: Arabic by default, English for English apps. */
export function passwordResetOtpTemplate(
  params: PasswordResetOtpTemplateParams,
): string {
  return otpEmailTemplate('reset', params);
}
