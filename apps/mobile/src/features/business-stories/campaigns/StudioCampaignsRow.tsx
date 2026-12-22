import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScrollView, Text, TouchableOpacity } from 'react-native';

import type { Campaign } from '@/shared/api/campaigns.service';
import { t } from '@/shared/i18n';

import CampaignCard from './CampaignCard';

/**
 * The studio's «الحملات» (E1): its campaigns not archived, newest first,
 * then «حملة جديدة». A tap opens the campaign.
 */
export default function StudioCampaignsRow({ campaigns }: { campaigns: Campaign[] }) {
  const router = useRouter();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
    >
      {campaigns.map((c) => (
        <CampaignCard
          key={c.id}
          compact
          campaign={c}
          onPress={() => router.push(`/campaign/${c.id}` as never)}
        />
      ))}
      <TouchableOpacity
        testID="studio-campaign-new"
        accessibilityRole="button"
        activeOpacity={0.8}
        onPress={() => router.push('/campaign/new' as never)}
        className="w-[120px] items-center justify-center gap-1 rounded-md border border-dashed border-[#15304D] bg-white p-3"
      >
        <Feather name="plus" size={20} color="#15304D" />
        <Text className="text-center font-cairo-semibold text-[13px] text-[#15304D]">
          {t('storyCampaigns.create')}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
