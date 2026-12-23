import { Image } from 'expo-image';
import { Text, TouchableOpacity, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { TrashOutlineIcon, VerifiedBadgeIcon } from '@/assets/icons/activity';
import { t } from '@/shared/i18n';
import { DEFAULT_AVATARS } from '@/shared/utils/defaultProfileImages';
import { formatTimeAgo } from '@/shared/utils/helpers/time';
import { MIRROR_IN_RTL, TEXT_DIR } from '@/shared/utils/rtlText';

import type { StoryAuthor } from '../types';
import { moreXml } from './composer/storyIconXml';

interface StoryHeaderProps {
  author: StoryAuthor;
  publishedAt: string;
  onClose: () => void;
  onOptions: () => void;
  // The author's own stories: «حالتي», + to post another, and the trash
  // (owner: deleting needed the ⋮ menu)
  own?: { onAdd: () => void; onDelete?: () => void };
}

/**
 * The viewer's header (Figma 9519:30138): › to close, the avatar, the name
 * over how long ago, and ⋮ at the far side.
 */
export default function StoryHeader({
  author,
  publishedAt,
  onClose,
  onOptions,
  own,
}: StoryHeaderProps) {
  const avatar = (
    <View className="size-[44px] items-center justify-center overflow-hidden rounded-full bg-[#DEE3E8]">
      {author.logoUrl ? (
        <Image
          source={{ uri: author.logoUrl }}
          contentFit="cover"
          style={{ width: '100%', height: '100%' }}
        />
      ) : (
        <Image
          source={DEFAULT_AVATARS[author.type]}
          contentFit="cover"
          style={{ width: '100%', height: '100%' }}
        />
      )}
    </View>
  );

  return (
    <View className="flex-row items-center" style={{ gap: 4 }}>
      <TouchableOpacity
        testID="story-close"
        onPress={onClose}
        accessibilityLabel={t('common.close')}
        className="size-[32px] items-center justify-center"
      >
        <Image
          source={require('@/assets/icons/stories/chevron.svg')}
          // Figma turns it to point back the way the text reads
          style={{ width: 20, height: 20, ...MIRROR_IN_RTL }}
          contentFit="contain"
        />
      </TouchableOpacity>

      <View className="flex-1 flex-row items-center" style={{ gap: 8 }}>
        {own ? (
          <TouchableOpacity
            testID="story-add-mine"
            onPress={own.onAdd}
            accessibilityLabel={t('stories.addStory')}
          >
            {avatar}
            <View
              className="absolute size-[14px] items-center justify-center rounded-full bg-[#15304D]"
              // The app's RTL swaps left and right: Figma's left 27.78
              style={{ right: 27.78, top: 31 }}
            >
              <Image
                source={require('@/assets/icons/stories/plus.svg')}
                style={{ width: 11.2, height: 11.2 }}
                contentFit="contain"
              />
            </View>
          </TouchableOpacity>
        ) : (
          avatar
        )}
        <View className="shrink items-start">
          <View className="flex-row items-center" style={{ gap: 4 }}>
            <Text
              testID="story-author-name"
              numberOfLines={1}
              className="shrink font-cairo-semibold text-[16px] leading-[24px] text-white"
              style={TEXT_DIR}
            >
              {own ? t('stories.myStory') : author.name}
            </Text>
            {!own && author.isVerified && <VerifiedBadgeIcon size={14} />}
          </View>
          <Text className="font-cairo text-[13px] leading-[20px] text-[#E3E3E3]">
            {formatTimeAgo(publishedAt)}
          </Text>
        </View>
      </View>

      {own?.onDelete ? (
        <TouchableOpacity
          testID="story-delete"
          onPress={own.onDelete}
          accessibilityRole="button"
          accessibilityLabel={t('stories.delete')}
          className="size-[32px] items-center justify-center"
        >
          <TrashOutlineIcon color="#FFFFFF" size={22} />
        </TouchableOpacity>
      ) : null}
      <TouchableOpacity
        testID="story-options"
        onPress={onOptions}
        accessibilityLabel={t('common.options')}
        className="size-[32px] items-center justify-center"
      >
        <SvgXml xml={moreXml} width={24} height={24} />
      </TouchableOpacity>
    </View>
  );
}
