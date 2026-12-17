import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Image } from 'expo-image';
import { forwardRef } from 'react';

import { HideEyeIcon } from '@/assets/icons/activity';
import ConfirmActionSheet from '@/features/individual/components/activity/offers/ConfirmActionSheet';

type Confirm =
  | { kind: 'hideAll' }
  | { kind: 'deleteAll' }
  | { kind: 'delete'; name: string };

const TRASH = (
  <Image
    source={require('@/assets/icons/services/delete-trash.svg')}
    style={{ width: 32, height: 32 }}
    contentFit="contain"
  />
);

function textsFor(confirm: Confirm) {
  switch (confirm.kind) {
    case 'hideAll':
      return {
        title: 'اخفاء جميع الخدمات مؤقتا؟',
        description:
          'سيتم إخفاء جميع الخدمات من صفحتك ولن يتمكن العملاء من رؤيتها وطلبها حالياً. يمكنك إعادة تفعيلها في أي وقت بنقرة واحدة.',
        confirmLabel: 'اخفاء الخدمات',
      };
    case 'deleteAll':
      return {
        title: 'هل ترغب في حذف جميع الخدمات نهائيا؟',
        description:
          'هل أنت متأكد من رغبتك في حذف جميع خدماتك ؟ سيتم إزالتهم تماماً من ملفك العقاري ولن يتمكن العملاء من طلبها مجدداً.',
        confirmLabel: 'حذف الخدمات',
      };
    case 'delete':
      return {
        title: 'هل ترغب في حذف الخدمة نهائيا؟',
        description: `هل أنت متأكد من رغبتك في حذف خدمة “${confirm.name}” ؟ سيتم إزالة الخدمة تماماً من ملفك العقاري ولن يتمكن العملاء من طلبها مجدداً.`,
        confirmLabel: 'حذف الخدمة',
      };
  }
}

/** Figma 11120:179887 (hide), 11120:179857 (delete all), 11120:180020. */
const ServiceConfirmSheet = forwardRef<
  BottomSheetModal,
  { confirm: Confirm; onConfirm: () => void }
>(({ confirm, onConfirm }, ref) => {
  const danger = confirm.kind !== 'hideAll';
  return (
    <ConfirmActionSheet
      ref={ref}
      {...textsFor(confirm)}
      variant={danger ? 'danger' : 'primary'}
      iconBackground={danger ? '#FFEBEB' : '#F9FAFE'}
      icon={danger ? TRASH : <HideEyeIcon />}
      onConfirm={onConfirm}
    />
  );
});

ServiceConfirmSheet.displayName = 'ServiceConfirmSheet';

export default ServiceConfirmSheet;
