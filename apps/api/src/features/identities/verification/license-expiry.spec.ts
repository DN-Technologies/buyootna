import {
  isRenewalDue,
  licenseExpiryDate,
  parseLicenseExpiry,
} from './license-expiry';

describe('licence expiry («تاريخ الانتهاء»)', () => {
  it('reads the text the app writes', () => {
    expect(parseLicenseExpiry('15 ابريل 2027')).toEqual(
      new Date(Date.UTC(2027, 3, 15)),
    );
    expect(parseLicenseExpiry(' 1 ديسمبر 2026 ')).toEqual(
      new Date(Date.UTC(2026, 11, 1)),
    );
    // Arabic digits and the other spellings of a month
    expect(parseLicenseExpiry('٥ أبريل ٢٠٢٧')).toEqual(
      new Date(Date.UTC(2027, 3, 5)),
    );
    expect(parseLicenseExpiry('9 اغسطس 2027')).toEqual(
      new Date(Date.UTC(2027, 7, 9)),
    );
  });

  it('leaves anything else unread', () => {
    for (const text of [
      null,
      undefined,
      '',
      '2027-04-15',
      '15/04/2027',
      '15 April 2027',
      '31 فبراير 2027',
    ]) {
      expect(parseLicenseExpiry(text)).toBeNull();
    }
  });

  it('prefers the ISO date the app sends with the text', () => {
    expect(licenseExpiryDate('2027-04-16', '15 ابريل 2027')).toEqual(
      new Date('2027-04-16'),
    );
    expect(licenseExpiryDate('not a date', '15 ابريل 2027')).toEqual(
      new Date(Date.UTC(2027, 3, 15)),
    );
  });

  it('is due for renewal from 30 days before it', () => {
    const now = new Date('2027-03-01T00:00:00Z');
    expect(isRenewalDue(new Date('2027-03-31T00:00:00Z'), now)).toBe(true);
    expect(isRenewalDue(new Date('2027-04-01T00:00:00Z'), now)).toBe(false);
    // Already expired: still due
    expect(isRenewalDue(new Date('2027-02-01T00:00:00Z'), now)).toBe(true);
    expect(isRenewalDue(null, now)).toBe(false);
  });
});
