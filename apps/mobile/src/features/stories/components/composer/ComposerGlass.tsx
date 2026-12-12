import { Feather } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { STORY_GLASS } from './storyGlass';

type FeatherName = ComponentProps<typeof Feather>['name'];

/** The gold dot on a glass button whose option is set. */
function SetDot() {
  return (
    <View className="absolute size-[8px] rounded-full bg-[#C5A36D]" style={{ top: 4, right: 4 }} />
  );
}

/**
 * A round glass button of the composer's bottom row (listing, audience,
 * poll, questions); `set` adds the gold dot.
 */
export function GlassButton({
  testID,
  label,
  onPress,
  disabled,
  set,
  children,
  role = 'button',
}: {
  testID: string;
  label: string;
  onPress: () => void;
  disabled: boolean;
  set: boolean;
  children: ReactNode;
  // «الأسئلة» is a switch
  role?: 'button' | 'switch';
}) {
  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={role}
      {...(role === 'switch' ? { accessibilityState: { checked: set } } : {})}
      accessibilityLabel={label}
      className="size-[42px] items-center justify-center rounded-[24px]"
      style={STORY_GLASS}
    >
      {children}
      {set && <SetDot />}
    </TouchableOpacity>
  );
}

/** A glass button's Feather icon, white. */
export function GlassIcon({ name }: { name: FeatherName }) {
  return <Feather name={name} size={19} color="#FFFFFF" />;
}

/**
 * A white chip above the caption naming what's set (private audience,
 * questions, poll, listing). Tapping it opens it again (`onPress`); a ✕
 * (`onRemove`) takes it off.
 */
export function ComposerChip({
  testID,
  icon,
  label,
  onPress,
  disabled,
  trailingX,
  onRemove,
}: {
  testID: string;
  icon: FeatherName;
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  // A ✕ drawn inside the chip (the chip itself removes it)
  trailingX?: boolean;
  // A ✕ of its own (the listing chip)
  onRemove?: { testID: string; label: string; onPress: () => void };
}) {
  const body = (
    <>
      <Feather name={icon} size={14} color="#15304D" />
      <Text numberOfLines={1} className="shrink font-cairo-semibold text-[13px] text-[#15304D]">
        {label}
      </Text>
      {trailingX && <Feather name="x" size={14} color="#15304D" />}
      {onRemove && (
        <TouchableOpacity
          testID={onRemove.testID}
          onPress={onRemove.onPress}
          hitSlop={8}
          accessibilityLabel={onRemove.label}
        >
          <Feather name="x" size={14} color="#15304D" />
        </TouchableOpacity>
      )}
    </>
  );
  const box = 'h-[32px] max-w-full flex-row items-center rounded-full bg-white px-[12px]';
  return (
    <View className="flex-row">
      {onPress ? (
        <TouchableOpacity
          testID={testID}
          onPress={onPress}
          disabled={disabled}
          accessibilityRole="button"
          className={box}
          style={{ gap: 6 }}
        >
          {body}
        </TouchableOpacity>
      ) : (
        <View testID={testID} className={box} style={{ gap: 6 }}>
          {body}
        </View>
      )}
    </View>
  );
}
