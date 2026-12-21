import { BottomSheetBackdrop, BottomSheetModal } from '@gorhom/bottom-sheet';
import { Image } from 'expo-image';
import { forwardRef, type RefObject, useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import SafeBottomSheetView from '@/shared/components/ui/SafeBottomSheetView';
import { t } from '@/shared/i18n';
import { latinDigits } from '@/shared/utils/latinDigits';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { EDIT_ICONS } from './icons';

interface PhoneCodeSheetProps {
  otpInputRef?: RefObject<TextInput | null>;
  otp: string;
  onOtpChange: (digits: string) => void;
  otpError: string;
  // Where the code went, masked
  destination: string;
  secondsLeft: number;
  isReady: boolean;
  limitReachedMessage: string | null;
  onResend: () => void;
  onVerify: () => void;
  isSubmitting: boolean;
}

const mmss = (s: number) =>
  `${Math.floor(s / 60)
    .toString()
    .padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;

/**
 * «تحقق من الرقم» (Figma 10629:85786): the six boxes for the SMS code,
 * «اعادة ارسال الرمز خلال 00:45» then the navy resend, and «التحقق من
 * الرمز». Tall on purpose: the keyboard can't cover the boxes (gorhom's
 * keyboard handling is inert under Fabric, see ChangePasswordOtpSheet).
 */
const PhoneCodeSheet = forwardRef<BottomSheetModal, PhoneCodeSheetProps>(
  (
    {
      otpInputRef,
      otp,
      onOtpChange,
      otpError,
      destination,
      secondsLeft,
      isReady,
      limitReachedMessage,
      onResend,
      onVerify,
      isSubmitting,
    },
    ref,
  ) => {
    const snapPoints = useMemo(() => ['80%'], []);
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
    const close = () => {
      if (ref && 'current' in ref) ref.current?.dismiss();
    };
    const canVerify = otp.length === 6 && !isSubmitting;

    return (
      <BottomSheetModal
        ref={ref}
        index={0}
        snapPoints={snapPoints}
        keyboardBehavior="extend"
        keyboardBlurBehavior="restore"
        enableDynamicSizing={false}
        backdropComponent={renderBackdrop}
        handleIndicatorStyle={{ backgroundColor: '#FAF2DB', width: 45, height: 5 }}
        backgroundStyle={{ backgroundColor: '#FFFFFF', borderRadius: 24 }}
      >
        <SafeBottomSheetView testID="phone-otp-sheet" className="gap-4 px-4 pb-5">
          {/* The title on the right, × on the left */}
          <View className="flex-row items-center justify-between py-1.5">
            <Text
              className="flex-1 font-cairo-semibold text-[18px] leading-[23.4px] text-[#111111]"
              style={TEXT_DIR}
            >
              {t('officeApp.profile.verifyNumber')}
            </Text>
            <TouchableOpacity
              testID="phone-otp-close"
              accessibilityLabel={t('common.close')}
              onPress={close}
              className="h-8 w-8 items-center justify-center rounded-full p-1"
            >
              <Image source={EDIT_ICONS.close} style={{ width: 20, height: 20 }} />
            </TouchableOpacity>
          </View>

          <View className="gap-8">
            <Text className="text-center font-cairo text-[14px] leading-[21px] text-[#6B6A6A]">
              {t('officeApp.profile.codeSentTo', { destination })}
            </Text>

            <View className="gap-6">
              {limitReachedMessage ? (
                <Text className="text-center font-cairo-semibold text-[14px] text-[#9C1E28]">
                  {limitReachedMessage}
                </Text>
              ) : isReady ? (
                <TouchableOpacity
                  testID="phone-otp-resend"
                  activeOpacity={0.7}
                  onPress={onResend}
                >
                  <Text className="text-center font-cairo-semibold text-[14px] text-[#15304D]">
                    {t('officeApp.profile.resendCode')}
                  </Text>
                </TouchableOpacity>
              ) : (
                <View className="flex-row items-center justify-center gap-2">
                  <Text className="font-cairo text-[14px] text-[#A0A0A0]">
                    {t('officeApp.profile.resendCode')}
                  </Text>
                  <Text className="font-cairo-semibold text-[14px] text-[#15304D]">
                    {t('officeApp.profile.within', { time: mmss(secondsLeft) })}
                  </Text>
                </View>
              )}

              {/* Six boxes, the code left to right */}
              <View>
                <TouchableOpacity
                  activeOpacity={1}
                  onPress={() => otpInputRef?.current?.focus()}
                  className="w-full flex-row justify-between"
                  style={{ direction: 'ltr' }}
                >
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <View
                      key={i}
                      className={`h-11 w-11 items-center justify-center rounded-[4px] border bg-white ${
                        otpError
                          ? 'border-[#9C1E28]'
                          : otp.length === i
                            ? 'border-[#15304D]'
                            : 'border-[#ECECEC]'
                      }`}
                    >
                      <Text className="font-cairo-bold text-[18px] text-[#111111]">
                        {otp[i] || ''}
                      </Text>
                    </View>
                  ))}
                </TouchableOpacity>
                <TextInput
                  ref={otpInputRef}
                  testID="phone-otp-input"
                  value={otp}
                  onChangeText={(text) => {
                    const clean = latinDigits(text).replace(/[^0-9]/g, '');
                    if (clean.length <= 6) onOtpChange(clean);
                  }}
                  keyboardType="number-pad"
                  maxLength={6}
                  style={{
                    position: 'absolute',
                    width: '100%',
                    height: '100%',
                    opacity: 0,
                  }}
                  pointerEvents="none"
                />
                {otpError ? (
                  <Text className="mt-3 text-center font-cairo-semibold text-[12px] text-[#9C1E28]">
                    {otpError}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>

          <View className="border-t-[0.5px] border-[#ECECEC] bg-white">
            <TouchableOpacity
              testID="phone-otp-verify"
              accessibilityRole="button"
              accessibilityState={{ disabled: !canVerify }}
              activeOpacity={0.8}
              disabled={!canVerify}
              onPress={onVerify}
              className={`h-12 w-full items-center justify-center rounded-[24px] px-5 ${
                canVerify ? 'bg-[#15304D]' : 'bg-[#A6A6A6]'
              }`}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text className="font-cairo-semibold text-[14px] leading-[21px] tracking-[0.28px] text-white">
                  {t('officeApp.profile.checkCode')}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </SafeBottomSheetView>
      </BottomSheetModal>
    );
  },
);

PhoneCodeSheet.displayName = 'PhoneCodeSheet';

export default PhoneCodeSheet;
