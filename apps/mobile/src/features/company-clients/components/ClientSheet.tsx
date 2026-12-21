import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Image } from 'expo-image';
import { forwardRef, type ReactNode, useCallback } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import SheetBackdrop from '@/features/service-invoices/components/SheetBackdrop';
import SafeBottomSheetView from '@/shared/components/ui/SafeBottomSheetView';
import { TEXT_DIR } from '@/shared/utils/rtlText';

interface ClientSheetProps {
  title?: string;
  testID: string;
  children: ReactNode;
  onDismiss?: () => void;
  // 'push': opens over another sheet, which stays (and keeps its state)
  stackBehavior?: 'switch' | 'push' | 'replace';
}

/**
 * The sheets of «قائمة العملاء» (Figma «buttom sheet»): a gold grabber, the
 * title on the right and ✕ on the left, sized to their content and lifted
 * with the keyboard.
 */
const ClientSheet = forwardRef<BottomSheetModal, ClientSheetProps>(
  ({ title, testID, children, onDismiss, stackBehavior }, ref) => {
    const dismiss = useCallback(() => {
      if (ref && 'current' in ref) ref.current?.dismiss();
    }, [ref]);

    return (
      <BottomSheetModal
        ref={ref}
        index={0}
        onDismiss={onDismiss}
        stackBehavior={stackBehavior}
        backdropComponent={SheetBackdrop}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
        android_keyboardInputMode="adjustResize"
        handleIndicatorStyle={{
          backgroundColor: '#FAF2DB',
          width: 45,
          height: 5,
        }}
        backgroundStyle={{ backgroundColor: '#FFFFFF', borderRadius: 24 }}
      >
        <SafeBottomSheetView testID={testID} className="px-4 pb-4">
          {title !== undefined && (
            <View className="flex-row items-center justify-between py-1.5">
              <Text
                style={TEXT_DIR} className="flex-1 font-cairo-semibold text-[18px] leading-[24px] text-[#111111]">
                {title}
              </Text>
              <TouchableOpacity
                testID={`${testID}-close`}
                activeOpacity={0.7}
                onPress={dismiss}
                className="h-8 w-8 items-center justify-center"
              >
                <Image
                  source={require('@/assets/icons/clients/close.svg')}
                  style={{ width: 20, height: 20 }}
                />
              </TouchableOpacity>
            </View>
          )}
          {children}
        </SafeBottomSheetView>
      </BottomSheetModal>
    );
  },
);

ClientSheet.displayName = 'ClientSheet';

export default ClientSheet;

/** The sheets' full-width navy button (grey while it can't be used). */
export function SheetButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  testID,
  variant = 'primary',
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  testID: string;
  variant?: 'primary' | 'danger';
}) {
  const off = disabled || loading;
  const box =
    variant === 'danger'
      ? 'border border-[#D12121] bg-white'
      : off
        ? 'bg-[#A6A6A6]'
        : 'bg-[#15304D]';
  return (
    <TouchableOpacity
      testID={testID}
      activeOpacity={0.85}
      disabled={off}
      onPress={onPress}
      accessibilityState={{ disabled: off }}
      className={`h-12 flex-1 items-center justify-center rounded-3xl px-5 ${box}`}
    >
      <Text
        className="font-cairo-semibold text-[14px]"
        style={{ ...TEXT_DIR, color: variant === 'danger' ? '#D12121' : '#FFFFFF' }}
      >
        {loading ? '...' : label}
      </Text>
    </TouchableOpacity>
  );
}
