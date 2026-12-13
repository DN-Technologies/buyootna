import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { AdminPropertiesService } from './admin-properties.service';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { AdminAuditLogService } from '../audit/admin-audit-log.service';
import { AdminAdNoticeService } from './admin-ad-notice.service';

describe('AdminPropertiesService', () => {
  let service: AdminPropertiesService;
  let prisma: {
    property: { findUnique: jest.Mock; update: jest.Mock };
  };
  let auditLog: { log: jest.Mock };
  let adNotice: { notifyOwner: jest.Mock };

  beforeEach(async () => {
    prisma = {
      property: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'prop-1',
          identityId: 'identity-1',
          referenceNumber: 649780494,
          identity: { userId: 'owner-1' },
        }),
        update: jest.fn().mockResolvedValue({ id: 'prop-1' }),
      },
    };
    auditLog = { log: jest.fn().mockResolvedValue(undefined) };
    adNotice = { notifyOwner: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminPropertiesService,
        { provide: PrismaService, useValue: prisma },
        { provide: AdminAuditLogService, useValue: auditLog },
        { provide: AdminAdNoticeService, useValue: adNotice },
      ],
    }).compile();

    service = module.get<AdminPropertiesService>(AdminPropertiesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('throws NotFoundException when the property does not exist', async () => {
    prisma.property.findUnique.mockResolvedValue(null);
    await expect(
      service.updateProperty('missing', { isHidden: true }, 'admin-1'),
    ).rejects.toThrow(NotFoundException);
  });

  it('updates only the provided fields', async () => {
    await service.updateProperty('prop-1', { isHidden: true }, 'admin-1');

    expect(prisma.property.update).toHaveBeenCalledWith({
      where: { id: 'prop-1' },
      data: { isHidden: true },
    });
  });

  it('logs PROPERTY_HIDDEN when isHidden is set to true', async () => {
    await service.updateProperty('prop-1', { isHidden: true }, 'admin-1');

    expect(auditLog.log).toHaveBeenCalledWith({
      actorAdminId: 'admin-1',
      action: 'PROPERTY_HIDDEN',
      targetType: 'PROPERTY',
      targetId: 'prop-1',
      targetUserId: 'owner-1',
    });
  });

  it('logs PROPERTY_UNHIDDEN when isHidden is set to false', async () => {
    await service.updateProperty('prop-1', { isHidden: false }, 'admin-1');

    expect(auditLog.log).toHaveBeenCalledWith({
      actorAdminId: 'admin-1',
      action: 'PROPERTY_UNHIDDEN',
      targetType: 'PROPERTY',
      targetId: 'prop-1',
      targetUserId: 'owner-1',
    });
  });

  it('logs PROPERTY_FEATURED when isFeatured is set to true', async () => {
    await service.updateProperty('prop-1', { isFeatured: true }, 'admin-1');

    expect(auditLog.log).toHaveBeenCalledWith({
      actorAdminId: 'admin-1',
      action: 'PROPERTY_FEATURED',
      targetType: 'PROPERTY',
      targetId: 'prop-1',
      targetUserId: 'owner-1',
    });
  });

  it('logs PROPERTY_REPUBLISHED when status is set to ACTIVE', async () => {
    await service.updateProperty('prop-1', { status: 'ACTIVE' }, 'admin-1');

    expect(auditLog.log).toHaveBeenCalledWith({
      actorAdminId: 'admin-1',
      action: 'PROPERTY_REPUBLISHED',
      targetType: 'PROPERTY',
      targetId: 'prop-1',
      targetUserId: 'owner-1',
    });
  });

  it('does not log anything when no logged field changes', async () => {
    await service.updateProperty('prop-1', { status: 'DRAFT' }, 'admin-1');
    expect(auditLog.log).not.toHaveBeenCalled();
    expect(adNotice.notifyOwner).not.toHaveBeenCalled();
  });

  it('keeps the reason in the log and never writes it to the ad (D33)', async () => {
    await service.updateProperty(
      'prop-1',
      { isHidden: true, reason: ' صور مخالفة ', notifyApp: true },
      'admin-1',
    );

    expect(prisma.property.update).toHaveBeenCalledWith({
      where: { id: 'prop-1' },
      data: { isHidden: true },
    });
    expect(auditLog.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'PROPERTY_HIDDEN',
        metadata: { reason: 'صور مخالفة' },
      }),
    );
  });

  it('tells the owner of a hide on the ticked channels (D33)', async () => {
    await service.updateProperty(
      'prop-1',
      { isHidden: true, notifyEmail: true, notifyApp: false },
      'admin-1',
    );

    expect(adNotice.notifyOwner).toHaveBeenCalledWith({
      action: 'HIDDEN',
      ownerUserId: 'owner-1',
      identityId: 'identity-1',
      referenceNumber: 649780494,
      reason: undefined,
      channels: { notifyEmail: true, notifyApp: false },
    });
  });

  it('treats unhide and status ACTIVE as a republish notice (D33)', async () => {
    await service.updateProperty('prop-1', { isHidden: false }, 'admin-1');
    await service.updateProperty('prop-1', { status: 'ACTIVE' }, 'admin-1');

    const actions = adNotice.notifyOwner.mock.calls.map((c) => c[0].action);
    expect(actions).toEqual(['REPUBLISHED', 'REPUBLISHED']);
  });

  it('sends no notice when featuring an ad', async () => {
    await service.updateProperty('prop-1', { isFeatured: true }, 'admin-1');
    expect(adNotice.notifyOwner).not.toHaveBeenCalled();
  });
});
