import { render } from '@testing-library/react-native';

import PriceToggleField from '../PriceToggleField';

const props = {
  showPrice: true,
  onTogglePrice: jest.fn(),
  price: '50000',
  onChangePrice: jest.fn(),
  testID: 'toggle-price',
};

describe('PriceToggleField', () => {
  beforeEach(() => jest.clearAllMocks());

  it('has its switch for an individual', async () => {
    const screen = await render(<PriceToggleField {...props} />);
    expect(screen.getByTestId('toggle-price')).toBeTruthy();
  });

  it('has no switch when the price must be stated (QA: an office hid it and the save failed)', async () => {
    const screen = await render(<PriceToggleField {...props} locked />);
    expect(screen.queryByTestId('toggle-price')).toBeNull();
    expect(screen.getByTestId('input-price').props.value).toBe('50000');
  });

  it('turns a hidden price back on when locked (an ad saved before the rule)', async () => {
    const onTogglePrice = jest.fn();
    await render(
      <PriceToggleField {...props} showPrice={false} onTogglePrice={onTogglePrice} locked />,
    );
    expect(onTogglePrice).toHaveBeenCalledWith(true);
  });
});
