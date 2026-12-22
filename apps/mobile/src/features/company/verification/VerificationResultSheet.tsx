import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef, useImperativeHandle, useRef } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import SafeBottomSheetView from '@/shared/components/ui/SafeBottomSheetView';
import { SafeLinearGradient } from '@/shared/components/ui/SafeLinearGradient';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';

import { VerifiedSealIcon, ZoomDocumentIcon } from './icons';
import {
  renderSheetBackdrop,
  SHEET_BACKGROUND,
  SHEET_HANDLE,
} from './VerificationParts';

// «تم إرسال طلبك بنجاح» (Figma 10541:180950) and «حسابك موثق بنجاح»
// (Figma 10541:181179)
const content = (variant: 'sent' | 'verified', isOffice: boolean) =>
  variant === 'sent'
    ? {
        title: t('discover.quote.sentTitle'),
        description: isOffice ? t('companyApp.verify.reviewingOffice') : t('companyApp.verify.reviewingCompany'),
        footer: t('companyApp.verify.within24'),
      }
    : {
        title: t('companyApp.verify.doneTitle'),
        description:
          t('companyApp.verify.doneBody'),
        footer: undefined,
      };

interface Props {
  variant: 'sent' | 'verified';
  // After the sheet closes («حسنا» or swiped down)
  onDone?: () => void;
}

const VerificationResultSheet = forwardRef<BottomSheetModal, Props>(
  ({ variant, onDone }, ref) => {
    const sheetRef = useRef<BottomSheetModal>(null);
    useImperativeHandle(ref, () => sheetRef.current as BottomSheetModal);
    const isOffice = useAuthStore((s) => s.activeIdentity?.type === 'OFFICE');
    const text = content(variant, isOffice);
    return (
      <BottomSheetModal
        ref={sheetRef}
        enableDynamicSizing
        backdropComponent={renderSheetBackdrop}
        handleIndicatorStyle={SHEET_HANDLE}
        backgroundStyle={SHEET_BACKGROUND}
        onDismiss={onDone}
      >
        <SafeBottomSheetView className="items-center gap-6 px-4 pb-6 pt-3">
          <View className="w-full items-center gap-5">
            {variant === 'sent' ? (
              <SafeLinearGradient
                // linear-gradient(-45.9deg, #33D679 20%, #AADB53 82%)
                colors={['#33D679', '#AADB53']}
                locations={[0.2, 0.82]}
                start={{ x: 1, y: 1 }}
                end={{ x: 0, y: 0 }}
                style={{
                  width: 75,
                  height: 75,
                  borderRadius: 500,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <View className="h-10 w-10 items-center justify-center">
                  <ZoomDocumentIcon />
                </View>
              </SafeLinearGradient>
            ) : (
              <VerifiedSealIcon />
            )}
            <View className="w-full items-center gap-3">
              {/* Cairo needs ~1.5× its size: at 22px the title's tops were cut (owner) */}
              <Text
                testID="verification-result-title"
                className="w-full text-center font-cairo-semibold text-[20px] leading-[32px] text-[#111111]"
              >
                {text.title}
              </Text>
              <Text className="w-full text-center font-cairo-medium text-[14px] leading-[21px] text-[#6B6A6A]">
                {text.description}
              </Text>
            </View>
          </View>

          <View className="w-full items-center gap-3">
            <TouchableOpacity
              testID="verification-result-done"
              activeOpacity={0.8}
              onPress={() => sheetRef.current?.dismiss()}
              className="h-12 w-full items-center justify-center rounded-[24px] border border-[#15304D] bg-[#15304D]"
            >
              <Text className="font-cairo-semibold text-[14px] leading-[21px] text-white">
                {t('companyApp.okPlain')}
              </Text>
            </TouchableOpacity>
            {text.footer ? (
              <Text className="w-full text-center font-cairo-medium text-[14px] leading-[21px] text-[#A0A0A0]">
                {text.footer}
              </Text>
            ) : null}
          </View>
        </SafeBottomSheetView>
      </BottomSheetModal>
    );
  },
);

VerificationResultSheet.displayName = 'VerificationResultSheet';

export default VerificationResultSheet;
