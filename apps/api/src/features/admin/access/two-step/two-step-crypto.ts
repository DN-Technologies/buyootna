import {
  createCipheriv,
  createDecipheriv,
  createHash,
  hkdfSync,
  randomBytes,
} from 'node:crypto';
import { jwtSecret } from '../../../../core/utils/jwt-secret';

/**
 * The authenticator secret must be read back to check codes, so it's
 * encrypted, not hashed: AES-256-GCM with a key from ADMIN_TWO_STEP_KEY, or
 * derived from JWT_SECRET when that isn't set. Changing the key (or
 * JWT_SECRET without ADMIN_TWO_STEP_KEY) makes every admin set 2-step up
 * again.
 */
function key(): Buffer {
  const base = process.env.ADMIN_TWO_STEP_KEY?.trim() || jwtSecret();
  return Buffer.from(
    hkdfSync('sha256', base, 'buyootna', 'admin-two-step-secret', 32),
  );
}

export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const body = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return ['v1', iv, cipher.getAuthTag(), body]
    .map((p) => (typeof p === 'string' ? p : p.toString('base64url')))
    .join('.');
}

export function decryptSecret(stored: string): string {
  const [version, iv, tag, body] = stored.split('.');
  if (version !== 'v1' || !iv || !tag || !body)
    throw new Error('Unknown secret format');
  const decipher = createDecipheriv(
    'aes-256-gcm',
    key(),
    Buffer.from(iv, 'base64url'),
  );
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([
    decipher.update(Buffer.from(body, 'base64url')),
    decipher.final(),
  ]).toString('utf8');
}

/** Backup codes: XXXXX-XXXXX from an unambiguous alphabet (~50 bits each). */
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function newBackupCodes(count = 10): string[] {
  return Array.from({ length: count }, () => {
    const bytes = randomBytes(10);
    const chars = [...bytes].map(
      (b) => CODE_ALPHABET[b % CODE_ALPHABET.length],
    );
    return `${chars.slice(0, 5).join('')}-${chars.slice(5).join('')}`;
  });
}

export function normalizeBackupCode(code: string): string {
  return code.replace(/[\s-]/g, '').toUpperCase();
}

/** Stored hashed: the codes are random enough that SHA-256 is enough. */
export function hashBackupCode(code: string): string {
  return createHash('sha256')
    .update(`admin-backup:${normalizeBackupCode(code)}`)
    .digest('hex');
}
