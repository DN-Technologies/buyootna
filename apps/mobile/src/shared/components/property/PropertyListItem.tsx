import { DimensionValue, Text, TouchableOpacity, View } from 'react-native';

import { HeartIcon } from '@/assets/icons/home/cards';
import { AreaIcon, LocationIcon, ShareIcon } from '@/assets/icons/home/property';
import { HomeIcon, PropertiesTabIcon } from '@/assets/icons/tab';
import { SafeLinearGradient } from '@/shared/components/ui/SafeLinearGradient';
import { t } from '@/shared/i18n';
import { categoryName,isHouseOrVilla as isHouseCategory } from '@/shared/utils/data/propertyCategories';
import { formatNumber } from '@/shared/utils/formatNumber';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import ExchangeYears, { hasExchangeYears } from './ExchangeYears';

export interface PropertyListItemProps {
  id?: string;
  price: number | string;
  companyName?: string;
  isFeatured?: boolean;
  categoryLabel?: string; // e.g., 'عمارة', 'شقة', 'فيلا'
  category?: string;
  type?: string;
  beds?: number;
  area: number;
  location: string;
  propertyIncome?: number | null;
  // An exchange ad's two years: «طلب 2021 مع 2023»
  requestYear?: number | null;
  requiredYear?: number | null;
  isFavorited?: boolean;
  onPress?: () => void;
  onFavorite?: () => void;
  onShare?: () => void;
  onShowDetails?: () => void;
  cardWidth?: DimensionValue;
}

export default function PropertyListItem({
  price,
  isFeatured = false,
  categoryLabel,
  category,
  type,
  beds,
  area,
  location,
  propertyIncome,
  requestYear,
  requiredYear,
  isFavorited = false,
  onPress,
  onFavorite,
  onShare,
  onShowDetails,
  cardWidth,
}: PropertyListItemProps) {
  // i18n-ok: a category value, shown through categoryName
  const displayCategory = categoryLabel || category || type || 'عمارة';
  const isHouseOrVilla = isHouseCategory(category, displayCategory);

  const formattedPrice =
    typeof price === 'number' && price > 0
      ? formatNumber(price)
      : typeof price === 'string' && !isNaN(Number(price))
        ? formatNumber(Number(price))
        : price;

  const hasPrice = Number(price) > 0;
  const hasYears = hasExchangeYears(requestYear, requiredYear);

  const handleDetailsPress = onShowDetails || onPress;

  return (
    // The text sizes, weights and spacing of عقارات السوق's card
    // (OfficeMarketCard, Figma 4494:147645), with this card's own actions
    <TouchableOpacity
      activeOpacity={0.95}
      onPress={onPress}
      className="mb-4 gap-2.5 rounded-[6px] border border-[#ECECEC] bg-[#FEFEFE] p-3"
      style={{ width: cardWidth || '100%' }}
    >
      <View className="gap-1.5">
        {/* The price on the right, «مميز» on the left */}
        <View className="min-h-5 flex-row items-center justify-between">
          {hasPrice ? (
            <View className="flex-row items-baseline gap-1">
              <Text className="font-cairo-semibold text-[22px] leading-[30px] text-[#15304D]">
                {formattedPrice}
              </Text>
              <Text className="font-cairo-bold text-[12px] leading-[30px] text-[#15304D]">
                {t('more.kwd')}
              </Text>
            </View>
          ) : hasYears ? (
            // An exchange has no price: its two years take the price's place
            <View className="min-w-0 flex-1">
              <ExchangeYears requestYear={requestYear} requiredYear={requiredYear} />
            </View>
          ) : (
            <Text
              className="font-cairo-semibold text-[18px] leading-[30px] text-[#15304D]"
              style={TEXT_DIR}
            >
              {t('stories.card.noPrice')}
            </Text>
          )}

          {isFeatured && (
            <SafeLinearGradient
              colors={['#FF8D28', '#FACC15']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              className="h-5 w-[57px] items-center justify-center rounded-br-[10px] rounded-tl-[4px] rounded-tr-[10px]"
            >
              <Text className="font-almarai text-[12px] text-[#111111]">{t('activity.ads.featured')}</Text>
            </SafeLinearGradient>
          )}
        </View>

        {/* The category, the place, the size: right to left */}
        <View className="mt-1 flex-row items-center gap-4">
          <View className="flex-row items-center gap-1 rounded-[6px] bg-[#F5F7F9] px-2 py-1">
            {isHouseOrVilla ? (
              <HomeIcon color="#111111" size={14} />
            ) : (
              <PropertiesTabIcon color="#111111" size={14} />
            )}
            <Text
              className="font-cairo-semibold text-[14px] leading-[22px] text-[#111111]"
              style={TEXT_DIR}
            >
              {categoryName(displayCategory)}
            </Text>
          </View>

          {/* Shrinks to the space left: unshrinkable, a long location ran
              past the card's edge on Android */}
          <View className="shrink flex-row items-center gap-0.5">
            <LocationIcon size={14} color="#111111" />
            <Text
              className="shrink font-cairo text-[14px] leading-[22px] text-[#111111]"
              style={TEXT_DIR}
              numberOfLines={1}
            >
              {location}
            </Text>
          </View>

          <View className="flex-row items-center gap-0.5">
            <AreaIcon size={16} color="#111111" />
            <Text
              className="font-cairo text-[14px] leading-[22px] text-[#111111]"
              style={TEXT_DIR}
            >
              {t('stories.card.area', { n: formatNumber(area ?? 200) })}
            </Text>
          </View>
        </View>

        {/* بيع: what the property earns */}
        {propertyIncome !== undefined && propertyIncome !== null && propertyIncome > 0 && (
          <View className="flex-row items-center gap-1.5 pt-[5px]">
            <Text
              className="font-cairo text-[14px] leading-[22px] text-[#111111]"
              style={TEXT_DIR}
            >
              {t('activity.favorites.income')}
            </Text>
            <View className="flex-row items-baseline gap-1">
              <Text className="font-cairo-bold text-[16px] leading-[22px] text-[#018B1B]">
                {formatNumber(propertyIncome)}
              </Text>
              <Text className="font-cairo-semibold text-[12px] leading-[22px] text-[#018B1B]">
                {t('more.kwd')}
              </Text>
            </View>
          </View>
        )}

        {/* Exchange with a price too: its years under the facts */}
        {hasPrice && (
          <ExchangeYears
            className="pt-0.5"
            requestYear={requestYear}
            requiredYear={requiredYear}
          />
        )}
      </View>

      {/* «عرض تفاصيل» on the right, then share and the heart. Cairo needs
          a 22px line at 14px, or the words are cut (owner) */}
      <View className="flex-row items-center pt-1" style={{ gap: 10 }}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleDetailsPress}
          className="h-9 flex-1 items-center justify-center rounded-[14px] bg-[#F9FAFE] px-4"
        >
          <Text className="font-cairo-semibold text-[14px] leading-[22px] text-[#15304D]">
            {t('activity.favorites.details')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onShare}
          accessibilityLabel={t('stories.share')}
          className="h-8 w-8 items-center justify-center rounded-[8px]"
        >
          <ShareIcon color="#111111" size={18} />
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onFavorite}
          accessibilityLabel={isFavorited ? t('officeApp.market.unfavorite') : t('officeApp.market.favorite')}
          className="h-8 w-8 items-center justify-center"
        >
          <HeartIcon
            color={isFavorited ? '#BA0003' : '#111111'}
            size={20}
            filled={isFavorited}
          />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}
