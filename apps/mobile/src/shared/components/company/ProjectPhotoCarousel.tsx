import { Image } from 'expo-image';
import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';

import { t } from '@/shared/i18n';

interface ProjectPhotoCarouselProps {
  images: string[];
  width: number;
  height: number;
  testID?: string;
  // A tap on a photo (the details screen opens it full screen); without
  // it the photos only swipe
  onPressPhoto?: (index: number) => void;
}

/** A project's photos, swiped one at a time, with the Figma dots (a long one for the current photo). */
export default function ProjectPhotoCarousel({
  images,
  width,
  height,
  testID,
  onPressPhoto,
}: ProjectPhotoCarouselProps) {
  const [index, setIndex] = useState(0);

  return (
    <View testID={testID} style={{ width, height }} className="overflow-hidden rounded-[2px]">
      <FlatList
        data={images}
        keyExtractor={(uri, i) => `${i}-${uri}`}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) =>
          setIndex(Math.round(Math.abs(e.nativeEvent.contentOffset.x) / width))
        }
        renderItem={({ item, index: i }) => {
          const photo = (
            <Image
              source={{ uri: item }}
              contentFit="cover"
              cachePolicy="memory-disk"
              style={{ width, height }}
            />
          );
          return onPressPhoto ? (
            <Pressable
              testID={testID ? `${testID}-photo-${i}` : undefined}
              accessibilityRole="imagebutton"
              accessibilityLabel={t('company.photoNumber', { number: i + 1 })}
              onPress={() => onPressPhoto(i)}
            >
              {photo}
            </Pressable>
          ) : (
            photo
          );
        }}
      />
      {images.length > 1 && (
        <View
          pointerEvents="none"
          className="absolute bottom-[11px] w-full flex-row items-center justify-center gap-1"
        >
          {images.map((uri, i) => (
            <View
              key={`${i}-${uri}`}
              className={`h-[6px] rounded-full ${
                i === index ? 'w-4 bg-white' : 'w-[6px] bg-white/60'
              }`}
            />
          ))}
        </View>
      )}
    </View>
  );
}
