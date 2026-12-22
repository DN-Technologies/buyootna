import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import type { CampaignStory, CampaignStoryStats } from '@/shared/api/campaigns.service';
import { t } from '@/shared/i18n';
import { formatNumber } from '@/shared/utils/formatNumber';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { dayLabel, kuwaitDayOf } from './campaign';
import { useCampaignStats } from './useCampaigns';

const STATE_LABEL: Record<CampaignStoryStats['state'], string> = {
  LIVE: t('storyCampaigns.stats.state.live'),
  ENDED: t('storyCampaigns.stats.state.ended'),
  DELETED: t('storyCampaigns.stats.state.deleted'),
  GONE: t('storyCampaigns.stats.state.gone'),
};

function Tile({ testID, label, value, hint }: { testID: string; label: string; value: string; hint?: string }) {
  return (
    <View testID={testID} className="min-w-[30%] flex-1 gap-0.5 rounded-md border border-[#ECECEC] bg-white px-3 py-2">
      <Text style={TEXT_DIR} className="font-cairo text-[12px] text-[#6B6A6A]" numberOfLines={1}>
        {label}
      </Text>
      <Text style={TEXT_DIR} className="font-cairo-bold text-[18px] text-[#15304D]">
        {value}
      </Text>
      {hint ? (
        <Text style={TEXT_DIR} className="font-cairo text-[10px] leading-[14px] text-[#9A9A9A]">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

function StoryStatsCard({ story, preview }: { story: CampaignStoryStats; preview: string | null }) {
  const numbers: [string, number][] = [
    [t('storyCampaigns.stats.views'), story.views],
    [t('storyCampaigns.stats.interested'), story.interested],
    [t('storyCampaigns.stats.inquiries'), story.inquiries],
    [t('storyCampaigns.stats.viewings'), story.viewings],
    [t('storyCampaigns.stats.votes'), story.votes],
  ];
  return (
    <View testID={`campaign-stats-story-${story.storyId}`} className="flex-row gap-3 rounded-md border border-[#ECECEC] bg-white p-2">
      <View className="h-[72px] w-[48px] items-center justify-center overflow-hidden rounded bg-[#F1F5F9]">
        {preview ? (
          <Image source={{ uri: preview }} style={{ width: 48, height: 72 }} contentFit="cover" />
        ) : (
          <Feather name={story.mediaType === 'VIDEO' ? 'video' : 'image'} size={18} color="#9A9A9A" />
        )}
      </View>
      <View className="flex-1 gap-1">
        <Text style={TEXT_DIR} className="font-cairo-semibold text-[13px] text-[#111111]" numberOfLines={1}>
          {story.caption || (story.mediaType === 'VIDEO' ? t('storyCampaigns.stats.video') : t('storyCampaigns.stats.story'))}
        </Text>
        <Text style={TEXT_DIR} className="font-cairo text-[11px] text-[#6B6A6A]">
          {[story.publishedAt ? dayLabel(kuwaitDayOf(story.publishedAt)) : null, STATE_LABEL[story.state]]
            .filter(Boolean)
            .join(' · ')}
        </Text>
        <View className="flex-row flex-wrap gap-x-3 gap-y-0.5">
          {numbers.map(([label, n]) => (
            <Text key={label} style={TEXT_DIR} className="font-cairo text-[11px] text-[#111111]">
              {label}: <Text className="font-cairo-bold">{formatNumber(n)}</Text>
            </Text>
          ))}
        </View>
      </View>
    </View>
  );
}

/**
 * Business Stories E2, the campaign's «الأداء»: real counts (never
 * «تقديري»): reach, views, engagement, inquiries, viewing requests and
 * leads, then each story's numbers, stacked as cards. Stories whose rows
 * are gone keep their numbers.
 */
export default function CampaignStatsTab({ id, stories }: { id: string; stories: CampaignStory[] }) {
  const stats = useCampaignStats(id, true);
  if (stats.isError) {
    return (
      <View className="items-center gap-3 px-6 pt-10">
        <Text testID="campaign-stats-failed" style={TEXT_DIR} className="text-center font-cairo text-[14px] text-[#6B6A6A]">
          {t('storyCampaigns.stats.failed')}
        </Text>
        <TouchableOpacity testID="campaign-stats-retry" onPress={() => stats.refetch()}>
          <Text className="font-cairo-semibold text-[14px] text-[#15304D]">{t('storyCampaigns.stats.retry')}</Text>
        </TouchableOpacity>
      </View>
    );
  }
  if (!stats.data) return <ActivityIndicator className="mt-10" color="#15304D" />;
  const s = stats.data;
  const previews = new Map(stories.map((story) => [story.id, story.previewUrl]));
  return (
    <View testID="campaign-stats" className="gap-3">
      <View className="flex-row flex-wrap gap-2">
        <Tile testID="campaign-stat-reach" label={t('storyCampaigns.stats.reach')} value={formatNumber(s.reach)} hint={t('storyCampaigns.stats.reachHint')} />
        <Tile testID="campaign-stat-views" label={t('storyCampaigns.stats.views')} value={formatNumber(s.views)} />
        <Tile
          testID="campaign-stat-engagement"
          label={t('storyCampaigns.stats.engagement')}
          value={`${formatNumber(Math.round(s.engagementRate * 100))}%`}
          hint={t('storyCampaigns.stats.engagementHint')}
        />
        <Tile testID="campaign-stat-interested" label={t('storyCampaigns.stats.interested')} value={formatNumber(s.interested)} />
        <Tile testID="campaign-stat-inquiries" label={t('storyCampaigns.stats.inquiries')} value={formatNumber(s.inquiries)} />
        <Tile testID="campaign-stat-viewings" label={t('storyCampaigns.stats.viewings')} value={formatNumber(s.viewings)} />
        <Tile testID="campaign-stat-leads" label={t('storyCampaigns.stats.leads')} value={formatNumber(s.leads)} />
        <Tile testID="campaign-stat-qualified" label={t('storyCampaigns.stats.qualified')} value={formatNumber(s.qualified)} />
        <Tile testID="campaign-stat-converted" label={t('storyCampaigns.stats.converted')} value={formatNumber(s.converted)} />
      </View>
      <Text style={TEXT_DIR} className="font-cairo text-[11px] text-[#9A9A9A]">
        {t('storyCampaigns.stats.note')}
      </Text>
      <Text style={TEXT_DIR} className="font-cairo-semibold text-[14px] text-[#111111]">
        {t('storyCampaigns.stats.stories')}
      </Text>
      {s.stories.length === 0 ? (
        <Text testID="campaign-stats-none" style={TEXT_DIR} className="font-cairo text-[13px] text-[#6B6A6A]">
          {t('storyCampaigns.stats.none')}
        </Text>
      ) : (
        s.stories.map((story) => (
          <StoryStatsCard key={story.storyId} story={story} preview={previews.get(story.storyId) ?? null} />
        ))
      )}
    </View>
  );
}
