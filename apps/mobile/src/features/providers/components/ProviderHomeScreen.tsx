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
import { useAuthStore } from '@/shared/store/useAuthStore';
import { presentSheet } from '@/shared/utils/presentSheet';

import { providersApi } from '../api';
import { reviewIssuesOf } from '../steps';
import { GOLD, NAVY } from './parts';
import { TEXT_DIR } from '@/shared/utils/rtlText';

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
            <Title text="طلبك قيد المراجعة" />
            <Body text="سيتم مراجعة طلبك خلال 24 ساعة، وسنرسل لك إشعاراً عند تفعيل حسابك." />
          </Card>
        );
      case 'CHANGES_REQUESTED':
        return (
          <Card testID="provider-status-changes">
            <Badge icon="edit-3" tone={GOLD} />
            <Title text="مطلوب تعديل على طلبك" />
            <Body text="راجع فريق بيوتنا طلبك ويحتاج إلى بعض التعديلات قبل تفعيل حسابك:" />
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
              text="تعديل الطلب"
              onPress={() => router.push(SIGNUP as never)}
            />
          </Card>
        );
      case 'REJECTED':
        return (
          <Card testID="provider-status-rejected">
            <Badge icon="x-circle" tone="#D12121" />
            <Title text="تعذر قبول طلبك" />
            <Body text="نأسف، لم تتم الموافقة على طلبك للتسجيل كمقدم خدمة. يمكنك متابعة استخدام بيوتنا بحسابك الآخر." />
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
              text="التبديل إلى حساب آخر"
              onPress={() => presentSheet(profileSheetRef)}
            />
          </Card>
        );
      case 'APPROVED':
        return (
          <Card testID="provider-home-approved">
            <Badge icon="check-circle" tone="#00A447" />
            <Title text="تم تفعيل حسابك" />
            <Body text="أصبح ملفك ظاهراً للعملاء. الصفحة الرئيسية الكاملة لمقدمي الخدمة (الطلبات والعروض والمواعيد) قادمة في تحديث لاحق." />
          </Card>
        );
      case 'DRAFT':
        return (
          <Card testID="provider-status-draft">
            <Badge icon="file-text" />
            <Title text="لم يكتمل طلبك" />
            <Body text="أكمل بياناتك وأرسل طلبك للمراجعة." />
            <Button
              testID="provider-status-continue"
              text="إكمال الطلب"
              onPress={() => router.push(SIGNUP as never)}
            />
          </Card>
        );
      default:
        return (
          <Card testID="provider-status-unknown">
            <Badge icon="alert-circle" />
            <Title text="تعذر تحميل طلبك" />
            <Body text="تحقق من الاتصال وحاول مرة أخرى." />
            <Button text="إعادة المحاولة" onPress={() => void refetch()} />
          </Card>
        );
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F5F7F9]">
      <View className="flex-row items-center justify-between px-6 pb-3 pt-2">
        <View className="flex-1">
          <Text className="font-cairo-bold text-[18px] text-[#111111]" style={RTL} numberOfLines={1}>
            {name ? `مرحباً، ${name}` : 'مرحباً'}
          </Text>
          <Text className="font-cairo-medium text-[12px] text-[#6B6A6A]" style={RTL}>
            مقدم خدمة فردي
          </Text>
        </View>
        <TouchableOpacity
          testID="provider-home-switch"
          accessibilityLabel="تبديل الحساب"
          onPress={() => presentSheet(profileSheetRef)}
          className="h-10 flex-row items-center rounded-full border border-[#ECECEC] bg-white px-3"
          style={{ gap: 6 }}
        >
          <Feather name="repeat" size={16} color={NAVY} />
          <Text className="font-cairo-semibold text-[13px] text-[#15304D]">تبديل الحساب</Text>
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
