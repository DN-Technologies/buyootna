import { fireEvent, render } from '@testing-library/react-native';

import { openInMaps } from '@/shared/utils/openInMaps';

import CompanyHeaderCard from '../CompanyHeaderCard';

jest.mock('@/shared/utils/openInMaps', () => ({ openInMaps: jest.fn() }));

const company = {
  id: 'c1',
  name: 'ارتكشتر الهندسية',
  rating: 0,
  reviewsCount: 0,
  servicesCount: 1,
  projectsCount: 0,
  location: 'الشرق، قطعة 5',
  latitude: 29.37,
  longitude: 47.98,
} as never;

const renderCard = (over: object = {}) =>
  render(
    <CompanyHeaderCard
      company={{ ...(company as object), ...over } as never}
    />,
  );

describe('CompanyHeaderCard', () => {
  beforeEach(() => jest.clearAllMocks());

  // Owner: the blue tick was the wrong badge
  it("a verified company shows the app's «موثق» seal", async () => {
    const { getByTestId } = await renderCard({ isVerified: true });
    expect(getByTestId('verified-badge').props.accessibilityLabel).toBe('موثق');
  });

  it('an unverified company shows no badge', async () => {
    const { queryByTestId } = await renderCard({ isVerified: false });
    expect(queryByTestId('verified-badge')).toBeNull();
  });

  // Owner: «التخصص» right under the company name
  it('shows the specialty right under the name', async () => {
    const { getByTestId, toJSON } = await renderCard({ specialty: 'مكتب هندسي' });
    expect(getByTestId('company-specialty')).toHaveTextContent('مكتب هندسي');
    const text = JSON.stringify(toJSON());
    expect(text.indexOf('ارتكشتر الهندسية')).toBeLessThan(text.indexOf('مكتب هندسي'));
    expect(text.indexOf('مكتب هندسي')).toBeLessThan(text.indexOf('لا توجد تقييمات بعد'));
  });

  it('no specialty line without one', async () => {
    const { queryByTestId } = await renderCard({ specialty: null });
    expect(queryByTestId('company-specialty')).toBeNull();
  });

  // Owner: the address opens the map at the company
  it('the address opens the map at its point', async () => {
    const { getByTestId } = await renderCard();
    await fireEvent.press(getByTestId('company-location'));
    expect(openInMaps).toHaveBeenCalledWith('الشرق، قطعة 5', 29.37, 47.98);
  });

  it('without a point, the map searches the address', async () => {
    const { getByTestId } = await renderCard({ latitude: null, longitude: null });
    await fireEvent.press(getByTestId('company-location'));
    expect(openInMaps).toHaveBeenCalledWith('الشرق، قطعة 5', null, null);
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
