import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import RepublishAdSheet, {
  RepublishPlanType,
} from '@/features/individual/components/activity/ads/RepublishAdSheet';
import DeleteConfirmationSheet from '@/features/individual/components/activity/delete-confirmation/DeleteConfirmationSheet';
import apiClient from '@/shared/api/api';
import { plansService } from '@/shared/api/plans.service';
import AuthGuardSheet from '@/shared/components/auth/AuthGuardSheet';
import ArchivedPropertyActionBar from '@/shared/components/property/ArchivedPropertyActionBar';
import PropertyActionBar from '@/shared/components/property/PropertyActionBar';
import PropertyDetailsContent from '@/shared/components/property/PropertyDetailsContent';
import PropertyErrorState, {
  propertyErrorKind,
} from '@/shared/components/property/PropertyErrorState';
import ReportReasonSheet from '@/shared/components/report/ReportReasonSheet';
import PropertyDetailSkeleton from '@/shared/components/skeletons/PropertyDetailSkeleton';
import ContentContainer from '@/shared/components/ui/ContentContainer';
import { useAuthGuard } from '@/shared/hooks/auth/useAuthGuard';
import { useFavorites } from '@/shared/hooks/properties/useFavorites';
import { renewProperty, useMyActivity } from '@/shared/hooks/properties/useMyActivity';
import { usePropertyActions } from '@/shared/hooks/properties/usePropertyActions';
import { usePropertyDetails } from '@/shared/hooks/properties/usePropertyDetails';
import { useContentReport } from '@/shared/hooks/useContentReport';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';

export default function PropertyDetailsScreen() {
  const { id, archived } = useLocalSearchParams<{
    id: string;
    archived?: string;
  }>();
  const propertyId = String(id);
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { guardAction, authSheetRef } = useAuthGuard();
  const { isFavorited, toggleFavorite } = useFavorites();

  const { property, isLoading, isError, error, isRetrying, refetch } =
    usePropertyDetails(propertyId);
  const { freeAdsRemaining, subscription } = useMyActivity();
  const isFavorite = isFavorited(propertyId);

  const isArchived =
    archived === 'true' || (property as any)?.status === 'EXPIRED';

  // The real wallet decides what the republish sheet offers and spends
  const { data: publishOptions } = useQuery({
    queryKey: ['publishOptions'],
    queryFn: plansService.getPublishOptions,
    enabled: isArchived,
  });

  const republishSheetRef = useRef<BottomSheetModal>(null);
  const deleteSheetRef = useRef<BottomSheetModal>(null);
  const [isRepublishing, setIsRepublishing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const {
    handleWhatsapp,
    canWhatsapp,
    canCall,
    handleCall,
    handleChat,
    handleShare,
    handleFavoriteToggle,
    handleHostPress,
    handleBack,
  } = usePropertyActions({
    property,
    guardAction,
    toggleFavorite,
  });

  // إبلاغ عن الإعلان (Guideline 1.2): signed in, on someone else's ad
  const isOwnAd = useAuthStore((s) =>
    s.identities.some((i) => i.id === property?.host?.id),
  );
  const { reportSheetRef, openReport, submitReport } = useContentReport();
  const handleReport = () =>
    guardAction(() => openReport({ kind: 'property', id: propertyId }));

  const handleOpenRepublish = () => {
    republishSheetRef.current?.present();
  };

  const handleOpenDelete = () => {
    deleteSheetRef.current?.present();
  };

  const handleConfirmRepublish = async (
    _planType?: RepublishPlanType,
    planSlotId?: string,
  ) => {
    try {
      setIsRepublishing(true);
      // Spend exactly the credit the user picked (featured or regular)
      await renewProperty(propertyId, planSlotId);
      queryClient.invalidateQueries({ queryKey: ['myActivity'] });
      queryClient.invalidateQueries({ queryKey: ['publishOptions'] });
      queryClient.invalidateQueries({ queryKey: ['property', propertyId] });
      // It's live again with a fresh publish date: the home lists show it
      for (const key of [
        'homeProperties',
        'saleProperties',
        'rentProperties',
        'exchangeProperties',
      ]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      showAlert(t('common.successTitle'), t('chat.ad.republished'));
      router.back();
    } catch (err) {
      showAlert(t('common.error'), getApiErrorMessage(err, t('chat.ad.republishFailed')));
    } finally {
      setIsRepublishing(false);
    }
  };

  const handleConfirmDelete = async () => {
    try {
      setIsDeleting(true);
      await apiClient.delete(`/properties/${propertyId}`);
      queryClient.invalidateQueries({ queryKey: ['myActivity'] });
      showAlert(t('common.successTitle'), t('chat.ad.deleted'));
      router.back();
    } catch (err) {
      showAlert(t('common.error'), getApiErrorMessage(err, t('chat.ad.deleteFailed')));
    } finally {
      setIsDeleting(false);
    }
  };

  // --- Loading State ---
  if (isLoading) {
    return <PropertyDetailSkeleton />;
  }

  // --- Error / Not Found State: offline, gone, or failed ---
  if (isError || !property) {
    return (
      <PropertyErrorState
        kind={isError ? propertyErrorKind(error) : 'not-found'}
        onBack={handleBack}
        onRetry={() => void refetch()}
        isRetrying={isRetrying}
      />
    );
  }

  return (
    <View className="flex-1 bg-white">
      {/* --- 1. Main Scrollable Content --- */}
      <PropertyDetailsContent
        property={property}
        isFavorite={isFavorite}
        insets={insets}
        onBack={handleBack}
        onFavorite={handleFavoriteToggle}
        onShare={handleShare}
        onReport={isOwnAd ? undefined : handleReport}
        onHostPress={handleHostPress}
      />

      {/* --- 2. Fixed Bottom Action Bar --- */}
      <ContentContainer className="absolute bottom-0 z-50 w-full bg-white">
        {isArchived ? (
          <ArchivedPropertyActionBar
            insets={insets}
            onDelete={handleOpenDelete}
            onRepublish={handleOpenRepublish}
            isRepublishing={isRepublishing}
            isDeleting={isDeleting}
          />
        ) : (
          <PropertyActionBar
            insets={insets}
            onWhatsapp={canWhatsapp ? handleWhatsapp : undefined}
            onCall={canCall ? handleCall : undefined}
            onChat={handleChat}
          />
        )}
      </ContentContainer>

      {/* --- Auth Guard Bottom Sheet --- */}
      <AuthGuardSheet ref={authSheetRef} />

      {/* --- إبلاغ عن الإعلان --- */}
      <ReportReasonSheet ref={reportSheetRef} onSubmit={submitReport} />

      {/* --- Republish Ad Bottom Sheet (Archived ads) --- */}
      <RepublishAdSheet
        ref={republishSheetRef}
        freeAdsRemaining={freeAdsRemaining}
        subscription={subscription}
        publishOptions={publishOptions?.options}
        onConfirm={handleConfirmRepublish}
        isLoading={isRepublishing}
      />

      {/* --- Delete Confirmation Bottom Sheet (Archived ads) --- */}
      <DeleteConfirmationSheet
        ref={deleteSheetRef}
        onConfirm={handleConfirmDelete}
        title={t('chat.ad.deleteTitle')}
        description={t('chat.ad.deleteBody')}
        confirmLabel={t('chat.ad.delete')}
        skipReasonStep
      />
    </View>
  );
}
