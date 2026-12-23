import { checkedFilters } from './admin-export-jobs.service';
import {
  AUDIT_CSV_HEADERS,
  auditCsvRow,
  csvFile,
  exportFileName,
} from './export-datasets';

describe('export datasets', () => {
  it('writes an audit entry as formula-safe cells, without its metadata', () => {
    const cells = auditCsvRow({
      seq: '7',
      at: '2026-12-23T10:00:00.000Z',
      actorType: 'ADMIN',
      actor: { id: 'u1', name: '=HYPERLINK("x")' },
      actorRoleKeys: ['owner', 'support'],
      action: 'USERS_EXPORTED',
      targetType: 'USER_LIST',
      targetLabel: null,
      targetUser: null,
      reason: '@bad',
      ip: '1.2.3.4',
    });
    expect(cells).toHaveLength(AUDIT_CSV_HEADERS.length);
    expect(cells[2]).toBe(`"'=HYPERLINK(""x"")"`);
    expect(cells[3]).toBe('"owner support"');
    expect(cells[8]).toBe(`"'@bad"`);
  });

  it('names the system as the actor of its own entries', () => {
    const cells = auditCsvRow({
      seq: '1',
      at: 'x',
      actorType: 'SYSTEM',
      actor: null,
      actorRoleKeys: [],
      action: 'ADMIN_ROLES_SEEDED',
      targetType: null,
      targetLabel: null,
      targetUser: null,
      reason: null,
      ip: null,
    });
    expect(cells[2]).toBe('"النظام"');
  });

  it('starts the file with a BOM and uses CRLF', () => {
    expect(csvFile(['أ', 'ب'], [['"1"', '"2"']])).toBe(
      '\uFEFF"أ","ب"\r\n"1","2"',
    );
  });

  it('names the file after the Kuwait day it was asked for', () => {
    // 22:30 UTC on the 22nd is 01:30 on the 23rd in Kuwait
    expect(exportFileName('users', new Date('2026-12-22T22:30:00Z'))).toBe(
      'buyootna-users-2026-12-23.csv',
    );
    expect(exportFileName('audit', new Date('2026-12-22T12:00:00Z'))).toBe(
      'buyootna-audit-log-2026-12-22.csv',
    );
  });
});

describe('export filters', () => {
  it('keeps the users filters and drops paging', async () => {
    await expect(
      checkedFilters('users', {
        search: 'سارة',
        status: 'active',
        page: 3,
        limit: 100,
      }),
    ).resolves.toEqual({ search: 'سارة', status: 'active' });
  });

  it('refuses unknown or wrong filters', async () => {
    await expect(checkedFilters('users', { password: 'x' })).rejects.toThrow();
    await expect(checkedFilters('users', { role: 'NOPE' })).rejects.toThrow();
    await expect(
      checkedFilters('audit', { actorUserId: 'not-a-uuid' }),
    ).rejects.toThrow();
  });

  it('keeps audit dates as ISO text', async () => {
    await expect(
      checkedFilters('audit', {
        action: 'USER_DELETED',
        from: '2026-12-01T00:00:00Z',
      }),
    ).resolves.toEqual({
      action: 'USER_DELETED',
      from: '2026-12-01T00:00:00.000Z',
    });
  });
});
