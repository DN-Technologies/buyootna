import { pickedPhoto } from '@/features/business-stories/collections/collectionUpload';
import { storiesService } from '@/shared/api/stories.service';
import { teamService } from '@/shared/api/team.service';

const ok = (status: number) => status >= 200 && status < 300;
const errorCode = (error: unknown) =>
  (error as { response?: { data?: { code?: string } } })?.response?.data?.code;
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Business Stories F1: a manager's photo story for the business. Made
 * screen-sized, a slot of the business's (their own pending one), the file
 * to S3 (retried once), then publish (retried once if the file isn't there
 * yet). Everyone sees it: members don't choose an audience.
 */
export async function postTeamStory({
  businessId,
  asset,
  caption,
}: {
  businessId: string;
  asset: { uri: string; width?: number; height?: number };
  caption?: string;
}): Promise<void> {
  const photo = await pickedPhoto(asset);
  if (!photo) throw new Error('photo');
  const slot = await teamService.upload(businessId, {
    mediaType: 'IMAGE',
    contentType: 'image/jpeg',
    sizeBytes: photo.sizeBytes,
  });
  const put = () => storiesService.uploadToSlot(slot.media, photo.uri).catch(() => 0);
  let status = await put();
  if (!ok(status)) status = await put();
  if (!ok(status)) throw new Error(`upload ${status}`);
  const text = caption?.trim() || undefined;
  try {
    await teamService.publish(businessId, slot.storyId, text);
  } catch (error) {
    if (errorCode(error) !== 'STORY_UPLOAD_INCOMPLETE') throw error;
    await delay(1000);
    await teamService.publish(businessId, slot.storyId, text);
  }
}
