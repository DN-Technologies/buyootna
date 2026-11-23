import { getInfoAsync } from 'expo-file-system/legacy';

import { shrinkStoryPhoto } from '../storyPhotoShrink';

const mockResize = jest.fn();
const mockSave = jest.fn();
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: {
    manipulate: () => ({
      resize: mockResize,
      renderAsync: () => Promise.resolve({ saveAsync: mockSave }),
    }),
  },
}));
jest.mock('expo-file-system/legacy', () => ({ getInfoAsync: jest.fn() }));

beforeEach(() => {
  jest.clearAllMocks();
  mockSave.mockResolvedValue({ uri: 'file://small.jpg' });
  (getInfoAsync as jest.Mock).mockResolvedValue({ exists: true, size: 240_000 });
});

// Stories were uploaded at the camera's full size (3–5 MB)
describe('shrinkStoryPhoto', () => {
  it('makes a large photo screen-sized (1080 wide), as JPEG', async () => {
    const out = await shrinkStoryPhoto('file://big.jpg', { width: 3024, height: 4032 });
    expect(mockResize).toHaveBeenCalledWith({ width: 1080 });
    expect(mockSave).toHaveBeenCalledWith({ format: 'jpeg', compress: 0.8 });
    expect(out).toEqual({ uri: 'file://small.jpg', sizeBytes: 240_000, type: 'image/jpeg' });
  });

  it('a tall photo is held to 1920 high', async () => {
    await shrinkStoryPhoto('file://tall.jpg', { width: 1500, height: 4000 });
    expect(mockResize).toHaveBeenCalledWith({ width: 720 });
  });

  it('a small one is only re-saved; an unreadable one keeps the original', async () => {
    await shrinkStoryPhoto('file://s.jpg', { width: 720, height: 1280 });
    expect(mockResize).not.toHaveBeenCalled();
    mockSave.mockRejectedValueOnce(new Error('bad'));
    expect(await shrinkStoryPhoto('file://x.heic', { width: 4000, height: 3000 })).toBeNull();
  });
});
