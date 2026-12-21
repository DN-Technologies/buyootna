import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { WarningTriangleIcon } from '@/assets/icons/activity';
import type { RequestOffer } from '@/features/company/components/requests/types';
import ActivitySuccessToast from '@/features/individual/components/activity/ActivitySuccessToast';
import ConfirmActionSheet from '@/features/individual/components/activity/offers/ConfirmActionSheet';
import ReplyDetailsSheet from '@/features/individual/components/request-details/ReplyDetailsSheet';
import RequestActionBar from '@/features/individual/components/request-details/RequestActionBar';
import RequestDetailsBody, {
  shownOffers,
} from '@/features/individual/components/request-details/RequestDetailsBody';
import RequestDetailsHeader from '@/features/individual/components/request-details/RequestDetailsHeader';
import { useActivityToast } from '@/features/individual/hooks/useActivityToast';
import { useRequestDetails } from '@/features/individual/hooks/useRequestDetails';
import { companyRequestsService } from '@/shared/api/companyRequests.service';
import RequestDetailsSkeleton from '@/shared/components/skeletons/RequestDetailsSkeleton';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { formatNumber } from '@/shared/utils/formatNumber';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { openChatWith } from '@/shared/utils/openChat';

/** تفاصيل العرض -- one request the user sent (Figma: pending / replied / rejected). */
export default function RequestDetailsScreen({ id }: { id?: string }) {
  const { request, isLoading, error, refetch } = useRequestDetails(id);
  const { showToast, toastMessage, toastSubtitle, fadeAnim, slideAnim, triggerToast } =
    useActivityToast();

  const replySheetRef = useRef<BottomSheetModal>(null);
  const acceptSheetRef = useRef<BottomSheetModal>(null);
  const rejectSheetRef = useRef<BottomSheetModal>(null);
  const deleteSheetRef = useRef<BottomSheetModal>(null);

  const [selectedOffer, setSelectedOffer] = useState<RequestOffer | undefined>();
  // The company whose offer is being accepted or rejected
  const [decidingOffer, setDecidingOffer] = useState<RequestOffer | undefined>();

  const openChat = (providerId: string) =>
    openChatWith(router, { recipientId: providerId, requestId: request?.id });

  const offers = request ? shownOffers(request) : [];
  const singleProvider = offers[0]?.provider ?? request?.provider ?? undefined;
  // A request answered before offers existed has only its company
  const singleOffer: RequestOffer | undefined =
    offers[0] ??
    (singleProvider ? { id: request!.id, provider: singleProvider } : undefined);

  const isSingleReply =
    !!request &&
    request.status === 'responded' &&
    offers.length <= 1 &&
    !!singleProvider;

  // Real offers only: the stand-in above has no offer id to send
  const offerIdOf = (offer?: RequestOffer) =>
    offer && request?.offers?.some((o) => o.id === offer.id)
      ? offer.id
      : undefined;

  // Only an open request (waiting or answered) can still be deleted
  const canDelete =
    !!request && (request.status === 'pending' || request.status === 'responded');

  const decide = (offer: RequestOffer | undefined, sheet: 'accept' | 'reject') => {
    if (!offer) return;
    setDecidingOffer(offer);
    replySheetRef.current?.dismiss();
    (sheet === 'accept' ? acceptSheetRef : rejectSheetRef).current?.present();
  };

  const run = async (action: () => Promise<unknown>, failure: string) => {
    try {
      await action();
      return true;
    } catch (err) {
      showAlert(t('common.error'), getApiErrorMessage(err, failure));
      return false;
    }
  };

  const handleConfirmAccept = async () => {
    if (!request) return;
    if (
      await run(() => companyRequestsService.acceptOffer(request.id, offerIdOf(decidingOffer)), t('activity.requests.acceptFailed'))
    ) {
      triggerToast(t('activity.requests.accepted'));
    }
    refetch();
  };

  const handleConfirmReject = async () => {
    if (!request) return;
    await run(() => companyRequestsService.rejectOffer(request.id, offerIdOf(decidingOffer)), t('activity.requests.rejectFailed'));
    refetch();
  };

  const handleConfirmDelete = async () => {
    if (!request) return;
    if (await run(() => companyRequestsService.remove(request.id), t('activity.requests.deleteFailed'))) {
      router.back();
    }
  };

  const providerName = decidingOffer?.provider.name ?? '';
  const priceText =
    decidingOffer?.price != null ? t('activity.requests.forPrice', { price: formatNumber(decidingOffer.price) }) : '';

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
      <RequestDetailsHeader
        onBack={() => router.back()}
        onDelete={canDelete ? () => deleteSheetRef.current?.present() : undefined}
      />

      {!request ? (
        isLoading ? (
          <RequestDetailsSkeleton />
        ) : (
          <View className="flex-1 items-center justify-center px-6">
            <Text
              testID="request-details-error"
              className="text-center font-cairo-medium text-[14px] text-[#6B6A6A]"
            >
              {error ?? t('activity.requests.notFound')}
            </Text>
          </View>
        )
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={false} onRefresh={refetch} tintColor="#15304D" />
          }
        >
          <RequestDetailsBody
            request={request}
            onChatPress={openChat}
            onOfferDetailsPress={(offer) => {
              setSelectedOffer(offer);
              replySheetRef.current?.present();
            }}
          />
        </ScrollView>
      )}

      {isSingleReply && (
        <RequestActionBar
          onAccept={() => decide(singleOffer, 'accept')}
          onReject={() => decide(singleOffer, 'reject')}
        />
      )}

      <ReplyDetailsSheet
        ref={replySheetRef}
        offer={selectedOffer}
        onClose={() => setSelectedOffer(undefined)}
        onChatPress={(offer) => openChat(offer.provider.id)}
        onAccept={(offer) => decide(offer, 'accept')}
        onReject={(offer) => decide(offer, 'reject')}
      />

      <ConfirmActionSheet
        ref={acceptSheetRef}
        title={t('activity.requests.acceptTitle')}
        description={t('activity.requests.acceptBody', { name: providerName, price: priceText })}
        confirmLabel={t('activity.requests.acceptConfirm')}
        onConfirm={handleConfirmAccept}
      />

      <ConfirmActionSheet
        ref={rejectSheetRef}
        variant="danger"
        icon={<WarningTriangleIcon />}
        iconBackground="#F9FAFE"
        title={t('activity.requests.rejectTitle', { name: providerName })}
        description={t('activity.requests.rejectBody')}
        confirmLabel={t('activity.requests.reject')}
        onConfirm={handleConfirmReject}
      />

      <ConfirmActionSheet
        ref={deleteSheetRef}
        variant="danger"
        icon={<WarningTriangleIcon />}
        iconBackground="#FFEBEB"
        title={t('activity.requests.deleteTitle', { title: request?.title ?? '' })}
        description={t('activity.requests.deleteBody')}
        confirmLabel={t('activity.requests.deleteConfirm')}
        onConfirm={handleConfirmDelete}
      />

      <ActivitySuccessToast
        visible={showToast}
        message={toastMessage}
        subtitle={toastSubtitle}
        bottomOffset={40}
        fadeAnim={fadeAnim}
        slideAnim={slideAnim}
      />
    </SafeAreaView>
  );
}
