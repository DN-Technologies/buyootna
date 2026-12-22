import * as path from 'path';

import { ApiText, apiText, loadLanguage } from './api-text';
import { requestLanguage } from './app-language';

describe('requestLanguage', () => {
  it('answers in English only for X-App-Language: en', () => {
    expect(requestLanguage({ 'x-app-language': 'en' })).toBe('en');
    expect(requestLanguage({ 'x-app-language': 'EN ' })).toBe('en');
    expect(requestLanguage({ 'x-app-language': 'ar' })).toBe('ar');
    expect(requestLanguage({})).toBe('ar');
    expect(requestLanguage(undefined)).toBe('ar');
  });

  // Phones fill Accept-Language in themselves (plan, finding 2)
  it('ignores Accept-Language', () => {
    expect(requestLanguage({ 'accept-language': 'en-US,en;q=0.9' })).toBe('ar');
  });
});

describe('ApiText', () => {
  const text = new ApiText(
    {
      'a.exact': 'المستخدم غير موجود',
      'a.wait': 'يرجى الانتظار {{seconds}} ثانية قبل طلب رمز تحقق جديد',
      'a.onlyFor': 'هذه الميزة متاحة فقط لـ: {{types}}',
      'a.deactivated': 'سيُعاد تفعيله تلقائياً خلال {{remaining}}. هل تريد؟',
      'a.days': '{{n}} أيام',
      'a.company': 'شركة',
      'a.office': 'مكتب',
      'a.noEnglish': 'نص بلا ترجمة',
    },
    {
      'a.exact': 'User not found',
      'a.wait': 'Please wait {{seconds}} seconds before asking for a new code',
      'a.onlyFor': 'This feature is only for {{types}} accounts',
      'a.deactivated':
        'It will be reactivated automatically in {{remaining}}. Do you want to?',
      'a.days': '{{n}} days',
      'a.company': 'company',
      'a.office': 'office',
    },
  );

  it('finds a message by its Arabic', () => {
    expect(text.toEnglish('المستخدم غير موجود')).toBe('User not found');
    expect(text.toEnglish(' المستخدم غير موجود ')).toBe('User not found');
  });

  it('reads the values back out of a template', () => {
    expect(text.toEnglish('يرجى الانتظار 30 ثانية قبل طلب رمز تحقق جديد')).toBe(
      'Please wait 30 seconds before asking for a new code',
    );
  });

  it('translates values that are known texts, and lists of them', () => {
    expect(text.toEnglish('سيُعاد تفعيله تلقائياً خلال 3 أيام. هل تريد؟')).toBe(
      'It will be reactivated automatically in 3 days. Do you want to?',
    );
    expect(text.toEnglish('هذه الميزة متاحة فقط لـ: شركة أو مكتب')).toBe(
      'This feature is only for company or office accounts',
    );
  });

  it('keeps a value that is not a known text as it is', () => {
    expect(text.toEnglish('هذه الميزة متاحة فقط لـ: خالد')).toBe(
      'This feature is only for خالد accounts',
    );
  });

  it('only matches digits for a count', () => {
    expect(text.toEnglish('كثير أيام')).toBe('كثير أيام');
  });

  it('leaves unknown text, and text without English, as it is', () => {
    expect(text.toEnglish('رسالة جديدة')).toBe('رسالة جديدة');
    expect(text.toEnglish('نص بلا ترجمة')).toBe('نص بلا ترجمة');
    expect(text.toEnglish('Already English')).toBe('Already English');
  });
});

describe('the API text files', () => {
  const root = path.join(__dirname, '..', '..', 'i18n');
  const ar = loadLanguage(path.join(root, 'ar'));
  const en = loadLanguage(path.join(root, 'en'));
  const params = (s: string) =>
    [...s.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]).sort();

  it('have English for every Arabic, with the same values', () => {
    expect(Object.keys(ar).length).toBeGreaterThan(100);
    for (const [key, value] of Object.entries(ar)) {
      expect({ key, english: en[key] !== undefined }).toEqual({
        key,
        english: true,
      });
      expect({ key, params: params(en[key]) }).toEqual({
        key,
        params: params(value),
      });
    }
    for (const key of Object.keys(en)) {
      expect({ key, arabic: ar[key] !== undefined }).toEqual({
        key,
        arabic: true,
      });
    }
  });

  it('are what the server loads', () => {
    expect(apiText().toEnglish('المستخدم غير موجود')).toBe('User not found');
    expect(
      apiText().toEnglish(
        'تم تعطيل حسابك مؤقتاً، وسيُعاد تفعيله تلقائياً بعد يومين. يمكنك إعادة تفعيله قبل ذلك بتسجيل الدخول.',
      ),
    ).toBe(
      'Your account is temporarily deactivated and will be reactivated automatically after 2 days. You can reactivate it sooner by logging in.',
    );
  });
});
