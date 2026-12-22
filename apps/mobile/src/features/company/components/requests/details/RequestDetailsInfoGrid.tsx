import { Text, View } from 'react-native';

import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { LocationPinSmallIcon, WalletSmallIcon } from '../icons';
import { DocumentOfferIcon, PublishClockIcon } from './icons';

export interface RequestDetailsInfoGridProps {
  location: string;
  priceRange?: string;
  publishTime?: string;
  // العروض: how many offers the request has (the company sees its own)
  offersCount?: number;
}

/**
 * «الموقع» shows the area alone: a request's location is «المحافظة -
 * المنطقة» (the form's two pickers), and the whole of it ran into
 * «الميزانية» (owner). One picked on the map, with no « - », shows as is.
 */
export function requestArea(location: string): string {
  const parts = location.split(' - ');
  return (parts[parts.length - 1] ?? '').trim() || location;
}

const offersLabel = (count: number) =>
  t('companyApp.requests.offers', { count });

export default function RequestDetailsInfoGrid({
  location,
  priceRange = t('companyApp.unspecified'),
  publishTime = '',
  offersCount = 0,
}: RequestDetailsInfoGridProps) {
  return (
    <View className="rounded-[12px] bg-[#F9FAFE] p-3.5">
      {/* Row 1 (RTL: Child 0 is Visual Right Location, Child 1 is Visual Left Budget) */}
      <View className="flex-row items-center justify-between">
        {/* Child 0 (Visual Right): Location */}
        <View className="flex-1 flex-row items-center gap-2.5">
          <View className="size-[26px] items-center justify-center rounded-full bg-[#DEE3E8]">
            <LocationPinSmallIcon size={14} color="#15304D" />
          </View>
          {/* flex-1: its own half, so a long value is cut, not run over
              the next cell */}
          <View className="flex-1">
            <Text
              className="font-cairo-semibold text-[12px] text-[#A0A0A0]"
              style={TEXT_DIR}
            >
              {t('companyApp.requests.location')}
            </Text>
            <Text
              testID="request-details-location-val"
              className="mt-0.5 font-cairo-semibold text-[13px] text-[#111111]"
              style={TEXT_DIR}
              numberOfLines={1}
            >
              {requestArea(location)}
            </Text>
          </View>
        </View>

        {/* Child 1 (Visual Left): Budget */}
        <View className="flex-1 flex-row items-center gap-2.5">
          <View className="size-[26px] items-center justify-center rounded-full bg-[#DEE3E8]">
            <WalletSmallIcon size={14} color="#15304D" />
          </View>
          <View className="flex-1">
            <Text
              className="font-cairo-semibold text-[12px] text-[#A0A0A0]"
              style={TEXT_DIR}
            >
              {t('companyApp.requests.budget')}
            </Text>
            <Text
              testID="request-details-price-val"
              className="mt-0.5 font-cairo-semibold text-[13px] text-[#111111]"
              style={{ writingDirection: 'ltr' }}
              numberOfLines={1}
            >
              {priceRange}
            </Text>
          </View>
        </View>
      </View>

      {/* Divider */}
      <View className="my-3 h-px w-full bg-[#ECECEC]" />

      {/* Row 2 (RTL: Child 0 is Visual Right Publish Date, Child 1 is Visual Left Offers) */}
      <View className="flex-row items-center justify-between">
        {/* Child 0 (Visual Right): Publish Time */}
        <View className="flex-1 flex-row items-center gap-2.5">
          <View className="size-[26px] items-center justify-center rounded-full bg-[#DEE3E8]">
            <PublishClockIcon size={14} color="#15304D" />
          </View>
          <View>
            <Text
              className="font-cairo-semibold text-[12px] text-[#A0A0A0]"
              style={TEXT_DIR}
            >
              {t('companyApp.requests.published')}
            </Text>
            <Text
              testID="request-details-publish-time-val"
              className="mt-0.5 font-cairo-semibold text-[13px] text-[#111111]"
              style={TEXT_DIR}
              numberOfLines={1}
            >
              {publishTime}
            </Text>
          </View>
        </View>

        {/* Child 1 (Visual Left): العروض */}
        <View className="flex-1 flex-row items-center gap-2.5">
          <View className="size-[26px] items-center justify-center rounded-full bg-[#DEE3E8]">
            <DocumentOfferIcon size={14} color="#15304D" />
          </View>
          <View>
            <Text
              className="font-cairo-semibold text-[12px] text-[#A0A0A0]"
              style={TEXT_DIR}
            >
              {t('companyApp.requests.offersTitle')}
            </Text>
            <Text
              testID="request-details-offer-type-val"
              className="mt-0.5 font-cairo-semibold text-[13px] text-[#111111]"
              style={TEXT_DIR}
              numberOfLines={1}
            >
              {offersLabel(offersCount)}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
