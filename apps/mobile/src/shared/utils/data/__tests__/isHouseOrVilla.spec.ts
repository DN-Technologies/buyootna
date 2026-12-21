import { isHouseOrVilla } from '../propertyCategories';

// Phase 3 (labels used as data): the cards' house icon read the Arabic label
describe('isHouseOrVilla', () => {
  it("goes by the API's category, whatever the label says", () => {
    expect(isHouseOrVilla('HOUSE', 'House')).toBe(true);
    expect(isHouseOrVilla('VILLA', 'Villa')).toBe(true);
    expect(isHouseOrVilla('APARTMENT', 'بيت')).toBe(false);
  });

  it('falls back to the Arabic label without a known category', () => {
    expect(isHouseOrVilla(undefined, 'بيت')).toBe(true);
    expect(isHouseOrVilla(null, 'فيلا')).toBe(true);
    expect(isHouseOrVilla('DUPLIX', 'شقة')).toBe(false);
    expect(isHouseOrVilla(undefined, 'عمارة')).toBe(false);
    expect(isHouseOrVilla(undefined, undefined)).toBe(false);
  });
});
