import { View } from 'react-native';

import DrawerTrigger from '@/shared/components/filters/DrawerTrigger';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';

interface SelectionItem {
  id: string;
  label: string;
}

interface PropertyLocationRowProps {
  governorate: SelectionItem | null;
  area: SelectionItem | null;
  isEdit: boolean;
  onPressGovernorate: () => void;
  onPressArea: () => void;
}

export default function PropertyLocationRow({
  governorate,
  area,
  isEdit,
  onPressGovernorate,
  onPressArea,
}: PropertyLocationRowProps) {
  return (
    <View className="w-full flex-row" style={{ gap: 8 }}>
      <DrawerTrigger
        label={t('forms.governorate')}
        placeholder={t('forms.chooseGovernorate')}
        value={governorate?.label}
        onPress={onPressGovernorate}
        required={true}
        size="lg"
        disabled={isEdit && !!governorate}
        locked={isEdit && !!governorate}
      />
      <DrawerTrigger
        label={t('forms.area')}
        placeholder={t('forms.chooseArea')}
        value={area?.label}
        onPress={() => {
          if (!governorate) {
            showAlert(t('common.notice'), t('discover.alert.chooseGovernorateFirst'), [
              { text: t('common.ok') },
            ]);
            return;
          }
          onPressArea();
        }}
        required={true}
        size="lg"
        disabled={isEdit && !!area}
        locked={isEdit && !!area}
      />
    </View>
  );
}
