import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';
import type { IdentityType } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { pickCoverImage, type PickedImage, takeCoverPhoto } from '@/shared/utils/pickImage';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import ProfileCover from './ProfileCover';

/**
 * «صورة الغلاف» while editing: a new pick, or «إزالة الغلاف», held until
 * save rides the profile's multipart PATCH (`cover` / `removeCover`).
 */
export function useCoverEdit(currentUrl?: string | null) {
  const [file, setFile] = useState<PickedImage | null>(null);
  const [removed, setRemoved] = useState(false);
  const shownUri = file?.uri ?? (removed ? null : (currentUrl ?? null));

  const choose = async (from: 'library' | 'camera') => {
    const picked = from === 'library' ? await pickCoverImage() : await takeCoverPhoto();
    if (picked) {
      setFile(picked);
      setRemoved(false);
    }
  };

  return {
    shownUri,
    dirty: !!file || (removed && !!currentUrl),
    open: () =>
      showAlert(t('profile.cover.title'), t('profile.cover.hint'), [
        { text: t('profile.cover.library'), onPress: () => void choose('library') },
        { text: t('profile.cover.camera'), onPress: () => void choose('camera') },
        ...(shownUri
          ? [
              {
                text: t('profile.cover.remove'),
                style: 'destructive' as const,
                onPress: () => {
                  setFile(null);
                  setRemoved(true);
                },
              },
            ]
          : []),
        { text: t('common.cancel'), style: 'cancel' as const },
      ]),
    /** Adds the cover's part to the profile form, if it changed. */
    appendTo: (form: FormData) => {
      if (file) {
        form.append('cover', {
          uri: file.uri,
          name: file.name || 'cover.jpg',
          type: file.mimeType || 'image/jpeg',
        } as unknown as Blob);
      } else if (removed && currentUrl) {
        form.append('removeCover', 'true');
      }
    },
  };
}

/** The cover at the top of edit profile, with a camera badge to change it. */
export default function CoverPicker({
  uri,
  type,
  onPress,
}: {
  uri: string | null;
  // Without a cover: this kind of account's default one
  type?: IdentityType;
  onPress: () => void;
}) {
  return (
    <View className="mb-4 mt-2 gap-2">
      <Text
        className="font-cairo-semibold text-[14px] text-[#111111]"
        style={TEXT_DIR}
      >
        {t('profile.cover.title')}
      </Text>
      <TouchableOpacity
        testID="cover-picker"
        accessibilityRole="button"
        accessibilityLabel={t('profile.cover.change')}
        activeOpacity={0.85}
        onPress={onPress}
        className="overflow-hidden rounded-[12px]"
      >
        {/* Always shown at 3:1 here, so the person sees how it will look */}
        <ProfileCover uri={uri} type={type} bandHeight={0} alwaysRatio testID="cover-preview">
          {!uri && !type ? (
            <View className="absolute inset-0 items-center justify-center">
              <Text className="font-cairo-medium text-[13px] text-white/80">
                {t('profile.cover.add')}
              </Text>
            </View>
          ) : null}
          <View className="absolute bottom-2 left-2 h-9 w-9 items-center justify-center rounded-full bg-black/55">
            <Feather name="camera" size={17} color="#FFFFFF" />
          </View>
        </ProfileCover>
      </TouchableOpacity>
    </View>
  );
}
