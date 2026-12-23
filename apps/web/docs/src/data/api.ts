import { DocSection } from "./types";

export const api: DocSection = {
  slug: "api",
  title: { en: "API", ar: "واجهة البرمجة (API)" },
  summary: {
    en: "NestJS backend (apps/api/src/features + core): auth and personas, properties/search/map/favorites, chat, notifications, plans/payments/invoices, reviews, the docs portal, and core Twilio/S3/Prisma services. These stories focus on correctness and security that a UI-only pass would miss.",
    ar: "الواجهة الخلفية NestJS (apps/api/src/features + core): المصادقة والهويات، العقارات/البحث/الخريطة/المفضلة، المحادثات، الإشعارات، الباقات/المدفوعات/الفواتير، التقييمات، بوابة التوثيق، والخدمات الأساسية Twilio/S3/Prisma. تركز القصص على الصحة والأمان التي قد يفوتها الاختبار عبر الواجهة فقط.",
  },
  stories: [
    {
      id: "api-admin-permissions",
      title: {
        en: "Admin roles and permissions, checked on the server for every /admin route",
        ar: "أدوار المشرفين وصلاحياتهم، يتحقق منها الخادم في كل مسار /admin",
      },
      priority: "P0",
      story: {
        en: "Tables AdminRole (key, name, permissions[], isSystem) and AdminRoleAssignment (userId, roleId, grantedById; onDelete Restrict on the user), migration 20261222100000_admin_roles_audit (additive). Permission keys are a fixed list in code (`area.action`, 29 keys: admin-permissions.ts; growth.analytics.view is for GET /admin/analytics/*); unknown keys in a role grant nothing; the Owner holds every key. The migration seeds nine roles (المالك، مدير عام، مشرف المحتوى، مراجع التوثيق، المالية، الدعم، محلل، مشاهدة فقط، مسؤول الفريق) and makes every isAdmin account Owner, so nothing changes until roles are assigned (provisional, decision D2). AdminApi() now runs AuthGuard('jwt') → AdminGuard (isAdmin) → AdminPermissionsGuard: each route names its permission with @RequirePermission; a route without one is refused (403), and admin-route-permissions.spec.ts fails the build on it. Missing permission: 403 { code: ADMIN_PERMISSION_REQUIRED, required: [...] }. Rights are cached 30 s per admin and cleared on a role change. New: GET /admin/me (any admin: roles, permissions, isOwner), GET /admin/team and GET /admin/roles (team.view), PUT /admin/team/:userId/roles { roleKeys } (team.manage, and the caller must be an Owner; 409 LAST_OWNER if no Owner would remain; 400 for an unknown role or a non-admin account; audited in the same transaction with before/after). Kill switch: ADMIN_PERMISSIONS_ENFORCED=false in the server's .env lets any admin through tagged routes (as before roles); untagged routes stay refused. The dev seed and the testing portal's wipe give their admin the Owner role.",
        ar: "جدولا AdminRole وAdminRoleAssignment (الترحيل 20261222100000_admin_roles_audit، إضافي فقط). مفاتيح الصلاحيات قائمة ثابتة في الكود (29 مفتاحاً بصيغة المجال.الإجراء)، والمفتاح غير المعروف في دور لا يمنح شيئاً، والمالك يملك كل المفاتيح. الترحيل ينشئ تسعة أدوار ويجعل كل حساب مشرف مالكاً، فلا يتغير شيء حتى تُسند الأدوار (مؤقت حتى القرار D2). وصار AdminApi() يمرر كل طلب على JWT ثم isAdmin ثم AdminPermissionsGuard: كل مسار يسمي صلاحيته بـ@RequirePermission، والمسار بلا صلاحية يُرفض (403) واختبار admin-route-permissions.spec.ts يفشل بسببه. ونقص الصلاحية: 403 بالرمز ADMIN_PERMISSION_REQUIRED. والجديد: GET /admin/me لكل مشرف، وGET /admin/team وGET /admin/roles (team.view)، وPUT /admin/team/:userId/roles (team.manage والمنفذ مالك؛ 409 LAST_OWNER إن لم يبق مالك؛ 400 لدور غير معروف أو حساب غير مشرف؛ ويُسجل في المعاملة نفسها مع قبل وبعد). ومفتاح الطوارئ ADMIN_PERMISSIONS_ENFORCED=false في ملف .env للخادم يسمح لأي مشرف بالمسارات الموسومة كما كان قبل الأدوار. وبيانات التطوير ومسح بوابة الاختبار يعطيان مشرفهما دور المالك.",
      },
      acceptanceCriteria: {
        en: [
          "After migrate deploy: SELECT count(*) of Owner assignments equals the number of isAdmin accounts.",
          "An Owner gets 200 on every /admin route they got 200 on before.",
          "A Moderator gets 403 ADMIN_PERMISSION_REQUIRED on GET /admin/subscriptions and GET /admin/users/export, and 200 on GET /admin/reports.",
          "An account made isAdmin after the migration gets 403 on every /admin route but GET /admin/me.",
          "PUT /admin/team/:id/roles by a non-Owner: 403; removing the last Owner: 409 LAST_OWNER, nothing changed.",
          "A role change takes effect on the target's next request.",
          "A non-admin still gets 403 on all of /admin.",
        ],
        ar: [
          "بعد الترحيل: عدد إسنادات المالك يساوي عدد حسابات المشرفين.",
          "المالك يحصل على 200 في كل مسار /admin كان يحصل فيه على 200 من قبل.",
          "مشرف المحتوى يحصل على 403 ADMIN_PERMISSION_REQUIRED في GET /admin/subscriptions وGET /admin/users/export، و200 في GET /admin/reports.",
          "الحساب الذي صار مشرفاً بعد الترحيل يحصل على 403 في كل مسارات /admin عدا GET /admin/me.",
          "PUT /admin/team/:id/roles من غير المالك: 403؛ وإزالة آخر مالك: 409 LAST_OWNER دون أي تغيير.",
          "تغيير الدور يسري من طلب المشرف التالي.",
          "غير المشرف ما زال يحصل على 403 في كل /admin.",
        ],
      },
      testScenarios: {
        en: [
          "Automated: admin-route-permissions.spec.ts (every route tagged), admin-permissions.spec.ts (seed SQL equals the code), admin-permissions.guard.spec.ts, admin-access.service.spec.ts.",
          "Dev server, curl with two admin tokens: Owner assigns moderator, then the moderator calls /admin/subscriptions (403) and /admin/reports (200).",
        ],
        ar: [
          "آلياً: admin-route-permissions.spec.ts وadmin-permissions.spec.ts وadmin-permissions.guard.spec.ts وadmin-access.service.spec.ts.",
          "خادم التطوير بـcurl ورمزي مشرفين: المالك يسند مشرف المحتوى، ثم يستدعي المشرف /admin/subscriptions (403) و/admin/reports (200).",
        ],
      },
      updatedIn: "feat/admin-roles-audit",
    },
    {
      id: "api-admin-audit-log",
      title: {
        en: "An admin audit log that can be trusted: append-only, hash-chained, written with the action",
        ar: "سجل تدقيق للإدارة يمكن الوثوق به: إضافة فقط، بسلسلة تجزئة، ويُكتب مع الإجراء",
      },
      priority: "P0",
      story: {
        en: "Table AdminAuditEvent (seq, at, actorType, actorUserId, actorRoleKeys, ip, userAgent, action, targetType, targetId, targetUserId, reason, metadata, legacyLogId, prevHash, hash), plain ids with no foreign keys, so deleting a user deletes nothing from it. Database triggers: on INSERT, under a lock, seq, the server time (UTC), prevHash (the previous row's hash) and hash (SHA-256 over the row) are set, whatever the caller sent; UPDATE, DELETE and TRUNCATE are refused. admin_audit_verify() recomputes the chain; GET /admin/audit/verify returns { ok, checked, firstBrokenSeq, problem }. GET /admin/audit (audit.view): filters actorUserId, action, targetType, targetId, targetUserId, ip, from (inclusive), to (exclusive), page, limit ≤ 100, newest first. The migration copies every AdminActionLog row in (original time, legacyLogId); AdminActionLog is still written for its actions, so GET /admin/logs and the user's السجل tab are unchanged. New entries: ADMIN_SIGNED_IN and ADMIN_SIGN_IN_FAILED (any sign-in to an admin account, with IP), USERS_EXPORTED (before the CSV is sent: filters, rowCount; no entry, no file), ADMIN_ROLES_CHANGED, USER_DELETED (no name, email or phone kept). User status changes, deletes and role changes are written in the action's transaction: if the entry fails, the action is rolled back. Other actions are logged after the fact; a failed write no longer disappears: it is an error log line and a Sentry event. The testing portal's wipe keeps AdminRole and AdminAuditEvent.",
        ar: "جدول AdminAuditEvent بمعرفات نصية بلا مفاتيح خارجية، فحذف مستخدم لا يحذف منه شيئاً. ومحفزات قاعدة البيانات: عند الإضافة، وتحت قفل، تُضبط seq ووقت الخادم (UTC) وتجزئة الصف السابق وتجزئة الصف (SHA-256) مهما أرسل المستدعي؛ وتُرفض UPDATE وDELETE وTRUNCATE. وadmin_audit_verify() تعيد حساب السلسلة، وGET /admin/audit/verify يعيد ok وعدد المفحوص وأول صف منقطع. وGET /admin/audit (audit.view) بفلاتر المنفذ والإجراء والعنصر والحساب والـIP والتاريخ، الأحدث أولاً. والترحيل ينسخ كل صفوف AdminActionLog (بوقتها الأصلي)، ويبقى AdminActionLog يُكتب لإجراءاته، فلا تتغير GET /admin/logs ولا تبويب السجل. والإدخالات الجديدة: دخول مشرف ومحاولة دخول فاشلة (مع الـIP)، وتصدير الحسابات (قبل إرسال الملف: الفلاتر وعدد الصفوف؛ بلا إدخال لا ملف)، وتغيير الأدوار، وحذف حساب (دون اسم أو بريد أو هاتف). وتغيير حالة الحساب والحذف وتغيير الأدوار تُكتب في معاملة الإجراء نفسها: إن فشل الإدخال أُلغي الإجراء. وباقي الإجراءات تُسجل بعد حدوثها، والفشل لم يعد صامتاً: سطر خطأ وحدث في Sentry. ومسح بوابة الاختبار يُبقي AdminRole وAdminAuditEvent.",
      },
      acceptanceCriteria: {
        en: [
          "UPDATE, DELETE or TRUNCATE on \"AdminAuditEvent\" fails with «AdminAuditEvent is append-only».",
          "GET /admin/audit/verify: ok true; after a row is changed with the trigger disabled (throwaway DB only), ok false with that row's seq.",
          "Every AdminActionLog row before the migration is in GET /admin/audit with its original date.",
          "GET /admin/users/export writes USERS_EXPORTED with the filters, rowCount and the caller's IP.",
          "An admin sign-in writes ADMIN_SIGNED_IN with the IP; a wrong password on an admin account ADMIN_SIGN_IN_FAILED.",
          "If the audit write fails during DELETE /admin/users/:id, the API answers 500 and the user still exists.",
          "Parallel audited requests never fork the chain (each prevHash is used once).",
        ],
        ar: [
          "أي UPDATE أو DELETE أو TRUNCATE على AdminAuditEvent يفشل برسالة append-only.",
          "GET /admin/audit/verify يعيد ok؛ وبعد تعديل صف بتعطيل المحفز (على قاعدة تجريبية فقط) يعيد false برقم ذلك الصف.",
          "كل صفوف AdminActionLog السابقة للترحيل موجودة في GET /admin/audit بتواريخها.",
          "GET /admin/users/export يكتب USERS_EXPORTED بالفلاتر وعدد الصفوف والـIP.",
          "دخول المشرف يكتب ADMIN_SIGNED_IN بالـIP، وكلمة مرور خاطئة لحساب مشرف تكتب ADMIN_SIGN_IN_FAILED.",
          "إن فشلت كتابة السجل أثناء DELETE /admin/users/:id يرد الخادم 500 ويبقى المستخدم.",
          "الطلبات المتوازية لا تفرّع السلسلة.",
        ],
      },
      testScenarios: {
        en: [
          "Automated: admin-audit-log.service.spec.ts, admin-users.service.spec.ts (status and delete in the transaction; a failed entry deletes nothing).",
          "Dev server, after migrate deploy: export the users CSV, then GET /admin/audit?action=USERS_EXPORTED and GET /admin/audit/verify.",
        ],
        ar: [
          "آلياً: admin-audit-log.service.spec.ts وadmin-users.service.spec.ts.",
          "خادم التطوير بعد الترحيل: صدّر CSV الحسابات ثم GET /admin/audit?action=USERS_EXPORTED وGET /admin/audit/verify.",
        ],
      },
      updatedIn: "feat/admin-roles-audit",
    },
    {
      id: "api-office-ad-settings",
      title: {
        en: "GET/PATCH /offices/me/ad-settings: an office's ad switches, and the ad expiry notice",
        ar: "GET/PATCH /offices/me/ad-settings: مفاتيح إعلانات المكتب، وإشعار قرب انتهاء الإعلان",
      },
      priority: "P1",
      story: {
        en: "{ allowCall, notifyExpiry, notifyMessages }, all true by default (migration 20261217120000_office_ad_settings, additive). PATCH changes only what is sent. allowCall false: GET /properties, /properties/:id and /users/office/:id send the office's ads with showPhone false and no number; the office's own GET /properties/:id is unmasked, so editing doesn't save the switch into the ad. OfficeAdExpiryService runs daily at 9:00 (server time): one AD_EXPIRING notification, with a push, per office whose live ads end in 2 to 3 days.",
        ar: "{ allowCall, notifyExpiry, notifyMessages } وكلها true افتراضياً (ترحيل إضافي). يغيّر PATCH ما يُرسل فقط. عند allowCall=false تُرسل إعلانات المكتب بلا رقم وshowPhone=false في القوائم والتفاصيل وملف المكتب؛ ويرى المكتب نفسه إعلانه كما نُشر حتى لا يُحفظ المفتاح داخل الإعلان عند التعديل. وتعمل OfficeAdExpiryService يومياً الساعة 9:00 (توقيت الخادم): إشعار AD_EXPIRING واحد لكل مكتب تنتهي إعلاناته خلال يومين إلى 3 أيام.",
      },
      acceptanceCriteria: {
        en: [
          "Signed out 401; an individual or company 403; a non-boolean 400.",
          "allowCall false: the number is nowhere in the three responses for a visitor.",
          "An office with several ads ending the same day gets one notice; with notifyExpiry false, none.",
        ],
        ar: [
          "بلا تسجيل دخول 401؛ فرد أو شركة 403؛ قيمة غير منطقية 400.",
          "allowCall=false: لا يظهر الرقم للزائر في أي من الردود الثلاثة.",
          "مكتب تنتهي عدة إعلانات له في اليوم نفسه يصله إشعار واحد؛ ومع notifyExpiry=false لا شيء.",
        ],
      },
      testScenarios: {
        en: ["Automated: office-ad-settings.service.spec.ts, office-ad-expiry.service.spec.ts, ad-contact.rules.spec.ts, properties-feed.service.spec.ts."],
        ar: ["آلياً: office-ad-settings.service.spec.ts وoffice-ad-expiry.service.spec.ts وad-contact.rules.spec.ts وproperties-feed.service.spec.ts."],
      },
      updatedIn: "fix/office-manage-ads",
    },
    {
      id: "api-feature-flags",
      title: {
        en: "Feature flags: OFF / testers / percent / ON per environment, resolved for the caller, admin-managed and audit-logged",
        ar: "مفاتيح الميزات: متوقف / المختبرون / نسبة / للجميع لكل بيئة، تُحسب للمستخدم، وتُدار من لوحة الإدارة وتُسجل",
      },
      priority: "P1",
      story: {
        en: "Table FeatureFlag (key, description, state OFF|TESTERS|PERCENT|ON, percent 0-100, testerUserIds; migration 20261203120000_feature_flags, additive). GET /config/flags (sign-in optional) returns { [key]: boolean } for the caller: OFF nobody; TESTERS only listed user IDs; PERCENT the testers plus a stable percent of signed-in accounts (sha256 of key:userId mod 100, so raising it only adds people); ON everyone, signed out too. Unknown keys are absent (off). Admin: GET/POST /admin/feature-flags, PATCH /admin/feature-flags/:key (key: lowercase letters, digits, dashes, 2-50; new flags OFF; duplicate 409; unknown 404); each change writes an audit log FEATURE_FLAG_UPDATED with before/changes. Reads are cached 15 s per API instance; an admin change clears it. FeatureFlagsService.isEnabled(key, userId) for server-side checks. Each environment's database has its own flags.",
        ar: "جدول FeatureFlag بحالات: متوقف، المختبرون، نسبة، للجميع. GET /config/flags (تسجيل الدخول اختياري) يعيد لكل مفتاح هل هو مفعل للمستخدم؛ والنسبة ثابتة للحساب نفسه، ورفعها يضيف أشخاصاً فقط. والمفتاح غير الموجود متوقف. لوحة الإدارة تنشئ المفاتيح وتعدلها، وكل تغيير يُسجل في سجل العمليات. لكل بيئة مفاتيحها.",
      },
      acceptanceCriteria: {
        en: [
          "A new flag is OFF; /config/flags lists it as false for everyone.",
          "TESTERS: true only for the listed user IDs (on any of their personas); false signed out.",
          "PERCENT 0 = only testers; 100 = every signed-in account; the same account keeps its answer between calls.",
          "ON: true signed out too.",
          "A non-admin gets 403 on /admin/feature-flags; a bad key 400; a duplicate 409.",
          "An admin needs flags.view to list flags and flags.edit to create or change one (403 ADMIN_PERMISSION_REQUIRED otherwise).",
          "Every create/change appears in سجل العمليات as «تعديل مفتاح ميزة».",
        ],
        ar: [
          "المفتاح الجديد متوقف للجميع.",
          "المختبرون فقط يرونه في حالة «المختبرون فقط».",
          "النسبة 0 للمختبرين فقط و100 لكل المسجلين، والحساب نفسه يبقى على نتيجته.",
          "«مفعّل للجميع» يشمل غير المسجلين.",
          "غير المشرف يرد 403، والمفتاح غير الصالح 400، والمكرر 409.",
          "المشرف يحتاج flags.view للعرض وflags.edit للإنشاء والتعديل (وإلا 403).",
          "كل تغيير يظهر في سجل العمليات.",
        ],
      },
      testScenarios: {
        en: [
          "Automated: features/feature-flags/feature-flags.service.spec.ts.",
          "Dev server: create a flag on admin.dev, set TESTERS with your user ID, GET https://api.dev.buyootna.com/config/flags signed in (true) and signed out (false).",
        ],
        ar: [
          "آلياً: feature-flags.service.spec.ts.",
          "خادم التطوير: إنشاء مفتاح من admin.dev وتجربة /config/flags مسجلاً وغير مسجل.",
        ],
      },
      updatedIn: "feat/admin-roles-audit",
    },
    {
      id: "api-environment-health-and-dev-messaging",
      title: {
        en: "One API image for production and the development server: APP_ENV, a public /health, dev-only SMS/email allowlist, Sentry by environment",
        ar: "صورة API واحدة للإنتاج ولخادم التطوير: APP_ENV وفحص /health العام وقائمة مسموح لها بالرسائل في التطوير وSentry لكل بيئة",
      },
      priority: "P1",
      story: {
        en: "Groundwork for the separate development environment (docs/architecture/environments.md). Both servers run the same production-built image with NODE_ENV=production, so APP_ENV tells them apart: \"development\" on the dev server; anything else or unset is production (a missing value never loosens production). GET /health (no sign-in, no-store) answers { status, environment, commit (GIT_SHA), database } with 200, or 503 when the database can't be reached; deploys and uptime monitors use it. The detailed check stays behind testing-portal/health. On APP_ENV=development, SMS (codes and plain texts) and emails go only to MESSAGING_ALLOWLIST (comma-separated E.164 phones and emails; spaces, dashes and case ignored); any other number is handled like a QA test number (no SMS; the code appears on the testing portal) and any other email is only logged. Production ignores the allowlist. Sentry (@sentry/nestjs) starts only when SENTRY_DSN is set, tagged with APP_ENV and the commit; it reports unexpected (non-HTTP) errors only.",
        ar: "تمهيد لبيئة تطوير منفصلة. الخادمان يشغلان الصورة نفسها مع NODE_ENV=production، ويميز بينهما APP_ENV: القيمة development على خادم التطوير، وأي قيمة أخرى أو غيابها تعني الإنتاج. GET /health دون تسجيل دخول يعيد الحالة والبيئة ورقم النسخة وحالة قاعدة البيانات (200، أو 503 إن تعذر الوصول لقاعدة البيانات). في بيئة التطوير لا تُرسل الرسائل النصية والبريد إلا إلى MESSAGING_ALLOWLIST؛ وأي رقم آخر يُعامل كرقم اختبار (الرمز في بوابة الاختبار) وأي بريد آخر يُسجل فقط. الإنتاج لا يتأثر. Sentry يعمل فقط عند ضبط SENTRY_DSN ويُوسم بالبيئة.",
      },
      acceptanceCriteria: {
        en: [
          "With APP_ENV unset, /health says environment production and SMS/email go to everyone as before.",
          "/health answers 503 with database down when Postgres is unreachable.",
          "With APP_ENV=development, a login code for a number outside MESSAGING_ALLOWLIST is not texted and shows on the testing portal; an allowlisted number gets the SMS.",
          "With APP_ENV=development, an email to an address outside the allowlist is not sent; a mixed recipient list keeps only the allowlisted ones.",
          "Without SENTRY_DSN nothing is reported and the API behaves as before.",
        ],
        ar: [
          "دون APP_ENV يقول /health إن البيئة production وتُرسل الرسائل للجميع كما كانت.",
          "/health يرد 503 عند تعذر الوصول لقاعدة البيانات.",
          "في التطوير لا يُرسل رمز الدخول لرقم خارج القائمة ويظهر في بوابة الاختبار؛ والرقم المسموح يصله.",
          "في التطوير لا يُرسل البريد لعنوان خارج القائمة.",
          "دون SENTRY_DSN لا يُرسل شيء ويعمل الـ API كما كان.",
        ],
      },
      testScenarios: {
        en: [
          "Automated: core/environment/app-env.spec, core/health/health.controller.spec, core/mail/mail.service.spec, core/twilio/twilio.service.spec (development allowlist case).",
          "Dev server: curl https://api.dev.buyootna.com/health shows environment development and the deployed commit; sign up with a non-allowlisted number and read the code on the dev testing portal.",
        ],
        ar: [
          "آلياً: app-env.spec و health.controller.spec و mail.service.spec و twilio.service.spec.",
          "خادم التطوير: curl https://api.dev.buyootna.com/health؛ والتسجيل برقم خارج القائمة وقراءة الرمز من بوابة الاختبار.",
        ],
      },
      updatedIn: "chore/env-groundwork",
    },
    {
      id: "api-company-clients-and-invoice-delivery",
      title: {
        en: "Company client list API; invoices to any dealt-with client, cancel, email/SMS to outside clients with a per-plan SMS allowance, private invoice link",
        ar: "واجهة قائمة عملاء الشركة؛ فواتير لأي عميل تعاملت معه الشركة، والإلغاء، والإرسال بالبريد/الرسائل للعميل الخارجي برصيد رسائل لكل باقة، ورابط خاص للفاتورة",
      },
      priority: "P1",
      story: {
        en: "For «قائمة العملاء» and the reworked «اصدار فاتورة» (owner, Figma 11057-11191). New tables CompanyClient (a company's private entry for a Buyootna persona it dealt with, or an outside client with name + phone/email; internal name, colour, status ACTIVE/FEATURED/EXTERNAL, pin) and CompanyClientNote (optionally about one of the client's requests). Routes under /users/profile/clients (company persona only; another company's entry reads 404): GET list (cards total / new this month in Kuwait time / with active requests / external; search name, internal name, phone, email; filter all/active/external/featured; sort: pinned first, then last dealing, or newest/oldest added), GET candidates (the invoice picker: the list plus personas that sent the company a request, had one accepted by it or got its invoice — never blocked or disabled accounts), POST (add a dealt-with persona, or an outside client with a valid Kuwait phone or email; duplicates 409), GET :id (details, requests, invoices, notes), PATCH :id (internal name, colour from a fixed palette, status, pin), DELETE :id (the entry and its notes; invoices and requests stay), notes CRUD, GET :id/requests/:requestId (that request's invoices and notes). POST /users/profile/invoices now takes clientId (a list entry), identityId (a dealt-with persona), or an outside client (clientName + clientPhone/clientEmail, saveToClients, send {email, sms}); requestId is optional and must be this company's accepted/completed request of the same client; clientName is «الاسم في الفاتورة». A persona gets the invoice in فواتير الخدمات with a notification with or without a request. An outside client's invoice gets a private 24-byte code; email (Resend, at most 50 invoice emails a company per Kuwait day) and/or SMS (Twilio TWILIO_SMS_FROM; one SMS taken atomically from the current period's allowance, given back if it fails) carry https://buyootna.cloud/invoice/<code>; creating never fails because sending did, and the answer says sent / failed / skipped / no_allowance / limit. GET /public/invoices/:code (no sign-in) shows it without contact or delivery details. PATCH /users/profile/invoices/:id/cancel cancels an unpaid invoice (kept; the client sees CANCELLED and is notified; it leaves the company's lists). GET /users/profile/sms-allowance gives total / used / remaining / periodEndsAt / available. CompanyPlan.smsInvoiceAllowance (quarterly 30, half-year 75, annual 180; trial 0), editable via PATCH /admin/company-plans/:id (audit-logged); CompanySubscription.smsUsed counts per period.",
        ar: "لأجل «قائمة العملاء» و«اصدار فاتورة» الجديدة (Figma 11057-11191). جداول جديدة: CompanyClient (بطاقة خاصة بالشركة لعميل من بيوتنا تعاملت معه أو لعميل خارجي بالاسم والهاتف/البريد؛ اسم داخلي ولون وحالة وتثبيت) وCompanyClientNote (ملاحظة قد تخص أحد طلباته). مسارات /users/profile/clients للشركة فقط: القائمة بالبطاقات الأربع والبحث والتصفية والترتيب (المثبت أولاً ثم آخر تعامل)، ومرشحو منتقي الفاتورة (القائمة + من أرسل طلباً للشركة أو قبلت طلبه أو أصدرت له فاتورة، دون المحظورين)، والإضافة، وصفحة العميل، والتعديل، والحذف من القائمة (تبقى الفواتير والطلبات)، والملاحظات. وPOST /users/profile/invoices يقبل clientId أو identityId أو عميلاً خارجياً مع خيار الإرسال؛ والطلب اختياري ويجب أن يكون مقبولاً/مكتملاً لنفس العميل. يصل الفاتورة لعميل بيوتنا حتى دون طلب. للعميل الخارجي رمز خاص؛ ويُرسل البريد (حتى 50 يومياً) و/أو الرسالة (من رصيد الباقة، وتعود إن فشل الإرسال) برابط https://buyootna.cloud/invoice/<code>؛ ولا يفشل الإنشاء بسبب الإرسال. GET /public/invoices/:code دون تسجيل دخول. وإلغاء الفاتورة غير المدفوعة (تبقى، والعميل يراها ملغاة ويُبلَّغ). ورصيد الرسائل في GET /users/profile/sms-allowance؛ ولكل باقة شركة رصيد (30/75/180، والتجربة 0) قابل للتعديل من لوحة الإدارة.",
      },
      acceptanceCriteria: {
        en: [
          "Another company's client entry, note or invoice reads 404; a non-company persona gets 404 on /users/profile/clients.",
          "Only dealt-with personas can be added or invoiced; blocked/disabled accounts are never offered.",
          "An invoice to a listed app user without a request reaches their فواتير الخدمات.",
          "An outside client's SMS takes one from the allowance; at 0 the answer is no_allowance and nothing is sent; a failed SMS gives it back.",
          "The public link shows the invoice without phone/email; a cancelled one reads CANCELLED.",
          "A paid invoice can't be cancelled.",
        ],
        ar: [
          "بطاقة عميل أو ملاحظة أو فاتورة لشركة أخرى ترد 404.",
          "لا يُضاف ولا يُفوتر إلا من تعاملت معه الشركة، ولا يظهر المحظور أو المعطل.",
          "فاتورة لعميل في القائمة دون طلب تصل إلى فواتير الخدمات لديه.",
          "رسالة العميل الخارجي تُخصم من الرصيد؛ وعند 0 لا تُرسل؛ والفاشلة تعود للرصيد.",
          "الرابط الخاص يعرض الفاتورة دون الهاتف/البريد؛ والملغاة تظهر CANCELLED.",
          "لا يمكن إلغاء فاتورة مدفوعة.",
        ],
      },
      testScenarios: {
        en: [
          "Automated: company-clients.service.spec, company-invoices.service.spec, invoice-delivery.service.spec, admin-company-plans.spec, twilio.service.spec; e2e: test/company/clients-invoices.e2e-spec.ts (real database, migrations from scratch).",
          "Production after CD: GET /users/profile/sms-allowance as a company (available should be true if TWILIO_SMS_FROM is set).",
        ],
        ar: [
          "آلياً: company-clients.service.spec و company-invoices.service.spec و invoice-delivery.service.spec و admin-company-plans.spec و twilio.service.spec؛ وتكامل: test/company/clients-invoices.e2e-spec.ts.",
          "في الإنتاج بعد النشر: GET /users/profile/sms-allowance كشركة.",
        ],
      },
      updatedIn: "feat/company-clients",
    },
    {
      id: "api-company-invoice-design-fields",
      title: {
        en: "Company invoices: due date, project, client location; the view adds client type, client number and status",
        ar: "فواتير الشركات: تاريخ الاستحقاق والمشروع وموقع العميل؛ والعرض يضيف نوع العميل ورقمه والحالة",
      },
      priority: "P2",
      story: {
        en: "For the invoice design, CompanyInvoice gets nullable dueDate, project and clientLocation (migration 20261201120000). POST /users/profile/invoices accepts them (optional; project/location trimmed, max 100; a dueDate before issueDate is refused with «تاريخ الاستحقاق يجب ألا يسبق تاريخ الاصدار»). Every invoice view (company and client lists, one invoice) adds dueDate, project, clientLocation, clientType («فرد» / «شركة» / «مكتب» from the client's persona, «عميل خارجي» for a typed name), clientNo («CUS-00248»: the same for the same client of a company, from a hash — no new table) and paymentStatus (PAID / OVERDUE past the due date / PENDING). The stored status column is unchanged.",
        ar: "لأجل تصميم الفاتورة، أُضيف إلى CompanyInvoice تاريخ الاستحقاق والمشروع وموقع العميل (اختيارية). يقبلها POST /users/profile/invoices (اختيارية؛ ويرفض تاريخ استحقاق قبل تاريخ الاصدار). وكل عرض للفاتورة يضيفها مع نوع العميل («فرد» / «شركة» / «مكتب»، أو «عميل خارجي» للاسم المكتوب) ورقم العميل («CUS-00248»، ثابت لنفس العميل لدى الشركة) وحالة الدفع (PAID / OVERDUE / PENDING).",
      },
      acceptanceCriteria: {
        en: ["Creating with the three fields stores and returns them; without them, null.", "dueDate < issueDate → 400.", "clientNo is stable per client; clientType follows the client's persona."],
        ar: ["الإنشاء بالحقول الثلاثة يحفظها ويعيدها؛ ودونها null.", "تاريخ استحقاق قبل الاصدار ← 400.", "رقم العميل ثابت لكل عميل؛ ونوعه حسب حسابه."],
      },
      testScenarios: {
        en: ["Automated: company-invoices.service.spec, service-invoice.view.spec."],
        ar: ["آلياً: company-invoices.service.spec و service-invoice.view.spec."],
      },
      updatedIn: "feat/invoice-design",
    },
    {
      id: "api-map-pins-real-rating",
      title: {
        en: "Map pins: a company's real rating and name, and «مميز» on listings",
        ar: "دبابيس الخريطة: التقييم الحقيقي للشركة واسمها، و«مميز» للإعلانات",
      },
      priority: "P2",
      story: {
        en: "GET /map/discover?type=company returned a fixed «4.5 ★» on every company pin. It now returns each company's real rating (one decimal, «3.5») and reviewsCount from the same stats as its profile (IdentityStatsService), and none before its first review, plus the company's name for pins without a logo. Listing pins carry isFeatured: true when featured. The app draws the star itself and strips a «★» from older responses.",
        ar: "كان GET /map/discover?type=company يعيد «4.5 ★» ثابتة لكل شركة. صار يعيد تقييمها الحقيقي (برقم عشري واحد «3.5») و reviewsCount من نفس إحصاءات ملفها، ولا تقييم قبل أول مراجعة، واسم الشركة للدبابيس بلا شعار. ودبابيس الإعلانات تحمل isFeatured: true للمميز. التطبيق يرسم النجمة بنفسه ويحذف «★» من الردود القديمة.",
      },
      acceptanceCriteria: {
        en: ["A company with reviews: its pin's rating equals its profile's.", "A company with none: no rating field.", "A featured listing's pin has isFeatured: true; others have none."],
        ar: ["شركة لها مراجعات: تقييم دبوسها يساوي تقييم ملفها.", "شركة بلا مراجعات: لا حقل تقييم.", "دبوس الإعلان المميز فيه isFeatured: true، وغيره بلا الحقل."],
      },
      testScenarios: {
        en: ["curl /map/discover with type=company over Kuwait and compare a company's rating with its profile.", "Automated: map.service.spec."],
        ar: ["استدعِ /map/discover بـ type=company فوق الكويت وقارن تقييم شركة بملفها.", "آلياً: map.service.spec."],
      },
      updatedIn: "feat/map-figma",
    },
    {
      id: "offices-verified-then-rating",
      title: {
        en: "«مكاتب عقارية» and «شركات»: verified first, then the highest rated",
        ar: "«مكاتب عقارية» و«شركات»: الموثق أولاً، ثم الأعلى تقييماً",
      },
      priority: "P1",
      story: {
        en: "Owner: on the home «مكاتب عقارية» tab an unverified office sat between verified ones — the list was newest first. GET /offices now orders verified offices first, then by rating (the same rating the cards show, from the reviews), then by number of reviews, newest first on ties. The order is worked out over all matching offices before paging, so page 2 continues it. Search and the area filter are unchanged. «شركات» (GET /users/companies) does the same by default («الكل» = sort NEWEST): verified first, then the highest rated, then the newest; the explicit sorts (الأعلى تقييماً, الأقل تقييماً, الأكثر مشاريع) are unchanged.",
        ar: "المالك: في تبويب «مكاتب عقارية» ظهر مكتب غير موثق بين مكاتب موثقة لأن الترتيب كان حسب الأحدث. صار الترتيب: الموثقة أولاً، ثم الأعلى تقييماً (نفس التقييم الظاهر)، ثم الأكثر تقييمات، ثم الأحدث. ويُحسب قبل تقسيم الصفحات فتكمله الصفحة الثانية. البحث وفلتر المنطقة دون تغيير. و«شركات» بنفس الترتيب افتراضياً («الكل»): الموثقة أولاً ثم الأعلى تقييماً ثم الأحدث، وخيارات الترتيب الأخرى دون تغيير.",
      },
      acceptanceCriteria: {
        en: ["Every verified office comes before any unverified one.", "Within each group, a higher rating comes first.", "Scrolling to the next page continues the same order."],
        ar: ["كل مكتب موثق يظهر قبل أي مكتب غير موثق.", "داخل كل مجموعة، الأعلى تقييماً أولاً.", "التمرير للصفحة التالية يكمل نفس الترتيب."],
      },
      testScenarios: {
        en: ["Open الرئيسية → مكاتب عقارية; scroll the list.", "Automated: users-directory.offices.spec, users-directory.service.spec (companies)."],
        ar: ["افتح الرئيسية ← مكاتب عقارية ومرّر القائمة.", "آلياً: users-directory.offices.spec."],
      },
      updatedIn: "fix/offices-verified-first",
    },
    {
      id: "api-stories-bahrain-bucket",
      title: {
        en: "Stories stored in the UAE (me-central-1) when configured; old ones keep loading from Stockholm",
        ar: "تخزين القصص في الإمارات (me-central-1) عند الإعداد؛ والقديمة تبقى من ستوكهولم",
      },
      priority: "P2",
      story: {
        en: "Stories fast, step 2 (AWS declined CloudFront for now). Each story records its bucket (mediaBucket / mediaRegion, migration 20261124100000_story_media_bucket). With STORIES_S3_BUCKET and STORIES_S3_REGION set, new stories upload to that bucket in the UAE (me-central-1; Bahrain did not respond) — much closer to Kuwait than Stockholm — and their links, file checks, deletes and the daily orphan sweep use it. Stories without a bucket (all existing ones, and every story until it's configured) stay on the default bucket, so highlights keep working with no copying. StorageService.forBucket gives the same storage on another bucket with the same credentials; reels and every other feature are untouched. Production status (2026-12-03): switched off (the settings were removed from docker-compose.yaml) while AWS's UAE region is down; new stories go to Stockholm.",
        ar: "القصص السريعة، الخطوة الثانية (رفضت AWS خدمة CloudFront حالياً). تسجّل كل قصة مكان ملفاتها. عند ضبط STORIES_S3_BUCKET وSTORIES_S3_REGION تُرفع القصص الجديدة إلى ذلك المخزن في الإمارات (me-central-1؛ البحرين لم تستجب) — أقرب بكثير للكويت من ستوكهولم — وتستخدمه الروابط وفحص الملفات والحذف والتنظيف اليومي. والقصص دون مخزن (كل الحالية، وكل قصة حتى الإعداد) تبقى في المخزن الافتراضي، فتعمل المميزة دون نسخ. والريلز وباقي الخصائص دون تغيير.",
      },
      acceptanceCriteria: {
        en: [
          "Without the settings: nothing changes.",
          "With them: a new story's links come from s3.me-central-1; an old highlight still loads.",
          "Expired UAE stories are deleted there; the orphan sweep covers both buckets.",
        ],
        ar: [
          "دون الإعدادات: لا يتغير شيء.",
          "معها: روابط القصة الجديدة من s3.me-central-1، والمميزة القديمة ما زالت تعمل.",
          "القصص المنتهية في الإمارات تُحذف هناك، والتنظيف يشمل المخزنين.",
        ],
      },
      testScenarios: {
        en: ["After the AWS setup (docs/stories-performance.md): post a story, open an old highlight.", "Automated: storage.service.spec (forBucket), stories-media.service.spec, stories.upload.spec, stories-cleanup.service.spec."],
        ar: ["بعد إعداد AWS: انشر قصة وافتح مميزة قديمة.", "آلياً: storage.service.spec وstories-media.service.spec وstories.upload.spec وstories-cleanup.service.spec."],
      },
      updatedIn: "hotfix/stories-back-to-stockholm",
    },
    {
      id: "api-profile-cover",
      title: {
        en: "Profile cover for companies and offices (coverUrl)",
        ar: "صورة الغلاف للشركات والمكاتب (coverUrl)",
      },
      priority: "P2",
      story: {
        en: "CompanyIdentityData and OfficeIdentityData gain a nullable coverUrl (migration 20261123220000_profile_cover). PATCH /identities/:id accepts a `cover` file (JPEG/PNG/WebP, at most 5 MB; individuals refused) and `removeCover=true`. The cover goes to company-covers / office-covers; the old file is deleted once the change is saved, and a new upload is removed if the save fails. coverUrl is returned on the identity, /users/me and the public company / office details.",
        ar: "يضاف coverUrl اختياري إلى CompanyIdentityData وOfficeIdentityData. يقبل PATCH /identities/:id ملف `cover` (JPEG/PNG/WebP حتى 5 ميجا؛ يُرفض للأفراد) و`removeCover=true`. يُحفظ الغلاف في company-covers / office-covers، ويُحذف القديم بعد الحفظ، ويُحذف الرفع الجديد إن فشل الحفظ. ويُعاد coverUrl في الهوية و/users/me وتفاصيل الشركة والمكتب العامة.",
      },
      acceptanceCriteria: {
        en: ["A cover is stored and returned; replacing or removing deletes the old file.", "Wrong type or over 5 MB → 400, nothing uploaded."],
        ar: ["الغلاف يُحفظ ويُعاد، والاستبدال أو الإزالة يحذف القديم.", "نوع خاطئ أو أكبر من 5 ميجا ← 400 دون رفع."],
      },
      testScenarios: {
        en: ["Automated: identities.service.spec (cover: upload, replace, remove, checks, failed save, office folder)."],
        ar: ["آلياً: identities.service.spec (الغلاف: رفع، استبدال، إزالة، تحقق، فشل الحفظ، مجلد المكتب)."],
      },
      updatedIn: "feat/profile-cover",
    },
    {
      id: "api-stories-cloudfront-links",
      title: {
        en: "Stories: CloudFront links when configured (one link for the story's life)",
        ar: "القصص: روابط CloudFront عند إعدادها (رابط واحد طوال عمر القصة)",
      },
      priority: "P2",
      story: {
        en: "Stories fast, phase 2. With CLOUDFRONT_DOMAIN, CLOUDFRONT_KEY_PAIR_ID and CLOUDFRONT_PRIVATE_KEY set, a story's photo, video and poster come from CloudFront: served from an edge near Kuwait instead of S3 in Stockholm. Links are signed (canned policy) until the story's own expiry, so the same story keeps the same link — the phone's video cache and the CDN can reuse it. Archive and highlights get an hourly link. Without the settings, or with a broken key, nothing changes: S3 presigned links as before. Setup steps in docs/stories-performance.md.",
        ar: "القصص السريعة، المرحلة الثانية. عند ضبط CLOUDFRONT_DOMAIN وCLOUDFRONT_KEY_PAIR_ID وCLOUDFRONT_PRIVATE_KEY تأتي صورة القصة وفيديوها من CloudFront: من نقطة قريبة من الكويت بدلاً من S3 في ستوكهولم. الروابط موقّعة حتى انتهاء القصة، فتحتفظ القصة بالرابط نفسه — فيعيد الجهاز والـCDN استخدامه. والأرشيف والمميزة رابط كل ساعة. دون الإعدادات أو بمفتاح تالف لا يتغير شيء: روابط S3 كما كانت. خطوات الإعداد في docs/stories-performance.md.",
      },
      acceptanceCriteria: {
        en: [
          "Configured: story links start with the CloudFront domain and are the same on two reads.",
          "Not configured (or a bad key): links are S3 presigned as before.",
        ],
        ar: [
          "عند الإعداد: روابط القصص تبدأ بنطاق CloudFront ومتطابقة في قراءتين.",
          "دون إعداد (أو بمفتاح تالف): روابط S3 كما كانت.",
        ],
      },
      testScenarios: {
        en: ["After the AWS setup: open a story on two phones and compare the link.", "Automated: storage.service.spec (signature verified with a real key), stories-media.service.spec."],
        ar: ["بعد إعداد AWS: افتح قصة على جهازين وقارن الرابط.", "آلياً: storage.service.spec (توقيع يُتحقق منه بمفتاح حقيقي) وstories-media.service.spec."],
      },
      updatedIn: "feat/stories-cloudfront",
    },
    {
      id: "api-office-verification",
      title: {
        en: "Offices are verified like companies: no licence at sign-up, «طلب التوثيق» for the badge (migration)",
        ar: "تُوثَّق المكاتب مثل الشركات: بلا رخصة عند التسجيل، و«طلب التوثيق» للشارة (ترحيل)",
      },
      priority: "P1",
      story: {
        en: "OfficeIdentityData.licenseNumber is optional (migration 20261121200000_office_verification_request). An office is created APPROVED and unverified, with no ReviewRequest; an older build's licence + image at sign-up becomes a pending CompanyVerificationRequest. GET/POST/PATCH /identities/:id/verification accept an office (a personal profile gets 400); approve copies the licence onto officeData and sets isVerified. Edit profile no longer changes an office's licence. Admin: an office's approve/reject and request-edit go through its «طلب التوثيق» like a company's (the office stays live); التحقق lists offices by badge and request, and its counts come from the request table. The migration turns every PENDING office live, opening a pending request from its sign-up licence when the image is on file.",
        ar: "صار OfficeIdentityData.licenseNumber اختيارياً (الترحيل 20261121200000_office_verification_request). يُنشأ المكتب APPROVED وغير موثق دون ReviewRequest؛ ورخصة الإصدار الأقدم وصورتها عند التسجيل تصبح CompanyVerificationRequest معلقاً. وتقبل GET/POST/PATCH /identities/:id/verification المكتب (والملف الشخصي يُرفض بـ 400)؛ والقبول ينسخ الرخصة إلى officeData ويضبط isVerified. ولم يعد تعديل الملف يغير رخصة المكتب. الإدارة: قبول المكتب أو رفضه وطلب التعديل تمر عبر «طلب التوثيق» مثل الشركة (ويبقى المكتب مفعّلاً)؛ وقائمة التحقق تعرض المكاتب بالشارة والطلب وأعدادها من جدول الطلبات. ويُفعّل الترحيل كل مكتب PENDING ويفتح طلباً معلقاً من رخصة تسجيله إن كانت صورتها محفوظة.",
      },
      acceptanceCriteria: {
        en: [
          "POST office sign-up without a licence: 201, office APPROVED, isVerified false.",
          "An office's POST /identities/:id/verification creates a request; admin approve sets officeData.isVerified and the licence.",
          "After the migration, no office is PENDING; former pending offices with a licence image have a pending request.",
        ],
        ar: [
          "تسجيل مكتب دون رخصة: 201 والمكتب APPROVED وisVerified خطأ.",
          "طلب توثيق المكتب ينشئ طلباً؛ وقبول الإدارة يضبط officeData.isVerified والرخصة.",
          "بعد الترحيل لا يبقى مكتب PENDING؛ والمكاتب المعلقة سابقاً بصورة رخصة لها طلب معلق.",
        ],
      },
      testScenarios: {
        en: [
          "Automated: identities.service.spec, company-verification.service.spec, admin-identity.service.spec, admin-verifications.service.spec.",
          "Migration: on a copy of production data, check offices and requests before/after.",
        ],
        ar: [
          "آلياً: identities.service.spec وcompany-verification.service.spec وadmin-identity.service.spec وadmin-verifications.service.spec.",
          "الترحيل: على نسخة من بيانات الإنتاج تحقق من المكاتب والطلبات قبل وبعد.",
        ],
      },
      updatedIn: "feat/office-verification",
    },
    {
      id: "api-provider-signup-email-otp",
      title: {
        en: "Company/office sign-up is created only after the emailed code",
        ar: "لا يُنشأ حساب الشركة/المكتب إلا بعد رمز البريد",
      },
      priority: "P0",
      story: {
        en: "POST /users/register/company|office created the account at once, with no proof of the email (QA, Critical). Now it checks the form (taken email/phone, licence), uploads the files, holds the signup in memory and emails a code; nothing is written. POST /users/register/company|office/verify {email, otp} creates the login and the persona only with the right code (re-checking the email/phone weren't taken meanwhile). A request without verification: 'email' (an app from before) gets 400 «يرجى تحديث التطبيق لإكمال التسجيل…» and creates nothing. Rate limits: the send cooldown is checked in the service (the multipart body is parsed after guards); wrong codes count towards the verify limit. Starting again replaces the waiting signup and removes its files. Since feat/business-signup-email-or-phone the contact is an email or a Kuwaiti phone (the app's one «البريد الإلكتروني أو رقم الهاتف»): verification: 'phone' with a phone sends the code by SMS (Twilio Verify, as an individual's), keyed by the phone, and …/verify takes {phone, otp} (its verify limit is kept in the service); verification: 'email' needs the email, as before.",
        ar: "كان POST /users/register/company|office ينشئ الحساب فوراً دون إثبات البريد (حرج). أصبح يتحقق من النموذج ويرفع الملفات ويحفظ التسجيل في الذاكرة ويرسل رمزاً إلى البريد دون كتابة أي شيء. وPOST /users/register/company|office/verify {email, otp} ينشئ الحساب والملف فقط بالرمز الصحيح (مع إعادة التحقق من البريد والهاتف). والطلب دون verification: 'email' (تطبيق قديم) يعيد 400 «يرجى تحديث التطبيق لإكمال التسجيل…» دون إنشاء شيء. وحدود الإرسال تُفحص في الخدمة، والرموز الخاطئة تُحسب ضمن حد التحقق. وإعادة البدء تستبدل التسجيل المنتظر وتحذف ملفاته. ومنذ feat/business-signup-email-or-phone صار التواصل بريداً أو هاتفاً كويتياً (حقل التطبيق الواحد «البريد الإلكتروني أو رقم الهاتف»): verification: 'phone' مع هاتف يرسل الرمز برسالة نصية (Twilio Verify كما للأفراد) ومفتاحه الهاتف، و…/verify يقبل {phone, otp}، وverification: 'email' يتطلب البريد كما كان.",
      },
      acceptanceCriteria: {
        en: [
          "POST …/register/company with verification: 'email' returns otpRequired and creates no user.",
          "…/verify with the emailed code creates the user and the company; a wrong code: 400, nothing created.",
          "Without verification: 400 asking to update the app; nothing created.",
        ],
        ar: [
          "POST …/register/company مع verification: 'email' يعيد otpRequired دون إنشاء مستخدم.",
          "…/verify برمز البريد ينشئ المستخدم والشركة؛ والرمز الخاطئ: 400 دون إنشاء.",
          "دون verification: ‏400 يطلب تحديث التطبيق دون إنشاء.",
        ],
      },
      testScenarios: {
        en: [
          "Sign up a company with a new email: no account until the code from the testing portal's الرموز is entered; then sign in works.",
        ],
        ar: [
          "سجّل شركة ببريد جديد: لا يوجد حساب حتى يُدخل الرمز من «الرموز» في بوابة الاختبار؛ ثم يعمل تسجيل الدخول.",
        ],
      },
      updatedIn: "fix/company-signup-otp",
    },
    {
      id: "api-office-plans",
      title: {
        en: "Offices' own plans: regular and featured ads, with a validity",
        ar: "باقات خاصة بالمكاتب: إعلانات عادية ومميزة بصلاحية محددة",
      },
      priority: "P1",
      story: {
        en: "Offices get their own الباقات (Figma 10180:31480; the client's rules, 2026-11-11): الاساسية, one regular ad 2 KD or one featured ad 3 KD; العادية 35 KD = 17 regular + 3 featured; الفضية 70 KD = 44 + 6. A featured ad has الذهبية's benefits with the badge for 30 days. Unused ads are lost when the validity ends: two months (الاساسية, العادية) or six (الفضية), from the purchase; published ads keep their 30 days. GET /plans?audience=OFFICE lists them (GET /plans stays the individuals'); a package is bought by its id; only offices can buy them. Payment credits the regular and featured ads separately with the same end date; publishing, the wallet and the publish choices skip expired credits, an hourly job marks them EXPIRED, and an expired credit says «انتهت صلاحية هذه الباقة.». Credits bought earlier keep no expiry.",
        ar: "أصبح للمكاتب باقاتها (Figma 10180:31480، قواعد العميل 2026-11-11): الاساسية إعلان عادي 2 د.ك أو مميز 3 د.ك؛ العادية 35 د.ك = 17 عادي + 3 مميزة؛ الفضية 70 د.ك = 44 + 6. والإعلان المميز بمزايا الذهبية مع الشارة 30 يوماً. وتسقط الإعلانات غير المستخدمة عند انتهاء الصلاحية: شهرين (الاساسية والعادية) أو 6 شهور (الفضية) من الشراء، وتكمل المنشورة مدتها. ويعرضها GET /plans?audience=OFFICE (ويبقى GET /plans للأفراد)، وتُشترى الباقة برقمها، ولا يشتريها إلا المكتب. وبعد الدفع تُضاف الإعلانات العادية والمميزة كرصيدين بتاريخ انتهاء واحد؛ ويتجاهل النشر والمحفظة الرصيد المنتهي، وتعلّمه مهمة كل ساعة منتهياً، ويقول «انتهت صلاحية هذه الباقة.». والرصيد المشترى سابقاً بلا انتهاء.",
      },
      acceptanceCriteria: {
        en: [
          "GET /plans?audience=OFFICE returns الاساسية, العادية and الفضية with their packages (featuredAdsCount, validityMonths); GET /plans is unchanged.",
          "An individual buying an office plan gets 403 «هذه الباقة خاصة بالمكاتب العقارية».",
          "Buying العادية credits 17 regular and 3 featured ads ending two months later; a featured ad published from them is featured 30 days with up to 15 photos.",
          "After the end date the credits can't be used and show as expired.",
        ],
        ar: [
          "GET /plans?audience=OFFICE يعيد الاساسية والعادية والفضية مع باقاتها؛ وGET /plans كما هو.",
          "شراء فرد لباقة مكتب: 403 «هذه الباقة خاصة بالمكاتب العقارية».",
          "شراء العادية يضيف 17 إعلاناً عادياً و3 مميزة تنتهي بعد شهرين؛ والإعلان المميز المنشور منها مميز 30 يوماً بحتى 15 صورة.",
          "بعد تاريخ الانتهاء لا يمكن استخدام الرصيد ويظهر منتهياً.",
        ],
      },
      testScenarios: {
        en: [
          "As an office, buy الاساسية's «1 اعلان مميز» (packageId) and publish with it: the ad is featured for 30 days; the wallet shows its end date.",
        ],
        ar: [
          "كمكتب، اشترِ «1 اعلان مميز» من الاساسية (packageId) وانشر منه: الإعلان مميز 30 يوماً، والمحفظة تعرض تاريخ الانتهاء.",
        ],
      },
      updatedIn: "feat/office-plans-api",
    },
    {
      id: "api-sms-own-code-and-test-numbers",
      title: {
        en: "Phone codes QA can see: our own SMS, and test numbers with no SMS",
        ar: "رموز الهاتف ظاهرة لفريق الاختبار: رسائلنا الخاصة وأرقام اختبار بلا رسائل",
      },
      priority: "P2",
      story: {
        en: "Twilio Verify makes its own phone code unless custom codes are enabled on the account, so the testing portal's الرموز showed «can't be shown». Two server settings change that. TWILIO_SMS_FROM (a Messaging Service SID MG… or a registered sender): the server makes the code, sends «رمز التحقق في بيوتنا: …» as a plain SMS and checks it itself, so every phone code is on the portal, like email codes. TESTING_SMS_TEST_NUMBERS (E.164 prefixes such as +9655000): matching numbers get no SMS; the code is only on the portal, so QA can sign up with made-up numbers. Unset, both are off and Verify works as before. TESTING_SHOW_SMS_CODES=false turns both off; test numbers must be removed before launch.",
        ar: "يصنع Twilio Verify رمز الهاتف بنفسه ما لم تُفعَّل الرموز المخصصة في الحساب، فكانت «الرموز» في بوابة الاختبار تقول إنه لا يمكن إظهاره. إعدادان في الخادم يغيّران ذلك: TWILIO_SMS_FROM (معرّف خدمة رسائل MG… أو مرسل مسجّل) فيصنع الخادم الرمز ويرسله رسالة عادية ويتحقق منه بنفسه، فتظهر كل رموز الهاتف في البوابة كرموز البريد؛ وTESTING_SMS_TEST_NUMBERS (بادئات مثل +9655000) فلا تُرسل رسالة للأرقام المطابقة ويظهر الرمز في البوابة فقط، ليسجّل فريق الاختبار بأرقام وهمية. دون ضبطهما يعمل Verify كما كان. وTESTING_SHOW_SMS_CODES=false يوقف الاثنين، ويجب حذف أرقام الاختبار قبل الإطلاق.",
      },
      acceptanceCriteria: {
        en: [
          "With TESTING_SMS_TEST_NUMBERS=+9655000: signing up with 5000xxxx sends no SMS; the code is on الرموز and works once.",
          "Other numbers are unaffected by the test prefixes.",
          "With TWILIO_SMS_FROM set: the phone gets «رمز التحقق في بيوتنا: ……», the same code is on الرموز and works once; a newer code replaces the older one.",
          "A prefix shorter than the country code plus 4 digits is ignored.",
          "Neither set: Verify as before; the health card says which way codes go.",
        ],
        ar: [
          "مع TESTING_SMS_TEST_NUMBERS=+9655000: التسجيل برقم 5000xxxx لا يرسل رسالة، ويظهر الرمز في «الرموز» ويعمل مرة واحدة.",
          "الأرقام الأخرى لا تتأثر ببادئات الاختبار.",
          "مع ضبط TWILIO_SMS_FROM: تصل الرسالة «رمز التحقق في بيوتنا: ……» ويظهر الرمز نفسه في «الرموز» ويعمل مرة واحدة، والرمز الأحدث يلغي الأقدم.",
          "البادئة الأقصر من رمز الدولة وأربعة أرقام تُتجاهل.",
          "دون ضبطهما يعمل Verify كما كان، وبطاقة الحالة تبيّن طريقة الإرسال.",
        ],
      },
      testScenarios: {
        en: [
          "Set TESTING_SMS_TEST_NUMBERS=+9655000 on the server; in the app sign up with 50001234; open the testing portal › الرموز: the code is there; enter it: the account is created.",
        ],
        ar: [
          "اضبط TESTING_SMS_TEST_NUMBERS=+9655000 في الخادم؛ سجّل في التطبيق بالرقم 50001234؛ افتح بوابة الاختبار ← الرموز: يظهر الرمز؛ أدخله: يُنشأ الحساب.",
        ],
      },
      updatedIn: "feat/sms-own-code",
    },
    {
      id: "api-add-persona-requires-terms",
      title: {
        en: "Adding a company or office requires the terms, recorded on the new profile",
        ar: "إضافة شركة أو مكتب تتطلب الموافقة على الشروط وتُسجَّل على الملف الجديد",
      },
      priority: "P1",
      story: {
        en: "POST /identities/company and POST /identities/office (adding a profile to a signed-in account) now require acceptTerms: true (the string 'true' from multipart, or true in JSON) and refuse anything else with 400 «يجب الموافقة على شروط الاستخدام وسياسة الخصوصية للمتابعة». The new profile stores termsAcceptedAt and termsVersion (Identity, nullable: older profiles have none). Sign-up's POST /users/register/company|office is unchanged.",
        ar: "أصبح POST /identities/company وPOST /identities/office (إضافة ملف لحساب مسجّل) يتطلبان acceptTerms: true (النص 'true' في multipart أو true في JSON) ويرفضان غيره بخطأ 400 «يجب الموافقة على شروط الاستخدام وسياسة الخصوصية للمتابعة». ويخزن الملف الجديد termsAcceptedAt وtermsVersion (فارغان للملفات الأقدم). ولم يتغير تسجيل POST /users/register/company|office.",
      },
      acceptanceCriteria: {
        en: [
          "Without acceptTerms, or with false, 'false' or any other value: 400 with the message; nothing is created or uploaded.",
          "With acceptTerms 'true': the company or office is created as before, and its Identity row has termsAcceptedAt (now) and termsVersion (the current TERMS_VERSION).",
          "Existing profiles keep null in both.",
        ],
        ar: [
          "دون acceptTerms أو بقيمة false أو 'false' أو غيرها: 400 مع الرسالة، ولا يُنشأ أو يُرفع شيء.",
          "مع acceptTerms 'true': تُنشأ الشركة أو المكتب كما كان، وفي سجل Identity قيمة termsAcceptedAt (الآن) وtermsVersion (نسخة الشروط الحالية).",
          "الملفات الموجودة تبقى قيمتاها فارغتين.",
        ],
      },
      testScenarios: {
        en: [
          "As an individual, POST /identities/company (multipart: name, specialty) without acceptTerms: 400; add acceptTerms=true: 201, and the Identity row has termsAcceptedAt and termsVersion.",
        ],
        ar: [
          "كفرد، أرسل POST /identities/company (multipart: name وspecialty) دون acceptTerms: ‏400؛ أضف acceptTerms=true: ‏201، وفي سجل Identity قيمتا termsAcceptedAt وtermsVersion.",
        ],
      },
      updatedIn: "fix/add-company-requires-terms",
    },
    {
      id: "api-payment-discount-codes",
      title: {
        en: "Payments: discount codes, the chosen Tap method, and a quote before paying",
        ar: "المدفوعات: أكواد الخصم، وطريقة الدفع المختارة في Tap، وملخص قبل الدفع",
      },
      priority: "P1",
      story: {
        en: "For the app's new «الدفع» screen. POST /payments/quote (signed in) returns what is bought (title, subtitle), price, discount, total and the payment methods offered, for a plan package, a company subscription or featuring an ad, with an optional «كود الخصم»; it writes nothing. The three charge endpoints accept discountCode and method (apple_pay, google_pay, card, knet → Tap's src_apple_pay, src_google_pay, src_card, src_kw.knet; TAP_SOURCES lists those offered). A code is checked on the server (active, dates, uses, one per account, purchase type, minimum) and its discount stored on the invoice (originalAmount, discountAmount, discountCodeId); amount is what is charged. A total of 0 is fulfilled without Tap. A use is counted only once the invoice is paid, so a failed payment never uses a code up. GET /payments/status/:invoiceId also returns purpose, planName, planDetails and endsAt for the success popup. Admin: GET/POST/PATCH /admin/discount-codes.",
        ar: "لشاشة «الدفع» الجديدة في التطبيق. يعيد POST /payments/quote (للمسجّل) ما يُشترى والسعر والخصم والإجمالي وطرق الدفع المتاحة، لباقة إعلانات أو اشتراك شركة أو تمييز إعلان، مع «كود الخصم» اختيارياً؛ دون أن يكتب شيئاً. وتقبل نقاط الدفع الثلاث discountCode وmethod (apple_pay وgoogle_pay وcard وknet ← مصادر Tap؛ وTAP_SOURCES يحدد المتاح). يُتحقق من الكود في الخادم (فعّال، التواريخ، الاستخدامات، مرة لكل حساب، نوع الشراء، الحد الأدنى) ويُحفظ الخصم في الفاتورة؛ وamount هو المبلغ المدفوع. الإجمالي 0 يُفعَّل دون Tap. ولا يُحسب الاستخدام إلا بعد دفع الفاتورة. ويعيد GET /payments/status/:invoiceId أيضاً purpose وplanName وplanDetails وendsAt لنافذة النجاح. وللإدارة: GET/POST/PATCH /admin/discount-codes.",
      },
      acceptanceCriteria: {
        en: [
          "Quote: price, discount 0 and total without a code; with a valid code the discount (percent, capped percent or fixed, in fils) and the total.",
          "An unknown, inactive, expired, used-up, already-used-by-you, wrong-type or under-minimum code is refused with its Arabic reason, and no invoice is made.",
          "A charge with a code stores originalAmount, discountAmount and discountCodeId and charges the total; method opens Tap on that method; an unknown or not offered method is refused.",
          "A code covering the whole price: PAID without Tap, and the use counted once.",
          "An unpaid (pending or failed) invoice does not count a use; a paid one counts it once, even when Tap's redirect and webhook both arrive.",
        ],
        ar: [
          "الملخص: السعر والخصم 0 والإجمالي دون كود؛ ومع كود صحيح الخصم (نسبة أو نسبة بحد أعلى أو مبلغ ثابت، بالفلس) والإجمالي.",
          "الكود غير الموجود أو غير الفعّال أو المنتهي أو المستنفد أو المستخدم من قبلك أو لغير هذا الشراء أو دون الحد الأدنى يُرفض مع السبب، ولا تُنشأ فاتورة.",
          "الدفع مع كود يحفظ المبلغ الأصلي والخصم والكود ويدفع الإجمالي؛ وmethod يفتح Tap على تلك الطريقة؛ والطريقة غير المعروفة أو غير المتاحة تُرفض.",
          "كود يغطي السعر كاملاً: مدفوعة دون Tap، ويُحسب الاستخدام مرة.",
          "الفاتورة غير المدفوعة لا تحسب استخداماً؛ والمدفوعة تحسبه مرة واحدة حتى مع وصول redirect وwebhook من Tap.",
        ],
      },
      testScenarios: {
        en: [
          "Create SAVE25 (25%, PLAN) in the admin; quote a 5 KWD package with it: discount 1.25, total 3.75.",
          "Charge it with method knet on Tap test keys: Tap's page opens on KNET; the invoice shows 3.75 / 5 / 1.25; SAVE25 uses still 0 until paid.",
          "A 100% code: PAID at once; quoting it again says «سبق أن استخدمت كود الخصم هذا».",
        ],
        ar: [
          "أنشئ SAVE25 (25%، باقات) في لوحة الإدارة؛ واطلب ملخص باقة 5 د.ك به: الخصم 1.25 والإجمالي 3.75.",
          "ادفع بطريقة knet بمفاتيح Tap التجريبية: تفتح صفحة Tap على كي نت؛ والفاتورة 3.75 / 5 / 1.25؛ واستخدامات SAVE25 تبقى 0 حتى الدفع.",
          "كود 100%: مدفوعة فوراً؛ وطلبه مرة أخرى يعيد «سبق أن استخدمت كود الخصم هذا».",
        ],
      },
      updatedIn: "feat/payment-discount-codes",
    },
    {
      id: "api-verified-company-fields-locked",
      title: {
        en: "A verified company's name and specialty can't change (VERIFIED_FIELDS_LOCKED)",
        ar: "اسم الشركة الموثقة وتخصصها لا يتغيران (VERIFIED_FIELDS_LOCKED)",
      },
      priority: "P1",
      story: {
        en: "Once CompanyIdentityData.isVerified is true, PATCH /identities/:id and the profile update (users-profile) refuse a different non-empty name or specialty with 400 { code: 'VERIFIED_FIELDS_LOCKED', message: 'لا يمكن تغيير اسم الشركة أو التخصص بعد توثيق الحساب' }, before anything is written. The values on file, sent back on every save, and empty values pass. Unverified companies and the admin endpoints are unaffected.",
        ar: "عندما تكون CompanyIdentityData.isVerified صحيحة، يرفض PATCH /identities/:id وتحديث الملف (users-profile) اسماً أو تخصصاً مختلفاً غير فارغ بالرد 400 { code: 'VERIFIED_FIELDS_LOCKED'، message: 'لا يمكن تغيير اسم الشركة أو التخصص بعد توثيق الحساب' } قبل كتابة أي شيء. والقيم المحفوظة التي تُعاد مع كل حفظ والقيم الفارغة تمر. ولا تتأثر الشركات غير الموثقة ولا واجهات الإدارة.",
      },
      acceptanceCriteria: {
        en: [
          "Verified + a new name or specialty: 400 VERIFIED_FIELDS_LOCKED, no write.",
          "Verified + the same values or empty ones: saved.",
          "Unverified: name and specialty change as before (the services rule still applies to the specialty).",
        ],
        ar: [
          "موثقة + اسم أو تخصص جديد: 400 VERIFIED_FIELDS_LOCKED دون كتابة.",
          "موثقة + القيم نفسها أو فارغة: تُحفظ.",
          "غير موثقة: يتغير الاسم والتخصص كما كان (وتبقى قاعدة الخدمات على التخصص).",
        ],
      },
      testScenarios: {
        en: [
          "Automated: identities.service.spec and users-profile.service.spec («a verified company»).",
        ],
        ar: [
          "آلياً: identities.service.spec وusers-profile.service.spec («a verified company»).",
        ],
      },
      updatedIn: "feat/verified-company-locks-name-specialty",
    },
    {
      id: "api-company-verification-request",
      title: {
        en: "Company verification requests: GET/POST/PATCH /identities/:id/verification",
        ar: "طلبات توثيق الشركات: GET/POST/PATCH /identities/:id/verification",
      },
      priority: "P1",
      story: {
        en: "New CompanyVerificationRequest (migration): PENDING → CHANGES_REQUESTED (issues: a reason per field licenseFile/licenseNumber/licenseActivity/licenseExpiry, plus a note) → APPROVED. GET returns the badge and the latest request; POST (multipart, `license` file ≤10 MB) needs the licence number and image, is refused while one is open or once verified, and checks the number is free platform-wide; PATCH resubmits only the fields sent back. Admin: PATCH /admin/identities/:id/status APPROVED approves the pending request (licence copied onto the company, isVerified true); REJECTED sends it back with the reason and keeps the company live (it never goes REJECTED); POST /admin/identities/:id/request-edit takes `issues` per field. The verifications list and the dashboard's pending list follow the request for companies. A company's licence can no longer be changed through PATCH /identities/:id (older app builds included). Renewal (migration 20261207120000_verification_renewal): a request has a `kind` (NEW / RENEWAL) and `licenseExpiresAt`, the expiry as a date (the app sends `licenseExpiryDate`, else the «15 ابريل 2027» text is read; existing rows were backfilled the same way). GET adds `renewalDue` (verified, the licence expires within 30 days, nothing open) and `license` (the verified licence). POST with `kind: RENEWAL` is allowed only then: number and activity stay as verified, `licenseExpiry` is required, the image optional (the verified one carries over). Sending a renewal back keeps the badge; approving it sets the new expiry and resets the reminder. Fixed: sending an office's request back wrote to the company table and failed (P2025); it now drops the office's own badge.",
        ar: "جدول جديد CompanyVerificationRequest: قيد المراجعة ← بحاجة لاستكمال (سبب لكل حقل) ← معتمد. GET يعيد الشارة وآخر طلب؛ وPOST يحتاج رقم الرخصة وصورتها ويُرفض مع طلب مفتوح أو بعد التوثيق ويتحقق أن الرقم غير مستخدم؛ وPATCH يعيد إرسال الحقول المعادة فقط. الإدارة: الاعتماد ينقل الرخصة للشركة ويوثقها؛ والرفض يعيد الطلب بالسبب وتبقى الشركة نشطة؛ وطلب التعديل يقبل سبباً لكل حقل. وقائمة التوثيق ولوحة المعلومات تتبعان الطلب للشركات. ولم يعد ممكناً تغيير رخصة الشركة عبر PATCH /identities/:id. التجديد: للطلب نوع (NEW / RENEWAL) وتاريخ انتهاء كتاريخ (`licenseExpiresAt`)؛ وGET يضيف `renewalDue` (موثق وتنتهي رخصته خلال 30 يوماً ولا طلب مفتوح) و`license` (الرخصة الموثقة). وPOST بنوع RENEWAL مسموح حينها فقط: الرقم والنشاط كما وُثّقا، وتاريخ الانتهاء مطلوب، والصورة اختيارية. وإعادة التجديد للتعديل تُبقي الشارة؛ واعتماده يضع التاريخ الجديد. وإصلاح: إعادة طلب المكتب للتعديل كانت تكتب في جدول الشركات وتفشل (P2025)؛ صارت تُسقط شارة المكتب نفسه.",
      },
      acceptanceCriteria: {
        en: [
          "POST without the licence image: 400 «صورة الرخصة مطلوبة»; a second POST while one is open: 409.",
          "PATCH changes only the fields in `issues` and returns to PENDING.",
          "Admin approve copies the licence onto the company and sets isVerified.",
          "Admin reject never sets the company REJECTED.",
          "PATCH /identities/:id ignores a company's licence fields and file.",
          "POST kind=RENEWAL: 400 unless verified and within 30 days of expiry; without an image it reuses the verified file.",
          "Sending an office's request back succeeds (no P2025).",
        ],
        ar: [
          "POST دون صورة الرخصة: 400؛ وطلب ثانٍ مع طلب مفتوح: 409.",
          "PATCH يغيّر الحقول المعادة فقط ويعود قيد المراجعة.",
          "اعتماد المشرف ينقل الرخصة ويوثق الشركة.",
          "رفض المشرف لا يجعل الشركة مرفوضة.",
          "PATCH /identities/:id يتجاهل حقول رخصة الشركة وملفها.",
          "POST بنوع RENEWAL: 400 ما لم يكن موثقاً وخلال 30 يوماً من الانتهاء؛ ودون صورة يستخدم الملف الموثق.",
          "إعادة طلب المكتب للتعديل تنجح (دون P2025).",
        ],
      },
      testScenarios: {
        en: [
          "Send a request, ask changes on رقم الرخصة in the admin, resend with a new number, approve: the company is verified with the new number.",
        ],
        ar: [
          "أرسل طلباً، واطلب تعديل رقم الرخصة من الإدارة، وأعد الإرسال برقم جديد، ثم اعتمد: تُوثق الشركة بالرقم الجديد.",
        ],
      },
      updatedIn: "feat/verification-figma",
    },
    {
      id: "api-license-renewal-reminder",
      title: {
        en: "Daily «جدّد رخصة شركتك» reminder, 30 days before a verified licence expires",
        ar: "تذكير يومي «جدّد رخصة شركتك» قبل انتهاء الرخصة الموثقة بـ30 يوماً",
      },
      priority: "P2",
      story: {
        en: "LicenseRenewalService runs daily at 10:00 (server time), only for accounts the `license-renewal` flag is on for (migration 20261207130000_license_renewal_flag adds it OFF: production has real accounts, and a first run would reach every verified licence near or past its expiry at once). It finds verified companies and offices whose licence expires within 30 days, that haven't been reminded for this licence and have no open request, marks them (licenseRenewalNotifiedAt) and sends IDENTITY_LICENSE_EXPIRING: «جدّد رخصة شركتك للحفاظ على التوثيق» (مكتبك for an office), in-app and as a push, with data.route to the renewal form. Approving a renewal clears the mark, so the next licence gets its own reminder. A licence whose expiry couldn't be read gets none. The admin's verification notices (approved, sent back, edit requested) now also carry data.route and go out as a push, with the Figma texts («طلب مراجعة بيانات توثيق شركتك»).",
        ar: "تعمل LicenseRenewalService يومياً الساعة 10:00 (توقيت الخادم)، فقط للحسابات التي مفتاح `license-renewal` مفعّل لها (يُضاف مطفأً: الإنتاج فيه حسابات حقيقية، والتشغيل الأول كان سيصل كل رخصة موثقة قريبة من الانتهاء أو منتهية دفعة واحدة). تجد الشركات والمكاتب الموثقة التي تنتهي رخصتها خلال 30 يوماً ولم تُذكَّر بهذه الرخصة ولا طلب مفتوح لها، فتعلّمها وترسل IDENTITY_LICENSE_EXPIRING: «جدّد رخصة شركتك للحفاظ على التوثيق» (مكتبك للمكتب) داخل التطبيق وكإشعار فوري مع مسار نموذج التجديد. واعتماد التجديد يمسح العلامة فتُذكَّر الرخصة التالية بدورها. والرخصة التي لم يُقرأ تاريخها لا تُذكَّر. وصارت إشعارات التوثيق من المشرف تحمل المسار وتُرسل كإشعار فوري أيضاً، بنصوص التصميم («طلب مراجعة بيانات توثيق شركتك»).",
      },
      acceptanceCriteria: {
        en: [
          "With the flag OFF nothing is sent or marked; on for an account, one reminder per licence: a second run sends nothing.",
          "Licences more than 30 days away, unverified accounts and accounts with an open request get none.",
          "The notification opens the renewal form (mobile-verification-notification-taps).",
        ],
        ar: [
          "والمفتاح مطفأ لا يُرسل ولا يُعلَّم شيء؛ ومفعّلاً لحساب، تذكير واحد لكل رخصة: التشغيل الثاني لا يرسل شيئاً.",
          "الرخص الأبعد من 30 يوماً والحسابات غير الموثقة وذات الطلب المفتوح لا تُذكَّر.",
          "الإشعار يفتح نموذج التجديد.",
        ],
      },
      testScenarios: {
        en: [
          "On the dev server: set a verified company's licence to expire in 20 days, wait for 10:00 (or run the job), check the notification and the push; run it again: nothing new.",
          "Automated: license-renewal.service.spec, license-expiry.spec, admin-identity.service.spec.",
        ],
        ar: [
          "على خادم التطوير: اجعل رخصة شركة موثقة تنتهي بعد 20 يوماً وانتظر 10:00 (أو شغّل المهمة) وتحقق من الإشعار؛ شغّلها ثانية: لا جديد.",
          "آلياً: license-renewal.service.spec وlicense-expiry.spec وadmin-identity.service.spec.",
        ],
      },
      updatedIn: "feat/verification-figma",
    },
    {
      id: "api-company-signup-specialty",
      title: {
        en: "Company sign-up: no licence (it comes with «طلب التوثيق»), «التخصص» required and kept",
        ar: "تسجيل الشركة: دون رخصة (تأتي مع «طلب التوثيق»)، و«التخصص» مطلوب ويبقى",
      },
      priority: "P1",
      story: {
        en: "POST /users/register/company and POST /identities/company no longer need licenseNumber, licenseExpiry or a licence file: the company's licence comes with its verification request. CompanyIdentityData.licenseNumber is optional (migration); a licence that is sent is still normalised and unique across companies and offices. «التخصص» (specialty, the services catalogue's مجال التخصص) is required; older app builds that send only licenseActivity (النشاط) have it taken as the specialty. The company is approved at once and not verified (isVerified false). The specialty stays: deleting all services no longer clears it, and edit profile can change it only while the company has no services. GET /users/company/:id returns specialty. Offices are unchanged and still need their licence.",
        ar: "لم يعد POST /users/register/company وPOST /identities/company يحتاجان رقم الرخصة أو تاريخها أو ملفها: تأتي رخصة الشركة مع طلب التوثيق. وأصبح licenseNumber اختيارياً للشركة (migration)؛ والرخصة المرسلة ما زالت تُوحَّد وتكون فريدة بين الشركات والمكاتب. و«التخصص» مطلوب؛ والنسخ القديمة التي ترسل النشاط فقط يُعتبر نشاطها تخصصاً. تُعتمد الشركة فوراً دون توثيق. ويبقى التخصص: حذف كل الخدمات لم يعد يمسحه، ولا يتغير من تعديل الملف إلا إن لم تكن للشركة خدمات. ويعيد GET /users/company/:id التخصص. والمكاتب كما هي وتحتاج رخصتها.",
      },
      acceptanceCriteria: {
        en: [
          "A company registers with a specialty and no licence: APPROVED, isVerified false, licenseNumber null.",
          "Two companies without a licence can both register.",
          "No specialty (and no النشاط): 400 «التخصص مطلوب».",
          "Deleting all services keeps the specialty; changing it while services exist is refused.",
          "An office without a licence: 400 «رقم الرخصة مطلوب».",
        ],
        ar: [
          "تسجيل شركة بتخصص ودون رخصة: معتمدة وغير موثقة ورقم الرخصة فارغ.",
          "تسجيل شركتين دون رخصة يعمل للاثنتين.",
          "دون تخصص (ودون نشاط): 400 «التخصص مطلوب».",
          "حذف كل الخدمات يبقي التخصص؛ وتغييره مع وجود خدمات يُرفض.",
          "مكتب دون رخصة: 400 «رقم الرخصة مطلوب».",
        ],
      },
      testScenarios: {
        en: [
          "Register a company with only a specialty; open its profile: the specialty shows, no «موثق» badge.",
          "In the admin, the company's licence reads «لم يُرفع الترخيص بعد».",
        ],
        ar: [
          "سجّل شركة بالتخصص فقط؛ افتح ملفها: يظهر التخصص دون شارة «موثق».",
          "في لوحة الإدارة تظهر رخصة الشركة «لم يُرفع الترخيص بعد».",
        ],
      },
      updatedIn: "feat/company-signup-specialty",
    },
    {
      id: "api-office-properties",
      title: {
        en: "Office ads: close (تم البيع), bulk hide / show / delete, and the activity and dashboard fields",
        ar: "إعلانات المكتب: الإغلاق (تم البيع)، والإخفاء والإظهار والحذف بالجملة، وحقول النشاط ولوحة المكتب",
      },
      priority: "P1",
      story: {
        en: "POST /properties/:id/close moves one of your ACTIVE ads to CLOSED (the archive, where it can be republished); anything else is 400. POST /properties/me/bulk { action: hide | show | delete, ids (1-100 UUIDs) } acts on your own ads among the ids in one statement and returns { count }; others' ids are ignored. GET /properties/me/activity adds governorateId, areaId, listingType (SALE / RENT / EXCHANGE) and featuredUntil. GET /offices/me/dashboard adds stats.closedListings and billing.adsTotal (the running packages' maxActiveAds summed).",
        ar: "ينقل POST /properties/:id/close أحد إعلاناتك النشطة إلى CLOSED (المؤرشفة، ويمكن إعادة نشره)، وغير ذلك 400. ويعمل POST /properties/me/bulk { action: hide | show | delete، ids (من 1 إلى 100 معرف UUID) } على إعلاناتك أنت من بين المعرفات دفعة واحدة ويعيد { count }، وتُتجاهل معرفات غيرك. ويضيف GET /properties/me/activity الحقول governorateId وareaId وlistingType (SALE / RENT / EXCHANGE) وfeaturedUntil. ويضيف GET /offices/me/dashboard الحقلين stats.closedListings وbilling.adsTotal (مجموع maxActiveAds للباقات الجارية).",
      },
      acceptanceCriteria: {
        en: [
          "close: your ACTIVE ad → CLOSED and listed with the archive; a draft, an expired ad or someone else's → 400 / 404.",
          "bulk: only your ads change; an unknown action, no ids, a non-UUID or more than 100 → 400.",
          "dashboard: closedListings counts your CLOSED ads; adsTotal is 0 with no package.",
        ],
        ar: [
          "الإغلاق: إعلانك النشط ← CLOSED ويظهر مع المؤرشفة؛ والمسودة أو المنتهي أو إعلان غيرك ← 400 / 404.",
          "بالجملة: تتغير إعلاناتك فقط؛ والإجراء المجهول أو غياب المعرفات أو معرف غير UUID أو أكثر من 100 ← 400.",
          "لوحة المكتب: يعد closedListings إعلاناتك المغلقة؛ وadsTotal يساوي 0 بلا باقة.",
        ],
      },
      testScenarios: {
        en: [
          "As an office, POST /properties/me/bulk { action: 'hide', ids: [your ad, another office's ad] }: count 1, and only yours is hidden.",
          "POST /properties/<live ad>/close, then GET /offices/me/dashboard: closedListings went up by one.",
        ],
        ar: [
          "كمكتب، أرسل POST /properties/me/bulk { action: 'hide'، ids: [إعلانك، إعلان مكتب آخر] }: العدد 1 ويُخفى إعلانك فقط.",
          "أرسل POST /properties/<إعلان نشط>/close ثم GET /offices/me/dashboard: ارتفع closedListings واحداً.",
        ],
      },
      updatedIn: "feat/office-properties",
    },
    {
      id: "api-story-reply",
      title: {
        en: "Chat: a message can reply to a story (storyId, storyReply)",
        ar: "المحادثات: يمكن للرسالة الرد على قصة (storyId وstoryReply)",
      },
      priority: "P1",
      story: {
        en: "send_message takes an optional storyId. It links only an ACTIVE story, not yet cleared of its files, by the other participant; anything else sends a plain message. Migration 20261102200000_message_story_reply adds Message.storyId (set to null when the story's row goes) and Message.storyMediaType (copied at send, so the message stays a story reply). Messages from GET .../messages and new_message carry storyReply: { mediaType, thumbnailUrl, isLive, authorIdentityId, unavailable }, or null. thumbnailUrl is a link of 15 minutes at most to a photo or a video's poster, never to a playable video.",
        ar: "يقبل send_message الحقل الاختياري storyId. ويربط فقط قصة ACTIVE لم تُحذف ملفاتها وصاحبها الطرف الآخر؛ وغير ذلك يرسل رسالة عادية. ويضيف الترحيل 20261102200000_message_story_reply الحقل Message.storyId (يصبح null عند زوال صف القصة) وMessage.storyMediaType (يُنسخ عند الإرسال لتبقى الرسالة رداً على قصة). وتحمل الرسائل من GET .../messages وnew_message القيمة storyReply: { mediaType، thumbnailUrl، isLive، authorIdentityId، unavailable } أو null. وthumbnailUrl رابط لا يتجاوز 15 دقيقة إلى صورة أو غلاف فيديو، لا إلى فيديو قابل للتشغيل أبداً.",
      },
      acceptanceCriteria: {
        en: [
          "A story of someone else, a deleted story or an unknown id: the message is still sent, with storyReply null.",
          "Past its 24 hours: thumbnailUrl present, isLive false. Deleted, purged, or the two accounts blocked either way: thumbnailUrl null, unavailable true.",
          "storyReply never contains the video's media link.",
          "Ordinary messages: storyReply null.",
        ],
        ar: [
          "قصة شخص آخر أو قصة محذوفة أو معرف مجهول: تُرسل الرسالة مع storyReply بقيمة null.",
          "بعد 24 ساعة: thumbnailUrl موجود وisLive خاطئة. والمحذوفة أو المزالة أو عند الحظر من أي طرف: thumbnailUrl بقيمة null وunavailable صحيحة.",
          "لا يحتوي storyReply أبداً رابط ملف الفيديو.",
          "الرسائل العادية: storyReply بقيمة null.",
        ],
      },
      testScenarios: {
        en: [
          "Send with the storyId of the other participant's live story, then GET the messages: storyReply is filled.",
          "Send with a story by a third company: the message arrives with storyReply null.",
          "Delete the story and GET again: unavailable true. Block the account and GET again: the same, for a story still live.",
        ],
        ar: [
          "أرسل بمعرف قصة حية للطرف الآخر ثم اطلب الرسائل: storyReply معبأ.",
          "أرسل بقصة شركة ثالثة: تصل الرسالة مع storyReply بقيمة null.",
          "احذف القصة واطلب مجدداً: unavailable صحيحة. واحظر الحساب واطلب مجدداً: النتيجة نفسها لقصة ما زالت حية.",
        ],
      },
      updatedIn: "feat/story-reply-quote",
    },
    {
      id: "api-story-rings",
      title: {
        en: "Stories: GET /stories/rings, rings for a list of profiles",
        ar: "القصص: GET /stories/rings، حلقات قائمة من الملفات",
      },
      priority: "P2",
      story: {
        en: "GET /stories/rings?ids=<comma-separated profile ids> (login required, 50 ids at most) returns { rings: [{ identityId, hasUnseen, partial }] } for those with live stories, as the current profile sees them. Profiles with no live stories, and authors hidden or blocked either way, are left out. It signs no media and runs two queries however many ids are asked.",
        ar: "يعيد GET /stories/rings?ids=<معرفات الملفات مفصولة بفواصل> (يتطلب تسجيل الدخول، 50 معرفاً على الأكثر) القيمة { rings: [{ identityId، hasUnseen، partial }] } لمن لهم قصص حية كما يراها الملف الحالي. ويُستبعد من لا قصص حية له، ومن هو مخفي أو بينه وبين الحساب حظر. ولا يوقّع أي وسائط، وينفذ استعلامين مهما بلغ عدد المعرفات.",
      },
      acceptanceCriteria: {
        en: [
          "No story watched: hasUnseen true, partial false. Some watched: both true. All watched: both false.",
          "Expired or unpublished stories give no ring, and neither does an author blocked either way.",
          "Without a token: 401. A non-UUID, no ids, or more than 50: 400.",
        ],
        ar: [
          "لم تُشاهد أي قصة: hasUnseen صحيحة وpartial خاطئة. شوهد بعضها: كلتاهما صحيحة. شوهدت كلها: كلتاهما خاطئة.",
          "القصص المنتهية أو غير المنشورة لا تعطي حلقة، ولا صاحبها المحظور من أي طرف.",
          "بلا رمز دخول: 401. ومعرف غير UUID أو بلا معرفات أو أكثر من 50: 400.",
        ],
      },
      testScenarios: {
        en: [
          "With a token, call it with a company that has a live story and one that doesn't: only the first is returned.",
          "Record a view of its only story (POST /stories/views) and call again: hasUnseen is false.",
          "Block that company's account and call again: it's gone.",
        ],
        ar: [
          "برمز دخول، استدعه بشركة لها قصة حية وأخرى بلا قصص: تعود الأولى فقط.",
          "سجل مشاهدة قصتها الوحيدة (POST /stories/views) واستدعه مجدداً: hasUnseen خاطئة.",
          "احظر حساب تلك الشركة واستدعه مجدداً: تختفي.",
        ],
      },
      updatedIn: "feat/company-card-story-rings",
    },
    {
      id: "api-story-highlights",
      title: {
        en: "Stories: the 30-day archive and highlights (المميزة)",
        ar: "القصص: أرشيف 30 يوماً والمميزة",
      },
      priority: "P1",
      story: {
        en: "Migration 20261024220000_story_highlights adds StoryHighlight and StoryHighlightItem. After its 24 hours a story now stays 30 days in its author's archive (only the author sees it) instead of being purged after an hour, and for as long as it is in one of the author's highlights. GET /stories/me/archive?cursor lists the author's own published stories of the last 30 days, live and past, newest first, 30 a page, with view counts. GET /stories/me/highlights lists its highlights (empty ones too); GET /stories/authors/:identityId/highlights lists a company's or office's non-empty highlights as a viewer sees them (none when the author blocked the viewer or was blocked by it, or is disabled). POST /stories/highlights { title (1–20, banned-words filter), storyIds (1–100, own, published, in the archive or already highlighted) } adds one at the end (30 at most, STORY_HIGHLIGHT_LIMIT); PATCH /stories/highlights/:id { title?, coverStoryId?, storyIds? } renames, sets the cover (one of its stories; a cover that leaves goes back to the first) or replaces the stories and their order; DELETE /stories/highlights/:id; PUT /stories/highlights/order { ids } takes all of the author's highlights in their new order (otherwise STORY_HIGHLIGHT_ORDER_INVALID). Writes are for approved companies and offices only (STORY_PUBLISHER_ONLY), no running plan needed. Past stories get 15-minute signed links. A deleted story leaves every highlight. An expired story in a highlight can be reported (it is public).",
        ar: "يضيف الترحيل 20261024220000_story_highlights جدولي StoryHighlight وStoryHighlightItem. بعد 24 ساعتها تبقى القصة الآن 30 يوماً في أرشيف صاحبها (يراه وحده) بدلاً من حذفها بعد ساعة، وما دامت في إحدى مميزاته. GET /stories/me/archive?cursor يسرد قصص صاحبه المنشورة خلال آخر 30 يوماً، الحية والسابقة، الأحدث أولاً، 30 في الصفحة، مع عدد المشاهدات. وGET /stories/me/highlights يسرد مميزاته (الفارغة أيضاً)؛ وGET /stories/authors/:identityId/highlights يسرد مميزات الشركة أو المكتب غير الفارغة كما يراها المشاهد (لا شيء إن حظر أحدهما الآخر أو كان الحساب معطلاً). وPOST /stories/highlights { title (1–20، مع مرشّح الألفاظ)، storyIds (1–100، قصصه المنشورة في الأرشيف أو المميزة أصلاً) } يضيفها في آخر الصف (30 كحد أقصى، STORY_HIGHLIGHT_LIMIT)؛ وPATCH /stories/highlights/:id { title، coverStoryId، storyIds اختيارية } يعيد التسمية أو يختار الغلاف (إحدى قصصها؛ والغلاف الذي يخرج منها يعود لأولها) أو يستبدل القصص وترتيبها؛ وDELETE /stories/highlights/:id؛ وPUT /stories/highlights/order { ids } يأخذ كل مميزاته بترتيبها الجديد (وإلا STORY_HIGHLIGHT_ORDER_INVALID). الكتابة للشركات والمكاتب المعتمدة فقط (STORY_PUBLISHER_ONLY) دون اشتراط باقة سارية. وللقصص السابقة روابط موقعة لمدة 15 دقيقة. والقصة المحذوفة تخرج من كل المميزات. ويمكن الإبلاغ عن قصة منتهية في مميزة (فهي ظاهرة للعامة).",
      },
      acceptanceCriteria: {
        en: [
          "A story past its 24 hours stays in the archive for 30 days, then is purged unless it is in a highlight.",
          "A highlighted story is shown on the profile until it is taken out of every highlight or deleted.",
          "Only the author's own stories can be highlighted; individuals get STORY_PUBLISHER_ONLY.",
          "A viewer blocked either way sees no highlights.",
        ],
        ar: [
          "القصة بعد 24 ساعتها تبقى في الأرشيف 30 يوماً، ثم تُحذف ما لم تكن في مميزة.",
          "القصة المميزة تظهر في الملف حتى تخرج من كل المميزات أو تُحذف.",
          "لا يمكن تمييز إلا قصص صاحبها؛ والأفراد يحصلون على STORY_PUBLISHER_ONLY.",
          "المشاهد المحظور في أي اتجاه لا يرى أي مميزة.",
        ],
      },
      testScenarios: {
        en: [
          "Locally: `pnpm --filter api pulse:demo studio` (5 past stories, two highlights, one keeping a 40-day-old story). As the company: the archive lists the 1, 3, 8 and 20-day ones (not the 40-day one); create a highlight from two of them, rename it, set its cover, reorder, delete. As an individual: the company's profile highlights list «مشاريعنا» (2) and «عروض» (1); creating one is 403.",
        ],
        ar: [
          "محلياً: `pnpm --filter api pulse:demo studio` (5 قصص سابقة ومميزتان إحداهما تحفظ قصة عمرها 40 يوماً). كشركة: يسرد الأرشيف قصص 1 و3 و8 و20 يوماً (لا قصة الأربعين)؛ أنشئ مميزة من اثنتين وأعد تسميتها واختر غلافها وأعد الترتيب واحذفها. كفرد: مميزات الشركة في ملفها «مشاريعنا» (2) و«عروض» (1)؛ والإنشاء 403.",
        ],
      },
      updatedIn: "feat/avatar-pill-idle-state",
    },
    {
      id: "api-pulse",
      title: {
        en: "The pulse: GET /pulse/me, what's going on for the current profile",
        ar: "النبض: GET /pulse/me، ما يحدث للملف الحالي",
      },
      priority: "P2",
      story: {
        en: "GET /pulse/me returns { items }, most pressing first, at most 6, each { kind, count, refId, tone (gold, amber or red), daysLeft?, avatarUrl? }; refId is the one target the rows share (request, ad, alert or story author), null when several. For an individual: requestOffers (offers in SENT on the caller's PENDING requests), adExpiring (the caller's ACTIVE ads whose endDate is within 3 days; daysLeft is whole days to the soonest, amber under 2), alertMatches (as GET /alerts/me/unseen-matches) and providerStory (saved companies and offices, approved and not disabled or blocked, with an ACTIVE unexpired story the caller hasn't viewed; avatarUrl is the first one's logo). Items stay until acted on: the offer answered, the ad renewed, the matches opened, the story viewed. For a company: billing (red for an overdue invoice or an EXPIRED plan; amber with daysLeft when a TRIAL or ACTIVE plan ends within 5 days), privateRequests (directed, open and not yet answered by it, as GET /company-requests/me?scope=company&status=pending), offerAccepted (its offers ACCEPTED in the last 3 days on requests not completed), publicRequests (as scope=public&status=pending, created in the last day) and myStory (its ACTIVE unexpired stories: count is their views, hoursLeft until the latest expires, refId its own id). For an office: adCredits (adsRemaining over its ACTIVE slots, when 0 (red) or 1 (amber)), adExpiring and myStory.",
        ar: "GET /pulse/me يعيد { items }، الأهم أولاً، وستة على الأكثر، لكل منها { kind، count، refId، tone (gold أو amber أو red)، daysLeft اختياري، avatarUrl اختياري }؛ وrefId الهدف الوحيد المشترك (الطلب أو الإعلان أو التنبيه أو صاحب القصة)، وnull إن تعدد. للفرد: requestOffers (العروض بحالة SENT على طلبات الطالب PENDING)، وadExpiring (إعلانات الطالب ACTIVE التي ينتهي endDate خلال 3 أيام؛ وdaysLeft الأيام الكاملة لأقربها، وamber تحت يومين)، وalertMatches (كـ GET /alerts/me/unseen-matches)، وproviderStory (الشركات والمكاتب المحفوظة، المعتمدة وغير المعطلة أو المحظورة، ولها قصة ACTIVE لم تنتهِ ولم يشاهدها الطالب؛ وavatarUrl شعار أولها). ويبقى العنصر حتى التعامل معه: الرد على العرض، تجديد الإعلان، فتح المطابقات، مشاهدة القصة. وللشركة: billing (أحمر لفاتورة متأخرة أو باقة EXPIRED؛ وكهرماني مع daysLeft إن كانت التجربة أو الباقة تنتهي خلال 5 أيام)، وprivateRequests (الطلبات الموجهة لها المفتوحة التي لم ترد عليها، كـ GET /company-requests/me?scope=company&status=pending)، وofferAccepted (عروضها المقبولة خلال آخر 3 أيام على طلبات غير منتهية)، وpublicRequests (كـ scope=public&status=pending، المنشأة خلال آخر يوم)، وmyStory (قصصها الحية: count مشاهداتها، وhoursLeft حتى انتهاء آخرها، وrefId معرّفها). وللمكتب: adCredits (مجموع adsRemaining في باقاته النشطة إن كان 0 (أحمر) أو 1 (كهرماني))، وadExpiring، وmyStory.",
      },
      acceptanceCriteria: {
        en: [
          "Items come in the order requestOffers, adExpiring, alertMatches, providerStory, only those that apply.",
          "An offer accepted or rejected, an ad renewed past 3 days, matches opened and a story viewed each remove their item.",
          "Another profile's offers, ads, alerts and favourites never count.",
        ],
        ar: [
          "تأتي العناصر بالترتيب requestOffers ثم adExpiring ثم alertMatches ثم providerStory، المنطبق منها فقط.",
          "قبول العرض أو رفضه، وتجديد الإعلان لأبعد من 3 أيام، وفتح المطابقات، ومشاهدة القصة، كل منها يزيل عنصره.",
          "عروض الملفات الأخرى وإعلاناتها وتنبيهاتها ومفضلتها لا تُحسب أبداً.",
        ],
      },
      testScenarios: {
        en: [
          "As an individual with an offer on an open request, an ad ending tomorrow, an unopened alert match and a saved office with an unwatched story: GET /pulse/me lists the four in order, the ad amber with daysLeft 1. Watch the story, accept the offer, renew the ad, open the matches: { items: [] }.",
          "Locally, put each case on your account with `pnpm --filter api pulse:demo <offers | expiring [--days 0-2] | matches | story | all>` and remove them with `pnpm --filter api pulse:demo clear` (it refuses any database that isn't on localhost).",
        ],
        ar: [
          "كفرد لديه عرض على طلب مفتوح وإعلان ينتهي غداً ومطابقة تنبيه لم تُفتح ومكتب محفوظ له قصة لم تُشاهد: GET /pulse/me يسرد الأربعة بالترتيب، والإعلان amber وdaysLeft 1. شاهد القصة واقبل العرض وجدد الإعلان وافتح المطابقات: { items: [] }.",
          "محلياً، ضع كل حالة على حسابك بـ `pnpm --filter api pulse:demo <offers | expiring [--days 0-2] | matches | story | all>` وأزلها بـ `pnpm --filter api pulse:demo clear` (ويرفض أي قاعدة بيانات ليست على localhost).",
        ],
      },
      updatedIn: "feat/avatar-pill-idle-state",
    },
    {
      id: "api-office-dashboard",
      title: {
        en: "The office home: GET /offices/me/dashboard",
        ar: "رئيسية المكتب: GET /offices/me/dashboard",
      },
      priority: "P1",
      story: {
        en: "GET /offices/me/dashboard (JWT) returns, for the active profile when it is an OFFICE: stats { activeListings (its ACTIVE ads), activeListingsThisWeek (ACTIVE ads published in the last 7 days), activeServices (entries in its services text), newMessagesToday (messages others sent in its chats since midnight Kuwait time), totalViews (lifetime views of all its ads) }, billing { hasActivePackage (an ACTIVE ad slot with credits), adsRemaining (their sum), freeAdsRemaining }, listings (up to 10 ACTIVE, not hidden, featured first then newest: id, type, category, price (null = no price), images, isFeatured (false once featuredUntil passed), featuredUntil, views, favoritesCount, chatsCount) and services ({ title, openRequests }: PENDING/RESPONDED requests sent to the office whose category or title mentions the service). Any other profile gets 403 'هذه الصفحة متاحة لحسابات المكاتب فقط'. The directory cards gained counts too: GET /users/offices cards carry propertiesCount (live ads), listingTypes (their deal types) and servicesCount; GET /users/companies cards carry servicesCount (visible service rows, else the entries of its services text).",
        ar: "GET /offices/me/dashboard (يتطلب JWT) يعيد للملف النشط إن كان مكتباً: stats { activeListings (إعلاناته النشطة)، activeListingsThisWeek (النشطة المنشورة في آخر 7 أيام)، activeServices (عدد خدمات نص ملفه)، newMessagesToday (رسائل الآخرين في محادثاته منذ منتصف الليل بتوقيت الكويت)، totalViews (مجموع مشاهدات كل إعلاناته) }، وbilling { hasActivePackage (باقة نشطة فيها رصيد)، adsRemaining (مجموع رصيدها)، freeAdsRemaining }، وlistings (حتى 10 نشطة غير مخفية، المميز أولاً ثم الأحدث: id وtype وcategory وprice (null = بلا سعر) وimages وisFeatured (false بعد انقضاء featuredUntil) وfeaturedUntil وviews وfavoritesCount وchatsCount)، وservices ({ title, openRequests }: الطلبات PENDING/RESPONDED المرسلة للمكتب التي تذكر الخدمة في فئتها أو عنوانها). وأي ملف آخر يحصل على 403 'هذه الصفحة متاحة لحسابات المكاتب فقط'. كما زادت بطاقات الأدلة: بطاقات GET /users/offices فيها propertiesCount (الإعلانات الحية) وlistingTypes (أنواع صفقاتها) وservicesCount؛ وبطاقات GET /users/companies فيها servicesCount (صفوف الخدمات الظاهرة، وإلا عدد خدمات نصها).",
      },
      acceptanceCriteria: {
        en: [
          "A company or individual token gets 403; no token gets 401.",
          "A new office gets zeros, empty listings and services, and freeAdsRemaining 1.",
          "favoritesCount and chatsCount are computed for all listed ads in one query each, not per ad.",
          "chatsCount counts only chats with at least one message; a chat opened without writing does not count.",
          "Another profile's ads, chats, packages and requests never count.",
        ],
        ar: [
          "رمز شركة أو فرد يحصل على 403؛ وبلا رمز 401.",
          "المكتب الجديد يحصل على أصفار وقوائم إعلانات وخدمات فارغة وfreeAdsRemaining = 1.",
          "favoritesCount وchatsCount يُحسبان لكل الإعلانات المعروضة باستعلام واحد لكل منهما، لا لكل إعلان.",
          "لا يحسب chatsCount إلا المحادثات التي فيها رسالة واحدة على الأقل؛ والمحادثة المفتوحة دون كتابة لا تُحتسب.",
          "إعلانات الملفات الأخرى ومحادثاتها وباقاتها وطلباتها لا تُحسب أبداً.",
        ],
      },
      testScenarios: {
        en: [
          "Run offices.service.spec.ts and provider-cards.service.spec.ts.",
          "With an office token: curl /offices/me/dashboard, publish an ad and buy a package, curl again: activeListings, activeListingsThisWeek and billing change accordingly. With a company token: 403.",
          "curl /users/offices and /users/companies: every card has the new counts.",
        ],
        ar: [
          "تشغيل offices.service.spec.ts وprovider-cards.service.spec.ts.",
          "برمز مكتب: نفّذ curl على /offices/me/dashboard، وانشر إعلاناً واشترِ باقة، ثم أعد: تتغير activeListings وactiveListingsThisWeek وbilling تبعاً لذلك. برمز شركة: 403.",
          "نفّذ curl على /users/offices و/users/companies: كل بطاقة فيها العدّادات الجديدة.",
        ],
      },
      updatedIn: "fix/activity-ad-real-counts",
    },
    {
      id: "api-alerts-unseen-matches",
      title: {
        en: "Alert matches not opened yet: GET /alerts/me/unseen-matches",
        ar: "مطابقات التنبيهات التي لم تُفتح بعد: GET /alerts/me/unseen-matches",
      },
      priority: "P2",
      story: {
        en: "Migration 20261024210000_alert_match_seen adds AlertMatch.seenAt and sets it to createdAt on every existing match, so nobody's older matches count as new. GET /alerts/me/unseen-matches returns { count, alertId }: count is the matches with no seenAt, of the caller's active (not paused) alerts, on listings still ACTIVE and not hidden; alertId is the one alert they all belong to, or null when there are none or several. GET /alerts/:id/matches now also sets seenAt on all of that alert's unseen matches (only for the alert's owner; another identity's alert stays 404 and nothing is marked). GET /pulse/me reports the same count as its alertMatches item.",
        ar: "يضيف الترحيل 20261024210000_alert_match_seen الحقل AlertMatch.seenAt ويضبطه على createdAt في كل مطابقة موجودة، فلا تُحسب مطابقات أحد القديمة جديدة. وGET /alerts/me/unseen-matches يعيد { count، alertId }: count عدد المطابقات بلا seenAt، لتنبيهات الطالب النشطة (غير الموقوفة)، على إعلانات ما زالت ACTIVE وغير مخفية؛ وalertId التنبيه الوحيد الذي تنتمي إليه كلها، أو null إن لم توجد أو كانت لعدة تنبيهات. وGET /alerts/:id/matches يضبط الآن أيضاً seenAt على كل مطابقات ذلك التنبيه غير المرئية (لمالك التنبيه فقط؛ وتنبيه هوية أخرى يبقى 404 ولا يُعلَّم شيء). ويعرض GET /pulse/me العدد نفسه في عنصر alertMatches.",
      },
      acceptanceCriteria: {
        en: [
          "Right after the migration, every identity's count is 0.",
          "A new listing matching an active alert raises the count by 1 and names that alert; a paused alert's matches don't count.",
          "Opening the alert's matches brings the count back to 0; opening another identity's alert is 404 and changes nothing.",
          "A matched listing that is hidden or no longer active stops counting.",
        ],
        ar: [
          "بعد الترحيل مباشرة العدد 0 لكل هوية.",
          "إعلان جديد يطابق تنبيهاً نشطاً يرفع العدد 1 ويسمّي ذلك التنبيه؛ ومطابقات التنبيه الموقوف لا تُحسب.",
          "فتح مطابقات التنبيه يعيد العدد إلى 0؛ وفتح تنبيه هوية أخرى ← 404 ولا يتغير شيء.",
          "الإعلان المطابق إن أُخفي أو لم يعد نشطاً لا يُحسب.",
        ],
      },
      testScenarios: {
        en: [
          "Save an alert, publish a matching listing from another account: GET /alerts/me/unseen-matches → { count: 1, alertId: <the alert> }. GET /alerts/<the alert>/matches, then again → { count: 0, alertId: null }.",
          "With two alerts each matched once: { count: 2, alertId: null }. Pause one: { count: 1, alertId: <the other> }.",
        ],
        ar: [
          "احفظ تنبيهاً وانشر إعلاناً مطابقاً من حساب آخر: GET /alerts/me/unseen-matches ← { count: 1، alertId: <التنبيه> }. ثم GET /alerts/<التنبيه>/matches، ثم مرة أخرى ← { count: 0، alertId: null }.",
          "مع تنبيهين طابق كلاً منهما إعلان: { count: 2، alertId: null }. أوقف أحدهما: { count: 1، alertId: <الآخر> }.",
        ],
      },
      updatedIn: "feat/avatar-pill-idle-state",
    },
    {
      id: "api-company-services-hide",
      title: {
        en: "Company services: hide a sub-service or the whole service, edit, and delete the service",
        ar: "خدمات الشركة: إخفاء خدمة فرعية أو الخدمة كلها، والتعديل، وحذف الخدمة",
      },
      priority: "P2",
      story: {
        en: "Migration 20261023200000_company_services_hidden adds CompanyService.isHidden and CompanyIdentityData.servicesHidden (both false, so everything stays visible). PATCH /users/profile/services/:id { isHidden } hides or shows one sub-service of the caller's company; another company's is 404. The company's services text (what the profile, cards, search and map read) then holds the hand-typed parts and the visible sub-services only. PATCH /users/profile/services { servicesHidden?, description?, rows?: [{ id, isHidden }] } is the edit screen's save: only what is sent changes, the description (filtered for banned words, 400 OBJECTIONABLE_CONTENT) goes on every sub-service, and it returns the service. With servicesHidden the company's services are left out of its public profile, company cards, the directory's category filter, search and the map search; public requests still match its specialty. DELETE /users/profile/services deletes every sub-service and clears the specialty and the hide flag, so a new service may use any specialty. GET /users/profile/services now also returns servicesHidden, description, createdAt and each sub-service's isHidden. None of these needs a subscription; adding still does.",
        ar: "يضيف الترحيل 20261023200000_company_services_hidden الحقلين CompanyService.isHidden وCompanyIdentityData.servicesHidden (وكلاهما false، فيبقى كل شيء ظاهراً). PATCH /users/profile/services/:id { isHidden } يخفي خدمة فرعية لشركة الطالب أو يظهرها؛ وخدمة شركة أخرى ← 404. ويصبح نص خدمات الشركة (الذي يقرؤه الملف والبطاقات والبحث والخريطة) الأجزاء المكتوبة يدوياً والخدمات الفرعية الظاهرة فقط. وPATCH /users/profile/services { servicesHidden اختياري، description اختياري، rows اختياري: [{ id، isHidden }] } هو حفظ شاشة التعديل: يتغير ما أُرسل فقط، ويوضع الوصف (بعد مرشّح الألفاظ المسيئة، 400 OBJECTIONABLE_CONTENT) على كل الخدمات الفرعية، ويعيد الخدمة. ومع servicesHidden تُستبعد خدمات الشركة من ملفها العام وبطاقات الشركات وتصفية الدليل بالفئة والبحث وبحث الخريطة؛ وتبقى الطلبات العامة تطابق تخصصها. وDELETE /users/profile/services يحذف كل الخدمات الفرعية ويمسح التخصص وعلامة الإخفاء، فيمكن أن تكون الخدمة الجديدة بأي تخصص. ويعيد GET /users/profile/services الآن أيضاً servicesHidden وdescription وcreatedAt وisHidden لكل خدمة فرعية. ولا يحتاج أي منها إلى اشتراك؛ وما زالت الإضافة تحتاجه.",
      },
      acceptanceCriteria: {
        en: [
          "Hiding a sub-service takes its name off the company's profile and search; showing it brings it back.",
          "Hiding the whole service removes the services from the profile, cards and search, but public requests of its specialty still arrive.",
          "The edit save changes only the fields sent; the description is filtered.",
          "Deleting the service clears the specialty; adding a service under another specialty then works.",
        ],
        ar: [
          "إخفاء خدمة فرعية يزيل اسمها من ملف الشركة والبحث؛ وإظهارها يعيده.",
          "إخفاء الخدمة كلها يزيل الخدمات من الملف والبطاقات والبحث، لكن طلبات تخصصها العامة ما زالت تصل.",
          "حفظ التعديل يغيّر الحقول المرسلة فقط؛ ويمر الوصف بالمرشّح.",
          "حذف الخدمة يمسح التخصص؛ ثم تعمل إضافة خدمة بتخصص آخر.",
        ],
      },
      testScenarios: {
        en: [
          "As a company: hide «تصميم الواجهات», open the public profile from another account → it's not listed; ⋮ › اخفاء الخدمة → no services on the profile and the company isn't found by its service name; a client's public request of its specialty still reaches it.",
        ],
        ar: [
          "كشركة: أخفِ «تصميم الواجهات» وافتح الملف العام من حساب آخر ← لا تظهر؛ و⋮ › اخفاء الخدمة ← لا خدمات في الملف ولا تُوجد الشركة باسم خدمتها؛ وما زال طلب عميل عام في تخصصها يصلها.",
        ],
      },
      updatedIn: "feat/company-services-figma",
    },
    {
      id: "api-company-projects-edit-hide",
      title: {
        en: "Portfolio projects: edit, hide from the public profile, hide or delete all",
        ar: "مشاريع معرض الأعمال: التعديل، والإخفاء من الملف العام، وإخفاء الكل أو حذفه",
      },
      priority: "P2",
      story: {
        en: "CompanyProject has isHidden (migration 20261023180000_company_project_hidden; existing projects stay visible). PATCH /users/profile/projects/:id edits a project of the caller's company: any of title, description (each up to 100 characters), images (1–3 URLs) and isHidden; another company's project is 404. PATCH /users/profile/projects { isHidden } hides or shows all of them ({ updated }), and DELETE /users/profile/projects deletes them all ({ deleted }). None of these needs an active subscription (adding a project still does). Title and description go through the banned-words filter on create and edit (400 OBJECTIONABLE_CONTENT). GET /users/profile/projects now returns isHidden, and the company's public profile (GET /users/company/:id) leaves hidden projects out; the admin view still lists them all.",
        ar: "أصبح لـ CompanyProject الحقل isHidden (الترحيل 20261023180000_company_project_hidden؛ والمشاريع الحالية تبقى ظاهرة). PATCH /users/profile/projects/:id يعدّل مشروعاً لشركة الطالب: أياً من العنوان والوصف (كل منهما حتى 100 حرف) والصور (من 1 إلى 3 روابط) وisHidden؛ ومشروع شركة أخرى ← 404. وPATCH /users/profile/projects { isHidden } يخفي جميع المشاريع أو يظهرها ({ updated })، وDELETE /users/profile/projects يحذفها كلها ({ deleted }). ولا يحتاج أي منها إلى اشتراك فعّال (إضافة مشروع ما زالت تحتاجه). ويمر العنوان والوصف بمرشّح الألفاظ المسيئة عند الإضافة والتعديل (400 OBJECTIONABLE_CONTENT). ويعيد GET /users/profile/projects الآن isHidden، ويستبعد الملف العام للشركة (GET /users/company/:id) المشاريع المخفية؛ وما زالت لوحة الإدارة تعرضها كلها.",
      },
      acceptanceCriteria: {
        en: [
          "Editing a project's title, description or photos saves only what was sent.",
          "A hidden project stays on the company's own list but not on its public profile; showing it brings it back.",
          "Hide all, show all and delete all touch only the caller's company.",
          "Editing another company's project is refused with 404.",
        ],
        ar: [
          "تعديل عنوان المشروع أو وصفه أو صوره يحفظ ما أُرسل فقط.",
          "المشروع المخفي يبقى في قائمة الشركة لكنه لا يظهر في ملفها العام؛ وإظهاره يعيده.",
          "إخفاء الكل وإظهار الكل وحذف الكل لا تمس إلا شركة الطالب.",
          "تعديل مشروع شركة أخرى يُرفض بـ 404.",
        ],
      },
      testScenarios: {
        en: [
          "As a company: hide a project in the app, open the company's public profile from another account → it's not in معرض الأعمال; show it again → it's back.",
        ],
        ar: [
          "كشركة: أخفِ مشروعاً من التطبيق، وافتح الملف العام للشركة من حساب آخر ← لا يظهر في معرض الأعمال؛ وأظهره من جديد ← يعود.",
        ],
      },
      updatedIn: "feat/company-portfolio-figma",
    },
    {
      id: "api-ugc-safeguards",
      title: {
        en: "User-generated content safeguards (App Store Guideline 1.2): terms at sign-in, a banned-words filter, reporting listings and reviews, blocks reported to moderators, and a 24-hour enforce action",
        ar: "ضوابط المحتوى الذي ينشره المستخدمون (إرشاد App Store 1.2): الموافقة على الشروط عند الدخول، ومرشّح للألفاظ المسيئة، والإبلاغ عن الإعلانات والتقييمات، ووصول الحظر للمشرفين، وإجراء خلال 24 ساعة",
      },
      priority: "P1",
      story: {
        en: "Terms: POST /auth/login, /auth/google, /auth/apple, /auth/register/verify-otp and /auth/register/verify-email-otp take an optional acceptTerms (must be true when sent; false is 400). Once the sign-in succeeds the account records termsAcceptedAt and termsVersion (2026-10-23); older app builds that send nothing still sign in. Filter: a whole-word Arabic and English banned-words list, matched after folding diacritics, tatweel, alef/ya/ta-marbuta variants, case, leetspeak and repeated letters (so تكسي, اكسسوارات or Dickens are not caught). A listing (description, location, extra costs, rent conditions), a review comment, a story caption, a company request (title, description, location) or offer (message, excludes, notes), and a profile name or bio with a banned word is refused with 400 OBJECTIONABLE_CONTENT «المحتوى يحتوي على كلمات غير لائقة، يرجى تعديله». A chat message is sent with the word replaced by ***. Reports: POST /properties/:id/reports files a PROPERTY report against the listing and its owner; POST /reviews/:id/reports files one against the review's author, linked to the review with its text kept. Repeating either while the first is still pending returns it. Your own listing or review is 400, and a missing one 404. A new block (POST /blocks, with an optional reason) is also filed as a report «حظر المستخدم» against the blocked account; repeating a block files nothing. Every new report (account, story, listing, review, block) emails MODERATION_ALERT_EMAIL (comma-separated; unset sends nothing) with its number, reason and a link to the admin reports page, without slowing the request. Admin: GET /admin/reports rows now carry content { kind PROPERTY | REVIEW | STORY, id, snapshot }. POST /admin/reports/:id/enforce («حذف المحتوى وإيقاف الحساب») deletes the reported listing or review, or takes the story down, then suspends the account that posted it and resolves the report, which notifies the reporter. Each step is audit-logged (PROPERTY_DELETED, REVIEW_DELETED, STORY_REMOVED, USER_STATUS_CHANGED, REPORT_RESOLVED). Migration 20261023090000_ugc_terms_review_reports adds User.termsAcceptedAt/termsVersion, Report.targetReviewId/targetReviewSnapshot and two audit actions.",
        ar: "الشروط: تقبل POST /auth/login و/auth/google و/auth/apple و/auth/register/verify-otp و/auth/register/verify-email-otp الحقل الاختياري acceptTerms (يجب أن يكون true إن أُرسل؛ وfalse ← 400). بعد نجاح الدخول يُسجَّل على الحساب termsAcceptedAt وtermsVersion (2026-10-23)؛ والنسخ القديمة من التطبيق التي لا ترسله تدخل كالمعتاد. المرشّح: قائمة ألفاظ مسيئة عربية وإنجليزية تُطابق كلمات كاملة بعد توحيد التشكيل والتطويل وأشكال الألف والياء والتاء المربوطة وحالة الأحرف والأرقام البديلة والحروف المكررة (فلا تُلتقط تكسي أو اكسسوارات أو Dickens). يُرفض بـ 400 OBJECTIONABLE_CONTENT «المحتوى يحتوي على كلمات غير لائقة، يرجى تعديله» كل إعلان (الوصف والموقع والمصاريف الإضافية وشروط الإيجار)، أو تعليق تقييم، أو وصف قصة، أو طلب شركة (العنوان والوصف والموقع) أو عرض (الرسالة والاستثناءات والملاحظات)، أو اسم ملف أو نبذته، إن احتوى لفظاً مسيئاً. أما رسالة المحادثة فتُرسل مع استبدال اللفظ بـ ***. البلاغات: POST /properties/:id/reports يقدّم بلاغ PROPERTY ضد الإعلان وصاحبه؛ وPOST /reviews/:id/reports يقدّم بلاغاً ضد كاتب التقييم، مرتبطاً بالتقييم مع حفظ نصه. وتكرار أي منهما والبلاغ الأول ما زال قيد المراجعة يعيد البلاغ نفسه. الإبلاغ عن إعلانك أو تقييمك ← 400، وغير الموجود ← 404. وكل حظر جديد (POST /blocks، مع سبب اختياري) يُقدَّم أيضاً بلاغاً «حظر المستخدم» ضد الحساب المحظور؛ وتكرار الحظر لا يقدّم شيئاً. كل بلاغ جديد (حساب، قصة، إعلان، تقييم، حظر) يرسل بريداً إلى MODERATION_ALERT_EMAIL (مفصولة بفواصل؛ ولا يُرسل شيء إن لم تُضبط) برقمه وسببه ورابط صفحة البلاغات في لوحة الإدارة، دون إبطاء الطلب. الإدارة: صفوف GET /admin/reports تحمل الآن content { kind PROPERTY أو REVIEW أو STORY، id، snapshot }. وPOST /admin/reports/:id/enforce («حذف المحتوى وإيقاف الحساب») يحذف الإعلان أو التقييم المبلغ عنه أو يوقف القصة، ثم يوقف حساب ناشرها ويغلق البلاغ، فيصل إشعار للمبلِّغ. وكل خطوة تُسجَّل في سجل الإدارة (PROPERTY_DELETED وREVIEW_DELETED وSTORY_REMOVED وUSER_STATUS_CHANGED وREPORT_RESOLVED). الترحيل 20261023090000_ugc_terms_review_reports يضيف User.termsAcceptedAt/termsVersion وReport.targetReviewId/targetReviewSnapshot وإجراءين في سجل الإدارة.",
      },
      acceptanceCriteria: {
        en: [
          "Signing in with acceptTerms: true sets termsAcceptedAt; acceptTerms: false is 400; leaving it out still signs in.",
          "Publishing a listing or review with a banned word is 400 OBJECTIONABLE_CONTENT; a normal listing mentioning تكسي or اكسسوارات publishes.",
          "A chat message with a banned word arrives with *** in its place.",
          "Reporting a listing or a review creates one pending report and emails the moderation inbox; reporting it again returns the same report.",
          "Blocking an account creates a «حظر المستخدم» report once.",
          "Enforce on a listing report deletes the listing, suspends its owner (who can no longer sign in) and marks the report resolved.",
        ],
        ar: [
          "الدخول مع acceptTerms: true يضبط termsAcceptedAt؛ وacceptTerms: false ← 400؛ وتركه يدخل كالمعتاد.",
          "نشر إعلان أو تقييم فيه لفظ مسيء ← 400 OBJECTIONABLE_CONTENT؛ وإعلان عادي يذكر تكسي أو اكسسوارات يُنشر.",
          "رسالة محادثة فيها لفظ مسيء تصل وفي مكانه ***.",
          "الإبلاغ عن إعلان أو تقييم يُنشئ بلاغاً واحداً قيد المراجعة ويرسل بريداً للمشرفين؛ وتكرار الإبلاغ يعيد البلاغ نفسه.",
          "حظر حساب يُنشئ بلاغ «حظر المستخدم» مرة واحدة.",
          "الإجراء على بلاغ إعلان يحذف الإعلان ويوقف حساب صاحبه (فلا يستطيع الدخول) ويغلق البلاغ.",
        ],
      },
      testScenarios: {
        en: [
          "Staging, with MODERATION_ALERT_EMAIL set: account A reports B's listing (⋮ flag on the ad) → the inbox gets «بلاغ جديد RP-…»; in the admin panel › البلاغات, open it › «حذف المحتوى وإيقاف الحساب» → the ad is gone and B's sign-in is refused.",
          "Post an ad whose description contains a banned word → «المحتوى يحتوي على كلمات غير لائقة، يرجى تعديله».",
        ],
        ar: [
          "على بيئة الاختبار مع ضبط MODERATION_ALERT_EMAIL: يبلّغ الحساب A عن إعلان B (علم الإبلاغ أعلى الإعلان) ← يصل للبريد «بلاغ جديد RP-…»؛ وفي لوحة الإدارة › البلاغات يُفتح البلاغ › «حذف المحتوى وإيقاف الحساب» ← يختفي الإعلان ويُرفض دخول B.",
          "انشر إعلاناً في وصفه لفظ مسيء ← «المحتوى يحتوي على كلمات غير لائقة، يرجى تعديله».",
        ],
      },
      updatedIn: "fix/ugc-guideline-1-2",
    },
    {
      id: "api-blocks-hide-listings",
      title: {
        en: "A block also hides the other account's listings, map pins, favorites and requests (Guideline 1.2)",
        ar: "الحظر يخفي أيضاً إعلانات الحساب الآخر ودبابيسه على الخريطة ومفضلته وطلباته (إرشاد 1.2)",
      },
      priority: "P1",
      story: {
        en: "Apple requires a block to remove the blocked user's content from the feed at once, so the earlier decision to keep listings visible is reversed. For a signed-in caller (optional sign-in on these public routes), listings owned by an account blocked either way are left out of GET /properties/feed/home, GET /properties, POST /search/advanced (every tab, companies too) and GET /map/discover (listings and company pins). GET /properties/:id answers 404 for such a listing, and GET /favorites leaves them out. In the company requests lists (scopes company and public), requests from a client blocked either way are left out; the requester's own list is unchanged. Unblocking brings everything back. Signed-out callers see the same results as before. No migration.",
        ar: "تشترط Apple أن يزيل الحظر محتوى المستخدم المحظور من القائمة فوراً، لذا أُلغي القرار السابق بإبقاء الإعلانات ظاهرة. للطالب المسجّل دخوله (تسجيل دخول اختياري على هذه المسارات العامة) تُستبعد إعلانات الحساب المحظور في أي اتجاه من GET /properties/feed/home وGET /properties وPOST /search/advanced (كل التبويبات، والشركات أيضاً) وGET /map/discover (الإعلانات ودبابيس الشركات). ويعيد GET /properties/:id ‏404 لمثل هذا الإعلان، ويستبعدها GET /favorites. وفي قوائم طلبات الشركة (النطاقان company وpublic) تُستبعد طلبات العميل المحظور في أي اتجاه؛ وقائمة صاحب الطلبات نفسه كما هي. وإلغاء الحظر يعيد كل شيء. والطالب غير المسجّل يرى النتائج كما كانت. لا ترحيل.",
      },
      acceptanceCriteria: {
        en: [
          "After A blocks company B, B's listings are gone from A's home, lists, search, map and favorites, and B's ad link opens «not found» for A.",
          "B, and a signed-out visitor, still see B's listings.",
          "A company that blocked a client no longer sees that client's requests.",
          "Unblocking shows everything again.",
        ],
        ar: [
          "بعد أن يحظر A الشركة B، تختفي إعلانات B من رئيسية A وقوائمه وبحثه وخريطته ومفضلته، ويفتح رابط إعلان B عند A «غير موجود».",
          "B، والزائر غير المسجّل، ما زالا يريان إعلانات B.",
          "الشركة التي حظرت عميلاً لا ترى طلباته بعد ذلك.",
          "إلغاء الحظر يعيد إظهار كل شيء.",
        ],
      },
      testScenarios: {
        en: [
          "Production, two accounts: A opens company B › ⋮ › حظر الشركة; back on الرئيسية, the map and البحث, none of B's ads show; Settings › المحظورون › إلغاء الحظر brings them back.",
        ],
        ar: [
          "على الإنتاج بحسابين: يفتح A الشركة B › ⋮ › حظر الشركة؛ وبالعودة إلى الرئيسية والخريطة والبحث لا يظهر أي إعلان لـ B؛ والإعدادات › المحظورون › إلغاء الحظر يعيدها.",
        ],
      },
      updatedIn: "fix/ugc-guideline-1-2",
    },
    {
      id: "api-user-blocks",
      title: {
        en: "Blocking another account (App Store Guideline 1.2): no chat either way, their stories and reviews hidden",
        ar: "حظر حساب آخر (إرشاد App Store 1.2): لا محادثة بين الطرفين، وتختفي قصصه وتقييماته",
      },
      priority: "P1",
      story: {
        en: "POST /blocks { userId?, identityId? } blocks an account, given the account or one of its profiles (a story only knows the author's profile; an older chat may carry an account id in identityId, which also works). A block is account-wide: it covers every profile of both accounts. Repeating it changes nothing; blocking yourself is 400 and an unknown account 404. DELETE /blocks/:userId lifts it; GET /blocks lists the accounts you blocked (newest first, shown as the profile blocked from, else their active profile); GET /blocks/:userId says whether you blocked that account. Effects, either way between the two accounts: starting a chat and sending a message are refused with 403 USER_BLOCKED («لا يمكنك مراسلة هذا المستخدم»); the blocker's chat list (and its total) leaves out conversations with the blocked account, while the blocked side keeps its thread but can't send; the stories feed, one author's stories (404) and view recording leave the other account out; and the public review list leaves out reviews written by an account blocked either way once the caller is signed in (an optional sign-in on that route, which also makes the caller's like/dislike show again). Ratings and averages are unchanged. Migration 20261021090000_user_blocks adds the UserBlock table.",
        ar: "POST /blocks { userId اختياري، identityId اختياري } يحظر حساباً، بالحساب أو بأحد ملفاته (القصة تعرف ملف الناشر فقط؛ وقد تحمل محادثة قديمة معرّف حساب في identityId، وهذا يعمل أيضاً). الحظر على مستوى الحساب: يشمل كل ملفات الحسابين. تكراره لا يغيّر شيئاً؛ وحظر حسابك ← 400 والحساب غير الموجود ← 404. DELETE /blocks/:userId يلغيه؛ وGET /blocks يعرض الحسابات التي حظرتها (الأحدث أولاً، باسم الملف الذي حُظر منه، وإلا ملفه النشط)؛ وGET /blocks/:userId يخبر إن كنت حظرت ذلك الحساب. الأثر، في الاتجاهين بين الحسابين: بدء محادثة وإرسال رسالة يُرفضان بـ 403 USER_BLOCKED («لا يمكنك مراسلة هذا المستخدم»)؛ وقائمة محادثات الحاظر (ومجموعها) تستبعد محادثات الحساب المحظور، بينما يحتفظ الطرف المحظور بمحادثته دون إرسال؛ وقائمة القصص وقصص ناشر واحد (404) وتسجيل المشاهدات تستبعد الحساب الآخر؛ وقائمة التقييمات العامة تستبعد تقييمات حساب محظور في أي اتجاه متى كان الطالب مسجلاً للدخول (تسجيل دخول اختياري على هذا المسار، يعيد أيضاً إظهار إعجاب الطالب أو عدمه). التقييمات والمتوسطات كما هي. الترحيل 20261021090000_user_blocks يضيف جدول UserBlock.",
      },
      acceptanceCriteria: {
        en: [
          "After A blocks B, neither can start a chat or send a message to the other (403 USER_BLOCKED).",
          "A's chat list no longer shows the conversation with B; B still sees it but can't send.",
          "A no longer sees B's stories or B's reviews; unblocking brings them back.",
          "Blocking twice, or blocking from a profile id, works; blocking yourself is refused.",
        ],
        ar: [
          "بعد أن يحظر A الحساب B، لا يستطيع أي منهما بدء محادثة أو إرسال رسالة للآخر (403 USER_BLOCKED).",
          "لم تعد قائمة محادثات A تعرض المحادثة مع B؛ وما زال B يراها لكن لا يستطيع الإرسال.",
          "لم يعد A يرى قصص B ولا تقييماته؛ وإلغاء الحظر يعيدها.",
          "الحظر مرتين، أو الحظر بمعرّف ملف، يعمل؛ وحظر حسابك مرفوض.",
        ],
      },
      testScenarios: {
        en: [
          "Two accounts on production: A opens B's company profile › ⋮ › حظر الشركة › حظر; A's chat with B disappears; B tries to send to A → «لا يمكنك مراسلة هذا المستخدم».",
          "A: Settings › المحظورون › إلغاء الحظر; B's stories and reviews show again.",
        ],
        ar: [
          "حسابان على الإنتاج: يفتح A ملف شركة B › ⋮ › حظر الشركة › حظر؛ تختفي محادثة A مع B؛ ويحاول B الإرسال إلى A ← «لا يمكنك مراسلة هذا المستخدم».",
          "A: الإعدادات › المحظورون › إلغاء الحظر؛ تعود قصص B وتقييماته.",
        ],
      },
      updatedIn: "feat/user-blocking",
    },
    {
      id: "api-stories-video",
      title: {
        en: "Stories (phase 5): video stories up to 30 seconds, checked with ffprobe",
        ar: "القصص (المرحلة 5): قصص فيديو حتى 30 ثانية، تُفحص بـ ffprobe",
      },
      priority: "P1",
      story: {
        en: "POST /stories/uploads now also takes { mediaType: 'VIDEO', contentType: 'video/mp4' | 'video/quicktime', sizeBytes ≤ 50 MB, poster: { contentType: 'image/jpeg', sizeBytes ≤ 1 MB } }; the poster is required for a video and refused for a photo. The slot returns a second presigned PUT, poster, signed like the video (exact size, type, and the story id as metadata); keys are stories/{author}/{story}/media.mp4|mov and poster.jpg. On publish the server checks both files exist and match their slot, that the poster really is a JPEG within the photo limits, then downloads the video to a private temp folder and runs ffprobe on that copy (file protocol only, no shell, 15 s, 1 MB of output, at most two at once); the copy is removed afterwards. Accepted: an MP4/MOV container, exactly one H.264 or HEVC video stream, at most one AAC audio stream (iPhone timecode/metadata tracks are ignored), ≤ 30.5 s and ≤ 1920 px per side. The measured length goes to durationMs, and a sideways phone recording reports its shown (portrait) size. Anything else is 422 STORY_MEDIA_INVALID with a reason and an Arabic message the app shows (e.g. «مدة الفيديو تتجاوز 30 ثانية»), the story fails and both files are deleted. If either file isn't uploaded yet it's 409 STORY_UPLOAD_INCOMPLETE; if ffprobe itself is missing it's 503 STORY_PROBE_UNAVAILABLE and the story stays pending. Feeds return the video's mediaUrl, posterUrl and durationMs, signed and short-lived like photos. The API image now installs ffmpeg (for ffprobe). No migration.",
        ar: "يقبل POST /stories/uploads الآن أيضاً { mediaType: 'VIDEO'، contentType: 'video/mp4' أو 'video/quicktime'، sizeBytes حتى 50 ميجابايت، poster: { contentType: 'image/jpeg'، sizeBytes حتى 1 ميجابايت } }؛ وصورة الغلاف مطلوبة للفيديو ومرفوضة للصورة. يعيد الحجز رابط PUT ثانياً موقّعاً، poster، موقّعاً مثل الفيديو (الحجم الدقيق والنوع ومعرّف القصة كبيانات وصفية)؛ والمفاتيح stories/{الناشر}/{القصة}/media.mp4 أو mov وposter.jpg. عند النشر يتحقق الخادم من وجود الملفين ومطابقتهما للحجز، وأن الغلاف JPEG فعلاً ضمن حدود الصور، ثم ينزّل الفيديو إلى مجلد مؤقت خاص ويشغّل ffprobe على تلك النسخة (بروتوكول الملفات فقط، بلا shell، 15 ثانية، 1 ميجابايت من المخرجات، واثنان على الأكثر في الوقت نفسه)؛ وتُحذف النسخة بعد ذلك. المقبول: حاوية MP4 أو MOV، ومسار فيديو واحد بالضبط H.264 أو HEVC، ومسار صوت AAC واحد على الأكثر (تُتجاهل مسارات التوقيت والبيانات في الآيفون)، وحتى 30.5 ثانية و1920 بكسل لكل جانب. تُحفظ المدة المقيسة في durationMs، ويُبلَّغ عن التسجيل الجانبي من الهاتف بمقاسه المعروض (عمودي). وأي شيء آخر ← 422 STORY_MEDIA_INVALID مع السبب ورسالة عربية يعرضها التطبيق (مثل «مدة الفيديو تتجاوز 30 ثانية»)، وتفشل القصة ويُحذف الملفان. وإن لم يُرفع أحد الملفين بعد ← 409 STORY_UPLOAD_INCOMPLETE؛ وإن لم يكن ffprobe موجوداً ← 503 STORY_PROBE_UNAVAILABLE وتبقى القصة معلقة. تعيد القوائم mediaUrl وposterUrl وdurationMs للفيديو، موقّعة وقصيرة الصلاحية مثل الصور. صورة الـ API تثبّت الآن ffmpeg (من أجل ffprobe). لا ترحيل.",
      },
      acceptanceCriteria: {
        en: [
          "A 30 s 720p H.264 video with its poster publishes, with durationMs about 30000.",
          "A 31 s video, a WebM/VP9 file, or a renamed non-video is refused with 422, and both files are deleted.",
          "A video slot without a poster, or a photo slot with one, is refused with 400.",
          "A portrait phone video is reported as portrait (width < height).",
        ],
        ar: [
          "فيديو 30 ثانية بدقة 720 وH.264 مع غلافه يُنشر، وdurationMs قرابة 30000.",
          "فيديو 31 ثانية، أو ملف WebM/VP9، أو ملف ليس فيديو بامتداد مغيّر يُرفض بـ 422 ويُحذف الملفان.",
          "حجز فيديو بلا غلاف، أو حجز صورة معه غلاف، يُرفض بـ 400.",
          "فيديو الهاتف العمودي يُبلَّغ عنه عمودياً (العرض أقل من الارتفاع).",
        ],
      },
      testScenarios: {
        en: [
          "Runnable on production (Stories released on 2026-10-20).",
          "Automated: the real-ffprobe spec (video-probe.ffprobe.spec.ts) inside node:20-alpine with ffmpeg makes and checks a 60 s, a 61 s, a sideways, a VP9, a fake and a playlist file.",
        ],
        ar: [
          "يمكن تشغيله على الإنتاج (نُشرت القصص في 2026-10-20).",
          "آلياً: اختبار ffprobe الحقيقي (video-probe.ffprobe.spec.ts) داخل node:20-alpine مع ffmpeg ينشئ ويفحص ملفات 60 ثانية و61 ثانية وجانبياً وVP9 ومزيفاً وقائمة تشغيل.",
        ],
      },
      updatedIn: "feat/stories-phase5",
    },
    {
      id: "api-stories-views-reports",
      title: {
        en: "Stories (phase 2): views, the author's viewer list, and reporting a story",
        ar: "القصص (المرحلة 2): المشاهدات، وقائمة المشاهدين للناشر، والإبلاغ عن قصة",
      },
      priority: "P1",
      story: {
        en: "POST /stories/views { storyIds: 1–50 distinct ids } records that the current profile watched those stories, answering 204. A view counts once per profile and story (the first is kept; repeats, even simultaneous ones, change nothing). Only live stories of approved authors whose account is neither disabled nor blocked are recorded, and never stories from the viewer's own account (any of its profiles); anything else in the batch is skipped without an error. GET /stories/:id/viewers?cursor&limit (≤ 50) is for the author only (anyone else, or a story that is not published, gets 404): viewer profiles newest first, with name, photo or logo, type and when they first viewed, plus a total; viewers whose account is disabled or blocked are left out of both the list and the total, and every view count (GET /stories/me, publish) uses the same rule. The list lasts as long as the story's row, then goes with it. POST /stories/:id/reports { reason, description? } files a report through the existing report system: a USER report against the story's author, linked to the story, with a snapshot of it (caption, type, publish time) because the story is deleted within about a day; when it is purged the link is cleared and the report stays. One report per profile and story, enforced by a unique key: a repeat, even a simultaneous one, returns the first report. The author's own account cannot report it (400), and a story that is not live cannot be reported (404). Migration 20261020120000_story_views_reports (Report.targetStoryId / targetStorySnapshot, the unique key, the viewer-list index); existing reports are unaffected.",
        ar: "POST /stories/views { storyIds: من 1 إلى 50 معرّفاً مختلفاً } يسجل أن الهوية الحالية شاهدت تلك القصص، ويجيب 204. المشاهدة تُحتسب مرة واحدة لكل هوية وقصة (تُحفظ الأولى؛ والتكرار، ولو متزامناً، لا يغيّر شيئاً). تُسجَّل فقط القصص الحية لناشرين معتمدين حساباتهم غير معطلة وغير محظورة، ولا تُسجَّل أبداً قصص حساب المشاهد نفسه (أي من هوياته)؛ وأي شيء آخر في الدفعة يُتجاوز دون خطأ. GET /stories/:id/viewers?cursor&limit (حتى 50) للناشر فقط (غيره، أو القصة غير المنشورة ← 404): هويات المشاهدين الأحدث أولاً، بالاسم والصورة أو الشعار والنوع ووقت أول مشاهدة، مع المجموع؛ ويُستبعد المشاهدون ذوو الحسابات المعطلة أو المحظورة من القائمة ومن المجموع، وكل عدد مشاهدات (GET /stories/me والنشر) يتبع القاعدة نفسها. تبقى القائمة ما بقي صف القصة ثم تُحذف معه. POST /stories/:id/reports { reason، description اختياري } يقدّم بلاغاً عبر نظام البلاغات الحالي: بلاغ USER ضد ناشر القصة، مرتبط بالقصة، مع لقطة منها (الوصف والنوع ووقت النشر) لأن القصة تُحذف خلال يوم تقريباً؛ وعند حذفها نهائياً يُمسح الرابط ويبقى البلاغ. بلاغ واحد لكل هوية وقصة، يفرضه مفتاح فريد: التكرار، ولو متزامناً، يعيد البلاغ الأول. لا يمكن لحساب الناشر نفسه الإبلاغ عنها (400)، ولا يمكن الإبلاغ عن قصة غير حية (404). الترحيل 20261020120000_story_views_reports (Report.targetStoryId وtargetStorySnapshot، والمفتاح الفريد، وفهرس قائمة المشاهدين)؛ البلاغات الحالية لا تتأثر.",
      },
      acceptanceCriteria: {
        en: [
          "Viewing a story twice, or from two devices at once, counts one view.",
          "A profile's own account's stories, expired and deleted stories are never recorded as viewed.",
          "Only the author sees the viewer list; a disabled or blocked viewer is in neither the list nor any count.",
          "Reporting a story creates one report against its author; repeating it returns the same report.",
          "The report stays, with its snapshot, after the story is deleted.",
        ],
        ar: [
          "مشاهدة القصة مرتين، أو من جهازين في الوقت نفسه، تُحتسب مشاهدة واحدة.",
          "لا تُسجَّل أبداً مشاهدة قصص حساب الهوية نفسه، ولا القصص المنتهية أو المحذوفة.",
          "قائمة المشاهدين للناشر فقط؛ والمشاهد المعطل أو المحظور لا يظهر في القائمة ولا في أي عدد.",
          "الإبلاغ عن قصة ينشئ بلاغاً واحداً ضد ناشرها؛ وتكراره يعيد البلاغ نفسه.",
          "يبقى البلاغ مع لقطته بعد حذف القصة.",
        ],
      },
      testScenarios: {
        en: [
          "Runnable on production (Stories released on 2026-10-20).",
          "As a viewer: POST /stories/views twice with the same id; as the author: GET /stories/:id/viewers shows one entry and total 1.",
          "As a viewer: POST /stories/:id/reports twice → the same report; it appears in the admin reports list against the author.",
        ],
        ar: [
          "يمكن تشغيله على الإنتاج (نُشرت القصص في 2026-10-20).",
          "كمشاهد: POST /stories/views مرتين بالمعرّف نفسه؛ وكناشر: GET /stories/:id/viewers يعرض مدخلاً واحداً ومجموعاً 1.",
          "كمشاهد: POST /stories/:id/reports مرتين ← البلاغ نفسه؛ ويظهر في قائمة بلاغات المشرف ضد الناشر.",
        ],
      },
      updatedIn: "feat/stories-phase2",
    },
    {
      id: "api-stories-feed-segments",
      title: {
        en: "Stories feed: only companies or only offices (type), and each author's specialty (subtitle)",
        ar: "قائمة القصص: الشركات فقط أو المكاتب فقط (type)، وتخصص كل ناشر (subtitle)",
      },
      priority: "P1",
      story: {
        en: "GET /stories/feed takes an optional type=COMPANY|OFFICE for «القصص»'s segments; anything else → 400. The ordering is unchanged within a segment. A next cursor carries its segment: sent with another type (or none) → 400 STORY_CURSOR_EXPIRED, so the app starts that segment over. Each author also has subtitle: a company's specialty (null if it hid its services or has none), «مكتب عقاري» for an office. Additive: older apps ignore both. No migration.",
        ar: "GET /stories/feed يقبل type=COMPANY|OFFICE اختيارياً لأقسام «القصص»؛ وغير ذلك ← 400. والترتيب داخل القسم كما هو. ومؤشر الصفحة التالية يحمل قسمه: إرساله مع نوع آخر (أو بلا نوع) ← 400 STORY_CURSOR_EXPIRED فيبدأ التطبيق ذلك القسم من جديد. ولكل ناشر subtitle: تخصص الشركة (null إن أخفت خدماتها أو لا تخصص لها)، و«مكتب عقاري» للمكتب. إضافة فقط: التطبيقات الأقدم تتجاهلهما. بلا ترحيل.",
      },
      acceptanceCriteria: {
        en: [
          "type=OFFICE returns only offices, type=COMPANY only companies; no type returns both, as before.",
          "type=INDIVIDUAL → 400.",
          "A cursor from type=OFFICE used without type, or with COMPANY → 400 STORY_CURSOR_EXPIRED.",
          "subtitle: a company's specialty, null when its services are hidden; «مكتب عقاري» for offices.",
        ],
        ar: [
          "type=OFFICE يعيد المكاتب فقط، وtype=COMPANY الشركات فقط؛ وبلا type يعيد الاثنين كما كان.",
          "type=INDIVIDUAL ← 400.",
          "مؤشر من type=OFFICE يُرسل بلا type أو مع COMPANY ← 400 STORY_CURSOR_EXPIRED.",
          "subtitle: تخصص الشركة، وnull إن كانت خدماتها مخفية؛ و«مكتب عقاري» للمكاتب.",
        ],
      },
      testScenarios: {
        en: [
          "With a company and an office both posting, call the feed with each type and none.",
          "Page type=OFFICE with limit=1, then send its nextCursor with type=COMPANY.",
          "Hide a company's services and check its subtitle is null.",
        ],
        ar: [
          "مع شركة ومكتب ينشران، اطلب القائمة بكل نوع وبلا نوع.",
          "تصفح type=OFFICE مع limit=1 ثم أرسل nextCursor مع type=COMPANY.",
          "أخفِ خدمات شركة وتأكد أن subtitle لها null.",
        ],
      },
      updatedIn: "feat/home-stories-figma",
    },
    {
      id: "api-stories-foundation",
      title: {
        en: "Stories (phase 1): photo upload slots, publish after a server check, 24-hour expiry, the feed and cleanup",
        ar: "القصص (المرحلة 1): رفع الصور، والنشر بعد فحص الخادم، والانتهاء بعد 24 ساعة، وقائمة القصص، والتنظيف",
      },
      priority: "P1",
      story: {
        en: "Backend foundation for Stories; no app screens yet, not deployed. Who may post: approved companies (with a running subscription or trial) and approved offices; individuals get 403 STORY_PUBLISHER_ONLY, unapproved providers the existing approval 403, an unsubscribed company 403 SUBSCRIPTION_REQUIRED. Upload: POST /stories/uploads { mediaType: IMAGE, contentType (jpeg/png/webp), sizeBytes ≤ 10 MB } creates a pending story with a server-chosen key under stories/ and returns a presigned PUT (10 minutes) whose Content-Type, exact Content-Length and story id are signed; a new slot replaces the profile's older pending one. POST /stories/:id/publish { caption? ≤ 200, propertyId? } checks the stored file itself — it exists, has the declared size and type, carries the story's id, and its own bytes are that kind of image (≤ 8192 px a side and ≤ 50 MP; the first 1 MB is read to find the header) — then publishes it for 24 hours with the size read from the file. Not uploaded yet → 409 STORY_UPLOAD_INCOMPLETE (retry); a file that fails → 422 STORY_MEDIA_INVALID and its file is deleted; past the 30-minute window → 410; publishing again returns the story. A listing link must be one of the author's own active listings (400 STORY_PROPERTY_INVALID) and stops showing if the listing stops being active. Limits: 20 live stories and 30 published per 24 hours (429 STORY_LIMIT), counted again under a per-profile database lock when a slot is created and when a story is activated, so simultaneous requests can't exceed them; activation also re-checks the upload window. DELETE /stories/:id (author only, else 404) hides it at once and deletes its files; a published story's record is kept until publishedAt + 24h so deleting doesn't free a publish. GET /stories/feed?cursor&limit (≤ 30) lists approved authors of accounts that are neither disabled nor blocked, leaving out the viewer's own account: unseen authors first, followed providers first within unseen and within seen, then newest, then id. Pages share the first page's snapshot for what counts as seen and as followed (views and follows after it are ignored); an unfollow, an approval or account-status change, a deletion or an expiry during a scroll applies at once, so a page may then skip or repeat an author. A cursor older than 30 minutes → 400 STORY_CURSOR_EXPIRED. GET /stories/authors/:identityId and GET /stories/me (with view counts). Media links are signed, last 15 minutes at most and never past the story's expiry, and are served with Cache-Control: private, no-store (the app, in phase 3, must use expo-image's memory-only cache and no video caching, which ignore HTTP headers). An hourly job retries deleting the files of deleted and failed stories until S3 confirms it, and deletes rows that are due (expired after a 1-hour grace, abandoned, failed, and deleted ones past publishedAt + 24h) only after their files are confirmed gone; a daily job (4 AM) deletes files no row accounts for (accounts or profiles deleted); it runs only when NODE_ENV is production, because a local API shares the S3 bucket but not the database and would take every real story file for an orphan. One API instance only: running several needs a cross-instance lease first. Migration 20261020090000_stories (Story, StoryView). Views and viewer lists come in phase 2.",
        ar: "الأساس الخلفي للقصص؛ بلا شاشات في التطبيق بعد ولم يُنشر. من يمكنه النشر: الشركات المعتمدة (باشتراك سارٍ أو فترة تجريبية) والمكاتب المعتمدة؛ والأفراد ← 403 STORY_PUBLISHER_ONLY، وغير المعتمد ← خطأ الاعتماد الحالي 403، والشركة بلا اشتراك ← 403 SUBSCRIPTION_REQUIRED. الرفع: POST /stories/uploads { mediaType: IMAGE، contentType (jpeg/png/webp)، sizeBytes حتى 10 ميجابايت } ينشئ قصة معلقة بمفتاح يختاره الخادم تحت stories/ ويعيد رابط رفع PUT موقّعاً (10 دقائق) يوقّع النوع والحجم الدقيق ومعرّف القصة؛ والطلب الجديد يلغي طلب الرفع المعلق الأقدم. POST /stories/:id/publish { caption حتى 200، propertyId اختياري } يفحص الملف المخزّن نفسه — موجود، وبالحجم والنوع المعلنين، ويحمل معرّف القصة، وبياناته صورة من ذلك النوع (حتى 8192 بكسل للضلع و50 ميجابكسل؛ ويُقرأ أول 1 ميجابايت لإيجاد الترويسة) — ثم ينشره لمدة 24 ساعة بالأبعاد المقروءة من الملف. لم يُرفع بعد ← 409 STORY_UPLOAD_INCOMPLETE (يُعاد)؛ وملف لا يجتاز الفحص ← 422 STORY_MEDIA_INVALID ويُحذف ملفه؛ وبعد مهلة الثلاثين دقيقة ← 410؛ وتكرار النشر يعيد القصة. ربط الإعلان يجب أن يكون لإعلان نشط للناشر نفسه (400 STORY_PROPERTY_INVALID) ويختفي إذا لم يعد نشطاً. الحدود: 20 قصة حية و30 منشورة خلال 24 ساعة (429 STORY_LIMIT)، وتُحسب من جديد تحت قفل قاعدة بيانات لكل هوية عند إنشاء طلب الرفع وعند التفعيل، فلا تتجاوزها الطلبات المتزامنة؛ ويعيد التفعيل فحص مهلة الرفع. DELETE /stories/:id (للناشر فقط، وإلا 404) يخفيها فوراً ويحذف ملفاتها؛ ويبقى سجل القصة المنشورة حتى publishedAt + 24 ساعة فلا يعيد الحذف رصيد النشر. GET /stories/feed?cursor&limit (حتى 30) يعرض الناشرين المعتمدين لحسابات غير معطلة وغير محظورة، دون حسابات المشاهد نفسه: غير المشاهَدين أولاً، والمتابَعون أولاً داخل غير المشاهَد وداخل المشاهَد، ثم الأحدث، ثم المعرّف. الصفحات تشترك في لحظة الصفحة الأولى لتحديد ما شوهد وما هو متابَع (المشاهدات والمتابعات بعدها لا تُحتسب)؛ أما إلغاء المتابعة أو الاعتماد أو تغيير حالة الحساب أو الحذف أو الانتهاء أثناء التمرير فتسري فوراً، فقد تتخطى صفحة ناشراً أو تكرره. ومؤشر أقدم من 30 دقيقة ← 400 STORY_CURSOR_EXPIRED. وGET /stories/authors/:identityId وGET /stories/me (مع عدد المشاهدات). روابط الوسائط موقّعة، تنتهي بعد 15 دقيقة كحد أقصى ولا تتجاوز انتهاء القصة، وتُقدَّم مع Cache-Control: private, no-store (وعلى التطبيق في المرحلة 3 استخدام ذاكرة expo-image المؤقتة في الذاكرة فقط وعدم تخزين الفيديو، لأنها تتجاهل ترويسات HTTP). مهمة كل ساعة تعيد محاولة حذف ملفات القصص المحذوفة والفاشلة حتى يؤكد S3 ذلك، وتحذف الصفوف المستحقة (المنتهية بعد مهلة ساعة، والمتروكة، والفاشلة، والمحذوفة بعد publishedAt + 24 ساعة) فقط بعد تأكيد حذف ملفاتها؛ ومهمة يومية (الساعة 4 صباحاً) تحذف الملفات التي لا يقابلها صف (حسابات أو هويات محذوفة)؛ ولا تعمل إلا حين يكون NODE_ENV هو production، لأن الخادم المحلي يشارك حاوية S3 دون قاعدة البيانات فيظن كل ملف قصة حقيقي ملفاً يتيماً. نسخة واحدة من الخادم فقط: تشغيل عدة نسخ يحتاج قفلاً مشتركاً أولاً. الترحيل 20261020090000_stories (Story وStoryView). المشاهدات وقائمة المشاهدين في المرحلة 2.",
      },
      acceptanceCriteria: {
        en: [
          "An individual, an unapproved provider and an unsubscribed company cannot get an upload slot; an approved office can.",
          "A file of a different size, type or story id, or that is not really a JPEG/PNG/WebP, is refused on publish and deleted.",
          "A published story appears in another profile's feed and disappears from every read when it expires or is deleted.",
          "The feed order is: unseen + followed, unseen, seen + followed, seen; paging returns every author once when nothing else changes.",
          "Media links work only signed, last at most 15 minutes, never past the story's expiry, and carry Cache-Control: private, no-store.",
          "Deleting stories does not let a profile publish more than 30 in 24 hours, and simultaneous requests never exceed either limit.",
          "Cleanup deletes files before rows, retries files S3 could not delete, and keeps their rows until it succeeds.",
          "The daily orphan-file job does nothing on a local API (NODE_ENV unset or not production), so it never deletes production files from the shared bucket.",
        ],
        ar: [
          "لا يحصل الفرد ولا الناشر غير المعتمد ولا الشركة بلا اشتراك على رابط رفع؛ والمكتب المعتمد يحصل عليه.",
          "الملف المختلف في الحجم أو النوع أو معرّف القصة، أو الذي ليس فعلاً JPEG/PNG/WebP، يُرفض عند النشر ويُحذف.",
          "القصة المنشورة تظهر في قائمة هوية أخرى وتختفي من كل القراءات عند انتهائها أو حذفها.",
          "ترتيب القائمة: غير مشاهَد ومتابَع، ثم غير مشاهَد، ثم مشاهَد ومتابَع، ثم مشاهَد؛ والتصفح يعيد كل ناشر مرة واحدة ما لم يتغير شيء آخر.",
          "روابط الوسائط تعمل موقّعة فقط، لمدة 15 دقيقة كحد أقصى ولا تتجاوز انتهاء القصة، ومع Cache-Control: private, no-store.",
          "حذف القصص لا يسمح للهوية بنشر أكثر من 30 خلال 24 ساعة، والطلبات المتزامنة لا تتجاوز أياً من الحدين.",
          "التنظيف يحذف الملفات قبل الصفوف، ويعيد محاولة ما تعذّر حذفه، ويُبقي صفوفها حتى ينجح.",
          "مهمة الملفات اليتيمة اليومية لا تفعل شيئاً على خادم محلي (NODE_ENV غير محدد أو ليس production)، فلا تحذف ملفات الإنتاج من الحاوية المشتركة أبداً.",
        ],
      },
      testScenarios: {
        en: [
          "Runnable on production (Stories released on 2026-10-20; stories/ is private and the migrations are applied).",
          "As an approved office: POST /stories/uploads, PUT the file with the returned headers, POST /stories/:id/publish → 200; as another profile GET /stories/feed lists it.",
        ],
        ar: [
          "يمكن تشغيله على الإنتاج (نُشرت القصص في 2026-10-20؛ ومجلد stories/ خاص والترحيلات مطبّقة).",
          "كمكتب معتمد: POST /stories/uploads، ثم PUT للملف بالترويسات المعادة، ثم POST /stories/:id/publish ← 200؛ وكهوية أخرى GET /stories/feed يعرضها.",
        ],
      },
      updatedIn: "fix/stories-reconcile-production-only",
    },
    {
      id: "api-company-requests-complete-remove-excludes",
      title: {
        en: "Company requests: end an accepted request, remove one from a company's lists, «العرض لا يشمل», rejected drop off after 30 days",
        ar: "طلبات الشركة: إنهاء الطلب المقبول، وإزالة طلب من قوائم الشركة، و«العرض لا يشمل»، واختفاء المرفوضة بعد 30 يوماً",
      },
      priority: "P1",
      story: {
        en: "PATCH /company-requests/:id/complete { via: 'in_app' | 'outside' } lets the company that accepted a request end it (انهاء الطلب): it sets completedAt and completedVia; another company gets 404, and a request that isn't accepted or is already ended gets 409. An ended request leaves the company's status=accepted list but stays under all; responses carry completed and completedVia, and the client's view is unchanged. DELETE /company-requests/:id/mine takes any visible request off this company's lists for good (RequestDismissal kind 'removed'); other companies and the client aren't affected. RequestDismissal.kind tells this apart from رفض on a public request (kind 'rejected', still listed under status=rejected). Rejected requests now drop off every company list after 30 days: a directed one by its updatedAt, a rejected public one by the dismissal's createdAt. Offers take excludes («العرض لا يشمل», max 1000), returned as reply.excludes; a reply needs a message, excludes, notes or a price. Migration 20261019200000_request_complete_remove_excludes (existing dismissals become 'rejected').",
        ar: "PATCH /company-requests/:id/complete { via: 'in_app' | 'outside' } يتيح للشركة التي قبلت الطلب إنهاءه (انهاء الطلب): يضبط completedAt وcompletedVia؛ والشركة الأخرى ← 404، والطلب غير المقبول أو المنتهي سابقاً ← 409. والطلب المنتهي يخرج من قائمة status=accepted للشركة لكنه يبقى تحت الكل؛ وتحمل الاستجابات completed وcompletedVia، ولا يتغير ما يراه العميل. وDELETE /company-requests/:id/mine يزيل أي طلب مرئي من قوائم هذه الشركة نهائياً (RequestDismissal بنوع 'removed')؛ دون تأثير على الشركات الأخرى أو العميل. ويميّز RequestDismissal.kind ذلك عن رفض الطلب العام (النوع 'rejected'، ويظهر تحت status=rejected). وأصبحت الطلبات المرفوضة تختفي من كل قوائم الشركة بعد 30 يوماً: الموجهة حسب updatedAt، والعامة المرفوضة حسب createdAt للرفض. وتقبل العروض excludes («العرض لا يشمل»، 1000 حرف)، وتُرجع في reply.excludes؛ والرد يحتاج رسالة أو excludes أو ملاحظات أو سعراً. الترحيل 20261019200000_request_complete_remove_excludes (الرفض الموجود يصبح 'rejected').",
      },
      acceptanceCriteria: {
        en: [
          "The accepting company ends a request; it leaves accepted and stays under all; a second call is 409.",
          "Another company ending it gets 404.",
          "DELETE /:id/mine hides the request from every list of that company only.",
          "A reply with only excludes is saved and returned in reply.excludes.",
          "A rejected request older than 30 days is not listed.",
        ],
        ar: [
          "الشركة القابلة تُنهي الطلب؛ فيخرج من المقبولة ويبقى تحت الكل؛ والطلب الثاني ← 409.",
          "إنهاؤه من شركة أخرى ← 404.",
          "DELETE /:id/mine يخفي الطلب من كل قوائم تلك الشركة فقط.",
          "الرد بـ excludes فقط يُحفظ ويُرجع في reply.excludes.",
          "الطلب المرفوض الأقدم من 30 يوماً لا يظهر.",
        ],
      },
      testScenarios: {
        en: ["As the accepting company, PATCH /company-requests/<id>/complete { via: 'outside' }; GET /me?status=accepted: gone; ?status=all: listed with completed true."],
        ar: ["كالشركة القابلة: PATCH /company-requests/<id>/complete { via: 'outside' }؛ GET /me?status=accepted: اختفى؛ ?status=all: يظهر مع completed = true."],
      },
      updatedIn: "feat/company-requests-status-views",
    },
    {
      id: "api-company-requests-reply-reject-save-filter",
      title: {
        en: "Company requests: reply with message or notes (client notified), reject a public request for one company, saved requests, list filters",
        ar: "طلبات الشركة: الرد برسالة أو ملاحظات (مع إشعار العميل)، ورفض الطلب العام لشركة واحدة، والطلبات المحفوظة، وتصفية القائمة",
      },
      priority: "P1",
      story: {
        en: "Backing for the Figma «الطلبات» flow. POST /company-requests/:id/offers: message is now optional like notes, but an empty reply (no message, notes or price) is 400; after the offer is saved the client gets a REQUEST_REPLY notification on their persona (data { requestId }) and a push opening /request-details/:id, and a failed notice never fails the reply. PATCH /company-requests/:id/reject on a public request no longer returns 403: it adds a RequestDismissal for this company only, so the request leaves its public list and shows under status=rejected (reported as rejected to this company), while its shared status, other companies and the client are untouched; a request sent to this company is still closed as before, and one sent to another company is 404. New POST and DELETE /company-requests/:id/bookmark save and unsave a request the company can see (RequestBookmark), returned as isSaved. GET /company-requests/me takes specialty (category), type (title), priceFrom / priceTo (overlap with the request's range), location (contained in it) and saved=true. CompanyRequest gains priceMin / priceMax, parsed from priceRange on create and backfilled from it (Latin or Arabic digits, thousands commas). client.userId is returned for reporting the client. Migration 20261019180000_request_dismissals_bookmarks_price.",
        ar: "الواجهة الخلفية لمسار «الطلبات» في فيجما. POST /company-requests/:id/offers: أصبحت الرسالة اختيارية مثل الملاحظات، لكن الرد الفارغ (بلا رسالة ولا ملاحظات ولا سعر) → 400؛ وبعد حفظ العرض يصل العميل إشعار REQUEST_REPLY على هويته (data { requestId }) وتنبيه يفتح /request-details/:id، وفشل الإشعار لا يُفشل الرد. PATCH /company-requests/:id/reject على طلب عام لم يعد يُرجع 403: يضيف RequestDismissal لهذه الشركة فقط، فيختفي الطلب من قائمتها العامة ويظهر تحت status=rejected (ويُعرض لها كمرفوض)، بينما حالته المشتركة والشركات الأخرى والعميل دون تغيير؛ والطلب المرسل لهذه الشركة يُغلق كما كان، والمرسل لشركة أخرى → 404. وPOST وDELETE /company-requests/:id/bookmark الجديدان يحفظان الطلب ويزيلانه من المحفوظ (RequestBookmark)، ويُرجع isSaved. ويقبل GET /company-requests/me كلاً من specialty (الفئة) وtype (العنوان) وpriceFrom / priceTo (تقاطع مع نطاق الطلب) وlocation (موجود فيه) وsaved=true. وأُضيف إلى CompanyRequest الحقلان priceMin / priceMax، يُستخرجان من priceRange عند الإنشاء ومُلئا للطلبات الموجودة (أرقام لاتينية أو عربية، وفواصل الآلاف). ويُرجع client.userId للإبلاغ عن العميل. الترحيل 20261019180000_request_dismissals_bookmarks_price.",
      },
      acceptanceCriteria: {
        en: [
          "A reply with notes only is saved; an empty reply is 400.",
          "The client gets a REQUEST_REPLY notification for the reply.",
          "Rejecting a public request hides it from that company's public list and lists it under rejected; another company still sees it as pending.",
          "Bookmark then GET /me?saved=true lists the request with isSaved true; unbookmark removes it.",
          "Each filter narrows the list; priceFrom/priceTo match requests whose range overlaps.",
        ],
        ar: [
          "الرد بالملاحظات فقط يُحفظ؛ والرد الفارغ → 400.",
          "يصل العميل إشعار REQUEST_REPLY بالرد.",
          "رفض طلب عام يخفيه من القائمة العامة لتلك الشركة ويعرضه تحت المرفوضة؛ وشركة أخرى ما زالت تراه قيد الانتظار.",
          "الحفظ ثم GET /me?saved=true يعرض الطلب مع isSaved = true؛ وإزالة الحفظ تخفيه.",
          "كل مرشح يضيّق القائمة؛ وpriceFrom/priceTo تطابق الطلبات التي يتقاطع نطاقها.",
        ],
      },
      testScenarios: {
        en: [
          "As company A, PATCH /company-requests/<public id>/reject; GET /me?scope=public: gone; ?scope=public&status=rejected: listed. As company B: still pending.",
          "POST /company-requests/<id>/offers { notes: 'يشمل المواد' } → 201; the client's GET /notifications has a REQUEST_REPLY.",
        ],
        ar: [
          "كشركة أ: PATCH /company-requests/<طلب عام>/reject؛ GET /me?scope=public: اختفى؛ ?scope=public&status=rejected: يظهر. وكشركة ب: ما زال قيد الانتظار.",
          "POST /company-requests/<id>/offers { notes: 'يشمل المواد' } → 201؛ وفي GET /notifications للعميل إشعار REQUEST_REPLY.",
        ],
      },
      updatedIn: "feat/company-requests-figma",
    },
    {
      id: "api-requests-by-specialty",
      title: {
        en: "Public quote requests reach the companies of their specialty; catalogue names migrated",
        ar: "طلبات عرض السعر العامة تصل لشركات تخصصها؛ ونقل أسماء قائمة الخدمات",
      },
      priority: "P1",
      story: {
        en: "A public request (no targetIdentityId) is now sent with category = its specialty from the services catalogue. In CompanyRequestsService.findMine, the public scope narrows to requests whose category is the company's specialty (CompanyIdentityData.specialty), plus requests with no category and any request this company already accepted. A company with no specialty yet still sees every public request; the company and mine scopes are unchanged. Migration 20261019090000_service_catalog_v1_names moves stored names to catalogue v1.0: «مكتب هندسي» and «دار استشارية» become «مكتب هندسي / دار استشارية», «إدارة الاملاك» becomes «إدارة الأملاك», in CompanyIdentityData.specialty, CompanyService.specialty and type, and CompanyRequest.category. Data only, no schema change. Migration 20261019130000_split_paired_specialties then separates them again, as the app does: «مكتب هندسي / دار استشارية» → «مكتب هندسي», «مقاول عام / مقاول بناء» → «مقاول عام» (production held none).",
        ar: "أصبح الطلب العام (دون targetIdentityId) يُرسل مع category = تخصصه من قائمة الخدمات. وفي CompanyRequestsService.findMine يقتصر النطاق العام على الطلبات التي فئتها تخصص الشركة (CompanyIdentityData.specialty)، إضافة إلى الطلبات بلا فئة وأي طلب قبلته هذه الشركة. والشركة التي لا تخصص لها بعد ترى كل الطلبات العامة؛ ونطاقا company وmine دون تغيير. والترحيل 20261019090000_service_catalog_v1_names ينقل الأسماء المخزنة إلى قائمة v1.0: «مكتب هندسي» و«دار استشارية» تصبحان «مكتب هندسي / دار استشارية»، و«إدارة الاملاك» تصبح «إدارة الأملاك»، في CompanyIdentityData.specialty وCompanyService.specialty وtype وCompanyRequest.category. بيانات فقط دون تغيير في الجداول. ثم يفصلها الترحيل 20261019130000_split_paired_specialties من جديد كما في التطبيق: «مكتب هندسي / دار استشارية» ← «مكتب هندسي»، و«مقاول عام / مقاول بناء» ← «مقاول عام» (لم يكن في الإنتاج شيء منها).",
      },
      acceptanceCriteria: {
        en: [
          "A company with specialty التشطيب sees public requests of التشطيب and those with no category, not التكييف ones.",
          "A company without a specialty sees every public request.",
          "Requests sent to a company directly are not narrowed.",
          "After both migrations, «مكتب هندسي», «دار استشارية», «مقاول عام» and «مقاول بناء» are separate specialties.",
        ],
        ar: [
          "شركة تخصصها التشطيب ترى الطلبات العامة للتشطيب والطلبات بلا فئة، لا طلبات التكييف.",
          "شركة بلا تخصص ترى كل الطلبات العامة.",
          "الطلبات المرسلة إلى شركة مباشرة لا تُقيَّد.",
          "بعد الترحيلين تكون «مكتب هندسي» و«دار استشارية» و«مقاول عام» و«مقاول بناء» تخصصات منفصلة.",
        ],
      },
      testScenarios: {
        en: ["Send a public request for التكييف; GET /company-requests?scope=public as an التشطيب company: it isn't listed; as an التكييف company: it is."],
        ar: ["أرسل طلباً عاماً للتكييف؛ GET /company-requests?scope=public كشركة تشطيب: لا يظهر؛ وكشركة تكييف: يظهر."],
      },
      updatedIn: "feat/add-service-second-time",
    },
    {
      id: "api-working-hours",
      title: {
        en: "workingHours on companies and offices",
        ar: "workingHours للشركات والمكاتب",
      },
      priority: "P1",
      story: {
        en: "CompanyIdentityData and OfficeIdentityData gain workingHours (JSONB, migration 20261019150000_working_hours): the week, Sunday (0) first, as [{ day, open, ranges: [{ from, to }] }] with 24h «HH:mm» times. PATCH /identities/:id accepts it as an array or as JSON text (multipart), checked by parseWorkingHours (common/utils/working-hours.util): days 0-6 without repeats, an open day with one to three ranges, each starting before it ends, none overlapping; anything else is 400 «مواعيد العمل غير صالحة». A closed day is stored with no ranges, ranges sorted; null clears; leaving the field out leaves the hours as they are. GET /users/company/:id and /users/office/:id return workingHours (null when not set; the office response returned an empty list before).",
        ar: "أُضيف workingHours إلى CompanyIdentityData وOfficeIdentityData (JSONB، الترحيل 20261019150000_working_hours): الأسبوع بدءاً من الأحد (0) بصيغة [{ day, open, ranges: [{ from, to }] }] وأوقات 24 ساعة «HH:mm». يقبله PATCH /identities/:id كقائمة أو كنص JSON (multipart)، ويتحقق منه parseWorkingHours (common/utils/working-hours.util): أيام 0-6 دون تكرار، ولليوم المفتوح من فترة إلى ثلاث، تبدأ كل منها قبل أن تنتهي ولا تتداخل؛ وغير ذلك 400 «مواعيد العمل غير صالحة». اليوم المغلق يُحفظ دون فترات والفترات مرتبة؛ وnull يمسحها؛ وعدم إرسال الحقل يبقيها كما هي. ويعيد GET /users/company/:id و/users/office/:id قيمة workingHours (null إذا لم تُحدد؛ وكان رد المكتب يعيد قائمة فارغة سابقاً).",
      },
      acceptanceCriteria: {
        en: [
          "PATCH /identities/:id with workingHours as JSON text saves it; GET /users/company/:id returns it.",
          "Overlapping ranges, an end before the start, a fourth range or an unknown day: 400.",
          "An update without workingHours keeps the saved hours.",
        ],
        ar: [
          "PATCH /identities/:id مع workingHours كنص JSON يحفظه؛ وGET /users/company/:id يعيده.",
          "فترات متداخلة أو نهاية قبل البداية أو فترة رابعة أو يوم غير معروف: 400.",
          "التحديث دون workingHours يبقي المواعيد المحفوظة.",
        ],
      },
      testScenarios: {
        en: ["PATCH a company with workingHours=[{\"day\":0,\"open\":true,\"ranges\":[{\"from\":\"09:00\",\"to\":\"17:00\"}]}] (multipart) → 200; GET /users/company/:id shows it."],
        ar: ["PATCH لشركة مع workingHours=[{\"day\":0,\"open\":true,\"ranges\":[{\"from\":\"09:00\",\"to\":\"17:00\"}]}] (multipart) ← 200؛ وGET /users/company/:id يعرضه."],
      },
      updatedIn: "feat/working-hours",
    },
    {
      id: "api-auth-guards",
      title: {
        en: "JWT and Admin guards correctly gate every protected endpoint",
        ar: "حراس JWT وAdmin يحميان بشكل صحيح كل نقطة نهاية محمية",
      },
      priority: "P0",
      story: {
        en: "Verify that every non-public endpoint is actually protected by AuthGuard('jwt') (and admin/* endpoints additionally by AdminGuard), so that no authenticated-only or admin-only data (users, favorites, chat, admin/users) is reachable with a missing, expired, or non-admin token.",
        ar: "تحقق من أن كل نقطة نهاية غير عامة محمية فعلياً بواسطة AuthGuard('jwt') (ونقاط admin/* محمية إضافياً بواسطة AdminGuard)، حتى لا يمكن الوصول إلى أي بيانات مخصصة للمستخدمين المسجّلين أو للمشرفين فقط (users، favorites، chat، admin/users) برمز مصادقة مفقود أو منتهي الصلاحية أو غير خاص بمشرف.",
      },
      acceptanceCriteria: {
        en: [
          "Calling any protected endpoint with no Authorization header returns 401, not a 200 with empty/default data.",
          "Calling any protected endpoint with an expired or tampered JWT returns 401.",
          "Calling any admin/* endpoint with a valid JWT for a non-admin user returns 403, not 200.",
          "Public endpoints (GET companies, GET offices, GET company/:id, GET office/:id) remain accessible without a token, as intended.",
        ],
        ar: [
          "استدعاء أي نقطة نهاية محمية دون رأس Authorization يعيد 401، لا 200 ببيانات فارغة/افتراضية.",
          "استدعاء أي نقطة نهاية محمية برمز JWT منتهي الصلاحية أو مُعبَث به يعيد 401.",
          "استدعاء أي نقطة نهاية admin/* برمز JWT صالح لمستخدم غير مشرف يعيد 403، لا 200.",
          "نقاط النهاية العامة (GET companies، GET offices، GET company/:id، GET office/:id) تبقى قابلة للوصول دون رمز، كما هو مقصود.",
        ],
      },
      testScenarios: {
        en: [
          "Script a pass over the known protected endpoint list with no token and confirm 401 across the board (favorites, chat, notifications, devices, plans, wallet, invoices, settings).",
          "Take a valid non-admin JWT and hit every admin/* endpoint (users, users/:id, PATCH status, DELETE, PATCH identities/:id/status) — confirm 403 on all.",
          "Tamper one character of a valid JWT's signature and confirm 401, not a crash or 500.",
          "Confirm the public company/office listing endpoints still return data with zero auth headers sent.",
        ],
        ar: [
          "اكتب سكريبتاً يمر على قائمة نقاط النهاية المحمية المعروفة دون رمز، وتأكد من 401 في جميعها (favorites، chat، notifications، devices، plans، wallet، invoices، settings).",
          "خذ رمز JWT صالحاً لمستخدم غير مشرف، واستدعِ كل نقطة نهاية admin/* (users، users/:id، PATCH status، DELETE، PATCH identities/:id/status) — تأكد من 403 في جميعها.",
          "عبَث بحرف واحد في توقيع رمز JWT صالح وتأكد من 401، لا تعطّل أو خطأ 500.",
          "تأكد أن نقاط نهاية عرض الشركات/المكاتب العامة لا تزال تعيد بيانات دون إرسال أي رأس مصادقة.",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "api-identity-scoping",
      title: {
        en: "Everything a persona owns is scoped to that persona",
        ar: "كل ما تملكه الهوية محصور بتلك الهوية",
      },
      priority: "P0",
      story: {
        en: "Verify the persona in the token (JWT 'ident') scopes every owned resource: properties, credits (UserPlanSlot), the free ad (Identity.freeAdsRemaining), invoices, favorites, provider favorites, chat participants and messages, and review reactions. Since the persona_ownership migration, identityId is required on these tables; the old userId columns are kept only until a later cleanup release.",
        ar: "تحقق من أن الهوية الموجودة في الرمز (JWT 'ident') تحصر كل مورد مملوك: العقارات، والأرصدة (UserPlanSlot)، والإعلان المجاني (Identity.freeAdsRemaining)، والفواتير، والمفضلة، ومفضلة الشركات/المكاتب، والمشاركين في المحادثات والرسائل، وتفاعلات التقييمات. منذ ترحيل persona_ownership أصبح identityId إلزامياً في هذه الجداول، وتبقى أعمدة userId القديمة فقط حتى إصدار تنظيف لاحق.",
      },
      acceptanceCriteria: {
        en: [
          "GET /plans/wallet, /plans/wallet/publish-options, /invoices, /favorites and /chat/conversations return only the token persona's data.",
          "POST /properties with another persona's planSlotId is refused (403) and spends nothing.",
          "A plan purchase (POST /payments/charge) creates the invoice and, once paid, the credit for the buying persona.",
          "Admin views of a user (wallet, invoices) show all the account's personas together.",
        ],
        ar: [
          "GET /plans/wallet و /plans/wallet/publish-options و /invoices و /favorites و /chat/conversations تعيد بيانات هوية الرمز فقط.",
          "POST /properties مع planSlotId لهوية أخرى يُرفض (403) ولا يستهلك شيئاً.",
          "شراء باقة (POST /payments/charge) ينشئ الفاتورة، وبعد الدفع الرصيد، للهوية المشترية.",
          "عروض الإدارة للمستخدم (المحفظة والفواتير) تُظهر كل هويات الحساب معاً.",
        ],
      },
      testScenarios: {
        en: [
          "With tokens for two personas of one account, call GET /plans/wallet with each — different results.",
          "POST /properties as persona A with persona B's slot id — 403.",
          "GET /chat/conversations/:id/messages for a conversation of the other persona — 403.",
        ],
        ar: [
          "برمزين لهويتين في نفس الحساب، استدعِ GET /plans/wallet بكل منهما — نتائج مختلفة.",
          "POST /properties كهوية A مع معرّف رصيد الهوية B — 403.",
          "GET /chat/conversations/:id/messages لمحادثة الهوية الأخرى — 403.",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "api-favorites-endpoints",
      title: {
        en: "Favorites endpoints stay internally consistent",
        ar: "نقاط نهاية المفضلة تبقى متسقة داخلياً",
      },
      priority: "P1",
      story: {
        en: "Verify that POST /favorites/:propertyId (toggle), GET /favorites, GET /favorites/ids, and GET /favorites/check/:propertyId always agree with each other for the same user/property, so that the mobile app (mobile-favorites) never renders a heart icon that contradicts the favorites list.",
        ar: "تحقق من أن POST /favorites/:propertyId (تبديل الحالة) وGET /favorites وGET /favorites/ids وGET /favorites/check/:propertyId تتفق دائماً فيما بينها لنفس المستخدم/العقار، حتى لا يعرض تطبيق الجوال (mobile-favorites) أيقونة قلب تتناقض مع قائمة المفضلة.",
      },
      acceptanceCriteria: {
        en: [
          "After toggling favorite on, GET /favorites/check/:propertyId returns true, the property's ID is present in GET /favorites/ids, and the full property appears in GET /favorites.",
          "After toggling it off, all three reflect false/absent consistently.",
          "Toggling a property that doesn't exist (deleted) returns a sane error, not a 500 or a silently 'successful' favorite of nothing.",
        ],
        ar: [
          "بعد تفعيل المفضلة، GET /favorites/check/:propertyId يعيد true، ومعرّف العقار موجود في GET /favorites/ids، والعقار كاملاً يظهر في GET /favorites.",
          "بعد إلغاء التفعيل، الثلاثة جميعها تعكس false/غياب العقار باتساق.",
          "تبديل حالة عقار غير موجود (محذوف) يعيد خطأً منطقياً، لا خطأ 500 ولا نجاحاً صامتاً لإضافة لا شيء إلى المفضلة.",
        ],
      },
      testScenarios: {
        en: [
          "Toggle favorite on a property, then call all three GET endpoints and confirm they agree.",
          "Toggle it off and repeat the check.",
          "Call POST /favorites/:propertyId with a non-existent or already-deleted property ID and confirm a clean error response.",
          "Favorite the same property twice in a row (toggle on, toggle on again — i.e. two calls) and confirm the second call toggles it off rather than erroring or double-favoriting.",
        ],
        ar: [
          "فعّل المفضلة على عقار، ثم استدعِ نقاط النهاية الثلاث GET وتأكد من اتفاقها.",
          "ألغِ التفعيل وكرر الفحص.",
          "استدعِ POST /favorites/:propertyId بمعرّف عقار غير موجود أو محذوف مسبقاً وتأكد من استجابة خطأ نظيفة.",
          "أضف نفس العقار إلى المفضلة مرتين متتاليتين (تفعيل، ثم تفعيل مرة أخرى — أي استدعاءان)، وتأكد أن الاستدعاء الثاني يلغي التفعيل بدلاً من إعادة خطأ أو إضافة مزدوجة.",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "api-chat-gateway",
      title: {
        en: "Chat socket and REST agree, per persona",
        ar: "مقبس المحادثة وواجهة REST متفقان، لكل هوية",
      },
      priority: "P0",
      story: {
        en: "Verify the /chat socket and REST endpoints agree: the socket identifies the sender by the persona in its token and joins that persona's room; join_conversation only works for the conversation's personas; send_message stores the message under the sending persona and emits new_message to the conversation and conversation_updated to the other persona's room; a failure emits message_error with the client's tempId. REST: POST /chat/conversations, GET /chat/conversations, GET /chat/conversations/:id/messages, POST /chat/conversations/:id/read.",
        ar: "تحقق من اتفاق مقبس /chat وواجهات REST: يحدد المقبس المرسل بالهوية الموجودة في رمزه وينضم لغرفة تلك الهوية؛ join_conversation يعمل فقط لهويات المحادثة؛ send_message يحفظ الرسالة باسم الهوية المرسلة ويبث new_message للمحادثة و conversation_updated لغرفة الهوية الأخرى؛ وعند الفشل يبث message_error مع tempId الخاص بالعميل. REST: POST /chat/conversations و GET /chat/conversations و GET /chat/conversations/:id/messages و POST /chat/conversations/:id/read.",
      },
      acceptanceCriteria: {
        en: [
          "A message sent over the socket is returned by GET /chat/conversations/:id/messages right after.",
          "A socket whose persona isn't in the conversation can't join its room or send to it (message_error).",
          "After POST /chat/conversations/:id/read, the conversation's unreadCount in GET /chat/conversations is 0.",
          "Switching persona (new token) moves the socket to the new persona's room.",
        ],
        ar: [
          "الرسالة المرسلة عبر المقبس يعيدها GET /chat/conversations/:id/messages مباشرة.",
          "المقبس الذي لا تنتمي هويته للمحادثة لا يمكنه الانضمام لغرفتها أو الإرسال إليها (message_error).",
          "بعد POST /chat/conversations/:id/read يصبح unreadCount للمحادثة في GET /chat/conversations صفراً.",
          "تبديل الهوية (رمز جديد) ينقل المقبس لغرفة الهوية الجديدة.",
        ],
      },
      testScenarios: {
        en: [
          "With a socket client, join someone else's conversation id and send — expect no new_message and a message_error.",
        ],
        ar: [
          "بعميل مقبس انضم لمعرّف محادثة شخص آخر وأرسل — المتوقع عدم وصول new_message وظهور message_error.",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "api-chat-archive",
      title: {
        en: "Archive a chat: private to one persona, silent until unarchived",
        ar: "أرشفة محادثة: خاصة بهوية واحدة، وصامتة حتى إلغاء الأرشفة",
      },
      priority: "P1",
      story: {
        en: "Behind the `chat-archive` flag (migration 20261220120000_chat_archive adds it OFF, with the nullable ConversationParticipant.archivedAt). POST /chat/conversations/:id/archive and /unarchive (safe to repeat) move a chat in and out of the current persona's archive, and emit conversation_archived { conversationId, archived } to that persona's own devices only. GET /chat/conversations takes archived=true|false; without it every chat is returned, as before, so older apps and search are unchanged. With the flag on, rows carry isArchived, meta.archived = { total, unreadChats } comes with archived=false, and the messages meta has isArchived. A new message, or writing in it, doesn't unarchive. Message pushes skip whoever archived the chat, and its messages leave the icon number; answers to an offer or appointment (a counter-offer too) and viewing reminders still push. Flag off for an account: everything behaves as if nothing were archived, and unarchive still works. POST …/archive { onlyThisAd: true } archives it only for the ad or request it is about (ConversationParticipant.archivedTopic, migration 20261220180000_chat_archive_topic; 400 without one): the other side's next message about anything else (another ad or request, none, or a shared card of another ad) brings it back, with its push and conversation_archived { archived: false }. Only opening the chat from another ad doesn't. /unarchive answers { onlyThisAd } with how it had been archived.",
        ar: "خلف مفتاح `chat-archive` (تضيفه الهجرة 20261220120000_chat_archive مغلقاً، مع ConversationParticipant.archivedAt القابل للفراغ). ينقل POST /chat/conversations/:id/archive و/unarchive (ويمكن تكرارهما) المحادثة إلى أرشيف الهوية الحالية ومنه، ويبثان conversation_archived { conversationId, archived } لأجهزة تلك الهوية فقط. ويقبل GET /chat/conversations القيمة archived=true|false؛ وبدونها تعود كل المحادثات كما كانت، فلا يتغير شيء في النسخ الأقدم ولا في البحث. ومع تشغيل المفتاح تحمل الصفوف isArchived، ويأتي meta.archived = { total, unreadChats } مع archived=false، وفي meta الرسائل isArchived. ولا تُلغي رسالة جديدة أو الكتابة فيها الأرشفة. وتتخطى إشعارات الرسائل من أرشف المحادثة، وتخرج رسائلها من رقم الأيقونة؛ ويبقى إشعار الرد على عرض أو موعد (ومنه العرض المقابل) وتذكير المعاينة. والمفتاح مغلق لحساب: كل شيء كأن لا أرشفة، ويبقى إلغاء الأرشفة يعمل. ويؤرشفها POST …/archive { onlyThisAd: true } للإعلان أو الطلب الذي تدور حوله فقط (ConversationParticipant.archivedTopic، الهجرة 20261220180000_chat_archive_topic؛ و400 إن لم يوجد): فأول رسالة من الطرف الآخر عن أي شيء آخر (إعلان أو طلب مختلف، أو بلا إعلان، أو بطاقة إعلان آخر) تعيدها مع إشعارها وconversation_archived { archived: false }. ومجرد فتح المحادثة من إعلان آخر لا يعيدها. ويرد /unarchive بـ { onlyThisAd } ليوضح كيف كانت مؤرشفة.",
      },
      acceptanceCriteria: {
        en: [
          "Archiving twice keeps the first date; someone outside the chat gets 403; with the flag off archive is 404.",
          "The other side gets no event and no field that shows it was archived (POST /chat/conversations included).",
          "A message to an archived chat: no push, not in GET /notifications/badge, still archived, its unreadCount up.",
          "An accepted offer, a counter-offer and a viewing reminder still push.",
          "Blocking the other account takes the chat out of meta.archived; unblocking returns it to the archive.",
          "Archived with onlyThisAd: a message about the same ad is silent; one about another ad brings the chat back with a push.",
          "Turning the flag off brings the chat back to the list, with its pushes and unread count.",
        ],
        ar: [
          "تكرار الأرشفة يُبقي التاريخ الأول؛ ومن ليس في المحادثة يحصل على 403؛ ومع إغلاق المفتاح تعيد الأرشفة 404.",
          "لا يصل الطرف الآخر أي حدث أو حقل يدل على الأرشفة (ومنه رد POST /chat/conversations).",
          "رسالة إلى محادثة مؤرشفة: لا إشعار، ولا تُحسب في GET /notifications/badge، وتبقى مؤرشفة ويزيد unreadCount.",
          "قبول العرض والعرض المقابل وتذكير المعاينة ما زالت ترسل إشعاراً.",
          "حظر الحساب الآخر يُخرج المحادثة من meta.archived؛ وإلغاء الحظر يعيدها إلى الأرشيف.",
          "مع onlyThisAd: رسالة عن الإعلان نفسه صامتة؛ ورسالة عن إعلان آخر تعيد المحادثة مع إشعار.",
          "إغلاق المفتاح يعيد المحادثة إلى القائمة مع إشعاراتها وعدد غير المقروء.",
        ],
      },
      testScenarios: {
        en: [
          "Set chat-archive to TESTERS with your user id. Archive a chat, then compare GET /chat/conversations with archived=false, archived=true and neither.",
          "With the app closed, write to the archived chat from another account: no notification and no change on the icon.",
          "Automated: chat-archive.service.spec.ts, chat.service.spec.ts, chat-push.service.spec.ts, badge.service.spec.ts, chat.gateway.presence.spec.ts.",
        ],
        ar: [
          "اضبط chat-archive على TESTERS بمعرّف حسابك. أرشف محادثة ثم قارن GET /chat/conversations مع archived=false ومع archived=true وبدونهما.",
          "والتطبيق مغلق، اكتب في المحادثة المؤرشفة من حساب آخر: لا إشعار ولا تغيّر في رقم الأيقونة.",
          "آلياً: chat-archive.service.spec.ts وchat.service.spec.ts وchat-push.service.spec.ts وbadge.service.spec.ts وchat.gateway.presence.spec.ts.",
        ],
      },
      updatedIn: "feat/chat-archive-app",
    },
    {
      id: "api-chat-other-available",
      title: {
        en: "Chat: otherUser.isAvailable, and no messages to a deleted account",
        ar: "المحادثة: otherUser.isAvailable، ولا رسائل إلى حساب محذوف",
      },
      priority: "P1",
      story: {
        en: "GET /chat/conversations and GET /chat/conversations/:id/messages return `otherUser.isAvailable`: true for a live account; false when the other account is suspended (by its owner or an admin), blocked, or deleted. For a deleted account the messages `meta.otherUser` is an object with an empty id and `isAvailable: false` (it used to be null). An unavailable otherUser is always `isOnline: false` with `lastSeenAt: null`. Sending (socket send_message) into a conversation whose other account is deleted is refused with 403 'هذا المستخدم لم يعد متاحاً'; suspended or blocked stays 403 'هذا الحساب غير متاح حالياً'. Additive: clients that ignore the field behave as before.",
        ar: "يعيد GET /chat/conversations و GET /chat/conversations/:id/messages الحقل `otherUser.isAvailable`: true للحساب الفعّال؛ و false حين يكون حساب الطرف الآخر معلّقاً (من صاحبه أو من الإدارة) أو محظوراً أو محذوفاً. وللحساب المحذوف يكون `meta.otherUser` في الرسائل كائناً بمعرّف فارغ و`isAvailable: false` (كان null). والطرف غير المتاح دائماً `isOnline: false` و`lastSeenAt: null`. والإرسال (send_message عبر السوكت) إلى محادثة حُذف حساب طرفها الآخر يُرفض بـ 403 'هذا المستخدم لم يعد متاحاً'؛ والمعلّق أو المحظور يبقى 403 'هذا الحساب غير متاح حالياً'. إضافة فقط: العملاء الذين يتجاهلون الحقل يعملون كما كانوا.",
      },
      acceptanceCriteria: {
        en: [
          "Live other account: isAvailable true in the list and in the messages meta.",
          "Suspended or blocked: isAvailable false, isOnline false, lastSeenAt null.",
          "Deleted: the conversation is still listed, isAvailable false; send_message → message_error with 'هذا المستخدم لم يعد متاحاً' and nothing is stored.",
        ],
        ar: [
          "حساب الطرف الآخر فعّال: isAvailable true في القائمة وفي meta الرسائل.",
          "معلّق أو محظور: isAvailable false و isOnline false و lastSeenAt null.",
          "محذوف: المحادثة ما زالت في القائمة و isAvailable false؛ و send_message ← message_error بـ 'هذا المستخدم لم يعد متاحاً' ولا يُخزَّن شيء.",
        ],
      },
      testScenarios: {
        en: [
          "Block a user, then GET the other side's conversations — that row has isAvailable false.",
          "Delete a user, then send into the conversation from the other side — refused.",
        ],
        ar: [
          "احظر مستخدماً ثم اطلب محادثات الطرف الآخر — ذلك الصف فيه isAvailable false.",
          "احذف مستخدماً ثم أرسل في المحادثة من الطرف الآخر — يُرفض.",
        ],
      },
      updatedIn: "feat/chat-unavailable-user",
    },
    {
      id: "api-payments-webhook",
      title: {
        en: "Tap webhook can't be forged and fulfils each invoice once",
        ar: "إشعار Tap لا يمكن تزويره ويُنفِّذ كل فاتورة مرة واحدة",
      },
      priority: "P0",
      story: {
        en: "Verify POST /payments/webhook never trusts its body: it re-fetches the charge from Tap and fulfils only when Tap reports it CAPTURED for that invoice. Fulfilment claims the invoice atomically (only if it isn't PAID yet), so Tap's retries or the redirect and webhook arriving together credit the account once. There's no signature check — the re-fetch is the protection, so it depends on TAP_SECRET_KEY being set.",
        ar: "تحقق من أن POST /payments/webhook لا يثق بمحتواه أبداً: يعيد جلب العملية من Tap ولا يُنفّذ إلا إذا أفاد Tap بأنها CAPTURED لتلك الفاتورة. التنفيذ يحجز الفاتورة ذرياً (فقط إن لم تكن مدفوعة بعد)، فتكرارات Tap أو وصول إعادة التوجيه والإشعار معاً تضيف الرصيد مرة واحدة. لا يوجد تحقق من التوقيع — إعادة الجلب هي الحماية، لذا تعتمد على ضبط TAP_SECRET_KEY.",
      },
      acceptanceCriteria: {
        en: [
          "A webhook body saying CAPTURED for an unpaid invoice with a made-up charge id changes nothing.",
          "Sending the same real webhook twice marks the invoice paid and adds credits once.",
          "GET /payments/status/:invoiceId shows PAID after either the redirect or the webhook.",
        ],
        ar: [
          "محتوى إشعار يقول CAPTURED لفاتورة غير مدفوعة بمعرّف عملية مختلق لا يغيّر شيئاً.",
          "إرسال نفس الإشعار الحقيقي مرتين يعلّم الفاتورة كمدفوعة ويضيف الرصيد مرة واحدة.",
          "GET /payments/status/:invoiceId يعرض PAID بعد إعادة التوجيه أو الإشعار.",
        ],
      },
      testScenarios: {
        en: [
          "Sandbox: pay, then replay the webhook payload with curl — the wallet doesn't grow twice.",
        ],
        ar: [
          "في وضع الاختبار: ادفع ثم أعد إرسال محتوى الإشعار عبر curl — لا يتضاعف رصيد المحفظة.",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "api-chat-presence-typing-request-link",
      title: {
        en: "Chat API: online status, typing events and a request link",
        ar: "واجهة المحادثات: حالة الاتصال وأحداث الكتابة وربط الطلب",
      },
      priority: "P1",
      story: {
        en: "Three additions to the chat API. Request link: POST /chat/conversations accepts requestId; it is kept only when one of the two personas is that request's requester, and it takes the place of propertyId (a chat is about one thing). Opening the chat again without it clears it, as already happens for the ad. GET /chat/conversations and the messages response now return requestContext { id, title, location, priceRange, status } next to propertyContext. New column Conversation.requestId (nullable, set null when the request is deleted). Online: otherUser now carries isOnline and lastSeenAt; the socket emits 'presence_changed' { identityId, isOnline, lastSeenAt } to everyone a persona chats with when its first socket connects or its last one closes. Typing: the socket accepts 'typing' { conversationId, isTyping } from a participant and relays 'typing' { conversationId, identityId, isTyping } to the other participants, in the conversation room and their inbox rooms. Nothing about typing is stored.",
        ar: "ثلاث إضافات لواجهة المحادثات. ربط الطلب: POST /chat/conversations يقبل requestId؛ ويُحتفظ به فقط إذا كان أحد الطرفين صاحب ذلك الطلب، ويحل محل propertyId (المحادثة عن موضوع واحد). فتح المحادثة مجدداً بدونه يمسحه كما يحدث للإعلان. GET /chat/conversations واستجابة الرسائل تعيدان الآن requestContext { id, title, location, priceRange, status } بجانب propertyContext. عمود جديد Conversation.requestId (يقبل الفراغ ويُفرَّغ عند حذف الطلب). الاتصال: otherUser يحمل الآن isOnline و lastSeenAt؛ ويرسل المقبس 'presence_changed' { identityId, isOnline, lastSeenAt } لكل من تحادثه الهوية عند اتصال أول مقبس لها أو إغلاق آخر مقبس. الكتابة: يقبل المقبس 'typing' { conversationId, isTyping } من مشارك ويعيد إرسال 'typing' { conversationId, identityId, isTyping } للمشاركين الآخرين في غرفة المحادثة وغرف صناديقهم. لا يُخزَّن شيء عن الكتابة.",
      },
      acceptanceCriteria: {
        en: [
          "Creating a conversation with a requestId the caller or the recipient asked for returns a conversation whose requestContext is set and propertyContext is null.",
          "A requestId that belongs to neither persona is ignored (no error, no link).",
          "'typing' from a socket that is not a participant of that conversation is dropped.",
          "A persona with two sockets open stays online when one closes; 'presence_changed' is sent only when the last one closes.",
          "Existing clients that send neither requestId nor typing keep working unchanged.",
        ],
        ar: [
          "إنشاء محادثة بـ requestId يخص صاحب الطلب (المتصل أو المستلم) يعيد محادثة فيها requestContext و propertyContext فارغ.",
          "requestId لا يخص أياً من الطرفين يُتجاهل (بلا خطأ وبلا ربط).",
          "'typing' من مقبس ليس مشاركاً في تلك المحادثة يُهمل.",
          "الهوية التي لها مقبسان مفتوحان تبقى متصلة عند إغلاق أحدهما؛ ويُرسل 'presence_changed' عند إغلاق الأخير فقط.",
          "العملاء الحاليون الذين لا يرسلون requestId ولا typing يعملون كما هم.",
        ],
      },
      testScenarios: {
        en: [
          "Connect two sockets as two personas that share a conversation; emit typing from one and check the other receives it, then disconnect one and check presence_changed.",
        ],
        ar: [
          "صِل مقبسين بهويتين تتشاركان محادثة؛ أرسل typing من أحدهما وتحقق من وصوله للآخر، ثم افصل أحدهما وتحقق من presence_changed.",
        ],
      },
      updatedIn: "feat/chat-flow-figma",
    },
    {
      id: "api-search-strategies",
      title: {
        en: "Each search strategy (standard/exchange/auction/deal/company) returns correctly-scoped results",
        ar: "كل استراتيجية بحث (standard/exchange/auction/deal/company) تعيد نتائج مقيَّدة بشكل صحيح",
      },
      priority: "P1",
      story: {
        en: "Verify that POST search/advanced correctly dispatches to the right strategy (standard/exchange/auction/deal/company) and that each strategy's results only include listings actually matching that category, so that, e.g., an exchange search never returns a plain sale listing just because it matched on keyword/location.",
        ar: "تحقق من أن POST search/advanced يوجّه بشكل صحيح إلى الاستراتيجية المناسبة (standard/exchange/auction/deal/company) وأن نتائج كل استراتيجية تقتصر فعلياً على إعلانات تطابق تلك الفئة، حتى لا يعيد بحث exchange مثلاً إعلان بيع عادي لمجرد تطابقه في الكلمة المفتاحية/الموقع.",
      },
      acceptanceCriteria: {
        en: [
          "Each of the 5 strategies returns only listings of its own category, correctly filtered by any additional params (location, price range, etc.) passed for that strategy.",
          "GET search (the quick/simple search) returns results consistent with what an equivalent POST search/advanced standard-strategy call would return for the same query.",
          "An invalid/unrecognized strategy value returns a clear validation error, not a silent fallback to a different strategy.",
        ],
        ar: [
          "كل استراتيجية من الاستراتيجيات الخمس تعيد فقط إعلانات فئتها، مُصفّاة بشكل صحيح حسب أي معاملات إضافية (الموقع، نطاق السعر، إلخ) مُمرَّرة لتلك الاستراتيجية.",
          "GET search (البحث السريع/البسيط) يعيد نتائج متسقة مع ما يعيده استدعاء POST search/advanced المكافئ باستراتيجية standard لنفس الاستعلام.",
          "قيمة استراتيجية غير صالحة/غير معروفة تعيد خطأ تحقق واضحاً، لا رجوعاً صامتاً إلى استراتيجية أخرى.",
        ],
      },
      testScenarios: {
        en: [
          "Run the same location/keyword query through each of the 5 strategies and confirm result categories never mix (no sale listings in exchange results, etc.).",
          'Compare GET search\'s quick results against POST search/advanced with strategy: "standard" for an identical query string.',
          "Send an unrecognized strategy string and confirm a validation error rather than results from an unintended default strategy.",
        ],
        ar: [
          "شغّل نفس استعلام الموقع/الكلمة المفتاحية عبر الاستراتيجيات الخمس جميعها وتأكد أن فئات النتائج لا تختلط أبداً (لا إعلانات بيع ضمن نتائج exchange، إلخ).",
          'قارن نتائج GET search السريعة مع POST search/advanced باستراتيجية "standard" لنفس نص الاستعلام.',
          "أرسل نص استراتيجية غير معروف وتأكد من ظهور خطأ تحقق بدلاً من نتائج من استراتيجية افتراضية غير مقصودة.",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "api-otp-fallback",
      title: {
        en: "No mock SMS in production",
        ar: "لا رسائل وهمية في الإنتاج",
      },
      priority: "P0",
      story: {
        en: "Verify twilio.service.ts only uses mock SMS (codes written to the log) outside production. In production without Twilio credentials, sending a code fails with 'خدمة الرسائل النصية غير متاحة حالياً' and no code is accepted — unless ALLOW_MOCK_SMS=true is set on purpose. Startup logs 'Twilio credentials missing in production' in that case.",
        ar: "تحقق من أن twilio.service.ts يستخدم الرسائل الوهمية (رموز تُكتب في السجل) خارج الإنتاج فقط. في الإنتاج دون بيانات Twilio يفشل إرسال الرمز برسالة 'خدمة الرسائل النصية غير متاحة حالياً' ولا يُقبل أي رمز — ما لم يُضبط ALLOW_MOCK_SMS=true عمداً. ويظهر عند التشغيل السجل 'Twilio credentials missing in production' في هذه الحالة.",
      },
      acceptanceCriteria: {
        en: [
          "Production with Twilio configured: codes arrive by real SMS.",
          "Production without it: signup/suspension codes fail clearly; no mock code works.",
          "Development: mock mode still works.",
        ],
        ar: [
          "الإنتاج مع إعداد Twilio: تصل الرموز برسائل SMS حقيقية.",
          "الإنتاج دونه: رموز التسجيل/التعليق تفشل بوضوح؛ ولا يعمل أي رمز وهمي.",
          "التطوير: الوضع الوهمي ما زال يعمل.",
        ],
      },
      testScenarios: {
        en: [
          "After each deploy: docker compose logs api | grep -i twilio — expect 'initialized successfully'.",
        ],
        ar: [
          "بعد كل نشر: docker compose logs api | grep -i twilio — المتوقع 'initialized successfully'.",
        ],
      },
      updatedIn:
        "fix/map-multi-location, fix/android-label-wrap, fix/review-findings",
    },
    {
      id: "api-media-upload",
      title: {
        en: "Media uploads need a signed-in user",
        ar: "رفع الوسائط يتطلب مستخدماً مسجلاً",
      },
      priority: "P0",
      story: {
        en: "Verify POST /media/upload/avatar and /media/upload/listings require a valid token (JwtAuthGuard) — they used to accept anyone, letting strangers store files in S3. File checks: images only (png/jpg/webp/heic), 5 MB for an avatar, 10 MB per listing image, up to 10 images; HEIC is converted to JPEG.",
        ar: "تحقق من أن POST /media/upload/avatar و /media/upload/listings يتطلبان رمزاً صالحاً (JwtAuthGuard) — سابقاً كانا يقبلان أي أحد مما يسمح للغرباء بتخزين ملفات في S3. فحص الملفات: صور فقط (png/jpg/webp/heic)، 5 ميجابايت للصورة الشخصية و10 ميجابايت لكل صورة إعلان وحتى 10 صور؛ وتُحوَّل صور HEIC إلى JPEG.",
      },
      acceptanceCriteria: {
        en: [
          "No token → 401 on both endpoints.",
          "Signed in: profile photo, listing images and project images still upload from the app.",
          "A PDF or an 11 MB image is refused.",
        ],
        ar: [
          "دون رمز ← 401 على النقطتين.",
          "مع تسجيل الدخول: الصورة الشخصية وصور الإعلانات وصور المشاريع ما زالت تُرفع من التطبيق.",
          "ملف PDF أو صورة بحجم 11 ميجابايت تُرفض.",
        ],
      },
      testScenarios: {
        en: [
          "curl -F file=@x.png /media/upload/avatar without a token — 401.",
          "Change the profile photo in the app — works.",
        ],
        ar: [
          "curl -F file=@x.png /media/upload/avatar دون رمز — 401.",
          "غيّر الصورة الشخصية في التطبيق — تعمل.",
        ],
      },
      updatedIn:
        "fix/map-multi-location, fix/android-label-wrap, fix/review-findings",
    },
    {
      id: "api-persona-rules",
      title: {
        en: "Persona rules: one of each type, unique licence, companies live at once, offices after approval",
        ar: "قواعد الهويات: واحدة من كل نوع، ترخيص فريد، والشركة تعمل فوراً والمكتب بعد الاعتماد",
      },
      priority: "P0",
      story: {
        en: "Verify the shared persona creation path used by both direct signup (POST /users/register/company|office) and in-app onboarding (POST /identities/company|office, /identities/individual): an account has at most one individual, one company and one office (409 'لديك حساب شركة بالفعل'); a licence number (spaces removed, Arabic digits made Western) is unique across all companies and offices (409 'رقم الترخيص مسجل مسبقاً'); files are uploaded only after validation and deleted if saving fails; a new company is created APPROVED with its 30-day free trial and no approval request, so it is listed in the directory, search and map and can publish and take requests at once (its verified badge stays off until an admin approves it); a new office still opens an admin approval request and, until approved, can save drafts but can't publish or renew. An admin can still reject a company, which blocks it as before.",
        ar: "تحقق من مسار إنشاء الهويات المشترك بين التسجيل المباشر (POST /users/register/company|office) والإضافة من داخل التطبيق (POST /identities/company|office و /identities/individual): للحساب فرد واحد وشركة واحدة ومكتب واحد كحد أقصى (409 'لديك حساب شركة بالفعل')؛ رقم الترخيص (بعد حذف المسافات وتحويل الأرقام العربية) فريد بين كل الشركات والمكاتب (409 'رقم الترخيص مسجل مسبقاً')؛ لا تُرفع الملفات إلا بعد التحقق وتُحذف إذا فشل الحفظ؛ والشركة الجديدة تُنشأ بحالة APPROVED مع تجربتها المجانية 30 يوماً ودون طلب اعتماد، فتظهر في الدليل والبحث والخريطة وتنشر وتستقبل الطلبات فوراً (وشارة التوثيق تبقى مطفأة حتى يعتمدها مسؤول)؛ والمكتب الجديد ما زال يفتح طلب اعتماد للإدارة، وقبل الاعتماد يمكنه حفظ المسودات ولا يمكنه النشر أو إعادة النشر. ويستطيع المسؤول رفض شركة فتُمنع كما كان.",
      },
      acceptanceCriteria: {
        en: [
          "A second company for the same account → 409, and no file was uploaded.",
          "A licence already used by an office, typed with extra spaces or Arabic digits → 409.",
          "Two simultaneous creations with the same new licence → one 201, one 409.",
          "New company: `status` is APPROVED in the response, GET /users/companies?search=<name> returns it straight away, GET /company-subscriptions/me is TRIAL, and no review request is created. Pending office: POST /properties (non-draft), draft publish and /renew → 403 'حسابك قيد المراجعة…'.",
          "After an admin approves the office, publishing works.",
        ],
        ar: [
          "شركة ثانية لنفس الحساب ← 409، ولم يُرفع أي ملف.",
          "ترخيص مستخدم لمكتب، مكتوب بمسافات إضافية أو أرقام عربية ← 409.",
          "إنشاءان متزامنان بنفس الترخيص الجديد ← 201 واحد و 409 واحد.",
          "شركة جديدة: `status` في الرد APPROVED، و GET /users/companies?search=<الاسم> يعيدها فوراً، و GET /company-subscriptions/me يعيد TRIAL، ولا يُنشأ طلب اعتماد. مكتب قيد المراجعة: POST /properties (غير مسودة) ونشر المسودة و /renew ← 403 'حسابك قيد المراجعة…'.",
          "بعد اعتماد الإدارة للمكتب يعمل النشر.",
        ],
      },
      testScenarios: {
        en: [
          "Register a company with licence 'LIC 123', then an office with '١٢٣' after 'LIC' — refused.",
          "Add a company in-app to an account that already has one — refused.",
          "Register a company and search for it by name at once — it is listed. As a pending office, publish an ad — 403; save it as draft — OK.",
          "Approve it from the admin portal and publish again — 201.",
        ],
        ar: [
          "سجّل شركة بترخيص 'LIC 123' ثم مكتباً بـ 'LIC١٢٣' — يُرفض.",
          "أضف شركة من التطبيق لحساب لديه شركة — يُرفض.",
          "سجّل شركة وابحث عنها بالاسم فوراً — تظهر. وكمكتب قيد المراجعة انشر إعلاناً — 403؛ احفظه كمسودة — ينجح.",
          "اعتمدها من بوابة الإدارة وانشر مجدداً — 201.",
        ],
      },
      updatedIn: "feat/company-auto-approve",
    },
    {
      id: "api-docs-portal-access",
      title: {
        en: "Docs portal access: a password per role, isolated from app accounts",
        ar: "الوصول إلى بوابة التوثيق: كلمة مرور لكل دور، منفصلة عن حسابات التطبيق",
      },
      priority: "P1",
      story: {
        en: "Verify the QA docs portal's own access (POST /qa-portal/auth/login with role, password and name): roles QA, DEVELOPER, UIUX, CLIENT, ADMIN; passwords stored only as bcrypt hashes; tokens signed with DOCS_JWT_SECRET, so they never work on the app API and app tokens never work here. Changing a role's password (PUT /qa-portal/roles/:role/password, ADMIN only) signs everyone on that role out. Five wrong passwords from one IP for a role → 429 for 15 minutes.",
        ar: "تحقق من الوصول الخاص ببوابة توثيق ضمان الجودة (POST /qa-portal/auth/login مع الدور وكلمة المرور والاسم): الأدوار QA و DEVELOPER و UIUX و CLIENT و ADMIN؛ كلمات المرور مخزنة كتجزئة bcrypt فقط؛ الرموز موقعة بـ DOCS_JWT_SECRET فلا تعمل على واجهة التطبيق ولا تعمل رموز التطبيق هنا. تغيير كلمة مرور دور (PUT /qa-portal/roles/:role/password للمسؤول فقط) يسجّل خروج كل من يستخدم ذلك الدور. خمس كلمات مرور خاطئة من نفس العنوان لدور واحد ← 429 لمدة 15 دقيقة.",
      },
      acceptanceCriteria: {
        en: [
          "CLIENT sees no API section or Postman page (404), and can't change passwords (403).",
          "The session cookie is httpOnly; the browser never sees the token.",
          "After a password change, the old password and existing sessions of that role stop working.",
          "A docs token sent to the app API (e.g. GET /users/me) → 401.",
        ],
        ar: [
          "العميل لا يرى قسم الواجهة البرمجية ولا صفحة Postman (404) ولا يمكنه تغيير كلمات المرور (403).",
          "ملف تعريف الجلسة httpOnly؛ ولا يرى المتصفح الرمز أبداً.",
          "بعد تغيير كلمة المرور تتوقف كلمة المرور القديمة والجلسات الحالية لذلك الدور.",
          "إرسال رمز التوثيق إلى واجهة التطبيق (مثل GET /users/me) ← 401.",
        ],
      },
      testScenarios: {
        en: [
          "Sign in as CLIENT and open /api and /postman — both 404.",
          "As ADMIN change the CLIENT password — a CLIENT tab already open is sent to the login page on its next navigation.",
          "Enter a wrong password 6 times — the 6th gets 'محاولات كثيرة…'.",
        ],
        ar: [
          "سجّل الدخول كعميل وافتح /api و /postman — كلاهما 404.",
          "كمسؤول غيّر كلمة مرور العميل — تبويب العميل المفتوح يُحوَّل لصفحة الدخول عند التنقل التالي.",
          "أدخل كلمة مرور خاطئة 6 مرات — المرة السادسة تحصل على 'محاولات كثيرة…'.",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "api-docs-test-tracking",
      title: {
        en: "Docs portal test tracking: releases, results, comments",
        ar: "تتبع الاختبار في بوابة التوثيق: الإصدارات والنتائج والتعليقات",
      },
      priority: "P1",
      story: {
        en: "Verify test tracking on the docs portal: an admin creates a release (POST /qa-portal/releases) and can close/reopen it; QA records pass/fail/blocked/not run per story (POST /qa-portal/releases/:id/stories/:storyId/results — a failure needs a note); a developer can only mark a failed or blocked story 'ready to retest'; UI/UX adds design-mismatch notes (POST /qa-portal/stories/:storyId/comments); screenshots are images up to 5 MB (POST /qa-portal/attachments). Results are append-only: the newest per story is its status, older ones are its history. A client sees statuses and progress only, never notes, bug links or screenshots.",
        ar: "تحقق من تتبع الاختبار في بوابة التوثيق: ينشئ المسؤول إصداراً (POST /qa-portal/releases) ويمكنه إغلاقه/إعادة فتحه؛ يسجّل فريق الجودة نجح/فشل/متعثر/لم يُنفَّذ لكل قصة (POST /qa-portal/releases/:id/stories/:storyId/results — الفشل يحتاج ملاحظة)؛ المطور يمكنه فقط تعليم قصة فاشلة أو متعثرة 'جاهزة لإعادة الاختبار'؛ مصمم الواجهات يضيف ملاحظات عدم تطابق التصميم (POST /qa-portal/stories/:storyId/comments)؛ لقطات الشاشة صور حتى 5 ميجابايت (POST /qa-portal/attachments). النتائج تُضاف ولا تُعدّل: الأحدث لكل قصة هو حالتها والأقدم سجلها. العميل يرى الحالات والتقدم فقط، دون الملاحظات أو روابط البلاغات أو اللقطات.",
      },
      acceptanceCriteria: {
        en: [
          "Only ADMIN creates, closes and reopens releases; results on a closed release are refused (409).",
          "QA 'Failed' without a note is refused; with a note it becomes the story's status, attributed to the tester's name.",
          "A developer's 'ready to retest' works only after a fail/blocked result; developers can't record pass/fail.",
          "Design notes are for UI/UX (and admin); everyone on the team can comment.",
          "The Releases page shows each release's pass percentage over the stories that role can see, and links failing/blocked stories.",
          "A client can't open a story's history or record anything, and sees no notes.",
        ],
        ar: [
          "المسؤول فقط ينشئ الإصدارات ويغلقها ويعيد فتحها؛ والنتائج على إصدار مغلق تُرفض (409).",
          "'فشل' من الجودة دون ملاحظة يُرفض؛ ومع الملاحظة يصبح حالة القصة منسوباً لاسم المختبر.",
          "'جاهز لإعادة الاختبار' من المطور يعمل فقط بعد نتيجة فشل/تعثر؛ ولا يسجّل المطورون نجح/فشل.",
          "ملاحظات التصميم لمصمم الواجهات (والمسؤول)؛ وكل الفريق يمكنه التعليق.",
          "صفحة الإصدارات تعرض نسبة النجاح لكل إصدار من القصص التي يراها الدور، وتربط القصص الفاشلة/المتعثرة.",
          "العميل لا يمكنه فتح سجل القصة أو تسجيل أي شيء، ولا يرى الملاحظات.",
        ],
      },
      testScenarios: {
        en: [
          "As Admin create '1.4.0 OTA', as QA fail one story with a note and a screenshot — the story page and the Releases page show it.",
          "As Developer mark it ready to retest; as QA retest and pass it — history shows FAIL → READY_FOR_RETEST → PASS.",
          "As Client open the Releases page — progress visible, notes absent.",
          "Close the release, try recording as QA — refused; pick the closed release in the sidebar — results are read-only.",
        ],
        ar: [
          "كمسؤول أنشئ '1.4.0 OTA'، وكجودة أفشل قصة مع ملاحظة ولقطة — تظهر في صفحة القصة وصفحة الإصدارات.",
          "كمطور علّمها جاهزة لإعادة الاختبار؛ وكجودة أعد اختبارها وأنجحها — السجل يعرض فشل ← جاهز لإعادة الاختبار ← نجح.",
          "كعميل افتح صفحة الإصدارات — التقدم ظاهر والملاحظات غائبة.",
          "أغلق الإصدار وحاول التسجيل كجودة — يُرفض؛ اختر الإصدار المغلق من الشريط الجانبي — النتائج للقراءة فقط.",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "api-company-services",
      title: {
        en: "Company services: POST / GET / DELETE /users/profile/services",
        ar: "خدمات الشركة: POST / GET / DELETE /users/profile/services",
      },
      priority: "P1",
      story: {
        en: "A company's services are now rows of their own (table CompanyService) instead of one text field. POST /users/profile/services takes specialty, types[] (1 to 40, unique), title (required when types contains 'اخرى') and an optional description up to 100 characters, and creates one service per type; a type the company already offers is skipped, and the call fails with 400 when nothing is new. The first service sets the company's specialty; a later call with a different specialty is refused with 400. GET returns { specialty, services }. DELETE /users/profile/services/:id removes one of the caller's own services. The legacy services text on the company is kept in step (names joined with '،') so search, the directory and company cards read it unchanged.",
        ar: "أصبحت خدمات الشركة صفوفاً مستقلة (جدول CompanyService) بدل حقل نصي واحد. POST /users/profile/services يستقبل specialty و types[] (من 1 إلى 40 بلا تكرار) و title (مطلوب إذا احتوت types على 'اخرى') و description اختياري حتى 100 حرف، وينشئ خدمة لكل نوع؛ النوع الموجود مسبقاً يُتجاوز، ويفشل الطلب بـ 400 إن لم يكن هناك جديد. أول خدمة تحدد تخصص الشركة؛ وطلب لاحق بتخصص مختلف يُرفض بـ 400. GET يعيد { specialty, services }. DELETE /users/profile/services/:id يحذف إحدى خدمات صاحب الطلب. يبقى نص الخدمات القديم متوافقاً (الأسماء مفصولة بـ '،') ليقرأه البحث والدليل وبطاقات الشركات كما هو.",
      },
      acceptanceCriteria: {
        en: [
          "POST with two types creates two services and returns created: 2 with the full list.",
          "POST with 'اخرى' and no title returns 400 'عنوان الخدمة مطلوب عند اختيار اخرى'.",
          "POST with a specialty different from the company's returns 400 'لا يمكن تغيير تخصص الشركة'.",
          "POST with only types the company already has returns 400 'هذه الخدمات مضافة مسبقاً'.",
          "DELETE of another company's service returns 404.",
          "A caller without a company profile gets 404 on all three.",
        ],
        ar: [
          "POST بنوعين ينشئ خدمتين ويعيد created: 2 مع القائمة كاملة.",
          "POST بـ 'اخرى' دون عنوان يعيد 400 'عنوان الخدمة مطلوب عند اختيار اخرى'.",
          "POST بتخصص مختلف عن تخصص الشركة يعيد 400 'لا يمكن تغيير تخصص الشركة'.",
          "POST بأنواع موجودة كلها مسبقاً يعيد 400 'هذه الخدمات مضافة مسبقاً'.",
          "DELETE لخدمة شركة أخرى يعيد 404.",
          "صاحب طلب بلا ملف شركة يحصل على 404 في الثلاثة.",
        ],
      },
      testScenarios: {
        en: [
          "Create services for a new company, list them, delete one and check the company's public profile still lists the rest.",
        ],
        ar: [
          "أنشئ خدمات لشركة جديدة واعرضها واحذف واحدة وتحقق أن الملف العام للشركة ما زال يعرض الباقي.",
        ],
      },
      updatedIn: "feat/company-add-flows-figma",
    },
    {
      id: "api-login-identity-type",
      title: {
        en: "POST /auth/login opens the persona picked on the login screen (identityType)",
        ar: "POST /auth/login يفتح نوع الحساب المختار في شاشة الدخول (identityType)",
      },
      priority: "P1",
      story: {
        en: "One account can hold an individual, a company and an office persona (Identity). POST /auth/login now takes an optional identityType (INDIVIDUAL, COMPANY or OFFICE). The LocalStrategy proves the password first; only then does AuthSessionService.login pick that persona of the account (AuthIdentitiesService.findByType: this device's persona if it is of that type, else the account's last used one of that type, else the most recently updated) and open the session on it. The JWT is signed with { sub, ident, type, sid } for that persona, the device's Session row and Identity.isActive remember it, and the response's activeIdentity is that persona, so the app routes straight to its home. A type the account doesn't have returns 403 IDENTITY_TYPE_NOT_FOUND with requestedType and availableTypes, and no session or token is created. A blocked or admin-suspended account still gets 403 ACCOUNT_SUSPENDED_BY_ADMIN before the type is looked at. A sign-in paused by a timed self-deactivation (409) carries the chosen persona's id in its reactivation ticket, so POST /auth/reactivate resumes on that persona. Without identityType, login behaves as before (this device's persona, then the account's last used). Every request's role comes from the database, not the token: JwtStrategy reloads the identity by (ident, sub), sets req.user.identityType from the stored row and checks the session (sid) still exists, so a token edited to claim another type or another user's persona is refused.",
        ar: "يمكن أن يحمل الحساب الواحد هوية فرد وشركة ومكتب (Identity). أصبح POST /auth/login يقبل identityType اختيارياً (INDIVIDUAL أو COMPANY أو OFFICE). تتحقق LocalStrategy من كلمة المرور أولاً، وبعدها فقط يختار AuthSessionService.login تلك الهوية من الحساب (AuthIdentitiesService.findByType: هوية هذا الجهاز إن كانت من هذا النوع، وإلا آخر هوية مستخدمة من هذا النوع، وإلا الأحدث تحديثاً) ويفتح الجلسة عليها. يُوقّع JWT بـ { sub, ident, type, sid } لتلك الهوية، ويتذكرها سجل Session للجهاز وIdentity.isActive، ويكون activeIdentity في الرد هو تلك الهوية، فيوجّه التطبيق مباشرة إلى رئيسيتها. النوع غير الموجود في الحساب يعيد 403 IDENTITY_TYPE_NOT_FOUND مع requestedType وavailableTypes، دون إنشاء جلسة أو رمز. والحساب المحظور أو الموقوف من المسؤول يحصل على 403 ACCOUNT_SUSPENDED_BY_ADMIN قبل النظر في النوع. وتسجيل الدخول المتوقف بسبب تعطيل مؤقت (409) يحمل معرّف الهوية المختارة في تذكرة إعادة التفعيل، فيُكمل POST /auth/reactivate على الهوية نفسها. ودون identityType يبقى الدخول كما كان (هوية هذا الجهاز ثم آخر هوية مستخدمة). ودور كل طلب يأتي من قاعدة البيانات لا من الرمز: يعيد JwtStrategy تحميل الهوية بـ (ident, sub) ويضبط req.user.identityType من السجل المخزن ويتحقق من بقاء الجلسة (sid)، فيُرفض أي رمز معدّل يدّعي نوعاً آخر أو هوية مستخدم آخر.",
      },
      acceptanceCriteria: {
        en: [
          "An account with individual + office: identityType OFFICE returns activeIdentity.type OFFICE and a JWT whose ident is the office identity.",
          "identityType COMPANY on an account with no company: 403 IDENTITY_TYPE_NOT_FOUND, availableTypes lists the account's types, no session row is created.",
          "A wrong password with any identityType: 401, nothing about the account's personas is revealed.",
          "No identityType: the same persona as before this change (device's, then last used).",
          "A JWT edited to a different type or another user's identity id is rejected (401).",
        ],
        ar: [
          "حساب فيه فرد ومكتب: identityType OFFICE يعيد activeIdentity.type OFFICE ورمز JWT قيمة ident فيه هوية المكتب.",
          "identityType COMPANY على حساب بلا شركة: 403 IDENTITY_TYPE_NOT_FOUND، وavailableTypes يذكر أنواع الحساب، ولا يُنشأ سجل جلسة.",
          "كلمة مرور خاطئة مع أي identityType: 401، ولا يُكشف شيء عن هويات الحساب.",
          "دون identityType: الهوية نفسها كما قبل هذا التغيير (هوية الجهاز ثم آخر مستخدمة).",
          "رمز JWT معدّل إلى نوع آخر أو معرّف هوية مستخدم آخر يُرفض (401).",
        ],
      },
      testScenarios: {
        en: [
          "Register an individual, add an office from المزيد, log out; POST /auth/login with identityType OFFICE returns the office persona; then INDIVIDUAL returns the individual one.",
          "POST /auth/login with identityType COMPANY on that account returns 403 IDENTITY_TYPE_NOT_FOUND with availableTypes [INDIVIDUAL, OFFICE].",
        ],
        ar: [
          "سجّل فرداً وأضف مكتباً من المزيد ثم سجّل الخروج؛ POST /auth/login مع identityType OFFICE يعيد هوية المكتب، ثم INDIVIDUAL يعيد هوية الفرد.",
          "POST /auth/login مع identityType COMPANY على ذلك الحساب يعيد 403 IDENTITY_TYPE_NOT_FOUND مع availableTypes [INDIVIDUAL, OFFICE].",
        ],
      },
      updatedIn: "feat/login-profile-type",
    },
    {
      id: "api-account-state",
      title: {
        en: "Account state: deactivation periods, the reactivation ticket and admin-suspension errors",
        ar: "حالة الحساب: مدد التعطيل وتذكرة إعادة التفعيل وأخطاء إيقاف الإدارة",
      },
      priority: "P0",
      story: {
        en: "Verify the account-state contract. The login response's user carries accountStatus (active | deactivated_by_user | suspended_by_admin | blocked); admin user rows carry accountState and suspendedUntil. POST /users/account/suspend accepts optional durationDays (7, 14 or 30; anything else is 400). A sign-in to a deactivation whose period hasn't ended returns 409 { code: ACCOUNT_SCHEDULED_DEACTIVATION, daysLeft, suspendedUntil, reactivationTicket, message }. POST /auth/reactivate { ticket } (ticket valid 10 minutes) reactivates and returns the normal login response with reactivated: true. An admin-suspended or blocked account gets 403 { code: ACCOUNT_SUSPENDED_BY_ADMIN } at sign-in; its tokens get 401. The hourly job reactivates self-deactivations whose suspendedUntil has passed and never touches admin suspensions.",
        ar: "تحقق من عقد حالة الحساب. مستخدم استجابة الدخول يحمل accountStatus (active | deactivated_by_user | suspended_by_admin | blocked)؛ وصفوف المستخدمين في الإدارة تحمل accountState و suspendedUntil. POST /users/account/suspend يقبل durationDays اختيارياً (7 أو 14 أو 30؛ غير ذلك 400). تسجيل الدخول لتعطيل لم تنتهِ مدته يُرجع 409 { code: ACCOUNT_SCHEDULED_DEACTIVATION, daysLeft, suspendedUntil, reactivationTicket, message }. POST /auth/reactivate { ticket } (التذكرة صالحة 10 دقائق) يعيد التفعيل ويُرجع استجابة الدخول العادية مع reactivated: true. الحساب الموقوف أو المحظور من الإدارة يحصل على 403 { code: ACCOUNT_SUSPENDED_BY_ADMIN } عند الدخول؛ ورموزه تحصل على 401. مهمة كل ساعة تعيد تفعيل التعطيلات الذاتية التي تجاوزت suspendedUntil ولا تمس إيقافات الإدارة.",
      },
      acceptanceCriteria: {
        en: [
          "The reactivation ticket never works as a bearer token (401), and an expired or garbage ticket is refused with 401.",
          "A ticket for an account an admin suspended in the meantime is refused with 403.",
          "Sign-in after suspendedUntil has passed reactivates silently (no 409).",
          "Older app builds that don't send durationDays keep the open-ended behaviour.",
        ],
        ar: [
          "تذكرة إعادة التفعيل لا تعمل أبداً كرمز دخول (401)، والتذكرة المنتهية أو غير الصالحة تُرفض بـ 401.",
          "تذكرة حساب أوقفته الإدارة في الأثناء تُرفض بـ 403.",
          "تسجيل الدخول بعد تجاوز suspendedUntil يعيد التفعيل دون سؤال (بلا 409).",
          "إصدارات التطبيق القديمة التي لا ترسل durationDays تحتفظ بالسلوك المفتوح.",
        ],
      },
      testScenarios: {
        en: [
          "Suspend with durationDays 7; POST /auth/login → 409 with daysLeft 7; use the ticket as Authorization: Bearer on /users/me → 401; POST /auth/reactivate with it → 201 and reactivated: true.",
          "POST /auth/reactivate with 'nope' → 401.",
          "Suspend with durationDays 5 → 400.",
          "Admin-suspend a user, then POST /auth/login with the right password → 403 ACCOUNT_SUSPENDED_BY_ADMIN; with a wrong one → 401.",
        ],
        ar: [
          "علّق مع durationDays 7؛ POST /auth/login → 409 مع daysLeft 7؛ استخدم التذكرة كـ Authorization: Bearer على /users/me → 401؛ و POST /auth/reactivate بها → 201 و reactivated: true.",
          "POST /auth/reactivate بالقيمة 'nope' → 401.",
          "علّق مع durationDays 5 → 400.",
          "أوقف مستخدماً من الإدارة ثم POST /auth/login بكلمة المرور الصحيحة → 403 ACCOUNT_SUSPENDED_BY_ADMIN؛ وبكلمة خاطئة → 401.",
        ],
      },
      updatedIn: "feat/account-state",
    },
    {
      id: "api-login-method",
      title: {
        en: "Login method and SMS phone verification endpoints",
        ar: "نقاط طريقة تسجيل الدخول والتحقق من الهاتف برمز SMS",
      },
      priority: "P1",
      story: {
        en: "Verify GET/PATCH /users/account/login-method ({ method: BOTH | EMAIL | PHONE }; response loginMethod, email, phone, phoneVerified), POST /users/account/phone/request-otp { phone } and POST /users/account/phone/verify { phone, otp }. User.phoneVerifiedAt is set by SMS registration, admin-created accounts and the verify endpoint; the migration marked every phone already on file as verified. PATCH /users/profile refuses a different phone with 400 PHONE_VERIFICATION_REQUIRED (the unchanged number in any form — 8 digits, 965…, +965… — passes). Password login with the identifier that isn't the chosen one returns 403 LOGIN_METHOD_MISMATCH after the password check.",
        ar: "تحقق من GET/PATCH /users/account/login-method ({ method: BOTH | EMAIL | PHONE }؛ والاستجابة loginMethod و email و phone و phoneVerified)، و POST /users/account/phone/request-otp { phone } و POST /users/account/phone/verify { phone, otp }. يُضبط User.phoneVerifiedAt عند التسجيل بـ SMS وفي الحسابات التي ينشئها المشرف ومن نقطة التحقق؛ وقد اعتبر الترحيل كل رقم موجود مسبقاً موثقاً. PATCH /users/profile يرفض رقماً مختلفاً بـ 400 PHONE_VERIFICATION_REQUIRED (الرقم نفسه بأي صيغة — 8 أرقام أو 965… أو +965… — يمر). الدخول بكلمة المرور بالمعرّف غير المختار يُرجع 403 LOGIN_METHOD_MISMATCH بعد التحقق من كلمة المرور.",
      },
      acceptanceCriteria: {
        en: [
          "PATCH PHONE without a verified phone → 400 PHONE_NOT_VERIFIED; EMAIL without an email → 400 NO_EMAIL; any other value → 400.",
          "request-otp refuses an invalid number (400) and another account's number (409) without sending anything.",
          "verify with a wrong code changes nothing; with the right code sets phone and phoneVerified: true.",
          "Rate limits apply to both phone endpoints like other OTP endpoints.",
          "A new account starts on the method it signed up with: a phone sign-up is PHONE, an email (or Google/Apple) sign-up EMAIL; company/office sign-up (both given) and admin-created accounts with both stay BOTH.",
          "Migration login_method_default moves existing accounts that never chose: phone-only → PHONE, email-only → EMAIL; accounts with both, and any method already chosen, are unchanged.",
        ],
        ar: [
          "PATCH PHONE دون هاتف موثق → 400 PHONE_NOT_VERIFIED؛ و EMAIL دون بريد → 400 NO_EMAIL؛ وأي قيمة أخرى → 400.",
          "request-otp يرفض الرقم غير الصالح (400) ورقم حساب آخر (409) دون إرسال شيء.",
          "verify برمز خاطئ لا يغيّر شيئاً؛ وبالرمز الصحيح يضبط الهاتف و phoneVerified: true.",
          "حدود المعدل تنطبق على نقطتي الهاتف كبقية نقاط OTP.",
          "يبدأ الحساب الجديد بطريقة تسجيل الدخول التي سجّل بها: التسجيل بالهاتف PHONE، والتسجيل بالبريد (أو Google/Apple) EMAIL؛ وتسجيل الشركة/المكتب (بالاثنين) والحسابات التي ينشئها المسؤول بالاثنين تبقى BOTH.",
          "الترحيل login_method_default ينقل الحسابات الحالية التي لم تختر: الهاتف فقط ← PHONE، والبريد فقط ← EMAIL؛ والحسابات التي لديها الاثنان أو التي اختارت طريقة من قبل لا تتغير.",
        ],
      },
      testScenarios: {
        en: [
          "With the API in mock SMS mode: request-otp for a fresh number, read the code from the log, verify it, then PATCH method PHONE → 200.",
          "POST /auth/login with the email → 403 LOGIN_METHOD_MISMATCH; with the phone → 201; with the email and a wrong password → 401.",
          "PATCH /users/profile with the same number written as +965… → 200; with a new number → 400 PHONE_VERIFICATION_REQUIRED.",
        ],
        ar: [
          "مع تشغيل الـ API بوضع SMS التجريبي: اطلب رمزاً لرقم جديد واقرأه من السجل وتحقق منه، ثم PATCH method PHONE → 200.",
          "POST /auth/login بالبريد → 403 LOGIN_METHOD_MISMATCH؛ وبالهاتف → 201؛ وبالبريد وكلمة مرور خاطئة → 401.",
          "PATCH /users/profile بالرقم نفسه مكتوباً +965… → 200؛ وبرقم جديد → 400 PHONE_VERIFICATION_REQUIRED.",
        ],
      },
      updatedIn: "fix/individual-bugs",
    },
    {
      id: "api-service-invoices",
      title: {
        en: "Service invoices: client and company endpoints",
        ar: "فواتير الخدمات: نقاط العميل والشركة",
      },
      priority: "P1",
      story: {
        en: "Verify the client routes GET /service-invoices (?search=&sort=newest|oldest), GET /service-invoices/:id and DELETE /service-invoices/:id (hides it from the client only, clientDeletedAt), all scoped to the signed-in persona; and the company routes POST /users/profile/invoices (optional requestId of an ACCEPTED request accepted by this company → clientIdentityId and the client's name; otherwise clientName is required), GET /users/profile/invoices (?search=&sort=), GET /users/profile/invoices/clients (its accepted requests) and PATCH /users/profile/invoices/:id/paid (sets paidAt once, notifies the client with a SERVICE_INVOICE notification and push). Company routes use the active company persona.",
        ar: "تحقق من نقاط العميل GET /service-invoices (?search=&sort=newest|oldest) و GET /service-invoices/:id و DELETE /service-invoices/:id (تخفيها عن العميل فقط، clientDeletedAt)، وكلها مقيدة بالهوية المسجّل بها الدخول؛ ونقاط الشركة POST /users/profile/invoices (requestId اختياري لطلب ACCEPTED قبلته هذه الشركة → clientIdentityId واسم العميل؛ وإلا فـ clientName مطلوب) و GET /users/profile/invoices (?search=&sort=) و GET /users/profile/invoices/clients (طلباتها المقبولة) و PATCH /users/profile/invoices/:id/paid (يضبط paidAt مرة واحدة ويُشعر العميل بإشعار SERVICE_INVOICE ودفع). نقاط الشركة تستخدم هوية الشركة النشطة.",
      },
      acceptanceCriteria: {
        en: [
          "A requestId that is pending or accepted by another company → 400 'يمكن إصدار الفاتورة فقط لطلب قبلته شركتك'.",
          "Totals are computed by the server (items minus discount, discount capped at the subtotal).",
          "Another user's invoice → 404 on detail, delete and mark-paid.",
          "Marking paid twice keeps the first date; a client can't mark paid.",
          "After the client deletes, the company list still has it.",
        ],
        ar: [
          "requestId لطلب معلّق أو قبلته شركة أخرى → 400 'يمكن إصدار الفاتورة فقط لطلب قبلته شركتك'.",
          "يحسب الخادم المجاميع (البنود ناقص الخصم، والخصم لا يتجاوز المجموع).",
          "فاتورة مستخدم آخر → 404 في التفاصيل والحذف وتأكيد الدفع.",
          "تأكيد الدفع مرتين يحتفظ بالتاريخ الأول؛ ولا يمكن للعميل تأكيد الدفع.",
          "بعد حذف العميل تبقى الفاتورة في قائمة الشركة.",
        ],
      },
      testScenarios: {
        en: [
          "Issue with requestId → linkedToClient: true; the client's GET /service-invoices lists it with the company header.",
          "GET /service-invoices?sort=x → 400.",
          "PATCH …/paid as the company → paidAt set; as the client → 404.",
        ],
        ar: [
          "أصدر مع requestId → linkedToClient: true؛ و GET /service-invoices للعميل تعرضها مع ترويسة الشركة.",
          "GET /service-invoices?sort=x → 400.",
          "PATCH …/paid كشركة → يُضبط paidAt؛ وكعميل → 404.",
        ],
      },
      updatedIn: "feat/service-invoices",
    },
    {
      id: "api-location-details",
      title: {
        en: "Address details on ads and requests; saved locations",
        ar: "تفاصيل العنوان في الإعلانات والطلبات؛ المواقع المحفوظة",
      },
      priority: "P2",
      story: {
        en: "Verify POST/PATCH /properties and POST /company-requests accept an optional addressDetails { block, street, avenue, building, landmark } (each trimmed; 60 chars, landmark 200; empty parts dropped; an empty object clears it on update) and return it. /saved-locations: GET lists the account's places (HOME, WORK, then OTHER), POST saves (HOME/WORK replace the existing one; OTHER needs a name; at most 20), PATCH renames/relabels/moves, DELETE removes; another account's place is 404.",
        ar: "تحقق من أن POST/PATCH /properties و POST /company-requests تقبل addressDetails اختيارياً { block, street, avenue, building, landmark } (تُقص المسافات؛ 60 حرفاً و200 للعلامة؛ تُحذف الأجزاء الفارغة؛ والكائن الفارغ يمسحها عند التعديل) وتُرجعها. /saved-locations: GET يعرض أماكن الحساب (المنزل ثم العمل ثم الأخرى)، POST يحفظ (المنزل/العمل يستبدلان الموجود؛ الأخرى تحتاج اسماً؛ 20 كحد أقصى)، PATCH يعيد التسمية أو التصنيف أو النقل، DELETE يحذف؛ ومكان حساب آخر → 404.",
      },
      acceptanceCriteria: {
        en: [
          "A 61-character block → 400.",
          "Saving a second HOME replaces the first (still one HOME).",
          "OTHER without a name → 400 'اكتب اسماً للموقع'; the 21st place → 400.",
        ],
        ar: [
          "قطعة من 61 حرفاً → 400.",
          "حفظ منزل ثانٍ يستبدل الأول (يبقى منزل واحد).",
          "الأخرى دون اسم → 400 'اكتب اسماً للموقع'؛ والمكان رقم 21 → 400.",
        ],
      },
      testScenarios: {
        en: [
          "POST /company-requests with addressDetails { block: '6', street: '' } → stored as { block: '6' }.",
          "POST /saved-locations HOME twice, then GET → one HOME with the second address.",
        ],
        ar: [
          "POST /company-requests مع addressDetails { block: '6', street: '' } → تُحفظ { block: '6' }.",
          "POST /saved-locations للمنزل مرتين ثم GET → منزل واحد بالعنوان الثاني.",
        ],
      },
      updatedIn: "feat/map-picker",
    },
    {
      id: "api-publish-idempotency",
      title: {
        en: "POST /properties never spends a package twice for one publish",
        ar: "POST /properties لا يخصم من الباقة مرتين لعملية نشر واحدة",
      },
      priority: "P0",
      story: {
        en: "POST /properties accepts an optional submissionKey (UUID v4) per publish attempt, stored on the property with a unique (identityId, submissionKey) index. A repeat with the same key returns the ad already created, with the same success message, and spends nothing; two concurrent identical requests produce one ad. Publishing a draft claims it first, so two publishes of one draft spend once. Package refusals return 403 with code PACKAGE_UNUSABLE and a specific message: the package belongs to the account's other persona, it is used up, or the generic message for unknown/other-account ids.",
        ar: "يقبل POST /properties مفتاح submissionKey اختيارياً (UUID v4) لكل محاولة نشر، ويُخزَّن مع العقار بفهرس فريد (identityId, submissionKey). التكرار بنفس المفتاح يعيد الإعلان المُنشأ مسبقاً بنفس رسالة النجاح دون أي خصم؛ وطلبان متطابقان في نفس اللحظة ينتجان إعلاناً واحداً. نشر المسودة يحجزها أولاً، فنشرها مرتين يخصم مرة واحدة. رفض الباقة يعيد 403 مع الرمز PACKAGE_UNUSABLE ورسالة محددة: الباقة تابعة لهوية أخرى في الحساب، أو نفدت، أو الرسالة العامة للمعرّفات غير المعروفة أو التابعة لحساب آخر.",
      },
      acceptanceCriteria: {
        en: [
          "Two POST /properties with the same submissionKey create one property and lower adsRemaining by 1; the second response returns the first property.",
          "A request without submissionKey behaves exactly as before (older app builds).",
          "submissionKey must be a UUID v4, otherwise 400.",
          "A slot of the same account's other persona returns 403 PACKAGE_UNUSABLE 'هذه الباقة تابعة لحساب آخر لديك (فرد/شركة). بدّل الحساب للنشر منها.'",
          "An exhausted slot returns 403 PACKAGE_UNUSABLE 'نفدت إعلانات هذه الباقة.'; another account's slot gets the generic message and isn't confirmed to exist.",
          "A company under review still gets its own 403 without the PACKAGE_UNUSABLE code.",
        ],
        ar: [
          "طلبا POST /properties بنفس submissionKey ينشئان عقاراً واحداً وينقص adsRemaining بواحد؛ والرد الثاني يعيد العقار الأول.",
          "الطلب بدون submissionKey يتصرف كما كان تماماً (إصدارات التطبيق القديمة).",
          "يجب أن يكون submissionKey بصيغة UUID v4، وإلا 400.",
          "باقة تابعة لهوية أخرى في نفس الحساب تعيد 403 PACKAGE_UNUSABLE 'هذه الباقة تابعة لحساب آخر لديك (فرد/شركة). بدّل الحساب للنشر منها.'",
          "الباقة المنتهية تعيد 403 PACKAGE_UNUSABLE 'نفدت إعلانات هذه الباقة.'؛ وباقة حساب آخر تحصل على الرسالة العامة دون تأكيد وجودها.",
          "الشركة قيد المراجعة تحصل على رفض 403 الخاص بها بدون الرمز PACKAGE_UNUSABLE.",
        ],
      },
      testScenarios: {
        en: [
          "Give a persona a slot with 2 ads, POST /properties twice with one submissionKey — one property, adsRemaining 1.",
          "Send the same two requests at the same moment — still one property and one ad spent.",
          "Publish from a company persona's slot while on the individual persona — 403 with code PACKAGE_UNUSABLE and the persona message.",
          "Publish one draft twice at once (PATCH isDraft=false) — one credit spent.",
        ],
        ar: [
          "امنح هوية باقة فيها إعلانان، أرسل POST /properties مرتين بنفس submissionKey — عقار واحد وadsRemaining يساوي 1.",
          "أرسل الطلبين نفسهما في نفس اللحظة — يبقى عقار واحد وخصم إعلان واحد.",
          "انشر من باقة هوية الشركة وأنت على هوية الفرد — 403 مع الرمز PACKAGE_UNUSABLE ورسالة الهوية.",
          "انشر مسودة واحدة مرتين في نفس الوقت (PATCH isDraft=false) — خصم رصيد واحد فقط.",
        ],
      },
      updatedIn: "feat/map-picker",
    },
    {
      id: "api-email-verification",
      title: {
        en: "A new account email is set only through an emailed code",
        ar: "البريد الجديد للحساب يُعيَّن فقط عبر رمز يُرسل إليه",
      },
      priority: "P0",
      story: {
        en: "POST /users/account/email/request-otp {email} emails a 6-digit code to the address (rate limited per user, like the phone route) and refuses an address already on another account (409, any letter case). POST /users/account/email/verify {email, otp} sets it as the account's email only with the right code; a code is single-use, expires, and only confirms that user and that address. PATCH /users/profile now refuses a different email with 400 EMAIL_VERIFICATION_REQUIRED, accepts the unchanged one in any case, and treats an empty email as not sent (it never blanks the address).",
        ar: "POST /users/account/email/request-otp {email} يرسل رمزاً من 6 أرقام إلى العنوان (بحد للطلبات لكل مستخدم مثل مسار الهاتف) ويرفض عنواناً مستخدماً في حساب آخر (409، بأي حالة أحرف). POST /users/account/email/verify {email, otp} يجعله بريد الحساب فقط بالرمز الصحيح؛ الرمز لمرة واحدة وينتهي، ولا يؤكد إلا ذلك المستخدم وذلك العنوان. PATCH /users/profile يرفض الآن بريداً مختلفاً بـ 400 EMAIL_VERIFICATION_REQUIRED، ويقبل البريد نفسه بأي حالة أحرف، ويعامل البريد الفارغ كأنه لم يُرسل (لا يمسح العنوان أبداً).",
      },
      acceptanceCriteria: {
        en: [
          "request-otp with an invalid address → 400 'بريد الكتروني غير صالح'.",
          "request-otp for an address on another account → 409 'البريد الإلكتروني مستخدم في حساب آخر'.",
          "verify with a wrong, expired or reused code → 400 and the email is unchanged.",
          "verify with the right code → the email is set (lowercased) and returned.",
          "PATCH /users/profile with a new email → 400 EMAIL_VERIFICATION_REQUIRED; with '' or the same email → 200 (an empty string is 'not sent' and never removes the address).",
          "PATCH /users/profile with email: null removes the address when the account's login method is PHONE (the user's email is then null); for EMAIL or email-or-phone → 400 EMAIL_REQUIRED and the address stays.",
        ],
        ar: [
          "request-otp بعنوان غير صالح ← 400 'بريد الكتروني غير صالح'.",
          "request-otp لعنوان في حساب آخر ← 409 'البريد الإلكتروني مستخدم في حساب آخر'.",
          "verify برمز خاطئ أو منتهٍ أو مستخدم ← 400 ولا يتغير البريد.",
          "verify بالرمز الصحيح ← يُعيَّن البريد (بأحرف صغيرة) ويُعاد.",
          "PATCH /users/profile بقيمة email: null يحذف العنوان إذا كانت طريقة تسجيل الدخول PHONE (فيصبح بريد المستخدم null)؛ ومع EMAIL أو البريد-أو-الهاتف ← 400 EMAIL_REQUIRED ويبقى العنوان. والنص الفارغ '' يُعد 'غير مرسل' ولا يحذف العنوان.",
          "PATCH /users/profile ببريد جديد ← 400 EMAIL_VERIFICATION_REQUIRED؛ وبـ '' أو بنفس البريد ← 200.",
        ],
      },
      testScenarios: {
        en: [
          "With mail in mock mode, request a code for a made-up address, read it from the API log, verify — /users/me shows the new email.",
          "Reuse the same code — 400.",
          "PATCH /users/profile with another email without a code — 400 EMAIL_VERIFICATION_REQUIRED.",
        ],
        ar: [
          "مع البريد في الوضع التجريبي، اطلب رمزاً لعنوان وهمي، اقرأه من سجل الخادم، ثم تحقق — يظهر البريد الجديد في ‎/users/me.",
          "أعد استخدام نفس الرمز — 400.",
          "PATCH /users/profile ببريد آخر بدون رمز — 400 EMAIL_VERIFICATION_REQUIRED.",
        ],
      },
      updatedIn: "fix/profile-clear-email",
    },
    {
      id: "api-identity-stats",
      title: {
        en: "Advertiser trust signals come from real data",
        ar: "مؤشرات الثقة للمعلن من بيانات حقيقية",
      },
      priority: "P1",
      story: {
        en: "Ratings, activity and response speed used to be hardcoded (4.5 stars, isActiveNow: true, +85 works). GET /users/:id now adds stats {identityId, rating, reviewsCount, soldCount, totalViews, favoritesCount, contactsCount, presence {isOnline, lastSeenAt}, responseTime {medianSeconds, sampleSize} | null} for the persona the profile shows. /users/company/:id and /users/office/:id return real isActiveNow, lastSeenAt, rating, reviewsCount and responseTime. The ad host card, home and search company cards use real ratings and ads counts. Ratings count the persona's reviews exactly like the reviews summary. Presence: a persona is online while its app holds the chat socket, or was seen within 2 minutes (requests refresh Identity.lastSeenAt at most once a minute). Response speed: median time to answer a chat over 90 days, null under 3 answers. Sold: ads deleted with the تم البيع reason.",
        ar: "كانت التقييمات والنشاط وسرعة الرد ثابتة في الكود (4.5 نجوم، isActiveNow: true، +85 عمل). الآن يضيف GET /users/:id الحقل stats {identityId, rating, reviewsCount, soldCount, totalViews, favoritesCount, contactsCount, presence {isOnline, lastSeenAt}, responseTime {medianSeconds, sampleSize} | null} للهوية المعروضة. ويعيد /users/company/:id و /users/office/:id قيماً حقيقية لـ isActiveNow و lastSeenAt و rating و reviewsCount و responseTime. وبطاقة المعلن وبطاقات الشركات في الرئيسية والبحث تستخدم تقييمات وأعداد إعلانات حقيقية. التقييم يحسب تقييمات الهوية تماماً كملخص التقييمات. النشاط: الهوية نشطة ما دام تطبيقها متصلاً بمقبس المحادثة، أو شوهدت خلال دقيقتين (الطلبات تحدّث Identity.lastSeenAt مرة كل دقيقة على الأكثر). سرعة الرد: وسيط زمن الرد على المحادثات خلال 90 يوماً، و null بأقل من 3 ردود. المباعة: الإعلانات المحذوفة بسبب تم البيع.",
      },
      acceptanceCriteria: {
        en: [
          "No response contains the old constants (rating 4.5, isActiveNow always true, projectsCount +50/+85).",
          "stats.rating and reviewsCount match GET /users/:id/reviews/summary for the same persona.",
          "presence.isOnline is true while that persona's app is open and false a couple of minutes after it is closed; lastSeenAt is kept.",
          "responseTime is null until the persona has answered at least 3 chats in 90 days.",
          "soldCount equals the persona's ads deleted with reason SOLD. The app no longer shows it (only the owner's تم البيع choice feeds it); the admin panel still does.",
          "totalViews sums the views of the persona's ads, favoritesCount counts saves of them, and contactsCount counts chats where someone else wrote to the persona.",
          "Older app builds keep working (fields only added, none removed).",
        ],
        ar: [
          "لا تحتوي أي استجابة على القيم القديمة الثابتة (تقييم 4.5، isActiveNow دائماً true، projectsCount +50/+85).",
          "stats.rating و reviewsCount يطابقان GET /users/:id/reviews/summary لنفس الهوية.",
          "presence.isOnline يكون true ما دام تطبيق الهوية مفتوحاً و false بعد دقيقتين تقريباً من إغلاقه؛ ويبقى lastSeenAt.",
          "responseTime يبقى null حتى ترد الهوية على 3 محادثات على الأقل خلال 90 يوماً.",
          "soldCount يساوي إعلانات الهوية المحذوفة بسبب SOLD. ولم يعد التطبيق يعرضه (مصدره فقط اختيار المالك تم البيع)؛ وما زالت لوحة الإدارة تعرضه.",
          "totalViews يجمع مشاهدات إعلانات الهوية، وfavoritesCount يحسب مرات حفظها، وcontactsCount يحسب المحادثات التي كتب فيها شخص آخر إلى الهوية.",
          "إصدارات التطبيق القديمة تعمل كما هي (الحقول أُضيفت فقط ولم يُحذف شيء).",
        ],
      },
      testScenarios: {
        en: [
          "GET /users/<identityId> for a persona with no reviews — rating 0, reviewsCount 0, responseTime null.",
          "Add a 5-star review from another persona — stats shows rating 5, reviewsCount 1, same as the summary.",
          "Open the app as persona A, call GET /users/<A> from elsewhere — isOnline true; close the app, wait 3 minutes — isOnline false with lastSeenAt set.",
          "Delete one of A's ads with تم البيع — soldCount goes up by 1.",
        ],
        ar: [
          "GET /users/<identityId> لهوية بلا تقييمات — rating 0 و reviewsCount 0 و responseTime null.",
          "أضف تقييماً بخمس نجوم من هوية أخرى — يعرض stats التقييم 5 و reviewsCount 1 كما في الملخص.",
          "افتح التطبيق بالهوية A واطلب GET /users/<A> من مكان آخر — isOnline true؛ أغلق التطبيق وانتظر 3 دقائق — isOnline false مع وجود lastSeenAt.",
          "احذف أحد إعلانات A بسبب تم البيع — يزيد soldCount بواحد.",
        ],
      },
      updatedIn: "feat/profile-engagement-stats",
    },
    {
      id: "api-identity-contact-phone",
      title: {
        en: "Persona contact phone, phone always required, no business WhatsApp",
        ar: "رقم تواصل الهوية، والهاتف مطلوب دائماً، ولا واتساب للأعمال",
      },
      priority: "P1",
      story: {
        en: "Identity gains useAccountPhone (default true), contactPhone and contactPhoneVerifiedAt. GET /identities/current/contact-phone returns the active persona's state; POST .../request-otp {phone} texts a code (Twilio Verify, OTP rate limits); POST .../verify {phone, otp} sets the persona's own number and switches to it; PATCH /identities/current/contact-phone {useAccountPhone} switches back (false needs an already verified own number, else 400 CONTACT_PHONE_NOT_VERIFIED). Company/office details, office cards and the ad host return the resolved number; companies and offices return whatsapp: null and PATCH /users/profile ignores their whatsapp. PATCH /users/profile refuses an account with no phone (400 PHONE_REQUIRED).",
        ar: "تضاف إلى الهوية الحقول useAccountPhone (افتراضياً true) و contactPhone و contactPhoneVerifiedAt. GET /identities/current/contact-phone يعيد حالة الهوية النشطة؛ و POST .../request-otp {phone} يرسل رمزاً (Twilio Verify مع حدود OTP)؛ و POST .../verify {phone, otp} يعيّن رقم الهوية الخاص ويحوّل إليه؛ و PATCH /identities/current/contact-phone {useAccountPhone} يعيدها (false يتطلب رقماً خاصاً موثقاً مسبقاً، وإلا 400 CONTACT_PHONE_NOT_VERIFIED). وتفاصيل الشركة/المكتب وبطاقات المكاتب ومعلن الإعلان تعيد الرقم المحسوم؛ والشركات والمكاتب تعيد whatsapp: null ويتجاهل PATCH /users/profile واتسابها. ويرفض PATCH /users/profile حساباً بلا هاتف (400 PHONE_REQUIRED).",
      },
      acceptanceCriteria: {
        en: [
          "verify with a wrong code changes nothing; with the right one the persona's number is set and used.",
          "Only the signed-in account's active persona can be changed.",
          "Company/office responses have whatsapp: null; an individual's still has one.",
          "Saving a profile with no phone on the account returns PHONE_REQUIRED, unless the account signs in by email (loginMethod EMAIL): then it saves without one.",
        ],
        ar: [
          "التحقق برمز خاطئ لا يغيّر شيئاً؛ وبالرمز الصحيح يُعيّن رقم الهوية ويُستخدم.",
          "لا يمكن تغيير إلا الهوية النشطة للحساب المسجّل.",
          "استجابات الشركة/المكتب فيها whatsapp: null؛ واستجابة الفرد ما زال فيها رقم.",
          "حفظ ملف لحساب بلا هاتف يعيد PHONE_REQUIRED، إلا إذا كان الحساب يسجّل الدخول بالبريد (loginMethod EMAIL) فيُحفظ دونه.",
        ],
      },
      testScenarios: {
        en: [
          "As a company persona: GET contact-phone → useAccountPhone true; PATCH {useAccountPhone:false} → 400 CONTACT_PHONE_NOT_VERIFIED.",
          "request-otp then verify with the code → GET /users/company/<id> shows the new phone and whatsapp: null.",
        ],
        ar: [
          "بهوية شركة: GET contact-phone ← useAccountPhone true؛ PATCH {useAccountPhone:false} ← 400 CONTACT_PHONE_NOT_VERIFIED.",
          "request-otp ثم verify بالرمز ← GET /users/company/<id> يعرض الرقم الجديد و whatsapp: null.",
        ],
      },
      updatedIn: "fix/phone-optional-email-accounts",
    },
    {
      id: "api-chat-attachments-search",
      title: {
        en: "Chat attachments are private; search respects personas",
        ar: "مرفقات المحادثة خاصة، والبحث يحترم الهويات",
      },
      priority: "P0",
      story: {
        en: "POST /chat/conversations/:id/attachments (multipart files, up to 10) stores files privately under chat/<conversation> in S3 and returns attachment ids; send_message links them with attachmentIds. Messages return attachments with 15-minute signed links; GET /chat/attachments/:id/url renews one. Uploads never sent are deleted after 24 hours. GET /chat/conversations/:id/messages/search?q= and GET /chat/conversations?q= search only what the token persona can see.",
        ar: "POST /chat/conversations/:id/attachments (ملفات multipart حتى 10) يخزن الملفات بشكل خاص تحت chat/<conversation> في S3 ويعيد معرفات المرفقات؛ و send_message يربطها عبر attachmentIds. تعيد الرسائل المرفقات بروابط موقعة لمدة 15 دقيقة، و GET /chat/attachments/:id/url يجدد الرابط. والمرفوعات التي لم تُرسل تُحذف بعد 24 ساعة. و GET /chat/conversations/:id/messages/search?q= و GET /chat/conversations?q= يبحثان فقط فيما تراه هوية الرمز.",
      },
      acceptanceCriteria: {
        en: [
          "Upload, link renewal and in-chat search are 403 for a persona outside the conversation.",
          "Types: jpeg/png/webp/heic (HEIC converted to JPEG, 10 MB), pdf/doc/docx/xls/xlsx (20 MB), video mp4/mov (100 MB, with an optional `thumbnails` still and `durations`), voice m4a/aac/mp3 (10 MB, sent alone); others 400. nginx allows 110 MB bodies on the API host.",
          "attachmentIds must be the sender's own, in the same conversation and not sent yet; otherwise 400 and no message is created.",
          "Responses never include the storage key; the S3 bucket policy doesn't allow public reads of chat/*.",
          "Search skips messages hidden for the persona (حذف لدي).",
          "An uploaded file whose name arrives URL-encoded ('My%20Document.pdf', as the iOS picker can send it) is stored and returned decoded ('My Document.pdf'); a name that is not valid encoding is kept as sent.",
        ],
        ar: [
          "الرفع وتجديد الرابط والبحث داخل المحادثة تعيد 403 لهوية خارج المحادثة.",
          "الأنواع: jpeg/png/webp/heic (يُحوّل HEIC إلى JPEG، 10 ميجابايت)، و pdf/doc/docx/xls/xlsx (20 ميجابايت)، وفيديو mp4/mov (100 ميجابايت مع صورة مصغرة `thumbnails` ومدة `durations` اختياريتين)، وصوت m4a/aac/mp3 (10 ميجابايت ويُرسل وحده)؛ وغيرها 400. ويسمح nginx بطلبات حتى 110 ميجابايت على خادم الـ API.",
          "يجب أن تكون attachmentIds للمرسل نفسه وفي المحادثة نفسها ولم تُرسل بعد؛ وإلا 400 ولا تُنشأ رسالة.",
          "الاستجابات لا تتضمن مفتاح التخزين أبداً، وسياسة حاوية S3 لا تسمح بالقراءة العامة لـ chat/*.",
          "البحث يتجاهل الرسائل المخفية لدى الهوية (حذف لدي).",
          "الملف المرفوع الذي يصل اسمه مرمَّزاً ('My%20Document.pdf' كما قد يرسله منتقي iOS) يُخزَّن ويُعاد مفكوك الترميز ('My Document.pdf')؛ والاسم الذي ليس ترميزاً صالحاً يبقى كما أُرسل.",
        ],
      },
      testScenarios: {
        en: [
          "curl the upload with another account's token — 403; with no token — 401.",
          "Send with an attachment id from another chat or one already sent — 400.",
          "Open https://<bucket>.s3.<region>.amazonaws.com/chat/... directly — AccessDenied; the signed link works and stops after 15 minutes.",
        ],
        ar: [
          "نفّذ curl للرفع برمز حساب آخر — 403، وبدون رمز — 401.",
          "أرسل بمعرف مرفق من محادثة أخرى أو أُرسل مسبقاً — 400.",
          "افتح https://<bucket>.s3.<region>.amazonaws.com/chat/... مباشرة — AccessDenied؛ والرابط الموقّع يعمل ويتوقف بعد 15 دقيقة.",
        ],
      },
      updatedIn: "fix/chat-file-name-decoded",
    },
    {
      id: "api-chat-proposals",
      title: {
        en: "Chat proposals, locations and shared ads are validated server-side",
        ar: "التحقق من عروض المحادثة والمواقع والإعلانات المشاركة في الخادم",
      },
      priority: "P1",
      story: {
        en: "send_message accepts LOCATION (latitude, longitude, locationLabel), PROPERTY with any live propertyId, and APPOINTMENT / OFFER with a proposal (scheduledAt, or amount + period, note, counterOfId). The socket path isn't covered by the validation pipe, so ChatProposalsService.parse and the message service check everything. POST /chat/proposals/:id/respond { action: accept | decline | cancel } answers a proposal and emits message_updated to the room. A cron every 10 minutes pushes a reminder within the hour before each accepted appointment, once (remindedAt).",
        ar: "يقبل send_message الموقع LOCATION (latitude و longitude و locationLabel)، والإعلان PROPERTY بأي propertyId نشط، والموعد والعرض APPOINTMENT / OFFER مع proposal (scheduledAt، أو amount و period، و note و counterOfId). مسار الـ socket لا يمر بالتحقق العام، لذا يتحقق ChatProposalsService.parse وخدمة الرسائل من كل شيء. و POST /chat/proposals/:id/respond { action: accept | decline | cancel } يرد على العرض ويرسل message_updated للغرفة. ومهمة مجدولة كل 10 دقائق ترسل تذكيراً خلال الساعة التي تسبق كل موعد مقبول، مرة واحدة (remindedAt).",
      },
      acceptanceCriteria: {
        en: [
          "Appointments: at least 5 minutes ahead, at most 90 days; offers: amount > 0; otherwise 400.",
          "accept / decline only by the other participant, cancel only by the sender (403); only PENDING (400); a past appointment can't be accepted (400); outsiders get 404.",
          "Two simultaneous answers: one wins, the other gets 400.",
          "A counter must answer a PENDING proposal of the same kind, in the same conversation, from the other side.",
          "Sharing an ad that doesn't exist or isn't ACTIVE is refused (the chat's own ad is always allowed).",
        ],
        ar: [
          "المواعيد: بعد 5 دقائق على الأقل وخلال 90 يوماً كحد أقصى، والعروض: مبلغ أكبر من صفر، وإلا 400.",
          "القبول والرفض للطرف الآخر فقط والإلغاء للمرسل فقط (403)، ولحالة PENDING فقط (400)، ولا يُقبل موعد فات وقته (400)، ومن هو خارج المحادثة يحصل على 404.",
          "ردان في اللحظة نفسها: ينجح واحد ويحصل الآخر على 400.",
          "العرض المقابل يجب أن يرد على عرض PENDING من النوع نفسه وفي المحادثة نفسها ومن الطرف الآخر.",
          "مشاركة إعلان غير موجود أو غير ACTIVE مرفوضة (إعلان المحادثة نفسه مسموح دائماً).",
        ],
      },
      testScenarios: {
        en: [
          "POST /chat/proposals/<id>/respond as the sender with accept — 403; as the other side twice — second 400.",
          "Send an APPOINTMENT with scheduledAt in the past over the socket — message_error, nothing saved.",
          "Set an accepted appointment 30 minutes ahead and wait for the cron — one push per device, remindedAt set.",
        ],
        ar: [
          "نفّذ POST /chat/proposals/<id>/respond كمرسل بـ accept — 403، وكطرف آخر مرتين — الثانية 400.",
          "أرسل APPOINTMENT بموعد في الماضي عبر الـ socket — message_error ولا يُحفظ شيء.",
          "اضبط موعداً مقبولاً بعد 30 دقيقة وانتظر المهمة المجدولة — إشعار واحد لكل جهاز ويُضبط remindedAt.",
        ],
      },
      updatedIn: "feat/chat-share-location-proposals",
    },
    {
      id: "api-request-offers",
      title: {
        en: "Requests: companies answer with offers; the requester accepts, rejects or deletes",
        ar: "الطلبات: الشركات تردّ بعروض، وصاحب الطلب يقبل أو يرفض أو يحذف",
      },
      priority: "P1",
      story: {
        en: "A company answers a request it can see with POST /company-requests/:id/offers {message, notes?, price?} (one offer per company; answering again updates it; a pending request becomes responded; a request sent to another company is 404, a closed one 409). GET /company-requests/me?scope=mine and GET /company-requests/:id return `offers` (company, price, status, reply {message, notes}) and `offersCount`: the requester sees every company's offer, a company only its own. The requester decides with PATCH /company-requests/:id/accept-offer or /reject-offer (body `offerId`, required only when several offers are waiting): accepting makes the request accepted, carried out by that company, and rejects the other offers; rejecting rejects that offer, and the request once none is waiting. The requester can also DELETE /company-requests/:id and DELETE /company-requests/me. All requester routes are 404 for anyone else.",
        ar: "ترد الشركة على طلب تراه عبر POST /company-requests/:id/offers {message, notes?, price?} (عرض واحد لكل شركة؛ والرد مجدداً يحدّثه؛ والطلب قيد الانتظار يصبح تم الرد؛ والطلب الموجه لشركة أخرى 404 والمغلق 409). ويعيد GET /company-requests/me?scope=mine وGET /company-requests/:id الحقلين `offers` (الشركة والسعر والحالة والرد {message, notes}) و`offersCount`: صاحب الطلب يرى عروض كل الشركات، والشركة ترى عرضها فقط. ويقرر صاحب الطلب عبر PATCH /company-requests/:id/accept-offer أو /reject-offer (الحقل `offerId` مطلوب فقط عند وجود عدة عروض منتظرة): القبول يجعل الطلب مقبولاً بتنفيذ تلك الشركة ويرفض بقية العروض؛ والرفض يرفض ذلك العرض، ثم الطلب عندما لا يبقى عرض منتظر. ويستطيع صاحب الطلب أيضاً DELETE /company-requests/:id وDELETE /company-requests/me. وكل مسارات صاحب الطلب ترجع 404 لغيره.",
      },
      acceptanceCriteria: {
        en: [
          "A company's POST creates its offer and moves a pending request to responded; a second POST updates the same offer.",
          "The requester's request shows every offer; each company only sees its own.",
          "accept-offer with two offers waiting and no offerId is 400; with offerId it accepts that company and rejects the other offer.",
          "reject-offer keeps the request responded while another offer is waiting, and rejects it when none is.",
          "Delete / accept / reject by anyone but the requester is 404; accept or reject on a request that is not responded is 409.",
        ],
        ar: [
          "POST من الشركة ينشئ عرضها ويحوّل الطلب قيد الانتظار إلى تم الرد؛ وPOST ثانٍ يحدّث العرض نفسه.",
          "طلب صاحبه يعرض كل العروض؛ وكل شركة ترى عرضها فقط.",
          "accept-offer مع عرضين منتظرين وبدون offerId يعطي 400؛ ومع offerId يقبل تلك الشركة ويرفض العرض الآخر.",
          "reject-offer يُبقي الطلب تم الرد ما دام عرض آخر منتظراً، ويرفضه عندما لا يبقى أي عرض.",
          "الحذف/القبول/الرفض من غير صاحب الطلب 404؛ والقبول أو الرفض على طلب لم يتم الرد عليه 409.",
        ],
      },
      testScenarios: {
        en: [
          "As company A POST an offer to a public request, then as company B; as the requester GET it — two offers; as A GET it — only A's.",
          "As the requester accept-offer without offerId — 400; with B's offerId — request accepted by B, A's offer rejected.",
          "As another account DELETE the request — 404.",
        ],
        ar: [
          "كشركة A أرسل عرضاً إلى طلب عام ثم كشركة B؛ كصاحب الطلب اجلبه — عرضان؛ وكـ A — عرض A فقط.",
          "كصاحب الطلب accept-offer بدون offerId — 400؛ ومع offerId للشركة B — الطلب مقبول من B ويُرفض عرض A.",
          "من حساب آخر DELETE للطلب — 404.",
        ],
      },
      updatedIn: "feat/activity-offers-status-tabs",
    },
    {
      id: "api-office-details-live-listings",
      title: {
        en: "GET /users/office/:id: live ads only, with governorate and deal type",
        ar: "GET /users/office/:id: الإعلانات المنشورة فقط، مع المحافظة ونوع الإعلان",
      },
      priority: "P1",
      story: {
        en: "GET /users/office/:id used to return the office's first 20 ads of any status, drafts and expired ones included, and counted them in listingsCount. It now returns only live ads (status ACTIVE, not hidden), newest first (publishedAt, then createdAt), up to 200, and listingsCount counts those. Each item of `properties` also carries `listingType` (SALE, RENT or EXCHANGE; the older `type` is the category group), `governorateId`, `requestYear` and `requiredYear`. No migration.",
        ar: "كان GET /users/office/:id يعيد أول 20 إعلاناً للمكتب بأي حالة، ومنها المسودات والمنتهية، ويحسبها في listingsCount. الآن يعيد الإعلانات المنشورة فقط (الحالة ACTIVE وغير مخفية)، الأحدث أولاً (publishedAt ثم createdAt)، حتى 200، وlistingsCount يحسبها. وكل عنصر في `properties` يحمل أيضاً `listingType` (SALE أو RENT أو EXCHANGE؛ و`type` الأقدم هو مجموعة الفئة) و`governorateId` و`requestYear` و`requiredYear`. بلا ترحيل.",
      },
      acceptanceCriteria: {
        en: ["A draft, an expired and a hidden ad of the office are not in `properties` and not in listingsCount.", "Each item has listingType, governorateId and, for exchange ads, requestYear and requiredYear.", "Items are newest first."],
        ar: ["المسودة والإعلان المنتهي والمخفي لا تظهر في `properties` ولا في listingsCount.", "كل عنصر فيه listingType وgovernorateId، وفي البدل requestYear وrequiredYear.", "العناصر من الأحدث."],
      },
      testScenarios: {
        en: ["GET /users/office/<id> for an office with a draft and two live ads: properties has 2, listingsCount 2.", "Run users-directory.service.spec.ts (findOfficeDetails listings)."],
        ar: ["اطلب /users/office/<id> لمكتب له مسودة وإعلانان منشوران: properties فيها 2 وlistingsCount هو 2.", "شغّل users-directory.service.spec.ts (findOfficeDetails listings)."],
      },
      updatedIn: "feat/office-profile-figma",
    },
    {
      id: "api-property-category-fields",
      title: {
        en: "Properties: the fields follow the category (requirements document)",
        ar: "العقارات: الحقول تتبع الفئة (وثيقة المتطلبات)",
      },
      priority: "P1",
      story: {
        en: "POST /properties and PATCH /properties/:id accept, besides the existing fields (`whatsappNumber`, `allocationStatus`, optional `beds` / `baths`), the per-category fields of the client's requirements document: `floorNumber` (int ≥ 0), `apartmentsCount`, `rentalStatus` (text), `landUse` (RESIDENTIAL | INVESTMENT | COMMERCIAL | CRAFT), `unitsCount`, `monthlyIncome`, `isCultivated`, `isBuilt`, and `isOwner` (boolean). The category decides what is stored, whatever the client sends, on create, draft and edit: بيت: عمر العقار، الغرف، الحمامات، عدد الأدوار. شقة: عمر العقار، الغرف، الحمامات، رقم الدور (0 shows as الأرضي) instead of a floors count. عمارة: عمر العقار، عدد الأدوار، عدد الشقق، حالة التأجير (مؤجرة بالكامل / مؤجرة جزئياً / غير مؤجرة) and مدخول العقار; no rooms or baths. أرض: نوع التخصيص (سكني / استثماري / تجاري / حرفي) and حالة التخصيص. تجاري and استثماري: عمر العقار، عدد الوحدات أو المحلات، الدخل الشهري; no rooms or baths. شاليه: عمر العقار، الغرف، الحمامات. مزرعة: مزروعة and مبنية (yes / no). Every other field of the category is stored as null. `allocationStatus` is kept on land and on every exchange ad; `propertyIncome` on a sale ad and on a building. The categories no longer offered for new ads (OFFICE, VILLA, RESIDENTIAL, INDUSTRIAL, COASTAL, PRIVATE) keep rooms, baths and age. GET /properties/:id returns all of these. Migration 20261015090000_category_fields adds the columns and the LandUse enum (all nullable).",
        ar: "يقبل POST /properties وPATCH /properties/:id، إلى جانب الحقول الحالية (`whatsappNumber` و`allocationStatus` و`beds` / `baths` الاختياريين)، حقول كل فئة من وثيقة متطلبات العميل: `floorNumber` (عدد صحيح ≥ 0) و`apartmentsCount` و`rentalStatus` (نص) و`landUse` (RESIDENTIAL | INVESTMENT | COMMERCIAL | CRAFT) و`unitsCount` و`monthlyIncome` و`isCultivated` و`isBuilt` و`isOwner` (قيمة منطقية). الفئة تحدد ما يُخزَّن مهما أرسل العميل، عند الإنشاء والمسودة والتعديل: بيت: عمر العقار، الغرف، الحمامات، عدد الأدوار. شقة: عمر العقار، الغرف، الحمامات، رقم الدور (0 يظهر «الأرضي») بدل عدد الأدوار. عمارة: عمر العقار، عدد الأدوار، عدد الشقق، حالة التأجير (مؤجرة بالكامل / مؤجرة جزئياً / غير مؤجرة) ومدخول العقار؛ بلا غرف أو حمامات. أرض: نوع التخصيص (سكني / استثماري / تجاري / حرفي) وحالة التخصيص. تجاري واستثماري: عمر العقار، عدد الوحدات أو المحلات، الدخل الشهري؛ بلا غرف أو حمامات. شاليه: عمر العقار، الغرف، الحمامات. مزرعة: مزروعة ومبنية (نعم / لا). وكل حقل آخر يُخزَّن null. و`allocationStatus` يبقى في الأرض وفي كل إعلان بدل؛ و`propertyIncome` في إعلان البيع وفي العمارة. والفئات التي لم تعد متاحة للإعلانات الجديدة (OFFICE وVILLA وRESIDENTIAL وINDUSTRIAL وCOASTAL وPRIVATE) تحتفظ بالغرف والحمامات والعمر. ويعيد GET /properties/:id كل ذلك. والترحيل 20261015090000_category_fields يضيف الأعمدة والنوع LandUse (كلها تقبل null).",
      },
      acceptanceCriteria: {
        en: ["A LAND sale with beds, floors, propertyAge and unitsCount in the body stores them as null and keeps landUse and allocationStatus.", "An APARTMENT keeps floorNumber and stores floors as null; a HOUSE keeps floors and stores floorNumber as null.", "A BUILDING rent ad keeps apartmentsCount, rentalStatus and propertyIncome; a HOUSE rent ad stores propertyIncome as null.", "landUse other than the four values is 400; a negative floorNumber is 400.", "Changing an ad's category in PATCH nulls the old category's fields.", "Requests from app versions that don't send the new fields keep working."],
        ar: ["إعلان بيع LAND مع beds وfloors وpropertyAge وunitsCount في الطلب يخزّنها null ويحتفظ بـ landUse وallocationStatus.", "APARTMENT تحتفظ بـ floorNumber وتخزّن floors بقيمة null؛ وHOUSE تحتفظ بـ floors وتخزّن floorNumber بقيمة null.", "إعلان إيجار BUILDING يحتفظ بـ apartmentsCount وrentalStatus وpropertyIncome؛ وإعلان إيجار HOUSE يخزّن propertyIncome بقيمة null.", "landUse خارج القيم الأربع 400؛ وfloorNumber السالب 400.", "تغيير فئة الإعلان في PATCH يجعل حقول الفئة القديمة null.", "طلبات إصدارات التطبيق التي لا ترسل الحقول الجديدة تعمل كما هي."],
      },
      testScenarios: {
        en: ["POST a LAND draft with beds: 3 and landUse: COMMERCIAL, then GET it: beds is null, landUse COMMERCIAL.", "POST a FARM draft with isCultivated: true, then PATCH it to HOUSE: isCultivated becomes null.", "Run property-category-fields.spec.ts."],
        ar: ["أنشئ مسودة LAND مع beds: 3 وlandUse: COMMERCIAL ثم اجلبها: beds بقيمة null وlandUse هو COMMERCIAL.", "أنشئ مسودة FARM مع isCultivated: true ثم عدّلها إلى HOUSE: يصبح isCultivated بقيمة null.", "شغّل property-category-fields.spec.ts."],
      },
      updatedIn: "feat/add-ad-category-fields",
    },
    {
      id: "api-property-clear-price",
      title: {
        en: "Properties: a clear price (Ministry of Commerce, December 2024)",
        ar: "العقارات: سعر واضح (قرار وزارة التجارة، ديسمبر 2024)",
      },
      priority: "P0",
      story: {
        en: "An ad whose description qualifies its price with «حد», «سوم» or «مراجعة» (with or without the article or a preposition, and only within a few words of «سعر», a currency, «ألف» or a number, so «الحد الشمالي» of a plot is allowed) is refused with 400 `code: PRICE_NOT_CLEAR` and the rule as the message. A company's or office's sale or rent ad without a price above 0 is refused with 400 `code: PRICE_REQUIRED`; an individual's may still hide its price, and exchange ads need none. The check runs when an ad goes live: publishing a new ad, publishing a draft, editing a live ad and renewing one; saving a draft is not checked. `isOwner` is stored as sent; requiring it from individuals is the clients' job.",
        ar: "الإعلان الذي يقيّد سعره في وصفه بكلمة «حد» أو «سوم» أو «مراجعة» (مع أداة التعريف أو حرف الجر أو دونهما، وفقط ضمن كلمات قليلة من «سعر» أو العملة أو «ألف» أو رقم، فيُسمح بـ«الحد الشمالي» للقسيمة) يُرفض بـ 400 و`code: PRICE_NOT_CLEAR` ونص القاعدة رسالةً. وإعلان البيع أو الإيجار من شركة أو مكتب بلا سعر أكبر من 0 يُرفض بـ 400 و`code: PRICE_REQUIRED`؛ أما الفرد فما زال يستطيع إخفاء السعر، والبدل لا يحتاج سعراً. يجري الفحص عند ظهور الإعلان: نشر إعلان جديد، ونشر مسودة، وتعديل إعلان منشور، وتجديده؛ وحفظ المسودة لا يُفحص. و`isOwner` يُخزَّن كما أُرسل، وإلزام الفرد به مسؤولية التطبيق والموقع.",
      },
      acceptanceCriteria: {
        en: ["«السعر حد 120 ألف», «السعر على السوم», «السعر مراجعه» in the description: 400 PRICE_NOT_CLEAR.", "«الحد الشمالي للقسيمة شارع رئيسي» and «بعد مراجعة البلدية» are accepted.", "An office SALE or RENT ad without price: 400 PRICE_REQUIRED; with price 450: published. An individual without price: published.", "A draft with «السوم» saves; publishing it is 400."],
        ar: ["«السعر حد 120 ألف» و«السعر على السوم» و«السعر مراجعه» في الوصف: 400 PRICE_NOT_CLEAR.", "«الحد الشمالي للقسيمة شارع رئيسي» و«بعد مراجعة البلدية» مقبولان.", "إعلان بيع أو إيجار من مكتب بلا سعر: 400 PRICE_REQUIRED؛ وبسعر 450: يُنشر. والفرد بلا سعر: يُنشر.", "مسودة فيها «السوم» تُحفظ، ونشرها 400."],
      },
      testScenarios: {
        en: ["As an office, POST /properties a RENT ad with «السعر مراجعة»: 400 PRICE_NOT_CLEAR.", "Run the «clear price» cases in properties-mutations.service.spec.ts."],
        ar: ["كمكتب أرسل POST /properties لإعلان إيجار فيه «السعر مراجعة»: 400 PRICE_NOT_CLEAR.", "شغّل حالات «clear price» في properties-mutations.service.spec.ts."],
      },
      updatedIn: "feat/add-ad-category-fields",
    },
    {
      id: "api-company-subscriptions",
      title: {
        en: "Company subscriptions: plans, status, checkout, trial and gated actions",
        ar: "اشتراكات الشركات: الباقات والحالة والدفع والفترة التجريبية والإجراءات المقيّدة",
      },
      priority: "P1",
      story: {
        en: "GET /company-plans lists the active plans (name, durationMonths, price, features, badge); public. GET /company-subscriptions/me returns the active company persona's `{status: TRIAL|ACTIVE|EXPIRED|NONE, currentPlanId, plan, endsAt, daysLeft}`, where `plan` is the plan last paid for (running or expired, null if only the trial ran); GET /company-subscriptions/history lists its paid periods newest first as `{id, displayId, planName, startsAt, endsAt, status: ACTIVE|EXPIRED}` (both 403 for other personas). POST /payments/subscription-charge `{companyPlanId, appRedirectUrl}` creates a Tap charge priced from the plan row and returns `{checkoutUrl, invoiceId, status}`; company personas only. When Tap confirms the charge (redirect or webhook, whichever arrives first) a paid period is added, starting where the company's cover currently ends. A company gets a 30-day trial once, when an admin approves it. Without a running period these return 403 with `code: SUBSCRIPTION_REQUIRED`: POST /users/profile/services, /users/profile/projects, /users/profile/invoices, POST /company-requests/:id/offers and marking a request responded. POST /company-requests aimed at an unsubscribed company is 400, and GET /users/companies/:id returns `acceptsRequests`. The dashboard's `billing` gains `subscriptionStatus` and `trialDaysLeft`. A notification is created 7 days and 1 day before a company's cover ends.",
        ar: "يعيد GET /company-plans الباقات النشطة (الاسم، durationMonths، السعر، المزايا، الشارة) وهو عام. ويعيد GET /company-subscriptions/me لحساب الشركة النشط `{status: TRIAL|ACTIVE|EXPIRED|NONE, currentPlanId, plan, endsAt, daysLeft}` حيث `plan` هي آخر باقة مدفوعة (سارية أو منتهية، وnull إن لم تكن سوى الفترة التجريبية)؛ ويعيد GET /company-subscriptions/history الفترات المدفوعة من الأحدث بصيغة `{id, displayId, planName, startsAt, endsAt, status: ACTIVE|EXPIRED}` (كلاهما 403 لغير الشركات). وينشئ POST /payments/subscription-charge `{companyPlanId, appRedirectUrl}` عملية دفع Tap بسعر الباقة من قاعدة البيانات ويعيد `{checkoutUrl, invoiceId, status}`؛ لحسابات الشركات فقط. وعند تأكيد Tap للعملية (إعادة التوجيه أو الويب هوك، أيهما يصل أولاً) تُضاف فترة مدفوعة تبدأ من نهاية التغطية الحالية للشركة. وتحصل الشركة على فترة تجريبية 30 يوماً مرة واحدة عند اعتمادها من الإدارة. وبدون فترة سارية تعيد هذه المسارات 403 مع `code: SUBSCRIPTION_REQUIRED`: POST /users/profile/services و/users/profile/projects و/users/profile/invoices وPOST /company-requests/:id/offers وتعليم الطلب بأنه تم الرد. وPOST /company-requests الموجّه لشركة غير مشتركة يعيد 400، وGET /users/companies/:id يعيد `acceptsRequests`. ويضاف إلى `billing` في لوحة الشركة `subscriptionStatus` و`trialDaysLeft`. ويُنشأ إشعار قبل انتهاء تغطية الشركة بـ7 أيام وبيوم واحد.",
      },
      acceptanceCriteria: {
        en: [
          "GET /company-plans returns the three seeded plans in order without a token.",
          "subscription-charge ignores any client price: the Tap amount equals the plan's price; a non-company persona is 403; an unknown plan is 404.",
          "Redirect and webhook for the same charge add exactly one period.",
          "A second purchase starts at the previous endsAt, not today.",
          "An expired company gets 403 SUBSCRIPTION_REQUIRED on each gated action; an office or individual is never gated.",
          "Approving a company twice does not grant a second trial.",
          "An abandoned subscription checkout never shows as an overdue invoice on the dashboard.",
        ],
        ar: [
          "GET /company-plans يعيد الباقات الثلاث بالترتيب بدون توكن.",
          "subscription-charge يتجاهل أي سعر من العميل: مبلغ Tap يساوي سعر الباقة؛ وغير الشركة 403؛ والباقة غير المعروفة 404.",
          "إعادة التوجيه والويب هوك للعملية نفسها يضيفان فترة واحدة فقط.",
          "الشراء الثاني يبدأ من endsAt السابق لا من اليوم.",
          "الشركة منتهية الاشتراك تحصل على 403 SUBSCRIPTION_REQUIRED في كل إجراء مقيّد؛ والمكتب والفرد لا يُقيَّدان أبداً.",
          "اعتماد الشركة مرتين لا يمنح فترة تجريبية ثانية.",
          "عملية اشتراك لم تكتمل لا تظهر كفاتورة متأخرة في لوحة الشركة.",
        ],
      },
      testScenarios: {
        en: [
          "As a company on trial GET /company-subscriptions/me: TRIAL with daysLeft; POST a service: 201.",
          "Set the company's periods to the past: /me is EXPIRED and POST /users/profile/services is 403 SUBSCRIPTION_REQUIRED.",
          "Pay a 3-month plan in Tap test mode, then replay the webhook: one PAID period; /me is ACTIVE with that plan.",
          "Send a private request to the expired company: 400.",
        ],
        ar: [
          "كشركة في الفترة التجريبية اجلب /company-subscriptions/me: TRIAL مع daysLeft؛ وأضف خدمة: 201.",
          "اجعل فترات الشركة في الماضي: /me يعيد EXPIRED وإضافة خدمة تعيد 403 SUBSCRIPTION_REQUIRED.",
          "ادفع باقة 3 شهور في وضع اختبار Tap ثم أعد إرسال الويب هوك: فترة PAID واحدة؛ و/me يعيد ACTIVE بتلك الباقة.",
          "أرسل طلباً خاصاً للشركة المنتهية: 400.",
        ],
      },
      updatedIn: "feat/company-subscriptions",
    },
    {
      id: "api-properties-search-filters",
      title: {
        en: "Search filters: properties by governorate, area, category and price; companies and offices by location",
        ar: "فلاتر البحث: العقارات بالمحافظة والمنطقة والفئة والسعر؛ والشركات والمكاتب بالموقع",
      },
      priority: "P1",
      story: {
        en: "GET /properties accepts five more optional query parameters, combined with AND alongside `type`: `governorateId`, `areaId`, `category` (a PropertyCategory value), `minPrice` and `maxPrice`. The first three each take one value or several separated by commas (`governorateId=capital,hawally`), matching any of them. An ad with no price shown never matches a price range. `requestYear` and `requiredYear` (whole years, 1900 to 2100) match exchange ads' سنة الطلب and السنة المطلوبة exactly. Each item of the list also carries `listingType` (SALE, RENT or EXCHANGE; the older `type` field is a category group) and its `requestYear` and `requiredYear` (null unless set). `meta.total` counts the filtered set. GET /map/discover takes the same narrowing for property pins: `category` (one or several), `minPrice`, `maxPrice`, `requestYear` and `requiredYear`, alongside its bounds, `type`, `governorateIds` and `areaIds`; company pins ignore them. GET /users/companies gains `specialty` (one or several التخصص names, exact match) and `location` (one or several governorate or area names, matched as text inside the company's address or service areas); GET /users/offices gains `location` (matched inside the office's address). A company that lists its service area only as all of Kuwait is not matched by a specific governorate. Requests without them behave as before.",
        ar: "يقبل GET /properties خمسة معاملات اختيارية إضافية تُجمع بـ AND مع `type`: `governorateId` و`areaId` و`category` (قيمة من PropertyCategory) و`minPrice` و`maxPrice`. والثلاثة الأولى تقبل قيمة واحدة أو عدة قيم مفصولة بفواصل (`governorateId=capital,hawally`) وتطابق أياً منها. الإعلان بلا سعر معلن لا يطابق أي نطاق سعري. و`requestYear` و`requiredYear` (سنة صحيحة بين 1900 و2100) يطابقان سنة الطلب والسنة المطلوبة في إعلانات البدل مطابقة تامة. وكل عنصر في القائمة يحمل أيضاً `listingType` (SALE أو RENT أو EXCHANGE؛ والحقل الأقدم `type` هو مجموعة الفئة) و`requestYear` و`requiredYear` (null إن لم تُحدَّدا). و`meta.total` يحصي النتائج بعد التصفية. ويقبل GET /map/discover التضييق نفسه لدبابيس العقارات: `category` (واحدة أو أكثر) و`minPrice` و`maxPrice` و`requestYear` و`requiredYear`، بجانب الحدود و`type` و`governorateIds` و`areaIds`؛ ودبابيس الشركات تتجاهلها. ويضاف إلى GET /users/companies المعاملان `specialty` (اسم تخصص أو أكثر، مطابقة تامة) و`location` (اسم محافظة أو منطقة أو أكثر، يُطابق كنص ضمن عنوان الشركة أو مناطق خدمتها)؛ وإلى GET /users/offices المعامل `location` (يُطابق ضمن عنوان المكتب). والشركة التي تذكر منطقة خدمتها كجميع مناطق الكويت فقط لا تطابق محافظة محددة. والطلبات بدونها تعمل كما كانت.",
      },
      acceptanceCriteria: {
        en: [
          "?type=SALE&category=APARTMENT&maxPrice=100000 returns only sale apartments priced up to 100,000, and meta.total matches.",
          "?governorateId=capital&areaId=<id> returns only ads in that area.",
          "?governorateId=capital,hawally returns ads from both, and its total is the sum of the two single-governorate totals; ?category=APARTMENT,HOUSE likewise.",
          "GET /users/companies?location=<name> and ?specialty=<name> return only matching companies, combined with AND with each other and with category and search; GET /users/offices?location=<name> likewise.",
          "An unknown category is 400; a non-numeric or negative price is 400.",
          "?type=EXCHANGE&requestYear=2020 returns only exchange ads whose request year is 2020; a year that is not a whole number between 1900 and 2100 is 400.",
          "Every item has listingType; an exchange ad with years returns them, other ads return null.",
          "GET /map/discover?<bounds>&type=sell&category=APARTMENT&maxPrice=100000 returns only pins for sale flats up to 100,000; an unknown category is 400; without these parameters the pins are as before.",
          "minPrice alone and maxPrice alone each work.",
        ],
        ar: [
          "?type=SALE&category=APARTMENT&maxPrice=100000 يعيد شقق البيع حتى 100,000 فقط، وmeta.total مطابق.",
          "?governorateId=capital&areaId=<id> يعيد إعلانات تلك المنطقة فقط.",
          "?governorateId=capital,hawally يعيد إعلانات المحافظتين ومجموعه يساوي مجموع كل محافظة منفردة؛ وكذلك ?category=APARTMENT,HOUSE.",
          "GET /users/companies?location=<اسم> و?specialty=<اسم> يعيدان الشركات المطابقة فقط، مجموعين بـ AND مع بعضهما ومع category وsearch؛ وكذلك GET /users/offices?location=<اسم>.",
          "الفئة غير المعروفة 400؛ والسعر غير الرقمي أو السالب 400.",
          "?type=EXCHANGE&requestYear=2020 يعيد إعلانات البدل التي سنة طلبها 2020 فقط؛ والسنة التي ليست عدداً صحيحاً بين 1900 و2100 تعيد 400.",
          "كل عنصر فيه listingType؛ وإعلان البدل الذي له سنتان يعيدهما، وبقية الإعلانات تعيد null.",
          "GET /map/discover?<الحدود>&type=sell&category=APARTMENT&maxPrice=100000 يعيد دبابيس شقق البيع حتى 100,000 فقط؛ والفئة غير المعروفة 400؛ ودون هذه المعاملات تبقى الدبابيس كما كانت.",
          "minPrice وحده وmaxPrice وحده يعملان.",
        ],
      },
      testScenarios: {
        en: [
          "GET /properties?type=SALE&category=APARTMENT&maxPrice=100000 and check every item.",
          "GET /properties?category=NOPE: 400.",
          "GET /properties?governorateId=capital, then hawally, then capital,hawally: the third total is the sum.",
          "GET /users/offices?location=العاصمة and ?location=حولي against known offices.",
        ],
        ar: [
          "اطلب /properties?type=SALE&category=APARTMENT&maxPrice=100000 وتحقق من كل عنصر.",
          "اطلب /properties?category=NOPE: الرد 400.",
          "اطلب /properties?governorateId=capital ثم hawally ثم capital,hawally: المجموع الثالث يساوي مجموعهما.",
          "اطلب /users/offices?location=العاصمة و?location=حولي مقابل مكاتب معروفة.",
        ],
      },
      updatedIn: "feat/landing-home-figma",
    },
    {
      id: "api-public-request-claimed",
      title: {
        en: "A public request accepted by one company is closed to every other company",
        ar: "الطلب العام الذي قبلته شركة يُغلق أمام كل الشركات الأخرى",
      },
      priority: "P0",
      story: {
        en: "A public request (طلب عام) works as a claim. Once a company accepts it, other companies no longer see it in any list (الطلبات العامة, الكل, المحفوظة), and opening it by id (a notification, a saved link, a list loaded before) returns «الطلب غير موجود». So they get no «اصدار فاتورة» or «انهاء الطلب». The same applies to accepting, replying to, saving and ending it. The company that accepted it, and the client who posted it, still open it as before. Issuing an invoice and ending the request were already refused to any company but the one that accepted it.",
        ar: "الطلب العام يعمل كحجز: عندما تقبله شركة لا تراه الشركات الأخرى في أي قائمة (الطلبات العامة، الكل، المحفوظة)، وفتحه برابط مباشر (إشعار، رابط محفوظ، قائمة محمّلة سابقاً) يعيد «الطلب غير موجود»، فلا يظهر لها «اصدار فاتورة» ولا «انهاء الطلب». وينطبق ذلك على القبول والرد والحفظ والإنهاء. أما الشركة التي قبلته والعميل الذي نشره فيفتحانه كما كان. وكان إصدار الفاتورة وإنهاء الطلب مرفوضين أصلاً لغير الشركة التي قبلته.",
      },
      acceptanceCriteria: {
        en: [
          "After company A accepts a public request, company B's lists don't show it.",
          "Company B opening it by id gets «الطلب غير موجود»: no details, no «اصدار فاتورة» or «انهاء الطلب».",
          "Company B can't accept, reply to, save or end it (not found).",
          "Company A and the client still open it; A can issue its invoice and end it.",
        ],
        ar: [
          "بعد أن تقبل الشركة أ طلباً عاماً لا يظهر في قوائم الشركة ب.",
          "فتح الشركة ب له برابط مباشر يعيد «الطلب غير موجود»: لا تفاصيل، ولا «اصدار فاتورة» ولا «انهاء الطلب».",
          "لا تستطيع الشركة ب قبوله أو الرد عليه أو حفظه أو إنهاءه (غير موجود).",
          "الشركة أ والعميل يفتحانه كما كان، وتستطيع أ إصدار فاتورته وإنهاءه.",
        ],
      },
      testScenarios: {
        en: [
          "Two company accounts of the same specialty and a client: the client posts a public request; both companies see it. Company A accepts it.",
          "Company B: pull to refresh الطلبات العامة and الكل; it's gone. Open it from its notification: «الطلب غير موجود».",
          "Company A: open it, issue an invoice, end the request.",
        ],
        ar: [
          "حسابا شركة بالتخصص نفسه وعميل: ينشر العميل طلباً عاماً فتراه الشركتان. تقبله الشركة أ.",
          "الشركة ب: حدّث الطلبات العامة والكل؛ اختفى. افتحه من إشعاره: «الطلب غير موجود».",
          "الشركة أ: افتحه وأصدر فاتورة وأنهِ الطلب.",
        ],
      },
      updatedIn: "fix/claimed-public-request",
    },
    {
      id: "api-individual-providers",
      title: {
        en: "Individual service providers, step 1: the profile, the civil ID check and sending it (/providers)",
        ar: "مزودو الخدمة الأفراد، الخطوة 1: الملف وتحقق البطاقة المدنية والإرسال (/providers)",
      },
      priority: "P1",
      story: {
        en: "Behind the individual-providers flag: every /providers route answers 404 while it is off for the caller. GET /providers/trades lists the trades and their services (ids stored, Arabic labels shown). POST /providers/me adds a «مزود خدمة فردي» profile (new identity type PROVIDER) to the caller's account: name, main trade, up to 2 extra trades, services of those trades only, service areas (the six governorates or «جميع المحافظات»), experience, bio, working hours, «استقبال طلبات»; the terms must be accepted. It starts as DRAFT and isn't listed. One per account. With that profile active: PATCH /providers/me edits it (name and date of birth are locked once sent); POST /providers/me/avatar and /providers/me/portfolio (10 photos at most) upload public photos; POST /providers/me/identity-check takes the civil ID's front, back and a selfie, kept in private storage (never a public link, never sent back), with the 12-digit civil ID number (Arabic digits accepted), its expiry and the residency/work declaration. A civil ID already held by another provider is refused. POST /providers/me/submit sends the application (PENDING) once there are services, areas and a check. Admin review comes in step 3. The account's personas (login, identity switch, GET /users/me, GET /identities) carry providerData { name, avatarUrl, status } for a PROVIDER persona, for the app's persona switcher and its home.",
        ar: "خلف مفتاح individual-providers: كل مسارات /providers تعيد 404 ما دام مغلقاً للمستخدم. GET /providers/trades يعرض التخصصات وخدماتها (تُخزن المعرفات وتُعرض الأسماء العربية). POST /providers/me يضيف ملف «مزود خدمة فردي» (نوع هوية جديد PROVIDER) إلى حساب المستخدم: الاسم، التخصص الرئيسي، حتى تخصصين إضافيين، خدمات من تلك التخصصات فقط، مناطق الخدمة (المحافظات الست أو «جميع المحافظات»)، الخبرة، النبذة، أوقات العمل، «استقبال طلبات»، مع الموافقة على الشروط. يبدأ مسودة (DRAFT) ولا يظهر في القوائم، وواحد فقط لكل حساب. ومع تفعيل هذا الملف: PATCH /providers/me يعدّله (الاسم وتاريخ الميلاد يُقفلان بعد الإرسال)، وPOST /providers/me/avatar و/providers/me/portfolio (10 صور كحد أقصى) لرفع صور عامة، وPOST /providers/me/identity-check يأخذ وجه البطاقة المدنية وظهرها وصورة سلفي في تخزين خاص (بلا رابط عام ولا تُعاد في الردود) مع الرقم المدني من 12 رقماً (تُقبل الأرقام العربية) وتاريخ انتهائها والإقرار بسريان الإقامة وحق العمل. ويُرفض رقم مدني مسجل لمزود آخر. وPOST /providers/me/submit يرسل الطلب (PENDING) متى وُجدت خدمات ومناطق وتحقق. مراجعة الإدارة في الخطوة 3. وتحمل هويات الحساب (الدخول، تبديل الهوية، GET /users/me، GET /identities) providerData { name, avatarUrl, status } لهوية PROVIDER، لمبدّل الهويات في التطبيق ورئيسيتها.",
      },
      acceptanceCriteria: {
        en: [
          "Flag off: every /providers route is 404, including /providers/trades.",
          "A second POST /providers/me on the same account is 409.",
          "A service from another trade, or an unknown trade, is 400.",
          "A text file sent as the selfie is 400, and nothing is uploaded.",
          "GET /providers/me never contains a storage key or a photo link of the ID check, only hasImages.",
          "Submit with nothing filled in lists what is missing: «الخدمات، مناطق الخدمة، تحقق الهوية».",
          "The same civil ID on a second provider account is 409 once the first has sent theirs.",
        ],
        ar: [
          "مع إغلاق المفتاح: كل مسارات /providers تعيد 404 ومنها /providers/trades.",
          "POST /providers/me ثانٍ على الحساب نفسه يعيد 409.",
          "خدمة من تخصص آخر أو تخصص غير معروف تعيد 400.",
          "ملف نصي بدل السلفي يعيد 400 ولا يُرفع شيء.",
          "GET /providers/me لا يحوي أبداً مفتاح تخزين أو رابط صورة من التحقق، فقط hasImages.",
          "الإرسال بلا بيانات يذكر الناقص: «الخدمات، مناطق الخدمة، تحقق الهوية».",
          "الرقم المدني نفسه على حساب مزود ثانٍ يعيد 409 بعد أن يرسل الأول طلبه.",
        ],
      },
      testScenarios: {
        en: [
          "On the dev server with the flag on TESTERS: create, fill in, upload the three photos, submit; then check in the database that the check's keys sit under provider-id-checks/ and the bucket has no public link to them.",
          "Automated: providers.service.spec.ts.",
        ],
        ar: [
          "على خادم التطوير مع المفتاح على TESTERS: أنشئ واملأ وارفع الصور الثلاث وأرسل، ثم تأكد في قاعدة البيانات أن مفاتيح التحقق تحت provider-id-checks/ وأنه لا رابط عام لها.",
          "آلياً: providers.service.spec.ts.",
        ],
      },
      updatedIn: "feat/providers-signup",
    },
    {
      id: "api-office-services",
      title: {
        en: "An office's services: add, list, change, hide and delete (/offices/me/services)",
        ar: "خدمات المكتب: إضافة وعرض وتعديل وإخفاء وحذف (/offices/me/services)",
      },
      priority: "P1",
      story: {
        en: "POST (an approved office) takes a type (البحث عن عقار للايجار / للبيع / للبدل; the earlier للشراء and طلبات للبدل are still accepted, for app builds that haven't updated), a title (1–60) and a description (1–200). GET lists them, newest first, with isHidden. PATCH /offices/me/services/:id changes the title, description or isHidden; PATCH /offices/me/services { isHidden } all of them; DELETE, with or without an id, removes one or all. Each change answers with the list, and rewrites the office's services text (search, cards, profile and dashboard read it) under a lock, so changes sent together don't undo each other. A name already used is refused («هذه الخدمة مضافة مسبقاً»).",
        ar: "يأخذ POST (مكتب معتمد) نوعاً (البحث عن عقار للايجار / للبيع / للبدل؛ وما زال يُقبل للشراء وطلبات للبدل للنسخ التي لم تُحدَّث) وعنواناً (1–60) ووصفاً (1–200). ويعرضها GET الأحدث أولاً مع isHidden. ويغيّر PATCH /offices/me/services/:id العنوان أو الوصف أو isHidden؛ وPATCH /offices/me/services { isHidden } كلها؛ ويحذف DELETE واحدة بمعرّفها أو الكل. وكل تغيير يعيد القائمة ويعيد كتابة نص خدمات المكتب (يقرؤه البحث والبطاقات والملف واللوحة) تحت قفل فلا يلغي تغييران متزامنان أحدهما الآخر. والاسم المستخدم يُرفض («هذه الخدمة مضافة مسبقاً»).",
      },
      acceptanceCriteria: {
        en: [
          "A company or an individual gets 403, signed out 401, another office's service 404.",
          "An unknown type, an empty title or a description over 200 letters is refused (400).",
          "A hidden or deleted service is gone from GET /users/office/:id and from activeServices.",
          "Three services hidden at the same moment: none is left in the profile.",
        ],
        ar: [
          "الشركة والفرد 403، وبلا تسجيل دخول 401، وخدمة مكتب آخر 404.",
          "النوع غير المعروف أو العنوان الفارغ أو الوصف فوق 200 حرف يُرفض (400).",
          "الخدمة المخفية أو المحذوفة لا تظهر في GET /users/office/:id ولا في activeServices.",
          "إخفاء ثلاث خدمات في اللحظة نفسها: لا تبقى أي منها في الملف.",
        ],
      },
      testScenarios: {
        en: ["As an office token: add two, PATCH one hidden, GET /users/office/:id; rename; DELETE one, then all. Automated: office-services.service.spec.ts."],
        ar: ["برمز مكتب: أضف اثنتين، أخفِ واحدة بـ PATCH، ثم GET /users/office/:id؛ غيّر الاسم؛ احذف واحدة ثم الكل. آلياً: office-services.service.spec.ts."],
      },
      updatedIn: "fix/office-manage-services",
    },
    {
      id: "api-admin-activity-days",
      title: {
        en: "Daily activity history (ActivityDay) and GET /admin/analytics/activity",
        ar: "سجل النشاط اليومي (ActivityDay) و GET /admin/analytics/activity",
      },
      priority: "P1",
      story: {
        en: "The API writes one ActivityDay row per persona per Kuwait day (UTC+3). The row is created on the persona's first authenticated request or chat-socket connect that day. Further requests only bump a counter in memory, and each API instance writes all its counters in one batched statement a minute (requests, lastAt). The row keeps day, userId, identityId, the persona type, first and last time seen, the request count, and the X-Device-Platform / X-App-Version headers when the app sends them. It never stores an IP address, a device id or a model. Writes are fire-and-forget: a failed write is logged and retried with the next batch, and it never slows or fails the request. The rows go when their account is deleted. A job at 04:30 Kuwait deletes rows older than 25 months (D8, provisional). GET /admin/analytics/activity?from=&to= (YYYY-MM-DD Kuwait days, default the last 30, at most 92, `to` capped at today) is read only, behind the admin guard. Per day it returns DAU, WAU (7 days), MAU (28 days), stickiness (DAU ÷ MAU) and new vs returning (created that Kuwait day or earlier), per account and per persona, plus personas by type. Admin accounts are excluded. Values are null, not 0, before historyStartsOn, and WAU / MAU / stickiness are null until their window is fully covered by history.",
        ar: "يكتب الـ API صفاً واحداً في ActivityDay لكل ملف في كل يوم بتوقيت الكويت (UTC+3). يُنشأ الصف عند أول طلب مسجّل الدخول أو اتصال بمقبس المحادثات في ذلك اليوم. والطلبات اللاحقة ترفع عدّاداً في الذاكرة فقط، وكل نسخة من الـ API تكتب عدّاداتها كلها في عملية واحدة كل دقيقة (requests وlastAt). يحفظ الصف اليوم وuserId وidentityId ونوع الملف وأول وآخر ظهور وعدد الطلبات، وترويستي X-Device-Platform وX-App-Version حين يرسلهما التطبيق. ولا يحفظ أبداً عنوان IP أو معرّف الجهاز أو طرازه. الكتابة لا تُنتظر: الفشل يُسجَّل ويُعاد مع الدفعة التالية، ولا يبطئ الطلب ولا يفشله. وتُحذف الصفوف مع حذف حسابها. ومهمة الساعة 04:30 بتوقيت الكويت تحذف ما هو أقدم من 25 شهراً (D8، مؤقت). أما GET /admin/analytics/activity?from=&to= (أيام الكويت بصيغة YYYY-MM-DD، الافتراضي آخر 30، والحد 92، و`to` لا يتجاوز اليوم) فللقراءة فقط وخلف حارس المشرف. ويعيد لكل يوم: النشطين يومياً وأسبوعياً (7 أيام) وشهرياً (28 يوماً) والالتصاق (اليومي ÷ الشهري) والجدد مقابل العائدين (أُنشئ في يوم الكويت نفسه أو قبله)، حسب الحساب وحسب الملف، مع الملفات حسب النوع. وحسابات المشرفين مستبعدة. والقيم null لا 0 قبل historyStartsOn، والأسبوعي والشهري والالتصاق null حتى تغطي نافذتها السجل كاملاً.",
      },
      acceptanceCriteria: {
        en: [
          "Two requests from one persona at 23:55 and 00:05 Kuwait time make two rows, on two days.",
          "A hundred requests in a minute from one persona make one row with requests = 100 after the next minute's batch, and one write for that persona on the request path.",
          "With the database briefly unreachable, authenticated requests still answer normally; the API log shows «Could not save», and the numbers arrive once it is back.",
          "A non-admin token on GET /admin/analytics/activity is 403, no token 401.",
          "from after to, an invalid date such as 2026-02-30, or a range over 92 days is 400.",
          "The ActivityDay table has exactly the columns day, identityId, userId, identityType, firstAt, lastAt, requests, platform and appVersion.",
        ],
        ar: [
          "طلبان من ملف واحد الساعة 23:55 و00:05 بتوقيت الكويت ينشئان صفين في يومين.",
          "مئة طلب في دقيقة من ملف واحد تنتج صفاً واحداً فيه requests = 100 بعد دفعة الدقيقة التالية، وكتابة واحدة لهذا الملف أثناء الطلبات.",
          "إذا تعذّر الوصول لقاعدة البيانات لحظات تبقى الطلبات المسجّلة تعمل عادياً، ويظهر في سجل الـ API «Could not save»، وتصل الأرقام حين تعود.",
          "رمز غير مشرف على GET /admin/analytics/activity يعيد 403، وبلا رمز 401.",
          "from بعد to أو تاريخ غير صحيح مثل 2026-02-30 أو مدة فوق 92 يوماً يعيد 400.",
          "جدول ActivityDay فيه بالضبط الأعمدة day وidentityId وuserId وidentityType وfirstAt وlastAt وrequests وplatform وappVersion.",
        ],
      },
      testScenarios: {
        en: [
          "On the dev server: call any authenticated route with a tester token, wait a minute, then curl GET /admin/analytics/activity with an admin token: today's dau rose.",
          "Automated: activity.service.spec.ts, activity-retention.service.spec.ts, admin-activity.service.spec.ts, chat.gateway.activity.spec.ts; against a throwaway Postgres, verify-activity-days.spec.ts (VERIFY_ACTIVITY_DB).",
        ],
        ar: [
          "على خادم التطوير: استدعِ أي مسار مسجّل الدخول برمز مختبر، وانتظر دقيقة، ثم GET /admin/analytics/activity برمز مشرف: ارتفع dau اليوم.",
          "آلياً: activity.service.spec.ts وactivity-retention.service.spec.ts وadmin-activity.service.spec.ts وchat.gateway.activity.spec.ts؛ وعلى Postgres مؤقت verify-activity-days.spec.ts (VERIFY_ACTIVITY_DB).",
        ],
      },
      updatedIn: "feat/admin-activity-days",
    },
    {
      id: "api-analytics-events",
      title: {
        en: "Product events from the app: POST /analytics/events into a monthly-partitioned table (behind analytics-events)",
        ar: "أحداث الاستخدام من التطبيق: POST /analytics/events إلى جدول مقسّم شهرياً (خلف analytics-events)",
      },
      priority: "P2",
      story: {
        en: "Super Admin plan P2-1, API side. The app will send what the server can't see (a screen opened, a contact button tapped, a share, plans and checkout viewed, a notification opened) in batches of up to 50 to POST /analytics/events, signed in or not. Each event is checked against a fixed catalogue (analytics-catalogue.ts): an unknown name, or a property that isn't allowed, is reported back and the rest are kept. There is no free text: every property is a boolean, a fixed choice, an id, a bounded number or a short code (a route pattern, a notification type), so no message, search term, name, phone or email can be stored. Each event carries the app's eventId, so a retried batch stores nothing twice. The day is the Kuwait day of the event, or of the server when the phone's clock is more than 24 hours off. The install's random anonId is linked to the first account that signs in on it (AnonLink), never re-pointed. While the analytics-events flag is off for the caller, nothing is stored and the answer says enabled: false. More than 30 batches a minute from one caller gets 429. Storage: the new table AnalyticsEvent is partitioned by month (Postgres native partitioning, a raw-SQL migration Prisma doesn't see: db push and migrate diff show no drift); analytics-partitions makes this month's and the next two months' partitions at start-up and daily at 03:10 Kuwait, rescuing any rows that landed in the default partition. Retention: raw events 13 months (old partitions dropped whole), install links 13 months; an account's events and links go with the account. No admin page yet: reports come with P2-3; the app side comes in its own PR.",
        ar: "خطة الإدارة العليا P2-1، جهة الـ API. سيرسل التطبيق ما لا يراه الخادم (فتح شاشة، الضغط على زر تواصل، مشاركة، عرض الباقات والدفع، فتح إشعار) في دفعات حتى 50 إلى POST /analytics/events، مسجّل الدخول أو لا. يُفحص كل حدث مقابل قائمة ثابتة (analytics-catalogue.ts): الاسم غير المعروف أو الخاصية غير المسموحة تُعاد في الرد ويُحفظ الباقي. لا نص حر: كل خاصية قيمة منطقية أو اختيار ثابت أو معرّف أو رقم محدود أو رمز قصير (نمط مسار، نوع إشعار)، فلا يمكن حفظ رسالة أو كلمة بحث أو اسم أو هاتف أو بريد. لكل حدث eventId من التطبيق، فإعادة إرسال الدفعة لا تحفظ شيئاً مرتين. اليوم هو يوم الكويت للحدث، أو للخادم إن كانت ساعة الهاتف مختلفة أكثر من 24 ساعة. ويُربط anonId العشوائي للتثبيت بأول حساب يدخل عليه (AnonLink) ولا يُغيَّر بعدها. وما دام المفتاح analytics-events مطفأً للمرسل لا يُحفظ شيء ويقول الرد enabled: false. وأكثر من 30 دفعة في الدقيقة من مرسل واحد يعيد 429. التخزين: الجدول الجديد AnalyticsEvent مقسّم حسب الشهر (تقسيم Postgres الأصلي، ترحيل SQL لا يراه Prisma: db push وmigrate diff لا يظهران أي فرق)؛ وanalytics-partitions تنشئ أقسام هذا الشهر والشهرين التاليين عند التشغيل ويومياً الساعة 03:10 بتوقيت الكويت، وتنقل أي صفوف وصلت إلى القسم الافتراضي. الاحتفاظ: الأحداث 13 شهراً (تُحذف الأقسام القديمة كاملة)، وروابط التثبيت 13 شهراً؛ وأحداث الحساب وروابطه تُحذف مع الحساب. لا صفحة إدارة بعد: التقارير مع P2-3، وجهة التطبيق في طلب دمج خاص.",
      },
      acceptanceCriteria: {
        en: [
          "With analytics-events off for the caller: 200 with enabled: false and no row stored.",
          "With it on: a batch with one good and one unknown event stores one row and reports the other (unknown_event); sending the same batch again stores nothing new.",
          "A property with free text (a name, a phone, an email, a sentence) is refused (bad_prop).",
          "More than 50 events in a batch, or an anonId that isn't a UUID, is 400; a 31st batch in a minute is 429.",
          "An event at 22:00 UTC on 31 December lands on 1 January (Kuwait) in the January partition.",
          "Deleting an account deletes its events and install links; its anonymous events stay with no account.",
          "After the API starts, the partitions for this month and the next two exist; `prisma db push` on a dev database reports «already in sync» and keeps them.",
        ],
        ar: [
          "والمفتاح analytics-events مطفأ للمرسل: 200 مع enabled: false ولا يُحفظ أي صف.",
          "ومفعّلاً: دفعة فيها حدث صحيح وآخر غير معروف تحفظ صفاً واحداً وتعيد الآخر (unknown_event)؛ وإرسال الدفعة نفسها مرة أخرى لا يحفظ شيئاً جديداً.",
          "الخاصية التي فيها نص حر (اسم، هاتف، بريد، جملة) مرفوضة (bad_prop).",
          "أكثر من 50 حدثاً في الدفعة، أو anonId ليس UUID، يعيد 400؛ والدفعة الـ31 في الدقيقة تعيد 429.",
          "حدث الساعة 22:00 UTC يوم 31 ديسمبر يقع في 1 يناير (الكويت) في قسم يناير.",
          "حذف الحساب يحذف أحداثه وروابط تثبيته؛ وأحداثه المجهولة تبقى بلا حساب.",
          "بعد تشغيل الـ API توجد أقسام هذا الشهر والشهرين التاليين؛ و`prisma db push` على قاعدة تطوير يقول «already in sync» ويبقيها.",
        ],
      },
      testScenarios: {
        en: [
          "On the dev server with the flag on for a tester: curl POST /analytics/events with a tester token and a batch of two events, then check the rows (psql) and the AnonLink; repeat the curl and see no new rows.",
          "Automated: analytics-catalogue.spec.ts (allowed and refused properties, no free text, partition month maths, the app's copy of the names once it exists) and verify-analytics-events.db.spec.ts on a throwaway Postgres (VERIFY_ANALYTICS_DB): partitions, retries, rejections, flag off, first-account link, clock skew, account deletion, the rate limit, and making, rescuing and dropping partitions.",
        ],
        ar: [
          "على خادم التطوير والمفتاح مفعّل لمختبر: أرسل POST /analytics/events برمز مختبر ودفعة من حدثين، ثم تحقق من الصفوف (psql) ومن AnonLink؛ وكرر الطلب ولاحظ أنه لا صفوف جديدة.",
          "آلياً: analytics-catalogue.spec.ts (الخصائص المسموحة والمرفوضة، ولا نص حر، وحساب أشهر الأقسام، ونسخة التطبيق من الأسماء حين توجد) وverify-analytics-events.db.spec.ts على Postgres مؤقت (VERIFY_ANALYTICS_DB): الأقسام، وإعادة الإرسال، والرفض، والمفتاح المطفأ، والربط بأول حساب، واختلاف الساعة، وحذف الحساب، وحد الطلبات، وإنشاء الأقسام ونقلها وحذفها.",
        ],
      },
      updatedIn: "feat/analytics-events-api",
    },
    {
      id: "api-analytics-server-events",
      title: {
        en: "Product events the API writes itself (behind analytics-events)",
        ar: "أحداث الاستخدام التي يكتبها الخادم نفسه (خلف analytics-events)",
      },
      priority: "P2",
      story: {
        en: "Super-admin plan P2-2. Besides the app's events, the API now writes its own into the same AnalyticsEvent table, with no anonId: search_performed (advanced and global search, first page only: tab, whether a term was typed, result count), listing_viewed (a signed-in viewer opening an ad, once per viewer per ad per Kuwait day), payment_attempted (a charge made or failed, by product and method), payment_result (success or failed, once per invoice per result), push_sent / push_failed (one row per batch sent to Expo with a count, not per phone) and feature_used (client lists, segments, viewing hours, chat archive, client book: once per persona per tool per day). All behind the flag analytics-events for the account concerned: off for it, nothing is written; events with no account (a guest's search, push results) are written only when the flag is ON for everyone. Writing never slows or fails the request that caused it. Privacy: ids, choices and counts only, except the search term, which is stored lower-cased, trimmed and cut at 60 characters, never when it holds an @ or 5 or more digits (a phone number, an email), and may be shown in reports only once at least 3 people used it. The app cannot send these names. Retention is the table's: 13 months, and an account's events go with the account. Migration: AnalyticsEvent.anonId becomes optional (no data change).",
        ar: "خطة الإدارة العليا P2-2. إضافة إلى أحداث التطبيق، صار الخادم يكتب أحداثه في الجدول نفسه AnalyticsEvent بلا anonId: search_performed (البحث المتقدم والعام، الصفحة الأولى فقط: التبويب، وهل كُتبت كلمة، وعدد النتائج)، وlisting_viewed (فتح مستخدم مسجّل لإعلان، مرة لكل مشاهد لكل إعلان في يوم الكويت)، وpayment_attempted (إنشاء عملية دفع أو فشل إنشائها، بحسب المنتج والطريقة)، وpayment_result (نجاح أو فشل، مرة لكل فاتورة لكل نتيجة)، وpush_sent / push_failed (صف لكل دفعة تُرسل إلى Expo مع العدد، لا لكل هاتف)، وfeature_used (قوائم العملاء، الشرائح، ساعات المعاينة، أرشفة المحادثات، سجل العملاء: مرة لكل هوية لكل أداة في اليوم). كلها خلف المفتاح analytics-events للحساب المعني: إن كان مطفأً له لا يُكتب شيء؛ والأحداث التي بلا حساب (بحث زائر، نتائج الإشعارات) تُكتب فقط حين يكون المفتاح مفعّلاً للجميع. الكتابة لا تؤخر الطلب الذي سبّبها ولا تُفشله. الخصوصية: معرّفات واختيارات وأعداد فقط، عدا كلمة البحث: تُحفظ بأحرف صغيرة ومقصوصة عند 60 حرفاً، ولا تُحفظ أبداً إن احتوت @ أو 5 أرقام فأكثر (رقم هاتف أو بريد)، ولا تُعرض في التقارير إلا إذا استخدمها 3 أشخاص على الأقل. ولا يستطيع التطبيق إرسال هذه الأسماء. مدة الحفظ هي مدة الجدول: 13 شهراً، وتُحذف أحداث الحساب مع الحساب. الترحيل: صار AnalyticsEvent.anonId اختيارياً (بلا تغيير في البيانات).",
      },
      acceptanceCriteria: {
        en: [
          "Flag off: searching, opening an ad, paying and using a tool write no AnalyticsEvent row.",
          "Flag on for a tester: opening the same ad twice in a day writes one listing_viewed; the next day, one more.",
          "GET /search?query=Villa  SALMIYA writes term «villa salmiya»; a query with a phone number or an email writes hasQuery: true and no term.",
          "A payment writes payment_attempted, then one payment_result even when both the redirect and the webhook arrive.",
          "A request never fails or waits because an event could not be written.",
        ],
        ar: [
          "المفتاح مطفأ: البحث وفتح إعلان والدفع واستخدام أداة لا تكتب أي صف في AnalyticsEvent.",
          "المفتاح مفعّل لمختبِر: فتح الإعلان نفسه مرتين في اليوم يكتب listing_viewed واحداً؛ وفي اليوم التالي واحداً آخر.",
          "GET /search?query=Villa  SALMIYA يكتب الكلمة «villa salmiya»؛ واستعلام فيه رقم هاتف أو بريد يكتب hasQuery: true بلا كلمة.",
          "عملية الدفع تكتب payment_attempted ثم payment_result واحداً حتى لو وصلت إعادة التوجيه والإشعار الخلفي معاً.",
          "لا يفشل طلب ولا ينتظر بسبب تعذّر كتابة حدث.",
        ],
      },
      testScenarios: {
        en: [
          "On the dev server with analytics-events on for a tester: search, open an ad twice, add a client list, archive a chat, then read that account's AnalyticsEvent rows.",
          "Automated: server-events.spec (12) and verify-analytics-events.db.spec on a throwaway Postgres (VERIFY_ANALYTICS_DB).",
        ],
        ar: [
          "على خادم التطوير والمفتاح analytics-events مفعّل لمختبِر: ابحث، وافتح إعلاناً مرتين، وأضف قائمة عملاء، وأرشف محادثة، ثم راجع صفوف AnalyticsEvent لذلك الحساب.",
          "آلياً: server-events.spec (12) وverify-analytics-events.db.spec على Postgres مؤقت (VERIFY_ANALYTICS_DB).",
        ],
      },
      updatedIn: "feat/analytics-server-events",
    },
    {
      id: "api-reserved-names",
      title: {
        en: "Names reserved for Buyootna («بيوتنا», \"Buyootna\", «دعم بيوتنا», «إدارة بيوتنا»)",
        ar: "أسماء محجوزة لبيوتنا («بيوتنا» و\"Buyootna\" و«دعم بيوتنا» و«إدارة بيوتنا»)",
      },
      priority: "P1",
      story: {
        en: "Step 1 of «رسائل بيوتنا الرسمية»: no profile may pose as Buyootna's official account. A name is reserved when, after folding (Arabic presentation forms and full-width letters, case, diacritics, tatweel, invisible marks, alef/hamza/alef-maqsura/ta-marbuta forms, Persian and dotless Arabic look-alikes, Cyrillic/Greek look-alikes, leetspeak digits, letters repeated within a word, then spaces and punctuation removed), it is the brand (بيوتنا, or Latin b + up to two vowels + y + one or two vowels + tna/tnah: Buyootna, Buyutna, Beyootna, Bayootna, Buyoutna...) together with only official words (دعم، الدعم، فني، إدارة، فريق، خدمة، عملاء، رسمي/رسمية، حساب، تطبيق، منصة، مساعدة، مسؤول، مشرف، موظف، تواصل، اتصال، مركز، إشعارات، أخبار، إعلانات، رسائل، من، و، ل; support, team, admin, administration, management, manager, official, help, helpdesk, care, customer(s), service(s), app, staff, news, info, contact, the, and, of) and generic business types (شركة، مكتب، مؤسسة، عقارات، عقاري/عقارية، للعقارات; company, office, realty, real estate, properties, property, group), in any order. So «شركة بيوتنا», «مكتب بيوتنا العقاري», «بيوتنا للعقارات» and \"Buyootna Realty\" are refused. A name with a distinctive word of its own, such as a place (عقارات بيوتنا الكويت، بيوتنا الخالدية), stays allowed, as does the app's default «مستخدم بيوتنا». Refused with 400 RESERVED_NAME «هذا الاسم محجوز لبيوتنا، يرجى اختيار اسم آخر» on: individual sign-up (POST /users/register/individual, before any code is sent), company and office sign-up (before any upload or code), adding an individual, company or office profile, the shared company/office create (direct sign-up step 2), PATCH /users/profile, PATCH /identities/:id, POST and PATCH /providers (individual providers), and the admin's «إضافة فرد». Keeping the name already on file is never refused, so an existing profile with such a name still saves the rest; nobody is renamed. `pnpm --filter api reserved-names:report` (or `node dist/src/scripts/reserved-names-report.js` in the API container) lists existing matches from User, IndividualIdentityData, CompanyIdentityData, OfficeIdentityData and ProviderIdentityData over a read-only connection.",
        ar: "الخطوة 1 من «رسائل بيوتنا الرسمية»: لا يجوز لأي ملف أن ينتحل حساب بيوتنا الرسمي. يُعد الاسم محجوزاً إذا كان، بعد التوحيد (أشكال العرض العربية والحروف العريضة، وحالة الأحرف، والتشكيل، والتطويل، والعلامات الخفية، وأشكال الألف والهمزة والألف المقصورة والتاء المربوطة، والحروف الفارسية والعربية غير المنقوطة الشبيهة، والحروف الكيريلية واليونانية الشبيهة، والأرقام البديلة، والحرف المكرر داخل الكلمة، ثم حذف المسافات وعلامات الترقيم)، هو العلامة (بيوتنا، أو بالحروف اللاتينية b ثم حتى حرفي علة ثم y ثم حرف علة أو اثنان ثم tna/tnah: Buyootna وBuyutna وBeyootna وBayootna وBuyoutna...) مع كلمات رسمية فقط (دعم، الدعم، فني، إدارة، فريق، خدمة، عملاء، رسمي/رسمية، حساب، تطبيق، منصة، مساعدة، مسؤول، مشرف، موظف، تواصل، اتصال، مركز، إشعارات، أخبار، إعلانات، رسائل، من، و، ل؛ وsupport وteam وadmin وadministration وmanagement وmanager وofficial وhelp وhelpdesk وcare وcustomer(s) وservice(s) وapp وstaff وnews وinfo وcontact وthe وand وof) وأنواع الأنشطة العامة (شركة، مكتب، مؤسسة، عقارات، عقاري/عقارية، للعقارات؛ وcompany وoffice وrealty وreal estate وproperties وproperty وgroup) بأي ترتيب. فتُرفض «شركة بيوتنا» و«مكتب بيوتنا العقاري» و«بيوتنا للعقارات» و\"Buyootna Realty\". ويبقى مسموحاً الاسم الذي فيه كلمة مميزة خاصة به، كاسم مكان (عقارات بيوتنا الكويت، بيوتنا الخالدية)، وكذلك الاسم الافتراضي «مستخدم بيوتنا». الرفض 400 RESERVED_NAME «هذا الاسم محجوز لبيوتنا، يرجى اختيار اسم آخر» في: تسجيل الفرد (POST /users/register/individual، قبل إرسال أي رمز)، وتسجيل الشركة والمكتب (قبل أي رفع أو رمز)، وإضافة ملف فرد أو شركة أو مكتب، والإنشاء المشترك للشركة والمكتب (الخطوة 2 من التسجيل المباشر)، وPATCH /users/profile، وPATCH /identities/:id، وPOST وPATCH /providers (مقدمو الخدمة الأفراد)، و«إضافة فرد» في لوحة الإدارة. إبقاء الاسم المحفوظ لا يُرفض أبداً، فالملف الحالي الذي يحمل اسماً كهذا يحفظ بقية بياناته؛ ولا يُعاد تسمية أحد. ويعرض `pnpm --filter api reserved-names:report` (أو `node dist/src/scripts/reserved-names-report.js` في حاوية الـ API) المطابقات الحالية من User وIndividualIdentityData وCompanyIdentityData وOfficeIdentityData وProviderIdentityData عبر اتصال للقراءة فقط.",
      },
      acceptanceCriteria: {
        en: [
          "Sign-up, add-profile and edit-profile with «بيوتنا», \"BUYOOTNA\", «دعم بيوتنا», «إدارة بيوتنا», «بيـوتنا», «بَيُوتَنَا», «Buyootna Support» or «بيوتنا الرسمية»: 400 RESERVED_NAME, and nothing is saved, uploaded or sent.",
          "«شركة بيوتنا», «مكتب بيوتنا» and \"Buyootna Realty\" are refused the same way.",
          "«مستخدم بيوتنا», «عقارات بيوتنا الكويت» and «بيوتنا الخالدية» are accepted.",
          "A profile already named «بيوتنا» saves its bio with the same name; changing it to «دعم بيوتنا» is refused.",
          "The report lists matching names and changes nothing.",
        ],
        ar: [
          "التسجيل وإضافة ملف وتعديل الملف باسم «بيوتنا» أو \"BUYOOTNA\" أو «دعم بيوتنا» أو «إدارة بيوتنا» أو «بيـوتنا» أو «بَيُوتَنَا» أو «Buyootna Support» أو «بيوتنا الرسمية»: 400 RESERVED_NAME، ولا يُحفظ أو يُرفع أو يُرسل شيء.",
          "تُرفض بالطريقة نفسها «شركة بيوتنا» و«مكتب بيوتنا» و\"Buyootna Realty\".",
          "تُقبل الأسماء «مستخدم بيوتنا» و«عقارات بيوتنا الكويت» و«بيوتنا الخالدية».",
          "الملف المسمى «بيوتنا» مسبقاً يحفظ نبذته بالاسم نفسه؛ وتغييره إلى «دعم بيوتنا» يُرفض.",
          "التقرير يعرض الأسماء المطابقة ولا يغيّر شيئاً.",
        ],
      },
      testScenarios: {
        en: [
          "On the dev server: POST /users/register/individual { name: \"دعم بيوتنا\" } — 400 RESERVED_NAME and no OTP arrives; repeat with «مستخدم بيوتنا» — the OTP is sent.",
          "PATCH /users/profile and PATCH /identities/:id with { name: \"Buyootna\" } — 400; with the current name — 200.",
          "On the dev server's API container: node dist/src/scripts/reserved-names-report.js — the list (or «none»). Automated: reserved-names.spec.ts, reserved-names-report.spec.ts and the service specs.",
        ],
        ar: [
          "على خادم التطوير: POST /users/register/individual { name: \"دعم بيوتنا\" } ← 400 RESERVED_NAME ولا يصل رمز؛ وكرر بـ«مستخدم بيوتنا» ← يُرسل الرمز.",
          "PATCH /users/profile وPATCH /identities/:id بـ { name: \"Buyootna\" } ← 400؛ وبالاسم الحالي ← 200.",
          "في حاوية الـ API على خادم التطوير: node dist/src/scripts/reserved-names-report.js ← القائمة (أو «none»). آلياً: reserved-names.spec.ts وreserved-names-report.spec.ts ومواصفات الخدمات.",
        ],
      },
      updatedIn: "feat/official-reserved-names",
    },
    {
      id: "api-messages-in-app-language",
      title: {
        en: "API errors and messages in the app's language (accounts, sign-in, profiles)",
        ar: "أخطاء الواجهة البرمجية ورسائلها بلغة التطبيق (الحسابات، وتسجيل الدخول، والملفات)",
      },
      priority: "P2",
      story: {
        en: "Phase 5 of Arabic + English, slice 5a. The API answers in the language the app sends in X-App-Language, and only that header: Accept-Language, which phones fill in with the system language, no longer chooses it, so an Arabic app on an English phone stays Arabic. Without the header (older apps, the admin portal) the API answers in Arabic, exactly as before. Messages stay Arabic in the code; each has a named key in apps/api/src/i18n/ar and its English in en/, and an English request gets the English of errors, validation messages and a success answer's message. Values inside a message (seconds, days, account types) carry over. This slice covers sign-in and sign-up, passwords and recovery, verification codes, profiles and account types, licence verification, devices, uploads and working hours; a test fails when one of their messages has no English.",
        ar: "المرحلة 5 من العربية + الإنجليزية، الجزء 5أ. تجيب الواجهة البرمجية باللغة التي يرسلها التطبيق في X-App-Language، وهذا الترويس وحده: لم يعد Accept-Language، الذي تملؤه الهواتف بلغة النظام، يحدد اللغة، فيبقى التطبيق العربي على هاتف إنجليزي بالعربية. ومن دون الترويس (الإصدارات الأقدم، ولوحة الإدارة) تجيب بالعربية كما كانت تماماً. وتبقى الرسائل بالعربية في الشيفرة؛ لكل منها مفتاح باسم في apps/api/src/i18n/ar وإنجليزيتها في en/، والطلب الإنجليزي يتلقى إنجليزية الأخطاء ورسائل التحقق ورسالة الإجابة الناجحة. والقيم داخل الرسالة (الثواني والأيام وأنواع الحسابات) تنتقل معها. ويغطي هذا الجزء تسجيل الدخول والتسجيل، وكلمات المرور واستعادتها، ورموز التحقق، والملفات وأنواع الحسابات، وتوثيق الرخصة، والأجهزة، والرفع، ومواعيد العمل؛ ويفشل اختبار إذا افتقدت رسالة منها إنجليزيتها.",
      },
      acceptanceCriteria: {
        en: [
          "The same failing request returns English with X-App-Language: en, and Arabic with ar, with no header and with only Accept-Language: en-US.",
          "Codes and values in an error (code, retryAfter) are unchanged.",
          "Arabic answers are byte for byte as before.",
        ],
        ar: [
          "الطلب الفاشل نفسه يعيد الإنجليزية مع X-App-Language: en، والعربية مع ar ومن دون ترويس ومع Accept-Language: en-US وحده.",
          "الرموز والقيم في الخطأ (code وretryAfter) لا تتغير.",
          "الإجابات العربية كما كانت حرفاً بحرف.",
        ],
      },
      testScenarios: {
        en: [
          "curl POST /auth/login with a wrong password, with each header above, and compare the message.",
          "In the English app (english-language on TESTERS): sign in with a wrong password, ask for two codes in a row, enter a wrong code; each message is English.",
          "Automated: api-text.spec, api-text.coverage.spec, http-exception.filter.spec, message-language.interceptor.spec.",
        ],
        ar: [
          "curl POST /auth/login بكلمة مرور خاطئة، مع كل ترويس مما سبق، وقارن الرسالة.",
          "في التطبيق الإنجليزي (english-language على TESTERS): سجّل الدخول بكلمة مرور خاطئة، واطلب رمزين متتاليين، وأدخل رمزاً خاطئاً؛ كل رسالة بالإنجليزية.",
          "آلياً: api-text.spec وapi-text.coverage.spec وhttp-exception.filter.spec وmessage-language.interceptor.spec.",
        ],
      },
      updatedIn: "feat/i18n-api-errors",
    },
    {
      id: "api-messages-in-app-language-properties",
      title: {
        en: "API messages in the app's language: ads, favorites, alerts, reviews and reports",
        ar: "رسائل الواجهة البرمجية بلغة التطبيق: الإعلانات والمفضلة والتنبيهات والتقييمات والبلاغات",
      },
      priority: "P2",
      story: {
        en: "Phase 5, slice 5b, on top of 5a: an English app (X-App-Language: en) gets English errors, validation messages and success messages for posting, editing, renewing and archiving ads (including the Ministry of Commerce price rule and the plan's image limit), favorites, saved locations, alerts, reviews and their reactions, reports and blocking. Arabic is unchanged, and the coverage test now includes these folders.",
        ar: "المرحلة 5، الجزء 5ب، فوق 5أ: يتلقى التطبيق الإنجليزي (X-App-Language: en) الأخطاء ورسائل التحقق ورسائل النجاح بالإنجليزية في نشر الإعلانات وتعديلها وتجديدها وأرشفتها (ومنها قاعدة وزارة التجارة للسعر وحد صور الباقة)، والمفضلة، والمواقع المحفوظة، والتنبيهات، والتقييمات وتفاعلاتها، والبلاغات، والحظر. والعربية كما هي، واختبار التغطية يشمل هذه المجلدات الآن.",
      },
      acceptanceCriteria: {
        en: [
          "In English: publishing an ad with «حد» in its price, or with more images than the plan allows, explains why in English, with the plan name and number.",
          "In Arabic every message reads as before.",
        ],
        ar: [
          "في الإنجليزية: نشر إعلان فيه «حد» في السعر، أو بصور أكثر مما تسمح به الباقة، يشرح السبب بالإنجليزية مع اسم الباقة والعدد.",
          "في العربية كل رسالة كما كانت.",
        ],
      },
      testScenarios: {
        en: [
          "English app (english-language on TESTERS): add and remove a favorite, save an 11th location, delete an alert, report your own ad.",
          "Automated: api-text.coverage.spec.",
        ],
        ar: [
          "التطبيق الإنجليزي (english-language على TESTERS): أضف مفضلة واحذفها، واحفظ موقعاً حادي عشر، واحذف تنبيهاً، وأبلغ عن إعلانك.",
          "آلياً: api-text.coverage.spec.",
        ],
      },
      updatedIn: "feat/i18n-api-errors-2",
    },
    {
      id: "api-messages-in-app-language-business",
      title: {
        en: "API messages in the app's language: companies, offices, providers, invoices and payments",
        ar: "رسائل الواجهة البرمجية بلغة التطبيق: الشركات والمكاتب والمزودون والفواتير والدفع",
      },
      priority: "P2",
      story: {
        en: "Phase 5, slice 5c, on top of 5b: an English app gets English messages for quote requests and offers, company invoices, services and projects, office services, individual service providers (the identity check and its photos), service invoices, the client book, payments and discount codes, plans, subscriptions and notifications. A message listing what is missing («services, service areas») or naming a photo translates each part. The coverage test also finds messages kept in constant objects (DISCOUNT_ERRORS, …_TEXT). Arabic is unchanged.",
        ar: "المرحلة 5، الجزء 5ج، فوق 5ب: يتلقى التطبيق الإنجليزي رسائل إنجليزية لطلبات عروض الأسعار والعروض، وفواتير الشركات وخدماتها ومشاريعها، وخدمات المكاتب، ومزودي الخدمة الأفراد (تحقق الهوية وصوره)، وفواتير الخدمات، وسجل العملاء، والدفع وأكواد الخصم، والباقات، والاشتراكات، والإشعارات. والرسالة التي تعدد ما ينقص («الخدمات، مناطق الخدمة») أو تسمي صورة تُترجم أجزاؤها. ويجد اختبار التغطية أيضاً الرسائل المحفوظة في كائنات ثابتة (DISCOUNT_ERRORS و…_TEXT). والعربية كما هي.",
      },
      acceptanceCriteria: {
        en: [
          "In English: an expired discount code, a provider sending an incomplete request, and an invoice whose due date is before its issue date each explain the reason in English.",
          "In Arabic every message reads as before.",
        ],
        ar: [
          "في الإنجليزية: كود خصم منتهٍ، ومزود يرسل طلباً ناقصاً، وفاتورة تاريخ استحقاقها قبل إصدارها، كل منها يشرح السبب بالإنجليزية.",
          "في العربية كل رسالة كما كانت.",
        ],
      },
      testScenarios: {
        en: [
          "English app (english-language on TESTERS): apply a wrong discount code at checkout; as a provider, send the request without service areas; as a company, issue an invoice with the due date before the issue date.",
          "Automated: api-text.coverage.spec.",
        ],
        ar: [
          "التطبيق الإنجليزي (english-language على TESTERS): أدخل كود خصم خاطئاً عند الدفع؛ وبحساب مزود أرسل الطلب دون مناطق خدمة؛ وبحساب شركة أصدر فاتورة تاريخ استحقاقها قبل إصدارها.",
          "آلياً: api-text.coverage.spec.",
        ],
      },
      updatedIn: "feat/i18n-api-errors-3",
    },
    {
      id: "api-messages-in-app-language-stories-chat",
      title: {
        en: "API messages in the app's language: stories and chat",
        ar: "رسائل الواجهة البرمجية بلغة التطبيق: القصص والمحادثات",
      },
      priority: "P2",
      story: {
        en: "Phase 5, slice 5d, on top of 5c: an English app gets English messages for posting stories and highlights (upload, limits, early access) and for chat (attachments and their limits, archiving, offers and viewing appointments). Arabic is unchanged. The one chat message sent over the live connection («تعذر إرسال الرسالة عبر الخادم») stays Arabic until the socket knows the app's language.",
        ar: "المرحلة 5، الجزء 5د، فوق 5ج: يتلقى التطبيق الإنجليزي رسائل إنجليزية لنشر القصص والمميزة (الرفع والحدود والوصول المبكر) وللمحادثات (المرفقات وحدودها، والأرشفة، والعروض ومواعيد المعاينة). والعربية كما هي. وتبقى رسالة المحادثة الوحيدة المرسلة عبر الاتصال المباشر («تعذر إرسال الرسالة عبر الخادم») بالعربية حتى يعرف الاتصال لغة التطبيق.",
      },
      acceptanceCriteria: {
        en: [
          "In English: sending 11 files, a file over the size limit, or an appointment in the past each explains the reason in English.",
          "In Arabic every message reads as before.",
        ],
        ar: [
          "في الإنجليزية: إرسال 11 ملفاً، أو ملف أكبر من الحد، أو موعد في الماضي، كل منها يشرح السبب بالإنجليزية.",
          "في العربية كل رسالة كما كانت.",
        ],
      },
      testScenarios: {
        en: [
          "English app (english-language on TESTERS): in a chat send too many files and propose a viewing in the past; as a company post a story with a 201-character caption.",
          "Automated: api-text.coverage.spec.",
        ],
        ar: [
          "التطبيق الإنجليزي (english-language على TESTERS): في محادثة أرسل ملفات أكثر من المسموح واقترح معاينة في الماضي؛ وبحساب شركة انشر قصة بوصف من 201 حرف.",
          "آلياً: api-text.coverage.spec.",
        ],
      },
      updatedIn: "feat/i18n-api-errors-4",
    },
    {
      id: "api-push-in-device-language",
      title: {
        en: "Pushes and the notifications list in each device's app language",
        ar: "الإشعارات الفورية وقائمة الإشعارات بلغة التطبيق في كل جهاز",
      },
      priority: "P2",
      story: {
        en: "Phase 5, slice 5e. Each signed-in device now has its app language (Session.language, a new nullable column), saved when the app registers its push token, which it does on every start, so a language switch is picked up. A push goes to each device in its language: one account with an Arabic phone and an English phone gets the same notification in Arabic on one and English on the other. Covered: new quote requests and replies, service invoices (issued, paid, cancelled), verification and licence renewal, office ads about to expire, a login from a new device and the viewing reminder. Names, invoice numbers and typed text stay as they are; chat message pushes are not translated. The notifications list answers an English app in English; stored notifications stay Arabic. Devices that never sent a language, and older apps, get Arabic as before.",
        ar: "المرحلة 5، الجزء 5هـ. صار لكل جهاز مسجل لغة تطبيقه (Session.language، عمود جديد يقبل الفراغ)، تُحفظ حين يسجل التطبيق رمز الإشعارات، وهو يفعل ذلك عند كل تشغيل، فيُلتقط تغيير اللغة. ويصل الإشعار إلى كل جهاز بلغته: الحساب الواحد على هاتف عربي وآخر إنجليزي يتلقى الإشعار نفسه بالعربية على الأول وبالإنجليزية على الثاني. ويشمل ذلك طلبات عروض الأسعار الجديدة والردود، وفواتير الخدمات (الإصدار والدفع والإلغاء)، والتوثيق وتجديد الرخصة، وإعلانات المكاتب التي تقترب من الانتهاء، والدخول من جهاز جديد، وتذكير المعاينة. والأسماء وأرقام الفواتير والنص المكتوب كما هي؛ ولا تُترجم إشعارات رسائل المحادثة. وقائمة الإشعارات تجيب التطبيق الإنجليزي بالإنجليزية؛ وتبقى الإشعارات المحفوظة بالعربية. والأجهزة التي لم ترسل لغة، والإصدارات الأقدم، تتلقى العربية كما كانت.",
      },
      acceptanceCriteria: {
        en: [
          "One account on two phones, one in English and one in Arabic: a new login from a third device shows «Login from a new device» on the English phone and «تسجيل دخول من جهاز جديد» on the Arabic one.",
          "Switching the app to English and back changes the next push's language.",
          "The notifications list in the English app reads in English; in Arabic it reads as before.",
        ],
        ar: [
          "حساب واحد على هاتفين، أحدهما بالإنجليزية والآخر بالعربية: الدخول من جهاز ثالث يظهر «Login from a new device» على الهاتف الإنجليزي و«تسجيل دخول من جهاز جديد» على العربي.",
          "تبديل التطبيق إلى الإنجليزية ثم العودة يغيّر لغة الإشعار التالي.",
          "قائمة الإشعارات في التطبيق الإنجليزي بالإنجليزية؛ وفي العربية كما كانت.",
        ],
      },
      testScenarios: {
        en: [
          "Beta build, english-language on TESTERS: sign one account in on two phones, switch one to English, then log in from a third device and compare the pushes; as a company, issue an invoice to that account.",
          "Automated: push.service.spec, devices.service.spec, notifications.controller.language.spec.",
        ],
        ar: [
          "نسخة Beta، وenglish-language على TESTERS: سجّل حساباً واحداً على هاتفين، وبدّل أحدهما إلى الإنجليزية، ثم ادخل من جهاز ثالث وقارن الإشعارات؛ وبحساب شركة أصدر فاتورة لذلك الحساب.",
          "آلياً: push.service.spec وdevices.service.spec وnotifications.controller.language.spec.",
        ],
      },
      updatedIn: "feat/i18n-push-language",
    },
    {
      id: "api-email-sms-in-app-language",
      title: {
        en: "Emails and the code SMS in the app's language",
        ar: "الرسائل البريدية ورسالة الرمز النصية بلغة التطبيق",
      },
      priority: "P2",
      story: {
        en: "Phase 5, slice 5f. The verification-code SMS follows the language of the app that asked for it: an English app gets «Your Buyootna verification code: …», and Twilio Verify is asked for English too. The same goes for the email subjects of the verification, password-reset, deactivation and email-change codes; their bodies were already English and are unchanged. The new-device login email is fully in English, left to right, when that login was from an English app. The emails an admin's decision sends (verification approved or declined, changes needed) use the language of the user's last-used device, not the admin's. Names, places and an admin's typed notes stay as written. Arabic apps, and anything without a language, are unchanged.",
        ar: "المرحلة 5، الجزء 5و. رسالة رمز التحقق النصية تتبع لغة التطبيق الذي طلبها: التطبيق الإنجليزي يتلقى «Your Buyootna verification code: …»، ويُطلب من Twilio Verify الإنجليزية كذلك. ومثلها عناوين رسائل رموز التحقق وإعادة تعيين كلمة المرور والتعطيل وتغيير البريد؛ أما نصوصها فكانت بالإنجليزية أصلاً ولم تتغير. ورسالة الدخول من جهاز جديد كاملة بالإنجليزية ومن اليسار إلى اليمين إذا كان الدخول من تطبيق إنجليزي. والرسائل التي يرسلها قرار المشرف (قبول التوثيق أو رفضه، وطلب التعديل) بلغة آخر جهاز استخدمه المستخدم، لا بلغة المشرف. والأسماء والأماكن وملاحظات المشرف المكتوبة كما هي. والتطبيقات العربية، وكل ما ليس له لغة، دون تغيير.",
      },
      acceptanceCriteria: {
        en: [
          "With the app in English, asking for a login code sends the SMS in English; in Arabic it is as before.",
          "Logging in from a new device with the app in English sends the new-device email in English, left to right.",
          "A company whose app is in English gets the admin's «changes needed» email in English, with the admin's notes as typed.",
        ],
        ar: [
          "والتطبيق بالإنجليزية، طلب رمز الدخول يرسل الرسالة النصية بالإنجليزية؛ وبالعربية كما كانت.",
          "الدخول من جهاز جديد والتطبيق بالإنجليزية يرسل رسالة الجهاز الجديد بالإنجليزية ومن اليسار إلى اليمين.",
          "الشركة التي تطبيقها بالإنجليزية تتلقى رسالة المشرف «مطلوب تعديل» بالإنجليزية، وملاحظات المشرف كما كتبها.",
        ],
      },
      testScenarios: {
        en: [
          "Beta build, english-language on TESTERS, a number on MESSAGING_ALLOWLIST: switch to English, log out, ask for a code; then log in on a second phone and read the email.",
          "Admin portal: request changes on a test company whose app is in English, then check its email.",
          "Automated: email-language.spec, admin-identity.service.spec.",
        ],
        ar: [
          "نسخة Beta، وenglish-language على TESTERS، ورقم ضمن MESSAGING_ALLOWLIST: بدّل إلى الإنجليزية، واخرج، واطلب رمزاً؛ ثم ادخل من هاتف ثانٍ واقرأ البريد.",
          "لوحة المشرف: اطلب تعديلاً على شركة تجريبية تطبيقها بالإنجليزية، ثم افحص بريدها.",
          "آلياً: email-language.spec وadmin-identity.service.spec.",
        ],
      },
      updatedIn: "feat/i18n-email-sms",
    },
    {
      id: "api-plans-in-app-language",
      title: {
        en: "Plans in the app's language, with an English name set in admin",
        ar: "الباقات بلغة التطبيق، مع اسم إنجليزي يُضبط من لوحة المشرف",
      },
      priority: "P2",
      story: {
        en: "Phase 5. An English app reads plans in English: individual and office plans (GET /plans), company plans (GET /company-plans), the company's current plan and its plan history. Names, feature lines («Up to 15 property photos.», «17 regular ads.») and badges («Recommended», «Most popular») come from src/i18n plans.json. An admin can give a plan its own English name in «الباقات والأسعار» › edit › «اسم الباقة بالإنجليزية (اختياري)» (Plan.nameEn, a new nullable column); when it's empty, English apps get the English of the Arabic name, or the Arabic as written if it's a new name. Arabic apps are unchanged.",
        ar: "المرحلة 5. يقرأ التطبيق الإنجليزي الباقات بالإنجليزية: باقات الأفراد والمكاتب (GET /plans)، وباقات الشركات (GET /company-plans)، والباقة الحالية للشركة وسجل باقاتها. الأسماء وأسطر المزايا («Up to 15 property photos.»، «17 regular ads.») والشارات («Recommended»، «Most popular») من src/i18n plans.json. ويمكن للمشرف أن يضع للباقة اسماً إنجليزياً خاصاً في «الباقات والأسعار» › تعديل › «اسم الباقة بالإنجليزية (اختياري)» (Plan.nameEn، عمود جديد يقبل الفراغ)؛ وإن تُرك فارغاً يتلقى التطبيق الإنجليزي ترجمة الاسم العربي، أو الاسم العربي كما هو إن كان اسماً جديداً. والتطبيقات العربية دون تغيير.",
      },
      acceptanceCriteria: {
        en: [
          "In English, «Plans» shows Regular / Silver / Gold with English lines and badges; office and company plans too.",
          "Setting «Silver Plus» as the English name in admin shows «Silver Plus» in the English app and «الفضية» in the Arabic one; clearing it shows «Silver» again.",
          "Arabic apps read every plan as before.",
        ],
        ar: [
          "بالإنجليزية تُظهر «الباقات» Regular / Silver / Gold بأسطر وشارات إنجليزية؛ وباقات المكاتب والشركات كذلك.",
          "وضع «Silver Plus» اسماً إنجليزياً في لوحة المشرف يظهر «Silver Plus» في التطبيق الإنجليزي و«الفضية» في العربي؛ ومسحه يعيد «Silver».",
          "التطبيقات العربية تقرأ كل باقة كما كانت.",
        ],
      },
      testScenarios: {
        en: [
          "Beta build, english-language on TESTERS: open the plans as an individual, an office and a company in English; then edit a plan's English name in the dev admin portal and reopen.",
          "Automated: plan-language.spec (every seeded plan text and every line the admin editor builds has English).",
        ],
        ar: [
          "نسخة Beta، وenglish-language على TESTERS: افتح الباقات بحساب فرد ومكتب وشركة بالإنجليزية؛ ثم عدّل الاسم الإنجليزي لباقة في لوحة المشرف على خادم التطوير وأعد الفتح.",
          "آلياً: plan-language.spec (لكل نص باقة مزروع ولكل سطر يبنيه محرر المشرف ترجمة إنجليزية).",
        ],
      },
      updatedIn: "feat/i18n-admin-english",
    },
    {
      id: "api-wallet-plans-in-app-language",
      title: {
        en: "Wallet, package history, publish options and invoices in the app's language",
        ar: "الرصيد وسجل الباقات وخيارات النشر والفواتير بلغة التطبيق",
      },
      priority: "P2",
      story: {
        en: "Phase 5. An English app reads its ad credits in English. «Account balance» (GET /plans/wallet, the package history): plan names («Gold package»), «Expires 23 January 2027» / «Expired 23 January 2027», badges. Publishing an ad (the publish options): «Welcome free ad», «1 free ad left», «Gold package», «2 ads left in this package · valid until 23 January 2027». Invoices (GET /invoices): the plan names saved in Arabic on each invoice («تمييز الإعلان», «اشتراك الشركات», «الذهبية») come back in English; a name with no English (an admin's new plan) stays as saved. An admin's English plan name (Plan.nameEn) wins. Arabic and older apps get exactly the old text.",
        ar: "المرحلة 5. يقرأ التطبيق الإنجليزي رصيد إعلاناته بالإنجليزية. «رصيد الحساب» (GET /plans/wallet وسجل الباقات): أسماء الباقات («Gold package»)، و«Expires 23 January 2027» / «Expired 23 January 2027»، والشارات. وعند نشر إعلان (خيارات النشر): «Welcome free ad»، «1 free ad left»، «Gold package»، «2 ads left in this package · valid until 23 January 2027». والفواتير (GET /invoices): أسماء الباقات المحفوظة بالعربية في كل فاتورة («تمييز الإعلان»، «اشتراك الشركات»، «الذهبية») تعود بالإنجليزية؛ والاسم الذي لا ترجمة له (باقة جديدة أضافها المشرف) يبقى كما حُفظ. ويتقدّم الاسم الإنجليزي الذي يضعه المشرف (Plan.nameEn). والتطبيقات العربية والقديمة تتلقى النص القديم نفسه.",
      },
      acceptanceCriteria: {
        en: [
          "In English, «Account balance» and its history show English plan names and dates.",
          "In English, publishing an ad lists the free ad and each package in English.",
          "In English, the invoices list shows «Featured ad», «Company subscription» and English plan names.",
          "Arabic apps show every one of these exactly as before.",
        ],
        ar: [
          "بالإنجليزية يُظهر «رصيد الحساب» وسجله أسماء الباقات والتواريخ بالإنجليزية.",
          "بالإنجليزية تظهر خيارات نشر الإعلان (المجاني وكل باقة) بالإنجليزية.",
          "بالإنجليزية تُظهر قائمة الفواتير «Featured ad» و«Company subscription» وأسماء الباقات بالإنجليزية.",
          "التطبيقات العربية تُظهر كل ذلك كما كان تماماً.",
        ],
      },
      testScenarios: {
        en: [
          "Beta build, english-language on TESTERS: as an individual with a bought package, open «Account balance», start publishing an ad, and open «Invoices», in English then in Arabic.",
          "Automated: plans.service.spec («wallet language») and invoices.controller.language.spec.",
        ],
        ar: [
          "نسخة Beta، وenglish-language على TESTERS: بحساب فرد اشترى باقة، افتح «رصيد الحساب»، وابدأ نشر إعلان، وافتح «الفواتير»، بالإنجليزية ثم بالعربية.",
          "آلياً: plans.service.spec («wallet language») وinvoices.controller.language.spec.",
        ],
      },
      updatedIn: "feat/i18n-wallet-plans",
    },
    {
      id: "api-faq-in-app-language",
      title: {
        en: "Frequently asked questions in the app's language",
        ar: "الأسئلة الشائعة بلغة التطبيق",
      },
      priority: "P2",
      story: {
        en: "Phase 5. An English app reads «Frequently asked questions» (GET /faq) in English: each saved question and answer is matched on its Arabic text in src/i18n faq.json. A question added later with no English yet (there's no admin FAQ screen today) stays as saved. Arabic and older apps are unchanged. No schema change.",
        ar: "المرحلة 5. يقرأ التطبيق الإنجليزي «الأسئلة الشائعة» (GET /faq) بالإنجليزية: يُطابَق كل سؤال وجواب محفوظ بنصه العربي في src/i18n faq.json. والسؤال الذي يُضاف لاحقاً بلا ترجمة (لا توجد شاشة أسئلة في لوحة المشرف اليوم) يبقى كما حُفظ. والتطبيقات العربية والقديمة دون تغيير. بلا تغيير في قاعدة البيانات.",
      },
      acceptanceCriteria: {
        en: [
          "In English, the FAQ screen shows the five questions and answers in English.",
          "In Arabic, it shows them exactly as before.",
        ],
        ar: [
          "بالإنجليزية تُظهر شاشة الأسئلة الشائعة الأسئلة الخمسة وأجوبتها بالإنجليزية.",
          "وبالعربية تُظهرها كما كانت تماماً.",
        ],
      },
      testScenarios: {
        en: [
          "Beta build, english-language on TESTERS: open «Frequently asked questions» in English, then in Arabic.",
          "Automated: faq.service.spec (reads the seed's texts and checks each has English).",
        ],
        ar: [
          "نسخة Beta، وenglish-language على TESTERS: افتح «الأسئلة الشائعة» بالإنجليزية ثم بالعربية.",
          "آلياً: faq.service.spec (يقرأ نصوص البذرة ويتحقق أن لكلٍّ منها ترجمة).",
        ],
      },
      updatedIn: "feat/i18n-faq",
    },
    {
      id: "api-code-emails-in-app-language",
      title: {
        en: "Verification-code emails in the app's language",
        ar: "رسائل رموز التحقق بالبريد بلغة التطبيق",
      },
      priority: "P2",
      story: {
        en: "Phase 5. The four code emails (sign-up verification, password reset, temporary account deactivation, adding an email) were English for everyone. They now follow the language of the app that asked for the code: Arabic and right to left by default (Arabic apps, older apps, the website), English and left to right for English apps. They also give the real validity (OTP_EXPIRY_MINUTES, 3 minutes by default; the old text always said 5), escape the user's name, and drop the old «Verify Now» button, which linked nowhere. Subjects were already in the app's language.",
        ar: "المرحلة 5. كانت رسائل الرموز الأربع (تأكيد التسجيل، إعادة تعيين كلمة المرور، تعطيل الحساب مؤقتاً، إضافة بريد) بالإنجليزية للجميع. صارت تتبع لغة التطبيق الذي طلب الرمز: بالعربية ومن اليمين إلى اليسار افتراضياً (التطبيقات العربية والقديمة والموقع)، وبالإنجليزية ومن اليسار إلى اليمين للتطبيقات الإنجليزية. وتذكر المدة الحقيقية لصلاحية الرمز (OTP_EXPIRY_MINUTES، 3 دقائق افتراضياً؛ كان النص القديم يقول 5 دائماً)، وتحمي اسم المستخدم من الوسوم، وتحذف زر «Verify Now» القديم الذي لم يكن يفتح شيئاً. وعناوين الرسائل كانت بلغة التطبيق من قبل.",
      },
      acceptanceCriteria: {
        en: [
          "Signing up with email from an Arabic app sends an Arabic, right-to-left email with the code and «الرمز صالح لمدة 3 دقائق.».",
          "The same from an English app sends it in English, left to right, with no Arabic.",
          "Password reset, deactivation and adding an email behave the same way.",
        ],
        ar: [
          "التسجيل بالبريد من تطبيق عربي يرسل رسالة عربية من اليمين إلى اليسار فيها الرمز و«الرمز صالح لمدة 3 دقائق.».",
          "والأمر نفسه من تطبيق إنجليزي يرسلها بالإنجليزية من اليسار إلى اليمين بلا عربية.",
          "وإعادة تعيين كلمة المرور والتعطيل وإضافة بريد تعمل بالطريقة نفسها.",
        ],
      },
      testScenarios: {
        en: [
          "Dev server: request each code from the Beta app in Arabic and in English to an address in MESSAGING_ALLOWLIST, and open the emails.",
          "Automated: otp-email.template.spec (both languages for all four, no Arabic in English, the name escaped).",
        ],
        ar: [
          "خادم التطوير: اطلب كل رمز من تطبيق Beta بالعربية ثم بالإنجليزية إلى بريد ضمن MESSAGING_ALLOWLIST، وافتح الرسائل.",
          "آلياً: otp-email.template.spec (اللغتان للرسائل الأربع، ولا عربية في الإنجليزية، والاسم محمي).",
        ],
      },
      updatedIn: "feat/i18n-otp-email",
    },
    {
      id: "api-messages-in-app-language-business-stories",
      title: {
        en: "API messages in the app's language: business stories",
        ar: "رسائل الواجهة البرمجية بلغة التطبيق: قصص الأعمال",
      },
      priority: "P2",
      story: {
        en: "Phase 5, business stories. An English app (X-App-Language: en) gets the business-story errors and checks in English: audiences, client lists and segments, polls, questions and answers, scheduling (including why a scheduled story couldn't be published), viewings, investment and price-drop stories, and early access. Their pushes are sent in each device's language too: someone interested, new questions, an answer, shared preferences and an expired ad with an active story. Texts that become a chat message (a details request, a private answer) stay in Arabic as before. features/business-stories is now in the coverage check, so a new message there needs its English.",
        ar: "المرحلة 5، قصص الأعمال. يتلقى التطبيق الإنجليزي (X-App-Language: en) أخطاء قصص الأعمال ورسائل التحقق فيها بالإنجليزية: الجماهير وقوائم العملاء والشرائح، والاستطلاعات، والأسئلة والأجوبة، والجدولة (ومنها سبب تعذر نشر قصة مجدولة)، والمعاينات، وقصص الاستثمار وتخفيض السعر، والوصول المبكر. وتصل إشعاراتها بلغة كل جهاز كذلك: مهتم جديد، وأسئلة جديدة، وجواب، ومشاركة التفضيلات، وإعلان منتهٍ له قصة نشطة. والنصوص التي تصير رسالة محادثة (طلب تفاصيل، جواب خاص) تبقى بالعربية كما كانت. وصار features/business-stories ضمن فحص التغطية، فكل رسالة جديدة فيه تحتاج ترجمتها الإنجليزية.",
      },
      acceptanceCriteria: {
        en: [
          "In English: scheduling a story 2 minutes ahead says «Choose a time at least 5 minutes from now»; a poll with one option says «Add at least two options».",
          "A business whose app is in English gets «New question» when a client asks on its story.",
          "In Arabic every message reads as before.",
        ],
        ar: [
          "بالإنجليزية: جدولة قصة بعد دقيقتين تقول «Choose a time at least 5 minutes from now»؛ واستطلاع بخيار واحد يقول «Add at least two options».",
          "النشاط التجاري الذي تطبيقه بالإنجليزية يتلقى «New question» حين يسأل عميل على قصته.",
          "بالعربية كل رسالة كما كانت.",
        ],
      },
      testScenarios: {
        en: [
          "Beta build, business-stories and english-language on TESTERS: as a company in English, schedule a story too soon, make a one-option poll and create two lists with the same name; from a second account ask a question on its story.",
          "Automated: api-text.coverage.spec (features/business-stories), api-text.spec.",
        ],
        ar: [
          "نسخة Beta، وbusiness-stories وenglish-language على TESTERS: بحساب شركة بالإنجليزية جدول قصة في وقت قريب جداً، وأنشئ استطلاعاً بخيار واحد، وقائمتين بالاسم نفسه؛ ومن حساب ثانٍ اسأل على قصتها.",
          "آلياً: api-text.coverage.spec (features/business-stories) وapi-text.spec.",
        ],
      },
      updatedIn: "feat/i18n-api-stories",
    },
  ],
};
