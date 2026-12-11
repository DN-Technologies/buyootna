import { areaPoint } from '../areaPoint';
import { AREA_CENTRES } from '../data/areaCentres';
import { AREAS } from '../data/locations';

describe('areaPoint', () => {
  it("is the area's centre", () => {
    const [latitude, longitude] = AREA_CENTRES.farwaniya_11;
    expect(areaPoint('الفروانية - الرابية')).toEqual({
      latitude,
      longitude,
      zoom: 12.5,
      isArea: true,
    });
  });

  it('reads spelling variants, and a name shared with its governorate', () => {
    expect(areaPoint('حولي - السالميه')).toEqual(areaPoint('حولي - السالمية'));
    expect(areaPoint('حولي - السالمية').isArea).toBe(true);
    expect(areaPoint('الفروانية - الفروانية').isArea).toBe(true);
  });

  it('an area with no reliable centre: its governorate, never a guess', () => {
    const unknown = AREAS.farwaniya.find((a) => !AREA_CENTRES[a.id])!;
    const point = areaPoint(`الفروانية - ${unknown.label}`);
    expect(point).toMatchObject({ isArea: false, zoom: 10 });
  });

  it('anything else: Kuwait', () => {
    expect(areaPoint('الكويت')).toMatchObject({ isArea: false, zoom: 7.5 });
    expect(areaPoint(null).isArea).toBe(false);
  });

  it('every centre belongs to a listed area and is in Kuwait', () => {
    const ids = new Set(Object.values(AREAS).flat().map((a) => a.id));
    for (const [id, [lat, lng]] of Object.entries(AREA_CENTRES)) {
      expect(ids.has(id)).toBe(true);
      expect(lat).toBeGreaterThan(28.5);
      expect(lat).toBeLessThan(30.11);
      expect(lng).toBeGreaterThan(46.5);
      expect(lng).toBeLessThan(48.6);
    }
  });
});
