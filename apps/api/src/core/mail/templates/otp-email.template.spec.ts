import { otpEmailTemplate, type OtpEmailKind } from './otp-email.template';

const KINDS: OtpEmailKind[] = ['verify', 'reset', 'suspend', 'change'];
const ARABIC = /[\u0600-\u06FF]/;

describe('otpEmailTemplate', () => {
  it.each(KINDS)('%s: Arabic and right to left by default', (kind) => {
    const html = otpEmailTemplate(kind, {
      userName: 'سارة',
      otp: '123456',
      minutes: 3,
    });
    expect(html).toContain('<html lang="ar" dir="rtl">');
    expect(html).toContain('مرحباً سارة،');
    expect(html).toContain('الرمز صالح لمدة 3 دقائق.');
    expect(html).toContain('123456');
  });

  it.each(KINDS)(
    '%s: English and left to right for English apps, with no Arabic left',
    (kind) => {
      const html = otpEmailTemplate(kind, {
        userName: 'Sara',
        otp: '654321',
        minutes: 5,
        lng: 'en',
      });
      expect(html).toContain('<html lang="en" dir="ltr">');
      expect(html).toContain('Hello Sara,');
      expect(html).toContain('This code is valid for the next 5 minutes.');
      expect(html).toContain('654321');
      expect(html).not.toMatch(ARABIC);
    },
  );

  it('escapes the name (it is typed by the user)', () => {
    const html = otpEmailTemplate('verify', {
      userName: '<img src=x onerror=alert(1)>',
      otp: '1',
      minutes: 3,
    });
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });

  it('names a user with no name «مستخدم بيوتنا» / «Buyootna user»', () => {
    expect(
      otpEmailTemplate('reset', { userName: '', otp: '1', minutes: 3 }),
    ).toContain('مرحباً مستخدم بيوتنا،');
    expect(
      otpEmailTemplate('reset', {
        userName: '',
        otp: '1',
        minutes: 3,
        lng: 'en',
      }),
    ).toContain('Hello Buyootna user,');
  });
});
