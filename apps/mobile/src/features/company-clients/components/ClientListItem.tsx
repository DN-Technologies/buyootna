import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Text, TouchableOpacity, View } from 'react-native';

import {
  clientDisplayName,
  type CompanyClient,
} from '@/shared/api/companyClients.service';
import Avatar from '@/shared/components/ui/Avatar';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { MIRROR_IN_LTR, TEXT_DIR } from '@/shared/utils/rtlText';

import { activityLine, requestsLine } from '../constants';
import ClientStatusBadge from './ClientStatusBadge';

interface Props {
  client: CompanyClient;
  onPress: () => void;
  onLongPress?: () => void;
}

/**
 * A row of «قائمة العملاء» (frames 11012-44629 / 11168-31848): its colour
 * dot and pin, the photo, the name (internal name first), «3 طلبات · 4
 * فواتير», the status and ‹.
 */
export default function ClientListItem({ client, onPress, onLongPress }: Props) {
  const name = clientDisplayName(client);
  const isOffice = useAuthStore((st) => st.activeIdentity?.type === 'OFFICE');
  return (
    <TouchableOpacity
      testID={`client-row-${client.id}`}
      activeOpacity={0.8}
      onPress={onPress}
      onLongPress={onLongPress}
      className="w-full rounded-lg border-[0.3px] border-[#ECECEC] bg-white py-3 pl-2.5 pr-3"
    >
      {/* Under RTL the first child sits on the right */}
      <View className="flex-row items-center gap-3 py-2">
        {(client.color || client.pinned) && (
          <View className="flex-row items-center gap-1">
            {client.color && (
              <View
                testID={`client-color-dot-${client.id}`}
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: client.color }}
              />
            )}
            {client.pinned && (
              <MaterialCommunityIcons
                testID={`client-pin-${client.id}`}
                name="pin-outline"
                size={16}
                color="#D12121"
              />
            )}
          </View>
        )}
        <View className="h-[42px] w-[42px] overflow-hidden rounded-full">
          <Avatar uri={client.avatarUrl} name={client.name} />
        </View>
        <View className="flex-1 gap-1.5">
          <Text
                style={TEXT_DIR}
            className="font-cairo-semibold text-[15px] text-[#111111]"
            numberOfLines={1}
          >
            {name}
          </Text>
          <Text
                style={TEXT_DIR} className="font-cairo text-[14px] text-[#6B6A6A]">
            {isOffice
              ? requestsLine(client.requestsCount)
              : activityLine(client.requestsCount, client.invoicesCount)}
          </Text>
        </View>
        <ClientStatusBadge status={client.status} />
        <Image
          source={require('@/assets/icons/clients/chevron.svg')}
          style={{ width: 12, height: 12, ...MIRROR_IN_LTR }}
        />
      </View>
    </TouchableOpacity>
  );
}
