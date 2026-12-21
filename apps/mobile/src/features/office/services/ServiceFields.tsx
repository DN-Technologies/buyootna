import { Image } from 'expo-image';
import { Text, TextInput, View } from 'react-native';

import FieldLabel from '@/features/company/components/invoice/FieldLabel';
import { t } from '@/shared/i18n';
import { CONTENT_TEXT, INPUT_ALIGN_CLASS, TEXT_DIR } from '@/shared/utils/rtlText';

import {
  OFFICE_SERVICE_DESCRIPTION_MAX,
  OFFICE_SERVICE_TITLE_MAX,
} from './useOfficeAddService';

const BOX = 'w-full rounded-[8px] border border-[#ECECEC] bg-white px-3';

/** «نوع الخدمة», which never changes: greyed, with a padlock. */
export function ServiceTypeLocked({ type }: { type: string }) {
  return (
    <View className="gap-3">
      <FieldLabel text={t('officeApp.services.type')} required={false} />
      <View className={`h-[46px] flex-row items-center justify-between ${BOX}`}>
        <Text className="flex-1 font-cairo text-[14px] text-[#A0A0A0]" style={TEXT_DIR}>
          {type}
        </Text>
        <Image
          source={require('@/assets/icons/services/lock.svg')}
          style={{ width: 18, height: 18 }}
        />
      </View>
    </View>
  );
}

/**
 * «اسم الخدمة» and «وصف الخدمة»: typed on «اضافة خدمة» and «تعديل الخدمة»,
 * only shown (no setters) on the service's page.
 */
export function ServiceTextFields({
  title,
  description,
  onTitle,
  onDescription,
  descriptionRequired = false,
}: {
  title: string;
  description: string;
  onTitle?: (value: string) => void;
  onDescription?: (value: string) => void;
  descriptionRequired?: boolean;
}) {
  const color = onTitle ? 'text-[#111111]' : 'text-[#979797]';
  return (
    <>
      <View className="gap-3">
        <FieldLabel text={t('officeApp.services.name')} required={false} />
        <TextInput
          testID="office-service-title"
          value={title}
          editable={!!onTitle}
          onChangeText={onTitle}
          maxLength={OFFICE_SERVICE_TITLE_MAX}
          placeholder={t('officeApp.services.namePlaceholder')}
          placeholderTextColor="#979797"
          className={`h-[46px] ${INPUT_ALIGN_CLASS} font-cairo text-[14px] ${color} ${BOX}`}
          style={CONTENT_TEXT}
        />
      </View>
      <View className="gap-3">
        <FieldLabel text={t('officeApp.services.description')} required={descriptionRequired} />
        <TextInput
          testID="office-service-description"
          value={description}
          editable={!!onDescription}
          onChangeText={onDescription}
          maxLength={OFFICE_SERVICE_DESCRIPTION_MAX}
          multiline
          textAlignVertical="top"
          placeholder={t('officeApp.services.descriptionPlaceholder')}
          placeholderTextColor="#979797"
          className={`min-h-[97px] py-3 ${INPUT_ALIGN_CLASS} font-cairo text-[14px] leading-[21px] ${color} ${BOX}`}
          style={CONTENT_TEXT}
        />
      </View>
    </>
  );
}
