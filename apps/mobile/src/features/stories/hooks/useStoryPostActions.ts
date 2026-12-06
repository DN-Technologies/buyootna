import { showAlert } from '@/shared/utils/alert';

import { useStoryUploadStore } from '../storyUploadStore';

/**
 * The story being posted, and what a failed one offers: «إعادة المحاولة»
 * or «حذف». Shared by the studio's upload card and the story tray.
 */
export function useStoryPostActions() {
  const post = useStoryUploadStore((s) => s.post);
  const askAboutFailed = () => {
    const { retry, discard } = useStoryUploadStore.getState();
    showAlert('تعذر نشر القصة', post?.error ?? undefined, [
      { text: 'إعادة المحاولة', onPress: retry },
      { text: 'حذف', style: 'destructive', onPress: discard },
      { text: 'إلغاء', style: 'cancel' },
    ]);
  };
  return {
    post,
    preparing: post?.status === 'preparing',
    uploading: post?.status === 'uploading',
    failed: post?.status === 'failed',
    // 0–100, for «NN%»
    percent: Math.round((post?.progress ?? 0) * 100),
    askAboutFailed,
  };
}
