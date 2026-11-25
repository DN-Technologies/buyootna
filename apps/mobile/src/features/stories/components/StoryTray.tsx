import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { ActivityIndicator, FlatList, Text, TouchableOpacity, View } from 'react-native';

import { useIdentity } from '@/shared/hooks/auth/useIdentity';
import { showAlert } from '@/shared/utils/alert';

import { useMyStories, useStoriesFeed } from '../hooks/useStoriesQueries';
import { useStoryUploadStore } from '../storyUploadStore';
import { warmTray } from '../storyWarmup';
import StoryRing from './StoryRing';

/**
 * The stories tray at the top of the home screens: providers with live
 * stories in the feed's order (unseen first, followed first). Companies and
 * offices also get «قصتك» first, to open their own stories or post one.
 * Hidden when there is nothing to show and nothing to post.
 */
export default function StoryTray({
  className = '',
}: {
  // Spacing that only applies while the tray is shown
  className?: string;
}) {
  const router = useRouter();
  const { authors, refetch, loadMore } = useStoriesFeed();
  const { isBusiness, activeIdentity, displayName, avatarUrl } =
    useIdentity();
  const mine = useMyStories(isBusiness);
  // A story being posted in the background (WhatsApp style)
  const post = useStoryUploadStore((s) => s.post);
  const { retry, discard } = useStoryUploadStore.getState();
  const refetchMine = mine.refetch;

  useFocusEffect(
    useCallback(() => {
      void refetch();
      if (isBusiness) void refetchMine();
    }, [refetch, refetchMine, isBusiness]),
  );

  // The story each of the first rings opens at is ready before the tap
  useEffect(() => {
    warmTray(authors);
  }, [authors]);

  const ownType = activeIdentity?.type;
  const canPost = isBusiness && (ownType === 'COMPANY' || ownType === 'OFFICE');
  if (!canPost && authors.length === 0) return null;

  const hasMine = (mine.data?.stories.length ?? 0) > 0;
  const openComposer = () => router.push('/stories/new' as never);
  const openMine = () =>
    router.push({
      pathname: '/stories/[authorId]',
      params: { authorId: activeIdentity?.id ?? '', source: 'mine' },
    } as never);

  const askAboutFailed = () =>
    showAlert('تعذر نشر القصة', post?.error ?? undefined, [
      { text: 'إعادة المحاولة', onPress: retry },
      { text: 'حذف', style: 'destructive', onPress: discard },
      { text: 'إلغاء', style: 'cancel' },
    ]);
  const posting = post?.status === 'uploading';
  // A video being compressed, before its upload
  const preparing = post?.status === 'preparing';
  const failed = post?.status === 'failed';

  const own =
    canPost && activeIdentity ? (
      <View className="w-[68px] items-center gap-1" style={{ marginEnd: 12 }}>
        <View>
          <StoryRing
            testID="story-ring-mine"
            author={{ name: displayName, logoUrl: avatarUrl ?? null }}
            hasUnseen={hasMine}
            onPress={failed ? askAboutFailed : hasMine ? openMine : openComposer}
          />
          {preparing ? (
            <View
              testID="story-preparing"
              pointerEvents="none"
              className="absolute inset-0 items-center justify-center rounded-full bg-black/45"
            >
              <ActivityIndicator color="#FFFFFF" />
            </View>
          ) : null}
          {posting ? (
            // Its progress over the photo, until it's posted
            <View
              testID="story-posting"
              pointerEvents="none"
              className="absolute inset-0 items-center justify-center rounded-full bg-black/45"
            >
              <Text className="font-cairo-bold text-[13px] text-white">
                {`${Math.round((post?.progress ?? 0) * 100)}%`}
              </Text>
            </View>
          ) : null}
          {failed ? (
            <View
              testID="story-post-failed"
              pointerEvents="none"
              className="absolute right-0 top-0 size-6 items-center justify-center rounded-full border-2 border-white bg-[#D12121]"
            >
              <Text className="font-cairo-bold text-[12px] leading-[14px] text-white">!</Text>
            </View>
          ) : null}
          <TouchableOpacity
            testID="story-add"
            onPress={openComposer}
            accessibilityLabel="أضف قصة"
            className="absolute bottom-0 end-0 size-6 items-center justify-center rounded-full border-2 border-white bg-[#15304D]"
          >
            <Feather name="plus" size={12} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
        <Text
          numberOfLines={1}
          className={`font-cairo-medium text-[11px] ${failed ? 'text-[#D12121]' : 'text-[#111111]'}`}
        >
          {preparing
            ? 'جاري التجهيز…'
            : posting
              ? 'جاري النشر…'
              : failed
                ? 'تعذر النشر'
                : 'قصتك'}
        </Text>
      </View>
    ) : null;

  return (
    <View testID="story-tray" className={`pb-3 pt-1 ${className}`}>
      <FlatList
        horizontal
        data={authors}
        keyExtractor={(a) => a.author.identityId}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        ListHeaderComponent={own}
        onEndReached={() => void loadMore()}
        onEndReachedThreshold={0.5}
        renderItem={({ item }) => (
          <View className="w-[68px] items-center gap-1">
            <StoryRing
              testID={`story-ring-${item.author.identityId}`}
              author={item.author}
              hasUnseen={item.hasUnseen}
              onPress={() =>
                router.push({
                  pathname: '/stories/[authorId]',
                  params: { authorId: item.author.identityId, source: 'feed' },
                } as never)
              }
            />
            <Text
              numberOfLines={1}
              className="w-full text-center font-cairo-medium text-[11px] text-[#111111]"
            >
              {item.author.name}
            </Text>
          </View>
        )}
      />
    </View>
  );
}
