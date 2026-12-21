import { Feather } from '@expo/vector-icons';
import {
  BottomSheetBackdrop,
  BottomSheetModal,
} from '@gorhom/bottom-sheet';
import { forwardRef, useCallback, useMemo, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import SafeBottomSheetView from '@/shared/components/ui/SafeBottomSheetView';
import SelectionCard from '@/shared/components/ui/SelectionCard';
import { t } from '@/shared/i18n';
import { AccountType } from '@/types';

interface AccountTypeBottomSheetProps {
  onContinue: (type: AccountType) => void;
  initialType?: AccountType;
}

const AccountTypeBottomSheet = forwardRef<
  BottomSheetModal,
  AccountTypeBottomSheetProps
>(({ onContinue, initialType = null }, ref) => {
  // Defines how high the sheet snaps up. Adjust percentage as needed.
  const snapPoints = useMemo(() => ['65%'], []);
  const [selectedType, setSelectedType] = useState<AccountType>(initialType);

  // Creates the dark overlay behind the bottom sheet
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

  // Dismiss helper
  const handleClose = () => {
    if (ref && 'current' in ref && ref.current) {
      ref.current.dismiss();
    }
  };

  return (
    <BottomSheetModal
      ref={ref}
      index={0}
      snapPoints={snapPoints}
      backdropComponent={renderBackdrop}
      handleIndicatorStyle={{ backgroundColor: '#CBD5E1', width: 40 }}
      backgroundStyle={{ backgroundColor: '#FFFFFF', borderRadius: 24 }}
    >
      <SafeBottomSheetView className="flex-1 px-6 pb-8 pt-2">
        {/* Header Section */}
        <View className="mb-6 flex-row items-start justify-between">
          <Text className="mb-2 mt-3 font-cairo-semibold text-xl text-charcoal">
            {t('auth.accountType.title')}
          </Text>
          {/* Close Button (X) */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleClose}
            className="mr-4 rounded-full bg-gray-100 p-1"
          >
            <Feather name="x" size={20} color="#64748B" />
          </TouchableOpacity>
        </View>

        {/* Selection Cards */}
        <View className="flex-1">
          <SelectionCard
            title={t('auth.accountType.individual')}
            description={t('auth.accountType.individualHint')}
            type="individual"
            isSelected={selectedType === 'individual'}
            onPress={() => {
              setSelectedType('individual');
              onContinue('individual');
              handleClose();
            }}
          />

          <SelectionCard
            title={t('auth.accountType.company')}
            description={t('auth.accountType.companyHint')}
            type="company"
            isSelected={selectedType === 'company'}
            onPress={() => {
              setSelectedType('company');
              onContinue('company');
              handleClose();
            }}
          />

          {/* Offices sign up again (owner), verified like a company */}
          <SelectionCard
            title={t('auth.accountType.office')}
            description={t('auth.accountType.officeHint')}
            type="office"
            isSelected={selectedType === 'office'}
            onPress={() => {
              setSelectedType('office');
              onContinue('office');
              handleClose();
            }}
          />
        </View>
      </SafeBottomSheetView>
    </BottomSheetModal>
  );
});

AccountTypeBottomSheet.displayName = 'AccountTypeBottomSheet';

export default AccountTypeBottomSheet;
