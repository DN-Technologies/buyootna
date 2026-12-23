import { AdminLogRow, BackendAdminActionType } from './admin-logs'

export const LOG_ACTION_LABEL: Record<BackendAdminActionType, string> = {
  PROPERTY_DELETED: 'حذف اعلان',
  PROPERTY_HIDDEN: 'اخفاء اعلان',
  PROPERTY_UNHIDDEN: 'إظهار اعلان',
  PROPERTY_FEATURED: 'تمييز اعلان',
  PROPERTY_REPUBLISHED: 'اعادة نشر اعلان',
  REPORT_RESOLVED: 'حل بلاغ',
  REPORT_DISMISSED: 'رفض بلاغ',
  REPORT_ASSIGNED: 'اسناد بلاغ',
  REPORT_PRIORITY_CHANGED: 'تغيير أولوية بلاغ',
  IDENTITY_APPROVED: 'الموافقة على هوية',
  IDENTITY_REJECTED: 'رفض هوية',
  IDENTITY_EDIT_REQUESTED: 'طلب تعديل هوية',
  COUPON_GRANTED: 'منح كوبون خصم',
  COUPON_BULK_GRANTED: 'منح كوبون خصم جماعي',
  USER_STATUS_CHANGED: 'تغيير حالة حساب',
  USER_NOTIFIED: 'إرسال إشعار',
  PLAN_CHANGED: 'تغيير الباقة',
  EXCEPTIONAL_FEATURE_GRANTED: 'منح مميزات استثنائية',
  COMPANY_PROJECT_DELETED: 'حذف مشروع من المعرض',
  PLAN_UPDATED: 'تعديل باقة',
  FEATURE_FLAG_UPDATED: 'تعديل مفتاح ميزة',
  FEATURE_PACKAGE_CREATED: 'إضافة باقة تمييز',
  FEATURE_PACKAGE_UPDATED: 'تعديل باقة تمييز',
  REVIEW_DELETED: 'حذف تقييم',
  STORY_REMOVED: 'حذف قصة',
  REEL_REMOVED: 'حذف فيديو ريلز',
  REEL_COMMENT_REMOVED: 'حذف تعليق على فيديو ريلز',
}

export const LOG_TARGET_TYPE_LABEL: Record<string, string> = {
  PROPERTY: 'اعلان',
  REPORT: 'بلاغ',
  IDENTITY: 'هوية',
  COUPON: 'كوبون',
  USER: 'مستخدم',
  PLAN: 'باقة',
  FEATURE_FLAG: 'مفتاح ميزة',
  COMPANY_PROJECT: 'مشروع',
  REEL: 'فيديو ريلز',
  REEL_COMMENT: 'تعليق على فيديو ريلز',
}

/** One line about an action: who did what, to whom («أحمد: تغيير الباقة — سارة»). */
export function describeLog(row: AdminLogRow): string {
  const actor =
    row.actorType === 'SYSTEM' ? 'النظام' : (row.actorAdmin?.name ?? 'مشرف')
  const action = LOG_ACTION_LABEL[row.action] ?? row.action
  const target = row.targetUser?.name
  return target ? `${actor}: ${action} — ${target}` : `${actor}: ${action}`
}

const MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
]

// «8 يوليو 2026 - 10:30 ص» as the frame
export function logTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const h = d.getHours()
  const hh = String(h % 12 === 0 ? 12 : h % 12).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()} - ${hh}:${mm} ${h < 12 ? 'ص' : 'م'}`
}

// «LOG-3F2A9C»: a short, stable reference (entries have no running number)
export function logReference(id: string): string {
  return `LOG-${id.replace(/-/g, '').slice(0, 6).toUpperCase()}`
}

/** The new audit log's actions: the old ones plus those only it records. */
export const AUDIT_ACTION_LABEL: Record<string, string> = {
  ...LOG_ACTION_LABEL,
  ADMIN_SIGNED_IN: 'دخول مشرف',
  ADMIN_SIGN_IN_FAILED: 'محاولة دخول فاشلة لمشرف',
  USERS_EXPORTED: 'تصدير الحسابات',
  ADMIN_ROLES_CHANGED: 'تغيير أدوار مشرف',
  USER_DELETED: 'حذف حساب',
  ADMIN_ROLES_SEEDED: 'إنشاء الأدوار (المالك لكل مشرف حالي)',
  ADMIN_PORTAL_SESSION_STARTED: 'دخول لوحة التحكم',
  ADMIN_TWO_STEP_ENABLED: 'تفعيل التحقق بخطوتين',
  ADMIN_TWO_STEP_FAILED: 'رمز تحقق بخطوتين خاطئ',
  ADMIN_TWO_STEP_RESET: 'إعادة ضبط التحقق بخطوتين',
  ADMIN_BACKUP_CODE_USED: 'استخدام رمز احتياطي',
  ADMIN_BACKUP_CODES_RENEWED: 'رموز احتياطية جديدة',
  DISCOUNT_CODE_CREATED: 'إضافة كود خصم',
  DISCOUNT_CODE_UPDATED: 'تعديل كود خصم',
  PROVIDER_APPROVED: 'اعتماد مقدم خدمة',
  PROVIDER_CHANGES_REQUESTED: 'طلب تعديل من مقدم خدمة',
  PROVIDER_REJECTED: 'رفض مقدم خدمة',
  PROVIDER_ID_IMAGE_VIEWED: 'عرض صورة بطاقة مدنية لمقدم خدمة',
  PROVIDER_ID_IMAGES_DELETED: 'حذف صور البطاقة المدنية (بعد 90 يوماً)',
}

export const AUDIT_TARGET_TYPE_LABEL: Record<string, string> = {
  ...LOG_TARGET_TYPE_LABEL,
  ADMIN: 'مشرف',
  ADMIN_ROLE: 'الأدوار',
  USER_LIST: 'قائمة الحسابات',
  PROVIDER: 'مقدم خدمة',
  PROVIDER_ID_CHECK: 'تحقق هوية مقدم خدمة',
}
