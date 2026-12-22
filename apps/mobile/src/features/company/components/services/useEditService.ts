import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';

import { useMyCompanyServices } from '@/features/company/hooks/useMyCompanyServices';
import type { MyCompanyService, ServicesUpdate } from '@/shared/api/company.service';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';

import { useServicesActions } from './useServicesActions';
import { serviceVisibilityMessage, useServicesToast } from './useServicesToast';

/**
 * تعديل الخدمة (Figma 4410:170024): the whole service's switch, each
 * sub-service's switch and its own description, saved together with «حفظ
 * التغييرات». Deleting a sub-service (after its confirmation) is
 * immediate.
 */
export function useEditService() {
  const router = useRouter();
  const data = useMyCompanyServices();
  const { updateServices, deleteService } = useServicesActions();
  const showToast = useServicesToast((s) => s.show);

  const [isVisible, setIsVisible] = useState(true);
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const [descriptions, setDescriptions] = useState<Record<string, string>>({});
  const [isExpanded, setIsExpanded] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [toDelete, setToDelete] = useState<MyCompanyService | null>(null);
  const deleteSheetRef = useRef<BottomSheetModal>(null);

  // The form starts from the server's state once it is known
  useEffect(() => {
    if (!data.isLoading && !loaded) {
      setIsVisible(!data.servicesHidden);
      setHidden(
        Object.fromEntries(data.services.map((s) => [s.id, !!s.isHidden])),
      );
      setDescriptions(
        Object.fromEntries(data.services.map((s) => [s.id, s.description ?? ''])),
      );
      setLoaded(true);
    }
  }, [data, loaded]);

  // A sub-service added or deleted meanwhile joins (or leaves) the form
  useEffect(() => {
    if (!loaded) return;
    setHidden((current) =>
      Object.fromEntries(
        data.services.map((s) => [s.id, current[s.id] ?? !!s.isHidden]),
      ),
    );
    setDescriptions((current) =>
      Object.fromEntries(
        data.services.map((s) => [s.id, current[s.id] ?? s.description ?? '']),
      ),
    );
  }, [data.services, loaded]);

  const patch = useMemo((): ServicesUpdate => {
    const changes: ServicesUpdate = {};
    if (isVisible === data.servicesHidden) changes.servicesHidden = !isVisible;
    const rows = data.services.flatMap((s) => {
      const text = descriptions[s.id]?.trim();
      const row = {
        ...(s.id in hidden &&
          hidden[s.id] !== !!s.isHidden && { isHidden: hidden[s.id] }),
        ...(text !== undefined &&
          text !== (s.description ?? '') && { description: text }),
      };
      return Object.keys(row).length ? [{ id: s.id, ...row }] : [];
    });
    if (rows.length) changes.rows = rows;
    return changes;
  }, [isVisible, descriptions, hidden, data]);

  const isDirty = Object.keys(patch).length > 0;

  const toggleRow = (id: string) =>
    setHidden((current) => ({ ...current, [id]: !current[id] }));

  const save = async () => {
    if (!isDirty || isSaving) return;
    setIsSaving(true);
    try {
      await updateServices(patch);
      if (patch.servicesHidden !== undefined) {
        const hide = patch.servicesHidden;
        showToast(serviceVisibilityMessage(hide), () =>
          updateServices({ servicesHidden: !hide }),
        );
      }
      router.back();
    } catch (error) {
      showAlert(
        t('companyApp.saveChangesFailed'),
        getApiErrorMessage(error, t('companyApp.errorTryAgain')),
        [{ text: t('common.ok') }],
      );
    } finally {
      setIsSaving(false);
    }
  };

  const askToDelete = (service: MyCompanyService) => {
    setToDelete(service);
    deleteSheetRef.current?.present();
  };

  const confirmDelete = async () => {
    const service = toDelete;
    setToDelete(null);
    if (!service) return;
    try {
      await deleteService(service.id);
    } catch (error) {
      showAlert(
        t('companyApp.services.deleteFailed'),
        getApiErrorMessage(error, t('companyApp.errorTryAgain')),
        [{ text: t('common.ok') }],
      );
    }
  };

  return {
    isLoading: data.isLoading,
    specialty: data.specialty,
    createdAt: data.createdAt,
    services: data.services,
    goBack: () => router.back(),
    isVisible,
    setIsVisible,
    hidden,
    toggleRow,
    descriptions,
    setDescription: (id: string, value: string) =>
      setDescriptions((current) => ({ ...current, [id]: value })),
    isExpanded,
    toggleExpanded: () => setIsExpanded((v) => !v),
    canSave: isDirty && !isSaving,
    save,
    toDelete,
    deleteSheetRef,
    askToDelete,
    confirmDelete,
  };
}
