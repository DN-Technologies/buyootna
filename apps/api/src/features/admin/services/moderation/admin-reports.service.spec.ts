import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { AdminReportsService } from './admin-reports.service';
import { AdminAdNoticeService } from './admin-ad-notice.service';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { NotificationsService } from '../../../notifications/notifications.service';
import { AdminAuditLogService } from '../audit/admin-audit-log.service';
import { ReportStatus, ReportTargetType } from '@prisma/client';

describe('AdminReportsService', () => {
  let service: AdminReportsService;
  let prisma: {
    report: {
      findMany: jest.Mock;
      count: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
    propertyDeletionLog: { create: jest.Mock };
    property: { delete: jest.Mock; findUnique: jest.Mock };
    user: { findMany: jest.Mock };
  };
  let notifications: { create: jest.Mock };
  let auditLog: { log: jest.Mock };
  let adNotice: { notifyOwner: jest.Mock };

  const mockRow = {
    id: 'rep-1',
    reportNumber: 1025,
    targetType: ReportTargetType.USER,
    status: ReportStatus.PENDING,
    priority: 'MEDIUM',
    reason: 'معلومات غير صحيحة',
    description: null,
    reporterUserId: 'user-1',
    reporterIdentityId: 'ident-1',
    reporterUser: {
      id: 'user-1',
      name: 'محمد المالك',
      email: 'mohamed@example.com',
      phone: null,
      avatarUrl: null,
    },
    reporterIdentity: {
      individualData: null,
      companyData: null,
      officeData: null,
    },
    targetUserId: 'user-2',
    targetIdentityId: 'ident-2',
    targetUser: {
      id: 'user-2',
      name: 'علي البالي',
      email: 'ali@example.com',
      phone: null,
      avatarUrl: null,
    },
    targetIdentity: {
      individualData: null,
      companyData: { name: 'شركة النور', logoUrl: null },
      officeData: null,
    },
    resolvedAt: null,
    resolvedByAdminId: null,
    createdAt: new Date('2026-09-01T10:00:00Z'),
    updatedAt: new Date('2026-09-01T10:00:00Z'),
  };

  beforeEach(async () => {
    prisma = {
      report: {
        findMany: jest.fn().mockResolvedValue([mockRow]),
        count: jest.fn().mockResolvedValue(0),
        findUnique: jest.fn().mockResolvedValue(mockRow),
        update: jest.fn().mockResolvedValue(mockRow),
      },
      propertyDeletionLog: { create: jest.fn() },
      property: {
        delete: jest.fn(),
        findUnique: jest.fn().mockResolvedValue({
          id: 'prop-1',
          identityId: 'identity-1',
          referenceNumber: 990101,
          price: 850000,
          identity: { userId: 'owner-1' },
          _count: { favorites: 3, conversations: 2 },
        }),
      },
      user: { findMany: jest.fn().mockResolvedValue([]) },
    };
    notifications = { create: jest.fn().mockResolvedValue({ id: 'notif-1' }) };
    adNotice = { notifyOwner: jest.fn().mockResolvedValue(undefined) };
    auditLog = { log: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminReportsService,
        { provide: PrismaService, useValue: prisma },
        { provide: NotificationsService, useValue: notifications },
        { provide: AdminAuditLogService, useValue: auditLog },
        { provide: AdminAdNoticeService, useValue: adNotice },
      ],
    }).compile();

    service = module.get<AdminReportsService>(AdminReportsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getReports', () => {
    it('maps rows to the response shape with a formatted report number', async () => {
      const result = await service.getReports({});

      expect(result.data[0].reportNumber).toBe('RP-1025');
      expect(result.data[0].submittedBy?.name).toBe('محمد المالك');
      expect(result.data[0].against?.name).toBe('شركة النور');
    });

    it('filters by status when not ALL', async () => {
      await service.getReports({ status: 'RESOLVED' });

      expect(prisma.report.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 'RESOLVED' }),
        }),
      );
    });

    it('computes stats from real counts, not a fudge factor', async () => {
      prisma.report.count
        .mockResolvedValueOnce(5) // total (where clause)
        .mockResolvedValueOnce(2) // pending
        .mockResolvedValueOnce(2) // resolved
        .mockResolvedValueOnce(1); // dismissed

      const result = await service.getReports({});

      expect(result.stats).toEqual({
        total: 5,
        pending: 2,
        resolved: 2,
        dismissed: 1,
      });
    });
  });

  describe('getReportById', () => {
    it('throws NotFoundException when the report does not exist', async () => {
      prisma.report.findUnique.mockResolvedValue(null);
      await expect(service.getReportById('missing')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updateReport', () => {
    it('sets resolvedAt/resolvedByAdmin and notifies the reporter on status change', async () => {
      prisma.report.update.mockResolvedValue({
        ...mockRow,
        status: ReportStatus.RESOLVED,
      });

      await service.updateReport('rep-1', { status: 'RESOLVED' }, 'admin-1');

      expect(prisma.report.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'rep-1' },
          data: expect.objectContaining({
            status: 'RESOLVED',
            resolvedAt: expect.any(Date),
            resolvedByAdmin: { connect: { id: 'admin-1' } },
          }),
        }),
      );
      expect(notifications.create).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'user-1', type: 'REPORT_RESOLVED' }),
      );
      expect(auditLog.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorAdminId: 'admin-1',
          action: 'REPORT_RESOLVED',
          targetType: 'REPORT',
          targetId: 'rep-1',
          targetUserId: 'user-2',
        }),
      );
    });

    it('does not notify when only priority changes', async () => {
      await service.updateReport('rep-1', { priority: 'URGENT' }, 'admin-1');
      expect(notifications.create).not.toHaveBeenCalled();
    });

    it('logs REPORT_PRIORITY_CHANGED when only priority changes', async () => {
      await service.updateReport('rep-1', { priority: 'URGENT' }, 'admin-1');
      expect(auditLog.log).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'REPORT_PRIORITY_CHANGED',
          targetType: 'REPORT',
          targetId: 'rep-1',
          metadata: { priority: 'URGENT' },
        }),
      );
    });

    it('does not fail the request when the notification send throws', async () => {
      prisma.report.update.mockResolvedValue({
        ...mockRow,
        status: ReportStatus.DISMISSED,
      });
      notifications.create.mockRejectedValue(new Error('delivery failed'));

      await expect(
        service.updateReport('rep-1', { status: 'DISMISSED' }, 'admin-1'),
      ).resolves.toBeDefined();
    });

    it('connects the assigned admin when assignedAdminId is set', async () => {
      await service.updateReport(
        'rep-1',
        { assignedAdminId: 'admin-2' },
        'admin-1',
      );

      expect(prisma.report.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            assignedAdmin: { connect: { id: 'admin-2' } },
          }),
        }),
      );
      expect(auditLog.log).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'REPORT_ASSIGNED',
          metadata: { assignedAdminId: 'admin-2' },
        }),
      );
    });

    it('disconnects the assigned admin when assignedAdminId is empty', async () => {
      await service.updateReport('rep-1', { assignedAdminId: '' }, 'admin-1');

      expect(prisma.report.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            assignedAdmin: { disconnect: true },
          }),
        }),
      );
    });
  });

  describe('getAssignableAdmins', () => {
    it('returns admin accounts only, ordered by name', async () => {
      prisma.user.findMany.mockResolvedValue([
        { id: 'admin-1', name: 'أحمد', email: 'ahmed@example.com' },
        { id: 'admin-2', name: null, email: 'noname@example.com' },
      ]);

      const result = await service.getAssignableAdmins();

      expect(prisma.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { isAdmin: true } }),
      );
      expect(result).toEqual([
        { id: 'admin-1', name: 'أحمد', email: 'ahmed@example.com' },
        {
          id: 'admin-2',
          name: 'noname@example.com',
          email: 'noname@example.com',
        },
      ]);
    });
  });

  describe('resolveReports / dismissReports (bulk)', () => {
    it('updates each id and reports failures without throwing', async () => {
      prisma.report.update
        .mockResolvedValueOnce({ ...mockRow, status: ReportStatus.RESOLVED })
        .mockRejectedValueOnce(new Error('not found'));

      const result = await service.resolveReports(
        ['rep-1', 'rep-2'],
        'admin-1',
      );

      expect(result.updatedCount).toBe(1);
      expect(result.failedIds).toEqual(['rep-2']);
    });

    it('logs REPORT_RESOLVED only for the successfully updated report', async () => {
      prisma.report.update
        .mockResolvedValueOnce({ ...mockRow, status: ReportStatus.RESOLVED })
        .mockRejectedValueOnce(new Error('not found'));

      await service.resolveReports(['rep-1', 'rep-2'], 'admin-1');

      expect(auditLog.log).toHaveBeenCalledTimes(1);
      expect(auditLog.log).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'REPORT_RESOLVED',
          targetId: 'rep-1',
        }),
      );
    });
  });

  describe('removeReportedProperty', () => {
    it('logs a PropertyDeletionLog row and deletes the property', async () => {
      await service.removeReportedProperty('prop-1', 'مخالفة', 'admin-1');

      expect(prisma.propertyDeletionLog.create).toHaveBeenCalledWith({
        data: {
          propertyId: 'prop-1',
          reason: 'مخالفة',
          identityId: 'identity-1',
          deletedByAdminId: 'admin-1',
          // D34: the ad as it was, with its counts, without the relations
          snapshot: {
            id: 'prop-1',
            identityId: 'identity-1',
            referenceNumber: 990101,
            price: 850000,
            savesCount: 3,
            contactsCount: 2,
          },
        },
      });
      expect(prisma.property.delete).toHaveBeenCalledWith({
        where: { id: 'prop-1' },
      });
    });

    it('writes a PROPERTY_DELETED audit-log entry against the property owner', async () => {
      await service.removeReportedProperty('prop-1', 'مخالفة', 'admin-1');

      expect(auditLog.log).toHaveBeenCalledWith({
        actorAdminId: 'admin-1',
        action: 'PROPERTY_DELETED',
        targetType: 'PROPERTY',
        targetId: 'prop-1',
        targetUserId: 'owner-1',
        metadata: { reason: 'مخالفة' },
      });
    });

    it('passes the ticked channels to the owner notice (D33)', async () => {
      await service.removeReportedProperty('prop-1', 'مخالفة', 'admin-1', {
        notifyApp: true,
      });

      expect(adNotice.notifyOwner).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'DELETED',
          ownerUserId: 'owner-1',
          reason: 'مخالفة',
          channels: { notifyApp: true },
        }),
      );
    });
  });

  describe('getDashboardReportStats', () => {
    it('returns the count of pending reports created today', async () => {
      prisma.report.count.mockResolvedValue(4);
      const result = await service.getDashboardReportStats();
      expect(result).toEqual({ newReportsCount: 4 });
    });

    it('"today" starts at midnight Kuwait time, not on the server clock', async () => {
      jest.useFakeTimers({ now: new Date('2026-12-19T22:30:00Z') }); // 01:30 Kuwait
      try {
        prisma.report.count.mockResolvedValue(0);
        await service.getDashboardReportStats();
        expect(prisma.report.count).toHaveBeenCalledWith({
          where: {
            status: 'PENDING',
            createdAt: { gte: new Date('2026-12-19T21:00:00Z') },
          },
        });
      } finally {
        jest.useRealTimers();
      }
    });
  });
});
