import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import {
  CardAttachIcon,
  CardPinIcon,
  CardWalletIcon,
} from '@/assets/icons/company-home';
import { serviceName } from '@/shared/data/serviceCatalog';
import { t } from '@/shared/i18n';
import { areaOfLocation } from '@/shared/utils/location';
import { CONTENT_TEXT, TEXT_DIR } from '@/shared/utils/rtlText';

import type {
  CompanyRequestItem,
  RequestStatus,
} from '../requests/types';

// Figma card: 257px of text plus 14px of padding on each side
const CARD_WIDTH = 285;

interface CompanyRequestCardProps {
  request: CompanyRequestItem;
  variant?: 'company' | 'public';
  onDetails: (request: CompanyRequestItem) => void;
  onReply: (request: CompanyRequestItem) => void;
  // The chat is being opened: a spinner in place of the label
  isReplying?: boolean;
}

interface Badge {
  label: string;
  bgClass: string;
  textClass: string;
}

const STATUS_BADGES: Record<RequestStatus, Badge> = {
  pending: {
    label: t('companyApp.status.pending'),
    bgClass: 'bg-[#FFF9DA]',
    textClass: 'text-[12px] text-[#B97500]',
  },
  responded: {
    label: t('companyApp.status.replied'),
    bgClass: 'bg-[#EFF8FF]',
    textClass: 'text-[12px] text-[#1849A9]',
  },
  accepted: {
    label: t('companyApp.status.accepted'),
    bgClass: 'bg-[#E1EFEC]',
    textClass: 'text-[10px] text-[#15A72B]',
  },
  rejected: {
    label: t('companyApp.status.rejected'),
    bgClass: 'bg-[#FBE9E9]',
    textClass: 'text-[12px] text-[#9C1E28]',
  },
};

const PUBLIC_BADGE: Badge = {
  label: t('companyApp.status.forYou'),
  bgClass: 'bg-[#E1EFEC]',
  textClass: 'text-[10px] text-[#15A72B]',
};

const META_TEXT = 'font-cairo-medium text-[12px] leading-[16px] text-[#6B6A6A]';

/**
 * A request on the company home (Figma 4410:164111 / 4410:164258). Requests
 * sent to this company show their status and "الرد"; public ones are tagged
 * "مناسبة لك" and offer "ارسال عرض".
 */
export default function CompanyRequestCard({
  request,
  variant = 'company',
  onDetails,
  onReply,
  isReplying = false,
}: CompanyRequestCardProps) {
  const badge =
    variant === 'company'
      ? (STATUS_BADGES[request.status] ?? STATUS_BADGES.pending)
      : PUBLIC_BADGE;

  return (
    <View
      testID={`home-request-card-${request.id}`}
      style={{ width: CARD_WIDTH }}
      className="overflow-hidden rounded-[6px] border border-[#ECECEC] bg-[#FEFEFE]"
    >
      <View className="gap-1 px-[14px] pb-[6px] pt-[14px]">
        {/* Title and client on the right, the tag on the left */}
        <View className="flex-row items-start justify-between gap-2">
          <View className="flex-1 items-start">
            <Text
              className="font-cairo-semibold text-[15px] leading-[22px] text-[#111111]"
              style={{ ...TEXT_DIR, letterSpacing: -0.408 }}
              numberOfLines={1}
            >
              {serviceName(request.title)}
            </Text>
            <Text
              className="py-1 font-cairo-medium text-[12px] leading-[16px] text-[#111111]"
              style={TEXT_DIR}
              numberOfLines={1}
            >
              {request.clientName}
            </Text>
          </View>
          {/* No negative letterSpacing on the tag: iOS measures the Arabic
              word narrower than it draws and clipped "مناسبة لك" (QA) */}
          <View
            testID={`home-request-badge-${request.id}`}
            className={`h-5 shrink-0 items-center justify-center rounded-br-[8px] rounded-tl-[8px] rounded-tr-[8px] px-2 ${badge.bgClass}`}
          >
            <Text
              className={`font-almarai-regular ${badge.textClass}`}
              style={TEXT_DIR}
              numberOfLines={1}
            >
              {badge.label}
            </Text>
          </View>
        </View>

        <View className="gap-[6px]">
          {/* Area on the right, budget after it */}
          <View className="flex-row items-center gap-5">
            <View className="w-[114px] flex-row items-center gap-[5px] py-[2px]">
              <View className="h-[14px] w-[14px] items-center justify-center">
                <CardPinIcon />
              </View>
              <Text
                className={`shrink ${META_TEXT}`}
                style={TEXT_DIR}
                numberOfLines={1}
              >
                {areaOfLocation(request.location)}
              </Text>
            </View>
            <View className="flex-1 flex-row items-center gap-[5px] py-[2px]">
              <View className="h-[14px] w-[14px] items-center justify-center">
                <CardWalletIcon />
              </View>
              <Text className={`shrink ${META_TEXT}`} numberOfLines={1}>
                {request.priceRange || t('companyApp.notSet')}
              </Text>
            </View>
          </View>

          <View className="h-px w-full bg-[#ECECEC]" />

          <Text
            className={META_TEXT}
            style={CONTENT_TEXT}
            numberOfLines={2}
          >
            {request.description}
          </Text>

          <View className="flex-row items-center gap-[5px] py-[2px]">
            <CardAttachIcon />
            <Text className={META_TEXT} style={TEXT_DIR}>
              {t('common.count.attachments', { count: request.attachmentsCount })}
            </Text>
          </View>
        </View>
      </View>

      {/* Primary action on the right, "التفاصيل" on the left */}
      <View className="mt-1 flex-row items-center gap-2 border-t border-[#ECECEC] bg-[#F5F7F9] px-3 py-2">
        <TouchableOpacity
          testID={`home-request-reply-${request.id}`}
          activeOpacity={0.8}
          onPress={() => onReply(request)}
          disabled={isReplying}
          className="h-8 flex-1 items-center justify-center rounded-[24px] bg-[#15304D]"
        >
          {isReplying ? (
            <ActivityIndicator
              testID={`home-request-reply-loading-${request.id}`}
              size="small"
              color="#FFFFFF"
            />
          ) : (
            <Text
              className="font-cairo-semibold text-[14px] leading-[21px] text-white"
              style={{ letterSpacing: 0.28 }}
            >
              {variant === 'company' ? t('companyApp.requests.reply') : t('companyApp.requests.sendOffer')}
            </Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          testID={`home-request-details-${request.id}`}
          activeOpacity={0.8}
          onPress={() => onDetails(request)}
          className="h-8 flex-1 items-center justify-center rounded-[24px] border border-[#E2E8F0] bg-white"
        >
          <Text
            className="font-cairo-semibold text-[14px] leading-[21px] text-[#111111]"
            style={{ letterSpacing: 0.28 }}
          >
            {t('companyApp.requests.detailsShort')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
