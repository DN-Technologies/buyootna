import { Feather } from '@expo/vector-icons';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import type { PulseItem } from '@/shared/api/pulse.service';
import { PULSE_TONE_COLORS, type PulseView } from '@/shared/components/pulse/pulseItems';

import { type BusinessType, hubRowView } from './hubItems';
import { HubError, HubLoading, HubSection, NAVY } from './HubSection';
import { HUB_TEXT } from './strings';

interface HubNeedsProps {
  type: BusinessType;
  status: 'loading' | 'error' | 'ready';
  needs: PulseItem[];
  onRetry: () => void;
  onOpen: (view: PulseView) => void;
}

/** «يحتاج ردك»: what waits on the business, each opening its screen. */
export default function HubNeeds({ type, status, needs, onRetry, onOpen }: HubNeedsProps) {
  return (
    <HubSection testID="business-hub-needs" title={HUB_TEXT.needs}>
      {status === 'loading' ? (
        <HubLoading testID="business-hub-needs-loading" />
      ) : status === 'error' ? (
        <HubError testID="business-hub-needs-error" onRetry={onRetry} />
      ) : needs.length === 0 ? (
        <View testID="business-hub-nothing" className="flex-row items-center py-[10px]" style={{ gap: 8 }}>
          <Feather name="check-circle" size={16} color={PULSE_TONE_COLORS.gold} />
          <Text className="text-left font-cairo-semibold text-[14px] leading-[22px] text-[#111111]">
            {HUB_TEXT.nothing}
          </Text>
        </View>
      ) : (
        needs.map((item, i) => {
          const view = hubRowView(item, type);
          const color = PULSE_TONE_COLORS[item.tone];
          return (
            <TouchableOpacity
              key={item.kind}
              testID={`business-hub-row-${item.kind}`}
              accessibilityRole="button"
              accessibilityLabel={`${view.title}، ${view.subtitle}`}
              activeOpacity={0.6}
              className="min-h-[56px] flex-row items-center py-[8px]"
              style={{
                gap: 12,
                borderTopWidth: i === 0 ? 0 : StyleSheet.hairlineWidth,
                borderTopColor: '#ECECEC',
              }}
              onPress={() => onOpen(view)}
            >
              <View
                className="size-[40px] items-center justify-center rounded-[14px]"
                style={{ backgroundColor: `${color}1F` }}
              >
                <Feather name={view.icon} size={18} color={color} />
              </View>
              {/* Starts beside the icon (the forced RTL swaps text-right) */}
              <View className="flex-1 items-start">
                <Text
                  numberOfLines={1}
                  className="font-cairo-semibold text-[14px] leading-[22px] text-[#111111]"
                >
                  {view.title}
                </Text>
                <Text
                  numberOfLines={1}
                  className="font-cairo text-[12px] leading-[18px] text-[#6B6A6A]"
                >
                  {view.subtitle}
                </Text>
              </View>
              <View className="size-[26px] items-center justify-center rounded-full bg-[#F6F7F9]">
                <Feather name="chevron-left" size={15} color={NAVY} />
              </View>
            </TouchableOpacity>
          );
        })
      )}
    </HubSection>
  );
}
