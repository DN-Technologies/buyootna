import { type ReactNode, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { animateNextLayout } from '@/shared/utils/animation/animateNextLayout';
import { LAYOUT_DIR } from '@/shared/utils/rtlText';

import { FLOATING } from './floating';
import SlidingSegment, { SEGMENT_MS } from './SlidingSegment';

// The side that isn't selected: its icon only
const ICON_SIDE = 38;
// A switch narrower than this (a 320pt phone) has no room for the name
// beside its icon: the name alone
const NAME_AND_ICON_FROM = 125;
// From here (a 375pt phone) the name also has room to grow with the system
// font; below, it fits at its own size only
const ROOMY_FROM = 140;

export interface ModeSwitchOption<T extends string> {
  id: T;
  label: string;
  // Drawn in an 18pt slot
  icon: ReactNode;
}

interface ModeSwitchProps<T extends string> {
  // In reading order: the first one is at the start (right in Arabic)
  modes: ModeSwitchOption<T>[];
  value: T;
  onChange: (value: T) => void;
  // Each side is `${testID}-${id}`
  testID: string;
}

/**
 * The home's two-way switch (Figma 9305:76795): the selected side shows its
 * name on cream, the other only its icon. The cream slides over on a spring
 * and the sides trade widths smoothly, iOS-style. «الرئيسية / القصص» on the
 * individual home, «الرئيسية / الاستوديو» on the company and office homes.
 * It fills the width it's given (HomeBar's side) and the name takes what the
 * icons leave, so it never pushes the bar out of balance.
 */
export default function ModeSwitch<T extends string>({
  modes,
  value,
  onChange,
  testID,
}: ModeSwitchProps<T>) {
  // Unknown until it's laid out
  const [width, setWidth] = useState(ROOMY_FROM);
  const narrow = width < NAME_AND_ICON_FROM;
  const byId = new Map(modes.map((m) => [m.id, m]));
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <SlidingSegment
        testID={testID}
        options={modes.map((m) => m.id)}
        value={value}
        // The cream sits centred inside the gold border, with an even 4pt gap
        // all round (as «عقارات / مكاتب عقارية»), not over the border
        className="h-[44px] items-center rounded-full bg-white p-[4px]"
        style={[{ borderWidth: 0.5, borderColor: '#C5A36D', gap: 2 }, FLOATING]}
        thumbStyle={{ backgroundColor: '#FBEFCD', borderRadius: 18 }}
        optionStyle={(active) => (active ? { flex: 1 } : { width: ICON_SIDE })}
        renderOption={(id, active) => {
          const m = byId.get(id)!;
          return (
            <TouchableOpacity
              testID={`${testID.replace(/-switch$/, '')}-${m.id}`}
              accessibilityRole="tab"
              accessibilityLabel={m.label}
              accessibilityState={{ selected: active }}
              activeOpacity={0.7}
              onPress={() => {
                if (active) return;
                // The sides trade widths on a spring as the name moves over
                // in step with the selection's glide
                animateNextLayout(SEGMENT_MS);
                onChange(m.id);
              }}
              hitSlop={{ top: 5, bottom: 5 }}
              className="h-[35px] flex-row items-center justify-center px-[2px]"
              // The app's direction inside (the segment itself is always
              // laid out left to right)
              style={{ gap: 4, direction: LAYOUT_DIR }}
            >
              {!(active && narrow) && (
                <View className="size-[18px] items-center justify-center">
                  {m.icon}
                </View>
              )}
              {active && (
                <Text
                  className="shrink font-cairo text-[14px] leading-[26px] text-[#111111]"
                  numberOfLines={1}
                  // Not adjustsFontSizeToFit: iOS keeps the first, smallest
                  // size even after the name gets more room
                  maxFontSizeMultiplier={width < ROOMY_FROM ? 1.05 : 1.2}
                >
                  {m.label}
                </Text>
              )}
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}
