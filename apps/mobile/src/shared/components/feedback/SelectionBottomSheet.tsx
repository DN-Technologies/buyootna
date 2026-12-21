import { Feather } from '@expo/vector-icons';
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
} from '@gorhom/bottom-sheet';
import React, { forwardRef, useCallback, useMemo } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface SelectionBottomSheetProps {
  title: string;
  options: string[];
  onSelect: (option: string) => void;
  selectedValue?: string;
  // How an option reads, when the stored value is not what is shown (an
  // Arabic value saved as it is, shown in English): placeName, serviceName
  optionLabel?: (option: string) => string;
}

const SelectionBottomSheet = forwardRef<
  BottomSheetModal,
  SelectionBottomSheetProps
>(({ title, options, onSelect, selectedValue, optionLabel }, ref) => {
  const snapPoints = useMemo(() => ['50%', '75%'], []);
  const { bottom } = useSafeAreaInsets();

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

  const handleSelect = (option: string) => {
    onSelect(option);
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
      enablePanDownToClose={true}
      // QA: the last «التخصص» options couldn't be reached. Sized to its
      // content, the sheet laid the whole list out past the screen's edge,
      // and a plain ScrollView had nothing left to scroll. Fixed heights,
      // and the sheet's own scroll list, which ends clear of the home bar.
      enableDynamicSizing={false}
    >
      <View className="px-6 pt-2">
        <View className="mb-6 flex-row items-center justify-between">
          <Text className="font-cairo-semibold text-xl text-[#111111]">
            {title}
          </Text>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              if (ref && 'current' in ref && ref.current) {
                ref.current.dismiss();
              }
            }}
            className="rounded-full bg-gray-100 p-1"
          >
            <Feather name="x" size={20} color="#64748B" />
          </TouchableOpacity>
        </View>
      </View>

      <BottomSheetScrollView
        testID="selection-sheet-list"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: bottom + 32 }}
      >
          {options.map((option, index) => {
            const isSelected = selectedValue === option;
            return (
              <TouchableOpacity
                key={index}
                activeOpacity={0.7}
                onPress={() => handleSelect(option)}
                className={`flex-row items-center justify-between border-b border-gray-100 py-4 ${isSelected ? 'rounded-xl border-transparent bg-blue-50 px-3' : ''}`}
              >
                <Text
                  className={`text-left font-cairo-medium text-base ${isSelected ? 'font-cairo-bold text-[#15304D]' : 'text-[#111111]'}`}
                >
                  {optionLabel ? optionLabel(option) : option}
                </Text>
                {isSelected ? (
                  <Feather name="check-circle" size={20} color="#15304D" />
                ) : (
                  <View className="w-5" />
                )}
              </TouchableOpacity>
            );
          })}
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
});

SelectionBottomSheet.displayName = 'SelectionBottomSheet';

export default SelectionBottomSheet;
