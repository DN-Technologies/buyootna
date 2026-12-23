import { otpEmailTemplate, type OtpEmailParams } from './otp-email.template';

export type EmailChangeOtpTemplateParams = OtpEmailParams;

/** See otp-email.template.ts: Arabic by default, English for English apps. */
export function emailChangeOtpTemplate(
  params: EmailChangeOtpTemplateParams,
): string {
  return otpEmailTemplate('change', params);
}
