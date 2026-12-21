import { Feather } from '@expo/vector-icons';
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetTextInput,
} from '@gorhom/bottom-sheet';
import React, { forwardRef, useCallback, useMemo, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import SafeBottomSheetView from '@/shared/components/ui/SafeBottomSheetView';
import { t } from '@/shared/i18n';
import { INPUT_DIR, TEXT_DIR } from '@/shared/utils/rtlText';

interface ReportReasonSheetProps {
  onSubmit: (reason: string, description?: string) => void;
  onClose?: () => void;
}

// The reason is sent in Arabic, as the admin reads it; shown in the language
const REPORT_REASONS = [
  { value: 'احتيال أو نصب', label: t('report.fraudOrScam') }, // i18n-ok: sent
  { value: 'معلومات غير صحيحة', label: t('report.incorrectInformation') }, // i18n-ok: sent
  { value: 'سلوك مسيء أو غير لائق', label: t('report.abusiveOrInappropriateBehavior') }, // i18n-ok: sent
  { value: 'انتحال شخصية', label: t('report.impersonation') }, // i18n-ok: sent
  { value: 'أخرى', label: t('report.other') }, // i18n-ok: sent
];

const ReportReasonSheet = forwardRef<BottomSheetModal, ReportReasonSheetProps>(
  ({ onSubmit, onClose }, ref) => {
    const [selectedReason, setSelectedReason] = useState<string | null>(null);
    const [description, setDescription] = useState('');
    const snapPoints = useMemo(() => ['70%'], []);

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

    const handleDismiss = () => {
      // @ts-ignore
      ref.current?.dismiss();
      if (onClose) onClose();
    };

    const handleSubmit = () => {
      if (!selectedReason) return;
      onSubmit(selectedReason, description.trim() || undefined);
      setSelectedReason(null);
      setDescription('');
      handleDismiss();
    };

    const isSubmitActive = !!selectedReason;

    return (
      <BottomSheetModal
        ref={ref}
        index={0}
        snapPoints={snapPoints}
        backdropComponent={renderBackdrop}
        handleIndicatorStyle={{
          backgroundColor: '#111111',
          width: 44,
          height: 4,
          borderRadius: 2,
        }}
        backgroundStyle={{ backgroundColor: '#FFFFFF', borderRadius: 28 }}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
        // No android_keyboardInputMode="adjustResize": with edge-to-edge the
        // window never resizes, and in that mode the sheet doesn't move either,
        // so the keyboard covered it. The default lets the sheet rise itself.
      >
        <SafeBottomSheetView className="flex-1 px-6 pb-8 pt-2">
          {/* Header Row */}
          <View className="mb-3 flex-row items-center justify-between">
            <Text className="font-cairo-bold text-lg text-[#111111]">
              {t('report.report')}
            </Text>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleDismiss}
              className="p-1"
            >
              <Feather name="x" size={20} color="#111111" />
            </TouchableOpacity>
          </View>

          <Text
            testID="report-reason-label"
            className="mb-2 font-cairo-medium text-sm text-[#6B6A6A]"
            // Full-width labels: without it they lined up on the left (QA)
            style={TEXT_DIR}
          >
            {t('report.reasonForReport')}
          </Text>

          {/* Reason Chips */}
          <View className="mb-4 flex-row flex-wrap gap-2">
            {REPORT_REASONS.map(({ value: reason, label }) => {
              const isSelected = selectedReason === reason;
              return (
                <TouchableOpacity
                  key={reason}
                  activeOpacity={0.7}
                  onPress={() => setSelectedReason(reason)}
                  className={`rounded-full border px-4 py-2 ${
                    isSelected
                      ? 'border-[#15304D] bg-[#15304D]'
                      : 'border-[#E2E8F0] bg-white'
                  }`}
                >
                  <Text
                    className={`font-cairo-medium text-sm ${
                      isSelected ? 'text-white' : 'text-[#111111]'
                    }`}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text
            testID="report-details-label"
            className="mb-2 font-cairo-medium text-sm text-[#6B6A6A]"
            // Full-width labels: without it they lined up on the left (QA)
            style={TEXT_DIR}
          >
            {t('report.moreDetailsOptional')}
          </Text>

          {/* Description Input Box */}
          <View className="mt-1 min-h-[120px] flex-1 rounded-2xl border border-[#E2E8F0] bg-white p-4">
            <BottomSheetTextInput
              value={description}
              onChangeText={setDescription}
              placeholder={t('report.tellUsMoreAbout')}
              placeholderTextColor="#A0AEC0"
              multiline
              textAlignVertical="top"
              style={{
                fontFamily: 'Cairo_400Regular',
                fontSize: 14,
                color: '#111111',
                ...INPUT_DIR,
                minHeight: 90,
              }}
            />
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            activeOpacity={isSubmitActive ? 0.8 : 1}
            disabled={!isSubmitActive}
            onPress={handleSubmit}
            className={`mt-6 h-12 w-full items-center justify-center rounded-full ${
              isSubmitActive ? 'bg-[#9C1E28]' : 'bg-[#A0AEC0]'
            }`}
          >
            <Text className="font-cairo-bold text-base text-white">
              {t('report.sendReport')}
            </Text>
          </TouchableOpacity>
        </SafeBottomSheetView>
      </BottomSheetModal>
    );
  },
);

ReportReasonSheet.displayName = 'ReportReasonSheet';

export default ReportReasonSheet;
