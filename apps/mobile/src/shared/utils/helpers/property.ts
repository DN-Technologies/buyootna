import { Share } from 'react-native';

import { t } from '@/shared/i18n';

import { propertyLink } from './siteLinks';

/**
 * When an ad went live: its latest publish or republish, falling back to
 * creation for APIs that predate publishedAt.
 */
export const publishedDate = (p: {
  publishedAt?: string | null;
  createdAt?: string;
}): string | undefined => p.publishedAt ?? p.createdAt;

export const formatTimeAgo = (dateStr: string): string => {
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return t('property.posted.justNow');
    if (diffMins < 60) return t('property.posted.minutes', { diffMins });
    if (diffHours < 24) return t('property.posted.hours', { diffHours });
    return t('property.posted.days', { diffDays });
  } catch {
    return t('property.posted.aWhileAgo');
  }
};

export const getArabicTypeLabel = (type?: string | null): string => {
  if (!type) return '';
  const key = type.toUpperCase();
  switch (key) {
    case 'SALE':
      return t('property.forSale');
    case 'RENT':
      return t('property.forRent');
    case 'EXCHANGE':
      return t('property.forExchange');
    default:
      return type;
  }
};

export const getArabicCategoryLabel = (cat?: string | null): string => {
  if (!cat) return '';
  const key = cat.toUpperCase();
  switch (key) {
    case 'APARTMENT':
      return t('propertyCategories.category.apartment');
    case 'HOUSE':
      return t('propertyCategories.category.house');
    case 'VILLA':
      return t('propertyCategories.category.villa');
    case 'DUPLIX':
      return t('property.duplex');
    case 'LAND':
      return t('propertyCategories.category.land');
    case 'BUILDING':
      return t('propertyCategories.category.building');
    case 'OFFICE':
      return t('propertyCategories.category.office');
    case 'CHALET':
      return t('propertyCategories.category.chalet');
    case 'FARM':
      return t('propertyCategories.category.farm');
    case 'JAKHOUR':
      return t('propertyCategories.category.jakhour');
    case 'REST_HOUSE':
      return t('property.restHouse');
    case 'RESIDENTIAL':
      return t('property.residentialProperty');
    case 'COMMERCIAL':
      return t('property.commercialProperty');
    case 'INVESTMENT':
      return t('property.investmentProperty');
    case 'INDUSTRIAL':
      return t('property.industrialProperty');
    case 'COASTAL':
      return t('property.coastalProperty');
    case 'PRIVATE':
      return t('property.privateHousing');
    default:
      return cat;
  }
};

interface ShareablePropertyInfo {
  id: string;
  price: number | string;
  location: string;
  categoryLabel?: string | null;
  category?: string | null;
}

export const shareProperty = async (
  property: ShareablePropertyInfo,
): Promise<void> => {
  const title =
    property.categoryLabel || getArabicCategoryLabel(property.category) || t('property.fallbackName');
  try {
    await Share.share({
      title,
      message: t(
        'property.shareMessage',
        { title, price: property.price, location: property.location, link: propertyLink(property.id) },
      ),
    });
  } catch (error) {
    console.error('Error sharing property:', error);
  }
};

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

export const formatArabicDate = (dateStr?: string | Date | null): string => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    const day = d.getDate();
    const month = ARABIC_MONTHS[d.getMonth()];
    const year = d.getFullYear();
    return `${day} ${month} ${year}`;
  } catch {
    return '';
  }
};
