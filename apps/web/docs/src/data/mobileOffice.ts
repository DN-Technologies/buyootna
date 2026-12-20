import { DocSection } from "./types";

export const mobileOffice: DocSection = {
  slug: "mobile-office",
  title: { en: "Mobile — Office", ar: "الجوال — المكتب العقاري" },
  summary: {
    en: "The (office) route group (office-home, office-more, office-chats, office-properties) — live in every build (see mobile-company-office-gate). Some parts still show mock data (tracked in the stories below); the server-side office rules (one per account, unique licence, approval before publishing) are in API → api-persona-rules.",
    ar: "مجموعة مسارات (office) (office-home و office-more و office-chats و office-properties) — مفعّلة في كل النسخ (راجع mobile-company-office-gate). بعض الأجزاء ما زالت تعرض بيانات وهمية (موثّقة في القصص أدناه)؛ وقواعد المكتب في الخادم (واحد لكل حساب، ترخيص فريد، اعتماد قبل النشر) في الواجهة البرمجية ← api-persona-rules.",
  },
  stories: [
    {
      id: "mobile-office-more-own-details-only",
      title: {
        en: "An office's المزيد shows only its own details: no made-up licence, bio, address or unread count",
        ar: "شاشة «المزيد» للمكتب تعرض بياناته فقط: دون رخصة أو نبذة أو عنوان أو عدد رسائل وهمية",
      },
      priority: "P1",
      story: {
        en: "Owner QA (2026-12-05): a new office (no licence at sign-up) showed «الرخصة: 2454685», a stock bio, «السالمية • شمال غرب صليبيخات» and 3 unread chats. Those were placeholders in office-more.tsx. Now the card shows only the office's own name, licence (which comes with «طلب التوثيق»), about and HQ location, hiding each empty row; المحادثات shows the real unread count and no badge at 0. The edit screen no longer pre-fills «المنار» as the name.",
        ar: "ملاحظة المالك: مكتب جديد دون رخصة كان يظهر له «الرخصة: 2454685» ونبذة وعنوان جاهزان و3 رسائل غير مقروءة. الآن تعرض البطاقة بيانات المكتب فقط وتخفي الحقول الفارغة، وتظهر الرخصة بعد «طلب التوثيق»، والمحادثات تعرض العدد الحقيقي ولا شارة عند الصفر.",
      },
      acceptanceCriteria: {
        en: [
          "A new office without a licence shows no «الرخصة» row; after verification its licence appears.",
          "No bio or address row when the office hasn't entered one.",
          "المحادثات has no badge with no unread chats, and the real number otherwise.",
        ],
        ar: [
          "المكتب الجديد دون رخصة لا يظهر له سطر «الرخصة»، ويظهر بعد التوثيق.",
          "لا نبذة ولا عنوان إن لم يُدخلها المكتب.",
          "لا شارة على المحادثات دون رسائل غير مقروءة، والعدد الحقيقي غير ذلك.",
        ],
      },
      testScenarios: {
        en: ["Sign up a new office with no licence; open المزيد.", "Automated: src/app/(office)/__tests__/office-more.spec.tsx."],
        ar: ["سجّل مكتباً جديداً دون رخصة وافتح المزيد.", "آلياً: office-more.spec.tsx."],
      },
      updatedIn: "fix/new-account-demo-data",
    },
    {
      id: "mobile-office-ad-type-cards",
      title: {
        en: "Office add ad: «إعلان عادي» / «إعلان مميز» cards, as for companies and individuals",
        ar: "إضافة إعلان للمكتب: بطاقتا «إعلان عادي» / «إعلان مميز» كما للشركات والأفراد",
      },
      priority: "P2",
      story: {
        en: "QA: an office's «نوع اعلانك» showed one grey card with «لديك 1», without saying which kind of ad it was. It now uses the same cards as companies and individuals: «إعلان عادي» and «إعلان مميز» (gold gradient), each with its icon and what's left, the chosen one outlined. A kind with none left is greyed out; with only مميز left the screen starts on it.",
        ar: "QA: كان «نوع اعلانك» للمكتب يعرض بطاقة رمادية واحدة «لديك 1» دون أن يذكر نوع الإعلان. صار يستخدم بطاقات الشركات والأفراد نفسها: «إعلان عادي» و«إعلان مميز» (بتدرج ذهبي)، لكل منهما أيقونته وما تبقى منه، والمختار محاط بإطار. النوع الذي لم يبقَ منه شيء يظهر باهتاً، وإن بقي المميز وحده تبدأ الشاشة عليه.",
      },
      acceptanceCriteria: {
        en: [
          "Office add ad shows «إعلان عادي» and «إعلان مميز» with their counts.",
          "A kind with 0 left is greyed out and can't be picked.",
          "With only مميز left, «إعلان مميز» is chosen at the start.",
        ],
        ar: [
          "إضافة إعلان للمكتب تعرض «إعلان عادي» و«إعلان مميز» بعددهما.",
          "النوع الذي بقي منه 0 باهت ولا يمكن اختياره.",
          "إن بقي المميز وحده يُختار «إعلان مميز» من البداية.",
        ],
      },
      testScenarios: {
        en: ["As an office with only normal ads, then with both kinds.", "Automated: OfficePlanQuotaSelector.spec, office-add.spec."],
        ar: ["كمكتب بإعلانات عادية فقط، ثم بالنوعين.", "آلياً: OfficePlanQuotaSelector.spec وoffice-add.spec."],
      },
      updatedIn: "fix/office-ad-type-label",
    },
    {
      id: "mobile-office-verification-activities",
      title: {
        en: "Office «طلب التوثيق»: النشاط is a dropdown of three checkboxes (إدارة أملاك الغير، بيع وشراء وتأجير، تقييم عقاري)",
        ar: "«طلب التوثيق» للمكتب: النشاط قائمة منسدلة بثلاث خانات اختيار (إدارة أملاك الغير، بيع وشراء وتأجير، تقييم عقاري)",
      },
      priority: "P2",
      story: {
        en: "QA: an office's «تقديم طلب توثيق» offered the contractors' النشاط list (تشطيبات، بناء، ديكور، كهرباء…). An office now ticks one or more of its own activities — إدارة أملاك الغير، بيع وشراء وتأجير، تقييم عقاري — and must tick at least one («اختر نشاط المكتب»). Per Figma 11312:200447 / 11313:200628 they sit in a dropdown: the closed field reads «اختر نشاط المكتب», then the ticked ones «، »-joined; the open panel lists them as bordered checkbox rows. They are sent as one text in the list's order, so the admin sees them in the request's النشاط. When the admin sends النشاط back, «استكمال البيانات» shows the same checkboxes, starting from what was sent. The licence number, image and expiry are unchanged; companies keep their field.",
        ar: "QA: كان «تقديم طلب توثيق» للمكتب يعرض قائمة نشاط المقاولين (تشطيبات، بناء، ديكور، كهرباء…). صار المكتب يختار نشاطاً أو أكثر من أنشطته — إدارة أملاك الغير، بيع وشراء وتأجير، تقييم عقاري — ويجب اختيار واحد على الأقل («اختر نشاط المكتب»). وهي في قائمة منسدلة: الحقل المغلق يعرض «اختر نشاط المكتب» ثم المختارة مفصولة بـ«، »، واللوحة المفتوحة تعرضها صفوفاً بإطار وخانة اختيار. تُرسل نصاً واحداً بترتيب القائمة فيراها المشرف في النشاط. وعندما يعيد المشرف النشاط للتعديل، يعرض «استكمال البيانات» الخانات نفسها بدءاً مما أُرسل. رقم الرخصة وصورتها وتاريخ الانتهاء دون تغيير، والشركات تحتفظ بحقلها.",
      },
      acceptanceCriteria: {
        en: [
          "An office's form shows النشاط as a dropdown of the three activities, not the contractors' list; the closed field shows the ticked ones.",
          "Sending without a ticked activity says «اختر نشاط المكتب».",
          "The admin sees the ticked activities in the request's النشاط.",
          "Sent back, «استكمال البيانات» shows the checkboxes with the previous ticks.",
        ],
        ar: [
          "نموذج المكتب يعرض النشاط قائمة منسدلة بالأنشطة الثلاثة، لا قائمة المقاولين؛ والحقل المغلق يعرض المختارة.",
          "الإرسال دون نشاط يعرض «اختر نشاط المكتب».",
          "يرى المشرف الأنشطة المختارة في نشاط الطلب.",
          "عند الإعادة للتعديل، يعرض «استكمال البيانات» الخانات بالاختيارات السابقة.",
        ],
      },
      testScenarios: {
        en: [
          "As an office: المزيد › طلب التوثيق, tick activities and send; check the admin request.",
          "Automated: SubmitVerificationScreen.spec and CompleteVerificationScreen.spec (an office's النشاط).",
        ],
        ar: [
          "كمكتب: المزيد › طلب التوثيق، اختر الأنشطة وأرسل؛ وتحقق من الطلب في لوحة المشرف.",
          "آلياً: SubmitVerificationScreen.spec وCompleteVerificationScreen.spec (نشاط المكتب).",
        ],
      },
      updatedIn: "feat/verification-figma",
    },
    {
      id: "mobile-office-signup-success-text",
      title: {
        en: "Office sign-up ends with «تم تسجيل حسابك بنجاح», with no review time",
        ar: "تسجيل المكتب ينتهي بـ«تم تسجيل حسابك بنجاح» دون مدة مراجعة",
      },
      priority: "P2",
      story: {
        en: "QA: an office is active as soon as it signs up (verification is a separate request from المزيد), but its success sheet said «تم إرسال طلبك بنجاح» with a magnifier icon and «مدة المراجعة المتوقعة: خلال 24 ساعة». It now says «تم تسجيل حسابك بنجاح» with the tick, and the review time is gone. The same sheet ends «إضافة هوية مكتب».",
        ar: "QA: المكتب يُفعَّل فور التسجيل (والتوثيق طلب منفصل من المزيد)، لكن رسالة النجاح كانت تقول «تم إرسال طلبك بنجاح» بأيقونة البحث و«مدة المراجعة المتوقعة: خلال 24 ساعة». صارت تقول «تم تسجيل حسابك بنجاح» بعلامة الصح، وأُزيلت مدة المراجعة. والرسالة نفسها تنهي «إضافة هوية مكتب».",
      },
      acceptanceCriteria: {
        en: [
          "Signing up an office (or adding an office identity) ends with «تم تسجيل حسابك بنجاح» and a tick.",
          "There is no «مدة المراجعة المتوقعة» line.",
        ],
        ar: [
          "تسجيل مكتب (أو إضافة هوية مكتب) ينتهي بـ«تم تسجيل حسابك بنجاح» وعلامة صح.",
          "لا يظهر سطر «مدة المراجعة المتوقعة».",
        ],
      },
      testScenarios: {
        en: ["Sign up as an office; add an office identity.", "Automated: CompanySignupForm.otp.spec."],
        ar: ["سجّل كمكتب؛ أضف هوية مكتب.", "آلياً: CompanySignupForm.otp.spec."],
      },
      updatedIn: "fix/office-signup-success-text",
    },
    {
      id: "mobile-office-market-filter-row",
      title: {
        en: "عقارات السوق / an office governorate: the filter row at the app's size, words centred",
        ar: "عقارات السوق / محافظة المكتب: صف التصفية بمقاس التطبيق والنص في المنتصف",
      },
      priority: "P2",
      story: {
        en: "QA: on an office's عقارات السوق, the المحافظة / المنطقة pills (36px) and the filter and sort buttons (32px) were smaller than the rest of the app's filter rows, and the words rode high in the pills. They are now 42px pills and 42px round buttons with 20px icons, as on الطلبات, 10px apart, with the words centred. The office governorate screen had the same row and gets the same fix.",
        ar: "QA: في عقارات السوق للمكتب كانت خانتا المحافظة / المنطقة (36px) وزرا التصفية والترتيب (32px) أصغر من صفوف التصفية في باقي التطبيق، والنص مرتفع داخل الخانة. صارت خانات 42px وأزراراً دائرية 42px بأيقونات 20px كما في الطلبات، بمسافة 10px، والنص في المنتصف. وشاشة محافظة المكتب فيها الصف نفسه وأخذت الإصلاح نفسه.",
      },
      acceptanceCriteria: {
        en: [
          "The المحافظة / المنطقة pills and the round buttons are the same height (42px), as on الطلبات.",
          "The words in the pills are vertically centred.",
          "The office governorate screen's row matches.",
        ],
        ar: [
          "خانتا المحافظة / المنطقة والأزرار الدائرية بالارتفاع نفسه (42px) كما في الطلبات.",
          "النص داخل الخانات في المنتصف عمودياً.",
          "صف شاشة محافظة المكتب مطابق.",
        ],
      },
      testScenarios: {
        en: [
          "As an office: open عقارات السوق and a governorate from the home screen.",
          "Automated: office-market.spec.",
        ],
        ar: [
          "كمكتب: افتح عقارات السوق ومحافظة من الرئيسية.",
          "آلياً: office-market.spec.",
        ],
      },
      updatedIn: "fix/market-filters-size",
    },
    {
      id: "mobile-signup-office-option",
      title: {
        en: "«اختر نوع حسابك للبدء» offers «مكتب عقاري» again",
        ar: "«اختر نوع حسابك للبدء» يعرض «مكتب عقاري» من جديد",
      },
      priority: "P1",
      story: {
        en: "Owner: display the office on the account-type screen. Offices were hidden from sign-up in August (only فرد, later شركة, came back); now that an office signs up like a company and is live at once («طلب التوثيق» for the badge), «مكتب عقاري» is back on «اختر نوع حسابك للبدء» and on the account-type sheet of the sign-up screens. «بدء التسجيل» opens the office sign-up (two steps, no licence). The company card no longer says «المكاتب العقارية» (that's the office's card): «للمكاتب الهندسية ومحلات المقاولات…».",
        ar: "المالك: عرض المكتب في شاشة نوع الحساب. أُخفيت المكاتب من التسجيل في أغسطس (عاد الفرد ثم الشركة فقط)؛ والآن بعد أن صار المكتب يُسجَّل مثل الشركة ويُفعَّل فوراً («طلب التوثيق» للشارة) عاد «مكتب عقاري» إلى «اختر نوع حسابك للبدء» وإلى ورقة نوع الحساب في شاشات التسجيل. و«بدء التسجيل» يفتح تسجيل المكتب (خطوتان دون رخصة). ولم تعد بطاقة الشركة تقول «المكاتب العقارية» (فهي بطاقة المكتب): «للمكاتب الهندسية ومحلات المقاولات…».",
      },
      acceptanceCriteria: {
        en: [
          "The screen shows فرد, شركة and مكتب عقاري.",
          "مكتب عقاري › «بدء التسجيل» opens the office sign-up.",
          "The account-type sheet on the sign-up screens offers مكتب عقاري too.",
        ],
        ar: [
          "تعرض الشاشة فرد وشركة ومكتب عقاري.",
          "مكتب عقاري › «بدء التسجيل» يفتح تسجيل المكتب.",
          "ورقة نوع الحساب في شاشات التسجيل تعرض مكتب عقاري أيضاً.",
        ],
      },
      testScenarios: {
        en: [
          "As a guest: إنشاء حساب › مكتب عقاري › بدء التسجيل; finish the sign-up.",
          "Automated: selection.spec (مكتب عقاري opens the office sign-up).",
        ],
        ar: [
          "كزائر: إنشاء حساب › مكتب عقاري › بدء التسجيل؛ وأكمل التسجيل.",
          "آلياً: selection.spec (مكتب عقاري يفتح تسجيل المكتب).",
        ],
      },
      updatedIn: "feat/signup-office-option",
    },
    {
      id: "mobile-office-verification",
      title: {
        en: "An office is verified like a company: live at sign-up, «طلب التوثيق» from المزيد for «موثق»",
        ar: "يُوثَّق المكتب مثل الشركة: مفعّل عند التسجيل، و«طلب التوثيق» من المزيد لشارة «موثق»",
      },
      priority: "P1",
      story: {
        en: "Owner: add verification like the company. An office signs up in two steps without its licence (name, then details) and is live at once («تم تفعيل حساب مكتبك…»), listed under المكاتب without the badge. Its card on المزيد has the company's «طلب التوثيق» button with the same states: «طلب توثيق» (send the licence number, النشاط, expiry and image), «طلبك قيد المراجعة» (its details), «استكمال البيانات» (fix the fields the admin sent back, its own screen) and «حساب موثق» («حسابك موثق بنجاح» once). Edit profile no longer has the licence section; it changes only through «طلب التوثيق». The card shows a licence only when there is a real one (it showed a made-up 2454685), and edit profile no longer starts with a made-up bio or licence.",
        ar: "المالك: إضافة التوثيق مثل الشركة. يُسجَّل المكتب في خطوتين دون رخصته (الاسم ثم التفاصيل) ويُفعَّل فوراً («تم تفعيل حساب مكتبك…») ويظهر في المكاتب دون الشارة. وفي بطاقته في المزيد زر «طلب التوثيق» نفسه في الشركة بالحالات نفسها: «طلب توثيق» (إرسال رقم الرخصة والنشاط والانتهاء والصورة)، و«طلبك قيد المراجعة» (التفاصيل)، و«استكمال البيانات» (تعديل الحقول التي أعادتها الإدارة في شاشته)، و«حساب موثق» («حسابك موثق بنجاح» مرة واحدة). ولم يعد في تعديل الملف قسم الرخصة؛ فهي تتغير عبر «طلب التوثيق» فقط. وتعرض البطاقة الرخصة فقط إن كانت حقيقية (كانت تعرض 2454685 مختلقاً)، ولم يعد تعديل الملف يبدأ بنبذة أو رخصة مختلقة.",
      },
      acceptanceCriteria: {
        en: [
          "Office sign-up: خطوة 1/2 and 2/2, no licence; the office is live and listed at once, unverified.",
          "المزيد › «طلب توثيق» sends the licence; then «طلبك قيد المراجعة».",
          "Sent back: «استكمال البيانات» opens the office's screen with only the fields to fix.",
          "Approved: «حساب موثق», the badge on the profile, «حسابك موثق بنجاح» once.",
          "Office edit profile has no licence fields; the card shows no made-up licence.",
        ],
        ar: [
          "تسجيل المكتب: خطوة 1/2 و2/2 دون رخصة؛ المكتب مفعّل ومعروض فوراً دون توثيق.",
          "المزيد › «طلب توثيق» يرسل الرخصة؛ ثم «طلبك قيد المراجعة».",
          "عند الإعادة: «استكمال البيانات» يفتح شاشة المكتب بالحقول المطلوب تعديلها فقط.",
          "عند القبول: «حساب موثق» والشارة في الملف و«حسابك موثق بنجاح» مرة واحدة.",
          "تعديل ملف المكتب بلا حقول رخصة؛ والبطاقة لا تعرض رخصة مختلقة.",
        ],
      },
      testScenarios: {
        en: [
          "Sign up a new office; check المكاتب; send «طلب توثيق»; in admin send it back, fix it, approve it.",
          "Automated: CompanySignupForm.steps.spec, SubmitVerificationScreen.spec, CompleteVerificationScreen.spec, useCompanyVerification.spec, OfficeEditProfile.spec, office-more.spec.",
        ],
        ar: [
          "سجّل مكتباً جديداً؛ تحقق من المكاتب؛ أرسل «طلب توثيق»؛ ومن الإدارة أعده ثم عدّله ثم اقبله.",
          "آلياً: CompanySignupForm.steps.spec وSubmitVerificationScreen.spec وCompleteVerificationScreen.spec وuseCompanyVerification.spec وOfficeEditProfile.spec وoffice-more.spec.",
        ],
      },
      updatedIn: "feat/verification-figma",
    },
    {
      id: "mobile-office-ad-level-cards",
      title: {
        en: "An office's «اختر نوع اعلانك» shows its real عادي and مميز ads, and a tap picks that package",
        ar: "«اختر نوع اعلانك» للمكتب يعرض إعلاناته العادية والمميزة الحقيقية، والضغط يختار تلك الباقة",
      },
      priority: "P1",
      story: {
        en: "Owner: «where the options of normal ad or featured ad?» — an office with packages saw «نوع اعلانك / لديك 0» and «لا توجد إعلانات متبقية», and «معاينة الاعلان» stayed off. The cards counted only packages named normal / silver, and the office's packages have other names. They now count the real publish options (the same list the package step offers; free ads count as عادي): «لديك N عادي» and «لديك N مميز», the chosen one outlined. A tap on a card puts a package of that kind on the ad (its slot, image limit and level), so the preview publishes from it. With no featured ads: «نوع اعلانك» and one card; with none at all: the «no ads left» note.",
        ar: "المالك: «أين خيارات الإعلان العادي أو المميز؟» — كان المكتب الذي لديه باقات يرى «نوع اعلانك / لديك 0» و«لا توجد إعلانات متبقية» وتبقى «معاينة الاعلان» معطلة. كانت البطاقات تعدّ الباقات المسماة normal / silver فقط، وباقات المكتب بأسماء أخرى. صارت تعدّ خيارات النشر الحقيقية (القائمة نفسها في خطوة الباقة؛ والإعلانات المجانية تُعد عادية): «لديك N عادي» و«لديك N مميز» والمختارة بإطار. والضغط على بطاقة يضع باقة من ذلك النوع على الإعلان (خانتها وحد صورها ونوعها)، فتنشر المعاينة منها. وبلا إعلانات مميزة: «نوع اعلانك» وبطاقة واحدة؛ وبلا شيء: ملاحظة نفاد الإعلانات.",
      },
      acceptanceCriteria: {
        en: [
          "An office with normal and featured ads sees «لديك N عادي» and «لديك N مميز» with the real counts.",
          "Tapping «مميز» outlines it and the ad publishes as featured from that package (more photos allowed).",
          "An office with ads left can preview and publish; with none, the note shows and the button stays off.",
        ],
        ar: [
          "المكتب الذي لديه إعلانات عادية ومميزة يرى «لديك N عادي» و«لديك N مميز» بالأعداد الحقيقية.",
          "الضغط على «مميز» يحددها ويُنشر الإعلان مميزاً من تلك الباقة (يُسمح بصور أكثر).",
          "المكتب الذي لديه إعلانات متبقية يعاين وينشر؛ وبلا إعلانات تظهر الملاحظة ويبقى الزر معطلاً.",
        ],
      },
      testScenarios: {
        en: [
          "As an office with a package: «+» › إضافة إعلان; check the two cards and their counts; choose مميز; publish.",
          "Automated: office-add.spec (cards from the real packages; مميز picks a featured package), OfficePlanQuotaSelector.spec.",
        ],
        ar: [
          "كمكتب لديه باقة: «+» › إضافة إعلان؛ تحقق من البطاقتين وأعدادهما؛ اختر مميز؛ وانشر.",
          "آلياً: office-add.spec (البطاقات من الباقات الحقيقية؛ مميز يختار باقة مميزة) وOfficePlanQuotaSelector.spec.",
        ],
      },
      updatedIn: "fix/office-ad-level-cards",
    },
    {
      id: "mobile-office-add-ad-figma",
      title: {
        en: "An office's إضافة إعلان follows Figma (4494:141944, 4494:141833, 4494:142107), on the same fields as a person's ad",
        ar: "إضافة إعلان للمكتب تتبع Figma (4494:141944 و4494:141833 و4494:142107) بالحقول نفسها لإعلان الفرد",
      },
      priority: "P1",
      story: {
        en: "Owner: «make sure the add ad in office looks exactly like the Figma». The office screen was its own copy that had drifted: a map button and a boxed back arrow in the top bar, a white shadowed card behind the radios, stars on the wrong side, boxed switches with «تحديد السعر», a labelled price field, grey-backed stepper buttons, the plan cards in the wrong order with a total underneath, a free-text area and a fake image fallback. It is now built from the same pieces as a person's ad, which follow the same Figma: the top bar (back and title only), نوع الإعلان radios, معلومات العقار (governorate and area pickers from the area list, the real map, category and size, الرقم الالي — optional, owner — and age, the steppers, the category block, المزايا), السعر والتفاصيل and الصور. The office's own parts: «اختر نوع اعلانك» cards (عادي on the right, فضي on the left, the chosen one outlined; with only عادي ads, «نوع اعلانك» and one card with the count), the phone always on the ad (prefilled with the office's number), and a sale or rent ad always states its price (Ministry of Commerce), so «السعر» / «الايجار الشهري» is a required field with no switch there; an exchange keeps the switch, a sale has the «مدخول العقار» switch. Everything is in the shared listing store, so the preview publishes exactly what was entered.",
        ar: "المالك: «تأكد أن إضافة إعلان المكتب مثل Figma تماماً». كانت شاشة المكتب نسخة منفصلة ابتعدت عن التصميم: زر خريطة وسهم رجوع داخل دائرة في الشريط العلوي، وبطاقة بيضاء بظل خلف الاختيارات، ونجوم في الجهة الخطأ، ومفاتيح داخل إطارات بعنوان «تحديد السعر»، وحقل سعر بعنوان، وأزرار عدّاد بخلفية رمادية، وبطاقات الباقات بترتيب معكوس ومجموع تحتها، ومنطقة نصية حرة، وصورة وهمية عند الخطأ. صارت تُبنى من القطع نفسها لإعلان الفرد التي تتبع Figma نفسه: الشريط العلوي (رجوع وعنوان فقط)، واختيارات نوع الإعلان، ومعلومات العقار (اختيار المحافظة والمنطقة من قائمة المناطق، والخريطة الحقيقية، والفئة والمساحة، والرقم الآلي — اختياري، المالك — والعمر، والعدادات، وتفاصيل الفئة، والمزايا)، والسعر والتفاصيل، والصور. وما يخص المكتب: بطاقات «اختر نوع اعلانك» (عادي يميناً وفضي يساراً والمختارة بإطار؛ وعند وجود عادي فقط «نوع اعلانك» وبطاقة واحدة بالعدد)، والهاتف دائماً على الإعلان (برقم المكتب)، وإعلان البيع أو الإيجار يذكر سعره دائماً (وزارة التجارة) فـ«السعر» / «الايجار الشهري» حقل مطلوب دون مفتاح؛ والبدل يبقى بمفتاح، والبيع فيه مفتاح «مدخول العقار». وكل شيء في مخزن الإعلان المشترك، فتنشر المعاينة ما أُدخل تماماً.",
      },
      acceptanceCriteria: {
        en: [
          "The office screen matches the three Figma frames (except: الرقم الالي has no star; a sale or rent shows the price field without a switch).",
          "المنطقة is picked from the governorate's areas; the map opens the real map picker.",
          "The plan cards show the office's real عادي / فضي counts; فضي makes the ad featured.",
          "«معاينة الاعلان» is grey until the ad is complete and there are ads left, then opens the preview.",
        ],
        ar: [
          "شاشة المكتب تطابق إطارات Figma الثلاثة (عدا: الرقم الآلي بلا نجمة؛ والبيع أو الإيجار يعرض حقل السعر دون مفتاح).",
          "تُختار المنطقة من مناطق المحافظة؛ والخريطة تفتح منتقي الخريطة الحقيقي.",
          "بطاقات الباقات تعرض أعداد عادي / فضي الحقيقية للمكتب؛ وفضي يجعل الإعلان مميزاً.",
          "«معاينة الاعلان» رمادية حتى يكتمل الإعلان وتبقى إعلانات، ثم تفتح المعاينة.",
        ],
      },
      testScenarios: {
        en: [
          "As an office: إضافة إعلان; compare with Figma for بيع (price on, income off/on), إيجار and بدل; fill everything, preview and publish.",
          "Automated: office-add.spec, OfficePlanQuotaSelector.spec.",
        ],
        ar: [
          "كمكتب: إضافة إعلان؛ قارن بـ Figma للبيع (السعر، والمدخول مغلق/مفتوح) والإيجار والبدل؛ املأ كل شيء وعاين وانشر.",
          "آلياً: office-add.spec وOfficePlanQuotaSelector.spec.",
        ],
      },
      updatedIn: "feat/office-add-ad-figma",
    },
    {
      id: "mobile-office-ad-real-map",
      title: {
        en: "An office ad's «الموقع على الخريطة» opens the real map and publishes the place",
        ar: "«الموقع على الخريطة» في إعلان المكتب يفتح الخريطة الحقيقية وينشر المكان",
      },
      priority: "P1",
      story: {
        en: "Owner: in an office's إضافة إعلان, «الموقع على الخريطة» only showed «تم تحديد الإحداثيات على الخريطة بنجاح» — no map opened and no place was saved. It now opens the same map picker as a person's ad: move the pin, confirm, and the field shows the address. The point, the address and its details go on the ad as for a person's ad (mapLocation, mapLocationLabel, addressDetails), so the published ad shows the place on its map.",
        ar: "المالك: في إضافة إعلان المكتب كان «الموقع على الخريطة» يعرض فقط «تم تحديد الإحداثيات على الخريطة بنجاح» — دون فتح خريطة ولا حفظ مكان. صار يفتح منتقي الخريطة نفسه في إعلان الفرد: حرّك الدبوس وأكّد، فيعرض الحقل العنوان. وتُرسل النقطة والعنوان وتفاصيله مع الإعلان كما في إعلان الفرد، فيظهر المكان على خريطة الإعلان المنشور.",
      },
      acceptanceCriteria: {
        en: [
          "Tapping «الموقع على الخريطة» opens the map picker (no «تم تحديد الإحداثيات» alert).",
          "After confirming, the field shows the picked address; opening it again starts on that pin.",
          "The published ad carries the point and shows it on its map.",
        ],
        ar: [
          "الضغط على «الموقع على الخريطة» يفتح منتقي الخريطة (دون تنبيه «تم تحديد الإحداثيات»).",
          "بعد التأكيد يعرض الحقل العنوان المختار؛ وفتحه مجدداً يبدأ عند الدبوس نفسه.",
          "الإعلان المنشور يحمل النقطة ويعرضها على خريطته.",
        ],
      },
      testScenarios: {
        en: [
          "As an office: إضافة إعلان › «الموقع على الخريطة», pick a place, fill the rest, preview and publish; open the ad's map.",
          "Automated: office-add.spec («الموقع على الخريطة» opens the map, and the picked place goes on the ad).",
        ],
        ar: [
          "كمكتب: إضافة إعلان › «الموقع على الخريطة»، اختر مكاناً واملأ الباقي ثم عاين وانشر؛ وافتح خريطة الإعلان.",
          "آلياً: office-add.spec («الموقع على الخريطة» يفتح الخريطة ويصل المكان المختار إلى الإعلان).",
        ],
      },
      updatedIn: "fix/office-ad-real-map",
    },
    {
      id: "mobile-office-plans",
      title: {
        en: "An office's «الباقات»: الاساسية, العادية and الفضية",
        ar: "«الباقات» للمكتب: الاساسية والعادية والفضية",
      },
      priority: "P1",
      story: {
        en: "An office now sees its own plans (Figma 10180:31480) instead of the individuals': «الباقة الاساسية» with «1 اعلان عادي» 2 د.ك and «1 اعلان مميز» 3 د.ك (orange outline), and the bundles «العادية» 35 دينار كويتي and «الفضية» 70 دينار كويتي with their lines (regular and featured ads, 30 days, validity). The discount banner shows as for individuals. A package is bought by its id at الدفع. The wallet lists «إعلانات مميزة» separately and says when unused ads end («تنتهي في …»); the publish choices name the featured credit «اعلان مميز» with «صالحة حتى …».",
        ar: "أصبح المكتب يرى باقاته (Figma 10180:31480) بدل باقات الأفراد: «الباقة الاساسية» بخياري «1 اعلان عادي» 2 د.ك و«1 اعلان مميز» 3 د.ك (بإطار برتقالي)، والباقتان «العادية» 35 دينار كويتي و«الفضية» 70 دينار كويتي بمزاياهما (إعلانات عادية ومميزة، 30 يوماً، الصلاحية). ويظهر شريط الخصم كما للأفراد. وتُشترى الباقة برقمها في الدفع. وتعرض المحفظة «إعلانات مميزة» منفصلة ومتى تنتهي غير المستخدمة («تنتهي في …»)، وتسمي خيارات النشر الرصيد المميز «اعلان مميز» مع «صالحة حتى …».",
      },
      acceptanceCriteria: {
        en: [
          "As an office, الباقات shows الاساسية (two choices), العادية 35 and الفضية 70; no الذهبية.",
          "«1 اعلان مميز» → «اشتر الان» opens الدفع at 3 د.ك; paying credits one featured ad ending in two months.",
          "An individual's الباقات is unchanged.",
        ],
        ar: [
          "كمكتب تعرض الباقات الاساسية (خياران) والعادية 35 والفضية 70، ولا تظهر الذهبية.",
          "«1 اعلان مميز» ← «اشتر الان» يفتح الدفع بـ3 د.ك، والدفع يضيف إعلاناً مميزاً ينتهي بعد شهرين.",
          "باقات الفرد كما هي.",
        ],
      },
      testScenarios: {
        en: [
          "As an office: المزيد › الباقات; buy «1 اعلان مميز»; the wallet shows «إعلانات مميزة … تنتهي في …»; publish an ad choosing «اعلان مميز»: the ad is featured.",
        ],
        ar: [
          "كمكتب: المزيد ← الباقات؛ اشترِ «1 اعلان مميز»؛ تعرض المحفظة «إعلانات مميزة … تنتهي في …»؛ انشر إعلاناً باختيار «اعلان مميز»: يظهر الإعلان مميزاً.",
        ],
      },
      updatedIn: "feat/office-plans-api",
    },
    {
      id: "mobile-office-properties-tab",
      title: {
        en: "Office «العقارات» tab: the office's own ads by governorate, drafts and archive",
        ar: "تبويب «العقارات» للمكتب: إعلانات المكتب حسب المحافظة والمسودات والمؤرشفة",
      },
      priority: "P1",
      figmaFrameUrls: [
        {
          url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=4494-145517&m=dev",
          label: { en: "Ads by governorate", ar: "الإعلانات حسب المحافظة" },
        },
        {
          url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=4494-145794&m=dev",
          label: { en: "Drafts", ar: "المسودات" },
        },
        {
          url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=4494-145820&m=dev",
          label: { en: "One governorate", ar: "محافظة واحدة" },
        },
      ],
      story: {
        en: "The office's second tab, «عقارات المكتب», replaces its placeholder. الاعلانات shows four tiles (active ads this week, ads marked as sold, ad balance «n من اصل m», total views) and one card per governorate with its categories, ad count and featured count. A governorate opens its ads with a المنطقة dropdown, filter (الكل / نشطة / مميزة / المخفية) and sort sheets, بيع / ايجار / بدل tabs with counts, and cards with their badge (featured until a date, نشط, اعلان مخفي), price, date, views, saves and contacts. المسودات lists drafts to preview and publish or delete; المؤرشفة lists expired and sold ads, which open with «إعادة النشر». The ⋮ menus hide all, show hidden, delete all, delete all drafts, and in a governorate «تحديد متعدد» picks ads to hide, show or delete. An ad's sheet has «تم البيع» (or «تم التأجير» / «تمت المبادلة»), which moves it to المؤرشفة and counts it as sold. «تحديد متعدد», the empty states and «تم البيع» have no Figma frame.",
        ar: "يحل «عقارات المكتب» محل الشاشة المؤقتة في التبويب الثاني للمكتب. تعرض الاعلانات أربع بطاقات (الإعلانات النشطة هذا الأسبوع، والعقارات المباعة، ورصيد الإعلانات «n من اصل m»، وإجمالي المشاهدات) وبطاقة لكل محافظة بفئاتها وعدد عقاراتها والمميزة منها. وتفتح المحافظة إعلاناتها مع قائمة المنطقة، ونافذتي التصفية (الكل / نشطة / مميزة / المخفية) والترتيب، وتبويبات بيع / ايجار / بدل بأعدادها، وبطاقات بشارتها (التمييز نشط حتى تاريخ، نشط، اعلان مخفي) والسعر والتاريخ والمشاهدات ومرات الحفظ والتواصل. وتعرض المسودات المسودات للمعاينة والنشر أو الحذف، والمؤرشفة الإعلانات المنتهية والمباعة وتفتح مع «إعادة النشر». وتخفي قوائم ⋮ الكل وتظهر المخفية وتحذف الكل وتحذف جميع المسودات، وفي المحافظة يختار «تحديد متعدد» إعلانات لإخفائها أو إظهارها أو حذفها. وفي نافذة الإعلان «تم البيع» (أو «تم التأجير» / «تمت المبادلة») ينقله إلى المؤرشفة ويحسبه ضمن المباعة. ولا يوجد إطار فيجما لـ«تحديد متعدد» ولا لحالات الفراغ ولا لـ«تم البيع».",
      },
      acceptanceCriteria: {
        en: [
          "Every governorate has a card, with 0 when the office has nothing there; the counts match the ads.",
          "The governorates with most ads come first and the empty ones last; equal counts keep the usual order. Adding, deleting or selling an ad moves its governorate.",
          "A governorate's بيع / ايجار / بدل counts match its ads, and المنطقة, the filter and the sort narrow and order the cards.",
          "«اخفاء جميع الاعلانات», «اظهار الاعلانات المخفية» and «حذف» ask first with the Figma texts, then act on that tab or governorate only.",
          "«تحديد متعدد» picks cards instead of opening them, and the bar hides, shows or deletes only the picked ones.",
          "«تم البيع» on a live ad (hidden ones included) moves it to المؤرشفة and raises «العقارات المباعة» by one.",
          "المسودات (n) counts the drafts; a draft publishes from its preview.",
        ],
        ar: [
          "لكل محافظة بطاقة، وفيها 0 إن لم يكن للمكتب شيء فيها؛ والأعداد تطابق الإعلانات.",
          "المحافظات الأكثر إعلانات أولاً والفارغة أخيراً؛ وعند التساوي يبقى الترتيب المعتاد. وإضافة إعلان أو حذفه أو بيعه يغيّر موضع محافظته.",
          "أعداد بيع / ايجار / بدل في المحافظة تطابق إعلاناتها، والمنطقة والتصفية والترتيب تحصر البطاقات وترتبها.",
          "«اخفاء جميع الاعلانات» و«اظهار الاعلانات المخفية» و«حذف» تسأل أولاً بنصوص فيجما، ثم تعمل على ذلك التبويب أو تلك المحافظة فقط.",
          "«تحديد متعدد» يختار البطاقات بدل فتحها، والشريط يخفي أو يظهر أو يحذف المختار فقط.",
          "«تم البيع» على إعلان نشط ينقله إلى المؤرشفة ويرفع «العقارات المباعة» واحداً.",
          "تعد المسودات (n) المسودات؛ وتُنشر المسودة من معاينتها.",
        ],
      },
      testScenarios: {
        en: [
          "As an office with ads in two governorates (sale and rent, one featured, one hidden) and a draft: check the tiles and cards, then open a governorate and switch deals, areas, filter and sort.",
          "Hide all in a governorate: only its ads hide; show them again from ⋮.",
          "Pick two ads with «تحديد متعدد» and delete them: only those two go.",
          "Open a live ad and tap «تم البيع»: it shows in المؤرشفة and the sold tile goes up; republish it from there.",
        ],
        ar: [
          "كمكتب له إعلانات في محافظتين (بيع وإيجار، واحد مميز وواحد مخفي) ومسودة: تحقق من البطاقات، ثم افتح محافظة وبدّل الصفقة والمنطقة والتصفية والترتيب.",
          "أخفِ الكل في محافظة: تُخفى إعلاناتها فقط؛ ثم أظهرها من ⋮.",
          "اختر إعلانين بـ«تحديد متعدد» واحذفهما: يُحذف هذان فقط.",
          "افتح إعلاناً نشطاً واضغط «تم البيع»: يظهر في المؤرشفة وترتفع بطاقة المباعة؛ ثم أعد نشره من هناك.",
        ],
      },
      updatedIn: "fix/office-governorates-order",
    },
    {
      id: "mobile-office-edit-ad-stays-office",
      title: {
        en: "Office: saving an ad edit returns to the office's ads, never the user's screens",
        ar: "المكتب: حفظ تعديل إعلان يعود إلى إعلانات المكتب، لا إلى شاشات المستخدم",
      },
      priority: "P0",
      story: {
        en: "QA (High): an office edited a published ad (e.g. «إخفاء رقم الهاتف») and, once saved, the individual user's screens and tab bar showed over the office's. The edit screen lived inside the individual's tabs, and saving always replaced it with نشاطي, the individual's tab. The edit screen now stands on its own, so it pulls in no persona's tabs, and saving goes back to the screen it was opened from: the office's ads (or its governorate page) for an office, نشاطي for a user. «تم تحديث بيانات الإعلان بنجاح.» shows there.",
        ar: "QA (عالٍ): عدّل مكتب إعلاناً منشوراً (مثل «إخفاء رقم الهاتف») وبعد الحفظ ظهرت شاشات المستخدم العادي وشريطه فوق شاشات المكتب. كانت شاشة التعديل داخل تبويبات المستخدم، والحفظ يستبدلها دائماً بنشاطي، تبويب المستخدم. صارت شاشة التعديل مستقلة فلا تجلب تبويبات أي حساب، والحفظ يعود إلى الشاشة التي فُتح منها: إعلانات المكتب (أو صفحة المحافظة) للمكتب، ونشاطي للمستخدم. وتظهر «تم تحديث بيانات الإعلان بنجاح.» هناك.",
      },
      acceptanceCriteria: {
        en: [
          "As an office: open a published ad › تعديل › «إخفاء رقم الهاتف» › حفظ: back on the office's ads (or the governorate page it came from), with «تم تحديث بيانات الإعلان بنجاح.», the office's tab bar only.",
          "No user screens or user tab bar appear at any point, while editing or after saving.",
          "Turning رقم الهاتف (or رقم الواتساب) on or off keeps every field in place: عدد الوحدات أو المحلات, رقم الدور and عدد الشقق never collapse over the next field (QA: the units stepper was drawn over الدخل الشهري).",
          "A sale or rent ad's السعر (الايجار الشهري) has no switch for an office or company, as on the new-ad form (Ministry of Commerce: the price must be stated): changing it saves and shows at once. If the server still refuses an edit, the alert gives its reason, not «حدث خطأ أثناء التعديل».",
          "The ad shows its new setting (the phone hidden on its page).",
          "As an individual: edit an ad from نشاطي and save: back on نشاطي with the same toast.",
        ],
        ar: [
          "كمكتب: افتح إعلاناً منشوراً › تعديل › «إخفاء رقم الهاتف» › حفظ: العودة إلى إعلانات المكتب (أو صفحة المحافظة التي فُتح منها) مع «تم تحديث بيانات الإعلان بنجاح.» وشريط المكتب وحده.",
          "لا تظهر شاشات المستخدم ولا شريطه في أي لحظة أثناء التعديل أو بعد الحفظ.",
          "تشغيل رقم الهاتف (أو رقم الواتساب) أو إيقافه يُبقي كل حقل مكانه: عدد الوحدات أو المحلات ورقم الدور وعدد الشقق لا تنطوي فوق الحقل التالي (QA: عدّاد الوحدات رُسم فوق الدخل الشهري).",
          "سعر إعلان البيع أو الإيجار (الايجار الشهري) بلا مفتاح للمكتب أو الشركة، كما في نموذج الإعلان الجديد (وزارة التجارة: يجب ذكر السعر): تغييره يُحفظ ويظهر فوراً. وإن رفض الخادم تعديلاً تعرض الرسالة سببه، لا «حدث خطأ أثناء التعديل».",
          "الإعلان يعرض الإعداد الجديد (الهاتف مخفي في صفحته).",
          "كفرد: عدّل إعلاناً من نشاطي واحفظ: العودة إلى نشاطي مع الرسالة نفسها.",
        ],
      },
      testScenarios: {
        en: [
          "As an office on Beta (iOS and Android): العقارات › a governorate › an active ad › تعديل › hide the phone › حفظ; then edit a draft from العقارات › مسودة.",
          "As an individual: نشاطي › an ad › تعديل › حفظ.",
          "Automated: office-edit.navigation.spec (real router: back to the office's ads with the toast, no user screens), edit-then-add / edit-phone-fresh navigation specs.",
        ],
        ar: [
          "كمكتب على Beta (iOS وأندرويد): العقارات › محافظة › إعلان نشط › تعديل › إخفاء الهاتف › حفظ؛ ثم عدّل مسودة من العقارات › مسودة.",
          "كفرد: نشاطي › إعلان › تعديل › حفظ.",
          "آلياً: office-edit.navigation.spec وedit-then-add / edit-phone-fresh.",
        ],
      },
      updatedIn: "hotfix/office-edit-ad-save",
    },
    {
      id: "mobile-office-dashboard-figma",
      title: {
        en: "Office Home matches the Figma home and its states",
        ar: "رئيسية المكتب العقاري مطابقة لتصميم فيجما وحالاته",
      },
      priority: "P1",
      endUserStory: {
        en: "As an office user, I want my home to show my stats, my ads (or how to get my first one up), my services, the market, other offices and companies, and my latest chats, so that I can run my office from one screen.",
        ar: "بصفتي مستخدم مكتب عقاري، أريد أن تعرض رئيسيتي إحصاءاتي وإعلاناتي (أو كيف أنشر أول إعلان) وخدماتي والسوق والمكاتب والشركات الأخرى وأحدث محادثاتي، حتى أدير مكتبي من شاشة واحدة.",
      },
      story: {
        en: "office-home.tsx follows Figma home-main (4494:140318, with قطاعات الأعمال in 9797:21614 / 4494:140590) and its states home-state1 (4494:141157) and home-state2 (4494:140906). The header stays the home pill with the Studio switch (not the design's greeting), and the bottom bar keeps its notch and '+'. Sections, top to bottom: the 2x2 stats grid, اعلانات المكتب, الخدمات, عقارات السوق, قطاعات الأعمال (مكاتب عقارية / شركات), أحدث المحادثات. نشاط المجموعات is not shown: the app has no groups yet. The app runs RTL, so every row reads right to left as in the design.",
        ar: "office-home.tsx يتبع تصميم home-main في فيجما (4494:140318، وقطاعات الأعمال في 9797:21614 / 4494:140590) وحالتيه home-state1 (4494:141157) وhome-state2 (4494:140906). الترويسة تبقى كبسولة الرئيسية مع مفتاح الاستوديو (لا ترحيب التصميم)، والشريط السفلي يحتفظ بالتجويف وزر '+'. الأقسام من الأعلى: شبكة الإحصاءات 2×2، اعلانات المكتب، الخدمات، عقارات السوق، قطاعات الأعمال (مكاتب عقارية / شركات)، أحدث المحادثات. لا يظهر نشاط المجموعات: لا توجد مجموعات في التطبيق بعد. التطبيق يعمل من اليمين لليسار، فكل صف يُقرأ كما في التصميم.",
      },
      figmaFrameUrls: [
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=4494-140318", label: { en: "Home, with ads", ar: "الرئيسية مع إعلانات" } },
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=9797-21614", label: { en: "Business sectors: offices", ar: "قطاعات الأعمال: مكاتب" } },
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=4494-140590", label: { en: "Business sectors: companies", ar: "قطاعات الأعمال: شركات" } },
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=4494-141157", label: { en: "No ad package", ar: "بلا باقة إعلانات" } },
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=4494-140906", label: { en: "Can publish, no ads yet", ar: "يمكنه النشر ولا إعلانات بعد" } },
      ],
      acceptanceCriteria: {
        en: [
          "The header is the home pill alone, as in mobile-business-home-pill (no greeting, name or story row); the Studio switch still opens the stories studio.",
          "Stats grid (right to left): الإعلانات النشطة with 'N هذا الأسبوع' (ads published in the last 7 days; the active count when none), خدمات نشطة, المشاهدات (lifetime, rounded down to the hundred with '+', e.g. 712 → '700+'), الرسائل الجديدة with 'N اليوم' (messages others sent since midnight Kuwait time).",
          "اعلانات المكتب with active ads: a row of cards (photo carousel with dots, 'مميز' or 'التمييز نشط حتى <day month>' while featured, title from category and deal, price in د.ك or 'السعر غير معلن', views / saves / chats, 'إدارة الإعلان'). 'عرض الكل' and 'إدارة الإعلان' open العقارات; the card opens the ad.",
          "With a single active ad, its card fills the row (the photo keeps its shape); with two or more, the row of cards scrolls. The price is never cut at the top.",
          "No ads and no way to publish (no active package, free ad used): the navy card with the three ✓ perks and 'اشتر باقة اعلانات', opening the plans screen (home-state1).",
          "No ads but a package or the free ad left: the navy card with 'ابدأ بإضافة أول إعلان لك', opening add-listing (home-state2).",
          "الخدمات: one card per service in the office profile with its icon and blurb by kind (rent / buy / exchange), 'إدارة الخدمة' and 'N طلب نشط' when requests sent to the office mention it; hidden when the profile lists no services. The cards and 'عرض الكل' open the office profile editor.",
          "عقارات السوق: up to 8 public ads mixed sale / rent / exchange (the office's own left out), with 'مميز', price or 'السعر غير معلن', 'طلب <year> مع <year>' on exchanges, area, location, 'مدخول العقار' when above 0, and 'تفاصيل'.",
          "قطاعات الأعمال: the gold segment switches مكاتب عقارية (office cards: live-ad count, بيع / إيجار / بدل tags for the deals it has live ads in, 'N خدمة', real rating and reviews or 'لا تقييمات', call and chat) and شركات (company cards with عدد الخدمات, مشاريع مكتملة, rating, 'طلب عرض سعر' and chat). The office never lists itself. No 'عرض الكل' (the full directories are in the individual tabs).",
          "أحدث المحادثات: the 5 latest chats (avatar, name, ad category pill, last message, unread badge, relative time); hidden when there are none.",
          "No section shows made-up numbers: while the dashboard loads a spinner shows, and if it fails, the message and 'إعادة المحاولة'.",
          "The bottom bar's المحادثات badge is the unread total of the loaded inbox (no longer a fixed 2), shown as '99+' above 99.",
        ],
        ar: [
          "الترويسة هي كبسولة الرئيسية وحدها، كما في mobile-business-home-pill (بلا تحية أو اسم أو شريط قصص)؛ ومفتاح الاستوديو ما زال يفتح استوديو القصص.",
          "شبكة الإحصاءات (من اليمين): الإعلانات النشطة مع 'N هذا الأسبوع' (الإعلانات المنشورة في آخر 7 أيام؛ وعدد النشطة إن لم يوجد)، خدمات نشطة، المشاهدات (الإجمالي، مقرّباً للمئة الأدنى مع '+'، مثلاً 712 ← '700+')، الرسائل الجديدة مع 'N اليوم' (رسائل الآخرين منذ منتصف الليل بتوقيت الكويت).",
          "اعلانات المكتب مع إعلانات نشطة: صف بطاقات (صور متتالية بنقاط، 'مميز' أو 'التمييز نشط حتى <يوم شهر>' أثناء التمييز، عنوان من الفئة ونوع الصفقة، السعر بالدينار أو 'السعر غير معلن'، المشاهدات / الحفظ / المحادثات، 'إدارة الإعلان'). 'عرض الكل' و'إدارة الإعلان' يفتحان العقارات؛ والبطاقة تفتح الإعلان.",
          "مع إعلان نشط واحد تملأ بطاقته الصف (والصورة بنسبتها)؛ ومع إعلانين أو أكثر يُمرَّر صف البطاقات. والسعر لا يُقص من الأعلى أبداً.",
          "بلا إعلانات ولا إمكانية للنشر (لا باقة نشطة واستُخدم الإعلان المجاني): البطاقة الكحلية بالمزايا الثلاث ✓ و'اشتر باقة اعلانات'، تفتح شاشة الباقات (home-state1).",
          "بلا إعلانات مع باقة أو إعلان مجاني متبقٍ: البطاقة الكحلية مع 'ابدأ بإضافة أول إعلان لك'، تفتح إضافة إعلان (home-state2).",
          "الخدمات: بطاقة لكل خدمة في ملف المكتب بأيقونتها ووصفها حسب النوع (إيجار / شراء / تبادل)، 'إدارة الخدمة' و'N طلب نشط' حين تذكرها طلبات مرسلة للمكتب؛ ويختفي القسم إن لم يذكر الملف خدمات. البطاقات و'عرض الكل' تفتح تعديل ملف المكتب.",
          "عقارات السوق: حتى 8 إعلانات عامة مختلطة بيع / إيجار / بدل (دون إعلانات المكتب نفسه)، مع 'مميز'، والسعر أو 'السعر غير معلن'، و'طلب <سنة> مع <سنة>' في البدل، والمساحة، والموقع، و'مدخول العقار' إن تجاوز 0، و'تفاصيل'.",
          "قطاعات الأعمال: المفتاح الذهبي يبدّل بين مكاتب عقارية (بطاقات المكاتب: عدد الإعلانات الحية، وسوم بيع / إيجار / بدل للصفقات التي لها إعلانات حية، 'N خدمة'، التقييم والمراجعات الحقيقية أو 'لا تقييمات'، اتصال ومحادثة) وشركات (بطاقات الشركات مع عدد الخدمات، مشاريع مكتملة، التقييم، 'طلب عرض سعر' ومحادثة). لا يظهر المكتب نفسه. بلا 'عرض الكل' (الأدلة الكاملة في تبويبات الفرد).",
          "أحدث المحادثات: آخر 5 محادثات (الصورة، الاسم، وسم فئة الإعلان، آخر رسالة، عدّاد غير المقروء، الوقت النسبي)؛ ويختفي القسم إن لم توجد.",
          "لا يعرض أي قسم أرقاماً مختلقة: أثناء تحميل اللوحة يظهر مؤشر تحميل، وعند الفشل الرسالة و'إعادة المحاولة'.",
          "شارة المحادثات في الشريط السفلي هي مجموع غير المقروء في صندوق الوارد المحمّل (لم تعد 2 ثابتة)، وتظهر '99+' فوق 99.",
        ],
      },
      testScenarios: {
        en: [
          "Run office-home.spec.tsx: stats, ads with counts, both empty states and their targets, services with and without requests, market ads, chats, no group section, retry on failure.",
          "As a new office (free ad left, no package): the home shows zeros and 'ابدأ بإضافة أول إعلان لك'. Use the free ad on an ad, then open the home again with no package: 'اشتر باقة اعلانات'.",
          "Publish two ads and feature one: they appear in اعلانات المكتب, the featured one first with 'التمييز نشط حتى …'; save it from another account and chat about it: its heart and chat counts go up.",
          "Add 'عقار للايجار، تبادل عقاري' to the office services; from an individual, send the office a request whose category is 'عقار للايجار': the rent card shows '1 طلب نشط'.",
          "Switch قطاعات الأعمال to شركات and back; confirm your own office is not in the offices row.",
          "Compare each state side by side with the five Figma frames above.",
        ],
        ar: [
          "تشغيل office-home.spec.tsx: الإحصاءات، الإعلانات بعدّاداتها، حالتا الفراغ ووجهتاهما، الخدمات مع الطلبات وبدونها، عقارات السوق، المحادثات، غياب قسم المجموعات، وإعادة المحاولة عند الفشل.",
          "كمكتب جديد (إعلان مجاني متبقٍ، بلا باقة): الرئيسية تعرض أصفاراً و'ابدأ بإضافة أول إعلان لك'. استخدم الإعلان المجاني، ثم افتح الرئيسية بلا باقة: 'اشتر باقة اعلانات'.",
          "انشر إعلانين وميّز أحدهما: يظهران في اعلانات المكتب، المميز أولاً مع 'التمييز نشط حتى …'؛ احفظه من حساب آخر وراسل عنه: يزيد عدّادا القلب والمحادثات.",
          "أضف 'عقار للايجار، تبادل عقاري' إلى خدمات المكتب؛ ومن حساب فرد أرسل للمكتب طلباً فئته 'عقار للايجار': بطاقة الإيجار تعرض '1 طلب نشط'.",
          "بدّل قطاعات الأعمال إلى شركات ثم ارجع؛ وتأكد أن مكتبك ليس في صف المكاتب.",
          "قارن كل حالة جنباً إلى جنب مع إطارات فيجما الخمسة أعلاه.",
        ],
      },
      updatedIn: "hotfix/office-edit-ad-save",
    },
    {
      id: "mobile-office-dashboard-live-data",
      title: {
        en: "Office Home runs on live data (GET /offices/me/dashboard and the public feeds)",
        ar: "رئيسية المكتب تعمل ببيانات حية (GET /offices/me/dashboard والخلاصات العامة)",
      },
      priority: "P1",
      endUserStory: {
        en: "As an office user, I want my dashboard to show real numbers for my active listings, services, views, and messages, so that I can actually gauge how my office's listings are performing.",
        ar: "بصفتي مستخدم مكتب عقاري، أريد أن تعرض لوحة المعلومات أرقاماً حقيقية عن إعلاناتي النشطة وخدماتي ومشاهداتي ورسائلي، حتى أقيّم فعلياً أداء إعلانات مكتبي.",
      },
      story: {
        en: "The mock data (features/office/mockData.ts) is gone. useOfficeHome loads GET /offices/me/dashboard (stats, billing, ads, services; see api-office-dashboard), GET /properties/feed/home for عقارات السوق and GET /chat/conversations?limit=5 for أحدث المحادثات; قطاعات الأعمال loads GET /users/offices and GET /users/companies?sort=RATING_DESC when its tab is opened. Coming back to the home and pulling down refetch them.",
        ar: "حُذفت البيانات التجريبية (features/office/mockData.ts). يحمّل useOfficeHome ‏GET /offices/me/dashboard (الإحصاءات والفوترة والإعلانات والخدمات؛ راجع api-office-dashboard)، وGET /properties/feed/home لعقارات السوق، وGET /chat/conversations?limit=5 لأحدث المحادثات؛ ويحمّل قسم قطاعات الأعمال GET /users/offices وGET /users/companies?sort=RATING_DESC عند فتح تبويبه. العودة للرئيسية والسحب للأسفل يعيدان التحميل.",
      },
      acceptanceCriteria: {
        en: [
          "Every number and card on the office home comes from the API; none from bundled data.",
          "Switching to another profile and back loads that profile's home (the queries are keyed by the profile).",
          "A dashboard error does not hide the header or the Studio switch.",
        ],
        ar: [
          "كل رقم وبطاقة في رئيسية المكتب من الواجهة البرمجية؛ لا شيء من بيانات مضمّنة.",
          "التبديل إلى ملف آخر ثم العودة يحمّل رئيسية ذلك الملف (الاستعلامات مرتبطة بالملف).",
          "خطأ اللوحة لا يخفي الترويسة ولا مفتاح الاستوديو.",
        ],
      },
      testScenarios: {
        en: [
          "Sign in as an office with ads and chats, compare the stats with العقارات and المحادثات, then publish an ad, come back to the home: الإعلانات النشطة went up by one.",
          "Stop the API and pull to refresh: the error and 'إعادة المحاولة' show; start it and retry: the home loads.",
        ],
        ar: [
          "سجّل دخولك كمكتب له إعلانات ومحادثات، وقارن الإحصاءات بالعقارات والمحادثات، ثم انشر إعلاناً وعُد للرئيسية: زادت الإعلانات النشطة واحداً.",
          "أوقف الواجهة البرمجية واسحب للتحديث: تظهر رسالة الخطأ و'إعادة المحاولة'؛ شغّلها وأعد المحاولة: تُحمّل الرئيسية.",
        ],
      },
      updatedIn: "feat/office-home-dashboard",
    },
    {
      id: "mobile-office-more-dead-actions",
      title: {
        en: "Office profile single 'تعديل' button implemented matching Figma 4494:136610",
        ar: "تطبيق زر 'تعديل' الموحد لملف المكتب وفق تصميم فيجما 4494:136610",
      },
      priority: "P2",
      story: {
        en: "Resolved: In Figma 4494:136610, the Office profile card uses a single full-width primary 'تعديل' (Edit) button that routes to /office-edit-profile, superseding the older three-button row. Preview and Share actions were removed in the design specification in favor of the dedicated edit profile screen.",
        ar: "تم الحل: في تصميم فيجما 4494:136610، تستخدم بطاقة ملف المكتب زر 'تعديل' رئيسي واحد بعرض كامل ينقل إلى /office-edit-profile، مستبدلة صف الأزرار الثلاثة القديم. تم استبدال زري المعاينة والمشاركة في مواصفات التصميم لصالح شاشة تعديل الملف المخصصة.",
      },
      acceptanceCriteria: {
        en: [
          "Office profile card displays a single full-width 'تعديل' button with edit pencil icon.",
          "Tapping 'تعديل' routes to /office-edit-profile.",
        ],
        ar: [
          "بطاقة ملف المكتب تعرض زر 'تعديل' رئيسي واحد بعرض كامل مع أيقونة قلم التعديل.",
          "الضغط على 'تعديل' ينقل إلى /office-edit-profile.",
        ],
      },
      testScenarios: {
        en: [
          "Run office-more.spec.tsx and confirm pressing 'تعديل' routes to /office-edit-profile.",
        ],
        ar: [
          "تشغيل office-more.spec.tsx والتأكد من أن الضغط على 'تعديل' ينقل إلى /office-edit-profile.",
        ],
      },
      updatedIn: "feat/offices",
    },
    {
      id: "mobile-office-coming-soon-menu-items",
      title: {
        en: "Office menu has 4 intentional 'قريباً' items",
        ar: "قائمة المكتب فيها 4 عناصر 'قريباً' مقصودة",
      },
      priority: "P2",
      story: {
        en: "Confirm office-more.tsx shows a 'قريباً' alert for 'الصفقات' (Deals), 'المزادات' (Auctions), 'إدارة الوسطاء' (Broker management) and 'التحليلات' (Analytics) instead of navigating — planned features, not broken links. Company's menu no longer has such items.",
        ar: "تأكد من أن office-more.tsx يعرض تنبيه 'قريباً' لـ 'الصفقات' و'المزادات' و'إدارة الوسطاء' و'التحليلات' بدلاً من التنقل — ميزات مخططة وليست روابط معطلة. قائمة الشركة لم تعد تحتوي مثل هذه العناصر.",
      },
      acceptanceCriteria: {
        en: [
          "Each of the 4 items shows its 'ستكون متوفرة قريباً' alert and nothing else.",
          "Every other office menu item opens a real screen.",
        ],
        ar: [
          "كل عنصر من الأربعة يعرض تنبيه 'ستكون متوفرة قريباً' ولا شيء غيره.",
          "كل عناصر قائمة المكتب الأخرى تفتح شاشة حقيقية.",
        ],
      },
      testScenarios: {
        en: [
          "With the flag on, tap each menu item on the office More tab.",
        ],
        ar: [
          "مع تفعيل المفتاح اضغط كل عنصر في قائمة المزيد للمكتب.",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "mobile-office-properties-empty",
      title: {
        en: "Office Properties tab is permanently empty regardless of filter (known gap)",
        ar: "تبويب عقارات المكتب العقاري فارغ بشكل دائم بغض النظر عن الفلتر المختار (نقص معروف)",
      },
      priority: "P1",
      endUserStory: {
        en: "As an office user, I want to see and manage my listed properties, filtered by their publish status, so that I can track what's live, in draft, or archived.",
        ar: "بصفتي مستخدم مكتب عقاري، أريد رؤية وإدارة عقاراتي المُدرجة، مفلترةً حسب حالة النشر، حتى أتمكن من تتبع ما هو منشور، وما هو في مسودة، وما هو مؤرشف.",
      },
      story: {
        en: "Verify that office-properties.tsx renders its all/published/draft/archived filter pills but the list stays empty no matter which is selected. Track this known frontend/backend wiring gap explicitly and re-verify it once real property data is wired in.",
        ar: "تحقق من أن office-properties.tsx يعرض أزرار فلترة الكل/المنشور/المسودة/المؤرشف، لكن القائمة تبقى فارغة أياً كان الفلتر المختار. وثّق هذه الفجوة المعروفة في الربط بين الواجهة والخلفية صراحةً وأعد مراجعتها بمجرد ربط بيانات عقارات حقيقية.",
      },
      acceptanceCriteria: {
        en: [
          "All 4 filter pills (all/published/draft/archived) render and are tappable.",
          "The list beneath stays empty for every filter — expected today.",
          "The screen settles into a clear empty state rather than an infinite spinner or crash.",
        ],
        ar: [
          "أزرار الفلترة الأربعة (الكل/منشور/مسودة/مؤرشف) تُعرض جميعها وقابلة للضغط.",
          "القائمة أسفلها تبقى فارغة مع كل فلتر — وهذا متوقع حالياً.",
          "الشاشة تستقر على حالة فارغة واضحة، لا مؤشر تحميل لا ينتهي ولا تعطّل.",
        ],
      },
      testScenarios: {
        en: [
          "Tap through all 4 filter pills and confirm each renders the same empty state.",
          "Navigate to office-properties both from the Office Home stats cards and from wherever else it's reachable, and confirm behavior is identical from both entry points.",
          "Re-run this check once backend wiring lands and flip the acceptance criteria to expect real data.",
        ],
        ar: [
          "اضغط عبر أزرار الفلترة الأربعة جميعها وتأكد أن كل واحد يعرض نفس الحالة الفارغة.",
          "انتقل إلى office-properties من كل من بطاقات إحصاءات الصفحة الرئيسية للمكتب العقاري ومن أي مكان آخر يمكن الوصول منه، وتأكد أن السلوك متطابق من كلتا نقطتَي الدخول.",
          "أعد هذا الفحص بمجرد ربط الواجهة الخلفية، وعدّل معايير القبول لتتوقع بيانات حقيقية.",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "mobile-office-add-tab-empty",
      title: {
        en: "Office '+' tab triggers OfficeAddActionSheet and routes to Add Listing screen (Figma 4494:141442 & 4494:141944)",
        ar: "تبويب '+' للمكتب يفتح نافذة الإجراءات OfficeAddActionSheet وينقل لشاشة إضافة إعلان (فيجما 4494:141442 و 4494:141944)",
      },
      priority: "P1",
      endUserStory: {
        en: "As an office user, I want a dedicated bottom sheet with office actions ('اضافة اعلان' and 'اضافة خدمة') and a comprehensive add listing screen matching Figma design, so that I can list my properties with full commercial specs and photos.",
        ar: "بصفتي مستخدم مكتب عقاري، أريد نافذة سفلية مخصصة لإجراءات المكتب ('اضافة اعلان' و 'اضافة خدمة') وشاشة متكاملة لإضافة الإعلان مطابقة لتصميم فيجما، حتى أتمكن من إدراج عقاراتي بالمواصفات الكاملة والصور.",
      },
      story: {
        en: "Implements Figma nodes 4494:141442 and 4494:141944: In OfficeLayout, tapping the center '+' button triggers OfficeAddActionSheet ('إضافة جديد'). Tapping 'اضافة اعلان' routes to /(office)/add which provides the full property creation form: listing type selector (sell/rent/swap), property information (governorate, area, map location, category, space, property age, PACI number, room/bath steppers, amenities), price details (switch toggle, phone number, description, remaining quota card), image dropzone, and sticky preview CTA button ('معاينة الاعلان').",
        ar: "تطبيق تصاميم فيجما 4494:141442 و 4494:141944: في تخطيط المكتب OfficeLayout، الضغط على زر '+' الأوسط يفتح نافذة OfficeAddActionSheet ('إضافة جديد'). الضغط على 'اضافة اعلان' ينقل إلى /(office)/add التي توفر نموذجاً متكاملاً لإضافة العقار: محدد نوع الإعلان (بيع/إيجار/بدل)، معلومات العقار (المحافظة، المنطقة، الموقع على الخريطة، فئة العقار، المساحة، عمر العقار، الرقم الآلي للعقار، عدّادات الغرف والحمامات، المزايا)، السعر والتفاصيل (مفتاح السعر، رقم الهاتف، تفاصيل الإعلان، بطاقة الحصة المتبقية)، منطقة رفع الصور، وزر المعاينة الثابت في الأسفل ('معاينة الاعلان').",
      },
      acceptanceCriteria: {
        en: [
          "Tapping '+' in OfficeLayout presents OfficeAddActionSheet matching Figma 4494:141442 with title 'إضافة جديد'.",
          "OfficeAddActionSheet provides 'اضافة اعلان' (navigates to /(office)/add) and 'اضافة خدمة'.",
          "/(office)/add implements Figma 4494:141944 with top bar, listing type selector, property details, price switch, description, image dropzone, and sticky 'معاينة الاعلان' CTA.",
          "Unit tests in office-action-sheet.spec.tsx and office-add.spec.tsx verify component mounting and user interactions.",
        ],
        ar: [
          "الضغط على '+' في OfficeLayout يفتح نافذة OfficeAddActionSheet مطابقة لتصميم فيجما 4494:141442 بعنوان 'إضافة جديد'.",
          "نافذة OfficeAddActionSheet تحتوي خياري 'اضافة اعلان' (ينقل إلى /(office)/add) و 'اضافة خدمة'.",
          "مسار /(office)/add يطبق تصميم فيجما 4494:141944 مع الشريط العلوي، محدد نوع الإعلان، تفاصيل العقار، مفتاح السعر، الوصف، رفع الصور، وزر المعاينة الثابت 'معاينة الاعلان'.",
          "اختبارات الوحدة في office-action-sheet.spec.tsx و office-add.spec.tsx تؤكد صحة العرض وتفاعل المستخدم.",
        ],
      },
      testScenarios: {
        en: [
          "Run office-action-sheet.spec.tsx and verify sheet header and actions render and trigger callbacks.",
          "Run office-add.spec.tsx and verify form fields, steppers, and submit alerts function as expected.",
        ],
        ar: [
          "تشغيل office-action-sheet.spec.tsx والتأكد من عرض الترويسة والأزرار واستدعاء الإجراءات بشكل صحيح.",
          "تشغيل office-add.spec.tsx والتأكد من عمل حقول النموذج والعدّادات وتنبيهات الإرسال كما هو متوقع.",
        ],
      },
      updatedIn: "feat/offices",
    },
    {
      id: "mobile-office-add-listing-10-screens-figma",
      title: {
        en: "Office Add Listing complete flow across 10 Figma screens (Sell, Rent, Exchange, Frontage, Plan Quota, Preview, and Success)",
        ar: "مسار إضافة إعلان المكتب العقاري المتكامل عبر 10 شاشات فيجما (بيع، إيجار، بدل، واجهة العقار، حصص الباقة، المعاينة، والنجاح)",
      },
      priority: "P1",
      endUserStory: {
        en: "As an office user, I want dynamic property creation forms for Sell, Rent, and Exchange (Land vs House), frontage orientation selection, package quota badges, a full listing preview, and a verified success confirmation, so that I can accurately publish commercial listings.",
        ar: "بصفتي مستخدم مكتب عقاري، أريد نماذج تفاعلية مرنة لإضافة عقارات البيع والإيجار والبدل (أرض مقابل بيت)، واختيار واجهة العقار، وشارات حصص الباقات، ومعاينة كاملة للإعلان، وتأكيداً موثقاً للنجاح، حتى أتمكن من نشر إعلاناتي التجارية بدقة واحترافية.",
      },
      story: {
        en: "Implements the 10 Figma designs: 4494:141833 (Sell with quota badges '2 فضي' and '20 عادي' and income toggle 'مدخول العقار'), 4494:142107 (Sell with active price field in KWD and '5 عادي' quota), 4494:142357 ('ما يميز عقارك' trigger box), 4494:141814 (Frontage orientation dropdown with 6 options: بطن وظهر، زاوية، شارع واحد، ثلاث شوارع، ثلاث شوارع غير متصلة، شارعين زاوية غير متصلين), 4494:142222 (Form with orientation dropdown open), 4494:142372 (Rent with floors stepper, monthly rent, additional expenses, and rental conditions), 4494:142486 (Exchange Land with request/desired years, allocation state, steppers hidden), 4494:142573 (Exchange House with request/desired years, allocation state, and floors/baths/rooms steppers), 4494:142685 (Preview screen with specifications key-value summary, image gallery, save as draft, and submit buttons), and 4494:142831 (Success bottom sheet modal with green rosette checkmark and 'عرض الإعلان' / 'العودة للرئيسية' buttons).",
        ar: "تطبيق تصاميم فيجما العشرة: 4494:141833 (البيع مع شارات الحصص '2 فضي' و '20 عادي' ومفتاح 'مدخول العقار')، 4494:142107 (البيع مع حقل السعر النشط بالدينار الكويتي وحصة '5 عادي')، 4494:142357 (مربع 'ما يميز عقارك')، 4494:141814 (قائمة واجهات العقار بـ 6 خيارات: بطن وظهر، زاوية، شارع واحد، ثلاث شوارع، ثلاث شوارع غير متصلة، شارعين زاوية غير متصلين)، 4494:142222 (النموذج مع القائمة المنسدلة مفتوحة)، 4494:142372 (الإيجار مع عدّاد الأدوار، الإيجار الشهري، المصاريف الإضافية، وشروط الإيجار)، 4494:142486 (بدل أرض مع سنوات الطلب وحالة التخصيص وإخفاء عدّادات الغرف)، 4494:142573 (بدل بيت مع سنوات الطلب وحالة التخصيص وإظهار عدّادات الأدوار والحمامات والغرف)، 4494:142685 (شاشة المعاينة بملخص المواصفات ومعرض الصور وزري حفظ كمسودة وإضافة الإعلان)، و 4494:142831 (نافذة النجاح السفلية بشارة التحقق الخضراء وزري 'عرض الإعلان' و'العودة للرئيسية').",
      },
      acceptanceCriteria: {
        en: [
          "Figma 4494:141833 & 4494:142107: Sell form includes property income toggle ('مدخول العقار') and OfficePlanQuotaSelector driven by the office persona's REAL wallet (GET /plans/wallet): 'لديك N عادي' and 'لديك M فضي' reflect the actual normal/silver slot balances — the Figma values ('2 فضي', '20 عادي', '5 عادي') are sample data, never literals.",
          "With no ad credits left in the wallet, publishing is blocked and the hint 'لا توجد إعلانات متبقية في باقتك...' shows.",
          "Figma 4494:142357 & 4494:141814: OrientationDropdown provides trigger 'ما يميز عقارك' and options menu with 6 orientation choices.",
          "Figma 4494:142372: Rent tab displays 'الايجار الشهري', additional expenses textarea, and rental conditions textarea.",
          "Categories and fields match the individual flow (see mobile-add-ad-category-fields): بيع/إيجار offer بيت، شقة، عمارة، أرض، تجاري، استثماري، شاليه، مزرعة and بدل offers أرض and بيت, each with its own fields from the requirements document. The ad is saved with the picked category. A sale or rent ad must have a price: the price switch is hidden and معاينة الاعلان stays off until it is filled.",
          "Figma 4494:142486 & 4494:142573: Exchange tab shows request year ('سنة الطلب') and desired year ('السنة المطلوبة') and allocation status; hides steppers for Land and displays baths/rooms for House.",
          "Figma 4494:142685: Office preview screen renders structured details card, image gallery, 'حفظ كمسودة' (Save as draft), and 'إضافة الاعلان' (Submit).",
          "Figma 4494:142831: SuccessModal displays rosette checkmark with 'عرض الإعلان' and 'العودة للرئيسية'.",
          "Unit tests verify all 10 states across office-add.spec.tsx, office-preview.spec.tsx, OrientationDropdown.spec.tsx, and OfficePlanQuotaSelector.spec.tsx.",
        ],
        ar: [
          "فيجما 4494:141833 و 4494:142107: نموذج البيع يشمل مفتاح مدخول العقار ومحدد حصص الباقة المربوط بمحفظة المكتب الحقيقية (GET /plans/wallet): 'لديك N عادي' و 'لديك M فضي' تعكسان أرصدة الحصص الفعلية — قيم فيجما ('2 فضي'، '20 عادي'، '5 عادي') بيانات نموذجية وليست أرقاماً ثابتة.",
          "عند عدم وجود رصيد إعلانات، يُمنع النشر ويظهر تنبيه 'لا توجد إعلانات متبقية في باقتك...'.",
          "فيجما 4494:142357 و 4494:141814: مكوّن OrientationDropdown يوفر زر 'ما يميز عقارك' وقائمة منسدلة بـ 6 خيارات لواجهة العقار.",
          "فيجما 4494:142372: تبويب الإيجار يعرض 'الايجار الشهري'، حقل المصاريف الإضافية، وحقل شروط الإيجار.",
          "الفئات والحقول مطابقة لمسار الأفراد (انظر mobile-add-ad-category-fields): البيع/الإيجار يعرضان بيت، شقة، عمارة، أرض، تجاري، استثماري، شاليه، مزرعة والبدل يعرض أرض وبيت، ولكل فئة حقولها من وثيقة المتطلبات. ويُحفظ الإعلان بالفئة المختارة. وإعلان البيع أو الإيجار يتطلب سعراً: مفتاح السعر مخفي ومعاينة الاعلان معطلة حتى يُملأ.",
          "فيجما 4494:142486 و 4494:142573: تبويب البدل يعرض سنة الطلب والسنة المطلوبة وحالة التخصيص، ويخفي العدّادات للأرض ويعرض الحمامات والغرف للبيت.",
          "فيجما 4494:142685: شاشة معاينة المكتب تعرض بطاقة تفاصيل المواصفات ومعرض الصور وزري 'حفظ كمسودة' و 'إضافة الاعلان'.",
          "فيجما 4494:142831: نافذة SuccessModal تعرض شارة النجاح الخضراء وزري 'عرض الإعلان' و 'العودة للرئيسية'.",
          "اختبارات الوحدة تؤكد صحة الشاشات العشر عبر office-add.spec.tsx و office-preview.spec.tsx و OrientationDropdown.spec.tsx و OfficePlanQuotaSelector.spec.tsx.",
        ],
      },
      testScenarios: {
        en: [
          "Run office-add.spec.tsx and confirm all 10 states pass (Sell, Rent, Exchange Land/House, Income toggle, Orientation dropdown, Quota selector).",
          "Run office-preview.spec.tsx and confirm details card, actions, and success modal wiring pass.",
          "Run OrientationDropdown.spec.tsx and OfficePlanQuotaSelector.spec.tsx to ensure isolated component correctness.",
          "With a wallet of 5 normal + 4 silver slots, the selector shows '5 عادي', '4 فضي' and '9 إعلانات متبقية في باقتك'; with 0 credits the publish button is disabled and the no-credits hint shows.",
        ],
        ar: [
          "تشغيل office-add.spec.tsx والتأكد من نجاح اختبارات الحالات العشر (بيع، إيجار، بدل أرض/بيت، مفتاح المدخول، قائمة الواجهة، محدد الحصة).",
          "تشغيل office-preview.spec.tsx والتأكد من صحة بطاقة التفاصيل والإجراءات ونافذة النجاح.",
          "تشغيل OrientationDropdown.spec.tsx و OfficePlanQuotaSelector.spec.tsx لضمان صحة المكونات المستقلة.",
          "بمحفظة 5 عادي + 4 فضي يعرض المحدد '5 عادي' و '4 فضي' و '9 إعلانات متبقية في باقتك'؛ وبرصيد صفر يُعطل زر النشر ويظهر تنبيه عدم وجود رصيد.",
        ],
      },
      updatedIn: "feat/add-ad-category-fields",
    },
    {
      id: "mobile-office-more-figma",
      title: {
        en: "Office More screen fully implemented matching Figma 4494:136610",
        ar: "تطبيق شاشة 'المزيد' للمكتب العقاري بالكامل وفق تصميم فيجما 4494:136610",
      },
      priority: "P1",
      endUserStory: {
        en: "As an office user, I want a dedicated More menu with my office profile card, licence number, bio, and business management links matching Figma design, so that I can manage my office operations, account, and settings seamlessly.",
        ar: "بصفتي مستخدم مكتب عقاري، أريد قائمة 'المزيد' مخصصة مع بطاقة ملف مكتبي ورقم الترخيص والنبذة وروابط إدارة الأعمال وفق تصميم فيجما، حتى أتمكن من إدارة عمليات مكتبي وحسابي وإعداداتي بسلاسة.",
      },
      story: {
        en: "Implements Figma node 4494:136610: OfficeProfileCard with navy stripe, overlapping logo, verified badge, office licence number ('الرخصة: 2454685'), bio, locations with pin icon, and full-width 'تعديل' button; and 5 organized menu sections: Business Management ('ادارة الأعمال' with listings and services), My Activity ('نشاطي' with chats badge '3' and favorites), Reviews ('التقييمات'), Account & Subscription ('الحساب والاشتراك' with plans, balance, invoices), and Settings ('الإعدادات' with account settings and logout).",
        ar: "تطبيق تصميم فيجما 4494:136610: بطاقة OfficeProfileCard بالشريط الكحلي، الشعار المتداخل، شارة التحقق، رقم ترخيص المكتب ('الرخصة: 2454685')، النبذة التعريفية، المواقع مع أيقونة الموقع، وزر 'تعديل' بعرض كامل؛ و 5 أقسام منظمة للقائمة: إدارة الأعمال ('الاعلانات' و 'الخدمات')، نشاطي ('المحادثات' مع شارة '3' و 'المفضلة')، التقييمات ('التقييمات والمراجعات')، الحساب والاشتراك ('الباقات'، 'رصيد الحساب'، 'الفواتير')، والإعدادات ('اعدادات الحساب' و 'تسجيل الخروج').",
      },
      acceptanceCriteria: {
        en: [
          "Office profile card renders display name, verified badge, persona pill, licence number line, bio, locations, and single 'تعديل' button.",
          "Menu sections render exact Figma hierarchy: Business Management, My Activity (with unread badge), Reviews, Account & Subscription, and Settings.",
          "Tapping 'تعديل' routes to /office-edit-profile.",
          "Unit tests in office-more.spec.tsx verify all items, badges, and navigation actions.",
        ],
        ar: [
          "بطاقة ملف المكتب تعرض اسم العرض، شارة التحقق، محدد الصفة، سطر رقم الترخيص، النبذة، المواقع، وزر 'تعديل' الموحد.",
          "أقسام القائمة تطابق تسلسل فيجما بدقة: إدارة الأعمال، نشاطي (مع شارة غير المقروء)، التقييمات، الحساب والاشتراك، والإعدادات.",
          "الضغط على 'تعديل' ينقل إلى /office-edit-profile.",
          "اختبارات الوحدة في office-more.spec.tsx تؤكد صحة جميع العناصر والشارات وإجراءات التنقل.",
        ],
      },
      testScenarios: {
        en: [
          "Run office-more.spec.tsx and confirm all sections and navigation triggers pass.",
        ],
        ar: [
          "تشغيل office-more.spec.tsx والتأكد من نجاح اختبارات جميع الأقسام وروابط التنقل.",
        ],
      },
      updatedIn: "feat/offices",
    },
    {
      id: "mobile-office-edit-profile-figma",
      title: {
        en: "Office Edit Profile screen fully implemented matching Figma 4494:136911 & 4494:138999",
        ar: "تطبيق شاشة تعديل الملف الشخصي للمكتب العقاري بالكامل وفق تصميم فيجما 4494:136911 و 4494:138999",
      },
      priority: "P1",
      endUserStory: {
        en: "As an office user, I want a dedicated edit profile screen with sections for office info and commercial licence upload, so that I can keep my office details accurate and verify my account.",
        ar: "بصفتي مستخدم مكتب عقاري، أريد شاشة تعديل ملف شخصي مخصصة مع أقسام لمعلومات المكتب ورفع رخصة العمل التجارية، حتى أتمكن من تحديث بيانات مكتبي بدقة وتوثيق حسابي.",
      },
      story: {
        en: "Implements Figma nodes 4494:136911 and 4494:138999: Header with back button and screen title ('تعديل الملف الشخصي'); logo upload with camera button; Section 1 'عن المكتب' (office name, email, phone with +965, whatsapp with +965, headquarters location with pin, about/bio textarea, working hours with calendar icon); Section 2 'رخصة المكتب' (activity selector, licence number, expiry date with date picker, licence document upload dropzone with 'صورة الرخصة تؤهلك لتوثيق حسابك'); and sticky bottom 'حفظ التغييرات' action button.",
        ar: "تطبيق تصاميم فيجما 4494:136911 و 4494:138999: الترويسة مع زر الرجوع وعنوان الشاشة ('تعديل الملف الشخصي')؛ رفع الشعار مع زر الكاميرا؛ القسم الأول 'عن المكتب' (اسم المكتب، البريد، الهاتف مع +965، الواتساب مع +965، المقر الرئيسي مع أيقونة الموقع، نبذة عن الشركة، ومواعيد العمل)؛ القسم الثاني 'رخصة المكتب' (محدد النشاط، رقم الرخصة، تاريخ الانتهاء مع محدد التاريخ، منطقة رفع صورة الرخصة مع عبارة 'صورة الرخصة تؤهلك لتوثيق حسابك')؛ وزر 'حفظ التغييرات' الثابت في الأسفل.",
      },
      acceptanceCriteria: {
        en: [
          "Header renders title 'تعديل الملف الشخصي' and back navigation.",
          "Section 1 'عن المكتب' renders inputs for name, email, phone (+965), whatsapp (+965), headquarters, bio, and working hours.",
          "Section 2 'رخصة المكتب' renders activity selector, licence number, expiry date picker, and document dropzone.",
          "Bottom CTA 'حفظ التغييرات' is disabled when pristine and active (#15304D) when form is dirty.",
          "Submitting form triggers apiClient.patch and refreshes profile.",
          "Unit tests in OfficeEditProfile.spec.tsx and office-edit-profile.spec.tsx pass.",
        ],
        ar: [
          "الترويسة تعرض عنوان 'تعديل الملف الشخصي' وزر الرجوع.",
          "القسم الأول 'عن المكتب' يعرض حقول الاسم، البريد، الهاتف (+965)، الواتساب (+965)، المقر الرئيسي، النبذة، ومواعيد العمل.",
          "القسم الثاني 'رخصة المكتب' يعرض اختيار النشاط، رقم الرخصة، تاريخ الانتهاء، ومنطقة رفع المستند.",
          "زر 'حفظ التغييرات' معطل عندما لا توجد تغييرات ونشط (#15304D) عند تعديل أي حقل.",
          "إرسال النموذج يستدعي apiClient.patch ويحدّث الملف الشخصي.",
          "نجاح اختبارات الوحدة في OfficeEditProfile.spec.tsx و office-edit-profile.spec.tsx.",
        ],
      },
      testScenarios: {
        en: [
          "Run OfficeEditProfile.spec.tsx and confirm all fields, dirty state detection, and submit handlers pass.",
          "Run office-edit-profile.spec.tsx and confirm screen wrapper renders without errors.",
        ],
        ar: [
          "تشغيل OfficeEditProfile.spec.tsx والتأكد من نجاح اختبارات جميع الحقول واكتشاف التعديلات ومعالجة الإرسال.",
          "تشغيل office-edit-profile.spec.tsx والتأكد من تحميل مغلّف الشاشة دون أخطاء.",
        ],
      },
      updatedIn: "feat/offices",
    },
    {
      id: "mobile-office-market-screen",
      title: {
        en: "Office: «عقارات السوق», the market by بيع / ايجار / بدل",
        ar: "المكتب: «عقارات السوق» حسب بيع / ايجار / بدل",
      },
      priority: "P1",
      story: {
        en: "On the office home, «عرض الكل» next to «عقارات السوق» opens the market screen inside the office's tabs, with the bottom tab bar shown (Figma 4494:147645 بيع, 4494:147837 ايجار, 4494:147888 بدل). Tabs بيع / ايجار / بدل each list other advertisers' ads (never the office's own), page by page, in the default order or the one picked in «الترتيب حسب». «المحافظة» then «المنطقة» narrow the list, and «تصفية البحث» opens the full filter (category, price, years for بدل). The list/photos toggle switches between the market card and the photo card. Each market card shows the price (or «السعر غير معلن») and «مميز» if featured, then the category, place and size; a sale with income adds «مدخول العقار», and an exchange adds «طلب <سنة> مع <سنة>». Its buttons are «عرض تفاصيل» (the ad), «اقتراح لعميل», share, and the heart (favorites). «اقتراح لعميل» opens «اقترح العقار لعميل» (Figma 4494:150036): the office's clients from its chats, one row each, searchable by «ابحث عن فرد، أومكتب عقاري»; ticking one or more and pressing «اقتراح العقار» sends the ad as a property card into each of those chats («تم اقتراح العقار»), «إلغاء» closes it.",
        ar: "في الصفحة الرئيسية للمكتب، يفتح «عرض الكل» بجانب «عقارات السوق» شاشة السوق داخل تبويبات المكتب مع شريط التنقل السفلي. تعرض تبويبات بيع / ايجار / بدل إعلانات المعلنين الآخرين (دون إعلانات المكتب نفسه) صفحة بعد صفحة، بالترتيب الافتراضي أو المختار في «الترتيب حسب». ويُضيّق «المحافظة» ثم «المنطقة» القائمة، ويفتح «تصفية البحث» التصفية الكاملة (الفئة والسعر والسنوات للبدل). ويبدّل زر العرض بين بطاقة السوق وبطاقة الصور. وتعرض كل بطاقة السعر (أو «السعر غير معلن») و«مميز» للمميز، ثم الفئة والموقع والمساحة، ويضيف البيع ذو الدخل «مدخول العقار»، والبدل «طلب <سنة> مع <سنة>». وأزرارها «عرض تفاصيل» (الإعلان) و«اقتراح لعميل» والمشاركة والقلب (المفضلة). ويفتح «اقتراح لعميل» نافذة «اقترح العقار لعميل»: عملاء المكتب من محادثاته، صف لكل شخص، مع البحث «ابحث عن فرد، أومكتب عقاري»؛ وتحديد عميل أو أكثر ثم «اقتراح العقار» يرسل الإعلان كبطاقة عقار في محادثة كل منهم («تم اقتراح العقار»)، و«إلغاء» يغلقها.",
      },
      acceptanceCriteria: {
        en: ["The bottom tab bar shows on the market screen with الرئيسية lit; tapping الرئيسية returns to the office home.", "«عرض الكل» on the home's «عقارات السوق» opens the screen on بيع.", "Each tab lists its deal type only, without the office's own ads.", "Picking المحافظة then المنطقة narrows the list; المنطقة is off until a governorate is picked.", "The photos toggle shows photo cards; the list toggle the market cards.", "«عرض تفاصيل» opens the ad; the heart saves it.", "«اقتراح لعميل» › tick two clients › «اقتراح العقار»: the ad appears as a property card in both chats; «اقتراح العقار» is off until a client is ticked."],
        ar: ["يظهر شريط التنقل السفلي في شاشة السوق و«الرئيسية» مضاءة، والضغط عليها يعود إلى رئيسية المكتب.", "«عرض الكل» في «عقارات السوق» بالرئيسية يفتح الشاشة على بيع.", "كل تبويب يعرض نوعه فقط، دون إعلانات المكتب.", "اختيار المحافظة ثم المنطقة يُضيّق القائمة، والمنطقة معطلة حتى اختيار محافظة.", "زر الصور يعرض بطاقات الصور، وزر القائمة بطاقات السوق.", "«عرض تفاصيل» يفتح الإعلان، والقلب يحفظه.", "«اقتراح لعميل» › تحديد عميلين › «اقتراح العقار»: يظهر الإعلان كبطاقة عقار في المحادثتين، و«اقتراح العقار» معطل حتى تحديد عميل."],
      },
      testScenarios: {
        en: ["As an office, open home › عقارات السوق › عرض الكل; switch بيع / ايجار / بدل.", "Pick a governorate and an area; open تصفية البحث and set a price.", "Tap «عرض تفاصيل», «اقتراح لعميل», share and the heart on a card."],
        ar: ["كمكتب افتح الرئيسية › عقارات السوق › عرض الكل وبدّل بين بيع / ايجار / بدل.", "اختر محافظة ومنطقة، وافتح تصفية البحث وحدد سعراً.", "اضغط «عرض تفاصيل» و«اقتراح لعميل» والمشاركة والقلب في بطاقة."],
      },
      updatedIn: "fix/office-market-tabbar-switch",
    },
    {
      id: "mobile-office-home-market-card-no-chats",
      title: {
        en: "Office home: the market cards' price and «تفاصيل» read cleanly; no «أحدث المحادثات»",
        ar: "الرئيسية للمكتب: سعر بطاقات السوق و«تفاصيل» يظهران كاملين؛ دون «أحدث المحادثات»",
      },
      priority: "P2",
      story: {
        en: "On the office home's «عقارات السوق» cards (and the market screen's), «د.ك» sits on the same line as the price, and a sale's «مدخول العقار» likewise; before, «د.ك» dropped below the number. «تفاصيل» at the bottom of the home card shows whole (it was cut at the bottom). On the market screen's cards, the price is no longer cut at the top, and «عرض تفاصيل» / «اقتراح لعميل» (and the category, place and size) show whole. The office home no longer shows «أحدث المحادثات»: chats are in the المحادثات tab.",
        ar: "في بطاقات «عقارات السوق» بالصفحة الرئيسية للمكتب (وشاشة السوق)، تظهر «د.ك» على سطر السعر نفسه، وكذلك «مدخول العقار» للبيع، وكانت «د.ك» تنزل تحت الرقم. وتظهر «تفاصيل» أسفل البطاقة كاملة (كانت مقصوصة من الأسفل). وفي بطاقات شاشة السوق لم يعد السعر مقصوصاً من الأعلى، وتظهر «عرض تفاصيل» و«اقتراح لعميل» (والفئة والموقع والمساحة) كاملة. ولم تعد الرئيسية للمكتب تعرض «أحدث المحادثات»، فالمحادثات في تبويب المحادثات.",
      },
      acceptanceCriteria: {
        en: ["«950 د.ك» reads on one line, «د.ك» level with the number.", "«تفاصيل» is not cut.", "There is no «أحدث المحادثات» section on the office home."],
        ar: ["«950 د.ك» على سطر واحد، و«د.ك» بمستوى الرقم.", "«تفاصيل» غير مقصوصة.", "لا يوجد قسم «أحدث المحادثات» في الرئيسية للمكتب."],
      },
      testScenarios: {
        en: ["As an office, open home and look at the «عقارات السوق» cards and the bottom of the page."],
        ar: ["كمكتب افتح الرئيسية وانظر إلى بطاقات «عقارات السوق» وأسفل الصفحة."],
      },
      updatedIn: "fix/office-market-card-text",
    },
    {
      id: "mobile-office-profile-card-rtl",
      title: {
        en: "Office «المزيد»: the profile card's licence and description start on the right",
        ar: "«المزيد» للمكتب: الرخصة والنبذة في بطاقة الملف تبدآن من اليمين",
      },
      priority: "P2",
      story: {
        en: "In the office's المزيد, the profile card's «الرخصة: …» line and the office's description start on the right and wrap from the right, under the name, like the location line. Before this fix they sat on the left.",
        ar: "في «المزيد» للمكتب، يبدأ سطر «الرخصة: …» ونبذة المكتب في بطاقة الملف من اليمين ويلتفّان من اليمين تحت الاسم، مثل سطر الموقع. وكانا قبل هذا الإصلاح على اليسار.",
      },
      acceptanceCriteria: {
        en: ["«الرخصة: …» starts at the card's right edge.", "A description of two lines starts both lines on the right."],
        ar: ["«الرخصة: …» يبدأ من الحافة اليمنى للبطاقة.", "النبذة ذات السطرين يبدأ سطراها من اليمين."],
      },
      testScenarios: {
        en: ["As an office with a description, open المزيد and look at the profile card."],
        ar: ["كمكتب له نبذة افتح المزيد وانظر إلى بطاقة الملف."],
      },
      updatedIn: "fix/office-profile-card-rtl",
    },
    {
      id: "mobile-office-add-ad-rtl-full-screen",
      title: {
        en: "Office: «إضافة جديد» and «إضافة إعلان» read right to left; the form opens full screen",
        ar: "المكتب: «إضافة جديد» و«إضافة إعلان» من اليمين إلى اليسار، والنموذج يفتح بملء الشاشة",
      },
      priority: "P1",
      story: {
        en: "From the office's «+», «إضافة جديد» shows its title on the right and × on the left, and each option starts on the right with its icon. «اضافة اعلان» opens «إضافة إعلان» full screen, without the bottom tab bar, as does its «معاينة الاعلان». The form reads right to left: back on the right and the map on the left, «بيع» first on the right, «المحافظة» to the right of «المنطقة», and the labels on the right. Before this fix it showed mirrored, under the tab bar.",
        ar: "من «+» للمكتب، تعرض «إضافة جديد» عنوانها على اليمين و× على اليسار، ويبدأ كل خيار من اليمين بأيقونته. ويفتح «اضافة اعلان» شاشة «إضافة إعلان» بملء الشاشة دون شريط التنقل السفلي، وكذلك «معاينة الاعلان». ويُقرأ النموذج من اليمين إلى اليسار: الرجوع على اليمين والخريطة على اليسار، و«بيع» أولاً على اليمين، و«المحافظة» يمين «المنطقة»، والعناوين على اليمين. وكان قبل هذا الإصلاح معكوساً وتحت شريط التنقل.",
      },
      acceptanceCriteria: {
        en: ["«إضافة جديد»: the title on the right, × on the left, options starting on the right.", "«إضافة إعلان» and «معاينة الاعلان» show no bottom tab bar.", "«بيع» is the right-most type; «المحافظة» is right of «المنطقة»; labels sit on the right.", "The pickers (المحافظة, فئة العقار…) list their options on the right."],
        ar: ["«إضافة جديد»: العنوان على اليمين و× على اليسار، والخيارات تبدأ من اليمين.", "لا يظهر شريط التنقل السفلي في «إضافة إعلان» و«معاينة الاعلان».", "«بيع» أقصى اليمين، و«المحافظة» يمين «المنطقة»، والعناوين على اليمين.", "القوائم (المحافظة، فئة العقار…) تعرض خياراتها على اليمين."],
      },
      testScenarios: {
        en: ["As an office, tap «+» › «اضافة اعلان»; fill the form and open «معاينة».", "Open it also from عقارات المكتب › + and from the home's «ابدأ بإضافة أول إعلان لك»."],
        ar: ["كمكتب اضغط «+» › «اضافة اعلان» واملأ النموذج وافتح «معاينة».", "افتحه أيضاً من عقارات المكتب › + ومن «ابدأ بإضافة أول إعلان لك» في الرئيسية."],
      },
      updatedIn: "fix/office-ui-batch",
    },
    {
      id: "mobile-office-add-service",
      title: {
        en: "Office: «اضافة خدمة» publishes a service to its profile (Figma 11120:180106)",
        ar: "المكتب: «اضافة خدمة» تنشر خدمة في ملفه (فيجما 11120:180106)",
      },
      priority: "P1",
      story: {
        en: "Opened from «ادارة الخدمات» and from + › اضافة خدمة. «نوع الخدمة» (البحث عن عقار للايجار / للبيع / للبدل) and «وصف الخدمة» (up to 200 letters) are required; «اسم الخدمة» isn't: without it the service goes by its type. «اضافة ونشر الخدمة» is grey until it can be sent. Then «تم نشر خدمتك بنجاح!»: «إضافة خدمة أخرى» leaves an empty form, «العودة للرئيسية» opens the office's home. This design replaces the earlier one (10562:81296), with its types للشراء / طلبات للبدل and its «عرض الخدمة» button; services added with those types keep them.",
        ar: "تُفتح من «ادارة الخدمات» ومن + › اضافة خدمة. «نوع الخدمة» (البحث عن عقار للايجار / للبيع / للبدل) و«وصف الخدمة» (حتى 200 حرف) مطلوبان؛ و«اسم الخدمة» اختياري: بدونه تحمل الخدمة اسم نوعها. زر «اضافة ونشر الخدمة» رمادي حتى يمكن الإرسال. ثم «تم نشر خدمتك بنجاح!»: «إضافة خدمة أخرى» تترك نموذجاً فارغاً، و«العودة للرئيسية» تفتح رئيسية المكتب. يحل هذا التصميم محل السابق (10562:81296) بأنواعه للشراء / طلبات للبدل وزر «عرض الخدمة»؛ والخدمات المضافة بتلك الأنواع تبقى عليها.",
      },
      acceptanceCriteria: {
        en: [
          "The type list shows exactly the three types above.",
          "The button works only with a type and a description.",
          "After publishing, the service is in «ادارة الخدمات», the office's profile and «خدمات نشطة».",
          "A name already used shows «هذه الخدمة مضافة مسبقاً», and the form keeps its text.",
        ],
        ar: [
          "قائمة النوع تعرض الأنواع الثلاثة أعلاه فقط.",
          "الزر يعمل فقط مع نوع ووصف.",
          "بعد النشر تظهر الخدمة في «ادارة الخدمات» وملف المكتب و«خدمات نشطة».",
          "الاسم المستخدم يعرض «هذه الخدمة مضافة مسبقاً» ويبقى نص النموذج.",
        ],
      },
      testScenarios: {
        en: [
          "As an approved office: add one with a name and one without; then one with a name already used.",
          "Automated: OfficeAddService.spec.",
        ],
        ar: [
          "كمكتب معتمد: أضف خدمة باسم وأخرى بلا اسم، ثم واحدة باسم مستخدم.",
          "آلياً: OfficeAddService.spec.",
        ],
      },
      updatedIn: "fix/office-manage-services",
    },
    {
      id: "mobile-office-manage-services",
      title: {
        en: "المزيد › الخدمات opens «ادارة الخدمات» for an office (Figma 11104:62126)",
        ar: "المزيد › الخدمات يفتح «ادارة الخدمات» للمكتب (فيجما 11104:62126)",
      },
      priority: "P0",
      story: {
        en: "QA bug (High): an office's المزيد › الخدمات went straight to the add form, with no way to see, edit, hide or delete its services. It now lists them as cards: an icon for the type, a switch (off hides it from clients, without deleting), the name, the description and «ادارة الخدمة». That opens the service's page, with the switch, «تعديل» (the name and description; the type is locked) and «حذف». ⋮ and «اجراءات اضافية»: hide all (or show all, once all are hidden) and delete all. Hiding all and every delete ask first. With no service: «ابدأ بإضافة خدماتك العقارية». A company's الخدمات is unchanged.",
        ar: "بلاغ QA (عالي): كان المزيد › الخدمات للمكتب يفتح نموذج الإضافة مباشرة، دون طريقة لعرض خدماته أو تعديلها أو إخفائها أو حذفها. الآن يعرضها كبطاقات: أيقونة للنوع، ومفتاح (إيقافه يخفيها عن العملاء دون حذفها)، والاسم، والوصف، و«ادارة الخدمة». وهذه تفتح صفحة الخدمة وفيها المفتاح و«تعديل» (الاسم والوصف؛ والنوع مقفل) و«حذف». و⋮ و«اجراءات اضافية»: إخفاء الجميع (أو إظهارهم إذا كانوا كلهم مخفيين) وحذف الكل. إخفاء الجميع وكل حذف يسأل أولاً. ودون خدمات: «ابدأ بإضافة خدماتك العقارية». وخدمات الشركة كما كانت.",
      },
      acceptanceCriteria: {
        en: [
          "المزيد › الخدمات opens «ادارة الخدمات»; back returns to المزيد.",
          "A hidden service isn't on the office's public profile, and «خدمة نشطة» doesn't count it; shown again, it's back.",
          "A new name or description shows on the card and the public profile; the old name is gone.",
          "«حذف» and «حذف الكل» remove services from the list and the profile, after the confirmation.",
          "Back from a service's page or the add form returns to «ادارة الخدمات».",
          "A change that can't be saved shows a message, and nothing changes.",
        ],
        ar: [
          "المزيد › الخدمات يفتح «ادارة الخدمات»؛ والرجوع يعود إلى المزيد.",
          "الخدمة المخفية لا تظهر في ملف المكتب العام ولا تُحسب في «خدمة نشطة»؛ وتعود عند إظهارها.",
          "الاسم أو الوصف الجديد يظهر في البطاقة والملف العام، ويختفي الاسم القديم.",
          "«حذف» و«حذف الكل» يزيلان الخدمات من القائمة والملف بعد التأكيد.",
          "الرجوع من صفحة الخدمة أو نموذج الإضافة يعود إلى «ادارة الخدمات».",
          "التغيير الذي يتعذر حفظه يعرض رسالة ولا يتغير شيء.",
        ],
      },
      testScenarios: {
        en: [
          "As an office: add two services; hide one; check the public profile from another account; rename the other; hide all, show all; delete one, then all.",
          "Automated: OfficeServices.spec, manage-services.navigation.spec, office-services.service.spec (API).",
        ],
        ar: [
          "كمكتب: أضف خدمتين؛ أخفِ واحدة؛ افحص الملف العام من حساب آخر؛ غيّر اسم الأخرى؛ أخفِ الجميع ثم أظهرهم؛ احذف واحدة ثم الكل.",
          "آلياً: OfficeServices.spec وmanage-services.navigation.spec وoffice-services.service.spec.",
        ],
      },
      updatedIn: "fix/office-manage-services",
    },
    {
      id: "mobile-office-profile-qa",
      title: {
        en: "Office & company profile: one «الترتيب حسب», the address opens the map at its pin, the ⋮ menu as in stories",
        ar: "ملف المكتب والشركة: «الترتيب حسب» مرة واحدة، والعنوان يفتح الخريطة على موقعه، وقائمة ⋮ كما في القصص",
      },
      priority: "P1",
      story: {
        en: "Three QA fixes on an office's profile (the company's has the same reviews and menu). Under «عن المكتب», «الترتيب حسب» showed twice: next to «التقييمات» and again above «شارك برأيك»; only the upper one, across from «التقييمات», is left and sorts the reviews (owner, 2026-12-20; at first the lower one had been kept). The office's address under its name wasn't tappable, unlike the company's; it now opens the phone's maps app. An office now saves a map pin with its address, as a company does: picking «المقر الرئيسي» on the map in edit profile keeps the point (it used to keep the address text only), and the profile's address opens the map at that point. An office that hasn't picked its address on the map since gets the address searched, until it picks it again. The ⋮ menu (مشاركة الملف الشخصي, إبلاغ, حظر / إلغاء حظر) was a centred box with full-width buttons; it now opens as the story's ⋮ menu does, in the app's colours: a small white card right under ⋮, each option with its navy icon and its words centred on it, إبلاغ and حظر in red, closed by a tap outside or back (the story's dark card didn't fit a white page, and the words sat above their icons). QA: «مشاركة الملف الشخصي» was cut to «مشاركة الملف الشخ…»; the options are now 14px and always whole — the card is as wide as its longest option and an option that still doesn't fit wraps. The profile menu is its own component (ProfileOptionsMenu), separate from the story's.",
        ar: "ثلاثة إصلاحات من الفحص في ملف المكتب (وملف الشركة فيه التقييمات والقائمة نفسها). تحت «عن المكتب» ظهر «الترتيب حسب» مرتين: بجانب «التقييمات» ومرة فوق «شارك برأيك»؛ يبقى الأعلى فقط، مقابل «التقييمات»، ويرتب التقييمات (المالك، 2026-12-20؛ وكان الأسفل هو الباقي أولاً). وعنوان المكتب تحت اسمه لم يكن قابلاً للضغط بخلاف عنوان الشركة؛ والآن يفتح تطبيق الخرائط. ويحفظ المكتب الآن موقع عنوانه على الخريطة كما تفعل الشركة: اختيار «المقر الرئيسي» على الخريطة في تعديل الملف يحفظ النقطة (كان يحفظ نص العنوان فقط)، وعنوان الملف يفتح الخريطة على تلك النقطة. والمكتب الذي لم يختر عنوانه على الخريطة بعد يُبحث عن عنوانه نصاً حتى يختاره من جديد. وقائمة ⋮ (مشاركة الملف الشخصي، إبلاغ، حظر / إلغاء حظر) كانت نافذة في الوسط بأزرار بعرض الشاشة؛ والآن تفتح كقائمة ⋮ في القصص بألوان التطبيق: بطاقة بيضاء صغيرة تحت ⋮ مباشرة، لكل خيار أيقونته الكحلية ونصه في منتصفها، والإبلاغ والحظر بالأحمر، وتُغلق بالضغط خارجها أو بالرجوع (البطاقة الداكنة لم تناسب الصفحة البيضاء، وكان النص أعلى من أيقونته). QA: ظهر «مشاركة الملف الشخصي» مقطوعاً «مشاركة الملف الشخ…»؛ صارت الخيارات بحجم 14 وكاملة دائماً — البطاقة بعرض أطول خيار، والخيار الذي لا يتسع يلتف لسطر ثانٍ. وقائمة الملف صارت مكوّناً مستقلاً عن قائمة القصة.",
      },
      acceptanceCriteria: {
        en: [
          "Office and company profile › «عن المكتب» / «عن الشركة»: «الترتيب حسب» appears once, across from «التقييمات», and sorts the reviews; there is none above «شارك برأيك».",
          "The office's address under its name is underlined and opens the maps app.",
          "Edit profile › «المقر الرئيسي» › pick a place › حفظ: the profile's address opens the map at that exact point, not at a search of the address text.",
          "Edit profile with a saved pin: the map opens at it; saving another field keeps the pin.",
          "An office with no pin yet: its address opens the maps app searching the address.",
          "⋮ opens a small white card under ⋮ (shaped as on a story, in the app's colours), not a centred box; each option has a navy icon with its words level with it; «إبلاغ عن المكتب» and «حظر المكتب» are red, «إلغاء حظر المكتب» dark; a tap outside closes it.",
          "Every option shows in full at 14px, «مشاركة الملف الشخصي» included; nothing ends in «…».",
          "Each option still works: share opens the share sheet, إبلاغ the report sheet, حظر / إلغاء حظر its confirmation; a guest is asked to sign in for إبلاغ and حظر.",
        ],
        ar: [
          "ملف المكتب والشركة › «عن المكتب» / «عن الشركة»: يظهر «الترتيب حسب» مرة واحدة مقابل «التقييمات» ويرتب التقييمات؛ ولا يظهر فوق «شارك برأيك».",
          "عنوان المكتب تحت اسمه مسطّر ويفتح تطبيق الخرائط.",
          "تعديل الملف › «المقر الرئيسي» › اختر مكاناً › حفظ: عنوان الملف يفتح الخريطة على تلك النقطة بالضبط، لا على بحث بنص العنوان.",
          "تعديل الملف مع موقع محفوظ: تفتح الخريطة عليه؛ وحفظ حقل آخر يُبقي الموقع.",
          "مكتب بلا موقع بعد: عنوانه يفتح الخرائط بالبحث عن العنوان.",
          "⋮ تفتح بطاقة بيضاء صغيرة تحت ⋮ (بشكل قائمة القصة وبألوان التطبيق) لا نافذة في الوسط؛ لكل خيار أيقونة كحلية ونصه على مستواها؛ «إبلاغ عن المكتب» و«حظر المكتب» بالأحمر، و«إلغاء حظر المكتب» بالأسود؛ والضغط خارجها يغلقها.",
          "كل خيار يظهر كاملاً بحجم 14، ومنه «مشاركة الملف الشخصي»؛ لا شيء ينتهي بـ«…».",
          "كل خيار يعمل كما كان: المشاركة تفتح نافذة المشاركة، والإبلاغ نافذة البلاغ، والحظر / إلغاء الحظر تأكيده؛ والزائر يُطلب منه تسجيل الدخول للإبلاغ والحظر.",
        ],
      },
      testScenarios: {
        en: [
          "As an individual, open an office's profile: one «الترتيب حسب»; tap the address; open ⋮ and try each option; tap outside to close.",
          "As the office: edit profile › «المقر الرئيسي» › pick a place on the map › حفظ; from another account open the profile and tap the address: the map opens on the picked point.",
          "Repeat the ⋮ and «الترتيب حسب» checks on a company's profile.",
          "Automated: OfficeHeaderCard.spec (address → map at the pin, or the address searched), OfficeEditProfile.spec (the pin is saved and kept), officeProfile.spec / companyProfile.spec (the ⋮ menu's options), ProfileOptionsMenu.spec (whole labels at 14px).",
        ],
        ar: [
          "كفرد افتح ملف مكتب: «الترتيب حسب» مرة واحدة؛ اضغط العنوان؛ افتح ⋮ وجرّب كل خيار؛ اضغط خارجها للإغلاق.",
          "كمكتب: تعديل الملف › «المقر الرئيسي» › اختر مكاناً على الخريطة › حفظ؛ ومن حساب آخر افتح الملف واضغط العنوان: تفتح الخريطة على النقطة المختارة.",
          "كرّر فحص ⋮ و«الترتيب حسب» في ملف شركة.",
          "آلياً: OfficeHeaderCard.spec (العنوان › الخريطة على الموقع، أو البحث بالعنوان)، وOfficeEditProfile.spec (يُحفظ الموقع ويبقى)، وofficeProfile.spec / companyProfile.spec (خيارات قائمة ⋮)، وProfileOptionsMenu.spec (النصوص كاملة بحجم 14).",
        ],
      },
      updatedIn: "hotfix/android-filter-tabs",
    },
    {
      id: "mobile-business-more-edit-profile-figma",
      title: {
        en: "Company & office «المزيد» and «تعديل الملف الشخصي» as the new Figma, a new phone proven before saving",
        ar: "«المزيد» و«تعديل الملف الشخصي» للشركة والمكتب كتصميم Figma الجديد، والرقم الجديد يُتحقق منه قبل الحفظ",
      },
      priority: "P1",
      story: {
        en: "One «المزيد» for companies and offices (Figma 11312:196301). The card: the cover runs under the status bar and fades to white, the round logo with its green dot, the name with the «مكتب ⌄» / «شركة ⌄» chip (opens «اختر الملف الشخصي»), «الرخصة: …», the bio and the place (each only when entered), then «تعديل» and «طلب توثيق». Below, on white cards: الحساب والاشتراك (الباقات، رصيد الحساب، الفواتير; a company also فواتير الخدمات), ادارة الأعمال (an office: الاعلانات; الخدمات; the new «طلبات الخدمات» — a company's requests tab, an office's received requests with a back arrow; a company also معرض الأعمال and قائمة العملاء; the Beta-only Business Stories rows), التقييمات, نشاطي (المحادثات، المفضلة / المحفوظات — kept though not in the frame, owner), الإعدادات, then the red «تسجيل الخروج» and the credit line. «تعديل الملف الشخصي» (Figma 11312:199251): grey page, the cover across the width with its camera on the left, the round logo with its camera, bold section titles, 20 between fields. رقم الهاتف (10629:85557): «ارسال رمز التحقق» is grey until a new 8-digit number is typed, then navy; it shows «جاري ارسال رمز التحقق...» while the code goes out and opens «تحقق من الرقم» (six boxes, «اعادة ارسال الرمز خلال 00:45», «التحقق من الرمز»). Saving before that shows «يرجى التحقق من رقم الهاتف قبل حفظ التغييرات.»; the right code shows «تم التحقق من رقم الهاتف بنجاح.» and the page can be saved. A number on file but never proven can be proven the same way. «الرخصة» (النشاط، رقم الرخصة، تاريخ انتهاء، الصورة) shows read only: its photo box and «لتعديل بيانات الرخصة قدّم طلب التوثيق» open «طلب التوثيق» (its renewal once verified), so the admin reviews every licence change (owner). «حفظ التغييرات» sits in a white pill, #9FADBE until something changed. «اختر الملف الشخصي» (10629:85456, for every persona): the active profile on a navy card with the account's email and its type's tag, «اضافة حساب جديد».",
        ar: "«المزيد» واحدة للشركة والمكتب (Figma 11312:196301). البطاقة: الغلاف تحت شريط الحالة ويتلاشى للأبيض، والشعار الدائري بنقطته الخضراء، والاسم مع شارة «مكتب ⌄» / «شركة ⌄» (تفتح «اختر الملف الشخصي»)، و«الرخصة: …» والنبذة والمكان (كل منها عند إدخاله فقط)، ثم «تعديل» و«طلب توثيق». وتحتها في بطاقات بيضاء: الحساب والاشتراك (الباقات، رصيد الحساب، الفواتير؛ وللشركة فواتير الخدمات)، ادارة الأعمال (للمكتب الاعلانات؛ الخدمات؛ و«طلبات الخدمات» الجديدة — للشركة تبويب الطلبات، وللمكتب الطلبات الواردة مع سهم رجوع؛ وللشركة معرض الأعمال وقائمة العملاء؛ وصفوف قصص الأعمال في النسخة التجريبية)، التقييمات، نشاطي (المحادثات، المفضلة / المحفوظات — باقية وإن لم تكن في التصميم، بطلب المالك)، الإعدادات، ثم «تسجيل الخروج» بالأحمر وسطر الحقوق. «تعديل الملف الشخصي» (Figma 11312:199251): صفحة رمادية، والغلاف بعرض الشاشة وكاميرته يساراً، والشعار الدائري بكاميرته، وعناوين الأقسام عريضة، و20 بين الحقول. رقم الهاتف (10629:85557): «ارسال رمز التحقق» رمادي حتى يُكتب رقم جديد من 8 أرقام ثم كحلي؛ ويظهر «جاري ارسال رمز التحقق...» أثناء الإرسال ثم يفتح «تحقق من الرقم» (ست خانات، «اعادة ارسال الرمز خلال 00:45»، «التحقق من الرمز»). الحفظ قبل ذلك يُظهر «يرجى التحقق من رقم الهاتف قبل حفظ التغييرات.»؛ والرمز الصحيح يُظهر «تم التحقق من رقم الهاتف بنجاح.» ثم يمكن الحفظ. والرقم المحفوظ غير الموثق يُتحقق منه بالطريقة نفسها. «الرخصة» (النشاط، رقم الرخصة، تاريخ انتهاء، الصورة) للعرض فقط: مربع الصورة و«لتعديل بيانات الرخصة قدّم طلب التوثيق» يفتحان «طلب التوثيق» (أو تجديده بعد التوثيق)، فتراجع الإدارة كل تغيير في الرخصة (بطلب المالك). «حفظ التغييرات» داخل إطار أبيض، بلون #9FADBE حتى يتغير شيء. «اختر الملف الشخصي» (10629:85456، لكل الهويات): الملف النشط في بطاقة كحلية مع بريد الحساب وشارة نوعه، و«اضافة حساب جديد».",
      },
      acceptanceCriteria: {
        en: [
          "Office and company «المزيد» match Figma 11312:196301: the card under the status bar, the sections on white cards in that order, the gold chevrons, the red «تسجيل الخروج».",
          "«طلبات الخدمات»: a company lands on its requests tab; an office sees its received requests and gets back with the arrow.",
          "Edit profile: typing a new number turns «ارسال رمز التحقق» navy; saving first shows the grey-bordered toast and saves nothing.",
          "«ارسال رمز التحقق» shows the spinner line, then «تحقق من الرقم»; the right code shows the green toast, then «حفظ التغييرات» saves the page.",
          "«الرخصة» can't be typed into; its photo box and link open «طلب التوثيق».",
          "«اختر الملف الشخصي» matches Figma 10629:85456 and still switches profiles.",
        ],
        ar: [
          "«المزيد» للمكتب والشركة يطابق Figma 11312:196301: البطاقة تحت شريط الحالة، والأقسام في بطاقات بيضاء بهذا الترتيب، والأسهم الذهبية، و«تسجيل الخروج» بالأحمر.",
          "«طلبات الخدمات»: الشركة تصل إلى تبويب طلباتها؛ والمكتب يرى طلباته الواردة ويعود بالسهم.",
          "تعديل الملف: كتابة رقم جديد تجعل «ارسال رمز التحقق» كحلياً؛ والحفظ أولاً يُظهر التنبيه ذا الإطار الرمادي ولا يحفظ شيئاً.",
          "«ارسال رمز التحقق» يُظهر سطر الانتظار ثم «تحقق من الرقم»؛ والرمز الصحيح يُظهر التنبيه الأخضر، ثم «حفظ التغييرات» يحفظ الصفحة.",
          "لا يمكن الكتابة في «الرخصة»؛ ومربع الصورة والرابط يفتحان «طلب التوثيق».",
          "«اختر الملف الشخصي» يطابق Figma 10629:85456 ولا يزال يبدّل الملفات.",
        ],
      },
      testScenarios: {
        en: [
          "As an office and as a company, open «المزيد» and compare with the frames; press every row.",
          "Edit profile › type a new number › حفظ التغييرات (toast) › ارسال رمز التحقق › enter the SMS code › حفظ التغييرات.",
          "Press the licence photo box: «طلب التوثيق» opens.",
          "Open the «مكتب ⌄» chip and switch to another profile.",
          "Automated: BusinessProfileCard.spec, company-more / office-more specs, company-requests.spec (back arrow), CompanyEditProfile.spec (phone proven before saving), OfficeEditProfile.spec, businessEditProfile.spec, ProfileBottomSheet.spec.",
        ],
        ar: [
          "كمكتب وكشركة افتح «المزيد» وقارنه بالتصميم؛ واضغط كل صف.",
          "تعديل الملف › اكتب رقماً جديداً › حفظ التغييرات (تنبيه) › ارسال رمز التحقق › أدخل رمز الرسالة › حفظ التغييرات.",
          "اضغط مربع صورة الرخصة: يفتح «طلب التوثيق».",
          "افتح شارة «مكتب ⌄» وانتقل إلى ملف آخر.",
          "آلياً: BusinessProfileCard.spec واختبارات company-more / office-more وcompany-requests.spec (سهم الرجوع) وCompanyEditProfile.spec (التحقق من الرقم قبل الحفظ) وOfficeEditProfile.spec وbusinessEditProfile.spec وProfileBottomSheet.spec.",
        ],
      },
      updatedIn: "feat/more-redesign-company-office",
    },
    {
      id: "mobile-office-add-service-back",
      title: {
        en: "Back from «إضافة خدمة» returns where it was opened, never to «إضافة إعلان»",
        ar: "الرجوع من «إضافة خدمة» يعود إلى حيث فُتحت، لا إلى «إضافة إعلان»",
      },
      priority: "P0",
      story: {
        en: "QA bug (High): an office (with no ads left) tapped + › إضافة خدمة, then back, and landed on «إضافة إعلان», its form open past the package check. إضافة إعلان, إضافة خدمة and معاينة share a full-screen stack inside the office's tabs, and the tabs kept that stack after the office left it: an «إضافة إعلان» opened earlier stayed under the next «إضافة خدمة». Leaving that stack for another tab now starts it afresh, so each opens alone and back (or the iOS swipe) returns to the screen it came from. Going from the form to الباقات (/plans) and back still returns to the form.",
        ar: "بلاغ QA (عالي): مكتب (بلا رصيد إعلانات) ضغط + › إضافة خدمة ثم رجوع، فوصل إلى «إضافة إعلان» ونموذجه مفتوح متجاوزاً فحص الباقة. إضافة إعلان وإضافة خدمة والمعاينة تتشارك شاشة كاملة داخل تبويبات المكتب، وكانت التبويبات تُبقيها بعد خروج المكتب منها: «إضافة إعلان» فُتحت سابقاً بقيت تحت «إضافة خدمة» التالية. الآن الخروج منها إلى تبويب آخر يبدأها من جديد، فتُفتح كل واحدة وحدها والرجوع (أو السحب في iOS) يعود إلى الشاشة السابقة. والانتقال من النموذج إلى الباقات (/plans) ثم الرجوع ما زال يعود إلى النموذج.",
      },
      acceptanceCriteria: {
        en: [
          "Office, no ads left: + › إضافة خدمة › back returns to the previous screen; «إضافة إعلان» never shows.",
          "The same after «إضافة إعلان» was opened earlier in the session (from عقاراتي, a governorate, or with ads left).",
          "The other way: after إضافة خدمة, + › إضافة إعلان › back doesn't show «إضافة خدمة».",
          "From the ad form to الباقات and back: the form is still there.",
        ],
        ar: [
          "مكتب بلا رصيد: + › إضافة خدمة › رجوع يعود إلى الشاشة السابقة؛ ولا تظهر «إضافة إعلان» أبداً.",
          "وكذلك بعد فتح «إضافة إعلان» سابقاً في نفس الجلسة (من عقاراتي أو محافظة أو مع رصيد متبقٍ).",
          "والعكس: بعد إضافة خدمة، + › إضافة إعلان › رجوع لا يُظهر «إضافة خدمة».",
          "من نموذج الإعلان إلى الباقات والرجوع: النموذج ما زال موجوداً.",
        ],
      },
      testScenarios: {
        en: [
          "As an office: open «إضافة إعلان» (or عقاراتي › اضافة اعلان), back; then + › إضافة خدمة, back, and also swipe back from the edge.",
          "With 0 ads left: + › إضافة خدمة › back.",
        ],
        ar: [
          "كمكتب: افتح «إضافة إعلان» (أو عقاراتي › اضافة اعلان) ثم رجوع؛ ثم + › إضافة خدمة ثم رجوع، وجرّب السحب من الحافة أيضاً.",
          "برصيد 0: + › إضافة خدمة › رجوع.",
        ],
      },
      updatedIn: "fix/office-add-service-back",
    },
    {
      id: "mobile-office-add-ad-package-check",
      title: {
        en: "Every office «اضافة اعلان» checks the packages first",
        ar: "كل «اضافة اعلان» للمكتب يتحقق من الباقات أولاً",
      },
      priority: "P1",
      story: {
        en: "QA: the «+» sheet checked the ad packages before the form, but عقاراتي's «اضافة اعلان» (the header's +) and a governorate's «اضافة اعلان» opened the form straight away, even with no ads left; only «نشر» caught it, after the whole form. Both now go through the same check (useOfficeStartNewAd): no ads left shows «الباقات»; one package opens the form with it; several ask «اختر الباقة» first.",
        ar: "بلاغ QA: كانت نافذة «+» تتحقق من باقات الإعلانات قبل النموذج، لكن «اضافة اعلان» في عقاراتي (زر + في الأعلى) وفي صفحة المحافظة تفتح النموذج مباشرة حتى بلا رصيد، ولا يُكتشف ذلك إلا عند «نشر» بعد ملء النموذج كله. الآن يمر الاثنان بنفس التحقق (useOfficeStartNewAd): بلا رصيد تظهر «الباقات»؛ باقة واحدة تفتح النموذج بها؛ أكثر من باقة يُطلب «اختر الباقة» أولاً.",
      },
      acceptanceCriteria: {
        en: [
          "Office with no ads left: عقاراتي › + and a governorate › «اضافة اعلان» show «الباقات», never the form.",
          "With one package: the form opens on it. With several: «اختر الباقة» first.",
          "The «+» sheet behaves as before.",
        ],
        ar: [
          "مكتب بلا رصيد: عقاراتي › + وصفحة المحافظة › «اضافة اعلان» تُظهران «الباقات» ولا تفتحان النموذج.",
          "بباقة واحدة: يفتح النموذج بها. بأكثر من باقة: «اختر الباقة» أولاً.",
          "نافذة «+» كما كانت.",
        ],
      },
      testScenarios: {
        en: [
          "With 0 ads left, tap عقاراتي › +, then open a governorate and tap «اضافة اعلان».",
          "With two kinds of package, tap either: «اختر الباقة» opens.",
        ],
        ar: [
          "برصيد 0، اضغط عقاراتي › +، ثم افتح محافظة واضغط «اضافة اعلان».",
          "بنوعين من الباقات، اضغط أيّاً منهما: تظهر «اختر الباقة».",
        ],
      },
      updatedIn: "fix/office-add-ad-package-check",
    },
    {
      id: "mobile-office-view-service-back",
      title: {
        en: "Back on an office's profile always goes somewhere",
        ar: "زر الرجوع في ملف المكتب يعمل دائماً",
      },
      priority: "P0",
      story: {
        en: "QA bug (High): with nothing behind an office's profile, back did nothing and the user had to restart the app. It now returns to the screen before it, or, with none (the profile opened from a link, say), to the active profile's home. The button that led there, «عرض الخدمة» after adding a service, is gone with the new design (see mobile-office-add-service).",
        ar: "بلاغ QA (عالي): عندما لا يكون خلف ملف المكتب شيء لم يكن زر الرجوع يفعل شيئاً واضطر المستخدم لإعادة تشغيل التطبيق. الآن يعود إلى الشاشة السابقة، أو إن لم توجد (فُتح الملف من رابط مثلاً) إلى رئيسية الملف النشط. والزر الذي كان يؤدي إلى ذلك، «عرض الخدمة» بعد إضافة خدمة، أُزيل مع التصميم الجديد (راجع mobile-office-add-service).",
      },
      acceptanceCriteria: {
        en: [
          "An office's profile opened from a list: back returns to the list.",
          "Opened from a shared link with the app closed: back opens the active profile's home.",
        ],
        ar: [
          "ملف مكتب فُتح من قائمة: الرجوع يعود إلى القائمة.",
          "فُتح من رابط والتطبيق مغلق: الرجوع يفتح رئيسية الملف النشط.",
        ],
      },
      testScenarios: {
        en: ["Open an office's profile both ways and go back. Automated: officeProfile.spec."],
        ar: ["افتح ملف مكتب بالطريقتين ثم ارجع. آلياً: officeProfile.spec."],
      },
      updatedIn: "fix/office-manage-services",
    },
    {
      id: "mobile-office-profile-no-sample-data",
      title: {
        en: "An office's empty رقم الرخصة, العنوان and نبذة show nothing made up",
        ar: "رقم الرخصة والعنوان والنبذة الفارغة للمكتب لا تُظهر بيانات وهمية",
      },
      priority: "P0",
      story: {
        en: "QA bug (High): a new office that gave no licence, address or bio saw sample values. The profile's رقم الرخصة fell back to a sample number (2454685), and «تعديل الملف الشخصي» (the office's «الملف الشخصي») used sample data as placeholders: «المنار», an email, a phone number and a full bio, in grey, which read as the office's own. The licence row now shows only a number the office gave, and the placeholders are prompts: «اسم المكتب», «البريد الإلكتروني», «رقم الهاتف», «اكتب نبذة عن المكتب...». العنوان shows «حدد المقر على الخريطة» until it's picked, and the profile hides an empty address and bio, as before.",
        ar: "بلاغ QA (عالي): مكتب جديد لم يُدخل رخصة أو عنواناً أو نبذة رأى قيماً وهمية. كان رقم الرخصة في الملف يعرض رقماً تجريبياً (2454685)، و«تعديل الملف الشخصي» (الملف الشخصي للمكتب) يستخدم بيانات تجريبية كنص توضيحي: «المنار» وبريداً ورقم هاتف ونبذة كاملة، بالرمادي، فتبدو كأنها بيانات المكتب. الآن يظهر سطر الرخصة فقط برقم أدخله المكتب، والنصوص التوضيحية طلبات: «اسم المكتب» و«البريد الإلكتروني» و«رقم الهاتف» و«اكتب نبذة عن المكتب...». والعنوان يعرض «حدد المقر على الخريطة» حتى يُحدَّد، والملف يُخفي العنوان والنبذة الفارغين كما كان.",
      },
      acceptanceCriteria: {
        en: [
          "New office without licence, address or bio: its profile shows no رقم الرخصة row, no address and no bio.",
          "«تعديل الملف الشخصي»: the empty fields show the prompts above, never a name, email, number or bio that looks real.",
          "An office with a licence number still shows «رقم الرخصة <number>».",
        ],
        ar: [
          "مكتب جديد بلا رخصة أو عنوان أو نبذة: ملفه لا يُظهر سطر رقم الرخصة ولا عنواناً ولا نبذة.",
          "«تعديل الملف الشخصي»: الحقول الفارغة تعرض الطلبات أعلاه، لا اسماً أو بريداً أو رقماً أو نبذة تبدو حقيقية.",
          "مكتب له رقم رخصة ما زال يُظهر «رقم الرخصة <الرقم>».",
        ],
      },
      testScenarios: {
        en: [
          "Register an office with only the required fields; open المزيد › الملف الشخصي, then its public profile › عن المكتب.",
        ],
        ar: [
          "سجّل مكتباً بالحقول الإلزامية فقط؛ افتح المزيد › الملف الشخصي، ثم ملفه العام › عن المكتب.",
        ],
      },
      updatedIn: "fix/office-profile-no-dummy-data",
    },
    {
      id: "mobile-office-manage-ads",
      title: {
        en: "المزيد › الاعلانات opens «ادارة الاعلانات» for an office",
        ar: "المزيد › الاعلانات يفتح «ادارة الاعلانات» للمكتب",
      },
      priority: "P0",
      story: {
        en: "QA bug (High): an office's المزيد › الاعلانات switched to the عقارات tab; its own screen didn't exist. It now opens «ادارة الاعلانات» (Figma 11120:178447). التواصل: «السماح بالاتصال المباشر»; off, visitors see no «اتصال» and get no number on any of the office's ads (its profile's own number is separate), and on again brings back what each ad was published with. الاشعارات: «اقتراب انتهاء الإعلان» (one notice a day for all ads ending in 3 days) and «رسائل جديدة» (chat pushes to this office; the messages still arrive). اجراءات اضافية: hide all, show hidden, delete all, with the same confirmations as عقارات المكتب. All switches start on. With no ad published yet: «استعرض الباقات» without a package, «إضافة إعلان» with one. The design's «السماح بالتواصل عبر واتساب» is left out on purpose: offices are never reached by WhatsApp.",
        ar: "بلاغ QA (عالي): كان المزيد › الاعلانات للمكتب ينتقل إلى تبويب العقارات، ولم تكن شاشته موجودة. الآن يفتح «ادارة الاعلانات» (فيجما 11120:178447). التواصل: «السماح بالاتصال المباشر»؛ عند إيقافه لا يظهر «اتصال» ولا يُرسل رقم في أي من إعلانات المكتب (ورقم ملفه مستقل)، وعند تشغيله يعود ما نُشر به كل إعلان. الاشعارات: «اقتراب انتهاء الإعلان» (إشعار واحد يومياً لكل الإعلانات التي تنتهي خلال 3 أيام) و«رسائل جديدة» (إشعارات المحادثات لهذا المكتب؛ والرسائل تصل كالمعتاد). اجراءات اضافية: إخفاء الجميع وإظهار المخفية وحذف الكل، بنفس رسائل التأكيد في عقارات المكتب. كل المفاتيح مفعّلة في البداية. ودون أي إعلان منشور: «استعرض الباقات» بلا باقة، و«إضافة إعلان» مع باقة. و«السماح بالتواصل عبر واتساب» في التصميم غير موجود عمداً: لا يُتواصل مع المكاتب عبر واتساب.",
      },
      acceptanceCriteria: {
        en: [
          "المزيد › الاعلانات opens «ادارة الاعلانات»; back returns to المزيد.",
          "«السماح بالاتصال المباشر» off: another account sees no «اتصال» on the office's ads; on: it's back.",
          "Editing an ad while the switch is off keeps the ad's own phone choice.",
          "«رسائل جديدة» off: a new chat message sends this office no push, and is in المحادثات.",
          "«اخفاء جميع الاعلانات» and «حذف الكل» ask first.",
          "A switch that can't be saved goes back, with a message.",
        ],
        ar: [
          "المزيد › الاعلانات يفتح «ادارة الاعلانات»؛ والرجوع يعود إلى المزيد.",
          "إيقاف «السماح بالاتصال المباشر»: لا يرى حساب آخر «اتصال» في إعلانات المكتب؛ وتشغيله يعيده.",
          "تعديل إعلان والمفتاح متوقف يُبقي اختيار الهاتف الخاص بالإعلان.",
          "إيقاف «رسائل جديدة»: لا يصل إشعار للمكتب برسالة جديدة، وتظهر في المحادثات.",
          "«اخفاء جميع الاعلانات» و«حذف الكل» يسألان أولاً.",
          "المفتاح الذي يتعذر حفظه يعود كما كان مع رسالة.",
        ],
      },
      testScenarios: {
        en: [
          "As an office with ads: open the screen, turn calls off, open one of its ads from another account, turn calls on again.",
          "As a new office, without and with a package: open the screen and tap the button.",
        ],
        ar: [
          "كمكتب لديه إعلانات: افتح الشاشة، أوقف الاتصال، افتح أحد إعلاناته من حساب آخر، ثم شغّله.",
          "كمكتب جديد، بلا باقة ثم مع باقة: افتح الشاشة واضغط الزر.",
        ],
      },
      updatedIn: "fix/office-manage-ads",
    },
  ],
};
