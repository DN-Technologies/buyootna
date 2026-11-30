import { act, render } from '@testing-library/react-native';
import { Text } from 'react-native';

import MapCardPresence from '../MapCardPresence';

let mockReducedMotion = false;
jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual('react-native-reanimated/mock'),
  useReducedMotion: () => mockReducedMotion,
}));

beforeEach(() => {
  mockReducedMotion = false;
});

describe('MapCardPresence', () => {
  it('shows its card while visible', async () => {
    const screen = await render(
      <MapCardPresence visible testID="presence">
        <Text>card</Text>
      </MapCardPresence>,
    );
    expect(screen.getByText('card')).toBeTruthy();
  });

  it('draws nothing while hidden', async () => {
    const screen = await render(
      <MapCardPresence visible={false}>
        <Text>card</Text>
      </MapCardPresence>,
    );
    expect(screen.queryByText('card')).toBeNull();
  });

  it('keeps the last card for the exit, then removes it', async () => {
    const screen = await render(
      <MapCardPresence visible>
        <Text>first</Text>
      </MapCardPresence>,
    );
    await act(async () => {
      screen.rerender(
        <MapCardPresence visible={false}>
          <Text>other</Text>
        </MapCardPresence>,
      );
    });
    // The mock finishes the exit at once; the card that was shown is gone
    expect(screen.queryByText('first')).toBeNull();
    expect(screen.queryByText('other')).toBeNull();
  });

  it('with Reduce Motion shows and removes without animating', async () => {
    mockReducedMotion = true;
    const screen = await render(
      <MapCardPresence visible={false}>
        <Text>card</Text>
      </MapCardPresence>,
    );
    expect(screen.queryByText('card')).toBeNull();
    await act(async () => {
      screen.rerender(
        <MapCardPresence visible>
          <Text>card</Text>
        </MapCardPresence>,
      );
    });
    expect(screen.getByText('card')).toBeTruthy();
    await act(async () => {
      screen.rerender(
        <MapCardPresence visible={false}>
          <Text>card</Text>
        </MapCardPresence>,
      );
    });
    expect(screen.queryByText('card')).toBeNull();
  });
});
