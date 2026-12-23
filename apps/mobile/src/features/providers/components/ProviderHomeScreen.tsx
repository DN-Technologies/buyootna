import { Feather } from '@expo/vector-icons';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useQuery } from '@tanstack/react-query';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ProfileBottomSheet from '@/features/auth/components/ProfileBottomSheet';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { presentSheet } from '@/shared/utils/presentSheet';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { providersApi } from '../api';
import { reviewIssuesOf } from '../steps';
import { GOLD, NAVY } from './parts';

const RTL = TEXT_DIR;

export const providerMineKey = (identityId: string | null) =>
  ['providers', 'me', identityId] as const;

const SIGNUP = '/(provider)/provider-signup';

function Card({ children, testID }: { children: React.ReactNode; testID?: string }) {
  return (
    <View testID={testID} className="items-center rounded-2xl border border-[#ECECEC] bg-white px-5 py-8">
      {children}
    </View>
  );
}

function Badge({ icon, tone = NAVY }: { icon: React.ComponentProps<typeof Feather>['name']; tone?: string }) {
  return (
    <View className="mb-4 h-20 w-20 items-center justify-center rounded-full bg-[#FAF2DB]">
      <Feather name={icon} size={34} color={tone} />
    </View>
  );
}

function Title({ text }: { text: string }) {
  return (
    <Text className="mb-2 text-center font-cairo-bold text-[20px] text-[#111111]">{text}</Text>
  );
}

function Body({ text }: { text: string }) {
  return (
    <Text
      className="text-center font-cairo-medium text-[14px] leading-[22px] text-[#6B6A6A]"
      style={RTL}
    >
      {text}
    </Text>
  );
}

function Button({ text, onPress, testID }: { text: string; onPress: () => void; testID?: string }) {
  return (
    <TouchableOpacity
      testID={testID}
      activeOpacity={0.8}
      onPress={onPress}
      className="mt-6 h-[48px] w-full items-center justify-center rounded-3xl bg-primary"
    >
      <Text className="font-cairo-semibold text-[14px] text-white">{text}</Text>
    </TouchableOpacity>
  );
}

/**
 * A provider persona's home: where its application stands (under review,
 * what to fix, refused), or, once approved, a first provider home (the full
 * one comes in a later step of the plan).
 */
export default function ProviderHomeScreen() {
  const identity = useAuthStore((s) => s.activeIdentity);
  const identityId = identity?.type === 'PROVIDER' ? identity.id : null;
  const profileSheetRef = useRef<BottomSheetModal>(null);

  const query = useQuery({
    queryKey: providerMineKey(identityId),
    queryFn: providersApi.mine,
    enabled: !!identityId,
    retry: 1,
  });
  const { refetch } = query;
  // Back from the form or the app: the latest decision
  useFocusEffect(
    useCallback(() => {
      if (identityId) void refetch();
    }, [identityId, refetch]),
  );

  const profile = query.data ?? null;
  // The persona's own status until the profile has loaded (or if it can't)
  const status = profile?.status ?? identity?.providerData?.status ?? null;
  const name = profile?.name ?? identity?.providerData?.name ?? '';

  // Not sent yet: the sign-up carries on where it stopped
  const openedDraft = useRef(false);
  useEffect(() => {
    if (status === 'DRAFT' && !openedDraft.current) {
      openedDraft.current = true;
      router.push(SIGNUP as never);
    }
  }, [status]);

  const issues = reviewIssuesOf(profile);

  const content = () => {
    if (!status && query.isLoading) {
      return <ActivityIndicator testID="provider-home-loading" color={NAVY} />;
    }
    switch (status) {
      case 'PENDING':
        return (
          <Card testID="provider-status-pending">
            <Badge icon="clock" />
            <Title text={t('companyApp.verify.underReview')} />
            <Body text={t('providers.sentBody')} />
          </Card>
        );
      case 'CHANGES_REQUESTED':
        return (
          <Card testID="provider-status-changes">
            <Badge icon="edit-3" tone={GOLD} />
            <Title text={t('providers.home.changesTitle')} />
            <Body text={t('providers.home.changesBody')} />
            {issues.length > 0 && (
              <View className="mt-4 w-full" style={{ gap: 8 }}>
                {issues.map((issue) => (
                  <View key={issue.field} className="w-full rounded-lg bg-[#F5F7F9] p-3">
                    <Text className="font-cairo-semibold text-[13px] text-[#111111]" style={RTL}>
                      {issue.label}
                    </Text>
                    <Text className="font-cairo-medium text-[13px] leading-[20px] text-[#6B6A6A]" style={RTL}>
                      {issue.reason}
                    </Text>
                  </View>
                ))}
              </View>
            )}
            <Button
              testID="provider-status-fix"
              text={t('providers.home.edit')}
              onPress={() => router.push(SIGNUP as never)}
            />
          </Card>
        );
      case 'REJECTED':
        return (
          <Card testID="provider-status-rejected">
            <Badge icon="x-circle" tone="#D12121" />
            <Title text={t('providers.home.rejectedTitle')} />
            <Body text={t('providers.home.rejectedBody')} />
            {issues.map((issue) => (
              <Text
                key={issue.field}
                className="mt-3 w-full font-cairo-medium text-[13px] leading-[20px] text-[#111111]"
                style={RTL}
              >
                {issue.reason}
              </Text>
            ))}
            <Button
              testID="provider-status-switch"
              text={t('providers.home.switchOther')}
              onPress={() => presentSheet(profileSheetRef)}
            />
          </Card>
        );
      case 'APPROVED':
        return (
          <Card testID="provider-home-approved">
            <Badge icon="check-circle" tone="#00A447" />
            <Title text={t('providers.home.activeTitle')} />
            {profile?.badge === 'VERIFIED' && (
              <View
                testID="provider-badge-verified"
                className="mb-3 flex-row items-center rounded-full bg-[#E6F6ED] px-3 py-1"
                style={{ gap: 4 }}
              >
                <Feather name="shield" size={14} color="#00A447" />
                <Text className="font-cairo-semibold text-[13px] text-[#00A447]">
                  {t('providers.home.verified')}
                </Text>
              </View>
            )}
            <Body text={t('providers.home.activeBody')} />
            {profile?.badge === 'VERIFIED' && (
              <Text
                className="mt-3 text-center font-cairo-medium text-[12px] leading-[18px] text-[#6B6A6A]"
                style={RTL}
              >
                {t('providers.home.verifiedHint')}
              </Text>
            )}
            {profile?.badge === 'EXPIRED' && (
              <View testID="provider-badge-expired" className="mt-4 w-full rounded-lg bg-[#FFF4E5] p-3">
                <Text className="font-cairo-semibold text-[13px] text-[#111111]" style={RTL}>
                  {t('providers.home.expiredTitle')}
                </Text>
                <Text className="font-cairo-medium text-[13px] leading-[20px] text-[#6B6A6A]" style={RTL}>
                  {t('providers.home.expiredBody')}
                </Text>
              </View>
            )}
          </Card>
        );
      case 'DRAFT':
        return (
          <Card testID="provider-status-draft">
            <Badge icon="file-text" />
            <Title text={t('providers.home.incompleteTitle')} />
            <Body text={t('providers.home.incompleteBody')} />
            <Button
              testID="provider-status-continue"
              text={t('providers.home.complete')}
              onPress={() => router.push(SIGNUP as never)}
            />
          </Card>
        );
      default:
        return (
          <Card testID="provider-status-unknown">
            <Badge icon="alert-circle" />
            <Title text={t('providers.loadFailed')} />
            <Body text={t('providers.home.offlineBody')} />
            <Button text={t('common.retry')} onPress={() => void refetch()} />
          </Card>
        );
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F5F7F9]">
      <View className="flex-row items-center justify-between px-6 pb-3 pt-2">
        <View className="flex-1">
          <Text className="font-cairo-bold text-[18px] text-[#111111]" style={RTL} numberOfLines={1}>
            {name ? t('providers.home.hello', { name }) : t('providers.home.helloPlain')}
          </Text>
          <Text className="font-cairo-medium text-[12px] text-[#6B6A6A]" style={RTL}>
            {t('auth.accountType.provider')}
          </Text>
        </View>
        <TouchableOpacity
          testID="provider-home-switch"
          accessibilityLabel={t('providers.home.switch')}
          onPress={() => presentSheet(profileSheetRef)}
          className="h-10 flex-row items-center rounded-full border border-[#ECECEC] bg-white px-3"
          style={{ gap: 6 }}
        >
          <Feather name="repeat" size={16} color={NAVY} />
          <Text className="font-cairo-semibold text-[13px] text-[#15304D]">{t('providers.home.switch')}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}
        refreshControl={
          <RefreshControl refreshing={query.isRefetching} onRefresh={() => void refetch()} />
        }
      >
        {content()}
      </ScrollView>

      <ProfileBottomSheet
        ref={profileSheetRef}
        onAddAccount={() => router.push('/(auth)/add-identity')}
      />
    </SafeAreaView>
  );
}
