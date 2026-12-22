import { fireEvent, render } from '@testing-library/react-native';
import { Platform, StyleSheet } from 'react-native';

import InlineDropdown from '../InlineDropdown';

// QA: on Android «مجال التخصص» showed 5 options and its list didn't scroll.
// Android sends no touches to a child outside its parent's bounds, so the
// list is laid out in the flow there; iOS keeps it over the next fields
describe('InlineDropdown list position', () => {
  const realOS = Platform.OS;
  afterEach(() => {
    Platform.OS = realOS;
  });

  const options = Array.from({ length: 12 }, (_, i) => ({
    id: `o${i}`,
    label: `خيار ${i}`,
  }));

  const listStyle = async (os: 'ios' | 'android') => {
    Platform.OS = os;
    const screen = await render(
      <InlineDropdown
        testID="field"
        title="مجال التخصص"
        placeholder="اختر"
        options={options}
        value=""
        onChange={jest.fn()}
      />,
    );
    await fireEvent.press(screen.getByTestId('field'));
    const list = screen.getByTestId('field-list');
    return { screen, style: StyleSheet.flatten(list.props.style) };
  };

  it('is in the flow on Android, so it scrolls and every option can be tapped', async () => {
    const { screen, style } = await listStyle('android');
    expect(style.position).toBeUndefined();
    expect(screen.getByTestId('field-o11')).toBeTruthy();
    // Every option in the flow: the screen or sheet around it scrolls
    expect(screen.getByTestId('field-list').props.children.props.className).not.toContain('max-h-80');
  });

  it('hangs over the next fields on iOS, as before', async () => {
    const { style } = await listStyle('ios');
    expect(style).toMatchObject({ position: 'absolute', top: 50 });
  });
});
