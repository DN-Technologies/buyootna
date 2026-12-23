import { cacheDirectory, downloadAsync } from 'expo-file-system/legacy';

import { shrinkStoryPhoto } from '@/features/stories/storyPhotoShrink';
import { collectionsService, type StoryCollection } from '@/shared/api/collections.service';
import { storiesService } from '@/shared/api/stories.service';

export interface CollectionPhoto {
  uri: string;
  sizeBytes: number;
}

export interface CollectionItem {
  propertyId: string;
  caption?: string;
  photo: CollectionPhoto;
}

const ok = (status: number) => status >= 200 && status < 300;
const errorCode = (error: unknown) =>
  (error as { response?: { data?: { code?: string } } })?.response?.data?.code;
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * A listing's photo as a story photo: downloaded to the cache, then made
 * screen-sized (about 150–400 KB). Null if it can't be had.
 */
export async function listingPhoto(url: string, key: string): Promise<CollectionPhoto | null> {
  try {
    const local = await downloadAsync(url, `${cacheDirectory ?? ''}collection-${key}-${Date.now()}.jpg`);
    if (!ok(local.status)) return null;
    const shrunk = await shrinkStoryPhoto(local.uri);
    return shrunk ? { uri: shrunk.uri, sizeBytes: shrunk.sizeBytes } : null;
  } catch {
    return null;
  }
}

/** A photo picked from the gallery for one listing, made screen-sized. */
export async function pickedPhoto(asset: {
  uri: string;
  width?: number;
  height?: number;
}): Promise<CollectionPhoto | null> {
  const shrunk = await shrinkStoryPhoto(asset.uri, asset);
  return shrunk ? { uri: shrunk.uri, sizeBytes: shrunk.sizeBytes } : null;
}

export const totalBytes = (photos: (CollectionPhoto | null | undefined)[]) =>
  photos.reduce((n, p) => n + (p?.sizeBytes ?? 0), 0);

/** «2.4 ميجابايت» style: one decimal in MB, whole KB below 1 MB. */
export function sizeLabel(bytes: number): { value: string; unit: 'mb' | 'kb' } {
  if (bytes >= 1024 * 1024) return { value: (bytes / 1024 / 1024).toFixed(1), unit: 'mb' };
  return { value: String(Math.max(1, Math.round(bytes / 1024))), unit: 'kb' };
}

/**
 * Business Stories F5: every slot at once, every photo to S3 (each retried
 * once), then one publish for all of them; a publish that finds a file not
 * there yet is retried once. Any failure leaves nothing published (the
 * server publishes all or none), and a new try starts from new slots.
 */
export async function publishCollection({
  title,
  items,
  audience,
  campaignId,
  onProgress,
}: {
  title: string;
  items: CollectionItem[];
  audience?: unknown;
  campaignId?: string | null;
  onProgress?: (fraction: number) => void;
}): Promise<StoryCollection> {
  const { collectionId, slots } = await collectionsService.uploads(
    items.map((item) => ({
      mediaType: 'IMAGE' as const,
      contentType: 'image/jpeg' as const,
      sizeBytes: item.photo.sizeBytes,
    })),
  );
  let done = 0;
  await Promise.all(
    slots.map(async (slot, i) => {
      const put = () => storiesService.uploadToSlot(slot.media, items[i].photo.uri).catch(() => 0);
      let status = await put();
      if (!ok(status)) status = await put();
      if (!ok(status)) throw new Error(`upload ${status}`);
      done += 1;
      onProgress?.(done / slots.length);
    }),
  );
  const body = {
    title,
    items: items.map((item, i) => ({
      storyId: slots[i].storyId,
      propertyId: item.propertyId,
      ...(item.caption?.trim() ? { caption: item.caption.trim() } : {}),
    })),
    ...(audience ? { audience } : {}),
    ...(campaignId ? { campaignId } : {}),
  };
  try {
    return await collectionsService.publish(collectionId, body);
  } catch (error) {
    if (errorCode(error) !== 'STORY_UPLOAD_INCOMPLETE') throw error;
    await delay(1000);
    return collectionsService.publish(collectionId, body);
  }
}
