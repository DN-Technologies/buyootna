import { Feather } from '@expo/vector-icons';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef, useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { parseContact } from '../contact';
import ClientSheet, { SheetButton } from './ClientSheet';
import SheetField from './SheetField';

export interface ExternalClientInput {
  name: string;
  phone?: string;
  email?: string;
  saveToClients: boolean;
}

interface Props {
  // «حفظه في قائمة العملاء»: offered in the invoice; from the list it's
  // always saved
  offerSave?: boolean;
  saving?: boolean;
  onSubmit: (client: ExternalClientInput) => void;
}

// «اضافة عميل خارجي» (frame 11057-13478): the name, a phone or an email
const ExternalClientSheet = forwardRef<BottomSheetModal, Props>(
  ({ offerSave = true, saving = false, onSubmit }, ref) => {
    const [name, setName] = useState('');
    const [contact, setContact] = useState('');
    const [save, setSave] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const reset = () => {
      setName('');
      setContact('');
      setSave(false);
      setError(null);
    };
    useEffect(() => setError(null), [contact]);

    const submit = () => {
      const parsed = parseContact(contact);
      if ('error' in parsed) {
        setError(parsed.error);
        return;
      }
      onSubmit({
        name: name.trim(),
        ...parsed,
        saveToClients: offerSave ? save : true,
      });
    };

    return (
      <ClientSheet
        ref={ref}
        title={t('clients.external.title')}
        testID="external-client-sheet"
        onDismiss={reset}
      >
        <View className="gap-4 pt-4">
          <SheetField
            testID="external-client-name"
            label={t('clients.external.name')}
            value={name}
            onChangeText={setName}
            placeholder={t('clients.external.name')}
            maxLength={100}
          />
          <SheetField
            testID="external-client-contact"
            label={t('companyApp.invoice.contact')}
            value={contact}
            onChangeText={setContact}
            placeholder={t('companyApp.invoice.contact')}
            keyboardType="email-address"
            maxLength={120}
            error={error}
          />
          {offerSave && (
            <TouchableOpacity
              testID="external-client-save"
              activeOpacity={0.8}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: save }}
              onPress={() => setSave((s) => !s)}
              className="flex-row items-start gap-2 rounded-lg bg-[#F5F7F9] p-3"
            >
              <View className="flex-1 gap-1">
                <Text
                style={TEXT_DIR} className="font-cairo-semibold text-[14px] text-[#111111]">
                  {t('clients.external.save')}
                </Text>
                <Text
                style={TEXT_DIR} className="font-cairo text-[13px] leading-[20px] text-[#6B6A6A]">
                  {t('clients.external.saveHint')}
                </Text>
              </View>
              <View
                className={`mt-1 h-4 w-4 items-center justify-center rounded-[3px] border ${
                  save ? 'border-[#15304D] bg-[#15304D]' : 'border-[#6B6A6A] bg-white'
                }`}
              >
                {save && <Feather name="check" size={12} color="#FFFFFF" />}
              </View>
            </TouchableOpacity>
          )}
          <View className="flex-row py-2">
            <SheetButton
              testID="external-client-submit"
              label={t('companyApp.add')}
              disabled={!name.trim() || !contact.trim()}
              loading={saving}
              onPress={submit}
            />
          </View>
        </View>
      </ClientSheet>
    );
  },
);
ExternalClientSheet.displayName = 'ExternalClientSheet';
export default ExternalClientSheet;
