import type { PrismaService } from '../../core/prisma/prisma.service';
import type { PushService } from '../../core/push/push.service';
import type { NotificationsService } from '../notifications/notifications.service';
import { OfficeAdExpiryService } from './office-ad-expiry.service';

describe('OfficeAdExpiryService («اقتراب انتهاء الإعلان»)', () => {
  const property = { findMany: jest.fn() };
  const session = { findMany: jest.fn() };
  const create = jest.fn();
  const sendToTokens = jest.fn();
  const service = new OfficeAdExpiryService(
    { property, session } as unknown as PrismaService,
    { create } as unknown as NotificationsService,
    { sendToTokens } as unknown as PushService,
  );
  const ad = (identityId: string) => ({
    identityId,
    identity: { userId: `user-of-${identityId}` },
  });

  beforeEach(() => {
    jest.resetAllMocks();
    session.findMany.mockResolvedValue([{ pushToken: 't1' }]);
  });

  it('one notice per office, however many of its ads are ending', async () => {
    property.findMany.mockResolvedValue([ad('o1'), ad('o1'), ad('o2')]);

    await expect(service.remindExpiring()).resolves.toBe(2);

    expect(create).toHaveBeenCalledTimes(2);
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        identityId: 'o1',
        type: 'AD_EXPIRING',
        title: 'إعلاناتك تقترب من الانتهاء',
      }),
    );
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        identityId: 'o2',
        title: 'إعلانك يقترب من الانتهاء',
      }),
    );
    expect(sendToTokens).toHaveBeenCalledTimes(2);
  });

  it('looks only at live ads of offices that want it, ending in one day of the window', async () => {
    property.findMany.mockResolvedValue([]);
    await service.remindExpiring(new Date('2026-12-17T09:00:00Z'));

    expect(property.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: 'ACTIVE',
          endDate: {
            gt: new Date('2026-12-19T09:00:00Z'),
            lte: new Date('2026-12-20T09:00:00Z'),
          },
          identity: {
            type: 'OFFICE',
            officeData: { is: { adsNotifyExpiry: true } },
            user: { isDisabled: false, isBlocked: false },
          },
        },
      }),
    );
    expect(create).not.toHaveBeenCalled();
  });

  it("one office's failure doesn't stop the rest", async () => {
    property.findMany.mockResolvedValue([ad('o1'), ad('o2')]);
    create.mockRejectedValueOnce(new Error('db'));
    await service.remindExpiring();
    expect(create).toHaveBeenCalledTimes(2);
    expect(sendToTokens).toHaveBeenCalledTimes(1);
  });
});
