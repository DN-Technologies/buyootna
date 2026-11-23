import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { ActionSheetIOS, Platform } from 'react-native';

import { showAlert } from '@/shared/utils/alert';
import { showPermissionDenied } from '@/shared/utils/permissionDenied';

import { pickLicenseFile, pickLicenseFrom } from '../pickLicense';

jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
jest.mock('@/shared/utils/permissionDenied', () => ({ showPermissionDenied: jest.fn() }));
// The JPEG conversion, as a probe
const mockSave = jest.fn();
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: {
    manipulate: () => ({ renderAsync: () => Promise.resolve({ saveAsync: mockSave }) }),
  },
}));

const picker = ImagePicker as unknown as Record<string, jest.Mock>;
const docs = DocumentPicker as unknown as Record<string, jest.Mock>;
const photo = {
  canceled: false,
  assets: [{ uri: 'file://IMG_7.HEIC', fileName: 'IMG_7.HEIC', mimeType: 'image/heic', fileSize: 2_000_000 }],
};

beforeEach(() => {
  jest.clearAllMocks();
  mockSave.mockResolvedValue({ uri: 'file://license.jpg' });
});
afterEach(() => jest.restoreAllMocks());

// QA (High): iOS opened only the Files browser, so a licence saved as a
// photo couldn't be picked
describe('«رفع الرخصة»: where from', () => {
  it('iPhone: the system sheet offers the photo library, the camera and Files', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const sheet = jest
      .spyOn(ActionSheetIOS, 'showActionSheetWithOptions')
      .mockImplementation((_o, callback) => callback(0));
    picker.launchImageLibraryAsync.mockResolvedValue(photo);

    const file = await pickLicenseFile();

    expect(sheet.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        options: ['معرض الصور', 'الكاميرا', 'الملفات (PDF)', 'إلغاء'],
        cancelButtonIndex: 3,
      }),
    );
    expect(picker.launchImageLibraryAsync).toHaveBeenCalled();
    expect(docs.getDocumentAsync).not.toHaveBeenCalled();
    expect(file).toEqual({ uri: 'file://license.jpg', name: 'IMG_7.jpg', mimeType: 'image/jpeg' });
  });

  it('cancel picks nothing', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    jest
      .spyOn(ActionSheetIOS, 'showActionSheetWithOptions')
      .mockImplementation((_o, callback) => callback(3));
    expect(await pickLicenseFile()).toBeNull();
    expect(picker.launchImageLibraryAsync).not.toHaveBeenCalled();
  });

  it('Android: the same choices in the app alert', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const pending = pickLicenseFile();
    const buttons = (showAlert as jest.Mock).mock.calls[0][2] as { text: string; onPress: () => void }[];
    expect(buttons.map((b) => b.text)).toEqual(['معرض الصور', 'الكاميرا', 'الملفات (PDF)', 'إلغاء']);
    buttons[3].onPress();
    expect(await pending).toBeNull();
  });
});

describe('pickLicenseFrom', () => {
  it('the camera needs its permission; refused, it says how to allow it', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue({ status: 'denied' });
    expect(await pickLicenseFrom('camera')).toBeNull();
    expect(showPermissionDenied).toHaveBeenCalledWith('camera');
    expect(picker.launchCameraAsync).not.toHaveBeenCalled();
  });

  it('a photo over 10 MB is refused', async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [{ ...photo.assets[0], fileSize: 11 * 1024 * 1024 }],
    });
    expect(await pickLicenseFrom('library')).toBeNull();
    expect(showAlert).toHaveBeenCalledWith('تنبيه', 'حجم الملف أكبر من 10 ميجا');
  });

  it('Files still takes a PDF', async () => {
    docs.getDocumentAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file://l.pdf', name: 'l.pdf', mimeType: 'application/pdf', size: 1000 }],
    });
    expect(await pickLicenseFrom('files')).toEqual({
      uri: 'file://l.pdf',
      name: 'l.pdf',
      mimeType: 'application/pdf',
    });
  });
});
