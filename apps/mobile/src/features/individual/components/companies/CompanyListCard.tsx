import { Feather, FontAwesome5, MaterialIcons } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';

import { HeartIcon } from '@/assets/icons/home/cards';
import CompanyLogoAvatar from '@/features/stories/components/CompanyLogoAvatar';
import type { ProviderStoryRing } from '@/features/stories/hooks/useProviderStoryRing';
import { t } from '@/shared/i18n';
import { formatTimeAgo } from '@/shared/utils/helpers/time';
import { TEXT_DIR } from '@/shared/utils/rtlText';

export interface CompanyListCardProps {
  id: string;
  name: string;
  category: string;
  rating: number;
  reviewsCount: number;
  projectsCount: string;
  lastActivityAt: string;
  // When given, the first stat is عدد الخدمات (office home) instead of
  // the last activity
  servicesCount?: number;
  logoUrl: string;
  isVerified?: boolean;
  isFavorite?: boolean;
  onPress?: () => void;
  onToggleFavorite?: () => void;
  onChatPress?: () => void;
  onQuotePress?: () => void;
  // The viewer's own company: no quote request or chat with yourself
  isOwn?: boolean;
  // Its live stories: a ring around the logo that opens them
  storyRing?: ProviderStoryRing | null;
}

export default function CompanyListCard({
  name,
  category,
  rating,
  reviewsCount,
  projectsCount,
  lastActivityAt,
  servicesCount,
  logoUrl,
  isVerified = false,
  isFavorite = false,
  onPress,
  onToggleFavorite,
  onChatPress,
  onQuotePress,
  isOwn = false,
  storyRing,
}: CompanyListCardProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      className="mb-4 w-full rounded-[4px] border border-[#ECECEC] bg-white p-4"
      style={{
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      }}
    >
      {/* --- 1. Header: Logo, Name & Heart --- */}
      <View className="mb-3 flex-row items-start">
        <CompanyLogoAvatar name={name} logoUrl={logoUrl} ring={storyRing} />

        <View className="mx-3 flex-1">
          {/* RTL: the name, then the badge on its left, centred on the line */}
          <View className="flex-row items-center gap-1">
            <Text
              className="shrink font-cairo-semibold text-base leading-[24px] text-[#111111]"
              style={{ ...TEXT_DIR, includeFontPadding: false }}
              numberOfLines={1}
            >
              {name}
            </Text>
            {isVerified && (
              <MaterialIcons
                testID="company-verified-badge"
                name="verified"
                size={16}
                color="#3B82F6"
                style={{ flexShrink: 0 }}
              />
            )}
            {/* Says why its quote and chat buttons are off: it's yours */}
            {isOwn && (
              <View
                testID="company-own-tag"
                className="rounded-full bg-[#FBF3E4] px-2 py-0.5"
              >
                <Text className="font-cairo-semibold text-[11px] leading-[18px] text-[#B28648]">
                  {t('discover.companies.yours')}
                </Text>
              </View>
            )}
          </View>
          <Text
            className="mt-0.5 font-cairo-medium text-[11px] text-[#6B6A6A]"
            style={TEXT_DIR}
            numberOfLines={1}
          >
            {category}
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onToggleFavorite}
          className="h-8 w-8 items-center justify-center"
        >
          <HeartIcon
            size={20}
            color={isFavorite ? '#BA0003' : '#111111'}
            filled={isFavorite}
          />
        </TouchableOpacity>
      </View>

      {/* --- 2. Stats Row --- */}
      <View className="mb-3 flex-row items-center border-t border-gray-100 pt-3">
        {servicesCount !== undefined ? (
          <View className="flex-1 items-center">
            <Text className="font-cairo-medium text-[12px] text-[#111111]">
              {t('discover.companies.servicesCount')}
            </Text>
            <Text className="font-cairo text-[10px] text-[#6B6A6A]">
              {servicesCount}
            </Text>
          </View>
        ) : (
          <View className="flex-1 items-center">
            <Text className="font-cairo-medium text-[12px] text-[#111111]">
              {t('activity.favorites.lastActive')}
            </Text>
            <Text className="font-cairo text-[10px] text-[#6B6A6A]">
              {formatTimeAgo(lastActivityAt)}
            </Text>
          </View>
        )}

        <View className="h-8 w-[1px] bg-gray-100" />

        <View className="flex-1 items-center">
          <Text className="font-cairo-bold text-[12px] text-[#111111]">
            {projectsCount}+
          </Text>
          <Text className="font-cairo text-[10px] text-[#6B6A6A]">
            {t('activity.favorites.projects')}
          </Text>
        </View>

        <View className="h-8 w-[1px] bg-gray-100" />

        <View className="flex-1 items-center">
          {reviewsCount > 0 ? (
            <>
              <View className="flex-row items-center gap-1">
                <FontAwesome5 name="star" size={11} color="#F59E0B" solid />
                <Text className="font-cairo text-[12px] text-[#111111]">
                  {rating}
                </Text>
              </View>
              <Text className="font-cairo-medium text-[10px] text-[#6B6A6A]">
                {reviewsCount}{t('discover.companies.rating')}
              </Text>
            </>
          ) : (
            <Text className="font-cairo-medium text-[10px] text-[#6B6A6A]">
              {t('discover.companies.noRatings')}
            </Text>
          )}
        </View>
      </View>

      {/* --- 3. Actions --- */}
      <View className="flex-row items-center gap-3 border-t border-gray-100 pt-3">
        <TouchableOpacity
          testID="company-quote"
          activeOpacity={0.8}
          onPress={onQuotePress}
          disabled={isOwn}
          accessibilityState={{ disabled: isOwn }}
          className={`flex-row flex-1 items-center h-[40px] justify-center rounded-full bg-[#15304D] py-2.5 ${
            isOwn ? 'opacity-40' : ''
          }`}
        >
          <Text className="font-cairo-semibold leading-[22px] text-[14px] text-white">
            {t('activity.favorites.requestQuote')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          testID="company-chat"
          activeOpacity={0.8}
          onPress={onChatPress}
          disabled={isOwn}
          accessibilityState={{ disabled: isOwn }}
          className={`items-center flex-1 h-[40px] justify-center rounded-full border border-gray-200 bg-white ${
            isOwn ? 'opacity-40' : ''
          }`}
        >
          <Feather name="message-square" size={20} color="#111111" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}
