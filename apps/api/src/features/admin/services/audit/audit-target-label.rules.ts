import type { PrismaService } from '../../../../core/prisma/prisma.service';
import {
  LISTING_TYPE_LABELS,
  PROPERTY_CATEGORY_LABELS,
} from '../../../properties/services/property-formatting.util';

interface LogRef {
  id: string;
  targetType: string;
  targetId: string | null;
  metadata: unknown;
}

const STATUS_LABEL: Record<string, string> = {
  active: 'تفعيل الحساب',
  blocked: 'حظر الحساب',
  suspended: 'إيقاف الحساب',
};

/** «شقة للبيع بالسالمية»: the ad's kind and the area (the address's first part). */
export function adLabel(ad: {
  category?: unknown;
  type?: unknown;
  location?: unknown;
}): string {
  const category =
    PROPERTY_CATEGORY_LABELS[ad.category as keyof typeof PROPERTY_CATEGORY_LABELS] ??
    'عقار';
  const type = LISTING_TYPE_LABELS[String(ad.type)] ?? '';
  const area =
    typeof ad.location === 'string' ? ad.location.split('،')[0].split(',')[0].trim() : '';
  return [category, type, area ? `ب${area}` : ''].filter(Boolean).join(' ');
}

/**
 * What each log entry was about, for the السجل table's second line (Figma
 * 5634:107888): the ad, the report, the plan, the coupon or the change.
 * Ads and reports are read in one query each; a deleted ad from its copy.
 */
export async function auditTargetLabels(
  prisma: PrismaService,
  rows: LogRef[],
): Promise<Map<string, string | null>> {
  const idsOf = (type: string) => [
    ...new Set(
      rows
        .filter((r) => r.targetType === type && r.targetId)
        .map((r) => r.targetId as string),
    ),
  ];
  const adIds = idsOf('PROPERTY');
  const reportIds = idsOf('REPORT');

  const [ads, deleted, reports] = await Promise.all([
    adIds.length
      ? prisma.property.findMany({
          where: { id: { in: adIds } },
          select: { id: true, category: true, type: true, location: true },
        })
      : [],
    adIds.length
      ? prisma.propertyDeletionLog.findMany({
          where: { propertyId: { in: adIds } },
          select: { propertyId: true, snapshot: true },
        })
      : [],
    reportIds.length
      ? prisma.report.findMany({
          where: { id: { in: reportIds } },
          select: { id: true, reportNumber: true },
        })
      : [],
  ]);

  const adLabels = new Map<string, string>();
  for (const d of deleted) {
    if (d.snapshot && typeof d.snapshot === 'object') {
      adLabels.set(d.propertyId, adLabel(d.snapshot as Record<string, unknown>));
    }
  }
  for (const ad of ads) adLabels.set(ad.id, adLabel(ad));
  const reportLabels = new Map<string, string>(
    reports.map((r): [string, string] => [r.id, `بلاغ RP-${r.reportNumber}`]),
  );

  const labels = new Map<string, string | null>();
  for (const row of rows) {
    const meta = (row.metadata ?? {}) as Record<string, unknown>;
    const text = (key: string) =>
      typeof meta[key] === 'string' && meta[key] ? (meta[key] as string) : null;
    let label: string | null = null;
    switch (row.targetType) {
      case 'PROPERTY':
        label = row.targetId ? (adLabels.get(row.targetId) ?? null) : null;
        break;
      case 'REPORT':
        label = row.targetId ? (reportLabels.get(row.targetId) ?? null) : null;
        break;
      case 'PLAN':
        label = text('planName') ? `الباقة ${text('planName')}` : null;
        break;
      case 'COUPON':
        label = text('couponName') ?? text('couponCode');
        break;
      case 'USER':
        label = STATUS_LABEL[text('status') ?? ''] ?? text('title');
        break;
    }
    labels.set(row.id, label);
  }
  return labels;
}
