import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { EMPTY_HOME_FILTERS } from '@/features/individual/components/home/filter/homeFilter';
import { countMapFilters } from '@/features/individual/utils/mapFilters';

import AddPropertyFAB from '../AddPropertyFAB';
import { emptyMessage, EmptySearchSheet } from '../EmptySearchSheet';
import { CompanyPreviewCard, PropertyPreviewCard } from '../FloatingPreviewCards';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

const mockGetProperty = jest.fn();
const mockGetCompany = jest.fn();
jest.mock('@/shared/api/properties.service', () => ({
  propertiesService: { getPropertyById: (id: string) => mockGetProperty(id) },
}));
jest.mock('@/shared/api/company.service', () => ({
  companyService: { getCompanyDetails: (id: string) => mockGetCompany(id) },
}));
const mockToggle = jest.fn();
jest.mock('@/shared/hooks/properties/useFavorites', () => ({
  useFavorites: () => ({ isFavorited: () => false, toggleFavorite: mockToggle }),
}));
jest.mock('@/shared/hooks/providers/useProviderFavorites', () => ({
  useProviderFavorites: () => ({ isFavorited: () => false, toggleFavorite: jest.fn() }),
}));

const wrap = (ui: React.ReactElement) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {ui}
  </QueryClientProvider>
);

beforeEach(() => jest.clearAllMocks());

// Figma 211:50254 / 50270 / 50285 / 50262
describe('the map empty card', () => {
  it("says what's missing on each tab", () => {
    expect(emptyMessage('sell')).toBe('لا توجد عقارات للبيع في هذه المنطقة حالياً.');
    expect(emptyMessage('rent')).toBe('لا توجد بيوت للايجار في هذه المنطقة حالياً.');
    expect(emptyMessage('exchange')).toBe('لا توجد عقارات للبدل في هذه المنطقة حالياً.');
    expect(emptyMessage('company', 'تصميم هندسي')).toBe(
      'لا توجد شركات تصميم هندسي في هذه المنطقة حالياً.',
    );
  });

  it('offers «تعديل الفلاتر» and «عرض كل العقارات»', async () => {
    const modify = jest.fn();
    const all = jest.fn();
    const screen = await render(
      <EmptySearchSheet activeCategory="sell" onModifyFilters={modify} onShowAll={all} />,
    );
    await fireEvent.press(screen.getByText('تعديل الفلاتر'));
    await fireEvent.press(screen.getByText('عرض كل العقارات'));
    expect(modify).toHaveBeenCalledTimes(1);
    expect(all).toHaveBeenCalledTimes(1);
  });
});

describe('the map «إضافة» button', () => {
  it('opens the add choices', async () => {
    const open = jest.fn();
    const screen = await render(<AddPropertyFAB onPress={open} />);
    expect(screen.getByTestId('map-add')).toHaveTextContent('إضافة');
    await fireEvent.press(screen.getByTestId('map-add'));
    expect(open).toHaveBeenCalledTimes(1);
  });
});

// The red count on the filter button (211:51307)
describe('countMapFilters', () => {
  it('counts the place, each فئة and the price on بيع / ايجار', () => {
    expect(countMapFilters('sale', EMPTY_HOME_FILTERS)).toBe(0);
    expect(
      countMapFilters('sale', {
        ...EMPTY_HOME_FILTERS,
        governorateId: 'g',
        areaId: 'a',
        categories: ['APARTMENT'],
        maxPrice: '150,000',
      }),
    ).toBe(4);
  });

  it('counts the state and years on بدل, and only the place on شركات', () => {
    const f = {
      ...EMPTY_HOME_FILTERS,
      governorateId: 'g',
      exchangeCategory: 'LAND' as const,
      requestYear: '2021',
      requiredYear: '2023',
      categories: ['APARTMENT'],
    };
    expect(countMapFilters('exchange', f)).toBe(4);
    expect(countMapFilters(undefined, f)).toBe(1);
  });
});

// Figma 211:51067 / 211:50938: the tapped listing's own data
describe('PropertyPreviewCard', () => {
  it('shows the listing it loads (no placeholder text) and opens it', async () => {
    mockGetProperty.mockResolvedValue({
      id: 'p1',
      type: 'SALE',
      category: 'APARTMENT',
      isFeatured: true,
      price: 150000,
      areaSize: 200,
      beds: 3,
      baths: 2,
      location: 'السالمية',
      images: ['https://x/1.jpg'],
      host: { name: 'النور' },
    });
    const screen = await render(wrap(<PropertyPreviewCard propertyId="p1" />));
    await waitFor(() => expect(screen.getByTestId('map-card-property')).toBeTruthy());
    expect(mockGetProperty).toHaveBeenCalledWith('p1');
    expect(screen.getByText('150,000')).toBeTruthy();
    expect(screen.getByText('النور')).toBeTruthy();
    expect(screen.getByText('شقة للبيع • 200 م')).toBeTruthy();
    expect(screen.getByText('السالمية')).toBeTruthy();
    expect(screen.getByTestId('map-card-featured')).toHaveTextContent('مميز');
    await fireEvent.press(screen.getByTestId('map-card-heart'));
    expect(mockToggle).toHaveBeenCalledWith('p1');
    await fireEvent.press(screen.getByTestId('map-card-property'));
    expect(mockPush).toHaveBeenCalledWith('/property/p1');
  });

  it('shows the years on a بدل and no «مميز» when it is not featured', async () => {
    mockGetProperty.mockResolvedValue({
      id: 'p2',
      type: 'EXCHANGE',
      category: 'LAND',
      isFeatured: false,
      price: null,
      areaSize: 200,
      beds: null,
      baths: null,
      requestYear: 2021,
      requiredYear: 2023,
      location: 'الأحمدي',
      images: [],
      host: { name: 'مكتب' },
    });
    const screen = await render(wrap(<PropertyPreviewCard propertyId="p2" />));
    await waitFor(() => expect(screen.getByText('2021 مع 2023')).toBeTruthy());
    expect(screen.queryByTestId('map-card-featured')).toBeNull();
  });
});

// Figma 211:50645
describe('CompanyPreviewCard', () => {
  it('shows the company it loads and opens its profile', async () => {
    mockGetCompany.mockResolvedValue({
      id: 'c1',
      name: 'شركة البناء المتقن',
      services: [{ title: 'تشطيب' }, { title: 'تصميم داخلي' }],
      location: '',
      projectsCount: 85,
      logoUrl: 'https://x/l.png',
    });
    const screen = await render(wrap(<CompanyPreviewCard companyId="c1" />));
    await waitFor(() => expect(screen.getByTestId('map-card-company')).toBeTruthy());
    expect(screen.getByText('شركة البناء المتقن')).toBeTruthy();
    expect(screen.getByText('تشطيب • تصميم داخلي')).toBeTruthy();
    expect(screen.getByText('يخدم جميع المناطق')).toBeTruthy();
    expect(screen.getByText('85+')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('map-card-company'));
    expect(mockPush).toHaveBeenCalledWith('/company/c1');
  });
});
