import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { TEXT_DIR } from '@/shared/utils/rtlText';

import { SectionHeader } from '../components/ClientCards';

interface ClientSectionProps<T> {
  testID: string;
  title: string;
  items: T[];
  keyOf: (item: T) => string;
  // A card; `width` is set in the overview's sideways row
  renderItem: (item: T, width?: number) => ReactNode;
  emptyText: string;
  // The overview: a sideways row of fixed-width cards and «عرض الكل»
  horizontal: boolean;
  cardWidth: number;
  onSeeAll: () => void;
  // Under the title (the request pills)
  header?: ReactNode;
  // Under the cards in the tab (the notes' «+ اضافة ملاحظة»)
  footer?: ReactNode;
}

/**
 * One block of a client's page (الطلبات / فواتير الخدمات / ملاحظات): in the
 * overview a sideways row with «عرض الكل», in its own tab a list.
 */
export default function ClientSection<T>({
  testID,
  title,
  items,
  keyOf,
  renderItem,
  emptyText,
  horizontal,
  cardWidth,
  onSeeAll,
  header,
  footer,
}: ClientSectionProps<T>) {
  return (
    <View className="gap-3">
      <View className="gap-2">
        <SectionHeader
          testID={testID}
          title={title}
          onSeeAll={horizontal ? onSeeAll : undefined}
        />
        {header}
      </View>
      {items.length === 0 ? (
        <Text
          style={TEXT_DIR}
          className="px-4 font-cairo text-[13px] text-[#6B6A6A]"
        >
          {emptyText}
        </Text>
      ) : horizontal ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        >
          {items.map((item) => (
            <View key={keyOf(item)}>{renderItem(item, cardWidth)}</View>
          ))}
        </ScrollView>
      ) : (
        <View className="gap-3 px-4">
          {items.map((item) => (
            <View key={keyOf(item)}>{renderItem(item)}</View>
          ))}
          {footer}
        </View>
      )}
    </View>
  );
}
