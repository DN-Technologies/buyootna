import { Feather } from '@expo/vector-icons';
import {
  BottomSheetBackdrop,
  BottomSheetFlatList,
  BottomSheetFooter,
  BottomSheetFooterProps,
  BottomSheetModal,
} from '@gorhom/bottom-sheet';
import { forwardRef, useCallback, useMemo } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

export interface CategoryOption {
  id: string;
  label: string;
}

export const COMPANY_CATEGORY_OPTIONS: CategoryOption[] = [
  { id: 'all', label: t('common.all') },
  // i18n-ok: the saved specialty, sent as it is
  { id: 'تشطيب', label: t('sharedUi.specialty.finishing') },
  // i18n-ok: the saved specialty, sent as it is
  { id: 'ادوات صحية', label: t('sharedUi.specialty.plumbing') },
  // i18n-ok: the saved specialty, sent as it is
  { id: 'شبكات نت', label: t('sharedUi.specialty.networks') },
  // i18n-ok: the saved specialty, sent as it is
  { id: 'ديكورات', label: t('sharedUi.specialty.decorations') },
  // i18n-ok: the saved specialty, sent as it is
  { id: 'مقاولين', label: t('sharedUi.specialty.contractors') },
  // i18n-ok: the saved specialty, sent as it is
  { id: 'شركات مباني', label: t('sharedUi.specialty.builders') },
  // i18n-ok: the saved specialty, sent as it is
  { id: 'الأثاث', label: t('sharedUi.specialty.furniture') },
  // i18n-ok: the saved specialty, sent as it is
  { id: 'ملاحات كهربائية', label: t('sharedUi.specialty.electrical') },
  // i18n-ok: the saved specialty, sent as it is
  { id: 'التكييف والشفطات المركزية', label: t('sharedUi.specialty.airCon') },
  // i18n-ok: the saved specialty, sent as it is
  { id: 'تصميم داخلي', label: t('sharedUi.specialty.interiorDesign') },
  // i18n-ok: the saved specialty, sent as it is
  { id: 'معلم سيراميك ومحلات سيراميك', label: t('sharedUi.specialty.ceramics') },
  // i18n-ok: the saved specialty, sent as it is
  { id: 'مكاتب عقارية', label: t('sharedUi.specialty.realEstateOffices') },
  // i18n-ok: the saved specialty, sent as it is
  { id: 'مكاتب هندسية', label: t('sharedUi.specialty.engineeringOffices') },
  // i18n-ok: the saved specialty, sent as it is
  { id: 'حداد', label: t('sharedUi.specialty.blacksmith') },
  // i18n-ok: the saved specialty, sent as it is
  { id: 'اصنصيرات', label: t('sharedUi.specialty.elevators') },
  // i18n-ok: the saved specialty, sent as it is
  { id: 'سخانات', label: t('sharedUi.specialty.heaters') },
  // i18n-ok: the saved specialty, sent as it is
  { id: 'شركات أبواب ومعلم نجارة', label: t('sharedUi.specialty.doors') },
  // i18n-ok: the saved specialty, sent as it is
  { id: 'شركات المنيوم', label: t('sharedUi.specialty.aluminium') },
  // i18n-ok: the saved specialty, sent as it is
  { id: 'شركات الاصباغ', label: t('sharedUi.specialty.paint') },
  // i18n-ok: the saved specialty, sent as it is
  { id: 'المساح والحدائق الخارجية', label: t('sharedUi.specialty.gardens') },
  // i18n-ok: the saved specialty, sent as it is
  { id: 'شركات البلاط', label: t('sharedUi.specialty.tiles') },
];

interface CategoryFilterSheetProps {
  selected: string[];
  onChange: (next: string[]) => void;
}

const CategoryFilterSheet = forwardRef<
  BottomSheetModal,
  CategoryFilterSheetProps
>(({ selected, onChange }, ref) => {
  const insets = useSafeAreaInsets();
  const snapPoints = useMemo(() => ['85%'], []);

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

  const handleClose = useCallback(() => {
    if (ref && 'current' in ref && ref.current) {
      // @ts-ignore
      ref.current.dismiss();
    }
  }, [ref]);

  const handleToggle = (item: CategoryOption) => {
    if (item.id === 'all') {
      onChange(selected.includes('all') ? [] : ['all']);
      return;
    }
    const withoutAll = selected.filter((id) => id !== 'all');
    const exists = withoutAll.includes(item.id);
    const next = exists
      ? withoutAll.filter((id) => id !== item.id)
      : [...withoutAll, item.id];
    onChange(next.length === 0 ? ['all'] : next);
  };

  const renderFooter = useCallback(
    (props: BottomSheetFooterProps) => (
      <BottomSheetFooter {...props} bottomInset={0}>
        <View
          className="w-full border-t border-gray-100 bg-white px-5 pt-3.5 shadow-lg"
          style={{
            paddingBottom: insets.bottom + 16,
            elevation: 10,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -4 },
            shadowOpacity: 0.05,
            shadowRadius: 10,
          }}
        >
          <View className="flex-row items-center justify-between gap-4">
            {/* --- Submit Button (عرض النتائج) - On Right in RTL --- */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleClose}
              className="h-12 flex-1 items-center justify-center rounded-full bg-[#15304D]"
            >
              <Text className="font-cairo-semibold text-sm leading-[22px] text-white">
                {t('discover.filter.showResults')}
              </Text>
            </TouchableOpacity>

            {/* --- Reset Button (إعادة التعيين) - On Left in RTL --- */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => onChange(['all'])}
              className="items-center justify-center px-4 py-3"
            >
              <Text className="font-cairo-semibold text-sm leading-[22px] text-[#15304D]">
                {t('discover.filter.reset')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </BottomSheetFooter>
    ),
    [handleClose, insets.bottom, onChange],
  );

  return (
    <BottomSheetModal
      ref={ref}
      index={0}
      topInset={insets.top}
      snapPoints={snapPoints}
      enableDynamicSizing={false}
      backdropComponent={renderBackdrop}
      enablePanDownToClose
      footerComponent={renderFooter}
      handleIndicatorStyle={{
        backgroundColor: '#D1D5DB',
        width: 40,
        height: 4,
      }}
    >
      <View style={{ flex: 1 }} className="bg-white">
        {/* --- Header --- */}
        <View className="flex-row items-center justify-between px-5 pb-4 pt-3">
          <Text className="font-cairo-semibold text-[18px] text-[#111111]">
            {t('activity.filterTitle')}
          </Text>
          <TouchableOpacity
            onPress={handleClose}
            className="h-8 w-8 items-center justify-center rounded-full"
          >
            <Feather name="x" size={20} color="#111111" />
          </TouchableOpacity>
        </View>

        {/* --- Category List --- */}
        <BottomSheetFlatList
          style={{ flex: 1 }}
          data={COMPANY_CATEGORY_OPTIONS}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: insets.bottom + 116,
            gap: 12,
          }}
          renderItem={({ item }) => {
            const isSelected = selected.includes(item.id);
            const isAll = item.id === 'all';

            return (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => handleToggle(item)}
                className={`h-14 flex-row items-center gap-2.5 rounded-2xl border px-4 ${
                  isSelected ? 'border-[#15304D]' : 'border-gray-200'
                }`}
              >
                {isAll ? (
                  <View
                    className={`h-5 w-5 items-center justify-center rounded-full border-2 ${
                      isSelected ? 'border-[#15304D]' : 'border-gray-300'
                    }`}
                  >
                    {isSelected && (
                      <View className="h-2.5 w-2.5 rounded-full bg-[#15304D]" />
                    )}
                  </View>
                ) : (
                  <View
                    className={`h-5 w-5 items-center justify-center rounded-md border ${
                      isSelected
                        ? 'border-[#15304D] bg-[#15304D]'
                        : 'border-gray-300 bg-white'
                    }`}
                  >
                    {isSelected && (
                      <Feather name="check" size={12} color="#FFFFFF" />
                    )}
                  </View>
                )}
                <Text
                  className="font-cairo-semibold text-sm text-[#111111]"
                  style={TEXT_DIR}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>
    </BottomSheetModal>
  );
});

CategoryFilterSheet.displayName = 'CategoryFilterSheet';

export default CategoryFilterSheet;

