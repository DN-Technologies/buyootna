import { Image } from 'expo-image';
import { TouchableOpacity, View } from 'react-native';

import AppLogo from '@/shared/components/ui/AppLogo';
import { MIRROR_IN_LTR } from '@/shared/utils/rtlText';

interface ForgotPasswordHeaderProps {
  onBack: () => void;
}

export const ForgotPasswordHeader: React.FC<ForgotPasswordHeaderProps> = ({
  onBack,
}) => {
  return (
    <View>
      {/* Header Back Button */}
      <View className="mr-auto w-min">
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onBack}
          className="px-6 py-4"
        >
          <Image
            source={require('@/assets/icons/arrow-back.svg')}
            style={{ width: 12, height: 16, ...MIRROR_IN_LTR }}
          />
        </TouchableOpacity>
      </View>

      <View className="mx-auto h-16 w-16 items-center justify-center">
        <AppLogo width={64} height={64} fill="#0B2239" />
      </View>
    </View>
  );
};
