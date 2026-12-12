import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { showAlert } from '@/shared/utils/alert';

import {
  coverCropRect,
  pickSquareImage,
  shrinkPhotos,
  shrinkSize,
  takeSquarePhoto,
} from '../pickImage';

jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
// The square crop, as a probe
const mockContext = {
  crop: jest.fn(),
  resize: jest.fn(),
  renderAsync: jest.fn(),
};
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: { manipulate: () => mockContext },
}));
beforeEach(() => {
  mockContext.renderAsync.mockResolvedValue({
    saveAsync: jest.fn().mockResolvedValue({ uri: 'file://square.jpg', width: 1024, height: 1024 }),
  });
});

const picker = ImagePicker as unknown as Record<string, jest.Mock>;
type Button = { text: string; onPress?: () => void };
const asset = {
  canceled: false,
  assets: [{ uri: 'file://logo.jpg', fileName: 'IMG_1.jpg', mimeType: 'image/jpeg' }],
};

describe('pickSquareImage', () => {
  beforeEach(() => jest.clearAllMocks());
  afterEach(() => jest.restoreAllMocks());

  // Owner: straight to the photo library, no «إضافة صورة» choice first.
  // QA: it once opened the Files app, and a refused photo permission left
  // people stuck; the system picker needs none, so none is asked for
  it('iPhone: the fast picker (no built-in editor), then a centred square here', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    picker.launchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file://wide.jpg', fileName: 'IMG_1.jpg', width: 4000, height: 3000 }],
    });

    await expect(pickSquareImage()).resolves.toEqual({
      uri: 'file://square.jpg',
      name: 'IMG_1.jpg',
      mimeType: 'image/jpeg',
    });
    // Owner: with the editor it opened the slow full-library screen
    const options = picker.launchImageLibraryAsync.mock.calls[0][0];
    expect(options.allowsEditing).toBeUndefined();
    expect(mockContext.crop).toHaveBeenCalledWith({
      originX: 500,
      originY: 0,
      width: 3000,
      height: 3000,
    });
    expect(mockContext.resize).toHaveBeenCalledWith({ width: 1024, height: 1024 });
    expect(showAlert).not.toHaveBeenCalled();
    expect(picker.requestMediaLibraryPermissionsAsync).not.toHaveBeenCalled();
  });

  it("Android: the system picker's own square crop", async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    picker.launchImageLibraryAsync.mockResolvedValue(asset);
    await expect(pickSquareImage()).resolves.toEqual({
      uri: 'file://logo.jpg',
      name: 'IMG_1.jpg',
      mimeType: 'image/jpeg',
    });
    expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({ allowsEditing: true, aspect: [1, 1] }),
    );
    expect(mockContext.crop).not.toHaveBeenCalled();
  });

  it('keeps the photo as it is if the crop fails', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    mockContext.renderAsync.mockRejectedValueOnce(new Error('no'));
    picker.launchImageLibraryAsync.mockResolvedValue(asset);
    await expect(pickSquareImage()).resolves.toMatchObject({ uri: 'file://logo.jpg' });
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

// «صورة الغلاف»: covers are a 3:1 band
describe('coverCropRect', () => {
  it('a tall photo keeps its middle band, full width', () => {
    expect(coverCropRect(3000, 4000)).toEqual({ originX: 0, originY: 1500, width: 3000, height: 1000 });
  });
  it('a very wide photo keeps its middle part, full height', () => {
    expect(coverCropRect(4000, 1000)).toEqual({ originX: 500, originY: 0, width: 3000, height: 1000 });
  });
  it('already 3:1: nothing to crop', () => {
    expect(coverCropRect(1500, 500)).toBeNull();
  });
});

// An ad's or a project's photos: shrunk before upload (owner: slow photos)
describe('shrinkSize', () => {
  it('a portrait photo: its height down to 1600', () => {
    expect(shrinkSize(3024, 4032)).toEqual({ width: 1200, height: 1600 });
  });
  it('a landscape photo: its width down to 1600', () => {
    expect(shrinkSize(4032, 3024)).toEqual({ width: 1600, height: 1200 });
  });
  it('small enough already: kept at its size', () => {
    expect(shrinkSize(900, 1600)).toBeNull();
  });
});

describe('shrinkPhotos', () => {
  beforeEach(() => jest.clearAllMocks());

  it('resizes a big photo and saves it as a lighter JPEG', async () => {
    const uris = await shrinkPhotos([{ uri: 'file://big.heic', width: 3024, height: 4032 }]);
    expect(mockContext.resize).toHaveBeenCalledWith({ width: 1200, height: 1600 });
    const image = await mockContext.renderAsync.mock.results[0].value;
    expect(image.saveAsync).toHaveBeenCalledWith({ compress: 0.75, format: 'jpeg' });
    expect(uris).toEqual(['file://square.jpg']);
  });

  it('a small photo is only re-encoded, not resized', async () => {
    await shrinkPhotos([{ uri: 'file://small.jpg', width: 800, height: 600 }]);
    expect(mockContext.resize).not.toHaveBeenCalled();
  });

  it('a photo that fails to shrink goes as it is', async () => {
    mockContext.renderAsync.mockRejectedValueOnce(new Error('decode'));
    const uris = await shrinkPhotos([
      { uri: 'file://broken.jpg', width: 4000, height: 3000 },
      { uri: 'file://ok.jpg', width: 4000, height: 3000 },
    ]);
    expect(uris).toEqual(['file://broken.jpg', 'file://square.jpg']);
  });
});
