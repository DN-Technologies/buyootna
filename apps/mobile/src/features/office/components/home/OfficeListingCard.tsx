import { Feather, Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import {
  I18nManager,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { NO_IMAGE_SOURCE } from '@/constants/images';
import { SafeLinearGradient } from '@/shared/components/ui/SafeLinearGradient';
import { t } from '@/shared/i18n';
import { formatNumber } from '@/shared/utils/formatNumber';
import {
  formatArabicDate,
  getArabicCategoryLabel,
  getArabicTypeLabel,
} from '@/shared/utils/helpers/property';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { OfficeDashboardListing } from '../../types';

const CARD_WIDTH = 247;
const IMAGE_HEIGHT = 163;

interface OfficeListingCardProps {
  listing: OfficeDashboardListing;
  onPress?: () => void;
  onManagePress?: () => void;
  // The office's only ad fills the row (owner); the photo keeps its shape
  width?: number;
}

// "التمييز نشط حتى 25 مايو" while a paid feature runs, else just "مميز"
export function featuredBadgeLabel(
  listing: Pick<OfficeDashboardListing, 'isFeatured' | 'featuredUntil'>,
): string | null {
  if (!listing.isFeatured) return null;
  if (!listing.featuredUntil) return t('activity.ads.featured');
  const until = formatArabicDate(listing.featuredUntil).replace(/ \d{4}$/, '');
  return until ? t('officeApp.home.featuredUntil', { date: until }) : t('activity.ads.featured');
}

// RTL: the icon (first) on the right of its count
function Stat({ value, icon }: { value: number; icon: React.ReactNode }) {
  return (
    <View className="min-h-5 flex-row items-center gap-1.5">
      {icon}
      <Text
        className="font-cairo text-[14px] text-[#6B6A6A]"
        style={TEXT_DIR}
      >
        {value}
      </Text>
    </View>
  );
}

export default function OfficeListingCard({
  listing,
  onPress,
  onManagePress,
  width = CARD_WIDTH,
}: OfficeListingCardProps) {
  const imageHeight = Math.round((IMAGE_HEIGHT * width) / CARD_WIDTH);
  const [activeIndex, setActiveIndex] = useState(0);
  const images = listing.images.length ? listing.images : [null];
  const title = [
    getArabicCategoryLabel(listing.category),
    getArabicTypeLabel(listing.type),
  ]
    .filter(Boolean)
    .join(' ');
  const badge = featuredBadgeLabel(listing);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const raw = Math.round(event.nativeEvent.contentOffset.x / width);
    // In RTL the first photo sits at the largest raw offset
    const last = images.length - 1;
    const index = I18nManager.isRTL ? last - raw : raw;
    setActiveIndex(Math.min(Math.max(index, 0), last));
  };

  return (
    <View className="rounded-[4px]" style={{ width, elevation: 1 }}>
      <View style={{ height: imageHeight }} className="overflow-hidden rounded-[2px] bg-gray-100">
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
        >
          {images.map((uri, index) => (
            <TouchableOpacity
              key={index}
              activeOpacity={0.95}
              onPress={onPress}
              accessibilityRole="button"
              accessibilityLabel={title}
            >
              <Image
                source={uri ? { uri } : NO_IMAGE_SOURCE}
                style={{ width, height: imageHeight }}
                contentFit="cover"
                cachePolicy="memory-disk"
              />
            </TouchableOpacity>
          ))}
        </ScrollView>

        {badge && (
          <View className="absolute right-3 top-2.5" pointerEvents="none">
            <SafeLinearGradient
              colors={['#FF8D28', '#FACC15']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              className="h-5 items-center justify-center rounded-br-[10px] rounded-tl-[8px] rounded-tr-[10px] px-2"
            >
              <Text
                className="font-almarai text-[12px] text-[#111111]"
                style={TEXT_DIR}
              >
                {badge}
              </Text>
            </SafeLinearGradient>
          </View>
        )}

        {images.length > 1 && (
          <View
            className="absolute left-0 right-0 flex-row items-center justify-center gap-1"
            style={{ top: 133 }}
            pointerEvents="none"
          >
            {images.map((_, index) => (
              <View
                key={index}
                className={`h-1.5 rounded-full ${
                  index === activeIndex ? 'w-3.5 bg-white' : 'w-1.5 bg-white/60'
                }`}
              />
            ))}
          </View>
        )}
      </View>

      {/* The details panel rises over the photo's bottom edge */}
      <View
        className="items-start gap-1 rounded-b-[2px] rounded-t-[6px] border border-[#ECECEC] bg-[#FEFEFE] p-3"
        style={{ marginTop: -18 }}
      >
        <Text
          className="font-cairo text-[14px] text-[#111111]"
          style={TEXT_DIR}
          numberOfLines={1}
        >
          {title}
        </Text>

        <View className="mt-1.5 flex-row items-end gap-0.5 pb-1">
          {listing.price !== null ? (
            <>
              <Text className="font-cairo-semibold text-[22px] leading-[32px] text-[#15304D]">
                {formatNumber(listing.price)}
              </Text>
              <Text className="font-cairo-semibold text-[12px] text-[#15304D]">
                {t('more.kwd')}
              </Text>
            </>
          ) : (
            <Text
              className="font-cairo-semibold text-[18px] leading-[26px] text-[#15304D]"
              style={TEXT_DIR}
            >
              {t('discover.property.noPrice')}
            </Text>
          )}
        </View>

        <View className="flex-row items-center gap-5">
          <Stat
            value={listing.views}
            icon={<Ionicons name="eye-outline" size={16} color="#6B6A6A" />}
          />
          <Stat
            value={listing.favoritesCount}
            icon={<Ionicons name="heart-outline" size={16} color="#6B6A6A" />}
          />
          <Stat
            value={listing.chatsCount}
            icon={<Feather name="message-square" size={15} color="#6B6A6A" />}
          />
        </View>

        <TouchableOpacity
          onPress={onManagePress || onPress}
          activeOpacity={0.8}
          className="mt-1 h-8 w-full items-center justify-center rounded-[8px] bg-[#F5F7F9]"
          accessibilityRole="button"
          accessibilityLabel={t('officeApp.home.manageAd')}
        >
          <Text
            className="font-cairo-semibold text-[14px] text-[#15304D]"
            style={TEXT_DIR}
          >
            {t('officeApp.home.manageAd')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
