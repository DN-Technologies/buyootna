import {
  BottomSheetBackdrop,
  BottomSheetModal,
} from '@gorhom/bottom-sheet';
import { forwardRef, useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { IndividualIcon } from '@/assets/icons/account';
import SafeBottomSheetView from '@/shared/components/ui/SafeBottomSheetView';
import { SafeImage as Image } from '@/shared/components/ui/SafeImage';
import { useIdentity } from '@/shared/hooks/auth/useIdentity';
import { resetToIdentityHome } from '@/shared/navigation/getIdentityHomeRoute';
import { Identity, useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';

const CLOSE_ICON = require('@/assets/icons/edit-profile/close.svg');
const BUILDING_ICON = require('@/assets/icons/switch-accounts/building.svg');
const PLUS_ICON = require('@/assets/icons/switch-accounts/plus.svg');

interface ProfileBottomSheetProps {
  onAddAccount: () => void;
}

const ProfileBottomSheet = forwardRef<BottomSheetModal, ProfileBottomSheetProps>(
  ({ onAddAccount }, ref) => {
    const snapPoints = useMemo(() => ['65%'], []);
    const [switchingId, setSwitchingId] = useState<string | null>(null);

    const {
      activeIdentity,
      identities,
      switchIdentity,
      getDisplayName,
      getAvatarUrl,
      getTypeLabel,
    } = useIdentity();

    // Active identity first; the rest keep their order (sort is stable)
    const orderedIdentities = useMemo(
      () =>
        [...identities].sort(
          (a, b) =>
            Number(b.id === activeIdentity?.id) -
            Number(a.id === activeIdentity?.id),
        ),
      [identities, activeIdentity?.id],
    );

    const renderBackdrop = useCallback(
      (props: any) => (
        <BottomSheetBackdrop
          {...props}
          disappearsOnIndex={-1}
          appearsOnIndex={0}
          opacity={0.5}
        />
      ),
      []
    );

    const handleClose = () => {
      if (ref && 'current' in ref && ref.current) {
        ref.current.dismiss();
      }
    };

    const handleSelect = async (identity: Identity) => {
      if (identity.id === activeIdentity?.id) {
        handleClose();
        return;
      }

      // Straight to the new profile's home: it shows its loading state while
      // the switch completes (its requests wait for the new token), instead
      // of a spinner here for the whole round trip
      const previousType = activeIdentity?.type;
      setSwitchingId(identity.id);
      const switching = switchIdentity(identity.id);
      handleClose();
      resetToIdentityHome(identity.type);
      try {
        await switching;
      } catch (error) {
        console.error('Failed to switch identity:', error);
        // The previous profile is back: so is its home
        resetToIdentityHome(previousType);
        showAlert('تعذر تبديل الهوية', 'تحقق من الاتصال وحاول مرة أخرى');
      } finally {
        setSwitchingId(null);
      }
    };

    // The account's email, under each name (Figma 10629:85469)
    const email = useAuthStore().user?.email;

    // «اختر الملف الشخصي» (Figma 10629:85456)
    return (
      <BottomSheetModal
        ref={ref}
        index={0}
        snapPoints={snapPoints}
        backdropComponent={renderBackdrop}
        handleIndicatorStyle={{ backgroundColor: '#FAF2DB', width: 45, height: 5 }}
        backgroundStyle={{ backgroundColor: '#FFFFFF', borderRadius: 24 }}
      >
        <SafeBottomSheetView className="flex-1 gap-4 px-4 pb-5">
          {/* The title and its line on the right, × on the left */}
          <View className="flex-row items-center justify-between py-1.5">
            <View className="flex-1 gap-2">
              <Text
                className="font-cairo-semibold text-[18px] leading-[23.4px] text-[#111111]"
                style={{ writingDirection: 'rtl' }}
              >
                اختر الملف الشخصي
              </Text>
              <Text
                className="font-cairo-medium text-[13px] leading-[16.9px] text-[#6B6A6A]"
                style={{ writingDirection: 'rtl' }}
              >
                يمكنك التبديل بين الملفات الشخصية في أي وقت
              </Text>
            </View>
            <TouchableOpacity
              testID="profile-sheet-close"
              accessibilityLabel="إغلاق"
              activeOpacity={0.7}
              onPress={handleClose}
              className="h-8 w-8 items-center justify-center rounded-full p-1"
            >
              <Image source={CLOSE_ICON} style={{ width: 20, height: 20 }} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
            <View className="gap-3">
              {orderedIdentities.map((identity) => {
                const isSelected = identity.id === activeIdentity?.id;
                const isSwitching = switchingId === identity.id;
                const displayName = getDisplayName(identity);
                const avatarUrl = getAvatarUrl(identity);
                const typeLabel = getTypeLabel(identity.type);

                return (
                  <TouchableOpacity
                    key={identity.id}
                    testID={`profile-option-${identity.id}`}
                    activeOpacity={0.8}
                    disabled={isSwitching || switchingId !== null}
                    onPress={() => handleSelect(identity)}
                    className={`flex-row items-start gap-2 rounded-[8px] px-4 py-3 ${
                      isSelected
                        ? 'bg-[#15304D]'
                        : 'border border-[#ECECEC] bg-white'
                    }`}
                  >
                    {/* The picture on the right (its type's icon without one) */}
                    <View className="h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-[#F5F7F9]">
                      {avatarUrl ? (
                        <Image
                          source={{ uri: avatarUrl }}
                          style={{ width: 40, height: 40 }}
                          contentFit="cover"
                        />
                      ) : identity.type === 'INDIVIDUAL' ? (
                        <IndividualIcon size={24} />
                      ) : (
                        <Image source={BUILDING_ICON} style={{ width: 25, height: 25 }} />
                      )}
                    </View>

                    <View className="flex-1 gap-0.5">
                      <Text
                        className={`font-cairo-medium text-[16px] leading-[20.8px] ${
                          isSelected ? 'text-white' : 'text-[#111111]'
                        }`}
                        style={{ writingDirection: 'rtl' }}
                        numberOfLines={1}
                      >
                        {displayName}
                      </Text>
                      <Text
                        className={`font-cairo text-[12px] leading-[15.6px] ${
                          isSelected ? 'text-white' : 'text-[#6B6A6A]'
                        }`}
                        style={{ writingDirection: 'rtl' }}
                        numberOfLines={1}
                      >
                        {email || (isSelected ? 'الهوية النشطة' : 'انقر للتبديل')}
                      </Text>
                    </View>

                    {/* The type's tag on the left */}
                    {isSwitching ? (
                      <ActivityIndicator
                        size="small"
                        color={isSelected ? '#FFFFFF' : '#15304D'}
                      />
                    ) : (
                      <View className="h-[22px] items-center justify-center rounded-[16px] bg-[#F5F7F9] px-3">
                        <Text className="font-cairo text-[14px] leading-[20px] text-[#111111]">
                          {typeLabel}
                        </Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}

              {/* «اضافة حساب جديد», the plus on its right */}
              <TouchableOpacity
                testID="profile-sheet-add"
                accessibilityRole="button"
                activeOpacity={0.8}
                onPress={() => {
                  handleClose();
                  onAddAccount();
                }}
                className="h-[46px] w-full flex-row items-center justify-center gap-2 rounded-[24px] border border-[#15304D] px-5"
              >
                <Image source={PLUS_ICON} style={{ width: 16, height: 16 }} />
                <Text className="font-cairo-semibold text-[14px] leading-[21px] tracking-[0.28px] text-[#15304D]">
                  اضافة حساب جديد
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </SafeBottomSheetView>
      </BottomSheetModal>
    );
  }
);

ProfileBottomSheet.displayName = 'ProfileBottomSheet';

export default ProfileBottomSheet;
