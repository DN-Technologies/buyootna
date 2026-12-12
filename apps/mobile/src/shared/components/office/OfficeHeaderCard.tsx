import { FontAwesome } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import type { ReactNode } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { VerifiedBadgeIcon } from '@/assets/icons/activity';
import { LocationIcon } from '@/assets/icons/home/cards';
import { OfficeHeaderData } from '@/shared/api/office.service';
import ProfileCover from '@/shared/components/profile/ProfileCover';
import { DEFAULT_AVATARS } from '@/shared/utils/defaultProfileImages';
import {
  formatPresence,
  formatResponseTime,
} from '@/shared/utils/helpers/activity';
import { readableLocation } from '@/shared/utils/location';
import { openInMaps } from '@/shared/utils/openInMaps';
import { openUrlThrottled } from '@/shared/utils/openUrl';

interface OfficeHeaderCardProps {
  office: OfficeHeaderData;
  // Live stories: the logo gets a ring (gold while unseen) and opens them
  logoRing?: { hasUnseen: boolean; onPress: () => void } | null;
  // المميزة: the highlights row, between the rating and the numbers (owner)
  highlights?: ReactNode;
}

export default function OfficeHeaderCard({
  office,
  logoRing,
  highlights,
}: OfficeHeaderCardProps) {
  const activity = formatPresence({
    isOnline: !!office.isActiveNow,
    lastSeenAt: office.lastSeenAt ?? null,
  });
  const responseTime = formatResponseTime(office.responseTime);
  const handleOpenLink = (url?: string) => {
    if (url) {
      openUrlThrottled(url).catch(() => {});
    }
  };

  // White normally; gold while it has unseen stories, grey once seen
  const ring = !logoRing
    ? 'border-2 border-white'
    : logoRing.hasUnseen
      ? 'border-[3px] border-[#C99A52]'
      : 'border-[3px] border-[#C4C9CF]';

  // Area first (owner: the map's own text reads back to front)
  const address = readableLocation(office.location);

  return (
    <View className="mb-4 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
      {/* ── 1. Top Cover Banner & Overlapping Logo ── */}
      {/* Its cover (3:1), or an office's default one (owner) */}
      <ProfileCover testID="profile-cover" uri={office.coverUrl} type="OFFICE" bandHeight={80}>

        {/* Office Logo Badge */}
        <TouchableOpacity
          testID="profile-logo"
          disabled={!logoRing}
          onPress={logoRing?.onPress}
          activeOpacity={0.8}
          accessibilityRole={logoRing ? 'button' : undefined}
          accessibilityState={{ disabled: !logoRing, selected: !!logoRing?.hasUnseen }}
          accessibilityLabel={logoRing ? `قصص ${office.name}` : undefined}
          className={`absolute -bottom-8 left-5 h-16 w-16 items-center justify-center overflow-hidden rounded-2xl ${ring} bg-[#15304D] shadow-sm`}
        >
          {office.logoUrl ? (
            <ExpoImage
              source={{ uri: office.logoUrl }}
              className="h-full w-full"
              contentFit="cover"
            />
          ) : (
            <ExpoImage
              source={DEFAULT_AVATARS.OFFICE}
              className="h-full w-full"
              contentFit="cover"
            />
          )}
        </TouchableOpacity>
      </ProfileCover>

      {/* ── 2. Office Identity Info ── */}
      <View className="px-5 pb-4 pt-10">
        <View className="flex-row items-center justify-between">
          {/* Name & Verified Badge */}
          <View className="flex-row items-center gap-1.5">
            <Text className="font-cairo-bold text-lg leading-[24px] text-[#111111]">
              {office.name}
            </Text>
            {office.isVerified && (
              // The app's «موثق» seal (owner: the blue tick was wrong)
                <View testID="verified-badge" accessibilityLabel="موثق">
                  <VerifiedBadgeIcon size={16} />
                </View>
            )}
          </View>

          {/* Activity Badge (hidden after a week of no activity) */}
          {activity && (
            <View className="flex-row items-center gap-1.5 rounded-full px-2.5 py-1">
              {activity.isOnline && (
                <View className="h-2 w-2 rounded-full bg-[#22C55E]" />
              )}
              <Text
                className={`font-cairo-medium text-xs leading-[16px] ${
                  activity.isOnline ? 'text-[#15803D]' : 'text-[#6B6A6A]'
                }`}
              >
                {activity.label}
              </Text>
            </View>
          )}
        </View>

        {/* Rating Row */}
        <View className="mb-2 flex-row items-center gap-1.5">
          {office.reviewsCount > 0 ? (
            <>
              <FontAwesome name="star" size={14} color="#F59E0B" />
              <Text className="font-cairo-bold text-sm leading-[22px] text-[#111111]">
                {office.rating.toFixed(1)}
              </Text>
              <Text
                className="font-cairo-regular text-xs text-[#A0A0A0]"
                style={{ lineHeight: 20 }}
              >
                ({office.reviewsCount} تقييم)
              </Text>
            </>
          ) : (
            <Text
              className="font-cairo-regular text-xs text-[#A0A0A0]"
              style={{ lineHeight: 20 }}
            >
              لا توجد تقييمات بعد
            </Text>
          )}
        </View>

        {/* Bio / Description */}
        {office.bio && (
          <Text
            className="mb-3 font-cairo text-[14px] leading-[20px] text-[#6B6A6A]"
            style={{ writingDirection: 'rtl' }}
          >
            {office.bio}
          </Text>
        )}

        {/* Location Row: opens the maps app at the office's pin, as on the
            company card (QA: it wasn't tappable). An office that hasn't
            picked its address on the map since gets the address searched */}
        {address ? (
          <TouchableOpacity
            testID="office-location"
            accessibilityRole="link"
            accessibilityLabel={`افتح ${address} على الخريطة`}
            activeOpacity={0.7}
            onPress={() =>
              openInMaps(address, office.latitude, office.longitude)
            }
            className="mb-4 flex-row items-center gap-1 self-start"
          >
            {/* Raised to the text's middle, as on the company card */}
            <View style={{ transform: [{ translateY: -2 }] }}>
              <LocationIcon color="#15304D" size={16} />
            </View>
            <Text className="font-cairo-medium text-xs text-[#6B6A6A] underline">
              {address}
            </Text>
          </TouchableOpacity>
        ) : null}

        {highlights}

        {/* ── 3. Three-Column Metrics Bar ── */}
        <View className="mb-4 flex-row items-center rounded-2xl bg-[#F8FAFC] px-2 py-3">
          {/* Column 1: Listings */}
          <View className="flex-1 items-center">
            <Text className="font-cairo-bold text-base text-[#111111]">
              {office.listingsCount}
            </Text>
            <Text className="font-cairo-medium text-[13px] text-[#A0A0A0]">
              الاعلانات
            </Text>
          </View>

          <View className="h-8 w-[1px] bg-gray-200" />

          {/* Column 2: Services */}
          <View className="flex-1 items-center">
            <Text className="font-cairo-bold text-base text-[#111111]">
              {office.servicesCount}
            </Text>
            <Text className="font-cairo-medium text-[13px] text-[#A0A0A0]">
              الخدمات
            </Text>
          </View>

          {responseTime && (
            <>
              <View className="h-8 w-[1px] bg-gray-200" />

              {/* Column 3: Response Time */}
              <View className="flex-1 items-center">
                <Text className="font-cairo-bold text-base text-[#111111]">
                  {responseTime}
                </Text>
                <Text className="font-cairo-medium text-[13px] text-[#A0A0A0]">
                  سرعة الرد
                </Text>
              </View>
            </>
          )}
        </View>

        {/* ── 4. Social Media Links ── */}
        <View className="flex-row items-center gap-3">
          {office.instagramUrl ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => handleOpenLink(office.instagramUrl)}
              className="h-10 w-10 items-center justify-center rounded-xl bg-[#FFF0F5]"
            >
              <FontAwesome name="instagram" size={20} color="#E4405F" />
            </TouchableOpacity>
          ) : null}

          {office.twitterUrl ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => handleOpenLink(office.twitterUrl)}
              className="h-10 w-10 items-center justify-center rounded-xl bg-[#F5F6F8]"
            >
              <Text className="font-cairo-bold text-sm text-[#111111]">𝕏</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </View>
  );
}
