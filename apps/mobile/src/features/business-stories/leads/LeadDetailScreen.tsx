import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { handleSubscriptionRequired } from '@/features/company/utils/subscriptionRequired';
import BottomBar from '@/features/company-clients/components/BottomBar';
import ClientsHeader from '@/features/company-clients/components/ClientsHeader';
import { SheetButton } from '@/features/company-clients/components/ClientSheet';
import { chatService } from '@/shared/api/chat.service';
import type { LeadActivity, LeadDetail, ManualLeadStatus } from '@/shared/api/leads.service';
import Avatar from '@/shared/components/ui/Avatar';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { formatTimeAgo } from '@/shared/utils/helpers/property';
import { CONTENT_TEXT, TEXT_DIR } from '@/shared/utils/rtlText';

import { leadOrigin, LeadStatusChip, leadSubject } from './LeadParts';
import LeadStatusSheet from './LeadStatusSheet';
import { ACTIVITY_LABEL, LEAD_STATUS_LABEL, LEADS_TEXT } from './strings';
import { useLead, useLeadMutations } from './useLeads';

/**
 * Business Stories C4: one lead. Who, what about and from which story, its
 * history (what the customer did, and each stage set by hand with its
 * note), and «محادثة», «إضافة للعملاء» and «تغيير الحالة».
 */
export default function LeadDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useLead(id);
  const m = useLeadMutations(id);
  const statusRef = useRef<BottomSheetModal>(null);
  const [opening, setOpening] = useState(false);
  const lead = query.data;

  const startChat = async (l: LeadDetail) => {
    if (opening) return;
    setOpening(true);
    try {
      const conversation = await chatService.createConversation(
        l.customer.identityId,
        l.property?.active ? l.property.id : undefined,
      );
      router.push(`/chat/${conversation.id}` as never);
    } catch (e) {
      if (!handleSubscriptionRequired(e, router))
        showAlert(t('common.notice'), getApiErrorMessage(e, LEADS_TEXT.chatFailed));
    } finally {
      setOpening(false);
    }
  };

  const addToClients = async () => {
    try {
      await m.addToClients.mutateAsync();
      showAlert('', LEADS_TEXT.added);
    } catch (e) {
      showAlert(t('common.notice'), getApiErrorMessage(e, LEADS_TEXT.addFailed));
    }
  };

  const saveStatus = async (status: ManualLeadStatus, note: string) => {
    try {
      await m.setStatus.mutateAsync({ status, note: note || undefined });
      statusRef.current?.dismiss();
    } catch (e) {
      showAlert(t('common.notice'), getApiErrorMessage(e, LEADS_TEXT.statusFailed));
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top', 'left', 'right']}>
      <ClientsHeader title={LEADS_TEXT.leadTitle} onBack={() => router.back()} />
      {!lead ? (
        <View testID="lead-loading" className="flex-1 items-center justify-center gap-2">
          {query.isError ? (
            <>
              <Text className="font-cairo-semibold text-[15px] text-[#111111]">
                {LEADS_TEXT.error}
              </Text>
              <TouchableOpacity onPress={() => void query.refetch()} hitSlop={8}>
                <Text className="font-cairo-semibold text-[14px] text-[#15304D]">
                  {LEADS_TEXT.retry}
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <ActivityIndicator color="#15304D" />
          )}
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 140, gap: 16 }}>
            <View className="items-center gap-2 rounded-lg bg-white px-3 py-5">
              <View className="h-16 w-16 overflow-hidden rounded-full">
                <Avatar uri={lead.customer.avatarUrl} name={lead.customer.name} />
              </View>
              <Text
                testID="lead-name"
                className="font-cairo-semibold text-[17px] text-[#111111]"
                style={TEXT_DIR}
              >
                {lead.customer.name}
              </Text>
              <LeadStatusChip status={lead.status} />
            </View>

            <TouchableOpacity
              testID="lead-subject"
              activeOpacity={0.8}
              disabled={!lead.property?.active}
              onPress={() => lead.property && router.push(`/property/${lead.property.id}` as never)}
              className="gap-1 rounded-lg bg-white px-3 py-3"
            >
              <Text
                className="font-cairo-semibold text-[14px] text-[#111111]"
                style={TEXT_DIR}
              >
                {leadSubject(lead)}
              </Text>
              {leadOrigin(lead) && (
                <Text
                  className="font-cairo text-[12px] text-[#6B6A6A]"
                  style={TEXT_DIR}
                >
                  {leadOrigin(lead)}
                </Text>
              )}
            </TouchableOpacity>

            <View className="gap-2">
              <Text
                className="font-cairo-semibold text-[14px] text-[#6B6A6A]"
                style={TEXT_DIR}
              >
                {LEADS_TEXT.history}
              </Text>
              <View className="gap-0 rounded-lg bg-white px-3 py-1">
                {[...lead.activities].reverse().map((a) => (
                  <ActivityRow key={a.id} activity={a} />
                ))}
              </View>
            </View>
          </ScrollView>

          <BottomBar>
            <SheetButton
              testID="lead-chat"
              label={LEADS_TEXT.chat}
              loading={opening}
              onPress={() => void startChat(lead)}
            />
            {lead.clientId ? (
              <SheetButton
                testID="lead-open-client"
                label={LEADS_TEXT.inClients}
                onPress={() => router.push(`/company-client/${lead.clientId}` as never)}
              />
            ) : (
              <SheetButton
                testID="lead-add-client"
                label={LEADS_TEXT.addToClients}
                loading={m.addToClients.isPending}
                onPress={() => void addToClients()}
              />
            )}
            <SheetButton
              testID="lead-change-status"
              label={LEADS_TEXT.changeStatus}
              onPress={() => statusRef.current?.present()}
            />
          </BottomBar>
          <LeadStatusSheet
            ref={statusRef}
            current={lead.status}
            saving={m.setStatus.isPending}
            onSave={(status, note) => void saveStatus(status, note)}
          />
        </>
      )}
    </SafeAreaView>
  );
}

function ActivityRow({ activity: a }: { activity: LeadActivity }) {
  const title =
    a.kind === 'MANUAL'
      ? `${ACTIVITY_LABEL.MANUAL}: ${LEAD_STATUS_LABEL[a.to]}`
      : ACTIVITY_LABEL[a.kind];
  return (
    <View testID={`lead-activity-${a.id}`} className="gap-0.5 border-b-[0.3px] border-[#ECECEC] py-3">
      <View className="flex-row items-center justify-between gap-2">
        <Text
          className="flex-1 font-cairo-medium text-[14px] text-[#111111]"
          style={TEXT_DIR}
        >
          {title}
        </Text>
        <Text className="font-cairo text-[12px] text-[#6B6A6A]">{formatTimeAgo(a.at)}</Text>
      </View>
      {a.note && (
        <Text className="font-cairo text-[13px] text-[#6B6A6A]" style={CONTENT_TEXT}>
          {a.note}
        </Text>
      )}
    </View>
  );
}
