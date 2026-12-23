import type { AppLanguage } from '../../i18n/app-language';
import { emailLayout, textIn } from '../email-language';
import { escapeHtml } from '../escape-html';

export type OtpEmailKind = 'verify' | 'reset' | 'suspend' | 'change';

export interface OtpEmailParams {
  userName: string;
  otp: string;
  // How long the code lasts (OTP_EXPIRY_MINUTES)
  minutes: number;
  // The app language of the request that asked for the code; Arabic by default
  lng?: AppLanguage;
}

// Arabic as written; English through src/i18n email.json (otp.kind)
const TEXTS: Record<
  OtpEmailKind,
  { heading: string; welcome?: string; intro: string; ignore: string }
> = {
  verify: {
    heading: 'يرجى تأكيد بريدك الإلكتروني',
    welcome: 'شكراً لتسجيلك!',
    intro: 'رمز التحقق لمرة واحدة الخاص بك هو:',
    ignore: 'إن لم تطلب هذا الرمز، يرجى التواصل معنا فوراً.',
  },
  reset: {
    heading: 'طلب إعادة تعيين كلمة المرور',
    intro:
      'تلقّينا طلباً لإعادة تعيين كلمة المرور. استخدم الرمز التالي للمتابعة:',
    ignore: 'إن لم تطلب إعادة تعيين كلمة المرور، يرجى التواصل معنا فوراً.',
  },
  suspend: {
    heading: 'طلب تعطيل الحساب مؤقتاً',
    intro: 'تلقّينا طلباً لتعطيل حسابك مؤقتاً. استخدم الرمز التالي للتأكيد:',
    ignore:
      'يمكنك إعادة تفعيل حسابك في أي وقت بتسجيل الدخول مجدداً. إن لم تطلب ذلك، يرجى التواصل معنا فوراً وتغيير كلمة المرور.',
  },
  change: {
    heading: 'تأكيد البريد الإلكتروني',
    intro: 'استخدم الرمز التالي لتأكيد هذا البريد الإلكتروني لحسابك في بيوتنا:',
    ignore:
      'إن لم تطلب إضافة هذا البريد، يمكنك تجاهل هذه الرسالة؛ لن يتغير شيء في أي حساب.',
  },
};

/**
 * The code emails (sign-up, password reset, account deactivation, email
 * change), in the language of the app that asked for the code: Arabic and
 * right to left by default, English and left to right for English apps.
 */
export function otpEmailTemplate(
  kind: OtpEmailKind,
  { userName, otp, minutes, lng = 'ar' }: OtpEmailParams,
): string {
  const tx = textIn(lng);
  const texts = TEXTS[kind];
  const name = escapeHtml(userName || tx('مستخدم بيوتنا'));
  return emailLayout(
    `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${tx(texts.heading)}</title>
<style>
  body { font-family: Tahoma, Arial, sans-serif; background-color: #f4f4f4; padding: 0; margin: 0; direction: rtl; }
  .page { padding: 30px 16px; }
  .container-sec { background-color: #ffffff; border-radius: 8px; padding: 20px; margin: 0 auto; box-shadow: 0px 0px 10px rgba(0, 0, 0, 0.1); max-width: 600px; text-align: center; }
  .otp-lock { font-size: 60px; }
  .welcome-section { background: #144fa9db; padding: 30px; border-radius: 4px; color: #fff; font-size: 20px; margin: 20px 0px; }
  .app-name { font-size: 30px; font-weight: 800; margin: 7px 0px; }
  .verify-text { margin-top: 12px; font-size: 22px; }
  .otp-code { font-size: 24px; font-weight: bold; background-color: #f8f9fa; padding: 15px; text-align: center; border-radius: 8px; border: 1px dashed #007bff; color: #007bff; letter-spacing: 4px; direction: ltr; }
  .mt-4 { margin-top: 1.5rem; }
  .footer-text { color: #6c757d; font-size: 14px; text-align: center; margin-top: 20px; }
  .footer-text a { color: #007bff; text-decoration: none; }
</style>
</head>
<body>
  <div class="page">
    <div class="container-sec">
      <div class="otp-lock">&#128274;</div>
      <div class="welcome-section">
        <div class="app-name">${tx('بيوتنا')}</div>
        ${texts.welcome ? `<div>${tx(texts.welcome)}</div>` : ''}
        <div class="verify-text">${tx(texts.heading)}</div>
      </div>
      <h2>${tx(`مرحباً ${name}،`)}</h2>
      <p>${tx(texts.intro)}</p>
      <div class="otp-code">${otp}</div>
      <p class="mt-4">${tx(`الرمز صالح لمدة ${minutes} دقائق.`)}</p>
      <div class="footer-text">
        <p>${tx(texts.ignore)} <a href="mailto:no-reply@buyootna.com">${tx('تواصل معنا')}</a></p>
        <p>${tx('شكراً لك،')}<br>${tx('فريق بيوتنا')}</p>
      </div>
    </div>
  </div>
</body>
</html>`,
    lng,
  );
}
