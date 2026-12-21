import { FontAwesome, MaterialIcons } from '@expo/vector-icons';
import { Fragment } from 'react';
import { Text, View } from 'react-native';

import Avatar from '@/shared/components/ui/Avatar';
import { t } from '@/shared/i18n';
import { asIdentityType } from '@/shared/utils/defaultProfileImages';
import { formatNumber } from '@/shared/utils/formatNumber';
import {
  formatPresence,
  formatResponseTime,
} from '@/shared/utils/helpers/activity';

import ProfileCover from './ProfileCover';
import ProfilePhotoZoom from './ProfilePhotoZoom';
import { UserProfile } from './types';

interface ProfileHeaderCardProps {
  userProfile: UserProfile;
  propertiesCount: number;
}

export default function ProfileHeaderCard({
  userProfile,
  propertiesCount,
}: ProfileHeaderCardProps) {
  const type = asIdentityType(userProfile.role) ?? 'INDIVIDUAL';
  const activity = formatPresence(userProfile.presence);
  const responseTime = formatResponseTime(userProfile.responseTime);
  const stats = [
    { label: t('profile.ads'), value: propertiesCount },
    { label: t('profile.views'), value: userProfile.totalViews },
    { label: t('profile.favorites'), value: userProfile.favoritesCount },
    { label: t('profile.contacts'), value: userProfile.contactsCount },
  ];

  return (
    <View className="mb-4">
      {/* The default cover for this kind of account */}
      <View className="mx-5 overflow-hidden rounded-t-md">
        <ProfileCover testID="profile-header-cover" type={type} bandHeight={96} />
      </View>

      {/* Profile Card Overlay */}
      <View
        className="mx-5 -mt-1 rounded-b-md border border-gray-100 bg-white p-5 shadow-sm"
        style={{
          elevation: 2,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.05,
          shadowRadius: 8,
        }}
      >
        {/* Overlapping Avatar */}
        <View className="absolute -top-10 left-5 z-10 h-20 w-20 overflow-hidden rounded-2xl border-4 border-white bg-slate-100 shadow-sm">
          <ProfilePhotoZoom uri={userProfile.avatarUrl}>
            <Avatar
              uri={userProfile.avatarUrl}
              type={type}
              name={userProfile.name}
              testID="profile-header-avatar"
            />
          </ProfilePhotoZoom>
        </View>

        {/* Spacer */}
        <View className="h-10" />

        {/* Name, Rating & Status Badge Row */}
        <View
          style={{ flexDirection: 'row' }}
          className="mt-3 items-start justify-between"
        >
          {/* Right side: Name & Rating */}
          <View>
            <View
              style={{ flexDirection: 'row' }}
              className="items-center gap-1"
            >
              <Text className="text-left font-cairo-bold text-lg text-[#111111]">
                {userProfile.name}
              </Text>
              {userProfile.role !== 'INDIVIDUAL' && (
                <MaterialIcons name="verified" size={16} color="#018B1B" />
              )}
            </View>

            <View
              style={{ flexDirection: 'row' }}
              className="mt-0.5 items-center gap-1"
            >
              {userProfile.reviewsCount > 0 ? (
                <>
                  <FontAwesome
                    name="star"
                    size={14}
                    color="#F59E0B"
                    className="relative -top-1"
                  />
                  <Text className="font-sans text-sm text-[#111111]">
                    {userProfile.rating.toFixed(1)}
                  </Text>
                  <Text className="mr-1 font-cairo text-xs text-[#6B6A6A]">
                    {t('profile.reviewsInBrackets', { count: userProfile.reviewsCount })}
                  </Text>
                </>
              ) : (
                <Text className="font-cairo text-xs text-[#6B6A6A]">
                  {t('profile.noReviewsYet')}
                </Text>
              )}
            </View>
          </View>

          {/* Left side: Activity badge (hidden after a week of no activity) */}
          {activity && (
            <View
              style={{ flexDirection: 'row' }}
              className="items-center gap-1 rounded-full px-3 py-1"
            >
              {activity.isOnline && (
                <View className="h-2 w-2 rounded-full bg-[#15A72B]" />
              )}
              <Text
                className={`font-cairo text-xs leading-[24px] ${
                  activity.isOnline ? 'text-[#15A72B]' : 'text-[#6B6A6A]'
                }`}
              >
                {activity.label}
              </Text>
            </View>
          )}
        </View>

        {/* Stats Bar Component */}
        <View className="mt-4 rounded-xl bg-[#F8F9FC] p-4">
          <View
            testID="profile-stats"
            style={{ flexDirection: 'row' }}
            className="items-center justify-between"
          >
            {stats.map((stat, index) => (
              <Fragment key={stat.label}>
                {index > 0 && <View className="h-6 w-[1px] bg-slate-200" />}
                <View className="flex-1 items-center">
                  <Text className="font-sans text-sm font-bold text-[#111111]">
                    {formatNumber(stat.value)}
                  </Text>
                  <Text className="mt-0.5 font-cairo text-[10px] text-[#6B6A6A]">
                    {stat.label}
                  </Text>
                </View>
              </Fragment>
            ))}
          </View>
          {/* Shown once there are enough answered chats to say anything */}
          {responseTime && (
            <View className="mt-3 items-center border-t border-slate-200 pt-3">
              <Text className="font-cairo-bold text-[11px] text-[#111111]">
                {responseTime}
              </Text>
              <Text className="mt-0.5 font-cairo text-[10px] text-[#6B6A6A]">
                {t('profile.responseTimeLabel')}
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
