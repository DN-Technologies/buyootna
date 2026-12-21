import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useFocusEffect } from '@react-navigation/native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useCallback, useRef } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  CalendarClockIcon,
  ChatIcon,
  ClientsIcon,
  DealsIcon,
  PortfolioIcon,
  SavedIcon,
  ServiceInvoicesIcon,
} from '@/assets/icons/more';
import LogoutBottomSheet from '@/features/auth/components/LogoutBottomSheet';
import ProfileBottomSheet from '@/features/auth/components/ProfileBottomSheet';
import CompanyVerificationAction from '@/features/company/verification/CompanyVerificationAction';
import ProfileHeaderCardSkeleton from '@/shared/components/skeletons/ProfileHeaderCardSkeleton';
import { useIdentity } from '@/shared/hooks/auth/useIdentity';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';
import { resetToIdentityHome } from '@/shared/navigation/getIdentityHomeRoute';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { useChatStore } from '@/shared/store/useChatStore';
import { readableLocation } from '@/shared/utils/location';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import BusinessProfileCard from './BusinessProfileCard';
import { LOGOUT_ICON } from './icons';
import { MoreRow, MoreSection } from './MoreSection';

type Persona = 'COMPANY' | 'OFFICE';

/**
 * «المزيد» for a company or an office (Figma 11312:196301): the profile
 * card, then الحساب والاشتراك, ادارة الأعمال, التقييمات and الإعدادات on
 * white cards, «تسجيل الخروج» and the credit line. Rows the frame doesn't
 * have (chats, saved, the company's portfolio and clients, the Beta-only
 * Business Stories pages) stay, in the same style (owner).
 */
export default function BusinessMoreScreen({ persona }: { persona: Persona }) {
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const isOffice = persona === 'OFFICE';
  const bstoriesOn = useFeatureFlag('business-stories');
  const { token, logout, refreshProfile } = useAuthStore();
  const { activeIdentity, displayName, avatarUrl, getTypeLabel, isVerified } =
    useIdentity();

  const conversations = useChatStore((state) => state.conversations);
  const loadConversations = useChatStore((state) => state.loadConversations);
  const unreadChatCount = conversations.reduce(
    (acc, conv) => acc + (conv.unreadCount || 0),
    0,
  );

  const profileSheetRef = useRef<BottomSheetModal>(null);
  const logoutSheetRef = useRef<BottomSheetModal>(null);

  useFocusEffect(
    useCallback(() => {
      if (token) {
        refreshProfile();
        loadConversations();
      }
    }, [refreshProfile, token, loadConversations]),
  );

  const handleAddAccount = () => {
    profileSheetRef.current?.dismiss();
    router.push('/(auth)/add-identity');
  };

  // Signed out, a company/office tab has nothing to load (it stayed on its
  // skeleton), so leave for the guest home the way the individual tabs show
  const handleConfirmLogout = async () => {
    logoutSheetRef.current?.dismiss();
    await logout();
    resetToIdentityHome(null);
  };

  // Only its own details, never made-up ones: the card hides empty rows
  const data = isOffice ? activeIdentity?.officeData : activeIdentity?.companyData;
  const name = displayName || data?.name || '';
  const typeLabel = activeIdentity
    ? getTypeLabel(activeIdentity.type)
    : isOffice
      ? 'مكتب'
      : 'شركة';
  const go = (path: string) => () => router.push(path as never);

  return (
    <View className="flex-1 bg-[#F8F8F8]">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 }}
      >
        {activeIdentity ? (
          <BusinessProfileCard
            type={persona}
            displayName={name}
            avatarUrl={avatarUrl}
            coverUrl={data?.coverUrl}
            accountTypeLabel={typeLabel}
            isVerified={isVerified}
            licenseNumber={data?.licenseNumber || null}
            description={data?.about || null}
            location={readableLocation(data?.hqLocation) || null}
            onOpenAccountSelector={() => profileSheetRef.current?.present()}
            onEditPress={go(
              isOffice ? '/office-edit-profile' : '/company-edit-profile',
            )}
            secondaryAction={<CompanyVerificationAction />}
          />
        ) : (
          <View style={{ paddingTop: top }}>
            <ProfileHeaderCardSkeleton />
          </View>
        )}

        <View className="mt-5 gap-5 px-4">
          <MoreSection title="الحساب والاشتراك">
            <MoreRow
              icon="plans"
              title="الباقات"
              onPress={go(isOffice ? '/plans' : '/company-plans')}
            />
            <MoreRow
              icon="balance"
              title="رصيد الحساب"
              onPress={go(
                isOffice ? '/account-balance' : '/company-account-balance',
              )}
            />
            <MoreRow icon="invoices" title="الفواتير" onPress={go('/invoices')} />
            {!isOffice && (
              <MoreRow
                Icon={ServiceInvoicesIcon}
                title="فواتير الخدمات"
                onPress={go('/company-service-invoices')}
              />
            )}
          </MoreSection>

          <MoreSection title="ادارة الأعمال">
            {isOffice && (
              <MoreRow
                icon="ads"
                title="الاعلانات"
                testID="more-ads"
                // «ادارة الاعلانات», not the عقارات tab (QA)
                onPress={go('/(office)/(more)/office-manage-ads')}
              />
            )}
            <MoreRow
              icon="services"
              title="الخدمات"
              // Each its own: an office has no «التخصص»
              onPress={go(
                isOffice
                  ? '/(office)/(more)/office-services'
                  : '/company-services',
              )}
            />
            <MoreRow
              icon="serviceRequests"
              title="طلبات الخدمات"
              testID="more-service-requests"
              // The requests sent to it: the company's tab; an office's page
              onPress={go(
                isOffice ? '/(office)/(more)/office-requests' : '/company-requests',
              )}
            />
            {!isOffice && (
              <MoreRow
                Icon={PortfolioIcon}
                title="معرض الأعمال"
                onPress={go('/company-projects')}
              />
            )}
            {/* «قائمة العملاء»: a company's always, an office's with
                Business Stories (A3) */}
            {(!isOffice || bstoriesOn) && (
              <MoreRow
                Icon={ClientsIcon}
                title="قائمة العملاء"
                onPress={go('/company-clients')}
              />
            )}
            {bstoriesOn && (
              <MoreRow
                Icon={DealsIcon}
                title="العملاء المحتملون"
                onPress={go('/leads')}
              />
            )}
            {bstoriesOn && (
              <MoreRow Icon={ChatIcon} title="الأسئلة" onPress={go('/questions')} />
            )}
            {bstoriesOn && (
              <MoreRow
                Icon={CalendarClockIcon}
                title="أوقات المعاينة"
                onPress={go('/viewing-hours')}
              />
            )}
          </MoreSection>

          <MoreSection title="التقييمات">
            <MoreRow
              icon="star"
              title="التقييمات والمراجعات"
              onPress={go('/reviews')}
            />
          </MoreSection>

          <MoreSection title="نشاطي">
            <MoreRow
              Icon={ChatIcon}
              title="المحادثات"
              badgeCount={unreadChatCount}
              onPress={go(
                isOffice ? '/(office)/office-chats' : '/(company)/company-chats',
              )}
            />
            <MoreRow
              Icon={SavedIcon}
              title={isOffice ? 'المفضلة' : 'المحفوظات'}
              onPress={go('/favorites')}
            />
          </MoreSection>

          <MoreSection title="الإعدادات">
            <MoreRow
              icon="settings"
              title="اعدادات الحساب"
              onPress={go('/settings')}
            />
          </MoreSection>

          {/* «تسجيل الخروج»: red text, the icon on its right */}
          <TouchableOpacity
            testID="more-logout"
            accessibilityRole="button"
            activeOpacity={0.7}
            onPress={() => logoutSheetRef.current?.present()}
            className="h-8 flex-row items-center gap-2 self-stretch px-3"
          >
            <Image source={LOGOUT_ICON} style={{ width: 16, height: 16 }} />
            <Text className="font-cairo-semibold text-[14px] tracking-[0.28px] text-[#9C1E28]">
              تسجيل الخروج
            </Text>
          </TouchableOpacity>

          <Text
            className="text-center font-cairo-medium text-[14px] leading-[21px] text-[#A0A0A0]"
            style={TEXT_DIR}
          >
            تم انشاء وتطوير التطبيق بواسطة دار النخبة
          </Text>
        </View>
      </ScrollView>

      <ProfileBottomSheet ref={profileSheetRef} onAddAccount={handleAddAccount} />

      <LogoutBottomSheet
        ref={logoutSheetRef}
        onLogout={handleConfirmLogout}
        onCancel={() => logoutSheetRef.current?.dismiss()}
      />
    </View>
  );
}
