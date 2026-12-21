import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { Platform } from 'react-native';

import { ChatProposal, LocalAttachment } from '@/shared/api/chat.service';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { proposalPreview } from '@/shared/utils/chatProposals';
import { showPermissionDenied } from '@/shared/utils/permissionDenied';

// Same limits as the API (ChatAttachmentsService)
export const MAX_CHAT_ATTACHMENTS = 10;
const MB = 1024 * 1024;
export const IMAGE_MAX_BYTES = 10 * MB;
export const FILE_MAX_BYTES = 20 * MB;
export const VIDEO_MAX_BYTES = 100 * MB;
export const AUDIO_MAX_BYTES = 10 * MB;
// A video tour: up to 2 minutes; a voice note: up to 5
export const VIDEO_MAX_SECONDS = 120;
export const VOICE_MAX_MS = 5 * 60 * 1000;
const MAX_BYTES = {
  IMAGE: IMAGE_MAX_BYTES,
  FILE: FILE_MAX_BYTES,
  VIDEO: VIDEO_MAX_BYTES,
  AUDIO: AUDIO_MAX_BYTES,
};

export const DOCUMENT_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

const fromImageAsset = (a: ImagePicker.ImagePickerAsset): LocalAttachment => ({
  uri: a.uri,
  name: a.fileName || `photo-${Date.now()}.jpg`,
  mimeType: a.mimeType || 'image/jpeg',
  size: a.fileSize,
  kind: 'IMAGE',
});

type CameraMedia = 'images' | 'videos';

/**
 * Android's camera takes a photo OR records a video, never both from one
 * screen, so it asks first. iOS's camera has its own photo/video switch.
 */
function askCameraMedia(): Promise<CameraMedia[] | null> {
  if (Platform.OS === 'ios') return Promise.resolve(['images', 'videos']);
  return new Promise((resolve) => {
    showAlert(t('chat.camera.title'), undefined, [
      { text: t('chat.camera.photo'), onPress: () => resolve(['images']) },
      { text: t('chat.camera.video'), onPress: () => resolve(['videos']) },
      { text: t('common.cancel'), style: 'cancel', onPress: () => resolve(null) },
    ]);
  });
}

/**
 * Opens the camera for a photo or a video (up to 2 minutes); null when
 * cancelled or not allowed. It used to take photos only (client, 2026-12-21).
 * Not allowed says so and offers Settings: it used to do nothing at all (QA).
 */
export async function takePhoto(): Promise<LocalAttachment[] | null> {
  const mediaTypes = await askCameraMedia();
  if (!mediaTypes) return null;
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    showPermissionDenied('camera');
    return null;
  }
  const result = await ImagePicker.launchCameraAsync({
    mediaTypes,
    quality: 0.8,
    videoMaxDuration: VIDEO_MAX_SECONDS,
    // iOS records 1080p by default: 2 minutes of it is over the 100 MB limit
    videoQuality: ImagePicker.UIImagePickerControllerQualityType.VGA640x480,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (asset?.type === 'video') return [await fromVideoAsset(asset)];
  return result.assets.map(fromImageAsset);
}

/** Picks up to `limit` photos from the gallery. */
export async function pickPhotos(
  limit = MAX_CHAT_ATTACHMENTS,
): Promise<LocalAttachment[] | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: limit,
    quality: 0.8,
  });
  if (result.canceled) return null;
  return result.assets.map(fromImageAsset);
}

/**
 * Picks one video (up to 2 minutes; iOS exports it as 720p H.264) and makes
 * its still image.
 */
export async function pickVideo(): Promise<LocalAttachment[] | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['videos'],
    videoMaxDuration: VIDEO_MAX_SECONDS,
    videoExportPreset: ImagePicker.VideoExportPreset.H264_1280x720,
    quality: 0.7,
  });
  if (result.canceled) return null;
  return [await fromVideoAsset(result.assets[0])];
}

/** A picked or recorded video, with its size and still image. */
async function fromVideoAsset(asset: ImagePicker.ImagePickerAsset): Promise<LocalAttachment> {
  // The picker doesn't always report an exported video's size, and without
  // it the 100 MB limit was only found out by a failed upload
  const size = asset.fileSize ?? (await sizeOnDisk(asset.uri));
  let thumbnailUri: string | undefined;
  try {
    thumbnailUri = (
      await VideoThumbnails.getThumbnailAsync(asset.uri, {
        time: 1000,
        quality: 0.6,
      })
    ).uri;
  } catch {
    // Sent without a still: the bubble shows a plain play tile
  }
  return {
    uri: asset.uri,
    name: asset.fileName || `video-${Date.now()}.mp4`,
    mimeType: asset.mimeType || 'video/mp4',
    size,
    kind: 'VIDEO',
    durationMs: asset.duration ?? undefined,
    thumbnailUri,
  };
}

/**
 * "Buyootna QA.pdf", not "Buyootna%20QA.pdf": the iOS document picker can
 * hand names over still URL-encoded, and they were shown and sent that way.
 */
export function readableFileName(name: string): string {
  if (!/%[0-9A-Fa-f]{2}/.test(name)) return name;
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
}

/** Picks PDF / Word / Excel documents. */
export async function pickDocuments(): Promise<LocalAttachment[] | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: DOCUMENT_TYPES,
    multiple: true,
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  return result.assets.map((a) => ({
    uri: a.uri,
    name: readableFileName(a.name),
    mimeType: a.mimeType || 'application/octet-stream',
    size: a.size,
    kind: 'FILE',
  }));
}

async function sizeOnDisk(uri: string): Promise<number | undefined> {
  try {
    const info = await FileSystem.getInfoAsync(uri);
    return info.exists ? info.size : undefined;
  } catch {
    return undefined;
  }
}

/**
 * A single picked file that can't be sent: the reason, to be shown at once.
 * With several files the preview opens instead, so the one at fault can be
 * removed there.
 */
export function refusedOutright(files: LocalAttachment[]): string | null {
  return files.length === 1 ? attachmentsProblem(files) : null;
}

/**
 * Why the server refused an upload, or null when it failed for another
 * reason (no connection: the bubble offers retry).
 */
export function uploadRefusal(error: unknown): string | null {
  const response = (error as { response?: { status?: number; data?: { message?: unknown } } })
    ?.response;
  if (!response) return null;
  if (response.status === 413) {
    return t('chat.attachments.uploadTooLarge', {
      max: VIDEO_MAX_BYTES / MB,
    });
  }
  const message = response.data?.message;
  if (response.status === 400 && typeof message === 'string' && message) return message;
  return null;
}

/** Why these files can't be sent, or null when they're fine. */
export function attachmentsProblem(files: LocalAttachment[]): string | null {
  if (files.length > MAX_CHAT_ATTACHMENTS) {
    return t('chat.attachments.tooMany', {
      max: MAX_CHAT_ATTACHMENTS,
    });
  }
  for (const f of files) {
    const max = MAX_BYTES[f.kind];
    if (f.kind === 'VIDEO' && (f.durationMs ?? 0) > (VIDEO_MAX_SECONDS + 1) * 1000) {
      return t('chat.attachments.videoTooLong', {
        minutes: VIDEO_MAX_SECONDS / 60,
      });
    }
    if (f.size && f.size > max) {
      return f.kind === 'VIDEO'
        ? t('chat.attachments.videoTooLarge', { max: max / MB })
        : t('chat.attachments.fileTooLarge', { name: f.name, max: max / MB });
    }
    if (f.kind === 'FILE' && !DOCUMENT_TYPES.includes(f.mimeType)) {
      return t('chat.attachments.unsupportedType');
    }
  }
  return null;
}

/** "0:42" / "2:05". */
export function formatDuration(ms?: number | null): string {
  const total = Math.max(0, Math.round((ms ?? 0) / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** The message type for files sent together (same rule as the server). */
export function messageTypeFor(files: { kind: LocalAttachment['kind'] }[]) {
  if (files.some((f) => f.kind === 'AUDIO')) return 'VOICE' as const;
  if (files.some((f) => f.kind === 'VIDEO')) return 'VIDEO' as const;
  if (files.every((f) => f.kind === 'IMAGE')) return 'IMAGE' as const;
  return 'FILE' as const;
}

/** "1.2 MB" / "350 KB". */
export function formatFileSize(bytes?: number | null): string {
  if (!bytes) return '';
  if (bytes >= MB) return `${(bytes / MB).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Icon and colour for a document card. */
export function documentStyle(mimeType: string, fileName = '') {
  const name = fileName.toLowerCase();
  if (mimeType.includes('pdf') || name.endsWith('.pdf')) {
    return { label: 'PDF', color: '#DC2626' };
  }
  if (mimeType.includes('word') || /\.docx?$/.test(name)) {
    return { label: 'DOC', color: '#2563EB' };
  }
  if (mimeType.includes('excel') || mimeType.includes('sheet') || /\.xlsx?$/.test(name)) {
    return { label: 'XLS', color: '#16A34A' };
  }
  if (mimeType.startsWith('video/')) return { label: 'VIDEO', color: '#DC2626' };
  return { label: 'FILE', color: '#64748B' };
}

/** The chats list preview of a conversation's last message. */
export function lastMessagePreview(
  last: {
    type: string;
    content: string | null;
    attachmentsCount?: number;
    attachmentName?: string | null;
    attachmentDurationMs?: number | null;
    locationLabel?: string | null;
    // From a live message (socket) the pin comes as `location`
    location?: { label?: string | null } | null;
    proposal?: ChatProposal | null;
  } | null,
): string {
  if (!last) return t('chat.preview.start');
  if (last.type === 'LOCATION') {
    const label = last.locationLabel ?? last.location?.label;
    return label ? `📍 ${label}` : t('chat.preview.location');
  }
  if (last.type === 'APPOINTMENT' || last.type === 'OFFER') {
    return proposalPreview(last.proposal, last.type);
  }
  if (last.type === 'VIDEO') return t('chat.preview.video');
  if (last.type === 'VOICE') {
    return last.attachmentDurationMs
      ? t('chat.preview.voiceWithDuration', { duration: formatDuration(last.attachmentDurationMs) })
      : t('chat.preview.voice');
  }
  const count = last.attachmentsCount ?? 0;
  if (last.type === 'FILE') {
    return `📎 ${last.attachmentName ? readableFileName(last.attachmentName) : t('common.file')}`;
  }
  if (last.type === 'IMAGE') return count > 1 ? t('chat.preview.photos', { count }) : t('chat.preview.photo');
  if (last.type === 'PROPERTY') return t('chat.preview.property');
  return last.content || '';
}
