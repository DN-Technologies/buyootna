import { Feather } from '@expo/vector-icons';
import { TouchableOpacity, View } from 'react-native';

import { showAlert } from '@/shared/utils/alert';

interface OfficeNavBarProps {
  onBack: () => void;
  onOpenReport: () => void;
  // Blocking the account behind the profile; absent hides the option
  onToggleBlock?: () => void;
  blocked?: boolean;
  onShareProfile?: () => void;
}

export default function OfficeNavBar({
  onBack,
  onOpenReport,
  onToggleBlock,
  blocked = false,
  onShareProfile,
}: OfficeNavBarProps) {
  const handleShowOptions = () => {
    showAlert('خيارات', '', [
      // Only when the page can share: a no-op here was a dead tap (QA)
      ...(onShareProfile
        ? [{ text: 'مشاركة الملف الشخصي', onPress: onShareProfile }]
        : []),
      {
        text: 'إبلاغ عن المكتب',
        style: 'destructive',
        onPress: onOpenReport,
      },
      ...(onToggleBlock
        ? [
            {
              text: blocked ? 'إلغاء حظر المكتب' : 'حظر المكتب',
              style: blocked ? ('default' as const) : ('destructive' as const),
              onPress: onToggleBlock,
            },
          ]
        : []),
      { text: 'إلغاء', style: 'cancel' },
    ]);
  };

  return (
    <View className="flex-row items-center justify-between border-b border-gray-100 px-5 py-3">
      <TouchableOpacity
        activeOpacity={0.7}
        testID="profile-back"
        accessibilityLabel="رجوع"
        onPress={onBack}
        className="h-9 w-9 items-center justify-center rounded-full"
      >
        <Feather name="chevron-right" size={22} color="#111111" />
      </TouchableOpacity>

      <TouchableOpacity
        activeOpacity={0.7}
        testID="profile-options"
        accessibilityLabel="خيارات"
        onPress={handleShowOptions}
        className="h-9 w-9 items-center justify-center rounded-full"
      >
        <Feather name="more-vertical" size={20} color="#111111" />
      </TouchableOpacity>
    </View>
  );
}
