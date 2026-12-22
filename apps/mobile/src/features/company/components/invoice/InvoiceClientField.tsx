import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import ClientCandidatesList from '@/features/company-clients/components/ClientCandidatesList';
import { useClientCandidates } from '@/features/company-clients/hooks/useCompanyClients';
import type { ClientCandidate } from '@/shared/api/companyClients.service';
import { t } from '@/shared/i18n';
import { latinDigits } from '@/shared/utils/latinDigits';
import { INPUT_ALIGN_CLASS, INPUT_DIR, TEXT_DIR } from '@/shared/utils/rtlText';

import FieldLabel from './FieldLabel';

interface Props {
  selectedName: string | null;
  onPick: (c: ClientCandidate) => void;
  onAdd: (c: ClientCandidate) => void;
  addingId: string | null;
  onExternal: () => void;
}

/**
 * «العميل»: typing searches the company's clients and the people it dealt
 * with; the list drops down under it (frames 11059-14230 / 11057-13426).
 */
export default function InvoiceClientField({
  selectedName,
  onPick,
  onAdd,
  addingId,
  onExternal,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const { candidates, isLoading } = useClientCandidates(query, open);

  return (
    <View className="gap-3">
      <FieldLabel text={t('companyApp.invoice.client')} />
      <TextInput
        testID="invoice-client-field"
        value={open ? query : (selectedName ?? '')}
        onFocus={() => {
          setQuery('');
          setOpen(true);
        }}
        onChangeText={(t) => setQuery(latinDigits(t))}
        placeholder={selectedName ?? t('companyApp.invoice.pickClient')}
        placeholderTextColor="#979797"
        autoCapitalize="none"
        className={`h-[46px] w-full rounded-[8px] border-[0.5px] border-[#ECECEC] bg-white px-3 ${INPUT_ALIGN_CLASS} font-cairo text-[14px] text-[#111111]`}
        style={INPUT_DIR}
      />
      {open && (
        <View
          testID="invoice-client-dropdown"
          className="rounded-lg bg-white px-4 py-3"
          style={{
            shadowColor: '#212529',
            shadowOpacity: 0.2,
            shadowRadius: 3,
            shadowOffset: { width: 0, height: 4 },
            elevation: 4,
          }}
        >
          <ClientCandidatesList
            candidates={candidates.slice(0, 30)}
            isLoading={isLoading}
            onPick={(c) => {
              setOpen(false);
              onPick(c);
            }}
            onAdd={onAdd}
            addingId={addingId}
            onExternal={() => {
              setOpen(false);
              onExternal();
            }}
            emptyText={query ? t('officeApp.noResults') : t('companyApp.invoice.noClients')}
          />
          <Text
                style={TEXT_DIR}
            testID="invoice-client-dropdown-close"
            onPress={() => setOpen(false)}
            className="pt-2 text-center font-cairo-semibold text-[13px] text-[#15304D]"
          >
            {t('companyApp.close')}
          </Text>
        </View>
      )}
    </View>
  );
}
