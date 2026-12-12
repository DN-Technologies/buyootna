import { formatPackageDates } from '../format';

// «سجل الاعلانات» dates (Figma 10634:93463), western digits
describe('formatPackageDates', () => {
  const base = { dateText: '', createdAt: '2027-03-12T10:00:00' };

  it('an active bundle: «تاريخ الانتهاء: 12 يوليو 2027»', () => {
    expect(
      formatPackageDates({
        ...base,
        status: 'ACTIVE',
        expiresAt: '2027-07-12T10:00:00',
      }),
    ).toBe('تاريخ الانتهاء: 12 يوليو 2027');
  });

  it('an ended bundle: from ← to, the year once', () => {
    expect(
      formatPackageDates({
        ...base,
        status: 'EXPIRED',
        expiresAt: '2027-10-12T10:00:00',
      }),
    ).toBe('12 مارس ← 12 أكتوبر 2027');
  });

  it('an ended bundle across years keeps both years', () => {
    expect(
      formatPackageDates({
        status: 'EXPIRED',
        dateText: '',
        createdAt: '2026-12-01T10:00:00',
        expiresAt: '2027-01-15T10:00:00',
      }),
    ).toBe('1 ديسمبر 2026 ← 15 يناير 2027');
  });

  it("an older API's dateText, its Arabic digits made western", () => {
    expect(
      formatPackageDates({
        ...base,
        status: 'ACTIVE',
        dateText: 'تاريخ الانتهاء: ١٢ يوليو ٢٠٢٧',
      }),
    ).toBe('تاريخ الانتهاء: 12 يوليو 2027');
  });
});
