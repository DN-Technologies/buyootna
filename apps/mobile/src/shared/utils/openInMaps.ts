import { Platform } from 'react-native';

import { openUrlThrottled } from '@/shared/utils/openUrl';

/**
 * The phone's maps app on a place: at its pin when the point is known,
 * otherwise searching its address (owner: a company's address opens the
 * map). Apple Maps on iOS, the default maps app on Android.
 */
export function mapsUrl(
  label: string,
  latitude?: number | null,
  longitude?: number | null,
): string | null {
  const q = encodeURIComponent(label.trim());
  const hasPoint =
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);
  if (!hasPoint && !q) return null;
  const ios = Platform.OS === 'ios';
  if (hasPoint) {
    const latLng = `${latitude},${longitude}`;
    return ios
      ? `maps://?q=${q || latLng}&ll=${latLng}`
      : `geo:${latLng}?q=${latLng}(${q})`;
  }
  return ios ? `maps://?q=${q}` : `geo:0,0?q=${q}`;
}

export function openInMaps(
  label: string,
  latitude?: number | null,
  longitude?: number | null,
): void {
  const url = mapsUrl(label, latitude, longitude);
  if (url) openUrlThrottled(url).catch(() => {});
}
