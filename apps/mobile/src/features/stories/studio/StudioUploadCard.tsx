import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';

import { useStoryPostActions } from '../hooks/useStoryPostActions';
import { useStoryUploadStore } from '../storyUploadStore';

/**
 * The story being posted, in «الآن» beside «قصة جديدة»: «جاري التجهيز…»
 * while its video is compressed, then the upload's percentage (WhatsApp
 * style; owner: nothing showed after «نشر»). A tap opens it while it
 * posts (/stories/pending, owner: like WhatsApp), where a failed one offers
 * «إعادة المحاولة» or «حذف». While it posts, × cancels it (owner). Once
 * posted, the live story takes its place.
 */
export default function StudioUploadCard() {
  const router = useRouter();
  const { post, preparing, uploading, failed, percent } = useStoryPostActions();
  if (!post) return null;

  // F3: a story for later is uploaded now and only scheduled
  const label = preparing
    ? t('stories.upload.preparing')
    : uploading
      ? post.publishAt
        ? t('stories.upload.scheduling')
        : t('stories.upload.publishing')
      : t('stories.upload.failed');

  return (
    <TouchableOpacity
      testID="studio-upload-card"
      accessibilityRole="button"
      accessibilityLabel={uploading ? `${label} ${percent}%` : label}
      activeOpacity={0.85}
      onPress={() => router.push('/stories/pending' as never)}
      className="h-[160px] w-[100px] overflow-hidden rounded-[18px] bg-[#F1F5F9]"
    >
      {post.previewUri ? (
        <Image
          source={{ uri: post.previewUri }}
          cachePolicy="memory"
          contentFit="cover"
          style={{ width: '100%', height: '100%' }}
        />
      ) : null}
      <View
        className="absolute inset-0 items-center justify-center bg-black/55 px-2"
        style={{ gap: 8 }}
      >
        {preparing ? <ActivityIndicator color="#FFFFFF" /> : null}
        {uploading ? (
          <Text
            testID="studio-upload-progress"
            className="font-cairo-bold text-[20px] leading-[28px] text-white"
          >
            {`${percent}%`}
          </Text>
        ) : null}
        {failed ? (
          <View className="size-8 items-center justify-center rounded-full bg-[#D12121]">
            <Text className="font-cairo-bold text-[16px] leading-[20px] text-white">!</Text>
          </View>
        ) : null}
        <Text
          className="text-center font-cairo-semibold text-[11px] leading-[18px] text-white"
        >
          {label}
        </Text>
      </View>
      {preparing || uploading ? (
        // × : cancel the post (nothing gets published)
        <TouchableOpacity
          testID="studio-upload-cancel"
          accessibilityRole="button"
          accessibilityLabel={t('stories.upload.cancel')}
          hitSlop={8}
          activeOpacity={0.7}
          onPress={() => useStoryUploadStore.getState().cancel()}
          className="absolute end-1.5 top-1.5 size-7 items-center justify-center rounded-full bg-black/60"
        >
          <Feather name="x" size={16} color="#FFFFFF" />
        </TouchableOpacity>
      ) : null}
      {uploading ? (
        // The upload's progress along the bottom
        <View className="absolute inset-x-0 bottom-0 h-[4px] bg-white/30">
          <View
            testID="studio-upload-bar"
            className="h-full bg-white"
            style={{ width: `${percent}%` }}
          />
        </View>
      ) : null}
    </TouchableOpacity>
  );
}
