import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { IdentityType } from '@prisma/client';

import { PrismaService } from '../../core/prisma/prisma.service';
import type {
  OfficeAdSettingsDto,
  UpdateOfficeAdSettingsDto,
} from './dto/office-ad-settings.dto';

const SELECT = {
  adsAllowCall: true,
  adsNotifyExpiry: true,
  notifyNewMessages: true,
} as const;

const view = (row: {
  adsAllowCall: boolean;
  adsNotifyExpiry: boolean;
  notifyNewMessages: boolean;
}): OfficeAdSettingsDto => ({
  allowCall: row.adsAllowCall,
  notifyExpiry: row.adsNotifyExpiry,
  notifyMessages: row.notifyNewMessages,
});

/**
 * «ادارة الاعلانات»: how people reach an office from its ads, and what it is
 * notified of. The switches belong to the office, not to the account.
 */
@Injectable()
export class OfficeAdSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  private async current(identityId: string, identityType: string) {
    if (identityType !== IdentityType.OFFICE) {
      throw new ForbiddenException('هذه الصفحة متاحة لحسابات المكاتب فقط');
    }
    const row = await this.prisma.officeIdentityData.findUnique({
      where: { identityId },
      select: SELECT,
    });
    if (!row) throw new NotFoundException('الملف الشخصي للمكتب غير موجود');
    return row;
  }

  async get(identityId: string, identityType: string) {
    return view(await this.current(identityId, identityType));
  }

  async update(
    identityId: string,
    identityType: string,
    dto: UpdateOfficeAdSettingsDto,
  ) {
    await this.current(identityId, identityType);
    return view(
      await this.prisma.officeIdentityData.update({
        where: { identityId },
        // Only the switch that was sent changes
        data: {
          adsAllowCall: dto.allowCall,
          adsNotifyExpiry: dto.notifyExpiry,
          notifyNewMessages: dto.notifyMessages,
        },
        select: SELECT,
      }),
    );
  }
}
