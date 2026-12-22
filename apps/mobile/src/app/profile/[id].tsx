import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AuthGuardSheet from '@/shared/components/auth/AuthGuardSheet';
import AddReviewSheet from '@/shared/components/profile/AddReviewSheet';
import {
  FilterBottomSheet,
  SortBottomSheet,
} from '@/shared/components/profile/ProfileFilterSheet';
import ProfileHeader from '@/shared/components/profile/ProfileHeader';
import ProfileListingsTab from '@/shared/components/profile/ProfileListingsTab';
import ProfileNavBar from '@/shared/components/profile/ProfileNavBar';
import ProfileReviewsTab from '@/shared/components/profile/ProfileReviewsTab';
import PropertyActionBar from '@/shared/components/property/PropertyActionBar';
import ReportReasonSheet from '@/shared/components/report/ReportReasonSheet';
import ContentContainer from '@/shared/components/ui/ContentContainer';
import { useAuthGuard } from '@/shared/hooks/auth/useAuthGuard';
import { useUserProfile } from '@/shared/hooks/auth/useUserProfile';
import { useBlockFlow, useBlockStatus } from '@/shared/hooks/blocks/useBlocks';
import { useOfficeReport } from '@/shared/hooks/providers/useOfficeReport';
import { useProfileContact } from '@/shared/hooks/providers/useProfileContact';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams();
  const idStr = String(id);
  const insets = useSafeAreaInsets();

  // Screen UI State
  const [activeTab, setActiveTab] = useState<'listings' | 'reviews'>('listings');
  const [viewMode, setViewMode] = useState<'card' | 'list'>('list');
  const [propertyFilter, setPropertyFilter] = useState('all');
  const [propertySort, setPropertySort] = useState('all');

  // Bottom Sheet Modal Refs
  const addReviewSheetRef = useRef<BottomSheetModal>(null);
  // A review needs an account: a guest gets the sign-in sheet instead
  const { guardAction, authSheetRef } = useAuthGuard();
  const filterSheetRef = useRef<BottomSheetModal>(null);
  const sortSheetRef = useRef<BottomSheetModal>(null);

  // Data & Query Management Hook
  const {
    userProfile,
    isLoadingProfile,
    properties,
    isLoadingProperties,
    reviews,
    reviewSummary,
    isOwnProfile,
    handleReviewSubmit,
    handleToggleLike,
    handleToggleDislike,
  } = useUserProfile({ id: idStr, sort: propertySort });

  // Contact Handlers Hook
  const { canWhatsapp, handleWhatsapp, handleCall, handleChat } =
    useProfileContact(userProfile);

  // ⋮: report or block the account behind the profile. Both need an account:
  // a guest gets the sign-in sheet instead
  const { reportSheetRef, handleOpenReport, handleSubmitReport } =
    useOfficeReport(userProfile?.id);
  const blockedByMe = useBlockStatus(userProfile?.id);
  const { askToBlock, askToUnblock } = useBlockFlow();

  const handleShowOptions = () => {
    if (!userProfile) return;
    const { id: userId, name } = userProfile;
    showAlert(t('common.options'), '', [
      {
        text: t('chat.profile.report'),
        style: 'destructive',
        onPress: () => guardAction(handleOpenReport),
      },
      {
        text: blockedByMe ? t('chat.profile.unblock') : t('chat.profile.block'),
        style: blockedByMe ? 'default' : 'destructive',
        onPress: () =>
          guardAction(() =>
            blockedByMe
              ? askToUnblock(userId, name)
              : askToBlock({ userId, identityId: idStr }, name),
          ),
      },
      { text: t('common.cancel'), style: 'cancel' },
    ]);
  };

  const renderHeader = () => (
    <ProfileHeader
      isLoadingProfile={isLoadingProfile}
      userProfile={userProfile}
      propertiesCount={properties.length}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      viewMode={viewMode}
      onViewModeChange={setViewMode}
      onOpenFilter={() => filterSheetRef.current?.present()}
      reviewSummary={reviewSummary}
      onAddReview={() =>
        guardAction(() => addReviewSheetRef.current?.present())
      }
      onOpenSort={() => sortSheetRef.current?.present()}
      isOwnProfile={isOwnProfile}
    />
  );

  return (
    <View className="flex-1 bg-white">
      <ContentContainer className="flex-1">
        {/* Top Navigation Bar */}
        <ProfileNavBar
          onMore={userProfile && !isOwnProfile ? handleShowOptions : undefined}
        />

        {/* Tab Views */}
        {activeTab === 'listings' ? (
          <ProfileListingsTab
            properties={properties}
            viewMode={viewMode}
            isLoading={isLoadingProperties}
            bottomInset={insets.bottom}
            renderHeader={renderHeader}
          />
        ) : (
          <ProfileReviewsTab
            reviews={reviews}
            sort={propertySort}
            bottomInset={insets.bottom}
            renderHeader={renderHeader}
            onToggleLike={handleToggleLike}
            onToggleDislike={handleToggleDislike}
          />
        )}

        {/* Fixed Bottom Action Bar */}
        {userProfile && !isOwnProfile && (
          <ContentContainer className="absolute bottom-0 z-50 w-full bg-white">
            <PropertyActionBar
              insets={insets}
              onWhatsapp={canWhatsapp ? handleWhatsapp : undefined}
              onCall={handleCall}
              onChat={handleChat}
            />
          </ContentContainer>
        )}

        {/* Bottom Modals */}
        <AddReviewSheet
          ref={addReviewSheetRef}
          onSubmit={handleReviewSubmit}
        />
        <FilterBottomSheet
          ref={filterSheetRef}
          selectedValue={propertyFilter}
          onSelect={setPropertyFilter}
        />
        <SortBottomSheet
          ref={sortSheetRef}
          selectedValue={propertySort}
          onSelect={setPropertySort}
        />
        <ReportReasonSheet ref={reportSheetRef} onSubmit={handleSubmitReport} />
        <AuthGuardSheet ref={authSheetRef} />
      </ContentContainer>
    </View>
  );
}
