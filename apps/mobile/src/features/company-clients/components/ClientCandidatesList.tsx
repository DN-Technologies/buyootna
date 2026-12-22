import { Image } from 'expo-image';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import { formatDay } from '@/features/service-invoices/format';
import type { ClientCandidate } from '@/shared/api/companyClients.service';
import Avatar from '@/shared/components/ui/Avatar';
import { t } from '@/shared/i18n';
import { MIRROR_IN_LTR, TEXT_DIR } from '@/shared/utils/rtlText';

/** The badge under a candidate's name (frame 11057-13426). */
export function candidateBadge(c: ClientCandidate) {
  if (c.inList) return { label: t('officeApp.more.clients'), bg: '#E1EFEC', fg: '#15A72B' };
  if (c.lastInvoiceAt) return { label: t('clients.source.invoice'), bg: '#DEE6FF', fg: '#0027C3' };
  return { label: t('companyApp.invoice.serviceRequest'), bg: '#F9F8F5', fg: '#4D2C15' };
}

export function SmallBadge({ label, bg, fg }: { label: string; bg: string; fg: string }) {
  return (
    <View
      className="h-5 items-center justify-center rounded-[10px] px-2"
      style={{ backgroundColor: bg }}
    >
      <Text className="font-cairo-semibold text-[11px]" style={{ ...TEXT_DIR, color: fg }}>
        {label}
      </Text>
    </View>
  );
}

interface Props {
  candidates: ClientCandidate[];
  isLoading: boolean;
  // A row tapped (the invoice picks it); without it rows only add
  onPick?: (c: ClientCandidate) => void;
  // «+»: add someone it dealt with to the list
  onAdd: (c: ClientCandidate) => void;
  addingId: string | null;
  onExternal: () => void;
  emptyText?: string;
}

/**
 * The client picker's rows (frames 11059-14230 / 11057-13426): the photo,
 * the name, «2 فواتير · 3 طلبات» with where it comes from, «آخر تعامل»; a
 * gold «+» adds one not yet in the list (grey once it is). Last, «اضافة
 * عميل خارجي».
 */
export default function ClientCandidatesList({
  candidates,
  isLoading,
  onPick,
  onAdd,
  addingId,
  onExternal,
  emptyText = t('companyApp.invoice.noClients'),
}: Props) {
  return (
    <View className="gap-1.5">
      {isLoading ? (
        <ActivityIndicator className="py-6" color="#15304D" />
      ) : candidates.length === 0 ? (
        <Text className="py-4 text-center font-cairo text-[13px] text-[#6B6A6A]">
          {emptyText}
        </Text>
      ) : (
        candidates.map((c) => {
          const key = c.clientId ?? c.identityId ?? c.name;
          const badge = candidateBadge(c);
          const adding = addingId === c.identityId;
          return (
            <TouchableOpacity
              key={key}
              testID={`candidate-${key}`}
              activeOpacity={onPick ? 0.7 : 1}
              disabled={!onPick}
              onPress={() => onPick?.(c)}
              className="flex-row items-center gap-3 rounded-lg py-2"
            >
              <View className="h-[42px] w-[42px] overflow-hidden rounded-full">
                <Avatar uri={c.avatarUrl} name={c.name} />
              </View>
              <View className="flex-1 gap-1.5">
                <Text
                style={TEXT_DIR}
                  className="font-cairo-bold text-[14px] text-[#111111]"
                  numberOfLines={1}
                >
                  {c.internalName || c.name}
                </Text>
                <View className="flex-row flex-wrap items-center gap-1">
                  <Text
                style={TEXT_DIR} className="font-cairo text-[14px] text-[#313131]">
                    {`${t('clients.count.invoices', { count: c.invoicesCount })} · ${t('clients.count.requests', { count: c.requestsCount })}`}
                  </Text>
                  <SmallBadge {...badge} />
                </View>
                {c.lastDealtAt && (
                  <Text
                style={TEXT_DIR} className="font-cairo text-[13px] text-[#6B6A6A]">
                    {t('clients.lastDealt', { date: formatDay(c.lastDealtAt) })}
                  </Text>
                )}
              </View>
              <TouchableOpacity
                testID={`candidate-add-${key}`}
                activeOpacity={0.7}
                disabled={c.inList || adding || !c.identityId}
                onPress={() => onAdd(c)}
                hitSlop={8}
                accessibilityLabel={c.inList ? t('bstories.preferences.inBook') : t('clients.addToList')}
                className="h-6 w-6 items-center justify-center rounded-full"
                style={{ backgroundColor: c.inList ? '#A6A6A6' : '#C5A36D' }}
              >
                {adding ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Image
                    source={require('@/assets/icons/clients/plus-small.svg')}
                    style={{ width: 16, height: 16 }}
                  />
                )}
              </TouchableOpacity>
            </TouchableOpacity>
          );
        })
      )}

      <TouchableOpacity
        testID="candidate-external"
        activeOpacity={0.8}
        onPress={onExternal}
        className="flex-row items-center justify-between gap-0.5 rounded-xl bg-[#F5F7F9] p-2"
      >
        <View className="flex-1 flex-row items-center gap-2">
          <View className="h-[38px] w-[38px] items-center justify-center rounded-full bg-[#15304D]">
            <Image
              source={require('@/assets/icons/clients/plus.svg')}
              style={{ width: 20, height: 20 }}
            />
          </View>
          <View className="gap-1">
            <Text
                style={TEXT_DIR} className="font-cairo-bold text-[13px] text-[#111111]">
              {t('clients.external.title')}
            </Text>
            <Text
                style={TEXT_DIR} className="font-cairo-medium text-[13px] text-[#6B6A6A]">
              {t('clients.external.hint')}
            </Text>
          </View>
        </View>
        <Image
          source={require('@/assets/icons/clients/chevron-12.svg')}
          style={{ width: 12, height: 12, ...MIRROR_IN_LTR }}
        />
      </TouchableOpacity>
    </View>
  );
}
