import {
  AMENITY_LABELS,
  findLabel,
  formatAuctionDate,
  getAlertTitle,
  toArabicNumerals,
} from '@/features/individual/utils/alertCard';
import type { AlertItem } from '@/shared/api/alerts.service';
import {
  CATEGORY_OPTIONS,
  OPERATION_OPTIONS,
} from '@/shared/components/add-alert/AlertPropertiesTab';
import { t } from '@/shared/i18n';
import { AREAS, GOVERNORATES, placeName } from '@/shared/utils/data/locations';
import { categoryName } from '@/shared/utils/data/propertyCategories';
import { formatNumber } from '@/shared/utils/formatNumber';

export interface AlertDetailField {
  key: string;
  title: string;
  value: string;
}

/** Rows of the details grid; a row with two fields renders side by side. */
export type AlertDetailRow = AlertDetailField[];

export interface AlertDetails {
  title: string;
  rows: AlertDetailRow[];
}

const NOT_SET = t('activity.alerts.notSet');

function governorateText(alert: AlertItem) {
  const label = findLabel(GOVERNORATES, alert.governorateId);
  if (!label) return NOT_SET;
  // i18n-ok: the stored label may already start with «محافظة»
  if (label.startsWith('محافظة')) return placeName(label);
  return t('activity.alerts.governorateOf', { name: placeName(label) });
}

function areaText(alert: AlertItem) {
  // No area on the alert means it covers the whole governorate
  if (!alert.areaId) return t('activity.alerts.allAreas');
  const area = findLabel(AREAS[alert.governorateId] ?? [], alert.areaId);
  return area ? placeName(area) : NOT_SET;
}

function categoryText(alert: AlertItem) {
  if (!alert.categoryId) return t('activity.alerts.allCategories');
  const category = findLabel(CATEGORY_OPTIONS, alert.categoryId);
  return category ? categoryName(category) : NOT_SET;
}

function operationText(alert: AlertItem) {
  if (alert.operationType === 'RENT') return t('activity.alerts.operation.rent');
  if (alert.operationType === 'SALE') return t('activity.alerts.operation.sale');
  if (alert.operationType === 'EXCHANGE') return t('activity.alerts.operation.exchange');
  return (
    OPERATION_OPTIONS.find((o) => o.id === alert.operationType?.toLowerCase())
      ?.label ?? NOT_SET
  );
}

function priceText(alert: AlertItem) {
  const value = alert.operationType === 'RENT' ? alert.rentValue : alert.price;
  return value ? t('common.amountKwd', { amount: formatNumber(value) }) : NOT_SET;
}

function dateRangeText(alert: AlertItem) {
  const start = alert.startDate ? formatAuctionDate(alert.startDate) : null;
  const end = alert.endDate ? formatAuctionDate(alert.endDate) : null;
  if (start && end) return t('activity.alerts.dateRange', { start, end });
  if (start) return t('activity.alerts.dateFrom', { start });
  if (end) return t('activity.alerts.dateUntil', { end });
  return t('activity.alerts.anyDate');
}

function amenitiesText(alert: AlertItem) {
  const labels = (alert.amenities ?? []).map((id) => AMENITY_LABELS[id] ?? id);
  return labels.length > 0 ? labels.join(' - ') : t('activity.alerts.none');
}

function specsText(alert: AlertItem) {
  const parts: string[] = [];
  if (alert.rooms) parts.push(t('activity.unit.rooms', { value: toArabicNumerals(alert.rooms) }));
  if (alert.baths) parts.push(t('activity.unit.baths', { value: toArabicNumerals(alert.baths) }));
  if (alert.floors) parts.push(t('activity.unit.floors', { value: toArabicNumerals(alert.floors) }));
  return parts.length > 0 ? parts.join(' - ') : NOT_SET;
}

function yearsText(alert: AlertItem) {
  if (!alert.requestYear && !alert.requiredYear) return NOT_SET;
  return t('activity.alerts.yearsWith', { request: alert.requestYear ?? '—', required: alert.requiredYear ?? '—' });
}

export function getAlertDetails(alert: AlertItem): AlertDetails {
  const location: AlertDetailRow = [
    { key: 'area', title: t('activity.alerts.area'), value: areaText(alert) },
    { key: 'gov', title: t('activity.alerts.governorateLabel'), value: governorateText(alert) },
  ];
  const category: AlertDetailField = {
    key: 'category',
    title: t('activity.alerts.category'),
    value: categoryText(alert),
  };

  if (alert.type === 'AUCTIONS') {
    return {
      title: alert.categoryId
        ? t('activity.alerts.auctionsOf', { category: categoryText(alert) })
        : t('activity.alerts.residentialLandAuctions'),
      rows: [
        location,
        [category],
        [
          {
            key: 'dates',
            title: t('activity.alerts.dates'),
            value: dateRangeText(alert),
          },
        ],
      ],
    };
  }

  const categoryAndOperation: AlertDetailRow = [
    category,
    { key: 'operation', title: t('activity.alerts.operation.label'), value: operationText(alert) },
  ];

  if (alert.operationType === 'EXCHANGE') {
    return {
      title: getAlertTitle(alert).title,
      rows: [
        categoryAndOperation,
        location,
        [
          { key: 'specs', title: t('activity.alerts.specs'), value: specsText(alert) },
          { key: 'years', title: t('activity.alerts.years'), value: yearsText(alert) },
        ],
        [{ key: 'amenities', title: t('activity.alerts.amenities'), value: amenitiesText(alert) }],
      ],
    };
  }

  return {
    title: getAlertTitle(alert).title,
    rows: [
      categoryAndOperation,
      location,
      [
        {
          key: 'price',
          title: alert.operationType === 'RENT' ? t('activity.alerts.rentUpTo') : t('activity.alerts.priceUpTo'),
          value: priceText(alert),
        },
        {
          key: 'size',
          title: t('activity.alerts.size'),
          value: alert.areaSize ? t('activity.unit.area', { value: alert.areaSize }) : NOT_SET,
        },
      ],
      [{ key: 'amenities', title: t('activity.alerts.amenities'), value: amenitiesText(alert) }],
    ],
  };
}
