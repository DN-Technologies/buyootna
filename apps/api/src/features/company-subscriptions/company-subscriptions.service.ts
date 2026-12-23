import { ForbiddenException, Injectable } from '@nestjs/common';
import { IdentityType } from '@prisma/client';
import { PrismaService } from '../../core/prisma/prisma.service';
import { getCompanySubscriptionState } from './company-subscription.rules';
import { planInLanguage } from '../../core/i18n/plan-language';
import { textIn } from '../../core/mail/email-language';
import { currentRequestLanguage } from '../../core/observability/request-context';

@Injectable()
export class CompanySubscriptionsService {
  constructor(private readonly prisma: PrismaService) {}

  /** The plans a company can buy, in the admin's order. */
  async listPlans() {
    const plans = await this.prisma.companyPlan.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { durationMonths: 'asc' }],
      select: {
        id: true,
        slug: true,
        name: true,
        durationMonths: true,
        price: true,
        features: true,
        badge: true,
      },
    });
    return plans.map((plan) => planInLanguage(plan));
  }

  getMine(identityId: string, identityType: IdentityType) {
    if (identityType !== 'COMPANY') {
      throw new ForbiddenException('الاشتراكات متاحة لحسابات الشركات فقط');
    }
    return getCompanySubscriptionState(this.prisma, identityId).then((state) =>
      state.plan ? { ...state, plan: planInLanguage(state.plan) } : state,
    );
  }

  /** The periods the company paid for, newest first (سجل الباقات). */
  async getHistory(identityId: string, identityType: IdentityType) {
    if (identityType !== 'COMPANY') {
      throw new ForbiddenException('الاشتراكات متاحة لحسابات الشركات فقط');
    }
    const periods = await this.prisma.companySubscription.findMany({
      where: { identityId, kind: 'PAID' },
      orderBy: { endsAt: 'desc' },
      select: {
        id: true,
        startsAt: true,
        endsAt: true,
        companyPlan: { select: { name: true } },
      },
    });

    const now = new Date();
    return periods.map((period) => ({
      id: period.id,
      displayId: `ID:${period.id.replace(/-/g, '').slice(0, 8).toUpperCase()}`,
      planName: period.companyPlan
        ? planInLanguage(period.companyPlan).name
        : textIn(currentRequestLanguage())('باقة'),
      startsAt: period.startsAt,
      endsAt: period.endsAt,
      status: period.endsAt > now ? 'ACTIVE' : 'EXPIRED',
    }));
  }
}
