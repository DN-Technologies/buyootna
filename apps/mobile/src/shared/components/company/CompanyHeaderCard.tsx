import { FontAwesome } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import type { ReactNode } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { VerifiedBadgeIcon } from '@/assets/icons/activity';
import { LocationIcon } from '@/assets/icons/home/cards';
import ProfileCover from '@/shared/components/profile/ProfileCover';
import { DEFAULT_AVATARS } from '@/shared/utils/defaultProfileImages';
import {
  formatPresence,
  formatResponseTime,
  ResponseTime,
} from '@/shared/utils/helpers/activity';
import { normalizeServiceAreas, readableLocation } from '@/shared/utils/location';
import { openInMaps } from '@/shared/utils/openInMaps';
import { openUrlThrottled } from '@/shared/utils/openUrl';

export interface CompanyHeaderData {
  id: string;
  userId?: string;
  name: string;
  logoUrl?: string;
  coverUrl?: string | null;
  isVerified?: boolean;
  // False while the company has no active subscription; older APIs omit it
  acceptsRequests?: boolean;
  isActiveNow?: boolean;
  lastSeenAt?: string | null;
  rating: number;
  reviewsCount: number;
  bio?: string;
  location?: string;
  // «التخصص», shown right under the name (owner)
  specialty?: string | null;
  // المقر الرئيسي's map point, when it was picked on the map
  latitude?: number | null;
  longitude?: number | null;
  servicesCount: number;
  projectsCount: number;
  responseTime?: ResponseTime | null;
  instagramUrl?: string;
  twitterUrl?: string;
  phone?: string;
  whatsapp?: string;
}

interface CompanyHeaderCardProps {
  company: CompanyHeaderData;
  // Live stories: the logo gets a ring (gold while unseen) and opens them
  logoRing?: { hasUnseen: boolean; onPress: () => void } | null;
  // المميزة: the highlights row, between the rating and the numbers (owner)
  highlights?: ReactNode;
}

export default function CompanyHeaderCard({
  company,
  logoRing,
  highlights,
}: CompanyHeaderCardProps) {
  const activity = formatPresence({
    isOnline: !!company.isActiveNow,
    lastSeenAt: company.lastSeenAt ?? null,
  });
  const responseTime = formatResponseTime(company.responseTime);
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
  const address = readableLocation(normalizeServiceAreas(company.location));

  return (
    <View className="mb-4 rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden">
      {/* ── 1. Top Cover Banner & Overlapping Logo ── */}
      {/* Its cover (3:1), or a company's default one (owner) */}
      <ProfileCover testID="profile-cover" uri={company.coverUrl} type="COMPANY" bandHeight={80}>

        {/* Company Logo Badge */}
        <TouchableOpacity
          testID="profile-logo"
          disabled={!logoRing}
          onPress={logoRing?.onPress}
          activeOpacity={0.8}
          accessibilityRole={logoRing ? 'button' : undefined}
          accessibilityState={{ disabled: !logoRing, selected: !!logoRing?.hasUnseen }}
          accessibilityLabel={logoRing ? `قصص ${company.name}` : undefined}
          className={`absolute -bottom-8 left-5 h-16 w-16 items-center justify-center rounded-2xl ${ring} bg-[#111111] overflow-hidden shadow-sm`}
        >
          {company.logoUrl ? (
            <ExpoImage
              source={{ uri: company.logoUrl }}
              className="h-full w-full"
              contentFit="cover"
            />
          ) : (
            <ExpoImage
              source={DEFAULT_AVATARS.COMPANY}
              className="h-full w-full"
              contentFit="cover"
            />
          )}
        </TouchableOpacity>
      </ProfileCover>

      {/* ── 2. Company Identity Info ── */}
      <View className="px-5 pt-10 pb-4">
        <View className=' items-center justify-between flex-row'>
            {/* Name & Verified Badge */}
            <View className="flex-row items-center gap-1.5">
              <Text className="font-cairo-bold text-lg leading-[24px] text-[#111111]">
                {company.name}
              </Text>
              {company.isVerified && (
                // The app's «موثق» seal (owner: the blue tick was wrong)
                <View testID="verified-badge" accessibilityLabel="موثق">
                  <VerifiedBadgeIcon size={16} />
                </View>
              )}
            </View>

              {/* Title + Online Badge Row */}
              <View className="flex-row items-center justify-end mb-1">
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
        </View>

        {/* «التخصص» right under the name (owner) */}
        {company.specialty?.trim() ? (
          <Text
            testID="company-specialty"
            className="mb-1 font-cairo-semibold text-[13px] text-[#15304D]"
            style={{ writingDirection: 'rtl', lineHeight: 20 }}
          >
            {company.specialty.trim()}
          </Text>
        ) : null}

        {/* Rating Row */}
        <View className="flex-row items-center gap-1.5 mb-2">
          {company.reviewsCount > 0 ? (
            <>
              <FontAwesome name="star" size={14} color="#F59E0B" />
              <Text className="font-cairo-bold text-sm leading-[22px] text-[#111111]">
                {company.rating.toFixed(1)}
              </Text>
              <Text
                className="font-cairo-regular text-xs text-[#A0A0A0]"
                style={{ lineHeight: 20 }}
              >
                ({company.reviewsCount} تقييم)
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
        {company.bio && (
          <Text className="mb-3 font-cairo text-[14px] leading-[20px] text-[#A0A0A0]"
            style={{writingDirection: "rtl"}}
          >
            {company.bio}
          </Text>
        )}

        {/* Location Row */}
        {/* Opens the map at the company (owner) */}
        {address ? (
          <TouchableOpacity
            testID="company-location"
            accessibilityRole="link"
            accessibilityLabel={`افتح ${address} على الخريطة`}
            activeOpacity={0.7}
            onPress={() =>
              openInMaps(address, company.latitude, company.longitude)
            }
            className="mb-4 flex-row items-center gap-1 self-start"
          >
            {/* Raised to the text's middle: Cairo's tall line box sits the
                words above a centred icon (QA) */}
            <View style={{ transform: [{ translateY: -2 }] }}>
              <LocationIcon color="#15304D" size={16} />
            </View>
            <Text className="font-cairo-medium text-xs text-[#A0A0A0] underline">
              {address}
            </Text>
          </TouchableOpacity>
        ) : null}

        {highlights}

        {/* ── 3. Three-Column Metrics Bar ── */}
        <View className="mb-4 flex-row items-center rounded-2xl bg-[#F8FAFC] py-3 px-2">
          {/* Column 1: Services */}
          <View className="flex-1 items-center">
            <Text className="font-cairo-bold text-base text-[#111111]">
              {company.servicesCount}
            </Text>
            <Text className="font-cairo-medium text-[13px] text-[#A0A0A0]">
              الخدمات
            </Text>
          </View>

          <View className="h-8 w-[1px] bg-gray-200" />

          {/* Column 2: Projects / Works */}
          <View className="flex-1 items-center">
            <Text className="font-cairo-bold text-base text-[#111111]">
              {company.projectsCount}
            </Text>
            <Text className="font-cairo-medium text-[13px] text-[#A0A0A0]">
              الأعمال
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
          {company.instagramUrl ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => handleOpenLink(company.instagramUrl)}
              className="h-10 w-10 items-center justify-center rounded-xl bg-[#FFF0F5]"
            >
              <FontAwesome name="instagram" size={20} color="#E4405F" />
            </TouchableOpacity>
          ) : null}

          {company.twitterUrl ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => handleOpenLink(company.twitterUrl)}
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
