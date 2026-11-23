import { getInfoAsync } from 'expo-file-system/legacy';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

// A phone screen needs no more: WhatsApp sends about this (150–400 KB),
// against 3–5 MB for a full camera photo
export const STORY_PHOTO_MAX_WIDTH = 1080;
export const STORY_PHOTO_MAX_HEIGHT = 1920;
const JPEG_QUALITY = 0.8;

export interface ShrunkPhoto {
  uri: string;
  sizeBytes: number;
  type: 'image/jpeg';
}

/**
 * A story photo (or a video's poster) made screen-sized before upload: at
 * most 1080 × 1920, as JPEG. Smaller already, it is only re-saved as JPEG.
 * Null if it can't be read (the caller keeps the original).
 */
export async function shrinkStoryPhoto(
  uri: string,
  size?: { width?: number; height?: number },
): Promise<ShrunkPhoto | null> {
  try {
    const context = ImageManipulator.manipulate(uri);
    const width = size?.width ?? 0;
    const height = size?.height ?? 0;
    if (width > STORY_PHOTO_MAX_WIDTH || height > STORY_PHOTO_MAX_HEIGHT) {
      const scale = Math.min(
        STORY_PHOTO_MAX_WIDTH / (width || STORY_PHOTO_MAX_WIDTH),
        STORY_PHOTO_MAX_HEIGHT / (height || STORY_PHOTO_MAX_HEIGHT),
      );
      context.resize({ width: Math.round(width * scale) });
    } else if (!width) {
      // Size unknown: cap the width (keeps the ratio)
      context.resize({ width: STORY_PHOTO_MAX_WIDTH });
    }
    const image = await context.renderAsync();
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });
    const info = await getInfoAsync(saved.uri);
    const sizeBytes = info.exists && 'size' in info ? (info.size ?? 0) : 0;
    if (!sizeBytes) return null;
    return { uri: saved.uri, sizeBytes, type: 'image/jpeg' };
  } catch {
    return null;
  }
}
