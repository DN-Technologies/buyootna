import { Text, View } from 'react-native';

import { VerifiedBadgeIcon } from '@/assets/icons/activity';
import { t } from '@/shared/i18n';
import type { formatPresence } from '@/shared/utils/helpers/activity';
import { TEXT_DIR } from '@/shared/utils/rtlText';

/**
 * A company's or an office's name with its «موثق» seal, and «نشط منذ …»
 * across from it. A long name wraps in the space left; the activity never
 * shrinks (QA: the name pushed it off the card, cut in the middle).
 */
export default function ProfileNameRow({
  name,
  isVerified,
  activity,
}: {
  name: string;
  isVerified?: boolean;
  // Null after a week of no activity
  activity: ReturnType<typeof formatPresence>;
}) {
  return (
    // Both start on the name's first line (24 high)
    <View className="flex-row items-start justify-between gap-2">
      <View testID="profile-name" className="flex-1 flex-row items-start gap-1.5">
        <Text
          className="shrink font-cairo-bold text-lg leading-[24px] text-[#111111]"
          style={TEXT_DIR}
        >
          {name}
        </Text>
        {isVerified && (
          // The app's «موثق» seal (owner: the blue tick was wrong)
          <View testID="verified-badge" accessibilityLabel={t('profile.verified')} className="mt-1 shrink-0">
            <VerifiedBadgeIcon size={16} />
          </View>
        )}
      </View>

      {activity && (
        <View
          testID="profile-activity"
          className="shrink-0 flex-row items-center gap-1.5 py-1"
        >
          {activity.isOnline && (
            <View className="h-2 w-2 rounded-full bg-[#22C55E]" />
          )}
          <Text
            numberOfLines={1}
            className={`font-cairo-medium text-xs leading-[16px] ${
              activity.isOnline ? 'text-[#15803D]' : 'text-[#6B6A6A]'
            }`}
          >
            {activity.label}
          </Text>
        </View>
      )}
    </View>
  );
}
