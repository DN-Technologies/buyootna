import { BottomSheetModal } from '@gorhom/bottom-sheet';

import ProfileBottomSheet from '@/features/auth/components/ProfileBottomSheet';
import AccountTypeBottomSheet from '@/shared/components/auth/AccountTypeBottomSheet';
import SuccessBottomSheet from '@/shared/components/feedback/SuccessBottomSheet';
import { t } from '@/shared/i18n';
import { AccountType } from '@/types';

interface IndividualAuthBottomSheetsProps {
  accountTypeSheetRef: React.RefObject<BottomSheetModal | null>;
  profileSheetRef: React.RefObject<BottomSheetModal | null>;
  successSheetRef: React.RefObject<BottomSheetModal | null>;
  onAccountTypeChange: (type: AccountType) => void;
  onAddAccount: () => void;
  onSuccessClose: () => void;
}

export const IndividualAuthBottomSheets: React.FC<
  IndividualAuthBottomSheetsProps
> = ({
  accountTypeSheetRef,
  profileSheetRef,
  successSheetRef,
  onAccountTypeChange,
  onAddAccount,
  onSuccessClose,
}) => {
  return (
    <>
      <AccountTypeBottomSheet
        ref={accountTypeSheetRef}
        initialType="individual"
        onContinue={onAccountTypeChange}
      />

      <ProfileBottomSheet
        ref={profileSheetRef}
        onAddAccount={onAddAccount}
      />

      <SuccessBottomSheet
        ref={successSheetRef}
        title={t('common.success')}
        description={t('auth.signup.activated')}
        buttonText={t('auth.signup.startNow')}
        onPress={onSuccessClose}
        // Signed up: only «ابدأ الآن» closes it, and any close still leaves
        // the sign-up (a tap outside left the user stuck on it)
        dismissible={false}
        onDismiss={onSuccessClose}
      />
    </>
  );
};

export default IndividualAuthBottomSheets;
