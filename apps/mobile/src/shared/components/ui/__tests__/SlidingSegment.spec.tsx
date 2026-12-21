import { render } from '@testing-library/react-native';
import { Text } from 'react-native';

import SlidingSegment from '../SlidingSegment';

let mockDir: 'rtl' | 'ltr' = 'rtl';
jest.mock('@/shared/utils/rtlText', () => ({
  get LAYOUT_DIR() {
    return mockDir;
  },
}));

// Left to right on screen: the row is always laid out that way
async function order(dir: 'rtl' | 'ltr'): Promise<string[]> {
  mockDir = dir;
  const screen = await render(
    <SlidingSegment
      options={['first', 'second']}
      value="first"
      thumbStyle={{}}
      renderOption={(id) => <Text testID="option">{id}</Text>}
    />,
  );
  const shown = screen.getAllByTestId('option').map((o) => o.props.children);
  await screen.unmount();
  return shown;
}

it('puts the first option at the start: right in Arabic, left in English', async () => {
  expect(await order('rtl')).toEqual(['second', 'first']);
  expect(await order('ltr')).toEqual(['first', 'second']);
});
