/**
 * The admin permissions: a fixed list, `area.action`. Code is the source of
 * truth, so a typo in a role can't create a right (unknown keys in a role
 * are ignored). Every /admin route names one with @RequirePermission
 * (admin-route-permissions.spec.ts fails on a route without one).
 */
export const ADMIN_PERMISSIONS = [
  {
    key: 'dashboard.view',
    area: 'dashboard',
    label: 'عرض لوحة التحكم',
    sensitive: false,
  },
  // GET /admin/analytics/* (Super Admin plan P1; first route on feat/admin-activity-days)
  {
    key: 'growth.analytics.view',
    area: 'analytics',
    label: 'عرض النمو والنشاط',
    sensitive: false,
  },

  { key: 'users.view', area: 'users', label: 'عرض الحسابات', sensitive: false },
  {
    key: 'users.create',
    area: 'users',
    label: 'إضافة حساب فرد',
    sensitive: false,
  },
  {
    key: 'users.suspend',
    area: 'users',
    label: 'إيقاف الحسابات وحظرها',
    sensitive: false,
  },
  {
    key: 'users.delete',
    area: 'users',
    label: 'حذف الحسابات',
    sensitive: true,
  },
  {
    key: 'users.export',
    area: 'users',
    label: 'تصدير الحسابات (CSV)',
    sensitive: true,
  },
  {
    key: 'users.notify',
    area: 'users',
    label: 'إرسال إشعارات للمستخدمين',
    sensitive: true,
  },
  {
    key: 'users.reset_password',
    area: 'users',
    label: 'إرسال رابط تغيير كلمة المرور',
    sensitive: false,
  },
  {
    key: 'users.notes',
    area: 'users',
    label: 'ملاحظات الحسابات',
    sensitive: false,
  },

  {
    key: 'verifications.view',
    area: 'verifications',
    label: 'عرض طلبات التوثيق',
    sensitive: false,
  },
  {
    key: 'verifications.decide',
    area: 'verifications',
    label: 'قبول التوثيق ورفضه',
    sensitive: false,
  },
  // Civil ID front/back and selfie of individual providers (plan
  // individual-providers, step 3). Not `.view`, so «مشاهدة فقط» doesn't get
  // it; every image opened is audited
  {
    key: 'verifications.id_images',
    area: 'verifications',
    label: 'عرض صور البطاقة المدنية لمقدمي الخدمة',
    sensitive: true,
  },

  {
    key: 'reports.view',
    area: 'reports',
    label: 'عرض البلاغات',
    sensitive: false,
  },
  {
    key: 'reports.resolve',
    area: 'reports',
    label: 'معالجة البلاغات',
    sensitive: false,
  },
  {
    key: 'reports.enforce',
    area: 'reports',
    label: 'حذف المحتوى وإيقاف الحساب',
    sensitive: true,
  },
  {
    key: 'listings.moderate',
    area: 'reports',
    label: 'إخفاء الإعلانات وتعديلها وحذفها',
    sensitive: false,
  },
  {
    key: 'content.moderate',
    area: 'reports',
    label: 'حذف التقييمات والمشاريع',
    sensitive: false,
  },

  {
    key: 'billing.view',
    area: 'billing',
    label: 'عرض الاشتراكات والفواتير',
    sensitive: false,
  },
  {
    key: 'billing.change_plan',
    area: 'billing',
    label: 'تغيير الباقة ومنح المزايا',
    sensitive: false,
  },
  {
    key: 'billing.coupons',
    area: 'billing',
    label: 'منح كوبونات الخصم',
    sensitive: false,
  },
  {
    key: 'plans.view',
    area: 'billing',
    label: 'عرض الباقات والأسعار',
    sensitive: false,
  },
  {
    key: 'plans.edit',
    area: 'billing',
    label: 'تعديل الباقات والأسعار',
    sensitive: false,
  },
  {
    key: 'discounts.view',
    area: 'billing',
    label: 'عرض أكواد الخصم',
    sensitive: false,
  },
  {
    key: 'discounts.edit',
    area: 'billing',
    label: 'إضافة أكواد الخصم وتعديلها',
    sensitive: false,
  },

  {
    key: 'flags.view',
    area: 'platform',
    label: 'عرض مفاتيح الميزات',
    sensitive: false,
  },
  {
    key: 'flags.edit',
    area: 'platform',
    label: 'تغيير مفاتيح الميزات',
    sensitive: true,
  },
  {
    key: 'audit.view',
    area: 'platform',
    label: 'عرض سجل العمليات',
    sensitive: false,
  },

  {
    key: 'team.view',
    area: 'team',
    label: 'عرض فريق الإدارة والأدوار',
    sensitive: false,
  },
  { key: 'team.manage', area: 'team', label: 'إسناد الأدوار', sensitive: true },
] as const satisfies readonly {
  key: string;
  area: string;
  label: string;
  sensitive: boolean;
}[];

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number]['key'];

export const ADMIN_PERMISSION_KEYS: readonly AdminPermission[] =
  ADMIN_PERMISSIONS.map((p) => p.key);

const KNOWN = new Set<string>(ADMIN_PERMISSION_KEYS);

export function isAdminPermission(key: string): key is AdminPermission {
  return KNOWN.has(key);
}

/** The role that holds every permission, now and later. */
export const OWNER_ROLE_KEY = 'owner';

/**
 * A role's rights: its stored keys that exist in code. The Owner holds
 * every key, including ones added after its row was seeded.
 */
export function permissionsOf(
  roles: readonly { key: string; permissions: readonly string[] }[],
): AdminPermission[] {
  if (roles.some((r) => r.key === OWNER_ROLE_KEY)) {
    return [...ADMIN_PERMISSION_KEYS];
  }
  const granted = new Set<AdminPermission>();
  for (const role of roles) {
    for (const key of role.permissions) {
      if (isAdminPermission(key)) granted.add(key);
    }
  }
  return ADMIN_PERMISSION_KEYS.filter((k) => granted.has(k));
}

/**
 * Keys added after the roles were seeded (20261222100000_admin_roles_audit):
 * no seeded role but the Owner holds them (the Owner holds every key in
 * code, whatever its row lists). Another role gets one only by a migration
 * that adds it to that role's row, and an entry here saying which.
 */
export const KEYS_ADDED_AFTER_SEED: readonly AdminPermission[] = [
  'verifications.id_images',
];

const seeded = ADMIN_PERMISSION_KEYS.filter(
  (k) => !KEYS_ADDED_AFTER_SEED.includes(k),
);
const views = seeded.filter((k) => k.endsWith('.view'));

/**
 * The starting roles (plan C3), seeded by the migration
 * 20261222100000_admin_roles_audit, which must list the same keys
 * (admin-permissions.spec.ts checks). Provisional until the owner confirms
 * decision D2.
 */
export const ADMIN_ROLE_SEEDS: readonly {
  key: string;
  name: string;
  description: string;
  permissions: readonly AdminPermission[];
}[] = [
  {
    key: OWNER_ROLE_KEY,
    name: 'المالك',
    description: 'كل الصلاحيات، ومنها إسناد الأدوار',
    permissions: seeded,
  },
  {
    key: 'admin',
    name: 'مدير عام',
    description: 'يدير المنصة كلها، دون الفريق والأدوار',
    permissions: seeded.filter((k) => !k.startsWith('team.')),
  },
  {
    key: 'moderator',
    name: 'مشرف المحتوى',
    description: 'البلاغات والإعلانات والمحتوى، وإيقاف الحسابات',
    permissions: [
      'users.view',
      'users.suspend',
      'reports.view',
      'reports.resolve',
      'reports.enforce',
      'listings.moderate',
      'content.moderate',
    ],
  },
  {
    key: 'verification',
    name: 'مراجع التوثيق',
    description: 'طلبات توثيق الشركات والمكاتب',
    permissions: ['users.view', 'verifications.view', 'verifications.decide'],
  },
  {
    key: 'finance',
    name: 'المالية',
    description: 'الاشتراكات والفواتير والباقات وأكواد الخصم',
    permissions: [
      'dashboard.view',
      'users.view',
      'billing.view',
      'billing.change_plan',
      'billing.coupons',
      'plans.view',
      'plans.edit',
      'discounts.view',
      'discounts.edit',
    ],
  },
  {
    key: 'support',
    name: 'الدعم',
    description: 'مساعدة المستخدمين: عرض الحسابات والملاحظات وكلمة المرور',
    permissions: ['users.view', 'users.notes', 'users.reset_password'],
  },
  {
    key: 'analyst',
    name: 'محلل',
    description: 'الأرقام فقط، دون إجراءات أو تصدير',
    permissions: ['dashboard.view', 'growth.analytics.view'],
  },
  {
    key: 'view_only',
    name: 'مشاهدة فقط',
    description: 'يرى كل الصفحات دون أي إجراء أو تصدير',
    permissions: views,
  },
  {
    key: 'team_admin',
    name: 'مسؤول الفريق',
    description: 'يرى الفريق وسجل العمليات، دون بيانات المنصة',
    permissions: ['team.view', 'audit.view'],
  },
];
