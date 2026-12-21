import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { officeService } from '@/shared/api/office.service';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';

// The API refuses more
export const OFFICE_SERVICE_DESCRIPTION_MAX = 200;
export const OFFICE_SERVICE_TITLE_MAX = 60;

/**
 * The «اضافة خدمة» form: a type and a description (required), and a name;
 * without one the service goes by its type. Once added the form is empty
 * again, ready for «إضافة خدمة أخرى».
 */
export function useOfficeAddService(onAdded?: () => void) {
  const queryClient = useQueryClient();
  const officeId = useAuthStore((s) => s.activeIdentity?.id);
  const [type, setType] = useState('');
  const [typeOpen, setTypeOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const canSubmit = !!type && description.trim().length > 0;

  const submit = async () => {
    if (!canSubmit || saving) return;
    setSaving(true);
    try {
      await officeService.createService({
        type,
        title: title.trim() || type,
        description: description.trim(),
      });
      setType('');
      setTitle('');
      setDescription('');
      // «ادارة الخدمات», the home's «خدمات نشطة» and the profile show it
      void queryClient.invalidateQueries({ queryKey: ['officeServices', officeId] });
      void queryClient.invalidateQueries({ queryKey: ['officeHome'] });
      void queryClient.invalidateQueries({ queryKey: ['office', officeId] });
      onAdded?.();
    } catch (error) {
      showAlert(t('common.error'), getApiErrorMessage(error, t('officeApp.services.addFailed')));
    } finally {
      setSaving(false);
    }
  };

  return {
    type,
    typeOpen,
    toggleType: () => setTypeOpen((open) => !open),
    pickType: (value: string) => {
      setType(value);
      setTypeOpen(false);
    },
    title,
    setTitle,
    description,
    setDescription,
    canSubmit,
    submit,
    saving,
  };
}
