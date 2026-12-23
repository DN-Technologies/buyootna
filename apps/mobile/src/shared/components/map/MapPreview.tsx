import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';

import { MAPBOX_ACCESS_TOKEN } from '@/shared/components/map/picker/config';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { areaPoint } from '@/shared/utils/areaPoint';
import { mapsUrl } from '@/shared/utils/openInMaps';
import { openUrlThrottled } from '@/shared/utils/openUrl';

// The preview can't be panned or zoomed (a tap opens the maps app), so it's
// a static Mapbox image rather than a live map: a live map fetched its tiles
// again on every visit to an ad, while the image is cached in memory and on
// disk and shows straight away on the next visit.
const PREVIEW_HEIGHT = 160;
// The card's side padding (px-5 on each side)
const PREVIEW_SIDE_PADDING = 40;
const PREVIEW_ZOOM = 13.5;

/**
 * Static map around a point, sized for the card. With `areaZoom` (the ad has
 * no exact point) it shows the area at that zoom, without a pin.
 */
export function staticMapUrl(
  latitude: number,
  longitude: number,
  width: number,
  areaZoom?: number,
): string {
  // Rounded so tiny float noise doesn't miss the cache (5 dp is about 1 m)
  const lng = longitude.toFixed(5);
  const lat = latitude.toFixed(5);
  // The Static Images API caps each side at 1280
  const w = Math.min(Math.max(Math.round(width), 100), 1280);
  return (
    'https://api.mapbox.com/styles/v1/mapbox/light-v11/static/' +
    (areaZoom === undefined ? `pin-s+15304d(${lng},${lat})/` : '') +
    `${lng},${lat},${areaZoom ?? PREVIEW_ZOOM},0/` +
    `${w}x${PREVIEW_HEIGHT}@2x` +
    `?attribution=false&logo=false&access_token=${MAPBOX_ACCESS_TOKEN}`
  );
}

export interface MapPreviewProps {
  location: string;
  latitude?: number | null;
  longitude?: number | null;
  onPress?: () => void;
}

export default function MapPreview({
  location,
  latitude,
  longitude,
  onPress,
}: MapPreviewProps) {
  // No point on the ad: its area's real map (owner: it was a picture of the
  // world, and tapping it did nothing)
  const hasCoords =
    typeof latitude === 'number' && typeof longitude === 'number';
  const area = hasCoords ? null : areaPoint(location);
  const { width: screenWidth } = useWindowDimensions();
  // Offline or a failed request: a plain card, still opening the maps app
  const [mapFailed, setMapFailed] = useState(false);

  const handlePress = () => {
    if (onPress) {
      onPress();
      return;
    }

    const url = hasCoords
      ? mapsUrl(location, latitude, longitude)
      : area?.isArea
        ? mapsUrl(location, area.latitude, area.longitude)
        // i18n-ok: the maps app query, in Arabic like the address
        : mapsUrl(location.includes('الكويت') ? location : `${location}، الكويت`);
    if (url) {
      openUrlThrottled(url).catch(() => {
        showAlert(t('common.error'), t('sharedUi.map.openFailed'));
      });
    }
  };

  return (
    <View className="px-5">
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={handlePress}
        className="h-[160px] w-full items-center justify-center overflow-hidden rounded-3xl border border-gray-200 bg-gray-50"
      >
        {!mapFailed && (
          <Image
            testID="map-preview-image"
            source={{
              uri: staticMapUrl(
                area?.latitude ?? latitude!,
                area?.longitude ?? longitude!,
                screenWidth - PREVIEW_SIDE_PADDING,
                area?.zoom,
              ),
            }}
            style={StyleSheet.absoluteFillObject}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={150}
            onError={() => setMapFailed(true)}
          />
        )}

        {/* Center Overlay Pill */}
        <View className="flex-row items-center rounded-full bg-white/95 px-5 py-2.5">
          <Text className="mr-2 font-cairo-bold text-sm text-[#15304D]">
            {area ? t('sharedUi.map.areaOnMap') : t('companyApp.requests.onMap')}
          </Text>
          <Feather name="map-pin" size={16} color="#15304D" />
        </View>

        {/* Expand Icon - Bottom Left */}
        <View className="absolute bottom-3 left-3 h-8 w-8 items-center justify-center rounded-xl bg-[#15304D] shadow-sm">
          <Feather name="maximize-2" size={16} color="#fff" />
        </View>
      </TouchableOpacity>
    </View>
  );
}
