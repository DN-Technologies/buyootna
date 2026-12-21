import type { AlertItem } from '@/shared/api/alerts.service';
import {
  CATEGORY_OPTIONS,
  OPERATION_OPTIONS,
} from '@/shared/components/add-alert/AlertPropertiesTab';
import { isEnglish, t } from '@/shared/i18n';
import { AREAS, GOVERNORATES, placeName } from '@/shared/utils/data/locations';
import { categoryName } from '@/shared/utils/data/propertyCategories';
import { formatNumber } from '@/shared/utils/formatNumber';

export const AMENITY_LABELS: Record<string, string> = {
  pool: t('activity.amenity.pool'),
  garage: t('activity.amenity.garage'),
  parking: t('activity.amenity.parking'),
  elevator: t('activity.amenity.elevator'),
  garden: t('activity.amenity.garden'),
  maid_room: t('activity.amenity.maidRoom'),
  central_ac: t('activity.amenity.centralAc'),
  security: t('activity.amenity.security'),
  furnished: t('activity.amenity.furnished'),
};

export function toArabicNumerals(num: number | string | null | undefined): string {
  if (num === null || num === undefined) return '';
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  if (isEnglish) return String(num);
  return String(num).replace(/[0-9]/g, (w) => arabicDigits[+w]);
}

export function findLabel(
  list: { id: string; label: string }[],
  id: string | null,
) {
  if (!id) return undefined;
  return list.find((item) => item.id === id)?.label;
}

const ARABIC_MONTHS = [
  t('time.month.january'),
  t('time.month.february'),
  t('time.month.march'),
  t('time.month.april'),
  t('time.month.may'),
  t('time.month.june'),
  t('time.month.july'),
  t('time.month.august'),
  t('time.month.september'),
  t('time.month.october'),
  t('time.month.november'),
  t('time.month.december'),
];

export function formatCreatedDate(dateStr?: string | null): string {
  if (!dateStr) return '12 مايو 2026'; // i18n-ok: a sample date, never shown for a real alert
  try {
    const d = new Date(dateStr);
    const day = d.getDate();
    const month = ARABIC_MONTHS[d.getMonth()];
    const year = d.getFullYear();
    return `${day} ${month} ${year}`;
  } catch {
    return dateStr;
  }
}

export function formatAuctionDate(dateStr: string) {
  try {
    const d = new Date(dateStr);
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
  } catch {
    return dateStr;
  }
}

export function formatRelativeMatchTime(dateStr?: string | null): string {
  if (!dateStr) return t('activity.alerts.noMatch');
  try {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    if (diffMs <= 0) return t('activity.alerts.matchedJustNow');
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours < 1) return t('activity.alerts.matchedJustNow');
    if (diffHours < 24) return t('activity.alerts.matchedHours', { count: diffHours });
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return t('activity.alerts.matchedDays', { count: 1 });
    if (diffDays === 2) return t('activity.alerts.matchedDays', { count: 2 });
    if (diffDays <= 10) return t('activity.alerts.matchedDays', { count: diffDays });
    return t('activity.alerts.matchedDaysMany', { n: diffDays });
  } catch {
    return t('activity.alerts.noMatch');
  }
}

// The lists' labels are Arabic: shown through their English names in English
const shown = (name: (label: string) => string, label?: string) =>
  label ? name(label) : label;

function getAlertLabels(alert: AlertItem) {
  return {
    governorateLabel: shown(placeName, findLabel(GOVERNORATES, alert.governorateId)),
    areaLabel: shown(placeName, findLabel(AREAS[alert.governorateId] ?? [], alert.areaId)),
    categoryLabel: shown(categoryName, findLabel(CATEGORY_OPTIONS, alert.categoryId)),
    operationLabel: OPERATION_OPTIONS.find(
      (o) => o.id === alert.operationType?.toLowerCase(),
    )?.label,
  };
}

export function getAlertTitle(alert: AlertItem): {
  title: string;
  subtitle: string;
} {
  const { governorateLabel, areaLabel, categoryLabel, operationLabel } =
    getAlertLabels(alert);

  if (alert.type === 'AUCTIONS') {
    const categoryPart = categoryLabel
      ? t('activity.alerts.auctionsOf', { category: categoryLabel })
      : t('activity.alerts.residentialLandAuctions');
    const locationPart = governorateLabel || areaLabel || t('activity.alerts.capitalGovernorate');
    return {
      title: t('activity.alerts.mojAuctions'),
      subtitle: `${categoryPart} - ${locationPart}`,
    };
  }

  const categoryPart = categoryLabel || t('property.fallbackName');
  const locationPart = areaLabel || governorateLabel || t('activity.alerts.kuwait');

  if (alert.operationType === 'EXCHANGE') {
    return { title: t('activity.alerts.titleExchange', { category: categoryPart, location: locationPart }), subtitle: '' };
  }

  const opPart =
    alert.operationType === 'RENT'
      ? t('property.forRent')
      : alert.operationType === 'SALE'
        ? t('property.forSale')
        : operationLabel
          ? t('activity.alerts.forOperation', { operation: operationLabel })
          : t('property.forRent');
  return { title: t('activity.alerts.titleDeal', { category: categoryPart, deal: opPart, location: locationPart }), subtitle: '' };
}

// Feature badges shown under the title of property/exchange alerts
export function getAlertChips(alert: AlertItem): string[] {
  const chips: string[] = [];
  if (alert.type === 'AUCTIONS') return chips;

  if (alert.operationType === 'EXCHANGE') {
    const { governorateLabel, areaLabel } = getAlertLabels(alert);
    if (alert.requestYear || alert.requiredYear) {
      chips.push(
        t('activity.alerts.yearsWith', { request: alert.requestYear ?? '—', required: alert.requiredYear ?? '—' }),
      );
    }
    if (areaLabel && governorateLabel) {
      chips.push(`${areaLabel}، ${governorateLabel}`);
    }
    return chips;
  }

  if (alert.rentValue) {
    chips.push(t('activity.alerts.upTo', { amount: formatNumber(alert.rentValue) }));
  } else if (alert.price) {
    chips.push(t('common.amountKwd', { amount: formatNumber(alert.price) }));
  }
  if (alert.rooms) {
    chips.push(t('activity.unit.rooms', { value: toArabicNumerals(alert.rooms) }));
  }
  if (alert.baths) {
    chips.push(t('activity.unit.baths', { value: toArabicNumerals(alert.baths) }));
  }
  if (alert.areaSize) {
    chips.push(t('activity.unit.area', { value: alert.areaSize }));
  }
  if (alert.amenities && alert.amenities.length > 0) {
    alert.amenities.forEach((amenityId) => {
      const label = AMENITY_LABELS[amenityId];
      if (label) chips.push(label);
    });
  }
  return chips;
}

export function getAuctionDateRange(alert: AlertItem): string | null {
  if (alert.type !== 'AUCTIONS' || (!alert.startDate && !alert.endDate)) {
    return null;
  }
  return `${alert.endDate ? formatAuctionDate(alert.endDate) : ''}${
    alert.startDate && alert.endDate ? ' - ' : ''
  }${alert.startDate ? formatAuctionDate(alert.startDate) : ''}`;
}
