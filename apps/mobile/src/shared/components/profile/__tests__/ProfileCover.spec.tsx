import { act, fireEvent, render, renderHook } from '@testing-library/react-native';

import { showAlert } from '@/shared/utils/alert';
import { DEFAULT_COVERS } from '@/shared/utils/defaultProfileImages';
import { pickCoverImage } from '@/shared/utils/pickImage';

import CoverPicker, { useCoverEdit } from '../CoverPicker';
import ProfileCover from '../ProfileCover';

jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
jest.mock('@/shared/utils/pickImage', () => ({
  pickCoverImage: jest.fn(),
  takeCoverPhoto: jest.fn(),
}));

type Button = { text: string; onPress?: () => void };
const buttons = () => (showAlert as jest.Mock).mock.calls.at(-1)[2] as Button[];
const press = async (text: string) => {
  await act(async () => {
    buttons().find((b) => b.text === text)?.onPress?.();
  });
};

beforeEach(() => jest.clearAllMocks());

// Owner: a cover photo instead of the navy band
describe('ProfileCover', () => {
  it('a cover: full width at 3:1, cached, the band showing behind it', async () => {
    const { getByTestId } = await render(
      <ProfileCover testID="c" uri="https://cdn/cover.jpg" bandHeight={80} />,
    );
    expect(getByTestId('c')).toHaveStyle({ aspectRatio: 3, backgroundColor: '#15304D' });
    const image = getByTestId('c-image');
    expect(image.props.source).toEqual({ uri: 'https://cdn/cover.jpg' });
    expect(image.props.cachePolicy).toBe('memory-disk');
  });

  it("no cover: its account's default one at 3:1 (owner)", async () => {
    const { getByTestId } = await render(
      <ProfileCover testID="c" uri={null} type="OFFICE" bandHeight={40} />,
    );
    expect(getByTestId('c')).toHaveStyle({ aspectRatio: 3 });
    expect(getByTestId('c-image').props.source).toEqual(DEFAULT_COVERS.OFFICE);
  });

  it('no cover and no type: the navy band at the card’s own height, as before', async () => {
    const { getByTestId, queryByTestId } = await render(
      <ProfileCover testID="c" uri={null} bandHeight={40} />,
    );
    expect(getByTestId('c')).toHaveStyle({ height: 40, backgroundColor: '#15304D' });
    expect(queryByTestId('c-image')).toBeNull();
  });
});

describe('useCoverEdit / CoverPicker', () => {
  it('picks from the library, previews it and adds it to the save', async () => {
    (pickCoverImage as jest.Mock).mockResolvedValue({
      uri: 'file://new.jpg',
      name: 'new.jpg',
      mimeType: 'image/jpeg',
    });
    const { result } = await renderHook(() => useCoverEdit('https://cdn/old.jpg'));
    expect(result.current.dirty).toBe(false);
    await act(async () => result.current.open());
    expect(buttons().map((b) => b.text)).toEqual([
      'معرض الصور',
      'الكاميرا',
      'إزالة الغلاف',
      'إلغاء',
    ]);
    await press('معرض الصور');
    expect(result.current.shownUri).toBe('file://new.jpg');
    expect(result.current.dirty).toBe(true);
    const form = { append: jest.fn() };
    result.current.appendTo(form as unknown as FormData);
    expect(form.append).toHaveBeenCalledWith('cover', {
      uri: 'file://new.jpg',
      name: 'new.jpg',
      type: 'image/jpeg',
    });
  });

  it('«إزالة الغلاف» shows the band and sends removeCover', async () => {
    const { result } = await renderHook(() => useCoverEdit('https://cdn/old.jpg'));
    await act(async () => result.current.open());
    await press('إزالة الغلاف');
    expect(result.current.shownUri).toBeNull();
    const form = { append: jest.fn() };
    result.current.appendTo(form as unknown as FormData);
    expect(form.append).toHaveBeenCalledWith('removeCover', 'true');
  });

  it('no cover yet: no «إزالة», and nothing sent when nothing changed', async () => {
    const { result } = await renderHook(() => useCoverEdit(null));
    await act(async () => result.current.open());
    expect(buttons().map((b) => b.text)).not.toContain('إزالة الغلاف');
    const form = { append: jest.fn() };
    result.current.appendTo(form as unknown as FormData);
    expect(form.append).not.toHaveBeenCalled();
  });

  // QA: without a cover the picker collapsed to 0 height and couldn't be tapped
  it('the picker area is 3:1 even without a cover, and opens the choices', async () => {
    const onPress = jest.fn();
    const { getByTestId, getByText } = await render(<CoverPicker uri={null} onPress={onPress} />);
    expect(getByTestId('cover-preview')).toHaveStyle({ aspectRatio: 3 });
    expect(getByText('أضف صورة غلاف')).toBeTruthy();
    await fireEvent.press(getByTestId('cover-picker'));
    expect(onPress).toHaveBeenCalled();
  });
});
