import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { CONTENT_TEXT, TEXT_DIR } from '@/shared/utils/rtlText';

import { useStoryPostActions } from '../hooks/useStoryPostActions';
import { type PendingStoryPost, useStoryUploadStore } from '../storyUploadStore';

/** The picked video, looping, from the phone itself. */
function PendingVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer({ uri }, (p) => {
    p.loop = true;
    p.play();
  });
  return (
    <VideoView
      testID="pending-story-video"
      player={player}
      style={StyleSheet.absoluteFill}
      contentFit="contain"
      nativeControls={false}
    />
  );
}

function PendingMedia({ post }: { post: PendingStoryPost }) {
  if (post.kind === 'VIDEO') return <PendingVideo uri={post.mediaUri} />;
  return (
    <Image
      testID="pending-story-image"
      source={{ uri: post.mediaUri }}
      contentFit="contain"
      style={StyleSheet.absoluteFill}
    />
  );
}

/**
 * The story being posted, opened from its tile while it uploads (owner:
 * like WhatsApp). The photo or video from the phone, its caption, and where
 * the post is: «جاري التجهيز…», «جاري النشر… NN%», or «تعذر النشر» with
 * «إعادة المحاولة» and «حذف». While it's prepared or uploaded, «إلغاء
 * النشر» stops it (owner): nothing is posted. Once posted it becomes the
 * live story in the viewer; cancelled or deleted (or nothing being
 * posted), it closes.
 */
export default function PendingStoryPreview() {
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const { post, preparing, uploading, failed, percent } = useStoryPostActions();

  // What happened when the post left the store: posted, or deleted here
  const discarded = useRef(false);
  const hadPost = useRef(Boolean(post));
  useEffect(() => {
    if (post) {
      hadPost.current = true;
      return;
    }
    // Posted: the live story, in the viewer. Deleted, or opened with
    // nothing being posted: just close
    if (hadPost.current && !discarded.current && identityId) {
      router.replace({
        pathname: '/stories/[authorId]',
        params: { authorId: identityId, source: 'mine' },
      } as never);
      return;
    }
    router.back();
  }, [post, identityId, router]);

  if (!post) return <View className="flex-1 bg-black" />;

  const { retry, discard, cancel } = useStoryUploadStore.getState();
  const status = preparing
    ? t('stories.upload.preparing')
    : uploading
      ? t('stories.upload.publishingPercent', { percent })
      : t('stories.upload.failed');

  return (
    <View testID="pending-story" className="flex-1 bg-black">
      <PendingMedia post={post} />

      {/* Top: the upload's progress, then close and where the post is */}
      <View className="absolute inset-x-0 px-3" style={{ top: top + 8, gap: 10 }}>
        <View className="h-[3px] overflow-hidden rounded-full bg-white/30">
          <View
            testID="pending-story-bar"
            className="h-full bg-white"
            style={{ width: `${uploading ? percent : 0}%` }}
          />
        </View>
        <View className="flex-row items-center justify-between">
          <View
            className="flex-row items-center rounded-full bg-black/45 px-3 py-1"
            style={{ gap: 6 }}
          >
            {preparing || uploading ? <ActivityIndicator size="small" color="#FFFFFF" /> : null}
            {failed ? <Feather name="alert-circle" size={16} color="#FF6B6B" /> : null}
            <Text
              testID="pending-story-status"
              className="font-cairo-semibold text-[13px] text-white"
              style={{ lineHeight: 20, ...TEXT_DIR }}
            >
              {status}
            </Text>
          </View>
          <TouchableOpacity
            testID="pending-story-close"
            accessibilityLabel={t('common.close')}
            activeOpacity={0.7}
            onPress={() => router.back()}
            className="size-10 items-center justify-center rounded-full bg-black/45"
          >
            <Feather name="x" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Bottom: the caption, and a failed post's choices */}
      <View className="absolute inset-x-0 px-4" style={{ bottom: bottom + 16, gap: 14 }}>
        {post.caption ? (
          <Text
            testID="pending-story-caption"
            className="rounded-[12px] bg-black/45 px-3 py-2 text-center font-cairo-medium text-[15px] text-white"
            style={{ lineHeight: 24, ...CONTENT_TEXT, textAlign: 'center' }}
          >
            {post.caption}
          </Text>
        ) : null}
        {preparing || uploading ? (
          <TouchableOpacity
            testID="pending-story-cancel"
            accessibilityRole="button"
            activeOpacity={0.8}
            onPress={() => {
              discarded.current = true;
              cancel();
            }}
            className="h-12 items-center justify-center rounded-[24px] border border-white/70 bg-black/45"
          >
            <Text className="font-cairo-bold text-[14px] text-white">
              {t('stories.upload.cancel')}
            </Text>
          </TouchableOpacity>
        ) : null}
        {failed ? (
          <View style={{ gap: 10 }}>
            {post.error ? (
              <Text
                testID="pending-story-error"
                className="text-center font-cairo-medium text-[13px] text-white"
                style={{ lineHeight: 20, ...TEXT_DIR }}
              >
                {post.error}
              </Text>
            ) : null}
            <View className="flex-row" style={{ gap: 10 }}>
              <TouchableOpacity
                testID="pending-story-retry"
                activeOpacity={0.8}
                onPress={retry}
                className="h-12 flex-1 items-center justify-center rounded-[24px] bg-white"
              >
                <Text className="font-cairo-bold text-[14px] text-[#15304D]">
                  {t('common.retry')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID="pending-story-discard"
                activeOpacity={0.8}
                onPress={() => {
                  discarded.current = true;
                  discard();
                }}
                className="h-12 flex-1 items-center justify-center rounded-[24px] border border-[#FF6B6B]"
              >
                <Text className="font-cairo-bold text-[14px] text-[#FF6B6B]">{t('officeApp.delete')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
}
