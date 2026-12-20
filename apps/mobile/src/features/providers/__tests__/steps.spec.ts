import type { ProviderProfile } from '../api';
import {
  ageOn,
  birthDateProblem,
  civilIdExpiryProblem,
  civilIdProblem,
  experienceProblem,
  fromDateOnly,
  identityCheckReady,
  nameProblem,
  normalizeCivilId,
  resumeStep,
  reviewIssuesOf,
  toDateOnly,
} from '../steps';

const profile = (over: Partial<ProviderProfile> = {}): ProviderProfile => ({
  identityId: 'p1',
  name: 'أحمد علي',
  avatarUrl: null,
  dateOfBirth: '1990-05-20T00:00:00.000Z',
  mainTrade: 'electrical',
  trades: [],
  services: [],
  serviceAreas: [],
  experienceYears: null,
  bio: null,
  workingHours: null,
  acceptingRequests: true,
  portfolio: [],
  certificates: [],
  status: 'DRAFT',
  reviewIssues: null,
  submittedAt: null,
  reviewedAt: null,
  identityCheck: null,
  ...over,
});

const check = (status: ProviderProfile['status'], hasImages = true) => ({
  id: 'c1',
  status,
  issues: null,
  submittedAt: null,
  reviewedAt: null,
  hasImages,
});

describe('provider sign-up › where it resumes (GET /providers/me)', () => {
  it('starts at the personal details with no profile yet', () => {
    expect(resumeStep(null)).toBe('personal');
  });

  it('a profile made on the trades step continues at the services', () => {
    expect(resumeStep(profile())).toBe('services');
  });

  it('then the work details, then the portfolio', () => {
    expect(resumeStep(profile({ services: ['electrical.wiring'] }))).toBe('work');
    expect(
      resumeStep(profile({ services: ['electrical.wiring'], serviceAreas: ['حولي'] })),
    ).toBe('portfolio');
  });

  it('with portfolio photos, the identity check comes next', () => {
    expect(
      resumeStep(
        profile({
          services: ['electrical.wiring'],
          serviceAreas: ['حولي'],
          portfolio: ['https://x/1.jpg'],
        }),
      ),
    ).toBe('identity');
  });

  it('with the check saved, the review', () => {
    expect(
      resumeStep(
        profile({
          services: ['electrical.wiring'],
          serviceAreas: ['حولي'],
          identityCheck: check('DRAFT'),
        }),
      ),
    ).toBe('review');
  });

  it('changes asked on the ID need a new check', () => {
    const p = profile({
      status: 'CHANGES_REQUESTED',
      services: ['electrical.wiring'],
      serviceAreas: ['حولي'],
      identityCheck: check('CHANGES_REQUESTED'),
    });
    expect(identityCheckReady(p)).toBe(false);
    expect(resumeStep(p)).toBe('identity');
  });

  it('an approved check is ready, a draft without photos is not', () => {
    expect(identityCheckReady(profile({ identityCheck: check('APPROVED') }))).toBe(true);
    expect(identityCheckReady(profile({ identityCheck: check('DRAFT', false) }))).toBe(false);
  });
});

describe('provider sign-up › the admin’s «مطلوب تعديل»', () => {
  it('lists each field with its label and step, in the steps’ order', () => {
    const issues = reviewIssuesOf(
      profile({
        reviewIssues: { services: 'أضف خدمات أكثر', name: 'الاسم لا يطابق البطاقة' },
        identityCheck: { ...check('CHANGES_REQUESTED'), issues: { selfie: 'الصورة غير واضحة' } },
      }),
    );
    expect(issues.map((i) => [i.label, i.step])).toEqual([
      ['الاسم الكامل', 'personal'],
      ['الخدمات', 'services'],
      ['صورة السلفي', 'identity'],
    ]);
  });

  it('an unknown field shows as it is', () => {
    expect(reviewIssuesOf(profile({ reviewIssues: { other: 'سبب' } }))[0]).toMatchObject({
      label: 'other',
      reason: 'سبب',
    });
  });

  it('none: nothing to list', () => {
    expect(reviewIssuesOf(null)).toEqual([]);
  });
});

describe('provider sign-up › the checks, in Arabic', () => {
  const now = new Date(2026, 11, 20);

  it('the full name', () => {
    expect(nameProblem('')).toBe('الاسم الكامل مطلوب');
    expect(nameProblem('اح')).toBe('الاسم الكامل قصير جداً');
    expect(nameProblem('أحمد علي')).toBeNull();
  });

  it('the date of birth: needed, 18 or older', () => {
    expect(birthDateProblem(null, now)).toBe('تاريخ الميلاد مطلوب');
    expect(birthDateProblem(new Date(2010, 0, 1), now)).toBe('يجب أن يكون عمرك 18 سنة على الأقل');
    expect(birthDateProblem(new Date(1990, 4, 20), now)).toBeNull();
    // The 18th birthday is tomorrow: not yet
    expect(ageOn(new Date(2008, 11, 21), now)).toBe(17);
    expect(ageOn(new Date(2008, 11, 20), now)).toBe(18);
  });

  it('the civil ID number: 12 digits, Arabic digits and spaces allowed', () => {
    expect(civilIdProblem('')).toBe('الرقم المدني مطلوب');
    expect(civilIdProblem('12345')).toBe('الرقم المدني يتكون من 12 رقماً');
    expect(civilIdProblem('٢٩٠٠١٠١٢٣٤٥٦')).toBeNull();
    expect(normalizeCivilId('2900 1012 3456')).toBe('290010123456');
  });

  it('the civil ID: not expired', () => {
    expect(civilIdExpiryProblem(null, now)).toBe('تاريخ انتهاء البطاقة مطلوب');
    expect(civilIdExpiryProblem(new Date(2026, 0, 1), now)).toBe('البطاقة المدنية منتهية الصلاحية');
    expect(civilIdExpiryProblem(new Date(2028, 0, 1), now)).toBeNull();
  });

  it('years of experience: optional, 0 to 60', () => {
    expect(experienceProblem('')).toBeNull();
    expect(experienceProblem('7')).toBeNull();
    expect(experienceProblem('70')).toBe('سنوات الخبرة غير صالحة');
    expect(experienceProblem('2.5')).toBe('سنوات الخبرة غير صالحة');
  });

  it('dates go as the phone’s own day', () => {
    expect(toDateOnly(new Date(1990, 4, 2))).toBe('1990-05-02');
    expect(fromDateOnly('1990-05-02T00:00:00.000Z')?.getDate()).toBe(2);
    expect(fromDateOnly(null)).toBeNull();
  });
});
