import { Test, TestingModule } from '@nestjs/testing';
import * as Sentry from '@sentry/nestjs';
import { AdminAuditLogService } from './admin-audit-log.service';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { runWithRequestId } from '../../../../core/observability/request-context';

jest.mock('@sentry/nestjs', () => ({ captureException: jest.fn() }));

// expect.objectContaining is typed any; nested in another matcher it trips no-unsafe-assignment
const containing = (o: object): unknown =>
  expect.objectContaining(o) as unknown;

describe('AdminAuditLogService', () => {
  let service: AdminAuditLogService;
  let prisma: {
    $transaction: jest.Mock;
    $queryRaw: jest.Mock;
    adminActionLog: {
      create: jest.Mock;
      findMany: jest.Mock;
      count: jest.Mock;
    };
    adminAuditEvent: { create: jest.Mock };
    adminRoleAssignment: { findMany: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      $transaction: jest.fn(),
      $queryRaw: jest.fn(),
      adminActionLog: {
        create: jest.fn().mockResolvedValue({ id: 'log-1' }),
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
      },
      adminAuditEvent: { create: jest.fn().mockResolvedValue({ id: 'ev-1' }) },
      adminRoleAssignment: {
        findMany: jest.fn().mockResolvedValue([{ role: { key: 'owner' } }]),
      },
    };
    // An interactive transaction runs against the same mocks
    prisma.$transaction.mockImplementation(
      (fn: (tx: typeof prisma) => unknown) => fn(prisma),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminAuditLogService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<AdminAuditLogService>(AdminAuditLogService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('log / record', () => {
    it('writes the old AdminActionLog row and the new chained event, linked', async () => {
      await service.log({
        actorAdminId: 'admin-1',
        action: 'PROPERTY_DELETED',
        targetType: 'PROPERTY',
        targetId: 'prop-1',
        targetUserId: 'user-1',
        metadata: { reason: 'test' },
      });

      expect(prisma.adminActionLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: containing({
            actorAdminId: 'admin-1',
            action: 'PROPERTY_DELETED',
            targetType: 'PROPERTY',
            targetId: 'prop-1',
            targetUserId: 'user-1',
            metadata: { reason: 'test' },
          }),
        }),
      );
      expect(prisma.adminAuditEvent.create).toHaveBeenCalledWith({
        data: containing({
          actorUserId: 'admin-1',
          actorRoleKeys: ['owner'],
          action: 'PROPERTY_DELETED',
          legacyLogId: 'log-1',
        }),
      });
    });

    it('writes new-only actions (export, sign-in, roles) to the new log alone', async () => {
      await service.record({
        actorAdminId: 'admin-1',
        action: 'USERS_EXPORTED',
        targetType: 'USER_LIST',
      });
      expect(prisma.adminActionLog.create).not.toHaveBeenCalled();
      expect(prisma.adminAuditEvent.create).toHaveBeenCalledWith({
        data: containing({
          action: 'USERS_EXPORTED',
          legacyLogId: undefined,
        }),
      });
    });

    it("takes the caller's IP and user agent from the request", async () => {
      await runWithRequestId(
        'r-1',
        () =>
          service.record({
            actorAdminId: 'admin-1',
            action: 'USERS_EXPORTED',
            targetType: 'USER_LIST',
          }),
        { ip: '203.0.113.7', userAgent: 'Mozilla/5.0' },
      );
      expect(prisma.adminAuditEvent.create).toHaveBeenCalledWith({
        data: containing({
          ip: '203.0.113.7',
          userAgent: 'Mozilla/5.0',
        }),
      });
    });

    it('record() uses the given transaction and throws when the write fails', async () => {
      const tx = {
        adminActionLog: {
          create: jest.fn().mockResolvedValue({ id: 'log-9' }),
        },
        adminAuditEvent: {
          create: jest.fn().mockRejectedValue(new Error('db down')),
        },
        adminRoleAssignment: { findMany: jest.fn().mockResolvedValue([]) },
      };
      await expect(
        service.record(
          {
            actorAdminId: 'admin-1',
            action: 'USER_STATUS_CHANGED',
            targetType: 'USER',
          },
          tx as never,
        ),
      ).rejects.toThrow('db down');
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('log() does not fail the request, but reports the lost entry (never silent)', async () => {
      prisma.adminAuditEvent.create.mockRejectedValue(new Error('db down'));
      const capture = Sentry.captureException as jest.Mock;
      const error = jest
        .spyOn(service['logger'], 'error')
        .mockImplementation(() => undefined);

      await expect(
        service.log({ action: 'USER_STATUS_CHANGED', targetType: 'USER' }),
      ).resolves.toBeUndefined();
      expect(error).toHaveBeenCalledWith(
        expect.stringContaining('Audit entry NOT written (USER_STATUS_CHANGED'),
      );
      expect(capture).toHaveBeenCalled();
    });
  });

  describe('verifyChain', () => {
    it('reports an intact chain', async () => {
      prisma.$queryRaw.mockResolvedValue([
        { checked: 12n, firstBrokenSeq: null, problem: null },
      ]);
      await expect(service.verifyChain()).resolves.toMatchObject({
        ok: true,
        checked: 12,
        firstBrokenSeq: null,
      });
    });

    it('names the first broken row', async () => {
      prisma.$queryRaw.mockResolvedValue([
        { checked: 12n, firstBrokenSeq: 7n, problem: 'link' },
      ]);
      await expect(service.verifyChain()).resolves.toMatchObject({
        ok: false,
        firstBrokenSeq: '7',
        problem: 'link',
      });
    });
  });

  describe('getLogsForUser', () => {
    it('maps rows and paginates', async () => {
      prisma.adminActionLog.findMany.mockResolvedValue([
        {
          id: 'log-1',
          action: 'USER_STATUS_CHANGED',
          targetType: 'USER',
          targetId: 'user-2',
          actorType: 'ADMIN',
          actorAdmin: { id: 'admin-1', name: 'أحمد' },
          metadata: { from: 'active', to: 'blocked' },
          createdAt: new Date('2026-09-22T10:00:00Z'),
        },
      ]);
      prisma.adminActionLog.count.mockResolvedValue(1);

      const result = await service.getLogsForUser('user-2', 1, 10);

      expect(result.data).toHaveLength(1);
      expect(result.data[0].actorAdmin).toEqual({
        id: 'admin-1',
        name: 'أحمد',
      });
      expect(result.meta).toEqual({
        total: 1,
        currentPage: 1,
        limit: 10,
        totalPages: 1,
      });
    });

    it('falls back to a generic name when actorAdmin has no name', async () => {
      prisma.adminActionLog.findMany.mockResolvedValue([
        {
          id: 'log-1',
          action: 'USER_STATUS_CHANGED',
          targetType: 'USER',
          targetId: null,
          actorType: 'ADMIN',
          actorAdmin: { id: 'admin-1', name: null },
          metadata: null,
          createdAt: new Date('2026-09-22T10:00:00Z'),
        },
      ]);

      const result = await service.getLogsForUser('user-2');
      expect(result.data[0].actorAdmin).toEqual({
        id: 'admin-1',
        name: 'مشرف',
      });
    });
  });

  describe('getLogs', () => {
    it('lists every action newest first with the target user, filtered by action', async () => {
      prisma.adminActionLog.findMany.mockResolvedValue([
        {
          id: 'log-2',
          action: 'PLAN_CHANGED',
          targetType: 'PLAN',
          targetId: 'slot-1',
          actorType: 'ADMIN',
          actorAdmin: { id: 'admin-1', name: 'أحمد' },
          targetUser: { id: 'user-3', name: null, email: 'sara@example.com' },
          metadata: null,
          createdAt: new Date('2026-10-01T10:00:00Z'),
        },
      ]);
      prisma.adminActionLog.count.mockResolvedValue(41);

      const result = await service.getLogs(2, 20, 'PLAN_CHANGED');

      expect(prisma.adminActionLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { action: 'PLAN_CHANGED' },
          orderBy: { createdAt: 'desc' },
          skip: 20,
          take: 20,
        }),
      );
      expect(result.data[0].targetUser).toEqual({
        id: 'user-3',
        name: 'sara@example.com',
      });
      expect(result.meta.totalPages).toBe(3);
    });
  });
});
