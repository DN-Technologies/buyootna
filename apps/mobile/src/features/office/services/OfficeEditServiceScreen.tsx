import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import CompanyFormHeader from '@/features/company/components/CompanyFormHeader';
import CompanySubmitButton from '@/features/company/components/CompanySubmitButton';
import type { OfficeService } from '@/shared/api/office.service';
import { t } from '@/shared/i18n';

import { ServiceTextFields, ServiceTypeLocked } from './ServiceFields';
import ServiceLoadState from './ServiceLoadState';
import { useOfficeServices } from './useOfficeServices';

function EditForm({
  service,
  saving,
  onSave,
}: {
  service: OfficeService;
  saving: boolean;
  onSave: (patch: { title: string; description: string }) => void;
}) {
  const [title, setTitle] = useState(service.title);
  const [description, setDescription] = useState(service.description);
  // Without a name it goes by its type, as on «اضافة خدمة»
  const next = {
    title: title.trim() || service.type,
    description: description.trim(),
  };
  const changed =
    next.title !== service.title || next.description !== service.description;

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24, gap: 20 }}
      >
        <ServiceTypeLocked type={service.type} />
        <ServiceTextFields
          title={title}
          description={description}
          onTitle={setTitle}
          onDescription={setDescription}
        />
      </ScrollView>
      <View className="bg-white px-4 py-3">
        <CompanySubmitButton
          label={t('officeApp.saveChanges')}
          disabled={saving || !changed || !next.description}
          onPress={() => onSave(next)}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

/** «تعديل الخدمة» (Figma 4494:137688): its name and description. */
export default function OfficeEditServiceScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { services, error, refetch, busy, update } = useOfficeServices();
  const service = services?.find((s) => s.id === id);

  return (
    <SafeAreaView className="flex-1 bg-white">
      <CompanyFormHeader title={t('officeApp.services.edit')} onBack={() => router.back()} />
      {service ? (
        <EditForm
          service={service}
          saving={busy}
          onSave={async (patch) => {
            if (await update(service.id, patch)) router.back();
          }}
        />
      ) : services ? null : (
        <ServiceLoadState failed={!!error} onRetry={() => void refetch()} />
      )}
    </SafeAreaView>
  );
}
