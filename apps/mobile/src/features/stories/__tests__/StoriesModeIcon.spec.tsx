import { render } from '@testing-library/react-native';

import StoriesModeIcon from '../components/StoriesModeIcon';
import { useStoriesIndicator } from '../hooks/useStoriesIndicator';

jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('@react-navigation/native', () => ({ useIsFocused: () => true }));
jest.mock('../hooks/useStoriesIndicator', () => ({ useStoriesIndicator: jest.fn() }));

const mockState = useStoriesIndicator as jest.Mock;

describe('StoriesModeIcon', () => {
  it('shows the plain dashed circle with nothing new (or the flag off)', async () => {
    mockState.mockReturnValue('none');
    const screen = await render(<StoriesModeIcon open={false} />);
    expect(screen.getByTestId('stories-plain-icon')).toBeTruthy();
    expect(screen.queryByTestId('stories-new-icon')).toBeNull();
  });

  it.each(['animate', 'static'] as const)('shows the ring and dot when %s', async (state) => {
    mockState.mockReturnValue(state);
    const screen = await render(<StoriesModeIcon open />);
    expect(screen.getByTestId('stories-new-icon')).toBeTruthy();
    expect(screen.getByTestId('stories-new-dot')).toBeTruthy();
    expect(mockState).toHaveBeenLastCalledWith(true);
  });
});
