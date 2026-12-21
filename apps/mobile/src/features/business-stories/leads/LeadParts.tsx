import { Text, TouchableOpacity, View } from 'react-native';

import type { Lead, LeadStatus } from '@/shared/api/leads.service';
import Avatar from '@/shared/components/ui/Avatar';
import {
  formatArabicDate,
  formatTimeAgo,
  getArabicCategoryLabel,
  getArabicTypeLabel,
} from '@/shared/utils/helpers/property';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { LEAD_STATUS_LABEL, LEAD_STATUS_TONE, LEADS_TEXT } from './strings';

/** The stage as a small coloured chip. */
export function LeadStatusChip({ status }: { status: LeadStatus }) {
  const tone = LEAD_STATUS_TONE[status];
  return (
    <View
      testID={`lead-status-${status}`}
      className="h-6 items-center justify-center rounded-full px-2.5"
      style={{ backgroundColor: tone.bg }}
    >
      <Text className="font-cairo-semibold text-[12px]" style={{ color: tone.fg }}>
        {LEAD_STATUS_LABEL[status]}
      </Text>
    </View>
  );
}

/** An ad in a line: «شقة للبيع · السالمية», and whether it's gone. */
export function listingSubject(p: {
  type: string;
  category: string;
  location: string;
  active: boolean;
}): string {
  const what = [getArabicCategoryLabel(p.category), getArabicTypeLabel(p.type)]
    .filter(Boolean)
    .join(' ');
  const text = [what, p.location].filter(Boolean).join(' · ');
  return p.active ? text : `${text} · ${LEADS_TEXT.listingGone}`;
}

/** What the lead is about: the listing, a gone listing, or the business. */
export function leadSubject(lead: Lead): string {
  return lead.property ? listingSubject(lead.property) : LEADS_TEXT.aboutBusiness;
}

export function leadOrigin(lead: Lead): string | null {
  const date = formatArabicDate(lead.firstStory?.publishedAt);
  return date ? LEADS_TEXT.fromStory(date) : null;
}

/** One lead in the list: who, its stage, when, what about. */
export function LeadRow({ lead, onPress }: { lead: Lead; onPress: () => void }) {
  const origin = leadOrigin(lead);
  return (
    <TouchableOpacity
      testID={`lead-row-${lead.id}`}
      activeOpacity={0.8}
      onPress={onPress}
      className="flex-row items-center gap-3 rounded-lg border-[0.3px] border-[#ECECEC] bg-white px-3 py-3"
    >
      <View className="h-11 w-11 overflow-hidden rounded-full">
        <Avatar uri={lead.customer.avatarUrl} name={lead.customer.name} />
      </View>
      <View className="flex-1 gap-1">
        <View className="flex-row items-center gap-2">
          <Text
            numberOfLines={1}
            className="flex-1 font-cairo-semibold text-[15px] text-[#111111]"
            style={TEXT_DIR}
          >
            {lead.customer.name}
          </Text>
          <LeadStatusChip status={lead.status} />
        </View>
        <Text
          numberOfLines={1}
          className="font-cairo text-[12px] text-[#6B6A6A]"
          style={TEXT_DIR}
        >
          {[leadSubject(lead), origin, formatTimeAgo(lead.updatedAt)]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      </View>
    </TouchableOpacity>
  );
}
