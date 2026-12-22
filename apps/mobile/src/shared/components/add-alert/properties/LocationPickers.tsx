import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useRef } from 'react';
import { View } from 'react-native';

import DrawerTrigger from '@/shared/components/filters/DrawerTrigger';
import SelectionDrawer, {
  SelectionItem,
} from '@/shared/components/filters/SelectionDrawer';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { AREAS, GOVERNORATES } from '@/shared/utils/data/locations';

export interface LocationPickersProps {
  governorate: SelectionItem | null;
  area: SelectionItem | null;
  onGovernorateChange: (item: SelectionItem) => void;
  onAreaChange: (item: SelectionItem) => void;
}

// المحافظة / المنطقة triggers and their selection drawers. Areas are only
// selectable once a governorate is chosen.
export default function LocationPickers({
  governorate,
  area,
  onGovernorateChange,
  onAreaChange,
}: LocationPickersProps) {
  const govDrawerRef = useRef<BottomSheetModal>(null);
  const areaDrawerRef = useRef<BottomSheetModal>(null);

  const filteredAreas = governorate ? AREAS[governorate.id] || [] : [];

  return (
    <>
      <View className="mb-2 w-full flex-row gap-3">
        <DrawerTrigger
          label={t('forms.governorate')}
          required
          placeholder={t('forms.chooseGovernorate')}
          value={governorate?.label}
          onPress={() => govDrawerRef.current?.present()}
        />
        <DrawerTrigger
          label={t('forms.area')}
          optional
          placeholder={t('forms.chooseArea')}
          value={area?.label}
          onPress={() => {
            if (!governorate) {
              showAlert(t('common.notice'), t('discover.alert.chooseGovernorateFirst'), [
                { text: t('common.ok') },
              ]);
              return;
            }
            areaDrawerRef.current?.present();
          }}
        />
      </View>

      <SelectionDrawer
        ref={govDrawerRef}
        title={t('forms.chooseGovernorate')}
        data={GOVERNORATES}
        onSelect={onGovernorateChange}
      />
      <SelectionDrawer
        ref={areaDrawerRef}
        title={t('forms.chooseArea')}
        data={filteredAreas}
        onSelect={onAreaChange}
      />
    </>
  );
}
