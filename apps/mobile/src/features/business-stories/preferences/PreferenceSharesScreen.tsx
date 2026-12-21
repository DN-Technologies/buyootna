import { Feather } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { FlatList, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { type MyShare, preferencesService } from '@/shared/api/preferences.service';
import ListRowSkeleton from '@/shared/components/skeletons/ListRowSkeleton';
import Avatar from '@/shared/components/ui/Avatar';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { BACK_CHEVRON, TEXT_DIR } from '@/shared/utils/rtlText';

import { PREFS_TEXT } from './strings';
import { SHARES_KEY } from './useSharePreferences';

/**
 * Settings › «مشاركة التفضيلات» (Business Stories D1): the companies and
 * offices that see the customer's saved searches, each with «إيقاف
 * المشاركة».
 */
export default function PreferenceSharesScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const { data = [], isLoading } = useQuery({
    queryKey: [SHARES_KEY, identityId, 'mine'],
    queryFn: preferencesService.myShares,
    enabled: !!identityId,
  });
  const stop = useMutation({
    mutationFn: (businessId: string) => preferencesService.revoke(businessId),
    onSuccess: () => qc.invalidateQueries({ queryKey: [SHARES_KEY] }),
    onError: (e) => showAlert(t('common.notice'), getApiErrorMessage(e, t('bstories.genericError'))),
  });
  const askToStop = (s: MyShare) =>
    showAlert(PREFS_TEXT.stopButton, PREFS_TEXT.stopConfirm(s.business.name), [
      { text: t('bstories.scheduling.keep'), style: 'cancel' },
      { text: PREFS_TEXT.stopButton, style: 'destructive', onPress: () => stop.mutate(s.business.id) },
    ]);

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-row items-center justify-between border-b border-gray-50 px-5 py-4">
        <TouchableOpacity onPress={() => router.back()} className="w-8" accessibilityLabel={t('common.back')}>
          <Feather name={BACK_CHEVRON} size={24} color="#111111" />
        </TouchableOpacity>
        <Text className="font-cairo-semibold text-lg leading-[24px] text-[#111111]">
          {PREFS_TEXT.settingsRow}
        </Text>
        <View className="w-8" />
      </View>

      {isLoading ? (
        <View className="px-5 pt-5">
          {[1, 2].map((key) => (
            <ListRowSkeleton key={key} showTrailing />
          ))}
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(s) => s.business.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 12, flexGrow: 1 }}
          ListHeaderComponent={
            data.length ? (
              <Text
                style={TEXT_DIR}
                className="pb-2 font-cairo text-[13px] text-[#6B6A6A]"
              >
                {PREFS_TEXT.settingsIntro}
              </Text>
            ) : null
          }
          ListEmptyComponent={
            <View testID="preference-shares-empty" className="flex-1 items-center justify-center px-8">
              <Text className="text-center font-cairo-semibold text-[15px] text-[#111111]">
                {PREFS_TEXT.settingsEmpty}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View
              testID={`preference-share-${item.business.id}`}
              className="flex-row items-center gap-3 border-b border-gray-50 py-3"
            >
              <View className="size-11 overflow-hidden rounded-full">
                <Avatar uri={item.business.avatarUrl} name={item.business.name} />
              </View>
              <Text
                numberOfLines={1}
                className="flex-1 font-cairo-semibold text-[14px] text-[#111111]"
                style={TEXT_DIR}
              >
                {item.business.name}
              </Text>
              <TouchableOpacity
                testID={`preference-share-stop-${item.business.id}`}
                onPress={() => askToStop(item)}
                disabled={stop.isPending}
                className="h-8 items-center justify-center rounded-full border border-[#D12121] px-3"
              >
                <Text
                  style={TEXT_DIR}
                  className="font-cairo-semibold text-[13px] text-[#D12121]"
                >
                  {PREFS_TEXT.stopButton}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}
