import { Feather } from '@expo/vector-icons';
import { BottomSheetBackdrop, BottomSheetModal } from '@gorhom/bottom-sheet';
import { Image } from 'expo-image';
import { forwardRef, useCallback } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import SafeBottomSheetView from '@/shared/components/ui/SafeBottomSheetView';

interface CompanySuccessSheetProps {
  title: string;
  description: string;
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel: string;
  onSecondary: () => void;
  // A third, outlined action (the invoice's «مشاركة الفاتورة»)
  tertiaryLabel?: string;
  onTertiary?: () => void;
  tertiaryLoading?: boolean;
  // A line under the description (how an invoice went out)
  note?: string | null;
  // Floating 16 pt off the sides and the bottom (the office's «إضافة خدمة»,
  // Figma 11104:54784); the company flows sit on the bottom edge
  detached?: boolean;
  // The handle's colour: black unless a design says otherwise
  handleColor?: string;
}

/**
 * The green-rosette sheet that closes each company "+" flow (Figma
 * 4410:167882 service, 4410:167898 project, 4410:167960 invoice): it sizes
 * itself to its content, with a navy button over a neutral outlined one.
 */
const CompanySuccessSheet = forwardRef<
  BottomSheetModal,
  CompanySuccessSheetProps
>(
  (
    {
      title,
      description,
      primaryLabel,
      onPrimary,
      secondaryLabel,
      onSecondary,
      tertiaryLabel,
      onTertiary,
      tertiaryLoading = false,
      note,
      detached = false,
      handleColor = '#000000',
    },
    ref,
  ) => {
    const insets = useSafeAreaInsets();
    const renderBackdrop = useCallback(
      (props: any) => (
        <BottomSheetBackdrop
          {...props}
          disappearsOnIndex={-1}
          appearsOnIndex={0}
          opacity={detached ? 0.25 : 0.5}
        />
      ),
      [detached],
    );

    return (
      <BottomSheetModal
        ref={ref}
        index={0}
        enableDynamicSizing
        backdropComponent={renderBackdrop}
        {...(detached
          ? {
              detached: true,
              bottomInset: insets.bottom + 16,
              style: { marginHorizontal: 16 },
            }
          : {})}
        handleIndicatorStyle={{
          backgroundColor: handleColor,
          width: 45,
          height: 5,
        }}
        backgroundStyle={{ backgroundColor: '#FFFFFF', borderRadius: 24 }}
      >
        <SafeBottomSheetView accessible={false}>
          {/* The floating one follows its own frame (Figma 10562:81870):
              20 / 12 / 24 apart, 16 at the bottom, the title on 22 */}
          <View
            className={`items-center px-4 pt-3 ${
              detached ? 'gap-6 pb-4' : 'gap-5 pb-6'
            }`}
          >
            <View
              className={`w-full items-center ${detached ? 'gap-5' : 'gap-4'}`}
            >
              <Image
                source={require('@/assets/icons/success-icon.svg')}
                style={{ width: 73.44, height: 75 }}
              />
              <View
                className={`w-full items-center ${detached ? 'gap-3' : 'gap-2'}`}
              >
                <Text
                  className={`text-center font-cairo-semibold text-[20px] text-[#111111] ${
                    detached ? 'leading-[22px]' : 'leading-[30px]'
                  }`}
                >
                  {title}
                </Text>
                {/* No negative letterSpacing: iOS measured the Arabic lines
                    narrower than it drew them and stacked them on top of
                    each other (QA) */}
                <Text
                  className="text-center font-cairo-medium text-[14px] leading-[21px] text-[#6B6A6A]"
                  style={{ writingDirection: 'rtl' }}
                >
                  {description}
                </Text>
                {note ? (
                  <Text
                    testID="company-success-note"
                    className="text-center font-cairo-medium text-[13px] leading-[20px] text-[#B97500]"
                    style={{ writingDirection: 'rtl' }}
                  >
                    {note}
                  </Text>
                ) : null}
              </View>
            </View>

            <View className="w-full gap-2">
              <TouchableOpacity
                testID="company-success-primary"
                activeOpacity={0.85}
                onPress={onPrimary}
                className="h-12 w-full items-center justify-center rounded-[24px] border border-[#15304D] bg-[#15304D]"
              >
                <Text
                  className="font-cairo-semibold text-[14px] leading-[21px] text-white"
                  style={{ letterSpacing: 0.28 }}
                >
                  {primaryLabel}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID="company-success-secondary"
                activeOpacity={0.85}
                onPress={onSecondary}
                className="h-12 w-full items-center justify-center rounded-[24px] border border-[#E2E8F0] bg-white"
              >
                <Text
                  className="font-cairo-semibold text-[14px] leading-[21px] text-[#111111]"
                  style={{ letterSpacing: 0.28 }}
                >
                  {secondaryLabel}
                </Text>
              </TouchableOpacity>
              {tertiaryLabel && onTertiary ? (
                <TouchableOpacity
                  testID="company-success-tertiary"
                  activeOpacity={0.85}
                  disabled={tertiaryLoading}
                  onPress={onTertiary}
                  className="h-12 w-full flex-row items-center justify-center gap-2 rounded-[24px] border border-[#15304D] bg-white"
                >
                  <Feather name="share-2" size={16} color="#15304D" />
                  <Text
                    className="font-cairo-semibold text-[14px] leading-[21px] text-[#15304D]"
                    style={{ letterSpacing: 0.28 }}
                  >
                    {tertiaryLoading ? '...' : tertiaryLabel}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        </SafeBottomSheetView>
      </BottomSheetModal>
    );
  },
);

CompanySuccessSheet.displayName = 'CompanySuccessSheet';

export default CompanySuccessSheet;
