import * as ImagePicker from 'expo-image-picker';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { Platform } from 'react-native';

import { useAlertStore } from '@/shared/store/useAlertStore';

import { takePhoto } from '../chatAttachments';

jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  UIImagePickerControllerQualityType: { VGA640x480: 5 },
}));
jest.mock('expo-document-picker', () => ({}));
jest.mock('expo-file-system/legacy', () => ({ getInfoAsync: jest.fn() }));
jest.mock('expo-video-thumbnails', () => ({ getThumbnailAsync: jest.fn() }));

const alert = () => useAlertStore.getState();
const launch = ImagePicker.launchCameraAsync as jest.Mock;
const press = (text: string) => alert().buttons.find((b) => b.text === text)?.onPress?.();

// Client, 2026-12-21: «الكاميرا» in a chat only took photos, never a video
describe('the chat camera takes photos and videos', () => {
  const os = Platform.OS;

  beforeEach(() => {
    jest.clearAllMocks();
    useAlertStore.setState({ visible: false, buttons: [] });
    (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({ granted: true });
    (VideoThumbnails.getThumbnailAsync as jest.Mock).mockResolvedValue({ uri: 'file:///still.jpg' });
  });
  afterEach(() => {
    Platform.OS = os;
  });

  it('iOS: one camera with its photo/video switch, up to 2 minutes, under 100 MB', async () => {
    Platform.OS = 'ios';
    launch.mockResolvedValue({ canceled: true });

    await takePhoto();

    expect(alert().visible).toBe(false);
    expect(launch).toHaveBeenCalledWith(
      expect.objectContaining({
        mediaTypes: ['images', 'videos'],
        videoMaxDuration: 120,
        videoQuality: 5,
      }),
    );
  });

  it('a recorded video is sent as a video, with its length and still', async () => {
    Platform.OS = 'ios';
    launch.mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///clip.mov', type: 'video', mimeType: 'video/quicktime', fileSize: 5_000_000, duration: 12000 }],
    });

    const [file] = (await takePhoto())!;

    expect(file).toMatchObject({
      kind: 'VIDEO',
      mimeType: 'video/quicktime',
      size: 5_000_000,
      durationMs: 12000,
      thumbnailUri: 'file:///still.jpg',
    });
  });

  it('a photo is still sent as a photo', async () => {
    Platform.OS = 'ios';
    launch.mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///p.jpg', type: 'image', mimeType: 'image/jpeg', fileSize: 1000 }],
    });

    const [file] = (await takePhoto())!;

    expect(file.kind).toBe('IMAGE');
  });

  it('Android: asks photo or video first, since its camera does one or the other', async () => {
    Platform.OS = 'android';
    launch.mockResolvedValue({ canceled: true });

    const pending = takePhoto();
    expect(alert().buttons.map((b) => b.text)).toEqual(['التقاط صورة', 'تسجيل فيديو', 'إلغاء']);
    press('تسجيل فيديو');
    await pending;

    expect(launch).toHaveBeenCalledWith(expect.objectContaining({ mediaTypes: ['videos'] }));
  });

  it('Android: cancel opens nothing', async () => {
    Platform.OS = 'android';

    const pending = takePhoto();
    press('إلغاء');

    expect(await pending).toBeNull();
    expect(ImagePicker.requestCameraPermissionsAsync).not.toHaveBeenCalled();
    expect(launch).not.toHaveBeenCalled();
  });
});
