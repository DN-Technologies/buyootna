import { Text, TouchableOpacity, View } from 'react-native';

import { ChevronLeftSmallIcon } from '@/assets/icons/more';
import { t } from '@/shared/i18n';
import { CONTENT_TEXT, MIRROR_IN_LTR, TEXT_DIR } from '@/shared/utils/rtlText';

export interface CompanyServiceItemData {
  id: string;
  title: string;
  description: string;
}

interface CompanyServicesTabProps {
  services?: CompanyServiceItemData[];
  // A tap on a service opens «طلب عرض سعر» with it chosen (owner); left out
  // when the company can't be sent a request (its own, blocked, no plan)
  onSelectService?: (serviceId: string) => void;
}

const DEFAULT_SERVICES: CompanyServiceItemData[] = [
  {
    id: '1',
    title: t('company.sample.furniture'),
    description: t('company.sample.furnitureDescription'),
  },
  {
    id: '2',
    title: t('company.sample.networks'),
    description: t('company.sample.networksDescription'),
  },
];

export default function CompanyServicesTab({
  services = DEFAULT_SERVICES,
  onSelectService,
}: CompanyServicesTabProps) {
  return (
    <View className="flex-1 pb-24">
      <View className="gap-3 mb-6">
        {services.map((svc) => {
          const body = (
            <>
              <Text
                className="mb-1 font-cairo-bold text-[14px] leading-[22px] text-[#111111]"
                style={TEXT_DIR}
              >
                {svc.title}
              </Text>
              <Text
                className="font-cairo text-[12px] leading-[20px] text-[#6B6A6A]"
                style={CONTENT_TEXT}
              >
                {svc.description}
              </Text>
            </>
          );
          const cardClass = 'rounded-md border border-[#ECECEC] bg-white py-4 px-2';
          if (!onSelectService) {
            return (
              <View key={svc.id} className={cardClass}>
                {body}
              </View>
            );
          }
          return (
            <TouchableOpacity
              key={svc.id}
              testID={`company-service-${svc.id}`}
              accessibilityRole="button"
              accessibilityLabel={t('company.requestQuoteFor', { title: svc.title })}
              activeOpacity={0.7}
              onPress={() => onSelectService(svc.id)}
              className={cardClass}
            >
              {body}
              {/* «اطلب عرض سعر ‹» on the right: the card can be tapped */}
              <View className="mt-2 flex-row items-center" style={{ gap: 2 }}>
                <Text
                  className="font-cairo-semibold text-[12px] text-[#15304D]"
                  style={{ lineHeight: 20, ...TEXT_DIR }}
                >
                  {t('company.requestQuote')}
                </Text>
                <View style={MIRROR_IN_LTR}>
                  <ChevronLeftSmallIcon size={12} color="#15304D" />
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
