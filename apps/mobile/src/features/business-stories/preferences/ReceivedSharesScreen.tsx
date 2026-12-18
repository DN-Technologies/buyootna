import { useRouter } from 'expo-router';
import { ActivityIndicator, RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ClientsHeader from '@/features/company-clients/components/ClientsHeader';
import Avatar from '@/shared/components/ui/Avatar';

import { SharedBadge } from './SharedAlertCard';
import { PREFS_TEXT } from './strings';
import { useReceivedShares } from './usePreferences';

/** Business Stories D1 «شاركوا تفضيلاتهم»: customers sharing with it now. */
export default function ReceivedSharesScreen() {
  const router = useRouter();
  const { data, isLoading, isRefetching, refetch } = useReceivedShares();

  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top', 'left', 'right']}>
      <ClientsHeader title={PREFS_TEXT.receivedTitle} onBack={() => router.back()} />
      {isLoading ? (
        <ActivityIndicator className="mt-10" color="#15304D" />
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, gap: 10 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
        >
          {!data?.length ? (
            <Text
              style={{ writingDirection: 'rtl' }}
              className="mt-6 text-center font-cairo text-[14px] text-[#6B6A6A]"
            >
              {PREFS_TEXT.receivedEmpty}
            </Text>
          ) : (
            data.map((s) => (
              <TouchableOpacity
                key={s.customer.id}
                testID={`received-share-${s.customer.id}`}
                activeOpacity={0.8}
                onPress={() => router.push(`/shared-preferences/${s.customer.id}` as never)}
                className="flex-row items-center gap-3 rounded-md border-[0.5px] border-[#ECECEC] bg-white p-3"
              >
                <View className="h-11 w-11 overflow-hidden rounded-full">
                  <Avatar uri={s.customer.avatarUrl} name={s.customer.name} />
                </View>
                <View className="flex-1 gap-1">
                  <Text
                    style={{ writingDirection: 'rtl' }}
                    className="font-cairo-bold text-[15px] text-[#111111]"
                    numberOfLines={1}
                  >
                    {s.customer.name}
                  </Text>
                  <Text
                    style={{ writingDirection: 'rtl' }}
                    className="font-cairo text-[13px] text-[#6B6A6A]"
                  >
                    {PREFS_TEXT.searchesCount(s.alertsCount)}
                  </Text>
                </View>
                {s.clientId && <SharedBadge label={PREFS_TEXT.inBook} />}
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
