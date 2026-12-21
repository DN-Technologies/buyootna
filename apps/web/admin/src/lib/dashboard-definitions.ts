// What each dashboard number means, shown behind its ⓘ. Keep in step with
// apps/api/src/features/admin/services/dashboard/admin-dashboard.service.ts.

export interface MetricDefinition {
  // What it is
  what: string
  // Where it comes from
  source: string
  // How it is calculated
  calculation: string
  // The period it covers
  period: string
  // What the change is measured against
  comparison: string
}

const INTERNAL_NOTE =
  'دون الحسابات الداخلية: المشرفون، وحسابات مراجعة متجر Apple، وأرقام اختبار الجودة.'

export type DashboardMetricId =
  | 'users'
  | 'trials'
  | 'revenue'
  | 'reports'
  | 'revenueByMonth'
  | 'usersByType'

export const DASHBOARD_DEFINITIONS: Record<DashboardMetricId, MetricDefinition> = {
  users: {
    what: 'عدد الحسابات المسجلة الآن. الحساب الواحد قد يضم فرداً وشركة ومكتباً.',
    source: 'جدول الحسابات (User).',
    calculation: `عدّ كل الحسابات، ${INTERNAL_NOTE}`,
    period: 'حتى وقت آخر تحديث.',
    comparison:
      'الحسابات المسجلة قبل بداية هذا الشهر بتوقيت الكويت، فالنسبة هي نمو هذا الشهر. الحسابات المحذوفة لا تدخل في أي من الرقمين. «جديد» حين كان العدد صفراً.',
  },
  trials: {
    what: 'الشركات التي تستخدم فترتها التجريبية المجانية الآن ولم تشترِ باقة.',
    source: 'فترات اشتراك الشركات (CompanySubscription، النوع TRIAL).',
    calculation: `شركات لديها فترة تجريبية سارية ولا فترة مدفوعة سارية، ${INTERNAL_NOTE}`,
    period: 'الآن.',
    comparison:
      'العدد نفسه عند بداية هذا الشهر بتوقيت الكويت. «جديد» حين كان صفراً.',
  },
  revenue: {
    what: 'المبالغ المدفوعة هذا الشهر حتى الآن.',
    source: 'الفواتير المدفوعة (Invoice، الحالة PAID) حسب تاريخ الدفع.',
    calculation: `مجموع المبالغ بالدينار الكويتي (3 خانات عشرية)، ${INTERNAL_NOTE}`,
    period: 'من بداية الشهر بتوقيت الكويت حتى الآن.',
    comparison:
      'المدة نفسها من بداية الشهر الماضي (لا الشهر الماضي كاملاً). «جديد» حين كانت صفراً.',
  },
  reports: {
    what: 'البلاغات التي وصلت اليوم ولم تُعالج بعد.',
    source: 'البلاغات (Report).',
    calculation:
      'بلاغات بحالة «قيد الانتظار» أُنشئت اليوم. تشمل بلاغات الحسابات الداخلية لأنها عمل يجب إنجازه.',
    period: 'اليوم، منذ منتصف الليل بتوقيت الكويت.',
    comparison: 'لا مقارنة.',
  },
  revenueByMonth: {
    what: 'الإيرادات المدفوعة لكل شهر.',
    source: 'الفواتير المدفوعة (Invoice، الحالة PAID) حسب تاريخ الدفع.',
    calculation: `مجموع كل شهر، والشهر بتوقيت الكويت. الشهر بلا فواتير يظهر صفراً لأنه لم يحقق إيراداً. ${INTERNAL_NOTE}`,
    period: 'آخر 12 شهراً مع الشهر الحالي حتى الآن.',
    comparison: 'لا مقارنة.',
  },
  usersByType: {
    what: 'الحسابات حسب نوع الملف: فرد، شركة، مكتب عقاري.',
    source: 'الحسابات وملفاتها (User وIdentity).',
    calculation: `يُعدّ الحساب في كل نوع يملكه، فالفرد الذي أضاف شركة يُعدّ في الاثنين، ولذلك قد يزيد المجموع على إجمالي المستخدمين. ${INTERNAL_NOTE}`,
    period: 'الآن.',
    comparison: 'لا مقارنة.',
  },
}
