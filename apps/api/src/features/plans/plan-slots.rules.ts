import { Prisma } from '@prisma/client';

/**
 * A credit that can still be spent: active, ads left, and not past its
 * validity (an office bundle's «صلاحية انتهاء الباقة»; null = none). The
 * daily job marks expired ones EXPIRED; this keeps them unusable before it
 * runs.
 */
export function usableSlotWhere(
  now = new Date(),
): Prisma.UserPlanSlotWhereInput {
  return {
    status: 'ACTIVE',
    adsRemaining: { gt: 0 },
    OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
  };
}

export function isSlotUsable(
  slot: { status: string; adsRemaining: number; expiresAt?: Date | null },
  now = new Date(),
): boolean {
  return (
    slot.status === 'ACTIVE' &&
    slot.adsRemaining > 0 &&
    (slot.expiresAt == null || slot.expiresAt > now)
  );
}

/** When a package bought now stops being usable: `validityMonths` on. */
export function slotExpiry(
  validityMonths: number | null | undefined,
  from: Date,
): Date | null {
  if (!validityMonths || validityMonths <= 0) return null;
  const end = new Date(from);
  // In UTC: local months move the hour across a daylight-saving change
  end.setUTCMonth(end.getUTCMonth() + validityMonths);
  return end;
}

export interface SlotBenefits {
  durationDays: number;
  maxImagesPerAd: number;
  featuredDays: number;
  prioritySearch: boolean;
}

interface SlotWithPerks {
  plan: {
    durationDays: number;
    maxImagesPerAd: number;
    featuredDays: number;
    prioritySearch: boolean;
  };
  perkMaxImagesPerAd?: number | null;
  perkDurationDays?: number | null;
  perkPrioritySearch?: boolean | null;
  perkFeatured?: boolean | null;
  perksUntil?: Date | null;
}

/**
 * What an ad published from this credit gets: the plan's benefits, raised
 * by the admin's «منح ميزة» while it lasts (a grant only adds, never takes a
 * plan's benefit away). A featured grant features the ad for its whole run.
 */
export function slotBenefits(
  slot: SlotWithPerks,
  now = new Date(),
): SlotBenefits {
  const { plan } = slot;
  const perksOn = slot.perksUntil == null || slot.perksUntil > now;
  if (!perksOn) {
    return {
      durationDays: plan.durationDays,
      maxImagesPerAd: plan.maxImagesPerAd,
      featuredDays: plan.featuredDays,
      prioritySearch: plan.prioritySearch,
    };
  }
  const durationDays = Math.max(plan.durationDays, slot.perkDurationDays ?? 0);
  return {
    durationDays,
    maxImagesPerAd: Math.max(plan.maxImagesPerAd, slot.perkMaxImagesPerAd ?? 0),
    featuredDays: slot.perkFeatured ? durationDays : plan.featuredDays,
    prioritySearch: plan.prioritySearch || !!slot.perkPrioritySearch,
  };
}
