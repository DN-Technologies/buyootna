import { Ionicons } from '@expo/vector-icons';

export interface HomeServiceChip {
  id: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}

// i18n-ok: sample data
export const HOME_SERVICE_CHIPS_MOCK: HomeServiceChip[] = [
  {
    id: '1',
    // i18n-ok: a sample
    label: 'مكاتب هندسية',
    icon: 'business-outline',
  },
  {
    id: '2',
    // i18n-ok: a sample
    label: 'الأثاث',
    icon: 'bed-outline',
  },
  {
    id: '3',
    // i18n-ok: a sample
    label: 'شبكات نت',
    icon: 'wifi-outline',
  },
  {
    id: '4',
    // i18n-ok: a sample
    label: 'التكييف',
    icon: 'snow-outline',
  },
  {
    id: '5',
    // i18n-ok: a sample
    label: 'مقاولات',
    icon: 'construct-outline',
  },
];
