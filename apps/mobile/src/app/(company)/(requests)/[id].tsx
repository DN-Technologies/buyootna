import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { WarningTriangleIcon } from '@/assets/icons/activity';
import {
  RequestDetailsAttachments,
  RequestDetailsBottomBar,
  RequestDetailsClientCard,
  RequestDetailsDescription,
  RequestDetailsHeader,
  RequestDetailsInfoGrid,
  RequestDetailsMap,
  RequestDetailsReplySection,
  RequestDetailsTitleCard,
  RequestOptionsMenu,
} from '@/features/company/components/requests';
import { useCompanyRequestDetails } from '@/features/company/hooks/useCompanyRequestDetails';
import { useOpenRequestChat } from '@/features/company/hooks/useOpenRequestChat';
import { handleSubscriptionRequired } from '@/features/company/utils/subscriptionRequired';
import ClientRequestExtras, {
  type ClientRequestTab,
  ClientRequestTabs,
} from '@/features/company-clients/components/ClientRequestExtras';
import ConfirmActionSheet from '@/features/individual/components/activity/offers/ConfirmActionSheet';
import { companyRequestsService } from '@/shared/api/companyRequests.service';
import { formatDetails } from '@/shared/components/map/picker/addressParsing';
import { useImageViewer } from '@/shared/components/media/ImageViewer';
import ReportReasonSheet from '@/shared/components/report/ReportReasonSheet';
import { useChatReport } from '@/shared/hooks/chat/useChatReport';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { formatTimeAgo } from '@/shared/utils/helpers/time';

function formatJoinedDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return t('companyApp.requests.hostSince', { month: date.getMonth() + 1, year: date.getFullYear() });
}

export default function CompanyRequestDetailsScreen() {
  const router = useRouter();
  // From a client's page («قائمة العملاء»): its invoices and notes too
  const { id, clientId } = useLocalSearchParams<{ id?: string; clientId?: string }>();
  const [clientTab, setClientTab] = useState<ClientRequestTab>('details');

  const { data: request, isLoading, error, refetch } =
    useCompanyRequestDetails(id);
  // Only the company that accepted a request may invoice or finish it (QA
  // Critical: other companies saw اصدار فاتورة and انهاء الطلب)
  const myIdentityId = useAuthStore((s) => s.activeIdentity?.id);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.push('/(company)/company-requests');
    }
  };

  const queryClient = useQueryClient();
  const acceptSheetRef = useRef<BottomSheetModal>(null);
  const rejectSheetRef = useRef<BottomSheetModal>(null);
  const endSheetRef = useRef<BottomSheetModal>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isSaved, setIsSaved] = useState<boolean | null>(null);
  const saved = isSaved ?? request?.isSaved ?? false;
  const { reportSheetRef, handleReportUser, handleSubmitReport } =
    useChatReport(request?.client?.userId);

  const errorText = (error: any) => {
    const backendMsg = error?.response?.data?.message;
    return Array.isArray(backendMsg)
      ? backendMsg.join('\n')
      : backendMsg || t('companyApp.somethingWrong');
  };

  const refreshLists = () =>
    queryClient.invalidateQueries({ queryKey: ['companyRequests'] });

  const handleConfirmAccept = async () => {
    if (!request) return;
    try {
      await companyRequestsService.accept(request.id);
      await refetch();
      refreshLists();
      showAlert(t('companyApp.requests.acceptedTitle'), t('companyApp.requests.acceptedBody'));
    } catch (error: any) {
      if (handleSubscriptionRequired(error, router)) return;
      showAlert(t('companyApp.requests.acceptFailed'), errorText(error));
    }
  };

  // A public request leaves only this company's lists (shown under مرفوضة)
  const handleConfirmReject = async () => {
    if (!request) return;
    try {
      await companyRequestsService.reject(request.id);
      refreshLists();
      handleBack();
    } catch (error: any) {
      showAlert(t('companyApp.requests.rejectFailed'), errorText(error));
    }
  };

  // اضافة الى المفضلة / إزالة من المفضلة, shown at once
  const handleToggleSave = async () => {
    if (!request) return;
    const next = !saved;
    setIsSaved(next);
    try {
      if (next) await companyRequestsService.bookmark(request.id);
      else await companyRequestsService.unbookmark(request.id);
      refreshLists();
    } catch (error: any) {
      setIsSaved(!next);
      showAlert(t('companyApp.saveFailed'), errorText(error));
    }
  };

  const { openChat, openingId } = useOpenRequestChat();
  const handleChat = () => {
    if (!request) return;
    openChat(request);
  };

  // A photo opens full screen, swipe and zoom, over all of the request's
  // photos (QA: it showed a placeholder «معاينة الصورة» alert)
  const { open: openViewer, viewer } = useImageViewer();
  const handlePhotoPress = (index: number) => {
    openViewer(request?.images ?? [], index);
  };

  // Never a blank page: opened from a notification it showed only white
  // while loading, and stayed white when the request couldn't be read (QA)
  if (isLoading || !request) {
    return (
      <SafeAreaView className="flex-1 bg-white" edges={['top', 'bottom']}>
        <RequestDetailsHeader title={t('companyApp.requests.details')} onBackPress={handleBack} />
        {isLoading ? (
          <ActivityIndicator
            testID="company-request-loading"
            className="mt-10"
            color="#15304D"
          />
        ) : (
          <View className="flex-1 items-center justify-center gap-4 px-6">
            <Text
              testID="company-request-error"
              className="text-center font-cairo-medium text-[14px] leading-[22px] text-[#6B6A6A]"
            >
              {error ?? t('companyApp.requests.notFound')}
            </Text>
            <TouchableOpacity
              testID="company-request-retry"
              accessibilityRole="button"
              onPress={() => void refetch()}
              className="h-10 items-center justify-center rounded-[24px] bg-[#15304D] px-6"
            >
              <Text className="font-cairo-semibold text-[14px] leading-[22px] text-white">
                {t('common.retry')}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'bottom']}>
      {/* 1. Header with Back Button & Options (none once rejected) */}
      <RequestDetailsHeader
        title={clientId ? request.title : t('companyApp.requests.details')}
        onBackPress={handleBack}
        onOptionsPress={
          request.status === 'rejected' ? undefined : () => setMenuOpen(true)
        }
      />

      {clientId && <ClientRequestTabs tab={clientTab} onChange={setClientTab} />}
      {clientId && id && clientTab !== 'details' ? (
        <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
          <ClientRequestExtras clientId={clientId} requestId={id} mode={clientTab} />
        </ScrollView>
      ) : (
      /* 2. Scrollable Body Content */
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: 24,
        }}
      >
        {clientId && id && (
          <ClientRequestExtras clientId={clientId} requestId={id} mode="stats" />
        )}

        {/* Title & Status Badge */}
        <RequestDetailsTitleCard
          title={request.title}
          requestNumber={request.requestNumber}
          category={request.category}
          status={request.status}
        />

        {/* 2x2 Key Info Grid */}
        <RequestDetailsInfoGrid
          location={request.location}
          priceRange={request.priceRange}
          publishTime={formatTimeAgo(request.createdAt)}
          offersCount={request.offersCount ?? request.offers?.length ?? 0}
        />

        {/* Attached Photos Gallery */}
        <RequestDetailsAttachments
          images={request.images}
          totalAttachmentsCount={request.attachmentsCount}
          onPhotoPress={handlePhotoPress}
        />

        {/* Request Description */}
        <RequestDetailsDescription description={request.description} />

        {/* Location on Map */}
        <RequestDetailsMap
          location={
            request.addressDetails
              ? `${request.location} — ${formatDetails(request.addressDetails)}`
              : request.location
          }
          latitude={request.latitude}
          longitude={request.longitude}
        />

        {/* Client Profile Card */}
        <RequestDetailsClientCard
          client={
            request.client
              ? { ...request.client, joinedDate: formatJoinedDate(request.client.joinedDate) }
              : undefined
          }
          onChatPress={handleChat}
          isOpeningChat={!!openingId}
        />

        {/* تفاصيل الرد: the company's own offer */}
        <RequestDetailsReplySection reply={request.offers?.[0]?.reply} />

        {clientId && id && (
          <ClientRequestExtras
            clientId={clientId}
            requestId={id}
            mode="lists"
            onSeeAll={setClientTab}
          />
        )}
      </ScrollView>
      )}

      {/* 3. Sticky actions by status (Figma): قيد الانتظار قبول / رفض;
          مقبولة اصدار فاتورة / انهاء الطلب until it's ended; none otherwise */}
      {request.status === 'pending' && (
        <RequestDetailsBottomBar
          onAcceptPress={() => acceptSheetRef.current?.present()}
          onRejectPress={() => rejectSheetRef.current?.present()}
        />
      )}
      {request.status === 'accepted' &&
        !request.completed &&
        !!myIdentityId &&
        request.provider?.id === myIdentityId && (
        <RequestDetailsBottomBar
          variant="accepted"
          onInvoicePress={() =>
            router.push({
              pathname: '/create-invoice',
              params: { requestId: request.id, clientName: request.clientName },
            } as never)
          }
          onEndPress={() => endSheetRef.current?.present()}
        />
      )}

      {/* The request's photos, full screen */}
      {viewer}

      <RequestOptionsMenu
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        isSaved={saved}
        onToggleSave={handleToggleSave}
        onReport={request.client?.userId ? handleReportUser : undefined}
      />

      <ConfirmActionSheet
        ref={acceptSheetRef}
        title={t('companyApp.requests.acceptTitle')}
        description={t('companyApp.requests.acceptBody')}
        confirmLabel={t('companyApp.requests.acceptConfirm')}
        onConfirm={handleConfirmAccept}
      />

      {/* Figma 4410:165291 */}
      <ConfirmActionSheet
        ref={rejectSheetRef}
        variant="danger"
        icon={<WarningTriangleIcon color="#15304D" />}
        iconBackground="#F9FAFE"
        title={t('companyApp.requests.rejectTitle')}
        description={t('companyApp.requests.rejectBody')}
        confirmLabel={t('companyApp.requests.rejectConfirm')}
        onConfirm={handleConfirmReject}
      />

      {/* Figma 7432:129312 */}
      <ConfirmActionSheet
        ref={endSheetRef}
        variant="danger"
        icon={<WarningTriangleIcon color="#15304D" />}
        iconBackground="#F9FAFE"
        title={t('companyApp.requests.endTitle')}
        description={t('companyApp.requests.endBody')}
        confirmLabel={t('companyApp.requests.endYes')}
        cancelLabel={t('companyApp.requests.endNo')}
        onConfirm={() =>
          router.push(`/(company)/(requests)/end/${request.id}` as never)
        }
      />

      <ReportReasonSheet ref={reportSheetRef} onSubmit={handleSubmitReport} />
    </SafeAreaView>
  );
}
