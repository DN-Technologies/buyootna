import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ADMIN_PERMISSION_KEYS,
  ADMIN_PERMISSIONS,
  ADMIN_ROLE_SEEDS,
  isAdminPermission,
  permissionsOf,
} from './admin-permissions';

describe('admin permissions', () => {
  it('keys are unique and look like area.action', () => {
    expect(new Set(ADMIN_PERMISSION_KEYS).size).toBe(
      ADMIN_PERMISSION_KEYS.length,
    );
    for (const key of ADMIN_PERMISSION_KEYS)
      expect(key).toMatch(/^[a-z]+(\.[a-z_]+)+$/);
  });

  it('the Owner holds every key, even one its row does not list', () => {
    expect(permissionsOf([{ key: 'owner', permissions: [] }])).toEqual([
      ...ADMIN_PERMISSION_KEYS,
    ]);
  });

  it('rights add up across roles, and unknown keys grant nothing', () => {
    const granted = permissionsOf([
      { key: 'support', permissions: ['users.view', 'users.notes'] },
      {
        key: 'custom',
        permissions: [
          'reports.view',
          'users.view',
          'users.everything',
          'typo.view',
        ],
      },
    ]);
    expect(granted).toEqual(['users.view', 'users.notes', 'reports.view']);
    expect(isAdminPermission('users.everything')).toBe(false);
  });

  it('only the Owner can assign roles (team.manage), as decided for this slice', () => {
    const holders = ADMIN_ROLE_SEEDS.filter((r) =>
      r.permissions.includes('team.manage'),
    );
    expect(holders.map((r) => r.key)).toEqual(['owner']);
  });

  it('view only and analyst roles grant no action', () => {
    for (const key of ['view_only', 'analyst']) {
      const role = ADMIN_ROLE_SEEDS.find((r) => r.key === key);
      expect(role?.permissions.every((k) => k.endsWith('.view'))).toBe(true);
    }
  });

  it('marks deleting, exporting, enforcing, flags and roles as sensitive', () => {
    const sensitive = ADMIN_PERMISSIONS.filter((p) => p.sensitive).map(
      (p) => p.key,
    );
    expect(sensitive).toEqual(
      expect.arrayContaining([
        'users.delete',
        'users.export',
        'reports.enforce',
        'flags.edit',
        'team.manage',
      ]),
    );
  });

  it("providers' civil ID images: the Owner only, sensitive, not a view key", () => {
    expect(
      ADMIN_ROLE_SEEDS.filter((r) =>
        r.permissions.includes('verifications.id_images'),
      ),
    ).toEqual([]);
    expect(permissionsOf([{ key: 'owner', permissions: [] }])).toContain(
      'verifications.id_images',
    );
    for (const key of ['admin', 'verification', 'view_only']) {
      const role = ADMIN_ROLE_SEEDS.find((r) => r.key === key)!;
      expect(permissionsOf([role])).not.toContain('verifications.id_images');
    }
    expect(
      ADMIN_PERMISSIONS.find((p) => p.key === 'verifications.id_images')
        ?.sensitive,
    ).toBe(true);
  });

  it('the migration seeds the nine roles with exactly the keys in code', () => {
    const sql = readFileSync(
      join(
        __dirname,
        '../../../../prisma/migrations/20261222100000_admin_roles_audit/migration.sql',
      ),
      'utf8',
    );
    const seeded = new Map<string, string[]>();
    const row =
      /\(gen_random_uuid\(\)::text, '([a-z_]+)', '[^']*', '[^']*',\s*ARRAY\[([^\]]*)\]::TEXT\[\]/g;
    for (const m of sql.matchAll(row)) {
      seeded.set(
        m[1],
        [...m[2].matchAll(/'([^']+)'/g)].map((k) => k[1]),
      );
    }
    expect([...seeded.keys()]).toEqual(ADMIN_ROLE_SEEDS.map((r) => r.key));
    for (const role of ADMIN_ROLE_SEEDS) {
      expect(seeded.get(role.key)).toEqual([...role.permissions]);
    }
  });
});
