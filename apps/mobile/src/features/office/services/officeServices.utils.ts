import { t } from '@/shared/i18n';
/** The card's icon, by what the service is about (Figma 11120:179704). */
export function officeServiceIcon(type: string): number {
  // i18n-ok: the saved type is Arabic
  if (type.includes('بدل')) {
    return require('@/assets/icons/office-services/exchange.svg');
  }
  // i18n-ok: the saved type is Arabic
  if (type.includes('ايجار')) {
    return require('@/assets/icons/office-services/rent.svg');
  }
  return require('@/assets/icons/office-services/buy.svg');
}

/** «1 خدمة نشطة»: how many the office's profile shows. */
export function activeServicesLabel(count: number): string {
  return t('officeApp.services.active', { count });
}

/** A saved office service type («البحث عن عقار للايجار»…), in the app's language. */
export function serviceTypeName(type: string): string {
  const names: Record<string, string> = {
    // i18n-ok: the saved types, matched to their names
    'البحث عن عقار للايجار': t('officeApp.serviceType.rent'),
    // i18n-ok: as above
    'البحث عن عقار للبيع': t('officeApp.serviceType.sale'),
    // i18n-ok: as above
    'البحث عن عقار للبدل': t('officeApp.serviceType.exchange'),
  };
  return names[type] ?? type;
}
