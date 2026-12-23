import { DocSection } from "./types";

export const mobileShared: DocSection = {
  slug: "mobile-shared",
  title: { en: "Mobile — Shared", ar: "الجوال — مشترك" },
  summary: {
    en: "Cross-role mobile features (apps/mobile) that apply regardless of which persona is active — guest gating, chat, search, listings, persona switching, per-persona ownership, payments, layout, and the App Store demo account. Company and office accounts are live in every build (see mobile-company-office-gate).",
    ar: "ميزات التطبيق (apps/mobile) المشتركة بين جميع الأدوار بغض النظر عن الهوية النشطة — تقييد الزوار، المحادثات، البحث، الإعلانات، تبديل الهويات، ملكية البيانات لكل هوية، المدفوعات، التخطيط، وحساب العرض التجريبي لمتجر التطبيقات. حسابات الشركات والمكاتب مفعّلة في كل النسخ (راجع mobile-company-office-gate).",
  },
  stories: [
    {
      id: "mobile-feature-flag-hook",
      title: {
        en: "useFeatureFlag('key'): the app hides unreleased features unless their flag is on for this account",
        ar: "useFeatureFlag: التطبيق يخفي الميزات غير المطلقة ما لم يكن مفتاحها مفعلاً للحساب",
      },
      priority: "P2",
      story: {
        en: "useFeatureFlags() loads GET /config/flags once per account (react-query, fresh for 5 minutes); useFeatureFlag('key') is true only when the API says so. While loading, offline, after an error, or for an unknown key it is false, so an unfinished feature never shows by accident. No feature uses it yet; new unreleased work wraps its entry points in it (docs/architecture/feature-flags.md).",
        ar: "يحمّل التطبيق المفاتيح مرة لكل حساب ويحدثها كل 5 دقائق؛ والمفتاح مفعّل فقط إذا قال الـ API ذلك. أثناء التحميل أو دون اتصال أو عند الخطأ أو لمفتاح غير موجود يكون متوقفاً.",
      },
      acceptanceCriteria: {
        en: [
          "Before /config/flags answers, the flag reads false.",
          "A failed or offline load leaves every flag false.",
          "Switching accounts loads that account's flags.",
        ],
        ar: [
          "قبل وصول الرد يكون المفتاح متوقفاً.",
          "فشل التحميل يبقي كل المفاتيح متوقفة.",
          "تبديل الحساب يحمّل مفاتيحه.",
        ],
      },
      testScenarios: {
        en: [
          "Automated: src/shared/hooks/config/__tests__/useFeatureFlag.spec.tsx.",
        ],
        ar: ["آلياً: useFeatureFlag.spec.tsx."],
      },
      updatedIn: "feat/feature-flags",
    },
    {
      id: "mobile-beta-app-variant",
      title: {
        en: "Buyootna Beta: a second app from the same code, on the development server and its own update channel",
        ar: "Buyootna Beta: تطبيق ثانٍ من نفس الكود، على خادم التطوير وبقناة تحديث خاصة",
      },
      priority: "P1",
      story: {
        en: "app.config.ts builds Buyootna (default) or, with APP_VARIANT=beta (eas.json profiles beta / beta-apk), «Buyootna Beta»: iOS com.buyootna.app.beta, Android com.constyoussef.buyootna.login.beta, scheme buyootnabeta, reel links on dev.buyootna.com, Google Sign-In's iOS URL scheme from the beta profile's iOS client, API https://api.dev.buyootna.com, update channel beta, Sentry environment beta. It installs next to the real app, with its own icon (the logo over an orange «BETA» band, built by scripts/gen-beta-icons.js) and an orange line plus a «BETA» tag on every screen (BetaBadge, only when EXPO_PUBLIC_APP_ENV=beta). Production's resolved config is pinned by a snapshot test. release-ota.js now publishes production only when HEAD is main's tip and beta only when HEAD is dev's tip, refuses unknown channels, pins APP_VARIANT to the profile's, and works without a local .env (CI).",
        ar: "app.config.ts يبني تطبيق بيوتنا افتراضياً، أو «Buyootna Beta» مع APP_VARIANT=beta: معرفات حزمة خاصة، ومخطط buyootnabeta، وروابط على dev.buyootna.com، وخادم api.dev.buyootna.com، وقناة التحديث beta، وبيئة Sentry باسم beta، ويُثبَّت بجانب التطبيق الأصلي. إعدادات الإنتاج مثبتة باختبار لقطة. وسكربت release-ota.js ينشر للإنتاج من main فقط وللنسخة التجريبية من dev فقط.",
      },
      acceptanceCriteria: {
        en: [
          "Without APP_VARIANT the resolved config equals the snapshot (name, bundle IDs, scheme, domains, plugins unchanged).",
          "With APP_VARIANT=beta the app is «Buyootna Beta» with the .beta IDs and dev.buyootna.com links.",
          "release-ota.js --channel production from any commit other than main's tip refuses; --channel beta from anything but dev's tip refuses; an unknown channel refuses.",
          "Beta builds report to Sentry as environment beta; production builds as production.",
          "The Beta app's icon carries the orange BETA band; every Beta screen shows the orange line and «BETA» tag; the production app shows neither.",
        ],
        ar: [
          "دون APP_VARIANT تطابق الإعدادات اللقطة.",
          "مع APP_VARIANT=beta يصبح التطبيق «Buyootna Beta» بمعرفات .beta.",
          "release-ota.js يرفض النشر للإنتاج من غير main وللتجريبي من غير dev، ويرفض القناة غير المعروفة.",
          "أخطاء النسخة التجريبية في Sentry ببيئة beta.",
          "أيقونة النسخة التجريبية عليها شريط BETA البرتقالي، وكل شاشاتها تعرض الخط البرتقالي وعلامة BETA؛ والتطبيق الأصلي لا يعرض أياً منهما.",
        ],
      },
      testScenarios: {
        en: [
          "Automated: apps/mobile/__tests__/appConfig.spec.ts.",
          "Manual: run release-ota.js --channel beta on a feature branch (clean tree) and see it refuse before any prompt.",
          "After Phase 5: install the Beta build next to Buyootna; it signs in against the dev server and gets only beta OTAs.",
        ],
        ar: [
          "آلياً: apps/mobile/__tests__/appConfig.spec.ts.",
          "يدوياً: تشغيل release-ota.js --channel beta من فرع ميزة ورؤية الرفض.",
          "بعد المرحلة 5: تثبيت النسخة التجريبية بجانب بيوتنا.",
        ],
      },
      updatedIn: "feat/beta-look",
    },
    {
      id: "mobile-app-language",
      title: {
        en: "App language: Arabic by default, English chosen in settings (hidden behind a flag while being translated)",
        ar: "لغة التطبيق: العربية افتراضياً، والإنجليزية تُختار من الإعدادات (مخفية بمفتاح أثناء الترجمة)",
      },
      priority: "P1",
      story: {
        en: "Phase 1 of Arabic + English: the switch, the layout direction and the language sent to the API. Most screens are still Arabic after switching; their text comes in the next phases (the left-to-right layout is phase 2, its own story). The row shows in اعدادات الحساب (every persona) and the guest's المزيد while the `english-language` flag is on, and only on app version 1.9 or later: older iPhone builds force right-to-left on every launch. Changing the language restarts the app.",
        ar: "المرحلة 1 من العربية + الإنجليزية: تبديل اللغة واتجاه الواجهة وإرسال اللغة إلى الخادم. ما زالت معظم الشاشات بالعربية بعد التبديل، ونصوصها في المراحل التالية (الاتجاه من اليسار لليمين هو المرحلة 2 وله قصته). يظهر الخيار في اعدادات الحساب (لكل الهويات) وفي «المزيد» للزائر ما دام مفتاح `english-language` مفعلاً، وفي الإصدار 1.9 وما بعده فقط: نسخ iPhone الأقدم تفرض الاتجاه من اليمين في كل تشغيل. تغيير اللغة يعيد تشغيل التطبيق.",
      },
      acceptanceCriteria: {
        en: [
          "A new install, and an update from an older version, open in Arabic, right-to-left, whatever the phone's language.",
          "With the flag off and the app in Arabic, no language row shows.",
          "«English» asks to confirm, then restarts the app left-to-right; it stays so after the app is closed and opened again.",
          "In English the row reads «العربية» and is there even with the flag off.",
          "While a story is being posted the language can't be changed; a message says to wait.",
          "Every API request carries X-App-Language: ar or en.",
        ],
        ar: [
          "التثبيت الجديد والتحديث من إصدار أقدم يفتحان بالعربية من اليمين لليسار مهما كانت لغة الهاتف.",
          "والمفتاح متوقف والتطبيق بالعربية، لا يظهر خيار اللغة.",
          "«English» يطلب التأكيد ثم يعيد تشغيل التطبيق من اليسار لليمين، ويبقى كذلك بعد إغلاقه وفتحه.",
          "في الإنجليزية يظهر الخيار باسم «العربية» حتى لو كان المفتاح متوقفاً.",
          "أثناء نشر قصة لا يمكن تغيير اللغة، وتظهر رسالة بالانتظار.",
          "كل طلب إلى الخادم يحمل X-App-Language بقيمة ar أو en.",
        ],
      },
      testScenarios: {
        en: [
          "On a new native build (iPhone and Android): install, switch to English, force-quit, reopen, switch back.",
          "Repeat the first launch on a phone set to English and on one set to Arabic.",
          "Automated: i18n.spec.ts, rtl.spec.ts, useLanguageChoice.spec.tsx.",
        ],
        ar: [
          "على نسخة جديدة (iPhone وAndroid): ثبّت، وبدّل إلى الإنجليزية، وأغلق التطبيق تماماً، وافتحه، ثم ارجع للعربية.",
          "كرر التشغيل الأول على هاتف لغته الإنجليزية وآخر لغته العربية.",
          "آلياً: i18n.spec.ts وrtl.spec.ts وuseLanguageChoice.spec.tsx.",
        ],
      },
      updatedIn: "feat/i18n-layout",
    },
    {
      id: "mobile-layout-both-directions",
      title: {
        en: "Layout in both directions: English lays out left-to-right, Arabic exactly as before",
        ar: "الواجهة في الاتجاهين: الإنجليزية من اليسار لليمين، والعربية كما كانت تماماً",
      },
      priority: "P1",
      story: {
        en: "Phase 2 of Arabic + English. Text direction, the side text fields start from, back and forward arrows, the send arrow, segmented switches, the home's avatar pill and the map cards now follow the app's language instead of being fixed to Arabic. The text itself is still mostly Arabic in English until the translation phase, so a full stop at the end of an untranslated Arabic sentence can sit on the wrong side there. Text people typed (descriptions, messages, reviews) reads in its own language's direction. Prices, phone numbers, emails, code boxes, the video trimmer and full-screen photos run left-to-right in both languages. Reels follow later. A check in CI refuses a new fixed right-to-left text direction.",
        ar: "المرحلة 2 من العربية + الإنجليزية. اتجاه النص، والجهة التي تبدأ منها حقول الإدخال، وأسهم الرجوع والمتابعة، وسهم الإرسال، وأزرار التبديل المنزلقة، وكبسولة الصورة في الرئيسية، وبطاقات الخريطة صارت تتبع لغة التطبيق بدل أن تكون ثابتة على العربية. النصوص نفسها ما زالت عربية في معظمها داخل الإنجليزية حتى مرحلة الترجمة، فقد تظهر النقطة في آخر جملة عربية غير مترجمة في الجهة الخطأ. النص الذي يكتبه الناس (الأوصاف والرسائل والتقييمات) يُقرأ باتجاه لغته. الأسعار وأرقام الهواتف والبريد وخانات الرمز وشريط قص الفيديو والصور بملء الشاشة من اليسار لليمين في اللغتين. الريلز لاحقاً. وفحص في CI يرفض أي اتجاه نص ثابت جديد من اليمين لليسار.",
      },
      acceptanceCriteria: {
        en: [
          "In Arabic every screen looks exactly as before this change.",
          "In English the back arrow sits on the left and points left; a row's arrow sits on its right and points right.",
          "In English typing and placeholders start from the left; in Arabic from the right.",
          "In English the first option of a switch (الرئيسية / القصص, list / photos) is on the left, and the selection slides to the option tapped.",
          "In English the home's avatar pill opens to the right, also with a swipe right, and its quick view opens under it.",
          "In English a map card has its price or name on the left and the heart on the right.",
          "Prices, phone numbers and verification codes read left to right in both languages.",
        ],
        ar: [
          "في العربية كل الشاشات كما كانت تماماً قبل هذا التغيير.",
          "في الإنجليزية سهم الرجوع على اليسار ويشير لليسار، وسهم الصف على يمينه ويشير لليمين.",
          "في الإنجليزية تبدأ الكتابة والنص التوضيحي من اليسار، وفي العربية من اليمين.",
          "في الإنجليزية أول خيار في أزرار التبديل (الرئيسية / القصص، القائمة / الصور) على اليسار، وينزلق التحديد إلى الخيار المضغوط.",
          "في الإنجليزية تفتح كبسولة الصورة في الرئيسية نحو اليمين، وبالسحب لليمين أيضاً، وتفتح النظرة السريعة تحتها.",
          "في الإنجليزية السعر أو الاسم في بطاقة الخريطة على اليسار والقلب على اليمين.",
          "الأسعار وأرقام الهواتف ورموز التحقق تُقرأ من اليسار لليمين في اللغتين.",
        ],
      },
      testScenarios: {
        en: [
          "In Arabic, compare with the current version: home, an ad, a chat, المزيد, a form with fields, checkout, the company and office homes.",
          "Switch to English and open the same screens on an iPhone and an Android phone; swipe the photos of an ad, the ads' rows on the office home, and a story.",
          "Type Arabic, then English, in a chat, an ad's description and a search field, in both app languages.",
          "Automated: rtlText.spec.ts, rtlRule.spec.ts, SlidingSegment.spec.tsx, pnpm --filter buyootna lint:rtl.",
        ],
        ar: [
          "بالعربية قارن مع النسخة الحالية: الرئيسية، وإعلان، ومحادثة، والمزيد، ونموذج فيه حقول، والدفع، ورئيسية الشركة والمكتب.",
          "بدّل إلى الإنجليزية وافتح الشاشات نفسها على iPhone وAndroid، واسحب صور إعلان، وصفوف الإعلانات في رئيسية المكتب، وقصة.",
          "اكتب بالعربية ثم بالإنجليزية في محادثة ووصف إعلان وحقل بحث، في لغتي التطبيق.",
          "آلياً: rtlText.spec.ts وrtlRule.spec.ts وSlidingSegment.spec.tsx وpnpm --filter buyootna lint:rtl.",
        ],
      },
      updatedIn: "feat/i18n-layout",
    },
    {
      id: "mobile-labels-used-as-data",
      title: {
        en: "Labels used as data: what the app decides and sends no longer depends on the words shown",
        ar: "النصوص كبيانات: ما يقرره التطبيق وما يرسله لم يعد يعتمد على الكلمات المعروضة",
      },
      priority: "P1",
      story: {
        en: "Phase 3 of Arabic + English. Some logic read Arabic words to decide things, and would have broken once the words are English: the receipt icon of an invoice notification, the map's بيع / ايجار / بدل / شركات tabs, the house icon on ad cards, «نشط الآن» on profiles, and the specialty and request type sent by the companies list's and the requests list's filters. These now go by the notification's type, the tab's id, the ad's category (the API now also returns it on ad cards) and the catalogue's own value. Specialties and request types, governorates and areas, and property categories also have English names, shown in English only: the request-a-quote pickers already show them. What is stored, sent and matched stays the exact Arabic, so a request made in English reaches the same companies.",
        ar: "المرحلة 3 من العربية + الإنجليزية. بعض المنطق كان يقرأ كلمات عربية ليقرر، وكان سيتعطل حين تصير الكلمات إنجليزية: أيقونة الفاتورة في الإشعارات، وتبويبات الخريطة بيع / ايجار / بدل / شركات، وأيقونة البيت في بطاقات الإعلانات، و«نشط الآن» في الملفات، والتخصص ونوع الطلب المرسلان من فلاتر قائمة الشركات وقائمة الطلبات. صارت تعتمد على نوع الإشعار، ومعرّف التبويب، وفئة الإعلان (يرسلها الخادم الآن أيضاً مع بطاقات الإعلانات)، وقيمة الدليل نفسها. وللتخصصات وأنواع الطلبات والمحافظات والمناطق وفئات العقار أسماء إنجليزية تظهر في الإنجليزية فقط، وتظهر الآن في قوائم طلب عرض السعر. ما يُحفظ ويُرسل ويُطابق يبقى بالعربية نفسها، فالطلب المرسل بالإنجليزية يصل إلى الشركات نفسها.",
      },
      acceptanceCriteria: {
        en: [
          "In Arabic everything looks and works exactly as before this change.",
          "An invoice notification (issued, paid or cancelled) shows the receipt icon; other notifications keep their icons.",
          "Each map tab shows its own pins and its own empty card; شركات shows companies and its filter button opens المحافظة.",
          "Ad cards show the house icon for بيت and فيلا only.",
          "In English the specialty and request type pickers of a quote request show English names; the request is saved with the Arabic and reaches the companies that offer it.",
          "Filtering the companies list or the requests list by specialty or type gives the same results in both languages.",
        ],
        ar: [
          "في العربية كل شيء يظهر ويعمل كما كان تماماً قبل هذا التغيير.",
          "إشعار الفاتورة (إصدار أو تأكيد دفع أو إلغاء) يظهر بأيقونة الفاتورة، وبقية الإشعارات بأيقوناتها.",
          "كل تبويب في الخريطة يعرض دبابيسه وبطاقة «لا توجد نتائج» الخاصة به، وشركات يعرض الشركات وزر الفلتر فيه يفتح المحافظة.",
          "بطاقات الإعلانات تظهر بأيقونة البيت لبيت وفيلا فقط.",
          "في الإنجليزية تظهر قائمتا التخصص ونوع الطلب في طلب عرض السعر بأسماء إنجليزية، ويُحفظ الطلب بالعربية ويصل إلى الشركات التي تقدم الخدمة.",
          "فلترة قائمة الشركات أو قائمة الطلبات حسب التخصص أو النوع تعطي النتائج نفسها في اللغتين.",
        ],
      },
      testScenarios: {
        en: [
          "In Arabic, compare with the current version: the notifications list with an invoice notice, the four map tabs with and without results, home ad cards, a profile's activity badge, and the companies and requests filters.",
          "Switch to English and send a quote request with an English-named specialty and type; check in the company's requests that it arrived with the Arabic names.",
          "In English, filter the companies list by a specialty and the company requests list by a specialty and type; compare with the same filters in Arabic.",
          "Automated: dataNames.spec.ts, NotificationCardIcon.spec.tsx, MapOverlayUI.spec.tsx, MapBottom.spec.tsx, isHouseOrVilla.spec.ts, activityLanguage.spec.ts, requestFiltersLanguage.spec.ts.",
        ],
        ar: [
          "بالعربية قارن مع النسخة الحالية: قائمة الإشعارات وفيها إشعار فاتورة، وتبويبات الخريطة الأربعة مع نتائج ومن دونها، وبطاقات الإعلانات في الرئيسية، وشارة النشاط في ملف، وفلاتر الشركات والطلبات.",
          "بدّل إلى الإنجليزية وأرسل طلب عرض سعر بتخصص ونوع بالإنجليزية، وتأكد في طلبات الشركة أنه وصل بالأسماء العربية.",
          "في الإنجليزية فلتر قائمة الشركات حسب تخصص، وقائمة طلبات الشركة حسب تخصص ونوع، وقارن مع الفلاتر نفسها بالعربية.",
          "آلياً: dataNames.spec.ts وNotificationCardIcon.spec.tsx وMapOverlayUI.spec.tsx وMapBottom.spec.tsx وisHouseOrVilla.spec.ts وactivityLanguage.spec.ts وrequestFiltersLanguage.spec.ts.",
        ],
      },
      updatedIn: "feat/i18n-data-labels",
    },
    {
      id: "mobile-app-text-shared",
      title: {
        en: "App text in English: the shared parts (relative times, dates, messages, profile and company cards, forms, search, report, the Pulse notch)",
        ar: "نصوص التطبيق بالإنجليزية: الأجزاء المشتركة (الأوقات النسبية، والتواريخ، والرسائل، وبطاقات الملفات والشركات، والنماذج، والبحث، والإبلاغ، ونافذة النبض)",
      },
      priority: "P1",
      story: {
        en: "Phase 4 of Arabic + English, first slice. The text of the shared components and helpers now comes from named English keys, t('time.minutesAgo'), with the Arabic in ar/<feature>.json and the English in en/<feature>.json (owner, 2026-12-20: keys in English, not the Arabic text). Arabic stays exactly as it was. In English: «5 minutes ago» / «A minute ago», «Active 3 hours ago», chat times «2:05 PM» and days «5 December 2026», the tab bar, the sign-in sheets, company and office profiles, the quote request sheet, the report sheet, search, forms and the Pulse notch. What is sent stays Arabic: the report reason, the quote request's offer type and price range, the whole-of-Kuwait service area. A check, lint:i18n (also in CI), fails on Arabic left outside the text files in a finished folder, on a key without Arabic or English, and on an unused entry. Still Arabic in English: chat, stories, reels, filters, add-alert, add-listing, the map and property cards, and the feature screens, which come in later slices; the switch stays behind the english-language flag.",
        ar: "المرحلة 4 من العربية + الإنجليزية، الجزء الأول. نصوص المكونات والأدوات المشتركة صارت تأتي من مفاتيح إنجليزية بأسماء، t('time.minutesAgo')، والعربية في ar/<feature>.json والإنجليزية في en/<feature>.json (المالك، 2026-12-20: المفاتيح بالإنجليزية لا بالنص العربي). العربية كما كانت تماماً. وفي الإنجليزية: «5 minutes ago» و«A minute ago»، و«Active 3 hours ago»، وأوقات المحادثة «2:05 PM» وأيامها «5 December 2026»، وشريط التبويبات، ونوافذ تسجيل الدخول، وملفات الشركات والمكاتب، ونافذة طلب عرض السعر، ونافذة الإبلاغ، والبحث، والنماذج، ونافذة النبض. ما يُرسل يبقى بالعربية: سبب البلاغ، ونوع العرض ونطاق السعر في طلب عرض السعر، ومنطقة الخدمة «كل المحافظات». وفحص lint:i18n (وفي CI) يرفض نصاً عربياً خارج ملفات النصوص في مجلد منتهٍ، ومفتاحاً بلا عربي أو إنجليزي، ومدخلاً غير مستخدم. ما زال بالعربية في الإنجليزية: المحادثة، والقصص، والريلز، والفلاتر، وإضافة التنبيه، وإضافة الإعلان، والخريطة وبطاقات العقار، وشاشات الميزات، وتأتي في أجزاء لاحقة؛ والتبديل ما زال خلف علم english-language.",
      },
      acceptanceCriteria: {
        en: [
          "In Arabic every screen reads exactly as before.",
          "In English, a notification or ad from a minute ago reads «A minute ago», from 5 minutes «5 minutes ago», from 2 hours «2 hours ago».",
          "In English the tab bar reads Home / Companies / My activity / Requests / Properties / Chats / More, as the account type allows.",
          "In English a company's and an office's profile header, tabs, working hours and «Request a quote» are English; the company's own names and descriptions stay as typed.",
          "Reporting in English shows English reasons, and the admin panel receives the reason in Arabic.",
          "A quote request sent in English reaches the company with «عرض مخصص» and the price range in «د.ك».",
          "CI runs lint:i18n and it passes.",
        ],
        ar: [
          "في العربية تظهر كل شاشة كما كانت تماماً.",
          "في الإنجليزية يظهر إشعار أو إعلان من دقيقة «A minute ago»، ومن 5 دقائق «5 minutes ago»، ومن ساعتين «2 hours ago».",
          "في الإنجليزية يظهر شريط التبويبات Home / Companies / My activity / Requests / Properties / Chats / More حسب نوع الحساب.",
          "في الإنجليزية رأس ملف الشركة والمكتب وتبويباته ومواعيد العمل و«Request a quote» بالإنجليزية، وأسماء الشركة وأوصافها كما كُتبت.",
          "الإبلاغ بالإنجليزية يعرض أسباباً بالإنجليزية، ولوحة الإدارة تستلم السبب بالعربية.",
          "طلب عرض السعر المرسل بالإنجليزية يصل إلى الشركة بـ«عرض مخصص» ونطاق السعر بـ«د.ك».",
          "CI يشغّل lint:i18n وينجح.",
        ],
      },
      testScenarios: {
        en: [
          "In Arabic, compare with the current version: the tab bar, a company and an office profile, the quote request sheet, the report sheet, search with no results, a chat list's last-message previews and times.",
          "Turn on english-language (TESTERS), switch to English, and walk the same screens; note any Arabic left in these parts.",
          "In English, report a review and send a quote request; check in admin and in the company's requests that both arrived in Arabic.",
          "Automated: i18n.spec.ts, sharedText.spec.ts, dataNames.spec.ts, useLanguageChoice.spec.tsx and pnpm --filter buyootna lint:i18n.",
        ],
        ar: [
          "بالعربية قارن مع النسخة الحالية: شريط التبويبات، وملف شركة ومكتب، ونافذة طلب عرض السعر، ونافذة الإبلاغ، وبحث بلا نتائج، ومعاينات وأوقات آخر رسالة في قائمة المحادثات.",
          "فعّل english-language (TESTERS) وبدّل إلى الإنجليزية، ومرّ على الشاشات نفسها، وسجّل أي نص عربي باقٍ في هذه الأجزاء.",
          "في الإنجليزية أبلغ عن تقييم وأرسل طلب عرض سعر، وتأكد في الإدارة وفي طلبات الشركة أن كليهما وصل بالعربية.",
          "آلياً: i18n.spec.ts وsharedText.spec.ts وdataNames.spec.ts وuseLanguageChoice.spec.tsx وpnpm --filter buyootna lint:i18n.",
        ],
      },
      updatedIn: "feat/i18n-app-text-shared",
    },
    {
      id: "mobile-app-text-auth",
      title: {
        en: "App text in English: signing in, signing up, password recovery and adding a profile",
        ar: "نصوص التطبيق بالإنجليزية: تسجيل الدخول والتسجيل واستعادة كلمة المرور وإضافة ملف",
      },
      priority: "P1",
      story: {
        en: "Phase 4 of Arabic + English, second slice. Everything under features/auth and the (auth) screens now reads from ar/auth.json and en/auth.json: choosing the account type, the individual and company/office log-in and sign-up forms and their errors, the code step («We sent a 6-digit verification code to…», «Resend the code in»), the company/office sign-up steps («Step 1/3»), Google and Apple sign-in messages, the terms line, password recovery, the log-out sheet, the profile switcher and «Add a new profile» for an individual, company, office or provider. Arabic reads exactly as before. What is saved stays Arabic: the specialty, the service areas («كل المحافظات» or a governorate) and the licence activity are sent as before and only shown in English (the selection sheet and the read-only field now take a display label). lint:i18n now treats src/features/auth and src/app/(auth) as finished. The switch stays behind the english-language flag.",
        ar: "المرحلة 4 من العربية + الإنجليزية، الجزء الثاني. كل ما في features/auth وشاشات (auth) صار يقرأ من ar/auth.json وen/auth.json: اختيار نوع الحساب، ونماذج دخول وتسجيل الفرد والشركة/المكتب وأخطاؤها، وخطوة الرمز، وخطوات تسجيل الشركة/المكتب («Step 1/3»)، ورسائل الدخول عبر Google وApple، وسطر الشروط، واستعادة كلمة المرور، ونافذة تسجيل الخروج، ومبدّل الملفات، و«إضافة هوية جديدة» لفرد أو شركة أو مكتب أو مقدم خدمة. العربية كما كانت تماماً. وما يُحفظ يبقى بالعربية: التخصص ومناطق الخدمة («كل المحافظات» أو محافظة) ونشاط الرخصة تُرسل كما كانت وتُعرض فقط بالإنجليزية (نافذة الاختيار والحقل غير القابل للتعديل يقبلان الآن اسماً للعرض). وصار lint:i18n يعدّ src/features/auth وsrc/app/(auth) منتهيين. والتبديل ما زال خلف علم english-language.",
      },
      acceptanceCriteria: {
        en: [
          "In Arabic the sign-in, sign-up, recovery and add-profile screens read exactly as before.",
          "In English the account type screen, both log-in forms, both sign-up forms, the code step, recovery and the log-out sheet are English, including the form errors.",
          "Company sign-up in English: the specialty, service area and licence activity sheets list English names; the account is created with the Arabic values (check the company's profile in Arabic or in admin).",
          "Logging in with a persona the account doesn't have offers «Log in as a company» etc.",
          "CI runs lint:i18n and it passes.",
        ],
        ar: [
          "في العربية تظهر شاشات الدخول والتسجيل والاستعادة وإضافة الملف كما كانت تماماً.",
          "في الإنجليزية شاشة نوع الحساب ونموذجا الدخول ونموذجا التسجيل وخطوة الرمز والاستعادة ونافذة تسجيل الخروج بالإنجليزية، ومعها أخطاء النماذج.",
          "تسجيل شركة بالإنجليزية: نوافذ التخصص ومنطقة الخدمة ونشاط الرخصة تعرض أسماء إنجليزية، ويُنشأ الحساب بالقيم العربية (تحقق من ملف الشركة بالعربية أو في الإدارة).",
          "الدخول بنوع ملف غير موجود في الحساب يعرض «Log in as a company» ونحوها.",
          "CI يشغّل lint:i18n وينجح.",
        ],
      },
      testScenarios: {
        en: [
          "In Arabic: log out, open the account type screen, sign up as an individual up to the code step, start a company sign-up to step 3, and run password recovery up to the code; compare with the current version.",
          "Turn on english-language (TESTERS), switch to English and repeat; note any Arabic left.",
          "In English, finish a company sign-up on the dev server and check the specialty, service area and licence activity in admin are Arabic.",
          "Automated: the features/auth and app tests, and pnpm --filter buyootna lint:i18n.",
        ],
        ar: [
          "بالعربية: سجّل الخروج، وافتح شاشة نوع الحساب، وسجّل فرداً حتى خطوة الرمز، وابدأ تسجيل شركة حتى الخطوة 3، واستعد كلمة المرور حتى الرمز؛ وقارن مع النسخة الحالية.",
          "فعّل english-language (TESTERS) وبدّل إلى الإنجليزية وكرّر، وسجّل أي نص عربي باقٍ.",
          "بالإنجليزية أكمل تسجيل شركة على خادم التطوير وتأكد أن التخصص ومنطقة الخدمة ونشاط الرخصة في الإدارة بالعربية.",
          "آلياً: اختبارات features/auth والتطبيق، وpnpm --filter buyootna lint:i18n.",
        ],
      },
      updatedIn: "feat/i18n-app-text-auth",
    },
    {
      id: "mobile-app-text-individual-more",
      title: {
        en: "App text in English: the individual's More (settings, account, plans, invoices, Terms and Privacy)",
        ar: "نصوص التطبيق بالإنجليزية: «المزيد» للفرد (الإعدادات والحساب والباقات والفواتير والشروط والخصوصية)",
      },
      priority: "P1",
      story: {
        en: "Phase 4 of Arabic + English, slice 3a. The individual's «المزيد» and everything under it now reads from ar/en more.json, plans.json and legal.json: the menu, edit profile, change password, login method, signed-in devices, blocked accounts, notifications settings, privacy settings, deactivating and deleting the account, account balance and ad history, plans and the ad wallet, invoices, About, Contact us and FAQ. The Terms and conditions and the Privacy policy have a full English translation (legal.json, block by block, same structure as the Arabic). It is a faithful translation, not reviewed by a lawyer. Arabic reads exactly as before. Counts use plural forms («1-ad bundle», «3 days overdue!»), and months come from time.month. lint:i18n treats these paths as finished. The switch stays behind the english-language flag.",
        ar: "المرحلة 4 من العربية + الإنجليزية، الجزء 3أ. «المزيد» للفرد وكل ما تحته صار يقرأ من ar/en more.json وplans.json وlegal.json: القائمة، وتعديل الملف، وتغيير كلمة المرور، وطريقة الدخول، والأجهزة المسجلة، والمحظورون، وإعدادات الإشعارات والخصوصية، وتعطيل الحساب وحذفه، ورصيد الحساب وسجل الإعلانات، والباقات والمحفظة الإعلانية، والفواتير، وعن بيوتنا، وتواصل معنا، والأسئلة الشائعة. وللشروط والأحكام وسياسة الخصوصية ترجمة إنجليزية كاملة (legal.json، فقرة بفقرة وبنفس ترتيب العربية)، وهي ترجمة أمينة لم يراجعها محامٍ. العربية كما كانت تماماً. والأعداد بصيغ الجمع («1-ad bundle» و«3 days overdue!»)، والأشهر من time.month. وصار lint:i18n يعدّ هذه المسارات منتهية. والتبديل ما زال خلف علم english-language.",
      },
      acceptanceCriteria: {
        en: [
          "In Arabic every «المزيد» screen, the plans and invoices, Terms and Privacy read exactly as before.",
          "In English the menu, settings, profile, password, devices, deactivation and deletion dialogs are English.",
          "In English Terms and Privacy are English from the first paragraph to the contact details, in the same order as the Arabic.",
          "In English the plans read «1-ad bundle» / «3-ad bundle» and prices «2 KWD»; an overdue invoice reads «N days overdue!».",
          "CI runs lint:i18n and it passes.",
        ],
        ar: [
          "في العربية تظهر كل شاشات «المزيد» والباقات والفواتير والشروط والخصوصية كما كانت تماماً.",
          "في الإنجليزية القائمة والإعدادات والملف وكلمة المرور والأجهزة ونوافذ التعطيل والحذف بالإنجليزية.",
          "في الإنجليزية الشروط والخصوصية بالإنجليزية من أول فقرة حتى بيانات التواصل، وبنفس ترتيب العربية.",
          "في الإنجليزية الباقات «1-ad bundle» و«3-ad bundle» والأسعار «2 KWD»، والفاتورة المتأخرة «N days overdue!».",
          "CI يشغّل lint:i18n وينجح.",
        ],
      },
      testScenarios: {
        en: [
          "In Arabic, compare with the current version: المزيد, الإعدادات, تعديل الملف الشخصي, الباقات, رصيد الحساب, الفواتير, الشروط والأحكام, سياسة الخصوصية.",
          "Turn on english-language (TESTERS), switch to English and walk the same screens; note any Arabic left.",
          "Owner: read the English Terms and Privacy before English goes public (or have them reviewed).",
          "Automated: the features/individual tests and pnpm --filter buyootna lint:i18n.",
        ],
        ar: [
          "بالعربية قارن مع النسخة الحالية: المزيد، والإعدادات، وتعديل الملف الشخصي، والباقات، ورصيد الحساب، والفواتير، والشروط والأحكام، وسياسة الخصوصية.",
          "فعّل english-language (TESTERS) وبدّل إلى الإنجليزية ومرّ على الشاشات نفسها، وسجّل أي نص عربي باقٍ.",
          "المالك: اقرأ الشروط والخصوصية بالإنجليزية قبل إطلاق الإنجليزية للجميع (أو اعرضها على مختص).",
          "آلياً: اختبارات features/individual وpnpm --filter buyootna lint:i18n.",
        ],
      },
      updatedIn: "feat/i18n-app-text-individual",
    },
    {
      id: "mobile-app-text-individual-activity",
      title: {
        en: "App text in English: the individual's activity (ads, alerts, requests), favourites, notifications and reviews",
        ar: "نصوص التطبيق بالإنجليزية: نشاط الفرد (الإعلانات والتنبيهات والطلبات) والمفضلة والإشعارات والتقييمات",
      },
      priority: "P1",
      story: {
        en: "Phase 4 of Arabic + English, slice 3b. «نشاطي» (my ads, my requests, my alerts and their sheets), featuring and republishing an ad, the alert details and matches, a request's details and the company replies, favourites, the notifications list and reviews now read from ar/en activity.json; Arabic reads exactly as before. Saved values stay Arabic: the deal filter still sends بيع / إيجار / بدل. Alert titles and details show the governorate, area and category through their English names, and in English room and bath counts use plain digits. The notification times keep their own Arabic wording («منذ دقيقتين»), with English «2 minutes ago». lint:i18n treats these paths as finished. The switch stays behind the english-language flag.",
        ar: "المرحلة 4 من العربية + الإنجليزية، الجزء 3ب. «نشاطي» (إعلاناتي وعروضي وتنبيهاتي ونوافذها)، وتمييز الإعلان وإعادة نشره، وتفاصيل التنبيه والعقارات المطابقة، وتفاصيل الطلب وردود الشركات، والمفضلة، وقائمة الإشعارات، والتقييمات صارت تقرأ من ar/en activity.json؛ والعربية كما كانت تماماً. وما يُحفظ يبقى بالعربية: تصفية نوع العملية ما زالت ترسل بيع / إيجار / بدل. وعناوين التنبيهات وتفاصيلها تعرض المحافظة والمنطقة والفئة بأسمائها الإنجليزية، وفي الإنجليزية أعداد الغرف والحمامات بأرقام عادية. وأوقات الإشعارات بصيغتها العربية نفسها («منذ دقيقتين»)، وبالإنجليزية «2 minutes ago». وصار lint:i18n يعدّ هذه المسارات منتهية. والتبديل ما زال خلف علم english-language.",
      },
      acceptanceCriteria: {
        en: [
          "In Arabic «نشاطي», favourites, notifications and reviews read exactly as before.",
          "In English my ads (filters «All (3)», «Active (2)»…), delete, hide, feature and republish sheets are English.",
          "In English an alert reads like «Apartment for rent - Hawalli», with its details grid in English.",
          "Filtering my ads by deal type in English still returns the same ads as in Arabic.",
          "CI runs lint:i18n and it passes.",
        ],
        ar: [
          "في العربية تظهر «نشاطي» والمفضلة والإشعارات والتقييمات كما كانت تماماً.",
          "في الإنجليزية إعلاناتي (التصفية «All (3)» و«Active (2)»…) ونوافذ الحذف والإخفاء والتمييز وإعادة النشر بالإنجليزية.",
          "في الإنجليزية يظهر التنبيه مثل «Apartment for rent - Hawalli»، وشبكة تفاصيله بالإنجليزية.",
          "تصفية إعلاناتي حسب نوع العملية بالإنجليزية تعيد الإعلانات نفسها كما في العربية.",
          "CI يشغّل lint:i18n وينجح.",
        ],
      },
      testScenarios: {
        en: [
          "In Arabic, compare with the current version: نشاطي (the three tabs), an alert's details, a request with a company reply, المفضلة, الإشعارات.",
          "Turn on english-language (TESTERS), switch to English and walk the same screens; note any Arabic left.",
          "Automated: the features/individual tests and pnpm --filter buyootna lint:i18n.",
        ],
        ar: [
          "بالعربية قارن مع النسخة الحالية: نشاطي (التبويبات الثلاثة)، وتفاصيل تنبيه، وطلباً فيه رد شركة، والمفضلة، والإشعارات.",
          "فعّل english-language (TESTERS) وبدّل إلى الإنجليزية ومرّ على الشاشات نفسها، وسجّل أي نص عربي باقٍ.",
          "آلياً: اختبارات features/individual وpnpm --filter buyootna lint:i18n.",
        ],
      },
      updatedIn: "feat/i18n-app-text-individual-activity",
    },
    {
      id: "mobile-app-text-individual-discovery",
      title: {
        en: "App text in English: home, map, companies, adding an ad or alert, asking for a quote and property details",
        ar: "نصوص التطبيق بالإنجليزية: الرئيسية والخريطة والشركات وإضافة إعلان أو تنبيه وطلب عرض سعر وتفاصيل العقار",
      },
      priority: "P1",
      story: {
        en: "Phase 4 of Arabic + English, slice 3c, the last of the individual's screens. Home (tabs, search, filters, sort, the sliders), the map (tabs, chips, pins, preview cards, the empty card), the companies and offices lists, adding an ad and its preview, adding or editing an alert, asking for a quote, and the property details sheet now read from ar/en discover.json; Arabic reads exactly as before. What is sent stays as it was: the quote's price range still goes to the company as «100 - 200 د.ك». lint:i18n now treats all of app/(individual) and features/individual as finished. The switch stays behind the english-language flag.",
        ar: "المرحلة 4 من العربية + الإنجليزية، الجزء 3ج، آخر شاشات الفرد. الرئيسية (التبويبات والبحث والتصفية والترتيب والشرائط)، والخريطة (التبويبات والأزرار والدبابيس وبطاقات المعاينة وبطاقة لا نتائج)، وقوائم الشركات والمكاتب، وإضافة إعلان ومعاينته، وإضافة تنبيه أو تعديله، وطلب عرض سعر، ونافذة تفاصيل العقار صارت تقرأ من ar/en discover.json؛ والعربية كما كانت تماماً. وما يُرسل يبقى كما كان: نطاق السعر في الطلب يصل للشركة «100 - 200 د.ك». وصار lint:i18n يعدّ كل app/(individual) وfeatures/individual منتهية. والتبديل ما زال خلف علم english-language.",
      },
      acceptanceCriteria: {
        en: [
          "In Arabic home, the map, companies, adding an ad or alert, asking for a quote and property details read exactly as before.",
          "In English the same screens are English, including filter and sort choices and the map's empty card.",
          "A quote request sent from English reaches the company with the same price-range text as from Arabic.",
          "CI runs lint:i18n and it passes, with no Arabic left in the individual's code.",
        ],
        ar: [
          "في العربية تظهر الرئيسية والخريطة والشركات وإضافة إعلان أو تنبيه وطلب عرض السعر وتفاصيل العقار كما كانت تماماً.",
          "في الإنجليزية الشاشات نفسها بالإنجليزية، ومنها خيارات التصفية والترتيب وبطاقة لا نتائج في الخريطة.",
          "طلب عرض السعر المرسل من الإنجليزية يصل للشركة بنص نطاق السعر نفسه كما من العربية.",
          "CI يشغّل lint:i18n وينجح، ولا يبقى نص عربي في كود الفرد.",
        ],
      },
      testScenarios: {
        en: [
          "In Arabic, compare with the current version: home (all three tabs, filter, sort), the map (each tab, an empty area), شركات, add an ad to the preview, add an alert, ask a company for a quote, open a property.",
          "Turn on english-language (TESTERS), switch to English and walk the same screens; note any Arabic left.",
          "Automated: the features/individual tests and pnpm --filter buyootna lint:i18n.",
        ],
        ar: [
          "بالعربية قارن مع النسخة الحالية: الرئيسية (التبويبات الثلاثة والتصفية والترتيب)، والخريطة (كل تبويب ومنطقة فارغة)، والشركات، وأضف إعلاناً حتى المعاينة، وأضف تنبيهاً، واطلب عرض سعر من شركة، وافتح عقاراً.",
          "فعّل english-language (TESTERS) وبدّل إلى الإنجليزية ومرّ على الشاشات نفسها، وسجّل أي نص عربي باقٍ.",
          "آلياً: اختبارات features/individual وpnpm --filter buyootna lint:i18n.",
        ],
      },
      updatedIn: "feat/i18n-app-text-individual-discovery",
    },
    {
      id: "mobile-app-text-office",
      title: {
        en: "App text in English: the office's screens, the business menu and the business profile editor",
        ar: "نصوص التطبيق بالإنجليزية: شاشات المكتب وقائمة الأعمال وتعديل ملف النشاط التجاري",
      },
      priority: "P1",
      story: {
        en: "Phase 4 of Arabic + English, slice 4. The office's home, market, its properties (ads, drafts, archived, multi-select, confirm sheets), managing ads, the governorate lists, adding an ad, its services (add, edit, hide, delete), suggesting a property to a client, the public office page's fallbacks, the business «المزيد» menu and the business profile editor (cover, logo, licence, phone code) now read from ar/en officeApp.json; Arabic reads exactly as before. Saved values stay Arabic: an office service type is still saved as «البحث عن عقار للايجار» and shown through its English name. «N خدمة نشطة» now uses Arabic's own plural forms (لا توجد / خدمتان / 3–10 خدمات), with the same wording as before. lint:i18n treats these paths as finished. The switch stays behind the english-language flag.",
        ar: "المرحلة 4 من العربية + الإنجليزية، الجزء 4. رئيسية المكتب، وعقارات السوق، وعقاراته (الإعلانات والمسودات والمؤرشفة والتحديد المتعدد ونوافذ التأكيد)، وإدارة الإعلانات، وقوائم المحافظات، وإضافة إعلان، وخدماته (إضافة وتعديل وإخفاء وحذف)، واقتراح عقار لعميل، والنصوص الاحتياطية في صفحة المكتب، وقائمة «المزيد» للأعمال، وتعديل ملف النشاط (الغلاف والشعار والرخصة ورمز الهاتف) صارت تقرأ من ar/en officeApp.json؛ والعربية كما كانت تماماً. وما يُحفظ يبقى بالعربية: نوع خدمة المكتب ما زال يُحفظ «البحث عن عقار للايجار» ويُعرض باسمه الإنجليزي. و«N خدمة نشطة» تستخدم صيغ الجمع العربية (لا توجد / خدمتان / 3–10 خدمات) بالصياغة نفسها. وصار lint:i18n يعدّ هذه المسارات منتهية. والتبديل ما زال خلف علم english-language.",
      },
      acceptanceCriteria: {
        en: [
          "In Arabic every office screen, the business menu and the profile editor read exactly as before.",
          "In English the same screens are English, including the confirm sheets («Hide 3 ads?») and the stats cards.",
          "An office service added in English is saved with the same Arabic type as one added in Arabic.",
          "CI runs lint:i18n and it passes.",
        ],
        ar: [
          "في العربية تظهر كل شاشات المكتب وقائمة الأعمال وتعديل الملف كما كانت تماماً.",
          "في الإنجليزية الشاشات نفسها بالإنجليزية، ومنها نوافذ التأكيد («Hide 3 ads?») وبطاقات الإحصاءات.",
          "خدمة المكتب المضافة بالإنجليزية تُحفظ بنوع الخدمة العربي نفسه كما بالعربية.",
          "CI يشغّل lint:i18n وينجح.",
        ],
      },
      testScenarios: {
        en: [
          "As an office in Arabic, compare with the current version: home, عقارات السوق, عقارات المكتب (select several, hide, delete), ادارة الاعلانات, add a service, المزيد, تعديل الملف الشخصي.",
          "Turn on english-language (TESTERS), switch to English and walk the same screens; note any Arabic left.",
          "Automated: the office tests and pnpm --filter buyootna lint:i18n.",
        ],
        ar: [
          "كمكتب بالعربية قارن مع النسخة الحالية: الرئيسية، وعقارات السوق، وعقارات المكتب (تحديد متعدد وإخفاء وحذف)، وادارة الاعلانات، وإضافة خدمة، والمزيد، وتعديل الملف الشخصي.",
          "فعّل english-language (TESTERS) وبدّل إلى الإنجليزية ومرّ على الشاشات نفسها، وسجّل أي نص عربي باقٍ.",
          "آلياً: اختبارات المكتب وpnpm --filter buyootna lint:i18n.",
        ],
      },
      updatedIn: "feat/i18n-app-text-office",
    },
    {
      id: "mobile-app-text-company-requests",
      title: {
        en: "App text in English: the company's requests, home and verification; counts read naturally in English",
        ar: "نصوص التطبيق بالإنجليزية: طلبات الشركة ورئيسيتها والتوثيق؛ والأعداد تُقرأ طبيعية بالإنجليزية",
      },
      priority: "P1",
      story: {
        en: "Phase 4 of Arabic + English, slice 5a. The company's requests (list, filter, details, reply, end), its home (banners, stats, latest chats), its balance, plans and plan history, the «إضافة جديد» sheet, the subscription prompt and the licence verification screens (submit, complete, details, result) now read from ar/en companyApp.json; Arabic reads exactly as before. Saved values stay Arabic: an office's activities (إدارة أملاك الغير…) and a company's specialty are still sent as before and shown through their English names. Also fixed from earlier slices: counts next to a word now use real plural keys, so English reads «3 rooms», «1 attachment», «2 of 5 ads left» instead of «3 room» or «Left 2 From 5 ads»; the Arabic is unchanged. lint:i18n treats these paths as finished. The switch stays behind the english-language flag.",
        ar: "المرحلة 4 من العربية + الإنجليزية، الجزء 5أ. طلبات الشركة (القائمة والتصفية والتفاصيل والرد والإنهاء)، ورئيسيتها (اللافتات والإحصاءات وأحدث المحادثات)، ورصيدها وباقاتها وسجل الباقات، ونافذة «إضافة جديد»، وتنبيه الاشتراك، وشاشات توثيق الرخصة (التقديم والاستكمال والتفاصيل والنتيجة) صارت تقرأ من ar/en companyApp.json؛ والعربية كما كانت تماماً. وما يُحفظ يبقى بالعربية: أنشطة المكتب (إدارة أملاك الغير…) وتخصص الشركة تُرسل كما كانت وتُعرض بأسمائها الإنجليزية. وأُصلح من الأجزاء السابقة: الأعداد بجانب كلمة صارت بصيغ جمع حقيقية، فتقرأ الإنجليزية «3 rooms» و«1 attachment» و«2 of 5 ads left» بدل «3 room» أو «Left 2 From 5 ads»؛ والعربية كما هي. وصار lint:i18n يعدّ هذه المسارات منتهية. والتبديل ما زال خلف علم english-language.",
      },
      acceptanceCriteria: {
        en: [
          "In Arabic the company's requests, home, balance, plans and verification screens read exactly as before.",
          "In English the same screens are English, including the request statuses and the verification sheets.",
          "An office's verification sent from English carries the same Arabic activities as from Arabic.",
          "In English counts read naturally: «1 room», «3 rooms», «2 of 5 ads left».",
          "CI runs lint:i18n and it passes.",
        ],
        ar: [
          "في العربية تظهر طلبات الشركة ورئيسيتها ورصيدها وباقاتها وشاشات التوثيق كما كانت تماماً.",
          "في الإنجليزية الشاشات نفسها بالإنجليزية، ومنها حالات الطلب ونوافذ التوثيق.",
          "توثيق المكتب المرسل من الإنجليزية يحمل الأنشطة العربية نفسها كما من العربية.",
          "في الإنجليزية تُقرأ الأعداد طبيعية: «1 room» و«3 rooms» و«2 of 5 ads left».",
          "CI يشغّل lint:i18n وينجح.",
        ],
      },
      testScenarios: {
        en: [
          "As a company in Arabic, compare with the current version: home, الطلبات (filter, a request, reply, end), رصيد الحساب, الباقات, طلب توثيق.",
          "As an office, send a verification with two activities and check the admin sees the same Arabic text as before.",
          "Turn on english-language (TESTERS), switch to English and walk the same screens; note any Arabic left.",
          "Automated: the company tests and pnpm --filter buyootna lint:i18n.",
        ],
        ar: [
          "كشركة بالعربية قارن مع النسخة الحالية: الرئيسية، والطلبات (التصفية وطلب والرد والإنهاء)، ورصيد الحساب، والباقات، وطلب توثيق.",
          "كمكتب أرسل توثيقاً بنشاطين وتأكد أن الإدارة ترى النص العربي نفسه كما كان.",
          "فعّل english-language (TESTERS) وبدّل إلى الإنجليزية ومرّ على الشاشات نفسها، وسجّل أي نص عربي باقٍ.",
          "آلياً: اختبارات الشركة وpnpm --filter buyootna lint:i18n.",
        ],
      },
      updatedIn: "feat/i18n-app-text-company",
    },
    {
      id: "mobile-app-text-company-work",
      title: {
        en: "App text in English: the company's invoices, portfolio, services, profile editor and balance cards",
        ar: "نصوص التطبيق بالإنجليزية: فواتير الشركة ومعرض أعمالها وخدماتها وتعديل ملفها وبطاقات الرصيد",
      },
      priority: "P1",
      story: {
        en: "Phase 4 of Arabic + English, slice 5b, the rest of the company's screens. Creating an invoice (client, items, discount, review, send options, success), the in-app receipt, the portfolio (add, edit, hide, delete, search), services and sub-services, the company profile editor and the balance and plan cards now read from ar/en companyApp.json; Arabic reads exactly as before. Saved values stay Arabic: a company's specialty and service areas are still saved as before and shown through their English names in the pickers and fields. English reads naturally where a number meets a word («3 search results», «Step 1 of 3», «2 messages left»). lint:i18n now treats all of features/company as finished. The switch stays behind the english-language flag.",
        ar: "المرحلة 4 من العربية + الإنجليزية، الجزء 5ب، باقي شاشات الشركة. إنشاء فاتورة (العميل والبنود والخصم والمراجعة وخيارات الإرسال والنجاح)، والإيصال داخل التطبيق، ومعرض الأعمال (الإضافة والتعديل والإخفاء والحذف والبحث)، والخدمات والخدمات الفرعية، وتعديل ملف الشركة، وبطاقات الرصيد والباقة صارت تقرأ من ar/en companyApp.json؛ والعربية كما كانت تماماً. وما يُحفظ يبقى بالعربية: تخصص الشركة ومناطق خدمتها تُحفظ كما كانت وتُعرض بأسمائها الإنجليزية في القوائم والحقول. وتُقرأ الإنجليزية طبيعية حين يلتقي رقم بكلمة («3 search results» و«Step 1 of 3» و«2 messages left»). وصار lint:i18n يعدّ كل features/company منتهية. والتبديل ما زال خلف علم english-language.",
      },
      acceptanceCriteria: {
        en: [
          "In Arabic invoices, portfolio, services, the profile editor and balance read exactly as before.",
          "In English the same screens are English, including the invoice steps and the send options.",
          "A specialty or service area picked in English is saved with the same Arabic value as in Arabic.",
          "CI runs lint:i18n and it passes, with no Arabic left in the company's code.",
        ],
        ar: [
          "في العربية تظهر الفواتير ومعرض الأعمال والخدمات وتعديل الملف والرصيد كما كانت تماماً.",
          "في الإنجليزية الشاشات نفسها بالإنجليزية، ومنها خطوات الفاتورة وخيارات الإرسال.",
          "التخصص أو منطقة الخدمة المختارة بالإنجليزية تُحفظ بالقيمة العربية نفسها كما بالعربية.",
          "CI يشغّل lint:i18n وينجح، ولا يبقى نص عربي في كود الشركة.",
        ],
      },
      testScenarios: {
        en: [
          "As a company in Arabic, compare with the current version: اصدار فاتورة to the end, معرض الأعمال (add, hide, delete), الخدمات (add a sub-service), تعديل الملف الشخصي, رصيد الحساب.",
          "Turn on english-language (TESTERS), switch to English and walk the same screens; change the service areas and check the API gets the same Arabic value.",
          "Automated: the company tests and pnpm --filter buyootna lint:i18n.",
        ],
        ar: [
          "كشركة بالعربية قارن مع النسخة الحالية: اصدار فاتورة حتى النهاية، ومعرض الأعمال (إضافة وإخفاء وحذف)، والخدمات (إضافة خدمة فرعية)، وتعديل الملف الشخصي، ورصيد الحساب.",
          "فعّل english-language (TESTERS) وبدّل إلى الإنجليزية ومرّ على الشاشات نفسها، وغيّر مناطق الخدمة وتأكد أن الـAPI يستلم القيمة العربية نفسها.",
          "آلياً: اختبارات الشركة وpnpm --filter buyootna lint:i18n.",
        ],
      },
      updatedIn: "feat/i18n-app-text-company-b",
    },
    {
      id: "mobile-app-text-chat-checkout",
      title: {
        en: "App text in English: chat, checkout, the work hub and the app's own screens",
        ar: "نصوص التطبيق بالإنجليزية: المحادثات والدفع ومركز العمل وشاشات التطبيق العامة",
      },
      priority: "P1",
      story: {
        en: "Phase 4 of Arabic + English, slice 6a. Chat (inbox, archive, a conversation, attachments, location, voice, proposals, replies, quick starters), checkout and the payment result, the work hub, search results, a property's own page, another user's profile, the story highlight editor, the update and error screens now read from ar/en chat.json and the new checkout.json; Arabic reads exactly as before. Kept Arabic on purpose: the saved office service types, the sample search chips (listings are searched in Arabic) and the sample reviews. The quick chat starters are inserted in the app's language. lint:i18n treats these paths as finished. The switch stays behind the english-language flag.",
        ar: "المرحلة 4 من العربية + الإنجليزية، الجزء 6أ. المحادثات (الوارد والأرشيف والمحادثة والمرفقات والموقع والصوت والعروض والردود وعبارات البدء)، والدفع ونتيجته، ومركز العمل، ونتائج البحث، وصفحة العقار، وملف مستخدم آخر، ومحرر القصص المميزة، وشاشتا التحديث والخطأ صارت تقرأ من ar/en chat.json وcheckout.json الجديد؛ والعربية كما كانت تماماً. وبقي بالعربية عمداً: أنواع خدمات المكتب المحفوظة، واقتراحات البحث النموذجية (البحث في الإعلانات بالعربية)، والتقييمات النموذجية. وعبارات بدء المحادثة تُكتب بلغة التطبيق. وصار lint:i18n يعدّ هذه المسارات منتهية. والتبديل ما زال خلف علم english-language.",
      },
      acceptanceCriteria: {
        en: [
          "In Arabic chat, checkout, the work hub and search read exactly as before.",
          "In English the same screens are English, including proposals, voice messages and the payment result.",
          "A payment from English still opens the same gateway and the result screen reads in English.",
          "CI runs lint:i18n and it passes.",
        ],
        ar: [
          "في العربية تظهر المحادثات والدفع ومركز العمل والبحث كما كانت تماماً.",
          "في الإنجليزية الشاشات نفسها بالإنجليزية، ومنها العروض والرسائل الصوتية ونتيجة الدفع.",
          "الدفع من الإنجليزية يفتح البوابة نفسها، وتظهر شاشة النتيجة بالإنجليزية.",
          "CI يشغّل lint:i18n وينجح.",
        ],
      },
      testScenarios: {
        en: [
          "In Arabic, compare with the current version: المحادثات (archive one, open one, send a photo, a location and a voice note, propose a viewing), a payment for a plan, مركز العمل.",
          "Turn on english-language (TESTERS), switch to English and walk the same screens; note any Arabic left.",
          "Automated: the chat and checkout tests and pnpm --filter buyootna lint:i18n.",
        ],
        ar: [
          "بالعربية قارن مع النسخة الحالية: المحادثات (أرشف واحدة وافتح واحدة وأرسل صورة وموقعاً وتسجيلاً صوتياً واقترح موعد معاينة)، ودفع باقة، ومركز العمل.",
          "فعّل english-language (TESTERS) وبدّل إلى الإنجليزية ومرّ على الشاشات نفسها، وسجّل أي نص عربي باقٍ.",
          "آلياً: اختبارات المحادثات والدفع وpnpm --filter buyootna lint:i18n.",
        ],
      },
      updatedIn: "feat/i18n-app-text-chat",
    },
    {
      id: "mobile-app-text-stories",
      title: {
        en: "App text in English: stories and business stories",
        ar: "نصوص التطبيق بالإنجليزية: القصص وقصص الأعمال",
      },
      priority: "P1",
      story: {
        en: "Phase 4 of Arabic + English, slice 6b. Stories (viewer, camera, composer, upload, studio, highlights, viewers) and every business-stories feature (audience and segments, matching, insights, leads, questions, polls, viewings, scheduling, early access, price drop, investment, closing, preferences) now read from the new ar/en stories.json and bstories.json; Arabic reads as before, with its number forms kept (عميل واحد، عميلان، 5 عملاء، 12 عميلاً). Two small changes: the weekday Monday now reads «الإثنين» everywhere, and the archive's day labels follow the app's language. lint:i18n treats these paths as finished. The switch stays behind the english-language flag.",
        ar: "المرحلة 4 من العربية + الإنجليزية، الجزء 6ب. القصص (العرض والكاميرا والإنشاء والرفع والاستوديو والمميزة والمشاهدون) وكل ميزات قصص الأعمال (الجمهور والشرائح والمطابقة والتحليلات والعملاء المحتملون والأسئلة والاستطلاعات والمعاينات والجدولة والوصول المبكر وتخفيض السعر والاستثمار والإغلاق والتفضيلات) صارت تقرأ من ar/en stories.json وbstories.json الجديدين؛ والعربية كما كانت، مع صيغ الأعداد نفسها (عميل واحد، عميلان، 5 عملاء، 12 عميلاً). وتغييران صغيران: يوم الاثنين يُكتب «الإثنين» في كل مكان، وتواريخ الأرشيف تتبع لغة التطبيق. وصار lint:i18n يعدّ هذه المسارات منتهية. والتبديل ما زال خلف علم english-language.",
      },
      acceptanceCriteria: {
        en: [
          "In Arabic, stories and business stories read as before, including counts (clients, votes, hours, stories).",
          "In English the same screens are English, with natural counts («1 client», «5 clients»).",
          "Publishing, scheduling and sending a story to an audience work the same in both languages.",
          "CI runs lint:i18n and it passes.",
        ],
        ar: [
          "في العربية تظهر القصص وقصص الأعمال كما كانت، ومنها الأعداد (العملاء والأصوات والساعات والقصص).",
          "في الإنجليزية الشاشات نفسها بالإنجليزية، والأعداد طبيعية («1 client» و«5 clients»).",
          "النشر والجدولة وإرسال قصة إلى جمهور تعمل كما هي في اللغتين.",
          "CI يشغّل lint:i18n وينجح.",
        ],
      },
      testScenarios: {
        en: [
          "In Arabic, compare with the current version as a company: add a story with a poll, a linked ad and an audience, schedule one, open the studio and a highlight, open المطابقة, العملاء المحتملون, الأسئلة and الشرائح.",
          "Turn on english-language (TESTERS), switch to English and walk the same screens; note any Arabic left.",
          "Automated: the stories and business-stories tests and pnpm --filter buyootna lint:i18n.",
        ],
        ar: [
          "بالعربية قارن مع النسخة الحالية بحساب شركة: أضف قصة فيها استطلاع وإعلان مرتبط وجمهور، وجدول قصة، وافتح الاستوديو ومميزة، وافتح المطابقة والعملاء المحتملين والأسئلة والشرائح.",
          "فعّل english-language (TESTERS) وبدّل إلى الإنجليزية ومرّ على الشاشات نفسها، وسجّل أي نص عربي باقٍ.",
          "آلياً: اختبارات القصص وقصص الأعمال وpnpm --filter buyootna lint:i18n.",
        ],
      },
      updatedIn: "feat/i18n-app-text-stories",
    },
    {
      id: "mobile-app-text-shared-ui",
      title: {
        en: "App text in English: filters, add listing, add alert, map, property pages and shared hooks",
        ar: "نصوص التطبيق بالإنجليزية: التصفية وإضافة إعلان وإضافة تنبيه والخريطة وصفحات العقار والدوال المشتركة",
      },
      priority: "P1",
      story: {
        en: "Phase 4 of Arabic + English, slice 6c. The search filters, adding and previewing a listing, adding an alert, the map picker, the property card and page, and the shared hooks' messages (blocking, reporting, chat, publishing, reviews) now read from the new ar/en sharedUi.json and existing keys; Arabic reads as before. Place names in pickers and filter summaries, and property types on cards, show through placeName / categoryName. Kept Arabic on purpose: the address the map builds and saves with a place, the maps app query, the saved specialty values of the company category filter, and the language's own name «العربية». lint:i18n treats these paths as finished. The switch stays behind the english-language flag.",
        ar: "المرحلة 4 من العربية + الإنجليزية، الجزء 6ج. التصفية في البحث، وإضافة إعلان ومعاينته، وإضافة تنبيه، واختيار الموقع على الخريطة، وبطاقة العقار وصفحته، ورسائل الدوال المشتركة (الحظر والبلاغ والمحادثة والنشر والتقييم) صارت تقرأ من ar/en sharedUi.json الجديد ومن مفاتيح موجودة؛ والعربية كما كانت. وأسماء المناطق في القوائم وملخص التصفية، ونوع العقار في البطاقات، تظهر عبر placeName / categoryName. وبقي بالعربية عمداً: العنوان الذي تبنيه الخريطة ويُحفظ مع الموقع، وبحث تطبيق الخرائط، وقيم التخصص المحفوظة في تصفية الشركات، واسم اللغة «العربية». وصار lint:i18n يعدّ هذه المسارات منتهية. والتبديل ما زال خلف علم english-language.",
      },
      acceptanceCriteria: {
        en: [
          "In Arabic, filters, add listing, add alert, the map and property pages read as before.",
          "In English the same screens are English, including place names in pickers and the photo-limit messages.",
          "A place picked on the map from English still saves its Arabic address; a listing or alert from English saves the same values as from Arabic.",
          "CI runs lint:i18n and it passes.",
        ],
        ar: [
          "في العربية تظهر التصفية وإضافة إعلان وإضافة تنبيه والخريطة وصفحات العقار كما كانت.",
          "في الإنجليزية الشاشات نفسها بالإنجليزية، ومنها أسماء المناطق في القوائم ورسائل حد الصور.",
          "الموقع المختار من الخريطة بالإنجليزية يُحفظ بعنوانه العربي، والإعلان أو التنبيه من الإنجليزية يحفظ القيم نفسها كما من العربية.",
          "CI يشغّل lint:i18n وينجح.",
        ],
      },
      testScenarios: {
        en: [
          "In Arabic, compare with the current version: open the search filters (sale, rent, exchange, companies), add a listing with photos and a map location to the preview, add an alert, open a property page.",
          "Turn on english-language (TESTERS), switch to English and do the same; then open the saved listing and alert in Arabic and check the address, type and features read correctly.",
          "Automated: the mobile tests and pnpm --filter buyootna lint:i18n.",
        ],
        ar: [
          "بالعربية قارن مع النسخة الحالية: افتح التصفية في البحث (بيع وإيجار وبدل وشركات)، وأضف إعلاناً بصور وموقع على الخريطة حتى المعاينة، وأضف تنبيهاً، وافتح صفحة عقار.",
          "فعّل english-language (TESTERS) وبدّل إلى الإنجليزية وكرر الخطوات؛ ثم افتح الإعلان والتنبيه المحفوظين بالعربية وتأكد أن العنوان والنوع والمزايا تظهر صحيحة.",
          "آلياً: اختبارات التطبيق وpnpm --filter buyootna lint:i18n.",
        ],
      },
      updatedIn: "feat/i18n-app-text-shared-ui",
    },
    {
      id: "mobile-app-text-clients-invoices-providers",
      title: {
        en: "App text in English: clients, service invoices and individual providers",
        ar: "نصوص التطبيق بالإنجليزية: العملاء وفواتير الخدمات ومزود الخدمة الفردي",
      },
      priority: "P1",
      story: {
        en: "Phase 4 of Arabic + English, slice 6d. The business's clients (list, profile, notes, lists, statuses), service invoices (list, details, delete, export) and the individual provider's sign-up and home now read from the new ar/en clients.json, serviceInvoices.json and providers.json; Arabic reads as before, with one grammar fix: the client picker says «2 فواتير» instead of «2 فاتورة». Dates use the shared month and weekday names. The provider's service areas are still saved in Arabic and shown through serviceAreaName. lint:i18n treats these paths as finished. The switch stays behind the english-language flag.",
        ar: "المرحلة 4 من العربية + الإنجليزية، الجزء 6د. عملاء النشاط التجاري (القائمة والملف والملاحظات والقوائم والحالات)، وفواتير الخدمات (القائمة والتفاصيل والحذف والتصدير)، وتسجيل مزود الخدمة الفردي وصفحته الرئيسية صارت تقرأ من ar/en clients.json وserviceInvoices.json وproviders.json الجديدة؛ والعربية كما كانت، مع تصحيح واحد: اختيار العميل يقول «2 فواتير» بدل «2 فاتورة». والتواريخ تستخدم أسماء الأشهر والأيام المشتركة. ومناطق خدمة المزود ما زالت تُحفظ بالعربية وتظهر عبر serviceAreaName. وصار lint:i18n يعدّ هذه المسارات منتهية. والتبديل ما زال خلف علم english-language.",
      },
      acceptanceCriteria: {
        en: [
          "In Arabic, clients, service invoices and the provider screens read as before (apart from «2 فواتير»).",
          "In English the same screens are English, with natural counts and dates («3 requests · 1 invoice», «2 weeks ago»).",
          "A provider who signs up from English saves the same Arabic service areas as from Arabic.",
          "CI runs lint:i18n and it passes.",
        ],
        ar: [
          "في العربية تظهر شاشات العملاء وفواتير الخدمات والمزود كما كانت (عدا «2 فواتير»).",
          "في الإنجليزية الشاشات نفسها بالإنجليزية، والأعداد والتواريخ طبيعية («3 requests · 1 invoice» و«2 weeks ago»).",
          "المزود الذي يسجّل من الإنجليزية يحفظ مناطق الخدمة العربية نفسها كما من العربية.",
          "CI يشغّل lint:i18n وينجح.",
        ],
      },
      testScenarios: {
        en: [
          "In Arabic, compare with the current version as a company: قائمة العملاء (add an outside client, open a profile, add a note, a list and a status), فواتير الخدمات (open, mark paid, export).",
          "With individual-providers on, walk the provider sign-up to the review step.",
          "Turn on english-language (TESTERS), switch to English and do the same; note any Arabic left.",
          "Automated: the mobile tests and pnpm --filter buyootna lint:i18n.",
        ],
        ar: [
          "بالعربية قارن مع النسخة الحالية بحساب شركة: قائمة العملاء (أضف عميلاً خارجياً وافتح ملفاً وأضف ملاحظة وقائمة وحالة)، وفواتير الخدمات (افتح فاتورة وحدّدها مدفوعة وصدّرها).",
          "مع تفعيل individual-providers مرّ على تسجيل المزود حتى خطوة المراجعة.",
          "فعّل english-language (TESTERS) وبدّل إلى الإنجليزية وكرر الخطوات، وسجّل أي نص عربي باقٍ.",
          "آلياً: اختبارات التطبيق وpnpm --filter buyootna lint:i18n.",
        ],
      },
      updatedIn: "feat/i18n-app-text-clients",
    },
    {
      id: "mobile-app-text-service-catalogue",
      title: {
        en: "App text in English: specialties and request types everywhere they show",
        ar: "نصوص التطبيق بالإنجليزية: التخصصات وأنواع الطلبات أينما ظهرت",
      },
      priority: "P2",
      story: {
        en: "Phase 4 of Arabic + English, slice 6e. The services catalogue (33 specialties, about 290 request types) stays Arabic in shared/data, because those strings are what is saved, sent and matched; every one of them has its English in serviceCatalog.json. The screens that still showed the raw Arabic now show it through serviceName: a request's title and type (company requests, the reply sheet, the client's cards, my requests, the invoice's request link), the company's specialty (services, edit service, both invoice receipts, the provider summary on a request) and a company card's categories. Arabic reads exactly as before. lint:i18n also checks the chat components again. The switch stays behind the english-language flag.",
        ar: "المرحلة 4 من العربية + الإنجليزية، الجزء 6هـ. دليل الخدمات (33 تخصصاً ونحو 290 نوع طلب) يبقى بالعربية في shared/data، لأن هذه النصوص هي ما يُحفظ ويُرسل ويُطابق؛ ولكل منها إنجليزيته في serviceCatalog.json. والشاشات التي كانت تعرض العربية كما هي صارت تعرضها عبر serviceName: عنوان الطلب ونوعه (طلبات الشركة، ونافذة الرد، وبطاقات العميل، وطلباتي، وربط الفاتورة بطلب)، وتخصص الشركة (الخدمات، وتعديل الخدمة، وإيصالا الفاتورة، وملخص المزود في الطلب)، وتصنيفات بطاقة الشركة. والعربية كما كانت تماماً. وصار lint:i18n يفحص مكونات المحادثات من جديد. والتبديل ما زال خلف علم english-language.",
      },
      acceptanceCriteria: {
        en: [
          "In Arabic, request titles, specialties and company cards read exactly as before.",
          "In English they show in English, and a request sent from English still matches the same companies.",
          "CI runs lint:i18n and it passes.",
        ],
        ar: [
          "في العربية تظهر عناوين الطلبات والتخصصات وبطاقات الشركات كما كانت تماماً.",
          "في الإنجليزية تظهر بالإنجليزية، والطلب المرسل من الإنجليزية يطابق الشركات نفسها.",
          "CI يشغّل lint:i18n وينجح.",
        ],
      },
      testScenarios: {
        en: [
          "Turn on english-language (TESTERS) and switch to English: send a quote request (مجال التخصص + نوع الطلب), then as the company open its requests, reply, and link an invoice to the request.",
          "Switch back to Arabic and check the same request reads as before.",
          "Automated: the mobile tests and pnpm --filter buyootna lint:i18n.",
        ],
        ar: [
          "فعّل english-language (TESTERS) وبدّل إلى الإنجليزية: أرسل طلب عرض سعر (مجال التخصص + نوع الطلب)، ثم بحساب الشركة افتح طلباتها وردّ عليه واربط فاتورة بالطلب.",
          "ارجع إلى العربية وتأكد أن الطلب نفسه يظهر كما كان.",
          "آلياً: اختبارات التطبيق وpnpm --filter buyootna lint:i18n.",
        ],
      },
      updatedIn: "feat/i18n-app-text-data",
    },
    {
      id: "mobile-pdf-language",
      title: {
        en: "Settings › Invoice language: PDF invoices and statements in Arabic or English",
        ar: "الإعدادات › لغة الفواتير: الفواتير وكشوف الحساب PDF بالعربية أو الإنجليزية",
      },
      priority: "P2",
      story: {
        en: "Anyone can choose the language their PDF invoices and statements are made in (owner, 2026-12-21): Settings › «لغة الفواتير» offers the app's language (the default), Arabic or English. It covers a company's invoice to its client (save and share, and sharing right after issuing), the service-invoices statement and the subscription invoices and statement under More › Invoices. An English PDF is the same design mirrored left to right, with English labels, months, «KWD» after amounts, the warranty in months and the specialty or request type from the catalogue in English; the file name is English too. What people typed (names, items, project, location) is printed as typed. The choice takes effect on the next PDF, without a restart. The row is shown to everyone under Language, also while the english-language flag is off (owner, 2026-12-21); the app's own Language row still waits for the flag.",
        ar: "يمكن لأي مستخدم أن يختار لغة فواتيره وكشوف حسابه بصيغة PDF (المالك، 2026-12-21): الإعدادات › «لغة الفواتير» تعرض لغة التطبيق (الافتراضي) أو العربية أو الإنجليزية. ويشمل ذلك فاتورة الشركة لعميلها (الحفظ والمشاركة، والمشاركة بعد الإصدار مباشرة)، وكشف فواتير الخدمات، وفواتير الاشتراكات وكشفها في المزيد › الفواتير. والـPDF الإنجليزي هو التصميم نفسه معكوساً من اليسار إلى اليمين، بعناوين وأشهر إنجليزية و«KWD» بعد المبالغ، ومدة الكفالة بالأشهر، والتخصص أو نوع الطلب من الدليل بالإنجليزية؛ واسم الملف بالإنجليزية كذلك. وما كتبه المستخدمون (الأسماء والبنود والمشروع والموقع) يُطبع كما كُتب. ويسري الاختيار على الـPDF التالي دون إعادة تشغيل. والصف ظاهر للجميع تحت اللغة، حتى والعلم english-language مطفأ (المالك، 2026-12-21)؛ أما صف لغة التطبيق نفسه فما زال خلف العلم.",
      },
      acceptanceCriteria: {
        en: [
          "With the default (app language), an Arabic app makes exactly the PDFs it made before.",
          "With English chosen, every PDF is English and left to right; with Arabic chosen, Arabic even when the app is in English.",
          "The choice is kept after closing the app.",
        ],
        ar: [
          "مع الافتراضي (لغة التطبيق) يُنشئ التطبيق العربي ملفات PDF نفسها التي كان يُنشئها تماماً.",
          "باختيار الإنجليزية يكون كل PDF بالإنجليزية ومن اليسار إلى اليمين؛ وباختيار العربية يكون بالعربية حتى لو كان التطبيق بالإنجليزية.",
          "يبقى الاختيار بعد إغلاق التطبيق.",
        ],
      },
      testScenarios: {
        en: [
          "With english-language off, Settings shows لغة الفواتير (and no app Language row). Choose English; as a company, issue an invoice and share it, then save it from Clients › Invoices; as anyone, save an invoice and the statement from More › Invoices.",
          "Turn on english-language (TESTERS), switch the app to English, choose العربية and repeat; then choose لغة التطبيق and check the PDFs follow the app.",
          "Automated: invoicePdf.spec, pdfLanguage.spec and usePdfLanguageChoice.spec.",
        ],
        ar: [
          "والعلم english-language مطفأ، تظهر في الإعدادات لغة الفواتير (دون صف لغة التطبيق). اختر English؛ بحساب شركة أصدر فاتورة وشاركها، ثم احفظها من العملاء › الفواتير؛ وبأي حساب احفظ فاتورة والكشف من المزيد › الفواتير.",
          "فعّل english-language (TESTERS) وبدّل التطبيق إلى الإنجليزية واختر العربية وكرر ذلك؛ ثم اختر لغة التطبيق وتأكد أن الملفات تتبع التطبيق.",
          "آلياً: invoicePdf.spec وpdfLanguage.spec وusePdfLanguageChoice.spec.",
        ],
      },
      updatedIn: "feat/i18n-pdf-language",
    },
    {
      id: "mobile-rtl-text-alignment",
      title: {
        en: "Text that should start from the right does (RTL alignment fixed app-wide, and checked in CI)",
        ar: "النص الذي يجب أن يبدأ من اليمين يبدأ منه (إصلاح المحاذاة في التطبيق كله، وفحص تلقائي)",
      },
      priority: "P2",
      story: {
        en: "Owner: the invoice items table's headings started from the left, and other screens may do the same. The app is forced right-to-left, and React Native then swaps left and right on text (iOS and Android): «align right» puts text on the LEFT edge. Text inputs are not swapped. Every text that asked for «right» now asks for the start edge (32 places: contact numbers and email, the company sign-up location field, profile names, chat bubbles, search suggestions, error messages, headers…); input styles stay as they are. A check (pnpm --filter buyootna lint:rtl, also in CI) now fails on a new «right» alignment on text, so it can't come back.",
        ar: "المالك: عناوين جدول بنود الفاتورة كانت تبدأ من اليسار، وقد يحدث ذلك في شاشات أخرى. التطبيق مضبوط على اتجاه من اليمين لليسار، وفيه يعكس React Native اليمين واليسار في النصوص (iOS وAndroid): «محاذاة لليمين» تضع النص على اليسار. حقول الإدخال لا تُعكس. كل نص طلب «اليمين» صار يطلب بداية السطر (32 موضعاً: أرقام وبريد تواصل معنا، حقل موقع المقر في تسجيل الشركة، أسماء الملفات، فقاعات المحادثة، اقتراحات البحث، رسائل الأخطاء، العناوين…)، وأنماط الحقول كما هي. وفحص تلقائي (pnpm --filter buyootna lint:rtl، وفي CI) يرفض أي محاذاة «يمين» جديدة على نص حتى لا تعود.",
      },
      acceptanceCriteria: {
        en: [
          "المزيد › تواصل معنا: the numbers and the email sit on the right under their labels.",
          "Company sign-up step 2: «أين يقع مقر الشركة ؟» starts from the right.",
          "Form errors, chat attachment captions, search suggestions and profile names start from the right.",
          "Input fields (typing and placeholders) still start from the right.",
          "CI fails on a new text-right / textAlign 'right' on text.",
        ],
        ar: [
          "المزيد ← تواصل معنا: الأرقام والبريد على اليمين تحت عناوينها.",
          "تسجيل الشركة الخطوة 2: «أين يقع مقر الشركة ؟» يبدأ من اليمين.",
          "رسائل الأخطاء ونصوص المرفقات في المحادثة واقتراحات البحث وأسماء الملفات تبدأ من اليمين.",
          "حقول الإدخال (الكتابة والنص التوضيحي) ما زالت تبدأ من اليمين.",
          "CI يرفض أي text-right / textAlign 'right' جديد على نص.",
        ],
      },
      testScenarios: {
        en: [
          "On an iPhone and an Android phone, open تواصل معنا, sign up as a company (step 2), trigger a form error, search, and open a chat with an attachment caption.",
          "Automated: pnpm --filter buyootna lint:rtl.",
        ],
        ar: [
          "على iPhone وAndroid: افتح تواصل معنا، وسجّل شركة (الخطوة 2)، وأظهر خطأ نموذج، وابحث، وافتح محادثة فيها مرفق بنص.",
          "آلياً: pnpm --filter buyootna lint:rtl.",
        ],
      },
      updatedIn: "chore/rtl-align-check",
    },
    {
      id: "invoice-qa-share-download-digits",
      title: {
        en: "Invoices: share the PDF after issuing, «تحميل» on every invoice, items table from the right, «د.ك» after the number, English digits",
        ar: "الفواتير: مشاركة ملف PDF بعد الإصدار، و«تحميل» على كل فاتورة، وجدول البنود من اليمين، و«د.ك» بعد الرقم، وأرقام إنجليزية",
      },
      priority: "P1",
      story: {
        en: "Owner's QA after the invoice design release. (1) After «ارسال الفاتورة» the share sheet now carries the invoice's PDF (the design, as downloaded), not a text summary; the text is only a fallback if the PDF can't be made. (2) المزيد › الفواتير: every invoice has «تحميل», not only paid ones; an overdue one shows «ادفع الان» beside it. (3) اصدار فاتورة › بنود الفاتورة: the headings and the rows share the same column sizes, and البند starts from the right (the app is RTL, where React Native swaps left/right, so 'right' had sat at the left). (4) The client invoice PDF writes amounts as «4,500.000 د.ك» (the number, then د.ك). (5) Numbers are English digits whatever the keyboard: every numeric field (prices, quantities, phone numbers, OTP codes, areas, years, filters) and the form fields (except passwords) turn ٠-٩ / ۰-۹ into 0-9 as they are typed, the app's Arabic dates print 0-9, and the invoice PDFs print stored Arabic digits as English (a warranty of ١٥ reads «15 شهراً»). (6) An invoice due today reads «بانتظار الدفع»; «متأخرة» only once its due day has ended (Kuwait time), and a due date on the issue day is accepted.",
        ar: "ملاحظات المالك بعد إطلاق تصميم الفواتير. (1) بعد «ارسال الفاتورة» تُشارك الفاتورة كملف PDF (بالتصميم) بدل النص، والنص احتياطي فقط إن تعذر الملف. (2) المزيد ← الفواتير: «تحميل» على كل فاتورة وليس المدفوعة فقط، و«ادفع الان» بجانبه للمتأخرة. (3) اصدار فاتورة ← بنود الفاتورة: العناوين والصفوف بنفس أحجام الأعمدة، والبند يبدأ من اليمين. (4) فاتورة العميل PDF تكتب المبالغ «4,500.000 د.ك» (الرقم ثم د.ك). (5) الأرقام إنجليزية مهما كانت لغة لوحة المفاتيح: كل الحقول الرقمية (الأسعار والكميات والهواتف ورموز التحقق والمساحات والسنوات والفلاتر) وحقول النماذج (عدا كلمات المرور) تحوّل ٠-٩ إلى 0-9 عند الكتابة، وتواريخ التطبيق العربية بأرقام 0-9، وملفات الفواتير تطبع الأرقام العربية المخزنة بالإنجليزية (كفالة ١٥ تظهر «15 شهراً»). (6) الفاتورة المستحقة اليوم «بانتظار الدفع»، و«متأخرة» فقط بعد انتهاء يوم الاستحقاق (بتوقيت الكويت)، ويُقبل تاريخ استحقاق في يوم الإصدار.",
      },
      acceptanceCriteria: {
        en: [
          "Issue an invoice: the share sheet offers «فاتورة-INV-….pdf».",
          "المزيد › الفواتير: a pending invoice has «تحميل» and it downloads.",
          "بنود الفاتورة: البند and each item name start at the right edge; prices, quantities and totals sit under their headings.",
          "The downloaded client invoice reads «4,500.000 د.ك».",
          "With an Arabic keyboard, typing ١٥٠٠ in a price shows and saves 1500; a phone number typed in Arabic digits is accepted.",
          "An invoice due today reads «بانتظار الدفع», «متأخرة» the next day.",
        ],
        ar: [
          "أصدر فاتورة: نافذة المشاركة تعرض «فاتورة-INV-….pdf».",
          "المزيد ← الفواتير: الفاتورة المعلقة فيها «تحميل» وتُحمّل.",
          "بنود الفاتورة: البند وأسماء البنود تبدأ من الحافة اليمنى، والأرقام تحت عناوينها.",
          "فاتورة العميل المحمّلة تكتب «4,500.000 د.ك».",
          "بلوحة مفاتيح عربية، كتابة ١٥٠٠ في السعر تظهر وتُحفظ 1500؛ ورقم الهاتف بأرقام عربية يُقبل.",
          "الفاتورة المستحقة اليوم «بانتظار الدفع»، و«متأخرة» في اليوم التالي.",
        ],
      },
      testScenarios: {
        en: [
          "As a company, with the Arabic keyboard: اصدار فاتورة with a warranty of ١٥ and items priced in Arabic digits, send, share the PDF to WhatsApp and open it.",
          "المزيد › الفواتير as an individual: download a pending invoice.",
          "Automated: latinDigits.spec, invoicePdf.spec, InvoiceSteps.spec, invoices.spec, formsDismissKeyboard.spec; API: service-invoice.view.spec, company-invoices.service.spec.",
        ],
        ar: [
          "كشركة وبلوحة مفاتيح عربية: اصدار فاتورة بكفالة ١٥ وأسعار بأرقام عربية، أرسل وشارك الملف في واتساب وافتحه.",
          "المزيد ← الفواتير كفرد: حمّل فاتورة معلقة.",
          "آلياً: latinDigits.spec و invoicePdf.spec و InvoiceSteps.spec و invoices.spec و formsDismissKeyboard.spec؛ والـ API: service-invoice.view.spec و company-invoices.service.spec.",
        ],
      },
      updatedIn: "fix/invoice-qa",
    },
    {
      id: "invoice-pdf-design",
      title: {
        en: "Invoice PDFs follow the BUYOOTNA invoice design (statement and client invoice)",
        ar: "ملفات الفواتير PDF وفق تصميم فواتير بيوتنا (الكشف وفاتورة العميل)",
      },
      priority: "P1",
      story: {
        en: "The owner's invoice design (BUYOOTNA IVC1) replaces the plain PDFs. «كشف الفواتير» (المزيد › الفواتير, for individuals, companies and offices) and one invoice from it print on A4: the Buyootna logo top left, «بيوتنا | Buyootna — منصة بيوتنا العقارية» top right, «كشف تفصيلي بجميع الفواتير والاشتراكات / DETAILED BILLING STATEMENT», the report date, «الفترة» (first to last invoice) and «رقم التقرير» (RPT-year-number), three navy cards (إجمالي الفواتير, الفواتير المدفوعة, المبلغ الإجمالي), then a light row per invoice (رقم الفاتورة, الباقة, التفاصيل, المبلغ, التاريخ, الحالة) and «تم إنشاء هذا التقرير تلقائياً…». A company's client invoice (تحميل on an invoice, for the company and the client) prints on the design's shorter page: the issuing company's own logo top left (Buyootna's when it has none), the company top right with «تم إصدار الفاتورة عبر منصة بيوتنا | Buyootna», رقم الفاتورة / تاريخ الإصدار / تاريخ الاستحقاق / حالة الفاتورة beside اسم العميل / نوع العميل / الموقع / رقم العميل, then الخدمة الرئيسية, المشروع and مدة كفالة الخدمة, the items between the navy-and-gold bands with الخصم and الإجمالي المستحق, and «بيوتنا | Buyootna — منصة تجمع العقار والخدمات والفرص في مكان واحد.». Amounts show three decimals (600.000 د.ك). Both use Cairo and the faint logo pattern along the bottom of each page; everything is inside the file (works offline). The list of service invoices prints on the statement page. Lines an older invoice has no value for are left out.",
        ar: "تصميم الفواتير من المالك (BUYOOTNA IVC1) يحل محل ملفات PDF البسيطة. «كشف الفواتير» (المزيد ← الفواتير، للأفراد والشركات والمكاتب) وفاتورة واحدة منه تُطبع على A4: شعار بيوتنا أعلى اليسار، و«بيوتنا | Buyootna — منصة بيوتنا العقارية» أعلى اليمين، و«كشف تفصيلي بجميع الفواتير والاشتراكات / DETAILED BILLING STATEMENT»، وتاريخ التقرير و«الفترة» (من أول فاتورة لآخرها) و«رقم التقرير»، وثلاث بطاقات كحلية (إجمالي الفواتير، الفواتير المدفوعة، المبلغ الإجمالي)، ثم صف فاتح لكل فاتورة و«تم إنشاء هذا التقرير تلقائياً…». فاتورة الشركة للعميل (تحميل، للشركة والعميل) تُطبع على صفحة التصميم الأقصر: شعار الشركة المصدرة أعلى اليسار (وشعار بيوتنا إن لم يكن لها شعار)، والشركة أعلى اليمين مع «تم إصدار الفاتورة عبر منصة بيوتنا | Buyootna»، ورقم الفاتورة / تاريخ الإصدار / تاريخ الاستحقاق / حالة الفاتورة بجانب اسم العميل / نوع العميل / الموقع / رقم العميل، ثم الخدمة الرئيسية والمشروع ومدة كفالة الخدمة، والبنود بين الشريطين الكحلي والذهبي مع الخصم والإجمالي المستحق، و«بيوتنا | Buyootna — منصة تجمع العقار والخدمات والفرص في مكان واحد.». المبالغ بثلاث خانات عشرية (600.000 د.ك). كلاهما بخط Cairo ونقش الشعار الخفيف أسفل كل صفحة، وكل شيء داخل الملف (يعمل دون اتصال). وقائمة فواتير الخدمات تُطبع على صفحة الكشف. والسطور التي لا قيمة لها في فاتورة قديمة تُترك.",
      },
      acceptanceCriteria: {
        en: [
          "المزيد › الفواتير › export: the PDF matches the design's statement page (logo, header block, title, three cards, rows, footer, logo pattern).",
          "تحميل on a client invoice (company and client): the PDF matches the design's invoice page, with the client type, client number, status and, when set, the due date, project and location.",
          "Long statements continue on the next page with the pattern at the bottom of each.",
          "Arabic text and amounts read correctly (Cairo), also with no connection.",
        ],
        ar: [
          "المزيد ← الفواتير ← تصدير: الملف يطابق صفحة الكشف في التصميم.",
          "تحميل فاتورة عميل (الشركة والعميل): الملف يطابق صفحة الفاتورة في التصميم، مع نوع العميل ورقمه والحالة، وتاريخ الاستحقاق والمشروع والموقع عند وجودها.",
          "الكشف الطويل يكمل في الصفحة التالية والنقش أسفل كل صفحة.",
          "النص العربي والمبالغ صحيحة (Cairo)، حتى دون اتصال.",
        ],
      },
      testScenarios: {
        en: [
          "Export the statement as an individual, a company and an office; download one invoice; open the PDFs on iPhone and Android and compare with the design (BUYOOTNA IVC1 pages 1 and 5).",
          "As a company, issue an invoice with project, location and due date and download it; then download an older invoice (those lines absent).",
          "Automated: invoicePdf.spec.",
        ],
        ar: [
          "صدّر الكشف كفرد وشركة ومكتب، وحمّل فاتورة، وافتح الملفات على iPhone وAndroid وقارنها بالتصميم.",
          "كشركة، أصدر فاتورة بمشروع وموقع وتاريخ استحقاق وحمّلها؛ ثم حمّل فاتورة قديمة.",
          "آلياً: invoicePdf.spec.",
        ],
      },
      updatedIn: "feat/invoice-design",
    },
    {
      id: "mobile-map-figma-redesign",
      title: {
        en: "The map screen matches the design: pins, header, menus, cards and «إضافة»",
        ar: "شاشة الخريطة مطابقة للتصميم: الدبابيس والشريط والقوائم والبطاقات و«إضافة»",
      },
      priority: "P1",
      story: {
        en: "The map (/map, from home's map icon) is rebuilt to the Figma frames, with every icon taken from Figma. Header: the filter button on the left with a red count of the filters on, the بيع / ايجار / بدل / شركات tabs in a pill (the active one bold navy, underlined), and the list switch on the right (back to the list). Over the map: «المحافظة» and «المنطقة» chips, each opening a menu with «الكل» first; «المنطقة» stays grey until a governorate is chosen. The filter button opens the home filter sheet (فئة العقار, السعر, and on بدل الحالة and the years), which filters the pins; on شركات it opens «المحافظة». Pins: a white price pill under a navy stem («د.ك» and the amount) on بيع / ايجار, «بدل» under the swap arrows on بدل, and on شركات the company's round logo (or its name) over its real rating with a star (none before its first review). The tapped pin turns gold and bigger. Close pins group into navy circles reading «18+» («18+ شركة» on شركات); a tap zooms into them. A tap on a pin shows its card at the bottom, loaded from the listing or company itself (no placeholder text): photo on the right with «مميز» when featured, the price, the advertiser, the type and size, bedrooms and bathrooms (on بدل the request and required years), the address and the heart; for a company its logo, name, services, where it works and its completed projects. A tap on the card opens the ad or the company; a tap on the map closes it. With nothing in view, a card per tab says so («لا توجد عقارات للبيع في هذه المنطقة حالياً.» …) with «تعديل الفلاتر» and «عرض كل العقارات» (clears the filters). «إضافة» at the bottom left opens the same choices as the tab bar's «+» (إضافة إعلان / إضافة تنبيه / تقديم عرض سعر), or sign-in when signed out. Motion and look (feat/map-streets-motion): the base map is Mapbox Streets with Arabic labels; the map fades in once loaded; pins pop in with a short stagger and a tapped pin springs; a tap on a pin flies the camera so the pin sits in the clear area between the header and the card (never zooming out) and tilts the map 45° so the 3D buildings (shown from zoom 14.5, growing with the zoom) are seen; closing the card levels the map; a tap on a group flies into it; the cards slide up and slide away instead of popping. With Reduce Motion on, the camera jumps and nothing slides, pops or fades.",
        ar: "أُعيد بناء الخريطة (/map، من أيقونة الخريطة في الرئيسية) وفق إطارات Figma وكل الأيقونات من Figma. الشريط: زر الفلاتر على اليسار مع رقم أحمر لعدد الفلاتر المفعّلة، وتبويبات بيع / ايجار / بدل / شركات في كبسولة (النشط عريض كحلي وتحته خط)، وزر عرض القائمة على اليمين (رجوع للقائمة). فوق الخريطة: شريحتا «المحافظة» و«المنطقة»، كل منهما تفتح قائمة أولها «الكل»؛ و«المنطقة» رمادية حتى تُختار محافظة. زر الفلاتر يفتح نافذة فلاتر الرئيسية (فئة العقار، السعر، وفي البدل الحالة والسنوات) فتُصفّى الدبابيس؛ وفي الشركات يفتح «المحافظة». الدبابيس: كبسولة سعر بيضاء تحت ساق كحلية («د.ك» والمبلغ) في البيع والإيجار، و«بدل» تحت سهمي التبادل في البدل، وفي الشركات شعار الشركة الدائري (أو اسمها) فوق تقييمها الحقيقي بنجمة (لا تقييم قبل أول مراجعة). الدبوس المضغوط يصبح ذهبياً وأكبر. الدبابيس المتقاربة تتجمع في دوائر كحلية «18+» («18+ شركة» في الشركات)، والضغط عليها يقرّب. الضغط على دبوس يعرض بطاقته أسفل الشاشة محمّلة من الإعلان أو الشركة نفسها (بلا نص وهمي): الصورة على اليمين و«مميز» إن كان مميزاً، والسعر، والمعلن، والنوع والمساحة، والغرف والحمامات (وفي البدل سنتا الطلب والمطلوبة)، والعنوان والقلب؛ وللشركة شعارها واسمها وخدماتها ونطاقها ومشاريعها المكتملة. الضغط على البطاقة يفتح الإعلان أو الشركة؛ والضغط على الخريطة يغلقها. وإن لم يظهر شيء، تقول بطاقة لكل تبويب ذلك («لا توجد عقارات للبيع في هذه المنطقة حالياً.» …) مع «تعديل الفلاتر» و«عرض كل العقارات» (تمسح الفلاتر). «إضافة» أسفل اليسار يفتح نفس خيارات «+» في شريط التبويبات (إضافة إعلان / إضافة تنبيه / تقديم عرض سعر)، أو تسجيل الدخول لغير المسجّل. الحركة والمظهر (feat/map-streets-motion): الخريطة الأساسية Mapbox Streets بأسماء عربية؛ وتظهر الخريطة بتلاشٍ بعد التحميل؛ وتظهر الدبابيس بقفزة قصيرة متتالية ويقفز الدبوس المضغوط؛ والضغط على دبوس يحرّك الكاميرا ليستقر في المساحة الخالية بين الشريط والبطاقة (دون تصغير) ويميل الخريطة 45° فتظهر المباني ثلاثية الأبعاد (من تقريب 14.5 وتنمو مع التقريب)؛ وإغلاق البطاقة يعدّل الميل؛ والضغط على تجمع يطير إليه؛ وتنزلق البطاقات للأعلى وللخارج بدل الظهور المفاجئ. مع تفعيل «تقليل الحركة» تقفز الكاميرا ولا انزلاق ولا قفزات ولا تلاشٍ.",
      },
      acceptanceCriteria: {
        en: [
          "Each tab shows its pins as in the design: price pills, «بدل» pills, company logos with their rating; groups as «N+» («N+ شركة» on شركات).",
          "A company with no review shows no rating; one with reviews shows the same rating as its profile.",
          "Tapping a pin turns it gold and shows its real card; the card opens the ad / company; tapping the map closes it.",
          "«المحافظة» / «المنطقة» menus start with «الكل»; المنطقة lists the chosen governorate's areas.",
          "Filters from the filter button narrow the pins and the red count matches what is on.",
          "With no pins in view the tab's empty card shows; «عرض كل العقارات» clears every filter.",
          "«إضافة» opens إضافة إعلان / إضافة تنبيه / تقديم عرض سعر (sign-in when signed out).",
          "Street and area names on the map read in Arabic.",
          "Tapping a pin flies to it with the pin above the card, never zooming out, and tilts the map; tapping the map levels it again; a tap on a group flies into it at no tilt, centred.",
          "3D buildings appear from zoom 14.5 and grow as you zoom in; pins, labels and cards stay above them.",
          "Pins pop in; a new pin after a filter pops, existing ones do not re-pop; the card and the empty card slide in and out.",
          "Reduce Motion on: no pop, slide or fade, and the camera jumps to the pin/group.",
        ],
        ar: [
          "كل تبويب يعرض دبابيسه كما في التصميم: كبسولات السعر، كبسولات «بدل»، شعارات الشركات بتقييمها؛ والتجمعات «N+» («N+ شركة» في الشركات).",
          "الشركة بلا مراجعات لا يظهر لها تقييم؛ وذات المراجعات يظهر نفس تقييم ملفها.",
          "الضغط على دبوس يجعله ذهبياً ويعرض بطاقته الحقيقية؛ البطاقة تفتح الإعلان / الشركة؛ والضغط على الخريطة يغلقها.",
          "قائمتا «المحافظة» / «المنطقة» تبدآن بـ«الكل»؛ و«المنطقة» تعرض مناطق المحافظة المختارة.",
          "فلاتر زر الفلاتر تضيّق الدبابيس والرقم الأحمر يطابق المفعّل منها.",
          "بلا دبابيس في العرض تظهر بطاقة التبويب الفارغة؛ و«عرض كل العقارات» تمسح كل الفلاتر.",
          "«إضافة» يفتح إضافة إعلان / إضافة تنبيه / تقديم عرض سعر (وتسجيل الدخول لغير المسجّل).",
          "أسماء الشوارع والمناطق على الخريطة تظهر بالعربية.",
          "الضغط على دبوس يطير إليه فيظهر فوق البطاقة دون تصغير ويميل الخريطة؛ والضغط على الخريطة يعدّل الميل؛ والضغط على تجمع يطير إليه في المنتصف دون ميل.",
          "المباني ثلاثية الأبعاد تظهر من تقريب 14.5 وتنمو مع التقريب؛ والدبابيس والأسماء والبطاقات تبقى فوقها.",
          "الدبابيس تقفز عند ظهورها؛ والدبوس الجديد بعد فلتر يقفز دون إعادة قفز الباقي؛ والبطاقة والبطاقة الفارغة تنزلقان للداخل والخارج.",
          "مع «تقليل الحركة»: لا قفز ولا انزلاق ولا تلاشٍ، وتقفز الكاميرا إلى الدبوس/التجمع.",
        ],
      },
      testScenarios: {
        en: [
          "Home → map icon: compare each tab, a selected pin with its card, both menus, the empty card and the «إضافة» sheet with the Figma frames (3578:125732, 5210:104657, 5210:105514, 211:51067, 211:50938, 211:50645, 211:49972, 221:16943, 221:17068, 221:17091).",
          "Filter بيع by فئة شقة and a top price: fewer pins, count 2 on the button.",
          "On a phone: select pins in Kuwait City at zoom 14+ and check the pin lands above the card, the tilt, the 3D buildings, Arabic labels, and that a group opened after a select is not off-centre; close the card with a map tap (levels out).",
          "Device check: smoothness with ~120 pins and 3D buildings on a low-end Android (no clipping of pins, no dropped frames while tilting); then turn Reduce Motion on and repeat.",
          "Automated: MapOverlayUI.spec, MapPins.spec, MapBottom.spec, MapCardPresence.spec, mapMotion.spec; API: map.service.spec.",
        ],
        ar: [
          "الرئيسية ← أيقونة الخريطة: قارن كل تبويب، ودبوساً مختاراً مع بطاقته، والقائمتين، والبطاقة الفارغة، ونافذة «إضافة» بإطارات Figma.",
          "صفِّ البيع بفئة شقة وسعر أعلى: دبابيس أقل، والرقم 2 على الزر.",
          "على جهاز: اختر دبابيس في مدينة الكويت عند تقريب 14 فأكثر وتحقق من وقوع الدبوس فوق البطاقة والميل والمباني ثلاثية الأبعاد والأسماء العربية، وأن تجمعاً يُفتح بعد اختيار ليس مزاحاً عن المنتصف؛ وأغلق البطاقة بالضغط على الخريطة (يعتدل الميل).",
          "فحص جهاز: سلاسة الحركة مع نحو 120 دبوساً والمباني ثلاثية الأبعاد على أندرويد ضعيف (دون قص للدبابيس أو تقطّع أثناء الميل)؛ ثم فعّل «تقليل الحركة» وكرر.",
          "آلياً: MapOverlayUI.spec و MapPins.spec و MapBottom.spec و MapCardPresence.spec و mapMotion.spec؛ والـ API: map.service.spec.",
        ],
      },
      updatedIn: "feat/map-streets-motion",
    },
    {
      id: "logout-reopens-right-after-cancel",
      title: {
        en: "«تسجيل الخروج» opens the confirmation on the first tap, even right after «تراجع»",
        ar: "«تسجيل الخروج» يفتح التأكيد من أول ضغطة حتى بعد «تراجع» مباشرة",
      },
      priority: "P2",
      story: {
        en: "QA (Medium): after «تراجع» on the logout confirmation, tapping «تسجيل الخروج» again straight away did nothing; a second tap was needed. The sheet was still sliding away, and opening a closing sheet is ignored. LogoutBottomSheet (المزيد for individuals, companies and offices) now keeps a tap made while it is closing and opens as soon as it has closed — also when closed by a drag or a tap outside.",
        ar: "QA (متوسط): بعد «تراجع» في تأكيد تسجيل الخروج، الضغط على «تسجيل الخروج» مباشرة لم يفعل شيئاً وتحتاج ضغطة ثانية، لأن النافذة كانت ما زالت تُغلق. صارت تحفظ الضغطة أثناء الإغلاق وتُفتح فور انتهائه، في «المزيد» للأفراد والشركات والمكاتب.",
      },
      acceptanceCriteria: {
        en: [
          "Tap «تسجيل الخروج», «تراجع», then «تسجيل الخروج» at once — repeated several times: the confirmation opens on every first tap.",
          "«تسجيل الخروج» in the confirmation still logs out.",
        ],
        ar: [
          "اضغط «تسجيل الخروج» ثم «تراجع» ثم «تسجيل الخروج» فوراً عدة مرات: يُفتح التأكيد من أول ضغطة كل مرة.",
          "«تسجيل الخروج» في التأكيد ما زال يسجل الخروج.",
        ],
      },
      testScenarios: {
        en: [
          "As an individual, a company and an office: المزيد → the steps above, quickly.",
          "Automated: LogoutBottomSheet.spec (fails without the fix).",
        ],
        ar: [
          "كفرد وشركة ومكتب: المزيد ← الخطوات أعلاه بسرعة.",
          "آلياً: LogoutBottomSheet.spec.",
        ],
      },
      updatedIn: "fix/logout-sheet-reopen",
    },
    {
      id: "ota-back-to-1-7-0",
      title: {
        en: "Updates go to app 1.7.0 again while the 1.8.0 iOS build waits for Apple",
        ar: "التحديثات تُرسل إلى نسخة 1.7.0 مجدداً بينما ينتظر بناء iOS لنسخة 1.8.0 آبل",
      },
      priority: "P1",
      story: {
        en: "Owner: Apple has disabled the developer account's features, so the 1.8.0 iOS build can't be made; until it's restored, every OTA goes to 1.7.0. app.config.ts version 1.8.0 → 1.7.0 (runtimeVersion follows it, and release-ota.js reads it). Safe for 1.7.0: no native package was added since its build; the only native change (story video compression) runs only on binaries that report bitrateControl, and reel links need the new binary (on 1.7.0 the links keep opening the website). Pending fixes reach 1.7.0 users by OTA: chat avatar fallback on load error, the licence image *, the verification sheet resetting on close. Bump to 1.8.0 again right before its EAS builds.",
        ar: "المالك: عطّلت آبل خصائص حساب المطوّر فلا يمكن بناء iOS لنسخة 1.8.0؛ وحتى تُعاد تُرسل كل التحديثات إلى 1.7.0. رقم الإصدار من 1.8.0 إلى 1.7.0. آمن لنسخة 1.7.0: لم تُضف مكتبات أصلية منذ بنائها، وضغط الفيديو يعمل فقط على النسخ التي تدعمه، وروابط الريلز تحتاج النسخة الجديدة. وتصل الإصلاحات المعلقة لمستخدمي 1.7.0 بالتحديث. ويُرفع إلى 1.8.0 مجدداً قبل البناء.",
      },
      acceptanceCriteria: {
        en: [
          "release-ota.js targets runtime 1.7.0.",
          "1.7.0 users get the update: the licence image shows *, the verification sheet opens empty after closing, chat avatars fall back to the initial.",
        ],
        ar: [
          "سكربت التحديث يستهدف 1.7.0.",
          "يصل التحديث لمستخدمي 1.7.0: علامة * لصورة الرخصة، ونافذة التوثيق تُفتح فارغة، وصور المحادثات تعود للحرف الأول.",
        ],
      },
      testScenarios: {
        en: [
          "After the OTA, on a 1.7.0 phone: open طلب التوثيق, check the *, fill, close, reopen; story posting still works; a gallery video still posts as before.",
        ],
        ar: [
          "بعد التحديث على جهاز 1.7.0: افتح طلب التوثيق وتحقق من * واملأ وأغلق وأعد الفتح؛ ونشر القصص ما زال يعمل.",
        ],
      },
      updatedIn: "release/ota-back-to-1.7.0",
    },
    {
      id: "app-1-9-0-english",
      title: {
        en: "App 1.9.0: the native build that can run in English",
        ar: "نسخة 1.9.0: البناء الأصلي الذي يعمل بالإنجليزية",
      },
      priority: "P1",
      story: {
        en: "Owner: build 1.9.0 for English. The «اللغة» row in settings shows only on runtime 1.9 or later (ENGLISH_MIN_RUNTIME) with the english-language flag on, because 1.8.0's iOS startup forces right-to-left on every launch; 1.9.0's withRtlFlags plugin leaves a saved language alone. app.config.ts version 1.8.0 → 1.9.0 (runtimeVersion follows it, and release-ota.js reads it). Buyootna Beta 1.9.0 is built first for the real-phone test. Once main carries 1.9.0, its OTAs reach 1.9.0 installs only; 1.8.0 users get fixes through hotfix/* until 1.9.0 is in the stores. The production build and store submission each wait for the owner's instruction.",
        ar: "المالك: بناء 1.9.0 للإنجليزية. يظهر سطر «اللغة» في الإعدادات فقط على النسخة 1.9 فما بعد (ENGLISH_MIN_RUNTIME) والمفتاح english-language مفعّل، لأن تشغيل iOS في 1.8.0 يفرض الاتجاه من اليمين إلى اليسار في كل مرة؛ ومكوّن withRtlFlags في 1.9.0 يترك اللغة المحفوظة كما هي. رقم الإصدار من 1.8.0 إلى 1.9.0. تُبنى Buyootna Beta 1.9.0 أولاً للتجربة على جهاز حقيقي. وبعد أن يحمل main رقم 1.9.0 تصل تحديثاته إلى أجهزة 1.9.0 فقط، ويحصل مستخدمو 1.8.0 على الإصلاحات عبر hotfix/* حتى تصل 1.9.0 إلى المتاجر. وبناء الإنتاج والإرسال للمتجر كل منهما ينتظر تعليمات المالك.",
      },
      acceptanceCriteria: {
        en: [
          "On Buyootna Beta 1.9.0 with english-language on for you: Settings shows «اللغة» › English.",
          "Choose English: the app restarts left-to-right in English; force-quit and reopen: still English, no right-to-left flash.",
          "Switch back to العربية: right-to-left Arabic again, also after a force-quit.",
          "A fresh install opens in Arabic, right-to-left, from the first screen.",
          "On a 1.8.0 build the row stays hidden.",
        ],
        ar: [
          "على Buyootna Beta 1.9.0 والمفتاح english-language مفعّل لك: تعرض الإعدادات «اللغة» › English.",
          "اختر English: يعيد التطبيق التشغيل بالإنجليزية من اليسار إلى اليمين؛ وبعد الإغلاق التام وإعادة الفتح يبقى بالإنجليزية دون وميض.",
          "عد إلى العربية: من اليمين إلى اليسار مجدداً، وبعد الإغلاق التام أيضاً.",
          "التثبيت الجديد يفتح بالعربية من اليمين إلى اليسار من أول شاشة.",
          "على بناء 1.8.0 يبقى السطر مخفياً.",
        ],
      },
      testScenarios: {
        en: [
          "Install Buyootna Beta 1.9.0 on an iPhone (TestFlight) and an Android phone (APK); go through the criteria above on both.",
          "Automated: appConfig.spec.ts snapshot (version 1.9.0) and i18n.spec.ts (englishSupported by runtime).",
        ],
        ar: [
          "ثبّت Buyootna Beta 1.9.0 على آيفون (TestFlight) وأندرويد (APK) وتحقق من المعايير أعلاه على الاثنين.",
          "آلياً: لقطة appConfig.spec.ts (الإصدار 1.9.0) وi18n.spec.ts (englishSupported حسب النسخة).",
        ],
      },
      updatedIn: "chore/mobile-1.9.0",
    },
    {
      id: "chat-avatar-initial-not-grey",
      title: {
        en: "Chats: a user without a photo shows their name's initial, not a grey circle",
        ar: "المحادثات: المستخدم بلا صورة يظهر بأول حرف من اسمه لا بدائرة رمادية",
      },
      priority: "P2",
      story: {
        en: "QA (Low): in Chats, some users without a profile picture showed a plain grey circle, while More and their Profile show the initial of their name. Older accounts still have the app's old stand-in picture (https://via.placeholder.com/…) saved on the account; that site no longer serves it, and Chats fell back to the account's picture while the profile reads the profile's own (empty). The API's chat display now skips that stand-in (core/utils/avatar realPhoto, also used by profile saves), so the app gets 'no photo' and draws the initial — for every app version, by CD. The app's chat row also refuses the stand-in and, if any photo fails to load, shows the initial instead of grey.",
        ar: "QA (منخفض): في المحادثات كان بعض المستخدمين بلا صورة يظهرون بدائرة رمادية، بينما يظهر أول حرف من اسمهم في «المزيد» وفي الملف الشخصي. الحسابات القديمة ما زالت تحفظ صورة بديلة قديمة (via.placeholder.com) لم تعد تعمل. صار الخادم يتجاهلها في المحادثات فيرسم التطبيق الحرف الأول — لكل نسخ التطبيق. كما يرفضها صف المحادثة، وإذا تعذر تحميل أي صورة يظهر الحرف بدل الرمادي.",
      },
      acceptanceCriteria: {
        en: [
          "A chat with a user who has no photo shows the initial of their name in the gold circle, as in More / Profile.",
          "A user with a photo still shows the photo.",
        ],
        ar: [
          "المحادثة مع مستخدم بلا صورة تُظهر أول حرف من اسمه في الدائرة الذهبية كما في «المزيد» والملف الشخصي.",
          "المستخدم الذي لديه صورة تظهر صورته.",
        ],
      },
      testScenarios: {
        en: [
          "Open Chats with an older account that never set a photo; compare with its profile.",
          "Automated: chat-participant-display.service.spec, core/utils/avatar.spec, ChatListItem.spec.",
        ],
        ar: [
          "افتح المحادثات مع حساب قديم لم يضع صورة وقارنها بملفه.",
          "آلياً: chat-participant-display.service.spec وavatar.spec وChatListItem.spec.",
        ],
      },
      updatedIn: "fix/chat-avatar-initial",
    },
    {
      id: "reel-links-open-app",
      title: {
        en: "App 1.8.0: a shared reel link (buyootna.cloud/reels/…) opens the reel in the app",
        ar: "نسخة 1.8.0: رابط الريل المشارك (buyootna.cloud/reels/…) يفتح الريل في التطبيق",
      },
      priority: "P2",
      story: {
        en: "Owner: add reel links to 1.8.0. A shared https://buyootna.cloud/reels/<id> used to open the website, whose «فتح في التطبيق» then opened the app. With the app installed (1.8.0 on) it now opens the reel straight in the app. iOS: associatedDomains applinks:buyootna.cloud; Android: a verified https intent filter for /reels/. The app's +native-intent sends it to /reels?startId=<id> (the screen the site's button opens). The landing site serves /.well-known/apple-app-site-association and /.well-known/assetlinks.json (JSON). Without the app, or on 1.7.0, the link opens the website as before. Reels screens are untouched.",
        ar: "المالك: إضافة روابط الريلز إلى 1.8.0. كان رابط الريل المشارك يفتح الموقع ثم «فتح في التطبيق». مع وجود التطبيق (1.8.0 فما بعد) صار يفتح الريل مباشرة في التطبيق. على iOS عبر associatedDomains، وعلى أندرويد عبر رابط https موثّق لمسار /reels/. ويوجّهه التطبيق إلى /reels?startId=<id>. ويقدّم الموقع ملفي التحقق في /.well-known. ودون التطبيق أو على 1.7.0 يفتح الرابط الموقع كما كان. شاشات الريلز دون تغيير.",
      },
      acceptanceCriteria: {
        en: [
          "On 1.8.0 (iPhone and Android): tapping a buyootna.cloud/reels/<id> link in WhatsApp opens that reel in the app.",
          "Without the app, the same link opens the reel's web page.",
          "https://buyootna.cloud/.well-known/apple-app-site-association and /.well-known/assetlinks.json return JSON.",
        ],
        ar: [
          "على 1.8.0 (آيفون وأندرويد): الضغط على رابط ريل في واتساب يفتح الريل في التطبيق.",
          "دون التطبيق يفتح الرابط صفحة الريل في الموقع.",
          "ملفا التحقق في /.well-known يعيدان JSON.",
        ],
      },
      testScenarios: {
        en: [
          "Send a reel link to yourself on WhatsApp; tap it on a 1.8.0 iPhone and Android phone; tap it on a phone without the app.",
          "Automated: src/app/__tests__/native-intent.spec.ts; landing build lists both /.well-known routes.",
        ],
        ar: [
          "أرسل رابط ريل لنفسك في واتساب واضغطه على آيفون وأندرويد بنسخة 1.8.0، وعلى جهاز دون التطبيق.",
          "آلياً: native-intent.spec وبناء الموقع يعرض المسارين.",
        ],
      },
      updatedIn: "feat/reel-links-open-app",
    },
    {
      id: "app-1-8-0-build",
      title: {
        en: "App 1.8.0: a new store build (turns on story video compression)",
        ar: "نسخة التطبيق 1.8.0: إصدار جديد في المتاجر (يفعّل ضغط فيديو القصص)",
      },
      priority: "P1",
      story: {
        en: "Owner: start the 1.8.0 build. app.config.ts version 1.7.0 → 1.8.0 (MINOR: new functionality, backward compatible; runtimeVersion follows it). The binary carries the story video editor's compression (bitrateControl), so gallery story videos are compressed on the phone (story-video-compress-1-8-0). Built with eas build --profile production (build numbers auto-increment remotely). From this commit on, OTAs from main reach 1.8.0 only; until the stores approve it, an urgent 1.7.0 fix is published from a commit before this bump.",
        ar: "المالك: بدء بناء 1.8.0. رقم الإصدار في app.config.ts من 1.7.0 إلى 1.8.0 (MINOR: خصائص جديدة متوافقة؛ ويتبعه runtimeVersion). يحمل التطبيق ضغط فيديو القصص على الجهاز. يُبنى بـ eas build --profile production. ومن هذا التعديل تصل التحديثات من main إلى 1.8.0 فقط؛ وحتى موافقة المتاجر يُنشر أي إصلاح عاجل لـ 1.7.0 من تعديل قبل هذا الرفع.",
      },
      acceptanceCriteria: {
        en: [
          "The iOS and Android builds finish on EAS as 1.8.0.",
          "Installed from TestFlight / Play internal testing, the app opens and shows 1.8.0.",
          "Story video compression works (see story-video-compress-1-8-0).",
        ],
        ar: [
          "ينتهي بناء iOS وأندرويد على EAS بإصدار 1.8.0.",
          "بعد التثبيت من TestFlight أو الاختبار الداخلي في Play يفتح التطبيق ويظهر 1.8.0.",
          "ضغط فيديو القصص يعمل.",
        ],
      },
      testScenarios: {
        en: [
          "Install the 1.8.0 build on an iPhone and an Android phone; smoke-test login, home, stories, chat; post a 4K gallery video story.",
        ],
        ar: [
          "ثبّت نسخة 1.8.0 على آيفون وأندرويد؛ جرّب الدخول والرئيسية والقصص والمحادثات؛ انشر قصة فيديو 4K من المعرض.",
        ],
      },
      updatedIn: "release/app-1.8.0",
    },
    {
      id: "story-video-compress-1-8-0",
      title: {
        en: "App 1.8.0: story videos from the gallery are compressed on the phone (720p, 2.5 Mbps) after «نشر»",
        ar: "نسخة 1.8.0: فيديو القصة من المعرض يُضغط على الجهاز (720p، 2.5 ميغابت) بعد «نشر»",
      },
      priority: "P1",
      story: {
        en: "Owner: compress story videos before upload (plan approved 2026-11-25, part B). Our own native module (modules/story-video-editor) gains a bitrate: iOS re-encodes with AVAssetReader/AVAssetWriter, Android asks Media3's encoder for it. A gallery video heavier than 3.5 Mbps is re-encoded to H.264 720p at 2.5 Mbps with 128 kbps AAC (about 19 MB a minute; Android used to upload the original, often 4K). On iOS the picker now hands over the original, so a video is encoded once. «نشر» closes the composer at once: «قصتك» shows «جاري التجهيز…» while it compresses, then the upload %. A failed compression shows as «تعذر النشر» with why; a retry after a failed upload doesn't compress again. App 1.7.0 builds (no bitrateControl) keep today's behaviour exactly. Reels are untouched.",
        ar: "المالك: ضغط فيديو القصص قبل الرفع (الجزء الثاني من الخطة). وحدتنا الأصلية لتحرير الفيديو صارت تقبل معدل البت: على iOS بإعادة الترميز، وعلى أندرويد عبر Media3. فيديو المعرض الأثقل من 3.5 ميغابت يُعاد ترميزه إلى H.264 بدقة 720p ومعدل 2.5 ميغابت مع صوت AAC (نحو 19 ميغابايت للدقيقة؛ أندرويد كان يرفع الأصل وغالباً 4K). على iOS يسلّم المعرض الأصل فيُرمَّز الفيديو مرة واحدة. «نشر» يغلق الشاشة فوراً و«قصتك» تعرض «جاري التجهيز…» أثناء الضغط ثم نسبة الرفع. فشل الضغط يظهر «تعذر النشر» مع السبب، وإعادة المحاولة بعد فشل الرفع لا تضغط مرة أخرى. نسخة 1.7.0 تبقى كما هي، والريلز دون تغيير.",
      },
      acceptanceCriteria: {
        en: [
          "On 1.8.0: a 60 s 4K gallery video posts as about 19 MB, upright, with sound, on iPhone and Android.",
          "The composer closes at once; «قصتك» shows «جاري التجهيز…», then the %, then the story.",
          "A light video (under 3.5 Mbps) is sent as it is.",
          "On 1.7.0 nothing changes.",
        ],
        ar: [
          "على 1.8.0: فيديو 4K مدته 60 ثانية من المعرض يُنشر بنحو 19 ميغابايت، معتدلاً ومع الصوت، على آيفون وأندرويد.",
          "الشاشة تُغلق فوراً و«قصتك» تعرض «جاري التجهيز…» ثم النسبة ثم القصة.",
          "الفيديو الخفيف (أقل من 3.5 ميغابت) يُرسل كما هو.",
          "على 1.7.0 لا يتغير شيء.",
        ],
      },
      testScenarios: {
        en: [
          "Real phones on a 1.8.0 build: portrait and landscape 4K clips, a muted one, a trimmed one; check size, orientation, sound, time.",
          "Automated: videoEditor.spec (needsEncode), StoryComposer.spec (compression on 1.8.0), storyUploadStore.spec (preparing, retry), StoryTray.spec.",
        ],
        ar: [
          "على أجهزة حقيقية بنسخة 1.8.0: مقاطع 4K طولية وعرضية، ومقطع بلا صوت، ومقطع مقصوص؛ تحقق من الحجم والاتجاه والصوت والوقت.",
          "آلياً: videoEditor.spec وStoryComposer.spec وstoryUploadStore.spec وStoryTray.spec.",
        ],
      },
      updatedIn: "feat/story-video-compress",
    },
    {
      id: "ota-auto-reload",
      title: {
        en: "Updates: the app restarts itself into a downloaded update (launch, and return after 10+ minutes)",
        ar: "التحديثات: التطبيق يعيد تشغيل نفسه على التحديث المحمّل (عند الفتح، وعند العودة بعد 10 دقائق أو أكثر)",
      },
      priority: "P1",
      story: {
        en: "Owner: after an update downloads, the app should restart into it, not wait for the user to close and reopen it. On launch, after «جاري تحميل التحديث… NN%», the screen shows «جاري تطبيق التحديث…» and, once settled, the app restarts behind a navy screen and opens home on the new update. Back in the app after 10+ minutes away, it checks and downloads silently, and restarts the same way if the update is ready within 8 seconds. It never restarts while a text field is focused, during checkout or payment, or during a story upload; then the update waits for the next return or launch. An earlier version restarted during the first launch moment and crashed on open (commit 09e8a363). So it now waits for the screen to settle, and a phone where a restart didn't come back stops restarting by itself (reported to Sentry) and goes back to applying updates on its next cold start. The first OTA carrying this still needs one manual restart.",
        ar: "المالك: بعد تحميل التحديث يجب أن يعيد التطبيق تشغيل نفسه عليه، لا أن ينتظر المستخدم ليغلقه ويفتحه. عند الفتح، بعد «جاري تحميل التحديث… NN%» تعرض الشاشة «جاري تطبيق التحديث…» ثم يعيد التطبيق تشغيل نفسه خلف شاشة كحلية ويفتح الرئيسية على التحديث الجديد. وعند العودة إلى التطبيق بعد 10 دقائق أو أكثر يتحقق ويحمّل بصمت، ويعيد التشغيل بالطريقة نفسها إن جهز التحديث خلال 8 ثوانٍ. ولا يعيد التشغيل أبداً وحقل نص مفتوح للكتابة، ولا أثناء الدفع، ولا أثناء رفع قصة؛ فينتظر التحديث العودة التالية أو الفتح التالي. نسخة سابقة كانت تعيد التشغيل في أول لحظة من الفتح فتعطّل التطبيق (commit 09e8a363)، لذلك صار ينتظر استقرار الشاشة، والجهاز الذي لم يعد فيه التشغيل يتوقف عن إعادة التشغيل تلقائياً (ويُبلَّغ Sentry) ويعود لتطبيق التحديث عند الفتح التالي. وأول تحديث يحمل هذا يحتاج إعادة تشغيل يدوية مرة واحدة.",
      },
      acceptanceCriteria: {
        en: [
          "Launch with a new update: «جاري تحميل التحديث… NN%», then «جاري تطبيق التحديث…», then home on the new update (المزيد › عن بيوتنا shows its id), with no crash, on iOS and Android.",
          "Launch with no update: nothing different from a normal launch.",
          "Back after 10+ minutes with a new update: the app restarts behind the navy screen within seconds; after a shorter time away, nothing happens.",
          "No restart while typing in a field, on checkout or payment, or while a story uploads.",
        ],
        ar: [
          "الفتح مع تحديث جديد: «جاري تحميل التحديث… NN%» ثم «جاري تطبيق التحديث…» ثم الرئيسية على التحديث الجديد (المزيد › عن بيوتنا تعرض رقمه) دون تعطّل، على iOS وأندرويد.",
          "الفتح دون تحديث: لا شيء مختلف عن الفتح العادي.",
          "العودة بعد 10 دقائق أو أكثر مع تحديث جديد: يعيد التطبيق تشغيل نفسه خلف الشاشة الكحلية خلال ثوانٍ؛ وبعد غياب أقصر لا يحدث شيء.",
          "لا إعادة تشغيل أثناء الكتابة في حقل، أو في الدفع، أو أثناء رفع قصة.",
        ],
      },
      testScenarios: {
        en: [
          "Beta, iOS and Android: install this OTA and restart once by hand. Publish a second small Beta OTA; open the app and watch it apply and restart by itself.",
          "Leave the app in the background 10+ minutes, publish a third Beta OTA, return: it restarts. Repeat with a text field focused: no restart.",
          "Check Sentry for 'OTA auto-reload' messages or reload errors.",
          "Automated: otaReload.spec (reload, guard), useOtaResumeReload.spec (10 min, 8 s, focused input, payment, upload), updateGate.spec (launch).",
        ],
        ar: [
          "Beta على iOS وأندرويد: ثبّت هذا التحديث وأعد التشغيل يدوياً مرة. انشر تحديث Beta صغيراً ثانياً؛ افتح التطبيق وراقبه يطبّقه ويعيد التشغيل وحده.",
          "اترك التطبيق في الخلفية 10 دقائق أو أكثر، انشر تحديث Beta ثالثاً، ثم عد: يعيد التشغيل. كرّر وحقل نص مفتوح: لا إعادة تشغيل.",
          "تحقق في Sentry من رسائل 'OTA auto-reload' أو أخطاء إعادة التشغيل.",
          "آلياً: otaReload.spec وuseOtaResumeReload.spec وupdateGate.spec.",
        ],
      },
      updatedIn: "feat/ota-auto-reload",
    },
    {
      id: "story-video-size-and-upload-progress",
      title: {
        en: "Story video: its upload size before «نشر», and the upload % in the studio after (WhatsApp style)",
        ar: "فيديو القصة: حجم الرفع قبل «نشر»، ونسبة الرفع في الاستوديو بعده (مثل واتساب)",
      },
      priority: "P1",
      story: {
        en: "Owner: show how big a story video uploads, as WhatsApp does, and the upload percentage after «نشر». In the composer, the trim bar now reads «0:00 - 0:20 • 4.8 MB»: about what the kept part uploads, updated as the handles move and sound is turned off. On 1.8.0 a re-encoded video counts at 2.5 Mbps video + 128 kbps sound (never more than its share of the source); a video light enough to go as it is shows its own size; a build that only cuts shows its share of the source. A build without the trimmer shows the file's size alone. After «نشر», companies and offices land on their home's «الاستوديو»: the «الآن» row now shows the story being posted right after «قصة جديدة», over its picture: «جاري التجهيز…» while the video is compressed, then «NN%» with a bar and «جاري النشر…», until the live story takes its place. Before this the progress was only drawn in a tray that no screen showed, so nothing was visible. A failed post shows «تعذر النشر»; tapping it offers «إعادة المحاولة» or «حذف». Reels are unchanged.",
        ar: "المالك: إظهار حجم رفع فيديو القصة كما في واتساب، ونسبة الرفع بعد «نشر». في شاشة الإنشاء يعرض شريط القص الآن «0:00 - 0:20 • 4.8 MB»: نحو حجم الجزء المحفوظ عند الرفع، ويتغير مع تحريك المقابض وإيقاف الصوت. على 1.8.0 يُحسب الفيديو المعاد ترميزه بمعدل 2.5 ميغابت للصورة و128 كيلوبت للصوت (ولا يزيد عن نصيبه من الأصل)؛ والفيديو الخفيف الذي يُرسل كما هو يعرض حجمه؛ والنسخة التي تقص فقط تعرض نصيبه من الأصل. والنسخة دون أداة القص تعرض حجم الملف وحده. وبعد «نشر» تصل الشركات والمكاتب إلى «الاستوديو» في رئيستها: صف «الآن» يعرض القصة الجاري نشرها بعد «قصة جديدة» مباشرة فوق صورتها: «جاري التجهيز…» أثناء ضغط الفيديو، ثم «NN%» مع شريط و«جاري النشر…»، حتى تحل القصة المنشورة مكانها. قبل ذلك كانت النسبة مرسومة في شريط لا تعرضه أي شاشة فلم يظهر شيء. والنشر الفاشل يعرض «تعذر النشر»، والضغط عليه يعرض «إعادة المحاولة» أو «حذف». الريلز دون تغيير.",
      },
      acceptanceCriteria: {
        en: [
          "Pick a long gallery video: the trim bar shows the times then «• NN MB»; shortening the part lowers it, muting lowers it a little.",
          "On 1.8.0, a 60 s 4K video shows about 19 MB, and a light 20 s clip shows its own size.",
          "After «نشر», the studio's «الآن» row shows the post right after «قصة جديدة»: «جاري التجهيز…», then the percentage rising to 100%, then the live story.",
          "A failed post shows «تعذر النشر»; tapping it opens the story, with «إعادة المحاولة» (posts again) and «حذف» (removes it) (story-open-while-posting).",
        ],
        ar: [
          "اختر فيديو طويلاً من المعرض: شريط القص يعرض الوقت ثم «• NN MB»؛ تقصير الجزء يخفضه، وإيقاف الصوت يخفضه قليلاً.",
          "على 1.8.0 يعرض فيديو 4K مدته 60 ثانية نحو 19 ميغابايت، ومقطع خفيف مدته 20 ثانية حجمه نفسه.",
          "بعد «نشر» يعرض صف «الآن» في الاستوديو المنشور بعد «قصة جديدة» مباشرة: «جاري التجهيز…» ثم النسبة حتى 100% ثم القصة المنشورة.",
          "النشر الفاشل يعرض «تعذر النشر»؛ والضغط عليه يفتح القصة مع «إعادة المحاولة» (ينشر من جديد) و«حذف» (يزيلها).",
        ],
      },
      testScenarios: {
        en: [
          "As a company and as an office on Beta: post a long 4K video trimmed to 30 s, watch the size while trimming, then the studio card through to the live story.",
          "Turn on airplane mode during the upload: «تعذر النشر»; turn it off, tap it › إعادة المحاولة: it posts.",
          "Automated: videoEditor.spec (size estimate, MB), StoryComposer.spec (size shown with and without the trimmer, compressed), StudioUploadCard.spec (%, preparing, opens the story).",
        ],
        ar: [
          "كشركة وكمكتب على نسخة Beta: انشر فيديو 4K طويلاً مقصوصاً إلى 30 ثانية، وراقب الحجم أثناء القص، ثم بطاقة الاستوديو حتى القصة المنشورة.",
          "شغّل وضع الطيران أثناء الرفع: «تعذر النشر»؛ أوقفه واضغطها › إعادة المحاولة: تُنشر.",
          "آلياً: videoEditor.spec (تقدير الحجم والميغابايت)، StoryComposer.spec (الحجم مع أداة القص ودونها ومع الضغط)، StudioUploadCard.spec (النسبة والتجهيز وفتح القصة).",
        ],
      },
      updatedIn: "feat/story-open-while-uploading",
    },
    {
      id: "story-open-while-posting",
      title: {
        en: "A story opens while it posts (WhatsApp style), and a failed post says why in Arabic",
        ar: "القصة تُفتح أثناء نشرها (مثل واتساب)، والنشر الفاشل يوضح السبب بالعربية",
      },
      priority: "P1",
      story: {
        en: "Owner: open the story while it's uploading, as WhatsApp does. Tapping the post's card in the studio's «الآن», or «قصتك» in the stories tray, while it is being prepared, uploaded or has failed opens it full screen: the photo or video from the phone (the video loops), its caption, a progress bar, and where it is — «جاري التجهيز…», «جاري النشر… NN%» or «تعذر النشر». Once posted it turns into the live story in the viewer; a failed one shows why with «إعادة المحاولة» and «حذف» (deleting closes it). QA: a server fault showed «Internal server error» in English; it now reads «تعذر نشر القصة، حاول مرة أخرى».",
        ar: "المالك: فتح القصة أثناء رفعها كما في واتساب. الضغط على بطاقة المنشور في «الآن» بالاستوديو، أو على «قصتك» في شريط القصص، أثناء التجهيز أو الرفع أو بعد الفشل يفتحها بملء الشاشة: الصورة أو الفيديو من الهاتف (الفيديو يتكرر)، ونصها، وشريط التقدم، وحالتها — «جاري التجهيز…» أو «جاري النشر… NN%» أو «تعذر النشر». وبعد النشر تصبح القصة المنشورة في العارض؛ والفاشلة توضح السبب مع «إعادة المحاولة» و«حذف» (الحذف يغلقها). QA: خطأ الخادم كان يظهر «Internal server error» بالإنجليزية؛ صار «تعذر نشر القصة، حاول مرة أخرى».",
      },
      acceptanceCriteria: {
        en: [
          "While posting, tapping the studio card or «قصتك» opens the story full screen with its media and caption.",
          "The status follows the post: «جاري التجهيز…», then «جاري النشر… NN%» with the bar, then the live story opens in its place.",
          "Failed: the reason, «إعادة المحاولة» posts again, «حذف» removes it and closes.",
          "✕ closes it; posting carries on.",
          "A server error reads «تعذر نشر القصة، حاول مرة أخرى», never English.",
        ],
        ar: [
          "أثناء النشر، الضغط على بطاقة الاستوديو أو «قصتك» يفتح القصة بملء الشاشة بوسائطها ونصها.",
          "الحالة تتبع النشر: «جاري التجهيز…» ثم «جاري النشر… NN%» مع الشريط ثم تُفتح القصة المنشورة مكانها.",
          "عند الفشل: السبب، و«إعادة المحاولة» تنشر من جديد، و«حذف» يزيلها ويغلق.",
          "✕ يغلقها؛ ويستمر النشر.",
          "خطأ الخادم يظهر «تعذر نشر القصة، حاول مرة أخرى» وليس بالإنجليزية.",
        ],
      },
      testScenarios: {
        en: [
          "As a company on Beta: post a video, tap the studio card at once: «جاري التجهيز…», then the %; wait: the live story replaces it.",
          "Post a photo with a caption, open it from «قصتك» in the home tray; close with ✕ and reopen.",
          "Airplane mode during the upload: «تعذر النشر» with the reason; retry after turning it off; and delete another.",
          "Automated: PendingStoryPreview.spec, StudioUploadCard.spec, StoryTray.spec, publishStory.spec (server error message).",
        ],
        ar: [
          "كشركة على Beta: انشر فيديو واضغط بطاقة الاستوديو فوراً: «جاري التجهيز…» ثم النسبة؛ انتظر: تحل القصة المنشورة محلها.",
          "انشر صورة بنص وافتحها من «قصتك» في الرئيسية؛ أغلقها بـ✕ وأعد فتحها.",
          "وضع الطيران أثناء الرفع: «تعذر النشر» مع السبب؛ أعد المحاولة بعد إيقافه؛ واحذف أخرى.",
          "آلياً: PendingStoryPreview.spec وStudioUploadCard.spec وStoryTray.spec وpublishStory.spec.",
        ],
      },
      updatedIn: "feat/story-open-while-uploading",
    },
    {
      id: "story-camera-bitrate",
      title: {
        en: "Story videos from the in-app camera are recorded at 2.5 Mbps: about 3× smaller, faster to post",
        ar: "فيديو القصة من كاميرا التطبيق يُسجَّل بمعدل 2.5 ميغابت: أصغر بنحو 3 مرات وأسرع في النشر",
      },
      priority: "P1",
      story: {
        en: "Owner: compress story videos (step 1 of the 1.8.0 plan, shipped now by OTA). The story camera recorded 720p at the phone's own bitrate (about 6–12 Mbps, 45–90 MB a minute). It now records 720p at 2.5 Mbps (about 19 MB a minute) — WhatsApp-like quality on a phone screen. iOS applies a camera bitrate only with a named codec, so recordings are H.264 (every phone plays it). Reels use the same camera but pass no bitrate, so they are unchanged. Gallery videos are compressed in the next app build (1.8.0).",
        ar: "المالك: ضغط فيديو القصص (الخطوة الأولى من خطة 1.8.0، تصل الآن بتحديث). كانت كاميرا القصة تسجّل 720p بمعدل الجهاز (6–12 ميغابت تقريباً، 45–90 ميغابايت للدقيقة). صارت تسجّل 720p بمعدل 2.5 ميغابت (نحو 19 ميغابايت للدقيقة) بجودة مثل واتساب على شاشة الجوال. على iOS يُطبَّق المعدل مع ترميز H.264 الذي تعرضه كل الأجهزة. الريلز تستخدم الكاميرا نفسها دون تغيير. وفيديو المعرض يُضغط في نسخة التطبيق القادمة 1.8.0.",
      },
      acceptanceCriteria: {
        en: [
          "A 30 s story recorded with the in-app camera is about 10 MB (was about 25–45 MB) and still looks sharp.",
          "It plays on iPhone and Android with sound.",
          "Reel recordings are unchanged.",
        ],
        ar: [
          "قصة 30 ثانية من كاميرا التطبيق حجمها نحو 10 ميغابايت (كانت 25–45) وما زالت واضحة.",
          "تعمل على آيفون وأندرويد مع الصوت.",
          "تسجيل الريلز دون تغيير.",
        ],
      },
      testScenarios: {
        en: [
          "Record a 30 s story on an iPhone and an Android phone; post; watch on the other phone.",
          "Automated: useStoryCamera.spec (codec on iOS, none on Android, none without a bitrate), StoryComposer.spec (2.5 Mbps).",
        ],
        ar: [
          "سجّل قصة 30 ثانية على آيفون وأندرويد وانشرها وشاهدها على الجهاز الآخر.",
          "آلياً: useStoryCamera.spec وStoryComposer.spec.",
        ],
      },
      updatedIn: "feat/story-camera-bitrate",
    },
    {
      id: "stories-warm-before-tap",
      title: {
        en: "Stories open at once: the first rings' stories and the next story are ready before they are shown",
        ar: "القصص تفتح فوراً: قصص أولى الدوائر والقصة التالية جاهزة قبل عرضها",
      },
      priority: "P1",
      story: {
        en: "Owner: continue making stories faster. Two fixes, no new app build. (1) The step that loaded the next photo ahead saved it by its link, but the viewer looks files up by story (story:<id>), so that head start was never used and the next photo still downloaded on screen. It now loads with the same key, on the phone's disk. (2) The tray gets the story each of its first 3 rings opens at (the first unseen one; for a video, its poster) ready as soon as it shows, so tapping a ring shows the story at once instead of after a download. Each story is loaded once per app run; files loaded ahead are removed when the story expires, like shown ones. Videos themselves aren't loaded from the tray (data use); the next video still buffers while a story plays.",
        ar: "المالك: متابعة تسريع القصص. إصلاحان دون نسخة تطبيق جديدة. (1) خطوة تحميل الصورة التالية مسبقاً كانت تحفظها برابطها، بينما يبحث العارض بالقصة، فلم تُستخدم أبداً وكانت الصورة التالية تُحمَّل على الشاشة. صارت تُحمَّل بالمفتاح نفسه وتُحفظ على الجهاز. (2) شريط القصص يجهّز القصة التي تفتح عليها كل دائرة من أول 3 دوائر (أول قصة غير مشاهدة؛ وللفيديو صورته) بمجرد ظهوره، فالضغط على الدائرة يعرض القصة فوراً. كل قصة تُحمَّل مرة في كل تشغيل، والملفات المحمّلة مسبقاً تُحذف عند انتهاء القصة. لا يُحمَّل الفيديو نفسه من الشريط (لتوفير البيانات)، ويبقى الفيديو التالي يُحمَّل أثناء عرض القصة.",
      },
      acceptanceCriteria: {
        en: [
          "Opening home and tapping one of the first 3 rings shows its photo with no loading.",
          "Moving to the next photo story shows it with no loading.",
          "A video ring shows its poster at once, then plays.",
          "A failed early load never shows an error; the story loads as before.",
        ],
        ar: [
          "فتح الرئيسية ثم الضغط على إحدى أول 3 دوائر يعرض صورتها دون تحميل.",
          "الانتقال إلى قصة الصورة التالية يعرضها دون تحميل.",
          "دائرة فيديو تعرض صورته فوراً ثم يعمل.",
          "فشل التحميل المسبق لا يُظهر خطأ، وتُحمَّل القصة كما كانت.",
        ],
      },
      testScenarios: {
        en: [
          "On mobile data: open home, wait 2 s, tap the first ring; go to the next story; tap the third ring.",
          "Automated: storyWarmup.spec, StoryTray.spec, StoryViewer.spec.",
        ],
        ar: [
          "على بيانات الجوال: افتح الرئيسية وانتظر ثانيتين ثم اضغط أول دائرة؛ انتقل للقصة التالية؛ اضغط الدائرة الثالثة.",
          "آلياً: storyWarmup.spec وStoryTray.spec وStoryViewer.spec.",
        ],
      },
      updatedIn: "feat/stories-warmup",
    },
    {
      id: "stories-fast-phase-1",
      title: {
        en: "Stories fast like WhatsApp: smaller photos, posting in the background, next video ready, kept for 24 h",
        ar: "قصص سريعة مثل واتساب: صور أصغر، نشر في الخلفية، الفيديو التالي جاهز، وحفظ 24 ساعة",
      },
      priority: "P1",
      story: {
        en: "Owner: stories were slow to post and to watch. Photos are now made screen-sized (1080 × 1920, JPEG) before upload — about 10× smaller. «نشر» closes the composer at once and «قصتك» shows the % uploaded («جاري النشر…»); a failed post shows a red ! («تعذر النشر») with «إعادة المحاولة» or «حذف». A video's poster and file upload together. While a story plays, the next video already buffers, so it starts without a spinner. A story's photo, poster and video stay on the phone for its 24 hours (reopening is instant), then are removed. Roadmap and next phases (CloudFront, on-phone video compression) in docs/stories-performance.md.",
        ar: "المالك: القصص كانت بطيئة في النشر والمشاهدة. صارت الصور تُصغَّر لمقاس الشاشة (1080 × 1920، JPEG) قبل الرفع — أصغر بنحو 10 مرات. «نشر» يغلق الشاشة فوراً و«قصتك» تعرض نسبة الرفع («جاري النشر…»)، والنشر الفاشل يظهر بعلامة ! حمراء («تعذر النشر») مع «إعادة المحاولة» أو «حذف». صورة الفيديو والفيديو يُرفعان معاً. وأثناء عرض قصة يُحمَّل الفيديو التالي مسبقاً فيبدأ دون انتظار. وتبقى صورة القصة وفيديوها على الجهاز طوال 24 ساعتها (إعادة فتحها فورية) ثم تُحذف. الخطة والمراحل التالية (CloudFront، ضغط الفيديو على الجهاز) في docs/stories-performance.md.",
      },
      acceptanceCriteria: {
        en: [
          "Posting a photo story closes the composer at once; «قصتك» shows the progress and the story appears in seconds.",
          "A failed post (e.g. no connection) shows on «قصتك» with retry and delete.",
          "The next video story starts with no spinner.",
          "Reopening a story within 24 h is instant; after it expires its files are removed from the phone.",
        ],
        ar: [
          "نشر قصة صورة يغلق الشاشة فوراً، و«قصتك» تعرض التقدم وتظهر القصة خلال ثوانٍ.",
          "النشر الفاشل (مثلاً دون اتصال) يظهر على «قصتك» مع إعادة المحاولة والحذف.",
          "قصة الفيديو التالية تبدأ دون مؤشر تحميل.",
          "إعادة فتح قصة خلال 24 ساعة فورية، وبعد انتهائها تُحذف ملفاتها من الجهاز.",
        ],
      },
      testScenarios: {
        en: [
          "Post a camera photo; post with flight mode then retry; watch a company with two video stories; reopen a story.",
          "Automated: storyPhotoShrink, storyUploadStore, storyCache, storyVideoPreload, StoryTray, StoryVideo, StoryViewer, StoryComposer, publishStory specs.",
        ],
        ar: [
          "انشر صورة من الكاميرا؛ انشر بوضع الطيران ثم أعد المحاولة؛ شاهد شركة لها قصتا فيديو؛ أعد فتح قصة.",
          "آلياً: storyPhotoShrink وstoryUploadStore وstoryCache وstoryVideoPreload وStoryTray وStoryVideo وStoryViewer وStoryComposer وpublishStory.",
        ],
      },
      updatedIn: "feat/stories-fast",
    },
    {
      id: "story-options-menu-inside",
      title: {
        en: "Story ⋮: a WhatsApp-style menu inside the story (it showed nothing until the story closed)",
        ar: "⋮ في الستوري: قائمة داخل الستوري مثل واتساب (كانت لا تظهر إلا بعد إغلاق الستوري)",
      },
      priority: "P1",
      story: {
        en: "QA: tapping ⋮ on someone's story showed nothing; «خيارات» appeared only after the story closed or ended. The viewer is a full-screen native screen and the app's alert and sheets were drawn underneath it. Now ⋮ opens a small dark menu right under it, over the paused story, like WhatsApp: «حظر الحساب» and «إبلاغ عن القصة» (red); a tap outside or back closes it and the story continues. Its follow-ups show over the story too: the report reasons sheet, an in-story «حظر …؟» confirmation, and a short message («تم إرسال البلاغ…», or why something failed). On one's own story ⋮ offers «إضافة إلى المميزة» / «إزالة من المميزة» and «حذف القصة» the same way.",
        ar: "QA: الضغط على ⋮ في ستوري شخص آخر لا يُظهر شيئاً، و«خيارات» تظهر فقط بعد إغلاق الستوري أو انتهائها. عارض الستوري شاشة كاملة فوق التطبيق، وكانت تنبيهات التطبيق ونوافذه تُرسم تحتها. الآن يفتح ⋮ قائمة داكنة صغيرة تحته مباشرة فوق الستوري المتوقفة مثل واتساب: «حظر الحساب» و«إبلاغ عن القصة» (بالأحمر)؛ والضغط خارجها أو زر الرجوع يغلقها وتكمل الستوري. وما بعدها يظهر فوق الستوري أيضاً: أسباب البلاغ، وتأكيد «حظر …؟» داخل الستوري، ورسالة قصيرة («تم إرسال البلاغ…» أو سبب الفشل). وفي ستوري الشخص نفسه يعرض ⋮ «إضافة إلى المميزة» / «إزالة من المميزة» و«حذف القصة» بالطريقة نفسها.",
      },
      acceptanceCriteria: {
        en: [
          "⋮ on someone's story opens the menu at once, under ⋮, over the paused story.",
          "A tap outside (or back) closes it and the story continues.",
          "إبلاغ opens the reasons sheet over the story; sending shows «تم إرسال البلاغ» in the story.",
          "حظر asks inside the story; confirming blocks and closes the story.",
          "One's own story: highlight and delete from the same menu.",
        ],
        ar: [
          "⋮ في ستوري شخص آخر يفتح القائمة فوراً تحت ⋮ فوق الستوري المتوقفة.",
          "الضغط خارجها (أو الرجوع) يغلقها وتكمل الستوري.",
          "إبلاغ يفتح الأسباب فوق الستوري، والإرسال يعرض «تم إرسال البلاغ» داخلها.",
          "حظر يسأل داخل الستوري، والتأكيد يحظر ويغلق الستوري.",
          "ستوري الشخص نفسه: المميزة والحذف من القائمة نفسها.",
        ],
      },
      testScenarios: {
        en: [
          "Open a company's story › ⋮ › tap outside; ⋮ › إبلاغ; ⋮ › حظر. Own story › ⋮ › إضافة إلى المميزة / حذف القصة.",
          "Automated: StoryOptionsMenu.spec, StoryViewer.spec, OwnStoryOptionsSheet.spec, useBlocks.spec.",
        ],
        ar: [
          "افتح ستوري شركة › ⋮ › اضغط خارجها؛ ⋮ › إبلاغ؛ ⋮ › حظر. ستوريك › ⋮ › إضافة إلى المميزة / حذف القصة.",
          "آلياً: StoryOptionsMenu.spec وStoryViewer.spec وOwnStoryOptionsSheet.spec وuseBlocks.spec.",
        ],
      },
      updatedIn: "feat/story-options-menu",
    },
    {
      id: "chat-header-online-dot-once",
      title: {
        en: "Chat header: the online dot shows once, on the photo",
        ar: "رأس المحادثة: نقطة الاتصال تظهر مرة واحدة على الصورة",
      },
      priority: "P2",
      story: {
        en: "QA (Low): with the other person online, the chat header showed the green dot twice — on their photo and again beside «متصل». The dot stays on the photo (as in the chats list) and «متصل» shows as a word alone.",
        ar: "QA (منخفض): عندما يكون الطرف الآخر متصلاً كان رأس المحادثة يعرض النقطة الخضراء مرتين — على صورته وبجانب «متصل». بقيت النقطة على الصورة (كما في قائمة المحادثات) وصارت «متصل» كلمة وحدها.",
      },
      acceptanceCriteria: {
        en: [
          "Online: one green dot, on the photo; «متصل» under the name without a dot.",
        ],
        ar: ["متصل: نقطة خضراء واحدة على الصورة، و«متصل» تحت الاسم دون نقطة."],
      },
      testScenarios: {
        en: ["Open a chat with someone online.", "Automated: ChatFigma.spec."],
        ar: ["افتح محادثة مع شخص متصل.", "آلياً: ChatFigma.spec."],
      },
      updatedIn: "fix/chat-online-dot-once",
    },
    {
      id: "chat-empty-only-for-opener",
      title: {
        en: "An empty chat shows only to the one who opened it — the other side sees it once a message is sent",
        ar: "المحادثة الفارغة تظهر لمن فتحها فقط — ويراها الطرف الآخر عند إرسال أول رسالة",
      },
      priority: "P1",
      story: {
        en: "QA (High, privacy): a user who viewed a company's story appeared in the company's المحادثات without sending anything. Opening a chat (a story's «رد», which is easy to touch while closing the story, or any contact button) creates it at once, and the chat list showed empty chats to both sides, so the company saw who had looked. Now a chat records who opened it: until its first message only they list it (with «بدء المحادثة»), and the other side sees it once a message is sent. Viewing a story creates no chat at all. The list's total counts the same way. Empty chats from before this fix show to neither side until a message is sent.",
        ar: "QA (عالي، خصوصية): المستخدم الذي شاهد ستوري شركة كان يظهر في محادثات الشركة دون أن يرسل شيئاً. فتح محادثة (زر «رد» على الستوري، ويسهل لمسه أثناء إغلاقها، أو أي زر تواصل) ينشئها فوراً، وكانت قائمة المحادثات تعرض المحادثات الفارغة للطرفين، فترى الشركة من نظر. الآن تسجّل المحادثة من فتحها: حتى أول رسالة لا تظهر إلا له (مع «بدء المحادثة»)، ويراها الطرف الآخر عند إرسال رسالة. ومشاهدة الستوري لا تنشئ محادثة أصلاً. وعدد القائمة يُحسب بالطريقة نفسها. والمحادثات الفارغة القديمة لا تظهر لأي طرف حتى تُرسل رسالة.",
      },
      acceptanceCriteria: {
        en: [
          "Viewing a company's story, even tapping «رد» and leaving without a message, doesn't put the viewer in the company's المحادثات.",
          "The viewer sees the chat they opened at once.",
          "After the first message, both sides see the chat.",
        ],
        ar: [
          "مشاهدة ستوري شركة، حتى مع ضغط «رد» والخروج دون رسالة، لا تضع المشاهد في محادثات الشركة.",
          "المشاهد يرى المحادثة التي فتحها فوراً.",
          "بعد أول رسالة يرى الطرفان المحادثة.",
        ],
      },
      testScenarios: {
        en: [
          "As a user: view a company's story, tap «رد», go back without sending; as the company: check المحادثات. Then send a message and check again.",
          "Automated: chat.service.spec (list, count, opener recorded).",
        ],
        ar: [
          "كمستخدم: شاهد ستوري شركة واضغط «رد» وارجع دون إرسال؛ كالشركة: تحقق من المحادثات. ثم أرسل رسالة وتحقق مجدداً.",
          "آلياً: chat.service.spec (القائمة والعدد وتسجيل من فتح المحادثة).",
        ],
      },
      updatedIn: "fix/story-view-no-chat",
    },
    {
      id: "mobile-notification-menu-dismiss",
      title: {
        en: "الإشعارات: the ⋮ menu closes on any tap outside it, and no longer blocks back",
        ar: "الإشعارات: قائمة ⋮ تُغلق بأي ضغطة خارجها ولا تمنع الرجوع",
      },
      priority: "P2",
      story: {
        en: "QA (Medium): with a notification's ⋮ menu open, tapping outside it did nothing and the screen was stuck — back too — until an option or ⋮ was tapped. The menu sits in a full-screen modal; its close-on-tap layer had no size (its only child is positioned absolutely), so outside taps hit the modal and were lost. The layer now fills the screen: any tap outside closes the menu, after which back works; taps on the menu's own padding don't close it.",
        ar: "QA (متوسط): عند فتح قائمة ⋮ لإشعار، كان الضغط خارجها لا يفعل شيئاً والشاشة عالقة — حتى الرجوع — حتى يُختار خيار أو يُضغط ⋮. القائمة داخل نافذة بملء الشاشة، وطبقة الإغلاق فيها كانت بلا حجم (لأن محتواها الوحيد موضوع بشكل مطلق)، فتضيع الضغطات خارجها. صارت الطبقة تملأ الشاشة: أي ضغطة خارج القائمة تغلقها ثم يعمل الرجوع، والضغط على حواف القائمة نفسها لا يغلقها.",
      },
      acceptanceCriteria: {
        en: [
          "With the ⋮ menu open, a tap anywhere outside it closes it.",
          "After that, back and the rest of the screen work.",
          "The menu's options still work.",
        ],
        ar: [
          "عند فتح قائمة ⋮، أي ضغطة خارجها تغلقها.",
          "بعدها يعمل الرجوع وباقي الشاشة.",
          "خيارات القائمة ما زالت تعمل.",
        ],
      },
      testScenarios: {
        en: [
          "الإشعارات › ⋮ on a notification › tap an empty area; then back.",
          "Automated: NotificationOptionsMenu.spec.",
        ],
        ar: [
          "الإشعارات › ⋮ على إشعار › اضغط مكاناً فارغاً؛ ثم رجوع.",
          "آلياً: NotificationOptionsMenu.spec.",
        ],
      },
      updatedIn: "fix/notification-menu-dismiss",
    },
    {
      id: "mobile-photo-picker-opens-fast",
      title: {
        en: "Profile photo and logo: the photo library opens at once on iPhone",
        ar: "صورة الملف والشعار: يفتح معرض الصور فوراً على آيفون",
      },
      priority: "P1",
      story: {
        en: "Owner: tapping the camera on تعديل الملف الشخصي took a long time to open the photos. With the picker's built-in crop on, iOS falls back to the old full-library screen, which loads every photo first. On iPhone the fast system photo picker now opens (no built-in crop), and the chosen photo is cropped to its centred square in the app (and kept under 1024 px). The same for every square pick: a person's profile photo, a company's and an office's logo, sign-up and «إضافة هوية». Android keeps its own crop screen; if the crop ever fails, the photo is kept as picked.",
        ar: "المالك: الضغط على الكاميرا في تعديل الملف الشخصي كان يستغرق وقتاً طويلاً حتى يفتح الصور. عند تفعيل القص المدمج يعود iOS إلى شاشة المكتبة القديمة التي تحمّل كل الصور أولاً. صار يفتح منتقي الصور السريع على آيفون (دون القص المدمج)، ثم تُقص الصورة المختارة إلى مربعها الأوسط داخل التطبيق (وأقل من 1024 بكسل). والشيء نفسه لكل اختيار مربع: صورة ملف الفرد، وشعار الشركة والمكتب، والتسجيل و«إضافة هوية». ويبقى في أندرويد شاشة القص الخاصة به؛ وإن فشل القص تُحفظ الصورة كما اختيرت.",
      },
      acceptanceCriteria: {
        en: [
          "On an iPhone with many photos, the library opens right away from تعديل الملف الشخصي, company/office edit profile and sign-up.",
          "The chosen photo shows and uploads as a centred square.",
        ],
        ar: [
          "على آيفون فيه صور كثيرة يفتح المعرض فوراً من تعديل الملف الشخصي وتعديل ملف الشركة/المكتب والتسجيل.",
          "تظهر الصورة المختارة وتُرفع كمربع أوسط.",
        ],
      },
      testScenarios: {
        en: [
          "On a real iPhone: تعديل الملف الشخصي › camera › pick a wide photo; it opens fast and shows square.",
          "Automated: pickImage.spec (iPhone: no built-in editor, centred crop; Android: the system crop; a failed crop keeps the photo).",
        ],
        ar: [
          "على آيفون حقيقي: تعديل الملف الشخصي › الكاميرا › اختر صورة عريضة؛ يفتح بسرعة وتظهر مربعة.",
          "آلياً: pickImage.spec (آيفون: دون المحرر المدمج وقص أوسط؛ أندرويد: قص النظام؛ وفشل القص يحفظ الصورة).",
        ],
      },
      updatedIn: "fix/photo-picker-opens-fast",
    },
    {
      id: "mobile-upload-hint-two-lines",
      title: {
        en: "Upload boxes: «الصيغ المدعومة» and the size limit on two clean lines",
        ar: "صناديق الرفع: «الصيغ المدعومة» والحد الأقصى على سطرين واضحين",
      },
      priority: "P2",
      story: {
        en: "Owner: the hint under «اضغط هنا لرفع صورة» read «الصيغ المدعومة: SVG, JPG, PNG (بحد اقصى 10 ميجا لكل» with «(ملف» alone on the next line — Arabic, Latin and brackets mixed on one wrapped line. It now reads «الصيغ المدعومة: SVG, JPG, PNG» and «بحد أقصى 10 ميجا لكل ملف» on two lines, right to left, without brackets, everywhere it appears: «طلب التوثيق» (where the licence may also be a PDF: «JPG, PNG, PDF»), sign-up's logo, إضافة إعلان's photos, a project's photos and a quote request's attachments.",
        ar: "المالك: كان النص تحت «اضغط هنا لرفع صورة» يظهر «الصيغ المدعومة: SVG, JPG, PNG (بحد اقصى 10 ميجا لكل» و«(ملف» وحدها في السطر التالي — عربي ولاتيني وأقواس في سطر واحد ملتف. صار «الصيغ المدعومة: SVG, JPG, PNG» و«بحد أقصى 10 ميجا لكل ملف» على سطرين من اليمين لليسار وبلا أقواس في كل مكان يظهر فيه: «طلب التوثيق» (حيث يمكن أن تكون الرخصة PDF أيضاً: «JPG, PNG, PDF»)، وشعار التسجيل، وصور إضافة إعلان، وصور المشروع، ومرفقات طلب عرض السعر.",
      },
      acceptanceCriteria: {
        en: [
          "Under each upload box the hint shows on two lines, nothing cut or flipped.",
          "«طلب التوثيق» lists JPG, PNG, PDF.",
        ],
        ar: [
          "تحت كل صندوق رفع يظهر النص على سطرين دون قطع أو انقلاب.",
          "«طلب التوثيق» يذكر JPG, PNG, PDF.",
        ],
      },
      testScenarios: {
        en: [
          "Open «طلب التوثيق», إضافة إعلان, a project and a quote request on a small iPhone; read the hint.",
          "Automated: uploadHint.spec, AddProjectForm.spec.",
        ],
        ar: [
          "افتح «طلب التوثيق» وإضافة إعلان ومشروعاً وطلب عرض سعر على آيفون صغير؛ واقرأ النص.",
          "آلياً: uploadHint.spec وAddProjectForm.spec.",
        ],
      },
      updatedIn: "fix/upload-hint-text",
    },
    {
      id: "mobile-featured-ad-no-feature-button",
      title: {
        en: "A featured ad shows until when, not «تمييز»",
        ar: "الإعلان المميز يعرض حتى متى بدل «تمييز»",
      },
      priority: "P2",
      story: {
        en: "In an ad's details sheet (نشاطي and an office's عقارات), «تمييز» stayed on ads that were already featured (QA). While an ad is featured, the button's place shows «مميز حتى 20 نوفمبر» (or «مميز» without an end date), which can't be tapped. Once the featuring ends — even before the server's clean-up runs — «تمييز» is back.",
        ar: "في نافذة تفاصيل الإعلان (نشاطي وعقارات المكتب) كان «تمييز» يبقى على الإعلان المميز. أصبح مكانه أثناء التمييز «مميز حتى 20 نوفمبر» (أو «مميز» دون تاريخ انتهاء) ولا يمكن الضغط عليه، ويعود «تمييز» عند انتهاء التمييز ولو قبل تنظيف الخادم.",
      },
      acceptanceCriteria: {
        en: [
          "A featured ad's sheet shows «مميز حتى …» and no «تمييز».",
          "An ad that isn't featured, or whose featuring ended, shows «تمييز» as before.",
        ],
        ar: [
          "نافذة الإعلان المميز تعرض «مميز حتى …» دون «تمييز».",
          "الإعلان غير المميز أو المنتهي تمييزه يعرض «تمييز» كما كان.",
        ],
      },
      testScenarios: {
        en: [
          "نشاطي › الإعلانات النشطة: open a featured ad: «مميز حتى …»; open a normal one: «تمييز».",
        ],
        ar: [
          "نشاطي ← الإعلانات النشطة: افتح إعلاناً مميزاً: «مميز حتى …»؛ وافتح إعلاناً عادياً: «تمييز».",
        ],
      },
      updatedIn: "fix/hide-feature-on-featured-ads",
    },
    {
      id: "mobile-photo-picker-no-permission-dead-end",
      title: {
        en: "Picking photos never dead-ends on a refused permission",
        ar: "اختيار الصور لا يتوقف عند رفض الإذن",
      },
      priority: "P0",
      story: {
        en: "Adding an ad's photos (and the avatar, logos, projects, quote attachments) asked for photo-library permission first; iOS shows that prompt once, so after one «Don't Allow» every tap showed «نحتاج إلى إذن …» with no way on (QA, Critical). The system photo picker needs no permission on iOS 11+ and Android (expo-image-picker: required on iOS 10 only), and chat already opened it directly. All eight pickers now open it straight away, whatever the permission. The camera does need one: refused, it says so with «فتح الإعدادات».",
        ar: "كانت إضافة صور الإعلان (والصورة الشخصية والشعارات والمشاريع ومرفقات طلب السعر) تطلب إذن الصور أولاً؛ ولأن iOS يعرض الطلب مرة واحدة، صار كل ضغط بعد «عدم السماح» يعرض «نحتاج إلى إذن …» بلا مخرج (حرج). منتقي الصور في النظام لا يحتاج إذناً على iOS 11+ وأندرويد، والمحادثة تفتحه مباشرة أصلاً. أصبحت المنتقيات الثمانية تفتحه فوراً أياً كان الإذن. أما الكاميرا فتحتاج إذناً: وعند رفضه تعرض «فتح الإعدادات».",
      },
      acceptanceCriteria: {
        en: [
          "With Photos set to «None» in Settings, «إضافة إعلان» › الصور › «اضغط هنا» opens the photo picker and the chosen photos are added.",
          "The same for the avatar, the company logo, a project's and a quote's photos.",
          "A refused camera («التقاط صورة» for a logo) shows «الإذن مطلوب» with «فتح الإعدادات».",
        ],
        ar: [
          "مع ضبط الصور على «لا شيء» في الإعدادات، «إضافة إعلان» ← الصور ← «اضغط هنا» يفتح منتقي الصور وتُضاف الصور المختارة.",
          "وكذلك الصورة الشخصية وشعار الشركة وصور المشروع ومرفقات طلب السعر.",
          "الكاميرا المرفوضة («التقاط صورة» للشعار) تعرض «الإذن مطلوب» مع «فتح الإعدادات».",
        ],
      },
      testScenarios: {
        en: [
          "iPhone Settings › Buyootna › Photos › None; in the app add an ad and tap the photos zone: the picker opens; pick 3: they show.",
        ],
        ar: [
          "إعدادات iPhone ← بيوتنا ← الصور ← لا شيء؛ في التطبيق أضف إعلاناً واضغط منطقة الصور: يفتح المنتقي؛ اختر 3: تظهر.",
        ],
      },
      updatedIn: "fix/photo-permission-prompt",
    },
    {
      id: "mobile-notification-prompt-after-sign-in",
      title: {
        en: "The notification prompt waits until the user is in the app",
        ar: "طلب إذن الإشعارات ينتظر حتى يدخل المستخدم التطبيق",
      },
      priority: "P2",
      story: {
        en: "iOS's «Would Like to Send You Notifications» opened over sign-up's «تم بنجاح» sheet (QA): push registration asked as soon as a session existed, while still on the sign-up screen. It now waits until the user is past sign-in / sign-up and the launch screen (any app screen, e.g. the home after «ابدأ الآن»). A signed-in user opening the app is asked once home opens; going into «إضافة حساب» and back doesn't register again.",
        ar: "كانت نافذة iOS لطلب إذن الإشعارات تظهر فوق «تم بنجاح» في التسجيل لأن تسجيل الإشعارات كان يطلب الإذن فور وجود جلسة وما زال المستخدم في شاشة التسجيل. أصبح ينتظر حتى يتجاوز المستخدم شاشات الدخول والتسجيل وشاشة البدء (أي شاشة في التطبيق، كالرئيسية بعد «ابدأ الآن»). والمسجّل يُسأل عند فتح الرئيسية، والدخول إلى «إضافة حساب» والعودة لا يعيد التسجيل.",
      },
      acceptanceCriteria: {
        en: [
          "Fresh install, sign up: no notification prompt on the OTP step or over «تم بنجاح».",
          "After «ابدأ الآن» (home): the prompt appears once; Allow registers the device for pushes.",
          "Signing in (not up) behaves the same: asked on the home, not over the sign-in sheets.",
        ],
        ar: [
          "تثبيت جديد ثم تسجيل: لا يظهر طلب الإذن في خطوة الرمز ولا فوق «تم بنجاح».",
          "بعد «ابدأ الآن» (الرئيسية): يظهر الطلب مرة واحدة، والسماح يسجّل الجهاز للإشعارات.",
          "تسجيل الدخول كذلك: يُسأل في الرئيسية لا فوق نوافذ الدخول.",
        ],
      },
      testScenarios: {
        en: [
          "Delete and reinstall the app; sign up as an individual: verify the code, see «تم بنجاح» with no prompt; tap «ابدأ الآن»: the prompt appears over the home.",
        ],
        ar: [
          "احذف التطبيق وثبّته؛ سجّل كفرد: أدخل الرمز وتظهر «تم بنجاح» دون طلب إذن؛ اضغط «ابدأ الآن»: يظهر الطلب فوق الرئيسية.",
        ],
      },
      updatedIn: "fix/notification-prompt-after-home",
    },
    {
      id: "mobile-search-filter-no-extra-screen",
      title: {
        en: "Applying the search filter shows the results without stacking another screen",
        ar: "تطبيق فلتر البحث يعرض النتائج دون تكديس شاشة أخرى",
      },
      priority: "P2",
      story: {
        en: "On «بحث», applying the filter (or tapping a recent search) opened the results on top of the search screen, so leaving took an extra back (QA). The results now take the search screen's place; filtering again on the results updates them in place, as before, and one back returns where search was opened. A suggestion still opens its item on top. Home, companies, requests and office/profile filters already update their own list.",
        ar: "في «بحث» كان تطبيق الفلتر (أو الضغط على بحث سابق) يفتح النتائج فوق شاشة البحث، فيحتاج الخروج رجوعاً إضافياً. أصبحت النتائج تحل محل شاشة البحث، والفلترة مجدداً داخل النتائج تحدّثها في مكانها كما كان، ورجوع واحد يعيد إلى حيث فُتح البحث. والاقتراح ما زال يفتح عنصره فوقها. وفلاتر الرئيسية والشركات والطلبات وصفحات المكاتب والملفات تحدّث قائمتها أصلاً.",
      },
      acceptanceCriteria: {
        en: [
          "«بحث» › filter › «عرض النتائج»: the results show; one back returns to the screen search was opened from.",
          "On the results, the filter updates them in place (no new screen).",
          "Tapping a recent search behaves the same.",
        ],
        ar: [
          "«بحث» ← الفلتر ← «عرض النتائج»: تظهر النتائج؛ رجوع واحد يعيد إلى الشاشة التي فُتح منها البحث.",
          "في النتائج يحدّثها الفلتر في مكانها دون شاشة جديدة.",
          "الضغط على بحث سابق بالطريقة نفسها.",
        ],
      },
      testScenarios: {
        en: [
          "Office home › بحث › filter › pick options › «عرض النتائج»; apply another filter on the results; press back once: the office home.",
        ],
        ar: [
          "رئيسية المكتب ← بحث ← الفلتر ← اختر ← «عرض النتائج»؛ طبّق فلتراً آخر في النتائج؛ اضغط رجوع مرة: رئيسية المكتب.",
        ],
      },
      updatedIn: "fix/filter-updates-in-place",
    },
    {
      id: "mobile-property-sheet-scrolls",
      title: {
        en: "The ad details sheet scrolls to the end of a long ad",
        ar: "نافذة تفاصيل الإعلان تتمرر حتى نهاية الإعلان الطويل",
      },
      priority: "P1",
      story: {
        en: "Tapping an ad on the home feed or its sliders opens its details sheet. With a long description the sheet didn't scroll: the rest of the text, the contact buttons and «عرض العقار» were cut off below it (QA). The sheet was sized to its content (a BottomSheetView around the scroll view, with the library's dynamic sizing), so the scroll view was as tall as the whole ad. It is now a fixed 85% sheet whose body scrolls, clear of the home indicator.",
        ar: "الضغط على إعلان في الرئيسية أو شرائحها يفتح نافذة تفاصيله. ومع وصف طويل لم تكن النافذة تتمرر، فيُقطع باقي النص وأزرار التواصل و«عرض العقار». كانت النافذة تأخذ ارتفاع محتواها كله فلا يبقى للتمرير شيء. أصبحت بارتفاع ثابت 85% ويتمرر محتواها، بعيداً عن مؤشر الشاشة الرئيسية.",
      },
      acceptanceCriteria: {
        en: [
          "On an ad with a long description, swiping up scrolls the sheet's content down to «عرض العقار».",
          "The sheet stays at 85% of the screen; the header (close, favourite, share) stays in place.",
          "A short ad looks as before.",
        ],
        ar: [
          "في إعلان بوصف طويل، السحب لأعلى يمرر محتوى النافذة حتى «عرض العقار».",
          "تبقى النافذة بارتفاع 85% من الشاشة، ويبقى رأسها (إغلاق، مفضلة، مشاركة) في مكانه.",
          "الإعلان القصير يظهر كما كان.",
        ],
      },
      testScenarios: {
        en: [
          "Home: tap an ad with a long description; swipe up in the sheet: the full text, the contact buttons and «عرض العقار» come into view; tap «عرض العقار»: the ad's page opens.",
        ],
        ar: [
          "الرئيسية: اضغط إعلاناً بوصف طويل؛ اسحب لأعلى داخل النافذة: يظهر النص كاملاً وأزرار التواصل و«عرض العقار»؛ اضغط «عرض العقار»: تفتح صفحة الإعلان.",
        ],
      },
      updatedIn: "fix/property-sheet-scrolls",
    },
    {
      id: "mobile-add-company-requires-terms",
      title: {
        en: "Adding a company or office requires agreeing to the terms",
        ar: "إضافة شركة أو مكتب تتطلب الموافقة على الشروط",
      },
      priority: "P1",
      story: {
        en: "«إضافة حساب» › شركة / مكتب showed «شروط الاستخدام و سياسة الخصوصية» but created the profile with the box unticked (QA): only sign-up checked it. The shared company form now checks it before sending, in every flow, and the box starts unticked each time the form opens, whatever was ticked earlier in the session. The app sends acceptTerms, which the API now requires and records on the new profile (api-add-persona-requires-terms).",
        ar: "كانت «إضافة حساب» ← شركة / مكتب تعرض «شروط الاستخدام و سياسة الخصوصية» لكنها تنشئ الملف دون التأشير عليها؛ كان التسجيل وحده يتحقق منها. أصبح نموذج الشركة يتحقق منها قبل الإرسال في كل المسارات، ويبدأ المربع غير مؤشَّر في كل مرة يُفتح فيها النموذج.",
      },
      acceptanceCriteria: {
        en: [
          "With the box unticked, «إضافة الهوية» / «إنشاء حساب» sends nothing and shows «يجب الموافقة على شروط الاستخدام وسياسة الخصوصية للمتابعة».",
          "Once ticked, the company or office is created as before.",
          "The box is unticked whenever the form opens.",
        ],
        ar: [
          "والمربع غير مؤشَّر لا يرسل «إضافة الهوية» / «إنشاء حساب» شيئاً ويعرض «يجب الموافقة على شروط الاستخدام وسياسة الخصوصية للمتابعة».",
          "بعد التأشير تُنشأ الشركة أو المكتب كما كان.",
          "المربع غير مؤشَّر كلما فُتح النموذج.",
        ],
      },
      testScenarios: {
        en: [
          "As an individual: المزيد › إضافة حساب › شركة; fill the three steps, leave the box unticked, tap «إضافة الهوية»: the alert shows and no company is created; tick it and tap again: the company is created.",
        ],
        ar: [
          "كفرد: المزيد ← إضافة حساب ← شركة؛ املأ الخطوات الثلاث واترك المربع دون تأشير واضغط «إضافة الهوية»: يظهر التنبيه ولا تُنشأ شركة؛ أشّر واضغط مجدداً: تُنشأ الشركة.",
        ],
      },
      updatedIn: "fix/add-company-requires-terms",
    },
    {
      id: "mobile-switch-to-individual-rebuilds-ui",
      title: {
        en: "Switching from the company to the personal profile rebuilds the layout at once",
        ar: "التحويل من الشركة إلى الملف الشخصي يعيد بناء الواجهة فوراً",
      },
      priority: "P1",
      story: {
        en: "After «إضافة حساب» › فرد the app went to the personal «المزيد» without switching to the new profile, under the company's tabs: the company layout stayed until a restart (QA). It now switches to the new profile and opens its home. And every profile change (resetToIdentityHome) now resets the stack holding the profile groups in one step — only the new profile's home remains — instead of clearing only the nearest stack, which from a screen pushed over another profile's tabs fell back to those tabs.",
        ar: "بعد «إضافة حساب» ← فرد كان التطبيق يفتح «المزيد» الشخصي دون التحويل إلى الملف الجديد وتحت تبويبات الشركة، فتبقى واجهة الشركة حتى إعادة التشغيل. أصبح يحوّل إلى الملف الجديد ويفتح رئيسيته. وكل تغيير ملف أصبح يعيد ضبط مكدس الملفات دفعة واحدة فلا تبقى إلا رئيسية الملف الجديد.",
      },
      acceptanceCriteria: {
        en: [
          "As a company, «إضافة حساب» › فرد › حسناً: the personal home and tabs show, and the active profile is the new one.",
          "Switching profiles from the switcher shows only the new profile's layout; back can't return to the old one.",
          "No company tab or screen is reachable after switching, without a restart.",
        ],
        ar: [
          "كشركة، «إضافة حساب» ← فرد ← حسناً: تظهر الرئيسية والتبويبات الشخصية والملف النشط هو الجديد.",
          "التبديل من مبدّل الملفات يعرض واجهة الملف الجديد فقط ولا يعيد الرجوع إلى القديم.",
          "لا يمكن الوصول إلى تبويب أو شاشة للشركة بعد التبديل دون إعادة تشغيل.",
        ],
      },
      testScenarios: {
        en: [
          "Company › المزيد › الحساب › إضافة حساب › فرد › fill › حسناً: the personal home; swipe back and browse the tabs: no company screen.",
        ],
        ar: [
          "شركة ← المزيد ← الحساب ← إضافة حساب ← فرد ← املأ ← حسناً: الرئيسية الشخصية؛ اسحب للخلف وتنقل بين التبويبات: لا شاشة للشركة.",
        ],
      },
      updatedIn: "fix/profile-switch-rebuilds-ui",
    },
    {
      id: "mobile-signup-success-sheet-modal",
      title: {
        en: "The sign-up success sheet can't be dismissed into a dead screen",
        ar: "نافذة نجاح التسجيل لا تُغلق إلى شاشة بلا مخرج",
      },
      priority: "P1",
      story: {
        en: "After creating a company, a tap outside its success sheet closed it without «العودة الى الرئيسية», leaving the user on the finished sign-up with no way forward (QA). The sheet is now modal: only its button closes it (no tap outside, no swipe down), and any close still leaves the sign-up. Same for the individual sign-up's «ابدأ الآن». SuccessBottomSheet gains dismissible and onDismiss for this.",
        ar: "بعد إنشاء شركة كان الضغط خارج نافذة النجاح يغلقها دون «العودة الى الرئيسية»، فيبقى المستخدم على التسجيل المنتهي بلا مخرج. أصبحت النافذة لا تُغلق إلا بزرها (لا ضغط خارجها ولا سحب)، وأي إغلاق يغادر التسجيل. وكذلك «ابدأ الآن» في تسجيل الفرد.",
      },
      acceptanceCriteria: {
        en: [
          "After company (or office) sign-up, tapping outside or swiping the success sheet does nothing.",
          "«العودة الى الرئيسية» opens the new account's home.",
          "The individual sign-up's «ابدأ الآن» sheet behaves the same.",
        ],
        ar: [
          "بعد تسجيل شركة أو مكتب لا يفعل الضغط خارج نافذة النجاح أو سحبها شيئاً.",
          "«العودة الى الرئيسية» يفتح رئيسية الحساب الجديد.",
          "نافذة «ابدأ الآن» في تسجيل الفرد بالطريقة نفسها.",
        ],
      },
      testScenarios: {
        en: [
          "Create a company; on the success sheet tap the dark area, then swipe it down: it stays; tap «العودة الى الرئيسية»: the company home opens.",
        ],
        ar: [
          "أنشئ شركة؛ على نافذة النجاح اضغط المنطقة الداكنة ثم اسحبها للأسفل: تبقى؛ اضغط «العودة الى الرئيسية»: تفتح رئيسية الشركة.",
        ],
      },
      updatedIn: "fix/signup-success-sheet-trap",
    },
    {
      id: "mobile-logo-camera-or-gallery",
      title: {
        en: "Adding a logo offers the camera or the photo library, not the Files app",
        ar: "إضافة الشعار تعرض الكاميرا أو معرض الصور لا تطبيق الملفات",
      },
      priority: "P2",
      story: {
        en: "The logo on company sign-up, «إضافة حساب» › شركة/مكتب and office edit profile opened the iOS Files app, where people don't keep their photos (QA). It now asks «التقاط صورة» or «اختيار من المعرض» (asking for the matching permission) and crops the image square, as company edit profile already did.",
        ar: "كان الشعار في تسجيل الشركة و«إضافة حساب» ← شركة/مكتب وتعديل ملف المكتب يفتح تطبيق الملفات حيث لا يحفظ الناس صورهم. أصبح يسأل «التقاط صورة» أو «اختيار من المعرض» (مع الإذن المناسب) ويقص الصورة مربعة، كما في تعديل ملف الشركة.",
      },
      acceptanceCriteria: {
        en: [
          "Tapping the logo shows «التقاط صورة» / «اختيار من المعرض» / «إلغاء».",
          "Each opens the camera or the photo library with a square crop; the chosen logo shows and is uploaded.",
          "A refused permission explains why, and nothing is picked.",
        ],
        ar: [
          "الضغط على الشعار يعرض «التقاط صورة» / «اختيار من المعرض» / «إلغاء».",
          "كل منهما يفتح الكاميرا أو المعرض مع قص مربع؛ ويظهر الشعار المختار ويُرفع.",
          "رفض الإذن يعرض السبب ولا يُختار شيء.",
        ],
      },
      testScenarios: {
        en: [
          "إنشاء حساب › شركة › step 2: tap the logo, «اختيار من المعرض», pick a photo: it shows as the logo; finish sign-up: the company has that logo.",
        ],
        ar: [
          "إنشاء حساب ← شركة ← الخطوة الثانية: اضغط الشعار، «اختيار من المعرض»، اختر صورة: تظهر شعاراً؛ أكمل التسجيل: تظهر الشركة بذلك الشعار.",
        ],
      },
      updatedIn: "fix/logo-photo-picker",
    },
    {
      id: "mobile-create-account-company-signup",
      title: {
        en: "«إنشاء حساب» › شركة opens the company sign-up, not تسجيل الدخول",
        ar: "«إنشاء حساب» ← شركة يفتح تسجيل الشركة لا تسجيل الدخول",
      },
      priority: "P1",
      story: {
        en: "The account type screen opened the company screen with only its type, and that screen always started on تسجيل الدخول, so a new company landed on the login (QA). It now opens on the sign-up when asked to («إنشاء حساب» › شركة passes mode=signup), and switching to شركة/مكتب from the individual sign-up keeps signing up. Opened without it, it still starts on تسجيل الدخول.",
        ar: "كانت شاشة نوع الحساب تفتح شاشة الشركة بنوعها فقط، وتلك الشاشة تبدأ دائماً بتسجيل الدخول، فتصل الشركة الجديدة إلى تسجيل الدخول. أصبحت تفتح على التسجيل عند طلبه («إنشاء حساب» ← شركة)، والتحويل إلى شركة أو مكتب من تسجيل الفرد يبقى تسجيلاً. ودون ذلك تبدأ بتسجيل الدخول كما كانت.",
      },
      acceptanceCriteria: {
        en: [
          "«إنشاء حساب» › شركة › بدء التسجيل opens the company sign-up form.",
          "From the individual sign-up, switching to شركة or مكتب stays on sign-up.",
          "Company/office login entry points still open تسجيل الدخول.",
        ],
        ar: [
          "«إنشاء حساب» ← شركة ← بدء التسجيل يفتح نموذج تسجيل الشركة.",
          "من تسجيل الفرد، التحويل إلى شركة أو مكتب يبقى على التسجيل.",
          "مداخل تسجيل دخول الشركة والمكتب تفتح تسجيل الدخول كما هي.",
        ],
      },
      testScenarios: {
        en: [
          "As a guest: المزيد › إنشاء حساب › شركة › بدء التسجيل: the company sign-up (name, logo, terms) shows.",
        ],
        ar: [
          "كزائر: المزيد ← إنشاء حساب ← شركة ← بدء التسجيل: يظهر تسجيل الشركة (الاسم والشعار والشروط).",
        ],
      },
      updatedIn: "fix/company-signup-route",
    },
    {
      id: "mobile-report-sheet-rtl",
      title: {
        en: "«الإبلاغ» sheet labels sit on the right",
        ar: "عناوين نافذة «الإبلاغ» على اليمين",
      },
      priority: "P2",
      story: {
        en: "In the shared report sheet (offices, companies, ads, chats), «سبب البلاغ» and «تفاصيل إضافية (اختياري)» are full-width labels with no writing direction, so they lined up on the left (QA, reporting an office). They now read right to left like the title, reasons and the details box.",
        ar: "في نافذة الإبلاغ المشتركة (المكاتب والشركات والإعلانات والمحادثات) كان «سبب البلاغ» و«تفاصيل إضافية (اختياري)» على اليسار لعدم تحديد اتجاه الكتابة. أصبحا من اليمين كالعنوان والأسباب وحقل التفاصيل.",
      },
      acceptanceCriteria: {
        en: [
          "Every text in «الإبلاغ» starts from the right, wherever it's opened from.",
        ],
        ar: ["كل نص في «الإبلاغ» يبدأ من اليمين أياً كان مكان فتحها."],
      },
      testScenarios: {
        en: [
          "An office's profile › ⋮ › إبلاغ عن المكتب: «سبب البلاغ» and «تفاصيل إضافية» are on the right.",
        ],
        ar: [
          "ملف مكتب ← ⋮ ← إبلاغ عن المكتب: «سبب البلاغ» و«تفاصيل إضافية» على اليمين.",
        ],
      },
      updatedIn: "fix/report-sheet-rtl",
    },
    {
      id: "mobile-ad-details-offline",
      title: {
        en: "Ad details offline say «لا يوجد اتصال بالإنترنت», with a retry",
        ar: "تفاصيل الإعلان دون إنترنت تعرض «لا يوجد اتصال بالإنترنت» مع إعادة المحاولة",
      },
      priority: "P2",
      story: {
        en: "Any failure loading an ad showed «عذراً، حدث خطأ ما» and «هذا العقار غير موجود أو تم حذفه», even when the phone was just offline (QA). The ad screen now tells three cases apart: offline («لا يوجد اتصال بالإنترنت», with «إعادة المحاولة»), gone (a 404: «الإعلان غير متوفر»), and any other failure («تعذر تحميل الإعلان», with «إعادة المحاولة»). «الرجوع للخلف» stays in all three.",
        ar: "كان أي فشل في تحميل إعلان يعرض «عذراً، حدث خطأ ما» و«هذا العقار غير موجود أو تم حذفه» حتى إن كان الجهاز دون إنترنت. أصبحت شاشة الإعلان تميّز ثلاث حالات: دون اتصال («لا يوجد اتصال بالإنترنت» مع «إعادة المحاولة»)، ومحذوف (404: «الإعلان غير متوفر»)، وأي فشل آخر («تعذر تحميل الإعلان» مع «إعادة المحاولة»). ويبقى «الرجوع للخلف» في الثلاث.",
      },
      acceptanceCriteria: {
        en: [
          "Offline: «لا يوجد اتصال بالإنترنت» with «إعادة المحاولة», which loads the ad once back online.",
          "A deleted ad: «الإعلان غير متوفر», no retry.",
          "A server error: «تعذر تحميل الإعلان» with «إعادة المحاولة».",
        ],
        ar: [
          "دون اتصال: «لا يوجد اتصال بالإنترنت» مع «إعادة المحاولة» التي تحمّل الإعلان بعد عودة الاتصال.",
          "إعلان محذوف: «الإعلان غير متوفر» دون إعادة محاولة.",
          "خطأ في الخادم: «تعذر تحميل الإعلان» مع «إعادة المحاولة».",
        ],
      },
      testScenarios: {
        en: [
          "Turn on Airplane Mode, open an ad: «لا يوجد اتصال بالإنترنت»; turn it off and tap «إعادة المحاولة»: the ad shows.",
        ],
        ar: [
          "فعّل وضع الطيران وافتح إعلاناً: «لا يوجد اتصال بالإنترنت»؛ أوقفه واضغط «إعادة المحاولة»: يظهر الإعلان.",
        ],
      },
      updatedIn: "fix/ad-details-offline",
    },
    {
      id: "mobile-blocked-names-rtl",
      title: {
        en: "«المحظورون»: names start from the right, Latin company names too",
        ar: "«المحظورون»: الأسماء تبدأ من اليمين ومنها أسماء الشركات اللاتينية",
      },
      priority: "P2",
      story: {
        en: "In the blocked list the name spans the row with no writing direction, so iOS aligned each name by its first letter: Latin or mixed company names lined up on the left (QA). Names now read right to left like the rest of the app.",
        ar: "في قائمة المحظورين كان الاسم يمتد على السطر دون اتجاه كتابة، فيحاذيه iOS حسب أول حرف: أسماء الشركات اللاتينية أو المختلطة تظهر من اليسار. أصبحت الأسماء من اليمين كبقية التطبيق.",
      },
      acceptanceCriteria: {
        en: [
          "Every name in «المحظورون» starts from the right, whatever its first letter.",
        ],
        ar: ["كل اسم في «المحظورون» يبدأ من اليمين أياً كان أول حرف فيه."],
      },
      testScenarios: {
        en: [
          "Block a company with a Latin name, open الإعدادات › المحظورون: its name sits on the right next to its logo.",
        ],
        ar: [
          "احظر شركة باسم لاتيني ثم افتح الإعدادات ← المحظورون: يظهر اسمها على اليمين بجانب شعارها.",
        ],
      },
      updatedIn: "fix/blocked-names-rtl",
    },
    {
      id: "mobile-sheets-open-every-tap",
      title: {
        en: "The home filter and «+» open on every tap, not every other one",
        ar: "فلتر الرئيسية و«+» يفتحان مع كل ضغطة لا كل ضغطتين",
      },
      priority: "P1",
      story: {
        en: "After closing the home «الفلتر» or the «+» sheet (swipe down or tap outside), the next tap did nothing and the one after opened it (QA, iOS). A bottom sheet unmounts itself from its close animation's callback; when that callback was missed the sheet stayed mounted but hidden, the next present() tried to reopen it and did nothing, and only the tap after mounted a fresh one. presentSheet() now clears such a leftover sheet first and retries once a tap that hasn't started opening the sheet. Used by the home filter and the «+» of individuals, companies and offices, including a guest's «+» (the sign-in sheet) and the quota sheet.",
        ar: "بعد إغلاق «الفلتر» في الرئيسية أو قائمة «+» (بالسحب أو بالضغط خارجها) لم تكن الضغطة التالية تفعل شيئاً وتفتح التي بعدها. كانت القائمة تبقى مركّبة ومخفية عندما يفوت استدعاء نهاية حركة الإغلاق، فتحاول الضغطة التالية إعادة فتحها دون نتيجة. أصبح presentSheet() يزيل القائمة المتبقية أولاً ويعيد المحاولة مرة إن لم تبدأ بالفتح. يُستخدم في فلتر الرئيسية و«+» للأفراد والشركات والمكاتب، ومنها «+» للزائر (نافذة تسجيل الدخول) ونافذة نفاد الرصيد.",
      },
      acceptanceCriteria: {
        en: [
          "The home filter opens on every tap after closing it by swipe, outside tap or ✕.",
          "«+» (individual, company, office) opens on every tap the same way.",
          "An open sheet isn't re-animated by a tap.",
        ],
        ar: [
          "يفتح فلتر الرئيسية مع كل ضغطة بعد إغلاقه بالسحب أو الضغط خارجه أو ✕.",
          "«+» (فرد، شركة، مكتب) يفتح مع كل ضغطة بالطريقة نفسها.",
          "لا تعيد الضغطة تحريك قائمة مفتوحة.",
        ],
      },
      testScenarios: {
        en: [
          "Home: tap الفلتر, swipe it down; tap again; tap outside; tap again: it opens every time. Repeat with «+».",
        ],
        ar: [
          "الرئيسية: اضغط الفلتر ثم اسحبه للأسفل؛ اضغط مرة أخرى؛ اضغط خارجه؛ اضغط مرة أخرى: يفتح في كل مرة. كرر مع «+».",
        ],
      },
      updatedIn: "fix/plus-guest-sheet",
    },
    {
      id: "mobile-delete-profile-leaves-its-screens",
      title: {
        en: "Deleting the company (or office) profile leaves its screens at once, no restart",
        ar: "حذف ملف الشركة (أو المكتب) يغلق شاشاتها فوراً دون إعادة تشغيل",
      },
      priority: "P1",
      story: {
        en: "«اعدادات الحساب» lives in the personal group, opened over the company's tabs. After «حذف هذا الملف فقط», going home dismissed that stack back to its first screen — the deleted company's tabs — so its screens and tab bar stayed until the app was restarted (QA, iOS). The stack holding the profiles is now reset in one step to the next profile's home: nothing of the deleted profile stays mounted, and back can't return to it.",
        ar: "«اعدادات الحساب» ضمن مجموعة الملف الشخصي وتُفتح فوق تبويبات الشركة. بعد «حذف هذا الملف فقط» كان الرجوع للرئيسية يعيد ذلك المكدس إلى أول شاشة فيه، أي تبويبات الشركة المحذوفة، فتبقى شاشاتها وشريطها حتى إعادة تشغيل التطبيق. أصبح المكدس يُعاد ضبطه دفعة واحدة إلى رئيسية الملف التالي: لا يبقى شيء من الملف المحذوف ولا يمكن الرجوع إليه.",
      },
      acceptanceCriteria: {
        en: [
          "After deleting the company from settings, the personal home and tab bar show at once.",
          "No company screen or tab is reachable (swipe back, tabs) without restarting.",
          "Deleting the whole account and switching profiles behave as before.",
        ],
        ar: [
          "بعد حذف الشركة من الإعدادات تظهر رئيسية الملف الشخصي وشريطه فوراً.",
          "لا يمكن الوصول إلى أي شاشة أو تبويب للشركة (السحب للخلف، التبويبات) دون إعادة تشغيل.",
          "حذف الحساب بالكامل والتبديل بين الملفات كما كانا.",
        ],
      },
      testScenarios: {
        en: [
          "Account with a personal and a company profile, on the company: المزيد → اعدادات الحساب → حذف الحساب → حذف هذا الملف فقط → حذف: the personal home shows; swipe back and browse the tabs: no company screen.",
        ],
        ar: [
          "حساب بملف شخصي وشركة، على الشركة: المزيد ← اعدادات الحساب ← حذف الحساب ← حذف هذا الملف فقط ← حذف: تظهر الرئيسية الشخصية؛ اسحب للخلف وتنقل بين التبويبات: لا تظهر شاشة للشركة.",
        ],
      },
      updatedIn: "fix/delete-profile-stale-tabs",
    },
    {
      id: "mobile-checkout-screen",
      title: {
        en: "«الدفع»: one checkout for packages, company plans and featuring an ad, with «كود الخصم»",
        ar: "«الدفع»: شاشة دفع واحدة للباقات واشتراك الشركة وتمييز الإعلان، مع «كود الخصم»",
      },
      priority: "P1",
      story: {
        en: "Buying an ad package, a company plan or featuring an ad now opens «الدفع» (Figma 5557:142956) instead of going straight to Tap. It shows what is bought, «كود الخصم» (checked by the server; its reason shows under the field), «طريقة الدفع» (Apple Pay on iOS, Google Pay on Android, card, KNET — as the server offers), and «ملخص الدفع» (price, discount, total). «اتمام الدفع» stays grey until a method is chosen and opens Tap's page on that method. The outcome shows in the app: «تم الدفع بنجاح» with what was activated, or «تعذر إتمام الدفع» with «إعادة المحاولة» / «إغلاق». A code covering the whole price is paid without Tap.",
        ar: "شراء باقة إعلانات أو اشتراك شركة أو تمييز إعلان يفتح الآن «الدفع» بدل الذهاب إلى Tap مباشرة. تعرض ما يُشترى و«كود الخصم» (يتحقق منه الخادم ويظهر سببه تحت الحقل) و«طريقة الدفع» (Apple Pay على iOS وGoogle Pay على أندرويد والبطاقة وكي نت حسب ما يتيحه الخادم) و«ملخص الدفع». «اتمام الدفع» رمادي حتى تُختار طريقة ويفتح صفحة Tap عليها. والنتيجة داخل التطبيق: «تم الدفع بنجاح» أو «تعذر إتمام الدفع» مع «إعادة المحاولة» و«إغلاق». والكود الذي يغطي السعر كاملاً يُدفع دون Tap.",
      },
      acceptanceCriteria: {
        en: [
          "Packages, company plans and featuring all open «الدفع».",
          "A valid code shows the discount and the new total; an invalid one shows the server's reason.",
          "«اتمام الدفع» is disabled until a method is chosen; Tap opens on that method.",
          "Success and failure show the in-app popups; a 100% code pays without Tap.",
        ],
        ar: [
          "الباقات واشتراك الشركة والتمييز كلها تفتح «الدفع».",
          "الكود الصحيح يظهر الخصم والإجمالي الجديد؛ وغير الصحيح يظهر سبب الخادم.",
          "«اتمام الدفع» معطل حتى تُختار طريقة؛ وتفتح Tap عليها.",
          "النجاح والفشل يظهران داخل التطبيق؛ وكود 100% يدفع دون Tap.",
        ],
      },
      testScenarios: {
        en: [
          "As an individual: الباقات → choose one → «الدفع»; apply SAVE25 (created in the admin): discount and total update; pay with KNET on Tap test keys → «تم الدفع بنجاح».",
          "As a company: الباقات → a plan → «الدفع» → cancel on Tap → no charge, the screen stays.",
          "Feature an ad → «الدفع» shows «ثمن التمييز».",
        ],
        ar: [
          "كفرد: الباقات ← اختر باقة ← «الدفع»؛ طبّق SAVE25 (من لوحة الإدارة): يتغير الخصم والإجمالي؛ ادفع بكي نت بمفاتيح Tap التجريبية ← «تم الدفع بنجاح».",
          "كشركة: الباقات ← خطة ← «الدفع» ← ألغِ في Tap ← لا خصم وتبقى الشاشة.",
          "ميّز إعلاناً ← «الدفع» يعرض «ثمن التمييز».",
        ],
      },
      updatedIn: "feat/checkout-screen-app",
    },
    {
      id: "mobile-block-company-office",
      title: {
        en: "Blocking a company or office closes its profile, hides it from the lists and refuses requests both ways",
        ar: "حظر شركة أو مكتب يغلق ملفه ويخفيه من القوائم ويمنع الطلبات بين الطرفين",
      },
      priority: "P1",
      story: {
        en: "After «حظر» on a company's or office's profile, the profile stayed open, the company stayed in the companies tab, and «طلب عرض سعر» still sent it a request. Now the profile closes on a successful block; the companies and offices lists (signed in) leave out accounts blocked either way; a blocked profile opened again shows no request, chat or call buttons; and the API refuses a request to a company or office blocked either way (403 «لا يمكنك إرسال طلب إلى هذه الجهة»), and a company can't open or answer a request from a client blocked either way.",
        ar: "بعد «حظر» في ملف شركة أو مكتب، كان الملف يبقى مفتوحاً، وتبقى الشركة في تبويب الشركات، ويرسل «طلب عرض سعر» طلباً إليها. الآن يُغلق الملف بعد الحظر؛ وقوائم الشركات والمكاتب (للمسجّل) تُخفي الحسابات المحظورة من الطرفين؛ والملف المحظور إن فُتح لا يعرض أزرار الطلب أو المحادثة أو الاتصال؛ والخادم يرفض الطلب إلى شركة أو مكتب محظور من أي طرف (403 «لا يمكنك إرسال طلب إلى هذه الجهة»)، ولا تستطيع الشركة فتح أو الرد على طلب عميل محظور.",
      },
      acceptanceCriteria: {
        en: [
          "Block a company from its profile: the profile closes and the company is gone from the companies tab.",
          "Block an office: the profile closes and it is gone from the offices list.",
          "Opening a blocked company or office again shows no request, chat or call button.",
          "A request to a blocked company (e.g. from an older screen) is refused.",
          "Unblocking brings it back.",
        ],
        ar: [
          "حظر شركة من ملفها: يُغلق الملف وتختفي من تبويب الشركات.",
          "حظر مكتب: يُغلق الملف ويختفي من قائمة المكاتب.",
          "فتح شركة أو مكتب محظور مرة أخرى لا يعرض زر طلب أو محادثة أو اتصال.",
          "الطلب إلى شركة محظورة (من شاشة قديمة مثلاً) يُرفض.",
          "إلغاء الحظر يعيدها.",
        ],
      },
      testScenarios: {
        en: [
          "Signed in, open a company → ⋮ → حظر الشركة → confirm: back on the list without it.",
          "Repeat with an office; then unblock from الإعدادات and check both are back.",
        ],
        ar: [
          "بحساب مسجّل، افتح شركة ← ⋮ ← حظر الشركة ← تأكيد: العودة للقائمة دونها.",
          "كرر مع مكتب؛ ثم ألغِ الحظر من الإعدادات وتحقق من عودتهما.",
        ],
      },
      updatedIn: "fix/block-company-office",
    },
    {
      id: "mobile-invoice-download",
      title: {
        en: "Invoices: «تحميل» saves the PDF to the device (no «قريباً», no share sheet)",
        ar: "الفواتير: «تحميل» يحفظ ملف PDF على الجهاز (لا «قريباً» ولا نافذة المشاركة)",
      },
      priority: "P1",
      story: {
        en: "On الفواتير, a paid invoice's «تحميل» only said «سيتم تحميل الفاتورة قريباً», and the top bar's download icon opened the share sheet; the service invoices' card, details and top-bar downloads opened the share sheet too. Now each makes the PDF (one invoice, or the statement of the list) and saves it into a folder the user picks: the Files app on iOS, e.g. Downloads on Android. The folder is asked for once per app session (iOS grants access until the app restarts); a taken name gets «(2)». «تم التحميل» confirms it; cancelling the picker saves nothing and says nothing.",
        ar: "في الفواتير، كان «تحميل» في الفاتورة المدفوعة يقول «سيتم تحميل الفاتورة قريباً» فقط، وأيقونة التحميل في الأعلى تفتح نافذة المشاركة؛ وكذلك تحميل فواتير الخدمات. الآن يُنشأ ملف PDF (فاتورة واحدة أو كشف القائمة) ويُحفظ في مجلد يختاره المستخدم: تطبيق الملفات على iOS، أو التنزيلات على Android. يُطلب المجلد مرة في كل جلسة، والاسم المكرر يُضاف له «(2)». تؤكد «تم التحميل» الحفظ؛ وإلغاء الاختيار لا يحفظ شيئاً.",
      },
      acceptanceCriteria: {
        en: [
          "Android: a paid invoice's «تحميل» asks for a folder, then saves «فاتورة-<رقم>.pdf» there and shows «تم التحميل».",
          "iPhone: «تحميل» opens iOS's sheet with «فاتورة-<رقم>.pdf», and «حفظ في الملفات» saves it in Files (no folder picker; saving into a picked folder didn't work on iPhone).",
          "The top-bar download saves «كشف-الفواتير.pdf» the same way on each platform.",
          "The second download in the same session saves without asking again.",
          "Service invoices (card, details, top bar) save the same way.",
          "Cancelling the folder picker (Android) or the sheet (iPhone) saves nothing.",
        ],
        ar: [
          "Android: «تحميل» في فاتورة مدفوعة يطلب مجلداً ثم يحفظ «فاتورة-<رقم>.pdf» ويظهر «تم التحميل».",
          "iPhone: «تحميل» يفتح نافذة iOS بالملف «فاتورة-<رقم>.pdf»، و«حفظ في الملفات» يحفظه في الملفات (دون اختيار مجلد؛ لم يكن الحفظ في مجلد مختار يعمل على iPhone).",
          "أيقونة التحميل في الأعلى تحفظ «كشف-الفواتير.pdf» بالطريقة نفسها على كل منصة.",
          "التحميل الثاني في الجلسة نفسها يحفظ دون سؤال.",
          "فواتير الخدمات (البطاقة والتفاصيل والأعلى) تحفظ بالطريقة نفسها.",
          "إلغاء اختيار المجلد (Android) أو النافذة (iPhone) لا يحفظ شيئاً.",
        ],
      },
      testScenarios: {
        en: [
          "On iPhone: الفواتير → «تحميل» on a paid invoice → «حفظ في الملفات» → pick a folder → open Files and find «فاتورة-<رقم>.pdf».",
          "Repeat on Android (pick Downloads), and with the top-bar icon.",
        ],
        ar: [
          "على iPhone: الفواتير ← «تحميل» في فاتورة مدفوعة ← «حفظ في الملفات» ← اختر مجلداً ← افتح الملفات وابحث عن «فاتورة-<رقم>.pdf».",
          "كرر على Android (اختر التنزيلات)، وبأيقونة الأعلى.",
        ],
      },
      updatedIn: "fix/invoice-card-download",
    },
    {
      id: "mobile-home-filter-sheet",
      title: {
        en: "Home: the filter button opens «تصفية البحث» (Figma), not the sort",
        ar: "الرئيسية: زر التصفية يفتح «تصفية البحث» (Figma) لا الترتيب",
      },
      priority: "P1",
      story: {
        en: "The filter button next to عقارات / مكاتب عقارية opened «الترتيب حسب» (sorting; that stays above the list). It now opens «تصفية البحث» (Figma 5550:138840 بيع, 5550:138765 ايجار, 5550:138675 بدل) with tabs بيع / ايجار / بدل / مكاتب. بيع and ايجار: المحافظة, المنطقة, فئة العقار (شاليه، شقة، بيت، تجاري، عمارة، مكتب، أرض، جاخور، مزرعة، مصنع / مخزن; several at once; مصنع / مخزن is the INDUSTRIAL category, صناعي on the add form) and السعر (the most to pay). بدل: المحافظة, المنطقة, سنة الطلب, السنة المطلوبة, الحالة (مبنى / أرض) and السعر. مكاتب: المحافظة and المنطقة, matched in the offices' addresses. «عرض النتائج» stays grey until something is set; it filters that list and shows it, and a gold dot on the button marks a filtered list. «إعادة التعيين» clears that tab and its list. Each tab keeps its own filters.",
        ar: "كان زر التصفية بجانب عقارات / مكاتب عقارية يفتح «الترتيب حسب» (الترتيب باقٍ فوق القائمة). أصبح يفتح «تصفية البحث» (Figma) بتبويبات بيع / ايجار / بدل / مكاتب. بيع وايجار: المحافظة، المنطقة، فئة العقار (شاليه، شقة، بيت، تجاري، عمارة، مكتب، أرض، جاخور، مزرعة، مصنع / مخزن؛ أكثر من فئة؛ مصنع / مخزن هي فئة صناعي في نموذج الإضافة) والسعر (الحد الأعلى). بدل: المحافظة، المنطقة، سنة الطلب، السنة المطلوبة، الحالة (مبنى / أرض) والسعر. مكاتب: المحافظة والمنطقة حسب عنوان المكتب. «عرض النتائج» رمادي حتى يُحدَّد شيء، ثم يصفّي تلك القائمة ويعرضها، ونقطة ذهبية على الزر تدل على قائمة مصفّاة. «إعادة التعيين» يمسح ذلك التبويب وقائمته. لكل تبويب تصفيته.",
      },
      acceptanceCriteria: {
        en: [
          "The filter button opens «تصفية البحث» on the tab of the list on screen; «الترتيب حسب» still sorts.",
          "بيع / ايجار: picking شقة and «عرض النتائج» shows only apartments for sale / rent.",
          "بيع / ايجار: أرض, جاخور, مزرعة and مصنع / مخزن each show only that category's ads (مصنع / مخزن: the صناعي ads).",
          "بدل: years, الحالة and price narrow the swap list.",
          "مكاتب: a governorate or area narrows the offices list.",
          "A filtered list shows a gold dot on the button; «إعادة التعيين» clears it.",
        ],
        ar: [
          "زر التصفية يفتح «تصفية البحث» على تبويب القائمة المعروضة؛ و«الترتيب حسب» ما زال يرتب.",
          "بيع / ايجار: اختيار شقة ثم «عرض النتائج» يعرض الشقق فقط.",
          "بيع / ايجار: أرض وجاخور ومزرعة ومصنع / مخزن كلٌّ يعرض إعلانات فئته فقط (مصنع / مخزن: إعلانات صناعي).",
          "بدل: السنوات والحالة والسعر تضيّق قائمة البدل.",
          "مكاتب: المحافظة أو المنطقة تضيّق قائمة المكاتب.",
          "القائمة المصفّاة تُظهر نقطة ذهبية على الزر؛ و«إعادة التعيين» يمسحها.",
        ],
      },
      testScenarios: {
        en: [
          "On بيع, open the filter, pick شقة and a governorate, «عرض النتائج»; then «إعادة التعيين».",
          "Repeat on بدل with سنة الطلب and أرض, and on مكاتب with an area.",
        ],
        ar: [
          "في بيع، افتح التصفية، اختر شقة ومحافظة، «عرض النتائج»؛ ثم «إعادة التعيين».",
          "كرر في بدل بسنة الطلب وأرض، وفي مكاتب بمنطقة.",
        ],
      },
      updatedIn: "feat/filter-more-categories",
    },
    {
      id: "mobile-late-identity-home",
      title: {
        en: "A company or office opened while the API was unreachable lands on its own home once it loads",
        ar: "الشركة أو المكتب المفتوح أثناء تعذر الوصول للخادم ينتقل لرئيسيته بعد التحميل",
      },
      priority: "P1",
      story: {
        en: "QA bug: opening the app while the API was restarting (or offline) showed a company's account in the individual layout (الرئيسية / شركات / نشاطي / المزيد, the individual home), because launch picks the home from the profile and the profile request had failed. Now, when the profile loads later as a company or office while the individual screens are showing, the app moves to that profile's home. It reacts only to that first load: a company opening the notifications (kept with the individual screens) stays there, and switching profile works as before.",
        ar: "خلل من الاختبار: فتح التطبيق أثناء إعادة تشغيل الخادم (أو دون اتصال) كان يعرض حساب الشركة بتخطيط الأفراد (الرئيسية / شركات / نشاطي / المزيد، ورئيسية الأفراد)، لأن الإقلاع يختار الرئيسية حسب الحساب وكان طلب الحساب قد فشل. الآن، عندما يُحمَّل الحساب لاحقاً كشركة أو مكتب والتطبيق على شاشات الأفراد، ينتقل لرئيسية ذلك الحساب. ويحدث ذلك عند أول تحميل فقط: الشركة التي تفتح الإشعارات (المحفوظة مع شاشات الأفراد) تبقى فيها، وتبديل الحساب يعمل كما كان.",
      },
      acceptanceCriteria: {
        en: [
          "With a company active, stop the API, reopen the app, start the API, pull to refresh: the company home with its own tabs.",
          "A company opening الإشعارات stays on it.",
        ],
        ar: [
          "والشركة هي الحساب النشط: أوقف الخادم وأعد فتح التطبيق ثم شغّل الخادم واسحب للتحديث: رئيسية الشركة بتبويباتها.",
          "الشركة التي تفتح الإشعارات تبقى فيها.",
        ],
      },
      testScenarios: {
        en: [
          "As a company: kill the API, force-quit and reopen the app (it shows individual screens), start the API and pull to refresh on الرئيسية or open المزيد: the app moves to the company home.",
        ],
        ar: [
          "كشركة: أوقف الخادم وأغلق التطبيق وأعد فتحه (يعرض شاشات الأفراد)، ثم شغّل الخادم واسحب للتحديث في الرئيسية أو افتح المزيد: ينتقل التطبيق لرئيسية الشركة.",
        ],
      },
      updatedIn: "feat/avatar-pill-idle-state",
    },
    {
      id: "mobile-business-studio",
      title: {
        en: "«الاستوديو»: a company's or office's stories, archive and highlights (المميزة)",
        ar: "«الاستوديو»: قصص الشركة أو المكتب وأرشيفها ومميزاتها",
      },
      priority: "P1",
      story: {
        en: "Company and office homes have «الرئيسية / الاستوديو» beside the pill (the same switch as the individual home's «الرئيسية / القصص»); the header stays while the two fade. The studio: الآن (a «قصة جديدة» tile, then the live stories with their views and hours left, each opening the viewer), المميزة («جديدة», then each highlight's cover and title; a tap plays it, a long press offers تعديل and حذف المميزة; with two or more, «ترتيب» shows arrows under each to move it earlier or later, saved on «تم»), and الأرشيف (the last 30 days, three to a row with the day; a tap plays it; «تحديد» picks stories in order and «إضافة إلى المميزة» opens a sheet listing the highlights with their covers («موجودة فيها» when one has them all) to add them at its end, or «مميزة جديدة»). The highlight form: name (20 letters), stories in the order picked (the archive, plus older ones it already keeps), and its cover; editing also deletes. In the viewer, the author's options on its own story are a sheet inside the viewer: إضافة إلى المميزة (then the highlights with their covers, «موجودة فيها» when it's there already, or «مميزة جديدة»), or إزالة من المميزة when playing one of its highlights, and حذف القصة (with its confirmation). Company and office profiles show their highlights inside the header card, under the rating and bio, above its numbers; a tap plays one. The + on the logo is gone. The «يحدث الآن» quick view now appears at once, without the fade that showed the home through it.",
        ar: "في رئيسية الشركة والمكتب «الرئيسية / الاستوديو» بجانب الكبسولة (المبدّل نفسه في رئيسية الأفراد «الرئيسية / القصص»)؛ ويبقى الرأس ثابتاً أثناء التبديل. الاستوديو: الآن (بطاقة «قصة جديدة» ثم القصص الحية بمشاهداتها وساعاتها المتبقية، وكل منها يفتح العارض)، والمميزة («جديدة» ثم غلاف كل مميزة واسمها؛ الضغط يعرضها، والضغط المطول يعرض تعديل وحذف المميزة؛ ومع اثنتين أو أكثر يُظهر «ترتيب» أسهماً تحت كل منها لتقديمها أو تأخيرها، ويُحفظ عند «تم»)، والأرشيف (آخر 30 يوماً، ثلاثة في الصف مع اليوم؛ الضغط يعرض القصة؛ و«تحديد» يختار القصص بالترتيب و«إضافة إلى المميزة» يفتح نافذة بالمميزات وأغلفتها («موجودة فيها» إن كانت تحويها كلها) لإضافتها في آخرها، أو «مميزة جديدة»). نموذج المميزة: الاسم (20 حرفاً)، والقصص بترتيب اختيارها (من الأرشيف، ومعها الأقدم المحفوظة فيها أصلاً)، والغلاف؛ والتعديل يتيح الحذف أيضاً. وفي العارض خيارات صاحب القصة نافذة داخل العارض: إضافة إلى المميزة (ثم المميزات بأغلفتها، و«موجودة فيها» إن كانت فيها، أو «مميزة جديدة»)، أو إزالة من المميزة عند عرض إحدى مميزاته، وحذف القصة (مع التأكيد). وتعرض ملفات الشركات والمكاتب مميزاتها تحت الرأس؛ والضغط يعرضها. وأزيلت علامة + من الشعار. ويظهر العرض السريع «يحدث الآن» فوراً، دون التلاشي الذي كان يُظهر الرئيسية من خلاله.",
      },
      acceptanceCriteria: {
        en: [
          "The switch slides between الرئيسية and الاستوديو; the dashboard keeps its scroll when coming back.",
          "A story posted from the studio appears under الآن; after 24 hours it moves to الأرشيف.",
          "Adding stories to a highlight from the archive or from the viewer shows it in المميزة and on the profile.",
          "The viewer's options on an own story open inside the viewer, not after closing it.",
        ],
        ar: [
          "ينزلق المبدّل بين الرئيسية والاستوديو؛ وتحتفظ اللوحة بموضعها عند العودة.",
          "القصة المنشورة من الاستوديو تظهر تحت الآن؛ وبعد 24 ساعة تنتقل إلى الأرشيف.",
          "إضافة قصص لمميزة من الأرشيف أو من العارض تُظهرها في المميزة وفي الملف.",
          "خيارات صاحب القصة في العارض تفتح داخل العارض، لا بعد إغلاقه.",
        ],
      },
      testScenarios: {
        en: [
          "Locally: `pnpm --filter api pulse:demo studio`, then as the company open «الاستوديو»: الأرشيف has the 1, 3, 8 and 20-day stories; «مشاريعنا» and «عروض» are under المميزة. «تحديد» two archive stories › «إضافة إلى المميزة» › «عروض»: it now has 3. Long-press «عروض» › تعديل: rename it, pick another cover, save. From an individual account open the company's profile: both highlights show; tap one: it plays; report it.",
          "Open one of your live stories › ⋯: the sheet opens over the story; «إضافة إلى المميزة» › «مشاريعنا»: «أضيفت إلى «مشاريعنا»»; play «مشاريعنا» › ⋯ › «إزالة من المميزة».",
        ],
        ar: [
          "محلياً: `pnpm --filter api pulse:demo studio`، ثم كشركة افتح «الاستوديو»: في الأرشيف قصص 1 و3 و8 و20 يوماً؛ و«مشاريعنا» و«عروض» تحت المميزة. «تحديد» قصتين من الأرشيف › «إضافة إلى المميزة» › «عروض»: صارت 3. اضغط مطولاً على «عروض» › تعديل: غيّر اسمها واختر غلافاً آخر واحفظ. ومن حساب فرد افتح ملف الشركة: تظهر المميزتان؛ اضغط إحداهما: تُعرض؛ أبلغ عنها.",
          "افتح إحدى قصصك الحية › ⋯: تفتح النافذة فوق القصة؛ «إضافة إلى المميزة» › «مشاريعنا»: «أضيفت إلى «مشاريعنا»»؛ اعرض «مشاريعنا» › ⋯ › «إزالة من المميزة».",
        ],
      },
      updatedIn: "feat/avatar-pill-idle-state",
    },
    {
      id: "mobile-home-bar",
      title: {
        en: "One symmetrical top bar for the individual, company and office homes",
        ar: "شريط علوي واحد متناظر لرئيسية الفرد والشركة والمكتب",
      },
      priority: "P1",
      story: {
        en: "Owner: make the home's top bar symmetrical. The avatar pill (right) and the mode switch (left) now have the same width, every piece is 44pt tall with the same border and shadow, and the map button sits exactly in the middle of the individual home's bar. Company and office homes use the same bar; its middle stays empty unless the `business-hub` flag is on, which puts «مركز العمل» there (mobile-business-hub). There the open pill hides «مركز العمل» on a tablet too, so the two are never open together. The closed pill keeps its width whatever it shows, with the red count, the notch or the time-of-day glyph centred between the photo and ‹. Opening the pill fades the map out on phones (both fit on a tablet) and the switch doesn't move. Chats and the bell are 44pt to touch. With large system fonts the switch's name grows only as far as its side allows, and on a 320pt phone it shows without its icon. What each part does is unchanged (mobile-home-top-bar-and-stories, mobile-business-home-pill).",
        ar: "المالك: اجعل الشريط العلوي للرئيسية متناظراً. لكبسولة الصورة (يمين) والمبدّل (يسار) الآن العرض نفسه، وكل قطعة بارتفاع 44 نقطة وبالإطار والظل نفسيهما، وزر الخريطة في منتصف شريط رئيسية الأفراد تماماً. وتستخدم رئيسية الشركة والمكتب الشريط نفسه؛ ويبقى وسطه فارغاً ما لم يكن مفتاح `business-hub` مفعّلاً، فيظهر فيه «مركز العمل» (mobile-business-hub). وهناك تخفي الكبسولة المفتوحة «مركز العمل» على الجهاز اللوحي أيضاً، فلا يُفتحان معاً. وتحافظ الكبسولة المغلقة على عرضها أياً كان ما تعرضه، والرقم الأحمر أو النبض أو رمز وقت اليوم في المنتصف بين الصورة و‹. وفتح الكبسولة يخفي الخريطة على الهواتف (ويتسع الجهاز اللوحي لهما) ولا يتحرك المبدّل. ومساحة لمس المحادثات والجرس 44 نقطة. ومع خطوط النظام الكبيرة يكبر اسم المبدّل بقدر ما يتسع له جانبه فقط، ويظهر بلا أيقونته على هاتف بعرض 320 نقطة. ووظيفة كل جزء كما هي (mobile-home-top-bar-and-stories وmobile-business-home-pill).",
      },
      acceptanceCriteria: {
        en: [
          "The pill and the switch are equally wide, and the map is centred on the screen, on 360, 375, 393 and 430pt phones.",
          "Nothing in the bar moves when an unread count or the notch appears or goes.",
          "Opening the pill shows chats and the bell in full, fades the map out on a phone, and leaves the switch in place; closing brings the map back.",
          "Switching the mode keeps both sides' widths.",
        ],
        ar: [
          "الكبسولة والمبدّل بالعرض نفسه، والخريطة في منتصف الشاشة، على هواتف بعرض 360 و375 و393 و430 نقطة.",
          "لا يتحرك شيء في الشريط عند ظهور الرقم الأحمر أو النبض أو اختفائهما.",
          "فتح الكبسولة يعرض المحادثات والجرس كاملين ويخفي الخريطة على الهاتف ويبقي المبدّل مكانه؛ وإغلاقها يعيد الخريطة.",
          "تبديل الوضع يحافظ على عرض الجانبين.",
        ],
      },
      testScenarios: {
        en: [
          "On an iPhone and an Android phone, open the individual, company and office homes; open and close the pill with a tap and with a swipe, and switch modes.",
          "Set the largest system font: the switch's name stays readable and inside its side.",
          "Run the home-bar, avatar-pill and HomeTopBar specs.",
        ],
        ar: [
          "على iPhone وهاتف Android افتح رئيسية الفرد والشركة والمكتب؛ وافتح الكبسولة وأغلقها بالضغط وبالسحب، وبدّل الوضع.",
          "اختر أكبر خط للنظام: يبقى اسم المبدّل مقروءاً وداخل جانبه.",
          "شغّل اختبارات home-bar وavatar-pill وHomeTopBar.",
        ],
      },
      updatedIn: "feat/business-hub",
    },
    {
      id: "mobile-business-home-pill",
      title: {
        en: "Company and office homes: the avatar pill with its notch, and «الرئيسية / الاستوديو»",
        ar: "رئيسية الشركة والمكتب: كبسولة الصورة مع النبض، و«الرئيسية / الاستوديو»",
      },
      priority: "P1",
      story: {
        en: "The company and office homes' header is now the individual home's avatar pill, with the «الرئيسية / الاستوديو» switch on the left (see mobile-business-studio): the logo, the red unread count with the shaking ‹, or the notch («النبض») and its quick view, or the time-of-day glyph; a tap or a swipe opens it to chats (company-chats / office-chats) and the bell; a double tap on the logo opens the profile switcher. The greeting, name, bell and the story row are gone. A company's notch: billing (red: an overdue invoice or an expired plan, → company-plans; amber: the trial or plan ends within 5 days), private requests waiting for its reply, its offers accepted in the last 3 days, new public requests of its specialty from the last day (each → the request, or the requests list when several), and its live story (views, hours left → its stories). An office's notch: ad credits running out (0 red, 1 amber → plans), its ads expiring within 3 days (→ its listings), and its live story. With the `business-hub` flag on (mobile-business-hub), the notch keeps only good news: the live story's views, and for a company its new public requests (open to every company of the specialty, not addressed to it); what needs an answer moves to «مركز العمل». With the flag off the notch is unchanged.",
        ar: "أصبح رأس رئيسية الشركة والمكتب هو كبسولة الصورة التي في رئيسية الأفراد، ومبدّل «الرئيسية / الاستوديو» على اليسار (راجع mobile-business-studio): الشعار، والرقم الأحمر لغير المقروء مع اهتزاز ‹، أو النبض وعرضه السريع، أو رمز وقت اليوم؛ الضغط أو السحب يفتحها على المحادثات (company-chats / office-chats) والجرس؛ والضغط مرتين على الشعار يفتح تبديل الحساب. وأزيلت التحية والاسم والجرس وشريط القصص. نبض الشركة: الفوترة (أحمر: فاتورة متأخرة أو باقة منتهية ← company-plans؛ كهرماني: تنتهي التجربة أو الباقة خلال 5 أيام)، والطلبات الخاصة التي تنتظر ردها، وعروضها المقبولة خلال آخر 3 أيام، والطلبات العامة الجديدة في تخصصها خلال آخر يوم (كل منها ← الطلب، أو قائمة الطلبات إن تعددت)، وقصتها الحية (المشاهدات والساعات المتبقية ← قصصها). نبض المكتب: رصيد الإعلانات ينفد (0 أحمر، 1 كهرماني ← الباقات)، وإعلاناته التي تنتهي خلال 3 أيام (← إعلاناته)، وقصته الحية. ومع تفعيل مفتاح `business-hub` (mobile-business-hub) لا يبقى في النبض إلا الأخبار الجيدة: مشاهدات القصة الحية، وللشركة الطلبات العامة الجديدة (المتاحة لكل شركات التخصص وغير الموجهة إليها)؛ وينتقل ما يحتاج رداً إلى «مركز العمل». ومع إيقاف المفتاح يبقى النبض كما هو.",
      },
      acceptanceCriteria: {
        en: [
          "The header shows the pill (its photo is the logo, with no +) and «الرئيسية / الاستوديو»; stories are added from the studio.",
          "The pill opens to the profile's own chats list and the notifications.",
          "Each notch item appears as listed, most pressing first, and its row opens the right screen.",
          "With business-hub on, the notch shows only the live story and (company) new public requests; billing, private requests, accepted offers, expiring ads and ad credits are only in «مركز العمل».",
        ],
        ar: [
          "يعرض الرأس الكبسولة (صورتها الشعار، بلا +) و«الرئيسية / الاستوديو»؛ وتُضاف القصص من الاستوديو.",
          "تفتح الكبسولة على قائمة محادثات الحساب نفسه والإشعارات.",
          "يظهر كل عنصر في النبض كما هو موصوف، الأهم أولاً، ويفتح صفه الشاشة الصحيحة.",
          "مع تفعيل business-hub لا يعرض النبض إلا القصة الحية و(للشركة) الطلبات العامة الجديدة؛ والفوترة والطلبات الخاصة والعروض المقبولة والإعلانات المنتهية ورصيد الإعلانات في «مركز العمل» فقط.",
        ],
      },
      testScenarios: {
        en: [
          "Locally: `pnpm --filter api pulse:demo company` (and `office`), switch to that profile with a double tap on the photo: the notch takes turns through the items; the quick view lists them; each row opens its screen. `pnpm --filter api pulse:demo clear` removes them.",
          "As a company, open «الاستوديو» › «قصة جديدة» and publish a story: «قصتك: 0 مشاهدة» appears in the notch.",
        ],
        ar: [
          "محلياً: `pnpm --filter api pulse:demo company` (و`office`)، وانتقل لذلك الحساب بالضغط مرتين على الصورة: يتناوب النبض على العناصر؛ ويسردها العرض السريع؛ وكل صف يفتح شاشته. و`pnpm --filter api pulse:demo clear` يزيلها.",
          "كشركة افتح «الاستوديو» › «قصة جديدة» وانشر قصة: يظهر «قصتك: 0 مشاهدة» في النبض.",
        ],
      },
      updatedIn: "feat/business-hub",
    },
    {
      id: "mobile-business-hub",
      title: {
        en: "«مركز العمل» on the company and office homes (business-hub flag)",
        ar: "«مركز العمل» في رئيسية الشركة والمكتب (مفتاح business-hub)",
      },
      priority: "P1",
      story: {
        en: "Behind the `business-hub` flag (migration 20261220200000_business_hub_flag adds it OFF). Off, unknown or loading, the company and office homes are unchanged: the bar's middle is empty and the notch is as in mobile-business-home-pill. On, the middle of the bar has «مركز العمل»: a round button the size, border and shadow of the individual's map button, with a red number of the things that need an answer (9+ above 9, none at zero, none while loading or after an error); a screen reader hears «مركز العمل، 3 أمور تحتاج ردك». A tap opens a card under the bar (a tap outside closes it). «يحتاج ردك»: up to four rows, most urgent first (red, then amber, then the rest), each opening its screen. Company: billing (overdue invoice or expired plan red, trial or plan ending within 5 days amber → company-plans), private requests waiting for its reply (→ the request, or «الطلبات» on the private list), its offers accepted in the last 3 days (→ the request or the list). Office: its ads expiring within 3 days (→ عقارات المكتب) and ad credits running out (→ الباقات), counting its free ads as «عقارات المكتب» does, so «نفد رصيد إعلاناتك» never shows while a free ad is left. Each request, offer and expiring ad counts as one; a bill or the balance as one thing. Nothing waiting: «لا شيء بانتظارك». «اليوم»: a company sees «طلبات وصلت اليوم» (private and public requests created since midnight Kuwait time) and «مشاهدات قصتك»; an office sees «إعلانات متبقية في رصيدك» (packages plus free ads) and «مشاهدات قصتك». The unread messages, today's messages and the views are left out: the four figures right below already show them (and the office's «4 اليوم» counts archived chats). With no live story it says «لا قصة منشورة», not 0. While loading a figure shows a spinner; after an error it says «تعذّر التحميل» and a tap tries again. «اختصارات»: «قائمة العملاء» (a company's always; an office's only with business-stories, as in «المزيد») and «مشاركة ملفي» (the share sheet with its profile link). Nothing new is asked of the API: the rows come from the pill's own GET /pulse/me (now shared, not fetched twice), and the figures from the home's own lists and dashboard. With the hub on, the pill's notch keeps only good news (see mobile-business-home-pill). The open pill hides the button, on a tablet too, and opening the pill closes the card.",
        ar: "خلف مفتاح `business-hub` (تضيفه الهجرة 20261220200000_business_hub_flag مغلقاً). عند إيقافه أو عدم معرفته أو أثناء التحميل تبقى رئيسية الشركة والمكتب كما هي: وسط الشريط فارغ والنبض كما في mobile-business-home-pill. وعند تفعيله يظهر في وسط الشريط «مركز العمل»: زر دائري بحجم زر الخريطة لدى الأفراد وإطاره وظله، عليه رقم أحمر بعدد ما يحتاج رداً (9+ فوق التسعة، ولا رقم عند الصفر ولا أثناء التحميل ولا بعد خطأ)؛ ويسمع قارئ الشاشة «مركز العمل، 3 أمور تحتاج ردك». الضغط يفتح بطاقة تحت الشريط (والضغط خارجها يغلقها). «يحتاج ردك»: حتى أربعة صفوف، الأكثر إلحاحاً أولاً (الأحمر ثم الكهرماني ثم الباقي)، وكل صف يفتح شاشته. الشركة: الفوترة (فاتورة متأخرة أو باقة منتهية بالأحمر، وتجربة أو باقة تنتهي خلال 5 أيام بالكهرماني ← company-plans)، والطلبات الخاصة التي تنتظر ردها (← الطلب، أو «الطلبات» على القائمة الخاصة)، وعروضها المقبولة خلال آخر 3 أيام (← الطلب أو القائمة). المكتب: إعلاناته التي تنتهي خلال 3 أيام (← عقارات المكتب) ورصيد الإعلانات الذي ينفد (← الباقات)، محتسباً إعلاناته المجانية كما في «عقارات المكتب»، فلا تظهر «نفد رصيد إعلاناتك» ما دام لديه إعلان مجاني. كل طلب وعرض وإعلان منتهٍ يُعد واحداً؛ والفاتورة أو الرصيد أمر واحد. لا شيء ينتظر: «لا شيء بانتظارك». «اليوم»: الشركة ترى «طلبات وصلت اليوم» (الطلبات الخاصة والعامة منذ منتصف الليل بتوقيت الكويت) و«مشاهدات قصتك»؛ والمكتب يرى «إعلانات متبقية في رصيدك» (الباقات والإعلانات المجانية) و«مشاهدات قصتك». ولم تُعرض الرسائل غير المقروءة ورسائل اليوم والمشاهدات لأن الأرقام الأربعة تحت الشريط تعرضها (و«4 اليوم» لدى المكتب تحتسب المحادثات المؤرشفة). وبلا قصة حية يقول «لا قصة منشورة» لا 0. وأثناء التحميل يظهر مؤشر تحميل؛ وبعد خطأ يقول «تعذّر التحميل» والضغط يعيد المحاولة. «اختصارات»: «قائمة العملاء» (للشركة دائماً؛ وللمكتب مع business-stories فقط كما في «المزيد») و«مشاركة ملفي» (نافذة المشاركة مع رابط ملفه). لا يُطلب من الخادم شيء جديد: الصفوف من طلب GET /pulse/me الذي تجلبه الكبسولة (صار مشتركاً لا يُجلب مرتين)، والأرقام من قوائم الرئيسية ولوحتها. ومع تفعيل المركز لا يبقى في النبض إلا الأخبار الجيدة (راجع mobile-business-home-pill). والكبسولة المفتوحة تخفي الزر، على الجهاز اللوحي أيضاً، وفتح الكبسولة يغلق البطاقة.",
      },
      acceptanceCriteria: {
        en: [
          "Flag off: the company and office homes look and behave as before; no «مركز العمل», the notch unchanged.",
          "Flag on: the number on the button equals what «يحتاج ردك» lists; none at zero; 9+ above 9; the screen reader label says the count.",
          "Rows appear in order (red, amber, then the rest) and each opens its screen; the card closes.",
          "«اليوم» never shows a 0 it doesn't know: a spinner while loading, «تعذّر التحميل» with a retry after an error, «لا قصة منشورة» without a live story.",
          "«قائمة العملاء» opens the client list (an office sees it only with business-stories); «مشاركة ملفي» opens the share sheet with the profile's link.",
          "The card and the open pill are never on screen together, on a phone or a tablet.",
          "Archived chats count in no number of «مركز العمل».",
        ],
        ar: [
          "المفتاح مغلق: رئيسية الشركة والمكتب كما كانت؛ لا «مركز العمل»، والنبض كما هو.",
          "المفتاح مفعّل: الرقم على الزر يساوي ما تسرده «يحتاج ردك»؛ ولا رقم عند الصفر؛ و9+ فوق التسعة؛ ويذكر قارئ الشاشة العدد.",
          "تظهر الصفوف بالترتيب (الأحمر ثم الكهرماني ثم الباقي) وكل منها يفتح شاشته وتُغلق البطاقة.",
          "لا تعرض «اليوم» صفراً لا تعرفه: مؤشر تحميل أثناء التحميل، و«تعذّر التحميل» مع إعادة المحاولة بعد خطأ، و«لا قصة منشورة» بلا قصة حية.",
          "«قائمة العملاء» تفتح قائمة العملاء (ويراها المكتب مع business-stories فقط)؛ و«مشاركة ملفي» تفتح نافذة المشاركة برابط الملف.",
          "لا تظهر البطاقة والكبسولة المفتوحة معاً، على الهاتف أو الجهاز اللوحي.",
          "لا تُحتسب المحادثات المؤرشفة في أي رقم في «مركز العمل».",
        ],
      },
      testScenarios: {
        en: [
          "Dev server admin › «مفاتيح الميزات» › business-hub › TESTERS with your user id. Locally: `pnpm --filter api pulse:demo company` (and `office`), open that home: the button's number, the card's rows and their screens, «اليوم», both shortcuts. `pnpm --filter api pulse:demo clear`: «لا شيء بانتظارك», no number.",
          "An office with no package and one free ad: no «نفد رصيد إعلاناتك» row; «إعلانات متبقية في رصيدك» says 1.",
          "Airplane mode, then open the home: the card says «تعذّر تحميل ما ينتظرك»; back online, «إعادة المحاولة» loads it.",
          "On an iPad: open the pill, the button fades; open the card, then the pill: the card closes.",
          "Set business-hub OFF: the homes are as before.",
          "Automated: business-hub/__tests__ (hubItems, BusinessHomeBar), pulseStore.spec.ts, companyHub.spec.ts, officeHub.spec.ts, company-home.spec.tsx, office-home.spec.tsx.",
        ],
        ar: [
          "في إدارة خادم التطوير › «مفاتيح الميزات» › business-hub › TESTERS بمعرّف حسابك. محلياً: `pnpm --filter api pulse:demo company` (و`office`)، وافتح تلك الرئيسية: رقم الزر وصفوف البطاقة وشاشاتها و«اليوم» والاختصاران. و`pnpm --filter api pulse:demo clear`: «لا شيء بانتظارك» بلا رقم.",
          "مكتب بلا باقة ولديه إعلان مجاني واحد: لا صف «نفد رصيد إعلاناتك»؛ و«إعلانات متبقية في رصيدك» تقول 1.",
          "وضع الطيران ثم افتح الرئيسية: تقول البطاقة «تعذّر تحميل ما ينتظرك»؛ وبعد عودة الاتصال يحمّلها «إعادة المحاولة».",
          "على iPad: افتح الكبسولة فيختفي الزر؛ افتح البطاقة ثم الكبسولة: تُغلق البطاقة.",
          "أوقف business-hub: الرئيسيتان كما كانتا.",
          "آلياً: business-hub/__tests__ (hubItems وBusinessHomeBar) وpulseStore.spec.ts وcompanyHub.spec.ts وofficeHub.spec.ts وcompany-home.spec.tsx وoffice-home.spec.tsx.",
        ],
      },
      updatedIn: "feat/business-hub",
    },
    {
      id: "mobile-ugc-terms-report",
      title: {
        en: "Terms checkbox on sign-up, reporting listings and reviews, and a block clears the account's ads at once (Guideline 1.2)",
        ar: "خانة الموافقة على الشروط عند التسجيل، والإبلاغ عن الإعلانات والتقييمات، والحظر يزيل إعلانات الحساب فوراً (إرشاد 1.2)",
      },
      priority: "P1",
      story: {
        en: "The sign-up forms (individual تسجيل جديد and the last step of company/office signup) show an unticked box with «شروط الاستخدام و سياسة الخصوصية» on the right, above the main button; each link opens its page. Pressing إنشاء حساب, or Apple or Google on the sign-up tab, without ticking shows «الموافقة على الشروط — يجب الموافقة على شروط الاستخدام وسياسة الخصوصية للمتابعة» and sends nothing. The login forms have no box, and «تذكري» is gone from them; «هل نسيت كلمة المرور؟» sits on the right. The terms page has a new section «سياسة عدم التسامح مع المحتوى المسيء» covering the banned-words filter, reporting and blocking, and the 24-hour review (removal and suspension). Reporting: someone else's ad has a flag button next to share (guests are asked to sign in first) that opens the usual report reasons, and every review has «إبلاغ» next to like/dislike. Both answer «تم إرسال البلاغ بنجاح وسيقوم فريق الدعم بمراجعته خلال 24 ساعة.» Blocking: the confirmation now also says their ads disappear and that the block reaches the team for review. After a block or unblock, the home feed, ad lists, search results, map, favorites and company requests reload at once. Content refused by the filter shows the server's message.",
        ar: "تعرض نماذج التسجيل (تسجيل جديد للفرد والخطوة الأخيرة من تسجيل الشركة أو المكتب) فوق الزر الرئيسي خانة غير محددة بجانبها على اليمين «شروط الاستخدام و سياسة الخصوصية»؛ وكل رابط يفتح صفحته. والضغط على إنشاء حساب، أو Apple أو Google في تبويب التسجيل، دون التحديد يعرض «الموافقة على الشروط — يجب الموافقة على شروط الاستخدام وسياسة الخصوصية للمتابعة» ولا يُرسل شيء. ونماذج الدخول بلا خانة، وأُزيل منها «تذكري»؛ و«هل نسيت كلمة المرور؟» على اليمين. وفي صفحة الشروط قسم جديد «سياسة عدم التسامح مع المحتوى المسيء» عن مرشّح الألفاظ والإبلاغ والحظر والمراجعة خلال 24 ساعة (الحذف والإيقاف). الإبلاغ: في إعلان غيرك زر علم بجانب المشاركة (ويُطلب من الزائر الدخول أولاً) يفتح أسباب الإبلاغ المعتادة، ولكل تقييم «إبلاغ» بجانب الإعجاب وعدمه. وكلاهما يجيب «تم إرسال البلاغ بنجاح وسيقوم فريق الدعم بمراجعته خلال 24 ساعة.» الحظر: يذكر التأكيد الآن أن إعلاناته تختفي وأن الحظر يصل للفريق للمراجعة. وبعد الحظر أو إلغائه تُعاد فوراً تحميل الرئيسية وقوائم الإعلانات ونتائج البحث والخريطة والمفضلة وطلبات الشركة. والمحتوى الذي يرفضه المرشّح يعرض رسالة الخادم.",
      },
      acceptanceCriteria: {
        en: [
          "On a fresh launch the sign-up terms box is unticked; creating an account (form, Apple, Google) without it is stopped with an explanation.",
          "Login has no terms box and no «تذكري», and signs in as before.",
          "Someone else's ad shows the flag and your own doesn't; reporting it and reporting a review both confirm.",
          "Blocking a company from its profile and going back home: its ads are gone without pulling to refresh.",
        ],
        ar: [
          "عند فتح التطبيق من جديد تكون خانة الشروط في التسجيل غير محددة؛ وإنشاء الحساب (بالنموذج أو Apple أو Google) بدونها يُوقف مع توضيح.",
          "الدخول بلا خانة شروط وبلا «تذكري»، ويعمل كما كان.",
          "يظهر العلم في إعلان غيرك ولا يظهر في إعلانك؛ والإبلاغ عنه وعن تقييم يؤكَّد كلاهما.",
          "حظر شركة من ملفها ثم العودة للرئيسية: تختفي إعلاناتها دون السحب للتحديث.",
        ],
      },
      testScenarios: {
        en: [
          "Physical iPhone (this is the App Review recording): launch › تسجيل جديد › try إنشاء حساب unticked › tick › open شروط الاستخدام; then تسجيل الدخول and log in; open a company's ad › flag › pick a reason › إرسال; the company's profile › التقييمات › إبلاغ; ⋮ › حظر الشركة › حظر; home: its ads are gone.",
        ],
        ar: [
          "على آيفون حقيقي (وهذا تسجيل مراجعة Apple): فتح التطبيق › تسجيل جديد › محاولة إنشاء حساب دون تحديد › التحديد › فتح شروط الاستخدام؛ ثم تسجيل الدخول والدخول؛ فتح إعلان شركة › العلم › اختيار سبب › إرسال؛ ملف الشركة › التقييمات › إبلاغ؛ ⋮ › حظر الشركة › حظر؛ الرئيسية: اختفت إعلاناتها.",
        ],
      },
      updatedIn: "fix/ugc-guideline-1-2",
    },
    {
      id: "mobile-user-blocking",
      title: {
        en: "Blocking another account from chat, profiles and stories; Settings › «المحظورون»",
        ar: "حظر حساب آخر من المحادثة والملفات والقصص؛ الإعدادات › «المحظورون»",
      },
      priority: "P1",
      story: {
        en: "Anyone can block another account (Apple requires blocking next to reporting): in a chat, ⋮ › «حظر المستخدم»; on a company or office profile, ⋮ › «حظر الشركة» / «حظر المكتب»; on someone else's story, ⋮ › «حظر الحساب» (the ⋮ now offers «إبلاغ عن القصة» and «حظر الحساب»). Each asks first: «حظر {الاسم}؟ لن يتمكن من مراسلتك، ولن ترى محادثاته أو قصصه أو تقييماته. يمكنك إلغاء الحظر من الإعدادات.» Once blocked, the chat closes and leaves the chat list, the story viewer closes, and their stories, ring and reviews disappear; sending to them shows «لا يمكنك مراسلة هذا المستخدم». A blocked profile's ⋮ shows «إلغاء حظر الشركة / المكتب». Settings › الحساب والامان › «المحظورون» lists blocked accounts (picture or initial, name) with «إلغاء الحظر» after a confirmation; an empty list says «لا يوجد حسابات محظورة». A block covers the whole account, from any of your profiles.",
        ar: "يمكن لأي مستخدم حظر حساب آخر (تطلب Apple الحظر إلى جانب الإبلاغ): في المحادثة ⋮ › «حظر المستخدم»؛ وفي ملف شركة أو مكتب ⋮ › «حظر الشركة» / «حظر المكتب»؛ وفي قصة لغيرك ⋮ › «حظر الحساب» (تعرض ⋮ الآن «إبلاغ عن القصة» و«حظر الحساب»). كل منها يسأل أولاً: «حظر {الاسم}؟ لن يتمكن من مراسلتك، ولن ترى محادثاته أو قصصه أو تقييماته. يمكنك إلغاء الحظر من الإعدادات.» بعد الحظر تُغلق المحادثة وتختفي من قائمة المحادثات، ويُغلق عارض القصص، وتختفي قصصه وحلقته وتقييماته؛ ومراسلته تعرض «لا يمكنك مراسلة هذا المستخدم». وتعرض ⋮ في ملف محظور «إلغاء حظر الشركة / المكتب». الإعدادات › الحساب والامان › «المحظورون» تعرض الحسابات المحظورة (الصورة أو الحرف الأول، والاسم) مع «إلغاء الحظر» بعد التأكيد؛ والقائمة الفارغة تقول «لا يوجد حسابات محظورة». الحظر يشمل الحساب كله، من أي ملف من ملفاتك.",
      },
      acceptanceCriteria: {
        en: [
          "Chat ⋮ › حظر المستخدم › حظر: the chat closes and is gone from the list.",
          "A blocked company's stories and reviews no longer show; its ⋮ offers «إلغاء حظر الشركة».",
          "Story ⋮ › حظر الحساب closes the viewer; cancelling resumes the story.",
          "Settings › المحظورون lists them; إلغاء الحظر brings their content back.",
        ],
        ar: [
          "المحادثة ⋮ › حظر المستخدم › حظر: تُغلق المحادثة وتختفي من القائمة.",
          "لم تعد قصص الشركة المحظورة وتقييماتها تظهر؛ وتعرض ⋮ «إلغاء حظر الشركة».",
          "القصة ⋮ › حظر الحساب يغلق العارض؛ والإلغاء يستأنف القصة.",
          "الإعدادات › المحظورون تعرضهم؛ وإلغاء الحظر يعيد محتواهم.",
        ],
      },
      testScenarios: {
        en: [
          "Two accounts on a phone with the store build: block from a chat, a company profile and a story; check the chat list, stories tray and reviews; unblock from Settings › المحظورون.",
        ],
        ar: [
          "حسابان على هاتف بنسخة المتجر: احظر من محادثة وملف شركة وقصة؛ وتحقق من قائمة المحادثات وشريط القصص والتقييمات؛ ثم ألغِ الحظر من الإعدادات › المحظورون.",
        ],
      },
      updatedIn: "feat/user-blocking",
    },
    {
      id: "mobile-stories-profiles",
      title: {
        en: "Stories (phase 6): story rings on company and office profiles, fresher links",
        ar: "القصص (المرحلة 6): حلقات القصص في ملفات الشركات والمكاتب، وروابط أحدث",
      },
      priority: "P2",
      story: {
        en: "On a company's or office's profile (company/[id], office/[id]), the logo in the header gets a ring while the provider has live stories: gold while any is unseen by the current profile, grey once all are seen. Tapping the logo then opens that provider's stories in the viewer (from its first unseen one); without stories the logo looks and behaves as before. The ring refreshes whenever the profile comes into focus, so it turns grey after watching. In the viewer, a story whose signed link is within 30 seconds of expiring (the screen was left open) gets fresh links before it's shown, once per story, instead of failing to load first; the old retry on a load error stays as the fallback. Internally the viewer was split into smaller pieces (data source, playback, actions, media, tap zones, sheets) with no change in behaviour. The feed query was load-tested on a throwaway database (3 000 providers, 20 000 viewers, ~145 000 views, 100 000 follows): every page, all four queries, in about 60 ms (p95 under 80 ms), always through the Story indexes.",
        ar: "في ملف الشركة أو المكتب (company/[id] وoffice/[id])، يحصل الشعار في رأس الصفحة على حلقة ما دامت لمقدم الخدمة قصص حية: ذهبية ما دامت منها قصة لم يشاهدها الملف الحالي، ورمادية بعد مشاهدتها كلها. والضغط على الشعار حينها يفتح قصص مقدم الخدمة في العارض (من أول قصة لم تُشاهد)؛ وبلا قصص يبقى الشعار كما كان شكلاً وسلوكاً. تتحدث الحلقة كلما عاد الملف إلى الواجهة، فتصبح رمادية بعد المشاهدة. وفي العارض، القصة التي يقترب رابطها الموقّع من الانتهاء خلال 30 ثانية (بقيت الشاشة مفتوحة) تحصل على روابط جديدة قبل عرضها، مرة لكل قصة، بدلاً من أن تفشل في التحميل أولاً؛ وتبقى إعادة المحاولة عند خطأ التحميل احتياطاً. داخلياً قُسّم العارض إلى أجزاء أصغر (مصدر البيانات، والتشغيل، والإجراءات، والوسائط، ومناطق اللمس، والنوافذ) دون أي تغيير في السلوك. واختُبر استعلام القصص تحت الحمل على قاعدة بيانات مؤقتة (3000 مقدم خدمة، و20000 مشاهد، وقرابة 145000 مشاهدة، و100000 متابعة): كل صفحة، بالاستعلامات الأربعة، في نحو 60 ملي ثانية (والنسبة 95% أقل من 80)، ودائماً عبر فهارس القصص.",
      },
      acceptanceCriteria: {
        en: [
          "A provider with unseen stories shows a gold ring on its profile logo; tapping it opens them.",
          "After watching them all and going back, the ring is grey.",
          "A provider without live stories: the logo is unchanged and does nothing.",
          "Leaving the viewer open past 15 minutes, then going on, still shows the next story.",
        ],
        ar: [
          "مقدم خدمة له قصص لم تُشاهد يظهر شعاره في ملفه بحلقة ذهبية؛ والضغط عليه يفتحها.",
          "بعد مشاهدتها كلها والرجوع تصبح الحلقة رمادية.",
          "مقدم خدمة بلا قصص حية: الشعار كما هو ولا يفعل شيئاً.",
          "ترك العارض مفتوحاً أكثر من 15 دقيقة ثم المتابعة ما زال يعرض القصة التالية.",
        ],
      },
      testScenarios: {
        en: [
          "Runnable on production (Stories released on 2026-10-20).",
          "Locally as dev@youssef.app: open a seeded company's profile from search › gold ring › tap › watch › back › grey ring.",
        ],
        ar: [
          "يمكن تشغيله على الإنتاج (نُشرت القصص في 2026-10-20).",
          "محلياً كـ dev@youssef.app: افتح ملف شركة تجريبية من البحث › حلقة ذهبية › اضغط › شاهد › ارجع › حلقة رمادية.",
        ],
      },
      updatedIn: "feat/stories-phase6",
    },
    {
      id: "mobile-company-card-story-rings",
      title: {
        en: "Stories: rings on company logos in the lists, like WhatsApp",
        ar: "القصص: حلقات على شعارات الشركات في القوائم، مثل واتساب",
      },
      priority: "P2",
      story: {
        en: "Company logos on the شركات list, المفضلة, the home's companies slider and the office home's company sector are now round. While a company has live stories its logo has a ring: gold while any are left to watch, grey when all are watched (no dashed border). Tapping the ring opens the stories; the rest of the card still opens the profile. A company with no logo shows its first letter. Guests see round logos with no rings, as stories need a login. The company profile header keeps its rounded-square ring.",
        ar: "أصبحت شعارات الشركات دائرية في قائمة شركات والمفضلة وشريط الشركات في الرئيسية وقسم الشركات في رئيسية المكتب. وما دامت للشركة قصص حية يظهر حول شعارها حلقة: ذهبية ما دامت هناك قصة لم تُشاهد، ورمادية إن شوهدت كلها (بلا إطار متقطع). والضغط على الحلقة يفتح القصص، وباقي البطاقة يفتح الملف كما كان. والشركة بلا شعار يظهر أول حرف من اسمها. ويرى الزائر الشعارات دائرية بلا حلقات لأن القصص تتطلب تسجيل الدخول. ويبقى رأس ملف الشركة بحلقته المربعة المستديرة.",
      },
      acceptanceCriteria: {
        en: [
          "A company with unwatched stories has a gold ring on its card; tapping the ring opens the viewer, not the profile.",
          "Tapping anywhere else on that card opens the profile.",
          "With some stories watched the ring stays gold; with all watched it is grey, once back on the list.",
          "A company with no live stories has a round logo, no ring, and its logo acts as part of the card.",
          "A guest sees no rings, and if the lookup fails the list still works, without rings.",
          "While شركات and المفضلة › شركات load, the placeholder logos are round too.",
        ],
        ar: [
          "شركة لها قصص لم تُشاهد تظهر بطاقتها بحلقة ذهبية؛ والضغط على الحلقة يفتح العارض لا الملف.",
          "الضغط في أي مكان آخر من البطاقة يفتح الملف.",
          "بعد مشاهدة بعض القصص تبقى الحلقة ذهبية، وبعد مشاهدتها كلها رمادية عند الرجوع إلى القائمة.",
          "شركة بلا قصص حية: شعار دائري بلا حلقة، والشعار جزء من البطاقة.",
          "الزائر لا يرى حلقات، وإن فشل الطلب تعمل القائمة بلا حلقات.",
          "أثناء تحميل شركات والمفضلة › شركات تكون الشعارات المؤقتة دائرية أيضاً.",
        ],
      },
      testScenarios: {
        en: [
          "Post a story as a company. As another account, open شركات: gold ring › tap it › watch all › back › grey ring.",
          "Tap the same card's body: its profile opens. Repeat the ring check on المفضلة › شركات and the home's companies slider.",
          "Sign out and open شركات: round logos, no rings.",
        ],
        ar: [
          "انشر قصة كشركة. ومن حساب آخر افتح شركات: حلقة ذهبية › اضغطها › شاهد الكل › ارجع › حلقة رمادية.",
          "اضغط جسم البطاقة نفسها: يفتح ملفها. وكرر فحص الحلقة في المفضلة › شركات وشريط الشركات في الرئيسية.",
          "سجل الخروج وافتح شركات: شعارات دائرية بلا حلقات.",
        ],
      },
      updatedIn: "fix/company-skeleton-round",
    },
    {
      id: "mobile-story-reply-quote",
      title: {
        en: "Stories: a reply in chat quotes the clip, like WhatsApp",
        ar: "القصص: الرد في المحادثة يقتبس المقطع، مثل واتساب",
      },
      priority: "P1",
      story: {
        en: "«إرسال رسالة» under a story opens the chat with the keyboard up and the clip in the compose bar («الرد على قصة {الشركة}», its thumbnail and ✕). The next message sent, of any type, shows the clip as a quote: «قصة {الشركة}» for the sender and «قصتك» for the company. While the story is live the quote opens that company's stories. After 24 hours the thumbnail stays but no longer opens anything. A story its author deleted, one removed after its 30-day archive, or one hidden by a block shows «قصة لم تعد متاحة», with the message itself untouched. Chat never gets a video's playable file, only its poster.",
        ar: "يفتح «إرسال رسالة» أسفل القصة المحادثة مع لوحة المفاتيح والمقطع في شريط الكتابة («الرد على قصة {الشركة}» مع صورته و✕). والرسالة التالية، من أي نوع، تعرض المقطع كاقتباس: «قصة {الشركة}» للمرسل و«قصتك» للشركة. وما دامت القصة حية يفتح الاقتباس قصص تلك الشركة. وبعد 24 ساعة تبقى الصورة لكنه لا يفتح شيئاً. والقصة التي حذفها صاحبها، أو أُزيلت بعد أرشيف 30 يوماً، أو أخفاها حظر، تظهر «قصة لم تعد متاحة» وتبقى الرسالة كما هي. ولا تصل المحادثة أبداً ملف الفيديو القابل للتشغيل، بل صورته فقط.",
      },
      acceptanceCriteria: {
        en: [
          "Tapping «إرسال رسالة» opens the chat with the compose bar showing the story; ✕ removes it and the message goes as a plain one.",
          "Only the next message carries the quote; the one after it doesn't.",
          "Swiping to reply to a message replaces the story in the compose bar: a message never quotes both.",
          "The sender sees «قصة {الشركة}» and the company sees «قصتك», live as the message arrives.",
          "Tapping the quote opens the company's stories while the story is live, and does nothing after 24 hours.",
          "After 24 hours the thumbnail stays. After the author deletes the story, the quote says «قصة لم تعد متاحة» with no image.",
          "An expired image link leaves the text line, with no blank space.",
        ],
        ar: [
          "الضغط على «إرسال رسالة» يفتح المحادثة وشريط الكتابة يعرض القصة؛ و✕ يزيلها فتُرسل الرسالة عادية.",
          "الرسالة التالية فقط تحمل الاقتباس، لا التي بعدها.",
          "السحب للرد على رسالة يستبدل القصة في شريط الكتابة: لا تقتبس رسالة الاثنين معاً.",
          "يرى المرسل «قصة {الشركة}» وترى الشركة «قصتك»، فور وصول الرسالة.",
          "الضغط على الاقتباس يفتح قصص الشركة ما دامت القصة حية، ولا يفعل شيئاً بعد 24 ساعة.",
          "بعد 24 ساعة تبقى الصورة. وبعد حذف صاحبها القصة يقول الاقتباس «قصة لم تعد متاحة» بلا صورة.",
          "رابط صورة منتهٍ يترك سطر النص وحده، بلا فراغ.",
        ],
      },
      testScenarios: {
        en: [
          "Post a photo story and a video story as a company. From another account, reply to each and send a text: both phones show the quote, the video with its poster.",
          "Reply with a voice note instead of text: the quote is on the voice bubble.",
          "Delete the story as the company, then reopen the chat on both phones: «قصة لم تعد متاحة».",
          "Reply again and tap ✕ before sending: a plain message, no quote.",
        ],
        ar: [
          "انشر قصة صورة وقصة فيديو كشركة. ومن حساب آخر رد على كل منهما برسالة نصية: يظهر الاقتباس على الهاتفين، والفيديو بصورته.",
          "رد برسالة صوتية بدل النص: الاقتباس على فقاعة الصوت.",
          "احذف القصة كشركة ثم أعد فتح المحادثة على الهاتفين: «قصة لم تعد متاحة».",
          "رد مجدداً واضغط ✕ قبل الإرسال: رسالة عادية بلا اقتباس.",
        ],
      },
      updatedIn: "feat/story-reply-quote",
    },
    {
      id: "mobile-stories-composer-figma",
      title: {
        en: "Stories: the new «اضف قصة جديدة», trimming videos on the phone, and «حالتي»",
        ar: "القصص: «اضف قصة جديدة» الجديدة، وقصّ الفيديو على الهاتف، و«حالتي»",
      },
      priority: "P1",
      figmaFrameUrls: [
        {
          url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=9516-5513&m=dev",
          label: { en: "Start", ar: "البداية" },
        },
        {
          url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=9519-29609&m=dev",
          label: { en: "Photo", ar: "صورة" },
        },
        {
          url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=9519-31410&m=dev",
          label: { en: "Video with trim", ar: "فيديو مع القص" },
        },
        {
          url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=9519-30101&m=dev",
          label: { en: "Own story", ar: "قصتي" },
        },
      ],
      endUserStory: {
        en: "As a company or office, I want to post any video from my phone, keep just the part that matters and choose whether it has sound, so that my stories look good without editing them in another app first.",
        ar: "بصفتي شركة أو مكتباً، أريد نشر أي فيديو من هاتفي، والاحتفاظ بالجزء المهم فقط واختيار وجود الصوت، حتى تبدو قصصي جيدة دون تعديلها في تطبيق آخر أولاً.",
      },
      story: {
        en: "The composer follows Figma. (From app 1.7.0 it opens straight into the in-app camera instead of this start screen: see mobile-stories-camera.) Start: «اضف قصة جديدة» on dark, «صورة أو فيديو حتى 30 ثانية ستظل ظاهرة لمدة 24 ساعة.», «اختر من المعرض» and «الكاميرا»; × closes. Preview: the photo, or the video playing, fills the screen; × goes back to choosing. At the bottom: image+ links one of my active listings (a chip shows it, with × to unlink), the caption «اضافة شرح توضيحي....» (up to 200), and the send circle, which shows the upload percentage. Videos, from app 1.6.0 (a new store build: the trimmer is native code): any video up to 10 minutes can be picked; a strip of its frames with two handles chooses the part kept (1 to 30 s, the first 30 s at first), with «0:00 - 0:30» and a sound button. The preview loops the chosen part. On send, the part is cut on the phone (iOS AVFoundation, Android media3), re-encoded as MP4 up to 720p, without sound if turned off, its poster is made from the cut, and that is uploaded. A short video with sound, untouched, is sent as it is. On older app builds (an over-the-air update) there is no trim bar and the 30 s limit stays. Own story («حالتي»): › closes, the avatar's + posts another, ⋮ deletes, the eye pill «👁 N» lists the viewers, and share sends «تابع <name> على بيوتنا» with the website link (there is no profile page on the site yet). Other people's stories use the same header with their name.",
        ar: "شاشة النشر تتبع Figma. (من إصدار التطبيق 1.7.0 تفتح مباشرة على كاميرا التطبيق بدل شاشة البداية هذه: انظر mobile-stories-camera.) البداية: «اضف قصة جديدة» على خلفية داكنة، و«صورة أو فيديو حتى 30 ثانية ستظل ظاهرة لمدة 24 ساعة.»، و«اختر من المعرض» و«الكاميرا»؛ و× تغلق. المعاينة: الصورة أو الفيديو يعمل بملء الشاشة؛ و× تعود للاختيار. في الأسفل: زر الصورة+ يربط أحد إعلاناتي النشطة (تظهره شارة مع × لإلغاء الربط)، والوصف «اضافة شرح توضيحي....» (حتى 200)، ودائرة الإرسال التي تعرض نسبة الرفع. الفيديو، من إصدار التطبيق 1.6.0 (إصدار جديد في المتجر: القص كود أصلي): يمكن اختيار أي فيديو حتى 10 دقائق؛ وشريط من إطاراته بمقبضين يحدد الجزء المحفوظ (من 1 إلى 30 ثانية، وأول 30 ثانية في البداية)، مع «0:00 - 0:30» وزر الصوت. وتكرر المعاينة الجزء المختار. عند الإرسال يُقص الجزء على الهاتف (AVFoundation في iOS وmedia3 في Android)، ويُعاد ترميزه MP4 حتى 720p، وبلا صوت إن أُطفئ، ويُصنع غلافه من المقطوع، ثم يُرفع. والفيديو القصير بالصوت دون تعديل يُرسل كما هو. وفي إصدارات التطبيق الأقدم (تحديث عبر الهواء) لا يظهر شريط القص ويبقى حد 30 ثانية. قصتي («حالتي»): › تغلق، و+ على الصورة تنشر أخرى، و⋮ تحذف، وزر العين «👁 N» يعرض المشاهدين، والمشاركة ترسل «تابع <الاسم> على بيوتنا» مع رابط الموقع (لا توجد صفحة للحساب على الموقع بعد). وقصص الآخرين بالرأس نفسه مع أسمائهم.",
      },
      acceptanceCriteria: {
        en: [
          "The start, photo, video and own-story screens match the Figma frames.",
          "A 2-minute video can be picked; the kept part can't be under 1 s or over 30 s.",
          "Sending a cut part uploads ≤30 s, ≤50 MB, and without sound when turned off.",
          "An untouched short video with sound is uploaded unchanged.",
          "A failed cut says «تعذر تجهيز الفيديو، اختر فيديو آخر» and uploads nothing.",
          "On an older app build the composer still works with the 30 s limit and no trim bar.",
          "«حالتي»: + opens the composer, the eye pill lists viewers, share opens the share sheet.",
          "The story tools (close, trim, sound, caption, listing) stay readable over any photo: each on a dark see-through fill, with a dark shade behind the top and bottom.",
        ],
        ar: [
          "شاشات البداية والصورة والفيديو وقصتي تطابق إطارات Figma.",
          "يمكن اختيار فيديو دقيقتين؛ ولا يقل الجزء المحفوظ عن ثانية ولا يزيد عن 30 ثانية.",
          "إرسال جزء مقصوص يرفع 30 ثانية أو أقل و50 ميجابايت أو أقل، وبلا صوت إن أُطفئ.",
          "الفيديو القصير بالصوت دون تعديل يُرفع كما هو.",
          "فشل القص يعرض «تعذر تجهيز الفيديو، اختر فيديو آخر» ولا يرفع شيئاً.",
          "في إصدار أقدم من التطبيق تعمل شاشة النشر بحد 30 ثانية ودون شريط القص.",
          "«حالتي»: + تفتح النشر، وزر العين يعرض المشاهدين، والمشاركة تفتح نافذة المشاركة.",
          "أدوات القصة (الإغلاق، القص، الصوت، الشرح، الإعلان) تبقى واضحة فوق أي صورة: خلفية داكنة شفافة لكل أداة وتظليل داكن خلف الأعلى والأسفل.",
        ],
      },
      testScenarios: {
        en: [
          "Needs app 1.6.0 (a dev or EAS build with the story-video-editor module).",
          "As an office: + › اختر من المعرض › a 2-minute video › drag the handles to 0:20–0:45 › sound off › send; open the story: 25 s, silent.",
          "Repeat on Android.",
          "Pick a 10 s video and send it untouched: it plays with sound, same length.",
          "Open your story: «حالتي», + opens the composer, «👁 N» lists the viewers, share opens the share sheet.",
          "Pick a light photo or a white screenshot: close, the trim bar, sound, the caption field and the listing button are all readable.",
        ],
        ar: [
          "يحتاج إصدار التطبيق 1.6.0 (بناء تطوير أو EAS فيه وحدة story-video-editor).",
          "كمكتب: + › اختر من المعرض › فيديو دقيقتين › اسحب المقبضين إلى 0:20–0:45 › أطفئ الصوت › أرسل؛ وافتح القصة: 25 ثانية بلا صوت.",
          "كرر على Android.",
          "اختر فيديو 10 ثوانٍ وأرسله دون تعديل: يعمل بالصوت وبالمدة نفسها.",
          "افتح قصتك: «حالتي»، و+ تفتح النشر، و«👁 N» يعرض المشاهدين، والمشاركة تفتح نافذة المشاركة.",
          "اختر صورة فاتحة أو لقطة شاشة بيضاء: زر الإغلاق وشريط القص والصوت وخانة الشرح وزر الإعلان كلها مقروءة.",
        ],
      },
      updatedIn: "fix/story-composer-contrast",
    },
    {
      id: "mobile-stories-video",
      title: {
        en: "Stories (phase 5): posting and watching video stories",
        ar: "القصص (المرحلة 5): نشر قصص الفيديو ومشاهدتها",
      },
      priority: "P1",
      story: {
        en: "In the composer, «اختر من المعرض» now offers photos and videos (at most 30 s; iOS exports them as 720p H.264), and «الكاميرا» can record up to 30 s. A picked video is checked on the phone first (MP4 or MOV, up to 50 MB, up to 30 s), then its first frame is saved as the poster (made again at a lower quality if over 1 MB). The preview shows the poster with a video badge and the length; «نشر القصة» uploads the poster, then the video with the percentage, then publishes; refusals from the server are shown as it words them (e.g. too long). In the viewer, a video story shows its poster until the video is ready, then plays with sound; the story lasts as long as the video, its bar follows playback, holding pauses it, waiting for the network stops the clock, and it counts as viewed after a second of playing. Leaving the story or the viewer stops the video and its sound at once. Videos are streamed and never kept on the phone; the next video's poster is preloaded in memory. From app 1.6.0 a longer video can be picked and cut to 30 s or less on the phone, and the preview plays the video itself (see mobile-stories-composer-figma).",
        ar: "في شاشة النشر، يعرض «اختر من المعرض» الآن الصور والفيديو (حتى 30 ثانية؛ ويصدّره iOS بدقة 720 وH.264)، ويمكن لـ «الكاميرا» التسجيل حتى 30 ثانية. يُفحص الفيديو المختار على الهاتف أولاً (MP4 أو MOV، حتى 50 ميجابايت، حتى 30 ثانية)، ثم يُحفظ أول إطار منه غلافاً (ويُعاد بجودة أقل إن تجاوز 1 ميجابايت). تعرض المعاينة الغلاف مع شارة فيديو والمدة؛ ويرفع «نشر القصة» الغلاف ثم الفيديو مع النسبة ثم ينشر؛ وتُعرض أسباب رفض الخادم كما يصوغها (مثل تجاوز المدة). في العارض، تعرض قصة الفيديو غلافها حتى يجهز الفيديو ثم يُشغَّل بالصوت؛ وتستمر القصة بطول الفيديو، ويتبع شريطها التشغيل، والضغط المطوّل يوقفه مؤقتاً، وانتظار الشبكة يوقف العدّاد، وتُحتسب مشاهدة بعد ثانية من التشغيل. مغادرة القصة أو العارض توقف الفيديو وصوته فوراً. يُبث الفيديو ولا يُحفظ على الهاتف أبداً؛ ويُحمَّل غلاف الفيديو التالي مسبقاً في الذاكرة. ومن إصدار التطبيق 1.6.0 يمكن اختيار فيديو أطول وقصّه إلى 30 ثانية أو أقل على الهاتف، وتعرض المعاينة الفيديو نفسه (انظر mobile-stories-composer-figma).",
      },
      acceptanceCriteria: {
        en: [
          "A 30 s video posts and plays for 30 s, then moves on.",
          "A 31 s, over-50 MB or WebM video is refused on the phone before uploading.",
          "Holding a video pauses picture, sound and bar together.",
          "Closing the viewer mid-video leaves no sound playing.",
        ],
        ar: [
          "فيديو 30 ثانية يُنشر ويُشغَّل 30 ثانية ثم ينتقل.",
          "فيديو 31 ثانية أو أكبر من 50 ميجابايت أو WebM يُرفض على الهاتف قبل الرفع.",
          "الضغط المطوّل على الفيديو يوقف الصورة والصوت والشريط معاً.",
          "إغلاق العارض أثناء الفيديو لا يترك صوتاً يعمل.",
        ],
      },
      testScenarios: {
        en: [
          "Runnable on production (Stories released on 2026-10-20).",
          "Locally as a seeded office: + › pick a short phone video › نشر القصة; as dev@youssef.app open it: poster, then playback with sound; hold, release; swipe down mid-video and check the sound stops.",
        ],
        ar: [
          "يمكن تشغيله على الإنتاج (نُشرت القصص في 2026-10-20).",
          "محلياً كمكتب تجريبي: + › اختر فيديو قصيراً من الهاتف › نشر القصة؛ وكـ dev@youssef.app افتحه: الغلاف ثم التشغيل بالصوت؛ اضغط مطوّلاً ثم اترك؛ واسحب للأسفل أثناء الفيديو وتأكد من توقف الصوت.",
        ],
      },
      updatedIn: "feat/story-composer-figma",
    },
    {
      id: "mobile-stories-posting",
      title: {
        en: "Stories (phase 4): posting a story, «قصتك», your viewers and deleting",
        ar: "القصص (المرحلة 4): نشر قصة، و«قصتك»، ومشاهدوك، والحذف",
      },
      priority: "P1",
      story: {
        en: "Companies and offices get «قصتك» first in the stories tray, with their own logo: gold while they have live stories (tap to watch them) and grey otherwise (tap to post); the small + always opens a new story. The tray shows for them even when no one else has stories. Posting (/stories/new): pick a photo from the gallery (asked for a compatible JPEG, so iOS doesn't send HEIC) or take one with the camera; the phone checks the type (JPEG, PNG or WebP) and size (up to 10 MB) first. The photo is previewed full screen with an optional caption (counter up to 200) and an optional link to one of the author's active listings, then «نشر القصة» uploads it straight to S3 with a percentage and publishes it. A failed upload is retried once with the same link, or with a new one if it expired; a publish that finds the file not uploaded yet is retried once. Errors are explained: the limit, a file the server refuses, a listing that isn't the author's, and a company without a running subscription gets the plans prompt. Individuals can't post. Watching your own stories shows «المشاهدون · N» instead of a reply: it opens the list of viewers (photo, name, badge and when they viewed, newest first, loading more as you scroll). ⋮ deletes the story after «حذف القصة؟»; it disappears at once and the viewer closes when none are left. Your own views are never recorded. The composer's and own-story screens were redesigned from Figma (see mobile-stories-composer-figma): the caption has no counter, and the viewers open from the eye pill «👁 N».",
        ar: "تظهر للشركات والمكاتب «قصتك» أولاً في شريط القصص بشعارها: ذهبية ما دامت لها قصص حية (اضغط لمشاهدتها) ورمادية غير ذلك (اضغط للنشر)؛ وعلامة + الصغيرة تفتح قصة جديدة دائماً. ويظهر الشريط لها حتى لو لم تكن لغيرها قصص. النشر (/stories/new): اختر صورة من المعرض (تُطلب بصيغة JPEG متوافقة حتى لا يرسل iOS صيغة HEIC) أو التقطها بالكاميرا؛ ويفحص الهاتف أولاً النوع (JPEG أو PNG أو WebP) والحجم (حتى 10 ميجابايت). تُعرض الصورة بملء الشاشة مع وصف اختياري (عدّاد حتى 200) وربط اختياري بأحد إعلانات الناشر النشطة، ثم يرفعها «نشر القصة» مباشرة إلى S3 مع نسبة التقدم وينشرها. يُعاد الرفع الفاشل مرة واحدة بالرابط نفسه، أو برابط جديد إن انتهت صلاحيته؛ ويُعاد النشر مرة واحدة إن لم يكن الملف قد رُفع بعد. وتُشرح الأخطاء: الحد الأقصى، والملف الذي يرفضه الخادم، والإعلان الذي لا يخص الناشر، والشركة بلا اشتراك سارٍ تظهر لها رسالة الباقات. لا يمكن للأفراد النشر. مشاهدة قصصك تعرض «المشاهدون · N» بدلاً من الرد: تفتح قائمة المشاهدين (الصورة والاسم والشارة ووقت المشاهدة، الأحدث أولاً، مع تحميل المزيد عند التمرير). و⋮ تحذف القصة بعد «حذف القصة؟»؛ فتختفي فوراً ويُغلق العارض إن لم يبق شيء. ولا تُسجَّل أبداً مشاهداتك لقصصك. وأُعيد تصميم شاشتي النشر وقصتك من Figma (انظر mobile-stories-composer-figma): لا عدّاد للوصف، وتُفتح قائمة المشاهدين من زر العين «👁 N».",
      },
      acceptanceCriteria: {
        en: [
          "A company or office sees «قصتك» first; an individual doesn't.",
          "A HEIC or over-10 MB photo is refused on the phone with a clear message.",
          "Posting with a caption and a listing shows the progress and the story appears in «قصتك».",
          "A company without a subscription gets the plans prompt; other refusals are explained.",
          "«المشاهدون · N» matches the list, newest first.",
          "Deleting asks first and removes the story at once.",
        ],
        ar: [
          "ترى الشركة أو المكتب «قصتك» أولاً؛ ولا يراها الفرد.",
          "تُرفض على الهاتف صورة HEIC أو أكبر من 10 ميجابايت برسالة واضحة.",
          "النشر مع وصف وإعلان يعرض نسبة التقدم وتظهر القصة في «قصتك».",
          "الشركة بلا اشتراك تظهر لها رسالة الباقات؛ وتُشرح أسباب الرفض الأخرى.",
          "«المشاهدون · N» يطابق القائمة، الأحدث أولاً.",
          "الحذف يسأل أولاً ويزيل القصة فوراً.",
        ],
      },
      testScenarios: {
        en: [
          "Runnable on production (Stories released on 2026-10-20).",
          "Locally as a seeded office: + › pick a photo › caption › link the listing › نشر القصة; as dev@youssef.app the story appears; back as the office, «المشاهدون · 1» lists dev; ⋮ › حذف removes it.",
        ],
        ar: [
          "يمكن تشغيله على الإنتاج (نُشرت القصص في 2026-10-20).",
          "محلياً كمكتب تجريبي: + › اختر صورة › وصف › اربط الإعلان › نشر القصة؛ وكـ dev@youssef.app تظهر القصة؛ وبالعودة كمكتب تعرض «المشاهدون · 1» حساب dev؛ و⋮ › حذف يزيلها.",
        ],
      },
      updatedIn: "feat/story-composer-figma",
    },
    {
      id: "mobile-stories-viewer",
      title: {
        en: "Stories (phase 3): the stories tray and the photo viewer",
        ar: "القصص (المرحلة 3): شريط القصص وعارض الصور",
      },
      priority: "P1",
      story: {
        en: "Every signed-in profile sees a stories tray at the top of its home (individual, company and office): approved companies and offices with live stories, in the server's order (unseen first, followed first), each with a gold ring while it has unseen stories and grey once all are seen. The tray is hidden while there are none, refreshes when the home comes into focus and on pull-to-refresh, and loads more as it scrolls. Tapping a ring opens the full-screen viewer at that provider's first unseen story. Each photo shows for 5 seconds once it has loaded, with progress bars across the top (filling right to left); tapping the left half goes forward and the right half back (the Arabic reading direction), holding pauses, swiping sideways moves to the next or previous provider, and swiping down or ✕ closes. The clock also pauses while the report sheet is open, while a chat or listing is open over it, and when the app goes to the background. A story counts as viewed after a second on screen: its ring turns grey at once and the view is sent in a batch (the same story is never sent twice). The footer shows the caption, «عرض الإعلان» when the story links a listing, and «إرسال رسالة», which opens the chat with the provider (about the linked listing). ⋮ reports the story with the usual reasons. Story photos are kept in memory only, never in the phone's disk cache, and the next photos are preloaded in memory. Switching profile closes the viewer, never shows one profile's seen state for another, and drops views not yet sent rather than crediting the new profile. A photo that fails to load (an expired link) fetches fresh links once.",
        ar: "ترى كل هوية مسجلة شريط القصص أعلى صفحتها الرئيسية (فرد وشركة ومكتب): الشركات والمكاتب المعتمدة ذات القصص الحية، بترتيب الخادم (غير المشاهَدة أولاً، والمتابَعة أولاً)، ولكل منها حلقة ذهبية ما دامت لها قصص لم تُشاهد ورمادية بعد مشاهدتها كلها. يختفي الشريط إن لم توجد قصص، ويتحدّث عند العودة إلى الصفحة وعند السحب للتحديث، ويحمّل المزيد مع التمرير. الضغط على حلقة يفتح العارض بملء الشاشة عند أول قصة لم تُشاهد لذلك الحساب. تظهر كل صورة 5 ثوانٍ بعد تحميلها، مع أشرطة تقدم في الأعلى (تمتلئ من اليمين لليسار)؛ الضغط على النصف الأيسر يتقدم والأيمن يرجع (اتجاه القراءة العربية)، والضغط المطوّل يوقف مؤقتاً، والسحب جانبياً ينتقل للحساب التالي أو السابق، والسحب لأسفل أو ✕ يغلق. ويتوقف العدّاد أيضاً أثناء نافذة الإبلاغ، وأثناء فتح محادثة أو إعلان فوقه، وعند انتقال التطبيق للخلفية. تُحتسب المشاهدة بعد ثانية على الشاشة: تصبح الحلقة رمادية فوراً وتُرسل المشاهدة ضمن دفعة (ولا تُرسل القصة نفسها مرتين). يعرض الأسفل الوصف، و«عرض الإعلان» إن كانت القصة مرتبطة بإعلان، و«إرسال رسالة» التي تفتح المحادثة مع الحساب (عن الإعلان المرتبط). و⋮ للإبلاغ عن القصة بالأسباب المعتادة. صور القصص تُحفظ في الذاكرة فقط، ولا تُخزَّن على قرص الهاتف، وتُحمّل الصور التالية مسبقاً في الذاكرة. تبديل الهوية يغلق العارض، ولا يعرض حالة مشاهدة هوية لهوية أخرى، ويتجاهل المشاهدات غير المرسلة بدلاً من نسبها للهوية الجديدة. والصورة التي يتعذر تحميلها (رابط منتهٍ) تجلب روابط جديدة مرة واحدة.",
      },
      acceptanceCriteria: {
        en: [
          "The tray shows only when there are stories, in the server's order, gold for unseen and grey for seen.",
          "The viewer opens at the provider's first unseen story; a photo advances after 5 seconds and the last one closes the viewer.",
          "Left tap goes forward, right tap back, holding pauses, a sideways swipe changes provider, a down swipe closes.",
          "After a second on screen a story's ring turns grey and its view is recorded once.",
          "«إرسال رسالة» opens the chat with the provider; «عرض الإعلان» opens the linked listing; ⋮ reports the story.",
          "Switching profile closes the viewer and never carries one profile's views or seen state to another.",
        ],
        ar: [
          "يظهر الشريط فقط عند وجود قصص، بترتيب الخادم، ذهبي لغير المشاهَد ورمادي للمشاهَد.",
          "يفتح العارض عند أول قصة لم تُشاهد للحساب؛ وتتقدم الصورة بعد 5 ثوانٍ وتغلق الأخيرة العارض.",
          "الضغط يساراً يتقدم ويميناً يرجع، والضغط المطوّل يوقف، والسحب جانبياً يغيّر الحساب، والسحب لأسفل يغلق.",
          "بعد ثانية على الشاشة تصبح حلقة القصة رمادية وتُسجَّل مشاهدتها مرة واحدة.",
          "«إرسال رسالة» تفتح المحادثة مع الحساب؛ و«عرض الإعلان» يفتح الإعلان المرتبط؛ و⋮ للإبلاغ عن القصة.",
          "تبديل الهوية يغلق العارض ولا ينقل مشاهدات أو حالة مشاهدة هوية إلى أخرى.",
        ],
      },
      testScenarios: {
        en: [
          "Runnable on production (Stories released on 2026-10-20).",
          "With stories seeded for two offices: open the tray's first ring, watch both stories, check the ring turns grey and GET /stories/:id/viewers lists you once.",
        ],
        ar: [
          "يمكن تشغيله على الإنتاج (نُشرت القصص في 2026-10-20).",
          "مع قصص لمكتبين: افتح أول حلقة في الشريط، وشاهد القصتين، وتحقق أن الحلقة أصبحت رمادية وأن GET /stories/:id/viewers يعرضك مرة واحدة.",
        ],
      },
      updatedIn: "feat/stories-phase3",
    },
    {
      id: "mobile-company-office-gate",
      title: {
        en: "Company and office accounts are live in every build",
        ar: "حسابات الشركات والمكاتب مفعّلة في كل النسخ",
      },
      priority: "P0",
      story: {
        en: "Company and office accounts are switched on for everyone: eas.json sets EXPO_PUBLIC_ENABLE_COMPANY_ACCOUNTS and EXPO_PUBLIC_ENABLE_OFFICE_ACCOUNTS to 'true' in both the production and preview profiles, and scripts/release-ota.js builds each OTA with its channel's profile values. The account-type picker, 'change account type' sheet and 'add identity' offer company and office; the (company) and (office) tabs open instead of ComingSoonGate. The flags remain a kill switch: removing them from the production profile (and publishing an OTA) puts ComingSoonGate back for company; office needs its flag set to 'false'.",
        ar: "حسابات الشركات والمكاتب مفعّلة للجميع: يضبط eas.json المفتاحين EXPO_PUBLIC_ENABLE_COMPANY_ACCOUNTS و EXPO_PUBLIC_ENABLE_OFFICE_ACCOUNTS على 'true' في ملفي الإنتاج و preview، ويبني scripts/release-ota.js كل تحديث OTA بقيم ملف قناته. شاشة اختيار نوع الحساب ونافذة 'تغيير نوع الحساب' و'إضافة هوية' تعرض الشركة والمكتب؛ وتبويبات (company) و (office) تفتح بدلاً من ComingSoonGate. يبقى المفتاحان وسيلة إيقاف: إزالتهما من ملف الإنتاج (ونشر OTA) يعيد ComingSoonGate للشركة؛ أما المكتب فيحتاج ضبط مفتاحه على 'false'.",
      },
      acceptanceCriteria: {
        en: [
          "A production build (with the latest OTA) offers company and office at signup and in 'add identity'.",
          "Opening a company or office persona shows its tabs, not 'coming soon'.",
          "The OTA checklist shows both flags coming from build.production.env, not from a local .env.",
        ],
        ar: [
          "نسخة الإنتاج (مع آخر OTA) تعرض الشركة والمكتب عند التسجيل وفي 'إضافة هوية'.",
          "فتح هوية شركة أو مكتب يعرض تبويباتها وليس 'قريباً'.",
          "قائمة تحقق OTA تُظهر أن المفتاحين من build.production.env وليس من ملف .env محلي.",
        ],
      },
      testScenarios: {
        en: [
          "On a store build after the OTA: sign up as a company; switch to it — company tabs open.",
          "Switch to an office persona — office tabs open.",
        ],
        ar: [
          "على نسخة المتجر بعد OTA: سجّل كشركة ثم بدّل إليها — تفتح تبويبات الشركة.",
          "بدّل إلى هوية مكتب — تفتح تبويبات المكتب.",
        ],
      },
      updatedIn: "chore/enable-business-accounts",
    },
    {
      id: "mobile-guest-guard",
      title: {
        en: "Guest action-gating shows the auth sheet, never a dead end",
        ar: "تقييد إجراءات الزوار يعرض دائماً شاشة المصادقة، ولا يصل أبداً إلى طريق مسدود",
      },
      priority: "P0",
      story: {
        en: "Verify that every guarded action (Chat, Favorites, Notifications, Add Ad, Add Alert, Ask for Offer, Write Review) opens the Authentication Bottom Sheet for guest users, so that guests are always offered a clear path to sign up or log in instead of hitting a silent failure or crash.",
        ar: "تحقق من أن كل إجراء مقيَّد (المحادثة، المفضلة، الإشعارات، إضافة إعلان، إضافة تنبيه، طلب عرض سعر، كتابة تقييم) يفتح شاشة المصادقة السفلية للزوار، حتى يُعرض على الزائر دائماً مسار واضح لإنشاء حساب أو تسجيل الدخول بدلاً من فشل صامت أو تعطّل.",
      },
      acceptanceCriteria: {
        en: [
          "guardAction() intercepts all 7 listed actions when no session exists.",
          "The bottom sheet offers 'إنشاء حساب' (sign up), 'تسجيل دخول' (log in), and 'لاحقاً' (later/dismiss).",
          "Dismissing via 'لاحقاً' returns the guest to the exact screen/state they were on.",
          "The same actions work immediately (no sheet) once a real session exists.",
          "«شارك برأيك» on a company, office or personal profile shows a guest the sign-in sheet instead of the review sheet.",
          "In a company or office profile's ⋯ menu, حظر and الإبلاغ show a guest the sign-in sheet; nothing is blocked or reported.",
          "On نشاطي, the '+' at the top shows a guest the sign-in sheet at once; add-listing never opens, so nothing loads or hangs.",
          "«طلب عرض سعر» on a company profile and on the شركات list cards shows a guest the sign-in sheet; the quote sheet never opens.",
        ],
        ar: [
          "الدالة guardAction() تعترض جميع الإجراءات السبعة المذكورة عند عدم وجود جلسة دخول.",
          "الشاشة السفلية تعرض 'إنشاء حساب' و'تسجيل دخول' و'لاحقاً' (تجاهل الشاشة).",
          "إغلاق الشاشة عبر 'لاحقاً' يعيد الزائر إلى نفس الشاشة/الحالة التي كان فيها بالضبط.",
          "نفس الإجراءات تعمل فوراً (دون ظهور الشاشة) بمجرد وجود جلسة دخول حقيقية.",
          "«شارك برأيك» في ملف الشركة والمكتب والملف الشخصي يعرض للزائر نافذة تسجيل الدخول بدل نافذة التقييم.",
          "في قائمة ⋯ لملف الشركة أو المكتب، الحظر والإبلاغ يعرضان للزائر نافذة تسجيل الدخول؛ ولا يُحظر أو يُبلَّغ عن شيء.",
          "في نشاطي، زر '+' في الأعلى يعرض للزائر نافذة تسجيل الدخول فوراً؛ ولا تُفتح شاشة إضافة إعلان، فلا تحميل ولا تعليق.",
          "«طلب عرض سعر» في ملف الشركة وفي بطاقات قائمة الشركات يعرض للزائر نافذة تسجيل الدخول؛ ولا تُفتح نافذة طلب عرض السعر.",
        ],
      },
      testScenarios: {
        en: [
          "As a guest, tap the heart icon on a property card in Search results, Property Detail, and Home feed — confirm the sheet appears in all three places, not just one.",
          "As a guest, tap the '+' add-listing button and the 'Ask for Offer' button on a property — confirm both are gated.",
          "Complete login from the sheet mid-flow (e.g. from Favorites) and confirm the originally-attempted action completes automatically or the user lands back where they intended.",
          "Kill and relaunch the app as a guest — confirm gating still triggers after a cold start (not just first-session state).",
          "As a guest open a company, an office and a personal profile and tap «شارك برأيك» on each — the sign-in sheet shows and the review sheet does not open.",
          "As a guest open an office profile › ⋯ › حظر المكتب, then › الإبلاغ: the sign-in sheet each time. Repeat on a company.",
          "As a guest open نشاطي and tap the '+' at the top: the sign-in sheet shows with no spinner; 'لاحقاً' leaves you on نشاطي and the app stays responsive.",
          "As a guest tap «طلب عرض سعر» on a company profile, then on a card in the شركات tab: the sign-in sheet each time, never the quote form. Signed in, the same buttons open the quote form at once.",
        ],
        ar: [
          "بصفتك زائراً، اضغط أيقونة القلب على بطاقة عقار في نتائج البحث، وفي تفاصيل العقار، وفي الصفحة الرئيسية — تأكد من ظهور الشاشة في المواضع الثلاثة، لا في موضع واحد فقط.",
          "بصفتك زائراً، اضغط زر '+' لإضافة إعلان وزر 'طلب عرض سعر' على عقار — تأكد أن كليهما مقيَّد.",
          "أكمل تسجيل الدخول من داخل الشاشة أثناء التدفق (مثلاً من المفضلة) وتأكد أن الإجراء الأصلي يُنفَّذ تلقائياً أو أن المستخدم يعود إلى ما كان ينوي فعله.",
          "أغلق التطبيق تماماً وأعد تشغيله كزائر — تأكد أن التقييد لا يزال يعمل بعد بدء تشغيل بارد (لا في حالة الجلسة الأولى فقط).",
          "كزائر افتح ملف شركة ثم مكتب ثم ملف شخصي، واضغط «شارك برأيك» في كل منها — تظهر نافذة تسجيل الدخول ولا تُفتح نافذة التقييم.",
          "كزائر افتح ملف مكتب › ⋯ › حظر المكتب ثم › الإبلاغ: نافذة تسجيل الدخول في كل مرة. كرّر في ملف شركة.",
          "كزائر افتح نشاطي واضغط '+' في الأعلى: تظهر نافذة تسجيل الدخول دون مؤشر تحميل؛ و'لاحقاً' يُبقيك في نشاطي والتطبيق يستجيب.",
          "كزائر اضغط «طلب عرض سعر» في ملف شركة، ثم على بطاقة في تبويب الشركات: نافذة تسجيل الدخول في كل مرة، ولا يظهر نموذج طلب عرض السعر. وبعد تسجيل الدخول تفتح نفس الأزرار النموذج مباشرة.",
        ],
      },
      updatedIn: "fix/guest-quote-login",
    },
    {
      id: "mobile-chat-realtime",
      title: {
        en: "Chat is per persona and delivers in real time",
        ar: "المحادثة خاصة بكل هوية وتصل فورياً",
      },
      priority: "P0",
      story: {
        en: "Verify chat between personas: POST /chat/conversations opens (or reuses) the conversation between the active persona and the recipient persona; messages are sent over the /chat socket (send_message) and stored under the sending persona; the other side gets new_message in the room and conversation_updated in its persona room. Only the conversation's personas can join its room or read it.",
        ar: "تحقق من المحادثة بين الهويات: POST /chat/conversations يفتح (أو يعيد استخدام) المحادثة بين الهوية النشطة وهوية المستلم؛ تُرسل الرسائل عبر مقبس /chat (send_message) وتُحفظ باسم الهوية المرسِلة؛ يستقبل الطرف الآخر new_message في الغرفة و conversation_updated في غرفة هويته. فقط هويات المحادثة يمكنها الانضمام إلى غرفتها أو قراءتها.",
      },
      acceptanceCriteria: {
        en: [
          "A sent message appears for the recipient without refreshing, and is still there after reopening the chat (also when the reload is slow or fails: the cached messages stay, with a تعذر تحميل الرسائل · إعادة المحاولة row on failure).",
          "Your own messages sit on the right (light bubble), the other person's on the left (dark bubble), for text, image and property messages.",
          "Message times are 12-hour with ص/م and western digits in the phone's time zone (e.g. 2:05 م, 12:53 ص), in the chat and in the chats list.",
          "Switching to another app and back (without closing Buyootna) shows the messages that arrived meanwhile without reopening the chat, and the chats list updates too.",
          "Going back to the chats list never leaves a stuck loading spinner at the top; the spinner shows only while pulling to refresh.",
          "Two personas of the same account can't message each other ('لا يمكنك بدء محادثة مع نفسك').",
          "The inbox after switching persona lists only that persona's conversations.",
          "Messaging a suspended or blocked account is refused ('هذا الحساب غير متاح حالياً').",
          "The ad banner at the top shows only when the chat was opened from that ad; opening the same chat from an office/company list or profile clears it for both sides, and opening it from an ad again brings that ad back.",
        ],
        ar: [
          "الرسالة المرسلة تظهر للمستلم دون تحديث وتبقى بعد إعادة فتح المحادثة (حتى إذا بطؤ التحميل أو فشل: تبقى الرسائل المحفوظة، مع سطر تعذر تحميل الرسائل · إعادة المحاولة عند الفشل).",
          "رسائلك على اليمين (فقاعة فاتحة) ورسائل الطرف الآخر على اليسار (فقاعة داكنة)، للنص والصور والعقارات.",
          "أوقات الرسائل بنظام 12 ساعة مع ص/م وبأرقام غربية وبتوقيت الهاتف (مثل 2:05 م و 12:53 ص)، في المحادثة وفي قائمة المحادثات.",
          "الانتقال إلى تطبيق آخر ثم العودة (دون إغلاق بيوتنا) يعرض الرسائل التي وصلت في الأثناء دون إعادة فتح المحادثة، وتتحدّث قائمة المحادثات أيضاً.",
          "العودة إلى قائمة المحادثات لا تترك مؤشر تحميل عالقاً في الأعلى؛ يظهر المؤشر فقط أثناء السحب للتحديث.",
          "لا يمكن لهويتين في نفس الحساب مراسلة بعضهما ('لا يمكنك بدء محادثة مع نفسك').",
          "صندوق الوارد بعد تبديل الهوية يعرض محادثات تلك الهوية فقط.",
          "مراسلة حساب معلّق أو محظور تُرفض ('هذا الحساب غير متاح حالياً').",
          "شريط الإعلان أعلى المحادثة يظهر فقط عند فتحها من ذلك الإعلان؛ وفتح نفس المحادثة من قائمة المكاتب/الشركات أو الملف الشخصي يزيله للطرفين، وفتحها من إعلان مرة أخرى يعيده.",
        ],
      },
      testScenarios: {
        en: [
          "Two devices, two accounts: send 5 messages quickly — all arrive in order on the other device.",
          "Double-tap 'Chat' on an ad — only one conversation is created.",
          "Send one message in a new chat, go back and reopen it 3 times — the message is there each time, on the right, with the correct time.",
          "As Individual open a chat with a company; switch to your own Company persona — that chat isn't in the inbox.",
          "Chat with an office from one of its ads (banner shows the ad), go back, then open the chat from Home → مكاتب عقارية — no banner; the office sees no banner either.",
        ],
        ar: [
          "جهازان وحسابان: أرسل 5 رسائل بسرعة — تصل جميعها بالترتيب على الجهاز الآخر.",
          "اضغط 'محادثة' مرتين على إعلان — تُنشأ محادثة واحدة فقط.",
          "أرسل رسالة واحدة في محادثة جديدة، ثم ارجع وأعد فتحها 3 مرات — تظهر الرسالة كل مرة على اليمين وبالوقت الصحيح.",
          "كفرد افتح محادثة مع شركة ثم بدّل إلى هوية شركتك — لا تظهر تلك المحادثة في صندوق الوارد.",
          "راسل مكتباً من أحد إعلاناته (يظهر الشريط بالإعلان)، ثم ارجع وافتح المحادثة من الرئيسية ← مكاتب عقارية — لا يظهر الشريط؛ ولا يظهر للمكتب أيضاً.",
        ],
      },
      updatedIn: "fix/chat-clear-property, feat/real-trust-signals",
    },
    {
      id: "mobile-search",
      title: {
        en: "Search suggestions are live; recent-search history is mock-only",
        ar: "اقتراحات البحث حيّة فعلياً؛ أما سجل عمليات البحث الأخيرة فوهمي فقط",
      },
      priority: "P1",
      story: {
        en: "Verify (guests don't see recent searches at all) that Search's live suggestions (real searchService calls) work correctly while confirming the 'recent searches' list is currently a mock/local array — so the mock history doesn't get misreported as a persistence bug, and gets tracked instead as a known gap (no Zustand/AsyncStorage persistence yet).",
        ar: "تحقق من أن اقتراحات البحث الحيّة (عبر طلبات searchService الحقيقية) تعمل بشكل صحيح، مع تأكيد أن قائمة 'عمليات البحث الأخيرة' حالياً مجرد مصفوفة وهمية/محلية — حتى لا يُبلَّغ خطأً عن هذا السجل الوهمي كخطأ في الحفظ الدائم، بل يُوثَّق كنقص معروف (لا يوجد حفظ عبر Zustand/AsyncStorage بعد).",
      },
      acceptanceCriteria: {
        en: [
          "Typing a query in Search shows live suggestions sourced from the backend, updating as the user types (debounced, no stale results flashing in).",
          "The GlobalFilterSheet filters (opened from Search) correctly narrow /search/results by tab and filters params.",
          "'Recent searches' shown on the Search screen do NOT persist across app restarts (expected today) — confirm this matches the known mock behavior rather than treating it as a regression.",
          "Search Results screen correctly reflects the tab/filters passed in via navigation params.",
        ],
        ar: [
          "كتابة استعلام في شاشة البحث تعرض اقتراحات حيّة مصدرها الواجهة الخلفية، وتتحدث أثناء الكتابة (بتأخير مناسب، دون وميض نتائج قديمة).",
          "فلاتر GlobalFilterSheet (تُفتح من شاشة البحث) تُضيّق نتائج /search/results بشكل صحيح حسب التبويب والمعاملات المختارة.",
          "قائمة 'عمليات البحث الأخيرة' في شاشة البحث لا تُحفظ عبر إعادة تشغيل التطبيق (وهذا متوقع حالياً) — تأكد أن هذا يطابق السلوك الوهمي المعروف، لا أن تُعامله كخلل جديد.",
          "شاشة نتائج البحث تعكس بشكل صحيح التبويب والفلاتر الممرَّرة عبر معاملات التنقل.",
        ],
      },
      testScenarios: {
        en: [
          "Type a partial property title/location and confirm suggestions load, then clear the field and confirm suggestions clear too.",
          "Apply 2-3 filters in GlobalFilterSheet, submit, and confirm the results screen URL/params and rendered results match the selected filters.",
          "Perform a search, force-quit the app, relaunch, and confirm 'recent searches' resets — document as expected (mock-only) rather than filing as a bug.",
          "Search with no matching results and confirm a proper empty state renders (not a blank screen or infinite spinner).",
        ],
        ar: [
          "اكتب جزءاً من عنوان عقار/موقع وتأكد من ظهور الاقتراحات، ثم امسح الحقل وتأكد من اختفائها أيضاً.",
          "طبّق 2-3 فلاتر في GlobalFilterSheet، أرسل الطلب، وتأكد أن معاملات شاشة النتائج والنتائج المعروضة تطابق الفلاتر المختارة.",
          "نفّذ عملية بحث، أغلق التطبيق بالكامل، أعد تشغيله، وتأكد من تصفير 'عمليات البحث الأخيرة' — وثّق هذا كسلوك متوقع (وهمي فقط) لا كخطأ.",
          "ابحث عن استعلام بلا نتائج مطابقة وتأكد من ظهور حالة فارغة مناسبة (لا شاشة بيضاء أو تحميل لا ينتهي).",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "mobile-add-listing",
      title: {
        en: "Multi-tab listing creation (Sell/Rent/Exchange) saves consistent data",
        ar: "إنشاء الإعلان متعدد التبويبات (بيع/إيجار/بدل) يحفظ بيانات متسقة",
      },
      priority: "P0",
      story: {
        en: "Verify the add-listing flow (SharedPropertyInfo + SellPropertyTab/RentPropertyTab/ExchangePropertyTab, driven by useListingStore, with a Preview step) produces a correctly-typed property regardless of which tab the user starts from, so that listings don't get created with the wrong type or missing required fields.",
        ar: "تحقق من أن تدفق إضافة الإعلان (SharedPropertyInfo مع SellPropertyTab/RentPropertyTab/ExchangePropertyTab، المُدار عبر useListingStore، مع خطوة معاينة) ينتج عقاراً بنوع صحيح بغض النظر عن التبويب الذي بدأ منه المستخدم، حتى لا تُنشأ الإعلانات بنوع خاطئ أو بحقول مطلوبة ناقصة.",
      },
      acceptanceCriteria: {
        en: [
          "Fields entered in SharedPropertyInfo persist correctly when switching between Sell/Rent/Exchange tabs before submission.",
          "Preview screen accurately reflects every field entered, including images, before final submission.",
          "Required-field validation blocks submission with clear inline errors rather than a silent failure.",
          "Successfully created listings appear immediately in the user's own listings/'My Ads' and in relevant search feeds.",
          "On a Sell ad, turning on 'مدخول العقار' and entering an amount saves it; the card then shows 'مدخول العقار {amount} د.ك', and editing the ad shows the saved income.",
          "Photos follow the ad type's package: إعلان عادي up to 5, إعلان مميز up to 15 (the most any of the user's packages of that type allows; 5 / 15 when unknown). Under الصور a counter shows 'N/limit صور'; the picker stops at the limit. Switching to a type with a lower limit while holding more photos turns the line red ('… احذف N صور للمتابعة.') and publishing asks to remove them first. The 15 photos of a featured ad upload in batches of 10.",
        ],
        ar: [
          "الحقول المُدخلة في SharedPropertyInfo تبقى محفوظة بشكل صحيح عند التبديل بين تبويبات بيع/إيجار/بدل قبل الإرسال.",
          "شاشة المعاينة تعكس بدقة كل حقل تم إدخاله، بما في ذلك الصور، قبل الإرسال النهائي.",
          "التحقق من الحقول المطلوبة يمنع الإرسال مع رسائل خطأ واضحة داخل الشاشة، لا فشلاً صامتاً.",
          "الإعلانات المُنشأة بنجاح تظهر فوراً في إعلانات المستخدم الخاصة ('إعلاناتي') وفي واجهات البحث ذات الصلة.",
          "في إعلان البيع، تفعيل 'مدخول العقار' وإدخال مبلغ يحفظه؛ ثم تعرض البطاقة 'مدخول العقار {المبلغ} د.ك'، ويظهر المدخول المحفوظ عند تعديل الإعلان.",
          "عدد الصور يتبع باقة نوع الإعلان: الإعلان العادي حتى 5، والإعلان المميز حتى 15 (أكبر عدد تسمح به باقات المستخدم من هذا النوع؛ 5 / 15 إن لم يُعرف). تحت الصور عدّاد 'N/الحد صور'؛ ويتوقف منتقي الصور عند الحد. التبديل إلى نوع بحد أقل مع صور أكثر يجعل السطر أحمر ('… احذف N صور للمتابعة.') ويطلب النشر حذفها أولاً. وصور الإعلان المميز الخمس عشرة تُرفع على دفعات من 10.",
        ],
      },
      testScenarios: {
        en: [
          "Create a Sell listing with all fields, submit, and verify it appears with correct type/price/fields on Property Detail.",
          "Start a Rent listing, switch to Exchange mid-flow, and confirm shared fields (location, images) aren't lost and type-specific fields (rent price vs. exchange terms) reset/validate appropriately.",
          "Attempt to submit with a required field missing (e.g. no images, no price) and confirm the app blocks submission with a visible error rather than sending an incomplete request.",
          "Edit an existing listing via /edit-listing/[id] and confirm changes save without duplicating the listing or resetting untouched fields.",
          "With إعلان عادي picked, the picker stops at 5 photos and the counter reads '5/5 صور'. Switch to إعلان مميز: the limit becomes 15; add 15 and publish from الباقة الذهبية: all 15 show on the ad. Switch back to عادي with 15: the line turns red and publishing asks to remove 10.",
        ],
        ar: [
          "أنشئ إعلان بيع بجميع الحقول، أرسله، وتحقق من ظهوره بالنوع/السعر/الحقول الصحيحة في شاشة تفاصيل العقار.",
          "ابدأ إعلان إيجار، ثم بدّل إلى بدل أثناء التدفق، وتأكد أن الحقول المشتركة (الموقع، الصور) لم تُفقد وأن الحقول الخاصة بكل نوع (سعر الإيجار مقابل شروط البدل) تُعاد تهيئتها/تُتحقق منها بشكل مناسب.",
          "حاول الإرسال مع غياب حقل مطلوب (مثلاً بلا صور أو بلا سعر) وتأكد أن التطبيق يمنع الإرسال مع خطأ واضح، لا أن يرسل طلباً ناقصاً.",
          "عدّل إعلاناً موجوداً عبر /edit-listing/[id] وتأكد أن التعديلات تُحفظ دون تكرار الإعلان أو إعادة تعيين الحقول التي لم تُلمس.",
          "مع اختيار إعلان عادي يتوقف المنتقي عند 5 صور ويعرض العدّاد '5/5 صور'. بدّل إلى إعلان مميز: يصبح الحد 15؛ أضف 15 وانشر من الباقة الذهبية: تظهر الصور الخمس عشرة في الإعلان. ارجع إلى عادي مع 15: يصبح السطر أحمر ويطلب النشر حذف 10.",
        ],
      },
      updatedIn: "fix/ad-image-limit-by-type",
    },
    {
      id: "mobile-login-profile-type",
      title: {
        en: "Login: pick فرد / مكتب / شركة and land straight on that dashboard",
        ar: "تسجيل الدخول: اختر فرد / مكتب / شركة وادخل مباشرة إلى لوحته",
      },
      priority: "P1",
      story: {
        en: "A user who registered as an individual and later added an office or company from المزيد used to sign back in on whichever persona the device last used, then switch by hand. The login screen's account-type dropdown now decides it: signing in on فرد (individual-auth) sends identityType INDIVIDUAL, on مكتب or شركة (business-auth) OFFICE or COMPANY. The server opens that persona and the app routes from the persona it returns (resetToIdentityHome), so an office login lands on the office dashboard without passing through the individual home. Both screens share one sign-in function (features/auth/utils/loginAs.ts). If the account has no persona of the type picked, an alert says so and offers a «الدخول كـ…» button for each persona the account does have.",
        ar: "المستخدم الذي سجّل كفرد ثم أضاف مكتباً أو شركة من المزيد كان يعود عند تسجيل الدخول إلى آخر هوية استخدمها الجهاز، ثم يبدّل يدوياً. الآن تحدد القائمة المنسدلة لنوع الحساب في شاشة الدخول ذلك: الدخول على فرد (individual-auth) يرسل identityType INDIVIDUAL، وعلى مكتب أو شركة (business-auth) يرسل OFFICE أو COMPANY. يفتح الخادم تلك الهوية ويوجّه التطبيق حسب الهوية التي يعيدها (resetToIdentityHome)، فيدخل حساب المكتب مباشرة إلى لوحة المكتب دون المرور برئيسية الفرد. الشاشتان تستخدمان دالة دخول واحدة (features/auth/utils/loginAs.ts). وإذا لم يكن في الحساب هوية من النوع المختار يظهر تنبيه بذلك مع زر «الدخول كـ…» لكل هوية موجودة في الحساب.",
      },
      acceptanceCriteria: {
        en: [
          "Account with individual + office, logged out: picking مكتب and signing in opens the office dashboard directly.",
          "Picking فرد opens the individual home; picking شركة on an account with a company opens the company dashboard.",
          "Picking شركة on an account without one shows «لا يوجد هذا الحساب» with buttons for the personas it has; tapping one signs in there.",
          "The individual home is never shown on the way to an office or company dashboard.",
        ],
        ar: [
          "حساب فيه فرد ومكتب بعد تسجيل الخروج: اختيار مكتب وتسجيل الدخول يفتح لوحة المكتب مباشرة.",
          "اختيار فرد يفتح رئيسية الفرد، واختيار شركة في حساب فيه شركة يفتح لوحة الشركة.",
          "اختيار شركة في حساب بلا شركة يعرض «لا يوجد هذا الحساب» مع أزرار للهويات الموجودة، والضغط على أحدها يدخل إليها.",
          "لا تظهر رئيسية الفرد أبداً في الطريق إلى لوحة المكتب أو الشركة.",
        ],
      },
      testScenarios: {
        en: [
          "Register an individual, add an office (المزيد › إضافة حساب), log out. On the login screen pick مكتب and sign in: office dashboard. Log out, pick فرد: individual home.",
          "On the same account pick شركة: the alert offers الدخول كـفرد and الدخول كـمكتب.",
        ],
        ar: [
          "سجّل فرداً وأضف مكتباً (المزيد ثم إضافة حساب) ثم سجّل الخروج. في شاشة الدخول اختر مكتب وسجّل الدخول: لوحة المكتب. سجّل الخروج واختر فرد: رئيسية الفرد.",
          "على الحساب نفسه اختر شركة: يعرض التنبيه الدخول كـفرد والدخول كـمكتب.",
        ],
      },
      updatedIn: "feat/login-profile-type",
    },
    {
      id: "mobile-new-company-opens-company-home",
      title: {
        en: "After adding a company, «العودة الى الرئيسية» opens the company home",
        ar: "بعد إضافة شركة، «العودة الى الرئيسية» يفتح رئيسية الشركة",
      },
      priority: "P1",
      story: {
        en: "Adding a company from المزيد (add-identity-company) created it, but the success sheet's «العودة الى الرئيسية» always opened the individual home: the account stayed on its individual persona and the button reset to the default home. The screen now keeps the id the server returns for the new company; the button switches the session to it (switchIdentity, which issues a token for that persona) and opens the company home. If the switch fails, an alert says so and the app returns to the home it was on; the company can still be opened from المزيد. A new business sign-up keeps its old behaviour (the form's onSuccessDone is optional).",
        ar: "كانت إضافة شركة من المزيد (add-identity-company) تنشئها، لكن زر «العودة الى الرئيسية» في نافذة النجاح كان يفتح دائماً رئيسية الفرد: يبقى الحساب على هوية الفرد ويعود الزر إلى الرئيسية الافتراضية. الآن تحتفظ الشاشة بمعرّف الشركة الجديدة الذي يعيده الخادم، ويبدّل الزر الجلسة إليها (switchIdentity الذي يصدر رمزاً لتلك الهوية) ويفتح رئيسية الشركة. وإذا فشل التبديل يظهر تنبيه بذلك ويعود التطبيق إلى الرئيسية التي كان عليها، ويمكن فتح الشركة من المزيد. والتسجيل الجديد لنشاط تجاري يبقى كما كان (onSuccessDone في النموذج اختياري).",
      },
      acceptanceCriteria: {
        en: [
          "Signed in as an individual, add a company: «العودة الى الرئيسية» opens the company home, with the company as the active account.",
          "المزيد then shows the company's menu, not the individual one.",
          "If the switch fails, an alert explains and the individual home opens.",
        ],
        ar: [
          "مسجّلاً كفرد، أضف شركة: «العودة الى الرئيسية» يفتح رئيسية الشركة والشركة هي الحساب النشط.",
          "ثم تعرض المزيد قائمة الشركة لا قائمة الفرد.",
          "إذا فشل التبديل يظهر تنبيه توضيحي وتفتح رئيسية الفرد.",
        ],
      },
      testScenarios: {
        en: [
          "Sign in as an individual, المزيد › إضافة حساب › شركة, fill it in and submit; tap «العودة الى الرئيسية»: the company home opens.",
        ],
        ar: [
          "سجّل الدخول كفرد، المزيد ثم إضافة حساب ثم شركة، املأ البيانات وأرسلها؛ اضغط «العودة الى الرئيسية»: تفتح رئيسية الشركة.",
        ],
      },
      updatedIn: "fix/new-company-goes-home",
    },
    {
      id: "mobile-own-company-no-quote-chat",
      title: {
        en: "Your own company: «طلب عرض سعر» and chat don't respond",
        ar: "شركتك أنت: «طلب عرض سعر» والمحادثة لا يستجيبان",
      },
      priority: "P2",
      story: {
        en: "An account that owns a company saw it in شركات like any other, with working «طلب عرض سعر» and chat buttons, so it could ask itself for a quote or open a chat with itself. When a company's owner (CompanyDto.userId) is the signed-in account, whichever persona is active, its card's quote and chat buttons are now disabled and dimmed (CompanyListCard isOwn), and the card is tagged «شركتك» next to the name so it's clear why, and on its company page the «طلب عرض سعر» bar is disabled too (CompanyBottomBar disabled). Other companies are unchanged.",
        ar: "الحساب الذي يملك شركة كان يراها في شركات مثل غيرها، مع زري «طلب عرض سعر» والمحادثة يعملان، فيستطيع طلب عرض سعر من نفسه أو فتح محادثة مع نفسه. الآن عندما يكون مالك الشركة (CompanyDto.userId) هو الحساب المسجّل، أياً كانت الهوية النشطة، يُعطّل زرا عرض السعر والمحادثة في بطاقتها ويبهتان (CompanyListCard isOwn)، ويُعطّل شريط «طلب عرض سعر» في صفحة الشركة كذلك (CompanyBottomBar disabled). وبقية الشركات دون تغيير، وتحمل البطاقة وسم «شركتك» بجانب الاسم ليتضح السبب.",
      },
      acceptanceCriteria: {
        en: [
          "In شركات, your own company's «طلب عرض سعر» and chat are dimmed and do nothing.",
          "Other companies' buttons work as before.",
          "On your own company's page, «طلب عرض سعر» is dimmed and does nothing.",
        ],
        ar: [
          "في شركات يكون زرا «طلب عرض سعر» والمحادثة لشركتك باهتين ولا يفعلان شيئاً.",
          "أزرار الشركات الأخرى تعمل كما كانت.",
          "في صفحة شركتك يكون «طلب عرض سعر» باهتاً ولا يفعل شيئاً.",
        ],
      },
      testScenarios: {
        en: [
          "Add a company to your account, open شركات: its buttons don't respond, another company's do. Open your company's page: «طلب عرض سعر» doesn't respond.",
        ],
        ar: [
          "أضف شركة إلى حسابك وافتح شركات: أزرارها لا تستجيب وأزرار شركة أخرى تستجيب. افتح صفحة شركتك: «طلب عرض سعر» لا يستجيب.",
        ],
      },
      updatedIn: "fix/own-company-actions, feat/own-company-tag",
    },
    {
      id: "mobile-services-catalogue",
      title: {
        en: "One services catalogue for إضافة خدمة, طلب عرض سعر and the شركات filter",
        ar: "قائمة خدمات واحدة لإضافة خدمة وطلب عرض سعر وتصفية الشركات",
      },
      priority: "P1",
      story: {
        en: "The specialties and their service types now come from the client's Buyootna_RFQ_2Level_Classification_v1.0.xlsx (sheet «التصنيف النهائي»): 33 specialties, in shared/data/serviceCatalog.ts. The sheet pairs «مكتب هندسي / دار استشارية» and «مقاول عام / مقاول بناء»; in the app each is its own specialty with the pair's types (29 and 8), and «إدارة الأملاك» is spelled with the hamza. The «Potential» sheet is not in yet. إضافة خدمة: every specialty has its own checklist with الكل and اخرى. طلب عرض سعر (public): مجال التخصص lists the 33 specialties; نوع الطلب lists the chosen specialty's types plus اخرى, stays disabled («اختر مجال التخصص أولاً») until a specialty is picked and clears when it changes; the request is sent with category = the specialty and title = the request type (or the specialty). The old generic request types (عرض سعر، استشارة…) are gone. شركات › تصفية البحث: نوع الخدمة lists the types of the picked specialties, waits for one («اختر التخصص أولاً»), and drops types that no longer belong when the specialties change.",
        ar: "أصبحت التخصصات وأنواع خدماتها من ملف العميل Buyootna_RFQ_2Level_Classification_v1.0.xlsx (ورقة «التصنيف النهائي»): 33 تخصصاً في shared/data/serviceCatalog.ts. يجمع الملف «مكتب هندسي / دار استشارية» و«مقاول عام / مقاول بناء»؛ وفي التطبيق كل منها تخصص مستقل بأنواع الزوج (29 و8)، وتُكتب «إدارة الأملاك» بالهمزة. وورقة «Potential» لم تُضف بعد. إضافة خدمة: لكل تخصص قائمته الخاصة مع الكل واخرى. طلب عرض سعر (العام): مجال التخصص يعرض الـ33 تخصصاً، ونوع الطلب يعرض أنواع التخصص المختار مع اخرى، ويبقى معطلاً («اختر مجال التخصص أولاً») حتى يُختار تخصص ويُمسح عند تغييره؛ ويُرسل الطلب مع category = التخصص وtitle = نوع الطلب (أو التخصص). وأُزيلت الأنواع العامة القديمة (عرض سعر، استشارة…). شركات › تصفية البحث: نوع الخدمة يعرض أنواع التخصصات المختارة وينتظر اختيار تخصص («اختر التخصص أولاً») ويحذف الأنواع التي لم تعد تنتمي عند تغيير التخصصات.",
      },
      acceptanceCriteria: {
        en: [
          "إضافة خدمة lists 33 specialties (مكتب هندسي, دار استشارية, مقاول عام and مقاول بناء separate); picking any shows its own types with الكل and اخرى.",
          "طلب عرض سعر: نوع الطلب is disabled until مجال التخصص is chosen, then lists that specialty's types and اخرى.",
          "Changing مجال التخصص clears نوع الطلب.",
          "A sent request carries the specialty as its category and the request type as its title.",
          "شركات filter: نوع الخدمة lists only the picked specialties' types.",
        ],
        ar: [
          "إضافة خدمة تعرض 33 تخصصاً (مكتب هندسي ودار استشارية ومقاول عام ومقاول بناء منفصلة)، واختيار أي منها يعرض أنواعه مع الكل واخرى.",
          "طلب عرض سعر: نوع الطلب معطل حتى يُختار مجال التخصص، ثم يعرض أنواع ذلك التخصص مع اخرى.",
          "تغيير مجال التخصص يمسح نوع الطلب.",
          "الطلب المرسل يحمل التخصص كفئة ونوع الطلب كعنوان.",
          "تصفية الشركات: نوع الخدمة يعرض أنواع التخصصات المختارة فقط.",
        ],
      },
      testScenarios: {
        en: [
          "Open طلب عرض سعر, pick المسابح: نوع الطلب shows its 5 types and اخرى; switch to التكييف: the pick is cleared.",
          "As a company, إضافة خدمة › التشطيب: its 10 types are listed.",
        ],
        ar: [
          "افتح طلب عرض سعر واختر المسابح: يعرض نوع الطلب أنواعه الخمسة واخرى؛ بدّل إلى التكييف: يُمسح الاختيار.",
          "كشركة، إضافة خدمة › التشطيب: تظهر أنواعه العشرة.",
        ],
      },
      updatedIn: "feat/split-specialties",
    },
    {
      id: "mobile-more-stack-back",
      title: {
        en: "Back from إضافة خدمة never lands on an older form",
        ar: "الرجوع من إضافة خدمة لا يفتح نموذجاً قديماً",
      },
      priority: "P1",
      story: {
        en: "On a company or office account, the forms opened from the + sheet and المزيد (إضافة خدمة, إضافة مشروع, إصدار فاتورة…) live in a stack nested in the tabs ((more)/_layout.tsx). A stack can't pop its last screen, so a form left with back stayed underneath: opening إضافة خدمة after an earlier إضافة مشروع stacked on top of it, and back opened the project form. The stack now keeps only the screen just opened whenever it is entered, and forgets its screens whenever it is left (useResetStackOnBlur; the leaving guard alone wasn't enough on device, e.g. saving تعديل الملف still returned to إضافة مشروع), so each visit starts from the screen asked for. Moving between screens inside it (e.g. الباقات › سجل الاشتراك) keeps its back as before.",
        ar: "في حساب الشركة أو المكتب تعيش النماذج التي تُفتح من نافذة + ومن المزيد (إضافة خدمة، إضافة مشروع، إصدار فاتورة…) في مكدس داخل التبويبات ((more)/_layout.tsx). ولا يستطيع المكدس إزالة آخر شاشة فيه، فيبقى النموذج الذي خرج منه المستخدم بالرجوع تحت غيره: فتح إضافة خدمة بعد إضافة مشروع سابق يضعها فوقه، والرجوع يفتح نموذج المشروع. الآن يُبقي المكدس الشاشة المفتوحة للتو فقط كلما دخله المستخدم، وينسى شاشاته كلما غادره (useResetStackOnBlur؛ لم يكن حارس المغادرة وحده كافياً على الجهاز، فمثلاً كان حفظ تعديل الملف يعيد إلى إضافة مشروع)، فتبدأ كل زيارة من الشاشة المطلوبة. والتنقل بين شاشاته (مثل الباقات › سجل الاشتراك) يبقى رجوعه كما كان.",
      },
      acceptanceCriteria: {
        en: [
          "Open إضافة مشروع, go back, then open إضافة خدمة and go back: you return to where you opened it, not to إضافة مشروع.",
          "The same for an office account.",
        ],
        ar: [
          "افتح إضافة مشروع وارجع، ثم افتح إضافة خدمة وارجع: تعود إلى حيث فتحتها لا إلى إضافة مشروع.",
          "وكذلك في حساب المكتب.",
        ],
      },
      testScenarios: {
        en: [
          "As a company: + › إضافة مشروع › back; + › إضافة خدمة › back: the home shows.",
          "As a company: + › إضافة مشروع › back; المزيد › تعديل › حفظ التغييرات: المزيد shows, not إضافة مشروع.",
        ],
        ar: [
          "كشركة: + › إضافة مشروع › رجوع؛ ثم + › إضافة خدمة › رجوع: تظهر الرئيسية.",
          "كشركة: + › إضافة مشروع › رجوع؛ ثم المزيد › تعديل › حفظ التغييرات: تظهر المزيد لا إضافة مشروع.",
        ],
      },
      updatedIn: "fix/more-stack-back-again",
    },
    {
      id: "mobile-quote-gov-area",
      title: {
        en: "Quote requests: المحافظة and المنطقة instead of a map address",
        ar: "طلبات عرض السعر: المحافظة والمنطقة بدل العنوان على الخريطة",
      },
      priority: "P1",
      story: {
        en: "Both quote forms, the public «تقديم طلب سعر» screen and the «طلب عرض سعر» sheet on a company's page, asked for العنوان as a pin on the map. They now ask for المحافظة and then المنطقة from the app's location list (shared/components/forms/GovAreaFields): the area list follows the governorate, is off («اختر المحافظة أولاً») until one is picked, and clears when the governorate changes. Both are required. The request is sent with location = «المحافظة - المنطقة» and no coordinates or address details; the API already accepted that (location is a string, coordinates optional), so no server change.",
        ar: "كان نموذجا عرض السعر، شاشة «تقديم طلب سعر» العامة ونافذة «طلب عرض سعر» في صفحة الشركة، يطلبان العنوان كدبوس على الخريطة. الآن يطلبان المحافظة ثم المنطقة من قائمة المواقع في التطبيق (shared/components/forms/GovAreaFields): قائمة المناطق تتبع المحافظة، وتبقى معطلة («اختر المحافظة أولاً») حتى تُختار محافظة، وتُمسح عند تغييرها. والاثنتان مطلوبتان. ويُرسل الطلب مع location = «المحافظة - المنطقة» دون إحداثيات أو تفاصيل عنوان؛ والواجهة الخلفية تقبل ذلك أصلاً (location نص والإحداثيات اختيارية)، فلا تغيير في الخادم.",
      },
      acceptanceCriteria: {
        en: [
          "Neither quote form shows العنوان or opens a map.",
          "المحافظة and المنطقة are both marked required; المنطقة is off until a governorate is picked.",
          "Changing المحافظة clears المنطقة.",
          "Sending without both shows «يرجى اختيار المحافظة والمنطقة».",
          "The company sees the request's location as «المحافظة - المنطقة».",
        ],
        ar: [
          "لا يعرض أي من نموذجي عرض السعر العنوان ولا يفتح خريطة.",
          "المحافظة والمنطقة مطلوبتان؛ والمنطقة معطلة حتى تُختار محافظة.",
          "تغيير المحافظة يمسح المنطقة.",
          "الإرسال دونهما يعرض «يرجى اختيار المحافظة والمنطقة».",
          "ترى الشركة موقع الطلب «المحافظة - المنطقة».",
        ],
      },
      testScenarios: {
        en: [
          "Open + › طلب عرض سعر: pick حولي then السالمية and send; the company sees «حولي - السالمية».",
          "On a company's page, طلب عرض سعر: the same two fields, no map.",
        ],
        ar: [
          "افتح + › طلب عرض سعر: اختر حولي ثم السالمية وأرسل؛ ترى الشركة «حولي - السالمية».",
          "في صفحة شركة، طلب عرض سعر: الحقلان نفسهما دون خريطة.",
        ],
      },
      updatedIn: "feat/quote-gov-area",
    },
    {
      id: "mobile-working-hours",
      title: {
        en: "مواعيد العمل set day by day, like WhatsApp Business",
        ar: "مواعيد العمل لكل يوم، مثل واتساب للأعمال",
      },
      priority: "P1",
      story: {
        en: "Companies and offices typed مواعيد العمل as free text on edit profile, and that text was saved into the services column (which also holds the services list that search and cards read), overwriting it; the public profiles meanwhile showed a made-up «الأحد - الخميس 9-8». Edit profile now opens a day-by-day editor (shared/components/profile/WorkingHoursEditor): each day of the week open or closed, an open day with one to three time ranges set with the system time picker (15-minute steps), «إضافة فترة» and a remove button per extra range. It refuses ranges that end before they start or overlap. The hours are saved as workingHours (the new JSON column) and the profiles show them with neighbouring days of the same hours on one line («الأحد - الخميس: 9:00 ص - 5:00 م», «الجمعة - السبت: مغلق»); with none saved the section is hidden. Office edit profile also stops sending its licence fields to /users/profile (which rejects them): account fields go there, office fields to the identity.",
        ar: "كانت الشركات والمكاتب تكتب مواعيد العمل كنص حر في تعديل الملف، ويُحفظ هذا النص في عمود services (الذي يحمل أيضاً قائمة الخدمات التي يقرؤها البحث والبطاقات) فيكتب فوقها؛ وفي الوقت نفسه كانت الصفحات العامة تعرض «الأحد - الخميس 9-8» مختلقة. الآن يفتح تعديل الملف محرراً يوماً بيوم (shared/components/profile/WorkingHoursEditor): كل يوم من أيام الأسبوع مفتوح أو مغلق، واليوم المفتوح بفترة إلى ثلاث فترات تُحدد بمنتقي الوقت في النظام (كل 15 دقيقة)، مع «إضافة فترة» وزر حذف لكل فترة إضافية. ويرفض الفترات التي تنتهي قبل أن تبدأ أو المتداخلة. تُحفظ المواعيد في workingHours (عمود JSON جديد) وتعرضها الصفحات مع جمع الأيام المتتالية ذات المواعيد نفسها في سطر واحد («الأحد - الخميس: 9:00 ص - 5:00 م»، «الجمعة - السبت: مغلق»)؛ وإذا لم تُحفظ مواعيد يُخفى القسم. كما توقف تعديل ملف المكتب عن إرسال حقول الرخصة إلى /users/profile (الذي يرفضها): حقول الحساب تذهب إليه وحقول المكتب إلى الهوية.",
      },
      acceptanceCriteria: {
        en: [
          "Edit profile › مواعيد العمل opens the week; each day has an open/closed switch.",
          "An open day has at least one range and can have up to three (إضافة فترة); extra ranges can be removed.",
          "Times are picked with the system time picker; a range ending before it starts, or overlapping another, can't be saved.",
          "After saving, the company/office page shows the hours with identical neighbouring days grouped.",
          "With no hours saved, the page shows no مواعيد العمل section.",
          "Saving hours no longer changes the company's services.",
        ],
        ar: [
          "تعديل الملف › مواعيد العمل يفتح الأسبوع؛ ولكل يوم مفتاح مفتوح/مغلق.",
          "لليوم المفتوح فترة واحدة على الأقل وحتى ثلاث (إضافة فترة)، ويمكن حذف الفترات الإضافية.",
          "يُختار الوقت بمنتقي الوقت في النظام؛ ولا تُحفظ فترة تنتهي قبل أن تبدأ أو تتداخل مع أخرى.",
          "بعد الحفظ تعرض صفحة الشركة/المكتب المواعيد مع جمع الأيام المتتالية المتطابقة.",
          "دون مواعيد محفوظة لا يظهر قسم مواعيد العمل في الصفحة.",
          "حفظ المواعيد لم يعد يغيّر خدمات الشركة.",
        ],
      },
      testScenarios: {
        en: [
          "As a company: edit profile › مواعيد العمل › open الجمعة, add a second range 4:00 م - 9:00 م, save, then save the profile. Open the company page: «الجمعة: 9:00 ص - 5:00 م، 4:00 م - 9:00 م».",
          "As an office: set hours and save without changing the logo: the save succeeds and the office page shows them.",
        ],
        ar: [
          "كشركة: تعديل الملف › مواعيد العمل › افتح الجمعة وأضف فترة ثانية 4:00 م - 9:00 م واحفظ ثم احفظ الملف. افتح صفحة الشركة: «الجمعة: 9:00 ص - 5:00 م، 4:00 م - 9:00 م».",
          "كمكتب: حدد المواعيد واحفظ دون تغيير الشعار: ينجح الحفظ وتعرضها صفحة المكتب.",
        ],
      },
      updatedIn: "feat/working-hours",
    },
    {
      id: "mobile-identity-switch",
      title: {
        en: "Switching persona is per device, with no data bleed",
        ar: "تبديل الهوية خاص بكل جهاز، دون تسرب للبيانات",
      },
      priority: "P0",
      endUserStory: {
        en: "As someone with both an individual and a company persona, I want each phone to stay on the persona I chose there, so that switching on my tablet doesn't change what my phone shows.",
        ar: "بصفتي أملك هوية فرد وهوية شركة، أريد أن يبقى كل جهاز على الهوية التي اخترتها عليه، حتى لا يغيّر التبديل على الجهاز اللوحي ما يعرضه هاتفي.",
      },
      story: {
        en: "Verify POST /auth/identity/switch changes the persona only on the current device (stored on that device's session), and that logging in again on the same device resumes that device's persona. A brand-new device opens with the account's last used persona. Every request follows the persona in the device's token, so listings, chats, favorites, wallet and invoices never mix between personas.",
        ar: "تحقق من أن POST /auth/identity/switch يغيّر الهوية على الجهاز الحالي فقط (تُحفظ في جلسة ذلك الجهاز)، وأن تسجيل الدخول مجدداً على نفس الجهاز يعيد هوية ذلك الجهاز. الجهاز الجديد يفتح بآخر هوية استُخدمت في الحساب. كل طلب يتبع الهوية الموجودة في رمز الجهاز، فلا تختلط الإعلانات والمحادثات والمفضلة والمحفظة والفواتير بين الهويات.",
      },
      acceptanceCriteria: {
        en: [
          "Switching on device A does not change the persona device B is using.",
          "Logging out and back in on device A reopens the persona device A last used.",
          "A device that has never signed in opens with the account's last used persona.",
          "After switching, the chat socket reconnects and the inbox shows only the new persona's conversations.",
          "Home, My Activity, Favorites, wallet and invoices all reflect only the active persona.",
          "In the اختر الهوية sheet the active persona is listed first; the others keep their order below it.",
          "Tapping another persona closes the sheet and opens its home at once (its loading skeleton), without waiting on a spinner; its data then loads with the new persona's token, never the old one's.",
          "If the switch fails (no connection), the app returns to the previous persona's home with «تعذر تبديل الهوية».",
          "Opening a home right after a switch, sign-in or launch makes no second round of requests (company: dashboard, requests, services and the profile load once); coming back to the home refreshes them.",
        ],
        ar: [
          "التبديل على الجهاز A لا يغيّر الهوية التي يستخدمها الجهاز B.",
          "تسجيل الخروج ثم الدخول على الجهاز A يعيد آخر هوية استخدمها الجهاز A.",
          "الجهاز الذي لم يسجّل الدخول من قبل يفتح بآخر هوية مستخدمة في الحساب.",
          "بعد التبديل يُعاد اتصال مقبس المحادثة ويعرض صندوق الوارد محادثات الهوية الجديدة فقط.",
          "الرئيسية ونشاطي والمفضلة والمحفظة والفواتير تعكس الهوية النشطة فقط.",
          "في نافذة اختر الهوية تظهر الهوية النشطة أولاً، وتبقى بقية الهويات بترتيبها تحتها.",
          "الضغط على هوية أخرى يغلق النافذة ويفتح رئيسيتها فوراً (هيكل التحميل) دون انتظار مؤشر؛ ثم تُحمّل بياناتها برمز الهوية الجديدة، لا القديمة أبداً.",
          "إذا فشل التبديل (لا اتصال) يعود التطبيق إلى رئيسية الهوية السابقة مع «تعذر تبديل الهوية».",
          "فتح الرئيسية بعد التبديل أو الدخول أو التشغيل لا يرسل جولة طلبات ثانية (الشركة: لوحة المعلومات والطلبات والخدمات والملف تُحمّل مرة واحدة)؛ والعودة إلى الرئيسية تحدّثها.",
        ],
      },
      testScenarios: {
        en: [
          "Two phones on one account: switch phone A to Company; phone B stays Individual after a pull-to-refresh.",
          "On phone A: switch to Company, log out, log in — lands on Company.",
          "Install on a third device and log in — opens with the persona most recently used.",
          "Favorite a property as Individual, switch to Company — the Favorites list doesn't show it.",
          "With three personas, switch to the last one and reopen اختر الهوية — it is at the top.",
          "Switch Individual → Company: the sheet closes at once and the company home appears, then fills in with the company's own data.",
          "Turn on airplane mode, then switch: you're back on the previous home with «تعذر تبديل الهوية».",
        ],
        ar: [
          "هاتفان على نفس الحساب: بدّل الهاتف A إلى الشركة؛ يبقى الهاتف B على الفرد بعد السحب للتحديث.",
          "على الهاتف A: بدّل إلى الشركة، سجّل الخروج ثم الدخول — يفتح على الشركة.",
          "ثبّت على جهاز ثالث وسجّل الدخول — يفتح بآخر هوية استُخدمت.",
          "فضّل عقاراً كفرد ثم بدّل إلى الشركة — لا يظهر في قائمة المفضلة.",
          "مع ثلاث هويات، بدّل إلى آخرها وأعد فتح اختر الهوية — تظهر في الأعلى.",
          "بدّل من فرد إلى شركة: تُغلق النافذة فوراً وتظهر رئيسية الشركة ثم تمتلئ ببيانات الشركة نفسها.",
          "فعّل وضع الطيران ثم بدّل: تعود إلى الرئيسية السابقة مع «تعذر تبديل الهوية».",
        ],
      },
      updatedIn:
        "feat/docs-platform, fix/property-host-avatar, perf/instant-profile-switch",
    },
    {
      id: "mobile-payments",
      title: {
        en: "Tap payments: plan packages and featuring an ad complete and reconcile",
        ar: "مدفوعات Tap: باقات الإعلانات وتمييز الإعلان تكتمل وتُسوّى بشكل صحيح",
      },
      priority: "P0",
      story: {
        en: "Verify both Tap flows: buying a plan package (POST /payments/charge with planSlug + adsCount) and featuring an ad (GET /payments/feature-packages → POST /payments/feature-charge). After Tap redirects back (/payments/redirect → buyootna://payment-callback) the app polls GET /payments/status/:invoiceId. The server only fulfils after re-fetching the charge from Tap, so a forged webhook can't mark an invoice paid. Credits go to the persona that paid.",
        ar: "تحقق من مساري Tap: شراء باقة إعلانات (POST /payments/charge مع planSlug و adsCount) وتمييز إعلان (GET /payments/feature-packages ثم POST /payments/feature-charge). بعد عودة Tap (/payments/redirect ← buyootna://payment-callback) يستعلم التطبيق GET /payments/status/:invoiceId. لا يُنفَّذ الطلب إلا بعد إعادة جلب العملية من Tap، فلا يمكن لإشعار مزوّر تعليم الفاتورة كمدفوعة. يُضاف الرصيد للهوية التي دفعت.",
      },
      acceptanceCriteria: {
        en: [
          "A successful payment marks the invoice PAID and adds the package's ads to the paying persona's wallet exactly once.",
          "A cancelled or failed payment leaves the invoice unpaid and shows the failure screen.",
          "Featuring an ad sets it featured until now + package days; buying again while featured extends from the current end date.",
          "A free (0 KWD) package is granted without opening Tap.",
        ],
        ar: [
          "الدفع الناجح يعلّم الفاتورة كمدفوعة ويضيف إعلانات الباقة لمحفظة الهوية الدافعة مرة واحدة فقط.",
          "الدفع الملغى أو الفاشل يترك الفاتورة غير مدفوعة ويعرض شاشة الفشل.",
          "تمييز الإعلان يجعله مميزاً حتى الآن + أيام الباقة؛ والشراء مجدداً أثناء التمييز يمدد من تاريخ الانتهاء الحالي.",
          "الباقة المجانية (0 د.ك) تُمنح دون فتح Tap.",
        ],
      },
      testScenarios: {
        en: [
          "Sandbox: buy the Silver 5-ads package — wallet shows +5 under Silver for the buying persona.",
          "Cancel on the Tap page — failure screen, invoice still PENDING.",
          "Feature an ad for the shortest package, then again — featured-until moves forward, not reset.",
          "Replay a webhook body for an unpaid invoice with status CAPTURED — the invoice stays unpaid.",
        ],
        ar: [
          "في وضع الاختبار: اشترِ باقة الفضية 5 إعلانات — تظهر +5 تحت الفضية في محفظة الهوية المشترية.",
          "ألغِ في صفحة Tap — تظهر شاشة الفشل وتبقى الفاتورة PENDING.",
          "ميّز إعلاناً بأقصر باقة ثم مرة أخرى — يتقدم تاريخ انتهاء التمييز ولا يُعاد ضبطه.",
          "أعد إرسال محتوى إشعار لفاتورة غير مدفوعة بحالة CAPTURED — تبقى الفاتورة غير مدفوعة.",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "mobile-ipad-layout",
      title: {
        en: "Responsive layout holds up on iPad breakpoints",
        ar: "التخطيط المتجاوب يعمل بشكل صحيح على أحجام شاشات iPad",
      },
      priority: "P2",
      story: {
        en: "Verify the ContentContainer responsive breakpoints (md:/lg: Tailwind classes per docs/plans/07-ipad-layout.md) render correctly on iPad form factors, so that the App Store review team (and real iPad users) don't see a stretched/broken phone layout.",
        ar: "تحقق من أن نقاط الكسر المتجاوبة في ContentContainer (فئات Tailwind من نوع md:/lg: حسب docs/plans/07-ipad-layout.md) تُعرض بشكل صحيح على أحجام أجهزة iPad، حتى لا يرى فريق مراجعة App Store (والمستخدمون الفعليون لأجهزة iPad) تخطيطاً ممدوداً أو معطوباً مصمماً أصلاً للهاتف.",
      },
      acceptanceCriteria: {
        en: [
          "Key screens (Home, Search, Property Detail, Chat) use constrained/centered content width on iPad rather than full-bleed phone layout.",
          "Rotating an iPad between portrait and landscape doesn't break layout or clip content.",
          "Modals and bottom sheets (auth sheet, filter sheet, action sheet) remain usable and centered on iPad, not pinned oddly to a phone-sized area.",
        ],
        ar: [
          "الشاشات الأساسية (الرئيسية، البحث، تفاصيل العقار، المحادثة) تستخدم عرض محتوى محدوداً/مُمركزاً على iPad بدلاً من تخطيط هاتف ممتد لكامل الشاشة.",
          "تدوير iPad بين الوضع الرأسي والأفقي لا يكسر التخطيط أو يقصّ المحتوى.",
          "النوافذ المنبثقة والشاشات السفلية (شاشة المصادقة، شاشة الفلاتر، شاشة الإجراءات) تبقى قابلة للاستخدام ومُمركزة على iPad، لا محصورة بشكل غريب في منطقة بحجم هاتف.",
        ],
      },
      testScenarios: {
        en: [
          "Run through Home → Search → Property Detail → Chat on an iPad simulator (or device) in both orientations.",
          "Open the Authentication Bottom Sheet and GlobalFilterSheet on iPad and confirm they aren't stretched edge-to-edge in a way that looks broken.",
          "Compare against the demo account (see mobile-demo-account) screens specifically, since those are what App Store reviewers will see.",
        ],
        ar: [
          "تنقّل عبر الرئيسية ← البحث ← تفاصيل العقار ← المحادثة على محاكي (أو جهاز) iPad في كلا الوضعين.",
          "افتح شاشة المصادقة السفلية وGlobalFilterSheet على iPad وتأكد أنهما لا تمتدان من حافة إلى حافة بشكل يبدو معطوباً.",
          "قارن تحديداً بشاشات الحساب التجريبي (راجع mobile-demo-account)، لأنها ما سيراه مراجعو App Store فعلياً.",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "mobile-demo-account",
      title: {
        en: "App Store demo account works and matches the credentials given to Apple",
        ar: "حساب العرض لمتجر التطبيقات يعمل ويطابق البيانات المقدمة لـ Apple",
      },
      priority: "P0",
      story: {
        en: "Verify the reviewer account App Review signs in with has real-looking data (ads, a draft, favorites, chats, a plan). Note a mismatch to resolve first: the seed (apps/api/prisma/seeds/seed.ts) creates reviewer@buyootna.com (plus office.reviewer@buyootna.com), while docs/plans/08-demo-account.md lists demo@buyootna.cloud — confirm which account is entered in App Store Connect and that it exists on production.",
        ar: "تحقق من أن حساب المراجع الذي يدخل به فريق مراجعة Apple يحتوي بيانات واقعية (إعلانات، مسودة، مفضلة، محادثات، باقة). لاحظ تعارضاً يجب حله أولاً: البذرة (apps/api/prisma/seeds/seed.ts) تنشئ reviewer@buyootna.com (إضافة إلى office.reviewer@buyootna.com)، بينما يذكر docs/plans/08-demo-account.md الحساب demo@buyootna.cloud — تأكد أي حساب مُدخل في App Store Connect وأنه موجود في الإنتاج.",
      },
      acceptanceCriteria: {
        en: [
          "The account listed in App Store Connect signs in on a production build without an OTP step.",
          "Home, My Activity, Favorites, Chats and the wallet all show seeded content, not empty states.",
          "The seeded draft opens in the edit form, and the seeded chat has readable messages.",
        ],
        ar: [
          "الحساب المذكور في App Store Connect يسجّل الدخول في نسخة الإنتاج دون خطوة رمز تحقق.",
          "الرئيسية ونشاطي والمفضلة والمحادثات والمحفظة تعرض محتوى مبذوراً وليس حالات فارغة.",
          "المسودة المبذورة تفتح في نموذج التعديل، والمحادثة المبذورة تحتوي رسائل مقروءة.",
        ],
      },
      testScenarios: {
        en: [
          "Sign in on a TestFlight build with the App Store Connect reviewer credentials and walk each tab.",
        ],
        ar: [
          "سجّل الدخول في نسخة TestFlight ببيانات المراجع في App Store Connect وتنقّل في كل تبويب.",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "mobile-persona-ownership",
      title: {
        en: "Credits, the free ad, invoices, favorites and chats belong to one persona",
        ar: "الرصيد والإعلان المجاني والفواتير والمفضلة والمحادثات تخص هوية واحدة",
      },
      priority: "P0",
      endUserStory: {
        en: "As a company owner who also posts as an individual, I want my company's purchased credits kept separate from my personal ads, so that each side of my account is billed and tracked on its own.",
        ar: "بصفتي صاحب شركة أنشر أيضاً كفرد، أريد أن تبقى أرصدة شركتي منفصلة عن إعلاناتي الشخصية، حتى تُحاسب وتُتابع كل جهة على حدة.",
      },
      story: {
        en: "Verify per-persona ownership end to end: GET /plans/wallet and /plans/wallet/publish-options list only the active persona's credits and its own free ad; a purchase credits the persona that bought it; GET /invoices lists that persona's invoices; favorites and chat inboxes are per persona. Each persona has its own welcome free ad (existing accounts: the first persona kept what the account had left).",
        ar: "تحقق من ملكية الهوية من البداية للنهاية: GET /plans/wallet و /plans/wallet/publish-options يعرضان رصيد الهوية النشطة وإعلانها المجاني فقط؛ الشراء يُضاف للهوية التي اشترت؛ GET /invoices يعرض فواتير تلك الهوية؛ المفضلة وصناديق المحادثات لكل هوية على حدة. لكل هوية إعلان ترحيبي مجاني خاص بها (في الحسابات القديمة احتفظت الهوية الأولى بما تبقى للحساب).",
      },
      acceptanceCriteria: {
        en: [
          "A persona can't publish with another persona's credit: choosing it returns 'الباقة المحددة غير صالحة أو غير متبقي فيها إعلانات.'",
          "Publishing without choosing a credit uses the persona's own free ad first; the other persona's free ad is untouched.",
          "The free-ad count shown in My Activity and on Property Detail is the active persona's.",
          "Invoices, favorites and chats listed after switching belong only to the new persona.",
        ],
        ar: [
          "لا يمكن للهوية النشر برصيد هوية أخرى: اختياره يعيد 'الباقة المحددة غير صالحة أو غير متبقي فيها إعلانات.'",
          "النشر دون اختيار رصيد يستخدم الإعلان المجاني للهوية أولاً؛ ولا يتأثر الإعلان المجاني للهوية الأخرى.",
          "عدد الإعلانات المجانية المعروض في نشاطي وتفاصيل العقار هو عدد الهوية النشطة.",
          "الفواتير والمفضلة والمحادثات بعد التبديل تخص الهوية الجديدة فقط.",
        ],
      },
      testScenarios: {
        en: [
          "Buy a package as Company; switch to Individual — the wallet doesn't show it.",
          "As Individual, publish with no credit chosen — Individual's free ad goes 1 → 0; Company's stays 1.",
          "Check GET /users/me user.freeAdsRemaining as each persona — values differ accordingly.",
        ],
        ar: [
          "اشترِ باقة كشركة ثم بدّل إلى الفرد — لا تظهر في المحفظة.",
          "كفرد، انشر دون اختيار رصيد — ينخفض الإعلان المجاني للفرد من 1 إلى 0 ويبقى للشركة 1.",
          "افحص user.freeAdsRemaining في GET /users/me لكل هوية — القيم تختلف تبعاً لذلك.",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "mobile-map-location-filter",
      title: {
        en: "Map: choose several governorates and areas",
        ar: "الخريطة: اختيار عدة محافظات ومناطق",
      },
      priority: "P1",
      story: {
        en: "Since the map redesign (mobile-map-figma-redesign) the app picks one governorate and one area, from the «المحافظة» / «المنطقة» menus over the map, as in the design; the API still takes several. GET /map/discover receives governorateIds/areaIds (or the single governorateId/areaId); chosen areas narrow the pins further than their governorates; company pins match companies based in or serving any chosen place.",
        ar: "منذ إعادة تصميم الخريطة (mobile-map-figma-redesign) يختار التطبيق محافظة واحدة ومنطقة واحدة من قائمتي «المحافظة» / «المنطقة» فوق الخريطة كما في التصميم؛ وما زال الـ API يقبل عدة اختيارات. يستقبل GET /map/discover المعاملين governorateIds/areaIds (أو governorateId/areaId المفردين)؛ والمناطق المختارة تضيّق الدبابيس أكثر من محافظاتها؛ ودبابيس الشركات تطابق الشركات الموجودة أو التي تخدم أي مكان مختار.",
      },
      acceptanceCriteria: {
        en: [
          "A governorate shows its pins; an area inside it shows only that area's pins.",
          "Choosing another governorate clears the area.",
          "Older app builds sending one governorateId/areaId still get filtered pins.",
        ],
        ar: [
          "اختيار محافظة يعرض دبابيسها؛ واختيار منطقة داخلها يعرض دبابيس تلك المنطقة فقط.",
          "اختيار محافظة أخرى يمسح المنطقة.",
          "نسخ التطبيق القديمة التي ترسل governorateId/areaId واحداً ما زالت تحصل على دبابيس مصفّاة.",
        ],
      },
      testScenarios: {
        en: [
          "Pick الفروانية, then one of its areas — pin counts drop accordingly.",
          "«الكل» in both menus — all pins return.",
        ],
        ar: [
          "اختر الفروانية ثم إحدى مناطقها — ينخفض عدد الدبابيس تبعاً لذلك.",
          "«الكل» في القائمتين — تعود كل الدبابيس.",
        ],
      },
      updatedIn:
        "fix/map-multi-location, fix/android-label-wrap, fix/review-findings",
    },
    {
      id: "mobile-android-input-labels",
      title: {
        en: "Input labels stay on one line on Android",
        ar: "عناوين الحقول تبقى على سطر واحد في Android",
      },
      priority: "P2",
      story: {
        en: "Regression check: required input labels (FormInput, the invoice FieldLabel) render the text and its red * as one Text with no letter-spacing — as separate Texts with negative letter-spacing, Android wrapped Arabic labels onto two lines ('كلمة المرور / الحالية'). The change-password title shows in full.",
        ar: "فحص تراجع: عناوين الحقول الإلزامية (FormInput و FieldLabel في الفواتير) تعرض النص والنجمة الحمراء في Text واحد دون تباعد أحرف — عندما كانا منفصلين مع تباعد سالب كان Android يقسم العناوين العربية على سطرين ('كلمة المرور / الحالية'). ويظهر عنوان تغيير كلمة المرور كاملاً.",
      },
      acceptanceCriteria: {
        en: [
          "On an Android phone, every required label in change password, login, signup and edit profile is on one line with its *.",
          "The change-password header reads 'تغيير كلمة المرور' in full.",
        ],
        ar: [
          "على هاتف Android كل عنوان إلزامي في تغيير كلمة المرور والدخول والتسجيل وتعديل الملف على سطر واحد مع النجمة.",
          "عنوان تغيير كلمة المرور يظهر 'تغيير كلمة المرور' كاملاً.",
        ],
      },
      testScenarios: {
        en: [
          "Android: open More → change password, then signup — check each label.",
        ],
        ar: [
          "Android: افتح المزيد ← تغيير كلمة المرور ثم التسجيل — افحص كل عنوان.",
        ],
      },
      updatedIn:
        "fix/map-multi-location, fix/android-label-wrap, fix/review-findings",
    },
    {
      id: "mobile-add-identity",
      title: {
        en: "Add identity offers only the persona types the account doesn't have yet",
        ar: "إضافة هوية تعرض فقط أنواع الهويات غير الموجودة في الحساب",
      },
      priority: "P1",
      story: {
        en: "Verify More → switch identity → 'إضافة هوية جديدة' lists individual, company and office (company and office are live in every build — see mobile-company-office-gate), marks each type the account already has as 'موجود' and doesn't open it, and opens the onboarding screen for the others. One of each type per account, as the API enforces (see api-persona-rules).",
        ar: "تحقق من أن المزيد ← تبديل الهوية ← 'إضافة هوية جديدة' تعرض الفرد والشركة والمكتب (الشركة والمكتب مفعّلان في كل النسخ — راجع mobile-company-office-gate)، وتعلّم كل نوع موجود في الحساب بـ'موجود' ولا تفتحه، وتفتح شاشة الإضافة للبقية. هوية واحدة من كل نوع لكل حساب كما تفرض الواجهة البرمجية (راجع api-persona-rules).",
      },
      acceptanceCriteria: {
        en: [
          "With only an individual persona: individual shows 'موجود'; company and office open their forms.",
          "After adding a company, reopening the screen shows company as 'موجود' too.",
          "A store build lists all three types.",
        ],
        ar: [
          "مع هوية فرد فقط: الفرد يعرض 'موجود'؛ والشركة والمكتب يفتحان نموذجيهما.",
          "بعد إضافة شركة، إعادة فتح الشاشة تعرض الشركة 'موجود' أيضاً.",
          "نسخة المتجر تعرض الأنواع الثلاثة.",
        ],
      },
      testScenarios: {
        en: [
          "With the flag on, add a company, go back to 'إضافة هوية جديدة' — company is 'موجود', office still available.",
        ],
        ar: [
          "مع تفعيل المفتاح أضف شركة ثم ارجع إلى 'إضافة هوية جديدة' — الشركة 'موجود' والمكتب ما زال متاحاً.",
        ],
      },
      updatedIn: "fix/add-identity-business",
    },
    {
      id: "mobile-location-picker",
      title: {
        en: "Location picker: tap to place, address details, recent and saved places, Kuwait area search",
        ar: "منتقي الموقع: الضغط للتحديد وتفاصيل العنوان والأماكن الأخيرة والمحفوظة والبحث بمناطق الكويت",
      },
      priority: "P1",
      endUserStory: {
        en: "As someone adding an ad or asking for a quote, I want to place my location precisely and quickly, with the block, street and house, so that the other side finds the place.",
        ar: "بصفتي أضيف إعلاناً أو أطلب عرض سعر، أريد تحديد موقعي بدقة وسرعة مع القطعة والشارع والمنزل، حتى يجد الطرف الآخر المكان.",
      },
      story: {
        en: "Verify the map picker (add listing, quote request screen and popup, company sign-up): the search bar and buttons sit below the notch; tapping anywhere on the map moves the pin there; '+ إضافة تفاصيل العنوان' opens العنوان (editable), القطعة, الشارع, الجادة, المنزل / المبنى and علامة مميزة — the map pre-fills what it knows (block, street, house) and never overwrites a field the user typed; the summary ('قطعة 6، شارع …، منزل 12') shows under the address. With the search box focused and empty, المحفوظة (المنزل / العمل / named places, from the account) and الأخيرة (the last 5 confirmed, on the device) appear; tapping one jumps there with its details; long-press deletes a saved one. Typing an area matches our list of Kuwait areas (spelling variants such as ة/ه and أ/ا included) in an 'المناطق' group above the map results; 'السالمية قطعة 5' centres on Salmiya and fills القطعة = 5. 'حفظ الموقع' saves the spot as المنزل, العمل or a custom name (signed-in users). The details are saved on ads and quote requests and shown on the ad and on the company's request view.",
        ar: "تحقق من منتقي الموقع (إضافة إعلان، شاشة ونافذة طلب السعر، تسجيل الشركة): شريط البحث والأزرار تحت النوتش؛ الضغط في أي مكان على الخريطة ينقل الدبوس إليه؛ '+ إضافة تفاصيل العنوان' تفتح العنوان (قابل للتعديل) والقطعة والشارع والجادة والمنزل / المبنى وعلامة مميزة — تملأ الخريطة ما تعرفه (القطعة والشارع والمنزل) ولا تستبدل أبداً حقلاً كتبه المستخدم؛ ويظهر الملخص ('قطعة 6، شارع …، منزل 12') تحت العنوان. عند التركيز على البحث وهو فارغ تظهر المحفوظة (المنزل / العمل / أماكن مسماة، من الحساب) والأخيرة (آخر 5 مؤكدة، على الجهاز)؛ الضغط على أحدها ينتقل إليه مع تفاصيله؛ والضغط المطوّل يحذف المحفوظ. كتابة منطقة تطابق قائمتنا لمناطق الكويت (مع اختلافات الكتابة مثل ة/ه وأ/ا) في مجموعة 'المناطق' فوق نتائج الخريطة؛ و'السالمية قطعة 5' تتمركز على السالمية وتملأ القطعة = 5. 'حفظ الموقع' يحفظ المكان كالمنزل أو العمل أو باسم مخصص (للمسجلين). تُحفظ التفاصيل في الإعلانات وطلبات السعر وتظهر في الإعلان وفي عرض الطلب لدى الشركة.",
      },
      acceptanceCriteria: {
        en: [
          "Nothing overlaps the notch or the home indicator on any iPhone.",
          "A tap moves the pin; dragging still works.",
          "Typed details survive moving the map; the map only fills empty fields.",
          "The ad details show the address line under the location; the company sees it with the request's location.",
          "Recent places persist after closing the app; saved places follow the account to another device.",
          "Area search finds 'الاحمدي' for 'الأحمدي' and fills the block from 'قطعة N'.",
          "Guests see recent places but no 'حفظ الموقع'.",
        ],
        ar: [
          "لا يتداخل شيء مع النوتش أو مؤشر الشاشة الرئيسية على أي آيفون.",
          "الضغط ينقل الدبوس؛ والسحب ما زال يعمل.",
          "التفاصيل المكتوبة تبقى عند تحريك الخريطة؛ والخريطة تملأ الحقول الفارغة فقط.",
          "تفاصيل الإعلان تعرض سطر العنوان تحت الموقع؛ والشركة تراه مع موقع الطلب.",
          "الأماكن الأخيرة تبقى بعد إغلاق التطبيق؛ والمحفوظة تنتقل مع الحساب لجهاز آخر.",
          "البحث بالمناطق يجد 'الاحمدي' عند كتابة 'الأحمدي' ويملأ القطعة من 'قطعة N'.",
          "الزوار يرون الأماكن الأخيرة دون 'حفظ الموقع'.",
        ],
      },
      testScenarios: {
        en: [
          "Add an ad: open the map, tap a street, add الجادة and المنزل, confirm, publish; open the ad — the address line shows.",
          "Send a quote request with details; as the company open it — the details are next to the location.",
          "Save a place as المنزل, sign in on another phone, open the picker and focus search — المنزل is listed.",
          "Search 'السالميه قطعة 5' and pick the area — the map centres there and القطعة shows 5.",
        ],
        ar: [
          "أضف إعلاناً: افتح الخريطة واضغط على شارع وأضف الجادة والمنزل وأكّد وانشر؛ افتح الإعلان — يظهر سطر العنوان.",
          "أرسل طلب سعر مع التفاصيل؛ وكشركة افتحه — تظهر التفاصيل بجانب الموقع.",
          "احفظ مكاناً كالمنزل، وسجّل الدخول من هاتف آخر، وافتح المنتقي وركّز على البحث — يظهر المنزل.",
          "ابحث 'السالميه قطعة 5' واختر المنطقة — تتمركز الخريطة هناك وتظهر القطعة 5.",
        ],
      },
      updatedIn: "feat/map-picker",
    },
    {
      id: "mobile-business-accounts-open",
      title: {
        en: "Company and office accounts are open in every build: no «قريباً» screen",
        ar: "حسابات الشركات والمكاتب متاحة في كل نسخة: لا شاشة «قريباً»",
      },
      priority: "P1",
      story: {
        en: "Company and office accounts were behind build flags (EXPO_PUBLIC_ENABLE_COMPANY_ACCOUNTS / _OFFICE_ACCOUNTS); a build without them showed «قريباً — حسابات المكاتب العقارية والشركات غير متاحة حالياً» instead of the company or office app, and hid «شركة» when signing up. All three account types (individual, company, office) are open now, in every build: the flags and the coming-soon screen are removed.",
        ar: "كانت حسابات الشركات والمكاتب خلف إعدادات في النسخة؛ والنسخة بدونها تعرض «قريباً — حسابات المكاتب العقارية والشركات غير متاحة حالياً» بدل تطبيق الشركة أو المكتب، وتخفي «شركة» عند التسجيل. أصبحت الأنواع الثلاثة (فرد، شركة، مكتب) متاحة في كل نسخة، وأُزيلت الإعدادات وشاشة «قريباً».",
      },
      acceptanceCriteria: {
        en: [
          "Signing in as a company or an office opens its app, never «قريباً».",
          "Sign-up offers «شركة» next to «فرد».",
          "Add account (إضافة حساب) offers company and office accounts.",
        ],
        ar: [
          "الدخول بحساب شركة أو مكتب يفتح تطبيقه، ولا تظهر «قريباً».",
          "التسجيل يعرض «شركة» بجانب «فرد».",
          "إضافة حساب تعرض حساب شركة وحساب مكتب.",
        ],
      },
      testScenarios: {
        en: [
          "Sign in with a company account, then an office account.",
          "Start sign-up and open add account from المزيد.",
        ],
        ar: [
          "ادخل بحساب شركة، ثم بحساب مكتب.",
          "ابدأ التسجيل وافتح إضافة حساب من المزيد.",
        ],
      },
      updatedIn: "fix/open-business-accounts",
    },
    {
      id: "mobile-ad-level-required",
      title: {
        en: "Add ad: «إعلان عادي / مميز» must be picked, and a level with none left is greyed out",
        ar: "إضافة إعلان: يجب اختيار «إعلان عادي / مميز»، والنوع الذي لم يبقَ منه شيء يظهر معطلاً",
      },
      priority: "P1",
      story: {
        en: "With package ads, a new ad shows «اختر نوع اعلانك». عادي was preselected, so an ad went to preview without a choice, and a level with 0 left could still be picked (QA). Now neither starts selected: «يرجى اختيار نوع الإعلان» shows in red and «معاينة الاعلان» stays disabled until one is picked. A level with nothing left is greyed out and can't be picked; the free ad counts as a normal one. With nothing left at all no choice is asked, and publishing shows the no-balance sheet as before. An edited ad keeps its level.",
        ar: "مع إعلانات الباقات، يظهر في الإعلان الجديد «اختر نوع اعلانك». كان «عادي» محدداً مسبقاً، فيذهب الإعلان للمعاينة دون اختيار، وكان يمكن اختيار نوع رصيده 0. والآن لا يكون أي منهما محدداً: تظهر «يرجى اختيار نوع الإعلان» بالأحمر ويبقى «معاينة الاعلان» معطلاً حتى الاختيار. والنوع الذي لم يبقَ منه شيء يظهر باهتاً ولا يمكن اختياره؛ والإعلان المجاني يُحسب كإعلان عادي. وإن لم يبقَ شيء إطلاقاً لا يُطلب اختيار، ويظهر عند النشر تنبيه نفاد الرصيد كما كان. والإعلان عند تعديله يحتفظ بنوعه.",
      },
      acceptanceCriteria: {
        en: [
          "A new ad with packages: neither عادي nor مميز is selected, the red hint shows and the preview button is disabled.",
          "Picking one hides the hint; with the rest filled in, preview opens.",
          "0 featured ads: «إعلان مميز» is greyed out and tapping it does nothing.",
          "0 normal package ads but the free ad left: «إعلان عادي» can still be picked.",
          "Editing a featured ad with 0 featured left keeps it selected.",
        ],
        ar: [
          "إعلان جديد مع باقات: لا عادي ولا مميز محدد، ويظهر التنبيه الأحمر وزر المعاينة معطل.",
          "اختيار أحدهما يخفي التنبيه؛ ومع اكتمال باقي الحقول تُفتح المعاينة.",
          "رصيد المميز 0: «إعلان مميز» باهت والضغط عليه لا يفعل شيئاً.",
          "رصيد العادي في الباقات 0 مع بقاء الإعلان المجاني: يمكن اختيار «إعلان عادي».",
          "تعديل إعلان مميز ورصيد المميز 0: يبقى محدداً.",
        ],
      },
      testScenarios: {
        en: [
          "As a user with a normal package and no featured ads left, open إضافة إعلان and fill everything but the ad type.",
          "Try مميز (nothing happens), then pick عادي and preview.",
        ],
        ar: [
          "بحساب لديه باقة عادية ولا إعلانات مميزة، افتح إضافة إعلان واملأ كل شيء عدا نوع الإعلان.",
          "جرّب مميز (لا شيء يحدث)، ثم اختر عادي واعرض المعاينة.",
        ],
      },
      updatedIn: "fix/ad-type-balance",
    },
    {
      id: "mobile-card-location-seed",
      title: {
        en: "Ad cards show «المحافظة - المنطقة» in the location line, not the demo ad's title",
        ar: "سطر الموقع في بطاقات الإعلانات يعرض «المحافظة - المنطقة» لا عنوان الإعلان التجريبي",
      },
      priority: "P2",
      story: {
        en: "Demo ads made by the dev seed (the testing portal) stored the ad's title as its location, so their cards read «شقة فاخرة تشطيب سوبر ديلوكس - الغانم للمقاولات 48» where a location belongs (QA). The seed now writes «المحافظة - المنطقة» from the ad's own governorate and area, and a migration rewrites the seeded rows already in the database the same way. Only the seed's exact texts are matched; a location a user typed is left alone.",
        ar: "الإعلانات التجريبية التي ينشئها الـ seed (بوابة الاختبار) كانت تحفظ عنوان الإعلان كموقع، فتظهر في البطاقة «شقة فاخرة تشطيب سوبر ديلوكس - الغانم للمقاولات 48» مكان الموقع. أصبح الـ seed يكتب «المحافظة - المنطقة» من محافظة الإعلان ومنطقته، وتعيد migration كتابة الإعلانات التجريبية الموجودة بالطريقة نفسها. تُطابق نصوص الـ seed فقط؛ والموقع الذي كتبه المستخدم يبقى كما هو.",
      },
      acceptanceCriteria: {
        en: [
          "Home cards for demo ads show «المحافظة - المنطقة», e.g. «الفروانية - الرقعي».",
          "Ads whose users typed their location are unchanged.",
          "A fresh seed from the testing portal creates ads with «المحافظة - المنطقة».",
        ],
        ar: [
          "بطاقات الإعلانات التجريبية في الرئيسية تعرض «المحافظة - المنطقة»، مثل «الفروانية - الرقعي».",
          "الإعلانات التي كتب أصحابها موقعها لا تتغير.",
          "إعادة الـ seed من بوابة الاختبار تنشئ إعلانات بـ«المحافظة - المنطقة».",
        ],
      },
      testScenarios: {
        en: [
          "After the deploy, scroll home's بيع / إيجار lists: no location line shows an ad title or a company name.",
          "Open one of those ads: the details show the same location.",
        ],
        ar: [
          "بعد النشر، تصفح قوائم بيع / إيجار في الرئيسية: لا يظهر عنوان إعلان أو اسم شركة في سطر الموقع.",
          "افتح أحد هذه الإعلانات: تعرض التفاصيل الموقع نفسه.",
        ],
      },
      updatedIn: "fix/card-location",
    },
    {
      id: "mobile-home-map-back",
      title: {
        en: "The map from home has a back button and is a stack screen",
        ar: "للخريطة المفتوحة من الرئيسية زر رجوع وهي شاشة ضمن المكدس",
      },
      priority: "P1",
      story: {
        en: "Home's map icon opened the map as a hidden tab with no tab bar; its only way out was a «layers» icon that wasn't read as one, so users were stuck (QA). The map's top bar now has a way back: since the redesign (mobile-map-figma-redesign) it is the design's list switch («عرض القائمة», on the right), which returns to where the map was opened, or to home when it was opened by a link. The map moved from the individual tabs into the main stack (the /map path is unchanged), so it opens like other pushed screens and the iOS edge swipe can go back.",
        ar: "كانت أيقونة الخريطة في الرئيسية تفتحها كتبويب مخفي بلا شريط تبويبات، ومخرجها الوحيد أيقونة «طبقات» لا تُفهم كرجوع، فيعلق المستخدم. صار في شريط الخريطة طريق للرجوع: منذ إعادة التصميم (mobile-map-figma-redesign) هو زر عرض القائمة في التصميم («عرض القائمة»، على اليمين) يعيد إلى حيث فُتحت، أو إلى الرئيسية إن فُتحت من رابط. ونُقلت الخريطة من تبويبات الفرد إلى المكدس الرئيسي (المسار /map كما هو)، فتُفتح كغيرها من الشاشات ويمكن الرجوع بالسحب من حافة الشاشة على iOS.",
      },
      acceptanceCriteria: {
        en: [
          "Home → map icon → the map shows the list switch on the right of its top bar.",
          "The list switch returns to home.",
          "On iOS, swiping from the screen edge goes back (panning the map elsewhere still moves the map).",
        ],
        ar: [
          "الرئيسية ← أيقونة الخريطة ← يظهر زر عرض القائمة على يمين شريط الخريطة.",
          "زر عرض القائمة يعيد إلى الرئيسية.",
          "على iOS، السحب من حافة الشاشة يرجع (وتحريك الخريطة في غير ذلك يحرك الخريطة).",
        ],
      },
      testScenarios: {
        en: [
          "Open the map from home and tap the list switch.",
          "Open it again and swipe from the screen edge on a real iPhone.",
        ],
        ar: [
          "افتح الخريطة من الرئيسية واضغط زر عرض القائمة.",
          "افتحها مرة أخرى واسحب من حافة الشاشة على iPhone حقيقي.",
        ],
      },
      updatedIn: "fix/home-map-back",
    },
    {
      id: "mobile-company-office-phone-optional",
      title: {
        en: "Company and office edit profile: the phone is required only when it signs the account in",
        ar: "تعديل ملف الشركة والمكتب: رقم الهاتف مطلوب فقط إن كان يُستخدم لتسجيل الدخول",
      },
      priority: "P1",
      story: {
        en: "A company or office that registered with an email and signs in by email has no phone on file. Saving any edit to its profile was refused with «رقم الهاتف مطلوب للتواصل معك.», although the API accepts the save. Now, as on the individual's edit profile, the phone follows the sign-in method (طريقة تسجيل الدخول): needed for PHONE or BOTH, optional for EMAIL, where the field shows (اختياري). A number that is typed in must still be 8 digits, and a new number is still verified by SMS before saving.",
        ar: "الشركة أو المكتب المسجل ببريد إلكتروني ويدخل به ليس لديه رقم هاتف. فكان حفظ أي تعديل على الملف يُرفض بـ«رقم الهاتف مطلوب للتواصل معك.»، مع أن الخادم يقبل الحفظ. والآن، كما في تعديل ملف الفرد، يتبع رقم الهاتف طريقة تسجيل الدخول: مطلوب مع الهاتف أو كليهما، واختياري مع البريد حيث يظهر بجانبه (اختياري). والرقم المُدخل يجب أن يكون 8 أرقام، والرقم الجديد يُتحقق منه برسالة قبل الحفظ.",
      },
      acceptanceCriteria: {
        en: [
          "A company signed in by email with no phone: edit the name and save; it saves with no phone prompt.",
          "The same for an office.",
          "An account signed in by phone or both, with the phone cleared, is still asked for it.",
          "A partial number (fewer than 8 digits) doesn't save.",
        ],
        ar: [
          "شركة تدخل بالبريد وبلا رقم هاتف: عدّل الاسم واحفظ؛ يُحفظ دون طلب الهاتف.",
          "وكذلك المكتب.",
          "الحساب الذي يدخل بالهاتف أو بكليهما، إن مُسح رقمه، يُطلب منه.",
          "الرقم الناقص (أقل من 8 أرقام) لا يُحفظ.",
        ],
      },
      testScenarios: {
        en: [
          "Sign in as a company registered by email, open تعديل الحساب, change the name, tap حفظ: saved.",
          "Repeat as an office.",
          "As an account signing in by phone, clear the phone and tap حفظ: «رقم الهاتف مطلوب للتواصل معك.».",
        ],
        ar: [
          "ادخل بحساب شركة مسجل بالبريد، افتح تعديل الحساب، غيّر الاسم واضغط حفظ: يُحفظ.",
          "كرر ذلك بحساب مكتب.",
          "بحساب يدخل بالهاتف، امسح الرقم واضغط حفظ: «رقم الهاتف مطلوب للتواصل معك.».",
        ],
      },
      updatedIn: "fix/company-phone-optional",
    },
    {
      id: "mobile-profile-share",
      title: {
        en: "«مشاركة الملف الشخصي» opens the share sheet on office and company profiles",
        ar: "«مشاركة الملف الشخصي» يفتح نافذة المشاركة في ملفات المكاتب والشركات",
      },
      priority: "P1",
      story: {
        en: "On an office's or company's profile, ⋮ → «مشاركة الملف الشخصي» opens the phone's share sheet with «تابع {name} على بيوتنا» and the link to that profile, buyootna.com/companies/<id> or /offices/<id> (it was the site's front page), for guests and signed-in users. A shared story's invitation sends the same link, and an ad shares buyootna.com/properties/<id> (it sent /property/<id>, a page that didn't exist). Buyootna Beta shares dev.buyootna.com. The link opens the web page; from the first native build after 1.8.0 it opens the app when it's installed. It did nothing: neither page passed a share action, and on iOS a share sheet asked for while the app's alert was still closing was dropped. The alert now runs a button's action once it has closed on iOS, which also covers anything else opened from an alert button. Without a share action the option isn't offered.",
        ar: "في ملف مكتب أو شركة، يفتح ⋮ ← «مشاركة الملف الشخصي» نافذة المشاركة في الهاتف بنص «تابع {الاسم} على بيوتنا» ورابط الملف نفسه buyootna.com/companies/<id> أو /offices/<id> (كان رابط الصفحة الرئيسية)، للزائر والمسجّل. ودعوة القصة المشاركة ترسل الرابط نفسه، والإعلان يُشارَك برابط buyootna.com/properties/<id> (كان /property/<id> وهي صفحة غير موجودة). تطبيق Buyootna Beta يشارك dev.buyootna.com. يفتح الرابط صفحة الويب؛ ومن أول نسخة بعد 1.8.0 يفتح التطبيق إن كان مثبتاً. وكان لا يفعل شيئاً: لم تمرر الصفحتان إجراء المشاركة، وعلى iOS كانت نافذة المشاركة تُتجاهل إن طُلبت والتنبيه ما زال يُغلق. والآن ينفذ التنبيه إجراء الزر بعد أن يُغلق على iOS، وهذا يشمل كل ما يُفتح من زر تنبيه. وبلا إجراء مشاركة لا يظهر الخيار.",
      },
      acceptanceCriteria: {
        en: [
          "Office and company profiles: ⋮ → «مشاركة الملف الشخصي» opens the share sheet with the profile's name and its own link (buyootna.com/companies/<id>, /offices/<id>).",
          "Sharing an ad sends buyootna.com/properties/<id>, which opens that ad.",
          "On a build after 1.8.0: tapping a buyootna.com (or buyootna.cloud) company, office or ad link opens it in the app; without the app, its web page.",
          "Works signed out as well as signed in.",
          "Other alert buttons (report, block, cancel) still work as before.",
        ],
        ar: [
          "ملفا المكتب والشركة: ⋮ ← «مشاركة الملف الشخصي» يفتح نافذة المشاركة باسم الملف ورابطه (buyootna.com/companies/<id> أو /offices/<id>).",
          "مشاركة إعلان ترسل buyootna.com/properties/<id> الذي يفتح الإعلان نفسه.",
          "في نسخة بعد 1.8.0: الضغط على رابط شركة أو مكتب أو إعلان من buyootna.com (أو buyootna.cloud) يفتحه في التطبيق؛ وبلا التطبيق تفتح صفحته على الويب.",
          "يعمل للزائر كما للمسجّل.",
          "أزرار التنبيه الأخرى (إبلاغ، حظر، إلغاء) تعمل كما كانت.",
        ],
      },
      testScenarios: {
        en: [
          "Open any office profile on iOS, ⋮ → «مشاركة الملف الشخصي»: the share sheet appears; copy the text and open its link in a browser: that office's page.",
          "Repeat on a company profile, and signed out.",
        ],
        ar: [
          "افتح ملف أي مكتب على iOS، ⋮ ← «مشاركة الملف الشخصي»: تظهر نافذة المشاركة؛ انسخ النص وافتح رابطه في المتصفح: صفحة المكتب نفسه.",
          "كرر ذلك في ملف شركة، ثم دون تسجيل دخول.",
        ],
      },
      updatedIn: "feat/profile-share-links",
    },
    {
      id: "mobile-chat-list-older-chats",
      title: {
        en: "Chats list: older chats load as you scroll",
        ar: "قائمة المحادثات: المحادثات الأقدم تظهر عند التمرير",
      },
      priority: "P1",
      story: {
        en: "«محادثاتي» showed only the 20 most recent chats; older ones could be reached only by search. The list now loads 20 more near its end, with a spinner. Coming back to it, or a new message, refreshes the newest chats and keeps the older ones already loaded and the place in the list; pull-to-refresh starts over. «غير المقروء» looks in the older chats when none of the loaded ones is unread. A message in a chat that wasn't loaded brings it to the top. First step of archiving chats.",
        ar: "كانت «محادثاتي» تعرض أحدث 20 محادثة فقط، ولا يُوصل إلى الأقدم إلا بالبحث. أصبحت القائمة تحمّل 20 محادثة أخرى قرب نهايتها مع مؤشر تحميل. والعودة إليها أو وصول رسالة يحدّث أحدث المحادثات ويُبقي الأقدم المحمّلة وموضعك في القائمة؛ والسحب للتحديث يبدأ من جديد. و«غير المقروء» يبحث في المحادثات الأقدم إن لم يكن بين المحمّلة غير مقروءة. ورسالة في محادثة غير محمّلة ترفعها إلى الأعلى. وهذه أول خطوة في أرشفة المحادثات.",
      },
      acceptanceCriteria: {
        en: [
          "With more than 20 chats, scrolling down shows them all, each once.",
          "Opening an old chat and going back keeps the place in the list.",
          "A message in an old chat puts it first, with its unread count.",
          "«غير المقروء» shows an unread chat however old it is.",
          "After switching profile, only that profile's chats show.",
        ],
        ar: [
          "مع أكثر من 20 محادثة، يُظهر التمرير للأسفل جميعها، كل واحدة مرة.",
          "فتح محادثة قديمة والرجوع يُبقي موضعك في القائمة.",
          "رسالة في محادثة قديمة تضعها أولاً مع عدد غير المقروء.",
          "«غير المقروء» يعرض المحادثة غير المقروءة مهما كانت قديمة.",
          "بعد تبديل الهوية تظهر محادثاتها فقط.",
        ],
      },
      testScenarios: {
        en: [
          "On an account with 45 chats, scroll to the end: 45 chats. Open the last one, go back: still at the end.",
          "From another phone, write in the oldest chat: it jumps to the top.",
          "Automated: useChatStore.paging.spec.ts, ChatInboxScreen.spec.tsx, chat.service.spec.ts.",
        ],
        ar: [
          "في حساب به 45 محادثة، مرر إلى النهاية: 45 محادثة. افتح الأخيرة وارجع: ما زلت في النهاية.",
          "من هاتف آخر اكتب في أقدم محادثة: تنتقل إلى الأعلى.",
          "آلياً: useChatStore.paging.spec.ts وChatInboxScreen.spec.tsx وchat.service.spec.ts.",
        ],
      },
      updatedIn: "feat/chat-list-paging",
    },
    {
      id: "mobile-chat-archive",
      title: {
        en: "Archive a chat: «المؤرشفة»",
        ar: "أرشفة محادثة: «المؤرشفة»",
      },
      priority: "P1",
      story: {
        en: "Shows only while the server has the chat-archive flag on for the account. Slide a chat on «محادثاتي» to the right for «أرشفة», or use ⋮ inside the chat («أرشفة المحادثة»). A long-press opens the chat's options, as in WhatsApp: its name, then «أرشفة» (or «إلغاء الأرشفة» in the archive), «تحديد كمقروءة» when it has unread messages, «عرض الملف» and «فتح المحادثة»; nothing happens until one is picked. With every chat archived, «الكل» shows only «المؤرشفة» and «كل محادثاتك في «المؤرشفة»», never «لا توجد محادثات حالياً». It leaves the list at once, with «تراجع» for 4 seconds; if the server refuses, it comes back with an error. While something is archived, «المؤرشفة» sits first under «الكل», with a grey count of archived chats that have unread messages. It opens the archive, where the same gestures do «إلغاء الأرشفة». A company or office archiving a chat that is about an ad or a request chooses: «أرشفة لهذا الإعلان فقط» (or «لهذا الطلب»), which comes back with a notification when the customer writes about something else, or «أرشفة المحادثة كاملة», which stays silent until unarchived. An individual isn't asked. Search finds archived chats, tagged «مؤرشفة». Archived chats are left out of the unread numbers on the tab bar, «المزيد» and the app icon.",
        ar: "يظهر فقط عندما يكون مفتاح chat-archive مفعّلاً للحساب على الخادم. اسحب المحادثة في «محادثاتي» إلى اليمين لتظهر «أرشفة»، أو من ⋮ داخل المحادثة («أرشفة المحادثة»). والضغط المطول يفتح خيارات المحادثة كما في واتساب: اسمها ثم «أرشفة» (أو «إلغاء الأرشفة» في الأرشيف) و«تحديد كمقروءة» إن كان فيها غير مقروء و«عرض الملف» و«فتح المحادثة»، ولا يحدث شيء قبل اختيار أحدها. وإذا كانت كل المحادثات مؤرشفة تعرض «الكل» صف «المؤرشفة» وعبارة «كل محادثاتك في «المؤرشفة»» فقط، لا «لا توجد محادثات حالياً». تغادر القائمة فوراً مع «تراجع» لمدة 4 ثوانٍ؛ وإن رفض الخادم تعود مع رسالة خطأ. وما دام هناك مؤرشف تظهر «المؤرشفة» أولاً تحت «الكل» مع عدد رمادي للمحادثات المؤرشفة التي فيها غير مقروء. وتفتح الأرشيف حيث تؤدي الحركات نفسها «إلغاء الأرشفة». والشركة أو المكتب عند أرشفة محادثة حول إعلان أو طلب يختار: «أرشفة لهذا الإعلان فقط» (أو «لهذا الطلب») فتعود مع إشعار عندما يراسله العميل عن شيء آخر، أو «أرشفة المحادثة كاملة» فتبقى صامتة حتى إلغاء الأرشفة. ولا يُسأل الفرد. والبحث يجد المؤرشفة بعلامة «مؤرشفة». ولا تُحسب المؤرشفة في أعداد غير المقروء في شريط التنقل و«المزيد» وأيقونة التطبيق.",
      },
      acceptanceCriteria: {
        en: [
          "With the flag off there is no row, slide, long-press menu or ⋮ item.",
          "Archive every chat: «الكل» shows the «المؤرشفة» row and «كل محادثاتك في «المؤرشفة»», not «لا توجد محادثات حالياً».",
          "A long-press shows the options menu; archiving happens only after «أرشفة» is picked.",
          "Archive, then «تراجع»: the chat is back in its place by date.",
          "A message in an archived chat: no notification; the chat goes first in «المؤرشفة» and the grey count follows.",
          "As an office, «لهذا الإعلان فقط»: a message about the same ad stays silent; one sent from another ad brings the chat back with a notification.",
          "Archiving on one phone moves the chat on the persona's other phone.",
          "An archived chat opened from a notification or an ad doesn't appear on the main list.",
        ],
        ar: [
          "مع إغلاق المفتاح لا يظهر الصف ولا السحب ولا قائمة الضغط المطول ولا خيار ⋮.",
          "أرشف كل المحادثات: تعرض «الكل» صف «المؤرشفة» وعبارة «كل محادثاتك في «المؤرشفة»»، لا «لا توجد محادثات حالياً».",
          "الضغط المطول يعرض قائمة الخيارات، والأرشفة لا تتم إلا بعد اختيار «أرشفة».",
          "أرشف ثم «تراجع»: تعود المحادثة إلى مكانها حسب التاريخ.",
          "رسالة في محادثة مؤرشفة: لا إشعار؛ وتصبح الأولى في «المؤرشفة» ويتبعها العدد الرمادي.",
          "كمكتب مع «لهذا الإعلان فقط»: رسالة عن الإعلان نفسه صامتة؛ ورسالة من إعلان آخر تعيد المحادثة مع إشعار.",
          "الأرشفة على هاتف تنقل المحادثة على هاتف الهوية الآخر.",
          "المحادثة المؤرشفة المفتوحة من إشعار أو إعلان لا تظهر في القائمة الرئيسية.",
        ],
      },
      testScenarios: {
        en: [
          "On iPhone and Android: slide, long-press and ⋮; undo each. Check that sliding doesn't clash with scrolling or swipe-back.",
          "As an office, archive a customer's chat «لهذا الإعلان فقط»; as the customer, write in it, then open another of the office's ads and write from there.",
          "With more than 20 chats, scroll down, archive one and keep scrolling: no chat is missing.",
          "Automated: useChatStore.archive.spec.ts, ChatInboxScreen.spec.tsx, chat-archive.service.spec.ts.",
        ],
        ar: [
          "على آيفون وأندرويد: السحب والضغط المطول و⋮، مع التراجع عن كل منها. تأكد أن السحب لا يتعارض مع التمرير أو سحب الرجوع.",
          "كمكتب أرشف محادثة عميل «لهذا الإعلان فقط»؛ وكعميل اكتب فيها ثم افتح إعلاناً آخر للمكتب واكتب منه.",
          "مع أكثر من 20 محادثة مرر للأسفل وأرشف واحدة وتابع التمرير: لا تنقص أي محادثة.",
          "آلياً: useChatStore.archive.spec.ts وChatInboxScreen.spec.tsx وchat-archive.service.spec.ts.",
        ],
      },
      updatedIn: "fix/chat-archive-inbox",
    },
    {
      id: "mobile-chat-new-intro",
      title: {
        en: "A new chat: who it's with and first messages, instead of a blank screen",
        ar: "محادثة جديدة: مع من، ورسائل أولى بدل الشاشة البيضاء",
      },
      priority: "P2",
      story: {
        en: "A chat with no messages yet shows, in the middle, the other party's photo and name with «عرض الملف», the line «لا توجد رسائل بعد. ابدأ المحادثة برسالة من عندك أو اختر واحدة:», two to four suggested first messages and the note «لا تحوّل أي مبلغ قبل معاينة العقار والتأكد من المعلن.». The suggestions depend on what the chat is about (an ad, a request, or nothing) and on who is writing: a person asks («هل العقار ما زال متاحاً؟»), a company or office answers («مرحباً، شكراً لاهتمامك بالعقار»). A tap puts the text in the message box and opens the keyboard; nothing is sent until «إرسال». Nothing of this shows while the messages load or when loading failed, and there are no suggestions in a chat with an account that is gone. The photo and name in the chat's header also open the other party's profile: an office's, a company's or a person's. They do nothing for a deleted, suspended or blocked account.",
        ar: "المحادثة التي ليس فيها رسائل بعد تعرض في المنتصف صورة الطرف الآخر واسمه مع «عرض الملف»، وسطر «لا توجد رسائل بعد. ابدأ المحادثة برسالة من عندك أو اختر واحدة:»، ومن رسالتين إلى أربع رسائل أولى مقترحة، وتنبيه «لا تحوّل أي مبلغ قبل معاينة العقار والتأكد من المعلن.». تختلف الاقتراحات حسب موضوع المحادثة (إعلان أو طلب أو بلا موضوع) وحسب الكاتب: الفرد يسأل («هل العقار ما زال متاحاً؟») والشركة أو المكتب يجيب («مرحباً، شكراً لاهتمامك بالعقار»). الضغط يضع النص في خانة الرسالة ويفتح لوحة المفاتيح، ولا يُرسل شيء قبل «إرسال». لا يظهر شيء من هذا أثناء تحميل الرسائل أو عند فشله، ولا اقتراحات في محادثة مع حساب لم يعد متاحاً. وصورة الطرف الآخر واسمه في رأس المحادثة تفتح ملفه أيضاً: ملف المكتب أو الشركة أو الفرد، ولا تفعل شيئاً لحساب محذوف أو موقوف أو محظور.",
      },
      acceptanceCriteria: {
        en: [
          "A new chat from an ad: the intro, ad questions, and the ad stays pinned above.",
          "A tap on a suggestion fills the box and opens the keyboard; the chat still has no messages until «إرسال».",
          "Once the first message is sent, the intro is gone.",
          "No intro flashes while an existing chat loads, nor with «تعذّر تحميل الرسائل».",
          "The header photo or name opens the right profile for an office, a company and a person.",
        ],
        ar: [
          "محادثة جديدة من إعلان: تظهر المقدمة بأسئلة عن الإعلان، ويبقى الإعلان مثبتاً في الأعلى.",
          "الضغط على اقتراح يملأ الخانة ويفتح لوحة المفاتيح، ولا رسائل في المحادثة قبل «إرسال».",
          "بعد إرسال أول رسالة تختفي المقدمة.",
          "لا تظهر المقدمة لحظياً أثناء تحميل محادثة قديمة، ولا مع «تعذّر تحميل الرسائل».",
          "صورة الرأس أو الاسم تفتح الملف الصحيح للمكتب والشركة والفرد.",
        ],
      },
      testScenarios: {
        en: [
          "As a person, open a chat from an ad you never wrote about; as an office, open a chat with a customer from «العملاء المحتملون».",
          "On a small phone with the keyboard open, the suggestions stay reachable and a tap on one doesn't close the keyboard.",
          "Open a chat with a deleted account: no suggestions, and the header doesn't open anything.",
          "Automated: NewChatIntro.spec.tsx, ChatMessageList.spec.tsx, ChatFigma.spec.tsx (ChatHeader profile).",
        ],
        ar: [
          "كفرد افتح محادثة من إعلان لم تراسل عنه، وكمكتب افتح محادثة مع عميل من «العملاء المحتملون».",
          "على هاتف صغير ولوحة المفاتيح مفتوحة تبقى الاقتراحات متاحة، والضغط على أحدها لا يغلق اللوحة.",
          "افتح محادثة مع حساب محذوف: لا اقتراحات، ورأس المحادثة لا يفتح شيئاً.",
          "آلياً: NewChatIntro.spec.tsx وChatMessageList.spec.tsx وChatFigma.spec.tsx (ChatHeader profile).",
        ],
      },
      updatedIn: "feat/chat-empty-state",
    },
    {
      id: "mobile-chat-inbox-redesign",
      title: {
        en: "Chats list: the new Figma inbox, search behind «+», and letter avatars",
        ar: "قائمة المحادثات: تصميم Figma الجديد، والبحث خلف «+»، والحرف بدل الصورة",
      },
      priority: "P2",
      figmaFrameUrls: [
        {
          url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=9191-26630&m=dev",
          label: { en: "All", ar: "الكل" },
        },
        {
          url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=9191-31589&m=dev",
          label: { en: "Unread", ar: "غير المقروء" },
        },
        {
          url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=9191-32180&m=dev",
          label: { en: "Search", ar: "البحث" },
        },
      ],
      story: {
        en: "«محادثاتي» has a row under the title with 🔍 on the right, a yellow pill with الكل and غير المقروء, and «+» on the left. «+» or 🔍 turns the row into a search field (gold border), with ✕ on the left to clear it and bring the tabs back. Each chat is a card: an unread one is tinted with a green count, a read one is white with my ticks. A company, office or person without a photo shows the first letter of their name, leaving out «ال» (so «الصباح» shows «ص»), here and on profile headers, reviews, story rings, company cards and the blocked list.",
        ar: "في «محادثاتي» صف تحت العنوان فيه 🔍 يميناً، وشريط أصفر بـ«الكل» و«غير المقروء»، و«+» يساراً. يحوّل «+» أو 🔍 الصف إلى حقل بحث (بإطار ذهبي)، وفيه ✕ يساراً يمسح البحث ويعيد التبويبات. وكل محادثة بطاقة: غير المقروءة مظللة بعدد أخضر، والمقروءة بيضاء بعلامات القراءة. ومن لا صورة له من شركة أو مكتب أو فرد يظهر أول حرف من اسمه بلا «ال» (فـ«الصباح» تظهر «ص»)، هنا وفي رؤوس الملفات والتقييمات وحلقات القصص وبطاقات الشركات وقائمة المحظورين.",
      },
      acceptanceCriteria: {
        en: [
          "«+» and 🔍 both open the search field; ✕ clears the query and brings back الكل / غير المقروء.",
          "An unread chat is a tinted card with a green count (9+ above nine); a read chat is white.",
          "A profile without a photo shows one letter, never «ا» from «ال».",
        ],
        ar: [
          "يفتح «+» و🔍 حقل البحث؛ ويمسح ✕ البحث ويعيد «الكل» / «غير المقروء».",
          "المحادثة غير المقروءة بطاقة مظللة بعدد أخضر (9+ فوق التسعة)؛ والمقروءة بيضاء.",
          "الملف بلا صورة يظهر حرفاً واحداً، ولا يكون «ا» من «ال».",
        ],
      },
      testScenarios: {
        en: [
          "Open محادثاتي with one unread and one read chat: compare with the Figma frames.",
          "Tap «+», type a name, then ✕: the tabs come back and the list is whole again.",
          "Chat with a company named «الصباح» that has no logo: its avatar shows «ص».",
        ],
        ar: [
          "افتح محادثاتي ومعك محادثة غير مقروءة وأخرى مقروءة: قارن بإطارات Figma.",
          "اضغط «+» واكتب اسماً ثم ✕: تعود التبويبات وتعود القائمة كاملة.",
          "حادث شركة اسمها «الصباح» بلا شعار: تظهر صورتها «ص».",
        ],
      },
      updatedIn: "feat/chat-inbox-figma",
    },
    {
      id: "mobile-chat-figma-list-and-screen",
      title: {
        en: "Chat: one chats list for every account, navy bubbles for my messages",
        ar: "المحادثات: قائمة واحدة لكل الحسابات وفقاعات كحلية لرسائلي",
      },
      priority: "P1",
      story: {
        en: "The chat follows its Figma frames. Chats list: the company and office tabs now show the same 'محادثاتي' list as individuals, with the search field and the الكل / غير المقروء tabs (before they had only a title). Each row shows the avatar (a coloured initial when there is no photo), the name, the time, a tag for what the chat is about ('طلب عرض سعر' or the ad, e.g. 'شقة السالمية'), the last message, and either the unread count or the ticks on my last message. Chat screen: my messages are now navy with white text on the right and the other person's are light on the left (the colours were the other way round); the time and the ticks sit under every bubble (text, photo, file, voice note, ad, location, offer), on the bubble's own side and in one size, so the times line up down the chat; delivered ticks are navy and read ticks gold. The bar pinned under the header shows a title, 'area • price' and a chevron, without a photo. The quoted message in a reply is a white card with a navy bar.",
        ar: "أصبحت المحادثات مطابقة لتصميم Figma. قائمة المحادثات: تبويبا الشركة والمكتب يعرضان الآن قائمة 'محادثاتي' نفسها التي يراها الأفراد، مع حقل البحث وتبويبي الكل / غير المقروء (كان فيهما عنوان فقط). كل صف يعرض الصورة (حرف ملوّن عند غياب الصورة) والاسم والوقت ووسم موضوع المحادثة ('طلب عرض سعر' أو الإعلان مثل 'شقة السالمية') وآخر رسالة، ثم عدد غير المقروء أو علامات رسالتي الأخيرة. شاشة المحادثة: رسائلي الآن كحلية بنص أبيض على اليمين ورسائل الطرف الآخر فاتحة على اليسار (كانت الألوان معكوسة)؛ الوقت والعلامات تحت كل فقاعة (نص، صورة، ملف، رسالة صوتية، إعلان، موقع، عرض)، عند حافة الفقاعة وبحجم واحد، فتصطف الأوقات في المحادثة؛ علامتا التسليم كحليتان وعلامتا القراءة ذهبيتان. الشريط المثبت تحت الرأس يعرض عنواناً و'المنطقة • السعر' وسهماً بلا صورة. الرسالة المقتبسة في الرد بطاقة بيضاء بشريط كحلي.",
      },
      acceptanceCriteria: {
        en: [
          "The company and office chats tabs show the search field and the الكل / غير المقروء tabs, with no back arrow.",
          "غير المقروء lists only chats that have unread messages.",
          "A chat opened about a quote request is tagged 'طلب عرض سعر' on the list; one opened from an ad is tagged with the ad.",
          "My text messages are navy on the right with ticks and time on their left; theirs are light on the left with the time on their right.",
          "Voice notes, photos and files follow the same colours: navy for mine, light for theirs.",
          "A reply shows the quoted message inside the bubble; tapping it still jumps to the original.",
          "The time (with my ticks) is under every bubble, at the bubble's own edge, the same size for text, photos, files, voice notes, ads, locations and offers, received or sent; scrolling a mixed chat the times line up.",
          "The الكل and غير المقروء tabs each show their label on one line, fully visible, on Android and iPhone.",
        ],
        ar: [
          "تبويبا محادثات الشركة والمكتب يعرضان حقل البحث وتبويبي الكل / غير المقروء بلا سهم رجوع.",
          "غير المقروء يعرض فقط المحادثات التي فيها رسائل غير مقروءة.",
          "المحادثة المفتوحة عن طلب عرض سعر توسم بـ 'طلب عرض سعر' في القائمة؛ والمفتوحة من إعلان توسم بالإعلان.",
          "رسائلي النصية كحلية على اليمين والعلامات والوقت على يسارها؛ ورسائل الطرف الآخر فاتحة على اليسار والوقت على يمينها.",
          "الرسائل الصوتية والصور والملفات بالألوان نفسها: كحلي لرسائلي وفاتح للطرف الآخر.",
          "الرد يعرض الرسالة المقتبسة داخل الفقاعة؛ والضغط عليها ما زال ينقل إلى الأصل.",
          "الوقت (مع علاماتي) تحت كل فقاعة، عند حافتها، وبالحجم نفسه للنص والصور والملفات والرسائل الصوتية والإعلانات والمواقع والعروض، مستلمة أو مرسلة؛ وعند التمرير في محادثة مختلطة تصطف الأوقات.",
          "يعرض تبويبا الكل وغير المقروء اسميهما في سطر واحد ظاهر كاملاً، في Android و iPhone.",
        ],
      },
      testScenarios: {
        en: [
          "Sign in as a company and open المحادثات: search for a client by name, then switch to غير المقروء.",
          "Exchange a few messages between two accounts and compare both phones with the design.",
        ],
        ar: [
          "سجّل الدخول كشركة وافتح المحادثات: ابحث عن عميل بالاسم ثم بدّل إلى غير المقروء.",
          "تبادل بضع رسائل بين حسابين وقارن الهاتفين بالتصميم.",
        ],
      },
      updatedIn: "fix/chat-filter-tabs-one-line",
    },
    {
      id: "mobile-chat-online-typing-request",
      title: {
        en: "Chat: online status, 'يكتب الان...' and the pinned quote request",
        ar: "المحادثات: حالة الاتصال و'يكتب الان...' وطلب السعر المثبت",
      },
      priority: "P1",
      story: {
        en: "Three live additions to chat. Online: when the other person's app is open, the chat header shows a green 'متصل' under their name and a green dot on their avatar, and the chats list shows the dot too; it clears when they close the app. Typing: while the other person is writing, 'يكتب الان...' replaces the status in the header and the last message on the chats list; it ends when their message arrives, when they clear the field, after a few seconds without typing, or when they leave the chat. Quote requests: when a company taps الرد on a request (from the home, the requests list or the request details), or the requester opens the chat from their request, the chat is linked to that request: its title, area and budget are pinned under the header, and tapping the bar opens the request.",
        ar: "ثلاث إضافات حية للمحادثات. الاتصال: عند فتح الطرف الآخر للتطبيق يعرض رأس المحادثة 'متصل' بالأخضر تحت اسمه ونقطة خضراء على صورته، وتظهر النقطة في قائمة المحادثات أيضاً؛ وتختفي عند إغلاقه التطبيق. الكتابة: أثناء كتابة الطرف الآخر يحل 'يكتب الان...' محل الحالة في الرأس ومحل آخر رسالة في القائمة؛ وينتهي عند وصول رسالته أو مسحه الحقل أو بعد ثوانٍ بلا كتابة أو مغادرته المحادثة. طلبات السعر: عند ضغط الشركة على الرد في طلب (من الرئيسية أو قائمة الطلبات أو تفاصيل الطلب)، أو فتح صاحب الطلب المحادثة من طلبه، تُربط المحادثة بذلك الطلب: يُثبَّت عنوانه ومنطقته وميزانيته تحت الرأس، والضغط على الشريط يفتح الطلب.",
      },
      acceptanceCriteria: {
        en: [
          "With both phones in the app, each sees 'متصل' for the other; closing one app removes it on the other within a moment.",
          "Typing on one phone shows 'يكتب الان...' on the other, in the open chat and on its chats list.",
          "'يكتب الان...' disappears when the message is sent, when the field is emptied, and by itself after about six seconds if nothing else arrives.",
          "After a company taps الرد on a request, both sides see the request pinned in that chat.",
          "The company's tap on the pinned request opens the request it received; the requester's tap opens their own request.",
          "Opening the same chat later from an ad replaces the pinned request with that ad.",
        ],
        ar: [
          "عند وجود الهاتفين في التطبيق يرى كل طرف 'متصل' للآخر؛ وإغلاق أحدهما يزيلها عند الآخر خلال لحظات.",
          "الكتابة على هاتف تعرض 'يكتب الان...' على الآخر، في المحادثة المفتوحة وفي قائمة محادثاته.",
          "'يكتب الان...' يختفي عند إرسال الرسالة وعند إفراغ الحقل، ومن تلقاء نفسه بعد نحو ست ثوانٍ إن لم يصل شيء.",
          "بعد ضغط الشركة على الرد في طلب يرى الطرفان الطلب مثبتاً في تلك المحادثة.",
          "ضغط الشركة على الطلب المثبت يفتح الطلب الوارد إليها؛ وضغط صاحب الطلب يفتح طلبه.",
          "فتح المحادثة نفسها لاحقاً من إعلان يستبدل الطلب المثبت بذلك الإعلان.",
        ],
      },
      testScenarios: {
        en: [
          "Two phones, two accounts: open the same chat on both and watch the status while one types, sends, and closes the app.",
          "Send a quote request from an individual to a company, reply as the company, and check the pinned bar on both phones.",
        ],
        ar: [
          "هاتفان بحسابين: افتح المحادثة نفسها عليهما وراقب الحالة أثناء كتابة أحدهما وإرساله وإغلاقه التطبيق.",
          "أرسل طلب سعر من فرد إلى شركة ثم ردّ كشركة وتحقق من الشريط المثبت على الهاتفين.",
        ],
      },
      updatedIn: "feat/chat-flow-figma",
    },
    {
      id: "mobile-android-text-cutoff",
      title: {
        en: "Android: button and label text is never cut off",
        ar: "أندرويد: نصوص الأزرار والعناوين لا تُقص أبداً",
      },
      priority: "P1",
      story: {
        en: "Regression check for a fixed bug: on Android, short labels in the Cairo font lost their last word — 'تسجيل الخروج' showed as 'تسجيل' in the logout sheet, and the same happened in other buttons. Android's default line breaking mis-measured the font and pushed the last word onto a hidden second line. A patch to React Native's Text (patches/react-native@0.81.5.patch) makes Android use the 'simple' strategy by default; iOS is unchanged. Owner QA (2026-12-20): the tabs and chips in the home's تصفية البحث still lost their last letter ('بيع' showed as 'بيـ', 'أرض' as 'أر'): their negative letter spacing is measured narrower than it is drawn. Those labels, the other filter sheet's tabs, the نشاطي status pills, the request status badge and 'استعرض الباقات' now have no negative spacing and stay on one line. The guest's sign-in sheet («سجل حسابك للمتابعة») showed 'تسجيل دخول' as 'تسجيل': its labels now span the whole button.",
        ar: "فحص تراجع لخطأ تم إصلاحه: على أندرويد كانت العناوين القصيرة بخط Cairo تفقد كلمتها الأخيرة — 'تسجيل الخروج' تظهر 'تسجيل' في نافذة تسجيل الخروج، ويحدث نفس الشيء في أزرار أخرى. كان تقسيم الأسطر الافتراضي في أندرويد يخطئ في قياس الخط فيدفع الكلمة الأخيرة إلى سطر ثانٍ مخفي. تعديل على مكوّن Text في React Native (patches/react-native@0.81.5.patch) يجعل أندرويد يستخدم الطريقة 'simple' افتراضياً؛ ولا يتغير شيء على iOS. ملاحظة المالك (2026-12-20): تبويبات وشرائح «تصفية البحث» في الرئيسية كانت لا تزال تفقد حرفها الأخير («بيع» تظهر «بيـ» و«أرض» تظهر «أر») لأن المسافة السالبة بين الحروف تُقاس أضيق مما تُرسم. هذه العناوين وتبويبات نافذة التصفية الأخرى وشرائح الحالة في نشاطي وشارة حالة الطلب و«استعرض الباقات» أصبحت بلا مسافة سالبة وعلى سطر واحد. ونافذة الزائر «سجل حسابك للمتابعة» كانت تعرض «تسجيل دخول» كـ«تسجيل»: نصوص أزرارها أصبحت بعرض الزر كاملاً.",
      },
      acceptanceCriteria: {
        en: [
          "On Android, the logout sheet's red button reads 'تسجيل الخروج' in full.",
          "On Android, a guest tapping المحادثات in المزيد sees إنشاء حساب, تسجيل دخول and لاحقاً in full.",
          "On Android, الرئيسية → تصفية البحث shows بيع, ايجار, بدل and مكاتب in full, and on بدل the الحالة chips أرض and مبنى.",
          "No button or label anywhere in the app shows a cut word or a hidden second line.",
          "iOS looks exactly as before.",
        ],
        ar: [
          "على أندرويد يظهر زر نافذة تسجيل الخروج الأحمر 'تسجيل الخروج' كاملاً.",
          "على أندرويد، الزائر الذي يضغط المحادثات في المزيد يرى «إنشاء حساب» و«تسجيل دخول» و«لاحقاً» كاملة.",
          "على أندرويد تعرض الرئيسية ← تصفية البحث «بيع» و«ايجار» و«بدل» و«مكاتب» كاملة، وفي «بدل» شريحتي الحالة «أرض» و«مبنى».",
          "لا يظهر في أي مكان بالتطبيق زر أو عنوان بكلمة مقصوصة أو سطر ثانٍ مخفي.",
          "يبقى iOS كما هو تماماً.",
        ],
      },
      testScenarios: {
        en: [
          "On an Android phone open المزيد → تسجيل الخروج — both buttons show their full text.",
          "On Android open تصفية البحث on the home, switch between its four tabs, and check the property and الحالة chips.",
          "Walk the main flows on Android (add ad, filters, sheets, settings) and look for cut labels.",
        ],
        ar: [
          "على هاتف أندرويد افتح المزيد ← تسجيل الخروج — يظهر نص الزرين كاملاً.",
          "على أندرويد افتح تصفية البحث من الرئيسية وبدّل بين تبويباتها الأربعة وتحقق من شرائح العقار والحالة.",
          "تصفّح المسارات الرئيسية على أندرويد (إضافة إعلان، الفلاتر، النوافذ، الإعدادات) وابحث عن عناوين مقصوصة.",
        ],
      },
      updatedIn: "hotfix/android-filter-tabs",
    },
    {
      id: "mobile-android-keyboard-sheets",
      title: {
        en: "Android: the keyboard never covers a bottom sheet's text box",
        ar: "أندرويد: الكيبورد لا يغطي خانة الكتابة في النوافذ السفلية",
      },
      priority: "P1",
      story: {
        en: "Regression check for a fixed bug: on Android, typing in a bottom sheet (e.g. the delete-ad reason 'ما سبب حذف الاعلان؟') opened the keyboard on top of the sheet, hiding the text box and the buttons. The app draws edge-to-edge, so Android never shrinks the window for the keyboard, and the sheets were set to wait for that resize. They now lift themselves above the keyboard. Covers: delete ad, deactivate account, change-password OTP, filters, add review, report, and quote request.",
        ar: "فحص تراجع لخطأ تم إصلاحه: على أندرويد كان الكيبورد يفتح فوق النافذة السفلية عند الكتابة (مثل سبب حذف الإعلان 'ما سبب حذف الاعلان؟') فيخفي خانة الكتابة والأزرار. التطبيق يعرض الشاشة كاملة حتى الحواف، فلا يصغّر أندرويد النافذة عند ظهور الكيبورد، وكانت النوافذ تنتظر هذا التصغير. الآن ترتفع النوافذ بنفسها فوق الكيبورد. يشمل: حذف الإعلان، تعطيل الحساب، رمز تغيير كلمة المرور، الفلاتر، إضافة تقييم، الإبلاغ، وطلب عرض السعر.",
      },
      acceptanceCriteria: {
        en: [
          "On Android, tapping the text box in any of these sheets lifts the sheet so the box and its buttons stay above the keyboard.",
          "Closing the keyboard returns the sheet to its normal height.",
          "iOS behaves exactly as before.",
        ],
        ar: [
          "على أندرويد، الضغط على خانة الكتابة في أي من هذه النوافذ يرفع النافذة فتبقى الخانة وأزرارها فوق الكيبورد.",
          "إغلاق الكيبورد يعيد النافذة إلى ارتفاعها الطبيعي.",
          "يبقى iOS كما هو تماماً.",
        ],
      },
      testScenarios: {
        en: [
          "On an Android phone: إعلاناتي → delete an ad → choose 'سبب اخر' and type — the text box and the delete button stay visible.",
          "Repeat in deactivate account, change password (OTP), add review, report and quote request.",
        ],
        ar: [
          "على هاتف أندرويد: إعلاناتي ← حذف إعلان ← اختر 'سبب اخر' واكتب — تبقى خانة الكتابة وزر الحذف ظاهرين.",
          "كرر ذلك في تعطيل الحساب، تغيير كلمة المرور (الرمز)، إضافة تقييم، الإبلاغ، وطلب عرض السعر.",
        ],
      },
      updatedIn: "feat/map-picker",
    },
    {
      id: "mobile-publish-with-package",
      title: {
        en: "Publishing from a bought package spends exactly one ad",
        ar: "النشر من باقة مشتراة يخصم إعلاناً واحداً فقط",
      },
      priority: "P0",
      story: {
        en: "Regression check for a fixed bug: a user with an active package could be blocked with 'الباقة المحددة غير صالحة أو غير متبقي فيها إعلانات'. The app used to re-send the publish request on its own when the connection dropped, so the server could publish the ad and then reject the repeat (or publish it twice). Now the app never re-sends a publish by itself, every publish attempt carries one key the server uses to recognise a repeat, a double tap sends one request, and if the server refuses the picked package the app offers the packages still available.",
        ar: "فحص تراجع لخطأ تم إصلاحه: مستخدم لديه باقة نشطة قد يُمنع برسالة 'الباقة المحددة غير صالحة أو غير متبقي فيها إعلانات'. كان التطبيق يعيد إرسال طلب النشر تلقائياً عند انقطاع الاتصال، فينشر الخادم الإعلان ثم يرفض التكرار (أو ينشره مرتين). الآن لا يعيد التطبيق إرسال النشر من تلقاء نفسه، وكل محاولة نشر تحمل مفتاحاً واحداً يتعرّف به الخادم على التكرار، والضغط المزدوج يرسل طلباً واحداً، وإذا رفض الخادم الباقة المختارة يعرض التطبيق الباقات المتبقية.",
      },
      acceptanceCriteria: {
        en: [
          "With an active package, publishing a new ad succeeds and رصيد الحساب drops by exactly one ad.",
          "Tapping نشر twice quickly creates one ad and spends one ad.",
          "If the connection drops during publish and the user taps نشر again, the result is still one ad and one deduction.",
          "If the picked package can't be used, the alert explains why (used up, or it belongs to the other persona) and offers 'اختيار باقة أخرى'; with nothing left the out-of-balance sheet appears.",
          "Saving a draft never spends a package.",
        ],
        ar: [
          "مع وجود باقة نشطة، ينجح نشر إعلان جديد وينقص رصيد الحساب بإعلان واحد بالضبط.",
          "الضغط على نشر مرتين بسرعة ينشئ إعلاناً واحداً ويخصم إعلاناً واحداً.",
          "إذا انقطع الاتصال أثناء النشر وضغط المستخدم نشر مرة أخرى، تبقى النتيجة إعلاناً واحداً وخصماً واحداً.",
          "إذا تعذر استخدام الباقة المختارة، يوضح التنبيه السبب (نفدت، أو تابعة للحساب الآخر) ويعرض 'اختيار باقة أخرى'؛ وإن لم يتبقَّ شيء تظهر نافذة نفاد الرصيد.",
          "حفظ المسودة لا يخصم من أي باقة أبداً.",
        ],
      },
      testScenarios: {
        en: [
          "Note رصيد الحساب, add an ad, publish from the package — the ad opens and the balance is one less.",
          "Publish with a package that has 1 ad left — it succeeds, and the package then shows as used up.",
          "Tap نشر, switch on airplane mode straight away, switch it off and tap نشر again — check إعلاناتي shows one ad and the balance dropped by one.",
          "On a company persona's package, switch to the individual persona and try to publish — the message says the package belongs to the other account.",
        ],
        ar: [
          "سجّل رصيد الحساب، أضف إعلاناً، انشره من الباقة — يفتح الإعلان وينقص الرصيد بواحد.",
          "انشر من باقة متبقٍ فيها إعلان واحد — ينجح النشر ثم تظهر الباقة منتهية.",
          "اضغط نشر ثم فعّل وضع الطيران فوراً، ألغِه واضغط نشر مجدداً — تأكد أن إعلاناتي تعرض إعلاناً واحداً وأن الرصيد نقص بواحد.",
          "بباقة تابعة لهوية الشركة، بدّل إلى هوية الفرد وحاول النشر — توضح الرسالة أن الباقة تابعة للحساب الآخر.",
        ],
      },
      updatedIn: "feat/map-picker",
    },
    {
      id: "mobile-ad-map-preview-cached",
      title: {
        en: "The ad's map preview shows straight away on every visit",
        ar: "معاينة الخريطة في الإعلان تظهر فوراً في كل زيارة",
      },
      priority: "P2",
      story: {
        en: "The 'الموقع على الخريطة' card on تفاصيل الإعلان used a live map that loaded its tiles again each time an ad was opened. It is now a static map image of the same area, kept in the app's memory and disk cache, so it appears immediately when the ad is opened again. Tapping the card still opens the phone's maps app at the ad's location.",
        ar: "كانت بطاقة 'الموقع على الخريطة' في تفاصيل الإعلان خريطة حية تعيد تحميل أجزائها في كل مرة يُفتح فيها الإعلان. أصبحت الآن صورة خريطة ثابتة لنفس المنطقة، محفوظة في ذاكرة التطبيق وعلى الجهاز، فتظهر فوراً عند فتح الإعلان مرة أخرى. والضغط على البطاقة ما زال يفتح تطبيق الخرائط في الهاتف على موقع الإعلان.",
      },
      acceptanceCriteria: {
        en: [
          "Opening an ad shows the map of its area with a pin under the 'الموقع على الخريطة' pill.",
          "Opening the same ad again shows the map instantly, without it loading.",
          "Tapping the card opens Apple Maps / Google Maps at the ad's location.",
          "An ad without a location, or no connection on the first visit, shows the generic map picture instead of an empty box.",
        ],
        ar: [
          "فتح الإعلان يعرض خريطة منطقته مع دبوس تحت شارة 'الموقع على الخريطة'.",
          "فتح نفس الإعلان مرة أخرى يعرض الخريطة فوراً دون تحميل.",
          "الضغط على البطاقة يفتح خرائط Apple / Google على موقع الإعلان.",
          "الإعلان بدون موقع، أو عدم وجود اتصال في أول زيارة، يعرض صورة الخريطة العامة بدلاً من مربع فارغ.",
        ],
      },
      testScenarios: {
        en: [
          "Open an ad, go back, open it again — the map is there at once the second time.",
          "Turn on airplane mode and reopen an ad you viewed before — its map still shows.",
          "Tap the map card — the maps app opens at the ad.",
        ],
        ar: [
          "افتح إعلاناً، ارجع، ثم افتحه مجدداً — تظهر الخريطة فوراً في المرة الثانية.",
          "فعّل وضع الطيران وأعد فتح إعلان شاهدته من قبل — تظهر خريطته.",
          "اضغط على بطاقة الخريطة — يفتح تطبيق الخرائط على الإعلان.",
        ],
      },
      updatedIn: "fix/individual-bugs",
    },
    {
      id: "mobile-session-cleared-on-reinstall",
      title: {
        en: "Deleting and reinstalling the app boots logged out (no Keychain session resurrection)",
        ar: "حذف التطبيق وإعادة تثبيته يفتح التطبيق مسجّل الخروج (لا تُستعاد الجلسة من Keychain)",
      },
      priority: "P0",
      story: {
        en: "QA bug fix: the auth token and session id are stored in expo-secure-store (the iOS Keychain), whose items survive app deletion — so after delete + reinstall the app silently restored the old session. On every cold boot loadPersistedAuth checks an install sentinel in AsyncStorage (which IS wiped on uninstall): a missing sentinel means a fresh install, so any leftover Keychain session is deleted and the app boots logged out (onboarding/login); the sentinel is then written. Existing installs with the sentinel keep restoring their session as before. Failure mode is fail-secure: if sentinel handling throws, the app boots logged out. The device_id Keychain entry deliberately survives reinstalls — it identifies the device for push registration and grants no access by itself. (Android was never affected: its SecureStore backing is wiped on uninstall.)",
        ar: "إصلاح بلاغ QA: كان رمز الدخول ومعرّف الجلسة يُحفظان في expo-secure-store (Keychain على iOS)، وهي بيانات تنجو من حذف التطبيق — لذا كان التطبيق بعد الحذف وإعادة التثبيت يستعيد الجلسة القديمة بصمت. في كل تشغيل بارد يفحص loadPersistedAuth علامة تثبيت في AsyncStorage (وهي تُمحى عند حذف التطبيق): غياب العلامة يعني تثبيتاً جديداً، فيُحذف أي جلسة متبقية في Keychain ويفتح التطبيق مسجّل الخروج (الترحيب/تسجيل الدخول)؛ ثم تُكتب العلامة. والتثبيتات القائمة التي تحمل العلامة تُعيد استعادة جلستها كالسابق. وعند أي فشل يكون السلوك آمناً: يفتح التطبيق مسجّل الخروج. أما معرّف الجهاز (device_id) فيُترك في Keychain عمداً — فهو يعرّف الجهاز لتسجيل الإشعارات ولا يمنح أي وصول بذاته. (أندرويد لم يتأثر: مخزن SecureStore فيه يُمحى عند حذف التطبيق.)",
      },
      acceptanceCriteria: {
        en: [
          "Delete the app while logged in and reinstall: the first launch shows the onboarding/login screen — no automatic session restore.",
          "After reinstall, the stale auth_token/session_id are removed from the Keychain and never sent to the API.",
          "An existing install (sentinel present) still restores its session on cold boot.",
          "If the sentinel read/write fails, the app boots logged out (fail-secure), never auto-restoring a possibly-stale session.",
          "OTA safety: an older 1.4.0 binary without the AsyncStorage native module (iOS build 10, Android versionCode 4) skips the sentinel check and keeps its session, instead of being logged out on every launch.",
        ],
        ar: [
          "احذف التطبيق أثناء تسجيل الدخول ثم أعد تثبيته: التشغيل الأول يعرض شاشة الترحيب/تسجيل الدخول — دون استعادة تلقائية للجلسة.",
          "بعد إعادة التثبيت يُحذف auth_token/session_id القديمان من Keychain ولا يُرسلان للواجهة البرمجية أبداً.",
          "التثبيت القائم (العلامة موجودة) يستعيد جلسته عند التشغيل البارد كالسابق.",
          "عند فشل قراءة/كتابة العلامة يفتح التطبيق مسجّل الخروج (سلوك آمن)، ولا تُستعاد جلسة قد تكون قديمة أبداً.",
          "أمان تحديثات OTA: نسخة 1.4.0 أقدم لا تحتوي وحدة AsyncStorage الأصلية (iOS build 10، Android versionCode 4) تتخطى فحص العلامة وتحتفظ بجلستها، بدلاً من تسجيل خروجها مع كل تشغيل.",
        ],
      },
      testScenarios: {
        en: [
          "Log in on a device, delete the app, reinstall and launch — the login/onboarding screen shows; no /users/me call is made.",
          "Log in again and force-close + relaunch (no deletion) — the session is restored as usual.",
          "Simulate sentinel-storage failure — the app boots logged out rather than restoring.",
        ],
        ar: [
          "سجّل الدخول على الجهاز، احذف التطبيق، أعد تثبيته وشغّله — تظهر شاشة الدخول/الترحيب؛ دون استدعاء /users/me.",
          "سجّل الدخول مجدداً ثم أغلق التطبيق بقوة وأعد فتحه (بدون حذف) — تُستعاد الجلسة كالعادة.",
          "حاكِ فشل تخزين العلامة — يفتح التطبيق مسجّل الخروج بدلاً من الاستعادة.",
        ],
      },
      updatedIn: "fix/ota-asyncstorage-guard",
    },
    {
      id: "mobile-western-numerals",
      title: {
        en: "Numerals stay Western (1,234) regardless of the device language",
        ar: "الأرقام تبقى بالصيغة الغربية (1,234) بغض النظر عن لغة الجهاز",
      },
      priority: "P1",
      story: {
        en: "QA bug fix: with the device language set to Arabic, prices and counts rendered Eastern Arabic numerals (١٬٢٣٤) because ~20 call sites used bare toLocaleString(), which follows the device locale. All number formatting now goes through a shared formatNumber() helper pinned to en-US, so digits stay 1, 2, 3 everywhere (ad cards, My Ads cards, chat property bubbles, office cards, alerts, invoice totals). Arabic dates keep their Arabic month names but also render Western digits — every ar-KW/ar-EG date format is pinned to ar-KW-u-nu-latn (matching the invoice receipt design 'الأربعاء، 5 يوليو 2026 • 09:30 صباحا').",
        ar: "إصلاح بلاغ QA: مع ضبط لغة الجهاز على العربية كانت الأسعار والأعداد تُعرض بالأرقام العربية الشرقية (١٬٢٣٤) لأن نحو 20 موضعاً كانت تستخدم toLocaleString() بدون تحديد لغة، فتتبع لغة الجهاز. الآن يمر كل تنسيق أرقام عبر مساعد مشترك formatNumber() مثبّت على en-US، فتبقى الأرقام 1، 2، 3 في كل الشاشات (بطاقات الإعلانات، بطاقات نشاطي، فقاعات العقار في المحادثات، بطاقات المكتب، التنبيهات، إجماليات الفواتير). والتواريخ العربية تحتفظ بأسماء الأشهر العربية لكنها أيضاً تعرض أرقاماً غربية — كل صيغ ar-KW/ar-EG مثبتة على ar-KW-u-nu-latn (مطابقة تصميم إيصال الفاتورة 'الأربعاء، 5 يوليو 2026 • 09:30 صباحا').",
      },
      acceptanceCriteria: {
        en: [
          "With the device language set to Arabic, prices and ad counts on all cards (Home, My Ads, chat, office, alerts) render Western digits with thousands separators (e.g. 1,234 د.ك) — never ١٬٢٣٤.",
          "Arabic dates (chat timestamps, notifications, invoice dates, license expiry) keep Arabic month names but Western digits, regardless of device language.",
          "Number formatting is centralized in shared/utils/formatNumber; new code must not call toLocaleString() bare.",
        ],
        ar: [
          "مع ضبط لغة الجهاز على العربية، تعرض الأسعار وأعداد الإعلانات في كل البطاقات (الرئيسية، نشاطي، المحادثات، المكتب، التنبيهات) أرقاماً غربية مع فواصل الآلاف (مثل 1,234 د.ك) — وليس ١٬٢٣٤ أبداً.",
          "التواريخ العربية (طوابع المحادثة، الإشعارات، تواريخ الفواتير، انتهاء الرخصة) تحتفظ بأسماء الأشهر العربية بأرقام غربية بغض النظر عن لغة الجهاز.",
          "تنسيق الأرقام مركزي في shared/utils/formatNumber؛ ولا يجوز للكود الجديد استدعاء toLocaleString() بدون تحديد لغة.",
        ],
      },
      testScenarios: {
        en: [
          "Set the iOS device language to Arabic and open Home, My Ads and chat — all prices show Western digits (e.g. 150,000 د.ك).",
          "Open an invoice review — the issue date shows Arabic month names with Western digits (e.g. 5 يوليو 2026).",
          "Run formatNumber.spec.ts and the card suites — all pass with Western-digit expectations.",
        ],
        ar: [
          "اضبط لغة جهاز iOS على العربية وافتح الرئيسية ونشاطي والمحادثات — كل الأسعار بأرقام غربية (مثل 150,000 د.ك).",
          "افتح مراجعة فاتورة — يظهر تاريخ الإصدار بأسماء أشهر عربية وأرقام غربية (مثل 5 يوليو 2026).",
          "شغّل formatNumber.spec.ts واختبارات البطاقات — تنجح جميعها بتوقعات الأرقام الغربية.",
        ],
      },
      updatedIn: "feat/company-more-edit-profile",
    },
    {
      id: "mobile-bottom-safe-area-actions",
      title: {
        en: "Bottom sheets and bottom action bars stay clear of the home indicator / navigation bar",
        ar: "النوافذ السفلية وأزرار أسفل الشاشة لا تتداخل مع شريط الهوم / شريط التنقل",
      },
      priority: "P2",
      story: {
        en: "QA bug fix: bottom sheets run edge-to-edge to the bottom of the screen, and most only had a fixed bottom padding, so their action buttons sat on (or under) the iOS home indicator and the Android navigation bar. Every bottom sheet now reserves the device's bottom safe-area inset below its content (SafeBottomSheetView); sheets with a pinned footer (filters, categories, طلب عرض سعر) and fixed bottom bars that ignored the inset (رصيد الحساب, فواتير الخدمات, إضافة تنبيه, طلب عرض سعر) pad the inset plus 16px.",
        ar: "إصلاح بلاغ QA: النوافذ السفلية تمتد حتى أسفل الشاشة، ومعظمها كان بمسافة سفلية ثابتة فقط، فكانت أزرارها فوق (أو تحت) شريط الهوم في iOS وشريط التنقل في Android. الآن تحجز كل نافذة سفلية مسافة الأمان السفلية للجهاز أسفل محتواها (SafeBottomSheetView)؛ والنوافذ ذات الأزرار المثبتة (الفلاتر، التصنيفات، طلب عرض سعر) وأشرطة الأزرار السفلية التي كانت تتجاهلها (رصيد الحساب، فواتير الخدمات، إضافة تنبيه، طلب عرض سعر) تضيف هذه المسافة مع 16px.",
      },
      acceptanceCriteria: {
        en: [
          "On an iPhone with a home indicator and on Android with gesture or 3-button navigation, no bottom-sheet button touches or sits under the indicator / nav bar.",
          "Fixed bottom buttons on رصيد الحساب, فواتير الخدمات, إضافة تنبيه and طلب عرض سعر sit above the indicator, and the last list item isn't hidden behind them.",
        ],
        ar: [
          "على iPhone به شريط هوم وعلى Android بتنقل الإيماءات أو الأزرار الثلاثة، لا يلمس أي زر في نافذة سفلية شريط الهوم/التنقل ولا يقع تحته.",
          "الأزرار الثابتة أسفل رصيد الحساب وفواتير الخدمات وإضافة تنبيه وطلب عرض سعر فوق شريط الهوم، ولا يختفي آخر عنصر في القائمة خلفها.",
        ],
      },
      testScenarios: {
        en: [
          "Open several sheets (حذف الإعلان, الترتيب حسب, تصفية البحث, طلب عرض سعر, تسجيل الخروج) — bottom buttons have clear space above the indicator.",
          "On Android switch to 3-button navigation and repeat — buttons are fully above the nav bar.",
        ],
        ar: [
          "افتح عدة نوافذ (حذف الإعلان، الترتيب حسب، تصفية البحث، طلب عرض سعر، تسجيل الخروج) — الأزرار السفلية بمسافة واضحة فوق شريط الهوم.",
          "على Android فعّل التنقل بالأزرار الثلاثة وكرر — الأزرار بالكامل فوق شريط التنقل.",
        ],
      },
      updatedIn: "feat/company-more-edit-profile",
    },
    {
      id: "mobile-property-host-avatar",
      title: {
        en: "Ad details host card shows the advertiser's photo",
        ar: "بطاقة المعلن في تفاصيل الإعلان تعرض صورة المعلن",
      },
      priority: "P2",
      story: {
        en: "QA bug fix: on an ad's details screen the host card showed an empty grey circle, while the advertiser's profile showed their photo. Individual identities often have no photo of their own — it's stored on the account — and the ad details and favorites endpoints only looked at the identity. They now fall back to the account's photo (and name), the same way chat already does.",
        ar: "إصلاح بلاغ QA: في شاشة تفاصيل الإعلان كانت بطاقة المعلن تعرض دائرة رمادية فارغة، بينما يعرض ملف المعلن صورته. الهويات الفردية غالباً بلا صورة خاصة بها — الصورة محفوظة على الحساب — وكانت واجهتا تفاصيل الإعلان والمفضلة تقرآن الهوية فقط. الآن تستخدمان صورة الحساب (واسمه) عند غيابها، كما تفعل المحادثات.",
      },
      acceptanceCriteria: {
        en: [
          "An individual advertiser with a profile photo shows that photo on the host card of every ad they posted.",
          "A company or office ad still shows the company/office logo, and an individual identity with its own photo shows that photo, not the account's.",
          "The host photo in the favorites list matches the one on the ad details screen.",
        ],
        ar: [
          "المعلن الفرد الذي لديه صورة ملف شخصي تظهر صورته في بطاقة المعلن في كل إعلاناته.",
          "إعلانات الشركات والمكاتب ما زالت تعرض شعار الشركة/المكتب، والهوية الفردية التي لها صورة خاصة تعرض صورتها لا صورة الحساب.",
          "صورة المعلن في قائمة المفضلة مطابقة لصورتها في شاشة تفاصيل الإعلان.",
        ],
      },
      testScenarios: {
        en: [
          "Open an ad posted by an individual who has a profile photo — the host card shows the photo, not a grey circle; tap it and the profile shows the same photo.",
          "Add that ad to favorites and open المفضلة — the host photo is shown.",
          "Open a company ad — the host card still shows the company logo.",
        ],
        ar: [
          "افتح إعلاناً نشره فرد لديه صورة ملف شخصي — تظهر الصورة في بطاقة المعلن لا دائرة رمادية؛ اضغط عليها فيظهر الملف بنفس الصورة.",
          "أضف الإعلان إلى المفضلة وافتح المفضلة — تظهر صورة المعلن.",
          "افتح إعلان شركة — ما زالت البطاقة تعرض شعار الشركة.",
        ],
      },
      updatedIn: "fix/property-host-avatar",
    },
    {
      id: "mobile-details-sheet-instant",
      title: {
        en: "Home feed details sheet opens instantly with the card's data",
        ar: "نافذة تفاصيل العقار في الرئيسية تفتح فوراً ببيانات البطاقة",
      },
      priority: "P2",
      story: {
        en: "QA: tapping a home-feed card (or عرض تفاصيل) opened the تفاصيل العقار sheet on a full-screen spinner until the ad was fetched, although the card already had the photos, price and specs. The sheet now opens straight away with the card's data, and the description, views and address details fill in when the full ad arrives. Reopening an ad uses the cached details, which also makes the full ad page open faster.",
        ar: "بلاغ QA: الضغط على بطاقة في الرئيسية (أو عرض تفاصيل) كان يفتح نافذة تفاصيل العقار على مؤشر تحميل حتى يصل الإعلان، رغم أن البطاقة تحمل الصور والسعر والمواصفات. الآن تفتح النافذة فوراً ببيانات البطاقة، ويكتمل الوصف والمشاهدات وتفاصيل العنوان عند وصول الإعلان كاملاً. وإعادة فتح الإعلان تستخدم التفاصيل المحفوظة، مما يسرّع فتح صفحة الإعلان الكاملة أيضاً.",
      },
      acceptanceCriteria: {
        en: [
          "The sheet never shows the full-screen جاري تحميل التفاصيل spinner when opened from a home-feed card; photos, price, specs and location show immediately.",
          "A small loader sits where the description goes until the full ad arrives, then the description and view count appear.",
          "On the card and list views, مدخول العقار sits at the start (right) of its row, followed by the amount.",
        ],
        ar: [
          "لا تعرض النافذة مؤشر جاري تحميل التفاصيل الكامل عند فتحها من بطاقة في الرئيسية؛ تظهر الصور والسعر والمواصفات والموقع فوراً.",
          "يظهر مؤشر تحميل صغير مكان الوصف حتى يصل الإعلان كاملاً، ثم يظهر الوصف وعدد المشاهدات.",
          "في عرض البطاقات والقائمة، يأتي مدخول العقار في بداية السطر (اليمين) يليه المبلغ.",
        ],
      },
      testScenarios: {
        en: [
          "On a slow network, tap a card in الرئيسية (all/بيع/إيجار/بدل and the horizontal sliders) — the sheet opens with the card's content right away.",
          "Close and reopen the same ad — it opens complete with no loader.",
          "Open an ad with income in both card and list views — the label is on the right and the amount after it.",
        ],
        ar: [
          "على شبكة بطيئة، اضغط بطاقة في الرئيسية (الكل/بيع/إيجار/بدل والقوائم الأفقية) — تفتح النافذة بمحتوى البطاقة فوراً.",
          "أغلق نفس الإعلان وأعد فتحه — يفتح كاملاً دون مؤشر تحميل.",
          "افتح إعلاناً له مدخول في عرض البطاقات والقائمة — العنوان على اليمين والمبلغ بعده.",
        ],
      },
      updatedIn: "fix/property-host-avatar",
    },
    {
      id: "mobile-seller-trust-signals",
      title: {
        en: "Profiles show real rating, activity, sold count and response speed",
        ar: "الملفات تعرض تقييماً ونشاطاً وعدد مباع وسرعة رد حقيقية",
      },
      priority: "P1",
      story: {
        en: "QA: every advertiser profile showed 4.5 stars (214 تقييم), a permanent green نشط الآن, 2 sold and 30 دقيقة response time, even with 0 reviews in the summary below. The individual, company and office profiles, the ad host card and company cards now show only real data: the real rating and count (لا توجد تقييمات بعد when there are none), نشط الآن while the advertiser has the app open, نشط منذ X for up to a week, then nothing, the number of ads deleted as تم البيع, and a response-speed bucket (خلال دقائق / خلال ساعة / خلال ساعات / خلال يوم / أكثر من يوم) once there are at least 3 answered chats.",
        ar: "بلاغ QA: كان كل ملف معلن يعرض 4.5 نجوم (214 تقييم) ونشط الآن باللون الأخضر دائماً و2 مباع وسرعة رد 30 دقيقة، حتى مع 0 تقييمات في الملخص أسفلها. الآن ملفات الأفراد والشركات والمكاتب وبطاقة المعلن وبطاقات الشركات تعرض بيانات حقيقية فقط: التقييم وعدده الحقيقيان (لا توجد تقييمات بعد عند عدم وجودها)، ونشط الآن ما دام المعلن يفتح التطبيق، ونشط منذ X لمدة أسبوع ثم لا شيء، وعدد الإعلانات المحذوفة بسبب تم البيع، وفئة سرعة الرد (خلال دقائق / خلال ساعة / خلال ساعات / خلال يوم / أكثر من يوم) بعد 3 ردود على الأقل.",
      },
      acceptanceCriteria: {
        en: [
          "A profile with no reviews shows لا توجد تقييمات بعد, never 4.5 or 214; with reviews the header matches ملخص التقييم.",
          "نشط الآن shows only while that advertiser's app is open; otherwise نشط منذ X up to 7 days, then no badge.",
          "On a company's or an office's profile, a long name wraps to a second line; نشط منذ X beside it is always whole, never cut at the card's edge.",
          "العقارات المباعة shows the real count (0 for none).",
          "سرعة الرد is hidden until there are 3 answered chats, then shows a bucket, never an invented number.",
          "Company cards and the ad host card hide the star when there are no reviews.",
          "A review can be just the stars: نشر works with the text box empty, and the review shows without an empty comment line.",
          "Typing a review keeps the text and نشر above the keyboard (the sheet grows and the box shrinks to fit).",
        ],
        ar: [
          "الملف بلا تقييمات يعرض لا توجد تقييمات بعد، وليس 4.5 أو 214؛ ومع وجود تقييمات يطابق الرأس ملخص التقييم.",
          "يظهر نشط الآن فقط ما دام تطبيق المعلن مفتوحاً؛ وإلا نشط منذ X حتى 7 أيام، ثم لا شارة.",
          "في ملف الشركة أو المكتب ينتقل الاسم الطويل إلى سطر ثانٍ، ويظهر نشط منذ X بجانبه كاملاً دائماً، ولا يُقطع عند حافة البطاقة.",
          "العقارات المباعة تعرض العدد الحقيقي (0 عند عدم وجودها).",
          "سرعة الرد مخفية حتى 3 ردود على محادثات، ثم تعرض فئة، وليس رقماً مخترعاً.",
          "بطاقات الشركات وبطاقة المعلن تخفي النجمة عند عدم وجود تقييمات.",
          "يمكن أن يكون التقييم بالنجوم فقط: يعمل زر نشر والنص فارغ، ويظهر التقييم دون سطر تعليق فارغ.",
          "عند كتابة التقييم يبقى النص وزر نشر فوق لوحة المفاتيح (تكبر النافذة ويصغر مربع النص ليتسع).",
        ],
      },
      testScenarios: {
        en: [
          "Open the profile of a new advertiser — لا توجد تقييمات بعد, no activity badge, sold 0, no response speed.",
          "On a second device, open the app as that advertiser, then refresh the profile — نشط الآن; close it, wait a few minutes and refresh — نشط منذ X دقيقة.",
          "Leave a review — the header shows the same rating and count as ملخص التقييم.",
          "As the advertiser, delete an ad with تم البيع — العقارات المباعة goes up by 1.",
          "Have the advertiser answer 3 chats within about 10 minutes — سرعة الرد shows خلال دقائق.",
        ],
        ar: [
          "افتح ملف معلن جديد — لا توجد تقييمات بعد، ولا شارة نشاط، والمباعة 0، ولا سرعة رد.",
          "على جهاز ثانٍ افتح التطبيق بحساب ذلك المعلن ثم حدّث الملف — نشط الآن؛ أغلقه وانتظر بضع دقائق وحدّث — نشط منذ X دقيقة.",
          "أضف تقييماً — يعرض الرأس نفس التقييم والعدد كما في ملخص التقييم.",
          "بصفتك المعلن احذف إعلاناً بسبب تم البيع — يزيد العقارات المباعة بواحد.",
          "اجعل المعلن يرد على 3 محادثات خلال 10 دقائق تقريباً — تظهر سرعة الرد خلال دقائق.",
        ],
      },
      updatedIn: "fix/profile-name-overflow",
    },
    {
      id: "mobile-chat-push",
      title: {
        en: "A new chat message sends a push notification",
        ar: "الرسالة الجديدة في المحادثة ترسل إشعاراً",
      },
      priority: "P1",
      story: {
        en: "QA: sending a chat message notified nobody unless the recipient had the app open. Each new message now pushes to the devices currently using the recipient persona, titled with the sender's name and previewing the text (📷 صورة / 🏠 عقار for images and property cards). Tapping it opens the chat. No push goes to the sender, to someone already looking at that chat, to a device on another persona of the same account, or to an account with app notifications turned off, or (with the chat-archive flag on) to someone who archived that chat.",
        ar: "بلاغ QA: إرسال رسالة لم يكن ينبه أحداً إلا إذا كان التطبيق مفتوحاً عند المستلم. الآن كل رسالة جديدة ترسل إشعاراً إلى الأجهزة التي تستخدم هوية المستلم حالياً، بعنوان اسم المرسل ومعاينة للنص (📷 صورة / 🏠 عقار للصور والعقارات). والضغط عليه يفتح المحادثة. لا يُرسل إشعار للمرسل، ولا لمن يشاهد تلك المحادثة الآن، ولا لجهاز على هوية أخرى في نفس الحساب، ولا لحساب أوقف إشعارات التطبيق، ولا لمن أرشف تلك المحادثة (مع تشغيل مفتاح chat-archive).",
      },
      acceptanceCriteria: {
        en: [
          "With the recipient's app in the background or closed, a new message shows a notification with the sender's name and the message preview.",
          "Tapping the notification opens that conversation.",
          "With the app fully closed, tapping the notification starts the app, shows the launch screen, then opens the conversation on top of the home screen; Back returns to home and the user is still signed in.",
          "When the chat came from an ad, the notification names it first: 'عمارة للبيع · هاي'.",
          "No notification while the recipient has that conversation open on screen.",
          "A conversation left open when the app goes to the background does not count as open: the message arrives as a notification (Android kept the connection alive and used to get none), and on return the chat shows it.",
          "The sender never gets a notification for their own message.",
          "A device using a different persona of the recipient's account gets no notification.",
        ],
        ar: [
          "عندما يكون تطبيق المستلم في الخلفية أو مغلقاً، تظهر رسالة جديدة كإشعار باسم المرسل ومعاينة الرسالة.",
          "الضغط على الإشعار يفتح تلك المحادثة.",
          "والتطبيق مغلق تماماً: الضغط على الإشعار يشغّل التطبيق ويعرض شاشة البدء ثم يفتح المحادثة فوق الشاشة الرئيسية؛ والرجوع يعيد إلى الرئيسية والمستخدم ما زال مسجلاً.",
          "إذا بدأت المحادثة من إعلان، يذكره الإشعار أولاً: 'عمارة للبيع · هاي'.",
          "لا يظهر إشعار ما دام المستلم يفتح تلك المحادثة على الشاشة.",
          "المحادثة التي تُركت مفتوحة عند انتقال التطبيق إلى الخلفية لا تُعد مفتوحة: تصل الرسالة كإشعار (كان Android يُبقي الاتصال فلا يصله شيء)، وعند العودة تظهر الرسالة في المحادثة.",
          "لا يتلقى المرسل إشعاراً برسالته.",
          "الجهاز الذي يستخدم هوية أخرى في حساب المستلم لا يتلقى إشعاراً.",
        ],
      },
      testScenarios: {
        en: [
          "Two devices: put B's app in the background, send 'هاي' from A — B shows 'A's name / هاي'; tap it — the chat opens.",
          "With the chat open on B, send from A — the message appears, no notification.",
          "Android: open the chat on B, press Home (and again with the screen locked), send from A — B gets the notification; reopen the app — the message is in the chat.",
          "iPhone: swipe the app away, send from A, tap the notification on B — the chat opens with its messages; press Back — home, signed in; close and reopen the app — still signed in.",
          "Send an image and a property card — B's notifications say 📷 صورة and 🏠 عقار.",
          "Turn off app notifications on B's account, send again — no notification.",
        ],
        ar: [
          "جهازان: ضع تطبيق B في الخلفية وأرسل 'هاي' من A — يظهر على B إشعار 'اسم A / هاي'؛ اضغطه — تفتح المحادثة.",
          "والمحادثة مفتوحة على B، أرسل من A — تظهر الرسالة دون إشعار.",
          "Android: افتح المحادثة على B واضغط زر الرئيسية (ومرة أخرى والشاشة مقفلة)، وأرسل من A — يصل الإشعار إلى B؛ أعد فتح التطبيق — الرسالة في المحادثة.",
          "iPhone: أغلق التطبيق بالسحب، وأرسل من A، واضغط الإشعار على B — تُفتح المحادثة برسائلها؛ اضغط رجوع — الرئيسية وأنت مسجل؛ أغلق التطبيق وافتحه — ما زلت مسجلاً.",
          "أرسل صورة وبطاقة عقار — تقول إشعارات B 📷 صورة و 🏠 عقار.",
          "أوقف إشعارات التطبيق في حساب B وأرسل مجدداً — لا يظهر إشعار.",
        ],
      },
      updatedIn: "fix/chat-push-while-backgrounded",
    },
    {
      id: "mobile-chat-unavailable-user",
      title: {
        en: "A chat with a deleted, suspended or blocked account is read-only",
        ar: "المحادثة مع حساب محذوف أو معلّق أو محظور للقراءة فقط",
      },
      priority: "P1",
      story: {
        en: "QA: when the other person's account was deleted, deactivated or banned, the chat looked normal and messages could still be typed; they failed or went nowhere. The chat now says so: in place of the message field a notice reads 'هذا المستخدم لم يعد متاحاً' with 'لا يمكن إرسال رسائل جديدة في هذه المحادثة.' The earlier messages stay readable, the header shows no 'متصل' or 'يكتب الان...', and there is no +, microphone or send button. The notice is the same for all three cases, so it never says which. It comes from the server's `otherUser.isAvailable`; the notice appears once the API with that field is deployed.",
        ar: "بلاغ QA: حين يُحذف حساب الطرف الآخر أو يُعطَّل أو يُحظر كانت المحادثة تبدو عادية ويمكن كتابة الرسائل، فتفشل أو لا تصل لأحد. الآن تذكر المحادثة ذلك: مكان حقل الرسالة يظهر تنبيه 'هذا المستخدم لم يعد متاحاً' مع 'لا يمكن إرسال رسائل جديدة في هذه المحادثة.' وتبقى الرسائل السابقة مقروءة، ولا تعرض الترويسة 'متصل' ولا 'يكتب الان...'، ولا يوجد زر + ولا ميكروفون ولا إرسال. التنبيه واحد للحالات الثلاث فلا يذكر أيها. ومصدره `otherUser.isAvailable` من الخادم؛ ويظهر التنبيه بعد نشر الـ API الذي يحمل هذا الحقل.",
      },
      acceptanceCriteria: {
        en: [
          "Other account deleted: the chat opens with its history and the notice; nothing can be typed or attached.",
          "Other account suspended by its owner or by an admin, or blocked: same notice.",
          "When a suspended account comes back, reopening the chat shows the message field again.",
          "An available account: the chat is unchanged, with its message field.",
        ],
        ar: [
          "حساب الطرف الآخر محذوف: تُفتح المحادثة بسجلها والتنبيه؛ ولا يمكن الكتابة ولا الإرفاق.",
          "حساب الطرف الآخر معلّق من صاحبه أو من الإدارة، أو محظور: التنبيه نفسه.",
          "حين يعود الحساب المعلّق تعرض المحادثة حقل الرسالة من جديد عند فتحها.",
          "الحساب المتاح: المحادثة كما هي بحقل الرسالة.",
        ],
      },
      testScenarios: {
        en: [
          "A and B chat; block B from the admin portal; A opens the chat — notice, no field. Unblock B; A reopens — the field is back.",
          "B deactivates their own account; A opens the chat — notice.",
          "B deletes their account; A opens the chat — the old messages and the notice.",
        ],
        ar: [
          "A و B يتحادثان؛ احظر B من بوابة الإدارة؛ يفتح A المحادثة — تنبيه بلا حقل. ألغِ الحظر؛ يعيد A الفتح — يعود الحقل.",
          "B يعطّل حسابه بنفسه؛ يفتح A المحادثة — تنبيه.",
          "B يحذف حسابه؛ يفتح A المحادثة — الرسائل القديمة والتنبيه.",
        ],
      },
      updatedIn: "feat/chat-unavailable-user",
    },
    {
      id: "mobile-identity-contact-phone",
      title: {
        en: "Each persona can use the account's phone or its own verified number",
        ar: "كل هوية تستخدم رقم الحساب أو رقمها الخاص الموثّق",
      },
      priority: "P1",
      story: {
        en: "In the edit profile of an individual, company or office there's a box 'استخدم رقم هاتف الحساب للتواصل مع هذه الهوية' (ticked by default, today's behaviour). Unticked, the persona gets its own number (e.g. a company's line): it's proven with an SMS code, then becomes what people call on that persona's ads and profile. Ticking it again goes back to the account's number; the verified own number is kept for later. New ads start with the persona's contact number in the phone field (never a made-up number).",
        ar: "في تعديل الملف الشخصي للفرد أو الشركة أو المكتب يوجد مربع 'استخدم رقم هاتف الحساب للتواصل مع هذه الهوية' (محدد افتراضياً كما الآن). عند إلغاء تحديده تحصل الهوية على رقمها الخاص (مثل خط الشركة): يُوثّق برمز SMS ثم يصبح الرقم الذي يتصل به الناس في إعلانات تلك الهوية وملفها. وتحديده مجدداً يعيدها إلى رقم الحساب مع حفظ الرقم الخاص الموثّق للاحقاً. والإعلانات الجديدة تبدأ برقم تواصل الهوية في حقل الهاتف (وليس رقماً مخترعاً).",
      },
      acceptanceCriteria: {
        en: [
          "The box is ticked by default and shows the account's number.",
          "Unticked, a new number must pass the SMS code before it's used; until then the account's number stays in use.",
          "After verifying, the persona's ads and profile call the new number; the account's sign-in phone is unchanged.",
          "Ticking the box returns to the account's number; unticking again reuses the verified own number with no new code.",
          "The office and company forms no longer pre-fill made-up numbers (58094586 / 60468839).",
        ],
        ar: [
          "المربع محدد افتراضياً ويعرض رقم الحساب.",
          "عند إلغاء التحديد يجب أن يجتاز الرقم الجديد رمز SMS قبل استخدامه؛ وحتى ذلك الحين يبقى رقم الحساب مستخدماً.",
          "بعد التوثيق تتصل إعلانات الهوية وملفها بالرقم الجديد؛ ويبقى رقم تسجيل الدخول للحساب كما هو.",
          "تحديد المربع يعيد رقم الحساب؛ وإلغاء تحديده مجدداً يستخدم الرقم الخاص الموثّق دون رمز جديد.",
          "نماذج المكتب والشركة لم تعد تملأ أرقاماً مخترعة مسبقاً (58094586 / 60468839).",
        ],
      },
      testScenarios: {
        en: [
          "As a company, untick the box, enter a new mobile number, verify the SMS code — the company profile's call button dials it.",
          "Enter a wrong code — nothing changes; the account's number is still used.",
          "Tick the box again — the profile calls the account's number.",
          "Start a new ad as that company — the phone field already holds its contact number.",
        ],
        ar: [
          "كشركة ألغِ تحديد المربع وأدخل رقم جوال جديداً ووثّقه برمز SMS — زر الاتصال في ملف الشركة يتصل به.",
          "أدخل رمزاً خاطئاً — لا يتغير شيء ويبقى رقم الحساب مستخدماً.",
          "حدد المربع مجدداً — يتصل الملف برقم الحساب.",
          "ابدأ إعلاناً جديداً بهذه الشركة — حقل الهاتف يحمل رقم تواصلها مسبقاً.",
        ],
      },
      updatedIn: "feat/identity-contact-phone",
    },
    {
      id: "mobile-no-whatsapp-business",
      title: {
        en: "Companies and offices use phone or chat only: no WhatsApp to them or from them",
        ar: "الشركات والمكاتب بالهاتف أو المحادثة فقط: لا واتساب إليها ولا منها",
      },
      priority: "P2",
      story: {
        en: "WhatsApp is only between individuals. Nobody can WhatsApp a company or office: their edit profile has no رقم الواتساب field, and their ads (details sheet and full page, even an ad carrying its own number) and their profile page show only call and in-app chat. A company or office doesn't use WhatsApp either: signed in as one, no WhatsApp button shows anywhere, including an individual's ad or profile and the client card in a request's details. Individuals keep WhatsApp with each other. An ad with no number shows 'لا يوجد رقم هاتف متاح لهذا الإعلان' instead of dialing a made-up number. The rule lives in canUseWhatsapp (shared/utils/helpers/contact.ts).",
        ar: "الواتساب بين الأفراد فقط. لا يمكن مراسلة شركة أو مكتب بالواتساب: لا يوجد حقل رقم الواتساب في تعديل ملفها، وإعلاناتها (النافذة والصفحة الكاملة، حتى الإعلان الذي يحمل رقماً خاصاً) وصفحة ملفها تعرض الاتصال والمحادثة داخل التطبيق فقط. والشركة أو المكتب لا يستخدمان الواتساب أيضاً: عند الدخول بهما لا يظهر زر واتساب في أي مكان، بما في ذلك إعلان فرد أو ملفه وبطاقة العميل في تفاصيل الطلب. ويبقى الواتساب للأفراد فيما بينهم. والإعلان بلا رقم يعرض 'لا يوجد رقم هاتف متاح لهذا الإعلان' بدل الاتصال برقم مخترع. القاعدة في canUseWhatsapp (shared/utils/helpers/contact.ts).",
      },
      acceptanceCriteria: {
        en: [
          "Company and office edit profiles have no رقم الواتساب field.",
          "A company's or office's ad shows call + chat only, in both the details sheet and the full ad page.",
          "An individual's ad still shows call + WhatsApp + chat to another individual (or a signed-out visitor).",
          "A company's or office's profile page shows call + chat only.",
          "Signed in as a company or office: no WhatsApp on any ad, any profile, or a request's client card (تفاصيل الطلب shows chat + call).",
        ],
        ar: [
          "لا يوجد حقل رقم الواتساب في تعديل ملف الشركة أو المكتب.",
          "إعلان الشركة أو المكتب يعرض الاتصال والمحادثة فقط في النافذة وفي صفحة الإعلان الكاملة.",
          "إعلان الفرد ما زال يعرض الاتصال والواتساب والمحادثة لفرد آخر (أو زائر غير مسجّل).",
          "صفحة ملف الشركة أو المكتب تعرض الاتصال والمحادثة فقط.",
          "عند الدخول كشركة أو مكتب: لا واتساب في أي إعلان أو ملف أو بطاقة عميل في تفاصيل الطلب (تعرض المحادثة والاتصال).",
        ],
      },
      testScenarios: {
        en: [
          "Open an office's ad from Home — no WhatsApp button; call and chat work.",
          "Open an individual's ad — the WhatsApp button is there.",
          "Open a company's edit profile — no WhatsApp field.",
          "As a company, open a request's details — the client card has chat and call, no WhatsApp.",
          "As a company, open an individual's ad and profile — no WhatsApp button.",
        ],
        ar: [
          "افتح إعلان مكتب من الرئيسية — لا يوجد زر واتساب؛ والاتصال والمحادثة يعملان.",
          "افتح إعلان فرد — زر الواتساب موجود.",
          "افتح تعديل ملف شركة — لا يوجد حقل واتساب.",
          "كشركة، افتح تفاصيل طلب — بطاقة العميل فيها المحادثة والاتصال بلا واتساب.",
          "كشركة، افتح إعلان فرد وملفه — لا يوجد زر واتساب.",
        ],
      },
      updatedIn: "fix/business-no-whatsapp",
    },
    {
      id: "mobile-chat-list-preview-alignment",
      title: {
        en: "محادثاتي: the last-message preview sits on the right, under the name",
        ar: "محادثاتي: معاينة آخر رسالة على اليمين تحت الاسم",
      },
      priority: "P2",
      story: {
        en: "QA bug fix: in the chat list the last-message preview ('بدء المحادثة', 'هندسه'…) was pushed to the left edge while the name and the property tag were on the right. It now starts on the right, directly under the name; the time and the read ticks / unread badge stay on the left.",
        ar: "إصلاح بلاغ QA: في قائمة المحادثات كانت معاينة آخر رسالة ('بدء المحادثة' و'هندسه'…) مدفوعة إلى الحافة اليسرى بينما الاسم ووسم العقار على اليمين. الآن تبدأ من اليمين مباشرة تحت الاسم؛ ويبقى الوقت وعلامات القراءة/شارة غير المقروء على اليسار.",
      },
      acceptanceCriteria: {
        en: [
          "Each row's preview text starts on the right edge, under the name (and the property tag when there is one).",
          "The time stays on the left of the name line; the ticks or unread badge stay on the left of the preview line.",
          "Long previews are cut with … on the left side.",
          "The unread number sits in the middle of its red circle, fully visible (1, 2, 9+), on iPhone and Android; the circle touches neither the name nor the preview, and a long name is cut with … on its own line.",
        ],
        ar: [
          "نص المعاينة في كل صف يبدأ من الحافة اليمنى تحت الاسم (ووسم العقار إن وُجد).",
          "يبقى الوقت يسار سطر الاسم؛ وتبقى العلامات أو شارة غير المقروء يسار سطر المعاينة.",
          "المعاينات الطويلة تُقطع بـ … من الجهة اليسرى.",
          "رقم غير المقروء في منتصف دائرته الحمراء وظاهر كاملاً (1، 2، 9+) في iPhone و Android؛ والدائرة لا تلامس الاسم ولا المعاينة، والاسم الطويل يُقطع بـ … في سطره.",
        ],
      },
      testScenarios: {
        en: [
          "Open محادثاتي with a chat that has a short message and one with a property tag — both previews line up under the name on the right.",
          "iPhone: receive 2 messages, then more than 9, in a chat whose other person has a long name — the badge shows 2 then 9+, centred, and the name is not covered.",
        ],
        ar: [
          "افتح محادثاتي بمحادثة برسالة قصيرة وأخرى بوسم عقار — تصطف المعاينتان تحت الاسم على اليمين.",
          "iPhone: استقبل رسالتين ثم أكثر من 9 في محادثة مع شخص اسمه طويل — تعرض الشارة 2 ثم 9+ في المنتصف، والاسم غير مغطى.",
        ],
      },
      updatedIn: "fix/chat-list-unread-badge",
    },
    {
      id: "mobile-status-bar-icons",
      title: {
        en: "The clock and system icons stay visible at the top of every screen",
        ar: "الساعة وأيقونات النظام تبقى ظاهرة أعلى كل شاشة",
      },
      priority: "P1",
      story: {
        en: "QA (Samsung A36): the status bar was white with white time, battery and signal icons, so they could not be seen. The app's screens are light whatever the phone's theme, but with the phone in dark mode Android drew light icons. The app now asks for dark icons everywhere; the dark screens (the launch screen and the full-screen photo viewer) ask for light icons while they are open.",
        ar: "بلاغ QA (Samsung A36): كان شريط الحالة أبيض وأيقونات الوقت والبطارية والإشارة بيضاء فلا تُرى. شاشات التطبيق فاتحة أياً كان مظهر الهاتف، لكن مع الوضع الداكن في الهاتف كان Android يرسم أيقونات فاتحة. يطلب التطبيق الآن أيقونات داكنة في كل مكان؛ والشاشات الداكنة (شاشة البدء وعارض الصور بملء الشاشة) تطلب أيقونات فاتحة ما دامت مفتوحة.",
      },
      acceptanceCriteria: {
        en: [
          "With the phone in dark mode and in light mode, the time, battery and signal icons are dark and readable on the home, chats, activity, more, ad details and settings screens, on Android and iPhone.",
          "On the dark-blue launch screen and in the full-screen photo viewer the icons are light; closing the viewer brings back dark icons.",
          "Nothing else about the top of the screens changes: headers keep their place below the status bar.",
        ],
        ar: [
          "مع الوضع الداكن والوضع الفاتح في الهاتف تكون أيقونات الوقت والبطارية والإشارة داكنة ومقروءة في الرئيسية والمحادثات ونشاطي والمزيد وتفاصيل الإعلان والإعدادات، في Android و iPhone.",
          "في شاشة البدء الكحلية وفي عارض الصور بملء الشاشة تكون الأيقونات فاتحة؛ وإغلاق العارض يعيد الأيقونات الداكنة.",
          "لا يتغير شيء آخر أعلى الشاشات: تبقى الترويسات في مكانها تحت شريط الحالة.",
        ],
      },
      testScenarios: {
        en: [
          "Android, phone set to dark mode: open the app and walk through the tabs — the clock is readable on every screen.",
          "Open an ad's photo full screen, then close it — light icons over the photo, dark icons after.",
          "Repeat with the phone in light mode, and on an iPhone in dark mode.",
        ],
        ar: [
          "Android والهاتف في الوضع الداكن: افتح التطبيق وتنقّل بين التبويبات — الساعة مقروءة في كل شاشة.",
          "افتح صورة إعلان بملء الشاشة ثم أغلقها — أيقونات فاتحة فوق الصورة وداكنة بعدها.",
          "كرّر والهاتف في الوضع الفاتح، وعلى iPhone في الوضع الداكن.",
        ],
      },
      updatedIn: "fix/android-status-bar-icons",
    },
    {
      id: "mobile-tab-bar-above-system-bar",
      title: {
        en: "The bottom tab bar sits above Android's navigation bar",
        ar: "شريط التبويبات السفلي فوق شريط التنقل في Android",
      },
      priority: "P1",
      story: {
        en: "QA (Galaxy A36): Android's own navigation bar (the gesture line or the 3 buttons) drew over the app's bottom tabs. The app draws edge to edge, and the tab bar kept a fixed 16px under its tabs. It now keeps the navigation bar's real height there (at least 16px), so the tabs and the + button sit above it; the navy bar still runs to the bottom edge behind it. Lists on the tab screens leave the same extra room so their last item isn't hidden.",
        ar: "بلاغ QA (Galaxy A36): كان شريط التنقل الخاص بـ Android (خط الإيماءات أو الأزرار الثلاثة) يُرسم فوق تبويبات التطبيق السفلية. التطبيق يُرسم على كامل الشاشة، وكان شريط التبويبات يترك 16px ثابتة تحت التبويبات. الآن يترك الارتفاع الحقيقي لشريط التنقل (16px على الأقل)، فتكون التبويبات وزر + فوقه؛ ويبقى الشريط الكحلي ممتداً إلى أسفل الشاشة خلفه. والقوائم في شاشات التبويبات تترك المسافة نفسها كي لا يختفي آخر عنصر.",
      },
      acceptanceCriteria: {
        en: [
          "Android with 3-button navigation and with gesture navigation: the tab icons, their labels and the + button are fully above the system bar and can be tapped; nothing overlaps.",
          "The last item of the home, activity, chats and more screens can be scrolled into view above the tab bar.",
          "iPhone is unchanged.",
        ],
        ar: [
          "Android بأزرار التنقل الثلاثة وبالإيماءات: أيقونات التبويبات وأسماؤها وزر + فوق شريط النظام كاملة ويمكن الضغط عليها؛ ولا يوجد تداخل.",
          "يمكن تمرير آخر عنصر في الرئيسية ونشاطي والمحادثات والمزيد ليظهر فوق شريط التبويبات.",
          "لا تغيير في iPhone.",
        ],
      },
      testScenarios: {
        en: [
          "Galaxy A36: switch the phone between gesture navigation and the 3 buttons (Settings > Display > Navigation bar) and look at the tab bar on the individual, company and office accounts.",
        ],
        ar: [
          "Galaxy A36: بدّل الهاتف بين التنقل بالإيماءات والأزرار الثلاثة (الإعدادات > الشاشة > شريط التنقل) وانظر إلى شريط التبويبات في حسابات الفرد والشركة والمكتب.",
        ],
      },
      updatedIn: "fix/android-tab-bar-insets",
    },
    {
      id: "mobile-image-viewer",
      title: {
        en: "Photos open full screen with swipe and zoom",
        ar: "الصور تفتح بملء الشاشة مع التنقل والتكبير",
      },
      priority: "P2",
      story: {
        en: "Tapping a photo opens it full screen: on the ad page, in the تفاصيل العقار sheet, on a company's معرض الأعمال project (all of that project's photos) and in chat (all of the conversation's images). Swipe between photos with an 'n / total' counter; pinch (up to 4x) or double-tap to zoom in and out at the touched point, pan while zoomed; swipe down or ✕ (or Android back) to close; tap once to hide the top bar. The company gallery no longer shows stock projects: a company with none shows 'لا توجد أعمال في المعرض بعد'.",
        ar: "الضغط على صورة يفتحها بملء الشاشة: في صفحة الإعلان، وفي نافذة تفاصيل العقار، وفي مشروع ضمن معرض الأعمال للشركة (كل صور المشروع)، وفي المحادثة (كل صور المحادثة). تنقّل بين الصور مع عدّاد 'n / الإجمالي'؛ قرّب أو بعّد بإصبعين (حتى 4x) أو بالضغط المزدوج عند النقطة الملموسة، وحرّك الصورة أثناء التكبير؛ اسحب للأسفل أو ✕ (أو زر الرجوع في Android) للإغلاق؛ وضغطة واحدة تخفي الشريط العلوي. ولم يعد معرض الشركة يعرض مشاريع وهمية: الشركة بلا مشاريع تعرض 'لا توجد أعمال في المعرض بعد'.",
      },
      acceptanceCriteria: {
        en: [
          "Tapping any photo in the four places opens the viewer at that photo, with the right counter.",
          "Pinch and double-tap zoom in and out; a zoomed photo can be moved but not past its edges; swiping to another photo resets the zoom.",
          "Swipe down (not zoomed), ✕ or Android back closes the viewer.",
          "The photo is visible as soon as the viewer has opened, with no swipe needed; while a photo is still downloading a spinner shows in its place, never a plain black screen.",
          "While the viewer fades in, the tapped photo already shows; swiping works once it's fully open (about half a second).",
          "The no-image placeholder doesn't open the viewer.",
          "The company gallery shows only real projects, or the empty message.",
        ],
        ar: [
          "الضغط على أي صورة في الأماكن الأربعة يفتح العارض عند تلك الصورة بالعدّاد الصحيح.",
          "التكبير بإصبعين والضغط المزدوج يقرّبان ويبعّدان؛ ويمكن تحريك الصورة المكبّرة دون تجاوز حوافها؛ والانتقال لصورة أخرى يعيد التكبير.",
          "السحب للأسفل (دون تكبير) أو ✕ أو زر الرجوع في Android يغلق العارض.",
          "تظهر الصورة فور فتح العارض دون حاجة إلى سحب؛ وأثناء تنزيل الصورة يظهر مؤشر تحميل مكانها، لا شاشة سوداء فارغة.",
          "أثناء ظهور العارض تظهر الصورة المضغوطة مباشرة، ويعمل السحب بعد اكتمال فتحه (نحو نصف ثانية).",
          "الصورة البديلة عند عدم وجود صور لا تفتح العارض.",
          "معرض الشركة يعرض المشاريع الحقيقية فقط أو رسالة عدم وجودها.",
        ],
      },
      testScenarios: {
        en: [
          "Open the 250,000 building ad, tap the second photo — full screen at '2 / n'; swipe through; pinch in, pan, double-tap out; swipe down to close.",
          "From the home feed, open تفاصيل العقار and tap a photo — same viewer.",
          "iPhone (15 and X): open several ads in turn and tap the first photo of each, then a middle one — every time the photo shows without swiping, at the right counter. Close and reopen the viewer several times on the same ad.",
          "Open a company with projects → معرض الأعمال → tap a project with several photos — '1 / n' over that project's photos.",
          "In a chat with images, tap one — the viewer opens on it and swipes to the conversation's other images.",
        ],
        ar: [
          "افتح إعلان العمارة بـ 250,000 واضغط الصورة الثانية — بملء الشاشة عند '2 / n'؛ تنقّل؛ كبّر بإصبعين وحرّك ثم بعّد بضغط مزدوج؛ واسحب للأسفل للإغلاق.",
          "من الرئيسية افتح تفاصيل العقار واضغط صورة — نفس العارض.",
          "iPhone (15 وX): افتح عدة إعلانات بالتتابع واضغط الصورة الأولى في كل منها ثم صورة في الوسط — تظهر الصورة كل مرة دون سحب وبالعدّاد الصحيح. أغلق العارض وافتحه عدة مرات في الإعلان نفسه.",
          "افتح شركة لها مشاريع ← معرض الأعمال ← اضغط مشروعاً بعدة صور — '1 / n' لصور ذلك المشروع.",
          "في محادثة فيها صور اضغط إحداها — يفتح العارض عليها ويتنقّل بين صور المحادثة الأخرى.",
        ],
      },
      updatedIn: "fix/image-viewer-black",
    },
    {
      id: "mobile-property-card-price-swipe",
      title: {
        en: "Listing card: undisclosed price and swipe-safe photos",
        ar: "بطاقة العقار: السعر غير معلن وتمرير الصور دون فتح التفاصيل",
      },
      priority: "P2",
      story: {
        en: "A listing card with no price shows 'السعر غير معلن' instead of a lone 'د.ك'. Swiping the card's photos moves between photos and no longer opens the details sheet; only a tap opens it.",
        ar: "بطاقة العقار بدون سعر تعرض 'السعر غير معلن' بدل 'د.ك' وحدها. تمرير صور البطاقة ينتقل بين الصور ولا يفتح نافذة التفاصيل؛ الضغط فقط هو ما يفتحها.",
      },
      acceptanceCriteria: {
        en: [
          "A card whose price is empty or 0 shows 'السعر غير معلن' and no currency.",
          "A card with a price still shows the number and 'د.ك'.",
          "Swiping the photos never opens the details sheet; tapping the card does.",
        ],
        ar: [
          "البطاقة التي سعرها فارغ أو 0 تعرض 'السعر غير معلن' بدون العملة.",
          "البطاقة التي لها سعر ما زالت تعرض الرقم و'د.ك'.",
          "تمرير الصور لا يفتح نافذة التفاصيل أبداً، والضغط على البطاقة يفتحها.",
        ],
      },
      testScenarios: {
        en: [
          "Open the home feed, find the ad with no price — it reads 'السعر غير معلن'.",
          "On a card with several photos, swipe quickly and slowly — photos change and no sheet opens; tap the card — the sheet opens.",
        ],
        ar: [
          "افتح الرئيسية وابحث عن إعلان بلا سعر — يظهر 'السعر غير معلن'.",
          "على بطاقة بعدة صور مرّر بسرعة وببطء — تتغير الصور ولا تُفتح النافذة؛ اضغط البطاقة — تُفتح النافذة.",
        ],
      },
      updatedIn: "fix/property-card-price-swipe",
    },
    {
      id: "mobile-chat-reply-and-options",
      title: {
        en: "Reply to a message (swipe right) and long-press options",
        ar: "الرد على رسالة (السحب لليمين) وخيارات الضغط المطوّل",
      },
      priority: "P1",
      story: {
        en: "Like WhatsApp: swipe a message to the right (or long-press → رد) to reply to it. A 'الرد على …' bar shows above the input with ✕ to cancel; the sent reply shows the quoted message on top (name: أنت or the other person), and tapping the quote jumps to the original and tints it briefly. A quoted message that was deleted shows 'رسالة محذوفة'. Long-pressing a message opens رد / نسخ (text only) / حذف لدي, which removes it on your side only; the other person still sees it.",
        ar: "مثل الواتساب: اسحب الرسالة لليمين (أو اضغط مطولاً ← رد) للرد عليها. يظهر شريط 'الرد على …' فوق حقل الكتابة مع ✕ للإلغاء؛ ويظهر الرد المرسل وفوقه الرسالة المقتبسة (الاسم: أنت أو الطرف الآخر)، والضغط على الاقتباس ينتقل إلى الرسالة الأصلية ويلوّنها لحظة. والرسالة المقتبسة المحذوفة تظهر 'رسالة محذوفة'. والضغط المطوّل على رسالة يفتح رد / نسخ (للنص فقط) / حذف لدي، الذي يحذفها من جهتك فقط ويبقيها عند الطرف الآخر.",
      },
      acceptanceCriteria: {
        en: [
          "Swiping a message to the right past the reply icon starts a reply (with a light vibration); swiping left or scrolling doesn't.",
          "The reply is quoted on both phones, with the right name; tapping the quote jumps to the original.",
          "نسخ copies the text; حذف لدي removes the message on this side only and survives reopening the chat.",
          "A message still sending can't be replied to or deleted yet.",
          "Under a one-word reply the quote keeps a readable width; the quoted name stays on one line.",
        ],
        ar: [
          "سحب الرسالة لليمين بعد أيقونة الرد يبدأ الرد (مع اهتزاز خفيف)؛ والسحب لليسار أو التمرير لا يبدأه.",
          "يظهر الاقتباس على الهاتفين بالاسم الصحيح؛ والضغط عليه ينتقل إلى الرسالة الأصلية.",
          "نسخ ينسخ النص؛ وحذف لدي يحذف الرسالة من هذه الجهة فقط ويبقى بعد إعادة فتح المحادثة.",
          "الرسالة قيد الإرسال لا يمكن الرد عليها أو حذفها بعد.",
          "تحت رد من كلمة واحدة يحتفظ الاقتباس بعرض مقروء، ويبقى الاسم المقتبس في سطر واحد.",
        ],
      },
      testScenarios: {
        en: [
          "Two devices: on A swipe B's message right, type and send — both see the quote; on A tap the quote — it jumps to B's message.",
          "Long-press your own text message → نسخ, paste elsewhere — same text.",
          "Long-press a message → حذف لدي — gone on A, still on B; reopen the chat on A — still gone.",
        ],
        ar: [
          "جهازان: على A اسحب رسالة B لليمين واكتب وأرسل — يرى الطرفان الاقتباس؛ وعلى A اضغط الاقتباس — ينتقل إلى رسالة B.",
          "اضغط مطولاً على رسالتك النصية ← نسخ، والصق في مكان آخر — النص نفسه.",
          "اضغط مطولاً على رسالة ← حذف لدي — تختفي على A وتبقى على B؛ أعد فتح المحادثة على A — ما زالت محذوفة.",
        ],
      },
      updatedIn: "fix/reply-quote-width",
    },
    {
      id: "mobile-chat-attachments",
      title: {
        en: "Send photos, camera shots and documents in chat",
        ar: "إرسال الصور والكاميرا والمستندات في المحادثة",
      },
      priority: "P1",
      story: {
        en: "In a chat, + swaps the keyboard for an attachment panel of the same height, like WhatsApp (the + becomes a keyboard icon to switch back; tapping the text field also brings the keyboard back): الصور (up to 10 at once) / الكاميرا / مستند (PDF, Word, Excel). A preview shows the picked files to remove any and add an optional caption, then إرسال. The bubble appears at once with upload progress; on failure it shows 'تعذر الإرسال · إعادة المحاولة'. Photos show as one large image or a grid (+N beyond 4) and open in the full-screen viewer; a document shows as a card (type, name, size) and opens the phone's preview/share sheet. Files are private: only the two people in the chat can open them, through links that expire after 15 minutes and are renewed automatically. The chats list and the push show '📷 صورة', '📷 3 صور' or '📎 file name'.",
        ar: "في المحادثة، + يستبدل لوحة المفاتيح بلوحة مرفقات بنفس الارتفاع مثل الواتساب (يتحول + إلى أيقونة لوحة مفاتيح للرجوع، والضغط على حقل الكتابة يعيد لوحة المفاتيح أيضاً): الصور (حتى 10 مرة واحدة) / الكاميرا / مستند (PDF و Word و Excel). تظهر معاينة للملفات المختارة لإزالة أي منها وإضافة تعليق اختياري، ثم إرسال. تظهر الرسالة فوراً مع نسبة الرفع؛ وعند الفشل تظهر 'تعذر الإرسال · إعادة المحاولة'. تظهر الصور كصورة كبيرة أو شبكة (+N بعد 4) وتفتح في العارض بملء الشاشة؛ ويظهر المستند كبطاقة (النوع والاسم والحجم) ويفتح في معاينة/مشاركة الهاتف. الملفات خاصة: لا يفتحها إلا طرفا المحادثة، عبر روابط تنتهي بعد 15 دقيقة وتُجدد تلقائياً. وتظهر في قائمة المحادثات والإشعار '📷 صورة' أو '📷 3 صور' أو '📎 اسم الملف'.",
      },
      acceptanceCriteria: {
        en: [
          "Photos up to 10 MB each and documents up to 20 MB; more than 10 files, a bigger file or another type (zip, video) is refused with a clear message.",
          "Several photos sent together are one message, shown as a grid on both phones; a caption shows under them.",
          "A failed upload stays as a bubble with retry; retrying sends it once.",
          "A chat file's link doesn't open for anyone outside the chat, and the raw storage address is denied.",
          "Replying to a message while attaching quotes it on the sent attachment.",
          "A sent file's bubble appears at once with its progress and stays on screen until it is sent: it never disappears in between, also when the chat reloads after coming back from the file picker (Android), and it turns into the sent message in place, without a flicker.",
          "A failed send keeps its bubble with retry when the chat reloads.",
          "الكاميرا takes a photo or records a video (up to 2 minutes): iPhone with the camera's own photo/video switch, Android after choosing «التقاط صورة» or «تسجيل فيديو». A recorded video is sent as a video, like one from فيديو.",
        ],
        ar: [
          "الصور حتى 10 ميجابايت لكل صورة والمستندات حتى 20 ميجابايت؛ وأكثر من 10 ملفات أو ملف أكبر أو نوع آخر (zip، فيديو) يُرفض برسالة واضحة.",
          "الصور المرسلة معاً رسالة واحدة تظهر كشبكة على الهاتفين، والتعليق يظهر تحتها.",
          "الرفع الفاشل يبقى كرسالة مع إعادة المحاولة، وإعادة المحاولة ترسلها مرة واحدة.",
          "رابط ملف المحادثة لا يفتح لأي شخص خارجها، وعنوان التخزين المباشر مرفوض.",
          "الرد على رسالة أثناء الإرفاق يظهر الاقتباس على المرفق المرسل.",
          "فقاعة الملف المرسل تظهر فوراً بتقدّم الرفع وتبقى على الشاشة حتى يُرسل: لا تختفي في الأثناء، حتى حين تُعاد تحميل المحادثة بعد العودة من منتقي الملفات (Android)، وتتحول إلى الرسالة المرسلة في مكانها دون وميض.",
          "الإرسال الفاشل يحتفظ بفقاعته مع إعادة المحاولة عند إعادة تحميل المحادثة.",
          "الكاميرا تلتقط صورة أو تسجّل فيديو (حتى دقيقتين): على iPhone بزر صورة/فيديو في الكاميرا نفسها، وعلى Android بعد اختيار «التقاط صورة» أو «تسجيل فيديو». والفيديو المسجّل يُرسل كفيديو، مثل المختار من فيديو.",
        ],
      },
      testScenarios: {
        en: [
          "Two devices: on A send 3 gallery photos with a caption — B sees a grid and the caption, gets the push '📷 3 صور'; tap a photo — viewer opens, swipe between them.",
          "On A send a PDF — B taps the card — the phone's preview opens the file; the chats list shows '📎 name.pdf'.",
          "Turn off the network on A, send a photo — retry appears; turn it on, tap retry — sent once.",
          "Wait over 15 minutes in an open chat, then tap a document — it still opens (link renewed).",
          "Android, current store build (1.5.0): tap a PDF — it opens to be read in the in-app browser tab, not the share chooser; tap a Word or Excel file — the share chooser, as before.",
          "Android, a build that includes the viewer module (the next store build): tap a PDF, Word or Excel file — it opens in the phone's own app for that type; with no such app installed the share chooser shows.",
          "iPhone: tap a PDF, Word or Excel file — it opens to be read in the in-app Safari sheet (its share button saves or sends it); a file of yours that is still uploading opens through the system sheet.",
          "Send a PDF: your own bubble shows no download icon (the other person's does); tap it while it is still uploading — your copy opens from the phone; tap it after it is sent — it opens the same way a received file does.",
          "Open the same received document twice — the second time it opens without downloading again (also with the phone offline).",
          "Take a photo with the camera and send it (Android: check the camera permission prompt).",
          "iPhone: الكاميرا → switch to Video, record 20 seconds, use it → the preview shows the video → إرسال — both phones show a playable video bubble with its still and length; the chats list shows '🎥 فيديو'.",
          "Android: الكاميرا → «تسجيل فيديو» → record and confirm → sent as a video; «التقاط صورة» still takes a photo; «إلغاء» opens nothing.",
          "Refuse the camera, then press الكاميرا again — 'الإذن مطلوب' shows with فتح الإعدادات; press it — the app's settings page opens; allow the camera and come back — it opens.",
        ],
        ar: [
          "جهازان: على A أرسل 3 صور من المعرض مع تعليق — يرى B شبكة والتعليق ويصله إشعار '📷 3 صور'؛ اضغط صورة — يفتح العارض والتنقل بينها بالسحب.",
          "على A أرسل ملف PDF — يضغط B البطاقة — تفتح معاينة الهاتف الملف؛ وتظهر قائمة المحادثات '📎 الاسم.pdf'.",
          "افصل الشبكة على A وأرسل صورة — تظهر إعادة المحاولة؛ أعد الاتصال واضغطها — تُرسل مرة واحدة.",
          "انتظر أكثر من 15 دقيقة في محادثة مفتوحة ثم اضغط مستنداً — يفتح (تجدد الرابط).",
          "Android بالبناء الحالي في المتجر (1.5.0): اضغط ملف PDF — يُفتح للقراءة في تبويب المتصفح داخل التطبيق لا في قائمة المشاركة؛ واضغط ملف Word أو Excel — قائمة المشاركة كما كانت.",
          "Android ببناء يتضمن وحدة العرض (البناء القادم): اضغط ملف PDF أو Word أو Excel — يُفتح في تطبيق الهاتف المخصص لنوعه؛ وإن لم يوجد تطبيق له تظهر قائمة المشاركة.",
          "iPhone: اضغط ملف PDF أو Word أو Excel — يُفتح للقراءة في نافذة Safari داخل التطبيق (وزر المشاركة فيها للحفظ أو الإرسال)؛ وملفك الذي ما زال يُرفع يُفتح عبر نافذة النظام.",
          "أرسل ملف PDF: فقاعتك بلا أيقونة تنزيل (وفقاعة الطرف الآخر بها)؛ اضغطها أثناء الرفع — تُفتح نسختك من الهاتف؛ واضغطها بعد الإرسال — تُفتح كما يُفتح الملف المستلَم.",
          "افتح المستند المستلَم نفسه مرتين — في المرة الثانية يُفتح دون تنزيل جديد (وحتى والهاتف دون اتصال).",
          "التقط صورة بالكاميرا وأرسلها (Android: تحقق من طلب إذن الكاميرا).",
          "iPhone: الكاميرا ← بدّل إلى فيديو وسجّل 20 ثانية واستخدمه ← تظهر المعاينة بالفيديو ← إرسال — يظهر على الهاتفين فيديو يعمل بصورته ومدته، وتظهر قائمة المحادثات '🎥 فيديو'.",
          "Android: الكاميرا ← «تسجيل فيديو» ← سجّل وأكّد ← يُرسل كفيديو؛ و«التقاط صورة» ما زال يلتقط صورة؛ و«إلغاء» لا يفتح شيئاً.",
          "ارفض الكاميرا ثم اضغط الكاميرا مجدداً — يظهر 'الإذن مطلوب' مع فتح الإعدادات؛ اضغطه — تُفتح صفحة إعدادات التطبيق؛ اسمح بالكاميرا وعُد — تُفتح.",
        ],
      },
      updatedIn: "hotfix/chat-camera-video",
    },
    {
      id: "mobile-chat-media-cache",
      title: {
        en: "Chat photos and voice notes are kept on the phone, not downloaded on every visit",
        ar: "صور المحادثة ورسائلها الصوتية تُحفظ على الهاتف ولا تُنزَّل في كل زيارة",
      },
      priority: "P2",
      story: {
        en: "QA: every time a chat was reopened its photos, video stills and voice notes loaded again. Chat files are private, so the server signs a new link for each one on every load of the messages, and the app cached by the whole link. Photos and video stills are now cached by the file itself, in memory and on disk, so a reopened chat shows them at once; the full-screen viewer uses the same cache. A voice note keeps the player it opened with when the links change, and once played it is kept on the phone and plays from there the next time, with no network.",
        ar: "بلاغ QA: في كل مرة تُفتح المحادثة كانت صورها ولقطات فيديوهاتها ورسائلها الصوتية تُحمَّل من جديد. ملفات المحادثة خاصة، فيوقّع الخادم رابطاً جديداً لكل ملف عند كل تحميل للرسائل، وكان التطبيق يخزّن حسب الرابط كاملاً. الآن تُخزَّن الصور ولقطات الفيديو حسب الملف نفسه، في الذاكرة وعلى القرص، فتظهر فوراً عند إعادة فتح المحادثة؛ وعارض الصور بملء الشاشة يستخدم التخزين نفسه. والرسالة الصوتية تحتفظ بمشغّلها عند تغيّر الروابط، وبعد تشغيلها مرة تُحفظ على الهاتف وتُشغَّل منه في المرة التالية دون شبكة.",
      },
      acceptanceCriteria: {
        en: [
          "Open a chat with photos, go back, open it again: the photos are there at once, with no grey tiles or flicker.",
          "The same after closing the app fully and opening it again (disk cache), and with the phone offline.",
          "A photo opened full screen from the chat appears at once the second time.",
          "A voice note played once plays again after reopening the chat with the phone offline.",
          "A voice note never played still plays from the network, and after 15 minutes in the chat (its link is renewed).",
          "Sending a new photo or voice note works as before.",
        ],
        ar: [
          "افتح محادثة فيها صور، وعُد، وافتحها مجدداً: الصور ظاهرة فوراً دون مربعات رمادية أو وميض.",
          "وكذلك بعد إغلاق التطبيق تماماً وفتحه (تخزين القرص)، والهاتف دون اتصال.",
          "الصورة المفتوحة بملء الشاشة من المحادثة تظهر فوراً في المرة الثانية.",
          "الرسالة الصوتية التي شُغّلت مرة تعمل بعد إعادة فتح المحادثة والهاتف دون اتصال.",
          "الرسالة الصوتية التي لم تُشغَّل تعمل من الشبكة، وبعد 15 دقيقة داخل المحادثة (يُجدَّد رابطها).",
          "إرسال صورة أو رسالة صوتية جديدة يعمل كما كان.",
        ],
      },
      testScenarios: {
        en: [
          "iPhone: open a chat with several photos and two voice notes, play one note, go back and reopen three times — nothing reloads.",
          "Turn on flight mode and reopen the chat — photos show and the played note plays; the other note does not.",
        ],
        ar: [
          "iPhone: افتح محادثة فيها عدة صور ورسالتان صوتيتان، وشغّل إحداهما، وعُد وأعد الفتح ثلاث مرات — لا شيء يُعاد تحميله.",
          "فعّل وضع الطيران وأعد فتح المحادثة — تظهر الصور وتعمل الرسالة التي شُغّلت؛ والأخرى لا تعمل.",
        ],
      },
      updatedIn: "fix/chat-media-cache",
    },
    {
      id: "mobile-chat-search",
      title: {
        en: "Search inside a chat and across the chats list",
        ar: "البحث داخل المحادثة وفي قائمة المحادثات",
      },
      priority: "P2",
      story: {
        en: "In a chat, 🔍 opens a search bar: matches in message text and file names, newest first, with '2 / 7' and ↑ (older) / ↓ (newer). Each match scrolls into view and is tinted briefly; older messages load automatically until it's there. Messages you deleted on your side (حذف لدي) aren't found. In محادثاتي the search box now searches every chat on the server: the other person's name, the ad title in Arabic (e.g. 'عمارة', 'للبيع'), or any message text.",
        ar: "في المحادثة، 🔍 يفتح شريط بحث: نتائج في نص الرسائل وأسماء الملفات، الأحدث أولاً، مع '2 / 7' و ↑ (الأقدم) / ↓ (الأحدث). كل نتيجة تُعرض وتلوّن لحظة، وتُحمّل الرسائل الأقدم تلقائياً حتى تظهر. والرسائل التي حذفتها لديك (حذف لدي) لا تظهر في النتائج. وفي محادثاتي يبحث مربع البحث الآن في كل المحادثات على الخادم: اسم الطرف الآخر، أو عنوان الإعلان بالعربية (مثل 'عمارة'، 'للبيع')، أو نص أي رسالة.",
      },
      acceptanceCriteria: {
        en: [
          "In-chat search finds an old message not loaded yet and scrolls to it.",
          "↑ / ↓ move between matches and the counter follows; no matches shows 'لا نتائج'.",
          "Closing the bar clears the search.",
          "Chats list: 'عمارة' finds chats about a building ad; a word from a message finds that chat even if it isn't on the first page; no matches shows 'لا توجد نتائج'.",
        ],
        ar: [
          "البحث داخل المحادثة يجد رسالة قديمة لم تُحمّل بعد وينتقل إليها.",
          "↑ / ↓ تتنقل بين النتائج ويتبعها العداد، وعند عدم وجود نتائج تظهر 'لا نتائج'.",
          "إغلاق الشريط يمسح البحث.",
          "قائمة المحادثات: 'عمارة' تجد محادثات إعلان عمارة، وكلمة من رسالة تجد تلك المحادثة حتى لو لم تكن في الصفحة الأولى، وعند عدم وجود نتائج تظهر 'لا توجد نتائج'.",
        ],
      },
      testScenarios: {
        en: [
          "In a long chat, 🔍 → type a word from the first message — it loads older messages and jumps there.",
          "Delete a message on your side, search its text — not found.",
          "محادثاتي: search the other person's name, 'للإيجار', and a word from a message.",
        ],
        ar: [
          "في محادثة طويلة، 🔍 ← اكتب كلمة من أول رسالة — تُحمّل الرسائل الأقدم وينتقل إليها.",
          "احذف رسالة لديك وابحث عن نصها — لا تظهر.",
          "محادثاتي: ابحث باسم الطرف الآخر، و'للإيجار'، وكلمة من رسالة.",
        ],
      },
      updatedIn: "feat/chat-attachments-search",
    },
    {
      id: "mobile-chat-share-property",
      title: {
        en: "Share an ad in chat",
        ar: "مشاركة إعلان في المحادثة",
      },
      priority: "P2",
      story: {
        en: "In a chat, + → عقار opens إعلاناتي (my live ads) and المفضلة with a search. Tapping an ad sends it as a card (photo, price, specs, area); tapping the card opens the ad. An ad that later expires or closes shows 'الإعلان غير متاح' on its card and doesn't open.",
        ar: "في المحادثة، + ← عقار يفتح إعلاناتي (الإعلانات النشطة) والمفضلة مع بحث. الضغط على إعلان يرسله كبطاقة (الصورة والسعر والمواصفات والمنطقة)، والضغط على البطاقة يفتح الإعلان. والإعلان الذي ينتهي أو يُغلق لاحقاً تظهر على بطاقته 'الإعلان غير متاح' ولا يُفتح.",
      },
      acceptanceCriteria: {
        en: [
          "Only live ads are listed under إعلاناتي; hidden ads aren't.",
          "Each ad's title, price and area start from the right, next to its photo (right-to-left).",
          "The card shows the shared ad, not the chat's own ad.",
          "Sharing an expired favourite fails with a message; nothing is sent.",
        ],
        ar: [
          "تظهر الإعلانات النشطة فقط في إعلاناتي، ولا تظهر الإعلانات المخفية.",
          "عنوان كل إعلان وسعره ومنطقته تبدأ من اليمين بجانب صورته (من اليمين لليسار).",
          "البطاقة تعرض الإعلان المُشارك وليس إعلان المحادثة.",
          "مشاركة إعلان منتهٍ من المفضلة تفشل برسالة ولا يُرسل شيء.",
        ],
      },
      testScenarios: {
        en: [
          "In a chat about ad A, share ad B from إعلاناتي — both phones show B's card; tap it — B opens.",
          "Close ad B from my ads — its card shows 'الإعلان غير متاح'.",
        ],
        ar: [
          "في محادثة عن الإعلان A، شارك الإعلان B من إعلاناتي — يظهر الإعلان B على الهاتفين، والضغط عليه يفتحه.",
          "أغلق الإعلان B من إعلاناتي — تظهر على بطاقته 'الإعلان غير متاح'.",
        ],
      },
      updatedIn: "feat/chat-message-ticks",
    },
    {
      id: "mobile-chat-location",
      title: {
        en: "Send a location in chat",
        ar: "إرسال موقع في المحادثة",
      },
      priority: "P2",
      story: {
        en: "+ → الموقع offers موقعي الحالي (GPS, asks permission the first time) or اختر على الخريطة (the app's map picker). The message shows a map preview with the address; tapping it opens Apple Maps or Google Maps (Android: Google Maps). The chats list and the push show '📍 <address>'.",
        ar: "+ ← الموقع يعرض موقعي الحالي (GPS، ويطلب الإذن أول مرة) أو اختر على الخريطة (منتقي الخريطة في التطبيق). تظهر الرسالة بمعاينة خريطة مع العنوان، والضغط عليها يفتح خرائط Apple أو Google (في Android خرائط Google). وتظهر في قائمة المحادثات والإشعار '📍 العنوان'.",
      },
      acceptanceCriteria: {
        en: [
          "The pin opens at the same point that was sent.",
          "Refusing the location permission shows a notice inside the sheet with فتح الإعدادات; nothing is sent, and the sheet, the map option and the chat stay usable.",
          "When the position cannot be read, the sheet says so and offers the map; no app alert opens over the sheet.",
          "Coordinates outside the valid range are refused by the server.",
        ],
        ar: [
          "الدبوس يفتح على النقطة نفسها التي أُرسلت.",
          "رفض إذن الموقع يعرض تنبيهاً داخل الورقة مع فتح الإعدادات؛ ولا يُرسل شيء، وتبقى الورقة وخيار الخريطة والمحادثة قابلة للاستخدام.",
          "حين يتعذر تحديد الموقع تذكر الورقة ذلك وتقترح الخريطة؛ ولا يُفتح تنبيه التطبيق فوق الورقة.",
          "الإحداثيات خارج النطاق الصحيح يرفضها الخادم.",
        ],
      },
      testScenarios: {
        en: [
          "Send موقعي الحالي — B sees the map and address; tap — Maps opens at that point.",
          "Pick a point on the map and send — same on both phones.",
          "iPhone, location denied: press موقعي الحالي twice, close the sheet, type a message, go back to the chats list — nothing freezes. Press فتح الإعدادات — the app's settings page opens.",
        ],
        ar: [
          "أرسل موقعي الحالي — يرى B الخريطة والعنوان، والضغط يفتح الخرائط على النقطة.",
          "اختر نقطة على الخريطة وأرسلها — تظهر نفسها على الهاتفين.",
          "iPhone والموقع مرفوض: اضغط موقعي الحالي مرتين، وأغلق الورقة، واكتب رسالة، وعُد إلى قائمة المحادثات — لا شيء يتجمد. واضغط فتح الإعدادات — تُفتح صفحة إعدادات التطبيق.",
        ],
      },
      updatedIn: "feat/landing-home-figma",
    },
    {
      id: "mobile-chat-appointment",
      title: {
        en: "Viewing appointments in chat",
        ar: "مواعيد المعاينة في المحادثة",
      },
      priority: "P1",
      story: {
        en: "+ → موعد معاينة: pick a day (next 60 days) and a time (8:00 ص–10:00 م, every 30 minutes; times less than 30 minutes ahead are disabled) with an optional note. The card shows the day and time and a status. The other side answers قبول / رفض / موعد آخر (a new proposed time; the old one shows 'تم الرد بعرض مقابل'); the sender can إلغاء while pending. Answers update both phones at once and notify the sender. Both people get a reminder push within the hour before an accepted appointment.",
        ar: "+ ← موعد معاينة: اختر يوماً (خلال 60 يوماً) ووقتاً (من 8:00 ص إلى 10:00 م كل 30 دقيقة، والأوقات بعد أقل من 30 دقيقة معطلة) مع ملاحظة اختيارية. تعرض البطاقة اليوم والوقت والحالة. يرد الطرف الآخر بقبول / رفض / موعد آخر (وقت مقترح جديد، والقديم يظهر 'تم الرد بعرض مقابل')، ويمكن للمرسل الإلغاء ما دام بانتظار الرد. تتحدث الردود على الهاتفين فوراً ويصل المرسل إشعار. ويصل الطرفين تذكير خلال الساعة التي تسبق الموعد المقبول.",
      },
      acceptanceCriteria: {
        en: [
          "Only the receiver sees قبول / رفض / موعد آخر; only the sender sees إلغاء; no buttons once answered.",
          "A pending appointment whose time has passed shows 'انتهى الموعد' and can't be accepted.",
          "The reminder arrives once, within the hour before, on both phones.",
        ],
        ar: [
          "يرى المستلم فقط قبول / رفض / موعد آخر، ويرى المرسل فقط إلغاء، ولا أزرار بعد الرد.",
          "الموعد المعلّق الذي فات وقته يظهر 'انتهى الموعد' ولا يمكن قبوله.",
          "يصل التذكير مرة واحدة خلال الساعة التي تسبق الموعد على الهاتفين.",
        ],
      },
      testScenarios: {
        en: [
          "A proposes tomorrow 4:30 م; B accepts — both cards show مقبول without reopening; A gets the push.",
          "B taps موعد آخر and picks 6:00 م — A's first card shows 'تم الرد بعرض مقابل', a new card appears.",
          "Accept an appointment ~70 minutes ahead — both phones get the reminder within the next 20 minutes.",
        ],
        ar: [
          "يقترح A غداً 4:30 م ويقبل B — تظهر البطاقتان مقبول دون إعادة الفتح، ويصل A إشعار.",
          "يضغط B موعد آخر ويختار 6:00 م — تظهر البطاقة الأولى 'تم الرد بعرض مقابل' وتظهر بطاقة جديدة.",
          "اقبل موعداً بعد 70 دقيقة تقريباً — يصل التذكير للهاتفين خلال 20 دقيقة.",
        ],
      },
      updatedIn: "feat/chat-share-location-proposals",
    },
    {
      id: "mobile-chat-offer",
      title: {
        en: "Price offers in chat",
        ar: "عروض الأسعار في المحادثة",
      },
      priority: "P1",
      story: {
        en: "+ → عرض سعر: an amount in KWD (Arabic digits accepted, shown with thousands separators), إجمالي / شهري / سنوي (monthly by default in a rental ad's chat) and an optional note. The other side answers قبول / رفض / عرض مقابل (a new offer; the old one shows 'تم الرد بعرض مقابل'); the sender can إلغاء while pending. The card notes it's a record in the chat, not a binding contract. The chats list and push show '💰 عرض سعر: 250,000 د.ك'.",
        ar: "+ ← عرض سعر: مبلغ بالدينار (تُقبل الأرقام العربية ويُعرض بفواصل الآلاف)، وإجمالي / شهري / سنوي (شهري افتراضياً في محادثة إعلان إيجار)، وملاحظة اختيارية. يرد الطرف الآخر بقبول / رفض / عرض مقابل (عرض جديد، والقديم يظهر 'تم الرد بعرض مقابل')، ويمكن للمرسل الإلغاء ما دام بانتظار الرد. تذكر البطاقة أنه للتوثيق داخل المحادثة وليس عقداً ملزماً. وتظهر في قائمة المحادثات والإشعار '💰 عرض سعر: 250,000 د.ك'.",
      },
      acceptanceCriteria: {
        en: [
          "Zero or empty amounts can't be sent.",
          "An offer answered on one phone can't be answered again on the other (second answer gets 'تم الرد على هذا العرض مسبقاً').",
          "A counter-offer can only answer the other side's pending offer.",
          "The line 'العرض للتوثيق داخل المحادثة وليس عقداً ملزماً' at the bottom of an offer card starts at the same right edge as the title, the amount and the note above it.",
        ],
        ar: [
          "لا يمكن إرسال مبلغ صفر أو فارغ.",
          "العرض الذي رُد عليه في هاتف لا يمكن الرد عليه مرة أخرى في الآخر (الرد الثاني يظهر 'تم الرد على هذا العرض مسبقاً').",
          "العرض المقابل يرد فقط على عرض معلّق من الطرف الآخر.",
          "سطر 'العرض للتوثيق داخل المحادثة وليس عقداً ملزماً' أسفل بطاقة العرض يبدأ من الحافة اليمنى نفسها التي يبدأ منها العنوان والمبلغ والملاحظة فوقه.",
        ],
      },
      testScenarios: {
        en: [
          "A offers 250,000; B counters 240,000; A accepts — first card 'تم الرد بعرض مقابل', second 'مقبول' on both phones.",
          "In a rental ad's chat, the period starts at شهري.",
          "A cancels a pending offer — B's card shows ملغي and no buttons.",
        ],
        ar: [
          "يعرض A مبلغ 250,000 ويرد B بعرض 240,000 ويقبل A — البطاقة الأولى 'تم الرد بعرض مقابل' والثانية 'مقبول' على الهاتفين.",
          "في محادثة إعلان إيجار تبدأ المدة على شهري.",
          "يلغي A عرضاً معلّقاً — تظهر بطاقة B ملغي بلا أزرار.",
        ],
      },
      updatedIn: "fix/offer-card-disclaimer-align",
    },
    {
      id: "mobile-chat-video",
      title: {
        en: "Send a video tour in chat (app 1.5.0+)",
        ar: "إرسال فيديو في المحادثة (التطبيق 1.5.0 وما بعده)",
      },
      priority: "P1",
      story: {
        en: "+ → فيديو picks one video from the gallery (up to 2 minutes and 100 MB; iOS exports it at 720p). The preview shows its still image, length and size, with an optional caption. The message shows the still with ▶ and the length; tapping it plays the video full screen with the system controls. Videos are private like other chat files. The chats list and push show '🎥 فيديو'. Needs app version 1.5.0 (native build).",
        ar: "+ ← فيديو يختار فيديو واحداً من المعرض (حتى دقيقتين و100 ميجابايت، ويُصدَّر في iOS بدقة 720p). تعرض المعاينة الصورة المصغرة والمدة والحجم مع تعليق اختياري. تظهر الرسالة بالصورة المصغرة مع ▶ والمدة، والضغط عليها يشغل الفيديو بملء الشاشة بعناصر تحكم النظام. الفيديوهات خاصة مثل بقية ملفات المحادثة. وتظهر في قائمة المحادثات والإشعار '🎥 فيديو'. يتطلب إصدار التطبيق 1.5.0 (بناء أصلي).",
      },
      acceptanceCriteria: {
        en: [
          "A video over 100 MB or longer than 2 minutes is refused at once with an alert 'تعذر إرسال المرفق' that names the limit ('حجم الفيديو يتجاوز الحد المسموح به (الحد الأقصى 100 ميجابايت)' / 'مدة الفيديو أطول من الحد المسموح به (2 دقيقة)'); no preview opens and nothing is sent.",
          "If the server refuses an upload (too large, wrong type), the failed bubble comes with an alert giving the reason; a lost connection only shows the failed bubble with retry.",
          "Upload shows progress; a failed upload offers retry.",
          "The video still plays after the chat has been open more than 15 minutes (the link is renewed on tap).",
          "While the video waits on the network a spinner shows over it, and playback carries on by itself once data arrives; on iPhone a wait that drags on is restarted automatically, with no need to press pause then play. A video the user paused stays paused.",
        ],
        ar: [
          "الفيديو الأكبر من 100 ميجابايت أو الأطول من دقيقتين يُرفض فوراً بتنبيه 'تعذر إرسال المرفق' يذكر الحد ('حجم الفيديو يتجاوز الحد المسموح به (الحد الأقصى 100 ميجابايت)' / 'مدة الفيديو أطول من الحد المسموح به (2 دقيقة)')؛ ولا تُفتح المعاينة ولا يُرسل شيء.",
          "إذا رفض الخادم الرفع (حجم زائد أو نوع غير مسموح) يظهر مع الرسالة الفاشلة تنبيه بالسبب؛ وانقطاع الاتصال يعرض الرسالة الفاشلة مع إعادة المحاولة فقط.",
          "يظهر تقدم الرفع، والرفع الفاشل يعرض إعادة المحاولة.",
          "يعمل الفيديو بعد بقاء المحادثة مفتوحة أكثر من 15 دقيقة (يُجدد الرابط عند الضغط).",
          "أثناء انتظار الفيديو للشبكة يظهر مؤشر تحميل فوقه، ويستمر التشغيل تلقائياً عند وصول البيانات؛ وفي iPhone يُعاد تشغيل الانتظار الطويل تلقائياً دون الحاجة إلى ضغط إيقاف ثم تشغيل. والفيديو الذي أوقفه المستخدم يبقى متوقفاً.",
        ],
      },
      testScenarios: {
        en: [
          "Send a 30-second video with a caption — B sees the still, 0:30 and the caption; tap — it plays.",
          "Try a 3-minute video — refused with the alert naming the 2-minute limit; try one that is still over 100 MB after iOS shrinks it to 720p — refused with the alert naming 100 MB.",
          "iPhone on a slow or throttled connection: play a long video to the end without touching it — it may wait with a spinner but never stays frozen; pause it yourself — it stays paused.",
        ],
        ar: [
          "أرسل فيديو 30 ثانية مع تعليق — يرى B الصورة المصغرة و0:30 والتعليق، والضغط يشغله.",
          "جرّب فيديو 3 دقائق — يُرفض بتنبيه يذكر حد الدقيقتين؛ وجرّب فيديو يبقى أكبر من 100 ميجابايت بعد تصغير iOS له إلى 720p — يُرفض بتنبيه يذكر 100 ميجابايت.",
          "iPhone على اتصال بطيء أو مقيَّد: شغّل فيديو طويلاً حتى نهايته دون لمسه — قد ينتظر مع مؤشر تحميل لكنه لا يبقى متجمداً؛ وأوقفه بنفسك — يبقى متوقفاً.",
        ],
      },
      updatedIn: "fix/chat-video-too-large-message",
    },
    {
      id: "mobile-chat-voice",
      title: {
        en: "Voice notes in chat (app 1.5.0+)",
        ar: "الرسائل الصوتية في المحادثة (التطبيق 1.5.0 وما بعده)",
      },
      priority: "P1",
      story: {
        en: "While the text field is empty, a mic shows instead of the send button. Hold it to record and release to send; slide away while holding to cancel ('ارفع إصبعك للإلغاء'). A quick tap keeps recording with a delete button and a send button. A timer shows while recording; the limit is 5 minutes (it's sent automatically), and recordings under a second aren't sent. The note shows play / pause, progress and length; only one note plays at a time. The first use asks for the microphone. The chats list and push show '🎤 رسالة صوتية (0:42)'.",
        ar: "عندما يكون حقل الكتابة فارغاً يظهر ميكروفون بدلاً من زر الإرسال. اضغط مطولاً للتسجيل وارفع إصبعك للإرسال، واسحب بعيداً أثناء الضغط للإلغاء ('ارفع إصبعك للإلغاء'). والضغطة السريعة تُبقي التسجيل مستمراً مع زر حذف وزر إرسال. يظهر مؤقت أثناء التسجيل، والحد 5 دقائق (تُرسل تلقائياً)، والتسجيل الأقل من ثانية لا يُرسل. تعرض الرسالة تشغيل / إيقاف والتقدم والمدة، وتعمل رسالة واحدة فقط في كل مرة. أول استخدام يطلب إذن الميكروفون. وتظهر في قائمة المحادثات والإشعار '🎤 رسالة صوتية (0:42)'.",
      },
      acceptanceCriteria: {
        en: [
          "Typing text swaps the mic back to the send button.",
          "Refusing the microphone shows 'الإذن مطلوب' with فتح الإعدادات (opens the app's settings page) and إلغاء, every time the mic is pressed while it is refused; nothing is recorded.",
          "Starting a second note pauses the first.",
          "A voice note is sent alone (never mixed with other files).",
        ],
        ar: [
          "كتابة نص تعيد زر الإرسال مكان الميكروفون.",
          "رفض إذن الميكروفون يعرض 'الإذن مطلوب' مع فتح الإعدادات (يفتح صفحة إعدادات التطبيق) وإلغاء، في كل ضغطة على الميكروفون ما دام مرفوضاً؛ ولا يُسجَّل شيء.",
          "تشغيل رسالة ثانية يوقف الأولى مؤقتاً.",
          "الرسالة الصوتية تُرسل وحدها (لا تُدمج مع ملفات أخرى).",
        ],
      },
      testScenarios: {
        en: [
          "Hold the mic 5 seconds and release — B gets a 0:05 note and the push; play it on B.",
          "Hold, slide away, release — nothing is sent.",
          "Tap the mic quickly, speak, tap delete — nothing is sent; repeat and tap send — sent.",
        ],
        ar: [
          "اضغط الميكروفون 5 ثوانٍ وارفع إصبعك — تصل B رسالة 0:05 والإشعار، وشغّلها على B.",
          "اضغط واسحب بعيداً وارفع إصبعك — لا يُرسل شيء.",
          "اضغط الميكروفون سريعاً وتحدث واضغط حذف — لا يُرسل شيء، ثم كرر واضغط إرسال — تُرسل.",
        ],
      },
      updatedIn: "fix/chat-camera-mic-denied",
    },
    {
      id: "mobile-chat-notification-tone",
      title: {
        en: "Buyootna tone for chat notifications (app 1.5.0+)",
        ar: "نغمة بيوتنا لإشعارات المحادثات (التطبيق 1.5.0 وما بعده)",
      },
      priority: "P2",
      story: {
        en: "Chat message pushes play the Buyootna tone instead of the default sound. On Android the tone belongs to the 'رسائل المحادثات' notification channel, created by app 1.5.0 on first launch; older builds keep the default sound. Other notifications are unchanged.",
        ar: "إشعارات رسائل المحادثة تشغّل نغمة بيوتنا بدلاً من الصوت الافتراضي. في Android النغمة تابعة لقناة الإشعارات 'رسائل المحادثات' التي ينشئها التطبيق 1.5.0 عند أول تشغيل، والإصدارات الأقدم تبقى على الصوت الافتراضي. وبقية الإشعارات لا تتغير.",
      },
      acceptanceCriteria: {
        en: [
          "iOS and Android 1.5.0: a chat push with the app in the background plays the Buyootna tone.",
          "Android: 'رسائل المحادثات' appears under the app's notification settings.",
          "Camera permission is requested when taking a photo in chat on Android.",
        ],
        ar: [
          "iOS و Android 1.5.0: إشعار محادثة والتطبيق في الخلفية يشغّل نغمة بيوتنا.",
          "Android: تظهر 'رسائل المحادثات' ضمن إعدادات إشعارات التطبيق.",
          "يُطلب إذن الكاميرا عند التقاط صورة في المحادثة على Android.",
        ],
      },
      testScenarios: {
        en: [
          "With the app in the background, receive a chat message — the Buyootna tone plays.",
          "Receive a non-chat notification — the default sound plays.",
        ],
        ar: [
          "والتطبيق في الخلفية استقبل رسالة محادثة — تُشغَّل نغمة بيوتنا.",
          "استقبل إشعاراً غير المحادثة — يُشغَّل الصوت الافتراضي.",
        ],
      },
      updatedIn: "feat/native-1.5.0-video-voice",
    },
    {
      id: "mobile-notifications-empty-explore",
      title: {
        en: "Notifications with nothing in them: «استكشف الان» goes home",
        ar: "الإشعارات الفارغة: «استكشف الان» يعود للرئيسية",
      },
      priority: "P1",
      story: {
        en: "QA: on the notifications list with no notifications, «استكشف الان» opened the app's launch screen, so the splash played again as if the app had restarted (reported from a company account). It now returns to the home of the profile in use: a company or office goes back to its own home, an individual to the home tab. The list button on the map had the same fault and now opens the home tab.",
        ar: "QA: في قائمة الإشعارات وهي فارغة، كان «استكشف الان» يفتح شاشة بدء التطبيق فتظهر شاشة البداية من جديد كأن التطبيق أُعيد تشغيله (بُلّغ عنه من حساب شركة). الآن يعود إلى رئيسية الملف المستخدم: الشركة أو المكتب إلى رئيسيته، والفرد إلى تبويب الرئيسية. وزر القائمة على الخريطة كان فيه الخطأ نفسه، والآن يفتح تبويب الرئيسية.",
      },
      acceptanceCriteria: {
        en: [
          "Company or office: the bell, then «استكشف الان» on the empty list, shows the company/office home without the splash; back does not return to the notifications.",
          "Individual: the same steps show the home tab without the splash.",
          "Individual map: the list (layers) button shows the home tab without the splash.",
        ],
        ar: [
          "الشركة أو المكتب: الجرس ثم «استكشف الان» في القائمة الفارغة يعرض رئيسية الشركة/المكتب بدون شاشة البداية، والرجوع لا يعيد إلى الإشعارات.",
          "الفرد: الخطوات نفسها تعرض تبويب الرئيسية بدون شاشة البداية.",
          "خريطة الفرد: زر القائمة (الطبقات) يعرض تبويب الرئيسية بدون شاشة البداية.",
        ],
      },
      testScenarios: {
        en: [
          "Sign in as a company with no notifications, tap the bell on the home, tap «استكشف الان» — the company home shows straight away.",
          "Repeat as an office and as an individual.",
          "As an individual open the map and tap the layers button — the home tab shows.",
        ],
        ar: [
          "سجّل الدخول كشركة بلا إشعارات، اضغط الجرس في الرئيسية ثم «استكشف الان» — تظهر رئيسية الشركة مباشرة.",
          "كرر كمكتب وكفرد.",
          "كفرد افتح الخريطة واضغط زر الطبقات — يظهر تبويب الرئيسية.",
        ],
      },
      updatedIn: "fix/notifications-explore-home",
    },
    {
      id: "mobile-server-unavailable-message",
      title: {
        en: "Server briefly unavailable: an Arabic message, not 'status code 502'",
        ar: "الخادم غير متاح مؤقتاً: رسالة عربية بدلاً من 'status code 502'",
      },
      priority: "P2",
      story: {
        en: "QA: buying a plan while the API restarted for a deploy showed 'Request failed with status code 502'. When the server can't be reached behind the proxy (502, 503, 504) or fails without its own message (Nest's 'Internal server error'), the app now says «الخدمة غير متاحة مؤقتاً، يرجى المحاولة مرة أخرى بعد قليل.». A message the server sends (e.g. «الباقة غير موجودة أو غير نشطة») is still shown as is, and no connection still shows the network message. Applies to every screen using the shared error message, and now to buying a plan (individual and company), which showed the raw text before.",
        ar: "QA: شراء باقة أثناء إعادة تشغيل الخادم للنشر كان يعرض 'Request failed with status code 502'. عندما يتعذر الوصول إلى الخادم خلف الوسيط (502 أو 503 أو 504) أو يفشل بدون رسالة خاصة به ('Internal server error' من Nest)، يعرض التطبيق الآن «الخدمة غير متاحة مؤقتاً، يرجى المحاولة مرة أخرى بعد قليل.». والرسالة التي يرسلها الخادم (مثل «الباقة غير موجودة أو غير نشطة») ما زالت تظهر كما هي، وانقطاع الاتصال ما زال يعرض رسالة الشبكة. ينطبق على كل الشاشات التي تستخدم رسالة الخطأ المشتركة، والآن على شراء باقة (الفرد والشركة) الذي كان يعرض النص الخام.",
      },
      acceptanceCriteria: {
        en: [
          "Buying a plan while the API is down or restarting shows «الخدمة غير متاحة مؤقتاً…», never English text.",
          "A server error with its own Arabic message shows that message.",
          "With no internet: «يرجى التحقق من اتصالك بالإنترنت…».",
        ],
        ar: [
          "شراء باقة والخادم متوقف أو يُعاد تشغيله يعرض «الخدمة غير متاحة مؤقتاً…» ولا يعرض نصاً إنجليزياً أبداً.",
          "خطأ من الخادم برسالة عربية خاصة به يعرض تلك الرسالة.",
          "بدون إنترنت: «يرجى التحقق من اتصالك بالإنترنت…».",
        ],
      },
      testScenarios: {
        en: [
          "During a deploy (or with the API stopped on a test server), tap «اشتر الان» on a plan — the Arabic unavailable message shows.",
          "In airplane mode, tap «اشتر الان» — the network message shows.",
        ],
        ar: [
          "أثناء النشر (أو والخادم متوقف على خادم تجريبي) اضغط «اشتر الان» على باقة — تظهر رسالة عدم التوفر بالعربية.",
          "في وضع الطيران اضغط «اشتر الان» — تظهر رسالة الشبكة.",
        ],
      },
      updatedIn: "fix/server-unavailable-message",
    },
    {
      id: "mobile-app-icon-badge",
      title: {
        en: "Unread number on the app icon",
        ar: "عدد غير المقروء على أيقونة التطبيق",
      },
      priority: "P2",
      story: {
        en: "The app icon shows a red number: unread chat messages for the persona the phone is using, plus the account's unread notifications. Every push carries the new total, so the number grows while the app is closed. The app corrects it when it opens, when it goes to the background, after reading a chat or a notification, and when switching persona; signing out clears it. iOS shows the number on the icon; on Android it depends on the launcher (some show a dot or the notification count instead). GET /notifications/badge returns { count, chats, notifications }. With the chat-archive flag on, archived chats aren't counted.",
        ar: "تعرض أيقونة التطبيق رقماً أحمر: رسائل المحادثات غير المقروءة للهوية المستخدمة على الهاتف، مع إشعارات الحساب غير المقروءة. كل إشعار يحمل المجموع الجديد، فيزيد الرقم والتطبيق مغلق. ويصححه التطبيق عند فتحه، وعند انتقاله للخلفية، وبعد قراءة محادثة أو إشعار، وعند تبديل الهوية، وتسجيل الخروج يمسحه. يعرض iOS الرقم على الأيقونة، وفي Android يعتمد على الواجهة (بعضها يعرض نقطة أو عدد الإشعارات). و GET /notifications/badge يعيد { count, chats, notifications }. ومع تشغيل مفتاح chat-archive لا تُحسب المحادثات المؤرشفة.",
      },
      acceptanceCriteria: {
        en: [
          "With the app closed, two chat messages arrive: the icon shows 2 (plus any unread notifications).",
          "Open the chat and read them, go to the home screen: the number drops.",
          "Messages you sent, and messages you deleted on your side, aren't counted.",
          "A phone on another persona of the same account doesn't count this persona's chats.",
          "Sign out: no number.",
        ],
        ar: [
          "والتطبيق مغلق تصل رسالتا محادثة: تعرض الأيقونة 2 (مع أي إشعارات غير مقروءة).",
          "افتح المحادثة واقرأهما ثم اذهب للشاشة الرئيسية: ينخفض الرقم.",
          "الرسائل التي أرسلتها أنت والتي حذفتها لديك لا تُحتسب.",
          "هاتف على هوية أخرى للحساب نفسه لا يحتسب محادثات هذه الهوية.",
          "سجّل الخروج: لا يظهر رقم.",
        ],
      },
      testScenarios: {
        en: [
          "Two devices: close the app on B, send 3 messages from A — B's icon shows 3; open and read — back on the home screen it shows 0.",
          "Leave one notification unread and receive one message — the icon shows 2.",
          "Switch persona on B — the number changes to that persona's unread chats.",
        ],
        ar: [
          "جهازان: أغلق التطبيق على B وأرسل 3 رسائل من A — تعرض أيقونة B الرقم 3، افتح واقرأ — عند العودة للشاشة الرئيسية تعرض 0.",
          "اترك إشعاراً غير مقروء واستقبل رسالة — تعرض الأيقونة 2.",
          "بدّل الهوية على B — يتغير الرقم إلى محادثات تلك الهوية غير المقروءة.",
        ],
      },
      updatedIn: "feat/app-icon-badge",
    },
    {
      id: "mobile-chat-message-ticks",
      title: {
        en: "Message ticks: sent, delivered, read",
        ar: "علامات الرسائل: أُرسلت، سُلّمت، قُرئت",
      },
      priority: "P1",
      story: {
        en: "Like WhatsApp, each of my chat messages shows its state next to the time: a clock while sending, one grey tick once sent, two grey ticks once it reached the other person's app (their app was open, or they opened it later), and two gold ticks once they opened the chat. Ticks change live, without reopening the chat, and show on every message type (text, photos, files, video, voice, location, appointment, offer, shared ad). In the chats list the same ticks show beside my last message. There's no setting to turn read receipts off. The API sends the other person's lastDeliveredAt / lastReadAt as otherReceipt and a conversation_receipt socket event.",
        ar: "مثل الواتساب، تعرض كل رسالة أرسلتها حالتها بجانب الوقت: ساعة أثناء الإرسال، وعلامة رمادية واحدة بعد الإرسال، وعلامتان رماديتان عند وصولها لتطبيق الطرف الآخر (كان تطبيقه مفتوحاً أو فتحه لاحقاً)، وعلامتان ذهبيتان عند فتحه المحادثة. تتغير العلامات مباشرة دون إعادة فتح المحادثة، وتظهر على كل أنواع الرسائل (نص، صور، ملفات، فيديو، صوت، موقع، موعد، عرض، إعلان). وفي قائمة المحادثات تظهر العلامات نفسها بجانب آخر رسالة لي. لا يوجد إعداد لإيقاف إشعارات القراءة. ويرسل الـ API قيم lastDeliveredAt / lastReadAt للطرف الآخر في otherReceipt وحدث conversation_receipt عبر الـ socket.",
      },
      acceptanceCriteria: {
        en: [
          "The other person's app is closed: my message stays on one grey tick.",
          "They open the app without opening the chat: two grey ticks.",
          "They open the chat: two gold ticks, on that message and every earlier one.",
          "Both in the chat: a new message turns gold within a moment.",
          "Their messages show no ticks; a failed send shows its retry row, not ticks.",
          "Chats that were already read before this release show two gold ticks, not one.",
        ],
        ar: [
          "تطبيق الطرف الآخر مغلق: تبقى رسالتي بعلامة رمادية واحدة.",
          "يفتح التطبيق دون فتح المحادثة: علامتان رماديتان.",
          "يفتح المحادثة: علامتان ذهبيتان على تلك الرسالة وكل ما قبلها.",
          "الطرفان داخل المحادثة: تتحول الرسالة الجديدة للذهبي خلال لحظة.",
          "رسائل الطرف الآخر بلا علامات، والإرسال الفاشل يعرض إعادة المحاولة لا العلامات.",
          "المحادثات المقروءة قبل هذا الإصدار تعرض علامتين ذهبيتين لا علامة واحدة.",
        ],
      },
      testScenarios: {
        en: [
          "Two devices: force-close the app on B, send from A — one grey tick. Open the app on B (stay on the home tab) — A shows two grey ticks. Open the chat on B — A shows two gold ticks.",
          "With both in the chat, send a photo, a voice note and an offer from A — each turns gold.",
          "Check A's chats list: the tick beside the last message matches the one in the chat.",
        ],
        ar: [
          "جهازان: أغلق التطبيق تماماً على B وأرسل من A — علامة رمادية واحدة. افتح التطبيق على B (ابقَ في الرئيسية) — تظهر على A علامتان رماديتان. افتح المحادثة على B — تظهر على A علامتان ذهبيتان.",
          "والطرفان داخل المحادثة، أرسل من A صورة ورسالة صوتية وعرض سعر — تتحول كل واحدة للذهبي.",
          "تحقق من قائمة محادثات A: العلامة بجانب آخر رسالة تطابق التي داخل المحادثة.",
        ],
      },
      updatedIn: "feat/chat-message-ticks",
    },
    {
      id: "mobile-chat-bubble-text-fits",
      title: {
        en: "Chat message text is fully visible inside its bubble",
        ar: "نص رسالة المحادثة ظاهر كاملاً داخل فقاعته",
      },
      priority: "P1",
      story: {
        en: "QA (iPhone): the first and last letters of a message were cut at the edges of its bubble ('للبيع البيت؟' lost its first letter), and the time beside the bubble lost its top. The message text had a negative letter spacing, which made iOS size the bubble narrower than the Arabic text it drew; the time had a line shorter than the font needs. The text now has no letter spacing and a taller line, and the time a full line. A sent document also shows its readable name ('Buyootna QA.pdf'), not the URL-encoded one the iOS picker can return ('Buyootna%20QA.pdf').",
        ar: "بلاغ QA (iPhone): كان أول حرف وآخر حرف من الرسالة يُقطعان عند حافتي الفقاعة ('للبيع البيت؟' فقدت حرفها الأول)، والوقت بجانب الفقاعة يفقد أعلاه. كان لنص الرسالة تباعد أحرف سالب جعل iOS يحسب الفقاعة أضيق من النص العربي المرسوم؛ وللوقت سطر أقصر مما يحتاجه الخط. الآن النص بلا تباعد أحرف وبسطر أطول، وللوقت سطر كامل. والمستند المرسل يعرض اسمه المقروء ('Buyootna QA.pdf') لا الاسم المرمَّز الذي قد يعيده منتقي iOS ('Buyootna%20QA.pdf').",
      },
      acceptanceCriteria: {
        en: [
          "Short and long messages, mine and theirs, Arabic, English and mixed: every letter is inside the bubble with space on both sides, on iPhone and Android.",
          "A message of several lines wraps inside the bubble, and no line is cut at the top or bottom.",
          "The time and the ticks under the bubble are fully visible and do not overlap.",
          "A document picked on iPhone with spaces or Arabic in its name shows that name as written: in the preview, in the bubble, and after '📎' in the chats list. Documents sent earlier under an encoded name show decoded too.",
        ],
        ar: [
          "رسائل قصيرة وطويلة، لي وله، بالعربية والإنجليزية ومختلطة: كل حرف داخل الفقاعة مع مسافة من الجانبين، في iPhone و Android.",
          "الرسالة متعددة الأسطر تلتف داخل الفقاعة ولا يُقطع سطر من أعلاه أو أسفله.",
          "الوقت والعلامات تحت الفقاعة ظاهرة كاملة ولا تتداخل.",
          "المستند المختار في iPhone وفي اسمه مسافات أو حروف عربية يعرض الاسم كما كُتب: في المعاينة وفي الفقاعة وبعد '📎' في قائمة المحادثات. والمستندات المرسلة سابقاً باسم مرمَّز تظهر مفكوكة الترميز أيضاً.",
        ],
      },
      testScenarios: {
        en: [
          "iPhone: send 'للبيع البيت؟', 'لا', a long sentence and an English one — compare the first and last letters with what was typed.",
          "Send a PDF named 'Buyootna QA (v2).pdf' — the bubble shows that name.",
        ],
        ar: [
          "iPhone: أرسل 'للبيع البيت؟' و'لا' وجملة طويلة وجملة إنجليزية — وقارن أول حرف وآخر حرف بما كُتب.",
          "أرسل ملف PDF باسم 'Buyootna QA (v2).pdf' — تعرض الفقاعة هذا الاسم.",
        ],
      },
      updatedIn: "fix/chat-file-name-decoded",
    },
    {
      id: "mobile-chat-keyboard-android",
      title: {
        en: "The chat's message field stays above the keyboard on Android",
        ar: "حقل الرسالة في المحادثة يبقى فوق لوحة المفاتيح في Android",
      },
      priority: "P0",
      story: {
        en: "QA (Galaxy A36): opening the keyboard in a chat covered the message field, so the user typed blind. The app draws edge to edge on Android, and then the system no longer shrinks the window for the keyboard. The input bar now lifts itself by the keyboard's height plus the navigation bar, as it already did on iPhone, and drops back when the keyboard closes; the messages above make room.",
        ar: "بلاغ QA (Galaxy A36): فتح لوحة المفاتيح في المحادثة كان يغطي حقل الرسالة فيكتب المستخدم دون أن يرى. التطبيق يُرسم على كامل الشاشة في Android، وعندها لا يصغّر النظام النافذة للوحة المفاتيح. الآن يرتفع شريط الكتابة بمقدار ارتفاع لوحة المفاتيح وشريط التنقل، كما يحدث في iPhone، ويعود عند إغلاقها؛ وتفسح الرسائل فوقه المكان.",
      },
      acceptanceCriteria: {
        en: [
          "Android: tapping the message field opens the keyboard with the field and its buttons fully visible just above it; what is typed is visible.",
          "Closing the keyboard (back, or sending) puts the bar back on the navigation bar with no gap.",
          "The newest messages stay visible above the bar while the keyboard is open.",
          "The + panel, the voice button and the reply bar behave as before; iPhone is unchanged.",
        ],
        ar: [
          "Android: الضغط على حقل الرسالة يفتح لوحة المفاتيح والحقل وأزراره ظاهرة كاملة فوقها مباشرة؛ وما يُكتب ظاهر.",
          "إغلاق لوحة المفاتيح (رجوع أو إرسال) يعيد الشريط فوق شريط التنقل دون فراغ.",
          "تبقى أحدث الرسائل ظاهرة فوق الشريط ولوحة المفاتيح مفتوحة.",
          "لوحة + وزر الصوت وشريط الرد تعمل كما كانت؛ ولا تغيير في iPhone.",
        ],
      },
      testScenarios: {
        en: [
          "Galaxy A36 and one phone with 3-button navigation: open a chat, tap the field, type a long message, send, open the keyboard again, close it with back.",
          "Open the + panel, then tap the field — the keyboard replaces the panel and the field stays visible.",
        ],
        ar: [
          "Galaxy A36 وهاتف بأزرار تنقل ثلاثة: افتح محادثة واضغط الحقل واكتب رسالة طويلة وأرسلها، وافتح لوحة المفاتيح مجدداً وأغلقها بزر الرجوع.",
          "افتح لوحة + ثم اضغط الحقل — تحل لوحة المفاتيح محل اللوحة ويبقى الحقل ظاهراً.",
        ],
      },
      updatedIn: "fix/android-chat-keyboard",
    },
    {
      id: "mobile-launch-animation",
      title: {
        en: "The app opens with the new Buyootna logo animation on navy",
        ar: "يُفتح التطبيق بحركة شعار بيوتنا الجديدة على خلفية كحلية",
      },
      priority: "P1",
      story: {
        en: "The designer's launch animation (Lottie, «BUYOOTNA LOGO ANIMATION F1»: the icon builds up, the white «Buyootna» letters pop in, the logo holds, then shrinks away) replaces the dot-and-fade launch, and plays in full (about 5.6 s) every time the app opens. It plays over the app: home opens and renders underneath, and the animation fades out (0.25 s) straight onto it, with no empty pause after the logo. The native splash, the update download screen and the animation are all the same navy (#0B2239), in light and dark mode, so nothing flashes white. With Reduce Motion on, the full logo shows still for 0.6 s. The app still waits for the saved sign-in before opening the right home (individual, company or office), and never waits more than 8 s on the animation. Needs native build 1.6.1 (lottie-react-native); it can't reach older installs by OTA.",
        ar: "حركة الافتتاح من المصمم (Lottie، «BUYOOTNA LOGO ANIMATION F1»: يتكوّن الشعار، وتظهر حروف «Buyootna» البيضاء، ثم يثبت الشعار وينكمش ويختفي) تحل محل النقطة والظهور التدريجي، وتُعرض كاملة (حوالي 5.6 ثانية) في كل مرة يُفتح فيها التطبيق. تُعرض فوق التطبيق: تُفتح الصفحة الرئيسية وتُجهَّز تحتها، ثم تتلاشى الحركة (0.25 ثانية) مباشرة عليها، بلا توقف فارغ بعد الشعار. شاشة البداية الأصلية وشاشة تحميل التحديث والحركة كلها بنفس الكحلي (#0B2239) في الوضعين الفاتح والداكن، فلا يظهر وميض أبيض. مع تفعيل «تقليل الحركة» يظهر الشعار الكامل ثابتاً 0.6 ثانية. ما زال التطبيق ينتظر تسجيل الدخول المحفوظ قبل فتح الصفحة الرئيسية الصحيحة (فرد أو شركة أو مكتب)، ولا ينتظر الحركة أكثر من 8 ثوانٍ. يحتاج النسخة 1.6.1 (lottie-react-native)؛ ولا يصل للنسخ الأقدم بتحديث OTA.",
      },
      acceptanceCriteria: {
        en: [
          "Every open (fresh install, and after killing the app): the whole animation plays, about 5.6 s, ending on the home of the signed-in profile (or the guest home).",
          "No white frame between the system splash and the animation, in light and in dark mode; the status bar icons are light.",
          "Reduce Motion on (iOS Settings › Accessibility › Motion; Android Remove animations): a still logo, then home.",
          "When an update is downloading on launch, the progress screen is navy with the logo, spinner and «جاري تحميل التحديث… n%» in white.",
        ],
        ar: [
          "كل فتح (تثبيت جديد، وبعد إغلاق التطبيق): تُعرض الحركة كاملة، حوالي 5.6 ثانية، وتنتهي بالصفحة الرئيسية للملف المسجّل (أو صفحة الزائر).",
          "لا يوجد إطار أبيض بين شاشة البداية والحركة، في الوضعين الفاتح والداكن؛ وأيقونات شريط الحالة فاتحة.",
          "مع «تقليل الحركة» (iOS: الإعدادات › تسهيلات الاستخدام › الحركة؛ Android: إزالة الرسوم المتحركة): شعار ثابت ثم الرئيسية.",
          "عند تحميل تحديث أثناء الفتح، تكون شاشة التقدم كحلية والشعار والمؤشر و«جاري تحميل التحديث… n%» باللون الأبيض.",
        ],
      },
      testScenarios: {
        en: [
          "iPhone and Android, light and dark mode: install 1.6.1, open it, then kill and reopen it twice: the full animation every time.",
          "Signed in as a company: the animation ends on the company home, not the individual one.",
        ],
        ar: [
          "آيفون وأندرويد، الوضع الفاتح والداكن: ثبّت 1.6.1 وافتحه، ثم أغلقه وأعد فتحه مرتين: الحركة كاملة في كل مرة.",
          "مسجّل كشركة: تنتهي الحركة بالصفحة الرئيسية للشركة لا للفرد.",
        ],
      },
      updatedIn: "feat/launch-animation",
    },
    {
      id: "mobile-cairo-font-everywhere",
      title: {
        en: "Every text uses the app's font (no system-font fallbacks)",
        ar: "كل النصوص بخط التطبيق (لا رجوع لخط النظام)",
      },
      priority: "P2",
      story: {
        en: "QA: the company profile card's description and address showed the phone's system Arabic font instead of Cairo. 42 texts used the class font-cairo-regular and 12 used font-almarai-regular, which weren't defined in the Tailwind config, and an undefined class is dropped without a warning. Both are now defined (same fonts as font-cairo and font-almarai), which fixes them all at once: the company and office profile cards, request details and filters, the reply sheet, edit-profile license and general info, add-listing fields, working hours and the header menus.",
        ar: "بلاغ QA: وصف الشركة وعنوانها في بطاقة الملف كانا بخط النظام العربي بدل خط Cairo. 42 نصاً تستخدم الصنف font-cairo-regular و12 تستخدم font-almarai-regular، ولم يكونا معرّفين في إعداد Tailwind، والصنف غير المعرّف يُتجاهل بلا تنبيه. الآن هما معرّفان (بنفس خطي font-cairo وfont-almarai)، فيُصلح ذلك كل المواضع مرة واحدة: بطاقتي ملف الشركة والمكتب، وتفاصيل الطلبات وفلاترها، ونافذة الرد، وقسمي الترخيص والمعلومات العامة في تعديل الملف، وحقول إضافة الإعلان، وساعات العمل، وقوائم الرأس.",
      },
      acceptanceCriteria: {
        en: [
          "Company المزيد: the description under the name and the address line are in Cairo, like the title and the menu.",
          "Office المزيد: the same in the office profile card.",
          "No text in those screens switches to a different (system) Arabic font.",
        ],
        ar: [
          "المزيد للشركة: الوصف تحت الاسم وسطر العنوان بخط Cairo مثل العنوان والقائمة.",
          "المزيد للمكتب: الأمر نفسه في بطاقة ملف المكتب.",
          "لا يتحول أي نص في هذه الشاشات إلى خط عربي آخر (خط النظام).",
        ],
      },
      testScenarios: {
        en: [
          "Compare the company profile card's description with the menu rows below it: the letter shapes match.",
          "Open a request's details and the request filters, and the office add-listing form: no system-font text.",
        ],
        ar: [
          "قارن وصف بطاقة ملف الشركة بصفوف القائمة تحتها: أشكال الحروف متطابقة.",
          "افتح تفاصيل طلب وفلاتر الطلبات ونموذج إضافة إعلان للمكتب: لا يوجد نص بخط النظام.",
        ],
      },
      updatedIn: "fix/undefined-font-classes",
    },
    {
      id: "mobile-profile-photo-everywhere",
      title: {
        en: "A new profile photo shows everywhere; no photo shows a person icon",
        ar: "صورة الملف الجديدة تظهر في كل مكان؛ وبلا صورة تظهر أيقونة شخص",
      },
      priority: "P1",
      story: {
        en: "QA: after changing the profile photo (تعديل الملف), the avatar pill on the home and the profile switcher (اختر الهوية) kept the old one, because the photo was saved on the account while they show the profile's. PATCH /users/profile now saves an individual's photo on the profile too, so المزيد, the avatar pill and the switcher all show it after saving. The app no longer sends a placeholder address (via.placeholder.com) when there's no photo, and the API ignores it from older apps. With no photo, avatars show a person icon (as the avatar pill) instead of the Buyootna logo, for people, companies and offices alike, including the chat header, a profile page, an ad's advertiser row and search results. The API returns null for a missing photo or logo (favourites, search, the ad feed) instead of a via.placeholder.com address, which showed an empty grey box when that site was slow or down.",
        ar: "بلاغ QA: بعد تغيير صورة الملف (تعديل الملف) بقيت الصورة القديمة في زر الصورة بالرئيسية وفي نافذة اختر الهوية، لأن الصورة كانت تُحفظ على الحساب بينما يعرضان صورة الملف. الآن يحفظ PATCH /users/profile صورة الفرد على الملف أيضاً، فتظهر في المزيد وزر الصورة ونافذة الهويات بعد الحفظ. ولم يعد التطبيق يرسل عنواناً بديلاً (via.placeholder.com) عند عدم وجود صورة، والواجهة البرمجية تتجاهله من النسخ الأقدم. وبلا صورة تعرض الصور الرمزية أيقونة شخص (مثل زر الصورة) بدل شعار بيوتنا، للأفراد والشركات والمكاتب، بما في ذلك رأس المحادثة وصفحة الملف وصف المعلن في الإعلان ونتائج البحث. وتعيد الواجهة البرمجية null عند عدم وجود صورة أو شعار (المفضلة والبحث وقائمة الإعلانات) بدل عنوان via.placeholder.com الذي كان يظهر مربعاً رمادياً فارغاً عند بطء ذلك الموقع أو تعطله.",
      },
      acceptanceCriteria: {
        en: [
          "Change the photo in تعديل الملف and save: المزيد, the avatar pill on the home and the profile switcher all show the new photo.",
          "Saving the profile without touching the photo keeps the photo there is.",
          "A person, company or office with no photo shows the person icon, not the Buyootna logo.",
          "Chat header, profile page, an ad's advertiser row and company search results show the person icon when there's no photo or logo; never an empty grey box.",
        ],
        ar: [
          "غيّر الصورة في تعديل الملف واحفظ: تظهر الصورة الجديدة في المزيد وزر الصورة بالرئيسية ونافذة اختر الهوية.",
          "حفظ الملف دون تغيير الصورة يُبقي الصورة الحالية.",
          "الفرد أو الشركة أو المكتب بلا صورة يظهر بأيقونة شخص لا بشعار بيوتنا.",
          "رأس المحادثة وصفحة الملف وصف المعلن في الإعلان ونتائج بحث الشركات تعرض أيقونة الشخص عند عدم وجود صورة أو شعار؛ ولا مربع رمادي فارغ أبداً.",
        ],
      },
      testScenarios: {
        en: [
          "Individual with no photo: المزيد shows the person icon; add a photo and save; go to the home: the pill shows it; open the switcher: the individual row shows it.",
          "Change only the name and save: the photo stays.",
        ],
        ar: [
          "فرد بلا صورة: المزيد يعرض أيقونة الشخص؛ أضف صورة واحفظ؛ في الرئيسية يظهرها زر الصورة؛ وفي نافذة الهويات يظهرها صف الفرد.",
          "غيّر الاسم فقط واحفظ: تبقى الصورة.",
        ],
      },
      updatedIn: "fix/no-placeholder-images",
    },
    {
      id: "mobile-property-age-optional",
      title: {
        en: "«عمر العقار» is optional when adding an ad",
        ar: "«عمر العقار» اختياري عند إضافة إعلان",
      },
      priority: "P2",
      story: {
        en: "Owner: «عمر العقار» on إضافة إعلان (people and offices) is optional, like «الرقم الالي للعقار»: no red star, and «معاينة الاعلان» no longer waits for it on a house, an apartment or any category that shows it. When filled in it still goes on the ad. The API already took it as optional.",
        ar: "المالك: «عمر العقار» في إضافة إعلان (للأفراد والمكاتب) اختياري، مثل «الرقم الالي للعقار»: بلا نجمة حمراء، ولا تنتظره «معاينة الاعلان» في البيت أو الشقة أو أي فئة تعرضه. وإن كُتب يُنشر مع الإعلان. والواجهة البرمجية تعتبره اختيارياً أصلاً.",
      },
      acceptanceCriteria: {
        en: [
          "«عمر العقار» has no star.",
          "A house ad with every required field but no age can be previewed and published.",
          "An age that is filled in shows on the published ad.",
        ],
        ar: [
          "«عمر العقار» بلا نجمة.",
          "إعلان بيت بكل الحقول المطلوبة دون عمر يمكن معاينته ونشره.",
          "العمر المكتوب يظهر في الإعلان المنشور.",
        ],
      },
      testScenarios: {
        en: [
          "As a person and as an office: add a house ad without «عمر العقار»; preview and publish.",
          "Automated: useListingStore.spec (no age needed for a house or land).",
        ],
        ar: [
          "كفرد وكمكتب: أضف إعلان بيت دون «عمر العقار»؛ عاين وانشر.",
          "آلياً: useListingStore.spec (لا حاجة للعمر في البيت أو الأرض).",
        ],
      },
      updatedIn: "fix/property-age-optional",
    },
    {
      id: "mobile-automated-number-optional-no-fake-office-data",
      title: {
        en: "«الرقم الالي للعقار» is optional; office ads start empty (no made-up values, no fake publish); delete dialogs put «إلغاء» under «حذف»",
        ar: "«الرقم الالي للعقار» اختياري؛ إعلان المكتب يبدأ فارغاً (لا قيم مختلقة ولا نشر وهمي)؛ ونوافذ الحذف تضع «إلغاء» تحت «حذف»",
      },
      priority: "P1",
      story: {
        en: "Owner notes. (1) «الرقم الالي للعقار» on إضافة إعلان (people and offices) is optional: no red star, and «معاينة الاعلان» no longer waits for it. The API already took it as optional. (2) An office's إضافة إعلان started with made-up values typed in — PACI 768954093, the address «الكويت، شارع الخليج العربي», 300 م2, «جديد», the years 2019/2025 and a price of 150,000 — so an office that skipped a field could publish them; an empty size was also sent as 300. Every field now starts empty (the examples stay as placeholders). (3) In the same form, the «معاينة الإعلان» dialog's «تأكيد ونشر» said «تم نشر الإعلان بنجاح» and published nothing; «معاينة الاعلان» now opens the full preview, where the ad is checked and really published. (4) «حذف ملف الشركة …» and «حذف الحساب نهائياً» show «حذف» first and «إلغاء» under it.",
        ar: "ملاحظات المالك. (1) «الرقم الالي للعقار» في إضافة إعلان (للأفراد والمكاتب) اختياري: بلا نجمة حمراء، ولا تنتظره «معاينة الاعلان». والواجهة البرمجية تعتبره اختيارياً أصلاً. (2) كانت إضافة إعلان المكتب تبدأ بقيم مختلقة مكتوبة — الرقم الآلي 768954093، والعنوان «الكويت، شارع الخليج العربي»، و300 م2، و«جديد»، والسنتان 2019/2025، والسعر 150,000 — فيمكن أن ينشرها المكتب إن تجاوز حقلاً؛ وكانت المساحة الفارغة تُرسل 300. صارت كل الحقول تبدأ فارغة (وتبقى الأمثلة نصاً توضيحياً). (3) في النموذج نفسه كان «تأكيد ونشر» في نافذة «معاينة الإعلان» يقول «تم نشر الإعلان بنجاح» ولا ينشر شيئاً؛ صارت «معاينة الاعلان» تفتح المعاينة الكاملة حيث يُفحص الإعلان ويُنشر فعلاً. (4) «حذف ملف الشركة …» و«حذف الحساب نهائياً» تعرضان «حذف» أولاً و«إلغاء» تحته.",
      },
      acceptanceCriteria: {
        en: [
          "إضافة إعلان: «الرقم الالي للعقار» has no star; the ad previews and publishes without it.",
          "An office's إضافة إعلان opens with every field empty; nothing made-up reaches a published ad.",
          "An office's «معاينة الاعلان» opens the full preview; nothing claims a publish that didn't happen.",
          "Delete dialogs: «حذف» on top, «إلغاء» under it.",
        ],
        ar: [
          "إضافة إعلان: «الرقم الالي للعقار» بلا نجمة؛ ويُعاين الإعلان ويُنشر دونه.",
          "إضافة إعلان المكتب تفتح وكل الحقول فارغة؛ ولا يصل شيء مختلق إلى إعلان منشور.",
          "«معاينة الاعلان» للمكتب تفتح المعاينة الكاملة؛ ولا شيء يدّعي نشراً لم يحدث.",
          "نوافذ الحذف: «حذف» في الأعلى و«إلغاء» تحته.",
        ],
      },
      testScenarios: {
        en: [
          "As a person: add an ad without «الرقم الالي»; preview and publish.",
          "As an office: open إضافة إعلان (all empty), fill the required fields, «معاينة الاعلان», publish from the preview.",
          "المزيد › الإعدادات › حذف الحساب › حذف هذا الملف فقط: «حذف» above «إلغاء».",
          "Automated: useListingStore.spec, office-add.spec, useDeleteAccount.spec.",
        ],
        ar: [
          "كفرد: أضف إعلاناً دون «الرقم الالي»؛ عاين وانشر.",
          "كمكتب: افتح إضافة إعلان (كلها فارغة)، واملأ المطلوب، ثم «معاينة الاعلان»، وانشر من المعاينة.",
          "المزيد › الإعدادات › حذف الحساب › حذف هذا الملف فقط: «حذف» فوق «إلغاء».",
          "آلياً: useListingStore.spec وoffice-add.spec وuseDeleteAccount.spec.",
        ],
      },
      updatedIn: "fix/automated-number-optional-delete-order",
    },
    {
      id: "mobile-quote-catalogue-types",
      title: {
        en: "«تقديم طلب سعر» to a company: «نوع الطلب» lists every type of the specialty (the classification file)",
        ar: "«تقديم طلب سعر» لشركة: «نوع الطلب» يعرض كل أنواع التخصص (ملف التصنيف)",
      },
      priority: "P1",
      story: {
        en: "QA: with «مجال التخصص» التشطيب, «نوع الطلب» offered a single option — the company's own service «تنظيف المنازل» — while the classification file (Buyootna_RFQ_2Level_Classification) lists ten finishing types. A company that had services offered only those. Now a request to a company (from شركات or its profile) always lists the specialty's types from the catalogue, then the company's own differently named services, then «اخرى». «مجال التخصص» offers the company's registered specialty and the specialties of its services (locked when there's just one; the whole catalogue when it has none). A tapped service card starts on that type under its specialty. Offices keep their own services.",
        ar: "QA: مع «مجال التخصص» التشطيب كان «نوع الطلب» يعرض خياراً واحداً — خدمة الشركة «تنظيف المنازل» — بينما يذكر ملف التصنيف (Buyootna_RFQ_2Level_Classification) عشرة أنواع للتشطيب. فالشركة التي لديها خدمات كانت تعرض خدماتها فقط. الآن يعرض الطلب للشركة (من شركات أو من ملفها) دائماً أنواع التخصص من الكتالوج، ثم خدمات الشركة بأسماء أخرى، ثم «اخرى». ويعرض «مجال التخصص» تخصص الشركة المسجل وتخصصات خدماتها (ثابت إن كان واحداً؛ والكتالوج كله إن لم يكن لها شيء). وبطاقة الخدمة المضغوطة تبدأ على نوعها تحت تخصصه. وتبقى المكاتب على خدماتها.",
      },
      acceptanceCriteria: {
        en: [
          "A company under التشطيب: «نوع الطلب» shows the ten finishing types from the file, its own differently named services, then «اخرى».",
          "A company whose services span two specialties: «مجال التخصص» offers both, and each shows its own types.",
          "The request is sent with the chosen type as its title and the specialty as its category.",
          "A service card on the company's profile opens the sheet on that type.",
          "An office's «تقديم طلب سعر» still lists its own services.",
        ],
        ar: [
          "شركة تحت التشطيب: «نوع الطلب» يعرض أنواع التشطيب العشرة من الملف، ثم خدماتها بأسماء أخرى، ثم «اخرى».",
          "شركة خدماتها في تخصصين: «مجال التخصص» يعرضهما، ولكل منهما أنواعه.",
          "يُرسل الطلب بالنوع المختار عنواناً والتخصص تصنيفاً.",
          "بطاقة خدمة في ملف الشركة تفتح النافذة على نوعها.",
          "«تقديم طلب سعر» للمكتب ما زال يعرض خدماته.",
        ],
      },
      testScenarios: {
        en: [
          "شركات › «كلين اب» › «تقديم طلب سعر»: «نوع الطلب» lists تشطيب شقة … تشطيب جزئي — حمام فقط, then تنظيف المنازل and اخرى; send one.",
          "Open the same from the company's profile and from one of its service cards.",
          "Automated: useQuoteRequestForm.spec (a company with services: the catalogue's types).",
        ],
        ar: [
          "شركات › «كلين اب» › «تقديم طلب سعر»: «نوع الطلب» يعرض تشطيب شقة … تشطيب جزئي — حمام فقط، ثم تنظيف المنازل واخرى؛ أرسل واحداً.",
          "افتح الشيء نفسه من ملف الشركة ومن إحدى بطاقات خدماتها.",
          "آلياً: useQuoteRequestForm.spec (شركة لديها خدمات: أنواع الكتالوج).",
        ],
      },
      updatedIn: "fix/quote-request-catalogue-types",
    },
    {
      id: "mobile-direct-quote-services",
      title: {
        en: "تقديم طلب سعر to a company: its own services, sent to it; dropdowns open over the form",
        ar: "تقديم طلب سعر لشركة: خدماتها هي، ويُرسل إليها؛ والقوائم المنسدلة تفتح فوق النموذج",
      },
      priority: "P0",
      story: {
        en: "QA: the تقديم طلب سعر sheet offered a made-up list (الأثاث / شبكات نت / ديكورات وتصميم) instead of the services catalogue, and from the companies list it sent the request to nobody (it went out as a public request). Now نوع الطلب lists the company's own services (its request types from إضافة خدمة), sent like طلب عرض سعر: the type as the title and its catalogue specialty as the category, addressed to that company. A company with no services yet gets مجال التخصص then نوع الطلب from the catalogue; an office with none can send «اخرى». From the companies list the sheet loads the tapped company (its services and logo) and addresses the request to it. Dropdowns (here and in طلب عرض سعر, the filters, alerts and the governorate/area) open over the fields after them instead of pushing them down, with taller rows and a taller list. The company's تعديل الملف › الرخصة › النشاط offers the same catalogue specialties instead of an old hard-coded list (an older saved activity still shows until changed). مناطق تقديم الخدمة offers جميع مناطق الكويت or one of the six governorates (it mixed in single areas like السالمية), and a company serving all of Kuwait is found by the companies filter for any governorate.",
        ar: "بلاغ QA: نافذة تقديم طلب سعر كانت تعرض قائمة وهمية (الأثاث / شبكات نت / ديكورات وتصميم) بدل دليل الخدمات، ومن قائمة الشركات كانت ترسل الطلب لا لأحد (يخرج كطلب عام). الآن يعرض نوع الطلب خدمات الشركة نفسها (أنواع الطلب من إضافة خدمة)، ويُرسل كما في طلب عرض سعر: النوع عنواناً وتخصصه في الدليل تصنيفاً، موجّهاً إلى تلك الشركة. والشركة بلا خدمات بعد تعرض مجال التخصص ثم نوع الطلب من الدليل؛ والمكتب بلا خدمات يمكنه إرسال «اخرى». ومن قائمة الشركات تُحمّل النافذة الشركة المختارة (خدماتها وشعارها) وتوجّه الطلب إليها. والقوائم المنسدلة (هنا وفي طلب عرض سعر والفلاتر والتنبيهات والمحافظة/المنطقة) تفتح فوق الحقول التي بعدها بدل دفعها للأسفل، بصفوف وقائمة أطول. ونشاط الشركة في تعديل الملف › الرخصة › النشاط يعرض تخصصات الدليل نفسها بدل قائمة قديمة ثابتة (والنشاط القديم المحفوظ يبقى ظاهراً حتى يُغيَّر). ومناطق تقديم الخدمة تعرض جميع مناطق الكويت أو إحدى المحافظات الست (كانت تخلط مناطق مفردة مثل السالمية)، والشركة التي تخدم كل الكويت تظهر في فلتر الشركات لأي محافظة.",
      },
      acceptanceCriteria: {
        en: [
          "No sheet ever shows الأثاث / شبكات نت / ديكورات وتصميم unless a company really offers them.",
          "A company with services: نوع الطلب lists exactly its types; the sent request (company's طلبات خاصة) has that type as its title.",
          "A company with no services: مجال التخصص (required), then نوع الطلب from that specialty.",
          "From الشركات, a request reaches the tapped company's طلبات خاصة, not the public list.",
          "An open dropdown covers the fields below it; they don't move.",
          "Company تعديل الملف › النشاط lists the catalogue specialties (e.g. مكتب هندسي), not the old list.",
          "مناطق تقديم الخدمة lists جميع مناطق الكويت and the six governorates only; a company with جميع مناطق الكويت shows when the companies are filtered by any governorate.",
        ],
        ar: [
          "لا تعرض أي نافذة الأثاث / شبكات نت / ديكورات وتصميم إلا إذا كانت الشركة تقدمها فعلاً.",
          "شركة لها خدمات: نوع الطلب يعرض أنواعها فقط؛ والطلب المرسل (طلبات خاصة بالشركة) عنوانه ذلك النوع.",
          "شركة بلا خدمات: مجال التخصص (مطلوب)، ثم نوع الطلب من ذلك التخصص.",
          "من الشركات يصل الطلب إلى طلبات خاصة للشركة المختارة لا إلى القائمة العامة.",
          "القائمة المنسدلة المفتوحة تغطي الحقول تحتها؛ ولا تتحرك تلك الحقول.",
          "تعديل ملف الشركة › النشاط يعرض تخصصات الدليل (مثل مكتب هندسي) لا القائمة القديمة.",
          "مناطق تقديم الخدمة تعرض جميع مناطق الكويت والمحافظات الست فقط؛ والشركة المختارة لجميع مناطق الكويت تظهر عند تصفية الشركات بأي محافظة.",
        ],
      },
      testScenarios: {
        en: [
          "الشركات › a company with services › طلب عرض سعر: its types; send; sign in as that company: it's in طلبات خاصة.",
          "الشركات › a company with no services › طلب عرض سعر: مجال التخصص, then نوع الطلب.",
          "Open نوع الطلب: the list covers نطاق السعر; pick one and the fields are where they were.",
        ],
        ar: [
          "الشركات › شركة لها خدمات › طلب عرض سعر: أنواعها؛ أرسل؛ ادخل كتلك الشركة: الطلب في طلبات خاصة.",
          "الشركات › شركة بلا خدمات › طلب عرض سعر: مجال التخصص ثم نوع الطلب.",
          "افتح نوع الطلب: القائمة تغطي نطاق السعر؛ اختر نوعاً فتبقى الحقول في مكانها.",
        ],
      },
      updatedIn: "fix/quote-sheet-services",
    },
    {
      id: "mobile-stories-camera",
      title: {
        en: "Stories: an Instagram-style full-screen 9:16 camera (tap for a photo, hold for a video)",
        ar: "القصص: كاميرا بملء الشاشة 9:16 مثل إنستغرام (اضغط لصورة، واضغط مطولاً لفيديو)",
      },
      priority: "P1",
      story: {
        en: "From app 1.7.0 (a new store build: the camera is native code, expo-camera), adding a story opens straight into an in-app camera instead of the system camera. A full-screen 9:16 live view; tap the shutter for a photo, hold it to record a video (a gold ring fills over the 30 s limit; it stops by itself at 30 s; under a second is no video). Flip front/back with the button or a double-tap (not while recording); flash off / auto / on (on keeps the light on while recording); pinch to zoom, or slide up while holding. The gallery button opens the usual picker. Photos are centre-cropped to exactly 9:16; videos record at 720p (portrait is already 9:16). Captures go through the same checks, poster, trimmer and publishing as a pick from the gallery. Without camera access: «فتح الإعدادات», and the gallery still works; without the microphone, videos record silently. On Android the camera waits in photo mode and switches to video for a hold, so recording starts a moment after the hold. In the viewer, a 9:16 photo or video fills the screen edge to edge (a tall phone crops a sliver); other shapes still fit inside. Older app builds keep «اضف قصة جديدة» and the system camera.",
        ar: "من إصدار التطبيق 1.7.0 (إصدار جديد في المتجر: الكاميرا كود أصلي expo-camera) تفتح إضافة قصة مباشرة على كاميرا داخل التطبيق بدل كاميرا النظام. عرض مباشر بملء الشاشة 9:16؛ اضغط زر الالتقاط لصورة، واضغط مطولاً لتسجيل فيديو (تمتلئ حلقة ذهبية حتى حد 30 ثانية؛ ويتوقف وحده عند 30 ثانية؛ وأقل من ثانية لا يُعد فيديو). تبديل الكاميرا الأمامية/الخلفية بالزر أو بضغطتين (ليس أثناء التسجيل)؛ والفلاش مطفأ / تلقائي / يعمل (يعمل يُبقي الضوء أثناء التسجيل)؛ والتقريب بإصبعين أو بالسحب للأعلى أثناء الضغط المطول. وزر المعرض يفتح المنتقي المعتاد. تُقص الصور من الوسط إلى 9:16 تماماً؛ ويُسجل الفيديو بدقة 720p (الطولي 9:16 أصلاً). وتمر اللقطات بالفحوص نفسها والغلاف والقص والنشر كالاختيار من المعرض. بلا إذن الكاميرا: «فتح الإعدادات» ويبقى المعرض متاحاً؛ وبلا الميكروفون يُسجل الفيديو بلا صوت. في Android تنتظر الكاميرا بوضع الصور وتتحول للفيديو عند الضغط المطول، فيبدأ التسجيل بعد لحظة. وفي العارض تملأ الصورة أو الفيديو بنسبة 9:16 الشاشة بالكامل (ويُقص جزء صغير في الهواتف الطويلة)؛ والأشكال الأخرى تبقى داخل الشاشة. وتبقى الإصدارات الأقدم على «اضف قصة جديدة» وكاميرا النظام.",
      },
      acceptanceCriteria: {
        en: [
          "«اضف قصة» opens the full-screen camera at once (no start screen) on 1.7.0.",
          "A tap gives a 9:16 photo in the preview; a hold records until let go, and stops by itself at 30 s.",
          "Flip (button and double-tap), flash off/auto/on, pinch and slide-up zoom all work; flip is disabled while recording.",
          "The gallery button opens the usual picker; × on the preview returns to the camera.",
          "Camera access denied: «فتح الإعدادات» and the gallery still work.",
          "In the viewer, a 9:16 story fills the screen; an older 4:3 story still fits inside.",
        ],
        ar: [
          "«اضف قصة» تفتح الكاميرا بملء الشاشة فوراً (دون شاشة البداية) في الإصدار 1.7.0.",
          "الضغطة تعطي صورة 9:16 في المعاينة؛ والضغط المطول يسجل حتى الإفلات، ويتوقف وحده عند 30 ثانية.",
          "التبديل (بالزر وبضغطتين)، والفلاش مطفأ/تلقائي/يعمل، والتقريب بإصبعين وبالسحب للأعلى تعمل؛ والتبديل معطّل أثناء التسجيل.",
          "زر المعرض يفتح المنتقي المعتاد؛ و× على المعاينة تعود إلى الكاميرا.",
          "عند رفض إذن الكاميرا: «فتح الإعدادات» والمعرض يعملان.",
          "في العارض تملأ القصة 9:16 الشاشة؛ والقصة القديمة 4:3 تبقى داخل الشاشة.",
        ],
      },
      testScenarios: {
        en: [
          "On a real iPhone and Android phone (the simulator has no camera): take a photo, a 5 s video, and a 30 s hold; publish each; open them in the viewer.",
          "Front camera with flash on: a photo, then a video (the light stays on while recording).",
          "Deny the camera in Settings, open «اضف قصة»: the settings prompt; pick from the gallery instead.",
        ],
        ar: [
          "على آيفون وأندرويد حقيقيين (المحاكي بلا كاميرا): التقط صورة، وفيديو 5 ثوانٍ، واضغط مطولاً 30 ثانية؛ انشر كلاً منها؛ وافتحها في العارض.",
          "الكاميرا الأمامية مع الفلاش: صورة ثم فيديو (يبقى الضوء أثناء التسجيل).",
          "ارفض الكاميرا من الإعدادات وافتح «اضف قصة»: طلب الإعدادات؛ واختر من المعرض بدلاً منها.",
        ],
      },
      updatedIn: "feat/story-camera",
    },
    {
      id: "mobile-stories-video-one-minute",
      title: {
        en: "Stories: a video story can be up to 1 minute (was 30 seconds)",
        ar: "القصص: فيديو القصة حتى دقيقة واحدة (كان 30 ثانية)",
      },
      priority: "P1",
      story: {
        en: "The owner asked for longer story videos. A story video can now be up to 60 seconds everywhere: the in-app camera's hold records up to 60 s (the gold ring fills over a minute and it stops by itself at 60 s), the gallery picker allows 60 s, the trim bar keeps 1 to 60 s of a longer video (starting with its first minute), and the start screen reads «صورة أو فيديو حتى 60 ثانية». The phone refuses over 60 s with «مدة الفيديو تتجاوز 60 ثانية», and so does the server (it allows 60.5 s for the encoder's rounding, as reels). The 50 MB cap, photos (5 s in the viewer) and reels are unchanged; the viewer plays a video for its own length.",
        ar: "طلب المالك فيديوهات قصص أطول. صار فيديو القصة حتى 60 ثانية في كل مكان: الضغط المطول في كاميرا التطبيق يسجل حتى 60 ثانية (تمتلئ الحلقة الذهبية خلال دقيقة ويتوقف وحده عند 60 ثانية)، ومنتقي المعرض يسمح بـ 60 ثانية، وشريط القص يحتفظ بجزء من ثانية إلى 60 ثانية من الفيديو الأطول (يبدأ بأول دقيقة منه)، وشاشة البداية تقول «صورة أو فيديو حتى 60 ثانية». ويرفض الهاتف ما يزيد عن 60 ثانية برسالة «مدة الفيديو تتجاوز 60 ثانية»، وكذلك الخادم (يسمح بـ 60.5 ثانية لتقريب الترميز، مثل الريلز). ولا يتغير حد 50 ميجابايت ولا الصور (5 ثوانٍ في العارض) ولا الريلز؛ والعارض يشغل الفيديو بطوله.",
      },
      acceptanceCriteria: {
        en: [
          "Holding the shutter records up to 60 s and stops by itself at 60 s; the ring fills over a minute.",
          "A 45 s gallery video posts as it is, with no alert.",
          "A 2-minute video opens the trim bar on 0:00 - 1:00; the kept part can't pass 60 s.",
          "A 61 s video (where there's no trim bar) is refused with «مدة الفيديو تتجاوز 60 ثانية».",
          "The server accepts up to 60.5 s and refuses longer with the same message.",
          "A 60 s story plays to its end in the viewer, then moves on.",
        ],
        ar: [
          "الضغط المطول على زر الالتقاط يسجل حتى 60 ثانية ويتوقف وحده عند 60 ثانية؛ وتمتلئ الحلقة خلال دقيقة.",
          "فيديو 45 ثانية من المعرض يُنشر كما هو دون تنبيه.",
          "فيديو دقيقتين يفتح شريط القص على 0:00 - 1:00؛ ولا يتجاوز الجزء المحفوظ 60 ثانية.",
          "فيديو 61 ثانية (حيث لا يوجد شريط قص) يُرفض برسالة «مدة الفيديو تتجاوز 60 ثانية».",
          "يقبل الخادم حتى 60.5 ثانية ويرفض الأطول بالرسالة نفسها.",
          "قصة 60 ثانية تُشغَّل حتى نهايتها في العارض ثم تنتقل.",
        ],
      },
      testScenarios: {
        en: [
          "On a real phone with app 1.7.0: hold the shutter for 50 s, publish, and watch it to the end in the viewer.",
          "Hold past a minute: recording stops at 60 s.",
          "Pick a 2-minute video from the gallery: the trimmer keeps the first minute; move it and publish.",
          "Automated: api video-probe.spec (60.5 s passes, 60.6 s too_long) and mobile StoryComposer/videoEditor/useStoryCamera/publishStory specs.",
        ],
        ar: [
          "على هاتف حقيقي بإصدار 1.7.0: اضغط مطولاً 50 ثانية وانشر وشاهدها حتى النهاية في العارض.",
          "اضغط مطولاً أكثر من دقيقة: يتوقف التسجيل عند 60 ثانية.",
          "اختر فيديو دقيقتين من المعرض: يحتفظ القص بأول دقيقة؛ حرّكه وانشر.",
          "آلياً: اختبار api video-probe.spec (60.5 ثانية تمر و60.6 too_long) واختبارات التطبيق StoryComposer وvideoEditor وuseStoryCamera وpublishStory.",
        ],
      },
      updatedIn: "feat/story-video-one-minute",
    },
    {
      id: "mobile-launch-animation-faster",
      title: {
        en: "Opening the app: the logo animation plays in about 3 seconds",
        ar: "فتح التطبيق: حركة الشعار في نحو 3 ثوانٍ",
      },
      priority: "P2",
      story: {
        en: "When the app opens, the navy logo animation plays in about 3 seconds instead of 5.6, then fades to the home screen as before. With iOS Reduce Motion on, the still logo shows for 0.32 s instead of 0.6 s.",
        ar: "عند فتح التطبيق تظهر حركة الشعار على الخلفية الكحلية في نحو 3 ثوانٍ بدلاً من 5.6، ثم تختفي تدريجياً إلى الرئيسية كما كانت. ومع تفعيل «تقليل الحركة» في iOS يظهر الشعار ثابتاً 0.32 ثانية بدلاً من 0.6.",
      },
      acceptanceCriteria: {
        en: [
          "From a cold start, the logo animation ends in about 3 seconds.",
          "It still plays in full, without being cut, and fades to home.",
        ],
        ar: [
          "من تشغيل جديد تنتهي حركة الشعار في نحو 3 ثوانٍ.",
          "تظهر كاملة دون قطع، ثم تختفي تدريجياً إلى الرئيسية.",
        ],
      },
      testScenarios: {
        en: ["Close the app fully, open it, and time the animation."],
        ar: ["أغلق التطبيق تماماً وافتحه وقِس مدة الحركة."],
      },
      updatedIn: "fix/launch-animation-3s",
    },
    {
      id: "mobile-profile-highlights-in-header",
      title: {
        en: "Company and office profiles: highlights inside the header card",
        ar: "ملف الشركة والمكتب: المميزة داخل بطاقة الملف",
      },
      priority: "P2",
      story: {
        en: "On a company's or an office's profile, the highlights (المميزة) are a row of circles inside the header card, under the name, rating and bio and above الخدمات / الأعمال (الاعلانات for an office), instead of below the card. The row scrolls sideways and a tap plays the highlight. With no highlights, the card is as before. «لا توجد تقييمات بعد» and «(N تقييم)» get a taller line, so they're no longer cut.",
        ar: "في ملف الشركة أو المكتب تظهر المميزة كصف دوائر داخل بطاقة الملف، تحت الاسم والتقييم والنبذة وفوق الخدمات / الأعمال (الاعلانات للمكتب)، بدلاً من أسفل البطاقة. يمكن تمرير الصف أفقياً، والضغط على دائرة يشغّلها. ومن دون مميزة تبقى البطاقة كما كانت. كما أصبح لـ«لا توجد تقييمات بعد» و«(N تقييم)» ارتفاع سطر أكبر فلا يُقصّ النص.",
      },
      acceptanceCriteria: {
        en: [
          "The highlights show inside the header card, between the rating/bio and the numbers, on company and office profiles.",
          "A tap on a highlight plays it in the stories viewer.",
          "A profile without highlights shows the card as before, with no gap.",
          "«لا توجد تقييمات بعد» is shown in full.",
        ],
        ar: [
          "تظهر المميزة داخل بطاقة الملف بين التقييم/النبذة والأرقام في ملف الشركة والمكتب.",
          "الضغط على مميزة يشغّلها في عارض القصص.",
          "الملف دون مميزة تظهر بطاقته كما كانت دون فراغ.",
          "يظهر «لا توجد تقييمات بعد» كاملاً.",
        ],
      },
      testScenarios: {
        en: [
          "Open a company with highlights and an office with highlights; check the row's place and tap one.",
          "Open a company without highlights or reviews; check the card and «لا توجد تقييمات بعد».",
        ],
        ar: [
          "افتح شركة لها مميزة ومكتباً له مميزة، وتحقق من مكان الصف واضغط إحداها.",
          "افتح شركة دون مميزة أو تقييمات، وتحقق من البطاقة و«لا توجد تقييمات بعد».",
        ],
      },
      updatedIn: "feat/highlights-in-header",
    },
    {
      id: "mobile-publish-same-package-once",
      title: {
        en: "Publishing: the same package bought several times is one choice",
        ar: "النشر: الباقة نفسها المشتراة أكثر من مرة تظهر خياراً واحداً",
      },
      priority: "P1",
      story: {
        en: "Buying the same package several times gives one slot per purchase. «اختر الباقة لنشر الإعلان» (and the republish sheet) listed each one, e.g. «باقة الذهبية · متبقي لديك 1 إعلان» five times. Now slots of the same plan, benefits and end date are one row with their ads added up («متبقي لديك 5 إعلان في هذه الباقة»). With only one kind of package left, نشر publishes from it straight away, without the sheet. Different packages, the free ad, and slots ending on different days still show apart.",
        ar: "شراء الباقة نفسها أكثر من مرة يعطي رصيداً لكل عملية شراء. وكانت «اختر الباقة لنشر الإعلان» (ونافذة إعادة النشر) تعرض كلاً منها، مثل «باقة الذهبية · متبقي لديك 1 إعلان» خمس مرات. والآن تظهر أرصدة الباقة نفسها بالمزايا وتاريخ الانتهاء نفسيهما صفاً واحداً مع جمع إعلاناتها («متبقي لديك 5 إعلان في هذه الباقة»). وإذا لم يبقَ إلا نوع واحد من الباقات يُنشر الإعلان منها مباشرة دون النافذة. أما الباقات المختلفة والإعلان المجاني والأرصدة التي تنتهي في أيام مختلفة فتظهر منفصلة.",
      },
      acceptanceCriteria: {
        en: [
          "Five purchases of the same package show as one row with 5 ads.",
          "With only that package, نشر publishes without asking which package.",
          "A free ad plus a package, or two different packages, still open the sheet with one row each.",
          "Publishing uses up one ad; the row then shows one fewer.",
        ],
        ar: [
          "خمس عمليات شراء للباقة نفسها تظهر صفاً واحداً بخمسة إعلانات.",
          "مع هذه الباقة وحدها يُنشر الإعلان دون سؤال عن الباقة.",
          "الإعلان المجاني مع باقة، أو باقتان مختلفتان، تفتح النافذة بصف لكل منها.",
          "النشر يستهلك إعلاناً واحداً، ثم يُظهر الصف إعلاناً أقل.",
        ],
      },
      testScenarios: {
        en: [
          "With an account holding the same package several times, add an ad and press إضافة الاعلان.",
          "Buy a different package, add another ad, and check the sheet's rows.",
        ],
        ar: [
          "بحساب لديه الباقة نفسها عدة مرات أضف إعلاناً واضغط إضافة الاعلان.",
          "اشترِ باقة مختلفة وأضف إعلاناً آخر وتحقق من صفوف النافذة.",
        ],
      },
      updatedIn: "fix/group-same-packages",
    },
    {
      id: "mobile-ad-success-badge",
      title: {
        en: "Ad published: the green badge shows whole",
        ar: "نشر الإعلان: الشارة الخضراء تظهر كاملة",
      },
      priority: "P2",
      story: {
        en: "After publishing an ad, «تم إضافة الاعلان بنجاح!» shows the green verified badge with its check. Its left and right edges were cut off (a hand-drawn copy ran past its box); it is now the app's success icon, the same one other success sheets use, at 74×75.",
        ar: "بعد نشر الإعلان تظهر «تم إضافة الاعلان بنجاح!» مع الشارة الخضراء وعلامة الصح. وكانت حافتاها اليمنى واليسرى مقصوصتين (نسخة مرسومة يدوياً تتجاوز إطارها)؛ وهي الآن أيقونة النجاح في التطبيق، نفسها في نوافذ النجاح الأخرى، بمقاس 74×75.",
      },
      acceptanceCriteria: {
        en: [
          "The badge's scalloped edge is round all the way, with nothing cut on either side.",
          "It matches the badge on the other success sheets.",
        ],
        ar: [
          "حافة الشارة المتموجة مستديرة بالكامل دون قص من أي جهة.",
          "تطابق الشارة في نوافذ النجاح الأخرى.",
        ],
      },
      testScenarios: {
        en: ["Publish an ad and look at the badge on the success sheet."],
        ar: ["انشر إعلاناً وانظر إلى الشارة في نافذة النجاح."],
      },
      updatedIn: "fix/ad-success-badge",
    },
    {
      id: "mobile-payment-no-signin-prompt",
      title: {
        en: "Paying: no «Wants to Use … to Sign In» prompt before Tap",
        ar: "الدفع: لا تظهر رسالة «Wants to Use … to Sign In» قبل Tap",
      },
      priority: "P1",
      story: {
        en: "On iPhone, paying for a package («الدفع») or for featuring an ad first showed iOS's «“Buyootna” Wants to Use “checkout.tap.company” to Sign In», which reads like a login and puts people off paying. The Tap page now opens in a private session, so it opens straight away without that prompt. Paying, coming back to the app and the result are unchanged; a page closed early is still checked with the server.",
        ar: "على iPhone كان الدفع لباقة («الدفع») أو لتمييز إعلان يُظهر أولاً رسالة iOS «“Buyootna” Wants to Use “checkout.tap.company” to Sign In» التي تبدو كتسجيل دخول وتُنفّر من الدفع. والآن تُفتح صفحة Tap في جلسة خاصة فتظهر مباشرة دون هذه الرسالة. أما الدفع والعودة إلى التطبيق والنتيجة فكما كانت، والصفحة المغلقة مبكراً ما زال يُتحقق منها لدى الخادم.",
      },
      acceptanceCriteria: {
        en: [
          "Tapping pay on «الدفع» opens Tap's page directly, with no «Wants to Use … to Sign In» alert.",
          "The same when paying to feature an ad.",
          "A successful payment comes back to the app and shows success; a cancelled one doesn't charge.",
        ],
        ar: [
          "الضغط على الدفع في «الدفع» يفتح صفحة Tap مباشرة دون تنبيه «Wants to Use … to Sign In».",
          "وكذلك عند الدفع لتمييز إعلان.",
          "الدفع الناجح يعود إلى التطبيق ويظهر النجاح؛ والملغى لا يخصم شيئاً.",
        ],
      },
      testScenarios: {
        en: [
          "iPhone: الباقات › a package › الدفع › pay: Tap opens at once; pay with a test card and check the success screen.",
          "iPhone: نشاطي › an ad › تمييز › pay: same.",
        ],
        ar: [
          "iPhone: الباقات › باقة › الدفع › ادفع: تفتح Tap مباشرة؛ ادفع ببطاقة اختبار وتحقق من شاشة النجاح.",
          "iPhone: نشاطي › إعلان › تمييز › ادفع: الأمر نفسه.",
        ],
      },
      updatedIn: "fix/payment-no-signin-prompt",
    },
    {
      id: "mobile-admin-grant-popup",
      title: {
        en: "Exceptional features from the admin show as a popup",
        ar: "المميزات الاستثنائية من الإدارة تظهر في نافذة منبثقة",
      },
      priority: "P1",
      story: {
        en: "When the admin grants «مميزات استثنائية» with «إشعار داخل التطبيق», the notice no longer waits in «الإشعارات» only: the app shows it once as a popup with its title and text, «عرض الرصيد» (opens «رصيد الحساب» as the persona it was granted to) and «إغلاق». It shows when the app opens, when it comes back to the front, or when the push arrives while it's open. Shown means read, so it doesn't repeat; the notice stays in «الإشعارات».",
        ar: "حين تمنح الإدارة «مميزات استثنائية» مع «إشعار داخل التطبيق» لم يعد الإشعار ينتظر في «الإشعارات» فقط: يعرضه التطبيق مرة واحدة في نافذة منبثقة بعنوانه ونصه، مع «عرض الرصيد» (يفتح «رصيد الحساب» بالهوية التي مُنحت لها) و«إغلاق». تظهر عند فتح التطبيق أو العودة إليه أو وصول الإشعار وهو مفتوح. وظهورها يعني قراءته فلا يتكرر، ويبقى الإشعار في «الإشعارات».",
      },
      acceptanceCriteria: {
        en: [
          "After a grant with «إشعار داخل التطبيق», the next app open shows the popup once.",
          "«عرض الرصيد» opens «رصيد الحساب»; «إغلاق» closes it.",
          "Reopening the app doesn't show it again; the notice is read in «الإشعارات».",
        ],
        ar: [
          "بعد منح مع «إشعار داخل التطبيق» يعرض أول فتح للتطبيق النافذة مرة واحدة.",
          "«عرض الرصيد» يفتح «رصيد الحساب» و«إغلاق» يغلقها.",
          "إعادة فتح التطبيق لا تعرضها مرة أخرى، والإشعار مقروء في «الإشعارات».",
        ],
      },
      testScenarios: {
        en: [
          "In the admin, grant a test account 1 ad with «إشعار داخل التطبيق». With the app open, the popup appears when the push arrives; tap «عرض الرصيد». Grant again with the app closed, open it, and see the popup.",
        ],
        ar: [
          "من لوحة التحكم امنح حساب اختبار إعلاناً واحداً مع «إشعار داخل التطبيق». والتطبيق مفتوح تظهر النافذة عند وصول الإشعار؛ اضغط «عرض الرصيد». امنح مرة أخرى والتطبيق مغلق ثم افتحه وشاهد النافذة.",
        ],
      },
      updatedIn: "feat/admin-grant-popup",
    },
    {
      id: "mobile-payment-result-text",
      title: {
        en: "Payment result: the message lines no longer run into each other",
        ar: "نتيجة الدفع: لم تعد أسطر الرسالة تتداخل",
      },
      priority: "P2",
      story: {
        en: "On «تعذر إتمام الدفع», the two lines of «لم نتمكن من إتمام عملية الدفع…» overlapped: a 21px line and a negative letter spacing that breaks Arabic letters. The message now has a 24px line and no letter spacing, and the title a 26px line; the success message gets the same.",
        ar: "في «تعذر إتمام الدفع» كان سطرا «لم نتمكن من إتمام عملية الدفع…» يتداخلان: ارتفاع سطر 21 بكسل وتباعد حروف سالب يكسر الحروف العربية. والآن للرسالة ارتفاع سطر 24 بكسل دون تباعد حروف، وللعنوان 26 بكسل، وكذلك رسالة النجاح.",
      },
      acceptanceCriteria: {
        en: [
          "The failed payment message shows two clear lines, nothing overlapping or cut.",
          "The success message reads the same way.",
        ],
        ar: [
          "رسالة فشل الدفع تظهر في سطرين واضحين دون تداخل أو قص.",
          "وكذلك رسالة النجاح.",
        ],
      },
      testScenarios: {
        en: [
          "Pay with a declined test card: read «تعذر إتمام الدفع»; then pay successfully and read the success message.",
        ],
        ar: [
          "ادفع ببطاقة اختبار مرفوضة واقرأ «تعذر إتمام الدفع»؛ ثم ادفع بنجاح واقرأ رسالة النجاح.",
        ],
      },
      updatedIn: "fix/payment-failed-text",
    },
    {
      id: "mobile-payment-outage-gift",
      title: {
        en: "Payment gateway down: sorry, WhatsApp, and one free ad",
        ar: "تعطل بوابة الدفع: اعتذار وواتساب وإعلان مجاني واحد",
      },
      priority: "P0",
      story: {
        en: "When Tap refuses to create a charge (an invalid key, the gateway down), «اتمام الدفع» no longer shows Tap's raw «Invalid API Key». Buying an ad package gives the account one free ad instead, once: «هدية من بيوتنا», and a 0 KWD invoice «هدية — تعطل الدفع: إعلان واحد». After that, and for featuring an ad or a company plan, «نعتذر عن هذا العطل» shows with «تواصل عبر واتساب» (96599507399) and «إغلاق»; the attempt's invoice is cancelled. App versions without the popup show the same apology, with the number, in «خطأ». Once Tap accepts charges again, payment works as before.",
        ar: "حين ترفض Tap إنشاء عملية الدفع (مفتاح غير صالح أو تعطل البوابة) لم يعد «اتمام الدفع» يعرض رسالة Tap «Invalid API Key». شراء باقة إعلانات يمنح الحساب بدلاً منها إعلاناً مجانياً واحداً مرة واحدة: «هدية من بيوتنا» وفاتورة بصفر د.ك «هدية — تعطل الدفع: إعلان واحد». وبعدها، ولتمييز إعلان أو اشتراك شركة، تظهر «نعتذر عن هذا العطل» مع «تواصل عبر واتساب» (96599507399) و«إغلاق»، وتُلغى فاتورة المحاولة. والإصدارات التي لا تعرف النافذة تعرض الاعتذار نفسه مع الرقم في «خطأ». وحين تعود Tap للعمل يعود الدفع كما كان.",
      },
      acceptanceCriteria: {
        en: [
          "With Tap refusing charges, the first package purchase shows «هدية من بيوتنا» and the wallet has one more ad.",
          "A second purchase on the same account shows «نعتذر عن هذا العطل»; «تواصل عبر واتساب» opens WhatsApp on 96599507399.",
          "No «Invalid API Key» text reaches the user.",
          "With Tap working, payment opens Tap's page as before.",
        ],
        ar: [
          "مع رفض Tap، أول شراء باقة يعرض «هدية من بيوتنا» ويزيد الرصيد إعلاناً واحداً.",
          "الشراء الثاني من الحساب نفسه يعرض «نعتذر عن هذا العطل» و«تواصل عبر واتساب» يفتح واتساب على 96599507399.",
          "لا يصل نص «Invalid API Key» إلى المستخدم.",
          "حين تعمل Tap يفتح الدفع صفحة Tap كما كان.",
        ],
      },
      testScenarios: {
        en: [
          "On a server with a wrong TAP_SECRET_KEY: buy «الباقة الاساسية» and read the gift; buy again and tap «تواصل عبر واتساب»; feature an ad and read the apology. In the admin, the account has a 0 KWD gift invoice and the cancelled attempts.",
        ],
        ar: [
          "على خادم بمفتاح TAP_SECRET_KEY خاطئ: اشترِ «الباقة الاساسية» واقرأ الهدية؛ اشترِ مرة أخرى واضغط «تواصل عبر واتساب»؛ ميّز إعلاناً واقرأ الاعتذار. وفي لوحة التحكم للحساب فاتورة هدية بصفر د.ك والمحاولات الملغاة.",
        ],
      },
      updatedIn: "hotfix/payment-outage-gift",
    },
    {
      id: "mobile-ad-placeholder-buyootna",
      title: {
        en: "An ad without photos shows the Buyootna image (Figma 5979:198246)",
        ar: "الإعلان دون صور يعرض صورة بيوتنا (فيجما 5979:198246)",
      },
      priority: "P2",
      story: {
        en: "Ads with no photos showed a grey «لا توجد صوره» picture. They now show the Buyootna logo on the navy and gold gradient from Figma (5979:198246), wherever an ad's photo would be: home and the market's photo cards, the ad page, the details sheet, نشاطي and archived ads, the ad preview, and property cards in chat.",
        ar: "كانت الإعلانات دون صور تعرض صورة رمادية «لا توجد صوره». والآن تعرض شعار بيوتنا على التدرج الكحلي والذهبي من فيجما (5979:198246) أينما تظهر صورة الإعلان: بطاقات الرئيسية وصور السوق، وصفحة الإعلان، ونافذة التفاصيل، ونشاطي والإعلانات المؤرشفة، ومعاينة الإعلان، وبطاقات العقار في المحادثة.",
      },
      acceptanceCriteria: {
        en: [
          "An ad with no photos shows the Buyootna image, not «لا توجد صوره», everywhere its photo would be.",
          "The image fills its place with no white edge.",
          "Ads with photos are unchanged.",
        ],
        ar: [
          "الإعلان دون صور يعرض صورة بيوتنا لا «لا توجد صوره» أينما تظهر صورته.",
          "تملأ الصورة مكانها دون حافة بيضاء.",
          "الإعلانات ذات الصور كما هي.",
        ],
      },
      testScenarios: {
        en: [
          "Publish an ad without photos; find it on the home feed, open it, open its details sheet, and check نشاطي.",
          "Share it in a chat as a property card.",
        ],
        ar: [
          "انشر إعلاناً دون صور؛ ابحث عنه في الرئيسية وافتحه وافتح نافذة تفاصيله وتحقق من نشاطي.",
          "شاركه في محادثة كبطاقة عقار.",
        ],
      },
      updatedIn: "feat/ad-placeholder-figma",
    },
    {
      id: "mobile-company-service-card-quote",
      title: {
        en: "Company profile: tapping a service opens «طلب عرض سعر» with that service chosen",
        ar: "ملف الشركة: الضغط على خدمة يفتح «طلب عرض سعر» وهي مختارة",
      },
      priority: "P1",
      story: {
        en: "On a company's profile, each card in «الخدمات» can be tapped and shows «اطلب عرض سعر ‹». Tapping it opens the quote sheet with «نوع الطلب» already set to that service; the customer can still change it. «طلب عرض سعر» at the bottom still opens the sheet with nothing chosen. A guest is asked to sign in first. On the account's own company, or one that can't take requests (blocked, no subscription), the cards are only shown.",
        ar: "في ملف الشركة يمكن الضغط على كل خدمة في «الخدمات» ويظهر عليها «اطلب عرض سعر ‹». الضغط عليها يفتح نافذة طلب عرض السعر و«نوع الطلب» مختار عليها، ويمكن للعميل تغييره. وزر «طلب عرض سعر» في الأسفل يفتح النافذة دون اختيار كما كان. ويُطلب من الزائر تسجيل الدخول أولاً. وفي ملف شركة المستخدم نفسه أو شركة لا تستقبل الطلبات (محظورة أو دون اشتراك) تُعرض الخدمات فقط دون ضغط.",
      },
      acceptanceCriteria: {
        en: [
          "Tapping a service opens the quote sheet with that service as «نوع الطلب».",
          "The service can be changed in the sheet, and the request is sent with the chosen one.",
          "Closing the sheet and tapping another service chooses the new one.",
          "The bottom «طلب عرض سعر» opens the sheet with no service chosen.",
          "A guest gets the sign-in sheet; the own company and a company that takes no requests have no tappable cards.",
        ],
        ar: [
          "الضغط على خدمة يفتح نافذة طلب السعر وهي مختارة في «نوع الطلب».",
          "يمكن تغيير الخدمة في النافذة، ويُرسل الطلب بالخدمة المختارة.",
          "بعد إغلاق النافذة والضغط على خدمة أخرى تُختار الخدمة الجديدة.",
          "زر «طلب عرض سعر» في الأسفل يفتح النافذة دون خدمة مختارة.",
          "الزائر تظهر له نافذة تسجيل الدخول، ولا يمكن الضغط على الخدمات في ملف الشركة نفسها أو شركة لا تستقبل الطلبات.",
        ],
      },
      testScenarios: {
        en: [
          "As a signed-in individual, open a company with services › الخدمات, tap «تصميم الواجهات», check «نوع الطلب», send the request and find it in the company's requests.",
          "Close the sheet, tap another service, then use the bottom button.",
          "Repeat as a guest, and as the company viewing its own profile.",
        ],
        ar: [
          "كمستخدم مسجّل افتح شركة لها خدمات › الخدمات واضغط «تصميم الواجهات»، وتحقق من «نوع الطلب»، ثم أرسل الطلب وابحث عنه في طلبات الشركة.",
          "أغلق النافذة واضغط خدمة أخرى، ثم جرّب الزر السفلي.",
          "كرّر كزائر، وكالشركة وهي تعرض ملفها.",
        ],
      },
      updatedIn: "feat/service-card-quote",
    },
    {
      id: "mobile-home-all-tab-story-cancel-delete",
      title: {
        en: "Home opens on «الكل»; a story can be cancelled while it uploads and deleted in one tap",
        ar: "الرئيسية تفتح على «الكل»؛ وإلغاء القصة أثناء رفعها وحذفها بضغطة",
      },
      priority: "P1",
      story: {
        en: "Owner: three changes. The individual home has «الكل» before بيع / إيجار / بدل, chosen by default: every listing, whatever its type. While a story uploads, «إلغاء النشر» on the opened story, or × on its card in the studio's «الآن», cancels it: the transfer itself stops (it doesn't go on in the background), nothing is retried or published, and what had reached the server is deleted. Cancelled just as it was being published, the story is taken down again. During «جاري التجهيز…» the phone finishes compressing the video, but nothing is uploaded after. Deleting no longer needs ⋮: a trash on your own story in the viewer, and a trash on each live card in the studio, both after «حذف القصة؟».",
        ar: "المالك: ثلاثة تغييرات. في رئيسية الأفراد «الكل» قبل بيع / إيجار / بدل، وهي المختارة عند الفتح: كل الإعلانات مهما كان نوعها. وأثناء رفع القصة يلغيها «إلغاء النشر» في القصة المفتوحة أو × على بطاقتها في «الآن» بالاستوديو: يتوقف النقل نفسه (لا يستمر في الخلفية)، ولا يُعاد شيء ولا يُنشر، ويُحذف ما وصل إلى الخادم. وإن أُلغيت لحظة نشرها تُزال القصة. وأثناء «جاري التجهيز…» يُكمل الهاتف ضغط الفيديو لكن لا يُرفع شيء بعده. والحذف لم يعد يحتاج ⋮: سلة على قصتك في العارض، وسلة على كل بطاقة حية في الاستوديو، وكلاهما بعد «حذف القصة؟».",
      },
      acceptanceCriteria: {
        en: [
          "The home opens on «الكل» with sale, rent and exchange listings together.",
          "Cancelling mid-upload closes the story, stops the data transfer and posts nothing; another story can be posted at once.",
          "The trash on an own story, and on a live card in the studio, deletes it after confirming; other people's stories have no trash.",
        ],
        ar: [
          "تفتح الرئيسية على «الكل» وفيها إعلانات البيع والإيجار والبدل معاً.",
          "الإلغاء أثناء الرفع يغلق القصة ويوقف نقل البيانات ولا ينشر شيئاً؛ ويمكن نشر قصة أخرى فوراً.",
          "السلة على قصتك، وعلى البطاقة الحية في الاستوديو، تحذفها بعد التأكيد؛ ولا سلة على قصص الآخرين.",
        ],
      },
      testScenarios: {
        en: [
          "Open the app: «الكل» is selected; switch to إيجار and back.",
          "Post a long video › open it at about 30% › إلغاء النشر: nothing is posted; post a photo straight after.",
          "Own story › trash › حذف. Studio › trash on a live card › حذف.",
          "Automated: uploadToSlot.spec, publishStory.spec, storyUploadStore.spec, PendingStoryPreview.spec, StudioUploadCard.spec, StoryViewer.spec, StoryStudio.spec.",
        ],
        ar: [
          "افتح التطبيق: «الكل» مختارة؛ انتقل إلى إيجار ثم ارجع.",
          "انشر فيديو طويلاً › افتحه عند نحو 30% › إلغاء النشر: لا يُنشر شيء؛ ثم انشر صورة مباشرة.",
          "قصتك › السلة › حذف. الاستوديو › السلة على بطاقة حية › حذف.",
          "آلياً: uploadToSlot.spec وpublishStory.spec وstoryUploadStore.spec وPendingStoryPreview.spec وStudioUploadCard.spec وStoryViewer.spec وStoryStudio.spec.",
        ],
      },
      updatedIn: "hotfix/home-all-tab-story-cancel-delete",
    },
    {
      id: "mobile-address-order-area-map-photo-cache",
      title: {
        en: "Addresses read area first; an ad with no point shows its area on a real map; project photos don't reload",
        ar: "العناوين تبدأ بالمنطقة؛ والإعلان بلا نقطة يعرض منطقته على خريطة حقيقية؛ وصور الأعمال لا تُحمَّل من جديد",
      },
      priority: "P1",
      story: {
        en: "Owner: three fixes. (1) A company's or office's address picked on the map was saved as Mapbox writes it, back to front after a stray comma: «، قطعة 3، شارع 123 3، الفروانيه، الكويت». New picks and the ones already saved now read «الفروانية، قطعة 3، شارع 123، منزل 3»; an address someone typed keeps its order. (2) An ad with no map point showed a picture of the world, and tapping it did nothing. It now shows its area on a real map, without a pin, as «المنطقة على الخريطة», and a tap opens the maps app there. Area centres come from a fixed list (OpenStreetMap): Mapbox answers «الرابية» with الفروانية. An area with no reliable centre shows its governorate and is searched by name. An ad with a point keeps its pin and «الموقع على الخريطة». (3) A project's photos were kept on the phone's storage but not in memory, and the full-screen viewer opened black with a spinner each time; they now come up at once when opened again, and the spinner shows only when a photo takes over a quarter of a second.",
        ar: "المالك: ثلاثة إصلاحات. (1) عنوان الشركة أو المكتب المختار على الخريطة كان يُحفظ كما يكتبه Mapbox معكوساً وبفاصلة في أوله: «، قطعة 3، شارع 123 3، الفروانيه، الكويت». صار المختار الجديد والمحفوظ سابقاً يُقرأ «الفروانية، قطعة 3، شارع 123، منزل 3»؛ والعنوان المكتوب يدوياً يبقى بترتيبه. (2) الإعلان بلا نقطة على الخريطة كان يعرض صورة للعالم ولا يفعل الضغط عليها شيئاً. صار يعرض منطقته على خريطة حقيقية بلا دبوس باسم «المنطقة على الخريطة»، والضغط يفتح تطبيق الخرائط عليها. ومراكز المناطق من قائمة ثابتة (OpenStreetMap) لأن Mapbox يجيب عن «الرابية» بالفروانية. والمنطقة بلا مركز موثوق تُعرض محافظتها ويُبحث عنها بالاسم. والإعلان ذو النقطة يبقى بدبوسه و«الموقع على الخريطة». (3) صور الأعمال كانت محفوظة في تخزين الهاتف لا في الذاكرة، والعارض يفتح أسود بمؤشر تحميل كل مرة؛ والآن تظهر فوراً عند فتحها من جديد، ولا يظهر المؤشر إلا إذا تأخرت الصورة أكثر من ربع ثانية.",
      },
      acceptanceCriteria: {
        en: [
          "A company's and an office's address starts with the area, with no leading comma.",
          "An ad saved as «الفروانية - الرابية» with no point shows الرابية on the map and opens the maps app there.",
          "Opening a project's photo full screen a second time shows it at once.",
        ],
        ar: [
          "عنوان الشركة والمكتب يبدأ بالمنطقة بلا فاصلة في أوله.",
          "إعلان محفوظ «الفروانية - الرابية» بلا نقطة يعرض الرابية على الخريطة ويفتح تطبيق الخرائط عليها.",
          "فتح صورة عمل بملء الشاشة للمرة الثانية يعرضها فوراً.",
        ],
      },
      testScenarios: {
        en: [
          "Open an office whose address was picked on the map; tap the address.",
          "Open an ad with no map point, then one with a point; tap both maps.",
          "Company › المعرض › a project › tap a photo, close, tap it again.",
          "Automated: placeAddress.spec, areaPoint.spec, MapPreview.spec, ImageViewer.spec.",
        ],
        ar: [
          "افتح مكتباً اختير عنوانه على الخريطة واضغط العنوان.",
          "افتح إعلاناً بلا نقطة ثم إعلاناً بنقطة، واضغط الخريطتين.",
          "شركة › المعرض › عمل › اضغط صورة وأغلقها ثم اضغطها من جديد.",
          "آلياً: placeAddress.spec وareaPoint.spec وMapPreview.spec وImageViewer.spec.",
        ],
      },
      updatedIn: "hotfix/location-map-gallery-cache",
    },
    {
      id: "mobile-default-avatars-covers",
      title: {
        en: "A profile with no photo or cover shows the app's own artwork for its kind of account",
        ar: "الملف بلا صورة أو غلاف يعرض تصميم التطبيق حسب نوع الحساب",
      },
      priority: "P1",
      story: {
        en: "Owner's artwork (gold company, blue real-estate office, grey individual) replaces the letter, the briefcase / house icons and the navy band. Avatars: the profile headers, المزيد, edit profile, the profile switcher, the home's top photo, company and office cards, stories and reels, an ad's publisher, search results, invoices and المحظورون. Covers (3:1, naming the account, e.g. «بيوتنا — حساب شركة»): company and office profiles, their المزيد and edit profile, and an individual's own المزيد and public profile, which have no cover of their own. They are built into the app: nothing is saved to the account, and a photo the user uploads replaces them; «إزالة الغلاف» brings the default back. Where the server doesn't say what kind of account it is (chats, reviewers, commenters, story viewers, a company's clients) the name's first letter stays, rather than risk the wrong picture. Signed out, the top photo and the «المزيد» greeting card show the individual's picture; that card keeps its navy band, as the cover names an account.",
        ar: "تصاميم المالك (ذهبي للشركة، أزرق للمكتب العقاري، رمادي للفرد) بدل الحرف وأيقونتي الحقيبة والبيت والشريط الكحلي. الصور: رؤوس الملفات، والمزيد، وتعديل الملف، ومبدّل الملفات، وصورة أعلى الرئيسية، وبطاقات الشركات والمكاتب، والقصص والريلز، وناشر الإعلان، ونتائج البحث، والفواتير، والمحظورون. والأغلفة (3:1 وتذكر نوع الحساب مثل «بيوتنا — حساب شركة»): ملفات الشركات والمكاتب، والمزيد وتعديل الملف لهما، والمزيد والملف العام للفرد وليس له غلاف خاص. وهي ضمن التطبيق: لا يُحفظ شيء في الحساب، والصورة التي يرفعها المستخدم تحل محلها، و«إزالة الغلاف» تعيد الافتراضي. وحيث لا يذكر الخادم نوع الحساب (المحادثات والمقيّمون والمعلّقون ومشاهدو القصة وعملاء الشركة) يبقى أول حرف من الاسم بدل صورة قد تكون خاطئة. وبلا تسجيل دخول تظهر صورة الفرد أعلى الرئيسية وفي بطاقة الترحيب في «المزيد»، ويبقى شريط البطاقة الكحلي لأن الغلاف يذكر نوع الحساب.",
      },
      acceptanceCriteria: {
        en: [
          "A company, an office and an individual with no photo each show their own default picture and cover.",
          "An uploaded photo or cover replaces the default; removing the cover brings it back.",
        ],
        ar: [
          "الشركة والمكتب والفرد بلا صورة يعرض كل منهم صورته وغلافه الافتراضيين.",
          "الصورة أو الغلاف المرفوع يحل محل الافتراضي؛ وإزالة الغلاف تعيده.",
        ],
      },
      testScenarios: {
        en: [
          "Open a company, an office and an individual with no photo; then each one's المزيد.",
          "Edit profile › add a cover › save; then remove it › save.",
          "Automated: Avatar.spec, ProfileCover.spec, CompanyLogoAvatar.spec, StoryTray.spec, blocked.spec.",
        ],
        ar: [
          "افتح شركة ومكتباً وفرداً بلا صورة، ثم المزيد لكل منهم.",
          "تعديل الملف › أضف غلافاً › حفظ؛ ثم أزله › حفظ.",
          "آلياً: Avatar.spec وProfileCover.spec وCompanyLogoAvatar.spec وStoryTray.spec وblocked.spec.",
        ],
      },
      updatedIn: "feat/default-avatars-covers",
    },
    {
      id: "mobile-photos-cached-and-shrunk",
      title: {
        en: "Listing photos show at once after the first time, and new photos upload light",
        ar: "صور الإعلانات تظهر فوراً بعد أول مرة، والصور الجديدة تُرفع بحجم خفيف",
      },
      priority: "P1",
      story: {
        en: "Owner: photos took long to show and loaded again on every open. The ad cards (home, office and company homes, search suggestions, the ad preview, an offer's provider logo) and every profile photo (Avatar) used React Native's Image, which keeps nothing between launches, so each open downloaded each photo again, up to 4 MB, from S3 in Stockholm. They now use expo-image with a memory and disk cache: a photo seen once shows at once, even after closing the app. New ad and project photos are also shrunk on the phone before they're kept: the long side at most 1600 px, JPEG at 0.75 (about 200–400 KB instead of 3–4 MB); a photo that can't be shrunk goes as it is. Photos already uploaded keep their size until they are recompressed on the server.",
        ar: "المالك: كانت الصور تتأخر وتُحمّل من جديد عند كل فتح. بطاقات الإعلانات (الرئيسية، ورئيسية المكتب والشركة، واقتراحات البحث، ومعاينة الإعلان، وشعار مقدّم العرض) وكل صور الملفات (Avatar) كانت تستخدم Image من React Native ولا تحفظ شيئاً بين مرات الفتح، فيُحمَّل كل فتح كل صورة من جديد (حتى 4 ميغابايت) من S3 في ستوكهولم. صارت تستخدم expo-image مع حفظ في الذاكرة والجهاز: الصورة التي ظهرت مرة تظهر فوراً حتى بعد إغلاق التطبيق. وتُصغَّر صور الإعلانات والمشاريع الجديدة على الجهاز قبل حفظها: الضلع الأطول 1600 بكسل على الأكثر وJPEG بجودة 0.75 (نحو 200–400 كيلوبايت بدل 3–4 ميغابايت)؛ والصورة التي يتعذر تصغيرها تُرفع كما هي. أما الصور المرفوعة سابقاً فتبقى بحجمها حتى تُضغط على الخادم.",
      },
      acceptanceCriteria: {
        en: [
          "An ad's photos seen once show at once after closing and reopening the app.",
          "A new ad or project photo from the camera roll uploads at most 1600 px on its long side.",
        ],
        ar: [
          "صور الإعلان التي ظهرت مرة تظهر فوراً بعد إغلاق التطبيق وفتحه.",
          "صورة الإعلان أو المشروع الجديدة تُرفع بضلع أطول لا يتجاوز 1600 بكسل.",
        ],
      },
      testScenarios: {
        en: [
          "Scroll the home ads, close the app fully, reopen: the photos show without loading.",
          "Add an ad with a phone photo; open the uploaded image's link: 1600 px on its long side, a few hundred KB.",
          "Automated: pickImage.spec (shrinkSize, shrinkPhotos), Avatar.spec, ReviewCardItem.spec.",
        ],
        ar: [
          "تصفّح إعلانات الرئيسية، أغلق التطبيق تماماً وافتحه: تظهر الصور بلا تحميل.",
          "أضف إعلاناً بصورة من الهاتف؛ افتح رابط الصورة المرفوعة: 1600 بكسل للضلع الأطول وبضع مئات من الكيلوبايت.",
          "آلياً: pickImage.spec (shrinkSize وshrinkPhotos) وAvatar.spec وReviewCardItem.spec.",
        ],
      },
      updatedIn: "fix/image-cache-and-upload-size",
    },
    {
      id: "mobile-profile-photo-zoom",
      title: {
        en: "Tapping a profile photo opens it full screen",
        ar: "الضغط على صورة الملف الشخصي يكبّرها بملء الشاشة",
      },
      priority: "P2",
      story: {
        en: "Client request: tapping a profile photo makes it large. On a company's, an office's and a person's profile page, on a client's profile in the client book (ملف العميل), and on your own card in المزيد (individual, company and office), tapping the photo or logo opens it full screen in the app's photo viewer (pinch or double-tap to zoom; swipe down, ✕ or Android back to close). Only a real photo opens: the default picture, letters or person icon do nothing. Where a tap already did something it still does: a logo with a story ring plays the stories (so it can't be enlarged while the stories are live), the home's avatar pill, the edit-profile photo buttons, and list rows and chat headers that open a profile.",
        ar: "طلب العميل: الضغط على صورة الملف الشخصي يكبّرها. في صفحة الشركة والمكتب والفرد، وفي ملف العميل ضمن قائمة العملاء، وفي بطاقتك في المزيد (فرد وشركة ومكتب)، الضغط على الصورة أو الشعار يفتحها بملء الشاشة في عارض الصور (تكبير بإصبعين أو بضغط مزدوج؛ والإغلاق بالسحب للأسفل أو ✕ أو زر الرجوع في Android). تُفتح الصورة الحقيقية فقط: الصورة الافتراضية أو الأحرف أو أيقونة الشخص لا تفعل شيئاً. وما كان له إجراء عند الضغط يبقى كما هو: الشعار الذي حوله حلقة قصص يشغّل القصص (فلا يمكن تكبيره ما دامت القصص متاحة)، وزر الصورة في الرئيسية، وأزرار الصورة في تعديل الملف، وصفوف القوائم ورأس المحادثة التي تفتح الملف.",
      },
      acceptanceCriteria: {
        en: [
          "Company, office and person profile pages, a client's profile and your own المزيد card: tapping the photo opens that photo full screen; closing returns to the same place.",
          "With no photo a tap does nothing, and the screen reader doesn't announce a button; with one it says «تكبير الصورة».",
          "A company or office logo with a story ring plays the stories; without one it enlarges.",
          "The home's avatar pill, the edit-profile photo buttons, list rows and the chat header act as before.",
        ],
        ar: [
          "صفحة الشركة والمكتب والفرد وملف العميل وبطاقتك في المزيد: الضغط على الصورة يفتحها بملء الشاشة، والإغلاق يعيدك إلى المكان نفسه.",
          "بلا صورة لا يفعل الضغط شيئاً ولا يعلن قارئ الشاشة عن زر؛ ومع صورة يقول «تكبير الصورة».",
          "شعار الشركة أو المكتب الذي حوله حلقة قصص يشغّل القصص؛ وبدونها يكبّر.",
          "زر الصورة في الرئيسية وأزرار الصورة في تعديل الملف وصفوف القوائم ورأس المحادثة تعمل كما كانت.",
        ],
      },
      testScenarios: {
        en: [
          "Open a company with a logo and no live stories; tap the logo, including its lower half: full screen; zoom, then swipe down. Repeat on an office and a person.",
          "Open a company with live stories: tapping its logo plays them.",
          "As a company, open a client with a photo from قائمة العملاء and tap it; then a client without one: nothing.",
          "المزيد as an individual, a company and an office: tap your photo.",
          "Automated: ProfilePhotoZoom.spec.",
        ],
        ar: [
          "افتح شركة لها شعار وبلا قصص متاحة؛ اضغط الشعار، ونصفه السفلي أيضاً: بملء الشاشة؛ كبّر ثم اسحب للأسفل. كرر ذلك لمكتب ولفرد.",
          "افتح شركة لها قصص متاحة: الضغط على شعارها يشغّلها.",
          "كشركة، افتح من قائمة العملاء عميلاً له صورة واضغطها؛ ثم عميلاً بلا صورة: لا شيء.",
          "المزيد كفرد وشركة ومكتب: اضغط صورتك.",
          "آلياً: ProfilePhotoZoom.spec.",
        ],
      },
      updatedIn: "feat/profile-photo-zoom",
    },
    {
      id: "mobile-provider-signup",
      title: {
        en: "Individual service providers, step 2: signing up as «مقدم خدمة فردي» in the app",
        ar: "مزودو الخدمة الأفراد، الخطوة 2: التسجيل كـ«مقدم خدمة فردي» في التطبيق",
      },
      priority: "P1",
      endUserStory: {
        en: "As an electrician, plumber or other craftsman working on my own, I want to sign up in the app, list my trade and services and prove who I am, so that Buyootna can approve me and customers can find me.",
        ar: "بصفتي كهربائياً أو سباكاً أو حرفياً مستقلاً، أريد أن أسجل في التطبيق وأحدد تخصصي وخدماتي وأثبت هويتي، حتى توافق عليّ بيوتنا ويجدني العملاء.",
      },
      story: {
        en: "Behind the individual-providers flag (off: nothing of this shows, and every /providers call is 404). «اختر نوع حسابك للبدء» gets a fourth card, «مقدم خدمة فردي: للفنيين والحرفيين المستقلين (كهربائي، سباك، نجار وغيرها)». It opens the usual phone (or email) sign-up and its code, which make the account; then seven steps with «خطوة 7/n» over a bar, as the company sign-up: 1 «البيانات الشخصية» (photo, full name as on the civil ID, prefilled from the sign-up, date of birth, 18 or older); 2 «مجال التخصص» (one main trade and up to 2 extra ones, from GET /providers/trades, plus the terms box): here POST /providers/me makes the profile and the app switches to the new PROVIDER persona; 3 «الخدمات» (a checklist of the chosen trades' services, at least one); 4 «تفاصيل العمل» (service areas, at least one, «جميع المحافظات» alone or governorates; years of experience; a bio up to 500; working hours; «استقبال طلبات»); 5 «معرض الأعمال» (optional, up to 10 photos, uploaded as added, «تخطي» when empty); 6 «تحقق الهوية» (civil ID front, back and a selfie from the camera or the photo library, the 12-digit civil ID number, its expiry, the declaration «أقر بأن إقامتي سارية وأنه يحق لي مزاولة هذا العمل», and the note that the photos are only for verification and deleted 90 days after the decision); 7 «مراجعة الطلب» (everything, each part with «تعديل»), then «إرسال الطلب» and «تم إرسال طلبك للمراجعة: سيتم مراجعة طلبك خلال 24 ساعة». Each step saves to the server, so closing the app half way and opening it again carries on from the saved state. An existing account adds one from «إضافة هوية جديدة» (flag on). A provider persona's home shows its status: «طلبك قيد المراجعة» (PENDING), «مطلوب تعديل على طلبك» with the admin's points and «تعديل الطلب» (CHANGES_REQUESTED), «تعذر قبول طلبك» (REJECTED), an unfinished application reopens the form, and APPROVED shows «تم تفعيل حسابك» on a placeholder (the full provider home comes in a later step). «تبديل الحساب» on it opens the persona switcher. Certificates are not in this step: the API has no endpoint for them yet. The account's personas (login, switch, /users/me, /identities) now carry the provider's name, photo and status.",
        ar: "خلف مفتاح individual-providers (مغلق: لا يظهر شيء من هذا، وكل طلبات /providers تعيد 404). تضاف إلى «اختر نوع حسابك للبدء» بطاقة رابعة «مقدم خدمة فردي: للفنيين والحرفيين المستقلين (كهربائي، سباك، نجار وغيرها)». تفتح التسجيل المعتاد بالهاتف (أو البريد) ورمزه، فيُنشأ الحساب، ثم سبع خطوات مع «خطوة 7/n» فوق شريط كما في تسجيل الشركة: 1 «البيانات الشخصية» (الصورة، الاسم الكامل كما في البطاقة المدنية مملوءاً من التسجيل، تاريخ الميلاد، 18 سنة فأكثر)؛ 2 «مجال التخصص» (تخصص رئيسي واحد وحتى تخصصين إضافيين من GET /providers/trades، مع مربع الشروط): هنا ينشئ POST /providers/me الملف وينتقل التطبيق إلى هوية PROVIDER الجديدة؛ 3 «الخدمات» (قائمة اختيار بخدمات التخصصات المختارة، خدمة واحدة على الأقل)؛ 4 «تفاصيل العمل» (مناطق الخدمة، واحدة على الأقل، «جميع المحافظات» وحدها أو محافظات؛ سنوات الخبرة؛ نبذة حتى 500 حرف؛ مواعيد العمل؛ «استقبال طلبات»)؛ 5 «معرض الأعمال» (اختياري، حتى 10 صور تُرفع عند إضافتها، و«تخطي» إن كان فارغاً)؛ 6 «تحقق الهوية» (وجه البطاقة المدنية وظهرها وصورة سلفي من الكاميرا أو المعرض، الرقم المدني من 12 رقماً، تاريخ انتهائها، الإقرار «أقر بأن إقامتي سارية وأنه يحق لي مزاولة هذا العمل»، وملاحظة أن الصور للتحقق فقط وتُحذف بعد 90 يوماً من القرار)؛ 7 «مراجعة الطلب» (كل البيانات مع «تعديل» لكل جزء)، ثم «إرسال الطلب» و«تم إرسال طلبك للمراجعة: سيتم مراجعة طلبك خلال 24 ساعة». كل خطوة تُحفظ في الخادم، فإغلاق التطبيق في المنتصف ثم فتحه يكمل من حيث توقف. ويضيف الحساب الموجود ملفاً من «إضافة هوية جديدة» (مع تشغيل المفتاح). وتعرض رئيسية هوية مقدم الخدمة حالتها: «طلبك قيد المراجعة» (PENDING)، و«مطلوب تعديل على طلبك» مع ملاحظات الإدارة و«تعديل الطلب» (CHANGES_REQUESTED)، و«تعذر قبول طلبك» (REJECTED)، والطلب غير المكتمل يعيد فتح النموذج، وAPPROVED يعرض «تم تفعيل حسابك» في صفحة مؤقتة (الرئيسية الكاملة لمقدم الخدمة في خطوة لاحقة). و«تبديل الحساب» فيها يفتح مبدّل الهويات. الشهادات ليست في هذه الخطوة: لا يوجد لها مسار في الخادم بعد. وصارت هويات الحساب (الدخول، التبديل، /users/me، /identities) تحمل اسم مقدم الخدمة وصورته وحالته.",
      },
      acceptanceCriteria: {
        en: [
          "Flag off: no «مقدم خدمة فردي» card on «اختر نوع حسابك للبدء» or «إضافة هوية جديدة».",
          "Flag on: the card opens the phone sign-up labelled «مقدم خدمة فردي»; after the code, the provider steps open (not the success sheet).",
          "The progress reads «خطوة 7/1» to «خطوة 7/7».",
          "Nothing is created before step 2 is passed with the terms ticked; then the persona switcher lists «مقدم خدمة».",
          "Each step refuses to go on with Arabic messages: «الاسم الكامل قصير جداً», «تاريخ الميلاد مطلوب», «اختر تخصصك الرئيسي», «اختر خدمة واحدة على الأقل», «اختر منطقة خدمة واحدة على الأقل», «الرقم المدني يتكون من 12 رقماً», «البطاقة المدنية منتهية الصلاحية», «يجب الإقرار بأن إقامتك سارية…».",
          "A third extra trade is refused: «يمكن اختيار تخصصين إضافيين كحد أقصى».",
          "Changing the main trade drops the services of the trade no longer chosen.",
          "The portfolio stops at 10 photos.",
          "Closed at step 4 and opened again: it opens on the provider persona and continues at «تفاصيل العمل».",
          "After «إرسال الطلب»: «تم إرسال طلبك للمراجعة», then the home shows «طلبك قيد المراجعة».",
          "An older app build (before this change) with a PROVIDER persona on the account doesn't crash: it treats it as an unknown profile.",
        ],
        ar: [
          "مع إغلاق المفتاح: لا توجد بطاقة «مقدم خدمة فردي» في «اختر نوع حسابك للبدء» ولا في «إضافة هوية جديدة».",
          "مع تشغيله: البطاقة تفتح التسجيل بالهاتف بعنوان «مقدم خدمة فردي»، وبعد الرمز تفتح خطوات مقدم الخدمة (لا نافذة النجاح).",
          "التقدم يقرأ من «خطوة 7/1» إلى «خطوة 7/7».",
          "لا يُنشأ شيء قبل اجتياز الخطوة 2 مع تحديد الشروط، وبعدها يظهر «مقدم خدمة» في مبدّل الهويات.",
          "كل خطوة ترفض المتابعة برسائل عربية: «الاسم الكامل قصير جداً»، «تاريخ الميلاد مطلوب»، «اختر تخصصك الرئيسي»، «اختر خدمة واحدة على الأقل»، «اختر منطقة خدمة واحدة على الأقل»، «الرقم المدني يتكون من 12 رقماً»، «البطاقة المدنية منتهية الصلاحية»، «يجب الإقرار بأن إقامتك سارية…».",
          "التخصص الإضافي الثالث يُرفض: «يمكن اختيار تخصصين إضافيين كحد أقصى».",
          "تغيير التخصص الرئيسي يحذف خدمات التخصص الذي لم يعد مختاراً.",
          "معرض الأعمال يتوقف عند 10 صور.",
          "الإغلاق في الخطوة 4 ثم الفتح: يفتح على هوية مقدم الخدمة ويكمل من «تفاصيل العمل».",
          "بعد «إرسال الطلب»: «تم إرسال طلبك للمراجعة»، ثم تعرض الرئيسية «طلبك قيد المراجعة».",
          "نسخة أقدم من التطبيق (قبل هذا التغيير) مع هوية PROVIDER في الحساب لا تتعطل: تعاملها كملف غير معروف.",
        ],
      },
      testScenarios: {
        en: [
          "Beta, flag on TESTERS, a tester account: «إضافة هوية جديدة» › «مقدم خدمة فردي», go through all steps with real civil ID photos from the camera, send; check «طلبك قيد المراجعة».",
          "Fresh install with the flag on for everyone (a guest gets flags only when on for everyone): «إنشاء حساب» › «مقدم خدمة فردي», sign up by phone, quit the app at step 4, reopen: it continues at «تفاصيل العمل».",
          "Set the profile to CHANGES_REQUESTED with reviewIssues in the database (the admin queue comes in step 3): the home lists the points; «تعديل الطلب» opens the form.",
          "Automated: features/providers/__tests__ (steps, ProviderSignupScreen, ProviderHomeScreen), (auth)/__tests__/selection.spec.tsx and add-identity.spec.tsx.",
        ],
        ar: [
          "على Beta مع المفتاح على TESTERS بحساب مختبر: «إضافة هوية جديدة» › «مقدم خدمة فردي»، أكمل كل الخطوات بصور حقيقية للبطاقة من الكاميرا، وأرسل، وتحقق من «طلبك قيد المراجعة».",
          "تثبيت جديد مع المفتاح مفتوحاً للجميع (الزائر لا يرى المفاتيح إلا إن كانت للجميع): «إنشاء حساب» › «مقدم خدمة فردي»، سجّل بالهاتف، أغلق التطبيق في الخطوة 4 ثم افتحه: يكمل من «تفاصيل العمل».",
          "اجعل الملف CHANGES_REQUESTED مع reviewIssues في قاعدة البيانات (قائمة الإدارة في الخطوة 3): تعرض الرئيسية الملاحظات و«تعديل الطلب» يفتح النموذج.",
          "آلياً: features/providers/__tests__ (steps وProviderSignupScreen وProviderHomeScreen) و(auth)/__tests__/selection.spec.tsx وadd-identity.spec.tsx.",
        ],
      },
      updatedIn: "feat/providers-signup",
    },
    {
      id: "mobile-reserved-names",
      title: {
        en: "A name reserved for Buyootna is refused at sign-up and in edit profile",
        ar: "رفض الاسم المحجوز لبيوتنا عند التسجيل وفي تعديل الملف",
      },
      priority: "P2",
      story: {
        en: "No app change: the API now refuses names that pose as Buyootna (api-reserved-names), and the app shows its message as for any refused save. Applies to individual, company, office and individual-provider sign-up, adding a profile, and edit profile.",
        ar: "لا تغيير في التطبيق: يرفض الـ API الآن الأسماء التي تنتحل بيوتنا (api-reserved-names)، ويعرض التطبيق رسالته كأي حفظ مرفوض. ينطبق على تسجيل الفرد والشركة والمكتب ومقدم الخدمة الفرد، وإضافة ملف، وتعديل الملف.",
      },
      acceptanceCriteria: {
        en: [
          "Signing up as «بيوتنا», «دعم بيوتنا» or «شركة بيوتنا»: «هذا الاسم محجوز لبيوتنا، يرجى اختيار اسم آخر» shows, and no code is sent.",
          "Edit profile › name «Buyootna» › حفظ: the same message; the old name stays.",
          "«مستخدم بيوتنا» and «عقارات بيوتنا الكويت» save normally.",
        ],
        ar: [
          "التسجيل باسم «بيوتنا» أو «دعم بيوتنا» أو «شركة بيوتنا»: تظهر «هذا الاسم محجوز لبيوتنا، يرجى اختيار اسم آخر» ولا يُرسل رمز.",
          "تعديل الملف › الاسم «Buyootna» › حفظ: الرسالة نفسها، ويبقى الاسم القديم.",
          "«مستخدم بيوتنا» و«عقارات بيوتنا الكويت» تُحفظ عادياً.",
        ],
      },
      testScenarios: {
        en: [
          "On Buyootna Beta against the dev server: sign up as a company named «إدارة بيوتنا», then edit an office's name to «BUYOOTNA».",
        ],
        ar: [
          "على Buyootna Beta مع خادم التطوير: سجّل شركة باسم «إدارة بيوتنا»، ثم غيّر اسم مكتب إلى «BUYOOTNA».",
        ],
      },
      updatedIn: "feat/official-reserved-names",
    },
    {
      id: "mobile-dropdown-android-all-options",
      title: {
        en: "Dropdowns show every option on Android",
        ar: "القوائم المنسدلة تُظهر كل الخيارات على أندرويد",
      },
      priority: "P1",
      story: {
        en: "QA (Android): in «تقديم طلب سعر» the «مجال التخصص» list showed only its first 5 options and didn't scroll; the same in the companies screens. Android sends no touches to a view drawn outside its parent, and the list hung below its field. On Android the open list now sits in the page with every option, pushing the fields after it down, and the screen or sheet scrolls it. iOS is unchanged: the list still opens over the next fields. The fix is in the shared dropdown (InlineDropdown), so the request form, the quote request sheet, the company filter, the area pickers and the alert forms all get it.",
        ar: "ملاحظة الجودة (أندرويد): في «تقديم طلب سعر» كانت قائمة «مجال التخصص» تُظهر أول 5 خيارات فقط ولا تتمرر؛ وكذلك في شاشات الشركات. أندرويد لا يرسل اللمس إلى عنصر مرسوم خارج حدود العنصر الذي يحتويه، والقائمة كانت معلقة تحت حقلها. صارت القائمة المفتوحة على أندرويد داخل الصفحة بكل خياراتها، فتدفع الحقول التي بعدها إلى الأسفل، وتتمرر الشاشة أو اللوحة بها. ولا تغيير على iOS: ما زالت القائمة تُفتح فوق الحقول التالية. والإصلاح في القائمة المنسدلة المشتركة (InlineDropdown)، فيشمل نموذج الطلب ولوحة طلب عرض السعر وفلتر الشركات ومنتقيات المناطق ونماذج التنبيهات.",
      },
      acceptanceCriteria: {
        en: [
          "Android: «مجال التخصص» in «تقديم طلب سعر» shows every specialty, the last one included, and each can be chosen.",
          "Android: the same in a company's «طلب عرض سعر» sheet and the companies filter, and in the area list.",
          "iOS: the lists open over the next fields as before.",
        ],
        ar: [
          "أندرويد: «مجال التخصص» في «تقديم طلب سعر» يُظهر كل التخصصات حتى آخرها، ويمكن اختيار كل منها.",
          "أندرويد: وكذلك في لوحة «طلب عرض سعر» لشركة وفلتر الشركات وقائمة المناطق.",
          "iOS: تُفتح القوائم فوق الحقول التالية كما كانت.",
        ],
      },
      testScenarios: {
        en: [
          "Android phone: open «تقديم طلب سعر», open «مجال التخصص», scroll to the last option and choose it; then open a company, «طلب عرض سعر», and do the same; then the companies filter.",
          "Automated: InlineDropdown.spec.",
        ],
        ar: [
          "هاتف أندرويد: افتح «تقديم طلب سعر» ثم «مجال التخصص»، وتمرر إلى آخر خيار واختره؛ ثم افتح شركة و«طلب عرض سعر» وكرر ذلك؛ ثم فلتر الشركات.",
          "آلياً: InlineDropdown.spec.",
        ],
      },
      updatedIn: "hotfix/request-picker-scroll",
    },
    {
      id: "mobile-analytics-events",
      title: {
        en: "Product events from the app (behind analytics-events)",
        ar: "أحداث الاستخدام من التطبيق (خلف analytics-events)",
      },
      priority: "P2",
      story: {
        en: "Super-admin plan P2-1, app side. While the flag analytics-events is on for the account, the app records a few product events and sends them to POST /analytics/events: app_opened (launch, and back after 30 minutes away), screen_viewed (the route pattern, e.g. /property/[id], never an id), signup_started (phone or email), listing_contact_tapped (call, WhatsApp or chat), listing_shared, plans_viewed, checkout_started and notification_opened (push or the list). They wait in a small queue on the phone (at most 500) and go in batches of up to 50 every 30 seconds, when 20 are waiting, and when the app goes to the background; offline they wait and go later, and the server ignores one it already has. An event carries no text: no message, search term, name, phone or email. With the flag off, or when the server answers enabled: false, the app keeps and sends nothing and clears what was waiting. No native module: it reaches dev and Beta in a normal JS update.",
        ar: "خطة الإدارة العليا P2-1، جانب التطبيق. ما دام المفتاح analytics-events مفعّلاً للحساب، يسجّل التطبيق بعض أحداث الاستخدام ويرسلها إلى POST /analytics/events: app_opened (عند الفتح، وعند العودة بعد غياب 30 دقيقة)، وscreen_viewed (نمط المسار مثل /property/[id]، لا المعرّف أبداً)، وsignup_started (هاتف أو بريد)، وlisting_contact_tapped (اتصال أو واتساب أو محادثة)، وlisting_shared، وplans_viewed، وcheckout_started، وnotification_opened (من الإشعار أو من القائمة). تنتظر في طابور صغير على الهاتف (500 على الأكثر) وتُرسل دفعات حتى 50 كل 30 ثانية، أو عند تجمّع 20، أو عند انتقال التطبيق إلى الخلفية؛ وبلا اتصال تنتظر وتُرسل لاحقاً، والخادم يتجاهل ما وصله من قبل. لا يحمل الحدث أي نص: لا رسالة ولا كلمة بحث ولا اسم ولا هاتف ولا بريد. وإذا كان المفتاح مطفأً، أو ردّ الخادم بـ enabled: false، لا يحفظ التطبيق شيئاً ولا يرسل، ويمسح ما كان ينتظر. بلا وحدة أصلية جديدة: يصل إلى التطوير وBeta بتحديث JS عادي.",
      },
      acceptanceCriteria: {
        en: [
          "Flag off (default): no request to /analytics/events at all.",
          "Flag on for a tester: opening the app, moving between screens, tapping call/WhatsApp/chat or share on an ad, opening plans or checkout and opening a notification each add a row to AnalyticsEvent within about 30 seconds (or when the app goes to the background).",
          "screen_viewed rows hold the route pattern, never an ad's id; no row holds any text typed in the app.",
          "Offline: the events go once the phone is back online, with no duplicates.",
        ],
        ar: [
          "المفتاح مطفأ (الافتراضي): لا طلب إلى /analytics/events إطلاقاً.",
          "المفتاح مفعّل لمختبِر: فتح التطبيق، والتنقل بين الشاشات، وضغط اتصال/واتساب/محادثة أو مشاركة في إعلان، وفتح الباقات أو الدفع، وفتح إشعار: كلٌّ منها يضيف صفاً إلى AnalyticsEvent خلال نحو 30 ثانية (أو عند انتقال التطبيق إلى الخلفية).",
          "صفوف screen_viewed تحمل نمط المسار، لا معرّف الإعلان؛ ولا يحمل أي صف نصاً كُتب في التطبيق.",
          "بلا اتصال: تُرسل الأحداث عند عودة الاتصال، بلا تكرار.",
        ],
      },
      testScenarios: {
        en: [
          "On Buyootna Beta against the dev server, with analytics-events on for the tester only: do each action above, then check the dev database's AnalyticsEvent rows for that account.",
          "Automated: analytics.spec (queue, batches, offline, 400/429, enabled: false, sessions) and AnalyticsTracker.spec.",
        ],
        ar: [
          "على Buyootna Beta مع خادم التطوير، والمفتاح analytics-events مفعّل للمختبِر فقط: نفّذ كل خطوة مما سبق، ثم راجع صفوف AnalyticsEvent لذلك الحساب في قاعدة بيانات التطوير.",
          "آلياً: analytics.spec (الطابور، الدفعات، بلا اتصال، 400/429، enabled: false، الجلسات) وAnalyticsTracker.spec.",
        ],
      },
      updatedIn: "feat/analytics-events-app",
    },
  ],
};
