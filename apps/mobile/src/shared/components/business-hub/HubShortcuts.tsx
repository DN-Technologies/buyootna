import { Feather } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';

import { HubSection, NAVY } from './HubSection';
import { HUB_TEXT } from './strings';

type FeatherName = React.ComponentProps<typeof Feather>['name'];

export interface HubShortcut {
  key: string;
  label: string;
  icon: FeatherName;
  onPress: () => void;
}

/** «اختصارات»: a few places a business goes often. */
export default function HubShortcuts({ shortcuts }: { shortcuts: HubShortcut[] }) {
  return (
    <HubSection testID="business-hub-shortcuts" title={HUB_TEXT.shortcuts}>
      <View className="flex-row pt-[4px]" style={{ gap: 8 }}>
        {shortcuts.map((s) => (
          <TouchableOpacity
            key={s.key}
            testID={`business-hub-shortcut-${s.key}`}
            accessibilityRole="button"
            accessibilityLabel={s.label}
            activeOpacity={0.7}
            onPress={s.onPress}
            className="min-h-[44px] flex-1 flex-row items-center justify-center rounded-full border border-[#ECECEC] px-[10px]"
            style={{ gap: 6 }}
          >
            <Feather name={s.icon} size={16} color={NAVY} />
            <Text
              numberOfLines={1}
              className="shrink font-cairo-semibold text-[13px] leading-[20px] text-[#15304D]"
            >
              {s.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </HubSection>
  );
}
