import { JwtService } from '@nestjs/jwt';
import type { RequestUser } from '../../../auth/strategies/jwt.strategy';
import { AdminTwoStepService } from './admin-two-step.service';
import { decryptSecret } from './two-step-crypto';
import { stepAt, totpCode } from './totp';

type Row = {
  userId: string;
  secret: string;
  enabledAt: Date | null;
  backupCodeHashes: string[];
  lastUsedStep: number | null;
  failedAttempts: number;
  lockedUntil: Date | null;
};

type Where = { userId: string; backupCodeHashes?: { has: string } };

function fakePrisma() {
  const rows = new Map<string, Row>();
  const adminTwoStep = {
    findUnique: jest.fn(({ where }: { where: { userId: string } }) =>
      Promise.resolve(
        rows.get(where.userId) ? { ...rows.get(where.userId)! } : null,
      ),
    ),
    upsert: jest.fn(
      ({
        where,
        create,
        update,
      }: {
        where: Where;
        create: Partial<Row>;
        update: Partial<Row>;
      }) => {
        const cur = rows.get(where.userId);
        rows.set(
          where.userId,
          cur
            ? { ...cur, ...update }
            : ({
                enabledAt: null,
                backupCodeHashes: [],
                lastUsedStep: null,
                failedAttempts: 0,
                lockedUntil: null,
                ...create,
              } as Row),
        );
        return Promise.resolve(rows.get(where.userId));
      },
    ),
    update: jest.fn(({ where, data }: { where: Where; data: Partial<Row> }) => {
      rows.set(where.userId, { ...rows.get(where.userId)!, ...data });
      return Promise.resolve(rows.get(where.userId));
    }),
    updateMany: jest.fn(
      ({ where, data }: { where: Where; data: Partial<Row> }) => {
        const cur = rows.get(where.userId);
        if (
          !cur ||
          !cur.backupCodeHashes.includes(where.backupCodeHashes?.has ?? '')
        )
          return Promise.resolve({ count: 0 });
        rows.set(where.userId, { ...cur, ...data });
        return Promise.resolve({ count: 1 });
      },
    ),
    deleteMany: jest.fn(({ where }: { where: Where }) =>
      Promise.resolve({ count: rows.delete(where.userId) ? 1 : 0 }),
    ),
  };
  const prisma = {
    adminTwoStep,
    $transaction: jest.fn((fn: (tx: unknown) => unknown) =>
      fn({ adminTwoStep }),
    ),
  };
  return { prisma, rows };
}

const admin = {
  userId: 'admin-1',
  identityId: 'ident-1',
  identityType: 'INDIVIDUAL',
  sessionId: 'sess-1',
  user: { email: 'a@b.com', phone: null },
} as unknown as RequestUser;

describe('AdminTwoStepService', () => {
  const jwt = new JwtService({ secret: 'test-secret' });
  let rows: Map<string, Row>;
  let audit: { log: jest.Mock; record: jest.Mock };
  let access: { grantsFor: jest.Mock };
  let service: AdminTwoStepService;
  let now: number;

  beforeEach(() => {
    const fake = fakePrisma();
    rows = fake.rows;
    audit = { log: jest.fn(), record: jest.fn() };
    access = {
      grantsFor: jest.fn().mockResolvedValue({ roleKeys: ['owner'] }),
    };
    service = new AdminTwoStepService(
      fake.prisma as never,
      jwt,
      audit as never,
      access as never,
    );
    now = 1_700_000_000_000;
    jest
      .spyOn(service as unknown as { now: () => Date }, 'now')
      .mockImplementation(() => new Date(now));
    delete process.env.ADMIN_TWO_STEP_REQUIRED_FROM;
  });

  const codeNow = (offsetSteps = 0) =>
    totpCode(
      decryptSecret(rows.get('admin-1')!.secret),
      stepAt(now) + offsetSteps,
    );

  async function enable() {
    await service.startSetup(admin);
    return service.confirmSetup(admin, codeNow());
  }

  it('without 2-step, a session starts with no code and says twoStep false', async () => {
    const s = await service.startSession(admin);
    expect(s.twoStep).toBe(false);
    const payload = jwt.verify<{ exp: number; iat: number }>(s.access_token);
    expect(payload).toMatchObject({
      sub: 'admin-1',
      sid: 'sess-1',
      portal: 'admin',
      twoStep: false,
    });
    expect(payload.exp - payload.iat).toBe(8 * 60 * 60);
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'ADMIN_PORTAL_SESSION_STARTED' }),
    );
  });

  it('set-up: the secret is stored encrypted; the first code turns it on with 10 backup codes', async () => {
    const setup = await service.startSetup(admin);
    expect(setup.otpauthUrl).toContain(`secret=${setup.secret}`);
    expect(rows.get('admin-1')!.secret).not.toContain(setup.secret);
    expect(rows.get('admin-1')!.enabledAt).toBeNull();

    const done = await service.confirmSetup(admin, codeNow());
    expect(done.backupCodes).toHaveLength(10);
    expect(rows.get('admin-1')!.enabledAt).toBeInstanceOf(Date);
    expect(rows.get('admin-1')!.backupCodeHashes).toHaveLength(10);
    expect(rows.get('admin-1')!.backupCodeHashes).not.toContain(
      done.backupCodes[0],
    );
    expect(jwt.verify(done.session.access_token)).toMatchObject({
      twoStep: true,
    });
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'ADMIN_TWO_STEP_ENABLED' }),
      expect.anything(),
    );
  });

  it('a wrong first code leaves it off', async () => {
    await service.startSetup(admin);
    await expect(
      service.confirmSetup(admin, '000000' === codeNow() ? '111111' : '000000'),
    ).rejects.toMatchObject({
      response: { code: 'ADMIN_TWO_STEP_INVALID' },
    });
    expect(rows.get('admin-1')!.enabledAt).toBeNull();
  });

  it('with 2-step on, a session needs a code', async () => {
    await enable();
    await expect(service.startSession(admin)).rejects.toMatchObject({
      response: { code: 'ADMIN_TWO_STEP_CODE_NEEDED' },
    });
    now += 30_000;
    const s = await service.startSession(admin, codeNow());
    expect(jwt.verify(s.access_token)).toMatchObject({ twoStep: true });
  });

  it('a code can be used only once', async () => {
    await enable();
    now += 30_000;
    const code = codeNow();
    await service.startSession(admin, code);
    await expect(service.startSession(admin, code)).rejects.toMatchObject({
      response: { code: 'ADMIN_TWO_STEP_INVALID' },
    });
  });

  it('a backup code works once and is then gone', async () => {
    const { backupCodes } = await enable();
    const s = await service.startSession(admin, backupCodes[3].toLowerCase());
    expect(s.twoStep).toBe(true);
    expect(rows.get('admin-1')!.backupCodeHashes).toHaveLength(9);
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'ADMIN_BACKUP_CODE_USED',
        metadata: { left: 9 },
      }),
    );
    await expect(
      service.startSession(admin, backupCodes[3]),
    ).rejects.toMatchObject({
      response: { code: 'ADMIN_TWO_STEP_INVALID' },
    });
  });

  it('5 wrong codes lock it for 15 minutes, even for a right code', async () => {
    await enable();
    for (let i = 0; i < 5; i++) {
      await expect(
        service.startSession(admin, 'WRONG-CODE1'),
      ).rejects.toMatchObject({
        response: { code: 'ADMIN_TWO_STEP_INVALID' },
      });
    }
    now += 30_000;
    await expect(service.startSession(admin, codeNow())).rejects.toMatchObject({
      response: { code: 'ADMIN_TWO_STEP_LOCKED' },
    });
    now += 15 * 60_000;
    await expect(service.startSession(admin, codeNow())).resolves.toMatchObject(
      { twoStep: true },
    );
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'ADMIN_TWO_STEP_FAILED',
        metadata: { locked: true },
      }),
    );
  });

  it('set-up again is refused while it is on', async () => {
    await enable();
    await expect(service.startSetup(admin)).rejects.toMatchObject({
      response: { code: 'ADMIN_TWO_STEP_ALREADY_ON' },
    });
  });

  it('new backup codes need a current code and replace the old ones', async () => {
    const first = await enable();
    now += 30_000;
    const { backupCodes } = await service.regenerateBackupCodes(
      admin,
      codeNow(),
    );
    expect(backupCodes).toHaveLength(10);
    await expect(
      service.startSession(admin, first.backupCodes[0]),
    ).rejects.toMatchObject({
      response: { code: 'ADMIN_TWO_STEP_INVALID' },
    });
  });

  it('an Owner resets another admin, audited with the reason; nobody else can', async () => {
    await enable();
    await expect(
      service.resetForAdmin('owner-2', 'admin-1', 'فقد هاتفه'),
    ).resolves.toEqual({ ok: true });
    expect(rows.has('admin-1')).toBe(false);
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'ADMIN_TWO_STEP_RESET',
        actorAdminId: 'owner-2',
        targetUserId: 'admin-1',
        reason: 'فقد هاتفه',
      }),
      expect.anything(),
    );

    access.grantsFor.mockResolvedValue({ roleKeys: ['admin'] });
    await expect(
      service.resetForAdmin('mod-1', 'admin-1'),
    ).rejects.toMatchObject({
      response: { code: 'OWNER_ONLY' },
    });
  });

  it('an Owner cannot reset their own', async () => {
    await expect(service.resetForAdmin('admin-1', 'admin-1')).rejects.toThrow();
  });

  it('status reports the grace date from ADMIN_TWO_STEP_REQUIRED_FROM', async () => {
    process.env.ADMIN_TWO_STEP_REQUIRED_FROM = '2027-01-15T00:00:00+03:00';
    expect(await service.status('admin-1')).toEqual({
      enabled: false,
      enabledAt: null,
      backupCodesLeft: 0,
      requiredFrom: '2027-01-14T21:00:00.000Z',
      requiredNow: false,
    });
    delete process.env.ADMIN_TWO_STEP_REQUIRED_FROM;
  });
});
