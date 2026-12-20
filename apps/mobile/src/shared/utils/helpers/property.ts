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

    if (diffMins < 1) return t('الآن');
    if (diffMins < 60) return t('منذ {{diffMins}} دقيقة', { diffMins });
    if (diffHours < 24) return t('منذ {{diffHours}} ساعة', { diffHours });
    return t('منذ {{diffDays}} يوم', { diffDays });
  } catch {
    return t('منذ فترة');
  }
};

export const getArabicTypeLabel = (type?: string | null): string => {
  if (!type) return '';
  const key = type.toUpperCase();
  switch (key) {
    case 'SALE':
      return t('للبيع');
    case 'RENT':
      return t('للإيجار');
    case 'EXCHANGE':
      return t('للبدل');
    default:
      return type;
  }
};

export const getArabicCategoryLabel = (cat?: string | null): string => {
  if (!cat) return '';
  const key = cat.toUpperCase();
  switch (key) {
    case 'APARTMENT':
      return t('شقة', { context: 'category' });
    case 'HOUSE':
      return t('بيت', { context: 'category' });
    case 'VILLA':
      return t('فيلا', { context: 'category' });
    case 'DUPLIX':
      return t('دوبلكس');
    case 'LAND':
      return t('أرض', { context: 'category' });
    case 'BUILDING':
      return t('عمارة', { context: 'category' });
    case 'OFFICE':
      return t('مكتب', { context: 'category' });
    case 'CHALET':
      return t('شاليه', { context: 'category' });
    case 'FARM':
      return t('مزرعة', { context: 'category' });
    case 'JAKHOUR':
      return t('جاخور', { context: 'category' });
    case 'REST_HOUSE':
      return t('استراحة');
    case 'RESIDENTIAL':
      return t('عقار سكني');
    case 'COMMERCIAL':
      return t('عقار تجاري');
    case 'INVESTMENT':
      return t('عقار استثماري');
    case 'INDUSTRIAL':
      return t('عقار صناعي');
    case 'COASTAL':
      return t('عقار ساحلي');
    case 'PRIVATE':
      return t('سكن خاص');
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
    property.categoryLabel || getArabicCategoryLabel(property.category) || t('عقار');
  try {
    await Share.share({
      title,
      message: t(
        'شاهد هذا العقار على بيوتنا:\n{{title}}\nالسعر: {{price}} د.ك\nالموقع: {{location}}\nالرابط: {{link}}',
        { title, price: property.price, location: property.location, link: propertyLink(property.id) },
      ),
    });
  } catch (error) {
    console.error('Error sharing property:', error);
  }
};

const ARABIC_MONTHS = [
  t('يناير'),
  t('فبراير'),
  t('مارس'),
  t('أبريل'),
  t('مايو'),
  t('يونيو'),
  t('يوليو'),
  t('أغسطس'),
  t('سبتمبر'),
  t('أكتوبر'),
  t('نوفمبر'),
  t('ديسمبر'),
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
