import { Image } from 'expo-image';
import { Text, TouchableOpacity, View } from 'react-native';

import type { MapPinType } from '@/features/individual/services/map.service';
import { serviceName } from '@/shared/data/serviceCatalog';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

const ICONS: Record<MapPinType, number> = {
  sell: require('@/assets/icons/map/empty-sale.svg'),
  rent: require('@/assets/icons/map/empty-rent.svg'),
  exchange: require('@/assets/icons/map/empty-exchange.svg'),
  company: require('@/assets/icons/map/empty-company.svg'),
};

/** The line on each tab's empty card (Figma 211:50254, 50270, 50285, 50262). */
export function emptyMessage(category: MapPinType, specialty?: string): string {
  switch (category) {
    case 'rent':
      return t('discover.map.emptyRent');
    case 'exchange':
      return t('discover.map.emptyExchange');
    case 'company':
      return t('discover.map.emptyCompanies', { specialty: specialty ? ` ${serviceName(specialty)}` : '' });
    default:
      return t('discover.map.emptySale');
  }
}

interface EmptySearchSheetProps {
  activeCategory: MapPinType;
  // شركات: the specialty searched for («تصميم هندسي»)
  specialty?: string;
  onModifyFilters: () => void;
  onShowAll: () => void;
}

/**
 * Nothing here (Figma 211:49972): the tab's icon and line, then
 * «تعديل الفلاتر» and «عرض كل العقارات».
 */
export function EmptySearchSheet({
  activeCategory,
  specialty,
  onModifyFilters,
  onShowAll,
}: EmptySearchSheetProps) {
  return (
    <View
      testID="map-empty-card"
      className="mx-4 rounded-[8px] bg-white px-3 py-3"
      style={{
        gap: 12,
        shadowColor: '#212529',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
        elevation: 3,
      }}
    >
      <View className="flex-row items-center" style={{ gap: 8 }}>
        <Image
          source={ICONS[activeCategory] ?? ICONS.sell}
          style={{ width: 16, height: 16 }}
        />
        <Text
          className="flex-1 font-cairo-medium text-[14px] leading-[21px] text-[#111111]"
          style={TEXT_DIR}
        >
          {emptyMessage(activeCategory, specialty)}
        </Text>
      </View>
      <View className="flex-row items-center" style={{ gap: 24 }}>
        <TouchableOpacity testID="map-empty-modify" activeOpacity={0.7} onPress={onModifyFilters}>
          <Text className="font-cairo-bold text-[13px] leading-[20px] text-[#15304D]">{t('discover.map.editFilters')}</Text>
        </TouchableOpacity>
        <TouchableOpacity testID="map-empty-show-all" activeOpacity={0.7} onPress={onShowAll}>
          <Text className="font-cairo-bold text-[13px] leading-[20px] text-[#111111]">{t('discover.map.showAll')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
