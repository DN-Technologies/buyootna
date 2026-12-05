import { render } from '@testing-library/react-native';
import React from 'react';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 20, bottom: 0, left: 0, right: 0 }),
}));

const load = (env?: string) => {
  const saved = process.env.EXPO_PUBLIC_APP_ENV;
  if (env) process.env.EXPO_PUBLIC_APP_ENV = env;
  else delete process.env.EXPO_PUBLIC_APP_ENV;
  let Badge!: React.ComponentType;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    Badge = require('../BetaBadge').default;
  });
  if (saved === undefined) delete process.env.EXPO_PUBLIC_APP_ENV;
  else process.env.EXPO_PUBLIC_APP_ENV = saved;
  return Badge;
};

describe('BetaBadge', () => {
  it('shows «BETA» in the Beta app', async () => {
    const Badge = load('beta');
    const { getByText, getByTestId } = await render(<Badge />);
    expect(getByTestId('beta-badge')).toBeTruthy();
    expect(getByText('BETA')).toBeTruthy();
  });

  it('renders nothing in the production app', async () => {
    const Badge = load();
    const { queryByTestId } = await render(<Badge />);
    expect(queryByTestId('beta-badge')).toBeNull();
  });
});
