import { createUploadTask } from 'expo-file-system/legacy';

import { storiesService } from '@/shared/api/stories.service';

jest.mock('expo-file-system/legacy', () => ({
  createUploadTask: jest.fn(),
  FileSystemUploadType: { BINARY_CONTENT: 0 },
}));
jest.mock('@/shared/api/api', () => ({ __esModule: true, default: {} }));

const target = { method: 'PUT' as const, url: 'https://s3.test/x', headers: {} };
const task = { uploadAsync: jest.fn(), cancelAsync: jest.fn() };

// Owner: cancelling a story left the phone uploading it to the end
describe('uploadToSlot', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (createUploadTask as jest.Mock).mockReturnValue(task);
    task.cancelAsync.mockResolvedValue(undefined);
  });

  it('answers with the HTTP status', async () => {
    task.uploadAsync.mockResolvedValue({ status: 200 });
    await expect(
      storiesService.uploadToSlot(target, 'file://p', undefined, new AbortController().signal),
    ).resolves.toBe(200);
    expect(task.cancelAsync).not.toHaveBeenCalled();
  });

  it('aborting stops the native transfer at once', async () => {
    task.uploadAsync.mockReturnValue(new Promise(() => undefined));
    const controller = new AbortController();
    const upload = storiesService.uploadToSlot(target, 'file://p', undefined, controller.signal);
    controller.abort();
    await expect(upload).resolves.toBe(0);
    expect(task.cancelAsync).toHaveBeenCalledTimes(1);
  });

  it('already cancelled: never starts', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      storiesService.uploadToSlot(target, 'file://p', undefined, controller.signal),
    ).resolves.toBe(0);
    expect(createUploadTask).not.toHaveBeenCalled();
  });
});
