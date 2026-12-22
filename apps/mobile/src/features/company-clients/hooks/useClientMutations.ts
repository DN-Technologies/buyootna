import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import {
  type ClientNotePayload,
  type CompanyClient,
  companyClientsService,
  type UpdateClientPayload,
} from '@/shared/api/companyClients.service';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';

/**
 * The row menu's actions and notes, shared by the list and a client's page.
 * Each refreshes every «قائمة العملاء» view; errors show the API's message.
 */
export function useClientMutations() {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['company-clients'] });

  const run = async <T>(work: () => Promise<T>, fallback: string) => {
    setBusy(true);
    try {
      const result = await work();
      void refresh();
      return result;
    } catch (e) {
      showAlert(t('common.error'), getApiErrorMessage(e, fallback));
      return null;
    } finally {
      setBusy(false);
    }
  };

  return {
    busy,
    refresh,
    update: (id: string, data: UpdateClientPayload) =>
      run(() => companyClientsService.update(id, data), t('clients.saveFailed')),
    remove: (id: string) =>
      run(
        async () => {
          await companyClientsService.remove(id);
          return true;
        },
        t('clients.deleteFailed'),
      ),
    addUser: (identityId: string) =>
      run<CompanyClient>(
        () => companyClientsService.addUser(identityId),
        t('clients.addFailed'),
      ),
    addExternal: (data: { name: string; phone?: string; email?: string }) =>
      run<CompanyClient>(
        () => companyClientsService.addExternal(data),
        t('clients.addFailed'),
      ),
    addNote: (id: string, data: ClientNotePayload) =>
      run(() => companyClientsService.addNote(id, data), t('clients.noteSaveFailed')),
    updateNote: (id: string, noteId: string, data: Partial<ClientNotePayload>) =>
      run(
        () => companyClientsService.updateNote(id, noteId, data),
        t('clients.noteSaveFailed'),
      ),
    removeNote: (id: string, noteId: string) =>
      run(
        async () => {
          await companyClientsService.removeNote(id, noteId);
          return true;
        },
        t('clients.noteDeleteFailed'),
      ),
  };
}
