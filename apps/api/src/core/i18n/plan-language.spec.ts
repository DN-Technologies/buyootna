import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { planInLanguage } from './plan-language';
import { runWithRequestId } from '../observability/request-context';

const ARABIC = /[\u0600-\u06FF]/;
const quoted = /'([^']*[\u0600-\u06FF][^']*)'/g;

// Every Arabic text the migrations put into plans (names, lines, badges)
function seededPlanTexts(): string[] {
  const dir = join(__dirname, '../../../prisma/migrations');
  const texts = new Set<string>();
  for (const name of readdirSync(dir)) {
    let sql: string;
    try {
      sql = readFileSync(join(dir, name, 'migration.sql'), 'utf8');
    } catch {
      continue;
    }
    for (const statement of sql.split(';')) {
      if (
        !/INTO "(Plan|CompanyPlan)"|UPDATE "(Plan|CompanyPlan)"/.test(statement)
      )
        continue;
      for (const m of statement.matchAll(quoted)) texts.add(m[1]);
    }
  }
  return [...texts];
}

describe('plans in the app language', () => {
  const plan = {
    id: 'p1',
    name: 'الفضية',
    nameEn: null as string | null,
    features: ['اعلان واحد نشط.', 'مدة النشر 30 يوم.', 'حتى 10 صورة للعقار.'],
    badge: 'موصى به',
    discountText: null,
  };

  it('is unchanged for Arabic apps', () => {
    expect(planInLanguage(plan, 'ar')).toBe(plan);
    expect(planInLanguage(plan)).toBe(plan);
  });

  it('reads in English for English apps', () => {
    expect(planInLanguage(plan, 'en')).toMatchObject({
      name: 'Silver',
      features: [
        'One active ad.',
        'Published for 30 days.',
        'Up to 10 property photos.',
      ],
      badge: 'Recommended',
    });
    // The request's language (X-App-Language) by default
    expect(
      runWithRequestId('r', () => planInLanguage(plan).name, {
        language: 'en',
      }),
    ).toBe('Silver');
  });

  it("prefers the admin's English name, and keeps an unknown name as written", () => {
    expect(planInLanguage({ ...plan, nameEn: 'Silver Plus' }, 'en').name).toBe(
      'Silver Plus',
    );
    expect(planInLanguage({ ...plan, name: 'باقة رمضان' }, 'en').name).toBe(
      'باقة رمضان',
    );
  });

  it('has English for every plan text the migrations seed', () => {
    const texts = seededPlanTexts();
    expect(texts.length).toBeGreaterThan(20);
    const missing = texts.filter((t) =>
      ARABIC.test(planInLanguage({ name: t }, 'en').name),
    );
    expect(missing).toEqual([]);
  });

  // The lines apps/web/admin/src/lib/admin-plans.ts buildPlanFeatures writes
  it("has English for every line the admin's plan editor builds", () => {
    const lines = [
      'اعلان واحد نشط.',
      '4 اعلانات نشطة في نفس الوقت.',
      'مدة النشر 60 يوم.',
      'حتى 15 صورة للعقار.',
      'تثبيت 5 ايام في نتائج البحث.',
      'اولوية الظهور في البحث الجغرافي.',
      'ظهور في نتائج البحث المميزة.',
      'ظهور في نتائج البحث.',
      'تواصل مباشر مع المهتمين.',
    ];
    const english = planInLanguage(
      { name: 'x', features: lines },
      'en',
    ).features;
    expect(english.filter((line) => ARABIC.test(line))).toEqual([]);
    expect(english[1]).toBe('4 active ads at a time.');
  });
});
