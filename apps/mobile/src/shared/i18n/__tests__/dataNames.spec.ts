import arLocations from '../ar/locations.json';
import arPropertyCategories from '../ar/propertyCategories.json';
import arServiceCatalog from '../ar/serviceCatalog.json';
import enLocations from '../en/locations.json';
import enPropertyCategories from '../en/propertyCategories.json';
import enServiceCatalog from '../en/serviceCatalog.json';

type Lang = 'ar' | 'en';

// The data modules as they load in one language (t() is bound at load)
function load(lang: Lang) {
  let mods!: {
    catalog: typeof import('@/shared/data/serviceCatalog');
    places: typeof import('@/shared/utils/data/locations');
    categories: typeof import('@/shared/utils/data/propertyCategories');
  };
  jest.isolateModules(() => {
    jest.doMock('../language', () => ({
      ...jest.requireActual('../language'),
      language: lang,
    }));
    /* eslint-disable @typescript-eslint/no-require-imports -- loaded after the mock */
    mods = {
      catalog: require('@/shared/data/serviceCatalog'),
      places: require('@/shared/utils/data/locations'),
      categories: require('@/shared/utils/data/propertyCategories'),
    };
    /* eslint-enable @typescript-eslint/no-require-imports */
  });
  return mods;
}

const ARABIC = /[\u0600-\u06FF]/;
const en = load('en');
const ar = load('ar');

const catalogValues = [
  ...new Set([
    ...en.catalog.SERVICE_CATALOG.flatMap((s) => [s.specialty, ...s.types]),
    en.catalog.ALL_TYPES,
    en.catalog.OTHER_TYPE,
  ]),
];
const places = [
  ...en.places.GOVERNORATES,
  ...Object.values(en.places.AREAS).flat(),
];
const categoryLabels = [
  ...new Set([
    ...en.categories.PROPERTY_CATEGORIES.map((c) => c.label),
    ...en.categories.LAND_USES.map((u) => u.label),
  ]),
];

describe('English names of the services catalogue', () => {
  it('has one, without Arabic, for every specialty and request type', () => {
    for (const value of catalogValues) {
      const name = en.catalog.serviceName(value);
      expect([value, name]).toEqual([value, expect.not.stringMatching(ARABIC)]);
    }
    // ar/serviceCatalog.json holds each stored value once, under an English key
    expect(Object.values(arServiceCatalog).sort()).toEqual([...catalogValues].sort());
  });

  it('shows English in the pickers but keeps the Arabic as the value', () => {
    const specialty = en.catalog.SPECIALTY_OPTIONS.find((o) => o.id === 'التشطيب');
    expect(specialty).toEqual({ id: 'التشطيب', label: 'Finishing' });
    expect(en.catalog.SPECIALTY_OPTIONS.map((o) => o.id)).toEqual(en.catalog.SPECIALTIES);

    const types = en.catalog.requestTypeOptions('الهدم');
    expect(types.map((o) => o.id)).toEqual(['هدم كلي', 'هدم جزئي', 'نقل الأنقاض', 'تجهيز الموقع', 'اخرى']);
    expect(types.map((o) => o.label)).toEqual([
      'Full demolition',
      'Partial demolition',
      'Debris removal',
      'Site preparation',
      'Other',
    ]);
  });

  it('sends and matches the same Arabic in both languages', () => {
    for (const mods of [en, ar]) {
      expect(mods.catalog.ALL_TYPES).toBe('الكل');
      expect(mods.catalog.OTHER_TYPE).toBe('اخرى');
      expect(mods.catalog.typesToSend('الهدم', ['هدم كلي', 'اخرى'])).toEqual(['هدم كلي', 'اخرى']);
      expect(mods.catalog.typesToSend('مقاول عام', ['الكل'])).toEqual([]);
      expect(mods.catalog.specialtyOfType('عشب صناعي')).toBe('تنسيق الحدائق');
    }
    expect(en.catalog.SERVICE_CATALOG).toEqual(ar.catalog.SERVICE_CATALOG);
  });

  it('is the Arabic itself in Arabic', () => {
    for (const value of catalogValues) expect(ar.catalog.serviceName(value)).toBe(value);
    expect(ar.catalog.SPECIALTY_OPTIONS.every((o) => o.label === o.id)).toBe(true);
  });
});

describe('English names of the governorates and areas', () => {
  it('has one, without Arabic, for every governorate and area', () => {
    for (const item of places) {
      const name = en.places.placeName(item);
      expect([item.id, name]).toEqual([item.id, expect.not.stringMatching(ARABIC)]);
      expect(en.places.placeName(item.label)).toBe(name);
    }
    expect(Object.values(arLocations).sort()).toEqual(
      [...new Set(places.map((p) => p.label))].sort(),
    );
  });

  it('keeps the Arabic labels and ids, and shows them in Arabic', () => {
    expect(en.places.GOVERNORATES).toEqual(ar.places.GOVERNORATES);
    expect(en.places.AREAS).toEqual(ar.places.AREAS);
    expect(en.places.placeName({ id: 'hawally_2', label: 'السالمية' })).toBe('Salmiya');
    for (const item of places) expect(ar.places.placeName(item)).toBe(item.label);
  });
});

describe('English names of the property categories', () => {
  it('has one, without Arabic, for every category, land use and rental status', () => {
    for (const label of categoryLabels) {
      expect([label, en.categories.categoryName(label)]).toEqual([
        label,
        expect.not.stringMatching(ARABIC),
      ]);
    }
    for (const status of en.categories.RENTAL_STATUSES) {
      expect(en.categories.rentalStatusName(status)).not.toMatch(ARABIC);
    }
  });

  it('keeps ids, API values and labels, and shows Arabic in Arabic', () => {
    expect(en.categories.PROPERTY_CATEGORIES).toEqual(ar.categories.PROPERTY_CATEGORIES);
    expect(en.categories.RENTAL_STATUSES).toEqual(['مؤجرة بالكامل', 'مؤجرة جزئياً', 'غير مؤجرة']);
    expect(en.categories.categoryName('مكتب')).toBe('Office');
    expect(en.categories.categoryName('غير معروف')).toBe('غير معروف');
    for (const label of categoryLabels) expect(ar.categories.categoryName(label)).toBe(label);
    for (const status of ar.categories.RENTAL_STATUSES) {
      expect(ar.categories.rentalStatusName(status)).toBe(status);
    }
  });
});

describe('the data files', () => {
  it('have the same English keys in Arabic and English', () => {
    const keys = (o: object): string[] =>
      Object.entries(o).flatMap(([k, v]) =>
        typeof v === 'string' ? [k] : keys(v).map((sub) => `${k}.${sub}`),
      );
    expect(keys(enServiceCatalog)).toEqual(keys(arServiceCatalog));
    expect(keys(enLocations)).toEqual(keys(arLocations));
    expect(keys(enPropertyCategories)).toEqual(keys(arPropertyCategories));
    for (const key of keys(arServiceCatalog)) expect(key).toMatch(/^[a-z][a-zA-Z0-9]*$/);
  });

  it('show a value outside the lists as it is', () => {
    expect(en.catalog.serviceName('خدمة جديدة')).toBe('خدمة جديدة');
    expect(en.places.placeName('منطقة جديدة')).toBe('منطقة جديدة');
  });
});
