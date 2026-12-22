import type { SelectionItem } from '@/shared/components/filters/SelectionDrawer';
import { t } from '@/shared/i18n';

export type OperationType = 'sale' | 'rent' | 'exchange';

export const OPERATION_OPTIONS: { id: OperationType; label: string }[] = [
  { id: 'sale', label: t('property.dealTab.sale') },
  { id: 'rent', label: t('property.dealTab.rent') },
  { id: 'exchange', label: t('property.dealTab.exchange') },
];

export const CATEGORY_OPTIONS: SelectionItem[] = [
  { id: 'residential', label: t('discover.category.residential') },
  { id: 'commercial', label: t('discover.category.commercial') },
  { id: 'investment', label: t('discover.category.investment') },
  { id: 'apartment', label: t('discover.category.apartment') },
  { id: 'house', label: t('discover.category.house') },
  { id: 'villa', label: t('discover.category.villa') },
  { id: 'land', label: t('discover.category.land') },
  { id: 'building', label: t('discover.category.building') },
  { id: 'chalet', label: t('discover.category.chalet') },
  // Owner (2026-12-09); the API matches by the upper-cased id
  { id: 'industrial', label: t('sharedUi.filters.industrial') },
  { id: 'jakhour', label: t('discover.category.jakhour') },
];

export const AMENITIES_OPTIONS: SelectionItem[] = [
  { id: 'pool', label: t('activity.amenity.pool') },
  { id: 'garage', label: t('sharedUi.filters.garage') },
  { id: 'elevator', label: t('activity.amenity.elevator') },
  { id: 'garden', label: t('activity.amenity.garden') },
  { id: 'maid_room', label: t('activity.amenity.maidRoom') },
  { id: 'central_ac', label: t('activity.amenity.centralAc') },
  { id: 'security', label: t('activity.amenity.security') },
  { id: 'furnished', label: t('activity.amenity.furnished') },
];

export interface AlertPropertiesState {
  operationType: OperationType;
  governorate: SelectionItem | null;
  area: SelectionItem | null;
  category: SelectionItem | null;
  price: string;
  rentValue: string;
  areaSize: string;
  rooms: number;
  baths: number;
  floors: number;
  requestYear: string;
  requiredYear: string;
  amenities: SelectionItem[];
}

export const DEFAULT_ALERT_PROPERTIES_STATE: AlertPropertiesState = {
  operationType: 'sale',
  governorate: null,
  area: null,
  category: null,
  price: '',
  rentValue: '',
  areaSize: '',
  rooms: 0,
  baths: 0,
  floors: 0,
  requestYear: '',
  requiredYear: '',
  amenities: [],
};
