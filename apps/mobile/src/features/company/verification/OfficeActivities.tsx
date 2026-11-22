import { Text, TouchableOpacity, View } from 'react-native';

import { CheckboxOffIcon, CheckboxOnIcon } from '@/assets/icons/company-add';

// An office's النشاط on «طلب التوثيق» (QA: offices got the contractors'
// list — تشطيبات، بناء…). Sent as one text, «، »-joined.
export const OFFICE_ACTIVITIES = [
  'إدارة أملاك الغير',
  'بيع وشراء وتأجير',
  'تقييم عقاري',
] as const;

const SEPARATOR = '، ';

export const joinActivities = (activities: string[]) =>
  OFFICE_ACTIVITIES.filter((a) => activities.includes(a)).join(SEPARATOR);

export const splitActivities = (text?: string | null): string[] =>
  OFFICE_ACTIVITIES.filter((a) => (text ?? '').includes(a));

export const toggleActivity = (activities: string[], activity: string) =>
  activities.includes(activity)
    ? activities.filter((a) => a !== activity)
    : [...activities, activity];

interface Props {
  selected: string[];
  onToggle: (activity: string) => void;
}

/** The three office activities as checkboxes (one or more). */
export default function OfficeActivities({ selected, onToggle }: Props) {
  return (
    <View testID="office-activities" className="gap-1">
      {OFFICE_ACTIVITIES.map((activity) => {
        const checked = selected.includes(activity);
        return (
          <TouchableOpacity
            key={activity}
            testID={`office-activity-${activity}`}
            accessibilityRole="checkbox"
            accessibilityState={{ checked }}
            accessibilityLabel={activity}
            activeOpacity={0.7}
            onPress={() => onToggle(activity)}
            className="h-10 flex-row items-center gap-2 px-1"
          >
            {checked ? <CheckboxOnIcon /> : <CheckboxOffIcon />}
            <Text
              className={`flex-1 font-cairo-medium text-[14px] leading-[21px] ${
                checked ? 'text-[#15304D]' : 'text-[#111111]'
              }`}
              style={{ writingDirection: 'rtl' }}
            >
              {activity}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
