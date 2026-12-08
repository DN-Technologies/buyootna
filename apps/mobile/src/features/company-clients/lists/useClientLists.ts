import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import {
  type ClientListKind,
  clientListsService,
} from '@/shared/api/clientLists.service';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';

/**
 * Business Stories A3: the business's lists (with suggestions); with a
 * clientId, which of them that client is in. Kept under the
 * «قائمة العملاء» cache key, so every client change refreshes them too.
 */
export function useClientLists(clientId?: string, enabled = true) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const query = useQuery({
    queryKey: ['company-clients', 'lists', identityId, clientId ?? null],
    queryFn: () => clientListsService.all(clientId),
    enabled: !!identityId && enabled,
  });
  return {
    lists: query.data?.lists ?? [],
    suggestions: query.data?.suggestions ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    isRefetching: query.isRefetching,
    refetch: query.refetch,
  };
}

/** Creating, renaming, deleting lists and changing their members. */
export function useClientListMutations() {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  const run = async <T>(work: () => Promise<T>, fallback: string) => {
    setBusy(true);
    try {
      const result = await work();
      void queryClient.invalidateQueries({ queryKey: ['company-clients'] });
      return result;
    } catch (e) {
      showAlert('خطأ', getApiErrorMessage(e, fallback));
      return null;
    } finally {
      setBusy(false);
    }
  };

  return {
    busy,
    create: (name: string, kind?: ClientListKind) =>
      run(() => clientListsService.create({ name, kind }), 'تعذر إنشاء القائمة'),
    rename: (id: string, name: string) =>
      run(() => clientListsService.rename(id, name), 'تعذر تعديل القائمة'),
    remove: (id: string) =>
      run(async () => {
        await clientListsService.remove(id);
        return true;
      }, 'تعذر حذف القائمة'),
    addMembers: (id: string, clientIds: string[]) =>
      run(() => clientListsService.addMembers(id, clientIds), 'تعذر إضافة العملاء'),
    removeMembers: (id: string, clientIds: string[]) =>
      run(
        () => clientListsService.removeMembers(id, clientIds),
        'تعذر إزالة العميل من القائمة',
      ),
  };
}
