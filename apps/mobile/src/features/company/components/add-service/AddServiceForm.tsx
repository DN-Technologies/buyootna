import { Text, TextInput, View } from 'react-native';

import FieldLabel from '@/features/company/components/invoice/FieldLabel';
import { OTHER_TYPE } from '@/shared/data/serviceCatalog';
import { t } from '@/shared/i18n';
import { CONTENT_TEXT, INPUT_ALIGN_CLASS, TEXT_DIR } from '@/shared/utils/rtlText';

import ServiceDescriptionInput from './ServiceDescriptionInput';
import ServiceTypeField from './ServiceTypeField';
import SpecialtyField from './SpecialtyField';
import type { useAddService } from './useAddService';
import { DESCRIPTION_MAX_LENGTH } from './useAddService';

interface AddServiceFormProps {
  service: ReturnType<typeof useAddService>;
}

export default function AddServiceForm({ service }: AddServiceFormProps) {
  return (
    <View className="gap-5 px-4 pb-6 pt-5">
      <SpecialtyField
        value={service.specialty}
        locked={service.isSpecialtyLocked}
        isOpen={service.openField === 'specialty'}
        onToggleOpen={() => service.toggleField('specialty')}
        onSelect={service.selectSpecialty}
      />

      <ServiceTypeField
        options={service.typeOptions}
        selected={service.selectedTypes}
        disabled={service.disabledTypes}
        label={service.typesLabel}
        isOpen={service.openField === 'types'}
        onToggleOpen={() => service.toggleField('types')}
        onToggleType={service.toggleType}
      />

      {/* Only an "اخرى" service has a title of its own (Figma 8455:25047) */}
      {service.hasOther && (
        <View className="gap-1.5">
          <FieldLabel text={t('companyApp.services.titleField')} required={false} />
          <TextInput
            testID="service-title"
            value={service.serviceTitle}
            onChangeText={service.setServiceTitle}
            placeholder={t('companyApp.describeForClients')}
            placeholderTextColor="#979797"
            maxLength={100}
            className={`h-[46px] w-full rounded-[8px] border border-[#ECECEC] bg-white px-3 ${INPUT_ALIGN_CLASS} font-cairo text-[14px] text-[#111111]`}
            style={CONTENT_TEXT}
          />
        </View>
      )}

      {/* One «الوصف» per chosen service, under the service's name */}
      {service.types.length > 0 && (
        <View className="gap-3">
          <FieldLabel text={t('activity.ads.description')} required={false} />
          {service.types.map((type) => (
            <ServiceDescriptionInput
              key={type}
              testID={`service-description-${type}`}
              name={
                type === OTHER_TYPE ? service.serviceTitle.trim() || type : type
              }
              value={service.descriptions[type] ?? ''}
              onChangeText={(value) => service.setDescription(type, value)}
            />
          ))}
          <Text
            className="font-cairo-medium text-[10px] leading-[16px] text-[#111111]"
            style={TEXT_DIR}
          >
            {t('companyApp.maxLength', { n: DESCRIPTION_MAX_LENGTH })}
          </Text>
        </View>
      )}
    </View>
  );
}
