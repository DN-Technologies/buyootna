import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';

import {
  clientDisplayName,
  type CompanyClient,
} from '@/shared/api/companyClients.service';
import UndoToast from '@/shared/components/ui/UndoToast';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';

import { useClientMutations } from '../hooks/useClientMutations';
import ClientActionsSheet, { type ClientAction } from './ClientActionsSheet';
import ClientNameColorSheet from './ClientNameColorSheet';
import ClientNoteSheet from './ClientNoteSheet';
import ClientStatusSheet from './ClientStatusSheet';

export interface ClientMenuHandle {
  open: (client: CompanyClient) => void;
  // Straight to «اضافة ملاحظة» (the profile's notes tab)
  addNote: (client: CompanyClient) => void;
}

interface Props {
  // After «الحذف من قائمة العملاء» (the profile goes back)
  onRemoved?: (client: CompanyClient) => void;
}

/**
 * ⋮ on a client and everything it opens: internal name / colour, status,
 * pin (with «تراجع», frame 11168-31835), a note, removal (asks first).
 * Render it last in the screen so the toast sits on top.
 */
const ClientMenu = forwardRef<ClientMenuHandle, Props>(({ onRemoved }, ref) => {
  const m = useClientMutations();
  const [client, setClient] = useState<CompanyClient | null>(null);
  const [nameMode, setNameMode] = useState<'name' | 'mark'>('name');
  const [toast, setToast] = useState<{ message: string; undo: () => void } | null>(
    null,
  );

  const actionsRef = useRef<BottomSheetModal>(null);
  const nameRef = useRef<BottomSheetModal>(null);
  const statusRef = useRef<BottomSheetModal>(null);
  const noteRef = useRef<BottomSheetModal>(null);

  useImperativeHandle(ref, () => ({
    open: (c) => {
      setClient(c);
      actionsRef.current?.present();
    },
    addNote: (c) => {
      setClient(c);
      noteRef.current?.present();
    },
  }));

  const setPinned = async (c: CompanyClient, pinned: boolean, withUndo: boolean) => {
    const done = await m.update(c.id, { pinned });
    if (!done || !withUndo) return;
    const name = clientDisplayName(c);
    setToast({
      message: pinned
        ? t('clients.pinned', { name })
        : t('clients.unpinned', { name }),
      undo: () => void setPinned(c, !pinned, false),
    });
  };

  const onAction = (action: ClientAction) => {
    if (!client) return;
    // The sheet that opens waits for the menu to close
    const next = (sheet: React.RefObject<BottomSheetModal | null>) =>
      setTimeout(() => sheet.current?.present(), 250);
    switch (action) {
      case 'name':
      case 'mark':
        setNameMode(action);
        next(nameRef);
        break;
      case 'status':
        next(statusRef);
        break;
      case 'note':
        next(noteRef);
        break;
      case 'pin':
        void setPinned(client, !client.pinned, true);
        break;
      case 'remove':
        showAlert(
          t('clients.actions.remove'),
          t('clients.removeBody', { name: clientDisplayName(client) }),
          [
            { text: t('bstories.scheduling.keep'), style: 'cancel' },
            {
              text: t('officeApp.delete'),
              style: 'destructive',
              onPress: () =>
                void m.remove(client.id).then((ok) => {
                  if (ok) onRemoved?.(client);
                }),
            },
          ],
        );
        break;
    }
  };

  const dismissToast = useCallback(() => setToast(null), []);

  return (
    <>
      <ClientActionsSheet ref={actionsRef} client={client} onAction={onAction} />
      <ClientNameColorSheet
        ref={nameRef}
        client={client}
        mode={nameMode}
        saving={m.busy}
        onSave={async (data) => {
          if (client && (await m.update(client.id, data))) nameRef.current?.dismiss();
        }}
      />
      <ClientStatusSheet
        ref={statusRef}
        client={client}
        saving={m.busy}
        onSave={async (status) => {
          if (client && (await m.update(client.id, { status })))
            statusRef.current?.dismiss();
        }}
      />
      <ClientNoteSheet
        ref={noteRef}
        mode="add"
        note={null}
        saving={m.busy}
        onAdd={async (data) => {
          if (client && (await m.addNote(client.id, data))) noteRef.current?.dismiss();
        }}
        onEdit={() => undefined}
        onSave={() => undefined}
        onDelete={() => undefined}
      />
      <UndoToast
        testID="client-toast"
        visible={!!toast}
        message={toast?.message ?? ''}
        onUndo={() => {
          toast?.undo();
          setToast(null);
        }}
        onDismiss={dismissToast}
      />
    </>
  );
});
ClientMenu.displayName = 'ClientMenu';
export default ClientMenu;
