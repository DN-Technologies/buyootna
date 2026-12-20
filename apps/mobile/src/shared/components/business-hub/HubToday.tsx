import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import { HubSection, NAVY } from './HubSection';
import { HUB_TEXT } from './strings';
import type { HubNumber } from './types';

function Figure({ number }: { number: HubNumber }) {
  const { key, label, status, value, emptyLabel, retry } = number;
  const failed = status === 'error';
  const shown =
    status === 'ready' && value !== undefined ? value.toLocaleString('en-US') : null;
  const spoken =
    status === 'loading'
      ? `${label}، ${HUB_TEXT.loading}`
      : failed
        ? `${label}، ${HUB_TEXT.numberFailed}`
        : shown !== null
          ? `${label}، ${shown}`
          : (emptyLabel ?? label);

  return (
    <TouchableOpacity
      testID={`business-hub-number-${key}`}
      // Only a failed figure does something: it loads again
      disabled={!failed || !retry}
      onPress={retry}
      accessibilityRole={failed ? 'button' : 'text'}
      accessibilityLabel={spoken}
      accessibilityHint={failed ? HUB_TEXT.retry : undefined}
      className="min-h-[64px] flex-1 items-start justify-center rounded-[12px] bg-[#F6F7F9] px-[12px] py-[8px]"
    >
      {status === 'loading' ? (
        <ActivityIndicator testID={`business-hub-number-${key}-loading`} color={NAVY} />
      ) : (
        <Text
          testID={`business-hub-number-${key}-value`}
          numberOfLines={1}
          className={
            shown !== null
              ? 'font-cairo-bold text-[18px] leading-[28px] text-[#15304D]'
              : 'font-cairo-semibold text-[13px] leading-[28px] text-[#6B6A6A]'
          }
        >
          {shown ?? (failed ? HUB_TEXT.retry : '—')}
        </Text>
      )}
      <Text
        numberOfLines={2}
        className="text-left font-cairo text-[12px] leading-[18px] text-[#6B6A6A]"
      >
        {failed ? HUB_TEXT.numberFailed : shown === null && emptyLabel ? emptyLabel : label}
      </Text>
    </TouchableOpacity>
  );
}

/** «اليوم»: two or three real figures, side by side. */
export default function HubToday({ numbers }: { numbers: HubNumber[] }) {
  return (
    <HubSection testID="business-hub-today" title={HUB_TEXT.today}>
      <View className="flex-row pt-[4px]" style={{ gap: 8 }}>
        {numbers.map((n) => (
          <Figure key={n.key} number={n} />
        ))}
      </View>
    </HubSection>
  );
}
