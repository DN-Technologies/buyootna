import * as ImagePicker from 'expo-image-picker';

import { showAlert } from '@/shared/utils/alert';

import { pickSquareImage, takeSquarePhoto } from '../pickImage';

jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));

const picker = ImagePicker as unknown as Record<string, jest.Mock>;
type Button = { text: string; onPress?: () => void };
const asset = {
  canceled: false,
  assets: [{ uri: 'file://logo.jpg', fileName: 'IMG_1.jpg', mimeType: 'image/jpeg' }],
};

describe('pickSquareImage', () => {
  beforeEach(() => jest.clearAllMocks());

  // Owner: straight to the photo library, no «إضافة صورة» choice first.
  // QA: it once opened the Files app, and a refused photo permission left
  // people stuck; the system picker needs none, so none is asked for
  it('opens the photo library at once, square-cropped, asking no permission', async () => {
    picker.launchImageLibraryAsync.mockResolvedValue(asset);

    await expect(pickSquareImage()).resolves.toEqual({
      uri: 'file://logo.jpg',
      name: 'IMG_1.jpg',
      mimeType: 'image/jpeg',
    });
    expect(showAlert).not.toHaveBeenCalled();
    expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({ allowsEditing: true, aspect: [1, 1] }),
    );
    expect(picker.requestMediaLibraryPermissionsAsync).not.toHaveBeenCalled();
    expect(picker.launchCameraAsync).not.toHaveBeenCalled();
  });

  it('gives nothing when cancelled', async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: [] });
    await expect(pickSquareImage()).resolves.toBeNull();
  });
});

describe('takeSquarePhoto', () => {
  beforeEach(() => jest.clearAllMocks());

  it('takes a photo; a refused camera offers Settings', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue({ status: 'granted' });
    picker.launchCameraAsync.mockResolvedValue(asset);
    await expect(takeSquarePhoto()).resolves.toMatchObject({ uri: 'file://logo.jpg' });

    picker.requestCameraPermissionsAsync.mockResolvedValue({ status: 'denied' });
    await expect(takeSquarePhoto()).resolves.toBeNull();
    const [title, , buttons] = (showAlert as jest.Mock).mock.calls[0] as [
      string,
      string,
      Button[],
    ];
    expect(title).toBe('الإذن مطلوب');
    expect(buttons.map((b) => b.text)).toEqual(['فتح الإعدادات', 'إلغاء']);
  });
});
