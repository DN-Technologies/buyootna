import { Control, Controller, FieldErrors } from 'react-hook-form';
import { Text, TextInput, View } from 'react-native';

import FieldLabel from '@/shared/components/forms/FieldLabel';
import type { ProfileFormData } from '@/shared/components/forms/types';
import { t } from '@/shared/i18n';
import { NAME_REGEX, NAME_REGEX_MESSAGE } from '@/shared/utils/nameValidation';
import { INPUT_ALIGN, INPUT_ALIGN_CLASS, TEXT_DIR } from '@/shared/utils/rtlText';

export default function NameField({
  control,
  errors,
}: {
  control: Control<ProfileFormData>;
  errors: FieldErrors<ProfileFormData>;
}) {
  return (
    <View>
      <FieldLabel>{t('auth.field.name')}</FieldLabel>
      <Controller
        control={control}
        name="name"
        rules={{
          required: t('auth.validation.nameRequired'),
          maxLength: {
            value: 32,
            message: t('auth.validation.nameMax32'),
          },
          pattern: {
            value: NAME_REGEX,
            message: NAME_REGEX_MESSAGE,
          },
        }}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            className={`border ${errors.name ? 'border-red-500' : 'border-gray-200'} rounded-xl bg-white px-4 py-3.5 ${INPUT_ALIGN_CLASS} font-cairo-medium text-[#111111]`}
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
            placeholder={t('more.profile.namePlaceholder')}
            textAlign={INPUT_ALIGN}
            maxLength={32}
          />
        )}
      />
      {errors.name && (
        <Text
          className="mt-1 font-cairo-medium text-xs text-red-500"
          style={TEXT_DIR}
        >
          {errors.name.message}
        </Text>
      )}
    </View>
  );
}
