import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Image } from 'expo-image';
import { forwardRef } from 'react';

import { HideEyeIcon } from '@/assets/icons/activity';
import ConfirmActionSheet from '@/features/individual/components/activity/offers/ConfirmActionSheet';
import { t } from '@/shared/i18n';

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
        title: t('officeApp.services.hideAllTitle'),
        description:
          t('officeApp.services.hideAllBody'),
        confirmLabel: t('officeApp.services.hide'),
      };
    case 'deleteAll':
      return {
        title: t('officeApp.services.deleteAllTitle'),
        description:
          t('officeApp.services.deleteAllBody'),
        confirmLabel: t('officeApp.services.deleteAll'),
      };
    case 'delete':
      return {
        title: t('officeApp.services.deleteOneTitle'),
        description: t('officeApp.services.deleteOneBody', { name: confirm.name }),
        confirmLabel: t('officeApp.services.deleteOne'),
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
