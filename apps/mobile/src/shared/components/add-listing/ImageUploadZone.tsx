import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Text, TouchableOpacity, View } from 'react-native';

import SectionTitle from '@/shared/components/add-listing/SectionTitle';
import { SafeImage } from '@/shared/components/ui/SafeImage';
import { useAdImageLimit } from '@/shared/hooks/properties/useAdImageLimit';
import { t } from '@/shared/i18n';
import { useListingStore } from '@/shared/store/useListingStore';
import { showAlert } from '@/shared/utils/alert';
import { shrinkPhotos } from '@/shared/utils/pickImage';
import { TEXT_DIR } from '@/shared/utils/rtlText';
import { uploadFormatsHint } from '@/shared/utils/uploadHint';

export default function ImageUploadZone() {
  const { images, addImages, removeImage, adLevel } = useListingStore();
  // The ad type's package decides it: عادي 5, مميز 15 (was a flat 10, QA)
  const maxImages = useAdImageLimit(adLevel);
  const limitMessage =
    adLevel === 'premium'
      ? t('sharedUi.listing.imageLimitFeatured', { n: maxImages })
      : t('sharedUi.listing.imageLimitRegular', { n: maxImages });
  const remainingSlots = Math.max(0, maxImages - images.length);
  const hasReachedLimit = remainingSlots === 0;
  // Switching to a type with a lower limit leaves photos to remove
  const overBy = Math.max(0, images.length - maxImages);

  const handlePickImages = async () => {
    if (hasReachedLimit) {
      showAlert(t('sharedUi.listing.maxPhotosTitle'), limitMessage, [{ text: t('common.ok') }]);
      return;
    }

    try {
      // The system photo picker needs no permission (iOS 11+, Android):
      // asking for one left a denied user stuck with no way on (QA)
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        quality: 0.8,
        selectionLimit: remainingSlots,
      });

      if (!result.canceled && result.assets) {
        // Defensive clamp in case the native picker ever returns more than
        // the requested selectionLimit -- never let the store exceed the limit.
        // Shrunk before they're kept, so the upload and every view is light
        const selectedUris = await shrinkPhotos(
          result.assets.slice(0, remainingSlots),
        );
        addImages(selectedUris);

        if (result.assets.length > remainingSlots) {
          showAlert(t('sharedUi.listing.maxPhotosTitle'), limitMessage, [{ text: t('common.ok') }]);
        }
      }
    } catch (error) {
      console.error('Image picker error:', error);
      showAlert(t('common.error'), t('discover.quote.pickFailed'), [
        { text: t('common.ok') },
      ]);
    }
  };

  return (
    <View className="w-full" style={{ gap: 16 }}>
      <SectionTitle>{t('companyApp.photos')}</SectionTitle>
      <Text
        testID="image-limit"
        className={`font-cairo-medium text-[13px] ${overBy > 0 ? 'text-[#DC2626]' : 'text-[#6B6A6A]'}`}
        style={TEXT_DIR}
      >
        {overBy > 0
          ? `${limitMessage} ${t('sharedUi.listing.removeToContinue', { count: overBy })}`
          : t('sharedUi.listing.photosOf', { n: images.length, max: maxImages })}
      </Text>

      {/* --- Selected Images Previews --- */}
      {images.length > 0 && (
        <View className="flex-row flex-wrap gap-3">
          {images.map((uri, index) => (
            <View
              key={index}
              className="relative h-[90px] w-[90px] overflow-hidden rounded-xl border border-gray-200"
            >
              <SafeImage
                source={{ uri }}
                style={{ width: 90, height: 90 }}
                contentFit="cover"
              />

              {/* Remove Button */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => removeImage(index)}
                className="absolute right-1 top-1 z-10 h-6 w-6 items-center justify-center rounded-full bg-red-500 shadow-sm"
              >
                <Feather name="x" size={14} color="white" />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {/* --- Dashed Upload Card --- */}
      {hasReachedLimit ? (
        <View className="w-full items-center justify-center rounded border border-dashed border-[#D7D7D7] bg-gray-50 px-6 py-4">
          <Text className="text-center font-cairo-medium text-[13px] text-[#94A3B8]">
            {limitMessage}
          </Text>
        </View>
      ) : (
        <TouchableOpacity
          testID="image-dropzone"
          activeOpacity={0.75}
          onPress={handlePickImages}
          className="w-full items-center justify-center rounded border border-dashed border-[#D7D7D7] bg-white px-6 py-4"
          style={{ gap: 8 }}
        >
          <View className="h-12 w-12 items-center justify-center rounded-full bg-[#F5F7F9]">
            <Image
              source={require('@/assets/icons/add-listing/file-arrow-up.svg')}
              style={{ width: 24, height: 24 }}
              contentFit="contain"
            />
          </View>
          <Text className="text-center font-cairo-medium text-sm text-[#111111]">
            <Text className="font-cairo-bold text-[#15304D]">{t('officeApp.profile.tapHere')}</Text> {t('officeApp.profile.toUpload')}
          </Text>
          <Text className="text-center font-cairo-medium text-xs text-[#6B6A6A]" style={TEXT_DIR}>
            {uploadFormatsHint()}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
