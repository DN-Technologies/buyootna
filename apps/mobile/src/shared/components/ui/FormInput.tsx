import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Control, Controller, FieldValues, Path } from 'react-hook-form';
import {
  Platform,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from 'react-native';

import { t } from '@/shared/i18n';
import { latinDigits } from '@/shared/utils/latinDigits';
import { CONTENT_TEXT, INPUT_ALIGN, INPUT_ALIGN_CLASS, INPUT_DIR, TEXT_DIR } from '@/shared/utils/rtlText';

// Keyboards for digits-only fields (phone numbers, amounts)
const NUMBER_KEYBOARDS: TextInputProps['keyboardType'][] = [
  'phone-pad',
  'number-pad',
  'numeric',
  'decimal-pad',
];

/**
 * English digits whatever the keyboard typed (owner), then the field's own
 * rule. Passwords are kept exactly as typed: they must match at sign-in.
 */
function cleaner(sanitize: ((text: string) => string) | undefined, isPassword?: boolean) {
  return (text: string) => {
    const latin = isPassword ? text : latinDigits(text);
    return sanitize ? sanitize(latin) : latin;
  };
}

interface FormInputProps<T extends FieldValues> extends TextInputProps {
  control: Control<T>;
  name: Path<T>;
  label: string;
  isPassword?: boolean;
  isRequired?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  // Drops characters the field doesn't take, as they are typed or pasted
  sanitize?: (text: string) => string;
  // 'new': Figma's NewInput (46px box, 8px radius, #ECECEC border, the label
  // and its * as in the company sign-up). Every other form keeps 'default'
  variant?: 'default' | 'new';
  // A label shown in a secondary tone (Figma: «الخدمات» on adding a company)
  labelColor?: string;
  // The placeholder's colour, when the design gives one
  placeholderColor?: string;
  // A read-only field (picked from a sheet) showing its stored value as it
  // reads: an Arabic value saved as it is, shown in English
  displayValue?: (value: string) => string;
}

// Figma NewInput (company sign-up, adding a company)
const NEW = {
  label: '#111111',
  star: '#D12121',
  border: '#ECECEC',
  placeholder: '#979797',
  text: '#111111',
};

export default function FormInput<T extends FieldValues>({
  control,
  name,
  label,
  isPassword = false,
  isRequired = true,
  leftIcon,
  rightIcon,
  sanitize,
  variant = 'default',
  labelColor,
  placeholderColor,
  displayValue,
  ...textInputProps
}: FormInputProps<T>) {
  const [isFocused, setIsFocused] = useState(false);
  const [isSecureText, setIsSecureText] = useState(isPassword);
  const clean = cleaner(sanitize, isPassword);

  if (variant === 'new') {
    return (
      <Controller
        control={control}
        name={name}
        render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => {
          const multiline = !!textInputProps.multiline;
          return (
            <View className="mb-5 w-full">
              <Text
                className="mb-3 font-cairo-medium text-[14px] leading-[21px]"
                style={{ color: labelColor ?? NEW.label, ...TEXT_DIR }}
              >
                {label}
                {isRequired && <Text style={{ color: NEW.star }}>*</Text>}
              </Text>
              <View
                testID={textInputProps.testID ? `${textInputProps.testID}-box` : undefined}
                className={`w-full flex-row rounded-lg border bg-white px-3 ${
                  multiline ? 'h-[86px] items-start py-3' : 'h-[46px] items-center'
                }`}
                style={{
                  borderColor: error ? '#EF4444' : isFocused ? '#15304D' : NEW.border,
                }}
              >
                {leftIcon && <View style={{ marginEnd: 8 }}>{leftIcon}</View>}
                <TextInput
                  {...textInputProps}
                  className={`flex-1 ${INPUT_ALIGN_CLASS} font-cairo text-[14px] ${multiline ? 'h-full' : 'h-full'}`}
                  textAlign={INPUT_ALIGN}
                  textAlignVertical={multiline ? 'top' : 'center'}
                  style={[
                    {
                      color: NEW.text,
                      ...INPUT_DIR,
                      paddingTop: !multiline && Platform.OS === 'ios' ? 2 : 0,
                    },
                    textInputProps.style,
                  ]}
                  onBlur={() => {
                    setIsFocused(false);
                    onBlur();
                  }}
                  onFocus={() => setIsFocused(true)}
                  onChangeText={(text) => onChange(clean(text))}
                  value={displayValue && value ? displayValue(value) : value}
                  secureTextEntry={isSecureText}
                  placeholderTextColor={placeholderColor ?? NEW.placeholder}
                />
                {isPassword && (
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => setIsSecureText(!isSecureText)}
                    accessibilityRole="button"
                    accessibilityLabel={isSecureText ? t('forms.showPassword') : t('forms.hidePassword')}
                    style={{ marginStart: 8 }}
                  >
                    {isSecureText ? (
                      <Image
                        source={require('@/assets/icons/company-signup/eye-off.svg')}
                        style={{ width: 18, height: 18 }}
                      />
                    ) : (
                      <Feather name="eye" size={18} color={NEW.text} />
                    )}
                  </TouchableOpacity>
                )}
                {rightIcon && <View style={{ marginStart: 8 }}>{rightIcon}</View>}
              </View>
              {error && (
                <Text
                  className="mt-1.5 font-cairo-medium text-xs text-red-500"
                  style={{ textAlign: 'left', ...TEXT_DIR }}
                >
                  {error.message as string}
                </Text>
              )}
            </View>
          );
        }}
      />
    );
  }

  return (
    <Controller
      control={control}
      name={name}
      render={({
        field: { onChange, onBlur, value },
        fieldState: { error, isTouched },
      }) => {
        const hasError = !!error;
        const isSuccess =
          isTouched && !hasError && value !== undefined && value !== '';

        let borderColorClass = 'border-gray-300';
        let iconColor = '#9CA3AF';

        if (hasError) {
          borderColorClass = 'border-red-500';
          iconColor = '#EF4444';
        } else if (isSuccess) {
          borderColorClass = 'border-green-500';
          iconColor = '#22C55E';
        } else if (isFocused) {
          borderColorClass = 'border-primary';
        }

        const isNumberField = NUMBER_KEYBOARDS.includes(
          textInputProps.keyboardType ?? 'default',
        );

        return (
          <View className="mb-4 w-full">
            {/* Label */}
            {/* One Text with the * nested: as separate siblings (and with
                letter-spacing on Arabic) Android measured the label too
                narrow and wrapped it onto two lines */}
            <Text className="mb-1 font-cairo-semibold text-sm text-charcoal"
              style={TEXT_DIR}
            >
              {label}
              {isRequired && (
                <Text className="font-bold text-red-500"> *</Text>
              )}
            </Text>

            {/* Input Container */}
            <View
              className={`flex-row items-center rounded-xl border-[1.5px] bg-white px-4 ${borderColorClass} ${textInputProps.multiline ? 'items-start pt-2' : 'h-14'}`}
              style={textInputProps.multiline ? { minHeight: 120 } : {}}
            >
              {/* Left Icon (Leading) */}
              {leftIcon && <View style={{ marginEnd: 12 }}>{leftIcon}</View>}

              {/* Text Input */}
              <TextInput
                {...textInputProps}
                className={`flex-1 ${INPUT_ALIGN_CLASS} font-cairo-medium text-base tracking-normal text-charcoal ${
                  textInputProps.multiline ? 'min-h-[100px] pt-2' : 'h-full'
                }`}
                textAlign={INPUT_ALIGN}
                textAlignVertical={textInputProps.multiline ? 'top' : 'center'}
                style={[
                  {
                    // A number field (e.g. رقم الواتساب) keeps only the
                    // right alignment, like the add-ad phone box: forcing
                    // RTL there put its placeholder at the left on iOS
                    ...(isNumberField ? {} : CONTENT_TEXT),
                    textAlign: INPUT_ALIGN,
                    // Fix for Cairo font vertical offset on iOS
                    paddingTop: Platform.OS === 'ios' ? 4 : 0,
                  },
                  textInputProps.style,
                ]}
                onBlur={() => {
                  setIsFocused(false);
                  onBlur();
                }}
                onFocus={() => setIsFocused(true)}
                onChangeText={(text) => onChange(clean(text))}
                value={displayValue && value ? displayValue(value) : value}
                secureTextEntry={isSecureText}
                placeholderTextColor="#9CA3AF"
                multiline={textInputProps.multiline}
              />

              {/* Password Eye Toggle Icon (Trailing) */}
              {isPassword && (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setIsSecureText(!isSecureText)}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isSecureText ? t('forms.showPassword') : t('forms.hidePassword')
                  }
                  className="p-1"
                  style={{ marginStart: 12 }}
                >
                  <Feather
                    name={isSecureText ? 'eye-off' : 'eye'}
                    size={20}
                    color={iconColor}
                  />
                </TouchableOpacity>
              )}

              {/* Validation Success Icon (Trailing) */}
              {!isPassword && isSuccess && (
                <View className="p-1" style={{ marginStart: 12 }}>
                  <Feather name="check" size={20} color={iconColor} />
                </View>
              )}

              {/* Right Icon (Trailing) */}
              {rightIcon && (
                <View style={{ marginStart: 12 }}>{rightIcon}</View>
              )}
            </View>

            {/* Error Message */}
            {hasError && (
              <View className="mt-1.5 w-full flex-row justify-start">
                <Text
                  className="font-cairo-medium text-xs text-red-500"
                  // Forcing native RTL alignment for Arabic punctuation
                  style={{ textAlign: 'left', ...TEXT_DIR }}
                >
                  {error?.message as string}
                </Text>
              </View>
            )}
          </View>
        );
      }}
    />
  );
}
