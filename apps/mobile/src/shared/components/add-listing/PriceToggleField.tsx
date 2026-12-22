import { useEffect } from 'react';
import { View } from 'react-native';

import FormField, {
  BoxTextInput,
  INPUT_BOX_CLASS,
} from '@/shared/components/add-listing/FormField';
import ToggleField from '@/shared/components/add-listing/ToggleField';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { toWesternDigits } from '@/shared/utils/arabicNumerals';
import { latinDigits } from '@/shared/utils/latinDigits';

/**
 * Whether the active profile must state the price (Ministry of Commerce,
 * Dec 2024): a company's or an office's sale or rent ad. The API refuses
 * one without (PRICE_REQUIRED), so the form offers no switch to hide it.
 */
export function usePriceRequired(): boolean {
  const type = useAuthStore((s) => s.activeIdentity?.type);
  return type === 'OFFICE' || type === 'COMPANY';
}

interface PriceToggleFieldProps {
  label?: string;
  showPrice: boolean;
  onTogglePrice: (val: boolean) => void;
  price: string;
  onChangePrice: (val: string) => void;
  placeholder?: string;
  required?: boolean;
  testID?: string;
  // The price can't be hidden: the field without its switch, always shown
  locked?: boolean;
}

export default function PriceToggleField({
  label = t('bstories.details.topics.price'),
  showPrice,
  onTogglePrice,
  price,
  onChangePrice,
  placeholder = t('officeApp.inKwd'),
  required = false,
  testID,
  locked = false,
}: PriceToggleFieldProps) {
  // An ad saved without its price (before the rule) is edited with it shown
  useEffect(() => {
    if (locked && !showPrice) onTogglePrice(true);
  }, [locked, showPrice, onTogglePrice]);

  const input = (
    <View className={INPUT_BOX_CLASS}>
      <BoxTextInput
        testID={locked ? 'input-price' : undefined}
        placeholder={placeholder}
        keyboardType="numeric"
        value={price}
        onChangeText={(text) => ((text) => onChangePrice(toWesternDigits(text)))(latinDigits(text))}
      />
    </View>
  );

  if (locked) {
    // QA (High): an office switched السعر off on an edit and saving failed
    // with «حدث خطأ أثناء التعديل»
    return (
      <FormField label={label} required>
        {input}
      </FormField>
    );
  }

  return (
    <ToggleField
      label={label}
      value={showPrice}
      onToggle={onTogglePrice}
      required={required}
      testID={testID}
    >
      {input}
    </ToggleField>
  );
}
