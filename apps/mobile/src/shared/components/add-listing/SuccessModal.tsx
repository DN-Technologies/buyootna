import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Modal, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/shared/i18n';
import { getIdentityHomeRoute } from '@/shared/navigation/getIdentityHomeRoute';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { useListingStore } from '@/shared/store/useListingStore';

export interface SuccessModalProps {
  visible: boolean;
  onClose: () => void;
  propertyId?: string | null;
}

// The green verified badge (Figma 622:21031): the app's success icon. The
// hand-drawn copy here ran past its box, so its sides were cut off (owner)
const SUCCESS_ICON = require('@/assets/icons/success-icon.svg');

export default function SuccessModal({
  visible,
  onClose,
  propertyId,
}: SuccessModalProps) {
  const router = useRouter();
  const activeIdentity = useAuthStore((state) => state.activeIdentity);
  const insets = useSafeAreaInsets();
  const resetForm = useListingStore((state) => state.resetForm);

  const handleReturnHome = () => {
    onClose();
    resetForm();
    router.replace(getIdentityHomeRoute(activeIdentity?.type));
  };

  const handleViewAd = () => {
    onClose();
    resetForm();
    if (propertyId) {
      router.replace(`/property/${propertyId}`);
    } else {
      router.replace(getIdentityHomeRoute(activeIdentity?.type));
    }
  };

  if (!visible) return null;

  return (
    <Modal
      transparent={true}
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/40">
        {/* --- Bottom Sheet Card matching Figma 622:21031 --- */}
        <View
          className="w-full items-center rounded-t-[24px] bg-white px-5 pt-3 pb-6"
          style={{ paddingBottom: Math.max(insets.bottom, 24) }}
        >
          {/* Top Handle Indicator */}
          <View className="mb-6 h-1 w-11 rounded-full bg-black/30" />

          {/* Scalloped Green Check Badge */}
          <View className="mb-4 items-center justify-center">
            <Image
              testID="ad-success-badge"
              source={SUCCESS_ICON}
              style={{ width: 74, height: 75 }}
            />
          </View>

          {/* Title & Subtitle */}
          <Text className="mb-2 text-center font-cairo-semibold text-[20px] text-[#111111]">
            {t('sharedUi.listing.added')}
          </Text>
          <Text className="mb-6 text-center font-cairo-medium text-[14px] leading-6 text-[#6B6A6A]">
            {t('sharedUi.listing.addedBody')}
          </Text>

          {/* Action Buttons */}
          <View className="w-full flex-col gap-3" style={{ gap: 10 }}>
            {/* 1. Primary View Ad Button */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleViewAd}
              className="h-[48px] w-full items-center justify-center rounded-[24px] bg-[#15304D]"
            >
              <Text className="font-cairo-semibold text-[14px] text-white">
                {t('stories.viewAd')}
              </Text>
            </TouchableOpacity>

            {/* 2. Secondary Return Home Button */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleReturnHome}
              className="h-[48px] w-full items-center justify-center rounded-[24px] border border-[#B28648] bg-white"
            >
              <Text className="font-cairo-semibold text-[14px] text-[#B28648]">
                {t('discover.backHome')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
