import { act, fireEvent, render } from '@testing-library/react-native';

import MapPreview, { staticMapUrl } from '../MapPreview';

// The preview is a cached static image, not a live map that refetched its
// tiles on every visit to an ad

const mockOpen = jest.fn((_url: string) => Promise.resolve());
jest.mock('@/shared/utils/openUrl', () => ({
  openUrlThrottled: (url: string) => mockOpen(url),
}));

const renderedImages: { source: { uri: string }; cachePolicy?: string; onError?: () => void }[] =
  [];
jest.mock('expo-image', () => ({
  Image: (props: any) => {
    renderedImages.push(props);
    const { View } = jest.requireActual('react-native');
    return <View testID={props.testID} />;
  },
}));

beforeEach(() => {
  renderedImages.length = 0;
  mockOpen.mockClear();
});

describe('staticMapUrl', () => {
  it('builds a stable, size-capped Mapbox static image URL', () => {
    const url = staticMapUrl(29.337001234, 47.978004321, 2000);

    expect(url).toContain(
      '/styles/v1/mapbox/light-v11/static/pin-s+15304d(47.97800,29.33700)/47.97800,29.33700,13.5,0/1280x160@2x',
    );
    expect(url).toContain('access_token=pk.');
    // Same place, same URL: the image cache hits on the next visit
    expect(staticMapUrl(29.3370012, 47.9780041, 2000)).toBe(url);
  });
});

describe('MapPreview', () => {
  it('shows the cached static map for an ad with coordinates', async () => {
    const { getByTestId } = await render(
      <MapPreview location="الفيحاء" latitude={29.337} longitude={47.978} />,
    );

    expect(getByTestId('map-preview-image')).toBeTruthy();
    const [image] = renderedImages;
    expect(image.cachePolicy).toBe('memory-disk');
    expect(image.source.uri).toContain('47.97800,29.33700,13.5');
  });

  it('a failed map image leaves a plain card that still opens the maps app', async () => {
    const { queryByTestId, getByText } = await render(
      <MapPreview location="الفيحاء" latitude={29.337} longitude={47.978} />,
    );

    await act(async () => {
      renderedImages[0].onError?.();
    });

    expect(queryByTestId('map-preview-image')).toBeNull();
    await act(async () => {
      fireEvent.press(getByText('الموقع على الخريطة'));
    });
    expect(decodeURIComponent(mockOpen.mock.calls[0][0])).toContain('29.337,47.978');
  });

  // Owner: an ad with no point showed a picture of the world, and tapping
  // it did nothing
  it('an ad with no point shows its area on a real map, and opens it', async () => {
    const { getByTestId, getByText } = await render(
      <MapPreview location="الفروانية - الرابية" />,
    );

    expect(getByTestId('map-preview-image')).toBeTruthy();
    const uri = renderedImages[0].source.uri;
    // The area's centre, with no pin: it isn't the ad's exact place
    expect(uri).toContain('/static/47.93770,29.29510,12.5,0/');
    expect(uri).not.toContain('pin-s');

    await act(async () => {
      fireEvent.press(getByText('المنطقة على الخريطة'));
    });
    expect(decodeURIComponent(mockOpen.mock.calls[0][0])).toContain('29.2951,47.9377');
  });

  it('still runs its press action', async () => {
    const onPress = jest.fn();
    const { getByText } = await render(
      <MapPreview
        location="الفيحاء"
        latitude={29.337}
        longitude={47.978}
        onPress={onPress}
      />,
    );

    await act(async () => {
      fireEvent.press(getByText('الموقع على الخريطة'));
    });

    expect(onPress).toHaveBeenCalled();
  });
});
