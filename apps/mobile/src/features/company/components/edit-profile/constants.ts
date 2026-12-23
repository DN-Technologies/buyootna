import { GOVERNORATES } from '@/shared/utils/data/locations';
import { ALL_GOVERNORATES } from '@/shared/utils/location';

export const KUWAIT_ACTIVITIES = [
  'تشطيبات،بناء،ديكور،كهرباء', // i18n-ok: a saved activity
  'مقاولات عامة وبناء', // i18n-ok: a saved activity
  'أعمال صحية وسباكة', // i18n-ok: a saved activity
  'تكييف وتبريد', // i18n-ok: a saved activity
  'تصميم داخلي وديكور', // i18n-ok: a saved activity
  'صيانة مباني', // i18n-ok: a saved activity
  'عقارات وتطوير عقاري', // i18n-ok: a saved activity
];

// مناطق تقديم الخدمة: all of Kuwait, or a governorate -- the same
// governorates as the rest of the app (the companies filter matches them)
export const ALL_KUWAIT = ALL_GOVERNORATES;
export const KUWAIT_AREAS = [
  ALL_KUWAIT,
  ...GOVERNORATES.map((governorate) => governorate.label),
];
