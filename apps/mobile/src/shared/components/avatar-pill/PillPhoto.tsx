import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';
import type { IdentityType } from '@/shared/store/useAuthStore';
import { DEFAULT_AVATARS } from '@/shared/utils/defaultProfileImages';

import { PHOTO_SIZE } from './constants';

interface PillPhotoProps {
  avatarUrl: string | null | undefined;
  // No photo: this account's default picture (signed out: an individual's).
  // No type (the account is still loading): the person placeholder
  type?: IdentityType;
  open: boolean;
  onPress: () => void;
}

/** The profile photo: one tap opens / closes the pill, two switch profile. */
export default function PillPhoto({ avatarUrl, type, open, onPress }: PillPhotoProps) {
  return (
    <TouchableOpacity
      testID="avatar-pill-photo"
      accessibilityRole="button"
      accessibilityLabel={open ? t('common.close') : t('avatarPill.notificationsAndChats')}
      accessibilityHint={t('avatarPill.switchAccountHint')}
      activeOpacity={0.8}
      hitSlop={4}
      onPress={onPress}
    >
      <View
        className="items-center justify-center overflow-hidden rounded-full bg-[#F1F5F9]"
        style={{ width: PHOTO_SIZE, height: PHOTO_SIZE }}
      >
        {avatarUrl || type ? (
          <Image
            testID="avatar-pill-image"
            source={avatarUrl ? { uri: avatarUrl } : DEFAULT_AVATARS[type!]}
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
          />
        ) : (
          <Feather name="user" size={22} color="#94A3B8" />
        )}
      </View>
    </TouchableOpacity>
  );
}
