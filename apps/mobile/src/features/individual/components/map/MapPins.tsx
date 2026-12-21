import { Image } from 'expo-image';
import { type ReactNode,useEffect, useRef } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { POP_IN, POP_SPRING, SELECT_DIP, staggerDelay } from '@/features/individual/components/map/mapMotion';
import { SafeImage } from '@/shared/components/ui/SafeImage';
import { t } from '@/shared/i18n';

// Figma (Map filtter 5210:104348 and the selected states 211:51307,
// 211:50938, 211:50645): a white price pill under a navy stem, «بدل» under
// its arrows, a company's round logo over its rating, and a navy cluster.
export const PIN_GOLD = '#C5A36D';
const NAVY = '#15304D';

const STEM = require('@/assets/icons/map/stem.svg');
const ARROWS = require('@/assets/icons/map/empty-exchange.svg');
const STAR = require('@/assets/icons/map/star.svg');

// Figma Shadow/High: 0 4 6 #21252933 and 0 0 1 #21252952
const PILL_SHADOW = {
  shadowColor: '#212529',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.2,
  shadowRadius: 3,
  elevation: 4,
} as const;

/** «150,000 د.ك» split into the number and its currency. */
export function splitPrice(label?: string): { amount: string; currency: string } {
  const text = (label ?? '').trim();
  // i18n-ok: the API's label carries the Arabic currency
  const currency = 'د.ك';
  return { amount: text.replace(currency, '').trim(), currency: t('more.kwd') };
}

/**
 * Pops a pin in when it first appears (staggered by `index`) and gives it a
 * spring when it becomes the selected one. UI-thread only; Reduce Motion
 * shows it at once.
 */
export function AnimatedPin({
  selected,
  index,
  anchorTop,
  children,
}: {
  selected: boolean;
  index: number;
  // Price pins hang from their stem's top: they scale from there
  anchorTop?: boolean;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const appear = useSharedValue(reduced ? 1 : 0);
  const fade = useSharedValue(reduced ? 1 : 0);
  const pop = useSharedValue(1);
  const wasSelected = useRef(selected);

  useEffect(() => {
    if (reduced) return;
    const delay = staggerDelay(index);
    appear.value = withDelay(delay, withSpring(1, POP_SPRING));
    fade.value = withDelay(delay, withTiming(1, { duration: POP_IN.fadeMs }));
    // Mount only: a pin keeps its place when the list around it changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Only a change to selected pops it, not mounting already selected
    if (selected && !wasSelected.current && !reduced) {
      pop.value = withSequence(
        withTiming(SELECT_DIP.to, { duration: SELECT_DIP.ms }),
        withSpring(1, POP_SPRING),
      );
    }
    wasSelected.current = selected;
  }, [selected, reduced, pop]);

  const style = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [{ scale: (POP_IN.from + (1 - POP_IN.from) * appear.value) * pop.value }],
  }));

  return (
    <Animated.View style={[style, { transformOrigin: anchorTop ? 'top' : 'center' }]}>
      {children}
    </Animated.View>
  );
}

interface PinProps {
  selected: boolean;
  onPress: () => void;
  testID?: string;
}

/** بيع / ايجار: the price pill under its stem. */
export function PricePin({ label, selected, onPress, testID }: PinProps & { label?: string }) {
  const { amount, currency } = splitPrice(label);
  return (
    <TouchableOpacity testID={testID} activeOpacity={0.85} onPress={onPress} className="items-center">
      <Image
        source={STEM}
        style={{ width: 7.875, height: 15.75 }}
        tintColor={selected ? PIN_GOLD : undefined}
      />
      <View
        className="flex-row items-end rounded-[10px]"
        style={[
          PILL_SHADOW,
          {
            direction: 'ltr',
            backgroundColor: selected ? PIN_GOLD : '#FFFFFF',
            paddingHorizontal: selected ? 8 : 6,
            paddingVertical: selected ? 6 : 4,
            gap: 2,
          },
        ]}
      >
        <Text
          className="font-cairo-semibold"
          style={{ fontSize: selected ? 12 : 10, lineHeight: selected ? 18 : 15, color: selected ? '#FFFFFF' : NAVY }}
        >
          {currency}
        </Text>
        <Text
          className="font-cairo-semibold"
          style={{
            fontSize: selected ? 18 : 14,
            lineHeight: selected ? 24 : 19,
            letterSpacing: 0.28,
            color: selected ? '#FFFFFF' : NAVY,
          }}
        >
          {amount}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

/** بدل: the pill reads «بدل» under the swap arrows. */
export function ExchangePin({ selected, onPress, testID }: PinProps) {
  return (
    <TouchableOpacity testID={testID} activeOpacity={0.85} onPress={onPress} className="items-center">
      <Image
        source={ARROWS}
        style={{ width: 12, height: 12, marginBottom: 2 }}
        tintColor={selected ? PIN_GOLD : undefined}
      />
      <View
        className="rounded-[10px]"
        style={[
          PILL_SHADOW,
          {
            backgroundColor: selected ? PIN_GOLD : '#FFFFFF',
            paddingHorizontal: selected ? 12 : 10,
            paddingVertical: selected ? 5 : 3,
          },
        ]}
      >
        <Text
          className="font-cairo-semibold"
          style={{ fontSize: selected ? 16 : 13, lineHeight: selected ? 24 : 20, color: selected ? '#FFFFFF' : '#111111' }}
        >
          {t('activity.alerts.operation.exchange')}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

/** شركات: the round logo (or its name) over a «3.5 ★» tag. */
export function CompanyPin({
  logoUrl,
  name,
  rating,
  selected,
  onPress,
  testID,
}: PinProps & { logoUrl?: string; name?: string; rating?: string }) {
  const size = selected ? 52 : 46;
  return (
    <TouchableOpacity testID={testID} activeOpacity={0.85} onPress={onPress} className="items-center">
      <View
        className="items-center justify-center overflow-hidden rounded-full bg-white"
        style={{ width: size, height: size, borderWidth: 1.5, borderColor: selected ? PIN_GOLD : NAVY }}
      >
        {logoUrl ? (
          <SafeImage source={{ uri: logoUrl }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
        ) : (
          <Text numberOfLines={1} className="px-1 font-cairo-bold text-[12px]" style={{ color: NAVY }}>
            {name ?? ''}
          </Text>
        )}
      </View>
      {rating ? (
        <View
          className="-mt-1.5 flex-row items-center rounded-[8px] bg-white px-1.5"
          style={[PILL_SHADOW, { direction: 'ltr', gap: 2 }]}
        >
          {/* Older API builds sent «4.5 ★»: the star is drawn here */}
          <Text className="font-cairo-semibold text-[12px] leading-[18px] text-[#111111]">{rating.replace('★', '').trim()}</Text>
          <Image source={STAR} style={{ width: 11.5, height: 11 }} />
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

/** A group of pins: «18+» (and «شركة» on the شركات tab) on navy. */
export function ClusterPin({
  count,
  companies,
  onPress,
  testID,
}: {
  count: number;
  companies?: boolean;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <TouchableOpacity
      testID={testID}
      activeOpacity={0.85}
      onPress={onPress}
      className="size-[46px] items-center justify-center rounded-full"
      style={{ backgroundColor: NAVY, borderWidth: 1.2, borderColor: '#FFFFFF' }}
    >
      {/* Cairo's line box sits high: no extra leading, and the font
          padding off, so the number is in the middle of the circle */}
      <Text
        className="text-center font-cairo-semibold text-[12px] text-white"
        style={{ lineHeight: 16, includeFontPadding: false, textAlignVertical: 'center', marginTop: companies ? 0 : 3 }}
      >
        {`${count}+`}
      </Text>
      {companies ? (
        <Text
          className="text-center font-cairo-semibold text-[12px] text-white"
          style={{ lineHeight: 16, includeFontPadding: false }}
        >
          {t('auth.accountType.company')}
        </Text>
      ) : null}
    </TouchableOpacity>
  );
}
