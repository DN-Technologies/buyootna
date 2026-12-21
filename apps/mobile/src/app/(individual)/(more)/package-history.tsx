import { Feather } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PackageHistoryRow } from '@/features/individual/components/more/account-balance';
import apiClient from '@/shared/api/api';
import type { PackageHistoryItem } from '@/shared/api/plans.service';
import ListRowSkeleton from '@/shared/components/skeletons/ListRowSkeleton';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { BACK_CHEVRON } from '@/shared/utils/rtlText';

export default function PackageHistoryScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const [filterActive, setFilterActive] = useState<boolean | null>(null);

  const {
    data: history = [],
    isLoading,
    isRefetching: refreshing,
    refetch: onRefresh,
  } = useQuery({
    queryKey: ['packageHistory'],
    queryFn: async () => {
      const res = await apiClient.get<PackageHistoryItem[]>('/plans/history');
      return res.data ?? [];
    },
    enabled: !!user?.id,
  });

  const filteredHistory = history.filter((item) => {
    if (filterActive === true) return item.status === 'ACTIVE';
    if (filterActive === false) return item.status === 'EXPIRED';
    return true;
  });

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
      {/* 1. Header */}
      <View className="flex-row items-center justify-between border-b border-gray-50 px-5 py-4">
        <TouchableOpacity
          onPress={() => router.back()}
          className="h-8 w-8 items-center justify-center"
        >
          <Feather name={BACK_CHEVRON} size={24} color="#111111" />
        </TouchableOpacity>
        <Text className="font-cairo-semibold text-lg text-[#111111]">
          {t('more.balance.adHistory')}
        </Text>
        <View className="w-8" />
      </View>

      {/* 2. Filter & Sort Bar */}
      <View className="flex-row items-center justify-between border-b border-gray-50 px-5 py-3">
        {/* Sort Button */}
        <TouchableOpacity
          activeOpacity={0.7}
          className="flex-row items-center gap-1.5"
        >
          <Feather name="sliders" size={16} color="#6B6A6A" />
          <Text className="font-cairo-medium text-sm text-[#6B6A6A]">
            {t('common.sortBy')}
          </Text>
        </TouchableOpacity>

        {/* Filter Button */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => {
            if (filterActive === null) setFilterActive(true);
            else if (filterActive === true) setFilterActive(false);
            else setFilterActive(null);
          }}
          className="flex-row items-center gap-1.5"
        >
          <Text className="font-cairo-medium text-sm text-[#6B6A6A]">
            {t('common.filter')}
          </Text>
          <Feather name="filter" size={16} color="#6B6A6A" />
        </TouchableOpacity>
      </View>

      {/* 3. History Items List */}
      {isLoading ? (
        <View className="p-5">
          {[1, 2, 3, 4].map((key) => (
            <ListRowSkeleton key={key} showIcon={false} showTrailing />
          ))}
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          // The rows are white cards (Figma 10634:93427): on «رصيد الحساب»'s grey
          style={{ backgroundColor: '#F8F8F8' }}
          contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 12 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#15304D']}
            />
          }
        >
          {filteredHistory.length === 0 ? (
            <View className="items-center justify-center py-20">
              <Feather name="package" size={48} color="#94A3B8" />
              <Text className="mt-3 font-cairo-semibold text-base text-[#6B6A6A]">
                {t('more.balance.adHistoryEmpty')}
              </Text>
            </View>
          ) : (
            filteredHistory.map((item) => (
              <PackageHistoryRow key={item.id} item={item} />
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
