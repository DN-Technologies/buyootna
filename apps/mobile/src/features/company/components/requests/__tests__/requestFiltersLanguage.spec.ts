import { EMPTY_REQUEST_FILTERS, toRequestListFilters } from '../RequestFilterSheet';

// Phase 3 (labels used as data): the list was filtered by the label shown,
// which is English in English; requests store the catalogue's Arabic
describe('toRequestListFilters in English', () => {
  it('sends the Arabic specialty and type, not their English labels', () => {
    expect(
      toRequestListFilters({
        ...EMPTY_REQUEST_FILTERS,
        specialty: { id: 'التشطيب', label: 'Finishing' },
        type: { id: 'تشطيب شقة', label: 'Apartment finishing' },
      }),
    ).toEqual({ specialty: 'التشطيب', type: 'تشطيب شقة' });
  });
});
