import { Feather } from '@expo/vector-icons';
import { Text, View } from 'react-native';

import {
  AreaIcon,
  BathIcon,
  BedIcon,
  FloorIcon,
  LicenseIcon,
  LocationIcon,
  RequestIcon,
} from '@/assets/icons/home/property';
import { SafeLinearGradient as LinearGradient } from '@/shared/components/ui/SafeLinearGradient';
import { t } from '@/shared/i18n';
import { formatNumber } from '@/shared/utils/formatNumber';

export interface PropertyOverviewProps {
  type: 'SALE' | 'RENT' | 'EXCHANGE';
  title: string;
  price: number;
  isFeatured?: boolean;
  timeAgo: string;
  views: number;
  area: number;
  location: string;
  // Sale/Rent specific
  // null/undefined: the category has none (land, farm), so it isn't shown
  floor?: number | null;
  beds?: number | null;
  baths?: number | null;
  // Exchange specific
  requestYear?: string;
  requiredYear?: string;
  licenseNumber?: string;
}

export default function PropertyOverview({
  type,
  title,
  price,
  isFeatured = false,
  timeAgo,
  views,
  area,
  location,
  floor,
  beds,
  baths,
  requestYear,
  requiredYear,
  licenseNumber,
}: PropertyOverviewProps) {
  return (
    <View className="bg-white px-5 pt-5 pb-2">
      {/* -- Badges & Meta (Time/Views) --- */}
      <View className="flex-row items-start justify-between">
        {/* -- Price & Title --- */}
        <View className="flex-1 items-start gap-1">
          {/*  Title */}
          <Text className="font-cairo-semibold text-base text-[#111111]">
            {title}
          </Text>
          {/*  Price, right under the title (Hidden for Exchange) */}
          {type !== 'EXCHANGE' ? (
            <View className="mt-1 items-start">
              {price > 0 ? (
                <Text
                  testID="property-overview-price"
                  className="font-cairo-bold text-[26px] leading-[38px] text-[#15304D]"
                >
                  {formatNumber(price)}{' '}
                  <Text className="font-cairo text-sm text-[#6B6A6A]">
                    {t('more.kwd')} {type === 'RENT' && t('sharedUi.property.perMonth')}
                  </Text>
                </Text>
              ) : (
                <Text className="font-cairo-bold text-xl leading-[30px] text-[#15304D]">
                  {t('stories.card.noPrice')}
                </Text>
              )}
            </View>
          ) : (
            <View />
          )}
          {licenseNumber && (
            <View className="mt-1 flex-row items-center gap-1.5">
              <LicenseIcon color="#15304D" size={16} />
              <Text className="font-cairo-semibold text-[13px] text-[#15304D]">
                {t('auth.business.licenseNumber')} {licenseNumber}
              </Text>
            </View>
          )}
        </View>

        <View className="mb-3 items-end gap-3">
          {/*  Badges */}
          <View className="flex-row">
            {isFeatured && (
              <LinearGradient
                colors={['#FF8D28', '#FACC15']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={{
                  width: 65,
                  height: 20,
                  borderTopLeftRadius: 8,
                  borderTopRightRadius: 10,
                  borderBottomRightRadius: 10,
                  borderBottomLeftRadius: 0,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <Text className="font-almarai text-[12px] leading-[14.4px] text-[#111111]">
                  {t('activity.ads.featured')}
                </Text>
              </LinearGradient>
            )}
          </View>
          {/*  Meta */}
          <View className="flex-row items-center">
            <Text className="mr-1 font-cairo-semibold text-xs text-[#6B6A6A]">
              {timeAgo} -
            </Text>
            <Feather
              name="eye"
              size={12}
              color="#6B6A6A"
              className="relative -top-0.5"
            />
            <Text className="ml-1 font-cairo-semibold text-xs text-[#6B6A6A]">
              {views}
            </Text>
          </View>
        </View>
      </View>

      {/* ---  DYNAMIC Specs Row --- */}
      <View className="mb-5 mt-2 flex-row items-center">
        {type === 'EXCHANGE' ? (
          // EXCHANGE SPECS (سنة الطلب / السنة المطلوبة)
          <>
            <View className="flex-row items-center gap-1.5">
              <RequestIcon color="#15304D" size={16} />
              <Text className="font-cairo-semibold text-sm leading-[20px] text-[#111111]">
                {t('bstories.matching.criterionLabel.years')} {requestYear}
              </Text>
            </View>

            <View className="mx-4 h-4 w-[1px] bg-gray-300" />

            <View className="flex-row items-center gap-1.5">
              <RequestIcon color="#15304D" size={16} />
              <Text className="font-cairo-semibold text-sm leading-[20px] text-[#111111]">
                {t('discover.filter.requiredYear')} {requiredYear}
              </Text>
            </View>
          </>
        ) : (
          // SALE/RENT SPECS (حمام / غرف / دور)
          <>
            {floor !== undefined && floor !== null && (
              <>
                <View className="flex-row items-center gap-1.5">
                  <FloorIcon color="#15304D" size={16} />
                  <Text className="font-cairo-semibold text-sm leading-[20px] text-[#111111]">
                    {t('sharedUi.property.floors', { count: Number(floor) })}
                  </Text>
                </View>
                <View className="mx-4 h-4 w-[1px] bg-gray-300" />
              </>
            )}

            {beds !== undefined && beds !== null && (
              <>
                <View className="flex-row items-center gap-1.5">
                  <BedIcon color="#15304D" size={18} />
                  <Text className="font-cairo-semibold text-sm leading-[20px] text-[#111111]">
                    {t('sharedUi.property.beds', { count: Number(beds) })}
                  </Text>
                </View>
                <View className="mx-4 h-4 w-[1px] bg-gray-300" />
              </>
            )}

            {baths !== undefined && baths !== null && (
              <View className="flex-row items-center gap-1.5">
                <BathIcon color="#15304D" size={16} />
                <Text className="font-cairo-semibold text-sm leading-[20px] text-[#111111]">
                  {t('sharedUi.property.baths', { count: Number(baths) })}
                </Text>
              </View>
            )}
          </>
        )}
      </View>

      {/* --- Area & Location --- */}
      <View className="gap-2.5">
        {area ? (
          <View className="flex-row items-center gap-1.5">
            <AreaIcon color="#15304D" size={16} />
            <Text className="font-cairo-semibold text-sm text-[#111111]">
              {t('sharedUi.property.areaSize', { n: area })}
            </Text>
          </View>
        ) : null}

        {location ? (
          <View className="flex-row items-center gap-1.5">
            <LocationIcon color="#15304D" size={14} />
            <Text className="font-cairo-semibold text-sm text-[#111111]">
              {location}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

