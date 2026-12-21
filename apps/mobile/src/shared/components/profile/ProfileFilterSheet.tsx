import { BottomSheetModal } from '@gorhom/bottom-sheet';
import React, { forwardRef } from 'react';

import RadioSelectionSheet, {
  RadioOption,
} from '@/shared/components/profile/RadioSelectionSheet';
import { t } from '@/shared/i18n';

// Option Definitions matching Figma Design
export const SORT_OPTIONS: RadioOption[] = [
  { label: t('common.all'), value: 'all' },
  { label: t('profile.newestFirst'), value: 'newest' },
  { label: t('profile.oldestFirst'), value: 'oldest' },
  { label: t('profile.ratingLowToHigh'), value: 'rating_asc' },
  { label: t('profile.ratingHighToLow'), value: 'rating_desc' },
];

export const PROPERTY_FILTER_OPTIONS: RadioOption[] = [
  { label: t('common.all'), value: 'all' },
  { label: t('profile.sale'), value: 'sale' },
  { label: t('profile.rent'), value: 'rent' },
  { label: t('profile.exchange'), value: 'exchange' },
];

interface SortBottomSheetProps {
  selectedValue: string;
  onSelect: (value: string) => void;
  onClose?: () => void;
}

export const SortBottomSheet = forwardRef<
  BottomSheetModal,
  SortBottomSheetProps
>(({ selectedValue, onSelect, onClose }, ref) => {
  return (
    <RadioSelectionSheet
      ref={ref}
      title={t('common.sortBy')}
      options={SORT_OPTIONS}
      selectedValue={selectedValue}
      onSelect={onSelect}
      onClose={onClose}
      snapPoints={['52%']}
    />
  );
});

SortBottomSheet.displayName = 'SortBottomSheet';

interface FilterBottomSheetProps {
  selectedValue: string;
  onSelect: (value: string) => void;
  onClose?: () => void;
}

export const FilterBottomSheet = forwardRef<
  BottomSheetModal,
  FilterBottomSheetProps
>(({ selectedValue, onSelect, onClose }, ref) => {
  return (
    <RadioSelectionSheet
      ref={ref}
      title={t('profile.filterProperties')}
      options={PROPERTY_FILTER_OPTIONS}
      selectedValue={selectedValue}
      onSelect={onSelect}
      onClose={onClose}
      snapPoints={['44%']}
    />
  );
});

FilterBottomSheet.displayName = 'FilterBottomSheet';
