/* eslint-disable @typescript-eslint/no-require-imports */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { showAlert } from '@/shared/utils/alert';

import CollectionComposerScreen from '../collections/CollectionComposerScreen';
import { publishCollection, sizeLabel, totalBytes } from '../collections/collectionUpload';

// Business Stories F5 «مجموعة قصص»
jest.mock('@gorhom/bottom-sheet', () => {
  const { View: V } = require('react-native');
  const React = require('react');
  const BottomSheetModal = React.forwardRef((props: any, ref: any) => {
    React.useImperativeHandle(ref, () => ({ present: jest.fn(), dismiss: jest.fn() }));
    return <V>{props.children}</V>;
  });
  BottomSheetModal.displayName = 'BottomSheetModal';
  return { __esModule: true, BottomSheetModal, BottomSheetBackdrop: () => null };
});
jest.mock('react-native-safe-area-context', () => {
  const { View: V } = require('react-native');
  return { SafeAreaView: V, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});
jest.mock('expo-image', () => {
  const { View: V } = require('react-native');
  return { Image: V };
});
jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  UIImagePickerPreferredAssetRepresentationMode: { Compatible: 'compatible' },
}));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (pick: (s: unknown) => unknown) => pick({ activeIdentity: { id: 'me', type: 'OFFICE' } }),
}));
const mockRouter = { push: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('@/features/business-stories/audience/AudienceSheet', () => {
  const React = require('react');
  const Sheet = React.forwardRef(() => null);
  Sheet.displayName = 'AudienceSheet';
  return { __esModule: true, default: Sheet };
});
jest.mock('@/shared/components/profile/RadioSelectionSheet', () => {
  const React = require('react');
  const Sheet = React.forwardRef(() => null);
  Sheet.displayName = 'RadioSelectionSheet';
  return { __esModule: true, default: Sheet };
});
jest.mock('@/features/business-stories/campaigns/useCampaigns', () => ({
  CAMPAIGNS_KEY: 'campaigns',
  useCampaigns: () => ({ data: [] }),
}));
jest.mock('@/shared/api/user.service', () => ({
  userService: {
    getUserProperties: jest.fn().mockResolvedValue([
      { id: 'p1', location: 'السالمية', categoryLabel: 'شقة', images: ['https://img/p1.jpg'] },
      { id: 'p2', location: 'حولي', categoryLabel: 'فيلا', images: ['https://img/p2.jpg'] },
      { id: 'p3', location: 'الجابرية', categoryLabel: 'أرض', images: [] },
    ]),
  },
}));
jest.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file:///cache/',
  downloadAsync: jest.fn((url: string) => Promise.resolve({ status: 200, uri: `${url}.local` })),
  getInfoAsync: jest.fn(),
  createUploadTask: jest.fn(),
  FileSystemUploadType: { BINARY_CONTENT: 0 },
}));
jest.mock('@/features/stories/storyPhotoShrink', () => ({
  shrinkStoryPhoto: jest.fn((uri: string) =>
    Promise.resolve({ uri: `${uri}.jpg`, sizeBytes: 300 * 1024, type: 'image/jpeg' }),
  ),
}));
const mockCollections = { uploads: jest.fn(), publish: jest.fn(), list: jest.fn() };
jest.mock('@/shared/api/collections.service', () => ({
  get collectionsService() {
    return mockCollections;
  },
}));
const mockStories = { uploadToSlot: jest.fn() };
jest.mock('@/shared/api/stories.service', () => ({
  get storiesService() {
    return mockStories;
  },
}));

const slot = (storyId: string) => ({
  storyId,
  uploadUrlExpiresAt: '2099-01-01T00:00:00.000Z',
  publishBefore: '2099-01-01T00:00:00.000Z',
  media: { method: 'PUT', url: `https://s3/${storyId}`, headers: {} },
});

async function wrap(ui: ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  jest.clearAllMocks();
  mockCollections.uploads.mockResolvedValue({ collectionId: 'col1', slots: [slot('s1'), slot('s2')] });
  mockCollections.publish.mockResolvedValue({ id: 'col1', stories: [{}, {}] });
  mockStories.uploadToSlot.mockResolvedValue(200);
});

describe('the collection composer', () => {
  it('two listings, in the order picked, with their photos: one publish for all', async () => {
    await wrap(<CollectionComposerScreen />);
    await screen.findByTestId('collection-listing-p1');
    // A listing without a photo isn't offered
    expect(screen.queryByTestId('collection-listing-p3')).toBeNull();
    expect(screen.getByTestId('collection-publish').props.accessibilityState?.disabled).toBe(true);

    await act(async () => {
      await fireEvent.press(screen.getByTestId('collection-listing-p2'));
      await fireEvent.press(screen.getByTestId('collection-listing-p1'));
      await fireEvent.changeText(screen.getByTestId('collection-title'), 'شقق البحر');
    });
    // The total upload size, before sending anything
    await waitFor(() => expect(screen.getByTestId('collection-size').props.children).toBe('الحجم الإجمالي للرفع: 600 كيلوبايت'));
    expect(mockCollections.uploads).not.toHaveBeenCalled();

    await act(async () => {
      await fireEvent.press(screen.getByTestId('collection-publish'));
    });
    await waitFor(() => expect(mockCollections.publish).toHaveBeenCalled());
    expect(mockCollections.uploads).toHaveBeenCalledWith([
      { mediaType: 'IMAGE', contentType: 'image/jpeg', sizeBytes: 300 * 1024 },
      { mediaType: 'IMAGE', contentType: 'image/jpeg', sizeBytes: 300 * 1024 },
    ]);
    expect(mockCollections.publish).toHaveBeenCalledWith('col1', {
      title: 'شقق البحر',
      items: [
        { storyId: 's1', propertyId: 'p2' },
        { storyId: 's2', propertyId: 'p1' },
      ],
    });
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('one listing is not a collection', async () => {
    await wrap(<CollectionComposerScreen />);
    await screen.findByTestId('collection-listing-p1');
    await act(async () => {
      await fireEvent.press(screen.getByTestId('collection-listing-p1'));
      await fireEvent.changeText(screen.getByTestId('collection-title'), 'x');
    });
    expect(screen.getByTestId('collection-publish').props.accessibilityState?.disabled).toBe(true);
  });

  it('a failure says none went out', async () => {
    mockCollections.publish.mockRejectedValue({ isAxiosError: true, response: { status: 500, data: {} } });
    await wrap(<CollectionComposerScreen />);
    await screen.findByTestId('collection-listing-p1');
    await act(async () => {
      await fireEvent.press(screen.getByTestId('collection-listing-p1'));
      await fireEvent.press(screen.getByTestId('collection-listing-p2'));
      await fireEvent.changeText(screen.getByTestId('collection-title'), 'x');
    });
    await waitFor(() => expect(screen.getByTestId('collection-size')).toBeTruthy());
    await act(async () => {
      await fireEvent.press(screen.getByTestId('collection-publish'));
    });
    await waitFor(() => expect(showAlert).toHaveBeenCalled());
    expect((showAlert as jest.Mock).mock.calls[0][0]).toContain('لم تُنشر أي قصة');
    expect(mockRouter.back).not.toHaveBeenCalled();
  });
});

describe('publishCollection', () => {
  const items = [
    { propertyId: 'p1', photo: { uri: 'a', sizeBytes: 1 } },
    { propertyId: 'p2', caption: ' هنا ', photo: { uri: 'b', sizeBytes: 2 } },
  ];

  it('a failed upload is retried once; still failing, nothing is published', async () => {
    mockStories.uploadToSlot.mockResolvedValueOnce(500).mockResolvedValue(200);
    await publishCollection({ title: 't', items });
    expect(mockStories.uploadToSlot).toHaveBeenCalledTimes(3);
    expect(mockCollections.publish).toHaveBeenCalledWith('col1', {
      title: 't',
      items: [
        { storyId: 's1', propertyId: 'p1' },
        { storyId: 's2', propertyId: 'p2', caption: 'هنا' },
      ],
    });

    mockCollections.publish.mockClear();
    mockStories.uploadToSlot.mockResolvedValue(403);
    await expect(publishCollection({ title: 't', items })).rejects.toThrow('upload 403');
    expect(mockCollections.publish).not.toHaveBeenCalled();
  });

  it('files not there yet: publish retried once', async () => {
    mockCollections.publish
      .mockRejectedValueOnce({ response: { data: { code: 'STORY_UPLOAD_INCOMPLETE' } } })
      .mockResolvedValue({ id: 'col1', stories: [] });
    await publishCollection({ title: 't', items, campaignId: 'cmp1' });
    expect(mockCollections.publish).toHaveBeenCalledTimes(2);
    expect(mockCollections.publish.mock.calls[0][1]).toMatchObject({ campaignId: 'cmp1' });
  });

  it('sizes', () => {
    expect(totalBytes([{ uri: '', sizeBytes: 5 }, null, undefined])).toBe(5);
    expect(sizeLabel(2.44 * 1024 * 1024)).toEqual({ value: '2.4', unit: 'mb' });
    expect(sizeLabel(10)).toEqual({ value: '1', unit: 'kb' });
  });
});
