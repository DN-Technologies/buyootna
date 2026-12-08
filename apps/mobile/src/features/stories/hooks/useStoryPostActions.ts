import { useStoryUploadStore } from '../storyUploadStore';

/**
 * The story being posted and where it is. Shared by the studio's upload
 * card, the story tray and the story opened while it posts
 * (PendingStoryPreview, where a failed one offers «إعادة المحاولة» or
 * «حذف»).
 */
export function useStoryPostActions() {
  const post = useStoryUploadStore((s) => s.post);
  return {
    post,
    preparing: post?.status === 'preparing',
    uploading: post?.status === 'uploading',
    failed: post?.status === 'failed',
    // 0–100, for «NN%»
    percent: Math.round((post?.progress ?? 0) * 100),
  };
}
