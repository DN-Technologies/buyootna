import { Feather } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';

import type { Campaign, CampaignStatus } from '@/shared/api/campaigns.service';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { closedListingsOf, datesLabel, STATUS_TONE, statusLabel } from './campaign';

/** The status as a small coloured pill («مسودة»). */
export function CampaignStatusPill({ status }: { status: CampaignStatus }) {
  const tone = STATUS_TONE[status];
  return (
    <View
      testID={`campaign-status-${status}`}
      className="h-6 items-center justify-center rounded-full px-2.5"
      style={{ backgroundColor: tone.bg }}
    >
      <Text className="font-cairo-semibold text-[12px]" style={{ color: tone.fg }}>
        {statusLabel(status)}
      </Text>
    </View>
  );
}

/**
 * A campaign in the list: its name and status, its dates, how many stories
 * and listings, and a warning when one of its listings has closed.
 */
export default function CampaignCard({
  campaign,
  onPress,
  compact = false,
}: {
  campaign: Campaign;
  onPress: () => void;
  // The studio's row: a fixed width card
  compact?: boolean;
}) {
  const closed = closedListingsOf(campaign);
  return (
    <TouchableOpacity
      testID={`campaign-${campaign.id}`}
      activeOpacity={0.8}
      onPress={onPress}
      className={`gap-1.5 rounded-md border-[0.5px] border-[#ECECEC] bg-white p-3 ${
        compact ? 'w-[220px]' : ''
      }`}
    >
      <View className="flex-row items-center justify-between gap-2">
        <Text
          style={TEXT_DIR}
          className="flex-1 font-cairo-bold text-[15px] text-[#111111]"
          numberOfLines={1}
        >
          {campaign.name}
        </Text>
        <CampaignStatusPill status={campaign.status} />
      </View>
      <Text style={TEXT_DIR} className="font-cairo text-[13px] text-[#6B6A6A]" numberOfLines={1}>
        {datesLabel(campaign)}
      </Text>
      <Text style={TEXT_DIR} className="font-cairo-semibold text-[13px] text-[#15304D]" numberOfLines={1}>
        {t('storyCampaigns.storyCount', { count: campaign.storyCount })}
        {' · '}
        {t('storyCampaigns.listingCount', { count: campaign.listings.length })}
      </Text>
      {closed > 0 && (
        <View testID={`campaign-closed-${campaign.id}`} className="flex-row items-center gap-1">
          <Feather name="alert-circle" size={13} color="#B45309" />
          <Text style={TEXT_DIR} className="font-cairo text-[12px] text-[#B45309]">
            {t('storyCampaigns.closedListings', { count: closed })}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}
