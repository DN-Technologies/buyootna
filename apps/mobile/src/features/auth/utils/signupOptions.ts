import { t } from '@/shared/i18n';
import { placeName } from '@/shared/utils/data/locations';
import { ALL_GOVERNORATES } from '@/shared/utils/location';

// Stored and sent as they are (Arabic), shown through their labels below
// i18n-ok: licence activities are saved as these Arabic values
export const LICENSE_ACTIVITIES = ['تشطيبات', 'بناء', 'ديكور', 'كهرباء', 'سباكة', 'تكييف'];

// i18n-ok: service areas are saved as these Arabic governorate names
export const SERVICE_AREAS = [ALL_GOVERNORATES, 'العاصمة', 'حولي', 'الفروانية', 'الأحمدي', 'الجهراء', 'مبارك الكبير'];

const ACTIVITY_LABELS: Record<string, string> = {
  [LICENSE_ACTIVITIES[0]]: t('auth.licenseActivity.finishing'),
  [LICENSE_ACTIVITIES[1]]: t('auth.licenseActivity.construction'),
  [LICENSE_ACTIVITIES[2]]: t('auth.licenseActivity.decor'),
  [LICENSE_ACTIVITIES[3]]: t('auth.licenseActivity.electrical'),
  [LICENSE_ACTIVITIES[4]]: t('auth.licenseActivity.plumbing'),
  [LICENSE_ACTIVITIES[5]]: t('auth.licenseActivity.airConditioning'),
};

/** A licence activity as the user reads it; an unknown one as it is. */
export const licenseActivityName = (value: string): string =>
  ACTIVITY_LABELS[value] ?? value;

/** A service area as the user reads it: «كل المحافظات» or a governorate. */
export const serviceAreaName = (value: string): string =>
  value === ALL_GOVERNORATES ? t('auth.business.allGovernorates') : placeName(value);
