import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getInfoAsync } from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { useState } from 'react';

import {
  EVERYONE,
  forListing,
  isPrivateChoice,
  nothingChosen,
  type StoryAudienceChoice,
} from '@/features/business-stories/audience/audience';
import { AUDIENCE_TEXT } from '@/features/business-stories/audience/strings';
import { useCampaignStory } from '@/features/business-stories/campaigns/useCampaignStory';
import type { EarlyAccessHours } from '@/features/business-stories/earlyAccess/earlyAccess';
import type { InvestmentDraft } from '@/features/business-stories/investment/investment';
import { useMatchStory } from '@/features/business-stories/matching/useMatchStory';
import type { PollDraft } from '@/features/business-stories/polls/poll';
import { usePriceDropStory } from '@/features/business-stories/priceDrop/usePriceDropStory';
import { SCHEDULE_MIN_LEAD_MS } from '@/features/business-stories/scheduling/schedule';
import type { StoryOverlay } from '@/shared/api/templates.service';
import { userService } from '@/shared/api/user.service';
import { useIdentity } from '@/shared/hooks/auth/useIdentity';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { showPermissionDenied } from '@/shared/utils/permissionDenied';

import { useActiveIdentityId } from '../../hooks/useStoriesQueries';
import { type StoryMedia, StoryPrepareError } from '../../publishStory';
import {
  STORY_AUDIO_BITRATE,
  STORY_POSTER_MAX_BYTES,
  STORY_VIDEO_BITRATE,
  STORY_VIDEO_MAX_MS,
  storyPhotoProblem,
  storyPhotoType,
  storyVideoProblem,
  storyVideoType,
} from '../../storyPhoto';
import { shrinkStoryPhoto } from '../../storyPhotoShrink';
import { storyPostBusy, useStoryUploadStore } from '../../storyUploadStore';
import {
  getVideoEditor,
  initialTrim,
  needsEncode,
  STORY_SOURCE_VIDEO_MAX_MS,
  type TrimRange,
} from '../../videoEditor';
import type { CapturedStoryMedia } from '../camera/useStoryCamera';

export const NO_LISTING = 'none';
const SCHEDULE_TEXT_TOO_SOON = t('stories.composer.scheduleTooSoon');
const VIDEO_MAX_SECONDS = STORY_VIDEO_MAX_MS / 1000;

export const sizeOf = async (uri: string, reported?: number | null) => {
  if (reported) return reported;
  const info = await getInfoAsync(uri);
  return info.exists ? info.size : undefined;
};

/**
 * The video's still, as a JPEG within the poster limit (made again at a
 * lower quality if the first is too big); null if it can't be made.
 */
export async function makePoster(
  uri: string,
): Promise<{ uri: string; sizeBytes: number } | null> {
  for (const quality of [0.7, 0.4]) {
    try {
      const still = await VideoThumbnails.getThumbnailAsync(uri, {
        time: 0,
        quality,
      });
      const size = await sizeOf(still.uri);
      if (size && size <= STORY_POSTER_MAX_BYTES) {
        return { uri: still.uri, sizeBytes: size };
      }
    } catch {
      return null;
    }
  }
  return null;
}

const VIDEO_PROBLEMS = {
  type: t('stories.composer.videoType'),
  size: t('stories.composer.videoSize'),
  length: t('stories.composer.videoLength'),
} as const;
const PREPARE_FAILED = t('stories.composer.prepareFailed');

type StoryVideo = Extract<StoryMedia, { kind: 'VIDEO' }>;

/**
 * The video ready to upload: cut to its kept part (and sound) and, on app
 * builds that can (1.8.0 on), compressed to 720p at 2.5 Mbps; with a
 * screen-sized poster. Throws a StoryPrepareError saying why it can't.
 */
export async function encodeStoryVideo(
  editor: NonNullable<ReturnType<typeof getVideoEditor>> | null,
  video: StoryVideo,
  { trim, muted }: { trim: TrimRange; muted: boolean },
): Promise<StoryVideo> {
  let out = video;
  const compress = !!editor?.bitrateControl;
  if (editor && needsEncode(video, trim, muted, compress)) {
    let cut;
    try {
      cut = await editor.trimVideo(video.uri, {
        ...trim,
        muted,
        ...(compress ? { videoBitrate: STORY_VIDEO_BITRATE, audioBitrate: STORY_AUDIO_BITRATE } : {}),
      });
    } catch {
      throw new StoryPrepareError(PREPARE_FAILED);
    }
    const problem = storyVideoProblem('video/mp4', cut.sizeBytes, cut.durationMs);
    if (problem) throw new StoryPrepareError(VIDEO_PROBLEMS[problem]);
    const poster = await makePoster(cut.uri);
    if (!poster) throw new StoryPrepareError(PREPARE_FAILED);
    out = {
      kind: 'VIDEO',
      uri: cut.uri,
      type: 'video/mp4',
      sizeBytes: cut.sizeBytes,
      durationMs: cut.durationMs,
      poster,
    };
  }
  // A screen-sized poster (it's shown first, while the video loads)
  const poster = await shrinkStoryPhoto(out.poster.uri);
  return poster ? { ...out, poster: { uri: poster.uri, sizeBytes: poster.sizeBytes } } : out;
}

/**
 * Posting a story (companies and offices): pick or take a photo or a video,
 * cut the video to 60 seconds or less (and drop its sound) where the app
 * has the trimmer, add a caption and optionally one of your active
 * listings, then publish.
 */
export function useStoryComposer() {
  const router = useRouter();
  const { isBusiness } = useIdentity();
  const identityId = useActiveIdentityId();
  // Null on app builds from before the trimmer
  const editor = getVideoEditor();

  const [media, setMedia] = useState<StoryMedia | null>(null);
  const [preparing, setPreparing] = useState(false);
  const queryClient = useQueryClient();
  const [caption, setCaption] = useState('');
  // B6 «نشر قصة تم البيع» and B5 «تخفيض السعر»: opened already linked to the
  // ad (a closed one isn't in the list below)
  const announced = useLocalSearchParams<{
    propertyId?: string;
    propertyLabel?: string;
    priceDrop?: string;
    // E1 «قصة جديدة في الحملة»: opened from a campaign
    campaignId?: string;
  }>();
  const [propertyId, setPropertyId] = useState<string>(announced.propertyId ?? NO_LISTING);
  // Business Stories A1: who sees it (only offered with the flag on)
  const audienceOn = useFeatureFlag('business-stories');
  const [audience, setAudience] = useState<StoryAudienceChoice>(EVERYONE);
  // Business Stories B5, until another ad is linked
  const priceDrop = usePriceDropStory({
    propertyId:
      audienceOn && announced.priceDrop && propertyId === announced.propertyId
        ? propertyId
        : null,
    audience,
    setAudience,
    everyone: EVERYONE,
  });
  // Business Stories D2 «عملاء مطابقون» of the linked ad
  const matches = useMatchStory({
    propertyId: audienceOn && propertyId !== NO_LISTING ? propertyId : null,
    audience,
    setAudience,
  });
  // Business Stories E1 «ضمن حملة»
  const campaign = useCampaignStory({
    enabled: audienceOn,
    initialId: announced.campaignId,
    audience,
    setAudience,
  });
  // Business Stories B8 «فرصة استثمارية»: the expected rent, for this ad only
  const [investment, setInvestment] = useState<InvestmentDraft | null>(null);
  const linkListing = (id: string) => {
    setPropertyId(id);
    setAudience((choice) => forListing(choice, id));
    if (id !== propertyId) setInvestment(null);
  };
  // Business Stories F4 «قالب» (flag on only)
  const [overlay, setOverlay] = useState<StoryOverlay | null>(null);
  // Business Stories B2 «استطلاع» (flag on only)
  const [poll, setPoll] = useState<PollDraft | null>(null);
  // Business Stories C3 «الأسئلة» open on the story
  const [questionsOn, setQuestionsOn] = useState(false);
  // Business Stories F3 «جدولة»: when it goes live (ISO), null = now
  const [publishAt, setPublishAt] = useState<string | null>(null);
  // Business Stories B7 «وصول مبكر»: hours the private audience has it alone
  const [earlyAccessHours, setEarlyAccessHours] = useState<EarlyAccessHours | null>(null);
  // The upload runs in the background now (storyUploadStore): the composer
  // never shows a progress of its own
  const progress: number | null = null;
  // The video's kept part and sound (trimmer only)
  const [trim, setTrim] = useState<TrimRange>(initialTrim(null));
  const [muted, setMuted] = useState(false);

  const listings = useQuery({
    queryKey: ['stories', identityId, 'my-listings'],
    queryFn: () => userService.getUserProperties(identityId ?? ''),
    enabled: isBusiness && !!identityId,
  });
  const listed = (listings.data ?? []).some((p) => p.id === announced.propertyId);
  const listingOptions = [
    { value: NO_LISTING, label: t('stories.composer.noAd') },
    ...(announced.propertyId && !listed
      ? [{ value: announced.propertyId, label: announced.propertyLabel ?? t('stories.composer.yourAd') }]
      : []),
    ...(listings.data ?? []).map((p) => ({
      value: p.id,
      label: [p.categoryLabel ?? p.type, p.location].filter(Boolean).join(' · '),
    })),
  ];
  // B8: offered on one of the author's own sale ads (its price is used)
  const linkedListing = (listings.data ?? []).find((p) => p.id === propertyId);
  const investmentOffer =
    audienceOn && linkedListing?.listingType === 'SALE'
      ? {
          price: linkedListing.price > 0 ? linkedListing.price : null,
          suggestedRent: linkedListing.propertyIncome ?? null,
        }
      : null;
  const linkedLabel =
    propertyId === NO_LISTING
      ? null
      : (listingOptions.find((o) => o.value === propertyId)?.label ?? null);

  const close = () =>
    router.canGoBack() ? router.back() : router.replace('/');

  const acceptVideo = async (asset: ImagePicker.ImagePickerAsset) => {
    const type = storyVideoType(asset.mimeType, asset.uri);
    const size = await sizeOf(asset.uri, asset.fileSize);
    const durationMs = asset.duration ?? null;
    if (editor) {
      // Any size and up to 10 minutes: it's cut down before upload
      if (!type || !size) {
        showAlert(t('common.notice'), VIDEO_PROBLEMS.type);
        return;
      }
      if (durationMs && durationMs > STORY_SOURCE_VIDEO_MAX_MS) {
        showAlert(t('common.notice'), t('stories.composer.videoTooLong'));
        return;
      }
    } else {
      const problem = storyVideoProblem(type, size, durationMs);
      if (problem || !type || !size) {
        showAlert(t('common.notice'), VIDEO_PROBLEMS[problem ?? 'type']);
        return;
      }
    }
    setPreparing(true);
    const poster = await makePoster(asset.uri);
    setPreparing(false);
    if (!poster) {
      showAlert(t('common.notice'), PREPARE_FAILED);
      return;
    }
    setTrim(initialTrim(durationMs));
    setMuted(false);
    setMedia({
      kind: 'VIDEO',
      uri: asset.uri,
      type: type!,
      sizeBytes: size!,
      durationMs,
      poster,
    });
  };

  const acceptAsset = async (asset: ImagePicker.ImagePickerAsset) => {
    if (asset.type === 'video') {
      await acceptVideo(asset);
      return;
    }
    const type = storyPhotoType(asset.mimeType, asset.uri);
    const size = await sizeOf(asset.uri, asset.fileSize);
    const problem = storyPhotoProblem(type, size);
    if (problem || !type || !size) {
      showAlert(
        t('common.notice'),
        problem === 'size'
          ? t('stories.composer.imageSize')
          : t('stories.composer.imageType'),
      );
      return;
    }
    setMedia({
      kind: 'IMAGE',
      uri: asset.uri,
      type,
      sizeBytes: size,
      size: asset.width && asset.height ? { width: asset.width, height: asset.height } : undefined,
    });
  };

  const pickFromLibrary = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      quality: 0.85,
      // iOS: hand over a JPEG rather than HEIC, and a 720p H.264 video
      preferredAssetRepresentationMode:
        ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      // With the trimmer, a longer video is cut down here instead
      ...(editor ? {} : { videoMaxDuration: VIDEO_MAX_SECONDS }),
      // With compression (1.8.0 on) the original is handed over at once and
      // encoded once, by us; before, the picker's own 720p export
      videoExportPreset: editor?.bitrateControl
        ? ImagePicker.VideoExportPreset.Passthrough
        : ImagePicker.VideoExportPreset.H264_1280x720,
    });
    if (!result.canceled && result.assets[0]) await acceptAsset(result.assets[0]);
  };

  /**
   * From the in-app camera: the same checks, poster and trimmer as a pick
   * from the gallery. The file's extension gives its type (iOS records
   * .mov, Android .mp4).
   */
  const acceptCaptured = async (captured: CapturedStoryMedia) => {
    await acceptAsset(
      captured.kind === 'photo'
        ? {
            uri: captured.uri,
            type: 'image',
            width: captured.width,
            height: captured.height,
            mimeType: 'image/jpeg',
          }
        : {
            uri: captured.uri,
            type: 'video',
            width: 0,
            height: 0,
            duration: captured.durationMs,
          },
    );
  };

  // The system camera: only on app builds without the in-app one
  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      showPermissionDenied('camera');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images', 'videos'],
      quality: 0.85,
      videoMaxDuration: editor ? STORY_SOURCE_VIDEO_MAX_MS / 1000 : VIDEO_MAX_SECONDS,
    });
    if (!result.canceled && result.assets[0]) await acceptAsset(result.assets[0]);
  };

  /** Before compression (app 1.7.0): the video made ready here, waiting. */
  const preparedVideo = async (video: StoryVideo): Promise<StoryMedia | null> => {
    try {
      return await encodeStoryVideo(editor, video, { trim, muted });
    } catch (error) {
      showAlert(t('common.notice'), error instanceof StoryPrepareError ? error.message : PREPARE_FAILED);
      return null;
    }
  };

  const publish = async () => {
    if (!media || preparing) return;
    if (audienceOn && nothingChosen(audience)) {
      showAlert(t('common.notice'), AUDIENCE_TEXT.nobodyChosen);
      return;
    }
    // F3: a time that has come too close meanwhile is chosen again
    if (
      audienceOn &&
      publishAt &&
      new Date(publishAt).getTime() < Date.now() + SCHEDULE_MIN_LEAD_MS
    ) {
      showAlert(t('common.notice'), SCHEDULE_TEXT_TOO_SOON);
      return;
    }
    if (storyPostBusy(useStoryUploadStore.getState().post)) {
      showAlert(t('common.notice'), t('stories.composer.waitCurrent'));
      return;
    }
    const details = {
      caption,
      propertyId: propertyId === NO_LISTING ? undefined : propertyId,
      ...(audienceOn && isPrivateChoice(audience) ? { audience } : {}),
      ...(audienceOn && poll ? { poll } : {}),
      ...(audienceOn && questionsOn ? { questionsEnabled: true } : {}),
      ...(priceDrop.percent ? { priceDrop: true } : {}),
      ...(investmentOffer && investment ? { investment } : {}),
      ...(audienceOn && publishAt ? { publishAt } : {}),
      ...(campaign.campaignId ? { campaignId: campaign.campaignId } : {}),
      ...(audienceOn && overlay ? { overlay } : {}),
      // Only for a private story (a story for everyone has no one to be early for)
      ...(audienceOn && isPrivateChoice(audience) && earlyAccessHours
        ? { earlyAccessHours }
        : {}),
    };
    const onPosted = () => void queryClient.invalidateQueries({ queryKey: ['stories'] });
    // With compression (1.8.0 on) the video is made ready after «نشر»:
    // «قصتك» shows «جاري التجهيز…» meanwhile, no waiting here
    if (media.kind === 'VIDEO' && editor?.bitrateControl) {
      const video = media;
      const kept = { trim, muted };
      useStoryUploadStore
        .getState()
        .start(video, details, onPosted, () => encodeStoryVideo(editor, video, kept));
      close();
      return;
    }
    setPreparing(true);
    let ready: StoryMedia | null = media;
    if (media.kind === 'VIDEO') {
      ready = await preparedVideo(media);
    } else {
      // Screen-sized: about 10× smaller than the camera's photo
      const small = await shrinkStoryPhoto(media.uri, media.size);
      if (small) ready = { ...media, uri: small.uri, type: small.type, sizeBytes: small.sizeBytes };
    }
    setPreparing(false);
    if (!ready) return;
    // Posts in the background: the author's ring shows the progress
    // (WhatsApp style; it used to wait here until the upload finished)
    useStoryUploadStore.getState().start(ready, details, onPosted);
    close();
  };

  return {
    isBusiness,
    canTrim: !!editor,
    // The video is compressed before upload (1.8.0 on): its size is estimated so
    compress: !!editor?.bitrateControl,
    media,
    clearMedia: () => setMedia(null),
    preparing,
    caption,
    setCaption,
    propertyId,
    setPropertyId: linkListing,
    listingOptions,
    linkedLabel,
    unlink: () => linkListing(NO_LISTING),
    audienceOn,
    audience,
    setAudience,
    poll,
    setPoll,
    questionsOn,
    setQuestionsOn,
    publishAt,
    setPublishAt,
    earlyAccessHours,
    setEarlyAccessHours,
    campaign,
    priceDrop,
    investmentOffer,
    investment: investmentOffer ? investment : null,
    setInvestment,
    overlay: audienceOn ? overlay : null,
    setOverlay,
    // F4: the price badge's figure in the preview (the viewer reads it live)
    linkedPrice: linkedListing && linkedListing.price > 0 ? linkedListing.price : null,
    // F4: what a template fills its title from
    templateListing: linkedListing
      ? {
          type: linkedListing.categoryLabel ?? linkedListing.type,
          location: linkedListing.location,
          area: linkedListing.area,
        }
      : null,
    matches,
    trim,
    setTrim,
    muted,
    setMuted,
    progress,
    pickFromLibrary,
    acceptCaptured,
    takePhoto,
    publish,
    close,
  };
}

export type StoryComposerState = ReturnType<typeof useStoryComposer>;
