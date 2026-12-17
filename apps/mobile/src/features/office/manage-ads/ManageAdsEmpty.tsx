import ManageEmptyState from '@/features/office/components/ManageEmptyState';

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
      title="ابدأ بنشر أول عقار"
      text={
        hasPackage
          ? 'لديك باقة جاهزة للنشر، أضف أول إعلان لبدء الوصول للعملاء.'
          : 'قم بشراء باقة اعلانات وأنشئ إعلانك الأول لبدء استقبال العملاء وإدارة عقاراتك بسهولة.'
      }
      action={hasPackage ? 'إضافة إعلان' : 'استعرض الباقات'}
      onAction={hasPackage ? onAdd : onBrowsePlans}
      hint="ستظهر الاعدادات بعد إضافة أول اعلان"
    />
  );
}
