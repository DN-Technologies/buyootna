import { Text, TouchableOpacity, View } from 'react-native';

import { ChevronLeftSmallIcon } from '@/assets/icons/more';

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
    title: 'الأثاث',
    description: 'أثاث منزلي ومكتبي بجودة عالية.',
  },
  {
    id: '2',
    title: 'شبكات نت',
    description: 'تركيب وصيانة شبكات الإنترنت والاتصالات.',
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
                style={{ writingDirection: 'rtl' }}
              >
                {svc.title}
              </Text>
              <Text
                className="font-cairo text-[12px] leading-[20px] text-[#6B6A6A]"
                style={{ writingDirection: 'rtl' }}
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
              accessibilityLabel={`اطلب عرض سعر: ${svc.title}`}
              activeOpacity={0.7}
              onPress={() => onSelectService(svc.id)}
              className={cardClass}
            >
              {body}
              {/* «اطلب عرض سعر ‹» on the right: the card can be tapped */}
              <View className="mt-2 flex-row items-center" style={{ gap: 2 }}>
                <Text
                  className="font-cairo-semibold text-[12px] text-[#15304D]"
                  style={{ lineHeight: 20, writingDirection: 'rtl' }}
                >
                  اطلب عرض سعر
                </Text>
                <ChevronLeftSmallIcon size={12} color="#15304D" />
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
