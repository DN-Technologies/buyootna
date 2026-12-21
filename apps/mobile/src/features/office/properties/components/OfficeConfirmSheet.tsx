import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef, useImperativeHandle, useRef, useState } from 'react';

import { HideEyeIcon, ShowEyeIcon, TrashLargeIcon } from '@/assets/icons/activity';
import ConfirmActionSheet from '@/features/individual/components/activity/offers/ConfirmActionSheet';
import { t } from '@/shared/i18n';

/** The confirmations on the office's عقارات screens (Figma texts). */
export type OfficeConfirm =
  | { kind: 'hideAll'; scope: 'all' | 'governorate' }
  | { kind: 'showHidden' }
  | { kind: 'deleteAll'; scope: 'all' | 'governorate' }
  | { kind: 'deleteDrafts' }
  | { kind: 'hideSelected'; count: number }
  | { kind: 'showSelected'; count: number }
  | { kind: 'deleteSelected'; count: number }
  | { kind: 'markDone'; label: string };

const TRASH_BG = '#FDECEC';

function textsFor(confirm: OfficeConfirm) {
  switch (confirm.kind) {
    case 'hideAll':
      return {
        title: t('officeApp.confirm.hideAllTitle'),
        description:
          confirm.scope === 'governorate'
            ? t('officeApp.confirm.hideAllMarket')
            : t('officeApp.confirm.hideAllBody'),
        confirmLabel: t('officeApp.confirm.hideAds'),
        danger: false,
        icon: <HideEyeIcon />,
      };
    case 'showHidden':
      return {
        title: t('officeApp.confirm.showHiddenTitle'),
        description:
          t('officeApp.confirm.showHiddenBody'),
        confirmLabel: t('officeApp.confirm.showAds'),
        danger: false,
        icon: <ShowEyeIcon />,
      };
    case 'deleteAll':
      return {
        title: t('officeApp.confirm.deleteAllTitle'),
        description:
          confirm.scope === 'governorate'
            ? t('officeApp.confirm.deleteAllBody')
            : t('officeApp.confirm.deleteAllEverywhere'),
        confirmLabel: t('officeApp.confirm.deleteAds'),
        danger: true,
        icon: <TrashLargeIcon />,
      };
    case 'deleteDrafts':
      return {
        title: t('officeApp.confirm.deleteDraftsTitle'),
        description: t('officeApp.confirm.deleteDraftsBody'),
        confirmLabel: t('officeApp.delete'),
        danger: true,
        icon: <TrashLargeIcon />,
      };
    case 'hideSelected':
      return {
        title: t('officeApp.confirm.hideSome', { n: confirm.count }),
        description:
          t('officeApp.confirm.hideSomeBody'),
        confirmLabel: t('officeApp.confirm.hideAds'),
        danger: false,
        icon: <HideEyeIcon />,
      };
    case 'showSelected':
      return {
        title: t('officeApp.confirm.showSome', { n: confirm.count }),
        description: t('officeApp.confirm.showSomeBody'),
        confirmLabel: t('officeApp.confirm.showAds'),
        danger: false,
        icon: <ShowEyeIcon />,
      };
    case 'deleteSelected':
      return {
        title: t('officeApp.confirm.deleteSome', { n: confirm.count }),
        description:
          t('officeApp.confirm.deleteSomeBody'),
        confirmLabel: t('officeApp.confirm.deleteAds'),
        danger: true,
        icon: <TrashLargeIcon />,
      };
    case 'markDone':
      return {
        title: `${confirm.label}؟`,
        description:
          t('officeApp.confirm.archiveBody'),
        confirmLabel: confirm.label,
        danger: false,
        icon: undefined,
      };
  }
}

export interface OfficeConfirmSheetHandle {
  confirm: (confirm: OfficeConfirm, onConfirm: () => void) => void;
}

/**
 * «اخفاء جميع الاعلانات»، «حذف الكل»…: one sheet whose texts follow what is
 * being confirmed. On عقارات المكتب, a governorate and «ادارة الاعلانات».
 */
const OfficeConfirmSheet = forwardRef<OfficeConfirmSheetHandle>((_props, ref) => {
  const confirmRef = useRef<BottomSheetModal>(null);
  const [pending, setPending] = useState<{
    confirm: OfficeConfirm;
    onConfirm: () => void;
  } | null>(null);

  useImperativeHandle(ref, () => ({
    confirm: (confirm, onConfirm) => {
      setPending({ confirm, onConfirm });
      requestAnimationFrame(() => confirmRef.current?.present());
    },
  }));

  if (!pending) return null;
  const texts = textsFor(pending.confirm);
  return (
    <ConfirmActionSheet
      ref={confirmRef}
      title={texts.title}
      description={texts.description}
      confirmLabel={texts.confirmLabel}
      variant={texts.danger ? 'danger' : 'primary'}
      icon={texts.icon}
      iconBackground={texts.danger ? TRASH_BG : '#F9FAFE'}
      onConfirm={pending.onConfirm}
    />
  );
});

OfficeConfirmSheet.displayName = 'OfficeConfirmSheet';

export default OfficeConfirmSheet;
