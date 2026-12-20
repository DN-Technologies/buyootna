import { fireEvent, render } from '@testing-library/react-native';

import MapOverlayUI from '../MapOverlayUI';

const mockBack = jest.fn();
const mockReplace = jest.fn();
const mockCanGoBack = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({
    back: mockBack,
    replace: mockReplace,
    canGoBack: mockCanGoBack,
  }),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/shared/utils/data/locations', () => ({
  GOVERNORATES: [
    { id: 'g-hawalli', label: 'حولي' },
    { id: 'g-capital', label: 'العاصمة' },
  ],
  AREAS: { 'g-hawalli': [{ id: 'a-salmiya', label: 'السالمية' }] },
}));

const props = () => ({
  activeCategory: 'sell' as const,
  onCategoryChange: jest.fn(),
  governorateId: '',
  areaId: '',
  onGovernorateChange: jest.fn(),
  onAreaChange: jest.fn(),
  onOpenFilters: jest.fn(),
  activeFilters: 0,
});

// QA: the map from home had no way back (a dead end). The design's list
// switch is that way back now.
describe('MapOverlayUI list switch', () => {
  beforeEach(() => jest.clearAllMocks());

  it('goes back to the list the map was opened from', async () => {
    mockCanGoBack.mockReturnValue(true);
    const screen = await render(<MapOverlayUI {...props()} />);
    const list = screen.getByTestId('map-list-view');
    expect(list.props.accessibilityLabel).toBe('عرض القائمة');
    await fireEvent.press(list);
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('goes home when there is nothing to go back to (opened by a link)', async () => {
    mockCanGoBack.mockReturnValue(false);
    const screen = await render(<MapOverlayUI {...props()} />);
    await fireEvent.press(screen.getByTestId('map-list-view'));
    expect(mockReplace).toHaveBeenCalledWith('/(individual)/home');
  });
});

// Figma «Map filtter» 5210:104348
describe('MapOverlayUI header', () => {
  it('offers بيع / ايجار / بدل / شركات and switches tab', async () => {
    const p = props();
    const screen = await render(<MapOverlayUI {...p} />);
    for (const tab of ['بيع', 'ايجار', 'بدل', 'شركات']) {
      expect(screen.getByTestId(`map-tab-${tab}`)).toBeTruthy();
    }
    await fireEvent.press(screen.getByTestId('map-tab-شركات'));
    expect(p.onCategoryChange).toHaveBeenCalledWith('company');
  });

  it('shows how many filters are on (211:51307), and none when there are none', async () => {
    const p = props();
    const screen = await render(<MapOverlayUI {...p} activeFilters={4} />);
    expect(screen.getByTestId('map-filters-count')).toHaveTextContent('4');
    await fireEvent.press(screen.getByTestId('map-filters'));
    expect(p.onOpenFilters).toHaveBeenCalledTimes(1);

    const none = await render(<MapOverlayUI {...props()} />);
    expect(none.queryByTestId('map-filters-count')).toBeNull();
  });
});

// Figma 221:16943 / 221:17068
describe('MapOverlayUI المحافظة / المنطقة', () => {
  it('opens the governorate menu with «الكل» first and picks one', async () => {
    const p = props();
    const screen = await render(<MapOverlayUI {...p} />);
    await fireEvent.press(screen.getByTestId('map-chip-governorate'));
    expect(screen.getByTestId('map-menu-governorate-option-all')).toHaveTextContent('الكل');
    await fireEvent.press(screen.getByTestId('map-menu-governorate-option-g-hawalli'));
    expect(p.onGovernorateChange).toHaveBeenCalledWith('g-hawalli');
    expect(screen.queryByTestId('map-menu-governorate')).toBeNull();
  });

  it("keeps المنطقة shut until a governorate is chosen, then lists that governorate's areas", async () => {
    const p = props();
    const screen = await render(<MapOverlayUI {...p} />);
    await fireEvent.press(screen.getByTestId('map-chip-area'));
    expect(screen.queryByTestId('map-menu-area')).toBeNull();

    const chosen = await render(<MapOverlayUI {...p} governorateId="g-hawalli" />);
    expect(chosen.getByTestId('map-chip-governorate')).toHaveTextContent('حولي');
    await fireEvent.press(chosen.getByTestId('map-chip-area'));
    await fireEvent.press(chosen.getByTestId('map-menu-area-option-a-salmiya'));
    expect(p.onAreaChange).toHaveBeenCalledWith('a-salmiya');
  });

  it('on شركات (no filter sheet) the filter button opens المحافظة', async () => {
    const screen = await render(
      <MapOverlayUI {...props()} activeCategory="company" onOpenFilters={undefined} />,
    );
    await fireEvent.press(screen.getByTestId('map-filters'));
    expect(screen.getByTestId('map-menu-governorate')).toBeTruthy();
  });
});
