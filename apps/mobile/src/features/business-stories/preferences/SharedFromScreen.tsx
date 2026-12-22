import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import BottomBar from '@/features/company-clients/components/BottomBar';
import ClientsHeader from '@/features/company-clients/components/ClientsHeader';
import { SheetButton } from '@/features/company-clients/components/ClientSheet';
import { companyClientsService } from '@/shared/api/companyClients.service';
import { preferencesService } from '@/shared/api/preferences.service';
import Avatar from '@/shared/components/ui/Avatar';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import SharedAlertCard, { SharedBadge } from './SharedAlertCard';
import { PREFS_TEXT } from './strings';
import { RECEIVED_KEY } from './usePreferences';

/**
 * Business Stories D1: what one customer shared with the business, seen
 * before they're a client (owner, 2026-12-18). «إضافة إلى قائمة العملاء»
 * puts them in the book and opens their page; «تجاهل» takes them off the
 * list of shares received.
 */
export default function SharedFromScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const { id } = useLocalSearchParams<{ id: string }>();
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const { data, isLoading, isError } = useQuery({
    queryKey: [RECEIVED_KEY, identityId, id],
    queryFn: () => preferencesService.receivedFrom(id),
    enabled: !!id && !!identityId,
    retry: false,
  });
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: [RECEIVED_KEY] });
    void qc.invalidateQueries({ queryKey: ['company-clients'] });
  };
  const add = useMutation({
    mutationFn: () => companyClientsService.addUser(id),
    onSuccess: (client) => {
      refresh();
      router.replace(`/company-client/${client.id}` as never);
    },
    onError: (e) => showAlert(t('common.notice'), getApiErrorMessage(e, t('bstories.preferences.addFailed'))),
  });
  const ignore = useMutation({
    mutationFn: () => preferencesService.dismiss(id),
    onSuccess: () => {
      refresh();
      router.back();
    },
    onError: (e) => showAlert(t('common.notice'), getApiErrorMessage(e, t('bstories.genericError'))),
  });
  const busy = add.isPending || ignore.isPending;

  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top', 'left', 'right']}>
      <ClientsHeader title={PREFS_TEXT.sharedTitle} onBack={() => router.back()} />
      {isLoading ? (
        <ActivityIndicator className="mt-10" color="#15304D" />
      ) : isError || !data ? (
        <Text
          testID="shared-from-gone"
          style={TEXT_DIR}
          className="mt-10 px-6 text-center font-cairo text-[14px] text-[#6B6A6A]"
        >
          {PREFS_TEXT.gone}
        </Text>
      ) : (
        <>
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ padding: 16, paddingBottom: 130, gap: 12 }}
          >
            <View className="flex-row items-center gap-3 rounded-md bg-white p-3">
              <View className="h-11 w-11 overflow-hidden rounded-full">
                <Avatar uri={data.customer.avatarUrl} name={data.customer.name} />
              </View>
              <View className="flex-1 gap-1">
                <Text
                  style={TEXT_DIR}
                  className="font-cairo-bold text-[15px] text-[#111111]"
                  numberOfLines={1}
                >
                  {data.customer.name}
                </Text>
                <SharedBadge label={data.clientId ? PREFS_TEXT.inBook : PREFS_TEXT.sharedBadge} />
              </View>
            </View>
            <Text
              style={TEXT_DIR}
              className="font-cairo text-[13px] text-[#6B6A6A]"
            >
              {PREFS_TEXT.fromIntro(data.customer.name)}
            </Text>
            {data.alerts.length === 0 ? (
              <Text
                style={TEXT_DIR}
                className="font-cairo text-[13px] text-[#6B6A6A]"
              >
                {PREFS_TEXT.sharedNone}
              </Text>
            ) : (
              data.alerts.map((a) => <SharedAlertCard key={a.id} alert={a} />)
            )}
          </ScrollView>
          <BottomBar>
            {data.clientId ? (
              <SheetButton
                testID="shared-from-open"
                label={PREFS_TEXT.openClient}
                onPress={() => router.replace(`/company-client/${data.clientId}` as never)}
              />
            ) : (
              <>
                <SheetButton
                  testID="shared-from-add"
                  label={PREFS_TEXT.addToBook}
                  loading={add.isPending}
                  disabled={busy}
                  onPress={() => add.mutate()}
                />
                <SheetButton
                  testID="shared-from-ignore"
                  label={PREFS_TEXT.ignore}
                  variant="danger"
                  disabled={busy}
                  onPress={() => ignore.mutate()}
                />
              </>
            )}
          </BottomBar>
        </>
      )}
    </SafeAreaView>
  );
}
