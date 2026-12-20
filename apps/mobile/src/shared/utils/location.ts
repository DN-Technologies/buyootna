import { tidyAddress } from './placeAddress';

// A place saved as a raw map pin ("29.37643,47.98654"): company sign-up used
// to store the coordinates instead of the address name
const COORDINATES = /^\s*-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?\s*$/;

export const isCoordinates = (text?: string | null): boolean =>
  !!text && COORDINATES.test(text);

/**
 * A location fit to show people: the address, area first, or '' for bare
 * coordinates.
 */
export const readableLocation = (text?: string | null): string =>
  text && !isCoordinates(text) ? tidyAddress(text) : '';

// نبذة عن الشركة / المكتب: the longest the app and the API accept
export const ABOUT_MAX_LENGTH = 300;

/**
 * A request's place on its card: the area alone. Requests are saved as
 * «المحافظة - المنطقة» (owner: show only the area); anything else, e.g. an
 * older «الكويت», is shown as it is.
 */
export function areaOfLocation(location?: string | null): string {
  const value = location?.trim() ?? '';
  const at = value.lastIndexOf(' - ');
  return at >= 0 ? value.slice(at + 3).trim() || value : value;
}

/** «مناطق تقديم الخدمة»: the whole of Kuwait (owner: «كل المناطق» was wrong). */
// i18n-ok: stored and sent as it is; shown through placeName()
export const ALL_GOVERNORATES = 'كل المحافظات';
// i18n-ok: older stored values
const OLD_ALL_GOVERNORATES = ['كل المناطق', 'جميع مناطق الكويت'];

/** A saved service area, with an older whole-of-Kuwait label renamed. */
export function normalizeServiceAreas(value?: string | null): string {
  const v = value?.trim() ?? '';
  return OLD_ALL_GOVERNORATES.includes(v) ? ALL_GOVERNORATES : v;
}
