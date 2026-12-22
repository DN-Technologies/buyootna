import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef, useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import type { ClientNote } from '@/shared/api/companyClients.service';
import { t } from '@/shared/i18n';
import { CONTENT_TEXT } from '@/shared/utils/rtlText';

import ClientSheet, { SheetButton } from './ClientSheet';
import SheetField from './SheetField';

export type NoteSheetMode = 'add' | 'view' | 'edit';

interface Props {
  mode: NoteSheetMode;
  note: ClientNote | null;
  saving: boolean;
  onAdd: (data: { title: string; body: string }) => void;
  onEdit: () => void;
  onSave: (body: string) => void;
  onDelete: () => void;
}

/**
 * A client's note: «اضافة ملاحظة» (frames 11191-61966 / 62045), reading one
 * with تعديل / حذف (11180-61266), and editing its text (11180-61359 / 61385).
 */
const ClientNoteSheet = forwardRef<BottomSheetModal, Props>(
  ({ mode, note, saving, onAdd, onEdit, onSave, onDelete }, ref) => {
    const [title, setTitle] = useState('');
    const [body, setBody] = useState('');
    useEffect(() => {
      setTitle(mode === 'add' ? '' : (note?.title ?? ''));
      setBody(mode === 'add' ? '' : (note?.body ?? ''));
    }, [mode, note]);

    const heading = mode === 'add' ? t('clients.addNote') : (note?.title ?? '');

    return (
      <ClientSheet ref={ref} title={heading} testID={`client-note-sheet-${mode}`}>
        <View className="gap-4 pt-4">
          {mode === 'add' && (
            <>
              <SheetField
                testID="client-note-title"
                label={t('clients.note.title')}
                value={title}
                onChangeText={setTitle}
                placeholder={t('clients.note.titlePlaceholder')}
                maxLength={100}
              />
              <SheetField
                testID="client-note-body"
                label={t('companyApp.requests.detailsShort')}
                value={body}
                onChangeText={setBody}
                placeholder={t('clients.note.placeholder')}
                multiline
                maxLength={2000}
              />
              <View className="flex-row py-2">
                <SheetButton
                  testID="client-note-add"
                  label={t('companyApp.add')}
                  disabled={!title.trim() || !body.trim()}
                  loading={saving}
                  onPress={() => onAdd({ title: title.trim(), body: body.trim() })}
                />
              </View>
            </>
          )}

          {mode === 'view' && (
            <>
              {/* A plain view: a scroll view measured 0 high in this
                  content-sized sheet and the note didn't show */}
              <View className="min-h-[200px] rounded-lg border border-[#ECECEC] bg-white p-3">
                <View>
                  <Text
                style={CONTENT_TEXT}
                    testID="client-note-text"
                    className="font-cairo text-[14px] leading-[22px] text-[#6B6A6A]"
                  >
                    {note?.body}
                  </Text>
                </View>
              </View>
              <View className="flex-row gap-3 py-2">
                <SheetButton testID="client-note-edit" label={t('officeApp.edit')} onPress={onEdit} />
                <SheetButton
                  testID="client-note-delete"
                  label={t('officeApp.delete')}
                  variant="danger"
                  loading={saving}
                  onPress={onDelete}
                />
              </View>
            </>
          )}

          {mode === 'edit' && (
            <>
              <SheetField
                testID="client-note-edit-body"
                value={body}
                onChangeText={setBody}
                placeholder={t('clients.note.placeholder')}
                multiline
                maxLength={2000}
              />
              <View className="flex-row py-2">
                <SheetButton
                  testID="client-note-save"
                  label={t('discover.alert.saveChanges')}
                  disabled={!body.trim() || body.trim() === note?.body}
                  loading={saving}
                  onPress={() => onSave(body.trim())}
                />
              </View>
            </>
          )}
        </View>
      </ClientSheet>
    );
  },
);
ClientNoteSheet.displayName = 'ClientNoteSheet';
export default ClientNoteSheet;
