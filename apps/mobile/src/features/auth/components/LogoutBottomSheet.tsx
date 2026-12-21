import { Feather } from '@expo/vector-icons';
import {
  BottomSheetBackdrop,
  BottomSheetModal,
} from '@gorhom/bottom-sheet';
import { forwardRef, useCallback, useImperativeHandle, useMemo, useRef } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import SafeBottomSheetView from '@/shared/components/ui/SafeBottomSheetView';
import { t } from '@/shared/i18n';
import { MIRROR_IN_RTL } from '@/shared/utils/rtlText';

interface LogoutBottomSheetProps {
  onLogout: () => void;
  onCancel?: () => void;
}

const LogoutBottomSheet = forwardRef<BottomSheetModal, LogoutBottomSheetProps>(
  ({ onLogout, onCancel }, ref) => {
    const snapPoints = useMemo(() => ['42%'], []);
    const sheetRef = useRef<BottomSheetModal>(null);
    // QA: «تسجيل الخروج» tapped right after «تراجع» did nothing — the sheet
    // was still sliding away, and opening a closing sheet is ignored. A tap
    // in that moment is kept and the sheet opens once it has closed.
    const closing = useRef(false);
    const reopen = useRef(false);
    useImperativeHandle(
      ref,
      () =>
        ({
          close: () => sheetRef.current?.close(),
          forceClose: () => sheetRef.current?.forceClose(),
          snapToIndex: (i: number) => sheetRef.current?.snapToIndex(i),
          snapToPosition: (p: number | string) => sheetRef.current?.snapToPosition(p),
          expand: () => sheetRef.current?.expand(),
          collapse: () => sheetRef.current?.collapse(),
          present: () => {
            if (closing.current) reopen.current = true;
            else sheetRef.current?.present();
          },
          dismiss: () => {
            reopen.current = false;
            closing.current = true;
            sheetRef.current?.dismiss();
          },
        }) as BottomSheetModal,
      [],
    );
    const onDismiss = useCallback(() => {
      closing.current = false;
      if (reopen.current) {
        reopen.current = false;
        sheetRef.current?.present();
      }
    }, []);

    const renderBackdrop = useCallback(
      (props: any) => (
        <BottomSheetBackdrop
          {...props}
          disappearsOnIndex={-1}
          appearsOnIndex={0}
          opacity={0.5}
        />
      ),
      [],
    );

    return (
      <BottomSheetModal
        ref={sheetRef}
        // Closing by a drag or the backdrop counts too
        onAnimate={(_from, to) => {
          if (to === -1) closing.current = true;
        }}
        onDismiss={onDismiss}
        index={0}
        snapPoints={snapPoints}
        backdropComponent={renderBackdrop}
        handleIndicatorStyle={{ backgroundColor: '#CBD5E1', width: 40 }}
        backgroundStyle={{ backgroundColor: '#FFFFFF', borderRadius: 28 }}
      >
        <SafeBottomSheetView className="flex-1 items-center px-6 pb-8 pt-4">
          {/* Circular Icon Container */}
          <View className="mb-5 h-16 w-16 items-center justify-center rounded-full bg-[#F5F7FA]">
            <Feather
              name="log-out"
              size={24}
              color="#15304D"
              style={MIRROR_IN_RTL}
            />
          </View>

          {/* Title */}
          <Text className="font-cairo-bold text-lg text-[#111111] text-center mb-2">
            {t('auth.logout.title')}
          </Text>

          {/* Description */}
          <Text className="font-cairo-semibold text-[13px] leading-[20px] text-[#6B6A6A] text-center mb-6">
            {t('auth.logout.body')}
          </Text>

          {/* Action Buttons Column */}
          <View className="w-full gap-3">
            {/* Logout Confirm */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onLogout}
              className="h-12 w-full items-center justify-center rounded-full bg-[#9C1E28]"
            >
              <Text className="font-cairo-bold text-[15px] text-white">
                {t('auth.logout.confirm')}
              </Text>
            </TouchableOpacity>

            {/* Cancel / Decline */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onCancel}
              className="h-12 w-full items-center justify-center rounded-full border border-gray-200 bg-white"
            >
              <Text className="font-cairo-bold text-[15px] text-[#111111]">
                {t('auth.logout.undo')}
              </Text>
            </TouchableOpacity>
          </View>
        </SafeBottomSheetView>
      </BottomSheetModal>
    );
  }
);

LogoutBottomSheet.displayName = 'LogoutBottomSheet';
export default LogoutBottomSheet;
