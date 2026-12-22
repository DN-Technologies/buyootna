import { Feather, FontAwesome } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';

import { VerifiedBadgeIcon } from '@/assets/icons/activity';
import Avatar from '@/shared/components/ui/Avatar';
import { t } from '@/shared/i18n';
import type { IdentityType } from '@/shared/store/useAuthStore';
import { FORWARD_CHEVRON } from '@/shared/utils/rtlText';

export interface ListerProfileSnippetProps {
  name: string;
  joinedDate: string;
  rating: number;
  // Hides the star when the host has no reviews yet (older APIs omit it)
  reviewsCount?: number;
  avatarUrl: string;
  // Which default picture to show without a photo
  type?: IdentityType;
  isVerified?: boolean;
  onPress?: () => void;
}

export default function ListerProfileSnippet({
  name,
  joinedDate,
  rating,
  reviewsCount,
  avatarUrl,
  type,
  // Only a publisher known to be verified shows the badge
  isVerified = false,
  onPress,
}: ListerProfileSnippetProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      className="flex-row items-center justify-between rounded-md bg-[#F9FAFE] p-4"
    >
      {/* ---  Info & Avatar --- */}
      <View className="flex-1 flex-row items-center gap-3">
        <View className="h-14 w-14 overflow-hidden rounded-full">
          <Avatar uri={avatarUrl} type={type} name={name} testID="lister-avatar" />
        </View>

        {/* Text Info */}
        <View className="items-start gap-0.5">
          {/* The «موثق» seal beside the name, as on profiles (owner) */}
          <View className="flex-row items-center gap-1.5">
            <Text className="font-cairo-semibold text-base text-[#111111]">
              {name}
            </Text>
            {isVerified ? (
              <View testID="lister-verified" accessibilityLabel={t('profile.verified')}>
                <VerifiedBadgeIcon size={16} />
              </View>
            ) : null}
          </View>
          <Text className="mt-1 font-cairo-medium text-xs text-[#6B6A6A]">
            {t('sharedUi.property.hostSince', { date: joinedDate })}
          </Text>
        </View>
      </View>

      {/* ---  Rating & Chevron --- */}
      <View className="items-end justify-center gap-1">
        {(reviewsCount ?? 0) > 0 && (
          <View className="flex-row items-center gap-1">
            <FontAwesome name="star" size={12} color="#F59E0B" />
            <Text className="font-sans text-sm leading-[20px] text-[#111111]">
              {rating.toFixed(1)}
            </Text>
          </View>
        )}
        <Feather name={FORWARD_CHEVRON} size={20} color="#6B6A6A" />
      </View>
    </TouchableOpacity>
  );
}
