import { DocSection } from "./types";

export const admin: DocSection = {
  slug: "web-admin",
  title: { en: "Web Admin", ar: "لوحة تحكم المشرف (ويب)" },
  summary: {
    en: "Next.js system administrator dashboard (apps/web/admin, port 3005). Covers the dashboard, user management, verifications (approving companies/offices), reports, the Plans page (edits the real plans), Subscriptions & Billing (mock data), the team and roles page, the audit log, and unbuilt placeholders (Deals, Notifications, Content, Settings). Feature packages are managed through the admin API only.",
    ar: "لوحة تحكم مدير النظام (apps/web/admin، المنفذ 3005). تغطي لوحة المعلومات، إدارة المستخدمين، طلبات الاعتماد (قبول الشركات/المكاتب)، البلاغات، صفحة الباقات (تعدّل الباقات الحقيقية)، الاشتراكات والفوترة (بيانات وهمية)، وصفحة الفريق والأدوار، وسجل العمليات، والصفحات غير المبنية (الصفقات، الإشعارات، المحتوى، الإعدادات). باقات التمييز تُدار عبر واجهة الإدارة البرمجية فقط.",
  },
  stories: [
    {
      id: "admin-team-roles",
      title: {
        en: "«فريق الإدارة والأدوار»: admins and their roles; only an Owner assigns; the menu shows what a role can open",
        ar: "«فريق الإدارة والأدوار»: المشرفون وأدوارهم؛ المالك وحده يسند الأدوار؛ والقائمة تعرض ما يفتحه الدور",
      },
      priority: "P0",
      story: {
        en: "/roles is no longer an empty placeholder: it lists every admin account (name, email or phone, roles, last admin sign-in) and the nine roles with what each allows, grouped by area, sensitive rights in red. An Owner sees «تعديل الأدوار» on each admin: tick roles, «حفظ الأدوار». A non-Owner sees the page read-only (with team.view) or «لا تملك صلاحية لهذه الصفحة». Removing the last Owner is refused with the server's message. The menu item is under ادارة المنصة behind the flag `admin-v2-access`. Separately, and with no flag, the side menu now hides every page the admin's roles can't open, and such a page shows «لا تملك صلاحية لهذه الصفحة»; an admin without dashboard.view who opens / is sent to their first allowed page. Every admin at migration time is Owner, so nobody's menu changes until roles are assigned (provisional, decision D2). An account made admin later has no role and sees no page until an Owner gives one. The portal only hides: the server checks every request.",
        ar: "/roles لم تعد صفحة فارغة: تعرض كل حساب مشرف (الاسم، البريد أو الهاتف، الأدوار، آخر دخول للوحة) والأدوار التسعة وما يسمح به كل دور مجمعاً حسب المجال، والصلاحيات الحساسة بالأحمر. المالك يرى «تعديل الأدوار» لكل مشرف: يحدد الأدوار ثم «حفظ الأدوار». وغير المالك يرى الصفحة للعرض فقط (مع team.view) أو «لا تملك صلاحية لهذه الصفحة». وإزالة آخر مالك تُرفض برسالة الخادم. وبند القائمة تحت ادارة المنصة خلف المفتاح admin-v2-access. وبمعزل عن المفتاح، صارت القائمة الجانبية تخفي كل صفحة لا يفتحها دور المشرف، وتعرض تلك الصفحة «لا تملك صلاحية لهذه الصفحة»، ومن لا يملك dashboard.view ويفتح / يُنقل إلى أول صفحة متاحة له. كل مشرف وقت الترحيل صار مالكاً، فلا تتغير قائمة أحد حتى تُسند الأدوار (مؤقت حتى قرار المالك D2). والحساب الذي يصبح مشرفاً لاحقاً بلا دور ولا يفتح أي صفحة حتى يسند له المالك دوراً. اللوحة تخفي فقط، والخادم يتحقق من كل طلب.",
      },
      acceptanceCriteria: {
        en: [
          "After the migration every existing admin shows the role «المالك» and sees the same menu as before.",
          "An Owner gives an admin «مشرف المحتوى»: that admin's menu shows the account lists and البلاغات only; opening /billing shows «لا تملك صلاحية لهذه الصفحة».",
          "Unticking «المالك» from the only Owner shows «لا يمكن إزالة آخر مالك…» and nothing changes.",
          "A non-Owner never sees «تعديل الأدوار».",
          "Each role change appears in سجل العمليات (new view) as «تغيير أدوار مشرف» with before and after.",
          "With `admin-v2-access` OFF the menu has no «فريق الإدارة والأدوار».",
        ],
        ar: [
          "بعد الترحيل يظهر لكل مشرف حالي دور «المالك» ويرى القائمة نفسها كما كانت.",
          "يسند المالك لمشرف «مشرف المحتوى»: تعرض قائمته قوائم الحسابات والبلاغات فقط، وفتح /billing يعرض «لا تملك صلاحية لهذه الصفحة».",
          "إلغاء «المالك» عن المالك الوحيد يعرض «لا يمكن إزالة آخر مالك…» ولا يتغير شيء.",
          "غير المالك لا يرى «تعديل الأدوار» أبداً.",
          "كل تغيير أدوار يظهر في سجل العمليات (العرض الجديد) باسم «تغيير أدوار مشرف» مع قبل وبعد.",
          "والمفتاح admin-v2-access متوقف: لا يظهر «فريق الإدارة والأدوار» في القائمة.",
        ],
      },
      testScenarios: {
        en: [
          "admin.dev with `admin-v2-access` TESTERS (your user ID): open «فريق الإدارة والأدوار», give a second test admin «مشرف المحتوى», sign in as them in another browser and check the menu and /billing.",
          "As the only Owner, try to untick your own «المالك».",
        ],
        ar: [
          "على admin.dev والمفتاح admin-v2-access للمختبرين (معرفك): افتح «فريق الإدارة والأدوار» وأسند لمشرف تجريبي ثانٍ «مشرف المحتوى»، ثم ادخل بحسابه في متصفح آخر وتحقق من القائمة و/billing.",
          "وأنت المالك الوحيد، حاول إلغاء «المالك» عن نفسك.",
        ],
      },
      updatedIn: "feat/admin-roles-audit",
    },
    {
      id: "admin-audit-log-v2",
      title: {
        en: "سجل العمليات on the new append-only log: filters, IP, sign-ins and exports, chain check",
        ar: "سجل العمليات على السجل الجديد غير القابل للتعديل: فلاتر وIP والدخول والتصدير وفحص السلسلة",
      },
      priority: "P0",
      story: {
        en: "With `admin-v2-access` ON, /logs reads the new audit log (GET /admin/audit): number, action, who, the account, the item, the IP and the date in Kuwait time, newest first. Filters run on the server: المشرف (a list with team.view, else an id), نوع الإجراء, نوع العنصر, معرف العنصر, معرف الحساب المعني, من يوم / إلى يوم (Kuwait days, both included), «تطبيق» and «مسح». A row opens its details: the actor's roles at the time, browser, reason and the details as JSON. On top, «السجل سليم (N عملية فُحصت)» or, in red, «تنبيه: انقطاع في السجل عند العملية رقم N». New entries the old log never had: «دخول مشرف», «محاولة دخول فاشلة لمشرف», «تصدير الحسابات» (with the filters and the row count), «تغيير أدوار مشرف», «حذف حساب». Every old entry is in the new log too (copied by the migration). With the flag OFF, /logs is the old page, unchanged.",
        ar: "مع تفعيل admin-v2-access تقرأ /logs سجل التدقيق الجديد (GET /admin/audit): الرقم والإجراء والمنفذ والحساب والعنصر والـIP والتاريخ بتوقيت الكويت، الأحدث أولاً. والفلاتر على الخادم: المشرف (قائمة مع team.view وإلا المعرف)، نوع الإجراء، نوع العنصر، معرف العنصر، معرف الحساب المعني، من يوم / إلى يوم (أيام الكويت، شاملة)، ثم «تطبيق» و«مسح». والضغط على صف يفتح تفاصيله: أدوار المنفذ وقتها والمتصفح والسبب والتفاصيل بصيغة JSON. وفي الأعلى «السجل سليم (N عملية فُحصت)» أو بالأحمر «تنبيه: انقطاع في السجل عند العملية رقم N». وإدخالات جديدة لم يكن يسجلها السجل القديم: «دخول مشرف» و«محاولة دخول فاشلة لمشرف» و«تصدير الحسابات» (بالفلاتر وعدد الصفوف) و«تغيير أدوار مشرف» و«حذف حساب». وكل إدخال قديم موجود في السجل الجديد أيضاً (نسخه الترحيل). والمفتاح متوقف: /logs هي الصفحة القديمة دون تغيير.",
      },
      acceptanceCriteria: {
        en: [
          "Signing in to the admin shows «دخول مشرف» with your IP; a wrong password on an admin account shows «محاولة دخول فاشلة لمشرف».",
          "Exporting the users CSV shows «تصدير الحسابات»; its details hold the filters and rowCount.",
          "Filtering by المشرف, نوع الإجراء, or a day range returns only matching rows, with the right total.",
          "The badge reads «السجل سليم».",
          "Entries from before the migration are listed, with their original dates.",
          "An admin without audit.view sees «لا تملك صلاحية لهذه الصفحة».",
        ],
        ar: [
          "الدخول للوحة يُظهر «دخول مشرف» بالـIP، وكلمة مرور خاطئة لحساب مشرف تُظهر «محاولة دخول فاشلة لمشرف».",
          "تصدير CSV الحسابات يُظهر «تصدير الحسابات» وتفاصيله فيها الفلاتر وعدد الصفوف.",
          "الفلترة بالمشرف أو نوع الإجراء أو مدى أيام تعيد المطابق فقط بالمجموع الصحيح.",
          "الشارة تعرض «السجل سليم».",
          "الإدخالات السابقة للترحيل معروضة بتواريخها الأصلية.",
          "المشرف الذي لا يملك audit.view يرى «لا تملك صلاحية لهذه الصفحة».",
        ],
      },
      testScenarios: {
        en: [
          "admin.dev with `admin-v2-access` for you: sign out and in, export the individuals list, then filter /logs by نوع الإجراء = تصدير الحسابات and today.",
        ],
        ar: [
          "على admin.dev والمفتاح مفعّل لك: اخرج وادخل، صدّر قائمة الأفراد، ثم فلتر /logs بنوع الإجراء = تصدير الحسابات واليوم.",
        ],
      },
      updatedIn: "feat/admin-roles-audit",
    },
    {
      id: "admin-user-detail-actions-menu",
      title: {
        en: "The user page's «اجراءات» menu as in Figma, and every item works",
        ar: "قائمة «اجراءات» في صفحة المستخدم كما في فيجما، وكل بنودها تعمل",
      },
      priority: "P1",
      story: {
        en: "User details › «اجراءات» (Figma 5634:112892, owner decision D38): «ارسال اشعار», «شراء باقة», «منح ميزة استثنائية», «منح كوبون خصم», «تعطيل الحساب» and «حظر المستخدم». Each opens its dialog; suspending, banning or reactivating updates the status chip on the page at once. A suspended account shows «إعادة التفعيل» instead of «تعطيل الحساب»; a banned one shows «إلغاء حظر المستخدم».",
        ar: "تفاصيل المستخدم › «اجراءات» (فيجما 5634:112892، قرار المالك D38): «ارسال اشعار» و«شراء باقة» و«منح ميزة استثنائية» و«منح كوبون خصم» و«تعطيل الحساب» و«حظر المستخدم». كل منها يفتح نافذته؛ والإيقاف أو الحظر أو إعادة التفعيل يغيّر شارة الحالة في الصفحة فوراً. والحساب الموقوف يرى «إعادة التفعيل» بدل «تعطيل الحساب»، والمحظور يرى «إلغاء حظر المستخدم».",
      },
      acceptanceCriteria: {
        en: [
          "Every item opens a dialog; none is a dead click.",
          "After suspending, the chip reads «موقوف» without reloading the browser.",
          "«وضع علامة التوثيق» is no longer in the menu.",
        ],
        ar: [
          "كل بند يفتح نافذة؛ لا بند بلا أثر.",
          "بعد الإيقاف تصير الشارة «موقوف» دون إعادة تحميل المتصفح.",
          "لم تعد «وضع علامة التوثيق» في القائمة.",
        ],
      },
      testScenarios: {
        en: ["On a test user: send a notice, suspend, reactivate, ban, unban, from the user page."],
        ar: ["على مستخدم تجريبي: أرسل إشعاراً ثم أوقف وأعد التفعيل واحظر وألغِ الحظر، من صفحة المستخدم."],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-user-detail-exceptional-feature",
      title: {
        en: "«إضافة ميزة استثنائية» as in Figma, with featured ads",
        ar: "«إضافة ميزة استثنائية» كما في فيجما، مع إعلانات مميزة",
      },
      priority: "P1",
      story: {
        en: "User details › اجراءات › «إضافة ميزة استثنائية» (Figma 9062:138895, owner decision D37): «الاعلانات الاساسية», «الاعلانات المميزة», «عدد الصور», «مدة نشر الإعلان» (each typed or changed with the arrows), «مدة المميزات» (a future date), and the notice boxes. «إضافة المزايا» stays grey until there is something to grant. Featured ads arrive as a credit whose every ad publishes featured. Success shows «تم منح مميزات استثنائية للمستخدم “name” بنجاح.» and the page reloads; a failure shows why and keeps the drawer open. The «أولوية الظهور» and «الظهور في النتائج المميزة» switches are gone.",
        ar: "تفاصيل المستخدم › اجراءات › «إضافة ميزة استثنائية» (فيجما 9062:138895، قرار المالك D37): «الاعلانات الاساسية» و«الاعلانات المميزة» و«عدد الصور» و«مدة نشر الإعلان» (كل منها يُكتب أو يُغيَّر بالسهمين)، و«مدة المميزات» (تاريخ قادم)، وخانات الإشعار. ويبقى «إضافة المزايا» رمادياً حتى يوجد ما يُمنح. وتصل الإعلانات المميزة رصيداً كل إعلان منه يُنشر مميزاً. والنجاح يعرض «تم منح مميزات استثنائية للمستخدم “الاسم” بنجاح.» وتتحدث الصفحة؛ والفشل يعرض السبب وتبقى النافذة مفتوحة. وأُزيل مفتاحا «أولوية الظهور» و«الظهور في النتائج المميزة».",
      },
      acceptanceCriteria: {
        en: [
          "Granting 1 featured ad adds a featured credit in the user's wallet in the app; an ad published from it is featured.",
          "Only digits can be typed; the arrows never go below 0.",
          "Dates before today can't be picked.",
        ],
        ar: [
          "منح إعلان مميز واحد يضيف رصيداً مميزاً في محفظة المستخدم في التطبيق، والإعلان المنشور منه مميز.",
          "لا تُكتب إلا الأرقام، ولا ينزل السهمان تحت 0.",
          "لا يمكن اختيار تاريخ قبل اليوم.",
        ],
      },
      testScenarios: {
        en: ["Grant 1 featured ad to a test user, then publish an ad from that credit in the Beta app."],
        ar: ["امنح مستخدماً تجريبياً إعلاناً مميزاً واحداً، ثم انشر إعلاناً من ذلك الرصيد في تطبيق Beta."],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-user-detail-grant-coupon",
      title: {
        en: "«منح كوبون خصم» from a user's page",
        ar: "«منح كوبون خصم» من صفحة المستخدم",
      },
      priority: "P2",
      story: {
        en: "User details › اجراءات › «منح كوبون خصم» opens the coupon dialog (Figma 5634:112664): choose a code, tick the notices, «ارسال الكوبون» (grey until a code is chosen). Success shows «تم اضافة كوبون خصم للمستخدم “name” بنجاح.» (5634:113530). The email shows the user's name and the code as plain text, never as HTML. Keeping the grant on the code and the in-app notice come in phase 2.",
        ar: "تفاصيل المستخدم › اجراءات › «منح كوبون خصم» تفتح نافذة الكوبون (فيجما 5634:112664): اختر كوداً وحدد الإشعارات ثم «ارسال الكوبون» (رمادي حتى يُختار كود). والنجاح يعرض «تم اضافة كوبون خصم للمستخدم “الاسم” بنجاح.» (5634:113530). ويعرض البريد اسم المستخدم والكود نصاً عادياً لا HTML. أما حفظ المنح على الكود وإشعار التطبيق ففي المرحلة الثانية.",
      },
      acceptanceCriteria: {
        en: [
          "The message names the user.",
          "A user named with HTML (e.g. <b>x</b>) gets an email showing those characters, not bold text.",
        ],
        ar: [
          "تذكر الرسالة اسم المستخدم.",
          "المستخدم الذي في اسمه HTML (مثل <b>x</b>) يصله بريد يعرض الرموز كما هي لا نصاً عريضاً.",
        ],
      },
      testScenarios: {
        en: ["Grant a coupon with «البريد الالكتروني» ticked to a test user, then read the email."],
        ar: ["امنح مستخدماً تجريبياً كوبوناً مع «البريد الالكتروني»، ثم اقرأ البريد."],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-user-detail-change-plan",
      title: {
        en: "«تغيير الباقة» from a user's page, and the new plan shows at once",
        ar: "«تغيير الباقة» من صفحة المستخدم، وتظهر الباقة الجديدة فوراً",
      },
      priority: "P1",
      story: {
        en: "User details › اجراءات › «تغيير الباقة» opens the plan drawer (Figma 6105:74004 / 73916 / 73828): the user card with the current plan, the plans with their bundles (one at a time), «متى يبدأ تطبيق الباقة الجديدة؟» and the notice boxes; «اضافة الباقة» stays grey until a plan (and its bundle) is chosen. Saving shows «تم تغيير الباقة بنجاح.» and the page reloads: the header, and the users list's «الاشتراك» and plan filter, show the new plan. Starting after the current plan, the notices and the invoice come in phase 2.",
        ar: "تفاصيل المستخدم › اجراءات › «تغيير الباقة» تفتح نافذة الباقة (فيجما 6105:74004 / 73916 / 73828): بطاقة المستخدم بباقته الحالية، والباقات بحزمها (حزمة واحدة)، و«متى يبدأ تطبيق الباقة الجديدة؟» وخانات الإشعار؛ ويبقى «اضافة الباقة» رمادياً حتى تُختار باقة (وحزمتها). والحفظ يعرض «تم تغيير الباقة بنجاح.» وتتحدث الصفحة: فيظهر في الرأس، وفي عمود «الاشتراك» وفلتر الباقة في قائمة المستخدمين، الباقة الجديدة. أما البدء بعد انتهاء الباقة الحالية والإشعارات والفاتورة ففي المرحلة الثانية.",
      },
      acceptanceCriteria: {
        en: [
          "The drawer is titled «تغيير الباقة» on the user's page and «شراء باقة» in the list.",
          "After saving, the header shows the new plan without reloading the browser.",
          "The users list shows the new plan in «الاشتراك» and finds the user under that plan's filter.",
        ],
        ar: [
          "عنوان النافذة «تغيير الباقة» في صفحة المستخدم و«شراء باقة» في القائمة.",
          "بعد الحفظ يعرض الرأس الباقة الجديدة دون إعادة تحميل المتصفح.",
          "تعرض قائمة المستخدمين الباقة الجديدة في «الاشتراك» وتجد المستخدم بفلتر تلك الباقة.",
        ],
      },
      testScenarios: {
        en: ["Open a test user on the basic plan, change it to the gold plan with one bundle, then check the header and the users list."],
        ar: ["افتح مستخدماً تجريبياً على الباقة الأساسية، وغيّرها إلى الذهبية بحزمة واحدة، ثم راجع الرأس وقائمة المستخدمين."],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-user-notes-tab",
      title: {
        en: "A user's «ملاحظات» tab as in Figma; only its author edits a note",
        ar: "تبويب «ملاحظات» للمستخدم كما في فيجما؛ ولا يعدّل الملاحظة إلا كاتبها",
      },
      priority: "P2",
      story: {
        en: "User details › ملاحظات (Figma 5634:109222): the admins' internal notes on the account, newest first, each with its title, text and «author · منذ …». Write one in «اكتب ملاحظة داخلية....» and press «اضف الملاحظة». The pencil shows on your own notes only: it puts the text back in the box and the button reads «تحديث الملاحظة». The bin deletes any note after a confirmation.",
        ar: "تفاصيل المستخدم › ملاحظات (فيجما 5634:109222): ملاحظات المشرفين الداخلية على الحساب، الأحدث أولاً، لكل منها عنوانها ونصها و«الكاتب · منذ …». اكتب ملاحظة في «اكتب ملاحظة داخلية....» واضغط «اضف الملاحظة». ويظهر القلم على ملاحظاتك فقط: يعيد النص إلى المربع ويصير الزر «تحديث الملاحظة». وتحذف سلة المهملات أي ملاحظة بعد التأكيد.",
      },
      acceptanceCriteria: {
        en: [
          "A new note appears at the top with your name and «الآن».",
          "Another admin's note has no pencil, and the API refuses to edit it (403).",
          "A failed save shows the server's message under the box.",
          "With no notes, the tab shows the empty state of Figma 5634:109424 above the box.",
        ],
        ar: [
          "تظهر الملاحظة الجديدة في الأعلى باسمك و«الآن».",
          "لا قلم على ملاحظة مشرف آخر، ويرفض الخادم تعديلها (403).",
          "يظهر سبب فشل الحفظ تحت المربع.",
          "إن لم تكن هناك ملاحظات تظهر الحالة الفارغة (فيجما 5634:109424) فوق المربع.",
        ],
      },
      testScenarios: {
        en: ["Sign in as two admins, each adds a note to the same test user, then each opens that user › ملاحظات."],
        ar: ["سجّل الدخول بمشرفين، يضيف كل منهما ملاحظة للمستخدم التجريبي نفسه، ثم يفتح كل منهما ذلك المستخدم › ملاحظات."],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-user-audit-log-tab",
      title: {
        en: "A user's «السجل» tab as in Figma: what each action was about, who and when",
        ar: "تبويب «السجل» للمستخدم كما في فيجما: موضوع كل إجراء ومن قام به ومتى",
      },
      priority: "P2",
      story: {
        en: "User details › السجل (Figma 5634:107888): every admin action on the account, newest first, 10 a page: a short reference («LOG-3F2A9C»), the action with what it was about («حذف اعلان / شقة للبيع بالسالمية», «تغيير الباقة / الباقة الذهبية», «حل بلاغ / بلاغ RP-1025»), the admin («name (مشرف)», or «النظام»), «8 يوليو 2026 - 10:30 ص» and «عرض».",
        ar: "تفاصيل المستخدم › السجل (فيجما 5634:107888): كل إجراء إداري على الحساب، الأحدث أولاً، 10 في الصفحة: مرجع قصير («LOG-3F2A9C»)، والإجراء مع موضوعه («حذف اعلان / شقة للبيع بالسالمية»، «تغيير الباقة / الباقة الذهبية»، «حل بلاغ / بلاغ RP-1025»)، والمشرف («الاسم (مشرف)» أو «النظام»)، و«8 يوليو 2026 - 10:30 ص»، و«عرض».",
      },
      acceptanceCriteria: {
        en: [
          "Each row says what the action was about when there is something to name.",
          "The admin's name shows (their email when the account has no name).",
          "«عرض» opens the entry (Figma 5634:108076 / 108496 / 108752): who, why and the ad it was about; a hide entry whose ad is still hidden offers «اعادة النشر».",
          "The pager counts the real entries.",
        ],
        ar: [
          "يذكر كل صف موضوع الإجراء متى كان له ما يُسمّى.",
          "يظهر اسم المشرف (أو بريده إن لم يكن للحساب اسم).",
          "تفتح «عرض» العملية (فيجما 5634:108076 / 108496 / 108752): من قام بها ولماذا والإعلان المعني؛ وعملية الإخفاء التي ما زال إعلانها مخفياً تعرض «اعادة النشر».",
          "الصفحات تعدّ العمليات الحقيقية.",
        ],
      },
      testScenarios: {
        en: ["Hide an ad and change the plan of a test user, then open that user › السجل."],
        ar: ["أخفِ إعلاناً وغيّر باقة مستخدم تجريبي، ثم افتح ذلك المستخدم › السجل."],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-user-reports-tab",
      title: {
        en: "A user's «البلاغات» tab as in Figma: counts and report cards",
        ar: "تبويب «البلاغات» للمستخدم كما في فيجما: الأعداد وبطاقات البلاغات",
      },
      priority: "P2",
      story: {
        en: "User details › البلاغات (Figma 5634:107809): total / open / closed counts in tinted cards, then the reports against the persona three to a row: reason and number, reporter and «12 يوليو 09:30 ص», the status and (while open) the priority, and the ⋮ menu (عرض التفاصيل, اسناد لمسؤول, اغلاق البلاغ).",
        ar: "تفاصيل المستخدم › البلاغات (فيجما 5634:107809): أعداد الإجمالي والمفتوحة والمغلقة في بطاقات ملوّنة، ثم البلاغات على هذه الهوية ثلاثة في الصف: السبب والرقم، والمُبلِغ و«12 يوليو 09:30 ص»، والحالة و(ما دام مفتوحاً) الأولوية، وقائمة ⋮ (عرض التفاصيل، اسناد لمسؤول، اغلاق البلاغ).",
      },
      acceptanceCriteria: {
        en: [
          "Counts and cards match the frame at 1440px; a closed report shows only «مغلقة».",
          "A reporter with a Latin name still reads «name · date» in order.",
        ],
        ar: [
          "الأعداد والبطاقات مطابقة للإطار بعرض 1440px، والبلاغ المغلق يظهر «مغلقة» فقط.",
          "المُبلِغ باسم لاتيني يبقى «الاسم · التاريخ» بالترتيب.",
        ],
      },
      testScenarios: {
        en: ["Report a test user's ad from the app, then open that user › البلاغات."],
        ar: ["أبلغ عن إعلان مستخدم تجريبي من التطبيق، ثم افتح ذلك المستخدم › البلاغات."],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-user-invoices-coupons-tab",
      title: {
        en: "A user's «الفواتير والخصم»: invoices with discounts and printable, coupons with validity",
        ar: "«الفواتير والخصم» للمستخدم: الفواتير مع الخصم والطباعة، والكوبونات مع الصلاحية",
      },
      priority: "P2",
      story: {
        en: "User details › الفواتير والخصم (Figma 5634:107656): the persona's Buyootna invoices with amount, the discount code's share («%10 (0.9 د.ك)»), status, date and «تحميل» (prints the invoice; D35); «تصدير الكل» downloads them as CSV. «اكواد الخصم» lists the coupons granted to the account with «صالح حتى … (ينتهي خلال N أيام)» and «نشط / منتهي» from the code itself; «اضافة كوبون» grants one and the list updates. With neither, the frame's empty state (5634:109867).",
        ar: "تفاصيل المستخدم › الفواتير والخصم (فيجما 5634:107656): فواتير بيوتنا لهذه الهوية بالمبلغ وحصة كود الخصم («%10 (0.9 د.ك)») والحالة والتاريخ و«تحميل» (يطبع الفاتورة؛ D35)؛ و«تصدير الكل» ينزّلها بصيغة CSV. وتعرض «اكواد الخصم» الكوبونات الممنوحة للحساب مع «صالح حتى … (ينتهي خلال N أيام)» و«نشط / منتهي» من الكود نفسه؛ و«اضافة كوبون» تمنح كوبوناً وتتحدث القائمة. وإن لم يوجد أي منهما يظهر الوضع الفارغ كما في الإطار (5634:109867).",
      },
      acceptanceCriteria: {
        en: [
          "An invoice paid with a code shows its percent and amount off; one without shows «—».",
          "A coupon whose code ended or was used up shows «منتهي»; a live one «نشط» with days left.",
          "Granting a coupon from «اضافة كوبون» adds it to the list.",
        ],
        ar: [
          "الفاتورة المدفوعة بكود تعرض النسبة والمبلغ المخصوم، وبدونه «—».",
          "الكوبون الذي انتهى كوده أو استُنفد يظهر «منتهي»، والساري «نشط» مع الأيام المتبقية.",
          "منح كوبون من «اضافة كوبون» يضيفه إلى القائمة.",
        ],
      },
      testScenarios: {
        en: ["Buy a plan with a discount code on Beta, then open that user › الفواتير والخصم; print it; grant a coupon."],
        ar: ["اشترِ باقة بكود خصم على النسخة التجريبية، ثم افتح ذلك المستخدم › الفواتير والخصم؛ اطبع الفاتورة؛ وامنح كوبوناً."],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-user-plans-tab",
      title: {
        en: "A user's «الباقات» tab: credits per tier and plan history with usage, as in Figma",
        ar: "تبويب «الباقات» للمستخدم: الرصيد لكل فئة وسجل الباقات مع الاستهلاك، كما في فيجما",
      },
      priority: "P2",
      story: {
        en: "User details › الباقات (Figma 10700:253888): «رصيد الاعلانات» shows four cards, the free ad and each tier's ads left («اعلان مجاني / عادي / فضي / ذهبي», owner decision D36), and whether the free ad is used. «سجل الباقات» lists each bundle two to a row with its end date («منتهية في» once over), ID, a bar of the ads used and «total/used». «تصدير الكل» downloads the history.",
        ar: "تفاصيل المستخدم › الباقات (فيجما 10700:253888): يعرض «رصيد الاعلانات» أربع بطاقات، الإعلان المجاني والمتبقي من كل فئة («اعلان مجاني / عادي / فضي / ذهبي»، قرار المالك D36)، وهل استُخدم الإعلان المجاني. ويسرد «سجل الباقات» كل باقة، اثنتين في الصف، بتاريخ انتهائها («منتهية في» بعد انتهائها) ورقمها وشريط الإعلانات المستخدمة و«الإجمالي/المستخدم». و«تصدير الكل» ينزّل السجل.",
      },
      acceptanceCriteria: {
        en: [
          "The four cards show the wallet's free ad and each tier's ads left.",
          "A finished bundle shows a red full bar and «منتهية في»; an active one a navy bar of the ads used.",
          "«ترقية الباقة» opens the frame's popup (5771:124050): the persona's plans with their bundles; «شراء الباقة» needs a ticked bundle and adds its ads.",
          "Dates use Latin digits.",
        ],
        ar: [
          "تعرض البطاقات الأربع الإعلان المجاني والمتبقي من كل فئة.",
          "الباقة المنتهية بشريط أحمر ممتلئ و«منتهية في»، والفعّالة بشريط كحلي بقدر الإعلانات المستخدمة.",
          "«ترقية الباقة» تفتح نافذة الإطار (5771:124050): باقات هذه الهوية مع خيارات الشراء؛ و«شراء الباقة» تحتاج خياراً محدداً وتضيف إعلاناته.",
          "التواريخ بالأرقام اللاتينية.",
        ],
      },
      testScenarios: {
        en: ["Open a user with bundles › الباقات; post an ad on the app and check the bar and «total/used» move."],
        ar: ["افتح مستخدماً له باقات › الباقات؛ انشر إعلاناً من التطبيق وتحقق من تغيّر الشريط و«الإجمالي/المستخدم»."],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-user-service-invoices",
      title: {
        en: "A user's service invoices under الطلبات › «فواتير الخدمات», printable",
        ar: "فواتير خدمات المستخدم في الطلبات › «فواتير الخدمات»، مع الطباعة",
      },
      priority: "P2",
      story: {
        en: "In user details › الطلبات, «فواتير الخدمات» (Figma 5634:106914) lists the invoices companies sent to the persona, as the client sees them in the app: number, service, amount, and «تم الدفع في» / «بانتظار الدفع» / «متأخرة» / «ملغاة», 4 a page. «تصدير» downloads them as CSV. «تحميل» prints the invoice as the app's (company, invoice and client, service, items, totals); choose «Save as PDF» to keep a file (owner decision D35). With none, the frame's empty state (5634:107225).",
        ar: "في تفاصيل المستخدم › الطلبات، تعرض «فواتير الخدمات» (فيجما 5634:106914) الفواتير التي أرسلتها الشركات لهذه الهوية كما يراها العميل في التطبيق: الرقم والخدمة والمبلغ و«تم الدفع في» / «بانتظار الدفع» / «متأخرة» / «ملغاة»، 4 لكل صفحة. و«تصدير» ينزّلها بصيغة CSV. و«تحميل» يطبع الفاتورة كما في التطبيق (الشركة والفاتورة والعميل والخدمة والبنود والإجمالي)؛ واختر «حفظ كـ PDF» للاحتفاظ بملف (قرار المالك D35). وإن لم توجد فواتير يظهر الوضع الفارغ كما في الإطار (5634:107225).",
      },
      acceptanceCriteria: {
        en: [
          "The switch shows the invoices; the cards and the empty state match their frames.",
          "A paid invoice says «تم الدفع في: date»; a cancelled one «ملغاة» with the amount struck through.",
          "«تحميل» opens the print dialog with the invoice's company, client, items and totals.",
        ],
        ar: [
          "يعرض المفتاح الفواتير، والبطاقات والوضع الفارغ مطابقة لإطاراتها.",
          "الفاتورة المدفوعة تقول «تم الدفع في: التاريخ»، والملغاة «ملغاة» مع شطب المبلغ.",
          "«تحميل» يفتح نافذة الطباعة بشركة الفاتورة وعميلها وبنودها وإجماليها.",
        ],
      },
      testScenarios: {
        en: ["On dev, have a company send an invoice to a test client, then open that client › الطلبات › فواتير الخدمات › تحميل."],
        ar: ["على بيئة التطوير اجعل شركة ترسل فاتورة لعميل تجريبي، ثم افتح ذلك العميل › الطلبات › فواتير الخدمات › تحميل."],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-user-requests-tab",
      title: {
        en: "A user's requests: real offers, companies and paging, as in Figma",
        ar: "طلبات المستخدم: عروض وشركات حقيقية وصفحات، كما في فيجما",
      },
      priority: "P1",
      story: {
        en: "User details › الطلبات (Figma 5634:106684): filter by النوع (خاص / عام) and الحالة, «تصدير» downloads the filtered list as CSV, and the pager shows 8 a page with the real count. Each row shows the number of offers for a general request («ـــــــ» for a private one) and «منذ ساعتين» within a day. «عرض» opens the request (5634:109931 / 110224): مجال التخصص, نوع الخدمة, نطاق السعر, الموقع, آخر تحديث, عدد العروض; the company a private request went to, or the companies that sent an offer, each opening that company's account; the description and the photos.",
        ar: "تفاصيل المستخدم › الطلبات (فيجما 5634:106684): تصفية حسب النوع (خاص / عام) والحالة، و«تصدير» ينزّل القائمة المصفّاة بصيغة CSV، والصفحات 8 طلبات لكل صفحة بالعدد الحقيقي. ويعرض كل صف عدد العروض للطلب العام («ـــــــ» للخاص) و«منذ ساعتين» خلال اليوم. وتفتح «عرض» الطلب (5634:109931 / 110224): مجال التخصص ونوع الخدمة ونطاق السعر والموقع وآخر تحديث وعدد العروض؛ والشركة التي أُرسل لها الطلب الخاص، أو الشركات التي قدّمت عروضاً، وكلٌّ يفتح حساب تلك الشركة؛ ثم الوصف والصور.",
      },
      acceptanceCriteria: {
        en: [
          "The list, menus and both sheets match their frames at 1440px.",
          "A general request with two offers shows 2 in the list and lists both companies in its sheet.",
          "The pager counts the real requests; «تصدير» downloads exactly the filtered rows.",
        ],
        ar: [
          "القائمة والقوائم المنسدلة والنافذتان مطابقة لإطاراتها بعرض 1440px.",
          "الطلب العام الذي له عرضان يظهر 2 في القائمة وتُدرج الشركتان في نافذته.",
          "الصفحات تعدّ الطلبات الحقيقية، و«تصدير» ينزّل الصفوف المصفّاة نفسها.",
        ],
      },
      testScenarios: {
        en: [
          "Open an individual with requests › الطلبات; filter عام + تم الرد, export, and open a general request with offers; click a company's link.",
        ],
        ar: [
          "افتح فرداً له طلبات › الطلبات؛ صفِّ عام + تم الرد، وصدّر، وافتح طلباً عاماً له عروض؛ واضغط رابط إحدى الشركات.",
        ],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-hidden-ad-details",
      title: {
        en: "A hidden ad's sheet shows who hid it, when and why",
        ar: "نافذة الإعلان المخفي تعرض من أخفاه ومتى ولماذا",
      },
      priority: "P2",
      story: {
        en: "In a user's ads, «عرض التفاصيل» on a hidden ad (Figma 5634:111577) starts with a blue box: the hide date, the admin («name (مشرف)») and the reason typed in the hide dialog («—» when none). The only button is «اعادة النشر», which opens the republish dialog. An ad its owner hid has no admin entry, so it shows no box.",
        ar: "في إعلانات المستخدم، تبدأ «عرض التفاصيل» لإعلان مخفي (فيجما 5634:111577) بمربع أزرق: تاريخ الإخفاء والمشرف («الاسم (مشرف)») والسبب المكتوب في نافذة الإخفاء («—» إن لم يُكتب). والزر الوحيد «اعادة النشر» ويفتح نافذة إعادة النشر. أما الإعلان الذي أخفاه مالكه فليس له سجل إدارة، فلا يظهر له مربع.",
      },
      acceptanceCriteria: {
        en: [
          "After an admin hides an ad with a reason, its sheet shows the date, «name (مشرف)» and that reason.",
          "The footer has only «اعادة النشر».",
        ],
        ar: [
          "بعد أن يخفي مشرف إعلاناً مع سبب، تعرض نافذته التاريخ و«الاسم (مشرف)» وذلك السبب.",
          "في أسفل النافذة زر «اعادة النشر» فقط.",
        ],
      },
      testScenarios: {
        en: ["Hide a test ad with a reason, open its details, then «اعادة النشر»."],
        ar: ["أخفِ إعلاناً تجريبياً مع سبب، وافتح تفاصيله، ثم «اعادة النشر»."],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-user-deleted-ads",
      title: {
        en: "Ads an admin deleted stay visible under «محذوف» with who, when and why",
        ar: "الإعلانات التي حذفتها الإدارة تبقى ظاهرة في «محذوف» مع من حذفها ومتى ولماذا",
      },
      priority: "P1",
      story: {
        en: "When an admin deletes an ad (from the user's ads or a report), the ad is still removed from the app, but a copy is kept. In the user's details › الاعلانات › «محذوف» it shows with the «محذوف» badge; its sheet (Figma 5634:111393) starts with the delete date, the admin («name (مشرف)») and the reason («—» when none was typed), then the ad as it was, with no action buttons (owner decision D34). Deleted ads don't count in «الكل» or in the header's ad count. Only deletes made after this release appear; an owner's own delete keeps no copy.",
        ar: "عندما تحذف الإدارة إعلاناً (من إعلانات المستخدم أو من بلاغ) يُزال من التطبيق كما كان، لكن تُحفظ نسخة منه. وفي تفاصيل المستخدم › الاعلانات › «محذوف» يظهر بشارة «محذوف»؛ وتبدأ نافذته (فيجما 5634:111393) بتاريخ الحذف والمشرف («الاسم (مشرف)») والسبب («—» إن لم يُكتب)، ثم الإعلان كما كان، بلا أزرار (قرار المالك D34). ولا تُحسب الإعلانات المحذوفة في «الكل» ولا في عدد الإعلانات أعلى الصفحة. وتظهر فقط عمليات الحذف بعد هذا الإصدار؛ وحذف المالك لإعلانه لا يحفظ نسخة.",
      },
      acceptanceCriteria: {
        en: [
          "Deleting an ad with a reason moves it from «الكل» to «محذوف» and lowers the header's ad count.",
          "Its sheet shows the delete date, «admin name (مشرف)» and the reason, and has no buttons.",
          "The deleted ad no longer shows in the app.",
        ],
        ar: [
          "حذف إعلان مع سبب ينقله من «الكل» إلى «محذوف» ويُنقص عدد الإعلانات أعلى الصفحة.",
          "تعرض نافذته تاريخ الحذف و«اسم المشرف (مشرف)» والسبب، بلا أزرار.",
          "لا يعود الإعلان المحذوف ظاهراً في التطبيق.",
        ],
      },
      testScenarios: {
        en: [
          "On dev, delete a test user's ad with a reason, open «محذوف» › عرض التفاصيل, and check the app no longer shows the ad.",
        ],
        ar: [
          "على بيئة التطوير احذف إعلان مستخدم تجريبي مع سبب، وافتح «محذوف» › عرض التفاصيل، وتحقق أن التطبيق لم يعد يعرض الإعلان.",
        ],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-ad-actions-notify-owner",
      title: {
        en: "Delete, hide and republish an ad with a reason and an optional notice to the owner",
        ar: "حذف الإعلان وإخفاؤه وإعادة نشره مع سبب وإشعار اختياري للمالك",
      },
      priority: "P1",
      story: {
        en: "From a user's ad card or ad sheet, «حذف», «اخفاء» and «اعادة النشر» open the dialogs of Figma 5634:112538 / 112642 / 112702. The reason (optional) is kept in the admin log. Ticking «البريد الالكتروني.» emails the owner and «داخل التطبيق.» sends an in-app notice with a push, each naming the ad's number and the reason; nothing is sent when no box is ticked (owner decision D33). If the action fails the dialog stays open and shows why. «اعادة النشر» shows a hidden ad again, or puts an ended or closed ad back live.",
        ar: "من بطاقة إعلان المستخدم أو نافذته، تفتح «حذف» و«اخفاء» و«اعادة النشر» نوافذ فيجما 5634:112538 / 112642 / 112702. يُحفظ السبب (اختياري) في سجل الإدارة. وتحديد «البريد الالكتروني.» يرسل بريداً للمالك، و«داخل التطبيق.» يرسل إشعاراً داخل التطبيق مع تنبيه على الجوال، وكلاهما يذكر رقم الإعلان والسبب؛ ولا يُرسل شيء إن لم يُحدَّد أي خيار (قرار المالك D33). وإن فشل الإجراء تبقى النافذة مفتوحة وتعرض السبب. و«اعادة النشر» تُظهر الإعلان المخفي، أو تعيد الإعلان المنتهي أو المغلق إلى النشر.",
      },
      acceptanceCriteria: {
        en: [
          "The three dialogs match their frames at 1440px.",
          "Hide with «داخل التطبيق.» ticked: the owner gets «تم إخفاء إعلانك» with the reason; the log has PROPERTY_HIDDEN with the reason.",
          "Republish and delete send «تمت إعادة نشر إعلانك» / «تم حذف إعلانك» on the ticked channels only.",
          "With no box ticked the owner gets nothing.",
          "A failed action keeps the dialog open with the error.",
        ],
        ar: [
          "النوافذ الثلاث مطابقة لإطاراتها بعرض 1440px.",
          "الإخفاء مع تحديد «داخل التطبيق.»: يصل المالك «تم إخفاء إعلانك» مع السبب، ويُسجَّل PROPERTY_HIDDEN مع السبب.",
          "إعادة النشر والحذف ترسلان «تمت إعادة نشر إعلانك» / «تم حذف إعلانك» على الخيارات المحددة فقط.",
          "إن لم يُحدَّد أي خيار لا يصل المالك شيء.",
          "إن فشل الإجراء تبقى النافذة مفتوحة مع رسالة الخطأ.",
        ],
      },
      testScenarios: {
        en: [
          "On Beta, hide a test user's ad with a reason and «داخل التطبيق.»; check the notice on that user's phone, then «اعادة النشر» it.",
          "Delete a test ad with «البريد الالكتروني.» ticked; check the owner's inbox.",
        ],
        ar: [
          "على النسخة التجريبية أخفِ إعلان مستخدم تجريبي مع سبب و«داخل التطبيق.»، وتحقق من الإشعار على جواله، ثم «اعادة النشر».",
          "احذف إعلاناً تجريبياً مع تحديد «البريد الالكتروني.»، وتحقق من بريد المالك.",
        ],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-ad-reports-tab",
      title: {
        en: "Reports on an ad: list, details, assign and close, as in Figma",
        ar: "بلاغات الإعلان: القائمة والتفاصيل والإسناد والإغلاق كما في فيجما",
      },
      priority: "P1",
      story: {
        en: "In a user's ad sheet › البلاغات (Figma 5634:111940): counts (total, open, closed) and one card per report with its number, reason, reporter, time and chips (status, then priority while open). The ⋮ menu has «عرض التفاصيل», «اسناد لمسؤول» and «اغلاق البلاغ». Details (5634:112267) show the reporter (email and phone when known, and a link that opens their account), the reason and the details, with «اسناد لمسؤل», «اغلاق البلاغ» and «حذف الاعلان». «اسناد البلاغ» (5634:112746) lets you type a name or email to find the admin; the email shows under each name until admins get job titles (D31). Closing a report shows a toast without «تراجع» (D32). The mobile app can't report a listing yet, so on real data this tab is empty.",
        ar: "في نافذة إعلان المستخدم › البلاغات (فيجما 5634:111940): الأعداد (الإجمالي والمفتوحة والمغلقة) وبطاقة لكل بلاغ برقمه وسببه ومقدّمه ووقته والشارات (الحالة ثم الأولوية ما دام مفتوحاً). وفي قائمة ⋮: «عرض التفاصيل» و«اسناد لمسؤول» و«اغلاق البلاغ». وتعرض التفاصيل (5634:112267) مقدّم البلاغ (البريد والهاتف إن وُجدا، ورابطاً يفتح حسابه) والسبب والتفاصيل، مع «اسناد لمسؤل» و«اغلاق البلاغ» و«حذف الاعلان». وفي «اسناد البلاغ» (5634:112746) تكتب اسم المشرف أو بريده للبحث عنه؛ ويظهر البريد تحت كل اسم حتى تُضاف المسميات الوظيفية للمشرفين (D31). وإغلاق البلاغ يُظهر رسالة نجاح بلا «تراجع» (D32). لا يستطيع التطبيق الإبلاغ عن إعلان بعد، لذا يكون هذا التبويب فارغاً على البيانات الحقيقية.",
      },
      acceptanceCriteria: {
        en: [
          "The list, menu, details, assign dialog and toast match their frames at 1440px.",
          "Assigning an admin saves it and shows «تم اسناد البلاغ إلى … بنجاح.».",
          "Closing a report moves it from open to closed in the counts and on its card.",
          "A closed report can't be closed again (the menu item and button are disabled).",
        ],
        ar: [
          "القائمة والقائمة المنسدلة والتفاصيل ونافذة الإسناد والرسالة مطابقة لإطاراتها بعرض 1440px.",
          "إسناد مشرف يُحفظ وتظهر «تم اسناد البلاغ إلى … بنجاح.».",
          "إغلاق بلاغ ينقله من المفتوحة إلى المغلقة في الأعداد وعلى بطاقته.",
          "لا يمكن إغلاق بلاغ مغلق مرة أخرى (العنصر والزر معطّلان).",
        ],
      },
      testScenarios: {
        en: [
          "On dev, add a PROPERTY report for one of the user's ads (no app flow yet), open the ad › البلاغات › ⋮ › اسناد لمسؤول, type part of an admin's email, pick them, «اسناد الاعلان».",
          "⋮ › عرض التفاصيل › «اغلاق البلاغ»: the toast shows and the counts change; the arrow at the top goes back to the list.",
        ],
        ar: [
          "على بيئة التطوير أضف بلاغاً من نوع PROPERTY لأحد إعلانات المستخدم (لا يوجد مسار في التطبيق بعد)، ثم افتح الإعلان › البلاغات › ⋮ › اسناد لمسؤول، واكتب جزءاً من بريد مشرف، واختره، ثم «اسناد الاعلان».",
          "⋮ › عرض التفاصيل › «اغلاق البلاغ»: تظهر الرسالة وتتغير الأعداد؛ والسهم في الأعلى يعيد إلى القائمة.",
        ],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-user-ads-tab",
      title: {
        en: "A user's ads tab and ad sheet, as in Figma",
        ar: "تبويب إعلانات المستخدم ونافذة الإعلان كما في فيجما",
      },
      priority: "P1",
      story: {
        en: "User details › الاعلانات (Figma 5634:106609): the free-ad note and three credits (free ad, «رصيد الاعلانات الاساسية», «الاعلانات المميزة»), filters «الكل / نشطة / مميزة / مخفية / محذوف» (owner decision D27), and ad cards with photos, area, location, date, «مهتم», views and price. Badges: «نشط», «مخفي», «مؤرشف» (ended or closed), «محذوف». Buttons by state (D29): active = «عرض التفاصيل», «اخفاء», «تمييز» if not featured (D28), copy and delete; hidden = «اعادة النشر» (shows it again); archived = «اعادة النشر»; deleted = details only. «عرض التفاصيل» opens the 500px sheet (5634:111218 sale, 5634:106271 rent with expenses and conditions, 5634:111763 exchange with «المطلوب»). Featured ads left, bundle totals and the deleted list come in phase 2 (D27, D30); until then they show «—» or 0.",
        ar: "تفاصيل المستخدم › الاعلانات (فيجما 5634:106609): ملاحظة الإعلان المجاني وثلاث بطاقات رصيد (الإعلان المجاني، «رصيد الاعلانات الاساسية»، «الاعلانات المميزة»)، وفلاتر «الكل / نشطة / مميزة / مخفية / محذوف» (قرار المالك D27)، وبطاقات الإعلانات بالصور والمساحة والموقع والتاريخ و«مهتم» والمشاهدات والسعر. الشارات: «نشط»، «مخفي»، «مؤرشف» (منتهٍ أو مغلق)، «محذوف». والأزرار حسب الحالة (D29): النشط = «عرض التفاصيل» و«اخفاء» و«تمييز» إن لم يكن مميزاً (D28) والنسخ والحذف؛ المخفي = «اعادة النشر» (يُظهره)؛ المؤرشف = «اعادة النشر»؛ المحذوف = التفاصيل فقط. ويفتح «عرض التفاصيل» نافذة بعرض 500px (5634:111218 للبيع، و5634:106271 للإيجار بالمصاريف والشروط، و5634:111763 للبدل مع «المطلوب»). أما المتبقي من الإعلانات المميزة وإجمالي الحزم وقائمة المحذوف ففي المرحلة الثانية (D27، D30)؛ وحتى ذلك تظهر «—» أو 0.",
      },
      acceptanceCriteria: {
        en: [
          "The tab matches Figma 5634:106609 at 1440px; each card state matches its frame.",
          "The sheet matches the sale, rent and exchange frames.",
          "Hiding an ad moves it to «مخفية»; «اعادة النشر» brings it back to «نشطة».",
          "With no ads (or none in a filter) the tab shows the frame's empty state (5634:111211); an ad with no reports shows 5634:112517.",
          "The sheet no longer says «مجاني» for every ad.",
        ],
        ar: [
          "التبويب مطابق لفيجما 5634:106609 بعرض 1440px، وكل حالة بطاقة مطابقة لإطارها.",
          "النافذة مطابقة لإطارات البيع والإيجار والبدل.",
          "إخفاء إعلان ينقله إلى «مخفية»، و«اعادة النشر» تعيده إلى «نشطة».",
          "عند عدم وجود إعلانات (أو لا شيء في فلتر) يظهر في التبويب الوضع الفارغ كما في الإطار (5634:111211)؛ والإعلان بلا بلاغات يظهر كما في 5634:112517.",
          "لم تعد النافذة تقول «مجاني» لكل إعلان.",
        ],
      },
      testScenarios: {
        en: [
          "Open a user with ads › الاعلانات › اخفاء on an active ad › اخفاء الاعلان: the badge says «مخفي» and the counts move; then «اعادة النشر»: back to «نشط».",
          "عرض التفاصيل on a rent ad and on an exchange ad: the rent boxes and «المطلوب» show as the frames.",
        ],
        ar: [
          "افتح مستخدماً له إعلانات › الاعلانات › اخفاء على إعلان نشط › اخفاء الاعلان: تصبح الشارة «مخفي» وتتغير الأعداد؛ ثم «اعادة النشر»: يعود «نشط».",
          "عرض التفاصيل لإعلان إيجار ولإعلان بدل: تظهر مربعات الإيجار و«المطلوب» كما في الإطارات.",
        ],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-user-profile",
      title: {
        en: "An individual's details page header and overview, as in Figma",
        ar: "رأس صفحة تفاصيل الفرد ونظرته العامة كما في فيجما",
      },
      priority: "P1",
      story: {
        en: "الأفراد › a user opens the details page (Figma 5634:106480, cards 10749:192713): breadcrumb «إدارة الحسابات › الأفراد › name», «العودة», the name with status and «الباقة …» chips, the email, «اجراءات», then five stats in a row (الاعلانات, العقارات المباعة, الطلبات, التقييم, البلاغات from the right) above the header's line, the tabs, «البيانات الاساسية» in two columns and «معلومات النشاط» (تاريخ الانضمام, اخر تسجيل دخول, آخر نشاط), with light-yellow icon squares (owner decision D25). «رقم الواتس اب» shows the user's WhatsApp number, or their phone when none is set (D26). For an office or company identity the breadcrumb names its list.",
        ar: "الأفراد › مستخدم يفتح صفحة التفاصيل (فيجما 5634:106480، والبطاقات 10749:192713): المسار «إدارة الحسابات › الأفراد › الاسم»، و«العودة»، والاسم مع شارتي الحالة و«الباقة …»، والبريد، و«اجراءات»، ثم خمس إحصاءات في صف (الاعلانات، العقارات المباعة، الطلبات، التقييم، البلاغات من اليمين) فوق خط الرأس، ثم التبويبات، و«البيانات الاساسية» في عمودين، و«معلومات النشاط» (تاريخ الانضمام، اخر تسجيل دخول، آخر نشاط) بمربعات أيقونات صفراء فاتحة (قرار المالك D25). ويُظهر «رقم الواتس اب» رقم واتساب المستخدم، أو هاتفه إن لم يُحدد (D26). ولهوية مكتب أو شركة يذكر المسار قائمتها.",
      },
      acceptanceCriteria: {
        en: [
          "The page matches Figma 5634:106480 at 1440px (header rows on the frame's positions, cards within a few px).",
          "The stats run الاعلانات → البلاغات from the right, inside the header.",
          "A user without a WhatsApp number shows the phone under «رقم الواتس اب».",
        ],
        ar: [
          "الصفحة مطابقة لفيجما 5634:106480 بعرض 1440px (صفوف الرأس في مواضع الإطار، والبطاقات بفارق بكسلات قليلة).",
          "الإحصاءات من اليمين: الاعلانات ثم … البلاغات، داخل الرأس.",
          "مستخدم بلا رقم واتساب يظهر هاتفه تحت «رقم الواتس اب».",
        ],
      },
      testScenarios: {
        en: [
          "الأفراد › open a user: compare the page with the Figma frame; long emails are not cut at the bottom.",
          "Open an account that also has an office identity: the identity switcher shows; pick the office: the breadcrumb says «المكاتب العقارية».",
        ],
        ar: [
          "الأفراد › افتح مستخدماً: قارن الصفحة بإطار فيجما؛ ولا تُقص البريدات الطويلة من الأسفل.",
          "افتح حساباً له هوية مكتب أيضاً: يظهر مبدّل الهويات؛ اختر المكتب: يذكر المسار «المكاتب العقارية».",
        ],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-grant-coupon",
      title: {
        en: "Grant a coupon to one user or to selected users, as in Figma",
        ar: "منح كوبون خصم لمستخدم أو لمستخدمين محددين كما في فيجما",
      },
      priority: "P1",
      story: {
        en: "Row ⋮ › «اضافة كوبون خصم» opens «منح كوبون خصم» (Figma 5634:71560, list 5634:71598): pick a coupon (name over code), tick email / in-app notices, then «ارسال الكوبون», grey until a coupon is chosen. Selecting rows shows a new «منح كوبون خصم» button in the selected-rows bar (owner decision D24) that opens the group version (5634:71641 / 5634:71685) with «تم تحديد N مستخدمًا», «عرض القائمة» / «اخفاء القائمة», and a remove button on each user. On success: «تم اضافة كوبون خصم للمستخدم “…” بنجاح.» (5634:72196). If the grant fails the dialog stays open and shows the reason; it no longer says «بنجاح». The admin no longer shows made-up coupons when the list fails. Today the list is three fixed codes; the real codes from «أكواد الخصم», usable only by the chosen users (D22, D23), come in phase 2.",
        ar: "قائمة ⋮ › «اضافة كوبون خصم» تفتح «منح كوبون خصم» (فيجما 5634:71560، والقائمة 5634:71598): اختر كوبوناً (الاسم فوق الكود)، وحدد إشعار البريد / داخل التطبيق، ثم «ارسال الكوبون» الذي يبقى رمادياً حتى يُختار كوبون. وعند تحديد صفوف يظهر زر جديد «منح كوبون خصم» في شريط التحديد (قرار المالك D24) يفتح نسخة المجموعة (5634:71641 / 5634:71685) مع «تم تحديد N مستخدمًا» و«عرض القائمة» / «اخفاء القائمة» وزر إزالة لكل مستخدم. وعند النجاح: «تم اضافة كوبون خصم للمستخدم “…” بنجاح.» (5634:72196). وإن فشل المنح تبقى النافذة مفتوحة وتُظهر السبب، ولم تعد تقول «بنجاح». ولم تعد لوحة الإدارة تعرض كوبونات مختلقة حين تفشل القائمة. واليوم القائمة ثلاثة أكواد ثابتة؛ أما الأكواد الحقيقية من «أكواد الخصم» والصالحة للمستخدمين المختارين فقط (D22، D23) ففي المرحلة الثانية.",
      },
      acceptanceCriteria: {
        en: [
          "The single dialog matches Figma 5634:71560 / 5634:71598 at 1440px.",
          "The group dialog matches 5634:71641 (list hidden) and 5634:71685 (list shown).",
          "The selected-rows bar has «منح كوبون خصم» and it opens the group dialog.",
          "A failed grant keeps the dialog open with the reason; no success message.",
        ],
        ar: [
          "النافذة الفردية مطابقة لفيجما 5634:71560 / 5634:71598 بعرض 1440px.",
          "نافذة المجموعة مطابقة لـ 5634:71641 (القائمة مخفية) و5634:71685 (القائمة ظاهرة).",
          "في شريط التحديد زر «منح كوبون خصم» ويفتح نافذة المجموعة.",
          "عند فشل المنح تبقى النافذة مفتوحة مع السبب، ولا رسالة نجاح.",
        ],
      },
      testScenarios: {
        en: [
          "الأفراد › ⋮ › اضافة كوبون خصم › choose a coupon › ارسال الكوبون: the dialog closes and the success message names the user.",
          "Tick 3 rows › منح كوبون خصم › عرض القائمة › remove one user: the count drops to 2; send: «تم اضافة كوبون خصم لـ 2 مستخدمين بنجاح.».",
          "With the API stopped, send a coupon: the dialog stays open with an error.",
        ],
        ar: [
          "الأفراد › ⋮ › اضافة كوبون خصم › اختر كوبوناً › ارسال الكوبون: تُغلق النافذة وتذكر رسالة النجاح اسم المستخدم.",
          "حدد 3 صفوف › منح كوبون خصم › عرض القائمة › أزل مستخدماً: ينخفض العدد إلى 2؛ ثم أرسل: «تم اضافة كوبون خصم لـ 2 مستخدمين بنجاح.».",
          "مع إيقاف الخادم، أرسل كوبوناً: تبقى النافذة مفتوحة مع رسالة خطأ.",
        ],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-reset-password",
      title: {
        en: "Reset a user's password from the list, as in Figma",
        ar: "إعادة تعيين كلمة مرور المستخدم من القائمة كما في فيجما",
      },
      priority: "P2",
      story: {
        en: "Row ⋮ › «إعادة تعيين كلمة المرور» opens Figma 5634:71538: the user's email, the 60-minute note, and «إرسال رابط إعادة تعيين», which emails a reset link. «آخر تغيير لكلمة المرور» appears once the API sends when the password last changed (phase 2); the old fixed «منذ 3 شهور» is gone. A user with only a phone sees the phone and «إلى رقم هاتفه»; the button stays grey with «الإرسال برسالة نصية غير متاح بعد.» until the SMS link (owner decision D4a) is built in phase 2.",
        ar: "قائمة ⋮ › «إعادة تعيين كلمة المرور» تفتح فيجما 5634:71538: بريد المستخدم وملاحظة الستين دقيقة و«إرسال رابط إعادة تعيين» الذي يرسل رابطاً بالبريد. وتظهر «آخر تغيير لكلمة المرور» حين يرسل الخادم موعد آخر تغيير (المرحلة الثانية)؛ وأُزيلت «منذ 3 شهور» الثابتة. ومن له هاتف فقط يرى هاتفه و«إلى رقم هاتفه»، ويبقى الزر رمادياً مع «الإرسال برسالة نصية غير متاح بعد.» حتى يُبنى رابط الرسائل النصية (قرار المالك D4a) في المرحلة الثانية.",
      },
      acceptanceCriteria: {
        en: [
          "The dialog matches Figma 5634:71538 at 1440px for a user with an email.",
          "A phone-only user sees the phone and a disabled button with the SMS note.",
          "No made-up «آخر تغيير» date is shown.",
        ],
        ar: [
          "النافذة مطابقة لفيجما 5634:71538 بعرض 1440px لمستخدم له بريد.",
          "من له هاتف فقط يرى هاتفه وزراً معطلاً مع ملاحظة الرسائل النصية.",
          "لا يظهر تاريخ «آخر تغيير» مختلق.",
        ],
      },
      testScenarios: {
        en: [
          "الأفراد › ⋮ on a user with an email › إعادة تعيين كلمة المرور › إرسال رابط إعادة تعيين: the success message names the email, and the link arrives.",
          "⋮ on a phone-only user › إعادة تعيين كلمة المرور: the phone shows and the button is grey.",
        ],
        ar: [
          "الأفراد › ⋮ عند مستخدم له بريد › إعادة تعيين كلمة المرور › إرسال رابط إعادة تعيين: رسالة النجاح تذكر البريد ويصل الرابط.",
          "⋮ عند مستخدم له هاتف فقط › إعادة تعيين كلمة المرور: يظهر الهاتف والزر رمادي.",
        ],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-buy-plan",
      title: {
        en: "«شراء باقة» drawer as in Figma: plan, bundle, when it starts, notices",
        ar: "لوحة «شراء باقة» كما في فيجما: الباقة والحزمة وموعد البدء والإشعارات",
      },
      priority: "P1",
      story: {
        en: "Row ⋮ › «شراء باقة» (and the details page's change-plan button) opens a drawer on the right (Figma 5634:71036, 5634:70967, 5634:70898): the user's name, email, type and current plan (a grey chip, or «ـــــــ»), the individual plans with their bundles (one at a time, D15), «متى يبدأ تطبيق الباقة الجديدة؟» (فورا / بعد الانتهاء من الباقة الحالية) and «ارسال اشعار للمستخدم عبر :» email / in-app. «اضافة الباقة» stays grey until a plan and, for a plan sold in bundles, a bundle are chosen. It gives the plan with the bundle's ads and shows «تم تغيير الباقة بنجاح.». No «طريقة تطبيق الباقة» here (owner decision D21). Today the plan starts at once with no invoice; the D1 payment choice, starting after the current plan and the notices come in phase 2.",
        ar: "قائمة ⋮ › «شراء باقة» (وزر تغيير الباقة في صفحة المستخدم) تفتح لوحة على اليمين (فيجما 5634:71036 و5634:70967 و5634:70898): اسم المستخدم وبريده ونوعه وباقته الحالية (شارة رمادية أو «ـــــــ»)، وباقات الأفراد بحزمها (حزمة واحدة، D15)، و«متى يبدأ تطبيق الباقة الجديدة؟» (فورا / بعد الانتهاء من الباقة الحالية)، و«ارسال اشعار للمستخدم عبر :» البريد / داخل التطبيق. ويبقى «اضافة الباقة» رمادياً حتى تُختار باقة، وحزمة إن كانت الباقة تُباع بحزم. ويعطي الباقة مع إعلانات الحزمة ويُظهر «تم تغيير الباقة بنجاح.». ولا «طريقة تطبيق الباقة» هنا (قرار المالك D21). واليوم تبدأ الباقة فوراً دون فاتورة؛ أما اختيار الدفع D1 والبدء بعد الباقة الحالية والإشعارات ففي المرحلة الثانية.",
      },
      acceptanceCriteria: {
        en: [
          "The drawer opens on the right and matches the three Figma frames at 1440px.",
          "Choosing a plan opens its bundles; «اضافة الباقة» is enabled only once a bundle is ticked.",
          "After «اضافة الباقة» the row shows the new plan and the message matches Figma 5634:71105.",
        ],
        ar: [
          "تُفتح اللوحة على اليمين ومطابقة لإطارات فيجما الثلاثة بعرض 1440px.",
          "اختيار باقة يفتح حزمها؛ و«اضافة الباقة» لا يُفعَّل إلا بعد اختيار حزمة.",
          "بعد «اضافة الباقة» يظهر الصف بالباقة الجديدة والرسالة مطابقة لفيجما 5634:71105.",
        ],
      },
      testScenarios: {
        en: [
          "الأفراد › ⋮ › شراء باقة › الباقة الذهبية: the button stays grey; tick باقة 1 اعلان › اضافة الباقة: the row reads الذهبية.",
          "Open the drawer for a user with a plan: «الباقة الحالية» shows it as a grey chip.",
        ],
        ar: [
          "الأفراد › ⋮ › شراء باقة › الباقة الذهبية: يبقى الزر رمادياً؛ اختر باقة 1 اعلان › اضافة الباقة: يظهر الصف بالذهبية.",
          "افتح اللوحة لمستخدم له باقة: تظهر «الباقة الحالية» شارة رمادية.",
        ],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-ban-unban",
      title: {
        en: "Ban a user and lift the ban, with a confirmation each way",
        ar: "حظر المستخدم ورفع الحظر، مع تأكيد في الحالتين",
      },
      priority: "P1",
      story: {
        en: "Row ⋮ › «حظر المستخدم» opens Figma 5634:70377: a warning that names the user and, when they have a paid plan, «الباقة …» (plus «ينتهي في …» once the API sends the end date), an optional reason, «ارسال اشعار للمستخدم عبر البريد الالكتروني.» and «منع إنشاء حساب جديد بنفس البريد.», both unticked. «حظر المستخدم» sets the account to محظور. On a banned account the menu shows «إلغاء حظر المستخدم», which now asks first (owner decision D20) in the reactivate dialog's design, and sets it back to نشط. Today the API saves only the status; the reason, the email, blocking a new account and freezing the plan (D19: days stop, ads hidden, given back on unban) come in phase 2.",
        ar: "قائمة ⋮ › «حظر المستخدم» تفتح فيجما 5634:70377: تحذير باسم المستخدم، ومع باقة مدفوعة «الباقة …» (و«ينتهي في …» حين يرسل الخادم تاريخ الانتهاء)، وسبب اختياري، و«ارسال اشعار للمستخدم عبر البريد الالكتروني.» و«منع إنشاء حساب جديد بنفس البريد.» غير مفعّلين. و«حظر المستخدم» يجعل الحساب محظوراً. وفي الحساب المحظور تُظهر القائمة «إلغاء حظر المستخدم» التي تطلب التأكيد الآن (قرار المالك D20) بتصميم نافذة إعادة التفعيل، وتعيده نشطاً. واليوم يحفظ الخادم الحالة فقط؛ أما السبب والبريد ومنع الحساب الجديد وتجميد الباقة (D19: تتوقف الأيام وتُخفى الإعلانات وتعود عند رفع الحظر) ففي المرحلة الثانية.",
      },
      acceptanceCriteria: {
        en: [
          "The ban dialog matches Figma 5634:70377 at 1440px; both boxes start unticked.",
          "After «حظر المستخدم» the row shows محظور (red) and its menu «إلغاء حظر المستخدم».",
          "«إلغاء حظر المستخدم» opens a confirmation titled the same; confirming shows نشط and «تم إلغاء حظر …».",
        ],
        ar: [
          "نافذة الحظر مطابقة لفيجما 5634:70377 بعرض 1440px؛ والخياران غير مفعّلين في البداية.",
          "بعد «حظر المستخدم» يظهر الصف محظوراً (بالأحمر) وفي قائمته «إلغاء حظر المستخدم».",
          "«إلغاء حظر المستخدم» يفتح تأكيداً بالعنوان نفسه؛ والتأكيد يُظهر نشط و«تم إلغاء حظر …».",
        ],
      },
      testScenarios: {
        en: [
          "الأفراد › ⋮ on a user › حظر المستخدم › write a reason › حظر المستخدم: the status reads محظور.",
          "⋮ on the same user › إلغاء حظر المستخدم: a confirmation opens; confirm: the status reads نشط.",
        ],
        ar: [
          "الأفراد › ⋮ عند مستخدم › حظر المستخدم › اكتب سبباً › حظر المستخدم: الحالة محظور.",
          "⋮ عند المستخدم نفسه › إلغاء حظر المستخدم: يظهر تأكيد؛ أكّد: الحالة نشط.",
        ],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-suspend-reactivate",
      title: {
        en: "Suspend and reactivate an account from the users list, as in Figma",
        ar: "تعطيل الحساب وإعادة تفعيله من قائمة المستخدمين كما في فيجما",
      },
      priority: "P1",
      story: {
        en: "Row ⋮ › «تعطيل الحساب» opens the dialog of Figma 5634:70346: «مدة التعطيل» takes a number of days, typed or stepped with the arrows (owner decision D17; empty means until an admin reactivates), an optional reason, and the amber note. «تعطيل الحساب» sets the account to موقوف. On a suspended account the menu shows «إعادة التفعيل», which opens Figma 5634:70397 with an email-notice box (unticked) and sets it back to نشط. Today the API saves only the status; the days, the reason, automatic reactivation when the days are over (D18) and the email come in phase 2.",
        ar: "قائمة ⋮ في الصف › «تعطيل الحساب» تفتح نافذة فيجما 5634:70346: «مدة التعطيل» عدد أيام يُكتب أو يُغيَّر بالسهمين (قرار المالك D17؛ الفارغ يعني حتى يعيد المشرف التفعيل)، وسبب اختياري، والملاحظة البرتقالية. و«تعطيل الحساب» يجعل الحساب موقوفاً. وفي الحساب الموقوف تُظهر القائمة «إعادة التفعيل» التي تفتح فيجما 5634:70397 مع خيار إشعار البريد (غير مفعّل) وتعيده نشطاً. واليوم يحفظ الخادم الحالة فقط؛ أما الأيام والسبب وإعادة التفعيل التلقائية بعد انتهاء المدة (D18) والبريد ففي المرحلة الثانية.",
      },
      acceptanceCriteria: {
        en: [
          "Both dialogs match their Figma frames at 1440px; the duration field is empty with «بالايام».",
          "The arrows add or remove one day; going below 1 empties the field.",
          "After «تعطيل الحساب» the row shows موقوف and its menu «إعادة التفعيل» in amber; after «إعادة التفعيل» it shows نشط.",
        ],
        ar: [
          "النافذتان مطابقتان لإطاري فيجما بعرض 1440px؛ وحقل المدة فارغ وفيه «بالايام».",
          "السهمان يزيدان أو ينقصان يوماً؛ والنزول عن 1 يفرغ الحقل.",
          "بعد «تعطيل الحساب» يظهر الصف موقوفاً وفي قائمته «إعادة التفعيل» بالبرتقالي؛ وبعد «إعادة التفعيل» يظهر نشطاً.",
        ],
      },
      testScenarios: {
        en: [
          "الأفراد › ⋮ on a user › تعطيل الحساب › 7 days › تعطيل الحساب: the status reads موقوف.",
          "⋮ on the same user › إعادة التفعيل › إعادة التفعيل: the status reads نشط.",
        ],
        ar: [
          "الأفراد › ⋮ عند مستخدم › تعطيل الحساب › 7 أيام › تعطيل الحساب: الحالة موقوف.",
          "⋮ عند المستخدم نفسه › إعادة التفعيل › إعادة التفعيل: الحالة نشط.",
        ],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-add-user",
      title: {
        en: "«اضافة فرد» panel as in Figma: details, plan and bundle, how to apply it, email notice",
        ar: "لوحة «اضافة فرد» كما في فيجما: البيانات والباقة والحزمة وطريقة التطبيق وإشعار البريد",
      },
      priority: "P1",
      story: {
        en: "«اضافة فرد» on the individuals page opens a panel on the right (Figma 5634:69872, 9040:40703): البريد الالكتروني, رقم الهاتف, كلمة المرور and تأكيد كلمة المرور, all required (owner decision D16); «اضافة المستخدم» stays grey until they are filled, the password has 6+ characters and both match (a red hint says what's wrong). الباقة lists the individual plans from the API; choosing one shows its bundles («باقة 1 اعلان 2 د.ك»…), one at a time (D15), and «طريقة تطبيق الباقة»: «تغيير نوع الباقة فقط» or «تغيير الباقة مع إضافة رصيدها» (D14). The plan is optional. On success the panel closes, the list reloads and the message reads «تم إنشاء الحساب وارسال البيانات للمستخدم بنجاح.» when the email notice is ticked, else «تم إنشاء الحساب بنجاح.». Today the API saves the account and the plan only; the bundle, the apply mode (with balance goes through the D1 payment flow) and the email come in phase 2.",
        ar: "زر «اضافة فرد» في صفحة الأفراد يفتح لوحة على اليمين (فيجما 5634:69872 و9040:40703): البريد الالكتروني ورقم الهاتف وكلمة المرور وتأكيدها، وكلها مطلوبة (قرار المالك D16)؛ ويبقى «اضافة المستخدم» رمادياً حتى تُملأ وتكون كلمة المرور 6 أحرف فأكثر ومتطابقة (وتظهر ملاحظة حمراء بالخطأ). والباقة تعرض باقات الأفراد من الخادم؛ واختيار باقة يعرض حزمها («باقة 1 اعلان 2 د.ك»…) واحدة فقط (D15)، و«طريقة تطبيق الباقة»: «تغيير نوع الباقة فقط» أو «تغيير الباقة مع إضافة رصيدها» (D14). والباقة اختيارية. وعند النجاح تُغلق اللوحة وتتحدث القائمة وتظهر «تم إنشاء الحساب وارسال البيانات للمستخدم بنجاح.» إن اختير إشعار البريد، وإلا «تم إنشاء الحساب بنجاح.». واليوم يحفظ الخادم الحساب والباقة فقط؛ أما الحزمة وطريقة التطبيق (مع الرصيد تمر بمسار الدفع D1) والبريد ففي المرحلة الثانية.",
      },
      acceptanceCriteria: {
        en: [
          "The panel matches Figma 5634:69872 when empty and 9040:40703 when filled, at 1440px.",
          "«اضافة المستخدم» is disabled until all four fields are valid; mismatched passwords show «كلمة المرور وتأكيد كلمة المرور غير متطابقتين».",
          "Choosing a plan opens its bundles; ticking one bundle unticks the other; «طريقة تطبيق الباقة» shows only once a plan is chosen.",
          "After adding, the new user is first in the list with the chosen plan, and the success message matches Figma 5634:69914.",
        ],
        ar: [
          "اللوحة مطابقة لفيجما 5634:69872 وهي فارغة و9040:40703 وهي ممتلئة، بعرض 1440px.",
          "«اضافة المستخدم» معطّل حتى تصح الحقول الأربعة؛ وعدم تطابق كلمتي المرور يُظهر «كلمة المرور وتأكيد كلمة المرور غير متطابقتين».",
          "اختيار باقة يفتح حزمها؛ واختيار حزمة يلغي الأخرى؛ و«طريقة تطبيق الباقة» لا تظهر إلا بعد اختيار باقة.",
          "بعد الإضافة يظهر المستخدم الجديد أول القائمة بالباقة المختارة، ورسالة النجاح مطابقة لفيجما 5634:69914.",
        ],
      },
      testScenarios: {
        en: [
          "الأفراد › اضافة فرد: fill email, phone and two matching passwords; choose الباقة الاساسية › باقة 1 اعلان; tick the email notice; اضافة المستخدم: the message says «وارسال البيانات» and the user is first with «الاساسية».",
          "Type different passwords: the red hint shows and the button stays grey.",
          "Add without ticking the notice: the message reads «تم إنشاء الحساب بنجاح.».",
        ],
        ar: [
          "الأفراد › اضافة فرد: املأ البريد والهاتف وكلمتي مرور متطابقتين؛ اختر الباقة الاساسية › باقة 1 اعلان؛ فعّل إشعار البريد؛ اضافة المستخدم: الرسالة فيها «وارسال البيانات» والمستخدم أول القائمة بـ«الاساسية».",
          "اكتب كلمتي مرور مختلفتين: تظهر الملاحظة الحمراء ويبقى الزر رمادياً.",
          "أضف دون تفعيل الإشعار: الرسالة «تم إنشاء الحساب بنجاح.».",
        ],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-top-bar",
      title: {
        en: "Top bar as in Figma: search, bell, chat, the admin's photo and name",
        ar: "الشريط العلوي كما في فيجما: البحث والجرس والمحادثات وصورة المشرف واسمه",
      },
      priority: "P2",
      story: {
        en: "Owner decision D9 (docs/admin/individual-screens.md): build the whole top bar of Figma 2321:591. Every admin page now has the search field «ابحث عن ما ترغب به...» on the right and, on the left, the notification bell, the chat icon, a divider, then the admin's photo (or first letter), name (or email when there's no name), «مشرف عام» and the menu arrow, which opens «تسجيل الخروج». The bell opens the notifications page. Search, chat and the unread dot have no backend yet (phase 2): the field takes text without searching and chat does nothing.",
        ar: "قرار المالك D9 (docs/admin/individual-screens.md): بناء الشريط العلوي كاملاً كما في فيجما 2321:591. صار في كل صفحات المشرف حقل البحث «ابحث عن ما ترغب به...» على اليمين، وعلى اليسار جرس الإشعارات وأيقونة المحادثات وفاصل، ثم صورة المشرف (أو أول حرف) واسمه (أو بريده إن لم يكن له اسم) و«مشرف عام» وسهم القائمة الذي يفتح «تسجيل الخروج». والجرس يفتح صفحة الإشعارات. ولا يوجد بعد خادم للبحث والمحادثات ونقطة غير المقروء (المرحلة الثانية): الحقل يقبل النص دون بحث، والمحادثات لا تفعل شيئاً.",
      },
      acceptanceCriteria: {
        en: [
          "Search on the right, 428px wide; bell, chat, divider, photo, name and arrow on the left, in that order from the right.",
          "The admin's photo shows when the account has one; otherwise its first letter.",
          "The arrow opens a menu with «تسجيل الخروج», which signs out.",
          "The bell opens /notifications.",
        ],
        ar: [
          "البحث على اليمين بعرض 428px؛ والجرس والمحادثات والفاصل والصورة والاسم والسهم على اليسار بهذا الترتيب من اليمين.",
          "تظهر صورة المشرف إن كانت لحسابه صورة، وإلا أول حرف.",
          "السهم يفتح قائمة فيها «تسجيل الخروج» الذي يُخرج المشرف.",
          "الجرس يفتح /notifications.",
        ],
      },
      testScenarios: {
        en: [
          "Sign in to the admin and compare the top bar with Figma 2321:591 at 1440px.",
          "Arrow › تسجيل الخروج: you are back on the sign-in page.",
        ],
        ar: [
          "سجّل الدخول للوحة المشرف وقارن الشريط العلوي بفيجما 2321:591 بعرض 1440px.",
          "السهم › تسجيل الخروج: تعود إلى صفحة تسجيل الدخول.",
        ],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-feature-flags",
      title: {
        en: "«مفاتيح الميزات»: create flags and switch them OFF / testers / percent / ON in this environment",
        ar: "«مفاتيح الميزات»: إنشاء المفاتيح وتبديلها بين متوقف / المختبرون / نسبة / للجميع في هذه البيئة",
      },
      priority: "P2",
      story: {
        en: "New page /feature-flags (side nav, ادارة المنصة). Lists every flag with its key and description and four state buttons (متوقف / المختبرون فقط / نسبة من المستخدمين / مفعّل للجميع). TESTERS and PERCENT show a tester list (user IDs, one per line) with «حفظ المختبرين»; PERCENT also a 0-100 field with «حفظ النسبة». A form on top adds a flag (key lowercase-dashes, description); it starts OFF. Each admin panel changes its own environment's flags (admin.dev for dev, admin for production). Changes are audit-logged and show in سجل العمليات as «تعديل مفتاح ميزة».",
        ar: "صفحة جديدة «مفاتيح الميزات» تعرض كل مفتاح ووصفه وأزرار حالاته الأربع، مع قائمة المختبرين والنسبة عند الحاجة، ونموذج لإضافة مفتاح جديد يبدأ متوقفاً. كل لوحة إدارة تغير مفاتيح بيئتها، وكل تغيير يظهر في سجل العمليات.",
      },
      acceptanceCriteria: {
        en: [
          "Adding a key with capitals or spaces shows the key rule and creates nothing.",
          "A new flag appears OFF; switching state saves at once and the button highlights.",
          "Saving testers or percent is disabled until the value changes; percent outside 0-100 can't be saved.",
          "سجل العمليات shows each change.",
        ],
        ar: [
          "المفتاح بأحرف كبيرة أو مسافات يُرفض.",
          "المفتاح الجديد متوقف، وتغيير الحالة يُحفظ فوراً.",
          "حفظ المختبرين أو النسبة متاح بعد التغيير فقط، والنسبة بين 0 و100.",
          "كل تغيير يظهر في سجل العمليات.",
        ],
      },
      testScenarios: {
        en: ["On admin.dev.buyootna.com: create `qa-check`, cycle its states, add a tester, set 25%, then check سجل العمليات."],
        ar: ["على admin.dev.buyootna.com: إنشاء qa-check وتبديل حالاته وإضافة مختبر ونسبة 25%، ثم مراجعة سجل العمليات."],
      },
      updatedIn: "feat/feature-flags",
    },
    {
      id: "admin-company-plans-sms",
      title: {
        en: "Plans › الشركات: each company plan's SMS invoice allowance",
        ar: "الباقات ← الشركات: عدد رسائل الفواتير النصية لكل باقة شركة",
      },
      story: {
        en: "The الشركات tab of the Plans page now shows the companies' own plans (3 / 6 / 12 months: price, duration, hidden or not) with «رسائل الفواتير النصية في الفترة»: how many invoices a company on that plan can text to clients outside the app per subscription period (Buyootna pays Twilio). Defaults 30 / 75 / 180; the free trial has none; unused messages don't carry over. Edit the number (0–10000) and حفظ; the change is audit-logged (COMPANY_PLAN) and applies to the current period at once.",
        ar: "تبويب الشركات في صفحة الباقات يعرض باقات الشركات (3 / 6 / 12 شهراً: السعر والمدة والإخفاء) مع «رسائل الفواتير النصية في الفترة»: عدد الفواتير التي تستطيع الشركة إرسالها برسالة نصية لعملاء خارج التطبيق في كل فترة اشتراك (تدفع بيوتنا Twilio). الافتراضي 30 / 75 / 180، والتجربة المجانية بلا رسائل، ولا ترحّل المتبقية. عدّل الرقم (0–10000) واحفظ؛ يُسجّل التعديل في سجل التدقيق (COMPANY_PLAN) ويسري على الفترة الحالية فوراً.",
      },
      priority: "P2",
      acceptanceCriteria: {
        en: ["Only whole numbers 0–10000 are saved.", "The app's «متبقي N رسالة» follows the new number."],
        ar: ["لا يُحفظ إلا عدد صحيح بين 0 و 10000.", "يتبع «متبقي N رسالة» في التطبيق الرقم الجديد."],
      },
      testScenarios: {
        en: ["Change the 3-month plan to 40; a company on it sees «متبقي» grow by 10.", "Automated: admin-company-plans.spec."],
        ar: ["غيّر باقة 3 شهور إلى 40؛ ترى الشركة المشتركة فيها «متبقي» يزيد 10.", "آلياً: admin-company-plans.spec."],
      },
      updatedIn: "feat/company-clients-web",
    },
    {
      id: "admin-office-verification",
      title: {
        en: "التحقق: offices are reviewed like companies (their «طلب التوثيق», per-field send back)",
        ar: "التحقق: تُراجَع المكاتب مثل الشركات («طلب التوثيق» وإعادة الحقول)",
      },
      priority: "P1",
      story: {
        en: "Offices now sign up live and ask for «موثق» with «طلب التوثيق». In التحقق an office row shows its latest request (licence, status) like a company's; «قبول» verifies it, «رفض» / «طلب تعديل» sends the request back — per field, as for companies — and the office stays live. The status filter and the counts use the badge and the requests for both.",
        ar: "صارت المكاتب تُفعَّل عند التسجيل وتطلب «موثق» عبر «طلب التوثيق». في التحقق يعرض صف المكتب آخر طلب (الرخصة والحالة) مثل الشركة؛ و«قبول» يوثقه، و«رفض» / «طلب تعديل» يعيد الطلب — لكل حقل كما في الشركات — ويبقى المكتب مفعّلاً. ويعتمد فلتر الحالة والأعداد على الشارة والطلبات لكليهما.",
      },
      acceptanceCriteria: {
        en: [
          "An office with a pending request shows «قيد الانتظار» with its licence.",
          "«طلب تعديل» on an office offers the per-field reasons.",
          "Approving gives the office «موثق»; rejecting never takes it off the app.",
        ],
        ar: [
          "المكتب الذي لديه طلب معلق يظهر «قيد الانتظار» مع رخصته.",
          "«طلب تعديل» على المكتب يعرض أسباب كل حقل.",
          "القبول يمنح المكتب «موثق»؛ والرفض لا يزيله من التطبيق.",
        ],
      },
      testScenarios: {
        en: [
          "Review an office's request: send back one field, then approve after it's fixed.",
        ],
        ar: [
          "راجع طلب مكتب: أعد حقلاً واحداً ثم اقبله بعد تعديله.",
        ],
      },
      updatedIn: "feat/office-verification",
    },
    {
      id: "admin-discount-show-on-plans",
      title: {
        en: "Discount codes: «إظهار في صفحة الباقات»",
        ar: "أكواد الخصم: «إظهار في صفحة الباقات»",
      },
      priority: "P2",
      story: {
        en: "A discount code can be marked «إظهار في صفحة الباقات». The app's الباقات then shows «خصم … عند استخدامك كود …» for it, but only while anyone could use it: active, started, not expired or used up, and for ad packages. If several are marked, the newest shows. GET /plans/promo (public) returns it, or null.",
        ar: "يمكن تحديد كود خصم بـ«إظهار في صفحة الباقات» فيعرضه التطبيق أعلى الباقات: «خصم … عند استخدامك كود …»، ما دام صالحاً للجميع: فعّال، بدأ، لم ينتهِ ولم تُستنفد استخداماته، ولباقات الإعلانات. وإن حُدد أكثر من كود يظهر الأحدث. ويعيده GET /plans/promo (عام) أو null.",
      },
      acceptanceCriteria: {
        en: [
          "The code drawer has «إظهار في صفحة الباقات», off by default, saved with the code.",
          "An expired, paused or used-up code doesn't show, even if marked.",
          "Unmarking hides the banner.",
        ],
        ar: [
          "نافذة الكود فيها «إظهار في صفحة الباقات»، مطفأ افتراضياً، ويُحفظ مع الكود.",
          "الكود المنتهي أو الموقوف أو المستنفد لا يظهر حتى لو كان محدداً.",
          "إلغاء التحديد يخفي الشريط.",
        ],
      },
      testScenarios: {
        en: [
          "Admin › أكواد الخصم: create BYOUTNA10 (10%, باقات الإعلانات), tick «إظهار في صفحة الباقات», save; open the app's الباقات: the banner; untick: gone.",
        ],
        ar: [
          "الإدارة ← أكواد الخصم: أنشئ BYOUTNA10 (10%، باقات الإعلانات) وحدد «إظهار في صفحة الباقات» واحفظ؛ افتح الباقات في التطبيق: يظهر الشريط؛ ألغِ التحديد: يختفي.",
        ],
      },
      updatedIn: "feat/plans-prices-and-promo",
    },
    {
      id: "admin-discount-codes",
      title: {
        en: "«أكواد الخصم»: create and manage the codes the app's payment screen accepts",
        ar: "«أكواد الخصم»: إنشاء وإدارة الأكواد التي تقبلها شاشة الدفع في التطبيق",
      },
      priority: "P1",
      story: {
        en: "A new page under المالية lists every discount code with its discount, what it applies to (باقات الإعلانات / اشتراك الشركات / تمييز الإعلان), paid uses, expiry and state (فعّال، موقوف، منتهي، مستنفد، لم يبدأ), with totals on top. «إضافة كود» and «تعديل» open a drawer: code (stored upper-case), percent (with an optional cap) or fixed KWD, applies to, start and end dates, max uses, minimum amount, one use per account, active. «إيقاف / تفعيل» toggles a code; codes are never deleted, so paid invoices keep pointing at them. Every create and edit is in سجل العمليات.",
        ar: "صفحة جديدة تحت المالية تعرض كل كود خصم: قيمته، وما يُستخدم فيه (باقات الإعلانات / اشتراك الشركات / تمييز الإعلان)، والاستخدامات المدفوعة، والانتهاء، والحالة (فعّال، موقوف، منتهي، مستنفد، لم يبدأ)، مع الإجماليات أعلاها. «إضافة كود» و«تعديل» يفتحان نافذة: الكود (يُحفظ بأحرف كبيرة)، نسبة (بحد أعلى اختياري) أو مبلغ ثابت، ما يُستخدم فيه، تاريخا البداية والنهاية، عدد الاستخدامات، أقل مبلغ، مرة لكل حساب، فعّال. «إيقاف / تفعيل» يبدّل الحالة؛ ولا تُحذف الأكواد حتى تبقى الفواتير المدفوعة مرتبطة بها. وكل إنشاء وتعديل يظهر في سجل العمليات.",
      },
      acceptanceCriteria: {
        en: [
          "Create WELCOME10 (10%, all purchases): it appears as فعّال with 0 uses.",
          "A percent over 100, an end before the start, or a duplicate code is refused with a message.",
          "«إيقاف» makes the app refuse it; «تفعيل» brings it back.",
          "After a paid purchase with the code, its uses go up by one.",
        ],
        ar: [
          "أنشئ WELCOME10 (10%، لكل المشتريات): يظهر فعّالاً بـ0 استخدامات.",
          "النسبة فوق 100 أو انتهاء قبل البداية أو كود مكرر يُرفض برسالة.",
          "«إيقاف» يجعل التطبيق يرفضه؛ و«تفعيل» يعيده.",
          "بعد شراء مدفوع بالكود، تزيد استخداماته واحداً.",
        ],
      },
      testScenarios: {
        en: [
          "المالية → أكواد الخصم → إضافة كود; fill and save; edit it; إيقاف then تفعيل.",
          "Use the code in the app's payment screen and pay with Tap test keys; reload the page: uses 1.",
        ],
        ar: [
          "المالية ← أكواد الخصم ← إضافة كود؛ املأ واحفظ؛ عدّله؛ إيقاف ثم تفعيل.",
          "استخدم الكود في شاشة الدفع بالتطبيق وادفع بمفاتيح Tap التجريبية؛ أعد تحميل الصفحة: الاستخدامات 1.",
        ],
      },
      updatedIn: "feat/admin-discount-codes",
    },
    {
      id: "admin-company-verification-fields",
      title: {
        en: "Verifications: a company's «طلب التوثيق», sent back per field",
        ar: "التوثيق: «طلب التوثيق» للشركة، وإعادته حقلاً حقلاً",
      },
      priority: "P1",
      story: {
        en: "For a company, the verifications list and the review drawer show the licence from its latest «طلب التوثيق» (status: قيد الانتظار while pending, موثق once verified, غير موثق otherwise). «طلب تعديل» on a company lets the admin tick صورة الرخصة / رقم الرخصة / النشاط / تاريخ الانتهاء, each with a reason (a suggested text is filled in), plus an optional general note; the company sees each reason under that field. Approving verifies the company with that licence; rejecting sends the request back with the reason and the company stays live. A verified account’s licence renewal shows the «تجديد» tag in the list and the drawer, with «تاريخ الانتهاء الحالي» and «تاريخ الانتهاء الجديد», and the actions to approve or send it back; the row stays «موثق» (the badge stays) with «مراجعة». In the approve, reject and request-edit popups, «إشعار داخل التطبيق» and «البريد الإلكتروني» are now ticked by default, so the company hears the decision unless unticked.",
        ar: "للشركة تعرض قائمة التوثيق ودرج المراجعة الرخصة من آخر «طلب توثيق». و«طلب تعديل» للشركة يتيح اختيار صورة الرخصة ورقمها والنشاط وتاريخ الانتهاء، لكل منها سبب (مع نص مقترح)، وملاحظة عامة اختيارية؛ وترى الشركة كل سبب تحت حقله. والاعتماد يوثق الشركة بتلك الرخصة؛ والرفض يعيد الطلب بالسبب وتبقى الشركة نشطة. وتجديد رخصة الحساب الموثق يظهر بوسم «تجديد» في القائمة والدرج مع «تاريخ الانتهاء الحالي» و«تاريخ الانتهاء الجديد» وأزرار الاعتماد والإعادة، ويبقى الصف «موثق» مع «مراجعة». وفي نوافذ الاعتماد والرفض وطلب التعديل صار «إشعار داخل التطبيق» و«البريد الإلكتروني» محددين افتراضياً.",
      },
      acceptanceCriteria: {
        en: [
          "A company's request-edit popup lists the four fields with a reason each.",
          "«إرسال طلب التعديل» stays disabled until a field with its reason, or a note, is given.",
          "Offices keep the notes-only popup.",
          "A pending renewal is tagged «تجديد», shows both expiry dates and can be approved or sent back.",
          "The notify options are ticked when a decision popup opens.",
        ],
        ar: [
          "نافذة طلب تعديل الشركة تعرض الحقول الأربعة مع سبب لكل منها.",
          "«إرسال طلب التعديل» معطل حتى يُختار حقل بسببه أو تُكتب ملاحظة.",
          "المكاتب تبقى بنافذة الملاحظات فقط.",
          "التجديد المنتظر بوسم «تجديد» ويعرض التاريخين ويمكن اعتماده أو إعادته.",
          "خيارات الإشعار محددة عند فتح نافذة القرار.",
        ],
      },
      testScenarios: {
        en: [
          "Open a pending company in التوثيق → طلب تعديل → tick رقم الرخصة → send: the app shows «استكمال البيانات» with that reason.",
        ],
        ar: [
          "افتح شركة قيد الانتظار في التوثيق ← طلب تعديل ← اختر رقم الرخصة ← أرسل: يظهر في التطبيق «استكمال البيانات» بذلك السبب.",
        ],
      },
      updatedIn: "feat/verification-figma",
    },
    {
      id: "admin-auth-guard",
      title: {
        en: "Only verified admins reach the dashboard",
        ar: "المشرفون الموثَّقون فقط يصلون إلى لوحة التحكم",
      },
      priority: "P0",
      story: {
        en: "Verify that the admin dashboard layout guards every route via GET /users/me + isAdmin, redirecting unauthorized users to /auth/login, so that a non-admin account (or an expired session) can never view admin data even by deep-linking a URL.",
        ar: "تحقق من أن تخطيط لوحة تحكم المشرف يحمي كل مسار عبر GET /users/me + isAdmin، ويعيد توجيه المستخدمين غير المخوَّلين إلى /auth/login، حتى لا يتمكن حساب غير مشرف (أو جلسة منتهية الصلاحية) من رؤية بيانات لوحة التحكم حتى عبر رابط مباشر.",
      },
      acceptanceCriteria: {
        en: [
          "Deep-linking any admin route (e.g. /users, /plans, /billing) while logged out redirects to /auth/login.",
          "Deep-linking as a logged-in but non-admin user also redirects to /auth/login (not just a blank/error page).",
          "A valid admin session loads the dashboard layout and SideNav without a flash of unauthorized content.",
          "Session expiry mid-session (token expires while dashboard is open) redirects to login on the next guarded request, not a silent broken state.",
        ],
        ar: [
          "الدخول برابط مباشر إلى أي مسار في لوحة التحكم (مثل /users أو /plans أو /billing) وأنت غير مسجَّل الدخول يعيد التوجيه إلى /auth/login.",
          "الدخول برابط مباشر كمستخدم مسجَّل دخول لكنه غير مشرف يعيد التوجيه أيضاً إلى /auth/login (لا مجرد صفحة فارغة أو خطأ).",
          "جلسة مشرف صالحة تُحمّل تخطيط لوحة التحكم وSideNav دون ظهور خاطف لمحتوى غير مخوَّل.",
          "انتهاء صلاحية الجلسة أثناء الاستخدام (انتهاء الرمز أثناء فتح لوحة التحكم) يعيد التوجيه لتسجيل الدخول عند أول طلب محمي تالٍ، لا حالة تعطّل صامتة.",
        ],
      },
      testScenarios: {
        en: [
          "Log out, then directly navigate to /users/123 by URL — confirm redirect to login, no data flash.",
          "Log in as a regular (non-admin) app user, then hit an admin URL directly — confirm redirect.",
          "Log in as admin, let the session token expire (or revoke it server-side), then click a nav link — confirm graceful redirect rather than a broken fetch/500.",
        ],
        ar: [
          "سجّل الخروج، ثم انتقل مباشرة إلى /users/123 عبر الرابط — تأكد من إعادة التوجيه لتسجيل الدخول دون أي ظهور خاطف للبيانات.",
          "سجّل الدخول كمستخدم عادي (غير مشرف)، ثم افتح رابط لوحة تحكم مباشرة — تأكد من إعادة التوجيه.",
          "سجّل الدخول كمشرف، اترك رمز الجلسة ينتهي (أو ألغِه من جهة الخادم)، ثم اضغط رابط تنقّل — تأكد من إعادة توجيه سلسة، لا طلب فاشل/خطأ 500.",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "admin-password-recovery",
      title: {
        en: "Admin password recovery (OTP) flow completes correctly",
        ar: "تدفق استعادة كلمة مرور المشرف (عبر رمز OTP) يكتمل بشكل صحيح",
      },
      priority: "P0",
      story: {
        en: "Verify the 3-step admin recovery flow (POST auth/recovery/request-otp → /auth/verify-otp → POST auth/recovery/verify-otp → /auth/reset-password) works end to end, so that an admin who is locked out can regain access without support intervention, and so that OTPs can't be reused or guessed.",
        ar: "تحقق من أن تدفق استعادة الحساب للمشرف المكوَّن من 3 خطوات (POST auth/recovery/request-otp ← /auth/verify-otp ← POST auth/recovery/verify-otp ← /auth/reset-password) يعمل من البداية للنهاية، حتى يستطيع المشرف المحظور من الدخول استعادة وصوله دون تدخل الدعم الفني، وحتى لا يمكن إعادة استخدام أو تخمين رموز OTP.",
      },
      acceptanceCriteria: {
        en: [
          "Requesting an OTP from /auth/forgot-password sends it to the correct channel (email/SMS) and navigates to /auth/verify-otp.",
          "An incorrect OTP is rejected with a clear error and does not advance to reset-password.",
          "A correct OTP advances to /auth/reset-password, and the new password takes effect immediately for the next login.",
          "An OTP cannot be reused after a successful reset, and expires after its documented window.",
        ],
        ar: [
          "طلب رمز OTP من /auth/forgot-password يرسله عبر القناة الصحيحة (بريد إلكتروني/رسالة نصية) وينتقل إلى /auth/verify-otp.",
          "رمز OTP خاطئ يُرفض مع رسالة خطأ واضحة ولا ينتقل إلى شاشة reset-password.",
          "رمز OTP صحيح ينتقل إلى /auth/reset-password، وكلمة المرور الجديدة تصبح فعّالة فوراً لتسجيل الدخول التالي.",
          "لا يمكن إعادة استخدام رمز OTP بعد استعادة ناجحة، وينتهي بعد المدة الموثَّقة له.",
        ],
      },
      testScenarios: {
        en: [
          "Full happy path: request OTP → enter correct code → set new password → log in with new password.",
          "Enter an expired OTP (wait past the expiry window) and confirm rejection with a resend option.",
          "Attempt to reuse an already-consumed OTP on a second reset attempt — confirm rejection.",
          "Navigate directly to /auth/reset-password without completing OTP verification — confirm it's not reachable/usable without a valid verified session.",
        ],
        ar: [
          "المسار الطبيعي الكامل: طلب رمز OTP ← إدخال الرمز الصحيح ← تعيين كلمة مرور جديدة ← تسجيل الدخول بكلمة المرور الجديدة.",
          "أدخل رمز OTP منتهي الصلاحية (انتظر بعد مدة الانتهاء) وتأكد من الرفض مع خيار إعادة الإرسال.",
          "حاول إعادة استخدام رمز OTP مستهلَك مسبقاً في محاولة استعادة ثانية — تأكد من الرفض.",
          "انتقل مباشرة إلى /auth/reset-password دون إكمال التحقق عبر OTP — تأكد أنها غير قابلة للوصول/الاستخدام دون جلسة موثَّقة صالحة.",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "admin-dashboard-metrics",
      title: {
        en: "Dashboard metrics and charts reflect real data",
        ar: "مؤشرات ورسوم لوحة القيادة تعكس بيانات حقيقية",
      },
      priority: "P1",
      story: {
        en: "Verify the dashboard home (MetricsGrid, RevenueChart, UsersDonutChart, RecentRegistrationsTable, RecentActivitiesCard, ReportsCard, VerificationRequestsCard) renders numbers/charts consistent with the underlying user and revenue data, so that admins aren't making decisions off of stale or mismatched figures.",
        ar: "تحقق من أن الصفحة الرئيسية للوحة القيادة (MetricsGrid وRevenueChart وUsersDonutChart وRecentRegistrationsTable وRecentActivitiesCard وReportsCard وVerificationRequestsCard) تعرض أرقاماً/رسوماً متسقة مع بيانات المستخدمين والإيرادات الفعلية، حتى لا يتخذ المشرفون قرارات بناءً على أرقام قديمة أو غير متطابقة.",
      },
      acceptanceCriteria: {
        en: [
          "MetricsGrid totals (e.g. user counts) match what's independently visible in the /users table for the same period, less the internal accounts the dashboard leaves out (see admin-dashboard-honest-numbers).",
          "RevenueChart and UsersDonutChart update when the underlying data changes (new registration, new payment) within an expected refresh window.",
          "RecentRegistrationsTable shows the most recent signups in correct order, matching /users sorted by creation date.",
          "VerificationRequestsCard counts match the actual number of pending verification requests.",
          "أحدث التسجيلات lists the newest profiles, not only new accounts: a company or office added from the app to an existing individual account appears there at once, named as the company or office and typed شركة / مكتب عقاري, with the time it was added.",
        ],
        ar: [
          "مجاميع MetricsGrid (مثل عدد المستخدمين) تطابق ما يظهر بشكل مستقل في جدول /users لنفس الفترة، بعد طرح الحسابات الداخلية التي تستبعدها لوحة التحكم (انظر admin-dashboard-honest-numbers).",
          "RevenueChart وUsersDonutChart يتحدثان عند تغيّر البيانات الأساسية (تسجيل جديد، دفعة جديدة) ضمن نافذة تحديث معقولة.",
          "RecentRegistrationsTable يعرض أحدث التسجيلات بالترتيب الصحيح، مطابقاً لـ /users مرتبة حسب تاريخ الإنشاء.",
          "أعداد VerificationRequestsCard تطابق العدد الفعلي لطلبات التوثيق المعلَّقة.",
          "قائمة أحدث التسجيلات تعرض أحدث الملفات لا الحسابات الجديدة فقط: الشركة أو المكتب المضاف من التطبيق إلى حساب فرد قائم يظهر فيها فوراً، باسم الشركة أو المكتب ونوع شركة / مكتب عقاري، وبوقت إضافته.",
        ],
      },
      testScenarios: {
        en: [
          "Register a new test user, then confirm they appear in RecentRegistrationsTable and the relevant MetricsGrid count increments.",
          "Cross-check a date range on RevenueChart against invoice data for the same range.",
          "With zero data (fresh/empty environment), confirm every chart/card shows a sane empty/zero state rather than an error or NaN.",
          "From an individual account created earlier, add a company in the app, then open the admin home — the company is the first row of أحدث التسجيلات.",
        ],
        ar: [
          "سجّل مستخدم اختبار جديداً، ثم تأكد من ظهوره في RecentRegistrationsTable وزيادة العدّاد المرتبط في MetricsGrid.",
          "قارن نطاق تاريخ في RevenueChart ببيانات الفواتير لنفس النطاق.",
          "في بيئة فارغة تماماً (بلا بيانات)، تأكد أن كل رسم/بطاقة تعرض حالة فارغة/صفرية منطقية، لا خطأ أو قيمة NaN.",
          "من حساب فرد أُنشئ سابقاً أضف شركة من التطبيق ثم افتح رئيسية الإدارة — الشركة هي أول صف في أحدث التسجيلات.",
        ],
      },
      updatedIn: "feat/admin-dashboard-honest",
    },
    {
      id: "admin-dashboard-honest-numbers",
      title: {
        en: "Dashboard numbers are honest: Kuwait time, real trials, «جديد» and an ⓘ on each",
        ar: "أرقام لوحة التحكم صادقة: بتوقيت الكويت، وتجارب حقيقية، و«جديد»، وⓘ لكل رقم",
      },
      priority: "P0",
      story: {
        en: "Super Admin plan P0-4. GET /admin/dashboard counts days and months in Asia/Kuwait, whatever the server's clock: «البلاغات الجديدة» starts at midnight Kuwait time, «إيرادات هذا الشهر» (was «إجمالي الإيرادات», though it was always this month only) runs from the 1st at 00:00 Kuwait until now and is compared with the same stretch of last month, not the whole of it, and the 12-month revenue chart sums each Kuwait month in the database. When the comparison value is 0 the response gives null (no % instead of 0%) and the card shows «جديد», or no badge when both are 0; a fall shows a down arrow. «الحسابات التجريبية» counted users on the free «العادية» plan; it is now «شركات في الفترة التجريبية»: companies with a running TRIAL period and no paid period (provisional owner decision D12). Every number leaves out internal accounts by the marks the code already has: admins, the App Store review accounts (reviewer@buyootna.com, office.reviewer@buyootna.com) and phones under TESTING_SMS_TEST_NUMBERS; the pending verification and report queues keep them, as they are work to do. Each card and chart has an ⓘ: what it is, the source, how it is calculated, the period, the comparison and the last refresh; under the cards: «آخر تحديث … بتوقيت الكويت» and how many internal accounts were left out. Before the numbers load, or on an error, the cards show «—», not 0. The reports page's date filter («اليوم», «آخر 7 أيام»…) counts Kuwait days too. Weeks start on Saturday (one constant, WEEK_START_DAY; provisional owner decision D9); no dashboard number is weekly yet.",
        ar: "خطة المشرف العام P0-4. يحسب GET /admin/dashboard الأيام والأشهر بتوقيت الكويت مهما كانت ساعة الخادم: «البلاغات الجديدة» تبدأ من منتصف الليل بتوقيت الكويت، و«إيرادات هذا الشهر» (كانت «إجمالي الإيرادات» مع أنها كانت لهذا الشهر فقط) من يوم 1 الساعة 00:00 بتوقيت الكويت حتى الآن، وتُقارن بالمدة نفسها من الشهر الماضي لا بالشهر كاملاً، ورسم إيرادات 12 شهراً يجمع كل شهر كويتي في قاعدة البيانات. حين تكون قيمة المقارنة صفراً يعيد الرد null (لا نسبة بدل 0%) وتعرض البطاقة «جديد»، أو بلا شارة إن كان الرقمان صفراً؛ والانخفاض يظهر بسهم نازل. «الحسابات التجريبية» كانت تعدّ مستخدمي الباقة المجانية «العادية»؛ صارت «شركات في الفترة التجريبية»: شركات لديها فترة TRIAL سارية ولا فترة مدفوعة (قرار المالك D12، مؤقت). كل رقم يستبعد الحسابات الداخلية بالعلامات الموجودة في الكود: المشرفون، وحسابات مراجعة متجر Apple (reviewer@buyootna.com وoffice.reviewer@buyootna.com)، والأرقام تحت TESTING_SMS_TEST_NUMBERS؛ أما قائمتا طلبات التوثيق والبلاغات فتبقيانها لأنها عمل يجب إنجازه. لكل بطاقة ورسم ⓘ: ما هو، والمصدر، وطريقة الحساب، والفترة، والمقارنة، وآخر تحديث؛ وتحت البطاقات: «آخر تحديث … بتوقيت الكويت» وعدد الحسابات الداخلية المستبعدة. قبل تحميل الأرقام أو عند الخطأ تعرض البطاقات «—» لا 0. وفلتر التاريخ في صفحة البلاغات («اليوم»، «آخر 7 أيام»…) يحسب أيام الكويت أيضاً. يبدأ الأسبوع يوم السبت (ثابت واحد WEEK_START_DAY؛ قرار المالك D9، مؤقت)؛ ولا رقم أسبوعياً في اللوحة بعد.",
      },
      acceptanceCriteria: {
        en: [
          "An invoice paid at 00:10 Kuwait time on the 1st counts in the new month, on the card and in the chart, even though the server's UTC date is still the last day of the old month.",
          "A report sent at 01:00 Kuwait time counts in «البلاغات الجديدة» for that Kuwait day.",
          "With 0 in the comparison period and something now, the badge reads «جديد»; with 0 both sides there is no badge; never 0% or ∞.",
          "«شركات في الفترة التجريبية» equals the companies on «الفترة التجريبية» in الاشتراكات والفواتير that haven't bought a plan; a company that bought a plan during its trial is not counted.",
          "Admin, App Store review and QA-test-number accounts are in none of the cards or charts; their pending verifications and reports still show in the queues.",
          "Every card and both charts have an ⓘ that opens the definition (what, source, calculation, period, comparison) and the last refresh time in Kuwait time; Escape or a click outside closes it.",
          "While loading, or with the API down, the cards show «—» and no badge.",
        ],
        ar: [
          "فاتورة مدفوعة الساعة 00:10 بتوقيت الكويت يوم 1 تُحسب في الشهر الجديد، في البطاقة والرسم، مع أن تاريخ الخادم بتوقيت UTC ما زال آخر يوم في الشهر السابق.",
          "بلاغ أُرسل الساعة 01:00 بتوقيت الكويت يُحسب في «البلاغات الجديدة» لذلك اليوم الكويتي.",
          "إذا كانت فترة المقارنة صفراً وفي الحالية شيء، تعرض الشارة «جديد»؛ وإذا كان الطرفان صفراً فلا شارة؛ ولا 0% ولا ∞ أبداً.",
          "«شركات في الفترة التجريبية» يساوي الشركات على «الفترة التجريبية» في الاشتراكات والفواتير التي لم تشترِ باقة؛ والشركة التي اشترت باقة أثناء تجربتها لا تُحسب.",
          "حسابات المشرفين ومراجعة متجر Apple وأرقام اختبار الجودة لا تدخل في أي بطاقة أو رسم؛ وتبقى طلبات توثيقها وبلاغاتها في القوائم.",
          "لكل بطاقة وللرسمين ⓘ يفتح التعريف (ما هو، المصدر، طريقة الحساب، الفترة، المقارنة) ووقت آخر تحديث بتوقيت الكويت؛ ويُغلق بزر Escape أو بالنقر خارجه.",
          "أثناء التحميل أو عند توقف الخادم تعرض البطاقات «—» بلا شارة.",
        ],
      },
      testScenarios: {
        en: [
          "On dev, compare each card with SQL: paid invoices since the 1st at 00:00 Kuwait (21:00 UTC the day before), accounts without isAdmin / review emails / QA numbers, companies with a running TRIAL row and no running PAID row.",
          "Sign in as an admin between 00:00 and 03:00 Kuwait time on the 1st of a month: the revenue card and the chart's last month are the new month.",
          "On a fresh database, create the first paid invoice of the month after a month with none: the revenue badge reads «جديد».",
          "Grant a test company its trial, then buy it a plan: «شركات في الفترة التجريبية» goes up, then back down.",
          "Open each ⓘ, read it, close it with Escape; stop the API and reload: «—» on every card.",
        ],
        ar: [
          "على خادم التطوير قارن كل بطاقة باستعلام SQL: الفواتير المدفوعة منذ يوم 1 الساعة 00:00 بتوقيت الكويت (21:00 UTC في اليوم السابق)، والحسابات دون isAdmin وبريد المراجعة وأرقام الاختبار، والشركات ذات فترة TRIAL سارية بلا فترة PAID سارية.",
          "ادخل مشرفاً بين 00:00 و03:00 بتوقيت الكويت يوم 1 من الشهر: بطاقة الإيرادات وآخر شهر في الرسم هما الشهر الجديد.",
          "على قاعدة بيانات جديدة أنشئ أول فاتورة مدفوعة في الشهر بعد شهر بلا فواتير: شارة الإيرادات «جديد».",
          "امنح شركة اختبار فترتها التجريبية ثم اشترِ لها باقة: يزيد «شركات في الفترة التجريبية» ثم ينقص.",
          "افتح كل ⓘ واقرأه وأغلقه بـ Escape؛ أوقف الخادم وأعد التحميل: «—» في كل بطاقة.",
        ],
      },
      updatedIn: "feat/admin-dashboard-honest",
    },
    {
      id: "admin-users-table",
      title: {
        en: "User management table: search, filter, status changes, and delete are all correct",
        ar: "جدول إدارة المستخدمين: البحث والفلترة وتغيير الحالة والحذف كلها تعمل بشكل صحيح",
      },
      priority: "P0",
      story: {
        en: "Verify /users (fetchAdminUsers, tabs all/individual/office/company, updateUserStatus, deleteUser) correctly searches, filters, paginates, and mutates user records, so that admins can safely manage accounts without affecting the wrong user or losing data silently.",
        ar: "تحقق من أن /users (fetchAdminUsers، تبويبات الكل/فرد/مكتب عقاري/شركة، updateUserStatus، deleteUser) يبحث ويفلتر ويقسّم الصفحات ويعدّل سجلات المستخدمين بشكل صحيح، حتى يستطيع المشرفون إدارة الحسابات بأمان دون التأثير على مستخدم خاطئ أو فقدان بيانات بصمت.",
      },
      acceptanceCriteria: {
        en: [
          "Switching between all/individual/office/company tabs filters the table to accounts that are, or have added, that persona (an individual who later added a company also appears under شركة, typed شركة, with its approval status), with correct total counts.",
          "Search narrows results by name/email/phone as expected, combined correctly with the active role tab.",
          "Pagination controls move through the full result set without skipping or duplicating rows across pages.",
          "updateUserStatus reflects immediately in the table (and ideally on that user's own next login/session), and deleteUser removes the user everywhere (their listings, chats, etc. handled per business rule, not left dangling).",
          "With the default order (newest first) the list is ordered by each account's newest profile, so an account that just added a company or office moves to the top of its tab; sorting by name is unchanged.",
          "The page matches Figma 5634:68341: «اضافة فرد» (dark, leftmost) and «تصدير البيانات» without icons; the four stat cards (إجمالي الأفراد / نشط / محظور / موقوف) are grey and sit inside the header; search, الحالة, الاشتراك and تاريخ التسجيل are a full-width row under it (no «النوع» filter: the side menu picks the type); rows are 48px with name and email (or phone), dates read «2 ديسمبر 2026»; the pages are under the table, the count on the right. The side menu lists الأفراد, المكاتب العقارية, الشركات in that order.",
          "Selecting rows (Figma 5634:69044) shows a full-width bar under the filters: «n محدد», ارسال اشعار جماعي, تصدير, ايقاف, a red حظر, and «إلغاء ×» on the left, which clears the selection. Checkboxes are the Figma ones (navy tick when chosen) and chosen rows stay white.",
          "The row ⋮ menu (Figma 5634:68317): ارسال اشعار, شراء باقة, اضافة كوبون خصم, إعادة تعيين كلمة المرور, then تعطيل الحساب (إعادة التفعيل when suspended) in amber and حظر المستخدم (إلغاء حظر المستخدم when banned) in red. The الحالة and الاشتراك menus list only نشط / موقوف / محظور and العادية / الفضية / الذهبية; the chosen one has a ✓, and choosing it again clears the filter.",
        ],
        ar: [
          "التبديل بين تبويبات الكل/فرد/مكتب عقاري/شركة يفلتر الجدول للحسابات التي هي، أو أضافت، تلك الهوية (الفرد الذي أضاف شركة لاحقاً يظهر أيضاً تحت شركة بنوع شركة وحالة الاعتماد)، مع مجاميع إجمالية صحيحة.",
          "البحث يُضيّق النتائج بالاسم/البريد الإلكتروني/الهاتف كما هو متوقع، ويُدمج بشكل صحيح مع تبويب الدور النشط.",
          "عناصر التحكم في ترقيم الصفحات تتنقل عبر كامل مجموعة النتائج دون تخطي أو تكرار صفوف بين الصفحات.",
          "updateUserStatus ينعكس فوراً في الجدول (ومن الناحية المثالية في جلسة/دخول ذلك المستخدم التالي)، وdeleteUser يحذف المستخدم من كل مكان (إعلاناته، محادثاته، إلخ تُعالَج حسب قاعدة العمل المحددة، لا أن تُترك معلَّقة).",
          "بالترتيب الافتراضي (الأحدث أولاً) تُرتَّب القائمة حسب أحدث ملف في كل حساب، فالحساب الذي أضاف شركة أو مكتباً للتو ينتقل إلى أعلى تبويبه؛ والترتيب بالاسم لم يتغير.",
          "الصفحة مطابقة لفيجما 5634:68341: «اضافة فرد» (داكن، في أقصى اليسار) و«تصدير البيانات» بلا أيقونات؛ بطاقات الإحصاء الأربع (إجمالي الأفراد / نشط / محظور / موقوف) رمادية داخل الترويسة؛ البحث والحالة والاشتراك وتاريخ التسجيل صف بعرض الصفحة تحتها (لا فلتر «النوع»: القائمة الجانبية تختار النوع)؛ الصفوف 48px بالاسم والبريد (أو الهاتف)، والتاريخ «2 ديسمبر 2026»؛ والصفحات تحت الجدول والعدد على اليمين. والقائمة الجانبية: الأفراد ثم المكاتب العقارية ثم الشركات.",
          "تحديد صفوف (فيجما 5634:69044) يُظهر شريطاً بعرض الصفحة تحت التصفية: «n محدد» وارسال اشعار جماعي وتصدير وايقاف وحظر بالأحمر، و«إلغاء ×» على اليسار يلغي التحديد. ومربعات التحديد كما في فيجما (علامة كحلية عند الاختيار) والصفوف المختارة تبقى بيضاء.",
          "قائمة ⋮ في الصف (فيجما 5634:68317): ارسال اشعار، شراء باقة، اضافة كوبون خصم، إعادة تعيين كلمة المرور، ثم تعطيل الحساب (إعادة التفعيل للحساب الموقوف) بالبرتقالي وحظر المستخدم (إلغاء حظر المستخدم للمحظور) بالأحمر. وقائمتا الحالة والاشتراك فيهما فقط نشط / موقوف / محظور والعادية / الفضية / الذهبية؛ المختار عليه ✓، واختياره مرة أخرى يلغي التصفية.",
        ],
      },
      testScenarios: {
        en: [
          "Search for a known user by partial name and by full email, confirm both find the same record.",
          "Apply the 'company' tab filter, then search — confirm results are the intersection, not the search ignoring the tab.",
          "Change a user's status (e.g. disable) and confirm that user is immediately blocked from logging in via mobile/web.",
          "Delete a test user who has active listings/favorites/chats and verify the app doesn't crash for the other party in those relationships (e.g. a chat partner).",
          "From an individual account in the app add a company (إضافة هوية شركة), then in admin open the 'company' tab — the account is listed as شركة with status قيد الانتظار, and it is also in verifications.",
          "Page through a list of 50+ users and confirm no row appears twice or is skipped across page boundaries.",
          "Add a company to an older individual account, open المستخدمون → شركات — that account is the first row, shown under the company's name.",
          "Open الأفراد at 1440px wide and compare with Figma 5634:68341 side by side: header, stat cards, filter row, table columns and pagination line up.",
          "الحالة › نشط filters to active accounts; open الحالة again: نشط has a ✓; choose it again: the filter is cleared and the button reads الحالة.",
        ],
        ar: [
          "ابحث عن مستخدم معروف بجزء من الاسم وبالبريد الإلكتروني الكامل، وتأكد أن كلا البحثين يجد نفس السجل.",
          "طبّق فلتر تبويب 'شركة'، ثم ابحث — تأكد أن النتائج هي تقاطع الفلترين معاً، لا أن البحث يتجاهل التبويب.",
          "غيّر حالة مستخدم (مثل التعطيل) وتأكد أن ذلك المستخدم يُمنع فوراً من تسجيل الدخول عبر الجوال/الويب.",
          "احذف مستخدم اختبار لديه إعلانات/مفضلة/محادثات نشطة وتحقق أن التطبيق لا يتعطل للطرف الآخر في تلك العلاقات (مثل شريك المحادثة).",
          "من حساب فردي في التطبيق أضف شركة (إضافة هوية شركة)، ثم افتح تبويب 'شركة' في لوحة المشرف — يظهر الحساب كـ شركة بحالة قيد الانتظار، ويظهر أيضاً في طلبات الاعتماد.",
          "تصفّح قائمة تضم أكثر من 50 مستخدماً وتأكد أن أي صف لا يظهر مرتين أو يُتخطى بين الصفحات.",
          "أضف شركة إلى حساب فرد قديم وافتح المستخدمون ← شركات — ذلك الحساب أول صف، باسم الشركة.",
          "افتح الأفراد بعرض 1440px وقارنها بفيجما 5634:68341 جنباً إلى جنب: الترويسة وبطاقات الإحصاء وصف التصفية وأعمدة الجدول والصفحات متطابقة.",
          "الحالة › نشط يعرض الحسابات النشطة؛ افتح الحالة مرة أخرى: على نشط ✓؛ اختره مرة أخرى: تُلغى التصفية ويعود الزر «الحالة».",
        ],
      },
      updatedIn: "feat/admin-users-list-design",
    },
    {
      id: "admin-user-detail-tabs",
      title: {
        en: "User detail page's 11 tabs each show correct, role-appropriate data",
        ar: "تبويبات صفحة تفاصيل المستخدم الـ11 تعرض كل منها بيانات صحيحة تناسب الدور",
      },
      priority: "P1",
      story: {
        en: "Verify /users/[id]'s tabs (overview, ads, requests, services, exhibition, packages, invoices, reports, ratings, logs, notes) each load correct data for the specific user, and that the Overview tab correctly switches between IndividualProfileOverview / OfficeProfileOverview / CompanyProfileOverview based on that user's role, so that admins never see one user's data rendered under another user's ID, or the wrong overview component for a role.",
        ar: "تحقق من أن تبويبات /users/[id] (نظرة عامة، الإعلانات، الطلبات، الخدمات، المعرض، الباقة، الفواتير، البلاغات، التقييمات، السجل، ملاحظات) يحمّل كل منها بيانات صحيحة خاصة بذلك المستخدم تحديداً، وأن تبويب النظرة العامة يبدّل بشكل صحيح بين IndividualProfileOverview / OfficeProfileOverview / CompanyProfileOverview حسب دور ذلك المستخدم، حتى لا يرى المشرفون بيانات مستخدم معروضة تحت معرّف مستخدم آخر، أو مكوّن نظرة عامة خاطئاً لدور معيّن.",
      },
      acceptanceCriteria: {
        en: [
          "Opening an individual, office, and company user's detail page each renders the correct overview component variant.",
          "Every tab's data (ads, invoices, ratings, etc.) belongs strictly to the user in the URL — switching users updates every tab, not just Overview.",
          "The Packages tab correctly opens ChangePackageDrawer and AddExceptionalFeatureDrawer, and changes made there are reflected in the Packages tab afterward.",
          "Tabs with no data (e.g. a user with zero reports) show an empty state, not an error.",
        ],
        ar: [
          "فتح صفحة تفاصيل مستخدم فردي، ومكتب عقاري، وشركة يعرض في كل حالة مكوّن النظرة العامة الصحيح المناسب.",
          "بيانات كل تبويب (الإعلانات، الفواتير، التقييمات، إلخ) تخص حصرياً المستخدم الموجود في الرابط — تبديل المستخدم يحدّث كل تبويب، لا النظرة العامة فقط.",
          "تبويب الباقة يفتح بشكل صحيح ChangePackageDrawer وAddExceptionalFeatureDrawer، والتغييرات التي تُجرى هناك تنعكس بعد ذلك في تبويب الباقة.",
          "التبويبات بلا بيانات (مثل مستخدم بلا أي بلاغات) تعرض حالة فارغة، لا خطأ.",
        ],
      },
      testScenarios: {
        en: [
          "Open three different users (one of each role) by ID and confirm each renders its role-specific Overview.",
          "On a single user, click through all 11 tabs and confirm the URL/tab state updates correctly and back/forward browser navigation lands on the right tab.",
          "From the Packages tab, use Change Package and Add Exceptional Feature, confirm the success toast appears, then reload the tab and confirm the change persisted.",
          "Open two different user IDs in two browser tabs and confirm no cross-contamination of tab state (e.g. via shared client cache).",
        ],
        ar: [
          "افتح ثلاثة مستخدمين مختلفين (واحد من كل دور) عبر المعرّف وتأكد أن كلاً منهم يعرض النظرة العامة الخاصة بدوره.",
          "على مستخدم واحد، اضغط عبر جميع التبويبات الـ11 وتأكد أن حالة الرابط/التبويب تتحدث بشكل صحيح وأن التنقل بالرجوع/التقدم في المتصفح يصل إلى التبويب الصحيح.",
          "من تبويب الباقة، استخدم تغيير الباقة وإضافة ميزة استثنائية، تأكد من ظهور إشعار النجاح، ثم أعد تحميل التبويب وتأكد من بقاء التغيير محفوظاً.",
          "افتح معرّفَي مستخدمين مختلفين في تبويبَي متصفح وتأكد من عدم تداخل حالة التبويبات بينهما (مثلاً عبر ذاكرة تخزين مؤقت مشتركة في العميل).",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "admin-user-identity-switcher",
      title: {
        en: "User page shows one identity at a time: فرد / شركة / مكتب switcher",
        ar: "صفحة المستخدم تعرض هوية واحدة في كل مرة: مبدّل فرد / شركة / مكتب",
      },
      priority: "P0",
      story: {
        en: "One account can own an individual, a company and an office identity. The user page used to mix them: the type, tabs and overview came from User.role (set at sign-up only) and the name from an arbitrary identity, so a company opened as an individual (and the reverse), and each tab guessed its own persona. Now /users/[id] shows one identity, picked by ?identity=<identityId> (missing or not the account's: the individual, else the first). A segmented control under the header (only when the account has 2+ identities, with an orange dot on one awaiting verification) switches it, keeping ?tab= unless that type lacks the tab (then the overview). The name, logo, type, tabs, quick stats, overview, ads, requests, gallery, plan (wallet, change plan, exceptional feature), invoices, ratings and reports are that identity's (the API's per-user tab endpoints take ?identityId=, checked as the account's: 404 otherwise, 400 if not a UUID; without it they answer as before). Account matters stay account-wide: status (active/suspended/blocked), password, السجل and ملاحظات (after a divider in the tabs), coupons. In Users, each type tab lists the account as that identity (name, verification, ads count) with '+ شركة'-style badges for its other identities, and opening a row opens the page on that identity.",
        ar: "يمكن لحساب واحد أن يملك هوية فرد وشركة ومكتب. كانت صفحة المستخدم تخلط بينها: النوع والتبويبات والنظرة العامة من User.role (يُضبط عند التسجيل فقط) والاسم من هوية عشوائية، فتُفتح الشركة كفرد (والعكس)، وكل تبويب يخمّن هويته بنفسه. الآن تعرض /users/[id] هوية واحدة يحددها ?identity=<identityId> (إن غاب أو لم يكن من هويات الحساب: الفرد، وإلا الأولى). مبدّل تحت الترويسة (فقط لحساب له هويتان أو أكثر، مع نقطة برتقالية على هوية بانتظار التوثيق) يغيّرها مع إبقاء ?tab= ما لم يكن التبويب غير موجود لذلك النوع (فالنظرة العامة). الاسم والشعار والنوع والتبويبات والإحصاءات والنظرة العامة والإعلانات والطلبات والمعرض والباقة (الرصيد، تغيير الباقة، الميزة الاستثنائية) والفواتير والتقييمات والبلاغات كلها لتلك الهوية (نقاط نهاية تبويبات المستخدم تقبل ?identityId= ويُتحقق أنها من هويات الحساب: 404 وإلا، و400 إن لم تكن UUID؛ وبدونها تجيب كما كانت). وما يخص الحساب يبقى للحساب كاملاً: الحالة (نشط/موقوف/محظور)، كلمة المرور، السجل وملاحظات (بعد فاصل في التبويبات)، الكوبونات. وفي المستخدمين، كل تبويب نوع يعرض الحساب بهوية ذلك النوع (الاسم، التوثيق، عدد الإعلانات) مع شارات مثل '+ شركة' لهوياته الأخرى، وفتح الصف يفتح الصفحة على تلك الهوية.",
      },
      acceptanceCriteria: {
        en: [
          "An account with فرد + شركة opened from المستخدمون ← شركات shows the company: its name, شركة, company tabs and CompanyProfileOverview; from الأفراد it shows the individual.",
          "Switching identity changes ?identity= (a reload keeps it) and every per-identity tab reloads that identity's data; السجل and ملاحظات are the same on every identity.",
          "A single-identity account shows no switcher and looks as before.",
          "GET /admin/users/:id/{requests,projects,wallet,invoices,reviews,reviews/summary,reports}?identityId= returns that identity's data only; another account's identity → 404.",
          "In الأفراد an individual who added a company is listed with the individual's name and ads count, plus a '+ شركة' badge.",
          "The side nav highlights الأفراد / الشركات / المكاتب العقارية as the switcher changes, and «العودة» goes back to that type's list.",
          "A company / office shows its licence number (رقم الرخصة) in the header and overview instead of the account id; none set: '—'.",
        ],
        ar: [
          "حساب فرد + شركة يُفتح من المستخدمون ← شركات يعرض الشركة: اسمها، شركة، تبويبات الشركة وCompanyProfileOverview؛ ومن الأفراد يعرض الفرد.",
          "تبديل الهوية يغيّر ?identity= (وإعادة التحميل تحفظه) وكل تبويب خاص بالهوية يعيد تحميل بياناتها؛ السجل وملاحظات متطابقان في كل الهويات.",
          "حساب بهوية واحدة لا يظهر له مبدّل ويبدو كما كان.",
          "GET /admin/users/:id/{requests,projects,wallet,invoices,reviews,reviews/summary,reports}?identityId= يُرجع بيانات تلك الهوية فقط؛ وهوية حساب آخر ← 404.",
          "في الأفراد يظهر الفرد الذي أضاف شركة باسمه وعدد إعلاناته، مع شارة '+ شركة'.",
          "القائمة الجانبية تُبرز الأفراد / الشركات / المكاتب العقارية مع تغيّر المبدّل، و«العودة» ترجع إلى قائمة ذلك النوع.",
          "الشركة / المكتب يظهر رقم رخصته (رقم الرخصة) في الترويسة والنظرة العامة بدل معرّف الحساب؛ وبدونه '—'.",
        ],
      },
      testScenarios: {
        en: [
          "Run scripts/dev-demo.sh (dev@youssef.app gets فرد + شركة «الصباح» + مكتب), sign in to the admin as admin@buyootna.com, open the account from each type tab and check header, tabs and overview.",
          "On the company identity open الطلبات, الباقة, الفواتير; switch to فرد and confirm each shows different data and the URL's identity changed.",
          "Open المعرض on the company, switch to فرد: the page falls back to نظرة عامة.",
          "Change the plan with the office selected: the slot is the office's (GET wallet?identityId=<office> shows it, the individual's doesn't).",
          "Call a tab endpoint with another user's identityId → 404, with identityId=nope → 400.",
        ],
        ar: [
          "شغّل scripts/dev-demo.sh (يحصل dev@youssef.app على فرد + شركة «الصباح» + مكتب)، وادخل لوحة الإدارة بـ admin@buyootna.com، وافتح الحساب من كل تبويب نوع وتحقق من الترويسة والتبويبات والنظرة العامة.",
          "على هوية الشركة افتح الطلبات والباقة والفواتير؛ بدّل إلى فرد وتأكد أن كلاً منها يعرض بيانات مختلفة وأن الهوية في الرابط تغيّرت.",
          "افتح المعرض على الشركة ثم بدّل إلى فرد: تعود الصفحة إلى نظرة عامة.",
          "غيّر الباقة والمكتب محدد: تكون الحصة للمكتب (GET wallet?identityId=<office> يعرضها، وللفرد لا).",
          "استدعِ نقطة نهاية تبويب بـ identityId لمستخدم آخر ← 404، وبـ identityId=nope ← 400.",
        ],
      },
      updatedIn: "fix/admin-identity-switcher",
    },
    {
      id: "admin-plans-pricing",
      title: {
        en: "Admin Plans page edits the real plans the app sells",
        ar: "صفحة الباقات في لوحة الإدارة تعدّل الباقات الحقيقية التي يبيعها التطبيق",
      },
      priority: "P0",
      story: {
        en: "Verify /plans loads the real plans (GET /admin/plans — the same Normal/Silver/Gold set in each account-type tab, since the app sells one set) and that saving the edit drawer changes them (PATCH /admin/plans/:id): name, price, hidden/active, ads per credit, publish days, images, featured/pinned, priority search. The app's feature lines are rebuilt from the numbers on save, each edit is logged as 'تعديل باقة', and the summary cards show real totals, active/hidden counts and the most-bought plan.",
        ar: "تحقق من أن /plans تحمّل الباقات الحقيقية (GET /admin/plans — نفس مجموعة العادية/الفضية/الذهبية في كل تبويب لأن التطبيق يبيع مجموعة واحدة) وأن حفظ نافذة التعديل يغيّرها (PATCH /admin/plans/:id): الاسم، السعر، مخفية/نشطة، الإعلانات لكل رصيد، أيام النشر، الصور، التمييز/التثبيت، أولوية البحث. تُعاد كتابة أسطر المزايا في التطبيق من الأرقام عند الحفظ، ويُسجَّل كل تعديل كـ'تعديل باقة'، وتعرض بطاقات الملخص الإجماليات الحقيقية وعدد النشطة/المخفية والباقة الأكثر شراءً.",
      },
      acceptanceCriteria: {
        en: [
          "Changing Silver's price and saving shows the new price after reload and in the app's plan screen and checkout.",
          "Setting a plan to hidden marks it 'مخفية' here and removes it from the app's plans list; existing credits from it keep working.",
          "Closing the drawer with unsaved changes asks to discard; discarding changes nothing.",
          "Invalid values (negative price, 0 days) are refused.",
        ],
        ar: [
          "تغيير سعر الفضية وحفظه يعرض السعر الجديد بعد إعادة التحميل وفي شاشة الباقات والدفع في التطبيق.",
          "جعل الباقة مخفية يعلّمها 'مخفية' هنا ويزيلها من قائمة الباقات في التطبيق؛ والأرصدة الحالية منها تستمر بالعمل.",
          "إغلاق النافذة بتعديلات غير محفوظة يطلب التأكيد؛ والتجاهل لا يغيّر شيئاً.",
          "القيم غير الصالحة (سعر سالب، 0 أيام) تُرفض.",
        ],
      },
      testScenarios: {
        en: [
          "Edit Gold's duration to 90 days, save, open the app's plans — '90 يوم' shows.",
          "Hide Silver, check the app — gone; unhide — back.",
          "Check the Logs tab — the edit appears as 'تعديل باقة'.",
        ],
        ar: [
          "عدّل مدة الذهبية إلى 90 يوماً واحفظ ثم افتح باقات التطبيق — يظهر '90 يوم'.",
          "أخفِ الفضية وتحقق من التطبيق — اختفت؛ أظهرها — عادت.",
          "افحص تبويب السجلات — يظهر التعديل كـ'تعديل باقة'.",
        ],
      },
      updatedIn: "fix/review-findings",
    },
    {
      id: "admin-billing-subscriptions",
      title: {
        en: "Subscriptions table currently renders from mock data (known gap)",
        ar: "جدول الاشتراكات يُعرض حالياً من بيانات وهمية (نقص معروف)",
      },
      priority: "P1",
      story: {
        en: "Verify the /billing Subscriptions tab (BillingMetrics, BillingFilters, SubscriptionsTable, BillingPagination) renders and paginates correctly against MOCK_SUBSCRIPTIONS, so that UI behavior (filtering, sorting, pagination) is validated now while flagging that a live-data regression pass is required once this is wired to the real billing/invoices API.",
        ar: "تحقق من أن تبويب الاشتراكات في /billing (BillingMetrics وBillingFilters وSubscriptionsTable وBillingPagination) يُعرض ويُقسَّم على صفحات بشكل صحيح اعتماداً على MOCK_SUBSCRIPTIONS، حتى يُتحقق من سلوك الواجهة (الفلترة، الترتيب، ترقيم الصفحات) الآن، مع التنويه بأن جولة اختبار انحدار على بيانات حقيقية مطلوبة بمجرد ربط هذا التبويب بواجهة برمجة الفوترة/الفواتير الفعلية.",
      },
      acceptanceCriteria: {
        en: [
          "BillingFilters correctly narrow the mock dataset (status, date range, plan tier as applicable) and BillingMetrics recalculates to match the filtered set.",
          "BillingPagination correctly pages through the full mock dataset with no duplicate/missing rows.",
          "This story must be re-verified against live data once MOCK_SUBSCRIPTIONS is replaced — track as a follow-up rather than a one-time pass.",
        ],
        ar: [
          "BillingFilters يُضيّق بشكل صحيح مجموعة البيانات الوهمية (الحالة، النطاق الزمني، فئة الباقة إن أمكن) وBillingMetrics يعيد الحساب ليطابق المجموعة المفلترة.",
          "BillingPagination يتنقل بشكل صحيح عبر كامل مجموعة البيانات الوهمية دون صفوف مكررة أو مفقودة.",
          "يجب إعادة اختبار هذه القصة على بيانات حقيقية بمجرد استبدال MOCK_SUBSCRIPTIONS — تابعها كمهمة لاحقة، لا كفحص لمرة واحدة.",
        ],
      },
      testScenarios: {
        en: [
          "Apply each available filter individually and in combination, confirming BillingMetrics totals always match the currently-filtered table rows.",
          "Page through the mock dataset fully and count total rows shown vs. the known mock dataset size to confirm no rows are lost.",
          "Flag explicitly in test reports that this is exercising mock data, so a future live-data pass isn't skipped once the backend is connected.",
        ],
        ar: [
          "طبّق كل فلتر متاح منفرداً ومجتمعاً مع غيره، وتأكد أن مجاميع BillingMetrics تطابق دائماً صفوف الجدول المفلترة حالياً.",
          "تصفّح كامل مجموعة البيانات الوهمية واحسب إجمالي الصفوف المعروضة مقارنة بحجم المجموعة الوهمية المعروف للتأكد من عدم فقدان أي صف.",
          "وثّق صراحةً في تقارير الاختبار أن هذا الفحص يعتمد على بيانات وهمية، حتى لا تُتخطى جولة اختبار البيانات الحقيقية لاحقاً بمجرد ربط الواجهة الخلفية.",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "admin-billing-invoices-empty",
      title: {
        en: "Billing lists real subscriptions and invoices",
        ar: "الاشتراكات والفواتير تعرض بيانات حقيقية",
      },
      priority: "P1",
      story: {
        en: "/billing had a mock subscriptions list, fixed metrics (500 / 100 / 10) and an always-empty Invoices tab. Now الاشتراكات lists every subscription from GET /admin/subscriptions: a company's paid or trial period (CompanySubscription: start, end, active until it ends) and an individual's or office's ad-credit plan (UserPlanSlot: active while ads remain; no invoice = «منحة من الإدارة»), newest first. Metrics: total, active, ending within 7 days (company periods), expired/used up. الفواتير lists every Invoice from GET /admin/invoices with its owner persona, item kind (ad plan / feature an ad / company subscription), amount, status, issue and paid dates; metrics: total, paid, pending (incl. overdue) and revenue collected. Search, type, package (subscriptions; the plan names come from the API) and status filters and paging run on the server. Each row's eye opens the account on that persona's الباقة tab.",
        ar: "كانت /billing تعرض قائمة اشتراكات وهمية وأرقاماً ثابتة (500 / 100 / 10) وتبويب فواتير فارغاً دائماً. الآن يعرض تبويب الاشتراكات كل الاشتراكات من GET /admin/subscriptions: فترة شركة مدفوعة أو تجريبية (CompanySubscription: بداية ونهاية، نشطة حتى تنتهي) وباقة إعلانات لفرد أو مكتب (UserPlanSlot: نشطة ما دام فيها إعلانات؛ بلا فاتورة = «منحة من الإدارة»)، الأحدث أولاً. الأرقام: الإجمالي، النشطة، التي تنتهي خلال 7 أيام (فترات الشركات)، المنتهية/المستنفدة. ويعرض تبويب الفواتير كل فاتورة من GET /admin/invoices مع هوية صاحبها ونوع البند (باقة إعلانات / تمييز إعلان / اشتراك شركة) والمبلغ والحالة وتاريخي الإصدار والدفع؛ والأرقام: الإجمالي، المدفوعة، بانتظار الدفع (مع المتأخرة) والإيرادات المحصلة. البحث وفلاتر النوع والباقة (للاشتراكات؛ أسماء الباقات من الـAPI) والحالة والصفحات تعمل على الخادم. أيقونة العين في كل صف تفتح الحساب على تبويب الباقة لتلك الهوية.",
      },
      acceptanceCriteria: {
        en: [
          "No hardcoded rows or numbers: metrics and rows match the database.",
          "A company's trial shows as «الفترة التجريبية», 0 د.ك, with its end date; an admin-granted ad plan shows «منحة من الإدارة» and the ads left.",
          "Filters and search narrow the server's results; the pagination counts are the server's.",
          "Empty results show «لا توجد اشتراكات» / «لا توجد فواتير».",
        ],
        ar: [
          "لا صفوف أو أرقام ثابتة: الأرقام والصفوف تطابق قاعدة البيانات.",
          "الفترة التجريبية لشركة تظهر «الفترة التجريبية» بـ 0 د.ك وتاريخ انتهائها؛ وباقة إعلانات ممنوحة من الإدارة تظهر «منحة من الإدارة» والإعلانات المتبقية.",
          "الفلاتر والبحث تضيّق نتائج الخادم؛ وأعداد الصفحات من الخادم.",
          "النتائج الفارغة تعرض «لا توجد اشتراكات» / «لا توجد فواتير».",
        ],
      },
      testScenarios: {
        en: [
          "Run scripts/dev-demo.sh: the company «الصباح» shows its trial period and the demo invoice PULSE-DEMO-INVOICE (overdue) appears under الفواتير.",
          "Grant a plan from a user's الباقة tab: a new row «منحة من الإدارة» appears for that persona.",
          "Filter المستخدم = الأفراد: no company periods are listed.",
        ],
        ar: [
          "شغّل scripts/dev-demo.sh: تظهر الفترة التجريبية لشركة «الصباح» والفاتورة التجريبية PULSE-DEMO-INVOICE (متأخرة) في الفواتير.",
          "امنح باقة من تبويب الباقة لمستخدم: يظهر صف جديد «منحة من الإدارة» لتلك الهوية.",
          "فلتر المستخدم = الأفراد: لا تظهر فترات الشركات.",
        ],
      },
      updatedIn: "fix/admin-no-mock-data",
    },
    {
      id: "admin-placeholder-pages",
      title: {
        en: "Unbuilt pages are off the side menu; سجل العمليات is built",
        ar: "الصفحات غير المبنية خارج القائمة الجانبية؛ وسجل العمليات مبني",
      },
      priority: "P2",
      story: {
        en: "Deals, Notifications, Content and Settings are still scaffolds, so they're no longer linked from the side menu (their URLs still load their placeholder). Roles (/roles) is now «فريق الإدارة والأدوار» (story admin-team-roles). /logs (سجل العمليات) is built on the admin audit log (GET /admin/logs): every admin action, newest first, with who did it, the account it was about (a link to its السجل tab), the item type and date, a filter by action type and paging; a row opens its details. The dashboard's «اخر الانشطة» shows the four newest of the same actions and links here.",
        ar: "الصفقات والإشعارات والمحتوى والإعدادات لا تزال هياكل، فلم تعد مرتبطة في القائمة الجانبية (عناوينها لا تزال تفتح حالتها الفارغة). أما الأدوار (/roles) فصارت «فريق الإدارة والأدوار» (قصة admin-team-roles). و/logs (سجل العمليات) مبني على سجل تدقيق الإدارة (GET /admin/logs): كل إجراء نفذه مشرف، الأحدث أولاً، مع من نفذه والحساب المعني (رابط لتبويب السجل) ونوع العنصر والتاريخ، وفلتر حسب نوع الإجراء وصفحات؛ والضغط على صف يفتح تفاصيله. وبطاقة «اخر الانشطة» في الرئيسية تعرض أحدث أربعة من نفس الإجراءات وتربط إلى هنا.",
      },
      acceptanceCriteria: {
        en: [
          "The side menu shows البلاغات and سجل العمليات under ادارة المنصة, nothing unbuilt.",
          "An admin action (e.g. sending a notification, changing a plan) appears at the top of /logs and in «اخر الانشطة».",
          "With no actions yet, both show an empty state, never sample entries.",
        ],
        ar: [
          "القائمة الجانبية تعرض البلاغات وسجل العمليات تحت ادارة المنصة، ولا شيء غير مبني.",
          "أي إجراء لمشرف (مثل إرسال إشعار أو تغيير باقة) يظهر أعلى /logs وفي «اخر الانشطة».",
          "بلا إجراءات بعد، يعرض كلاهما حالة فارغة، لا أمثلة.",
        ],
      },
      testScenarios: {
        en: [
          "Send a notification to a user, then open /logs: «إرسال إشعار» by you, about that user, now.",
          "Filter نوع الإجراء = تغيير الباقة: only plan changes remain.",
        ],
        ar: [
          "أرسل إشعاراً لمستخدم ثم افتح /logs: «إرسال إشعار» بواسطتك، عن ذلك المستخدم، الآن.",
          "فلتر نوع الإجراء = تغيير الباقة: تبقى تغييرات الباقات فقط.",
        ],
      },
      updatedIn: "feat/admin-roles-audit",
    },
    {
      id: "admin-no-mock-data",
      title: {
        en: "The admin dashboard shows no invented data",
        ar: "لوحة الإدارة لا تعرض بيانات مختلَقة",
      },
      priority: "P0",
      story: {
        en: "Every name, number and date the admin sees comes from the API; with no data it shows «—» or an empty state. Removed: the dashboard's Figma sample data (shown when the API failed or had no users) and «مرحبا ابراهيم»; the header's «نواف الجارحي» photo, always-red bell and inert search (the signed-in admin's name/email and initial show instead); the users stats' ±% chips; on the user page the fake location, working hours, service areas, Instagram/X links, «اليوم 09:30 صباحاً» / «28 فبراير 2025», licence «74978930863», ad contacts «80» / saves «11» and deletion record, and the services tab's sample services, reports and notes. Now real: last sign-in and activity (sessions), working hours (the app's week), service areas, headquarters, the licence submission date, sold count, services (GET /admin/users/:id/services), ad saves (favorites) and contacts (chats about the ad). Buttons that only said «لم يتم تفعيل» are removed or wired.",
        ar: "كل اسم ورقم وتاريخ يراه المشرف يأتي من الـAPI؛ وبلا بيانات يعرض «—» أو حالة فارغة. أُزيل: بيانات Figma التجريبية في الرئيسية (كانت تظهر عند فشل الـAPI أو عدم وجود مستخدمين) و«مرحبا ابراهيم»؛ وفي الترويسة صورة «نواف الجارحي» والجرس الأحمر دائماً والبحث الذي لا يبحث (يظهر بدلها اسم/بريد المشرف وحرفه الأول)؛ ونسب ±% في إحصاءات المستخدمين؛ وفي صفحة المستخدم الموقع ومواعيد العمل ومناطق الخدمة وروابط Instagram/X الوهمية و«اليوم 09:30 صباحاً» / «28 فبراير 2025» والرخصة «74978930863» وتواصل «80» / حفظ «11» للإعلان وسجل الحذف، وخدمات وبلاغات وملاحظات تبويب الخدمات التجريبية. وأصبح حقيقياً: آخر تسجيل دخول ونشاط (الجلسات)، مواعيد العمل (أسبوع التطبيق)، مناطق الخدمة، المقر، تاريخ إرسال الرخصة، المباعة، الخدمات (GET /admin/users/:id/services)، مرات حفظ الإعلان (المفضلة) والتواصل (المحادثات عنه). الأزرار التي كانت تقول «لم يتم تفعيل» أُزيلت أو رُبطت.",
      },
      acceptanceCriteria: {
        en: [
          "A fresh database shows zeros and empty states everywhere, never sample rows or names.",
          "An account without hours/areas/location shows «—» or hides the field; one with them shows exactly what the app shows.",
          "No button opens an alert saying the action isn't implemented.",
        ],
        ar: [
          "قاعدة بيانات جديدة تعرض أصفاراً وحالات فارغة في كل مكان، ولا صفوف أو أسماء تجريبية.",
          "حساب بلا مواعيد/مناطق/موقع يعرض «—» أو يخفي الحقل؛ ومع وجودها يعرض ما يعرضه التطبيق تماماً.",
          "لا زر يفتح تنبيهاً بأن الإجراء غير مفعّل.",
        ],
      },
      testScenarios: {
        en: [
          "Stop the API and open the dashboard: an error with «إعادة المحاولة», no sample numbers.",
          "Set a company's working hours in the app, open it in the admin: the same lines (e.g. «الأحد - الخميس: 9:00 ص - 5:00 م»).",
          "Favorite an ad from another account: its مرات الحفظ goes up by one.",
        ],
        ar: [
          "أوقف الـAPI وافتح الرئيسية: خطأ مع «إعادة المحاولة»، بلا أرقام تجريبية.",
          "اضبط مواعيد عمل شركة في التطبيق ثم افتحها في الإدارة: نفس الأسطر (مثل «الأحد - الخميس: 9:00 ص - 5:00 م»).",
          "أضف إعلاناً للمفضلة من حساب آخر: تزيد مرات الحفظ واحداً.",
        ],
      },
      updatedIn: "fix/admin-no-mock-data",
    },
    {
      id: "admin-verifications",
      title: {
        en: "Verifications: approving or rejecting new companies and offices",
        ar: "طلبات الاعتماد: قبول أو رفض الشركات والمكاتب الجديدة",
      },
      priority: "P0",
      story: {
        en: "New companies are approved automatically when created, so only offices (and companies an admin set back) wait here. Verify /verifications lists companies and offices waiting for approval (GET /admin/verifications) — from both direct signup and in-app onboarding — and that approving or rejecting (PATCH /admin/identities/:id/status) takes effect in the app: an approved company can publish and receive requests; a rejected one sees 'تم رفض طلب اعتماد حسابك…' when it tries.",
        ar: "الشركات الجديدة تُعتمد تلقائياً عند إنشائها، فلا ينتظر هنا إلا المكاتب (والشركات التي أعادها مسؤول). تحقق من أن /verifications تعرض الشركات والمكاتب المنتظرة للاعتماد (GET /admin/verifications) — من التسجيل المباشر والإضافة من داخل التطبيق — وأن القبول أو الرفض (PATCH /admin/identities/:id/status) ينعكس في التطبيق: الشركة المقبولة تستطيع النشر واستقبال الطلبات؛ والمرفوضة ترى 'تم رفض طلب اعتماد حسابك…' عند المحاولة.",
      },
      acceptanceCriteria: {
        en: [
          "An office added from the app appears in the list as pending; a new company does not, and is already listed in the directory.",
          "Approving it lets it publish; its listing on the directory and map appears.",
          "Rejecting it with a reason blocks publishing with the rejection message.",
        ],
        ar: [
          "المكتب المضاف من التطبيق يظهر في القائمة كقيد المراجعة؛ والشركة الجديدة لا تظهر فيها وهي معروضة في الدليل مباشرة.",
          "قبولها يسمح لها بالنشر؛ ويظهر في الدليل والخريطة.",
          "رفضها مع سبب يمنع النشر مع رسالة الرفض.",
        ],
      },
      testScenarios: {
        en: [
          "Add an office in-app, approve it in /verifications, publish an ad from it.",
        ],
        ar: [
          "أضف مكتباً من التطبيق واعتمده في /verifications ثم انشر إعلاناً منه.",
        ],
      },
      updatedIn: "feat/company-auto-approve",
    },
    {
      id: "admin-feature-packages-api-only",
      title: {
        en: "Feature packages are editable through the admin API only",
        ar: "باقات التمييز قابلة للتعديل عبر واجهة الإدارة البرمجية فقط",
      },
      priority: "P2",
      story: {
        en: "The packages the app sells for featuring an ad are managed by GET/POST /admin/feature-packages and PATCH /admin/feature-packages/:id, but the admin portal has no screen for them yet. Changes are made with an admin token (e.g. from Postman) until one exists.",
        ar: "الباقات التي يبيعها التطبيق لتمييز الإعلان تُدار عبر GET/POST /admin/feature-packages و PATCH /admin/feature-packages/:id، لكن لوحة الإدارة لا تحتوي شاشة لها بعد. تُجرى التعديلات برمز مسؤول (مثلاً من Postman) حتى تتوفر الشاشة.",
      },
      acceptanceCriteria: {
        en: [
          "A package deactivated through the API disappears from the app's 'تمييز الإعلان' sheet.",
          "A price change is what the next Tap charge uses.",
        ],
        ar: [
          "الباقة المعطّلة عبر الواجهة البرمجية تختفي من نافذة 'تمييز الإعلان' في التطبيق.",
          "تغيير السعر هو ما تستخدمه عملية الدفع التالية في Tap.",
        ],
      },
      testScenarios: {
        en: [
          "PATCH a package's price as admin, open the feature sheet in the app — the new price shows.",
        ],
        ar: [
          "عدّل سعر باقة كمسؤول ثم افتح نافذة التمييز في التطبيق — يظهر السعر الجديد.",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "admin-account-suspension",
      title: {
        en: "Suspending or blocking a user signs them out and keeps them out until an admin reactivates",
        ar: "إيقاف أو حظر مستخدم يسجّل خروجه ويمنعه من الدخول حتى تعيد الإدارة تفعيله",
      },
      priority: "P0",
      endUserStory: {
        en: "As an admin, I want to suspend or ban violating accounts, so that they can't use the app until their status is reviewed and can't reactivate themselves.",
        ar: "بصفتي مشرفاً، أريد إيقاف أو حظر الحسابات المخالفة، حتى لا تستخدم التطبيق حتى مراجعة حالتها ولا تستطيع إعادة تفعيل نفسها.",
      },
      story: {
        en: "Verify Users → Suspend (موقوف) / Block (محظور) (PATCH /admin/users/:id/status with suspended/blocked): the account becomes suspended_by_admin / blocked, every session is deleted so an online user is signed out on their next request, and any self-deactivation (suspendedAt/suspendedUntil) is cleared so neither signing in nor the timed-reactivation job can undo it. Signing in with the right password then returns 403 ACCOUNT_SUSPENDED_BY_ADMIN with 'تم إيقاف حسابك من قبل الإدارة. يرجى التواصل مع الدعم.' and changes nothing. Setting the status back to active lets them in.",
        ar: "تحقق من المستخدمين ← إيقاف (موقوف) / حظر (محظور) (PATCH /admin/users/:id/status بالقيمة suspended/blocked): يصبح الحساب suspended_by_admin / blocked، وتُحذف كل جلساته فيُسجَّل خروج المستخدم المتصل عند طلبه التالي، ويُمسح أي تعطيل ذاتي (suspendedAt/suspendedUntil) حتى لا يلغيه تسجيل الدخول ولا مهمة إعادة التفعيل التلقائي. بعدها تسجيل الدخول بكلمة المرور الصحيحة يُرجع 403 ACCOUNT_SUSPENDED_BY_ADMIN مع 'تم إيقاف حسابك من قبل الإدارة. يرجى التواصل مع الدعم.' ولا يغيّر شيئاً. إعادة الحالة إلى نشط تسمح له بالدخول.",
      },
      acceptanceCriteria: {
        en: [
          "After Suspend/Block, the user's open app is signed out on its next request (401).",
          "Login with the right password shows 'تم إيقاف حسابك من قبل الإدارة. يرجى التواصل مع الدعم.' (403); a wrong password still shows the generic invalid-credentials message.",
          "The status stays suspended/blocked after any number of login attempts.",
          "A user who had deactivated their own account and is then suspended by an admin can't get back in by signing in.",
          "Reactivating from the dashboard lets the user sign in again and their ads reappear.",
        ],
        ar: [
          "بعد الإيقاف/الحظر يُسجَّل خروج تطبيق المستخدم المفتوح عند طلبه التالي (401).",
          "تسجيل الدخول بكلمة المرور الصحيحة يعرض 'تم إيقاف حسابك من قبل الإدارة. يرجى التواصل مع الدعم.' (403)؛ وكلمة المرور الخاطئة تعرض رسالة بيانات الدخول العامة.",
          "تبقى الحالة موقوف/محظور مهما تكررت محاولات الدخول.",
          "المستخدم الذي عطّل حسابه بنفسه ثم أوقفته الإدارة لا يستطيع العودة بتسجيل الدخول.",
          "إعادة التفعيل من لوحة التحكم تسمح للمستخدم بالدخول مجدداً وتعود إعلاناته.",
        ],
      },
      testScenarios: {
        en: [
          "Sign a test user in on the app, suspend them from the dashboard, then pull to refresh in the app — signed out to the login screen.",
          "Try to log in as that user — the suspension message appears; check the dashboard still shows موقوف.",
          "Block another test user and try to log in — same message.",
          "Deactivate a test account from the app (حتى أعود), suspend it from the dashboard, then sign in — refused with the suspension message.",
          "Reactivate from the dashboard and sign in — works.",
        ],
        ar: [
          "سجّل دخول مستخدم اختبار في التطبيق، وأوقفه من لوحة التحكم، ثم حدّث الشاشة في التطبيق — يُسجَّل خروجه إلى شاشة الدخول.",
          "حاول الدخول بذلك المستخدم — تظهر رسالة الإيقاف؛ وتأكد أن لوحة التحكم ما زالت تعرض موقوف.",
          "احظر مستخدم اختبار آخر وحاول الدخول — نفس الرسالة.",
          "عطّل حساب اختبار من التطبيق (حتى أعود)، ثم أوقفه من لوحة التحكم، ثم سجّل الدخول — يُرفض برسالة الإيقاف.",
          "أعد التفعيل من لوحة التحكم وسجّل الدخول — يعمل.",
        ],
      },
      updatedIn: "feat/account-state",
    },
    {
      id: "admin-exceptional-feature-applied",
      title: {
        en: "«منح ميزة» really grants every option, with a push and an email",
        ar: "«منح ميزة» يمنح كل الخيارات فعلياً، مع إشعار خارج التطبيق وبريد إلكتروني",
      },
      priority: "P0",
      story: {
        en: "Users → a user → الباقة → إضافة ميزة استثنائية (POST /admin/users/:id/exceptional-feature). Before, only الإعلانات did anything: عدد الصور, مدة نشر الإعلان, أولوية الظهور, الظهور في النتائج المميزة and مدة الامتياز were only written to السجل, and البريد الالكتروني sent no email. Now: الإعلانات adds a package of that many ads to the identity shown; the other options apply to those ads AND to the identity's packages still in use (UserPlanSlot perk* columns), until the end of the مدة الامتياز day (the new ads are lost after it; no date = for good). A grant only raises a benefit (more photos, longer run, priority, featured), never lowers what the plan gives. Featured lasts the ad's whole run. The app's photo limit and «مميز» choice follow, since they come from the package list (GET /plans/publish-options). داخل التطبيق = the in-app notice plus a push to every phone of the account, opening رصيد الحساب as that identity; البريد الالكتروني = an email listing what was granted (accounts without an email are skipped). The switches now start off.",
        ar: "المستخدمون ← مستخدم ← الباقة ← إضافة ميزة استثنائية (POST /admin/users/:id/exceptional-feature). سابقاً كان حقل الإعلانات وحده يعمل: عدد الصور ومدة نشر الإعلان وأولوية الظهور والظهور في النتائج المميزة ومدة الامتياز كانت تُكتب في السجل فقط، والبريد الالكتروني لم يرسل شيئاً. الآن: الإعلانات تضيف باقة بهذا العدد للهوية المعروضة؛ وبقية الخيارات تنطبق على هذه الإعلانات وعلى باقات الهوية المستخدمة حالياً حتى نهاية يوم مدة الامتياز (تنتهي الإعلانات الجديدة بعده؛ بلا تاريخ = دائماً). المنح يرفع الميزة فقط (صور أكثر، مدة أطول، أولوية، تمييز) ولا ينقص ما تعطيه الباقة. التمييز يستمر طوال مدة نشر الإعلان. حد الصور واختيار «مميز» في التطبيق يتبعان ذلك لأنهما من قائمة الباقات. داخل التطبيق = إشعار داخل التطبيق وإشعار على كل هواتف الحساب يفتح رصيد الحساب بتلك الهوية؛ البريد الالكتروني = رسالة بما تم منحه (الحساب بلا بريد يُتخطى). المفاتيح تبدأ مغلقة الآن.",
      },
      acceptanceCriteria: {
        en: [
          "Granting 2 ads with عدد الصور 15 lets the user publish an ad with 15 photos from that package; 16 is refused.",
          "With الظهور في النتائج المميزة on, an ad published from the identity's packages is featured for its whole run; with أولوية الظهور on it is a priority ad.",
          "مدة نشر الإعلان 60 publishes ads for 60 days; a smaller number than the plan's changes nothing.",
          "After the مدة الامتياز day, new ads get the plan's benefits again, and the granted ads can't be used.",
          "With داخل التطبيق ticked, the phone gets a notification while the app is closed; tapping it opens رصيد الحساب as that identity.",
          "With البريد الالكتروني ticked, the account's email receives «مميزات استثنائية» listing what was granted.",
          "A date in the past is refused (400).",
        ],
        ar: [
          "منح إعلانين مع عدد الصور 15 يسمح بنشر إعلان بـ15 صورة من تلك الباقة؛ و16 تُرفض.",
          "مع تفعيل الظهور في النتائج المميزة يكون الإعلان المنشور من باقات الهوية مميزاً طوال مدته؛ ومع أولوية الظهور يكون إعلاناً ذا أولوية.",
          "مدة نشر الإعلان 60 تنشر الإعلانات 60 يوماً؛ والرقم الأقل من الباقة لا يغيّر شيئاً.",
          "بعد يوم مدة الامتياز تعود الإعلانات الجديدة لمزايا الباقة، ولا يمكن استخدام الإعلانات الممنوحة.",
          "مع اختيار داخل التطبيق يصل إشعار للهاتف والتطبيق مغلق؛ والضغط عليه يفتح رصيد الحساب بتلك الهوية.",
          "مع اختيار البريد الالكتروني يصل لبريد الحساب «مميزات استثنائية» بما تم منحه.",
          "التاريخ في الماضي يُرفض (400).",
        ],
      },
      testScenarios: {
        en: [
          "Close the app on a test phone, grant 1 ad with عدد الصور 12, الظهور في النتائج المميزة on, داخل التطبيق ticked — a notification arrives; tap it — رصيد الحساب opens.",
          "Add an ad as «مميز» with 12 photos from the granted package — accepted, shown as featured.",
          "Grant with البريد الالكتروني ticked to an account with your email — the email arrives with the list.",
          "Grant with مدة الامتياز = yesterday — refused.",
        ],
        ar: [
          "أغلق التطبيق على هاتف اختبار، وامنح إعلاناً واحداً بعدد صور 12 مع الظهور في النتائج المميزة واختيار داخل التطبيق — يصل إشعار؛ اضغطه — يفتح رصيد الحساب.",
          "أضف إعلاناً «مميز» بـ12 صورة من الباقة الممنوحة — يُقبل ويظهر مميزاً.",
          "امنح مع اختيار البريد الالكتروني لحساب ببريدك — تصل الرسالة بالقائمة.",
          "امنح مع مدة الامتياز = أمس — يُرفض.",
        ],
      },
      updatedIn: "hotfix/exceptional-feature-real",
    },
    {
      id: "admin-users-send-notification",
      title: {
        en: "«إرسال إشعار للمستخدم» and «ارسال اشعار جماعي» really send",
        ar: "«إرسال إشعار للمستخدم» و«ارسال اشعار جماعي» يرسلان فعلاً",
      },
      priority: "P0",
      story: {
        en: "QA bug: the dialog only waited and closed with a success toast; nothing reached the user, and «ارسال اشعار جماعي» opened it for the first selected user only. It now sends through POST /admin/users/notify, to one user (a row's ⋮ or the user's page) or every selected user: the message goes into their notifications in the app, as a push to each phone they're signed in on, and by email when they have one. A failed send keeps the dialog open with the reason. Each user sent to is recorded in سجل العمليات (USER_NOTIFIED). The admin's text is escaped in the email. One send reaches at most 50 users (the portal selects at most one page, 10): more is refused before anything is sent, with 400 NOTIFY_TOO_MANY_RECIPIENTS «يمكن إرسال الإشعار إلى 50 مستخدماً كحد أقصى في المرة الواحدة (المحدد: N).», and a user listed twice gets it once. Messages to everyone belong to «رسائل بيوتنا الرسمية».",
        ar: "بلاغ QA: كانت النافذة تنتظر ثم تُغلق برسالة نجاح دون أن يصل شيء للمستخدم، و«ارسال اشعار جماعي» يفتحها لأول مستخدم محدد فقط. الآن ترسل عبر POST /admin/users/notify لمستخدم واحد (⋮ في الصف أو صفحة المستخدم) أو لكل المحددين: تصل الرسالة إلى إشعاراتهم في التطبيق، وكإشعار على كل جوال مسجّل الدخول، وبالبريد إن وُجد. عند الفشل تبقى النافذة مفتوحة مع السبب. كل مستخدم أُرسل له يُسجَّل في سجل العمليات (USER_NOTIFIED). نص المشرف يُهرَّب في البريد. الإرسال الواحد يصل إلى 50 مستخدماً كحد أقصى (اللوحة تحدد صفحة واحدة على الأكثر، 10): وما زاد يُرفض قبل إرسال أي شيء بـ 400 NOTIFY_TOO_MANY_RECIPIENTS «يمكن إرسال الإشعار إلى 50 مستخدماً كحد أقصى في المرة الواحدة (المحدد: N).»، والمستخدم المكرر في القائمة يصله مرة واحدة. والرسائل للجميع مكانها «رسائل بيوتنا الرسمية».",
      },
      acceptanceCriteria: {
        en: [
          "Sending to a user signed in on Buyootna Beta: the push arrives and the message is in الإشعارات.",
          "Selecting 3 users and «ارسال اشعار جماعي»: the dialog says «إلى: 3 مستخدمين», and all 3 get it; the toast gives the count.",
          "With the API unreachable, the dialog stays open with «تعذر إرسال الإشعار»; nothing says it was sent.",
          "POST /admin/users/notify with 51 different userIds: 400 NOTIFY_TOO_MANY_RECIPIENTS, and nobody gets anything (no notification, push, email or USER_NOTIFIED row); 50 are sent.",
        ],
        ar: [
          "الإرسال لمستخدم مسجّل في Buyootna Beta: يصل الإشعار على الجوال والرسالة في الإشعارات.",
          "تحديد 3 مستخدمين ثم «ارسال اشعار جماعي»: النافذة تقول «إلى: 3 مستخدمين» ويصل للثلاثة؛ ورسالة النجاح تذكر العدد.",
          "إذا تعذّر الوصول للـ API تبقى النافذة مفتوحة مع «تعذر إرسال الإشعار»؛ ولا شيء يقول إنه أُرسل.",
          "POST /admin/users/notify بـ 51 معرّفاً مختلفاً: 400 NOTIFY_TOO_MANY_RECIPIENTS ولا يصل شيء لأحد (لا إشعار ولا دفع ولا بريد ولا صف USER_NOTIFIED)؛ و50 تُرسل.",
        ],
      },
      testScenarios: {
        en: [
          "On admin.dev, الأفراد › a Beta tester's ⋮ › إرسال إشعار; check the phone and الإشعارات.",
          "Select two users, «ارسال اشعار جماعي», then check سجل العمليات for two USER_NOTIFIED rows.",
          "With an admin token on the dev server, POST /admin/users/notify with 51 made-up userIds — 400 with the 50 limit. Automated: admin-users.service.spec.ts.",
        ],
        ar: [
          "في admin.dev: الأفراد › ⋮ لمختبر Beta › إرسال إشعار؛ تحقق من الجوال والإشعارات.",
          "حدد مستخدمين، «ارسال اشعار جماعي»، ثم تحقق من صفّي USER_NOTIFIED في سجل العمليات.",
          "برمز مشرف على خادم التطوير: POST /admin/users/notify بـ 51 معرّفاً وهمياً ← 400 مع حد الـ 50. آلياً: admin-users.service.spec.ts.",
        ],
      },
      updatedIn: "feat/official-reserved-names",
    },
    {
      id: "admin-activity-days",
      title: {
        en: "«النشاط اليومي»: daily, weekly and monthly active users (Kuwait days)",
        ar: "«النشاط اليومي»: النشطون يومياً وأسبوعياً وشهرياً (بتوقيت الكويت)",
      },
      priority: "P1",
      story: {
        en: "A new page under نظرة عامة › النشاط اليومي (/activity) reads GET /admin/analytics/activity. Four cards (active today, weekly, monthly, stickiness), a line chart (daily / weekly / monthly) and a table, newest day first, for 7, 30 or 90 days. Each number can be shown per account (الحسابات: one person, however many personas) or per persona (الملفات: individual, company, office and provider each count, broken down by type in the table), because owner decision D5 is still open. Every number has an ⓘ with its definition. Days are Kuwait days, midnight to midnight. Admin accounts are left out. A banner says the history starts on the day this shipped: there is nothing to backfill from, because the old «آخر ظهور» is overwritten each time. Before that day the table says «لا توجد بيانات: قبل بدء السجل» rather than showing 0. Weekly appears once there are 7 days of history, and monthly and stickiness once there are 28.",
        ar: "صفحة جديدة في نظرة عامة › النشاط اليومي (/activity) تقرأ GET /admin/analytics/activity. فيها أربع بطاقات (النشطون اليوم، أسبوعياً، شهرياً، الالتصاق) ومخطط خطي (يومياً / أسبوعياً / شهرياً) وجدول، الأحدث أولاً، لمدة 7 أو 30 أو 90 يوماً. ويمكن عرض كل رقم حسب الحساب (الحسابات: شخص واحد مهما كان عدد ملفاته) أو حسب الملف (الملفات: الفرد والشركة والمكتب والمزود يُعدّ كل منها، مع التفصيل حسب النوع في الجدول)، لأن قرار المالك D5 لم يُحسم بعد. ولكل رقم ⓘ بتعريفه. الأيام بتوقيت الكويت من منتصف الليل إلى منتصف الليل. وحسابات المشرفين مستبعدة. وتقول لافتة إن السجل يبدأ يوم إطلاق الميزة: لا يوجد ما يُسترجع، لأن «آخر ظهور» القديم يُستبدل كل مرة. وقبل ذلك اليوم يقول الجدول «لا توجد بيانات: قبل بدء السجل» بدل أن يعرض 0. ويظهر الرقم الأسبوعي بعد 7 أيام من السجل، والشهري والالتصاق بعد 28 يوماً.",
      },
      acceptanceCriteria: {
        en: [
          "Needs the «growth.analytics.view» permission (the built-in roles that have it: Owner, Admin, Analyst and View only): without it the menu item is hidden and GET /admin/analytics/activity answers 403.",
          "On the day it ships: the banner gives that day, today's row says «(حتى الآن)», and weekly / monthly / stickiness show «—» with «السجل أقصر من 7 أيام» and «السجل أقصر من 28 يوماً».",
          "Use the app on Beta with two personas of one account: «يومياً» goes up by 1 under الحسابات and by 2 under الملفات.",
          "Use the admin panel only, with an admin account: no number changes.",
          "Every card and every column header has an ⓘ that shows its definition on hover.",
          "Days before the history started read «لا توجد بيانات: قبل بدء السجل», never 0.",
        ],
        ar: [
          "تحتاج صلاحية «growth.analytics.view» (الأدوار الجاهزة التي تملكها: المالك والمدير العام والمحلل والمشاهدة فقط): بدونها يختفي البند من القائمة ويعيد GET /admin/analytics/activity الرمز 403.",
          "يوم الإطلاق: تذكر اللافتة ذلك اليوم، وصف اليوم يقول «(حتى الآن)»، والأسبوعي والشهري والالتصاق «—» مع «السجل أقصر من 7 أيام» و«السجل أقصر من 28 يوماً».",
          "استخدم التطبيق على Beta بملفين لحساب واحد: يزيد «يومياً» 1 في الحسابات و2 في الملفات.",
          "استخدم لوحة التحكم وحدها بحساب مشرف: لا يتغير أي رقم.",
          "لكل بطاقة وكل عنوان عمود ⓘ يعرض تعريفه عند المرور عليه.",
          "الأيام قبل بدء السجل تقول «لا توجد بيانات: قبل بدء السجل» ولا تعرض 0 أبداً.",
        ],
      },
      testScenarios: {
        en: [
          "On admin.dev: open النشاط اليومي, note today's numbers, open Buyootna Beta with a non-admin tester and switch persona once, wait a minute, reload: الحسابات +1 and الملفات +2.",
          "Switch 7 أيام / 30 يوماً / 90 يوماً and الحسابات / الملفات; the chart and table follow.",
          "After 23:59 Kuwait time, use the app again: the activity shows on the new day's row.",
        ],
        ar: [
          "على admin.dev: افتح النشاط اليومي ودوّن أرقام اليوم، ثم افتح Buyootna Beta بمختبر غير مشرف وبدّل الملف مرة، وانتظر دقيقة وأعد التحميل: الحسابات +1 والملفات +2.",
          "بدّل بين 7 أيام / 30 يوماً / 90 يوماً وبين الحسابات / الملفات؛ يتبعها المخطط والجدول.",
          "بعد 23:59 بتوقيت الكويت استخدم التطبيق مرة أخرى: يظهر النشاط في صف اليوم الجديد.",
        ],
      },
      updatedIn: "feat/admin-activity-days",
    },
    {
      id: "admin-growth-retention",
      title: {
        en: "«النمو والاحتفاظ»: new accounts, sign-up methods, self-suspensions, weekly retention cohorts and lifecycle",
        ar: "«النمو والاحتفاظ»: الحسابات الجديدة وطرق التسجيل والتعطيل الذاتي والاحتفاظ الأسبوعي ودورة الحسابات",
      },
      priority: "P1",
      story: {
        en: "Super Admin plan P1-2, behind the admin flag admin-v2-analytics. A new page under إدارة الحسابات › النمو والاحتفاظ (/growth). For 7, 30 or 90 days, it shows new accounts against the same number of days before (with «جديد» when there were none before, never 0%), new personas by type, how new accounts signed up (phone, email, Google, Apple), and self-suspensions with their reasons and how many came back. A line chart shows new accounts and personas per day. Below that is a weekly retention heat map: rows are signup weeks (Saturday start), and columns W0…W8 give the share of each week's accounts that used the app in week W+n or any later week. A size-weighted average row uses finished weeks only. An admin with users.view can click a cell to see the accounts that came back, or didn't, each linking to the account page. Lifecycle bars show new, returning, resurrecting and dormant accounts per week, with dormant below zero. The numbers come from GET /admin/analytics/growth, /retention and /retention/users, read live from User, Identity, SocialAccount, AccountSuspension and ActivityDay. Counts are per account, and internal accounts (admins, App Store review, QA numbers) are left out. The heat map starts at the first week of the activity history: until there are 8 weeks, it shows the weeks there are and says so. A dashed cell is a week still running, or one that starts before the history began, in which case its number is a floor and carries ≥. DAU / WAU / MAU and stickiness stay on «النشاط اليومي», which this page links to.",
        ar: "خطة الإدارة العليا P1-2، خلف مفتاح المشرف admin-v2-analytics. صفحة جديدة في إدارة الحسابات › النمو والاحتفاظ (/growth). لمدة 7 أو 30 أو 90 يوماً تعرض الحسابات الجديدة مقارنةً بالعدد نفسه من الأيام قبلها (و«جديد» إذا لم يكن قبلها شيء، لا 0% أبداً)، والملفات الجديدة حسب النوع، وكيف سجّلت الحسابات الجديدة (الهاتف، البريد، Google، Apple)، والتعطيل الذاتي مع أسبابه وكم عاد. ويعرض مخطط خطي الحسابات والملفات الجديدة يومياً. وتحت ذلك خريطة الاحتفاظ الأسبوعي: الصفوف أسابيع التسجيل (تبدأ السبت)، والأعمدة W0…W8 تعطي نسبة حسابات كل أسبوع التي استخدمت التطبيق في الأسبوع W+n أو أي أسبوع بعده. وصف المتوسط موزون بحجم المجموعة ومن الأسابيع المنتهية فقط. والمشرف الذي يملك users.view يضغط على خانة ليرى الحسابات التي عادت أو لم تعد، ولكل منها رابط إلى صفحة الحساب. وتعرض أعمدة دورة الحسابات الجدد والعائدين ومن رجعوا بعد غياب ومن غابوا أسبوعياً، ومن غابوا تحت الصفر. الأرقام من GET /admin/analytics/growth و/retention و/retention/users، تُقرأ مباشرة من User وIdentity وSocialAccount وAccountSuspension وActivityDay. والعد لكل حساب، والحسابات الداخلية (المشرفون، مراجعة App Store، أرقام الاختبار) مستبعدة. وتبدأ الخريطة من أول أسبوع في سجل النشاط: قبل أن يكتمل 8 أسابيع تعرض الأسابيع الموجودة وتقول ذلك. والخانة بخط متقطع أسبوعٌ لم ينتهِ، أو يبدأ قبل بدء السجل فيكون رقمها حداً أدنى وعليه ≥. ويبقى النشطون يومياً وأسبوعياً وشهرياً والالتصاق في «النشاط اليومي»، وتربط الصفحة إليها.",
      },
      acceptanceCriteria: {
        en: [
          "With admin-v2-analytics off for you: no «النمو والاحتفاظ» in the menu, and /growth says «هذه الصفحة غير مفعّلة بعد».",
          "Needs growth.analytics.view: without it the item is hidden and GET /admin/analytics/growth and /retention answer 403. The accounts list behind a cell needs users.view (403 without it, and the cells aren't clickable).",
          "Create one account on Beta: «حسابات جديدة» goes up by 1 on today's point, and «طريقة التسجيل» counts it under its method (Google / Apple if it signed up with them, otherwise phone or email; linking Google later doesn't change it).",
          "An account created at 23:30 Kuwait time counts on that day, not the next. One created on a Friday belongs to the week that started the Saturday before.",
          "Suspend a test account from the app (تعطيل مؤقت) with two reasons: «مرات التعطيل» goes up by 1 and both reasons by 1. Sign in again: «عادوا» goes up by 1. The «أخرى» text never appears.",
          "A new admin, review or QA-number account changes no number.",
          "Heat map: W0 of this week is dashed and can still grow, future cells are empty, and a click on a cell lists exactly as many accounts as it shows, split into «عادوا» and «لم يعودوا», 50 per page.",
          "Every panel and section has an ⓘ with its definition.",
        ],
        ar: [
          "والمفتاح admin-v2-analytics مطفأ لك: لا يظهر «النمو والاحتفاظ» في القائمة، و/growth تقول «هذه الصفحة غير مفعّلة بعد».",
          "تحتاج growth.analytics.view: بدونها يختفي البند ويعيد GET /admin/analytics/growth و/retention الرمز 403. وقائمة الحسابات خلف الخانة تحتاج users.view (403 بدونها، ولا يمكن الضغط على الخانات).",
          "أنشئ حساباً واحداً على Beta: تزيد «حسابات جديدة» 1 في نقطة اليوم، وتعدّه «طريقة التسجيل» تحت طريقته (Google / Apple إذا سجّل بهما، وإلا الهاتف أو البريد؛ وربط Google لاحقاً لا يغيّرها).",
          "الحساب المنشأ الساعة 23:30 بتوقيت الكويت يُعدّ في ذلك اليوم لا الذي بعده. والمنشأ يوم الجمعة يتبع الأسبوع الذي بدأ السبت قبله.",
          "عطّل حساب اختبار من التطبيق (تعطيل مؤقت) بسببين: تزيد «مرات التعطيل» 1 وكل سبب 1. ثم ادخل مرة أخرى: تزيد «عادوا» 1. ولا يظهر نص «أخرى» أبداً.",
          "حساب مشرف أو مراجعة أو رقم اختبار جديد لا يغيّر أي رقم.",
          "الخريطة: W0 لهذا الأسبوع بخط متقطع وقد يزيد، والخانات المستقبلية فارغة، والضغط على خانة يعرض عدد الحسابات نفسه الذي تعرضه، مقسمة إلى «عادوا» و«لم يعودوا»، 50 في الصفحة.",
          "لكل لوحة وقسم ⓘ بتعريفه.",
        ],
      },
      testScenarios: {
        en: [
          "On admin.dev: turn admin-v2-analytics on (TESTERS) for your admin account in مفاتيح الميزات, open النمو والاحتفاظ, and switch 7 أيام / 30 يوماً / 90 يوماً.",
          "On Buyootna Beta: sign up a new test account with Google, wait a minute, reload: +1 under Google and +1 on today's point.",
          "Click a heat-map cell, switch «عادوا» / «لم يعودوا», and open an account from the list.",
          "Automated: admin-growth.service.spec.ts (rules), and verify-growth.db.spec.ts against a throwaway Postgres (VERIFY_GROWTH_DB) with hand-counted numbers, Kuwait midnight and Friday-to-Saturday edges included.",
        ],
        ar: [
          "على admin.dev: شغّل admin-v2-analytics (TESTERS) لحساب المشرف الخاص بك في مفاتيح الميزات، وافتح النمو والاحتفاظ، وبدّل بين 7 أيام / 30 يوماً / 90 يوماً.",
          "على Buyootna Beta: سجّل حساب اختبار جديداً بـ Google، وانتظر دقيقة وأعد التحميل: +1 تحت Google و+1 في نقطة اليوم.",
          "اضغط على خانة في الخريطة، وبدّل «عادوا» / «لم يعودوا»، وافتح حساباً من القائمة.",
          "آلياً: admin-growth.service.spec.ts (القواعد)، وverify-growth.db.spec.ts على قاعدة Postgres مؤقتة (VERIFY_GROWTH_DB) بأرقام محسوبة يدوياً، مع حدود منتصف الليل بتوقيت الكويت والانتقال من الجمعة إلى السبت.",
        ],
      },
      updatedIn: "feat/admin-growth",
    },
    {
      id: "admin-two-step-sign-in",
      title: {
        en: "Admin portal: 2-step sign-in with an authenticator app, and an 8-hour portal session",
        ar: "لوحة التحكم: التحقق بخطوتين بتطبيق مصادقة، وجلسة لوحة التحكم 8 ساعات",
      },
      priority: "P0",
      story: {
        en: "Super Admin plan P0-3 (owner decisions 2026-12-21). After the password, the portal swaps the app's 7-day token for its own 8-hour token (POST /admin/session); every /admin route needs that portal token, and signing in to the app still lasts 7 days. Any admin can set up 2-step from the top bar menu › «التحقق بخطوتين»: scan the QR code with an authenticator app (Google or Microsoft Authenticator), enter the first code, and save the 10 backup codes shown once. From then on, the portal asks for a 6-digit code (or a backup code) after the password. Five wrong codes lock it for 15 minutes, and a code can't be used twice. It ships optional: nobody is blocked. When the server's ADMIN_TWO_STEP_REQUIRED_FROM date comes, an admin without it can only reach the set-up page. An Owner can reset another admin's 2-step from «فريق الإدارة والأدوار» (with a reason, in سجل العمليات); if the only Owner loses both phone and codes, apps/api/prisma/manual-scripts/reset_admin_two_step.sql resets it on the server.",
        ar: "خطة الإدارة العليا P0-3 (قرارات المالك 2026-12-21). بعد كلمة المرور تستبدل لوحة التحكم رمز التطبيق (7 أيام) برمزها الخاص لمدة 8 ساعات (POST /admin/session)؛ وكل مسارات /admin تحتاج هذا الرمز، ويبقى الدخول إلى التطبيق 7 أيام. ويستطيع أي مشرف إعداد التحقق بخطوتين من قائمة الشريط العلوي › «التحقق بخطوتين»: يمسح رمز QR بتطبيق مصادقة (Google أو Microsoft Authenticator)، ويدخل أول رمز، ويحفظ الرموز الاحتياطية العشرة التي تظهر مرة واحدة. وبعدها تطلب لوحة التحكم رمزاً من 6 أرقام (أو رمزاً احتياطياً) بعد كلمة المرور. وخمسة رموز خاطئة تقفله 15 دقيقة، ولا يُستخدم الرمز مرتين. ويصدر اختيارياً: لا يُمنع أحد. وعندما يحين تاريخ ADMIN_TWO_STEP_REQUIRED_FROM في الخادم، لا يصل المشرف الذي لم يفعّله إلا إلى صفحة الإعداد. ويستطيع المالك إعادة ضبط التحقق بخطوتين لمشرف آخر من «فريق الإدارة والأدوار» (مع السبب، في سجل العمليات)؛ وإذا فقد المالك الوحيد هاتفه والرموز معاً يعيد ضبطه apps/api/prisma/manual-scripts/reset_admin_two_step.sql في الخادم.",
      },
      acceptanceCriteria: {
        en: [
          "An admin without 2-step signs in with the password only, as before, and lands on the dashboard.",
          "Set it up: QR and key shown, a wrong code is refused, the right one shows 10 backup codes (copy / download) and the admin carries on without signing in again.",
          "Sign out and in: after the password the portal asks for the code; a right code opens the dashboard, a wrong one says «رمز التحقق غير صحيح».",
          "A backup code works once; the second time it's refused, and «التحقق بخطوتين» shows 9 left.",
          "Five wrong codes: «محاولات خاطئة كثيرة» for 15 minutes, even with a right code.",
          "8 hours after signing in to the portal, the next action goes back to the sign-in page; the app on the same account stays signed in.",
          "Owner: «فريق الإدارة والأدوار» shows each admin's 2-step; «إعادة ضبط التحقق بخطوتين» asks for a reason and the entry appears in سجل العمليات. A non-Owner gets 403.",
          "Every step is in سجل العمليات: دخول لوحة التحكم, تفعيل التحقق بخطوتين, رمز تحقق بخطوتين خاطئ, استخدام رمز احتياطي, إعادة ضبط التحقق بخطوتين.",
        ],
        ar: [
          "المشرف الذي لم يفعّل التحقق بخطوتين يدخل بكلمة المرور فقط كما كان، ويصل إلى لوحة التحكم.",
          "الإعداد: يظهر رمز QR والمفتاح، ويُرفض الرمز الخاطئ، ويُظهر الصحيح 10 رموز احتياطية (نسخ / تنزيل) ويتابع المشرف بلا دخول جديد.",
          "اخرج وادخل: بعد كلمة المرور تطلب اللوحة الرمز؛ الرمز الصحيح يفتح لوحة التحكم، والخاطئ يقول «رمز التحقق غير صحيح».",
          "الرمز الاحتياطي يعمل مرة واحدة؛ وفي المرة الثانية يُرفض، وتُظهر «التحقق بخطوتين» أنه بقي 9.",
          "خمسة رموز خاطئة: «محاولات خاطئة كثيرة» لمدة 15 دقيقة، حتى مع رمز صحيح.",
          "بعد 8 ساعات من دخول اللوحة يعود أول إجراء إلى صفحة الدخول؛ ويبقى التطبيق على الحساب نفسه مسجلاً.",
          "المالك: يعرض «فريق الإدارة والأدوار» حالة التحقق بخطوتين لكل مشرف؛ و«إعادة ضبط التحقق بخطوتين» تطلب السبب ويظهر القيد في سجل العمليات. وغير المالك يحصل على 403.",
          "كل خطوة في سجل العمليات: دخول لوحة التحكم، تفعيل التحقق بخطوتين، رمز تحقق بخطوتين خاطئ، استخدام رمز احتياطي، إعادة ضبط التحقق بخطوتين.",
        ],
      },
      testScenarios: {
        en: [
          "On admin.dev with a test admin: set up 2-step with Google Authenticator, sign out, sign in with a code, then with a backup code.",
          "As Owner (with admin-v2-access on for you), reset the test admin's 2-step and check سجل العمليات.",
          "On the dev server only: set ADMIN_TWO_STEP_REQUIRED_FROM to a past date and restart the API; an admin without 2-step lands on the set-up page and nothing else opens. Remove it afterwards.",
          "Automated: pnpm --filter api test -- admin auth (two-step service, TOTP RFC 6238 vectors, AdminGuard, route permissions).",
        ],
        ar: [
          "على admin.dev بمشرف تجريبي: فعّل التحقق بخطوتين بـ Google Authenticator، واخرج، وادخل برمز، ثم برمز احتياطي.",
          "كمالك (مع تفعيل admin-v2-access لك)، أعد ضبط التحقق بخطوتين للمشرف التجريبي وراجع سجل العمليات.",
          "على خادم التطوير فقط: اضبط ADMIN_TWO_STEP_REQUIRED_FROM بتاريخ مضى وأعد تشغيل الـ API؛ يصل المشرف الذي لم يفعّله إلى صفحة الإعداد ولا يفتح غيرها. ثم احذفه.",
          "آلياً: pnpm --filter api test -- admin auth (خدمة التحقق بخطوتين، ومتجهات TOTP من RFC 6238، وAdminGuard، وصلاحيات المسارات).",
        ],
      },
      updatedIn: "feat/admin-two-step",
    },
    {
      id: "admin-safe-exports",
      title: {
        en: "Admin exports: formula-safe CSV, at most 5,000 rows, and ticked users exported through the audited export",
        ar: "تصدير لوحة التحكم: ملفات CSV آمنة من الصيغ، و5,000 صف كحد أقصى، وتصدير المحددين عبر التصدير المسجَّل",
      },
      priority: "P0",
      story: {
        en: "Super Admin plan P0-6. Every CSV the admin downloads (users, verification requests, a user's invoices, requests and package history) is safe to open in Excel or Google Sheets: a cell starting with = + - @ opens as text with a leading ', so a name like =HYPERLINK(...) can't run. Phone numbers like +965… stay as they are. The users export (GET /admin/users/export, users.export permission, audited as USERS_EXPORTED with the filters and row count) refuses more than 5,000 matching accounts with «النتائج N حساباً، والحد للتصدير 5,000. ضيّق التصفية ثم صدّر.» rather than cutting the file short. «تصدير المحدد» in the users table used to build the file in the browser, with no permission check and no audit entry. It now goes through the same export with the ticked ids, so it needs users.export and is in سجل العمليات. The users list (GET /admin/users) returns at most 100 rows a page; a bigger list is an export.",
        ar: "خطة الإدارة العليا P0-6. كل ملف CSV ينزّله المشرف (الحسابات، وطلبات التوثيق، وفواتير المستخدم وطلباته وسجل باقاته) آمن للفتح في Excel أو Google Sheets: الخلية التي تبدأ بـ = + - @ تُفتح نصاً مع ' في أولها، فلا يعمل اسم مثل =HYPERLINK(...). وأرقام الهواتف مثل +965… تبقى كما هي. وتصدير الحسابات (GET /admin/users/export، صلاحية users.export، ويُسجَّل USERS_EXPORTED مع التصفية وعدد الصفوف) يرفض أكثر من 5,000 حساب مطابق برسالة «النتائج N حساباً، والحد للتصدير 5,000. ضيّق التصفية ثم صدّر.» بدل أن يقطع الملف. و«تصدير المحدد» في جدول الحسابات كان يبني الملف في المتصفح بلا فحص صلاحية ولا قيد في السجل. والآن يمر بالتصدير نفسه مع المعرّفات المحددة، فيحتاج users.export ويظهر في سجل العمليات. وقائمة الحسابات (GET /admin/users) تعيد 100 صف كحد أقصى في الصفحة؛ والقائمة الأكبر تصدير.",
      },
      acceptanceCriteria: {
        en: [
          "A test user named =1+1 exports as '=1+1 and Excel shows the text, not 2.",
          "Phone numbers in the export read +965… without a '.",
          "An export of more than 5,000 accounts shows the «ضيّق التصفية» message and downloads nothing.",
          "Tick two users › «تصدير المحدد»: the file has those two, and سجل العمليات shows «تصدير الحسابات» with their ids and 2 rows.",
          "An admin without users.export can't use «تصدير المحدد» (403).",
          "GET /admin/users?limit=101 answers 400; the users table (10 a page) works as before.",
        ],
        ar: [
          "مستخدم تجريبي اسمه =1+1 يُصدَّر '=1+1 ويعرض Excel النص لا 2.",
          "أرقام الهواتف في الملف تظهر +965… بلا '.",
          "تصدير أكثر من 5,000 حساب يعرض رسالة «ضيّق التصفية» ولا ينزّل شيئاً.",
          "حدد مستخدمَين ← «تصدير المحدد»: الملف فيه الاثنان، وسجل العمليات يعرض «تصدير الحسابات» بمعرّفاتهما و2 صف.",
          "المشرف بلا صلاحية users.export لا يستطيع «تصدير المحدد» (403).",
          "GET /admin/users?limit=101 يعيد 400؛ وجدول الحسابات (10 في الصفحة) يعمل كما كان.",
        ],
      },
      testScenarios: {
        en: [
          "On admin.dev: rename a test user to =1+1, export the users and open the file in Excel or Google Sheets.",
          "Tick two users and export them; check سجل العمليات.",
          "Automated: pnpm --filter api test -- admin (csv-cell, export cap, filter DTO).",
        ],
        ar: [
          "على admin.dev: غيّر اسم مستخدم تجريبي إلى =1+1، وصدّر الحسابات وافتح الملف في Excel أو Google Sheets.",
          "حدد مستخدمَين وصدّرهما؛ وراجع سجل العمليات.",
          "آلياً: pnpm --filter api test -- admin (csv-cell وحد التصدير وDTO التصفية).",
        ],
      },
      updatedIn: "feat/admin-safe-exports",
    },
    {
      id: "admin-executive-overview-v2",
      title: {
        en: "Dashboard v2: needs attention, six cards with a compare period, active users, revenue by product, lifecycle",
        ar: "لوحة التحكم 2: ما يحتاج انتباهك، وست بطاقات مع المقارنة، والحسابات النشطة، والإيرادات حسب المنتج، ودورة حياة المستخدمين",
      },
      priority: "P2",
      story: {
        en: "Super Admin plan P1-1. With the admin-v2-overview flag on for the admin, «لوحة التحكم» opens with: a «يحتاج انتباهك» strip (verification requests waiting, reports waiting over 12 hours, each a link; failed jobs, failed payments and alerts show «قريباً» until P1-6 / P2 add their data); six cards (daily active accounts on average, monthly active, new accounts, live ads, chats started, revenue), each with an ⓘ giving its definition and source, against the same number of days just before («جديد» when there was nothing before, never 0%); active accounts per day with a 7-day mean; revenue by product (ad plans, featured ads, company subscriptions, other) over 12 Kuwait months; and weekly lifecycle (new, returning, resurrecting, dormant; Saturday weeks, provisional D9). Ranges: 7, 28 or 90 complete Kuwait days, comparison on or off. The numbers come from a new nightly rollup (MetricDaily, 03:30 Kuwait and 30 seconds after the API starts) that rebuilds the last 3 days, fills any missing day of the last 400 from the existing tables, and takes the live-ads count once a night. Internal accounts (admins, App Store review, QA numbers) are left out. The queues and registrations below are unchanged; with the flag off the old dashboard shows.",
        ar: "خطة المشرف العام P1-1. حين يكون العلم admin-v2-overview مفعّلاً للمشرف، تبدأ «لوحة التحكم» بـ: شريط «يحتاج انتباهك» (طلبات التوثيق المنتظرة، والبلاغات المنتظرة أكثر من 12 ساعة، وكل منها رابط؛ وتظهر المهام الفاشلة والمدفوعات الفاشلة والتنبيهات «قريباً» حتى تضيف P1-6 / P2 بياناتها)؛ وست بطاقات (متوسط الحسابات النشطة يومياً، والنشطة شهرياً، والحسابات الجديدة، والإعلانات المنشورة، والمحادثات التي بدأت، والإيرادات)، لكل منها ⓘ بتعريفها ومصدرها، مقارنةً بالعدد نفسه من الأيام قبلها مباشرة («جديد» حين لم يكن هناك شيء قبلها، ولا 0% أبداً)؛ والحسابات النشطة يومياً مع متوسط 7 أيام؛ والإيرادات حسب المنتج (باقات الإعلانات، وتمييز الإعلانات، واشتراكات الشركات، وأخرى) على 12 شهراً بتوقيت الكويت؛ ودورة الحياة أسبوعياً (جدد، وعائدون، ومستعادون، وخاملون؛ الأسبوع من السبت، D9 مؤقت). المدد: 7 أو 28 أو 90 يوماً كاملة بتوقيت الكويت، مع المقارنة أو دونها. والأرقام من تجميع ليلي جديد (MetricDaily، الساعة 3:30 بتوقيت الكويت وبعد تشغيل الخادم بنصف دقيقة) يعيد بناء آخر 3 أيام، ويملأ أي يوم ناقص من آخر 400 من الجداول الموجودة، ويلتقط عدد الإعلانات المنشورة مرة كل ليلة. والحسابات الداخلية (المشرفون، وحسابات مراجعة App Store، وأرقام الاختبار) مستبعدة. والقوائم والتسجيلات أسفلها كما هي؛ ومع إيقاف العلم تظهر اللوحة القديمة.",
      },
      acceptanceCriteria: {
        en: [
          "Every card has its definition and source (ⓘ).",
          "The compare period is the same number of days just before; turning it off removes the badges.",
          "Totals match a manual SQL check on dev: revenue equals paid invoices by paidAt in Kuwait days; new accounts equal accounts created in the range.",
          "With admin-v2-overview off, the dashboard is exactly as before.",
        ],
        ar: [
          "لكل بطاقة تعريفها ومصدرها (ⓘ).",
          "مدة المقارنة هي العدد نفسه من الأيام قبلها مباشرة؛ وإيقافها يزيل الشارات.",
          "المجاميع تطابق فحصاً يدوياً بـSQL على dev: الإيرادات = الفواتير المدفوعة حسب تاريخ الدفع بأيام الكويت؛ والحسابات الجديدة = المنشأة في المدة.",
          "مع إيقاف admin-v2-overview تبقى اللوحة كما كانت تماماً.",
        ],
      },
      testScenarios: {
        en: [
          "On dev, create the flag admin-v2-overview (TESTERS, your admin account), open «لوحة التحكم», switch 7 / 28 / 90 days and the comparison.",
          "Compare the revenue card with «الاشتراكات والفواتير» for the same days, and «طلبات توثيق بانتظار المراجعة» with the verifications page.",
          "Automated: admin-overview.service.spec, metric-rollup.service.spec; verify-overview.db.spec on a throwaway Postgres (hand-counted numbers, Kuwait midnight, admins out, re-run without duplicates).",
        ],
        ar: [
          "على dev أنشئ العلم admin-v2-overview (TESTERS، حسابك المشرف)، وافتح «لوحة التحكم»، وبدّل بين 7 / 28 / 90 يوماً وبين المقارنة وعدمها.",
          "قارن بطاقة الإيرادات بصفحة «الاشتراكات والفواتير» للأيام نفسها، و«طلبات توثيق بانتظار المراجعة» بصفحة التوثيق.",
          "آلياً: admin-overview.service.spec وmetric-rollup.service.spec؛ وverify-overview.db.spec على Postgres مؤقت (أرقام محسوبة يدوياً، ومنتصف الليل بتوقيت الكويت، واستبعاد المشرفين، وإعادة التشغيل دون تكرار).",
        ],
      },
      updatedIn: "feat/admin-overview-v2",
    },
    {
      id: "admin-marketplace",
      title: {
        en: "«السوق»: supply and demand from existing data (ads, closings, price drops, favorites, alerts, company requests, places)",
        ar: "«السوق»: العرض والطلب من البيانات الموجودة (الإعلانات والإغلاقات وخفض الأسعار والمفضلة والتنبيهات وطلبات الشركات والمناطق)",
      },
      priority: "P1",
      story: {
        en: "Super Admin plan P1-3, behind the admin flag admin-v2-analytics (needs growth.analytics.view). A new menu group السوق › العرض والطلب (/marketplace) reads GET /admin/analytics/marketplace for 7, 30 or 90 days, each number against the same number of days before («جديد» when there was none). Supply: ads live now, by type and by category; ads published; closings by reason (sold, rented, exchanged, closed without a deal); median days from publishing to a deal; price drops (raises don't count). It also has a daily chart of published and closed ads, and a chart of ads live at the end of each day, from the nightly snapshot added in P1-1 (no point for today or before the snapshot started). Demand: favorites, new search alerts, active alerts, alert matches, and company offers sent. Searches show «قريباً» because they aren't recorded until P2-2. Company requests: created → got an offer → an offer accepted → finished, with the step-to-step share and the median hours to the first offer. Places: a table per governorate or per area (the 100 busiest) with ads live now, ads published, the views of those ads (a lifetime counter, said in the ⓘ), chats started on ads there and closings. Ads of admin, App Store review and QA-number accounts are left out. The nightly snapshot now also stores the live count by listing type and by governorate, for later trend charts; the dashboard keeps reading only the total.",
        ar: "خطة الإدارة العليا P1-3، خلف مفتاح المشرف admin-v2-analytics (تحتاج growth.analytics.view). مجموعة جديدة في القائمة: السوق › العرض والطلب (/marketplace)، تقرأ GET /admin/analytics/marketplace لمدة 7 أو 30 أو 90 يوماً، وكل رقم مقارن بالعدد نفسه من الأيام قبلها («جديد» إذا لم يكن قبلها شيء). العرض: المنشور الآن حسب النوع والفئة؛ وما نُشر؛ والإغلاقات حسب السبب (بيع، تأجير، تبديل، بلا صفقة)؛ ووسيط الأيام من النشر إلى الصفقة؛ ومرات خفض السعر (الرفع لا يُعدّ). وفيها مخطط يومي للنشر والإغلاق، ومخطط للمنشور في نهاية كل يوم من اللقطة الليلية التي أضافتها P1-1 (لا نقطة لليوم الحالي ولا قبل بدء اللقطة). الطلب: المفضلة، وتنبيهات البحث الجديدة والمفعّلة والتطابقات، وعروض الشركات. وتظهر عمليات البحث «قريباً» لأنها لا تُسجَّل قبل P2-2. طلبات الشركات: أُنشئ ← وصله عرض ← قُبل عرض ← أُنهي، مع نسبة كل خطوة من التي قبلها ووسيط الساعات حتى أول عرض. المناطق: جدول لكل محافظة أو لكل منطقة (أنشط 100) فيه المنشور الآن وما نُشر ومشاهداته (عدّاد تراكمي، كما يقول ⓘ) والمحادثات على إعلانات فيها والإغلاقات. وإعلانات حسابات المشرفين ومراجعة App Store وأرقام الاختبار مستبعدة. وصارت اللقطة الليلية تحفظ أيضاً عدد المنشور حسب النوع والمحافظة لمخططات لاحقة؛ وتبقى لوحة التحكم تقرأ المجموع فقط.",
      },
      acceptanceCriteria: {
        en: [
          "With admin-v2-analytics off for you: no السوق group in the menu, and /marketplace says «هذه الصفحة غير مفعّلة بعد». Without growth.analytics.view: hidden, and the API answers 403.",
          "Publish an ad on Beta: «منشور الآن» +1, «نُشر في المدة» +1, today's point on the chart +1, and its governorate row +1 in both columns.",
          "Close it as «تم البيع»: «أُغلق بصفقة» +1 and «تم البيع» +1; close another «بلا صفقة»: only the closings total and «أُغلق بلا صفقة» grow.",
          "Lower an ad's price: «خفض السعر» +1; raise it: no change.",
          "Favorite an ad and create a search alert: +1 each. «عمليات البحث» shows «قريباً».",
          "Send a company request, answer it from a company and accept it: the funnel shows 1 → 1 → 1, and the hours to the first offer.",
          "An ad published at 23:30 Kuwait time counts on that day.",
          "An admin's own ad, favorite or request changes no number.",
          "The dashboard's «إعلانات منشورة» card is unchanged by the new split rows in the snapshot.",
        ],
        ar: [
          "والمفتاح admin-v2-analytics مطفأ لك: لا تظهر مجموعة السوق، و/marketplace تقول «هذه الصفحة غير مفعّلة بعد». وبدون growth.analytics.view: مخفية، والـ API يعيد 403.",
          "انشر إعلاناً على Beta: «منشور الآن» +1، و«نُشر في المدة» +1، ونقطة اليوم في المخطط +1، وصف محافظته +1 في العمودين.",
          "أغلقه «تم البيع»: «أُغلق بصفقة» +1 و«تم البيع» +1؛ وأغلق آخر «بلا صفقة»: يزيد مجموع الإغلاقات و«أُغلق بلا صفقة» فقط.",
          "اخفض سعر إعلان: «خفض السعر» +1؛ وارفعه: لا تغيير.",
          "احفظ إعلاناً في المفضلة وأنشئ تنبيه بحث: +1 لكل منهما. و«عمليات البحث» تعرض «قريباً».",
          "أرسل طلباً لشركة، وردّ عليه من الشركة واقبله: يعرض القمع 1 ← 1 ← 1، والساعات حتى أول عرض.",
          "الإعلان المنشور الساعة 23:30 بتوقيت الكويت يُعدّ في ذلك اليوم.",
          "إعلان المشرف أو مفضلته أو طلبه لا يغيّر أي رقم.",
          "بطاقة «إعلانات منشورة» في لوحة التحكم لا تتغير بسبب صفوف التقسيم الجديدة في اللقطة.",
        ],
      },
      testScenarios: {
        en: [
          "On admin.dev: turn admin-v2-analytics on (TESTERS) for your admin account, open السوق › العرض والطلب, switch 7 / 30 / 90 days and المحافظات / المناطق.",
          "On Buyootna Beta with a test account: publish, lower the price, favorite, close as sold; reload after each step.",
          "Automated: admin-marketplace.service.spec.ts (range and math) and verify-marketplace.db.spec.ts on a throwaway Postgres (VERIFY_MARKETPLACE_DB) with hand-counted numbers; metric-rollup.service.spec.ts for the split snapshot.",
        ],
        ar: [
          "على admin.dev: شغّل admin-v2-analytics (TESTERS) لحساب المشرف الخاص بك، وافتح السوق › العرض والطلب، وبدّل 7 / 30 / 90 يوماً والمحافظات / المناطق.",
          "على Buyootna Beta بحساب اختبار: انشر، واخفض السعر، واحفظ في المفضلة، وأغلق «تم البيع»؛ وأعد التحميل بعد كل خطوة.",
          "آلياً: admin-marketplace.service.spec.ts (المدة والحساب) وverify-marketplace.db.spec.ts على Postgres مؤقت (VERIFY_MARKETPLACE_DB) بأرقام محسوبة يدوياً؛ وmetric-rollup.service.spec.ts للقطة المقسّمة.",
        ],
      },
      updatedIn: "feat/admin-marketplace",
    },
    {
      id: "admin-report-sla",
      title: {
        en: "«البلاغات»: the 24-hour SLA, saved queue views, and emails at 12 h (team) and 20 h (Owner)",
        ar: "«البلاغات»: مهلة 24 ساعة، وقوائم جاهزة، وبريد عند 12 ساعة (الفريق) و20 ساعة (المالك)",
      },
      priority: "P1",
      story: {
        en: "Super Admin plan P1-4, behind the admin flag admin-v2-trust. On «البلاغات», each report gets a badge next to its date. An open report shows the hours left of its 24, amber from 12 h, red from 20 h, and «متأخر» past 24. A closed one shows how long it took, grey if within 24 h and red if not. Above the table, three panels: open reports by age (under 12 h, 12–20, 20–24, past 24), with how many are unassigned and the oldest; how fast reports were closed in the last 30 days (share within 24 h and the median hours); and the verification queues (companies: median hours to review, waiting and oldest; offices: waiting and oldest). Saved views filter the table to open reports: عاجلة, بلا مسؤول, أقدم من 12 ساعة, تجاوزت 24 ساعة. A job every 15 minutes sends two kinds of email, once per report. A report still unassigned at 12 hours goes in one email to the admins whose role can resolve reports, and a report still open at 20 hours goes in one email to the Owners. Each run sends one digest per kind, listing at most 50 reports, with a link to the matching view. The emails go only to admins the flag is on for: with it OFF nobody is emailed and nothing is marked. New nullable columns Report.slaWarnedAt and Report.slaEscalatedAt record the sending. GET /admin/analytics/trust (reports.view) gives the numbers, and GET /admin/reports takes view=URGENT|UNASSIGNED|OLDER_12H|OVERDUE and returns sla on each row.",
        ar: "خطة الإدارة العليا P1-4، خلف مفتاح المشرف admin-v2-trust. في «البلاغات» تظهر بجانب تاريخ كل بلاغ شارة. البلاغ المفتوح تظهر عليه الساعات الباقية من 24، كهرمانية من 12 ساعة وحمراء من 20 ساعة، و«متأخر» بعد 24. والمغلق يظهر عليه كم استغرق، رمادية إن كان خلال 24 ساعة وحمراء إن لم يكن. وفوق الجدول ثلاث لوحات: المفتوح الآن حسب العمر (أقل من 12 ساعة، 12–20، 20–24، بعد 24) مع عدد ما بلا مسؤول والأقدم؛ وسرعة الإغلاق في آخر 30 يوماً (نسبة ما أُغلق خلال 24 ساعة والوسيط بالساعات)؛ وقوائم التوثيق (الشركات: وسيط ساعات المراجعة والمنتظر والأقدم؛ والمكاتب: المنتظر والأقدم). وقوائم جاهزة تحصر الجدول في البلاغات المفتوحة: عاجلة، بلا مسؤول، أقدم من 12 ساعة، تجاوزت 24 ساعة. وكل 15 دقيقة تُرسل مهمة نوعين من البريد، مرة لكل بلاغ. البلاغ الذي بقي بلا مسؤول 12 ساعة يُرسل في بريد واحد إلى المشرفين الذين يستطيع دورهم حل البلاغات، والبلاغ الذي بقي مفتوحاً 20 ساعة يُرسل في بريد واحد إلى المالكين. وكل تشغيل يرسل ملخصاً واحداً لكل نوع، فيه 50 بلاغاً على الأكثر ورابط إلى القائمة المناسبة. ولا يصل البريد إلا للمشرفين المفعّل لهم المفتاح: وهو مطفأ لا يُرسل لأحد ولا يُعلَّم شيء. ويسجّل الإرسال عمودان جديدان يقبلان الفراغ: Report.slaWarnedAt وReport.slaEscalatedAt. ويعطي GET /admin/analytics/trust (reports.view) الأرقام، ويقبل GET /admin/reports القيمة view=URGENT|UNASSIGNED|OLDER_12H|OVERDUE ويعيد sla مع كل صف.",
      },
      acceptanceCriteria: {
        en: [
          "With admin-v2-trust off for you: «البلاغات» looks exactly as before.",
          "With it on: every row has the badge; a report made 13 hours ago shows «باقٍ 11 س» in amber; one made 25 hours ago shows «متأخر 1 س».",
          "«بلا مسؤول» lists only open reports with no assignee; «تجاوزت 24 ساعة» only open ones older than 24 h; «كل البلاغات» goes back to the usual table.",
          "On dev, with the flag ON (or TESTERS with you in it): leave a test report unassigned for 12 hours (or backdate its createdAt on the dev database): within 15 minutes one email «بلاغات بلا مسؤول منذ 12 ساعة: 1» reaches the reports team; at 20 hours, «تنبيه للمالك…» reaches the Owner. Neither comes twice for the same report.",
          "A report assigned before 12 hours gets no 12-hour email; one closed before 20 hours gets no Owner email.",
          "With the flag OFF: no emails at all, and turning it on sends one digest of what is open then, not one email per report.",
          "The panels' numbers match a manual count on dev (open by age, within 24 h, verification medians).",
        ],
        ar: [
          "والمفتاح admin-v2-trust مطفأ لك: «البلاغات» كما كانت تماماً.",
          "ومفعّل: لكل صف شارة؛ البلاغ الذي وصل قبل 13 ساعة يعرض «باقٍ 11 س» بالكهرماني؛ والذي وصل قبل 25 ساعة يعرض «متأخر 1 س».",
          "«بلا مسؤول» تعرض المفتوحة بلا مسؤول فقط؛ و«تجاوزت 24 ساعة» المفتوحة الأقدم من 24 ساعة فقط؛ و«كل البلاغات» تعيد الجدول المعتاد.",
          "على dev والمفتاح ON (أو TESTERS وأنت فيه): اترك بلاغ اختبار بلا مسؤول 12 ساعة (أو أرجع createdAt في قاعدة dev): خلال 15 دقيقة يصل لفريق البلاغات بريد واحد «بلاغات بلا مسؤول منذ 12 ساعة: 1»؛ وعند 20 ساعة يصل للمالك «تنبيه للمالك…». ولا يتكرر أي منهما للبلاغ نفسه.",
          "البلاغ المسند قبل 12 ساعة لا يأتي عنه بريد الـ12 ساعة؛ والمغلق قبل 20 ساعة لا يأتي عنه بريد المالك.",
          "والمفتاح OFF: لا بريد أبداً، وتفعيله يرسل ملخصاً واحداً بما هو مفتوح حينها، لا بريداً لكل بلاغ.",
          "أرقام اللوحات تطابق عدّاً يدوياً على dev (المفتوح حسب العمر، وخلال 24 ساعة، ووسيط التوثيق).",
        ],
      },
      testScenarios: {
        en: [
          "On admin.dev: create the flag admin-v2-trust (TESTERS, your admin account), open «البلاغات», try each saved view.",
          "File a report from Beta, leave it unassigned; on the dev database set its createdAt 13 hours back; within 15 minutes check your inbox (the dev server only emails MESSAGING_ALLOWLIST).",
          "Automated: report-sla.spec.ts (states, views, digest, flag, retry) and verify-trust.db.spec.ts on a throwaway Postgres (VERIFY_TRUST_DB) with hand-counted reports and verifications.",
        ],
        ar: [
          "على admin.dev: أنشئ المفتاح admin-v2-trust (TESTERS، حساب المشرف الخاص بك)، وافتح «البلاغات»، وجرّب كل قائمة جاهزة.",
          "قدّم بلاغاً من Beta واتركه بلا مسؤول؛ وفي قاعدة dev أرجع createdAt له 13 ساعة؛ وخلال 15 دقيقة راجع بريدك (خادم التطوير يراسل MESSAGING_ALLOWLIST فقط).",
          "آلياً: report-sla.spec.ts (الحالات والقوائم والملخص والمفتاح وإعادة المحاولة) وverify-trust.db.spec.ts على Postgres مؤقت (VERIFY_TRUST_DB) ببلاغات وطلبات توثيق محسوبة يدوياً.",
        ],
      },
      updatedIn: "feat/admin-report-sla",
    },
    {
      id: "admin-revenue",
      title: {
        en: "«الإيرادات»: revenue by product, plan and month, discount codes, trials → paid; totals equal «الاشتراكات والفواتير»",
        ar: "«الإيرادات»: الإيرادات حسب المنتج والباقة والشهر، وأكواد الخصم، ومن التجربة إلى الدفع؛ والمجاميع تطابق «الاشتراكات والفواتير»",
      },
      priority: "P1",
      story: {
        en: "Super Admin plan P1-5, behind the admin flag admin-v2-analytics, under المالية › الإيرادات (permission billing.view). Revenue is the sum of PAID invoices by the Kuwait day they were paid, in KWD with 3 decimals, for 30 days, 90 days or a year, against the same number of days before. The page shows: revenue, paid invoices, paying accounts, average invoice, discount given, and trials → paid (company trials that started in the range, how many bought a plan, and the median days to the first paid plan). Below that: revenue by product (ad packages, featured ads, company plans), a 12-month chart stacked by product, revenue by plan, discount codes used (uses, discount, amount paid), subscriptions now (paid company plans active and ending within 30 days, companies in trial, ad packages with ads left), and all invoices since the start (paid revenue, totals, pending and overdue amounts). By default no account is left out, so the totals match «الاشتراكات والفواتير». «استبعاد الحسابات الداخلية» leaves out admins, App Store review accounts and test numbers from the range numbers only. GET /admin/analytics/revenue?from&to&excludeInternal (billing.view, at most 366 days).",
        ar: "خطة الإدارة العليا P1-5، خلف مفتاح المشرف admin-v2-analytics، في المالية › الإيرادات (الصلاحية billing.view). الإيرادات هي مجموع الفواتير المدفوعة (PAID) حسب يوم الدفع بتوقيت الكويت، بالدينار بثلاث خانات عشرية، لـ30 يوماً أو 90 يوماً أو سنة، مقارنة بالمدة نفسها قبلها. وتعرض الصفحة: الإيرادات، والفواتير المدفوعة، والملفات التي دفعت، ومتوسط الفاتورة، والخصم الممنوح، ومن التجربة إلى الدفع (الشركات التي بدأت تجربتها في المدة، وكم منها اشترت باقة، ووسيط الأيام حتى أول باقة مدفوعة). وتحتها: الإيرادات حسب المنتج (باقات الإعلانات، تمييز الإعلانات، اشتراكات الشركات)، ورسم لـ12 شهراً مكدّس حسب المنتج، والإيرادات حسب الباقة، وأكواد الخصم المستخدمة (الاستخدام والخصم والمدفوع)، والاشتراكات الآن (اشتراكات الشركات المدفوعة السارية وما ينتهي خلال 30 يوماً، والشركات في التجربة، وباقات الإعلانات التي فيها إعلانات متبقية)، وكل الفواتير منذ البداية (الإيرادات المدفوعة، والمجاميع، والمبالغ قيد الانتظار والمتأخرة). ولا يُستبعد أي حساب افتراضياً، فتطابق المجاميع «الاشتراكات والفواتير». و«استبعاد الحسابات الداخلية» يستبعد المشرفين وحسابات مراجعة App Store وأرقام الاختبار من أرقام المدة فقط. GET /admin/analytics/revenue?from&to&excludeInternal (billing.view، 366 يوماً على الأكثر).",
      },
      acceptanceCriteria: {
        en: [
          "With admin-v2-analytics off for you: no «الإيرادات» in the menu, and /revenue says it isn't enabled.",
          "«كل الفواتير منذ البداية» › الإيرادات المدفوعة equals «الإيرادات المدفوعة» on «الاشتراكات والفواتير», and the invoice counts (total, paid, pending, cancelled) match its cards.",
          "Pick «سنة»: if every paid invoice is within the year, «الإيرادات» equals that same total.",
          "An invoice paid at 00:30 Kuwait on the 1st counts in the new month, not the old one.",
          "Products add up to «الإيرادات»; each month's bar adds up to that month's total.",
          "A purchase with a discount code shows under «أكواد الخصم» with its discount and amount paid.",
          "A company that started its trial in the range and then bought a plan raises «من التجربة إلى الدفع».",
          "With «استبعاد الحسابات الداخلية» on, a test account's payment leaves the range numbers but «كل الفواتير منذ البداية» stays the same.",
          "A support admin (no billing.view) doesn't see the page, and the API answers 403.",
        ],
        ar: [
          "والمفتاح admin-v2-analytics مطفأ لك: لا تظهر «الإيرادات» في القائمة، وتقول /revenue إنها غير مفعّلة.",
          "«كل الفواتير منذ البداية» › الإيرادات المدفوعة تساوي «الإيرادات المدفوعة» في «الاشتراكات والفواتير»، وأعداد الفواتير (الكل، المدفوعة، قيد الانتظار، الملغاة) تطابق بطاقاتها.",
          "اختر «سنة»: إن كانت كل الفواتير المدفوعة داخل السنة فـ«الإيرادات» تساوي المجموع نفسه.",
          "الفاتورة المدفوعة الساعة 00:30 بتوقيت الكويت يوم 1 تُحسب في الشهر الجديد لا القديم.",
          "مجموع المنتجات يساوي «الإيرادات»؛ وكل عمود شهري يساوي مجموع ذلك الشهر.",
          "الشراء بكود خصم يظهر في «أكواد الخصم» بخصمه والمبلغ المدفوع.",
          "الشركة التي بدأت تجربتها في المدة ثم اشترت باقة ترفع «من التجربة إلى الدفع».",
          "ومع «استبعاد الحسابات الداخلية»: دفعة حساب الاختبار تخرج من أرقام المدة لكن «كل الفواتير منذ البداية» لا تتغير.",
          "مشرف الدعم (بلا billing.view) لا يرى الصفحة، ويرد الـAPI بـ403.",
        ],
      },
      testScenarios: {
        en: [
          "On admin.dev with the flag on for you: open «الإيرادات» and «الاشتراكات والفواتير» side by side and compare the totals.",
          "From Beta, buy an ad package with a discount code (sandbox payment), then reload: the invoice shows in the product, plan, month and code numbers.",
          "Automated: revenue-math.spec.ts (range, months, rounding) and verify-revenue.db.spec.ts on a throwaway Postgres (VERIFY_REVENUE_DB): hand-counted invoices, and the totals compared with AdminBillingListService.getInvoices.",
        ],
        ar: [
          "على admin.dev والمفتاح مفعّل لك: افتح «الإيرادات» و«الاشتراكات والفواتير» جنباً إلى جنب وقارن المجاميع.",
          "من Beta اشترِ باقة إعلانات بكود خصم (دفع تجريبي)، ثم أعد التحميل: تظهر الفاتورة في أرقام المنتج والباقة والشهر والكود.",
          "آلياً: revenue-math.spec.ts (المدة والشهور والتقريب) وverify-revenue.db.spec.ts على Postgres مؤقت (VERIFY_REVENUE_DB): فواتير محسوبة يدوياً، والمجاميع مقارنة بـAdminBillingListService.getInvoices.",
        ],
      },
      updatedIn: "feat/admin-revenue",
    },
    {
      id: "admin-system-health",
      title: {
        en: "«صحة النظام»: checks, every scheduled job's runs (a failure shows within a minute), and stored request minutes",
        ar: "«صحة النظام»: الفحوص، وتشغيلات كل مهمة مجدولة (يظهر الفشل خلال دقيقة)، والطلبات المحفوظة بالدقيقة",
      },
      priority: "P1",
      story: {
        en: "Super Admin plan P1-6, behind the admin flag admin-v2-system, under ادارة المنصة › صحة النظام (permission flags.view for now). The page refreshes every 30 seconds. It shows: the testing portal's checks (database, migrations, storage, email, SMS, the API process, web apps) with the build and start time; every scheduled job with its state (succeeded, failed, running, stuck for more than 6 hours, never run), its last run time and duration, its runs and failures in 24 hours and its last failure with the error, plus a red banner while any job's last run failed; clicking a job opens its last 50 runs. Requests over 1 hour, 24 hours or 7 days: totals, 5xx and 4xx, the exact p50/p95 of the last hour, a chart with 5xx in red, and the slowest and failing routes. Behind it: every @Cron run is now written to the new table JobRun (start, end, duration, status, the number it returned, the error) by one wrapper around @nestjs/schedule, with no job file changed; writing a run can never stop or fail the job. Each finished minute of request metrics goes to the new table RequestMetricMinute (per route plus a total), so the history survives restarts. Both are pruned after 30 days at 04:30 Kuwait. GET /admin/system/health, /jobs, /jobs/:job/runs, /traffic?hours.",
        ar: "خطة الإدارة العليا P1-6، خلف مفتاح المشرف admin-v2-system، في ادارة المنصة › صحة النظام (الصلاحية flags.view حالياً). تتحدث الصفحة كل 30 ثانية. وتعرض: فحوص بوابة الاختبار (قاعدة البيانات، الترحيلات، التخزين، البريد، الرسائل، الخادم، تطبيقات الويب) مع النسخة ووقت التشغيل؛ وكل مهمة مجدولة بحالتها (نجح، فشل، يعمل الآن، عالق أكثر من 6 ساعات، لم يعمل بعد)، ووقت آخر تشغيل ومدته، وتشغيلاتها وإخفاقاتها في 24 ساعة، وآخر فشل مع الخطأ، وشريطاً أحمر ما دام آخر تشغيل لأي مهمة قد فشل؛ والضغط على مهمة يفتح آخر 50 تشغيلاً لها. والطلبات في ساعة أو 24 ساعة أو 7 أيام: المجاميع وأخطاء 5xx و4xx، وp50/p95 الدقيقة لآخر ساعة، ورسماً بأخطاء 5xx بالأحمر، وأبطأ المسارات والتي فيها أخطاء. وفي الخلفية: كل تشغيل لمهمة @Cron يُكتب الآن في الجدول الجديد JobRun (البداية والنهاية والمدة والحالة والرقم الذي أعادته والخطأ) عبر غلاف واحد حول @nestjs/schedule دون تغيير أي ملف مهمة؛ ولا يمكن لكتابة التشغيل أن توقف المهمة أو تفشلها. وكل دقيقة منتهية من مقاييس الطلبات تُحفظ في الجدول الجديد RequestMetricMinute (لكل مسار مع المجموع)، فيبقى السجل بعد إعادة التشغيل. ويُحذف الاثنان بعد 30 يوماً الساعة 04:30 بتوقيت الكويت. GET /admin/system/health و/jobs و/jobs/:job/runs و/traffic?hours.",
      },
      acceptanceCriteria: {
        en: [
          "With admin-v2-system off for you: no «صحة النظام» in the menu, and /system says it isn't enabled.",
          "On dev, every scheduled job is listed; the every-minute ones (e.g. StorySchedulerService, SystemMetricsService.flushMinutes) show a run less than a minute old.",
          "A job that throws shows «فشل آخر تشغيل» with its error, and the red banner, within one minute of the run ending (no reload needed); its next good run turns it back to «نجح» and keeps «آخر فشل».",
          "After a few minutes of use the request chart has points, and they are still there after the API restarts.",
          "The check cards match the testing portal's «الحالة» page.",
          "An admin without flags.view (e.g. support) doesn't see the page, and the API answers 403.",
          "No job behaves differently: same schedule, same results, same logs.",
        ],
        ar: [
          "والمفتاح admin-v2-system مطفأ لك: لا تظهر «صحة النظام» في القائمة، وتقول /system إنها غير مفعّلة.",
          "على dev تظهر كل المهام المجدولة؛ والتي تعمل كل دقيقة (مثل StorySchedulerService وSystemMetricsService.flushMinutes) يظهر لها تشغيل عمره أقل من دقيقة.",
          "المهمة التي ترمي خطأ تظهر «فشل آخر تشغيل» مع خطئها، ويظهر الشريط الأحمر، خلال دقيقة من انتهاء التشغيل (دون إعادة تحميل)؛ وتشغيلها الناجح التالي يعيدها إلى «نجح» ويبقي «آخر فشل».",
          "بعد دقائق من الاستخدام يظهر في رسم الطلبات نقاط، وتبقى بعد إعادة تشغيل الـAPI.",
          "بطاقات الفحص تطابق صفحة «الحالة» في بوابة الاختبار.",
          "المشرف بلا flags.view (مثل الدعم) لا يرى الصفحة، ويرد الـAPI بـ403.",
          "لا تتغير أي مهمة: الجدول نفسه والنتائج نفسها والسجلات نفسها.",
        ],
      },
      testScenarios: {
        en: [
          "On admin.dev with the flag on for you: open «صحة النظام», wait a minute, and see the every-minute jobs' runs move.",
          "Stop the dev database for a moment (or point a test at a broken job): the failing job turns red within a minute, then green again after recovery.",
          "Automated: job-run.hook.spec.ts (a real Nest app with ScheduleModule: a cron that returns a number and one that throws, intervals left alone, recording failures never break a job), request-metrics.minutes.spec.ts, and verify-system.db.spec.ts on a throwaway Postgres (VERIFY_SYSTEM_DB).",
        ],
        ar: [
          "على admin.dev والمفتاح مفعّل لك: افتح «صحة النظام»، وانتظر دقيقة، وشاهد تشغيلات المهام التي تعمل كل دقيقة تتحرك.",
          "أوقف قاعدة dev لحظة (أو جرّب مهمة معطلة في اختبار): تصبح المهمة الفاشلة حمراء خلال دقيقة، ثم خضراء بعد التعافي.",
          "آلياً: job-run.hook.spec.ts (تطبيق Nest حقيقي مع ScheduleModule: مهمة تعيد رقماً وأخرى ترمي خطأ، والمهام الدورية لا تُمس، وفشل التسجيل لا يكسر المهمة)، وrequest-metrics.minutes.spec.ts، وverify-system.db.spec.ts على Postgres مؤقت (VERIFY_SYSTEM_DB).",
        ],
      },
      updatedIn: "feat/admin-system-health-v1",
    },
    {
      id: "admin-conversations",
      title: {
        en: "«المحادثات»: conversations by source, messages, offers and appointments, and how fast businesses reply; never message text",
        ar: "«المحادثات»: المحادثات حسب مكان بدايتها، والرسائل، والعروض والمواعيد، وسرعة رد الشركات والمكاتب؛ بلا أي نص من المحادثات",
      },
      priority: "P2",
      story: {
        en: "Super Admin plan P2-4, behind the admin flag admin-v2-conversations, under ادارة المنصة › المحادثات (permission growth.analytics.view; the conversation list also needs users.view). Metadata only: no message text, caption, file, location or proposal note is read or shown anywhere on the page or in its API. For 7, 30 or 90 days against the same number of days before: conversations started (Kuwait days) by where they began (from a listing, from a company request, as a reply to a story, or direct), messages (and how many were media), offers and appointments made and accepted, and a daily chart by source. «سرعة رد الشركات والمكاتب»: for each company, office or provider that received conversations in the range (that it didn't start), how many, the share answered within 24 hours of the first message, the median time to the first reply and how many got no reply at all, worst first; each name opens the business's page. «أحدث المحادثات»: participants (names and type only, no phone or email), where it began, when it was made, the last message time, and the counts of messages, files and proposals. Admin, App Store review and test accounts are left out of the numbers. GET /admin/analytics/conversations?from&to (at most 92 days) and GET /admin/conversations?page&limit&identityId.",
        ar: "خطة الإدارة العليا P2-4، خلف مفتاح المشرف admin-v2-conversations، في ادارة المنصة › المحادثات (الصلاحية growth.analytics.view؛ وقائمة المحادثات تحتاج users.view أيضاً). بيانات وصفية فقط: لا يُقرأ ولا يُعرض أي نص رسالة أو تعليق أو ملف أو موقع أو ملاحظة عرض في الصفحة ولا في الـAPI الخاص بها. لـ7 أو 30 أو 90 يوماً مقارنة بالمدة نفسها قبلها: المحادثات التي بدأت (بتوقيت الكويت) حسب مكان بدايتها (من إعلان، أو من طلب شركة، أو رداً على قصة، أو مباشرة)، والرسائل (وكم منها وسائط)، والعروض والمواعيد المرسلة والمقبولة، ورسم يومي حسب المكان. و«سرعة رد الشركات والمكاتب»: لكل شركة أو مكتب أو مزود خدمة وصلته محادثات في المدة (لم يبدأها هو): عددها، ونسبة ما رد عليه خلال 24 ساعة من أول رسالة، ووسيط زمن أول رد، وكم لم يرد عليه أبداً، الأسوأ أولاً؛ وكل اسم يفتح صفحة النشاط. و«أحدث المحادثات»: الأطراف (الاسم والنوع فقط، بلا هاتف أو بريد)، ومكان البداية، ووقت الإنشاء، ووقت آخر رسالة، وعدد الرسائل والملفات والعروض. وحسابات المشرفين ومراجعة App Store والاختبار مستبعدة من الأرقام. GET /admin/analytics/conversations?from&to (92 يوماً على الأكثر) وGET /admin/conversations?page&limit&identityId.",
      },
      acceptanceCriteria: {
        en: [
          "With admin-v2-conversations off for you: no «المحادثات» in the menu, and /conversations says it isn't enabled.",
          "Nowhere on the page, and nowhere in either API response, is there any message text, file name, location or offer note (check the network tab).",
          "On Beta, start a chat from a listing, one from a story reply and one from a profile: each counts under its source on that Kuwait day.",
          "Send a message as an individual to an office; the office replies after a few minutes: the office's row shows 100% within 24 h and its median first reply in hours; a second chat it never answers drops it to 50% and «بلا رد» 1.",
          "A chat the business started itself doesn't count for it.",
          "An offer and an appointment sent in a chat show under «عروض» and «مواعيد»; accepting the offer raises «قُبل».",
          "An admin with growth.analytics.view but not users.view sees the numbers but not «أحدث المحادثات»; support (no growth.analytics.view) doesn't see the page.",
        ],
        ar: [
          "والمفتاح admin-v2-conversations مطفأ لك: لا تظهر «المحادثات» في القائمة، وتقول /conversations إنها غير مفعّلة.",
          "لا يوجد في الصفحة ولا في أي من ردّي الـAPI أي نص رسالة أو اسم ملف أو موقع أو ملاحظة عرض (راجع تبويب الشبكة).",
          "على Beta ابدأ محادثة من إعلان، وأخرى رداً على قصة، وثالثة من ملف شخصي: كل واحدة تُحسب تحت مكانها في ذلك اليوم بتوقيت الكويت.",
          "أرسل رسالة كفرد إلى مكتب، ويرد المكتب بعد دقائق: يظهر صف المكتب 100% خلال 24 ساعة ووسيط أول رد بالساعات؛ ومحادثة ثانية لا يرد عليها تنزله إلى 50% و«بلا رد» 1.",
          "المحادثة التي بدأها النشاط بنفسه لا تُحسب له.",
          "العرض والموعد المرسلان في محادثة يظهران تحت «عروض» و«مواعيد»؛ وقبول العرض يرفع «قُبل».",
          "المشرف الذي لديه growth.analytics.view دون users.view يرى الأرقام دون «أحدث المحادثات»؛ والدعم (بلا growth.analytics.view) لا يرى الصفحة.",
        ],
      },
      testScenarios: {
        en: [
          "On admin.dev with the flag on for you, compare the numbers with a few test chats made on Beta that day.",
          "Automated: verify-conversations.db.spec.ts on a throwaway Postgres (VERIFY_CONVERSATIONS_DB): hand-counted conversations of every source, replies on time and late, an unanswered chat, an admin's chat left out, offers and appointments; and every message, request and offer note carries a secret text that must not appear in any response (nor emails or phones).",
        ],
        ar: [
          "على admin.dev والمفتاح مفعّل لك، قارن الأرقام بمحادثات اختبار أُجريت على Beta في اليوم نفسه.",
          "آلياً: verify-conversations.db.spec.ts على Postgres مؤقت (VERIFY_CONVERSATIONS_DB): محادثات محسوبة يدوياً من كل مصدر، وردود في الوقت ومتأخرة، ومحادثة بلا رد، ومحادثة مشرف مستبعدة، وعروض ومواعيد؛ وكل رسالة وطلب وملاحظة عرض تحمل نصاً سرياً يجب ألا يظهر في أي رد (ولا البريد ولا الهاتف).",
        ],
      },
      updatedIn: "feat/admin-conversations",
    },
    {
      id: "admin-alert-centre",
      title: {
        en: "«التنبيهات»: the server watches for problems and emails the Owners once when one starts",
        ar: "«التنبيهات»: الخادم يراقب المشاكل ويرسل للمالكين بريداً واحداً عند بدء كل مشكلة",
      },
      priority: "P2",
      story: {
        en: "Super Admin plan P2-6, behind the admin flag admin-v2-alerts, under ادارة المنصة › التنبيهات (permissions for now: flags.view to see it, flags.edit to change a rule, acknowledge or «افحص الآن»). A new job alerts-evaluate runs every 5 minutes and checks five rules: reports still open after 20 hours; a scheduled job whose last 2 runs failed (one alert per job, from JobRun); 5xx over 2% of requests in the last 10 minutes when there were at least 50 (from RequestMetricMinute); no new non-internal account in 24 hours; and a break in the audit log chain (checked once an hour). A sixth rule, payment failures over 30% in an hour, is listed as not available yet: payment attempts aren't recorded until the payments tracking step. A new problem opens one event and the Owners (who have the flag) get one email listing the new events; while it lasts it stays one event with no more emails; when the condition clears the event closes by itself. An admin can turn a rule off (its open events close) or change its threshold, and mark an event «اطلعت عليه»; both are in the audit log. While no admin has the flag the job reads and writes nothing. Retention: resolved events are deleted after 180 days (alerts-prune, 04:40 Kuwait); open ones are kept. Events hold counts, report numbers, job names and error text only, never personal data. New tables AdminAlertRule and AdminAlertEvent. GET /admin/alerts/rules, PATCH /admin/alerts/rules/:key, GET /admin/alerts/events, POST /admin/alerts/events/:id/ack, POST /admin/alerts/evaluate.",
        ar: "خطة الإدارة العليا P2-6، خلف مفتاح المشرف admin-v2-alerts، في ادارة المنصة › التنبيهات (الصلاحيات حالياً: flags.view للعرض، وflags.edit لتعديل قاعدة أو «اطلعت عليه» أو «افحص الآن»). مهمة جديدة alerts-evaluate تعمل كل 5 دقائق وتفحص خمس قواعد: بلاغات ما زالت مفتوحة بعد 20 ساعة؛ ومهمة مجدولة فشل آخر تشغيلين لها (تنبيه لكل مهمة، من JobRun)؛ وأخطاء 5xx أكثر من 2% من الطلبات في آخر 10 دقائق إذا كانت الطلبات 50 أو أكثر (من RequestMetricMinute)؛ ولا حساب جديد غير داخلي خلال 24 ساعة؛ وانقطاع في سلسلة سجل العمليات (يُفحص مرة كل ساعة). وقاعدة سادسة، فشل أكثر من 30% من الدفعات في ساعة، تظهر «غير متاحة بعد»: محاولات الدفع لا تُسجَّل قبل خطوة تتبع المدفوعات. المشكلة الجديدة تفتح تنبيهاً واحداً ويصل للمالكين (الذين لديهم المفتاح) بريد واحد بالتنبيهات الجديدة؛ وما دامت قائمة تبقى تنبيهاً واحداً بلا بريد آخر؛ وعندما تزول يُغلق التنبيه وحده. ويستطيع المشرف إيقاف قاعدة (فتُغلق تنبيهاتها المفتوحة) أو تغيير حدها، ووضع «اطلعت عليه» على تنبيه؛ والاثنان في سجل العمليات. وما دام المفتاح مطفأً لكل المشرفين لا تقرأ المهمة ولا تكتب شيئاً. الاحتفاظ: التنبيهات المغلقة تُحذف بعد 180 يوماً (alerts-prune الساعة 04:40 بتوقيت الكويت)، والمفتوحة تبقى. التنبيه يحفظ أعداداً وأرقام بلاغات وأسماء مهام ونص الخطأ فقط، ولا بيانات شخصية. جدولان جديدان AdminAlertRule وAdminAlertEvent. GET /admin/alerts/rules وPATCH /admin/alerts/rules/:key وGET /admin/alerts/events وPOST /admin/alerts/events/:id/ack وPOST /admin/alerts/evaluate.",
      },
      acceptanceCriteria: {
        en: [
          "With admin-v2-alerts off for you: no «التنبيهات» in the menu, and /alerts says it isn't enabled.",
          "The rules table lists six rules; payment failures shows «غير متاحة بعد» and can't be turned on.",
          "A report left open for more than 20 hours opens one «بلاغات مفتوحة منذ وقت طويل» event within 5 minutes, and an Owner with the flag gets one email; the next runs send nothing more.",
          "Resolving that report closes the event at the next run («أُغلق»).",
          "A job that fails twice in a row opens one event named after the job; a good run closes it.",
          "Turning a rule off closes its open events; changing a threshold outside its range is refused; both changes and «اطلعت عليه» appear in «سجل العمليات».",
          "An admin without flags.view (e.g. support) doesn't see the page and the API answers 403; without flags.edit the buttons are hidden and the API answers 403.",
        ],
        ar: [
          "والمفتاح admin-v2-alerts مطفأ لك: لا تظهر «التنبيهات» في القائمة، وتقول /alerts إنها غير مفعّلة.",
          "جدول القواعد فيه ست قواعد؛ وفشل الدفع يظهر «غير متاحة بعد» ولا يمكن تشغيله.",
          "بلاغ مفتوح أكثر من 20 ساعة يفتح تنبيهاً واحداً «بلاغات مفتوحة منذ وقت طويل» خلال 5 دقائق، ويصل للمالك الذي لديه المفتاح بريد واحد؛ ولا ترسل الفحوص التالية شيئاً آخر.",
          "إغلاق ذلك البلاغ يغلق التنبيه في الفحص التالي («أُغلق»).",
          "المهمة التي تفشل مرتين متتاليتين تفتح تنبيهاً واحداً باسمها؛ وتشغيلها الناجح يغلقه.",
          "إيقاف قاعدة يغلق تنبيهاتها المفتوحة؛ وتغيير الحد خارج مداه مرفوض؛ والتغييران و«اطلعت عليه» تظهر في «سجل العمليات».",
          "المشرف بلا flags.view (مثل الدعم) لا يرى الصفحة ويرد الـAPI بـ403؛ وبلا flags.edit تختفي الأزرار ويرد الـAPI بـ403.",
        ],
      },
      testScenarios: {
        en: [
          "On admin.dev with the flag on for you: lower «بلاغات مفتوحة منذ وقت طويل» to 1 hour, press «افحص الآن» while a report has been open for over an hour, check the event and the email, then resolve the report and press it again.",
          "Automated: alert-rules.spec.ts (opening, refreshing and closing events, the hourly rule, the email text and escaping) and verify-alerts.db.spec.ts on a throwaway Postgres (VERIFY_ALERTS_DB): every rule from real rows, one email, closing, rule off, acks and audit, the 180-day pruning, and nothing at all while the flag is off.",
        ],
        ar: [
          "على admin.dev والمفتاح مفعّل لك: اخفض حد «بلاغات مفتوحة منذ وقت طويل» إلى ساعة، واضغط «افحص الآن» وعندك بلاغ مفتوح منذ أكثر من ساعة، وتحقق من التنبيه والبريد، ثم أغلق البلاغ واضغط مرة أخرى.",
          "آلياً: alert-rules.spec.ts (فتح التنبيهات وتحديثها وإغلاقها، والقاعدة التي تعمل كل ساعة، ونص البريد وتهريب الرموز) وverify-alerts.db.spec.ts على Postgres مؤقت (VERIFY_ALERTS_DB): كل قاعدة من صفوف حقيقية، وبريد واحد، والإغلاق، وإيقاف القاعدة، و«اطلعت عليه» والسجل، والحذف بعد 180 يوماً، ولا شيء أبداً والمفتاح مطفأ.",
        ],
      },
      updatedIn: "feat/admin-alerts",
    },
    {
      id: "admin-export-jobs",
      title: {
        en: "«ملفات التصدير»: big CSV exports built in the background, kept privately for 24 hours, downloaded by whoever asked",
        ar: "«ملفات التصدير»: ملفات CSV كبيرة تُعَدّ في الخلفية، وتُحفظ بشكل خاص 24 ساعة، ويحمّلها من طلبها فقط",
      },
      priority: "P2",
      story: {
        en: "Super Admin plan P2-7, behind the admin flag admin-v2-exports, under ادارة المنصة › ملفات التصدير (the page needs users.export). An admin asks for a file: accounts (with the users list's search, type and status; needs users.export) or the audit log (action and Kuwait days; needs audit.view). The new job export-worker (every minute, and at once after a request) builds it, up to 50,000 rows; more is refused with «ضيّق التصفية», never cut short. Cells starting with = + - @ are saved as text (the same formula-safe CSV as the quick export), and the audit export leaves out each entry's metadata. The file is uploaded as a private S3 object under exports/ and checked from outside: if anyone could read it, it is deleted and the job fails with a message to add exports/* to the bucket policy's private prefixes. A ready file is downloaded only by the admin who asked for it, who must still hold the permission, through a signed link that works 15 minutes; the file is deleted 24 hours after it is ready («حُذف الملف»). Each request and each download is written to «سجل العمليات» (EXPORT_REQUESTED with the filters, EXPORT_DOWNLOADED) before it is answered. At most 3 files waiting per admin. The history shows your files, or everyone's with audit.view: who, what, filters, rows, size, downloads. Retention: files 24 hours; history rows 365 days. New table AdminExportJob. POST /admin/exports, GET /admin/exports, GET /admin/exports/:id/link. The quick export on the accounts page (5,000 rows) is unchanged.",
        ar: "خطة الإدارة العليا P2-7، خلف مفتاح المشرف admin-v2-exports، في ادارة المنصة › ملفات التصدير (الصفحة تحتاج users.export). يطلب المشرف ملفاً: الحسابات (مع بحث قائمة الحسابات ونوعها وحالتها؛ يحتاج users.export) أو سجل العمليات (الإجراء وأيام الكويت؛ يحتاج audit.view). المهمة الجديدة export-worker (كل دقيقة، وفوراً بعد الطلب) تُعِدّه حتى 50,000 صف؛ وما زاد يُرفض بـ«ضيّق التصفية» ولا يُقطع أبداً. الخلايا التي تبدأ بـ = + - @ تُحفظ كنص (نفس CSV الآمن في التصدير السريع)، وتصدير السجل لا يتضمن تفاصيل كل سطر (metadata). يُرفع الملف كملف خاص في S3 تحت exports/ ويُفحص من الخارج: إن استطاع أي أحد قراءته يُحذف ويفشل الطلب برسالة لإضافة exports/* إلى الأجزاء الخاصة في سياسة الحاوية. الملف الجاهز يحمّله فقط المشرف الذي طلبه، وما زال يملك الصلاحية، برابط موقّع يعمل 15 دقيقة؛ ويُحذف الملف بعد 24 ساعة من جاهزيته («حُذف الملف»). كل طلب وكل تحميل يُكتب في «سجل العمليات» (EXPORT_REQUESTED مع التصفية، وEXPORT_DOWNLOADED) قبل الرد. وحد أقصى 3 ملفات في الانتظار لكل مشرف. السجل يعرض ملفاتك، أو ملفات الجميع لمن لديه audit.view: من، وماذا، والتصفية، والصفوف، والحجم، ومرات التحميل. الاحتفاظ: الملفات 24 ساعة؛ وأسطر السجل 365 يوماً. جدول جديد AdminExportJob. POST /admin/exports وGET /admin/exports وGET /admin/exports/:id/link. التصدير السريع في صفحة الحسابات (5,000 صف) لم يتغير.",
      },
      acceptanceCriteria: {
        en: [
          "With admin-v2-exports off for you: no «ملفات التصدير» in the menu, /exports says it isn't enabled, and POST /admin/exports answers 403.",
          "Asking for accounts with a filter shows «في الانتظار» then «جاهز» within a minute, with the row count and size; «تحميل» downloads buyootna-users-<day>.csv that opens in Excel with Arabic intact.",
          "A cell like =1+1 in a name opens as text, not a formula.",
          "Another admin can't download your file (403), even an Owner; after 24 hours it shows «حُذف الملف» and the link answers 410.",
          "More than 50,000 matching rows fails with «ضيّق التصفية».",
          "If exports/ isn't private in the bucket policy, the job fails with the message to add exports/* and no file is left in S3.",
          "«سجل العمليات» shows «طلب ملف تصدير» with the filters and «تحميل ملف تصدير» for each download.",
          "A support admin (no users.export, no audit.view) gets 403.",
        ],
        ar: [
          "والمفتاح admin-v2-exports مطفأ لك: لا تظهر «ملفات التصدير» في القائمة، وتقول /exports إنها غير مفعّلة، ويرد POST /admin/exports بـ403.",
          "طلب الحسابات مع تصفية يظهر «في الانتظار» ثم «جاهز» خلال دقيقة مع عدد الصفوف والحجم؛ و«تحميل» ينزّل buyootna-users-<اليوم>.csv ويفتح في Excel والعربية سليمة.",
          "الخلية مثل =1+1 في اسم تفتح كنص لا كمعادلة.",
          "لا يستطيع مشرف آخر تحميل ملفك (403)، حتى المالك؛ وبعد 24 ساعة يظهر «حُذف الملف» ويرد الرابط بـ410.",
          "أكثر من 50,000 صف مطابق يفشل بـ«ضيّق التصفية».",
          "إن لم يكن exports/ خاصاً في سياسة الحاوية، يفشل الطلب برسالة إضافة exports/* ولا يبقى أي ملف في S3.",
          "«سجل العمليات» يعرض «طلب ملف تصدير» مع التصفية و«تحميل ملف تصدير» لكل تحميل.",
          "مشرف الدعم (بلا users.export ولا audit.view) يحصل على 403.",
        ],
      },
      testScenarios: {
        en: [
          "On admin.dev with the flag on and exports/* private in the dev bucket: ask for accounts, wait for «جاهز», download and open it; ask for the audit log for today; sign in as another admin and try the link.",
          "Automated: export-datasets.spec.ts (formula-safe audit cells, no metadata, BOM and CRLF, Kuwait-day file names, filters checked and paging dropped) and verify-exports.db.spec.ts on a throwaway Postgres (VERIFY_EXPORTS_DB) with an in-memory S3: the whole life of a file, the cap, the public-prefix check, flag, permissions, the 3-at-once limit, a job cut off by a restart, and the audit entries.",
        ],
        ar: [
          "على admin.dev والمفتاح مفعّل وexports/* خاص في حاوية dev: اطلب الحسابات، وانتظر «جاهز»، وحمّل الملف وافتحه؛ واطلب سجل العمليات لليوم؛ وادخل بمشرف آخر وجرّب الرابط.",
          "آلياً: export-datasets.spec.ts (خلايا السجل الآمنة، وبلا metadata، وBOM وCRLF، وأسماء الملفات بيوم الكويت، والتحقق من التصفية وحذف الصفحات) وverify-exports.db.spec.ts على Postgres مؤقت (VERIFY_EXPORTS_DB) مع S3 في الذاكرة: حياة الملف كاملة، والحد، وفحص المكان العام، والمفتاح، والصلاحيات، وحد الثلاثة، والطلب الذي قطعه إعادة التشغيل، وأسطر السجل.",
        ],
      },
      updatedIn: "feat/admin-export-jobs",
    },
  ],
};
