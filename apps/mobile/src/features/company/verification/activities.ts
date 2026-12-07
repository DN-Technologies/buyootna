// An office's النشاط on «طلب التوثيق» (QA: offices got the contractors'
// list — تشطيبات، بناء…). Sent as one text, «، »-joined.
export const OFFICE_ACTIVITIES = [
  'إدارة أملاك الغير',
  'بيع وشراء وتأجير',
  'تقييم عقاري',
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
