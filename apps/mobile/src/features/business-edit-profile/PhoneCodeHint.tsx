import { Image } from 'expo-image';
import { useEffect, useRef } from 'react';
import { Animated, Easing, Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { EDIT_ICONS } from './icons';

export type PhoneCodeState = 'idle' | 'ready' | 'sending' | 'verified';

/**
 * Under رقم الهاتف (Figma 10629:85575, 10629:85611): «ارسال رمز التحقق»,
 * grey until there's a new number to prove, then navy; «جاري ارسال رمز
 * التحقق...» with a turning spinner while the code goes out; nothing once
 * the number is proven.
 */
export default function PhoneCodeHint({
  state,
  onSend,
}: {
  state: PhoneCodeState;
  onSend: () => void;
}) {
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (state !== 'sending') return;
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
      spin.setValue(0);
    };
  }, [state, spin]);

  if (state === 'verified') return null;

  if (state === 'sending') {
    return (
      <View
        testID="phone-code-sending"
        className="mt-[5px] flex-row items-center gap-1 py-1.5"
      >
        <Animated.View
          style={{
            transform: [
              {
                rotate: spin.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', '360deg'],
                }),
              },
            ],
          }}
        >
          <Image source={EDIT_ICONS.loading} style={{ width: 16, height: 16 }} />
        </Animated.View>
        <Text
          className="flex-1 font-cairo-bold text-[13px] leading-[15.6px] text-[#15304D]"
          style={TEXT_DIR}
        >
          {t('officeApp.profile.sendingCode')}
        </Text>
      </View>
    );
  }

  const ready = state === 'ready';
  return (
    <TouchableOpacity
      testID="phone-code-send"
      accessibilityRole="button"
      accessibilityState={{ disabled: !ready }}
      disabled={!ready}
      activeOpacity={0.7}
      onPress={onSend}
      className="mt-[5px] py-1.5"
    >
      <Text
        className={`font-cairo-bold text-[13px] leading-[15.6px] ${
          ready ? 'text-[#15304D]' : 'text-[#A0A0A0]'
        }`}
        style={TEXT_DIR}
      >
        {t('officeApp.profile.sendCode')}
      </Text>
    </TouchableOpacity>
  );
}
