import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { slotExpiry } from '../../plans/plan-slots.rules';
import { OUTAGE_GIFT_DETAILS } from '../payment-outage';

/** The one free ad while Tap is down, and the attempts it leaves behind. */
@Injectable()
export class PaymentOutageService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Turns the PENDING plan invoice Tap refused into a 0 KWD gift of one
   * ad, unless the account already had one. True when the ad was given.
   */
  async giftOnce(params: {
    invoiceId: string;
    userId: string;
    planId: string;
    validityMonths: number | null | undefined;
  }): Promise<boolean> {
    const { invoiceId, userId, planId, validityMonths } = params;
    const gifted = await this.prisma.$transaction(async (tx) => {
      // Two taps at once must not both pass the check: lock the account
      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
      const earlier = await tx.invoice.count({
        where: { userId, planDetails: OUTAGE_GIFT_DETAILS, status: 'PAID' },
      });
      if (earlier > 0) return false;

      const marked = await tx.invoice.updateMany({
        where: { id: invoiceId, userId, status: 'PENDING' },
        data: {
          status: 'PAID',
          paidAt: new Date(),
          amount: 0,
          originalAmount: null,
          discountAmount: null,
          discountCodeId: null,
          planPackageId: null,
          planDetails: OUTAGE_GIFT_DETAILS,
        },
      });
      if (marked.count === 0) return false;

      const invoice = await tx.invoice.findUniqueOrThrow({
        where: { id: invoiceId },
        select: { identityId: true },
      });
      await tx.userPlanSlot.create({
        data: {
          identityId: invoice.identityId,
          userId,
          planId,
          adsRemaining: 1,
          status: 'ACTIVE',
          expiresAt: slotExpiry(validityMonths, new Date()),
          invoiceId,
        },
      });
      // A first plan for the account; an existing plan label stays
      await tx.user.updateMany({
        where: { id: userId, activePlanId: null },
        data: { activePlanId: planId },
      });
      return true;
    });
    if (gifted) {
      console.log(
        `[Payment Outage] Gift ad: invoice ${invoiceId}, user ${userId}`,
      );
    }
    return gifted;
  }

  /** The attempt's PENDING invoice is closed, not left waiting. */
  async cancel(invoiceId: string) {
    await this.prisma.invoice.updateMany({
      where: { id: invoiceId, status: 'PENDING' },
      data: { status: 'CANCELLED' },
    });
  }
}
