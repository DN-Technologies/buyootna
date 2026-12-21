import { Image } from 'expo-image';
import { Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

export interface RequestDetailsAttachmentsProps {
  images?: string[];
  totalAttachmentsCount?: number;
  onPhotoPress?: (index: number) => void;
}

export default function RequestDetailsAttachments({
  images = [],
  totalAttachmentsCount,
  onPhotoPress,
}: RequestDetailsAttachmentsProps) {
  // Only the client's own photos: no stock pictures when there are none
  // (they showed as if the client had sent them)
  if (images.length === 0) return null;
  const displayImages = images.slice(0, 3);
  const total = Math.max(images.length, totalAttachmentsCount ?? 0);
  // Three tiles; past three, the last shows «+N» for the ones not shown
  // (with exactly three, all three show, nothing covered)
  const extraCount = total > 3 ? total - 2 : 0;

  return (
    <View className="mt-4">
      {/* Section Title */}
      <Text
        testID="request-details-attachments-title"
        className="mb-2.5 font-cairo-bold text-[14px] text-[#111111]"
        style={TEXT_DIR}
      >
        {t('companyApp.requests.photos')}
      </Text>

      {/* Thumbnails Row (RTL order: Child 0 visual Right, Child 1 middle, Child 2 visual Left) */}
      <View className="flex-row items-center gap-2">
        {displayImages.map((uri, index) => {
          const isLastWithOverlay = index === 2 && extraCount > 0;
          return (
            <TouchableOpacity
              key={index}
              testID={`request-details-photo-${index}`}
              activeOpacity={0.8}
              onPress={() => onPhotoPress?.(index)}
              className="h-[74px] flex-1 overflow-hidden rounded-[6px] bg-[#ECECEC]"
            >
              <Image
                source={{ uri }}
                contentFit="cover"
                style={{ width: '100%', height: '100%' }}
                transition={200}
              />
              {isLastWithOverlay && (
                <View className="absolute inset-0 items-center justify-center bg-black/40">
                  <Text
                    testID="request-details-photo-extra-count"
                    className="font-cairo-medium text-[16px] text-white"
                  >
                    +{extraCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
