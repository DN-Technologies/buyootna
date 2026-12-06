import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { officeService } from '@/shared/api/office.service';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';

// «يجب أن لا يتخطى الوصف 100 حرف» (the API refuses more)
export const OFFICE_SERVICE_DESCRIPTION_MAX = 100;
export const OFFICE_SERVICE_TITLE_MAX = 60;

/**
 * The «إضافة خدمة» form: a type, a title and a description, all required.
 * «إضافة الخدمة» adds it straight away (Figma 11104:54723: no preview step),
 * then `onAdded` shows «تمت إضافة الخدمة بنجاح!».
 */
export function useOfficeAddService(onAdded?: () => void) {
  const queryClient = useQueryClient();
  const officeId = useAuthStore((s) => s.activeIdentity?.id);
  const [type, setType] = useState('');
  const [typeOpen, setTypeOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [added, setAdded] = useState(false);

  const pickType = (value: string) => {
    setType(value);
    setTypeOpen(false);
  };

  const canSubmit =
    !!type &&
    title.trim().length > 0 &&
    description.trim().length > 0 &&
    description.trim().length <= OFFICE_SERVICE_DESCRIPTION_MAX;

  const draft = { type, title: title.trim(), description: description.trim() };

  const submit = async () => {
    if (!canSubmit || saving || added) return;
    setSaving(true);
    try {
      await officeService.createService(draft);
      setAdded(true);
      // The home's «خدمات نشطة» and the profile's «الخدمات» show it
      void queryClient.invalidateQueries({ queryKey: ['officeHome'] });
      if (officeId) void queryClient.invalidateQueries({ queryKey: ['office', officeId] });
      onAdded?.();
    } catch (error) {
      showAlert('خطأ', getApiErrorMessage(error, 'تعذر إضافة الخدمة'));
    } finally {
      setSaving(false);
    }
  };

  return {
    type,
    typeOpen,
    toggleType: () => setTypeOpen((open) => !open),
    pickType,
    title,
    setTitle: (value: string) => setTitle(value.slice(0, OFFICE_SERVICE_TITLE_MAX)),
    description,
    setDescription: (value: string) =>
      setDescription(value.slice(0, OFFICE_SERVICE_DESCRIPTION_MAX)),
    canSubmit,
    draft,
    submit,
    saving,
    added,
    officeId,
  };
}
