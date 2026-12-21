import { BottomSheetModal } from '@gorhom/bottom-sheet';
import type { ReactNode } from 'react';
import { forwardRef, useImperativeHandle, useRef } from 'react';
import { Text, View } from 'react-native';

import SafeBottomSheetView from '@/shared/components/ui/SafeBottomSheetView';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { activityText } from './activities';
import { formatSubmittedAt } from './format';
import {
  CategoryIcon,
  ClockBadgeIcon,
  ClockSmallIcon,
  CollectionsIcon,
} from './icons';
import type { VerificationRequest } from './verification.service';
import {
  LicenseFileRow,
  renderSheetBackdrop,
  SHEET_BACKGROUND,
  SHEET_HANDLE,
  SheetHeader,
} from './VerificationParts';

// The icons in the yellow dots (Figma 10541:181229): 16.33 in 28
const DOT_ICON = 16.333;

/** A labelled value with its icon in a yellow dot on the right. */
function Detail({
  icon,
  label,
  children,
  grow = true,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
  grow?: boolean;
}) {
  return (
    <View
      className={`flex-row items-start gap-2 ${grow ? 'flex-1' : 'w-full'}`}
    >
      <View className="h-7 w-7 items-center justify-center rounded-full bg-[#FBEFCD]">
        {icon}
      </View>
      <View className="flex-1 items-start gap-1.5">
        <Text
          className="font-cairo-semibold text-[13px] text-[#6B6A6A]"
          style={{ lineHeight: 16, ...TEXT_DIR }}
        >
          {label}
        </Text>
        {children}
      </View>
    </View>
  );
}

function Value({ children }: { children: ReactNode }) {
  return (
    <Text
      className="font-cairo-semibold text-[15px] text-[#111111]"
      style={{ lineHeight: 18, ...TEXT_DIR }}
    >
      {children}
    </Text>
  );
}

interface Props {
  request: VerificationRequest | null;
}

/** «تفاصيل طلب التوثيق» while it's under review (Figma 10541:181199). */
const VerificationDetailsSheet = forwardRef<BottomSheetModal, Props>(
  ({ request }, ref) => {
    const sheetRef = useRef<BottomSheetModal>(null);
    useImperativeHandle(ref, () => sheetRef.current as BottomSheetModal);

    return (
      <BottomSheetModal
        ref={sheetRef}
        enableDynamicSizing
        backdropComponent={renderSheetBackdrop}
        handleIndicatorStyle={SHEET_HANDLE}
        backgroundStyle={SHEET_BACKGROUND}
      >
        <SafeBottomSheetView className="gap-4 px-4 pb-4">
          <SheetHeader
            title={t('companyApp.verify.detailsTitle')}
            onClose={() => sheetRef.current?.dismiss()}
          />

          {request ? (
            <View className="w-full gap-8">
              <View className="w-full items-center gap-3">
                <ClockBadgeIcon />
                <Text
                  testID="verification-details-notice"
                  className="w-full text-center font-cairo-semibold text-[14px] text-[#1849A9]"
                  // No letter spacing: it breaks Arabic letters apart on iOS
                  style={{ lineHeight: 22, ...TEXT_DIR }}
                >
                  {t('companyApp.verify.received')}
                </Text>
              </View>

              <View className="w-full gap-3">
                <View className="w-full flex-row items-center gap-3">
                  <Text
                    className="flex-1 font-cairo-bold text-[15px] text-[#111111]"
                    style={{ lineHeight: 18, ...TEXT_DIR }}
                  >
                    {t('companyApp.verify.licenseDetails')}
                  </Text>
                  <Text
                    className="font-cairo-medium text-[14px] text-[#6B6A6A]"
                    style={{ lineHeight: 21 }}
                  >
                    {formatSubmittedAt(request.submittedAt)}
                  </Text>
                </View>

                <View className="w-full gap-6 rounded-[8px] border-[0.5px] border-[#ECECEC] bg-[#F8F8F8] p-3.5">
                  <View className="w-full flex-row items-center gap-6">
                    <Detail
                      icon={
                        <Text className="font-cairo-bold text-[10.5px] text-[#15304D]">
                          #01
                        </Text>
                      }
                      label={t('auth.business.licenseNumber')}
                    >
                      <Value>{request.licenseNumber}</Value>
                    </Detail>
                    <Detail
                      icon={<ClockSmallIcon width={DOT_ICON} height={DOT_ICON} />}
                      label={t('officeApp.profile.expiry')}
                    >
                      <Value>{request.licenseExpiry || '—'}</Value>
                    </Detail>
                  </View>

                  <Detail
                    grow={false}
                    // The drawing is the middle two thirds of its frame
                    icon={
                      <CategoryIcon
                        width={DOT_ICON * 0.667}
                        height={DOT_ICON * 0.667}
                      />
                    }
                    label={t('officeApp.profile.activity')}
                  >
                    <Value>{activityText(request.licenseActivity) || '—'}</Value>
                  </Detail>

                  <Detail
                    grow={false}
                    icon={<CollectionsIcon width={DOT_ICON} height={DOT_ICON} />}
                    label={t('companyApp.photos')}
                  >
                    <LicenseFileRow
                      url={request.licenseFileUrl}
                      name={request.licenseFileName}
                      size={request.licenseFileSize}
                      mimeType={request.licenseFileType}
                      date={request.submittedAt}
                      received
                    />
                  </Detail>
                </View>
              </View>
            </View>
          ) : null}
        </SafeBottomSheetView>
      </BottomSheetModal>
    );
  },
);

VerificationDetailsSheet.displayName = 'VerificationDetailsSheet';

export default VerificationDetailsSheet;
