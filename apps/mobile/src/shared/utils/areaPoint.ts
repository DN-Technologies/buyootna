import { AREA_CENTRES } from '@/shared/utils/data/areaCentres';
import { AREAS, GOVERNORATES } from '@/shared/utils/data/locations';
import { looseArabic } from '@/shared/utils/placeAddress';

export interface AreaPoint {
  latitude: number;
  longitude: number;
  zoom: number;
  // false: the area's centre isn't known, so this is its governorate (or
  // the country) and the place can only be searched by name
  isArea: boolean;
}

// The middle of each governorate's populated areas (areaCentres.ts)
const GOVERNORATE_CENTRES: Record<string, [number, number]> = {
  capital: [29.341, 47.981],
  hawally: [29.297, 48.038],
  ahmadi: [29.085, 48.122],
  jahra: [29.31, 47.711],
  farwaniya: [29.281, 47.924],
  mubarak_alkabeer: [29.219, 48.075],
};
const KUWAIT: AreaPoint = {
  latitude: 29.31,
  longitude: 47.85,
  zoom: 7.5,
  isArea: false,
};

/**
 * Where an ad's «المحافظة - المنطقة» is, for an ad with no map point: the
 * area's centre, else its governorate, else Kuwait. Never another area.
 */
export function areaPoint(location?: string | null): AreaPoint {
  const parts = (location ?? '').split(/\s-\s|[،,]/).map(looseArabic);
  const named = (label: string) => parts.includes(looseArabic(label));
  const inGovernorates = GOVERNORATES.filter((g) => named(g.label));

  // Some names exist in two governorates: the named one wins. A lone name
  // shared by a governorate and an area («الفروانية») is the area
  const search = inGovernorates.length ? inGovernorates : GOVERNORATES;
  const rest = parts.filter(
    (p) => !inGovernorates.some((g) => looseArabic(g.label) === p),
  );
  const areas = search.flatMap((g) => AREAS[g.id] ?? []);
  const area =
    areas.find((a) => rest.includes(looseArabic(a.label))) ??
    (rest.length === 0 ? areas.find((a) => named(a.label)) : undefined);
  const centre = area && AREA_CENTRES[area.id];
  if (centre) {
    return { latitude: centre[0], longitude: centre[1], zoom: 12.5, isArea: true };
  }

  const governorate = inGovernorates[0] && GOVERNORATE_CENTRES[inGovernorates[0].id];
  return governorate
    ? { latitude: governorate[0], longitude: governorate[1], zoom: 10, isArea: false }
    : KUWAIT;
}
