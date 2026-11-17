// Native gesture-handler module stand-ins for Jest
import 'react-native-gesture-handler/jestSetup';

import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { Text, TouchableOpacity } from 'react-native';

import ImageViewer, { useImageViewer } from '../ImageViewer';

// The gesture/zoom layer needs native Reanimated; its maths is covered in
// zoom.spec.ts. Here each photo is a plain element.
jest.mock('../ZoomableImage', () => {
  const { Text: RNText } = jest.requireActual('react-native');
  return function MockZoomableImage({ uri }: { uri: string }) {
    return <RNText testID="zoomable-photo">{uri}</RNText>;
  };
});

const images = ['https://cdn/a.jpg', 'https://cdn/b.jpg', 'https://cdn/c.jpg'];

// The modal is fully on screen: the pager is built
const shown = async (screen: { getByTestId: (id: string) => unknown }) =>
  fireEvent(screen.getByTestId('image-viewer-modal') as never, 'show');

describe('ImageViewer', () => {
  it('shows every photo with an "n / total" counter from the tapped one', async () => {
    const screen = await render(
      <ImageViewer images={images} initialIndex={1} visible onClose={jest.fn()} />,
    );
    const { getAllByTestId, getByTestId } = screen;
    await shown(screen);

    expect(getAllByTestId('zoomable-photo').length).toBeGreaterThan(0);
    expect(getByTestId('image-viewer-counter').props.children).toBe('2 / 3');
  });

  // QA (iOS): opened black until a swipe. While the modal comes in, the
  // tapped photo is drawn on its own; the pager comes once it's shown
  it('shows the tapped photo at once, then the pager once on screen', async () => {
    const screen = await render(
      <ImageViewer images={images} initialIndex={2} visible onClose={jest.fn()} />,
    );
    const opening = screen.getByTestId('image-viewer-opening');
    expect(JSON.stringify(opening)).toContain('https://cdn/c.jpg');
    expect(screen.queryAllByTestId('zoomable-photo')).toHaveLength(0);
    expect(screen.getByTestId('image-viewer-counter').props.children).toBe('3 / 3');

    await shown(screen);

    expect(screen.queryByTestId('image-viewer-opening')).toBeNull();
    expect(screen.getAllByTestId('zoomable-photo').length).toBeGreaterThan(0);
    expect(screen.getByTestId('image-viewer-counter').props.children).toBe('3 / 3');
  });

  // Real timers: fake ones also fake the ticks render waits on, and the
  // file hung in CI (Linux) until the job was cancelled
  it('builds the pager even if the modal never says it is shown', async () => {
    const screen = await render(
      <ImageViewer images={images} initialIndex={0} visible onClose={jest.fn()} />,
    );
    expect(screen.queryAllByTestId('zoomable-photo')).toHaveLength(0);
    await waitFor(
      () => expect(screen.getAllByTestId('zoomable-photo').length).toBeGreaterThan(0),
      { timeout: 2000 },
    );
  });

  it('closes with ✕', async () => {
    const onClose = jest.fn();
    const { getByTestId } = await render(
      <ImageViewer images={images} initialIndex={0} visible onClose={onClose} />,
    );

    await fireEvent.press(getByTestId('image-viewer-close'));

    expect(onClose).toHaveBeenCalled();
  });

  it('has no counter for a single photo, and renders nothing when hidden', async () => {
    const single = await render(
      <ImageViewer images={[images[0]]} initialIndex={0} visible onClose={jest.fn()} />,
    );
    expect(single.queryByTestId('image-viewer-counter')).toBeNull();

    const hidden = await render(
      <ImageViewer images={images} initialIndex={0} visible={false} onClose={jest.fn()} />,
    );
    expect(hidden.queryByTestId('image-viewer')).toBeNull();
  });
});

describe('useImageViewer', () => {
  function Harness({ items, at }: { items: (string | number)[]; at: number }) {
    const { open, viewer, isOpen } = useImageViewer();
    return (
      <>
        <TouchableOpacity testID="open" onPress={() => open(items, at)}>
          <Text>open</Text>
        </TouchableOpacity>
        <Text testID="state">{isOpen ? 'open' : 'closed'}</Text>
        {viewer}
      </>
    );
  }

  it('opens at the tapped photo', async () => {
    const { getByTestId } = await render(<Harness items={images} at={2} />);

    await fireEvent.press(getByTestId('open'));

    expect(getByTestId('state').props.children).toBe('open');
    expect(getByTestId('image-viewer-counter').props.children).toBe('3 / 3');
  });

  it('does nothing for a placeholder with no real photo', async () => {
    const { getByTestId } = await render(<Harness items={[42]} at={0} />);

    await fireEvent.press(getByTestId('open'));

    expect(getByTestId('state').props.children).toBe('closed');
  });
});
