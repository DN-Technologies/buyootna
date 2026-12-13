import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { InvoicesService } from '../../../invoices/invoices.service';
import { findOwnedIdentity } from '../users/admin-persona.util';

// A code the user can still use: on, started, not past its end, not used up.
// A code no longer there counts as finished.
function isUsable(
  code: {
    isActive: boolean;
    startsAt: Date | null;
    expiresAt: Date | null;
    maxUses: number | null;
    usedCount: number;
  },
  now: Date,
): boolean {
  if (!code.isActive) return false;
  if (code.startsAt && code.startsAt > now) return false;
  if (code.expiresAt && code.expiresAt <= now) return false;
  if (code.maxUses != null && code.usedCount >= code.maxUses) return false;
  return true;
}

@Injectable()
export class AdminInvoicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly invoicesService: InvoicesService,
  ) {}

  // One persona's invoices, or all of the account's
  async getInvoicesForUser(userId: string, identityId?: string) {
    if (!identityId) return this.invoicesService.findUserInvoices(userId);
    await findOwnedIdentity(this.prisma, userId, identityId);
    return this.prisma.invoice.findMany({
      where: { identityId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getCouponHistoryForUser(userId: string, now = new Date()) {
    const rows = await this.prisma.adminActionLog.findMany({
      where: {
        targetUserId: userId,
        action: { in: ['COUPON_GRANTED', 'COUPON_BULK_GRANTED'] },
      },
      orderBy: { createdAt: 'desc' },
    });

    const mapped = rows.map((row) => {
      const metadata = (row.metadata as Record<string, unknown> | null) ?? {};
      return {
        id: row.id,
        couponCode:
          typeof metadata.couponCode === 'string' ? metadata.couponCode : '',
        couponName:
          typeof metadata.couponName === 'string' ? metadata.couponName : '',
        grantedAt: row.createdAt.toISOString(),
      };
    });

    // «صالح حتى» and «نشط / منتهي» (Figma 5634:107656) from the code itself
    const codes = [
      ...new Set(mapped.map((m) => m.couponCode.toUpperCase()).filter(Boolean)),
    ];
    const found = codes.length
      ? await this.prisma.discountCode.findMany({
          where: { code: { in: codes } },
          select: {
            code: true,
            isActive: true,
            startsAt: true,
            expiresAt: true,
            maxUses: true,
            usedCount: true,
          },
        })
      : [];
    const byCode = new Map(found.map((c) => [c.code, c]));
    return mapped.map((m) => {
      const code = byCode.get(m.couponCode.toUpperCase());
      return {
        ...m,
        validUntil: code?.expiresAt?.toISOString() ?? null,
        status: code && isUsable(code, now) ? 'ACTIVE' : 'EXPIRED',
      };
    });
  }
}
