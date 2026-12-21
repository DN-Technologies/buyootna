import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { OfficeDashboardService } from '../../types';

interface OfficeServiceCardProps {
  service: OfficeDashboardService;
  onPress?: () => void;
}

type ServiceKind = 'exchange' | 'buy' | 'rent' | 'other';

// Services are free text in the office profile; the icon and blurb follow
// the kind the title names
export function serviceKind(title: string): ServiceKind {
  // i18n-ok: matches the Arabic words in the title
  if (/تبادل|بدل|تنسيق/.test(title)) return 'exchange';
  if (/شراء|للبيع|بيع/.test(title)) return 'buy';
  if (/ايجار|إيجار|للايجار|للإيجار/.test(title)) return 'rent';
  return 'other';
}

const BLURBS: Record<Exclude<ServiceKind, 'other'>, string> = {
  exchange:
    t('officeApp.home.blurbExchange'),
  buy: t('officeApp.home.blurbBuy'),
  rent: t('officeApp.home.blurbRent'),
};

function ServiceIcon({ kind }: { kind: ServiceKind }) {
  switch (kind) {
    case 'exchange':
      return (
        <MaterialCommunityIcons name="swap-horizontal" size={22} color="#FFFFFF" />
      );
    case 'buy':
      return <Ionicons name="search-outline" size={20} color="#FFFFFF" />;
    case 'rent':
      return <Feather name="home" size={19} color="#FFFFFF" />;
    default:
      return <Feather name="layers" size={19} color="#FFFFFF" />;
  }
}

export default function OfficeServiceCard({
  service,
  onPress,
}: OfficeServiceCardProps) {
  const kind = serviceKind(service.title);

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      className="w-[309px] justify-between gap-2 rounded-[6px] border-[0.5px] border-[#ECECEC] bg-white py-4"
      accessibilityRole="button"
      accessibilityLabel={service.title}
    >
      <View className="items-start gap-3 px-4">
        <View className="h-10 w-10 items-center justify-center rounded-full bg-[#15304D]">
          <ServiceIcon kind={kind} />
        </View>
        <View className="w-full items-start gap-2 pt-0.5">
          <Text
            className="font-cairo-bold text-[14px] text-[#15304D]"
            style={TEXT_DIR}
            numberOfLines={1}
          >
            {service.title}
          </Text>
          {kind !== 'other' && (
            <Text
              className="w-full font-cairo-medium text-[12px] leading-[17px] text-[#6B6A6A]"
              style={TEXT_DIR}
              numberOfLines={3}
            >
              {BLURBS[kind]}
            </Text>
          )}
        </View>
      </View>

      {/* RTL: the open-requests pill (first) on the right */}
      <View className="flex-row items-center justify-between px-4">
        {service.openRequests > 0 ? (
          <View className="h-5 items-center justify-center rounded-bl-[10px] rounded-tl-[10px] rounded-tr-[8px] bg-[#F9FAFE] px-2.5">
            <Text
              className="font-almarai text-[12px] text-[#15304D]"
              style={TEXT_DIR}
            >
              {t('officeApp.home.openRequests', { n: service.openRequests })}
            </Text>
          </View>
        ) : (
          <View />
        )}
        <Text
          className="font-cairo-semibold text-[14px] text-[#15304D]"
          style={TEXT_DIR}
        >
          {t('officeApp.manageService')}
        </Text>
      </View>
    </TouchableOpacity>
  );
}
