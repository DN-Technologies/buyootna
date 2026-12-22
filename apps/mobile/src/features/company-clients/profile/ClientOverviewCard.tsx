import { Image } from 'expo-image';
import { Linking, Text, TouchableOpacity, View } from 'react-native';

import { formatDay, formatMoney } from '@/features/service-invoices/format';
import type { CompanyClientDetails } from '@/shared/api/companyClients.service';
import ProfilePhotoZoom from '@/shared/components/profile/ProfilePhotoZoom';
import Avatar from '@/shared/components/ui/Avatar';
import { t } from '@/shared/i18n';
import { FORWARD_MARK, TEXT_DIR } from '@/shared/utils/rtlText';

import ClientStatusBadge from '../components/ClientStatusBadge';
import StatCard from '../components/StatCard';
import { activityLine, requestsLine } from '../constants';
import { LISTS_TEXT } from '../lists/strings';
import { InfoBox, InfoRow } from './InfoBox';

interface Props {
  client: CompanyClientDetails;
  // An office's book has no invoices
  isOffice: boolean;
  onChat: () => void;
  // Business Stories A3 «القوائم»; absent while the flag is off
  onOpenLists?: () => void;
}

/** The overview's top: the counts, then the client's details card. */
export default function ClientOverviewCard({ client, isOffice, onChat, onOpenLists }: Props) {
  return (
    <View className="gap-2 px-4">
      <View className="flex-row gap-2">
        <StatCard
          label={t('clients.stats.requests')}
          value={String(client.requestsCount)}
          icon={require('@/assets/icons/clients/stat-requests.svg')}
          tint="#E6E2EE"
        />
        <StatCard
          label={t('clients.stats.activeRequests')}
          value={String(client.activeRequests)}
          icon={require('@/assets/icons/clients/stat-pending.svg')}
          tint="#EBEEE2"
        />
      </View>
      <View className="flex-row gap-2">
        <StatCard
          label={t('clients.stats.completedRequests')}
          value={String(client.completedRequests)}
          icon={require('@/assets/icons/clients/stat-done.svg')}
          iconSize={12.8}
          tint="#CFE9D9"
        />
        {!isOffice && (
          <StatCard
            label={t('clients.stats.invoices')}
            value={String(client.invoicesCount)}
            icon={require('@/assets/icons/clients/stat-receipt.svg')}
            iconSize={16}
            tint="#E9CFDF"
          />
        )}
      </View>

      <View
        testID="client-details"
        className="gap-2 rounded-md border-[0.5px] border-[#ECECEC] bg-white px-[14px] py-4"
      >
        <View className="flex-row items-center gap-3 py-2">
          <View className="h-11 w-11 overflow-hidden rounded-full">
            <ProfilePhotoZoom uri={client.avatarUrl}>
              <Avatar uri={client.avatarUrl} name={client.name} />
            </ProfilePhotoZoom>
          </View>
          <View className="flex-1 gap-1.5">
            <Text
              style={TEXT_DIR}
              className="font-cairo-bold text-[15px] text-[#111111]"
              numberOfLines={1}
            >
              {client.name}
            </Text>
            <Text style={TEXT_DIR} className="font-cairo text-[14px] text-[#6B6A6A]">
              {isOffice
                ? requestsLine(client.requestsCount)
                : activityLine(client.requestsCount, client.invoicesCount)}
            </Text>
          </View>
          <View className="flex-row gap-1.5">
            {client.phone && (
              <TouchableOpacity
                testID="client-call"
                activeOpacity={0.7}
                onPress={() => void Linking.openURL(`tel:${client.phone}`)}
                className="h-7 w-10 items-center justify-center rounded-3xl border border-[#15304D]"
              >
                <Image
                  source={require('@/assets/icons/clients/call.svg')}
                  style={{ width: 20, height: 20 }}
                />
              </TouchableOpacity>
            )}
            {client.clientIdentityId && (
              <TouchableOpacity
                testID="client-chat-icon"
                activeOpacity={0.7}
                onPress={onChat}
                className="h-7 w-10 items-center justify-center rounded-3xl border border-[#C5A36D]"
              >
                <Image
                  source={require('@/assets/icons/clients/chat-bubble.svg')}
                  style={{ width: 20, height: 20 }}
                />
              </TouchableOpacity>
            )}
          </View>
        </View>
        <InfoBox>
          <InfoRow label={t('clients.nickname')}>{client.internalName || '—'}</InfoRow>
          <InfoRow label={t('clients.status')}>
            <ClientStatusBadge status={client.status} />
          </InfoRow>
          <InfoRow label={t('officeApp.phone')}>{client.phone || '—'}</InfoRow>
          <InfoRow label={t('officeApp.profile.email')}>{client.email || '—'}</InfoRow>
        </InfoBox>
        <InfoBox>
          <InfoRow label={t('clients.type')}>
            {client.isExternal ? t('companyApp.end.outside') : t('clients.onBuyootna')}
          </InfoRow>
          <InfoRow label={t('clients.addedOn')}>{formatDay(client.createdAt)}</InfoRow>
          <InfoRow label={t('clients.lastDealtLabel')}>{formatDay(client.lastDealtAt)}</InfoRow>
        </InfoBox>
        {onOpenLists && (
          <TouchableOpacity testID="client-lists-open" activeOpacity={0.8} onPress={onOpenLists}>
            <InfoBox>
              <InfoRow label={LISTS_TEXT.clientLists}>
                <Text
                  style={TEXT_DIR}
                  className="font-cairo-semibold text-[14px] text-[#15304D]"
                >
                  {`${LISTS_TEXT.manageLists} ${FORWARD_MARK}`}
                </Text>
              </InfoRow>
            </InfoBox>
          </TouchableOpacity>
        )}
        {!isOffice && (
          <InfoBox>
            <InfoRow label={t('clients.stats.totalValue')}>
              <Text
                style={TEXT_DIR}
                className="font-cairo-bold text-[14px] text-[#15A72B]"
              >
                {formatMoney(client.invoicesTotal)}
              </Text>
            </InfoRow>
          </InfoBox>
        )}
      </View>
    </View>
  );
}
