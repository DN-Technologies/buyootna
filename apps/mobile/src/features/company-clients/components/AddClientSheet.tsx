import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef, useState } from 'react';
import { ScrollView, View } from 'react-native';

import type { ClientCandidate } from '@/shared/api/companyClients.service';
import { t } from '@/shared/i18n';

import { useClientCandidates } from '../hooks/useCompanyClients';
import ClientCandidatesList from './ClientCandidatesList';
import ClientSheet from './ClientSheet';
import SheetField from './SheetField';

interface Props {
  open: boolean;
  addingId: string | null;
  onAdd: (c: ClientCandidate) => void;
  onExternal: () => void;
}

// «اضافة عميل» on the list: people it dealt with (gold «+») or someone
// outside the app
const AddClientSheet = forwardRef<BottomSheetModal, Props>(
  ({ open, addingId, onAdd, onExternal }, ref) => {
    const [search, setSearch] = useState('');
    const { candidates, isLoading } = useClientCandidates(search, open);
    return (
      <ClientSheet
        ref={ref}
        title={t('clients.add')}
        testID="add-client-sheet"
        onDismiss={() => setSearch('')}
      >
        <View className="gap-3 pt-3">
          <SheetField
            testID="add-client-search"
            required={false}
            value={search}
            onChangeText={setSearch}
            placeholder={t('clients.searchPlaceholder')}
          />
          {/* A plain scroll view: the sheet's own one measured 0 high in this
              content-sized sheet */}
          <ScrollView style={{ maxHeight: 420 }} keyboardShouldPersistTaps="handled">
            <ClientCandidatesList
              candidates={candidates.filter((c) => !c.inList)}
              isLoading={isLoading}
              onAdd={onAdd}
              addingId={addingId}
              onExternal={onExternal}
              emptyText={t('clients.allAdded')}
            />
          </ScrollView>
        </View>
      </ClientSheet>
    );
  },
);
AddClientSheet.displayName = 'AddClientSheet';
export default AddClientSheet;
