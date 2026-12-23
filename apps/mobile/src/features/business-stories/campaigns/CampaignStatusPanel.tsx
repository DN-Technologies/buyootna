import { Feather } from '@expo/vector-icons';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import type { CampaignAction, CampaignDetail } from '@/shared/api/campaigns.service';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { actionConfirm, actionLabel, dayLabel, kuwaitDayOf } from './campaign';
import { CampaignStatusPill } from './CampaignCard';

const BANNER: Partial<Record<CampaignDetail['status'], { text: string; tone: string; bg: string }>> = {
  PAUSED: { text: t('storyCampaigns.pausedBanner'), tone: '#B45309', bg: '#FEF3C7' },
  COMPLETED: { text: t('storyCampaigns.completedBanner'), tone: '#6B6A6A', bg: '#F1F5F9' },
  ARCHIVED: { text: t('storyCampaigns.archivedBanner'), tone: '#6B6A6A', bg: '#F1F5F9' },
};

/**
 * Business Stories E3 on the campaign screen: its status, a banner while
 * it's paused (its stories hidden) or over, when it starts or ends on its
 * own, and the actions its state offers. Pausing, ending and archiving ask
 * first.
 */
export default function CampaignStatusPanel({
  campaign,
  busy,
  onAction,
}: {
  campaign: CampaignDetail;
  busy: boolean;
  onAction: (action: CampaignAction) => void;
}) {
  const banner = BANNER[campaign.status];
  const run = (action: CampaignAction) => {
    const confirm = actionConfirm(action);
    if (!confirm) {
      onAction(action);
      return;
    }
    showAlert(actionLabel(action, campaign), confirm, [
      { text: t('storyCampaigns.keep'), style: 'cancel' },
      {
        text: t('storyCampaigns.actions.confirm'),
        style: action === 'pause' ? 'default' : 'destructive',
        onPress: () => onAction(action),
      },
    ]);
  };
  const auto =
    campaign.status === 'SCHEDULED' && campaign.startsAt
      ? t('storyCampaigns.actions.startsOn', { date: dayLabel(kuwaitDayOf(campaign.startsAt)) })
      : (campaign.status === 'ACTIVE' || campaign.status === 'PAUSED') && campaign.endsAt
        ? t('storyCampaigns.actions.endsOn', { date: dayLabel(kuwaitDayOf(campaign.endsAt)) })
        : null;

  return (
    <View testID="campaign-status-panel" className="gap-2">
      <View className="flex-row items-center gap-2">
        <Text style={TEXT_DIR} className="font-cairo-semibold text-[14px] text-[#111111]">
          {t('storyCampaigns.actions.title')}
        </Text>
        <CampaignStatusPill status={campaign.status} />
        {busy && <ActivityIndicator size="small" color="#15304D" />}
      </View>
      {banner && (
        <View
          testID={`campaign-banner-${campaign.status}`}
          className="flex-row items-center gap-2 rounded-md px-3 py-2"
          style={{ backgroundColor: banner.bg }}
        >
          <Feather name={campaign.status === 'PAUSED' ? 'pause-circle' : 'info'} size={16} color={banner.tone} />
          <Text style={[TEXT_DIR, { color: banner.tone }]} className="flex-1 font-cairo text-[13px] leading-[20px]">
            {banner.text}
          </Text>
        </View>
      )}
      {auto && (
        <Text testID="campaign-auto" style={TEXT_DIR} className="font-cairo text-[12px] text-[#6B6A6A]">
          {auto}
        </Text>
      )}
      {campaign.actions.length > 0 && (
        <View className="flex-row flex-wrap gap-2">
          {campaign.actions.map((action) => (
            <TouchableOpacity
              key={action}
              testID={`campaign-action-${action}`}
              accessibilityRole="button"
              activeOpacity={0.8}
              disabled={busy}
              onPress={() => run(action)}
              className={`h-9 items-center justify-center rounded-full px-4 ${
                action === 'start' || action === 'resume' ? 'bg-[#15304D]' : 'border border-[#15304D] bg-white'
              }`}
            >
              <Text
                className={`font-cairo-semibold text-[13px] ${
                  action === 'start' || action === 'resume' ? 'text-white' : 'text-[#15304D]'
                }`}
              >
                {actionLabel(action, campaign)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}
