import { Feather } from '@expo/vector-icons';
import {
  BottomSheetBackdrop,
  BottomSheetModal,
} from '@gorhom/bottom-sheet';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { forwardRef, useCallback } from 'react';
import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  AddIcon,
  AlarmIcon,
  RequestPriceIcon,
} from '@/assets/icons/add-listing';
import { plansService } from '@/shared/api/plans.service';
import SafeBottomSheetView from '@/shared/components/ui/SafeBottomSheetView';
import { useStartNewAd } from '@/shared/hooks/properties/useStartNewAd';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';

export interface PlusActionsSheetProps {
  onClose?: () => void;
  onQuotaExhausted: () => void;
}

const PlusActionsSheet = forwardRef<BottomSheetModal, PlusActionsSheetProps>(
  ({ onClose, onQuotaExhausted }, ref) => {
    const router = useRouter();
    const token = useAuthStore((state) => state.token);

    // Whether the user can publish, fetched ahead (this sheet is mounted
    // with the tabs), so اضافة اعلان opens the form at once instead of
    // waiting on the network. Publishing checks it again on submit.
    useQuery({
      queryKey: ['publishOptions'],
      queryFn: () => plansService.getPublishOptions(),
      enabled: !!token,
    });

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

    const handleClose = () => {
      // @ts-ignore
      ref.current?.dismiss();
      if (onClose) onClose();
    };

    // Which package first, then the form (see useStartNewAd)
    const newAd = useStartNewAd({
      openForm: () => {
        handleClose();
        router.push('/add-listing');
      },
      onNoPackage: () => {
        handleClose();
        onQuotaExhausted();
      },
      beforeAsking: handleClose,
    });
    const isCheckingQuota = newAd.checking;
    const handleAddAd = () => void newAd.start();

    return (
      <>
      <BottomSheetModal
        ref={ref}
        index={0}
        enableDynamicSizing={true}
        backdropComponent={renderBackdrop}
        enablePanDownToClose={true}
        handleIndicatorStyle={{
          backgroundColor: '#111111',
          width: 40,
          height: 4,
        }}
        backgroundStyle={{ backgroundColor: '#FFFFFF', borderRadius: 24 }}
      >
        <SafeBottomSheetView>
          <View className="bg-white px-5 pt-2 pb-10">
            {/* --- 1. Header --- */}
            <View className="flex-row items-center justify-between pb-6">
              <Text className="font-cairo-bold text-base text-[#111111]">
                {t('sharedUi.listing.chooseAction')}
              </Text>
              <TouchableOpacity onPress={handleClose} className="p-2">
                <Feather name="x" size={20} color="#111111" />
              </TouchableOpacity>
            </View>

            {/* --- 2. Action Buttons --- */}
            <View className="gap-4">
              {/* Action 1: Add Ad (Solid Navy) */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleAddAd}
                disabled={isCheckingQuota}
                className="w-full flex-row items-center gap-3 rounded-md bg-[#15304D] px-5 py-4"
              >
                <View className="h-8 w-8 items-center justify-center rounded-full bg-white">
                  {isCheckingQuota ? (
                    <ActivityIndicator size="small" color="#15304D" />
                  ) : (
                    <AddIcon size={15} color="#15304D" />
                  )}
                </View>
                <Text className="font-cairo-bold text-base leading-[22px] text-white">
                  {t('officeApp.addAd')}
                </Text>
              </TouchableOpacity>

              {/* Action 2: Add Alert (Outlined) */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => {
                  handleClose();
                  router.push('/add-alert');
                }}
                className="w-full flex-row items-center gap-3 rounded-md border border-gray-200 bg-white px-5 py-4"
              >
                <View className="h-8 w-8 items-center justify-center rounded-full bg-[#F1F5F9]">
                  <AlarmIcon size={20} color="#111111" />
                </View>
                <Text className="font-cairo-bold text-base leading-[22px] text-[#111111]">
                  {t('sharedUi.listing.addAlert')}
                </Text>
              </TouchableOpacity>

              {/* Action 3: Request Price (Outlined) */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => {
                  handleClose();
                  router.push('/request-quote');
                }}
                className="w-full flex-row items-center gap-3 rounded-md border border-gray-200 bg-white px-5 py-4"
              >
                <View className="h-8 w-8 items-center justify-center rounded-full bg-[#F1F5F9]">
                  <RequestPriceIcon size={16} color="#111111" />
                </View>
                <Text className="font-cairo-bold text-base leading-[22px] text-[#111111]">
                  {t('activity.favorites.requestQuote')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </SafeBottomSheetView>
      </BottomSheetModal>
      {newAd.sheets}
      </>
    );
  },
);

PlusActionsSheet.displayName = 'PlusActionsSheet';

export default PlusActionsSheet;
