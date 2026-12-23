import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { getInfoAsync } from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import * as VideoThumbnails from 'expo-video-thumbnails';

import { listingMatchesService } from '@/shared/api/listingMatches.service';
import { storiesService } from '@/shared/api/stories.service';
import { storyListingsService } from '@/shared/api/storyListings.service';
import { storyScheduleService } from '@/shared/api/storySchedule.service';
import { userService } from '@/shared/api/user.service';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { showPermissionDenied } from '@/shared/utils/permissionDenied';

import StoryComposer from '../components/StoryComposer';
import { useStoryUploadStore } from '../storyUploadStore';

jest.mock('@gorhom/bottom-sheet');
const mockRouter = { back: jest.fn(), push: jest.fn(), replace: jest.fn(), canGoBack: () => true };
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
  UIImagePickerPreferredAssetRepresentationMode: { Compatible: 'compatible' },
  VideoExportPreset: { H264_1280x720: 6, Passthrough: 0 },
}));
jest.mock('expo-video-thumbnails', () => ({ getThumbnailAsync: jest.fn() }));
// The preview's player: what it's told, not the native video
const mockPlayer = {
  play: jest.fn(),
  pause: jest.fn(),
  muted: false,
  currentTime: 0,
  addListener: jest.fn(() => ({ remove: jest.fn() })),
};
jest.mock('expo-video', () => ({
  useVideoPlayer: (_uri: string, setup: (p: unknown) => void) => {
    setup(mockPlayer);
    return mockPlayer;
  },
  VideoView: 'VideoView',
}));
// The native trimmer and the in-app camera: absent (older app builds)
// unless a test sets them
let mockEditor: { trimVideo: jest.Mock; bitrateControl?: boolean } | null = null;
let mockCameraModule: object | null = null;
jest.mock('expo', () => ({
  requireOptionalNativeModule: (name: string) =>
    name === 'ExpoCamera' ? mockCameraModule : mockEditor,
}));
jest.mock('expo-image-manipulator', () => ({
  ImageManipulator: { manipulate: jest.fn() },
  SaveFormat: { JPEG: 'jpeg' },
}));
jest.mock('expo-camera', () => ({
  CameraView: 'CameraView',
  useCameraPermissions: () => [null, jest.fn()],
  useMicrophonePermissions: () => [null, jest.fn()],
}));
// The camera screen itself has its own spec: here it hands back what it shot
let mockCameraProps: Record<string, any> = {};
jest.mock('@/features/stories/components/camera/StoryCamera', () => {
  const { View } = jest.requireActual('react-native');
  return function MockStoryCamera(props: Record<string, any>) {
    mockCameraProps = props;
    return <View testID="story-camera" />;
  };
});
jest.mock('expo-file-system/legacy', () => ({ getInfoAsync: jest.fn() }));
jest.mock('@/shared/api/stories.service', () => ({
  storiesService: { createUpload: jest.fn(), uploadToSlot: jest.fn(), publish: jest.fn() },
}));
jest.mock('@/shared/api/storySchedule.service', () => ({
  storyScheduleService: { schedule: jest.fn() },
}));
jest.mock('@/shared/api/user.service', () => ({
  userService: { getUserProperties: jest.fn() },
}));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
jest.mock('@/shared/utils/permissionDenied', () => ({ showPermissionDenied: jest.fn() }));

let mockStoriesOn = false;
jest.mock('@/shared/hooks/config/useFeatureFlag', () => ({
  useFeatureFlag: (key: string) => key === 'business-stories' && mockStoriesOn,
}));
jest.mock('@/shared/api/listingMatches.service', () => ({
  listingMatchesService: { get: jest.fn() },
}));
jest.mock('@/shared/api/storyListings.service', () => ({
  storyListingsService: { priceDrop: jest.fn() },
}));
// Business Stories F4 «قالب»: the API's built-in list
jest.mock('@/shared/api/templates.service', () => ({
  templatesService: {
    list: () =>
      Promise.resolve({
        builtIn: [
          {
            key: 'apartment-sale',
            name: { ar: 'شقة للبيع', en: 'Apartment for sale' },
            tag: { ar: 'للبيع', en: 'For sale' },
            title: { ar: 'شقة في {{location}}', en: 'Apartment in {{location}}' },
            style: 'navy',
            needsListing: true,
            showPrice: true,
          },
        ],
        mine: [],
      }),
    save: jest.fn(),
    remove: jest.fn(),
  },
}));
const mockCampaigns = { list: jest.fn() };
jest.mock('@/shared/api/campaigns.service', () => ({
  campaignsService: { list: (...a: unknown[]) => mockCampaigns.list(...a) },
}));

let mockIsBusiness = true;
jest.mock('@/shared/hooks/auth/useIdentity', () => ({
  useIdentity: () => ({ isBusiness: mockIsBusiness }),
}));

const asset = (over: Partial<ImagePicker.ImagePickerAsset> = {}) => ({
  canceled: false,
  assets: [{ uri: 'file:///p.jpg', mimeType: 'image/jpeg', fileSize: 2048, width: 1080, height: 1920, ...over }],
});
const slot = {
  storyId: 's1',
  uploadUrlExpiresAt: '2999-01-01T00:00:00.000Z',
  publishBefore: '2999-01-01T00:00:00.000Z',
  media: { method: 'PUT', url: 'https://s3.test/put', headers: {} },
};

const renderComposer = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StoryComposer />
    </QueryClientProvider>,
  );

describe('StoryComposer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsBusiness = true;
    mockEditor = null;
    mockCameraModule = null;
    mockCameraProps = {};
    useAuthStore.setState({ token: 't', activeIdentity: { id: 'co-1' } as never });
    (listingMatchesService.get as jest.Mock).mockResolvedValue({
      total: 0,
      outsideApp: 0,
      matches: [],
    });
    (userService.getUserProperties as jest.Mock).mockResolvedValue([
      { id: 'p1', location: 'السالمية', categoryLabel: 'شقة', type: 'سكني', images: [], price: 350 },
    ]);
    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue(asset());
    (storiesService.createUpload as jest.Mock).mockResolvedValue(slot);
    (storiesService.uploadToSlot as jest.Mock).mockResolvedValue(200);
    (storiesService.publish as jest.Mock).mockResolvedValue({ id: 's1' });
  });

  const pick = async (screen: Awaited<ReturnType<typeof renderComposer>>) => {
    await act(async () => {
      await fireEvent.press(screen.getByTestId('composer-pick-library'));
    });
  };

  it('individuals cannot post', async () => {
    mockIsBusiness = false;
    const screen = await renderComposer();
    expect(screen.getByText('نشر القصص متاح للشركات والمكاتب فقط')).toBeTruthy();
    expect(screen.queryByTestId('composer-pick-library')).toBeNull();
  });

  describe('the in-app camera (1.7.0 builds)', () => {
    beforeEach(() => {
      mockCameraModule = {};
    });

    it('opens straight into the camera, with the gallery in it', async () => {
      const screen = await renderComposer();
      expect(screen.getByTestId('story-camera')).toBeTruthy();
      // Story videos are recorded at 2.5 Mbps, not the phone's 6–12
      expect(mockCameraProps.videoBitrate).toBe(2_500_000);
      // The old «اضف قصة جديدة» start screen is gone
      expect(screen.queryByTestId('composer-pick-library')).toBeNull();

      await act(async () => {
        mockCameraProps.onPickLibrary();
      });
      expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalled();
    });

    it('a photo from the camera goes through the same checks to the preview', async () => {
      (getInfoAsync as jest.Mock).mockResolvedValue({ exists: true, size: 4096 });
      const screen = await renderComposer();

      await act(async () => {
        await mockCameraProps.onCaptured({
          kind: 'photo',
          uri: 'file:///shot.jpg',
          width: 1080,
          height: 1920,
        });
      });

      expect(screen.getByTestId('composer-preview').props.source).toEqual({
        uri: 'file:///shot.jpg',
      });
      expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
    });

    it('× on the preview goes back to the camera', async () => {
      (getInfoAsync as jest.Mock).mockResolvedValue({ exists: true, size: 4096 });
      const screen = await renderComposer();
      await act(async () => {
        await mockCameraProps.onCaptured({
          kind: 'photo',
          uri: 'file:///shot.jpg',
          width: 1080,
          height: 1920,
        });
      });

      await act(async () => {
        await fireEvent.press(screen.getByTestId('composer-change'));
      });
      expect(screen.getByTestId('story-camera')).toBeTruthy();
    });
  });

  it('picks from the gallery as a compatible JPEG and previews it', async () => {
    const screen = await renderComposer();
    await pick(screen);
    expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        mediaTypes: ['images', 'videos'],
        preferredAssetRepresentationMode: 'compatible',
        // Videos: at most 60 s, exported as 720p H.264 on iOS
        videoMaxDuration: 60,
        videoExportPreset: 6,
      }),
    );
    expect(screen.getByTestId('composer-preview').props.source).toEqual({ uri: 'file:///p.jpg' });
  });

  it('a HEIC photo is refused', async () => {
    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue(
      asset({ mimeType: 'image/heic', uri: 'file:///p.heic' }),
    );
    const screen = await renderComposer();
    await pick(screen);
    expect(showAlert).toHaveBeenCalledWith('تنبيه', 'نوع الصورة غير مدعوم (JPEG أو PNG أو WebP)');
    expect(screen.queryByTestId('composer-preview')).toBeNull();
  });

  it('a photo over 10 MB is refused', async () => {
    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue(
      asset({ fileSize: 11 * 1024 * 1024 }),
    );
    const screen = await renderComposer();
    await pick(screen);
    expect(showAlert).toHaveBeenCalledWith('تنبيه', 'حجم الصورة يتجاوز 10 ميجابايت');
  });

  it('reads the size from the file when the picker does not give it', async () => {
    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue(asset({ fileSize: undefined }));
    (getInfoAsync as jest.Mock).mockResolvedValue({ exists: true, size: 4096 });
    const screen = await renderComposer();
    await pick(screen);
    await act(async () => {
      await fireEvent.press(screen.getByTestId('composer-publish'));
    });
    expect(storiesService.createUpload).toHaveBeenCalledWith({
      mediaType: 'IMAGE',
      contentType: 'image/jpeg',
      sizeBytes: 4096,
    });
  });

  it('takes a caption of up to 200 characters', async () => {
    const screen = await renderComposer();
    await pick(screen);
    const input = screen.getByTestId('composer-caption');
    expect(input.props.maxLength).toBe(200);
    expect(input.props.placeholder).toBe('اضافة شرح توضيحي....');
  });

  it('the image+ button links a listing, shown as a chip that can be removed', async () => {
    const screen = await renderComposer();
    await pick(screen);
    await waitFor(() => expect(screen.getByText('شقة · السالمية')).toBeTruthy());
    await act(async () => {
      await fireEvent.press(screen.getByText('شقة · السالمية'));
    });
    expect(screen.getByTestId('composer-linked')).toHaveTextContent(/شقة · السالمية/);
    await act(async () => {
      await fireEvent.press(screen.getByTestId('composer-unlink'));
    });
    expect(screen.queryByTestId('composer-linked')).toBeNull();
  });

  // Business Stories B6: «نشر قصة تم البيع», from closing the ad
  it('opened for a closed ad: already linked to it, and published so', async () => {
    mockParams = { propertyId: 'closed-1', propertyLabel: 'تم البيع · بيت · حولي' };
    const screen = await renderComposer();
    await pick(screen);
    expect(screen.getByTestId('composer-linked')).toHaveTextContent(/تم البيع · بيت · حولي/);
    await act(async () => {
      await fireEvent.press(screen.getByTestId('composer-publish'));
    });
    expect(storiesService.publish).toHaveBeenCalledWith(
      's1',
      expect.objectContaining({ propertyId: 'closed-1' }),
    );
    mockParams = {};
  });

  // Business Stories B5, from lowering the ad's price
  describe('«تخفيض السعر»', () => {
    beforeEach(() => {
      mockStoriesOn = true;
      mockParams = { propertyId: 'p1', propertyLabel: 'شقة · السالمية', priceDrop: '1' };
      (storyListingsService.priceDrop as jest.Mock).mockResolvedValue({
        drop: { oldPrice: 400, newPrice: 350, percent: 12 },
        interestedClientIds: ['c1', 'c2'],
      });
    });
    afterEach(() => {
      mockStoriesOn = false;
      mockParams = {};
    });
    const open = async () => {
      const screen = await renderComposer();
      await pick(screen);
      await waitFor(() => expect(screen.getByTestId('composer-price-drop')).toBeTruthy());
      return screen;
    };
    const press = (screen: Awaited<ReturnType<typeof open>>, id: string) =>
      act(async () => {
        await fireEvent.press(screen.getByTestId(id));
      });

    it('is for everyone by default, with the ad and its drop', async () => {
      const screen = await open();
      expect(screen.getByText('تخفيض السعر 12%')).toBeTruthy();
      await press(screen, 'composer-publish');
      expect(storiesService.publish).toHaveBeenCalledWith('s1', {
        propertyId: 'p1',
        priceDrop: true,
      });
    });

    it('one tap makes it for those who asked before, another undoes it', async () => {
      const screen = await open();
      await press(screen, 'composer-interested-chip');
      // Its own chip says it: no second one for the audience
      expect(screen.queryByTestId('composer-audience-chip')).toBeNull();
      await press(screen, 'composer-interested-chip');
      await press(screen, 'composer-interested-chip');
      await press(screen, 'composer-publish');
      expect(storiesService.publish).toHaveBeenCalledWith('s1', {
        propertyId: 'p1',
        priceDrop: true,
        audience: { mode: 'SELECTED', clientIds: ['c1', 'c2'], listIds: [] },
      });
    });

    it('taking the discount off leaves a normal story, for everyone', async () => {
      const screen = await open();
      await press(screen, 'composer-interested-chip');
      await press(screen, 'composer-price-drop');
      expect(screen.queryByTestId('composer-interested-chip')).toBeNull();
      await press(screen, 'composer-publish');
      expect(storiesService.publish).toHaveBeenCalledWith('s1', { propertyId: 'p1' });
    });

    it('so does unlinking the ad', async () => {
      const screen = await open();
      await press(screen, 'composer-unlink');
      expect(screen.queryByTestId('composer-price-drop')).toBeNull();
      await press(screen, 'composer-publish');
      expect(storiesService.publish).toHaveBeenCalledWith('s1', {});
    });
  });

  // Business Stories D2
  describe('«عملاء مطابقون»', () => {
    const match = (clientId: string) => ({
      clientId,
      name: clientId,
      avatarUrl: null,
      source: 'recorded',
      criteria: [{ key: 'price', met: true }],
      matched: 1,
      stated: 1,
    });
    beforeEach(() => {
      mockStoriesOn = true;
      mockParams = { propertyId: 'p1', propertyLabel: 'شقة · السالمية' };
      (listingMatchesService.get as jest.Mock).mockResolvedValue({
        total: 2,
        outsideApp: 0,
        matches: [match('c1'), match('c2')],
      });
    });
    afterEach(() => {
      mockStoriesOn = false;
      mockParams = {};
    });
    const open = async () => {
      const screen = await renderComposer();
      await pick(screen);
      return screen;
    };
    const press = (screen: Awaited<ReturnType<typeof open>>, id: string) =>
      act(async () => {
        await fireEvent.press(screen.getByTestId(id));
      });

    it('flag off: nothing asked, nothing shown', async () => {
      mockStoriesOn = false;
      const screen = await open();
      expect(screen.queryByTestId('composer-matches-chip')).toBeNull();
      expect(listingMatchesService.get).not.toHaveBeenCalled();
    });

    it('no ad, or an ad that suits nobody: no chip', async () => {
      mockParams = {};
      const none = await open();
      expect(listingMatchesService.get).not.toHaveBeenCalled();
      expect(none.queryByTestId('composer-matches-chip')).toBeNull();
    });

    it('seeing them changes nothing; the picked ones get the story', async () => {
      const screen = await open();
      await waitFor(() => expect(screen.getByTestId('composer-matches-chip')).toBeTruthy());
      expect(screen.getByText('عميلان مطابقان')).toBeTruthy();
      expect(screen.queryByTestId('composer-audience-chip')).toBeNull();
      await press(screen, 'match-c2');
      await press(screen, 'matches-done');
      expect(screen.getByTestId('composer-audience-chip')).toHaveTextContent(/عميل مطابق/);
      await press(screen, 'composer-publish');
      expect(storiesService.publish).toHaveBeenCalledWith('s1', {
        propertyId: 'p1',
        audience: {
          mode: 'SELECTED',
          clientIds: [],
          listIds: [],
          match: { propertyId: 'p1', clientIds: ['c2'] },
        },
      });
    });

    it('unlinking the ad drops them, and asks who before publishing', async () => {
      const screen = await open();
      await waitFor(() => expect(screen.getByTestId('composer-matches-chip')).toBeTruthy());
      await press(screen, 'match-c1');
      await press(screen, 'matches-done');
      await press(screen, 'composer-unlink');
      expect(screen.queryByTestId('composer-matches-chip')).toBeNull();
      await press(screen, 'composer-publish');
      expect(storiesService.publish).not.toHaveBeenCalled();
      expect(showAlert).toHaveBeenCalledWith(
        'تنبيه',
        expect.stringContaining('لم تختر من يرى القصة'),
      );
    });
  });

  describe('«جدولة» (Business Stories F3)', () => {
    // 12:00 in Kuwait
    const NOW = Date.parse('2026-12-20T09:00:00.000Z');
    beforeEach(() => {
      mockStoriesOn = true;
      jest.spyOn(Date, 'now').mockReturnValue(NOW);
      (storyScheduleService.schedule as jest.Mock).mockResolvedValue({ id: 's1' });
    });
    afterEach(() => {
      mockStoriesOn = false;
      jest.restoreAllMocks();
      useStoryUploadStore.getState().discard();
    });

    it('flag off: no clock, publishes now', async () => {
      mockStoriesOn = false;
      const screen = await renderComposer();
      await pick(screen);
      expect(screen.queryByTestId('composer-schedule')).toBeNull();
      expect(screen.queryByTestId('schedule-sheet')).toBeNull();
    });

    it('a chosen time shows as a chip; send uploads now and schedules it instead of publishing', async () => {
      const screen = await renderComposer();
      await pick(screen);
      expect(screen.getByTestId('composer-schedule')).toBeTruthy();
      // Tomorrow, 00:00
      await act(async () => {
        await fireEvent.press(screen.getByTestId('schedule-day-2026-12-21'));
      });
      await act(async () => {
        await fireEvent.press(screen.getByTestId('schedule-hour-0'));
      });
      await act(async () => {
        await fireEvent.press(screen.getByTestId('schedule-confirm'));
      });
      expect(screen.getByTestId('composer-schedule-chip')).toBeTruthy();
      expect(screen.getByText(/^تُنشر غداً 00:00$/)).toBeTruthy();
      expect(screen.getByLabelText('جدولة القصة')).toBeTruthy();

      await act(async () => {
        await fireEvent.press(screen.getByTestId('composer-publish'));
      });
      await waitFor(() => expect(storyScheduleService.schedule).toHaveBeenCalled());
      const [id, body] = (storyScheduleService.schedule as jest.Mock).mock.calls[0];
      expect(id).toBe('s1');
      // 00:00 Kuwait is 21:00 UTC the day before
      expect(body.publishAt).toBe('2026-12-20T21:00:00.000Z');
      expect(storiesService.publish).not.toHaveBeenCalled();
      expect(mockRouter.back).toHaveBeenCalled();
    });

    it('✕ on the chip takes the time off: published now', async () => {
      const screen = await renderComposer();
      await pick(screen);
      await act(async () => {
        await fireEvent.press(screen.getAllByTestId(/^schedule-day-/)[1]);
      });
      await act(async () => {
        await fireEvent.press(screen.getAllByTestId(/^schedule-hour-/)[0]);
      });
      await act(async () => {
        await fireEvent.press(screen.getByTestId('schedule-confirm'));
      });
      await act(async () => {
        await fireEvent.press(screen.getByTestId('composer-schedule-clear'));
      });
      expect(screen.queryByTestId('composer-schedule-chip')).toBeNull();
      await act(async () => {
        await fireEvent.press(screen.getByTestId('composer-publish'));
      });
      await waitFor(() => expect(storiesService.publish).toHaveBeenCalled());
      expect(storyScheduleService.schedule).not.toHaveBeenCalled();
    });
  });

  // Business Stories B8 «فرصة استثمارية»
  describe('F4 templates', () => {
    beforeEach(() => {
      mockStoriesOn = true;
      (userService.getUserProperties as jest.Mock).mockResolvedValue([
        { id: 'p1', location: 'السالمية', categoryLabel: 'شقة', listingType: 'SALE', images: [], price: 90000, area: 120 },
      ]);
    });
    afterEach(() => {
      mockStoriesOn = false;
      useStoryUploadStore.getState().discard();
    });

    it('a template filled from the linked ad shows on the preview and goes with the story', async () => {
      const screen = await renderComposer();
      await pick(screen);
      await waitFor(() => expect(screen.getByText('شقة · السالمية')).toBeTruthy());
      await act(async () => {
        await fireEvent.press(screen.getByText('شقة · السالمية'));
      });
      await act(async () => {
        await fireEvent.press(await screen.findByTestId('template-apartment-sale'));
      });
      await act(async () => {
        await fireEvent.press(screen.getByTestId('template-done'));
      });
      expect(screen.getByTestId('story-template-overlay')).toBeTruthy();
      expect(screen.getByText('قالب: شقة في السالمية')).toBeTruthy();
      await act(async () => {
        await fireEvent.press(screen.getByTestId('composer-publish'));
      });
      await waitFor(() => expect(storiesService.publish).toHaveBeenCalled());
      expect((storiesService.publish as jest.Mock).mock.calls[0][1]).toEqual({
        propertyId: 'p1',
        overlay: { template: 'apartment-sale', title: 'شقة في السالمية', tag: 'للبيع', style: 'navy', showPrice: true },
      });
    });

    it('flag off: no template chip', async () => {
      mockStoriesOn = false;
      const screen = await renderComposer();
      await pick(screen);
      expect(screen.queryByTestId('composer-template-chip')).toBeNull();
    });
  });

  describe('investment figures', () => {
    beforeEach(() => {
      mockStoriesOn = true;
      (userService.getUserProperties as jest.Mock).mockResolvedValue([
        {
          id: 'p1',
          location: 'السالمية',
          categoryLabel: 'عمارة',
          listingType: 'SALE',
          images: [],
          price: 100000,
          propertyIncome: 500,
        },
        { id: 'p2', location: 'حولي', categoryLabel: 'شقة', listingType: 'RENT', images: [], price: 350 },
      ]);
    });
    afterEach(() => {
      mockStoriesOn = false;
      useStoryUploadStore.getState().discard();
    });
    const link = async (screen: Awaited<ReturnType<typeof renderComposer>>, label: string) => {
      await waitFor(() => expect(screen.getByText(label)).toBeTruthy());
      await act(async () => {
        await fireEvent.press(screen.getByText(label));
      });
    };

    it('offered on a sale ad only; the rent goes with the story, the yield on the chip', async () => {
      const screen = await renderComposer();
      await pick(screen);
      expect(screen.queryByTestId('composer-investment-chip')).toBeNull();
      await link(screen, 'شقة · حولي');
      expect(screen.queryByTestId('composer-investment-chip')).toBeNull();
      await link(screen, 'عمارة · السالمية');
      expect(screen.getByTestId('composer-investment-chip')).toBeTruthy();
      // Starts from the ad's «مدخول العقار», monthly
      expect(screen.getByTestId('investment-rent').props.value).toBe('500');
      await act(async () => {
        await fireEvent.press(screen.getByTestId('investment-save'));
      });
      expect(screen.getByText('فرصة استثمارية · عائد 6%')).toBeTruthy();
      await act(async () => {
        await fireEvent.press(screen.getByTestId('composer-publish'));
      });
      await waitFor(() => expect(storiesService.publish).toHaveBeenCalled());
      expect((storiesService.publish as jest.Mock).mock.calls[0][1]).toEqual({
        propertyId: 'p1',
        investment: { rent: 500, period: 'MONTHLY' },
      });
    });

    it('linking another ad drops the figures', async () => {
      const screen = await renderComposer();
      await pick(screen);
      await link(screen, 'عمارة · السالمية');
      await act(async () => {
        await fireEvent.press(screen.getByTestId('investment-save'));
      });
      await link(screen, 'شقة · حولي');
      await act(async () => {
        await fireEvent.press(screen.getByTestId('composer-publish'));
      });
      await waitFor(() => expect(storiesService.publish).toHaveBeenCalled());
      expect((storiesService.publish as jest.Mock).mock.calls[0][1]).toEqual({ propertyId: 'p2' });
    });
  });

  // Business Stories E1 «ضمن حملة»
  describe('campaigns', () => {
    const campaign = (over: Record<string, unknown> = {}) => ({
      id: 'cmp1',
      name: 'عروض الشتاء',
      description: null,
      status: 'DRAFT',
      audience: { mode: 'ALL_CLIENTS' },
      startsAt: null,
      endsAt: null,
      listings: [],
      storyCount: 0,
      createdAt: '2026-12-20T10:00:00.000Z',
      updatedAt: '2026-12-20T10:00:00.000Z',
      ...over,
    });
    beforeEach(() => {
      mockStoriesOn = true;
      mockCampaigns.list.mockResolvedValue([
        campaign(),
        campaign({ id: 'old', name: 'حملة قديمة', status: 'ARCHIVED' }),
        campaign({ id: 'paused', name: 'حملة متوقفة', status: 'PAUSED' }),
        campaign({ id: 'done', name: 'حملة منتهية', status: 'COMPLETED' }),
      ]);
    });
    afterEach(() => {
      mockStoriesOn = false;
      mockParams = {};
      useStoryUploadStore.getState().discard();
    });

    it('picked in the sheet: the story goes into it and starts with its audience', async () => {
      const screen = await renderComposer();
      await pick(screen);
      await waitFor(() => expect(screen.getByText('ضمن حملة: —')).toBeTruthy());
      // An archived one isn't offered
      expect(screen.queryByText('حملة قديمة')).toBeNull();
      // Nor a paused or completed one (E3)
      expect(screen.queryByText('حملة متوقفة')).toBeNull();
      expect(screen.queryByText('حملة منتهية')).toBeNull();
      await act(async () => {
        await fireEvent.press(screen.getByText('عروض الشتاء'));
      });
      expect(screen.getByText('ضمن حملة: عروض الشتاء')).toBeTruthy();
      await act(async () => {
        await fireEvent.press(screen.getByTestId('composer-publish'));
      });
      await waitFor(() => expect(storiesService.publish).toHaveBeenCalled());
      expect((storiesService.publish as jest.Mock).mock.calls[0][1]).toMatchObject({
        campaignId: 'cmp1',
        audience: expect.objectContaining({ mode: 'ALL_CLIENTS' }),
      });
    });

    it('opened from a campaign: already in it; ✕ takes it out', async () => {
      mockParams = { campaignId: 'cmp1' };
      const screen = await renderComposer();
      await pick(screen);
      await waitFor(() => expect(screen.getByText('ضمن حملة: عروض الشتاء')).toBeTruthy());
      await act(async () => {
        await fireEvent.press(screen.getByTestId('composer-campaign-clear'));
      });
      expect(screen.getByText('ضمن حملة: —')).toBeTruthy();
      await act(async () => {
        await fireEvent.press(screen.getByTestId('composer-publish'));
      });
      await waitFor(() => expect(storiesService.publish).toHaveBeenCalled());
      expect((storiesService.publish as jest.Mock).mock.calls[0][1]).not.toHaveProperty('campaignId');
    });

    it('no campaign yet: no chip', async () => {
      mockCampaigns.list.mockResolvedValue([]);
      const screen = await renderComposer();
      await pick(screen);
      await waitFor(() => expect(mockCampaigns.list).toHaveBeenCalled());
      expect(screen.queryByTestId('composer-campaign-chip')).toBeNull();
    });
  });

  it('× on the preview goes back to choosing', async () => {
    const screen = await renderComposer();
    await pick(screen);
    await act(async () => {
      await fireEvent.press(screen.getByTestId('composer-change'));
    });
    expect(screen.queryByTestId('composer-preview')).toBeNull();
    expect(screen.getByTestId('composer-pick-library')).toBeTruthy();
    expect(mockRouter.back).not.toHaveBeenCalled();
  });

  it('publishes with the caption and the chosen listing, then closes', async () => {
    const screen = await renderComposer();
    await pick(screen);
    await fireEvent.changeText(screen.getByTestId('composer-caption'), ' عرض جديد ');
    await waitFor(() => expect(screen.getByText('شقة · السالمية')).toBeTruthy());
    await act(async () => {
      await fireEvent.press(screen.getByText('شقة · السالمية'));
    });
    await act(async () => {
      await fireEvent.press(screen.getByTestId('composer-publish'));
    });

    expect(storiesService.createUpload).toHaveBeenCalledWith({
      mediaType: 'IMAGE',
      contentType: 'image/jpeg',
      sizeBytes: 2048,
    });
    expect(storiesService.publish).toHaveBeenCalledWith('s1', {
      caption: 'عرض جديد',
      propertyId: 'p1',
    });
    expect(mockRouter.back).toHaveBeenCalled();
  });

  // Posting runs in the background (WhatsApp style): the composer closes at
  // once, and a refused post waits on the author's ring with why
  it('a refused publish closes the composer and waits on the ring with why', async () => {
    (storiesService.publish as jest.Mock).mockRejectedValue({
      response: { data: { code: 'STORY_LIMIT' } },
    });
    const screen = await renderComposer();
    await pick(screen);
    await act(async () => {
      await fireEvent.press(screen.getByTestId('composer-publish'));
    });
    expect(mockRouter.back).toHaveBeenCalled();
    await waitFor(() =>
      expect(useStoryUploadStore.getState().post).toEqual(
        expect.objectContaining({
          status: 'failed',
          error: 'وصلت للحد الأقصى من القصص، حاول لاحقاً',
        }),
      ),
    );
    useStoryUploadStore.getState().discard();
  });

  it('a company without a subscription gets the plans prompt', async () => {
    (storiesService.createUpload as jest.Mock).mockRejectedValue({
      response: { data: { code: 'SUBSCRIPTION_REQUIRED' } },
    });
    const screen = await renderComposer();
    await pick(screen);
    await act(async () => {
      await fireEvent.press(screen.getByTestId('composer-publish'));
    });
    const titles = (showAlert as jest.Mock).mock.calls.map((c: unknown[]) => c[0]);
    expect(titles).not.toContain('تعذر نشر القصة');
    expect(titles.some((t) => t === 'اشترك للمتابعة' || t === 'انتهت باقة شركتك')).toBe(true);
  });

  it('a camera that is not allowed says so', async () => {
    (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({ granted: false });
    const screen = await renderComposer();
    await act(async () => {
      await fireEvent.press(screen.getByTestId('composer-take-photo'));
    });
    expect(showPermissionDenied).toHaveBeenCalledWith('camera');
    expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
  });

  describe('video', () => {
    const videoAsset = (over: Partial<ImagePicker.ImagePickerAsset> = {}) =>
      asset({
        uri: 'file:///v.mp4',
        type: 'video',
        mimeType: 'video/mp4',
        fileSize: 8 * 1024 * 1024,
        duration: 12_000,
        ...over,
      });

    beforeEach(() => {
      (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue(videoAsset());
      (VideoThumbnails.getThumbnailAsync as jest.Mock).mockResolvedValue({
        uri: 'file:///poster.jpg',
      });
      (getInfoAsync as jest.Mock).mockResolvedValue({ exists: true, size: 50_000 });
      (storiesService.createUpload as jest.Mock).mockResolvedValue({
        ...slot,
        poster: { method: 'PUT', url: 'https://s3.test/poster', headers: {} },
      });
    });

    it('a picked video plays in the preview; its poster is made for the upload', async () => {
      const screen = await renderComposer();
      await pick(screen);
      expect(VideoThumbnails.getThumbnailAsync).toHaveBeenCalledWith('file:///v.mp4', {
        time: 0,
        quality: 0.7,
      });
      expect(screen.getByTestId('composer-preview')).toBeTruthy();
      expect(mockPlayer.play).toHaveBeenCalled();
      // App builds without the trimmer: no trim bar
      expect(screen.queryByTestId('composer-trim')).toBeNull();
    });

    // Owner: how big the video uploads, as WhatsApp shows it
    it('without the trimmer, shows the size the file uploads as it is', async () => {
      const screen = await renderComposer();
      await pick(screen);
      expect(screen.getByTestId('composer-video-size')).toHaveTextContent('8.0 MB');
    });

    it('publishes the video with its poster', async () => {
      const screen = await renderComposer();
      await pick(screen);
      await act(async () => {
        await fireEvent.press(screen.getByTestId('composer-publish'));
      });
      expect(storiesService.createUpload).toHaveBeenCalledWith({
        mediaType: 'VIDEO',
        contentType: 'video/mp4',
        sizeBytes: 8 * 1024 * 1024,
        poster: { contentType: 'image/jpeg', sizeBytes: 50_000 },
      });
      expect((storiesService.uploadToSlot as jest.Mock).mock.calls.map((c) => c[1])).toEqual([
        'file:///poster.jpg',
        'file:///v.mp4',
      ]);
      expect(mockRouter.back).toHaveBeenCalled();
    });

    it.each([
      ['over 60 s', { duration: 61_000 }, 'مدة الفيديو تتجاوز 60 ثانية'],
      ['over 50 MB', { fileSize: 51 * 1024 * 1024 }, 'حجم الفيديو يتجاوز 50 ميجابايت'],
      ['a WebM', { mimeType: 'video/webm', uri: 'file:///v.webm' }, 'نوع الفيديو غير مدعوم (MP4 أو MOV)'],
    ])('%s is refused before uploading', async (_label, over, message) => {
      (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue(videoAsset(over));
      const screen = await renderComposer();
      await pick(screen);
      expect(showAlert).toHaveBeenCalledWith('تنبيه', message);
      expect(screen.queryByTestId('composer-preview')).toBeNull();
      expect(VideoThumbnails.getThumbnailAsync).not.toHaveBeenCalled();
    });

    it('a poster over 1 MB is made again at a lower quality', async () => {
      (getInfoAsync as jest.Mock)
        .mockResolvedValueOnce({ exists: true, size: 2 * 1024 * 1024 })
        .mockResolvedValueOnce({ exists: true, size: 300_000 });
      const screen = await renderComposer();
      await pick(screen);
      expect((VideoThumbnails.getThumbnailAsync as jest.Mock).mock.calls.map((c) => c[1].quality)).toEqual([0.7, 0.4]);
      expect(screen.getByTestId('composer-preview')).toBeTruthy();
    });

    it('a video whose still cannot be made is refused', async () => {
      (VideoThumbnails.getThumbnailAsync as jest.Mock).mockRejectedValue(new Error('codec'));
      const screen = await renderComposer();
      await pick(screen);
      expect(showAlert).toHaveBeenCalledWith('تنبيه', 'تعذر تجهيز الفيديو، اختر فيديو آخر');
      expect(screen.queryByTestId('composer-preview')).toBeNull();
    });

    // Owner: a story video can be a minute (was 30 s)
    it('takes a 45 s video as it is, with no alert', async () => {
      (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue(
        videoAsset({ duration: 45_000 }),
      );
      const screen = await renderComposer();
      await pick(screen);
      expect(showAlert).not.toHaveBeenCalled();
      expect(screen.getByTestId('composer-preview')).toBeTruthy();
    });

    it('the camera can record up to 60 s too', async () => {
      (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({ granted: true });
      (ImagePicker.launchCameraAsync as jest.Mock).mockResolvedValue({ canceled: true, assets: [] });
      const screen = await renderComposer();
      await act(async () => {
        await fireEvent.press(screen.getByTestId('composer-take-photo'));
      });
      expect(ImagePicker.launchCameraAsync).toHaveBeenCalledWith(
        expect.objectContaining({ mediaTypes: ['images', 'videos'], videoMaxDuration: 60 }),
      );
    });

    describe('with the trimmer (new app builds)', () => {
      beforeEach(() => {
        mockEditor = {
          trimVideo: jest.fn().mockResolvedValue({
            uri: 'file:///cut.mp4',
            sizeBytes: 6 * 1024 * 1024,
            durationMs: 60_000,
          }),
        };
      });

      it('takes a longer video and starts with its first 60 s', async () => {
        (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue(
          videoAsset({ duration: 120_000, fileSize: 90 * 1024 * 1024 }),
        );
        const screen = await renderComposer();
        await pick(screen);
        expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledWith(
          expect.not.objectContaining({ videoMaxDuration: expect.anything() }),
        );
        expect(showAlert).not.toHaveBeenCalled();
        expect(screen.getByTestId('composer-trim-range')).toHaveTextContent('0:00 - 1:00');
      });

      it('shows about how big the kept part uploads, after the times', async () => {
        (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue(
          videoAsset({ duration: 120_000, fileSize: 90 * 1024 * 1024 }),
        );
        const screen = await renderComposer();
        await pick(screen);
        // Half of a 90 MB video, cut as it is (no compression on this build)
        expect(screen.getByTestId('composer-trim-range')).toHaveTextContent('0:00 - 1:00');
        expect(screen.getByTestId('composer-trim-size')).toHaveTextContent('45 MB');
      });

      it('cuts it before upload and sends the cut file with its own poster', async () => {
        (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue(
          videoAsset({ duration: 120_000, fileSize: 90 * 1024 * 1024 }),
        );
        const screen = await renderComposer();
        await pick(screen);
        await act(async () => {
          await fireEvent.press(screen.getByTestId('composer-sound'));
        });
        await act(async () => {
          await fireEvent.press(screen.getByTestId('composer-publish'));
        });
        expect(mockEditor?.trimVideo).toHaveBeenCalledWith('file:///v.mp4', {
          startMs: 0,
          endMs: 60_000,
          muted: true,
        });
        expect(VideoThumbnails.getThumbnailAsync).toHaveBeenLastCalledWith(
          'file:///cut.mp4',
          { time: 0, quality: 0.7 },
        );
        expect(storiesService.createUpload).toHaveBeenCalledWith(
          expect.objectContaining({ contentType: 'video/mp4', sizeBytes: 6 * 1024 * 1024 }),
        );
        expect((storiesService.uploadToSlot as jest.Mock).mock.calls.map((c) => c[1])).toContain(
          'file:///cut.mp4',
        );
        expect(mockRouter.back).toHaveBeenCalled();
      });

      it('a short video with its sound is sent as it is', async () => {
        const screen = await renderComposer();
        await pick(screen);
        await act(async () => {
          await fireEvent.press(screen.getByTestId('composer-publish'));
        });
        expect(mockEditor?.trimVideo).not.toHaveBeenCalled();
        expect((storiesService.uploadToSlot as jest.Mock).mock.calls.map((c) => c[1])).toContain(
          'file:///v.mp4',
        );
      });

      it('a cut that fails says so and uploads nothing', async () => {
        mockEditor?.trimVideo.mockRejectedValue(new Error('export failed'));
        const screen = await renderComposer();
        await pick(screen);
        await act(async () => {
          await fireEvent.press(screen.getByTestId('composer-sound'));
        });
        await act(async () => {
          await fireEvent.press(screen.getByTestId('composer-publish'));
        });
        expect(showAlert).toHaveBeenCalledWith('تنبيه', 'تعذر تجهيز الفيديو، اختر فيديو آخر');
        expect(storiesService.createUpload).not.toHaveBeenCalled();
        expect(mockRouter.back).not.toHaveBeenCalled();
      });

      // App 1.8.0: the video is compressed after «نشر», in the background
      describe('with compression (app 1.8.0)', () => {
        beforeEach(() => {
          if (mockEditor) mockEditor.bitrateControl = true;
        });
        const settle = () => act(() => new Promise((r) => setTimeout(r, 0)));

        it('the size is what 60 s at 2.5 Mbps comes to, not the source', async () => {
          (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue(
            videoAsset({ duration: 120_000, fileSize: 90 * 1024 * 1024 }),
          );
          const screen = await renderComposer();
          await pick(screen);
          expect(screen.getByTestId('composer-trim-size')).toHaveTextContent('19 MB');
        });

        it('the gallery hands over the original: it is encoded once, by us', async () => {
          const screen = await renderComposer();
          await pick(screen);
          expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledWith(
            expect.objectContaining({ videoExportPreset: ImagePicker.VideoExportPreset.Passthrough }),
          );
        });

        it('a heavy video: the composer closes at once; compressed to 2.5 Mbps, then uploaded', async () => {
          let finish: (v: unknown) => void = () => undefined;
          mockEditor?.trimVideo.mockReturnValue(
            new Promise((r) => {
              finish = r;
            }),
          );
          // 8 MB in 12 s: about 5.6 Mbps
          const screen = await renderComposer();
          await pick(screen);
          await act(async () => {
            await fireEvent.press(screen.getByTestId('composer-publish'));
          });
          expect(mockRouter.back).toHaveBeenCalled();
          expect(useStoryUploadStore.getState().post?.status).toBe('preparing');
          expect(mockEditor?.trimVideo).toHaveBeenCalledWith('file:///v.mp4', {
            startMs: 0,
            endMs: 12_000,
            muted: false,
            videoBitrate: 2_500_000,
            audioBitrate: 128_000,
          });
          expect(storiesService.createUpload).not.toHaveBeenCalled();

          await act(async () => {
            finish({ uri: 'file:///small.mp4', sizeBytes: 3_800_000, durationMs: 12_000 });
          });
          await settle();
          expect(storiesService.createUpload).toHaveBeenCalledWith(
            expect.objectContaining({ contentType: 'video/mp4', sizeBytes: 3_800_000 }),
          );
          expect((storiesService.uploadToSlot as jest.Mock).mock.calls.map((c) => c[1])).toContain(
            'file:///small.mp4',
          );
        });

        it('a light video is sent as it is', async () => {
          // 1 MB in 12 s: well under the target
          (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue(
            videoAsset({ fileSize: 1024 * 1024 }),
          );
          const screen = await renderComposer();
          await pick(screen);
          await act(async () => {
            await fireEvent.press(screen.getByTestId('composer-publish'));
          });
          await settle();
          expect(mockEditor?.trimVideo).not.toHaveBeenCalled();
          expect((storiesService.uploadToSlot as jest.Mock).mock.calls.map((c) => c[1])).toContain(
            'file:///v.mp4',
          );
        });

        it('a compression that fails shows on «قصتك» with why, not as an alert', async () => {
          mockEditor?.trimVideo.mockRejectedValue(new Error('export failed'));
          const screen = await renderComposer();
          await pick(screen);
          await act(async () => {
            await fireEvent.press(screen.getByTestId('composer-publish'));
          });
          await settle();
          expect(useStoryUploadStore.getState().post).toEqual(
            expect.objectContaining({
              status: 'failed',
              error: 'تعذر تجهيز الفيديو، اختر فيديو آخر',
            }),
          );
          expect(showAlert).not.toHaveBeenCalled();
          expect(storiesService.createUpload).not.toHaveBeenCalled();
        });
      });

      it('a video over 10 minutes is refused', async () => {
        (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue(
          videoAsset({ duration: 11 * 60_000 }),
        );
        const screen = await renderComposer();
        await pick(screen);
        expect(showAlert).toHaveBeenCalledWith('تنبيه', 'الفيديو طويل جداً، اختر فيديو أقصر من 10 دقائق');
        expect(screen.queryByTestId('composer-preview')).toBeNull();
      });
    });
  });
});
