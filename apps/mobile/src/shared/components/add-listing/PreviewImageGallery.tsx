import { Image } from 'expo-image';
import { ScrollView, Text, View } from 'react-native';

import { t } from '@/shared/i18n';
import { LAYOUT_DIR, TEXT_DIR } from '@/shared/utils/rtlText';

interface PreviewImageGalleryProps {
  images: string[];
}

export default function PreviewImageGallery({
  images,
}: PreviewImageGalleryProps) {
  return (
    <View className="w-full">
      <Text
        className="pb-2 font-cairo-medium text-xs text-[#979797]"
        style={TEXT_DIR}
      >
        {t('companyApp.photos')}
      </Text>
      {images.length > 0 ? (
        <Image
          source={{ uri: images[0] }}
          className="h-52 w-full rounded-2xl"
          contentFit="cover"
          cachePolicy="memory-disk"
        />
      ) : (
        <Image
          source={require('@/assets/images/no-image.png')}
          className="h-52 w-full rounded-2xl"
          contentFit="cover"
          cachePolicy="memory-disk"
        />
      )}

      {images.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mt-3"
          contentContainerStyle={{ flexDirection: LAYOUT_DIR === 'rtl' ? 'row-reverse' : 'row', gap: 10 }}
        >
          {images.slice(1).map((uri, idx) => (
            <Image
              key={idx}
              source={{ uri }}
              className="h-16 w-16 rounded-xl border border-gray-100"
              contentFit="cover"
              cachePolicy="memory-disk"
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}
