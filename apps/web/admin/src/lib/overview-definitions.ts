import type { AttentionItem, KpiKey, RevenueProduct } from './admin-overview'

/**
 * «لوحة التحكم» v2: every card says what it counts and where the number
 * comes from (super-admin plan P1-1 acceptance). Internal accounts (admins,
 * App Store review, QA test numbers) are left out of every number.
 */
export const KPI_TEXT: Record<KpiKey, { title: string; definition: string; source: string }> = {
  dau: {
    title: 'النشطون يومياً (متوسط)',
    definition:
      'متوسط عدد الحسابات التي أرسلت طلباً واحداً على الأقل مسجّلة الدخول في اليوم، بتوقيت الكويت، على أيام المدة.',
    source: 'سجل النشاط اليومي (ActivityDay)، عبر التجميع الليلي.',
  },
  mau: {
    title: 'النشطون شهرياً',
    definition: 'الحسابات النشطة في أي يوم من آخر 28 يوماً حتى آخر يوم في المدة. لا يظهر قبل اكتمال 28 يوماً من السجل.',
    source: 'سجل النشاط اليومي (ActivityDay)، عبر التجميع الليلي.',
  },
  newAccounts: {
    title: 'حسابات جديدة',
    definition: 'الحسابات المنشأة في المدة، بتوقيت الكويت. حساب واحد مهما كان عدد ملفاته.',
    source: 'جدول المستخدمين (تاريخ الإنشاء)، عبر التجميع الليلي.',
  },
  listingsLive: {
    title: 'الإعلانات المنشورة',
    definition: 'الإعلانات المنشورة غير المخفية في نهاية آخر يوم في المدة. تُلتقط مرة كل ليلة، فلا توجد قبل أول تجميع.',
    source: 'جدول الإعلانات، لقطة ليلية بعد منتصف الليل.',
  },
  conversationsStarted: {
    title: 'محادثات بدأت',
    definition: 'المحادثات التي فُتحت في المدة وفيها رسالة واحدة على الأقل.',
    source: 'جدول المحادثات والرسائل (التوقيت فقط، لا المحتوى)، عبر التجميع الليلي.',
  },
  revenue: {
    title: 'الإيرادات',
    definition: 'مجموع الفواتير المدفوعة في المدة حسب تاريخ الدفع بتوقيت الكويت، بالدينار الكويتي.',
    source: 'جدول الفواتير (المدفوعة)، عبر التجميع الليلي. يطابق صفحة الاشتراكات والفواتير.',
  },
}

export const ATTENTION_TEXT: Record<AttentionItem['key'], string> = {
  'verifications.pending': 'طلبات توثيق بانتظار المراجعة',
  'reports.waiting12h': 'بلاغات تنتظر أكثر من 12 ساعة',
  'jobs.failed': 'مهام خلفية فشلت',
  'payments.failedToday': 'مدفوعات فشلت اليوم',
  'alerts.open': 'تنبيهات مفتوحة',
}

export const PRODUCT_TEXT: Record<RevenueProduct, { label: string; color: string }> = {
  plan: { label: 'باقات الإعلانات', color: '#15304D' },
  feature: { label: 'تمييز الإعلانات', color: '#3B82F6' },
  company: { label: 'اشتراكات الشركات', color: '#12C281' },
  other: { label: 'أخرى', color: '#F5B846' },
}

export const SECTION_TEXT = {
  activeUsers:
    'الحسابات النشطة كل يوم (بتوقيت الكويت) ومتوسط آخر 7 أيام. المصدر: سجل النشاط اليومي عبر التجميع الليلي.',
  revenueByProduct:
    'الفواتير المدفوعة كل شهر بتوقيت الكويت، حسب ما دُفع مقابله. المصدر: جدول الفواتير عبر التجميع الليلي.',
  lifecycle:
    'كل أسبوع (من السبت): جدد = أُنشئ حسابهم ونشطوا فيه، عائدون = نشطوا فيه وفي الأسبوع السابق، مستعادون = نشطوا فيه لا في السابق وأُنشئ حسابهم قبله، خاملون = نشطوا في السابق لا فيه. المصدر: سجل النشاط اليومي.',
} as const
