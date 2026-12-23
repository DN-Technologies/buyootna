import { useRouter } from 'expo-router';
import { ActivityIndicator, RefreshControl, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import BottomBar from '@/features/company-clients/components/BottomBar';
import ClientsHeader from '@/features/company-clients/components/ClientsHeader';
import { SheetButton } from '@/features/company-clients/components/ClientSheet';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import CampaignCard from './CampaignCard';
import { useCampaigns } from './useCampaigns';

/**
 * Business Stories E1 «الحملات»: the business's campaigns, newest first,
 * each with its status, dates and counts; «حملة جديدة».
 */
export default function CampaignsScreen() {
  const router = useRouter();
  const { data = [], isLoading, isRefetching, refetch } = useCampaigns();

  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top', 'left', 'right']}>
      <ClientsHeader title={t('storyCampaigns.title')} onBack={() => router.back()} />
      {isLoading ? (
        <ActivityIndicator className="mt-10" color="#15304D" />
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, paddingBottom: 130, gap: 10 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
        >
          <Text style={TEXT_DIR} className="font-cairo text-[13px] leading-[20px] text-[#6B6A6A]">
            {t('storyCampaigns.intro')}
          </Text>
          {data.length === 0 ? (
            <Text
              testID="campaigns-empty"
              style={TEXT_DIR}
              className="mt-6 text-center font-cairo-semibold text-[15px] text-[#111111]"
            >
              {t('storyCampaigns.empty')}
            </Text>
          ) : (
            data.map((c) => (
              <CampaignCard
                key={c.id}
                campaign={c}
                onPress={() => router.push(`/campaign/${c.id}` as never)}
              />
            ))
          )}
        </ScrollView>
      )}
      <BottomBar>
        <SheetButton
          testID="campaigns-create"
          label={t('storyCampaigns.create')}
          onPress={() => router.push('/campaign/new' as never)}
        />
      </BottomBar>
    </SafeAreaView>
  );
}
