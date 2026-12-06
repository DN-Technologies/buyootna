import { fireEvent, render } from '@testing-library/react-native';
import { BackHandler, Text } from 'react-native';

import StoryOptionsMenu from '../components/StoryOptionsMenu';

// QA: the story's ⋮ showed nothing until the story closed. WhatsApp style:
// a small menu inside the story, closed by a tap outside
describe('StoryOptionsMenu', () => {
  const items = (block = jest.fn(), report = jest.fn()) => [
    { key: 'block', label: 'حظر الحساب', icon: <Text>b</Text>, onPress: block },
    { key: 'report', label: 'إبلاغ عن القصة', icon: <Text>r</Text>, destructive: true, onPress: report },
  ];

  it('lists the rows in order, the destructive one in red', async () => {
    const { getByText } = await render(
      <StoryOptionsMenu visible top={100} items={items()} onClose={jest.fn()} />,
    );
    expect(getByText('حظر الحساب')).toHaveStyle({ color: '#FFFFFF' });
    expect(getByText('إبلاغ عن القصة')).toHaveStyle({ color: '#FF6B6B' });
  });

  // Owner: on a profile the menu is in the app's colours, not the story's dark
  it('the light menu (profiles): a white card, dark text, the app red', async () => {
    const { getByText } = await render(
      <StoryOptionsMenu visible top={100} items={items()} onClose={jest.fn()} tone="light" />,
    );
    expect(getByText('حظر الحساب')).toHaveStyle({ color: '#111111' });
    expect(getByText('إبلاغ عن القصة')).toHaveStyle({ color: '#D12121' });
  });

  // Owner: the words sat above their icons
  it('each label has a line as tall as its icon box', async () => {
    const { getByText } = await render(
      <StoryOptionsMenu visible top={100} items={items()} onClose={jest.fn()} />,
    );
    expect(getByText('حظر الحساب')).toHaveStyle({ lineHeight: 24 });
  });

  it('a row closes the menu, then acts', async () => {
    const report = jest.fn();
    const onClose = jest.fn();
    const { getByTestId } = await render(
      <StoryOptionsMenu visible top={100} items={items(jest.fn(), report)} onClose={onClose} />,
    );
    await fireEvent.press(getByTestId('story-menu-report'));
    expect(onClose).toHaveBeenCalled();
    expect(report).toHaveBeenCalled();
  });

  it('a tap outside or back closes it without acting', async () => {
    const block = jest.fn();
    const onClose = jest.fn();
    let backHandler: (() => boolean) | undefined;
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_e, handler) => {
      backHandler = handler as () => boolean;
      return { remove: jest.fn() };
    });
    const { getByTestId } = await render(
      <StoryOptionsMenu visible top={100} items={items(block)} onClose={onClose} />,
    );
    await fireEvent.press(getByTestId('story-menu-backdrop'));
    expect(backHandler?.()).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(block).not.toHaveBeenCalled();
  });

  it('draws nothing when closed', async () => {
    const { queryByTestId } = await render(
      <StoryOptionsMenu visible={false} top={100} items={items()} onClose={jest.fn()} />,
    );
    expect(queryByTestId('story-menu')).toBeNull();
  });
});
