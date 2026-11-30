import { fireEvent, render } from '@testing-library/react-native';

import { AnimatedPin, ClusterPin, CompanyPin, ExchangePin, PricePin, splitPrice } from '../MapPins';

let mockReducedMotion = false;
jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual('react-native-reanimated/mock'),
  useReducedMotion: () => mockReducedMotion,
}));

// Figma 5210:104348 / 104657 / 105514
describe('map pins', () => {
  it('splits «150,000 د.ك» into its amount and currency', () => {
    expect(splitPrice('150,000 د.ك')).toEqual({ amount: '150,000', currency: 'د.ك' });
  });

  it('draws the price pill and reports a tap', async () => {
    const press = jest.fn();
    const screen = await render(<PricePin testID="pin" label="150,000 د.ك" selected={false} onPress={press} />);
    expect(screen.getByText('150,000')).toBeTruthy();
    expect(screen.getByText('د.ك')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('pin'));
    expect(press).toHaveBeenCalledTimes(1);
  });

  it('labels a بدل pin «بدل»', async () => {
    const screen = await render(<ExchangePin selected onPress={jest.fn()} />);
    expect(screen.getByText('بدل')).toBeTruthy();
  });

  it("shows a company's name without a logo, and its rating with one star", async () => {
    const screen = await render(<CompanyPin name="مسار" rating="4.5 ★" selected={false} onPress={jest.fn()} />);
    expect(screen.getByText('مسار')).toBeTruthy();
    // Older API builds sent the star in the text; it is drawn once
    expect(screen.getByText('4.5')).toBeTruthy();
  });

  it('reads «N+», and «شركة» under it on شركات', async () => {
    const screen = await render(<ClusterPin count={18} companies onPress={jest.fn()} />);
    expect(screen.getByText('18+')).toBeTruthy();
    expect(screen.getByText('شركة')).toBeTruthy();
    const plain = await render(<ClusterPin count={7} onPress={jest.fn()} />);
    expect(plain.queryByText('شركة')).toBeNull();
  });

  it.each([false, true])('AnimatedPin shows its pin and passes a tap through (reduced motion: %s)', async (reduced) => {
    mockReducedMotion = reduced;
    const press = jest.fn();
    const screen = await render(
      <AnimatedPin selected={false} index={3} anchorTop>
        <PricePin testID="pin" label="150,000 د.ك" selected={false} onPress={press} />
      </AnimatedPin>,
    );
    expect(screen.getByText('150,000')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('pin'));
    expect(press).toHaveBeenCalledTimes(1);
    // Becoming selected re-renders it without trouble
    await screen.rerender(
      <AnimatedPin selected index={3} anchorTop>
        <PricePin testID="pin" label="150,000 د.ك" selected onPress={press} />
      </AnimatedPin>,
    );
    expect(screen.getByText('150,000')).toBeTruthy();
    mockReducedMotion = false;
  });
});
