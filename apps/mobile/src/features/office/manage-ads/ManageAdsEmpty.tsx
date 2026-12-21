import ManageEmptyState from '@/features/office/components/ManageEmptyState';
import { t } from '@/shared/i18n';

/**
 * «ابدأ بنشر أول عقار» (Figma 11120:178533 with no package, 11120:178549
 * with one): the settings show once the office has an ad.
 */
export default function ManageAdsEmpty({
  hasPackage,
  onAdd,
  onBrowsePlans,
}: {
  hasPackage: boolean;
  onAdd: () => void;
  onBrowsePlans: () => void;
}) {
  return (
    <ManageEmptyState
      testID="manage-ads-empty"
      icon={require('@/assets/icons/manage-ads/megaphone.svg')}
      narrow={hasPackage}
      title={t('officeApp.manage.emptyTitle')}
      text={
        hasPackage
          ? t('officeApp.manage.emptyHasPlan')
          : t('officeApp.manage.emptyNoPlan')
      }
      action={hasPackage ? t('more.balance.addAd') : t('officeApp.manage.browsePlans')}
      onAction={hasPackage ? onAdd : onBrowsePlans}
      hint={t('officeApp.manage.settingsAfterAd')}
    />
  );
}
