import { ForbiddenException } from '@nestjs/common';

import type { PrismaService } from '../../core/prisma/prisma.service';
import { OfficeAdSettingsService } from './office-ad-settings.service';

const ROW = {
  adsAllowCall: true,
  adsNotifyExpiry: true,
  notifyNewMessages: true,
};

describe('OfficeAdSettingsService', () => {
  const officeIdentityData = { findUnique: jest.fn(), update: jest.fn() };
  const service = new OfficeAdSettingsService({
    officeIdentityData,
  } as unknown as PrismaService);

  beforeEach(() => {
    jest.clearAllMocks();
    officeIdentityData.findUnique.mockResolvedValue(ROW);
  });

  it('reads the switches of the active office', async () => {
    await expect(service.get('o1', 'OFFICE')).resolves.toEqual({
      allowCall: true,
      notifyExpiry: true,
      notifyMessages: true,
    });
  });

  it('changes only the switch that was sent', async () => {
    officeIdentityData.update.mockResolvedValue({
      ...ROW,
      adsAllowCall: false,
    });
    await expect(
      service.update('o1', 'OFFICE', { allowCall: false }),
    ).resolves.toEqual({
      allowCall: false,
      notifyExpiry: true,
      notifyMessages: true,
    });
    expect(officeIdentityData.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { identityId: 'o1' },
        data: {
          adsAllowCall: false,
          adsNotifyExpiry: undefined,
          notifyNewMessages: undefined,
        },
      }),
    );
  });

  it.each(['INDIVIDUAL', 'COMPANY'])('refuses a %s', async (type) => {
    await expect(service.get('x', type)).rejects.toThrow(ForbiddenException);
    await expect(
      service.update('x', type, { allowCall: false }),
    ).rejects.toThrow(ForbiddenException);
    expect(officeIdentityData.update).not.toHaveBeenCalled();
  });
});
