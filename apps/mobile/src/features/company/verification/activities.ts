import { serviceName } from '@/shared/data/serviceCatalog';
import { t } from '@/shared/i18n';
// An office's النشاط on «طلب التوثيق» (QA: offices got the contractors'
// list — تشطيبات، بناء…). Sent as one text, «، »-joined.
export const OFFICE_ACTIVITIES = [
  'إدارة أملاك الغير', // i18n-ok: saved
  'بيع وشراء وتأجير', // i18n-ok: saved
  'تقييم عقاري', // i18n-ok: saved
] as const;

const SEPARATOR = '، ';

/** The ticked activities as one text, in the list's order. */
export const joinActivities = (activities: string[]) =>
  OFFICE_ACTIVITIES.filter((a) => activities.includes(a)).join(SEPARATOR);

/** The activities a sent text names. */
export const splitActivities = (text?: string | null): string[] =>
  OFFICE_ACTIVITIES.filter((a) => (text ?? '').includes(a));

export const toggleActivity = (activities: string[], activity: string) =>
  activities.includes(activity)
    ? activities.filter((a) => a !== activity)
    : [...activities, activity];

const ACTIVITY_NAMES: Record<string, string> = {
  [OFFICE_ACTIVITIES[0]]: t('companyApp.activity.propertyManagement'),
  [OFFICE_ACTIVITIES[1]]: t('companyApp.activity.trading'),
  [OFFICE_ACTIVITIES[2]]: t('companyApp.activity.valuation'),
};

/** One activity in the app's language. */
export const activityName = (activity: string) => ACTIVITY_NAMES[activity] ?? activity;

/** A saved النشاط (office activities, or a company's specialty) to show. */
export const activityText = (text?: string | null): string => {
  if (!text) return '';
  const found = splitActivities(text);
  return found.length ? found.map(activityName).join(t('companyApp.verify.listSep')) : serviceName(text);
};
