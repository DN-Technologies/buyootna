import {
  decryptSecret,
  encryptSecret,
  hashBackupCode,
  newBackupCodes,
} from './two-step-crypto';

describe('two-step crypto', () => {
  it('encrypts the secret so it reads back, never stored plain', () => {
    const stored = encryptSecret('JBSWY3DPEHPK3PXP');
    expect(stored).not.toContain('JBSWY3DPEHPK3PXP');
    expect(stored.startsWith('v1.')).toBe(true);
    expect(decryptSecret(stored)).toBe('JBSWY3DPEHPK3PXP');
    expect(encryptSecret('JBSWY3DPEHPK3PXP')).not.toBe(stored);
  });

  it('refuses a tampered secret', () => {
    const [v, iv, tag, body] = encryptSecret('JBSWY3DPEHPK3PXP').split('.');
    const flipped = body[0] === 'A' ? `B${body.slice(1)}` : `A${body.slice(1)}`;
    expect(() => decryptSecret([v, iv, tag, flipped].join('.'))).toThrow();
  });

  it('makes 10 different backup codes like ABCDE-FGH23', () => {
    const codes = newBackupCodes();
    expect(codes).toHaveLength(10);
    expect(new Set(codes).size).toBe(10);
    for (const c of codes)
      expect(c).toMatch(/^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/);
  });

  it('hashes a code the same however it is typed', () => {
    expect(hashBackupCode('abcde-fgh23')).toBe(hashBackupCode('ABCDEFGH23'));
    expect(hashBackupCode(' ABCDE FGH23 ')).toBe(hashBackupCode('ABCDE-FGH23'));
    expect(hashBackupCode('ABCDE-FGH23')).not.toBe(
      hashBackupCode('ABCDE-FGH24'),
    );
  });
});
