import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSharePreferences } from '@/features/business-stories/preferences/useSharePreferences';
import ProfileReels from '@/features/reels/components/ProfileReels';
import ProfileHighlights from '@/features/stories/components/ProfileHighlights';
import { useProviderStoryRing } from '@/features/stories/hooks/useProviderStoryRing';
import AuthGuardSheet from '@/shared/components/auth/AuthGuardSheet';
import OfficeAboutTab from '@/shared/components/office/OfficeAboutTab';
import OfficeBottomBar from '@/shared/components/office/OfficeBottomBar';
import OfficeHeaderCard from '@/shared/components/office/OfficeHeaderCard';
import OfficeListingsTab from '@/shared/components/office/OfficeListingsTab';
import OfficeModals from '@/shared/components/office/OfficeModals';
import OfficeNavBar from '@/shared/components/office/OfficeNavBar';
import OfficeServicesTab from '@/shared/components/office/OfficeServicesTab';
import OfficeTabsSwitcher, {
  OfficeTab,
} from '@/shared/components/office/OfficeTabsSwitcher';
import CompanyDetailSkeleton from '@/shared/components/skeletons/CompanyDetailSkeleton';
import ContentContainer from '@/shared/components/ui/ContentContainer';
import { useAuthGuard } from '@/shared/hooks/auth/useAuthGuard';
import { useBlockFlow, useBlockStatus } from '@/shared/hooks/blocks/useBlocks';
import { useOfficeDetails } from '@/shared/hooks/providers/useOfficeDetails';
import { useOfficeReport } from '@/shared/hooks/providers/useOfficeReport';
import { useOfficeReviews } from '@/shared/hooks/providers/useOfficeReviews';
import { t } from '@/shared/i18n';
import { resetToIdentityHome } from '@/shared/navigation/getIdentityHomeRoute';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { shareProfile } from '@/shared/utils/helpers/shareProfile';
import { openChatWith } from '@/shared/utils/openChat';
import { openUrlThrottled } from '@/shared/utils/openUrl';

export default function OfficeProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const officeId =
    typeof id === 'string' ? id : Array.isArray(id) ? id[0] : '';

  const [activeTab, setActiveTab] = useState<OfficeTab>('about');
  const [propertyFilter, setPropertyFilter] = useState('all');

  // Modal references
  const addReviewSheetRef = useRef<BottomSheetModal>(null);
  // A review, a report or a block needs an account: a guest gets the
  // sign-in sheet instead
  const { guardAction, authSheetRef } = useAuthGuard();
  const sortSheetRef = useRef<BottomSheetModal>(null);
  const filterSheetRef = useRef<BottomSheetModal>(null);
  const quoteModalRef = useRef<BottomSheetModal>(null);

  // Data & Business Logic Hooks (Separation of Concerns)
  const {
    office,
    isLoading,
    isError,
    services,
    properties,
    workingHours,
    targetUserId,
  } = useOfficeDetails(officeId);
  // Its live stories, as a ring on the logo (office.id is the identity)
  const storyRing = useProviderStoryRing(office?.id);
  // Business Stories D1: «شارك تفضيلاتي» in ⋮, and its consent sheet
  const sharePrefs = useSharePreferences(
    office && { id: office.id, name: office.name ?? t('officeApp.theOffice'), userId: office.userId },
  );
  // Block / unblock the account behind the profile (not your own)
  const blockedByMe = useBlockStatus(office?.userId);
  const { askToBlock, askToUnblock } = useBlockFlow();
  const accountId = useAuthStore((state) => state.user?.id);
  const officeUserId = office?.userId;
  const officeName = office?.name ?? t('officeApp.theOffice');
  // Nothing behind the profile (opened by a link, or replaced into place):
  // the active profile's home, never a back button that does nothing (QA)
  const activeType = useAuthStore((state) => state.activeIdentity?.type);
  const leaveProfile = () =>
    router.canGoBack() ? router.back() : resetToIdentityHome(activeType);
  const toggleBlock =
    officeUserId && officeUserId !== accountId
      ? () =>
          blockedByMe
            ? askToUnblock(officeUserId, officeName)
            : askToBlock(
                { userId: officeUserId, identityId: office?.id },
                officeName,
                // Blocked: its profile closes (QA: it stayed open and could
                // still be contacted)
                leaveProfile,
              )
      : undefined;

  const {
    reviewSummary,
    reviews,
    displayedReviews,
    visibleReviewsCount,
    reviewSort,
    setReviewSort,
    handleShowMoreReviews,
    handleAddReview,
    handleToggleLike,
    handleToggleDislike,
  } = useOfficeReviews(targetUserId, Boolean(office));

  const { reportSheetRef, handleOpenReport, handleSubmitReport } =
    useOfficeReport(targetUserId);

  const token = useAuthStore((state) => state.token);
  const handleChat = () => {
    if (!office) return;
    if (!token) {
      showAlert(t('common.notice'), t('discover.offices.loginToChat'));
      return;
    }
    openChatWith(router, { recipientId: office.id });
  };
  const handleCall = () => {
    if (!office?.phone) return;
    openUrlThrottled(`tel:${office.phone.replace(/[^0-9+]/g, '')}`).catch(() =>
      showAlert(t('common.error'), t('discover.callFailed')),
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
      <ContentContainer className="flex-1">
        {/* Navigation Bar */}
        <OfficeNavBar
          onBack={leaveProfile}
          // Reporting and blocking need an account: a guest gets the
          // sign-in sheet instead
          onOpenReport={() => guardAction(handleOpenReport)}
          onToggleBlock={toggleBlock && (() => guardAction(toggleBlock))}
          blocked={!!blockedByMe}
          extraOptions={sharePrefs.options}
          onShareProfile={
            office
              ? () =>
                  void shareProfile({
                    id: office.id,
                    type: 'OFFICE',
                    name: officeName,
                  })
              : undefined
          }
        />

        {isLoading ? (
          <CompanyDetailSkeleton />
        ) : isError || !office ? (
          <View className="flex-1 items-center justify-center p-5">
            <Text className="font-cairo-bold text-base text-[#111111]">
              {isError ? t('officeApp.profileLoadFailed') : t('officeApp.notFound')}
            </Text>
          </View>
        ) : (
          <ScrollView
            className="flex-1"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 110 }}
          >
            <View className="px-5 pt-4">
              {/* Header Info Card */}
              {/* المميزة (kept past their 24 hours) inside the card, under
                  the rating: seen at once, as on other apps (owner) */}
              <OfficeHeaderCard
                office={office}
                logoRing={storyRing}
                highlights={
                  <ProfileHighlights authorId={office?.id} className="mb-4" />
                }
              />
              <ProfileReels authorId={office?.id} />

              {/* Tab Navigation Switcher */}
              <OfficeTabsSwitcher
                activeTab={activeTab}
                onTabChange={setActiveTab}
              />

              {/* Tab Contents */}
              {activeTab === 'about' && (
                <OfficeAboutTab
                  licenseNumber={office.licenseNumber}
                  workingHours={workingHours}
                  reviewSummary={reviewSummary}
                  reviews={reviews}
                  displayedReviews={displayedReviews}
                  visibleReviewsCount={visibleReviewsCount}
                  onOpenSort={() => sortSheetRef.current?.present()}
                  onOpenAddReview={() =>
                    guardAction(() => addReviewSheetRef.current?.present())
                  }
                  onToggleLike={handleToggleLike}
                  onToggleDislike={handleToggleDislike}
                  onShowMoreReviews={handleShowMoreReviews}
                />
              )}

              {activeTab === 'services' && (
                <OfficeServicesTab services={services} />
              )}

              {activeTab === 'listings' && (
                <OfficeListingsTab
                  properties={properties}
                  onFilterPress={() => filterSheetRef.current?.present()}
                  onOpenGovernorate={(governorateId) =>
                    router.push({
                      pathname: '/office/governorate',
                      params: { officeId: office.id, governorateId },
                    } as any)
                  }
                />
              )}
            </View>
          </ScrollView>
        )}

        {/* ابدأ المحادثة, and اتصال when the office has a number */}
        {/* None for an office you blocked */}
        {office && !blockedByMe && (
          <OfficeBottomBar
            phone={office.phone}
            onCall={handleCall}
            onChat={handleChat}
          />
        )}

        {/* Coordinated Modals & Bottom Sheets */}
        <OfficeModals
          addReviewSheetRef={addReviewSheetRef}
          sortSheetRef={sortSheetRef}
          filterSheetRef={filterSheetRef}
          quoteModalRef={quoteModalRef}
          reportSheetRef={reportSheetRef}
          companyName={office?.name || t('officeApp.theOffice')}
          companySubtitle={office?.bio}
          companyLogoUrl={office?.logoUrl}
          services={services.length ? services : undefined}
          targetIdentityId={office?.id}
          reviewSort={reviewSort}
          propertyFilter={propertyFilter}
          onSelectSort={setReviewSort}
          onSelectPropertyFilter={setPropertyFilter}
          onAddReview={handleAddReview}
          onSubmitReport={handleSubmitReport}
        />
        <AuthGuardSheet ref={authSheetRef} />
        {sharePrefs.sheet}
      </ContentContainer>
    </SafeAreaView>
  );
}
