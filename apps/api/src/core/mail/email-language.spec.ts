import { newDeviceLoginTemplate } from './templates/new-device-login.template';
import { identityVerificationDecisionTemplate } from './templates/identity-verification-decision.template';
import { smsCodeBody } from '../twilio/twilio.service';
import {
  currentRequestLanguage,
  runWithRequestId,
} from '../observability/request-context';

// Emails and the code SMS in the app's language (src/i18n email.json, sms.json)
describe('emails and SMS in the app language', () => {
  const login = {
    userName: 'خالد',
    deviceName: 'iPhone 15',
    loginTime: '22 Dec 2026, 10:15',
    location: 'السالمية',
  };

  it('keeps the Arabic email as it was', () => {
    const html = newDeviceLoginTemplate(login);
    expect(html).toContain('<html lang="ar" dir="rtl">');
    expect(html).toContain(
      'مرحباً خالد، تم تسجيل الدخول إلى حسابك من جهاز جديد.',
    );
  });

  it('writes the new-device email in English, left to right', () => {
    const html = newDeviceLoginTemplate({ ...login, lng: 'en' });
    expect(html).toContain('<html lang="en" dir="ltr">');
    expect(html).toContain('text-align: left;');
    expect(html).not.toContain('text-align: right;');
    expect(html).toContain(
      'Hello خالد, your account was just logged in to from a new device.',
    );
    expect(html).toContain(
      '<td class="label">Location</td><td class="value">السالمية</td>',
    );
    // Nothing Arabic left but the name and the place
    const arabic: string[] =
      html.match(/[\u0600-\u06FF][\u0600-\u06FF\s]*/g) ?? [];
    expect(arabic.map((a) => a.trim())).toEqual(['خالد', 'السالمية']);
  });

  it('writes the verification decision in English', () => {
    const html = identityVerificationDecisionTemplate({
      userName: 'شركة المدار',
      identityLabel: 'الشركة',
      approved: false,
      reason: 'الرخصة منتهية',
      lng: 'en',
    });
    expect(html).toContain(
      '<title>Your account type was declined - Buyootna</title>',
    );
    expect(html).toContain('Hello <strong>شركة المدار</strong>,');
    expect(html).toContain(
      'Unfortunately, your company account type request was declined.',
    );
    expect(html).toContain('<strong>Reason:</strong> الرخصة منتهية');
  });

  it('sends the code SMS in the request language', () => {
    expect(smsCodeBody('123456', 10, 'en')).toBe(
      "Your Buyootna verification code: 123456\nValid for 10 minutes. Don't share it with anyone.",
    );
    expect(smsCodeBody('123456', 10)).toBe(
      'رمز التحقق في بيوتنا: 123456\nصالح لمدة 10 دقائق. لا تشاركه مع أحد.',
    );
    expect(
      runWithRequestId('r1', () => smsCodeBody('123456', 10), {
        language: 'en',
      }),
    ).toMatch(/^Your Buyootna verification code: 123456/);
  });

  it('reads the request language, Arabic outside a request', () => {
    expect(currentRequestLanguage()).toBe('ar');
    expect(
      runWithRequestId('r1', () => currentRequestLanguage(), {
        language: 'en',
      }),
    ).toBe('en');
  });
});
