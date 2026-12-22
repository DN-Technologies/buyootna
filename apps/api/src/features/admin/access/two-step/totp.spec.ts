import {
  base32Decode,
  base32Encode,
  matchTotp,
  newTotpSecret,
  otpauthUrl,
  stepAt,
  totpCode,
} from './totp';

// RFC 6238 appendix B, SHA-1, last 6 of the 8 digits
const RFC_SECRET = base32Encode(Buffer.from('12345678901234567890'));

describe('totp', () => {
  it('base32 round-trips and matches the RFC secret', () => {
    expect(RFC_SECRET).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
    expect(base32Decode(RFC_SECRET).toString()).toBe('12345678901234567890');
  });

  it.each([
    [59, '287082'],
    [1111111109, '081804'],
    [1234567890, '005924'],
    [2000000000, '279037'],
  ])('at %i s the code is %s (RFC 6238)', (seconds, code) => {
    expect(totpCode(RFC_SECRET, stepAt(seconds * 1000))).toBe(code);
  });

  it('accepts one step either side, and nothing further', () => {
    const now = 1_700_000_000_000;
    const step = stepAt(now);
    expect(matchTotp(RFC_SECRET, totpCode(RFC_SECRET, step), now)).toBe(step);
    expect(matchTotp(RFC_SECRET, totpCode(RFC_SECRET, step - 1), now)).toBe(
      step - 1,
    );
    expect(matchTotp(RFC_SECRET, totpCode(RFC_SECRET, step + 1), now)).toBe(
      step + 1,
    );
    expect(
      matchTotp(RFC_SECRET, totpCode(RFC_SECRET, step - 2), now),
    ).toBeNull();
  });

  it('refuses anything that is not 6 digits', () => {
    expect(matchTotp(RFC_SECRET, 'abcdef', 0)).toBeNull();
    expect(matchTotp(RFC_SECRET, '12345', 0)).toBeNull();
  });

  it('new secrets are 32 base32 characters (20 bytes) and differ', () => {
    const a = newTotpSecret();
    expect(a).toMatch(/^[A-Z2-7]{32}$/);
    expect(newTotpSecret()).not.toBe(a);
  });

  it('builds the otpauth link authenticator apps read', () => {
    expect(otpauthUrl('ABC', 'a@b.com')).toBe(
      'otpauth://totp/Buyootna%20Admin%3Aa%40b.com?secret=ABC&issuer=Buyootna%20Admin&algorithm=SHA1&digits=6&period=30',
    );
  });
});
