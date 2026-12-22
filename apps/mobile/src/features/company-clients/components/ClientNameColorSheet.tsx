import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Image } from 'expo-image';
import { forwardRef, useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import {
  CLIENT_COLORS,
  type CompanyClient,
} from '@/shared/api/companyClients.service';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import ClientSheet, { SheetButton } from './ClientSheet';
import SheetField from './SheetField';

interface Props {
  client: CompanyClient | null;
  // 'name': «اضافة اسم داخلي» (frame 11168-31629); 'mark': «تمييز العميل»,
  // the name and a colour (11168-31723 / 11179-33884)
  mode: 'name' | 'mark';
  saving: boolean;
  onSave: (data: { internalName: string; color?: string | null }) => void;
}

const ClientNameColorSheet = forwardRef<BottomSheetModal, Props>(
  ({ client, mode, saving, onSave }, ref) => {
    const [name, setName] = useState('');
    const [color, setColor] = useState<string | null>(null);
    const [picking, setPicking] = useState(false);

    // Opens on what's saved
    useEffect(() => {
      setName(client?.internalName ?? '');
      setColor(client?.color ?? null);
      setPicking(false);
    }, [client, mode]);

    const ready = name.trim().length > 0 && (mode === 'name' || !!color);

    return (
      <ClientSheet
        ref={ref}
        title={mode === 'name' ? t('clients.actions.addNickname') : t('clients.actions.highlight')}
        testID="client-name-sheet"
      >
        <View className="gap-4 pt-4">
          <SheetField
            testID="client-internal-name"
            label={t('clients.nickname')}
            value={name}
            onChangeText={setName}
            placeholder={t('clients.nicknamePlaceholder')}
            maxLength={60}
          />
          {mode === 'mark' && (
            <View className="gap-3">
              <Text
                className="font-cairo-medium text-[14px] text-[#111111]"
                style={TEXT_DIR}
              >
                {t('clients.color')}<Text
                style={TEXT_DIR} className="text-[#D12121]">*</Text>
              </Text>
              <TouchableOpacity
                testID="client-color-field"
                activeOpacity={0.8}
                onPress={() => setPicking((p) => !p)}
                className="h-[46px] w-full flex-row items-center justify-between rounded-lg border border-[#ECECEC] bg-white px-3"
              >
                <View className="flex-row items-center gap-2">
                  {color && (
                    <View
                      className="h-4 w-4 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                  )}
                  <Text
                    className="font-cairo text-[14px]"
                    style={{ ...TEXT_DIR, color: color ? '#111111' : '#979797' }}
                  >
                    {color ? t('clients.colorChosen') : t('clients.chooseColor')}
                  </Text>
                </View>
                <Image
                  source={require('@/assets/icons/clients/palette.svg')}
                  style={{ width: 18, height: 18 }}
                />
              </TouchableOpacity>
              {picking && (
                <View className="flex-row flex-wrap gap-3">
                  {CLIENT_COLORS.map((c) => (
                    <TouchableOpacity
                      key={c}
                      testID={`client-color-${c}`}
                      activeOpacity={0.8}
                      accessibilityState={{ selected: c === color }}
                      onPress={() => {
                        setColor(c);
                        setPicking(false);
                      }}
                      className="h-9 w-9 items-center justify-center rounded-full"
                      style={{
                        borderWidth: c === color ? 2 : 0,
                        borderColor: '#111111',
                      }}
                    >
                      <View
                        className="h-7 w-7 rounded-full"
                        style={{ backgroundColor: c }}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          )}
          <View className="flex-row py-4">
            <SheetButton
              testID="client-name-save"
              label={t('companyApp.add')}
              disabled={!ready}
              loading={saving}
              onPress={() =>
                onSave(
                  mode === 'mark'
                    ? { internalName: name.trim(), color }
                    : { internalName: name.trim() },
                )
              }
            />
          </View>
        </View>
      </ClientSheet>
    );
  },
);
ClientNameColorSheet.displayName = 'ClientNameColorSheet';
export default ClientNameColorSheet;
