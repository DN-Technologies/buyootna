import { fireEvent, render } from '@testing-library/react-native';

import { openInMaps } from '@/shared/utils/openInMaps';

import OfficeHeaderCard from '../OfficeHeaderCard';

jest.mock('@/shared/utils/openInMaps', () => ({ openInMaps: jest.fn() }));

const office = {
  id: 'o1',
  name: 'التميز',
  rating: 0,
  reviewsCount: 0,
  listingsCount: 0,
  servicesCount: 0,
  location: 'الشرق، قطعة 1، شارع ابو عبيدة بن الجراح',
  latitude: 29.38,
  longitude: 47.99,
};

const renderCard = (over: object = {}) =>
  render(<OfficeHeaderCard office={{ ...office, ...over } as never} />);

describe('OfficeHeaderCard location', () => {
  beforeEach(() => jest.clearAllMocks());

  // QA: the office's address wasn't tappable, as the company's is
  it('the address opens the map at the office pin', async () => {
    const { getByTestId } = await renderCard();
    await fireEvent.press(getByTestId('office-location'));
    expect(openInMaps).toHaveBeenCalledWith(office.location, 29.38, 47.99);
  });

  it('an office without a pin yet gets its address searched', async () => {
    const { getByTestId } = await renderCard({ latitude: null, longitude: null });
    await fireEvent.press(getByTestId('office-location'));
    expect(openInMaps).toHaveBeenCalledWith(office.location, null, null);
  });

  it('no location row without an address', async () => {
    const { queryByTestId } = await renderCard({ location: undefined });
    expect(queryByTestId('office-location')).toBeNull();
  });

  // QA: a long address ran past the card, its second line on the left
  it('a long address wraps inside the card, from the right', async () => {
    const address =
      'الشويخ الصناعية - قطعة 1 - شارع 26 - مجمع الحياه - محل رقم 15 الكويت';
    const { getByText } = await renderCard({ location: address });
    const text = getByText(address);
    expect(String(text.props.className).split(' ')).toContain('shrink');
    expect(text.props.style).toMatchObject({ writingDirection: 'rtl' });
  });
});
