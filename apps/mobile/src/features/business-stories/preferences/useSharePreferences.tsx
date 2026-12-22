import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import ClientSheet, { SheetButton } from '@/features/company-clients/components/ClientSheet';
import { preferencesService } from '@/shared/api/preferences.service';
import type { ProfileOption } from '@/shared/components/profile/ProfileOptionsButton';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import SharedAlertCard from './SharedAlertCard';
import { PREFS_TEXT } from './strings';

export const SHARES_KEY = 'preference-shares';

interface Business {
  id: string;
  name: string;
  // The account behind it: its owner gets no option on its own page
  userId?: string;
}

/**
 * Business Stories D1 «شارك تفضيلاتي» on a company's or office's page: a ⋮
 * option for a signed-in customer (flag on), and the consent sheet listing
 * exactly the saved searches the business would see, with «مشاركة» or,
 * when shared already, «إيقاف المشاركة».
 */
export function useSharePreferences(business: Business | null | undefined) {
  const on = useFeatureFlag('business-stories');
  const persona = useAuthStore((s) => s.activeIdentity);
  const accountId = useAuthStore((s) => s.user?.id);
  const ref = useRef<BottomSheetModal>(null);
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();

  const usable =
    on &&
    !!business &&
    persona?.type === 'INDIVIDUAL' &&
    !!accountId &&
    business.userId !== accountId;

  const state = useQuery({
    queryKey: [SHARES_KEY, persona?.id, business?.id],
    queryFn: () => preferencesService.shareState(business!.id),
    enabled: usable && open,
    // A refusal won't change on retrying: say so at once
    retry: false,
  });
  const done = (message: string) => {
    void qc.invalidateQueries({ queryKey: [SHARES_KEY] });
    ref.current?.dismiss();
    showAlert(t('common.done'), message);
  };
  const fail = (e: unknown) => showAlert(t('common.notice'), getApiErrorMessage(e, t('bstories.genericError')));
  const share = useMutation({
    mutationFn: () => preferencesService.share(business!.id),
    onSuccess: () => done(PREFS_TEXT.sharedToast),
    onError: fail,
  });
  const stop = useMutation({
    mutationFn: () => preferencesService.revoke(business!.id),
    onSuccess: () => done(PREFS_TEXT.stoppedToast),
    onError: fail,
  });

  const option: ProfileOption[] = usable
    ? [
        {
          key: 'share-preferences',
          label: PREFS_TEXT.shareMenu,
          icon: 'bookmark',
          onPress: () => {
            setOpen(true);
            ref.current?.present();
          },
        },
      ]
    : [];

  const data = state.data;
  const busy = share.isPending || stop.isPending;
  const sheet = usable ? (
    <ClientSheet
      ref={ref}
      testID="share-preferences-sheet"
      title={PREFS_TEXT.shareTitle}
      onDismiss={() => setOpen(false)}
    >
      {state.isError ? (
        // Never a spinner that turns forever (owner, Beta)
        <View className="items-center gap-3 py-6">
          <Text
            testID="share-preferences-error"
            style={TEXT_DIR}
            className="text-center font-cairo text-[14px] text-[#454545]"
          >
            {getApiErrorMessage(state.error, PREFS_TEXT.loadFailed)}
          </Text>
          <View className="w-full flex-row">
            <SheetButton
              testID="share-preferences-retry"
              label={PREFS_TEXT.retry}
              onPress={() => void state.refetch()}
            />
          </View>
        </View>
      ) : !data ? (
        <ActivityIndicator className="my-8" color="#15304D" />
      ) : (
        <View className="gap-3 pt-2">
          <Text
            testID="share-preferences-consent"
            style={TEXT_DIR}
            className="font-cairo text-[14px] leading-[22px] text-[#454545]"
          >
            {data.alerts.length ? PREFS_TEXT.consent(business!.name) : PREFS_TEXT.consentNone}
          </Text>
          {data.alerts.length > 0 && (
            // A plain ScrollView, as in «اضافة عميل»: the sheet sizes itself
            // to it (BottomSheetScrollView left it as tall as its title)
            <ScrollView style={{ maxHeight: 260 }} contentContainerStyle={{ gap: 8 }}>
              {data.alerts.map((a) => (
                <SharedAlertCard key={a.id} alert={a} />
              ))}
            </ScrollView>
          )}
          <View className="flex-row pt-1">
            {data.shared ? (
              <SheetButton
                testID="share-preferences-stop"
                label={PREFS_TEXT.stopButton}
                variant="danger"
                loading={stop.isPending}
                disabled={busy}
                onPress={() => stop.mutate()}
              />
            ) : (
              <SheetButton
                testID="share-preferences-share"
                label={PREFS_TEXT.shareButton}
                loading={share.isPending}
                disabled={busy || data.alerts.length === 0}
                onPress={() => share.mutate()}
              />
            )}
          </View>
        </View>
      )}
    </ClientSheet>
  ) : null;

  return { options: option, sheet };
}
