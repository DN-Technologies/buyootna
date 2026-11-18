import { fireEvent, render, screen } from '@testing-library/react-native';

import RequestDetailsAttachments from '../RequestDetailsAttachments';

const photos = (n: number) => Array.from({ length: n }, (_, i) => `https://cdn/r${i}.jpg`);

describe('RequestDetailsAttachments («الصور المرفقة»)', () => {
  // QA: a request without photos showed three stock pictures
  it('shows nothing when the client sent no photos', async () => {
    await render(<RequestDetailsAttachments images={[]} />);
    expect(screen.queryByText('الصور المرفقة')).toBeNull();
    expect(screen.queryByTestId('request-details-photo-0')).toBeNull();
  });

  it('past three, the last tile shows how many more', async () => {
    await render(<RequestDetailsAttachments images={photos(5)} />);
    expect(screen.getByTestId('request-details-photo-2')).toBeTruthy();
    expect(screen.queryByTestId('request-details-photo-3')).toBeNull();
    expect(screen.getByTestId('request-details-photo-extra-count')).toHaveTextContent('+3');
  });

  it('two photos: two tiles, no count', async () => {
    await render(<RequestDetailsAttachments images={photos(2)} />);
    expect(screen.queryByTestId('request-details-photo-2')).toBeNull();
    expect(screen.queryByTestId('request-details-photo-extra-count')).toBeNull();
  });

  it('a tap reports which photo', async () => {
    const onPhotoPress = jest.fn();
    await render(<RequestDetailsAttachments images={photos(3)} onPhotoPress={onPhotoPress} />);
    await fireEvent.press(screen.getByTestId('request-details-photo-2'));
    expect(onPhotoPress).toHaveBeenCalledWith(2);
  });
});
