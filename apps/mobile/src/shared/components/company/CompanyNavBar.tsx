import { Feather } from '@expo/vector-icons';
import { TouchableOpacity, View } from 'react-native';

import ProfileOptionsButton, {
  type ProfileOption,
} from '@/shared/components/profile/ProfileOptionsButton';
import { t } from '@/shared/i18n';
import { BACK_CHEVRON } from '@/shared/utils/rtlText';

interface CompanyNavBarProps {
  onBack: () => void;
  onOpenReport: () => void;
  // Blocking the account behind the profile; absent hides the option
  onToggleBlock?: () => void;
  blocked?: boolean;
  onShareProfile?: () => void;
  // More options of the page's own (Business Stories D1 «شارك تفضيلاتي»)
  extraOptions?: ProfileOption[];
}

export default function CompanyNavBar({
  onBack,
  onOpenReport,
  onToggleBlock,
  blocked = false,
  onShareProfile,
  extraOptions = [],
}: CompanyNavBarProps) {
  // The profile's own ⋮ menu (ProfileOptionsMenu)
  const options: ProfileOption[] = [
    // Only when the page can share: a no-op here was a dead tap (QA)
    ...(onShareProfile
      ? [
          {
            key: 'share',
            label: t('company.shareProfile'),
            icon: 'share-2' as const,
            onPress: onShareProfile,
          },
        ]
      : []),
    ...extraOptions,
    {
      key: 'report',
      label: t('company.reportCompany'),
      icon: 'flag',
      destructive: true,
      onPress: onOpenReport,
    },
    ...(onToggleBlock
      ? [
          {
            key: 'block',
            label: blocked ? t('company.unblockCompany') : t('company.blockCompany'),
            icon: blocked ? ('user-check' as const) : ('user-x' as const),
            destructive: !blocked,
            onPress: onToggleBlock,
          },
        ]
      : []),
  ];

  return (
    <View className="flex-row items-center justify-between border-b border-gray-100 px-5 py-3">
      <TouchableOpacity
        activeOpacity={0.7}
        testID="profile-back"
        accessibilityLabel={t('common.back')}
        onPress={onBack}
        className="h-9 w-9 items-center justify-center rounded-full"
      >
        <Feather name={BACK_CHEVRON} size={22} color="#111111" />
      </TouchableOpacity>

      <ProfileOptionsButton options={options} />
    </View>
  );
}
