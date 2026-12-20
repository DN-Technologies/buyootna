import { Feather } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { useRouter } from 'expo-router';
import { TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/shared/i18n';
import { MIRROR_IN_LTR } from '@/shared/utils/rtlText';

interface ProfileNavBarProps {
  onBack?: () => void;
  onMore?: () => void;
}

export default function ProfileNavBar({ onBack, onMore }: ProfileNavBarProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handleBack = onBack || (() => router.back());

  return (
    <View
      style={{ flexDirection: 'row', paddingTop: insets.top + 4 }}
      className="w-full flex-row items-center justify-between bg-white px-5 pb-4"
    >
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={handleBack}
        className="p-2"
        accessibilityRole="button"
        accessibilityLabel={t('common.back')}
      >
        <ExpoImage
          source={require('@/assets/icons/arrow-back.svg')}
          style={{ width: 10, height: 14, tintColor: '#111111', ...MIRROR_IN_LTR }}
          contentFit="contain"
        />
      </TouchableOpacity>

      {/* No options on your own profile */}
      {onMore && (
        <TouchableOpacity
          testID="profile-options"
          activeOpacity={0.8}
          onPress={onMore}
          className="p-2"
          accessibilityRole="button"
          accessibilityLabel={t('common.more')}
        >
          <Feather name="more-vertical" size={20} color="#111111" />
        </TouchableOpacity>
      )}
    </View>
  );
}
