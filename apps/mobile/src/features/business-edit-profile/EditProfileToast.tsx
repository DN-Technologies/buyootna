import { Image } from 'expo-image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Text, View } from 'react-native';

import { TEXT_DIR } from '@/shared/utils/rtlText';

import { EDIT_ICONS } from './icons';

export type ToastKind = 'warning' | 'success';
export interface ToastState {
  kind: ToastKind;
  message: string;
}

/** Shows a toast for a few seconds; a new one replaces the last. */
export function useEditProfileToast(durationMs = 3000) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback(
    (kind: ToastKind, message: string) => {
      if (timer.current) clearTimeout(timer.current);
      setToast({ kind, message });
      timer.current = setTimeout(() => setToast(null), durationMs);
    },
    [durationMs],
  );
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  return { toast, show };
}

/**
 * The page's toasts (Figma 10629:86175, 10629:86179): a white card, grey
 * border for «يرجى التحقق من رقم الهاتف قبل حفظ التغييرات.», green with
 * the check for «تم التحقق من رقم الهاتف بنجاح.».
 */
export default function EditProfileToast({ toast }: { toast: ToastState | null }) {
  const opacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(opacity, {
      toValue: toast ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [toast, opacity]);

  if (!toast) return null;
  const success = toast.kind === 'success';
  return (
    <Animated.View
      pointerEvents="none"
      className="absolute left-4 right-4 z-10"
      style={{ top: 8, opacity }}
    >
      <View
        testID={`edit-profile-toast-${toast.kind}`}
        className={`rounded-[8px] border bg-white px-4 ${
          success ? 'border-[#15A72B] py-2.5' : 'border-[#A6A6A6] py-3.5'
        }`}
        style={{
          shadowColor: '#212529',
          shadowOpacity: 0.08,
          shadowRadius: 1,
          shadowOffset: { width: 0, height: 0 },
          elevation: 2,
        }}
      >
        <View className={`flex-row items-center gap-2 ${success ? 'py-2' : ''}`}>
          {success ? (
            <Image
              source={EDIT_ICONS.toastCheck}
              style={{ width: 23.5015, height: 24 }}
            />
          ) : null}
          <Text
            className="flex-1 font-cairo-semibold text-[14px] leading-[21px] tracking-[0.28px] text-[#111111]"
            style={TEXT_DIR}
          >
            {toast.message}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}
