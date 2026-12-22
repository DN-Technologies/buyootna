import { Text, TextInput, View } from 'react-native';

import { t } from '@/shared/i18n';
import { CONTENT_TEXT, INPUT_ALIGN_CLASS, TEXT_DIR } from '@/shared/utils/rtlText';

import { DESCRIPTION_MAX_LENGTH } from './useAddService';

interface ServiceDescriptionInputProps {
  // The service it describes; left out where the name is already shown
  name?: string;
  accessibilityLabel?: string;
  value: string;
  onChangeText: (value: string) => void;
  testID: string;
}

/** One service's own «الوصف» (إضافة خدمة and تعديل الخدمة). */
export default function ServiceDescriptionInput({
  name,
  accessibilityLabel,
  value,
  onChangeText,
  testID,
}: ServiceDescriptionInputProps) {
  return (
    <View className="gap-1.5">
      {!!name && (
        <Text
          className="font-cairo-medium text-[13px] leading-[22px] text-[#15304D]"
          style={TEXT_DIR}
        >
          {name}
        </Text>
      )}
      <TextInput
        testID={testID}
        accessibilityLabel={accessibilityLabel ?? t('companyApp.descriptionOf', { name })}
        value={value}
        onChangeText={onChangeText}
        placeholder={t('companyApp.describeForClients')}
        placeholderTextColor="#979797"
        multiline
        textAlignVertical="top"
        maxLength={DESCRIPTION_MAX_LENGTH}
        className={`min-h-[64px] w-full rounded-[8px] border border-[#ECECEC] bg-white px-3 pb-3 pt-3 ${INPUT_ALIGN_CLASS} font-cairo text-[14px] text-[#111111]`}
        style={CONTENT_TEXT}
      />
    </View>
  );
}
