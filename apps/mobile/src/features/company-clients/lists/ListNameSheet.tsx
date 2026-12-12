import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef, useEffect, useState } from 'react';
import { View } from 'react-native';

import ClientSheet, { SheetButton } from '../components/ClientSheet';
import SheetField from '../components/SheetField';
import { LISTS_TEXT } from './strings';

interface Props {
  // Renaming: the current name; creating: undefined
  initialName?: string;
  saving: boolean;
  onSave: (name: string) => void;
}

/** «قائمة جديدة» / «تعديل اسم القائمة»: one name field (40 characters). */
const ListNameSheet = forwardRef<BottomSheetModal, Props>(
  ({ initialName, saving, onSave }, ref) => {
    const [name, setName] = useState(initialName ?? '');
    useEffect(() => setName(initialName ?? ''), [initialName]);
    const renaming = initialName !== undefined;
    const trimmed = name.trim();

    return (
      <ClientSheet
        ref={ref}
        testID="client-list-name-sheet"
        title={renaming ? LISTS_TEXT.renameTitle : LISTS_TEXT.newListTitle}
        onDismiss={() => setName(initialName ?? '')}
      >
        <View className="gap-4 pt-4">
          <SheetField
            testID="client-list-name"
            label={LISTS_TEXT.nameLabel}
            value={name}
            onChangeText={setName}
            placeholder={LISTS_TEXT.namePlaceholder}
            maxLength={40}
          />
          <View className="flex-row py-2">
            <SheetButton
              testID="client-list-name-save"
              label={renaming ? LISTS_TEXT.save : LISTS_TEXT.create}
              disabled={!trimmed || trimmed === initialName}
              loading={saving}
              onPress={() => onSave(trimmed)}
            />
          </View>
        </View>
      </ClientSheet>
    );
  },
);
ListNameSheet.displayName = 'ListNameSheet';
export default ListNameSheet;
