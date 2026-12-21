import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Text, TouchableOpacity, View, type ViewStyle } from 'react-native';

import { companyService } from '@/shared/api/company.service';
import { propertiesService } from '@/shared/api/properties.service';
import { SafeImage } from '@/shared/components/ui/SafeImage';
import { useFavorites } from '@/shared/hooks/properties/useFavorites';
import { useProviderFavorites } from '@/shared/hooks/providers/useProviderFavorites';
import { t } from '@/shared/i18n';
import { DEFAULT_AVATARS } from '@/shared/utils/defaultProfileImages';
import { formatNumber } from '@/shared/utils/formatNumber';
import { getArabicCategoryLabel, getArabicTypeLabel } from '@/shared/utils/helpers/property';
import { INPUT_ALIGN_CLASS, LAYOUT_DIR, TEXT_DIR } from '@/shared/utils/rtlText';

const HEART = require('@/assets/icons/map/heart.svg');
const BATH = require('@/assets/icons/map/bath.svg');
const BED = require('@/assets/icons/map/bed.svg');
const LOCATION = require('@/assets/icons/map/location.svg');

// Figma Shadow/Low
// RTL: the first child (the photo) sits on the right, as in the design
const CARD = 'mx-4 flex-row overflow-hidden rounded-[2px] bg-white';
const CARD_SHADOW = {
  shadowColor: '#212529',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.06,
  shadowRadius: 2,
  elevation: 3,
} as const;

function Heart({ on, onPress, testID }: { on: boolean; onPress: () => void; testID: string }) {
  return (
    <TouchableOpacity testID={testID} onPress={onPress} hitSlop={8} accessibilityLabel={t('activity.favorites.title')}>
      <Image
        source={HEART}
        style={{ width: 24, height: 24 }}
        tintColor={on ? '#D12121' : undefined}
      />
    </TouchableOpacity>
  );
}

function CardShell({ children, onPress, testID }: { children: React.ReactNode; onPress: () => void; testID: string }) {
  return (
    <TouchableOpacity testID={testID} activeOpacity={0.9} onPress={onPress} className={CARD} style={[CARD_SHADOW, { minHeight: 126 }]}>
      {children}
    </TouchableOpacity>
  );
}

function Loading({ testID }: { testID: string }) {
  return (
    <View testID={testID} className={`${CARD} h-[126px] items-center justify-center`} style={CARD_SHADOW}>
      <ActivityIndicator color="#15304D" />
    </View>
  );
}

// The heart at the row's end, the price or name at its start. The row itself
// is always left to right, so nothing in it is swapped by React Native
const TOP_ROW: ViewStyle = {
  direction: 'ltr',
  flexDirection: LAYOUT_DIR === 'rtl' ? 'row' : 'row-reverse',
};
const TOP_ROW_START = INPUT_ALIGN_CLASS;

/** «د.ك» small, then the amount (Figma: 12 / 22 semibold navy). */
function Price({ value }: { value: number }) {
  return (
    <View className="flex-row items-end" style={{ direction: 'ltr', gap: 2 }}>
      <Text className="font-cairo-semibold text-[12px] leading-[20px] text-[#15304D]" style={{ marginBottom: 4 }}>{t('more.kwd')}</Text>
      <Text className="font-cairo-semibold text-[22px] leading-[32px] text-[#15304D]">{formatNumber(value)}</Text>
    </View>
  );
}

/**
 * The listing under a tapped pin (Figma 211:51227, and 211:50938 for a
 * «بدل»): its photo with «مميز», price, advertiser, what it is, rooms and
 * where. Loaded from the listing itself, never placeholder text.
 */
export function PropertyPreviewCard({ propertyId }: { propertyId: string }) {
  const router = useRouter();
  const { isFavorited, toggleFavorite } = useFavorites();
  const { data: p, isLoading } = useQuery({
    queryKey: ['map-preview', 'property', propertyId],
    queryFn: () => propertiesService.getPropertyById(propertyId),
  });
  if (isLoading || !p) return <Loading testID="map-card-loading" />;

  const exchange = p.type === 'EXCHANGE';
  const what = `${getArabicCategoryLabel(p.category)} ${getArabicTypeLabel(p.type)}`.trim();
  // The API sends the size as areaSize (older payloads: area)
  const size = p.areaSize ?? p.area;

  return (
    <CardShell testID="map-card-property" onPress={() => router.push(`/property/${p.id}`)}>
      <View className="w-[117px]">
        <SafeImage source={{ uri: p.images?.[0] }} style={{ width: 117, height: '100%' }} contentFit="cover" />
        {p.isFeatured ? (
          <View
            testID="map-card-featured"
            className="absolute left-[3px] top-[3px] h-5 w-12 items-center justify-center rounded-r-[10px] rounded-tl-[4px] bg-[#FACC15]"
          >
            <Text className="font-cairo text-[12px] leading-[14px] text-[#111111]">{t('activity.ads.featured')}</Text>
          </View>
        ) : null}
      </View>
      <View className="flex-1 justify-center p-3" style={{ gap: 6 }}>
        <View className="items-center justify-between" style={TOP_ROW}>
          <Heart testID="map-card-heart" on={isFavorited(p.id)} onPress={() => toggleFavorite(p.id)} />
          {p.price != null ? <Price value={p.price} /> : null}
        </View>
        <Text numberOfLines={1} className="font-cairo text-[12px] leading-[14px] text-[#111111]" style={TEXT_DIR}>
          {p.host?.name}
        </Text>
        <View className="flex-row items-center" style={{ gap: 10 }}>
          <Text className="font-cairo text-[14px] leading-[21px] text-[#111111]">
            {size != null ? t('discover.map.sizeLine', { what, size: formatNumber(size) }) : what}
          </Text>
          {exchange ? (
            p.requestYear && p.requiredYear ? (
              <>
                <View className="h-[18px] w-px bg-[#D7D7D7]" />
                <Text className="font-cairo-medium text-[12px] text-[#111111]">{t('discover.map.years', { request: p.requestYear, required: p.requiredYear })}</Text>
              </>
            ) : null
          ) : (
            <>
              {p.beds != null ? (
                <>
                  <View className="h-[18px] w-px bg-[#D7D7D7]" />
                  <View className="flex-row items-center" style={{ gap: 4 }}>
                    <Image source={BED} style={{ width: 18, height: 18 }} />
                    <Text className="font-cairo-medium text-[12px] text-[#111111]">{p.beds}</Text>
                  </View>
                </>
              ) : null}
              {p.baths != null ? (
                <>
                  <View className="h-[18px] w-px bg-[#D7D7D7]" />
                  <View className="flex-row items-center" style={{ gap: 4 }}>
                    <Image source={BATH} style={{ width: 18, height: 18 }} />
                    <Text className="font-cairo-medium text-[12px] text-[#111111]">{p.baths}</Text>
                  </View>
                </>
              ) : null}
            </>
          )}
        </View>
        <View className="flex-row items-center" style={{ gap: 2 }}>
          <Image source={LOCATION} style={{ width: 16, height: 16 }} />
          <Text numberOfLines={1} className="flex-1 font-cairo text-[14px] leading-[21px] text-[#6B6A6A]" style={TEXT_DIR}>
            {p.location}
          </Text>
        </View>
      </View>
    </CardShell>
  );
}

/**
 * The company under a tapped pin (Figma 211:50645): its logo, name, what it
 * does, where it works and how many projects it completed.
 */
export function CompanyPreviewCard({ companyId }: { companyId: string }) {
  const router = useRouter();
  const { isFavorited, toggleFavorite } = useProviderFavorites();
  const { data: c, isLoading } = useQuery({
    queryKey: ['map-preview', 'company', companyId],
    queryFn: () => companyService.getCompanyDetails(companyId),
  });
  if (isLoading || !c) return <Loading testID="map-card-loading" />;

  const services = (c.services ?? [])
    .map((s) => s.title)
    .filter(Boolean)
    .slice(0, 3)
    .join(' • ');

  return (
    <CardShell testID="map-card-company" onPress={() => router.push(`/company/${c.id}` as never)}>
      <View className="w-[117px] items-center justify-center bg-[#F9FAFE]">
        <SafeImage source={c.logoUrl ? { uri: c.logoUrl } : DEFAULT_AVATARS.COMPANY} style={{ width: 117, height: '100%' }} contentFit="cover" />
      </View>
      <View className="flex-1 justify-center p-3" style={{ gap: 6 }}>
        <View className="items-center justify-between" style={TOP_ROW}>
          <Heart testID="map-card-heart" on={isFavorited(c.id)} onPress={() => toggleFavorite(c.id)} />
          <Text numberOfLines={1} className={`flex-1 ${TOP_ROW_START} font-cairo-semibold text-[16px] leading-[24px] text-[#111111]`}>
            {c.name}
          </Text>
        </View>
        <Text numberOfLines={1} className="font-cairo text-[12px] leading-[14px] text-[#6B6A6A]" style={TEXT_DIR}>
          {services || c.specialty || ''}
        </Text>
        <View className="mt-1 flex-row items-center justify-between border-t border-[#ECECEC] pt-2">
          <View>
            <Text numberOfLines={1} className="font-cairo-medium text-[13px] leading-[18px] text-[#111111]">
              {c.location || t('discover.map.allAreas')}
            </Text>
            <Text className="font-cairo text-[11px] leading-[14px] text-[#6B6A6A]">{t('discover.coverage')}</Text>
          </View>
          <View className="h-8 w-px bg-[#ECECEC]" />
          <View className="items-center">
            <Text className="font-cairo-semibold text-[13px] leading-[18px] text-[#111111]">{`${c.projectsCount}+`}</Text>
            <Text className="font-cairo text-[11px] leading-[14px] text-[#6B6A6A]">{t('activity.favorites.projects')}</Text>
          </View>
        </View>
      </View>
    </CardShell>
  );
}
