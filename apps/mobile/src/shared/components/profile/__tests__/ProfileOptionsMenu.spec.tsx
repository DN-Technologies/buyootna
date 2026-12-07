import { fireEvent, render } from '@testing-library/react-native';
import { Text } from 'react-native';

import ProfileOptionsMenu from '../ProfileOptionsMenu';

// A profile's ⋮ menu: its own white card, not the story's dark one (owner)
describe('ProfileOptionsMenu', () => {
  const items = (share = jest.fn()) => [
    { key: 'share', label: 'مشاركة الملف الشخصي', icon: <Text>s</Text>, onPress: share },
    { key: 'report', label: 'إبلاغ عن المكتب', icon: <Text>r</Text>, destructive: true, onPress: jest.fn() },
  ];

  it('in the app colours: dark text, report in the app red', async () => {
    const { getByText } = await render(
      <ProfileOptionsMenu visible top={100} items={items()} onClose={jest.fn()} />,
    );
    expect(getByText('مشاركة الملف الشخصي')).toHaveStyle({ color: '#111111' });
    expect(getByText('إبلاغ عن المكتب')).toHaveStyle({ color: '#D12121' });
  });

  // QA: «مشاركة الملف الشخصي» showed as «مشاركة الملف الشخ…»
  it('shows whole labels at 14px, never cut with «…»', async () => {
    const { getByText } = await render(
      <ProfileOptionsMenu visible top={100} items={items()} onClose={jest.fn()} />,
    );
    const label = getByText('مشاركة الملف الشخصي');
    expect(label.props.numberOfLines).toBeUndefined();
    expect(label).toHaveStyle({ fontSize: 14, lineHeight: 24 });
  });

  it('a row closes the menu, then acts', async () => {
    const share = jest.fn();
    const onClose = jest.fn();
    const { getByTestId } = await render(
      <ProfileOptionsMenu visible top={100} items={items(share)} onClose={onClose} />,
    );
    await fireEvent.press(getByTestId('profile-menu-share'));
    expect(onClose).toHaveBeenCalled();
    expect(share).toHaveBeenCalled();
  });
});
