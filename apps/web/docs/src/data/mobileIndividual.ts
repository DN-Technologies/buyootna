import { DocSection } from './types'

export const mobileIndividual: DocSection = {
  slug: 'mobile-individual',
  title: { en: 'Mobile — Individual', ar: 'الجوال — الفرد' },
  summary: {
    en: 'The (individual) route group and the individual auth screens — company and office accounts are covered in their own sections. Covers login, signup, Google/Apple sign-in, OTP, password recovery, the persona switcher, favorites (properties, companies, offices), My Activity (drafts, archive, republish, feature, delete), home sort, and temporary account suspension.',
    ar: 'مجموعة مسارات (individual) وشاشات مصادقة الفرد — حسابات الشركات والمكاتب موثّقة في أقسامها. يغطي تسجيل الدخول، التسجيل، الدخول عبر Google/Apple، رمز التحقق، استعادة كلمة المرور، مبدّل الهوية، المفضلة (عقارات وشركات ومكاتب)، نشاطي (المسودات، الأرشفة، إعادة النشر، التمييز، الحذف)، ترتيب الرئيسية، والتعليق المؤقت للحساب.',
  },
  stories: [
    {
      id: "mobile-home-list-card-like-market",
      title: {
        en: "The home's list card reads like «عقارات السوق»'s card",
        ar: "بطاقة القائمة في الرئيسية مثل بطاقة «عقارات السوق»",
      },
      story: {
        en: "Owner: the list view's ad card on the individual home (عرض القائمة) now uses the same text sizes, weights, padding and spacing as the office's «عقارات السوق» card: the price in Cairo SemiBold 22 with «د.ك» Bold 12 in navy; the category chip (grey, 6px corners, SemiBold 14), the place and the size in Regular 14 in one row with 16px between them; «مدخول العقار» Regular 14 with its amount Bold 16 in green; «عرض تفاصيل» 36px high, SemiBold 14; share and the heart (20px) at 10px apart; 12px padding and 6px corners, no shadow. Its buttons are unchanged (no «اقتراح لعميل»). The same card is used on a governorate's ads, an alert's matches and the office / profile listings, which change the same way.",
        ar: "طلب المالك: بطاقة الإعلان في عرض القائمة بالرئيسية صارت بنفس أحجام الخطوط وأوزانها والهوامش والمسافات في بطاقة «عقارات السوق»: السعر Cairo SemiBold 22 و«د.ك» Bold 12 بالكحلي؛ وسم التصنيف (رمادي بزوايا 6px و SemiBold 14) والمنطقة والمساحة Regular 14 في صف واحد بينها 16px؛ «مدخول العقار» Regular 14 والمبلغ Bold 16 بالأخضر؛ «عرض تفاصيل» بارتفاع 36px و SemiBold 14؛ والمشاركة والقلب (20px) بمسافة 10px؛ وحشوة 12px وزوايا 6px بلا ظل. الأزرار كما هي (بلا «اقتراح لعميل»). ونفس البطاقة في إعلانات المحافظة ونتائج التنبيه وقوائم المكاتب والملف الشخصي فتتغير بالمثل.",
      },
      priority: "P2",
      acceptanceCriteria: {
        en: ["Side by side with «عقارات السوق», the price, chips, texts and gaps match.", "A long place name still shrinks inside the card."],
        ar: ["بجانب «عقارات السوق» يتطابق السعر والوسوم والنصوص والمسافات.", "اسم المنطقة الطويل يبقى داخل البطاقة."],
      },
      testScenarios: {
        en: ["Home › عرض القائمة: compare a sale, a rent and an exchange card with «عقارات السوق».", "Automated: PropertyListItem.spec."],
        ar: ["الرئيسية ← عرض القائمة: قارن بطاقة بيع وإيجار وبدل مع «عقارات السوق».", "آلياً: PropertyListItem.spec."],
      },
      updatedIn: "fix/home-card-like-market",
    },
    {
      id: "plans-gold-3-9",
      title: {
        en: "«الباقة الذهبية» costs 3 KD for 1 ad and 9 KD for 3 ads",
        ar: "«الباقة الذهبية» بـ 3 د.ك لإعلان و 9 د.ك لـ 3 إعلانات",
      },
      priority: "P1",
      story: {
        en: "Owner: الذهبية was 7 KD (1 ad) and 17.5 KD (3 ads); it is now 3 KD and 9 KD. A data migration sets the gold plan's packages (and its «from» price); the app shows what the backend sells, so it needs no update, and its built-in fallback (shown only while loading) has the new prices too. الاساسية (2 / 6 KD) and company subscriptions are unchanged. Past purchases and invoices keep the price they were paid at.",
        ar: "المالك: كانت الذهبية 7 د.ك (إعلان) و17.5 د.ك (3 إعلانات)، وصارت 3 د.ك و9 د.ك. ترحيل بيانات يضبط باقات الذهبية (وسعرها «من»)؛ والتطبيق يعرض ما يبيعه الخادم فلا يحتاج تحديثاً، وأسعاره الاحتياطية (أثناء التحميل فقط) محدّثة أيضاً. الاساسية (2 / 6 د.ك) واشتراكات الشركات دون تغيير. والمشتريات والفواتير السابقة تبقى بسعرها.",
      },
      acceptanceCriteria: {
        en: ["الباقات › الباقة الذهبية shows باقة 1 اعلان 3 د.ك and باقة 3 اعلانات 9 د.ك.", "Buying either charges 3 / 9 KD (before any discount code).", "الاساسية still shows 2 / 6 د.ك."],
        ar: ["الباقات ← الباقة الذهبية تعرض باقة 1 اعلان 3 د.ك وباقة 3 اعلانات 9 د.ك.", "الشراء يحسب 3 / 9 د.ك (قبل أي كود خصم).", "الاساسية ما زالت 2 / 6 د.ك."],
      },
      testScenarios: {
        en: ["Open المزيد › الباقات and check both gold options; start a purchase and check the amount on the payment page.", "Admin › plans shows the gold packages at 3 and 9.", "Automated: planPricing.spec."],
        ar: ["افتح المزيد ← الباقات وتحقق من خياري الذهبية؛ ابدأ الشراء وتحقق من المبلغ في صفحة الدفع.", "لوحة الإدارة ← الباقات تعرض الذهبية 3 و9.", "آلياً: planPricing.spec."],
      },
      updatedIn: "fix/gold-plan-prices",
    },
    {
      id: "mobile-company-logo-rounded-rectangle",
      title: {
        en: "Company logos on cards are rounded rectangles, not circles",
        ar: "شعارات الشركات في البطاقات مستطيلة بحواف دائرية بدل الدائرة",
      },
      priority: "P2",
      story: {
        en: "Owner: on «شركات», home and favourites, a company's logo was cut into a circle (wide logos like HADARA lost their edges). It is now a rounded rectangle of the same size, and a company with live stories gets its gold / grey story ring in the same rounded-rectangle shape. The stories tray at the top stays round.",
        ar: "المالك: في «شركات» والرئيسية والمفضلة كان شعار الشركة يُقص دائرياً (الشعارات العريضة مثل HADARA تفقد أطرافها). صار مستطيلاً بحواف دائرية بالمقاس نفسه، والشركة التي لها قصص يأتي إطار القصص (ذهبي / رمادي) بالشكل المستطيل نفسه. وشريط القصص أعلى الرئيسية يبقى دائرياً.",
      },
      acceptanceCriteria: {
        en: ["Company cards show the logo as a rounded rectangle, with or without a story ring.", "The stories tray avatars stay round."],
        ar: ["بطاقات الشركات تعرض الشعار مستطيلاً بحواف دائرية مع إطار القصص أو بدونه.", "صور شريط القصص تبقى دائرية."],
      },
      testScenarios: {
        en: ["Open «شركات» (a company with and without stories), home and favourites.", "Automated: CompanyLogoAvatar.spec."],
        ar: ["افتح «شركات» (شركة لها قصص وأخرى بدونها) والرئيسية والمفضلة.", "آلياً: CompanyLogoAvatar.spec."],
      },
      updatedIn: "fix/company-logo-rectangle",
    },
    {
      id: "mobile-host-card-verified-badge",
      title: {
        en: "The publisher card: the «موثق» seal beside the name, only when verified",
        ar: "بطاقة الناشر: ختم «موثق» بجانب الاسم، فقط عند التوثيق",
      },
      priority: "P2",
      story: {
        en: "Owner: the verification mark goes beside the name when the account is verified. The publisher card (the ad's page and its details sheet) showed a green tick on the photo, and showed it when verification was unknown (it defaulted to verified). It now shows the app's «موثق» seal right after the name, only for a verified publisher. In the details sheet the card also keeps the same space below as the call/chat buttons, so it no longer touches «عرض العقار».",
        ar: "المالك: علامة التوثيق بجانب الاسم عندما يكون الحساب موثقاً. كانت بطاقة الناشر (صفحة الإعلان ونافذة تفاصيله) تعرض علامة خضراء على الصورة، وتعرضها حتى عند عدم معرفة التوثيق (كانت تفترض أنه موثق). صارت تعرض ختم «موثق» الخاص بالتطبيق بعد الاسم مباشرة، وللناشر الموثق فقط. وفي نافذة التفاصيل تترك البطاقة المسافة نفسها تحت زري الاتصال والمحادثة، فلا تلتصق بـ «عرض العقار».",
      },
      acceptanceCriteria: {
        en: [
          "A verified publisher: the seal right after the name; nothing on the photo.",
          "An unverified publisher: no seal.",
          "In the details sheet, the card and «عرض العقار» have space between them.",
        ],
        ar: [
          "الناشر الموثق: الختم بعد الاسم مباشرة؛ ولا شيء على الصورة.",
          "الناشر غير الموثق: لا ختم.",
          "في نافذة التفاصيل توجد مسافة بين البطاقة و«عرض العقار».",
        ],
      },
      testScenarios: {
        en: [
          "Open an ad of a verified company and of an unverified person, in the sheet and on the page.",
          "Automated: ListerProfileSnippet.spec.",
        ],
        ar: [
          "افتح إعلان شركة موثقة وإعلان فرد غير موثق في النافذة وفي الصفحة.",
          "آلياً: ListerProfileSnippet.spec.",
        ],
      },
      updatedIn: "fix/host-card-verified-badge",
    },
    {
      id: "mobile-details-sheet-host-card",
      title: {
        en: "A property's details sheet shows the publisher's card under call and chat",
        ar: "نافذة تفاصيل العقار تعرض بطاقة الناشر تحت الاتصال والمحادثة",
      },
      priority: "P2",
      story: {
        en: "Owner: the details sheet (a tap on an ad card in the home lists) now shows the publisher's card under the call and chat buttons, before «عرض العقار» — the same card as on the ad's page: photo, name, the «موثق» badge when verified, the rating and when they joined. A tap closes the sheet and opens their profile: an office's, a company's or a person's page by account type (an office's ad never opens the company page, QA). With no publisher in the data, no card.",
        ar: "المالك: صارت نافذة التفاصيل (عند الضغط على بطاقة إعلان في قوائم الرئيسية) تعرض بطاقة الناشر تحت زري الاتصال والمحادثة وقبل «عرض العقار» — البطاقة نفسها في صفحة الإعلان: الصورة والاسم وشارة «موثق» إن كان موثقاً والتقييم وتاريخ الانضمام. والضغط عليها يغلق النافذة ويفتح ملفه: صفحة المكتب أو الشركة أو الفرد بحسب نوع الحساب (إعلان المكتب لا يفتح صفحة الشركة، QA). وبلا ناشر في البيانات لا تظهر بطاقة.",
      },
      acceptanceCriteria: {
        en: [
          "The sheet shows the publisher's card between call/chat and «عرض العقار».",
          "A tap opens the right profile (office / company / person) and closes the sheet.",
          "It matches the card on the ad's page.",
        ],
        ar: [
          "تعرض النافذة بطاقة الناشر بين الاتصال/المحادثة و«عرض العقار».",
          "الضغط يفتح الملف الصحيح (مكتب / شركة / فرد) ويغلق النافذة.",
          "تطابق البطاقة الموجودة في صفحة الإعلان.",
        ],
      },
      testScenarios: {
        en: [
          "On the home, tap an office's, a company's and a person's ad; check the card and tap it.",
          "Automated: PropertyDetailsSheet.layout.spec (the publisher card).",
        ],
        ar: [
          "في الرئيسية اضغط على إعلان مكتب وشركة وفرد؛ تحقق من البطاقة واضغطها.",
          "آلياً: PropertyDetailsSheet.layout.spec (بطاقة الناشر).",
        ],
      },
      updatedIn: "feat/details-sheet-host-card",
    },
    {
      id: "mobile-plans-figma-prices-and-promo",
      title: {
        en: "الباقات: the owner's prices, packages from the backend, and the discount banner",
        ar: "الباقات: أسعار المالك، والباقات من الخادم، وشريط الخصم",
      },
      priority: "P1",
      story: {
        en: "«الباقات» (Figma 10180:55265) now sells الاساسية 1 ad 2 KD / 3 ads 6 KD and الذهبية 1 ad 7 KD / 3 ads 17.5 KD (since lowered to 3 / 9 KD, see plans-gold-3-9) (a data migration; the old 2/5-ad packages are switched off, kept for past invoices). The app shows exactly the packages and feature lines the backend sells (it had 2/5 and 1/5 ads built in and only borrowed the price), so later changes in admin need no app update. A code marked «إظهار في صفحة الباقات» in admin shows above the plans: «خصم 10% عند استخدامك كود “BYOUTNA10”.» (or «خصم 1 د.ك …»), only while it can be used.",
        ar: "أصبحت «الباقات» (Figma 10180:55265) تبيع الاساسية: إعلان 2 د.ك / 3 إعلانات 6 د.ك، والذهبية: إعلان 7 د.ك / 3 إعلانات 17.5 د.ك (خُفضت لاحقاً إلى 3 / 9 د.ك، راجع plans-gold-3-9) (عبر ترحيل بيانات؛ الباقات القديمة 2/5 أُوقفت وبقيت للفواتير السابقة). ويعرض التطبيق الباقات والمزايا كما يبيعها الخادم تماماً (كانت 2/5 و1/5 مدمجة فيه)، فلا يحتاج أي تغيير لاحق من لوحة الإدارة تحديثاً للتطبيق. والكود المحدد بـ«إظهار في صفحة الباقات» يظهر أعلى الباقات: «خصم 10% عند استخدامك كود “BYOUTNA10”.» (أو «خصم 1 د.ك …») ما دام صالحاً.",
      },
      acceptanceCriteria: {
        en: [
          "الاساسية offers باقة 1 اعلان 2 د.ك and باقة 3 اعلانات 6 د.ك; الذهبية 3 د.ك and 9 د.ك (plans-gold-3-9); 1 ad is selected first.",
          "«اشتر الان» opens الدفع with that package (adsCount 1 or 3).",
          "With an advertised, usable code the banner shows its amount and code; with none, no banner.",
        ],
        ar: [
          "الاساسية: باقة 1 اعلان 2 د.ك وباقة 3 اعلانات 6 د.ك؛ الذهبية 7 د.ك و17.5 د.ك؛ والمحدد أولاً إعلان واحد.",
          "«اشتر الان» يفتح الدفع بتلك الباقة (1 أو 3 إعلانات).",
          "مع كود معلَن وصالح يظهر الشريط بقيمته وكوده، ودونه لا يظهر.",
        ],
      },
      testScenarios: {
        en: [
          "المزيد › الباقات: check both cards' prices; pick 3 ads in الذهبية and «اشتر الان»: الدفع shows 17.5 د.ك. In admin, mark an active PLAN code «إظهار في صفحة الباقات»: reopen الباقات, the banner shows it.",
        ],
        ar: [
          "المزيد ← الباقات: تحقق من أسعار البطاقتين؛ اختر 3 إعلانات في الذهبية ثم «اشتر الان»: يظهر في الدفع 17.5 د.ك. وفي لوحة الإدارة حدّد كوداً فعّالاً للباقات بـ«إظهار في صفحة الباقات»: أعد فتح الباقات فيظهر الشريط.",
        ],
      },
      updatedIn: "feat/plans-prices-and-promo",
    },
    {
      id: "mobile-home-view-mode-remembered",
      title: {
        en: "Home remembers the list or photos view across launches",
        ar: "الرئيسية تتذكر طريقة العرض (قائمة أو صور) بعد إعادة فتح التطبيق",
      },
      priority: "P2",
      story: {
        en: "The switch above home's عقارات list («عرض سريع» / photos) reset to the quick list every time the app opened (QA). The choice is now saved on the device (guest or signed in) and shown on the next launch; within a session home shows it at once. If storage fails, home opens on the quick list as before.",
        ar: "كان المفتاح فوق قائمة العقارات في الرئيسية («عرض سريع» / الصور) يعود للقائمة السريعة في كل فتح للتطبيق. أصبح الاختيار يُحفظ على الجهاز (زائراً أو مسجّلاً) ويظهر في الفتح التالي، وداخل الجلسة يظهر فوراً. وإن تعذّر الحفظ تفتح الرئيسية على القائمة السريعة كما كان.",
      },
      acceptanceCriteria: {
        en: [
          "Switch to the photos view, close the app from the app switcher, reopen: home shows the photos view.",
          "Switch back to the list and reopen: the list.",
          "Works as a guest and signed in; the first launch opens on the quick list.",
        ],
        ar: [
          "بدّل إلى عرض الصور، أغلق التطبيق من مبدّل التطبيقات، وافتحه: تظهر الرئيسية بعرض الصور.",
          "بدّل إلى القائمة وأعد الفتح: القائمة.",
          "يعمل للزائر والمسجّل، وأول فتح يكون على القائمة السريعة.",
        ],
      },
      testScenarios: {
        en: [
          "Home › عقارات: switch to the photos view; force-close the app and reopen: photos view; switch to the list, go to another tab and back: the list.",
        ],
        ar: [
          "الرئيسية ← عقارات: بدّل إلى عرض الصور؛ أغلق التطبيق بالكامل وافتحه: عرض الصور؛ بدّل إلى القائمة واذهب لتبويب آخر ثم ارجع: القائمة.",
        ],
      },
      updatedIn: "fix/home-view-mode-remembered",
    },
    {
      id: "mobile-edit-profile-fresh-each-visit",
      title: {
        en: "«تعديل الحساب» opens fresh on every visit",
        ar: "«تعديل الحساب» يفتح من جديد في كل زيارة",
      },
      priority: "P2",
      story: {
        en: "The individual «المزيد» screens are screens of the tabs, which stay mounted after their first visit: «تعديل الحساب» reopened where it was left — scrolled down, a field focused, an unsaved edit still typed (QA, iOS). Each visit now renders a fresh copy (useVisitKey): from the top, nothing focused, the form filled from the saved profile.",
        ar: "شاشات «المزيد» للفرد من شاشات التبويبات وتبقى محمّلة بعد أول زيارة، فكان «تعديل الحساب» يفتح كما تُرك: نازلاً في الصفحة، أو حقل نشط، أو تعديل غير محفوظ. أصبحت كل زيارة نسخة جديدة: من أعلى الصفحة دون حقل نشط، والبيانات من الملف المحفوظ.",
      },
      acceptanceCriteria: {
        en: [
          "Reopening «تعديل الحساب» starts at the top with no field focused.",
          "An edit left unsaved isn't there on the next visit; the saved data is.",
        ],
        ar: [
          "إعادة فتح «تعديل الحساب» تبدأ من الأعلى دون حقل نشط.",
          "التعديل غير المحفوظ لا يظهر في الزيارة التالية، والبيانات المحفوظة تظهر.",
        ],
      },
      testScenarios: {
        en: [
          "حسابي › تعديل الحساب: scroll down, edit the name without saving, go back; open it again: top of the page, the saved name.",
        ],
        ar: [
          "حسابي ← تعديل الحساب: انزل في الصفحة وعدّل الاسم دون حفظ ثم ارجع؛ افتحها مرة أخرى: أعلى الصفحة والاسم المحفوظ.",
        ],
      },
      updatedIn: "fix/edit-profile-fresh-visit",
    },
    {
      id: 'mobile-favorites',
      title: {
        en: 'Favorites for properties, companies and offices, with clear-all and undo',
        ar: 'المفضلة للعقارات والشركات والمكاتب، مع مسح الكل والتراجع',
      },
      priority: 'P0',
      endUserStory: {
        en: "As an individual user, I want to save properties, companies and offices and find them again later, so that I don't lose track of options while comparing.",
        ar: 'بصفتي مستخدماً فردياً، أريد حفظ العقارات والشركات والمكاتب والعثور عليها لاحقاً، حتى لا أفقد تتبع الخيارات أثناء المقارنة.',
      },
      story: {
        en: "Verify the Favorites screen's three tabs: properties (POST /favorites/:propertyId toggle, GET /favorites), companies and offices (POST /favorites/providers/:providerId toggle, GET /favorites/providers?type=COMPANY|OFFICE). 'مسح الكل' clears the current tab in one call (DELETE /favorites/all?type=properties|COMPANY|OFFICE) and shows an undo toast; 'تراجع' puts them back (POST /favorites/restore with the returned ids). Favorites belong to the active persona.",
        ar: "تحقق من تبويبات شاشة المفضلة الثلاثة: العقارات (POST /favorites/:propertyId للتبديل، GET /favorites)، والشركات والمكاتب (POST /favorites/providers/:providerId للتبديل، GET /favorites/providers?type=COMPANY|OFFICE). 'مسح الكل' يمسح التبويب الحالي بطلب واحد (DELETE /favorites/all?type=properties|COMPANY|OFFICE) ويعرض إشعار تراجع؛ و'تراجع' يعيدها (POST /favorites/restore مع المعرّفات المُعادة). المفضلة تخص الهوية النشطة.",
      },
      acceptanceCriteria: {
        en: [
          'Toggling a heart updates instantly and matches the server after refresh, on ad cards, company cards and office cards.',
          'Each tab lists exactly what the persona saved, with pagination and pull-to-refresh.',
          "'مسح الكل' empties only the current tab; 'تراجع' within the toast restores the same items.",
          "Ads from suspended or blocked owners don't appear in Favorites.",
          "The type badge on a favourite ad is in Arabic for every category (فيلا, شقة, بيت, عمارة, أرض, مكتب, شاليه, مزرعة, عقار سكني / تجاري / استثماري / صناعي / ساحلي, سكن خاص), never the English code (VILLA, apartment).",
          "Nothing runs out of a favourite ad card: a long place is cut with … on its line, and the type badge and the size stay fully inside the card, on a small iPhone too.",
          "An exchange ad shows 'للبدل' where the price would be, and an ad with no price 'السعر غير محدد'; neither shows a lone 'د.ك'.",
        ],
        ar: [
          'تبديل القلب يتحدّث فوراً ويطابق الخادم بعد التحديث، في بطاقات الإعلانات والشركات والمكاتب.',
          'كل تبويب يعرض بالضبط ما حفظته الهوية، مع التصفح والسحب للتحديث.',
          "'مسح الكل' يفرغ التبويب الحالي فقط؛ و'تراجع' خلال الإشعار يعيد نفس العناصر.",
          'إعلانات المالكين المعلّقين أو المحظورين لا تظهر في المفضلة.',
          "شارة النوع على الإعلان المفضل بالعربية لكل فئة (فيلا، شقة، بيت، عمارة، أرض، مكتب، شاليه، مزرعة، عقار سكني / تجاري / استثماري / صناعي / ساحلي، سكن خاص)، وليست الرمز الإنجليزي (VILLA، apartment).",
          "لا شيء يخرج عن بطاقة الإعلان المفضل: الموقع الطويل يُقطع بـ … في سطره، وشارة النوع والمساحة تبقيان كاملتين داخل البطاقة، حتى على iPhone صغير.",
          "إعلان البدل يعرض 'للبدل' مكان السعر، والإعلان بلا سعر يعرض 'السعر غير محدد'؛ ولا يظهر 'د.ك' وحده في أي منهما.",
        ],
      },
      testScenarios: {
        en: [
          'Save 2 companies and 1 office; open each tab — counts match.',
          "In Companies, tap 'مسح الكل' then 'تراجع' — both companies return.",
          "Tap 'مسح الكل' and let the toast expire — the tab stays empty after reopening the app.",
          'Save 15+ properties — the list scrolls and paginates with no duplicates.',
        ],
        ar: [
          'احفظ شركتين ومكتباً واحداً؛ افتح كل تبويب — الأعداد مطابقة.',
          "في الشركات اضغط 'مسح الكل' ثم 'تراجع' — تعود الشركتان.",
          "اضغط 'مسح الكل' واترك الإشعار ينتهي — يبقى التبويب فارغاً بعد إعادة فتح التطبيق.",
          'احفظ أكثر من 15 عقاراً — القائمة تتصفح دون تكرار.',
        ],
      },
      updatedIn: 'fix/favorites-card-overflow',
    },
    {
      id: 'mobile-home-feed-actions',
      title: {
        en: 'Home feed: favorite and share work on every card, sheet and office',
        ar: 'الرئيسية: المفضلة والمشاركة تعملان في كل بطاقة ونافذة ومكتب',
      },
      priority: 'P0',
      story: {
        en: "Regression check for a fixed bug: on Home, the heart and share on property cards (Card and List view), inside the 'عرض تفاصيل' sheet, and the heart on office cards all go to the server — properties via POST /favorites/:propertyId, offices via POST /favorites/providers/:providerId — and share opens the native share sheet. Previously these were unwired or only changed local state.",
        ar: "فحص تراجع لخطأ تم إصلاحه: في الرئيسية، القلب والمشاركة في بطاقات العقارات (عرض البطاقات والقائمة)، وداخل نافذة 'عرض تفاصيل'، والقلب في بطاقات المكاتب، كلها تصل للخادم — العقارات عبر POST /favorites/:propertyId والمكاتب عبر POST /favorites/providers/:providerId — والمشاركة تفتح نافذة المشاركة في الجهاز. سابقاً كانت غير موصولة أو تغيّر الحالة المحلية فقط.",
      },
      acceptanceCriteria: {
        en: [
          "Tapping ANY property card on Home — Card view (with images) or List view — opens the 'عرض تفاصيل' details sheet; the full property page opens from the sheet's عرض العقار button (previously with-image cards skipped the sheet and navigated away).",
          'A heart tapped on a Home card, in the details sheet or on an office card is still filled after closing and reopening the app, and the item appears in Favorites.',
          'Share on a card and in the details sheet opens the native share sheet.',
          'As a guest, tapping a heart opens the sign-in sheet instead of doing nothing.',
          'The chat button on an office card opens a chat with that office (not its profile); a guest is asked to sign in.',
        ],
        ar: [
          "الضغط على أي بطاقة عقار في الرئيسية — عرض البطاقات (بصور) أو عرض القائمة — يفتح نافذة 'عرض تفاصيل'؛ وتفتح صفحة العقار الكاملة من زر عرض العقار داخل النافذة (سابقاً كانت البطاقات المصورة تتجاوز النافذة وتنتقل للصفحة).",
          'القلب المضغوط في بطاقة بالرئيسية أو في نافذة التفاصيل أو في بطاقة مكتب يبقى ممتلئاً بعد إغلاق التطبيق وفتحه، ويظهر العنصر في المفضلة.',
          'المشاركة في البطاقة وفي نافذة التفاصيل تفتح نافذة المشاركة في الجهاز.',
          'كزائر، الضغط على القلب يفتح نافذة تسجيل الدخول بدلاً من عدم فعل شيء.',
          'زر المحادثة في بطاقة المكتب يفتح محادثة مع المكتب (لا ملفه الشخصي)؛ ويُطلب من الزائر تسجيل الدخول.',
        ],
      },
      testScenarios: {
        en: [
          'Favorite from Card view, List view and the details sheet — all three show in Favorites → عقارات.',
          'Favorite an office on Home → مكاتب عقارية, relaunch — still favorited and listed under Favorites → مكاتب.',
          'On Home → مكاتب عقارية tap the chat button on an office — the chat with it opens.',
        ],
        ar: [
          'فضّل من عرض البطاقات وعرض القائمة ونافذة التفاصيل — تظهر الثلاثة في المفضلة ← عقارات.',
          'فضّل مكتباً في الرئيسية ← مكاتب عقارية، ثم أعد تشغيل التطبيق — يبقى مفضلاً ويظهر في المفضلة ← مكاتب.',
          'في الرئيسية ← مكاتب عقارية اضغط زر المحادثة في مكتب — تفتح المحادثة معه.',
        ],
      },
      updatedIn: 'feat/company-more-edit-profile',
    },
    {
      id: 'mobile-home-tabs-and-view-modes',
      title: {
        en: "Home feed's primary tabs, Sale/Rent/Exchange filters, and Card/List toggle each refetch and render correctly",
        ar: 'التبويبات الرئيسية للصفحة الرئيسية، وفلاتر بيع/إيجار/بدل، ومبدّل عرض البطاقات/القائمة، كلها تُعيد الجلب والعرض بشكل صحيح',
      },
      priority: 'P1',
      figmaFrameUrls: [
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=3539-122605&m=dev',
          label: {
            en: 'Properties tab — بيع (Sale)',
            ar: 'تبويب العقارات — بيع',
          },
        },
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=1258-55624&m=dev',
          label: {
            en: 'Properties tab — إيجار (Rent)',
            ar: 'تبويب العقارات — إيجار',
          },
        },
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=5210-112649&m=dev',
          label: {
            en: 'Properties tab — بدل (Exchange)',
            ar: 'تبويب العقارات — بدل',
          },
        },
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=5210-113445&m=dev',
          label: { en: 'Offices tab', ar: 'تبويب المكاتب العقارية' },
        },
      ],
      endUserStory: {
        en: 'As an individual user, I want to switch between Properties and Offices, filter Properties by Sale/Rent/Exchange, and toggle between card and list layouts, so that I can browse the way that suits me without the feed ever showing stale or mismatched results from whatever I was looking at a moment ago.',
        ar: 'بصفتي مستخدماً فردياً، أريد التبديل بين العقارات والمكاتب العقارية، وتصفية العقارات حسب بيع/إيجار/بدل، والتبديل بين تخطيطي البطاقات والقائمة، حتى أتصفح بالطريقة التي تناسبني دون أن تعرض القائمة أبداً نتائج قديمة أو غير متطابقة مما كنت أنظر إليه قبل لحظات.',
      },
      story: {
        en: "Verify HomeScreen's tab/filter/sort state (sort: الافتراضي/الأحدث/الأقدم, see mobile-home-sort) and its tab/filter state machine (activeTab: 'properties'|'offices', activePropFilter: 'all'|'sale'|'rent'|'exchange', viewMode: 'card'|'list') correctly re-triggers HomeProperties' fetch effect on every filter change and never leaks stale data from the previous filter into the newly-rendered list — this is exactly the class of state-transition bug that sails through a slow, deliberate manual pass and only shows up under real usage patterns like a user impatiently tapping between tabs.",
        ar: "تحقق من أن آلة الحالة الخاصة بتبويبات/فلاتر HomeScreen (activeTab: 'properties'|'offices'، activePropFilter: 'all'|'sale'|'rent'|'exchange'، viewMode: 'card'|'list') تُعيد تفعيل تأثير الجلب في HomeProperties بشكل صحيح مع كل تغيير في الفلتر، ولا تسرّب بيانات قديمة من الفلتر السابق إلى القائمة المعروضة حديثاً — هذا بالضبط نوع أخطاء انتقال الحالة الذي يمر مرور الكرام في جولة اختبار يدوية بطيئة ومتأنية، ولا يظهر إلا في أنماط الاستخدام الحقيقية مثل مستخدم يضغط بين التبويبات بنفاد صبر.",
      },
      acceptanceCriteria: {
        en: [
          "AC1: switching between بيع/إيجار/بدل triggers a fresh fetch (visible via the loading skeleton) and the list fully replaces — never appends to — the previous filter's results.",
          'AC2: switching to مكاتب عقارية swaps to HomeOffices entirely and HomeFilterPills correctly returns null, hiding the Sale/Rent/Exchange pills — confirm no orphaned filter state bleeds back in when returning to عقارات.',
          "AC3: toggling Card ↔ List view preserves the currently active Sale/Rent/Exchange filter and the already-loaded dataset rather than silently resetting to page 1 of 'all'.",
          'AC4: infinite scroll (onEndReached, page-based, deduplicated by item.id) continues to respect whichever filter is active after a filter change mid-scroll — no cross-filter duplicate or missing items.',
          "The الكل / بيع / إيجار / بدل pills (the home opens on «الكل»: every listing) show each word in full on one line ('إيجار', not 'ايجا'), on Android too.",
          'As on Facebook, scrolling a list down slides the عقارات / مكاتب عقارية tabs, the filter button and the بيع / إيجار / بدل pills up with the finger, by as much as the list scrolls; only the top bar (avatar, map, الرئيسية / القصص) stays. Once they have slid away, the white behind the header goes too and only the top bar buttons float over the list (white, with a soft shadow) as it scrolls under them. Scrolling up pulls them back the same way; when the list stops they settle all the way shown or hidden (whichever is nearer); at the top they are always shown; pull-to-refresh and the end-of-list bounce do not toggle them. Switching tab or to القصص and back shows them again.',
        ],
        ar: [
          'AC1: التبديل بين بيع/إيجار/بدل يُفعّل جلباً جديداً للبيانات (مرئياً عبر هيكل التحميل) وتستبدل القائمة نتائج الفلتر السابق بالكامل — لا تُضيف إليها أبداً.',
          'AC2: التبديل إلى مكاتب عقارية يستبدل المحتوى بالكامل بـ HomeOffices، ويُعيد HomeFilterPills القيمة null بشكل صحيح مخفياً فلاتر بيع/إيجار/بدل — تأكد من عدم تسرّب حالة فلتر يتيمة عند العودة إلى عقارات.',
          "AC3: التبديل بين عرض البطاقات وعرض القائمة يحافظ على فلتر بيع/إيجار/بدل النشط حالياً وعلى مجموعة البيانات المُحمّلة مسبقاً، بدلاً من إعادة التعيين الصامتة إلى الصفحة 1 من 'الكل'.",
          'AC4: التمرير اللانهائي (onEndReached، بنظام الصفحات، مع إزالة التكرار حسب item.id) يستمر باحترام الفلتر النشط بعد أي تغيير للفلتر أثناء التمرير — دون عناصر مكررة أو مفقودة بين الفلاتر.',
          "أزرار الكل / بيع / إيجار / بدل (تفتح الرئيسية على «الكل»: كل الإعلانات) تعرض كل كلمة كاملة في سطر واحد ('إيجار' لا 'ايجا')، في Android أيضاً.",
          'كما في فيسبوك، التمرير لأسفل في القائمة يُزيح مع الإصبع، بقدر ما تمرّ القائمة، تبويبات عقارات / مكاتب عقارية وزر الفلاتر وأزرار بيع / إيجار / بدل؛ ويبقى الشريط العلوي فقط (الصورة، الخريطة، الرئيسية / القصص). وبعد اختفائها تختفي خلفية الترويسة البيضاء ولا يطفو فوق القائمة إلا أزرار الشريط العلوي (بيضاء بظل خفيف) والقائمة تمر تحتها. والتمرير لأعلى يُعيدها بالطريقة نفسها؛ وعند توقف القائمة تستقر ظاهرة أو مخفية كلياً (أيهما أقرب)؛ وفي أعلى القائمة تظهر دائماً؛ والسحب للتحديث وارتداد نهاية القائمة لا يُخفيانها ولا يُظهرانها. والتبديل بين التبويبات أو إلى القصص والعودة يُظهرها من جديد.',
        ],
      },
      testScenarios: {
        en: [
          'TC1: Rapidly tap بيع → إيجار → بدل → بيع in quick succession and confirm the final rendered list matches بيع results only — not a race-condition mix of whichever fetch happened to resolve last.',
          'TC2: Scroll in بيع far enough to trigger infinite scroll (page 2+), switch to إيجار, then switch back to بيع — confirm بيع resets cleanly to page 1 rather than resuming from the stale page-2 offset.',
          "TC3: Switch to مكاتب عقارية, confirm the filter pills disappear, switch back to عقارات, and record whether your previous Sale/Rent/Exchange selection persisted or reset to a default — document whichever it actually does so this isn't re-litigated every pass.",
          'TC4: Load 20+ items in Card view, toggle to List view mid-scroll, and confirm the same dataset renders immediately in List view with no extra network fetch or flash of the empty state.',
        ],
        ar: [
          'TC1: اضغط بسرعة بيع ← إيجار ← بدل ← بيع بشكل متتابع وتأكد أن القائمة المعروضة نهائياً تطابق نتائج بيع فقط — لا مزيجاً ناتجاً عن تسابق طلبات وصل أحدها أخيراً بالصدفة.',
          'TC2: مرّر ضمن بيع بما يكفي لتفعيل التمرير اللانهائي (الصفحة 2+)، بدّل إلى إيجار، ثم عد إلى بيع — تأكد أن بيع يُعاد تعيينه بنظافة إلى الصفحة 1 بدلاً من الاستئناف من إزاحة الصفحة 2 القديمة.',
          'TC3: بدّل إلى مكاتب عقارية، تأكد من اختفاء فلاتر التبويب، عد إلى عقارات، وسجّل ما إذا كان اختيارك السابق لبيع/إيجار/بدل قد استمر أم أُعيد لقيمة افتراضية — وثّق أياً كان السلوك الفعلي حتى لا يُعاد الجدل حوله في كل جولة اختبار.',
          'TC4: حمّل أكثر من 20 عنصراً في عرض البطاقات، بدّل إلى عرض القائمة أثناء التمرير، وتأكد أن نفس البيانات تُعرض فوراً في عرض القائمة دون طلب شبكة إضافي أو ظهور مؤقت لحالة فارغة.',
        ],
      },
      updatedIn: 'feat/collapsible-home-header',
    },
    {
      id: 'mobile-home-top-bar-and-stories',
      title: {
        en: 'Home top bar: the avatar pill, the map, and «الرئيسية / القصص»; the stories list with its segments and rings',
        ar: 'الشريط العلوي للرئيسية: كبسولة الصورة والخريطة و«الرئيسية / القصص»؛ وقائمة القصص بأقسامها وحلقاتها',
      },
      priority: 'P1',
      figmaFrameUrls: [
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=9297-75800&m=dev',
          label: { en: 'Home (الرئيسية)', ar: 'الرئيسية' },
        },
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=9377-34843&m=dev',
          label: { en: 'Stories (القصص)', ar: 'القصص' },
        },
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=9297-76305&m=dev',
          label: { en: 'Avatar pill, open', ar: 'كبسولة الصورة مفتوحة' },
        },
      ],
      endUserStory: {
        en: "As an individual user, I want my chats, notifications, the map and the providers' stories one tap away at the top of the home screen, so that I can reach them without leaving it.",
        ar: 'بصفتي مستخدماً فردياً، أريد المحادثات والإشعارات والخريطة وقصص مقدمي الخدمة على بعد ضغطة في أعلى الرئيسية، حتى أصل إليها دون مغادرتها.',
      },
      story: {
        en: "Individual home only (company and office homes keep their header and story tray). The top bar: the avatar pill on the right (the profile photo, a red count of unread notifications + unread chats, «9+» above 9, and ‹; while that count shows, the closed ‹ gives a short sideways shake every few seconds, as if asking to be opened, and stays still when the phone's Reduce Motion is on. With nothing unread, the count's place is the notch («النبض»): a small capsule with a glyph and a number for what's going on, taking turns every 4 seconds when there are several, most pressing first: offers waiting for an answer on my open requests (tag, «+N»), my live ad expiring within 3 days (clock with the days left, «!» on the last day, amber under 2 days), new listings matching my alerts not opened yet (house, «+N», «+9» above 9), and a saved company or office with a live story I haven't watched (its logo in a gold ring). A tap on the notch opens the quick view under the pill: «يحدث الآن» and up to 4 rows, each opening its screen (the request, or العروض; إعلاناتي; that alert's matches, or تنبيهاتي; the author's stories); a tap outside closes it. Each item goes once it's acted on. With nothing going on, a small gold glyph for the time of day: a sun from 05:00, a sunset from 17:00, a moon from 20:00. Signed out, neither shows), the map button (→ /map) and the «الرئيسية / القصص» switch on the left. A tap on the photo or ‹, or a sideways swipe, opens the pill to the chats icon (→ /chat) and the bell (→ /notification-list), each with a red dot while it has unread items; › closes it; the photo stays in place while it opens. Signed out, the pill asks to sign in. Under الرئيسية: «عقارات / مكاتب عقارية» with the filter button, «بيع / إيجار / بدل», then «الترتيب حسب» (the sort sheet) and the list / photos toggle (the list is selected on first open); the old «الخريطة» pill and the story tray are gone. Under القصص: «الكل / مكاتب عقارية / شركات», then one row per provider with live stories: its ring, name, a company's specialty or «مكتب عقاري», and how long ago it posted. The ring is one arc per story with a small gap between them (one story: a full ring): gold for each unwatched story, grey for each watched one; all gold while nothing is watched, all grey once all are (owner: the dashed ring drew dozens of dashes for two stories). A row opens its stories; swiping on stays in the segment. Every selection fades smoothly, and the switch and the pill resize smoothly.",
        ar: 'الرئيسية للأفراد فقط (رئيسية الشركات والمكاتب تحتفظ برأسها وشريط قصصها). الشريط العلوي: كبسولة الصورة على اليمين (صورة الملف، ورقم أحمر لمجموع الإشعارات والمحادثات غير المقروءة، و«9+» فوق 9، و‹؛ وما دام الرقم ظاهراً يهتز ‹ في الكبسولة المغلقة اهتزازة جانبية قصيرة كل بضع ثوانٍ كأنه يطلب الفتح، ويبقى ثابتاً إن كان «تقليل الحركة» مفعّلاً في الهاتف. وبلا غير مقروء يصبح مكان الرقم «النبض»: كبسولة صغيرة برمز ورقم لما يحدث، تتناوب كل 4 ثوانٍ إن تعدد، والأهم أولاً: عروض تنتظر ردي على طلباتي المفتوحة (بطاقة، «+N»)، وإعلاني النشط ينتهي خلال 3 أيام (ساعة بالأيام المتبقية، و«!» في اليوم الأخير، وكهرماني تحت يومين)، وعقارات جديدة تطابق تنبيهاتي لم تُفتح (منزل، «+N»، و«+9» فوق 9)، وشركة أو مكتب في مفضلتي له قصة حية لم أشاهدها (شعاره في حلقة ذهبية). الضغط على النبض يفتح العرض السريع تحت الكبسولة: «يحدث الآن» وحتى 4 صفوف، كل منها يفتح شاشته (الطلب أو العروض؛ إعلاناتي؛ مطابقات التنبيه أو تنبيهاتي؛ قصص صاحبها)؛ والضغط خارجه يغلقه. وكل عنصر يختفي بعد التعامل معه. وإن لم يحدث شيء فرمز ذهبي صغير لوقت اليوم: شمس من 05:00، وغروب من 17:00، وهلال من 20:00. وبلا تسجيل دخول لا يظهر أي منهما)، وزر الخريطة (← /map) ومبدّل «الرئيسية / القصص» على اليسار. الضغط على الصورة أو ‹، أو السحب جانباً، يفتح الكبسولة على أيقونة المحادثات (← /chat) والجرس (← /notification-list)، ولكل منهما نقطة حمراء ما دام فيه غير مقروء؛ و› تغلقها؛ وتبقى الصورة مكانها أثناء الفتح. بلا تسجيل دخول تطلب الكبسولة تسجيل الدخول. تحت الرئيسية: «عقارات / مكاتب عقارية» مع زر الفلاتر، و«بيع / إيجار / بدل»، ثم «الترتيب حسب» (نافذة الترتيب) ومبدّل القائمة / الصور (القائمة مختارة عند أول فتح)؛ وأزيل زر «الخريطة» القديم وشريط القصص. تحت القصص: «الكل / مكاتب عقارية / شركات»، ثم صف لكل مقدم خدمة له قصص حية: حلقته واسمه وتخصص الشركة أو «مكتب عقاري» ومنذ متى نشر. الحلقة قوس لكل قصة بفاصل صغير بينها (قصة واحدة: حلقة كاملة): ذهبي لكل قصة لم تُشاهد ورمادي لكل قصة شوهدت؛ ذهبية كلها إن لم يُشاهَد شيء ورمادية كلها بعد مشاهدة الكل (المالك: الحلقة المتقطعة رسمت عشرات الشرطات لقصتين). الصف يفتح قصصه؛ والانتقال للتالي يبقى داخل القسم. كل اختيار يتلاشى بسلاسة، والمبدّل والكبسولة يتغير حجمهما بسلاسة.',
      },
      acceptanceCriteria: {
        en: [
          'The pill count equals unread notifications + unread chats of the active profile, and updates when coming back to the home.',
          'Opening the pill keeps the photo in place; chats and bell route correctly; › closes it.',
          'While the red count shows, the closed ‹ shakes every few seconds; open the pill, or read everything, and it stops; with Reduce Motion on it never shakes.',
          'With nothing unread: the notch shows the pulse items in priority order, one at a time (every 4 s); its quick view lists them and each row opens the right screen; with none, the time-of-day glyph. The red count always wins over both.',
          'Each pulse item goes once acted on: answer the offer, renew the ad, open the matches, watch the story.',
          'The filter button, segment, pills, «الترتيب حسب» and list / photos toggle match the frame (40, 42, 32, 30 pt) on a 375 and a 402 pt wide phone.',
          'القصص: each segment lists only its kind; a company row shows its specialty, an office «مكتب عقاري».',
          'Rings: a provider with 2 stories shows 2 arcs; watch one → that arc turns grey; watch them all → grey, without reloading.',
          'Opening a row from «مكاتب عقارية» and swiping on shows only offices.',
        ],
        ar: [
          'رقم الكبسولة يساوي الإشعارات غير المقروءة + المحادثات غير المقروءة للملف النشط، ويتحدث عند العودة للرئيسية.',
          'فتح الكبسولة يبقي الصورة مكانها؛ والمحادثات والجرس يفتحان الشاشة الصحيحة؛ و› تغلقها.',
          'ما دام الرقم الأحمر ظاهراً يهتز ‹ في الكبسولة المغلقة كل بضع ثوانٍ؛ وعند فتحها أو قراءة كل شيء يتوقف؛ ومع «تقليل الحركة» لا يهتز أبداً.',
          'بلا غير مقروء: يعرض النبض عناصره بالترتيب واحداً تلو الآخر (كل 4 ثوانٍ)؛ والعرض السريع يسردها وكل صف يفتح الشاشة الصحيحة؛ وبلا عناصر رمز وقت اليوم. والرقم الأحمر يتقدم عليهما دائماً.',
          'كل عنصر يختفي بعد التعامل معه: الرد على العرض، تجديد الإعلان، فتح المطابقات، مشاهدة القصة.',
          'زر الفلاتر والمبدّل والأزرار و«الترتيب حسب» ومبدّل القائمة / الصور تطابق التصميم (40 و42 و32 و30 نقطة) على هاتف بعرض 375 و402 نقطة.',
          'القصص: كل قسم يعرض نوعه فقط؛ وصف الشركة يعرض تخصصها، والمكتب «مكتب عقاري».',
          'الحلقات: مقدم خدمة له قصتان يظهر بقوسين؛ شاهد واحدة ← يصبح قوسها رمادياً؛ شاهدها كلها ← رمادية، دون إعادة تحميل.',
          'فتح صف من «مكاتب عقارية» ثم الانتقال للتالي يعرض مكاتب فقط.',
        ],
      },
      testScenarios: {
        en: [
          'With 2 unread notifications and 1 unread chat: the pill shows 3; open it — both icons show a dot; read the chat, come back — the count is 2.',
          'Swipe the pill left to open it, right to close it.',
          'Read every notification and chat: the shake stops and the time-of-day glyph shows (change the phone\'s clock to 18:00 and 22:00, come back to the home: sunset, then moon). Then, from other accounts: send an offer on my open request, and publish a listing matching my alert; make my ad expire tomorrow: the notch takes turns (tag +1, clock 1 in amber, house +1); tap it — the quick view lists the three in that order; tap the offer row — its request opens. Answer the offer and come back: it\'s gone from the notch.',
          'Save a company to favourites and have it post a story: its logo shows in a gold ring; tap the notch, then the row — its stories play; come back — gone.',
          'Switch الرئيسية ↔ القصص several times quickly; the list shown always matches the switch.',
          'In القصص, switch الكل → مكاتب عقارية → شركات and back; pull to refresh in each.',
          'Signed out: tap the pill and «تسجيل الدخول» under القصص — both open the sign-in sheet.',
        ],
        ar: [
          'مع إشعارين غير مقروءين ومحادثة غير مقروءة: الكبسولة تعرض 3؛ افتحها — لكل أيقونة نقطة؛ اقرأ المحادثة وعد — الرقم 2.',
          'اسحب الكبسولة يساراً لفتحها ويميناً لإغلاقها.',
          'اقرأ كل الإشعارات والمحادثات: يتوقف الاهتزاز ويظهر رمز وقت اليوم (غيّر ساعة الهاتف إلى 18:00 ثم 22:00 وعد للرئيسية: غروب ثم هلال). ثم من حسابات أخرى: أرسل عرضاً على طلبي المفتوح، وانشر إعلاناً يطابق تنبيهي؛ واجعل إعلاني ينتهي غداً: يتناوب النبض (بطاقة +1، ساعة 1 كهرمانية، منزل +1)؛ اضغطه — يسرد العرض السريع الثلاثة بهذا الترتيب؛ اضغط صف العرض — يفتح طلبه. رد على العرض وعد: يختفي من النبض.',
          'احفظ شركة في المفضلة واجعلها تنشر قصة: يظهر شعارها في حلقة ذهبية؛ اضغط النبض ثم الصف — تُعرض قصصها؛ عد — يختفي.',
          'بدّل بين الرئيسية والقصص عدة مرات بسرعة؛ القائمة المعروضة تطابق المبدّل دائماً.',
          'في القصص بدّل الكل ← مكاتب عقارية ← شركات والعكس؛ واسحب للتحديث في كل منها.',
          'بلا تسجيل دخول: اضغط الكبسولة و«تسجيل الدخول» تحت القصص — كلاهما يفتح نافذة تسجيل الدخول.',
        ],
      },
      updatedIn: 'feat/avatar-pill-idle-state',
    },
    {
      id: 'mobile-home-stories-new-indicator',
      title: {
        en: '«القصص» icon lights up when new stories are published',
        ar: 'أيقونة «القصص» تُضيء عند نشر قصص جديدة',
      },
      priority: 'P2',
      figmaFrameUrls: [
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=11618-24844&m=dev',
          label: { en: 'Home, new stories', ar: 'الرئيسية، قصص جديدة' },
        },
      ],
      endUserStory: {
        en: 'As an individual user, I want the «القصص» icon to tell me when companies and offices have posted new stories, so that I open them while they are live.',
        ar: 'بصفتي مستخدماً فردياً، أريد أن تخبرني أيقونة «القصص» حين تنشر الشركات والمكاتب قصصاً جديدة، حتى أفتحها وهي حية.',
      },
      story: {
        en: "Individual home, behind the `stories-new-indicator` flag (OFF in production; TESTERS on the dev server for Buyootna Beta). Flag off or signed out: the plain dashed circle, as before. With a story published since I last opened «القصص» (or never opened it) that I haven't watched, «القصص»'s icon animates (Figma 11618:24844): a green ring draws round the dashed circle from 12 o'clock, the circle swells into it and settles, and a dot pops at the top right; green on the first loop, navy on the next two. It plays 3 loops (2 s each) every time the home comes into view or the app comes back, then rests on the finished frame (full ring + dot). Opening «القصص» stops the animation; while unwatched stories remain the ring and dot stay, still; watching every story brings back the plain circle, and a newer story makes it animate again. Remembered per profile on the phone. It pauses off screen, and with the phone's Reduce Motion on it shows the finished frame only.",
        ar: 'الرئيسية للأفراد، خلف مفتاح `stories-new-indicator` (مغلق في الإنتاج؛ للمختبرين على خادم التطوير لتطبيق Buyootna Beta). المفتاح مغلق أو بلا تسجيل دخول: الدائرة المتقطعة العادية كما كانت. وإن نُشرت قصة لم أشاهدها منذ آخر مرة فتحت فيها «القصص» (أو لم أفتحها قط) تتحرك أيقونة «القصص» (Figma 11618:24844): حلقة خضراء تُرسم حول الدائرة المتقطعة بدءاً من الأعلى، وتنتفخ الدائرة نحوها ثم تستقر، وتظهر نقطة أعلى اليمين؛ خضراء في الدورة الأولى وكحلية في الدورتين التاليتين. تعمل 3 دورات (ثانيتان لكل منها) في كل مرة تظهر فيها الرئيسية أو يعود التطبيق، ثم تستقر على الإطار الأخير (حلقة كاملة + نقطة). فتح «القصص» يوقف الحركة؛ وما دامت هناك قصص لم تُشاهد تبقى الحلقة والنقطة ثابتتين؛ ومشاهدة كل القصص تُعيد الدائرة العادية، وأي قصة أحدث تُعيد الحركة. يُحفظ لكل ملف على الهاتف. تتوقف خارج الشاشة، ومع «تقليل الحركة» في الهاتف يظهر الإطار الأخير فقط.',
      },
      acceptanceCriteria: {
        en: [
          'Flag off, or signed out: «القصص» shows the plain dashed circle.',
          'A new unwatched story since the last visit to «القصص»: 3 loops of the animation (green dot, then navy), then the finished frame.',
          'Leaving the home or backgrounding the app pauses it; coming back replays the 3 loops.',
          'After opening «القصص» with stories still unwatched: the ring and dot show, still.',
          'All stories watched: the plain dashed circle; a newer story animates again.',
          'Reduce Motion on: the finished frame, no motion.',
          'Each profile keeps its own state.',
        ],
        ar: [
          'المفتاح مغلق أو بلا تسجيل دخول: «القصص» تعرض الدائرة المتقطعة العادية.',
          'قصة جديدة لم تُشاهد منذ آخر زيارة لـ«القصص»: 3 دورات من الحركة (نقطة خضراء ثم كحلية) ثم الإطار الأخير.',
          'مغادرة الرئيسية أو إرسال التطبيق للخلفية يوقفها؛ والعودة تُعيد الدورات الثلاث.',
          'بعد فتح «القصص» مع بقاء قصص لم تُشاهد: الحلقة والنقطة ظاهرتان بلا حركة.',
          'مشاهدة كل القصص: الدائرة المتقطعة العادية؛ وقصة أحدث تُعيد الحركة.',
          'مع «تقليل الحركة»: الإطار الأخير بلا حركة.',
          'لكل ملف حالته.',
        ],
      },
      testScenarios: {
        en: [
          'Flag on for my account. From a company account, publish a story; on the individual home: the icon draws the ring 3 times (green dot first, then navy) and rests.',
          'Go to another tab and back, and send the app to the background and back: it replays.',
          'Open «القصص» and back to الرئيسية: ring and dot, still. Watch every story: the plain circle. Publish another: it animates again.',
          'Turn on Reduce Motion: the finished frame without motion.',
          'Switch to another profile: its own state.',
          'Automated: storiesIndicator.spec, storiesOpenedStore.spec, StoriesModeIcon.spec.',
        ],
        ar: [
          'افتح المفتاح لحسابي. من حساب شركة انشر قصة؛ في رئيسية الأفراد: ترسم الأيقونة الحلقة 3 مرات (النقطة خضراء أولاً ثم كحلية) ثم تستقر.',
          'انتقل لتبويب آخر وعد، وأرسل التطبيق للخلفية وعد: تُعاد الحركة.',
          'افتح «القصص» وعد للرئيسية: الحلقة والنقطة ثابتتان. شاهد كل القصص: الدائرة العادية. انشر قصة أخرى: تتحرك من جديد.',
          'فعّل «تقليل الحركة»: الإطار الأخير بلا حركة.',
          'بدّل لملف آخر: حالته الخاصة.',
          'آلياً: storiesIndicator.spec وstoriesOpenedStore.spec وStoriesModeIcon.spec.',
        ],
      },
      updatedIn: 'feat/stories-new-indicator',
    },
    {
      id: 'mobile-property-details-rent-price-suffix',
      title: {
        en: "Rental prices don't say 'per month' anywhere",
        ar: "أسعار الإيجار لا تذكر 'شهرياً' في أي مكان",
      },
      priority: 'P1',
      story: {
        en: "Still open: shared/components/property/PropertyCard.tsx and PropertyListItem.tsx (used by Home, search and the 'عرض تفاصيل' sheet) format every price the same way — '{price} د.ك' — with no branch for RENT listings, while the design shows '/ شهرياً' after a rental price. A monthly rent and a sale price look identical.",
        ar: "ما زال قائماً: shared/components/property/PropertyCard.tsx و PropertyListItem.tsx (المستخدمة في الرئيسية والبحث ونافذة 'عرض تفاصيل') تعرض كل الأسعار بنفس الشكل — '{price} د.ك' — دون فرع لإعلانات الإيجار، بينما يعرض التصميم '/ شهرياً' بعد سعر الإيجار. فيبدو الإيجار الشهري وسعر البيع متطابقين.",
      },
      acceptanceCriteria: {
        en: [
          "A RENT ad shows a per-month qualifier on cards, list rows, the details sheet and the Property Detail page; a SALE ad doesn't.",
          'The exact wording is confirmed with design before the fix.',
        ],
        ar: [
          "إعلان الإيجار يعرض 'شهرياً' في البطاقات وصفوف القائمة ونافذة التفاصيل وصفحة تفاصيل العقار؛ وإعلان البيع لا يعرضها.",
          'تُؤكَّد الصيغة الدقيقة مع التصميم قبل الإصلاح.',
        ],
      },
      testScenarios: {
        en: [
          "Open one SALE and one RENT ad on each surface — today both show only 'د.ك'.",
        ],
        ar: [
          "افتح إعلان بيع وإعلان إيجار في كل واجهة — اليوم كلاهما يعرض 'د.ك' فقط.",
        ],
      },
      updatedIn: 'feat/docs-platform',
    },
    {
      id: 'mobile-property-details-exchange-fields-unrendered',
      title: {
        en: "Exchange ads never show their 'طلب / مع' years",
        ar: "إعلانات البدل لا تعرض سنوات 'طلب / مع' أبداً",
      },
      priority: 'P0',
      story: {
        en: "Still open: the add and edit listing flows require requestYear and requiredYear for EXCHANGE ads, but no display surface reads them — PropertyCard.tsx, PropertyListItem.tsx, the details sheet and the Property Detail page show beds/baths/area instead. An exchange ad's defining information is only visible in the database and the edit form.",
        ar: 'ما زال قائماً: مسارا إضافة وتعديل الإعلان يطلبان requestYear و requiredYear لإعلانات البدل، لكن لا توجد واجهة عرض تقرؤهما — PropertyCard.tsx و PropertyListItem.tsx ونافذة التفاصيل وصفحة تفاصيل العقار تعرض الغرف/الحمامات/المساحة بدلاً منهما. فالمعلومة الأساسية لإعلان البدل لا تظهر إلا في قاعدة البيانات ونموذج التعديل.',
      },
      acceptanceCriteria: {
        en: [
          "An EXCHANGE ad shows 'طلب {requestYear}' and 'مع {requiredYear}' on its card and in its details, as in the design.",
          'SALE and RENT ads are unaffected.',
        ],
        ar: [
          "إعلان البدل يعرض 'طلب {requestYear}' و 'مع {requiredYear}' في بطاقته وتفاصيله كما في التصميم.",
          'إعلانات البيع والإيجار لا تتأثر.',
        ],
      },
      testScenarios: {
        en: [
          "Create an exchange ad with 2021/2023, then view it in Home, search and its detail page — the years should appear (today they don't).",
        ],
        ar: [
          'أنشئ إعلان بدل بسنتي 2021/2023 ثم اعرضه في الرئيسية والبحث وصفحة تفاصيله — يجب أن تظهر السنوات (اليوم لا تظهر).',
        ],
      },
      updatedIn: 'feat/docs-platform',
    },
    {
      id: 'mobile-home-card-layout',
      title: {
        en: 'Home cards: badge, share/heart and income row match the design',
        ar: 'بطاقات الرئيسية: الشارة وأزرار المشاركة/القلب وسطر المدخول تطابق التصميم',
      },
      priority: 'P2',
      story: {
        en: "Regression check for fixed layout gaps in shared/components/property/PropertyCard.tsx (Card view) and PropertyListItem.tsx (List view): the 'مميز' badge and the share + heart buttons sit on opposite corners as in the design (positions are mirrored for the app's right-to-left layout), and the 'مدخول العقار' row shows only when the ad has a real income above 0 — no placeholder figure.",
        ar: "فحص تراجع لفجوات تخطيط تم إصلاحها في shared/components/property/PropertyCard.tsx (عرض البطاقات) و PropertyListItem.tsx (عرض القائمة): شارة 'مميز' وزرا المشاركة والقلب في زاويتين متقابلتين كما في التصميم (المواضع معكوسة لاتجاه التطبيق من اليمين لليسار)، وسطر 'مدخول العقار' يظهر فقط عند وجود مدخول حقيقي أكبر من 0 — دون رقم افتراضي.",
      },
      acceptanceCriteria: {
        en: [
          "Card view shows both share and heart buttons, on the corner opposite the 'مميز' badge.",
          'An ad with no income shows no income row; an ad with income shows its real value in both views.',
        ],
        ar: [
          "عرض البطاقات يعرض زري المشاركة والقلب في الزاوية المقابلة لشارة 'مميز'.",
          'الإعلان دون مدخول لا يعرض سطر المدخول؛ والإعلان بمدخول يعرض قيمته الحقيقية في العرضين.',
        ],
      },
      testScenarios: {
        en: [
          "Compare a featured ad's card with the Figma frame.",
          "Create an ad without income and one with 1,200 — only the second shows 'مدخول العقار 1,200 د.ك'.",
        ],
        ar: [
          'قارن بطاقة إعلان مميز بإطار Figma.',
          "أنشئ إعلاناً دون مدخول وآخر بمدخول 1,200 — الثاني فقط يعرض 'مدخول العقار 1,200 د.ك'.",
        ],
      },
      updatedIn: 'feat/docs-platform',
    },
    {
      id: 'mobile-individual-login',
      title: {
        en: 'Individual login: remember-me checkbox currently has no effect (known gap)',
        ar: "تسجيل دخول الفرد: خانة 'تذكري' حالياً بلا أي تأثير (نقص معروف)",
      },
      priority: 'P1',
      figmaFrameUrls: [
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=271-21298&m=dev',
          label: { en: 'Login screen', ar: 'شاشة تسجيل الدخول' },
        },
      ],
      endUserStory: {
        en: "As an individual user, I want to log in with either my email or phone, optionally stay signed in with 'remember me,' and quickly get back into an account I've already used on this device, so that returning to the app is fast and I never lose access to identities I've already set up.",
        ar: "بصفتي مستخدماً فردياً، أريد تسجيل الدخول بالبريد الإلكتروني أو الهاتف، والبقاء مسجَّل الدخول اختيارياً عبر 'تذكري'، والعودة بسرعة إلى حساب استخدمته مسبقاً على هذا الجهاز، حتى تكون العودة إلى التطبيق سريعة ولا أفقد الوصول إلى الهويات التي أعددتها مسبقاً.",
      },
      story: {
        en: "Verify the Individual Login screen (identifier + password, 'تذكري' remember-me checkbox, 'هل نسيت كلمة المرور؟' link, 'المتابعة بحساب محفوظ' saved-account entry point) behaves correctly end to end, while flagging that the rememberMe value captured in IndividualLoginForm is passed to onLogin but never actually used — session persistence/token lifetime doesn't currently change based on it.",
        ar: "تحقق من أن شاشة تسجيل دخول الفرد (المعرّف + كلمة المرور، خانة 'تذكري'، رابط 'هل نسيت كلمة المرور؟'، نقطة الدخول 'المتابعة بحساب محفوظ') تعمل بشكل صحيح من البداية للنهاية، مع الإبلاغ عن أن قيمة rememberMe المُلتقَطة في IndividualLoginForm تُمرَّر إلى onLogin لكنها لا تُستخدم فعلياً أبداً — مدة الجلسة/الرمز لا تتغيّر حالياً بناءً عليها.",
      },
      acceptanceCriteria: {
        en: [
          'loginSchema validation (identifier: email-or-phone string, password: 6-char min) blocks submission with inline errors before any network call.',
          "Toggling 'تذكري' visibly checks/unchecks the box, but confirm — and document — that it has no observable effect on session length or biometric re-prompt behavior today.",
          "'هل نسيت كلمة المرور؟' navigates to the forgot-password flow (see mobile-forgot-password-inline-error).",
          "'المتابعة بحساب محفوظ' opens ProfileBottomSheet (the saved-identities list), not a dead button.",
        ],
        ar: [
          'التحقق عبر loginSchema (المعرّف: نص بريد إلكتروني أو هاتف، كلمة المرور: 6 أحرف كحد أدنى) يمنع الإرسال مع أخطاء داخل الشاشة قبل أي طلب شبكة.',
          "تبديل خانة 'تذكري' يفعّل/يُلغي التحديد بصرياً، لكن تأكد — ووثّق — أنه لا يُحدث أي أثر ملحوظ على مدة الجلسة أو سلوك إعادة طلب المصادقة البيومترية حالياً.",
          "رابط 'هل نسيت كلمة المرور؟' ينتقل إلى تدفق استعادة كلمة المرور (راجع mobile-forgot-password-inline-error).",
          "'المتابعة بحساب محفوظ' يفتح ProfileBottomSheet (قائمة الهويات المحفوظة)، لا زراً معطلاً.",
        ],
      },
      testScenarios: {
        en: [
          "Log in with 'تذكري' checked, force-quit the app, relaunch after a day, and confirm whether the session persists any differently than with it unchecked — if there's no difference, that confirms the no-op and should be flagged to product as either wire it up or remove it.",
          'Submit the login form empty, with only identifier filled, and with only password filled — confirm inline validation catches each case before hitting the network.',
          "Tap 'المتابعة بحساب محفوظ' with zero saved identities on the device and confirm the bottom sheet handles the empty case gracefully rather than showing a blank sheet.",
          'Log in with a correct identifier and wrong password 3 times in a row and confirm the error Alert is clear each time (message comes from the backend, not a generic fallback, unless the network genuinely fails).',
        ],
        ar: [
          "سجّل الدخول مع تحديد 'تذكري'، أغلق التطبيق قسراً، أعد تشغيله بعد يوم، وتأكد ما إذا كانت الجلسة تستمر بشكل مختلف عن حالة عدم التحديد — إذا لم يكن هناك فرق، فهذا يؤكد أن الخاصية بلا تأثير ويجب إبلاغ فريق المنتج إما بربطها فعلياً أو إزالتها.",
          'أرسل نموذج تسجيل الدخول فارغاً، ومرة بالمعرّف فقط، ومرة بكلمة المرور فقط — تأكد أن التحقق داخل الشاشة يلتقط كل حالة قبل الوصول للشبكة.',
          "اضغط 'المتابعة بحساب محفوظ' دون أي هوية محفوظة على الجهاز وتأكد أن الشاشة السفلية تتعامل مع الحالة الفارغة بسلاسة بدلاً من عرض شاشة فارغة.",
          'سجّل الدخول بمعرّف صحيح وكلمة مرور خاطئة 3 مرات متتالية وتأكد أن تنبيه الخطأ واضح في كل مرة (الرسالة قادمة من الواجهة الخلفية، لا رسالة عامة بديلة، إلا إذا فشلت الشبكة فعلياً).',
        ],
      },
      updatedIn: 'feat/docs-platform',
    },
    {
      id: 'mobile-individual-signup',
      title: {
        en: 'Individual signup: single phone-or-email identifier field now matches design',
        ar: 'تسجيل حساب الفرد: حقل معرّف واحد (هاتف أو بريد إلكتروني) يطابق الآن التصميم',
      },
      priority: 'P1',
      figmaFrameUrls: [
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=271-21448&m=dev',
          label: { en: 'Signup screen', ar: 'شاشة إنشاء الحساب' },
        },
      ],
      endUserStory: {
        en: 'As an individual user, I want to create an account with either just my email or just my phone number, whichever I prefer, without being forced to fill in both, so that I can start using the app immediately with the identifier I actually trust the app with.',
        ar: 'بصفتي مستخدماً فردياً، أريد إنشاء حساب إما بالبريد الإلكتروني فقط أو برقم الهاتف فقط، أيّهما أفضّل، دون إجباري على تعبئة كليهما، حتى أستطيع البدء باستخدام التطبيق فوراً بالمعرّف الذي أثق بمشاركته مع التطبيق فعلاً.',
      },
      story: {
        en: "Verify the Individual Signup screen's single 'رقم الهاتف أو البريد الالكتروني' identifier field (previously two separate email + optional-phone fields, now merged to match both the Figma frame and the Login screen's existing identifier field) against signupSchema (identifier required, matching either the email regex or the Kuwaiti phone regex ^(?:+?965)?[569]\\d{7}$, password 8-char min, confirmPassword must match), and confirm the backend's RegisterIndividualDto/registerIndividual now accepts the same single `identifier` field and classifies it server-side via the shared isEmail/isPhone helpers — so this closes out the design/code drift the previous version of this story flagged (design showed one required field; code had two, one optional).",
        ar: "تحقق من أن حقل المعرّف الواحد 'رقم الهاتف أو البريد الالكتروني' في شاشة إنشاء حساب الفرد (كان سابقاً حقلين منفصلين — بريد إلكتروني وهاتف اختياري — وأصبح الآن حقلاً واحداً مطابقاً لإطار Figma ولحقل المعرّف الموجود أصلاً في شاشة تسجيل الدخول) يعمل بشكل صحيح حسب signupSchema (المعرّف مطلوب، ويطابق إما نمط البريد الإلكتروني أو نمط الهاتف الكويتي ^(?:+?965)?[569]\\d{7}$، كلمة المرور 8 أحرف كحد أدنى، confirmPassword يجب أن يطابقها)، وتأكد أن RegisterIndividualDto/registerIndividual في الواجهة الخلفية تقبل الآن نفس حقل `identifier` الواحد وتصنّفه في الخادم عبر دوال isEmail/isPhone المشتركة — فهذا يغلق انحراف التصميم/الكود الذي رصدته النسخة السابقة من هذه القصة (التصميم يعرض حقلاً واحداً مطلوباً؛ الكود كان يعرض حقلين، أحدهما اختياري).",
      },
      acceptanceCriteria: {
        en: [
          "The signup screen shows exactly one identifier field labeled 'رقم الهاتف أو البريد الالكتروني', with no separate phone field — matching the Figma frame.",
          "Submitting an email-shaped identifier (e.g. ali@example.com) succeeds and is stored as the account's email.",
          "Submitting a Kuwaiti-phone-shaped identifier (e.g. 51234567, +96551234567, 96551234567) succeeds and is stored as the account's phone.",
          "Submitting a value that is neither a valid email nor a valid Kuwaiti phone is rejected inline before any network call, both on the mobile form (signupSchema) and — as a defense-in-depth check — by the backend's IsEmailOrPhone validator if the client-side check were ever bypassed.",
          'Password under 8 characters, or a confirmPassword mismatch, blocks submission with inline errors.',
          'Both an email-shaped and a phone-shaped identifier go to a verification-code step before the account is created (see mobile-signup-verification) — submitting a phone-shaped identifier routes to the OTP step instead.',
        ],
        ar: [
          "شاشة إنشاء الحساب تعرض حقل معرّف واحد بالضبط بعنوان 'رقم الهاتف أو البريد الالكتروني'، دون حقل هاتف منفصل — مطابقاً لإطار Figma.",
          'إرسال معرّف بصيغة بريد إلكتروني (مثل ali@example.com) ينجح ويُخزَّن كبريد إلكتروني للحساب.',
          'إرسال معرّف بصيغة هاتف كويتي (مثل 51234567 أو +96551234567 أو 96551234567) ينجح ويُخزَّن كهاتف للحساب.',
          'إرسال قيمة لا تطابق بريداً إلكترونياً صحيحاً ولا هاتفاً كويتياً صحيحاً يُرفض داخل الشاشة قبل أي طلب شبكة، سواء في نموذج الجوال (signupSchema) أو — كطبقة حماية إضافية — عبر مُدقِّق IsEmailOrPhone في الواجهة الخلفية إذا تم تجاوز التحقق في العميل.',
          'كلمة مرور أقل من 8 أحرف، أو عدم تطابق confirmPassword، يمنع الإرسال مع أخطاء داخل الشاشة.',
          'المعرّف بصيغة بريد إلكتروني وبصيغة هاتف كلاهما ينتقل إلى خطوة رمز التحقق قبل إنشاء الحساب (راجع mobile-signup-verification).',
        ],
      },
      testScenarios: {
        en: [
          'Sign up with a valid email identifier + password + confirmPassword — confirm the account is created with that email and the OTP step is skipped (goes straight to success).',
          'Sign up with a value that fails both the email and Kuwaiti-phone regex (e.g. a random string, or a non-Kuwaiti phone number) and confirm inline rejection, not a failed network call.',
          'Sign up with a valid Kuwaiti phone in the +965XXXXXXXX, 965XXXXXXXX, and bare XXXXXXXX forms and confirm all three are accepted and route to the OTP step.',
          "Attempt to sign up twice with the same identifier (once as the only field) and confirm the second attempt is rejected as 'البريد الإلكتروني مسجل بالفعل' / 'رقم الهاتف مسجل بالفعل' rather than silently succeeding or leaving an unusable half-created account.",
        ],
        ar: [
          'سجّل حساباً بمعرّف بريد إلكتروني صحيح وكلمة مرور وconfirmPassword — تأكد أن الحساب يُنشأ بذلك البريد وأن خطوة رمز التحقق تُتخطى (ينتقل مباشرة إلى النجاح).',
          'سجّل حساباً بقيمة لا تطابق لا نمط البريد الإلكتروني ولا نمط الهاتف الكويتي (نص عشوائي، أو رقم هاتف غير كويتي) وتأكد من الرفض داخل الشاشة، لا فشل طلب شبكة.',
          'سجّل حساباً برقم كويتي صحيح بالصيغ +965XXXXXXXX وXXXXXXXX965 والصيغة المجردة XXXXXXXX وتأكد من قبول الصيغ الثلاث جميعها وتوجيهها إلى خطوة رمز التحقق.',
          "حاول التسجيل مرتين بنفس المعرّف (كحقل وحيد) وتأكد أن المحاولة الثانية تُرفض برسالة 'البريد الإلكتروني مسجل بالفعل' / 'رقم الهاتف مسجل بالفعل' بدلاً من النجاح بصمت أو ترك حساب نصف مكتمل غير قابل للاستخدام.",
        ],
      },
      updatedIn: 'feat/docs-platform',
    },
    {
      id: 'mobile-signup-verification',
      title: {
        en: 'Signup verifies the email or phone with a code before creating the account',
        ar: 'التسجيل يتحقق من البريد أو الهاتف برمز قبل إنشاء الحساب',
      },
      priority: 'P0',
      story: {
        en: "Verify POST /users/register/individual sends a code — by email for an email identifier, by SMS for a phone number — and creates nothing until it's confirmed: POST /auth/register/verify-email-otp or /auth/register/verify-otp creates the account (User + individual persona together) and signs the user in. An abandoned signup leaves no account and doesn't reserve the email/phone.",
        ar: 'تحقق من أن POST /users/register/individual يرسل رمزاً — بالبريد لمعرّف بريد، وبرسالة SMS لرقم هاتف — ولا يُنشئ شيئاً حتى التأكيد: POST /auth/register/verify-email-otp أو /auth/register/verify-otp ينشئ الحساب (المستخدم مع هوية الفرد معاً) ويسجّل الدخول. التسجيل المتروك لا يترك حساباً ولا يحجز البريد/الهاتف.',
      },
      acceptanceCriteria: {
        en: [
          'Email signup: a code arrives by email; the account exists only after entering it.',
          'Phone signup: a code arrives by SMS; same rule.',
          "The first login right after verification never shows 'لا توجد هوية مرتبطة بهذا الحساب'.",
          'Starting a signup and quitting at the code step lets someone sign up with the same email/phone later.',
        ],
        ar: [
          'التسجيل بالبريد: يصل رمز بالبريد؛ ولا يوجد الحساب إلا بعد إدخاله.',
          'التسجيل بالهاتف: يصل رمز برسالة SMS؛ بنفس القاعدة.',
          "أول دخول بعد التحقق لا يعرض 'لا توجد هوية مرتبطة بهذا الحساب' أبداً.",
          'بدء التسجيل ثم الخروج عند خطوة الرمز يسمح بالتسجيل لاحقاً بنفس البريد/الهاتف.',
        ],
      },
      testScenarios: {
        en: [
          'Sign up with a new email, enter the emailed code — lands signed in.',
          'Sign up with a phone, close the app at the code step, sign up again with the same phone — allowed.',
        ],
        ar: [
          'سجّل ببريد جديد وأدخل الرمز المرسل — يدخل مباشرة.',
          'سجّل برقم هاتف وأغلق التطبيق عند خطوة الرمز، ثم سجّل مجدداً بنفس الرقم — مسموح.',
        ],
      },
      updatedIn: 'feat/docs-platform',
    },
    {
      id: 'mobile-social-signin',
      title: {
        en: 'Google/Apple sign-in buttons on login and signup — new, not yet configured with real credentials',
        ar: 'أزرار تسجيل الدخول عبر Google/Apple في شاشتَي الدخول والتسجيل — ميزة جديدة، غير مُهيَّأة بعد ببيانات اعتماد حقيقية',
      },
      priority: 'P1',
      endUserStory: {
        en: "As an individual user, I want to sign in or create an account with my existing Google or Apple account in one tap, so that I don't have to invent and remember another password just to try the app.",
        ar: 'بصفتي مستخدماً فردياً، أريد تسجيل الدخول أو إنشاء حساب باستخدام حسابي الحالي في Google أو Apple بضغطة واحدة، حتى لا أضطر لابتكار وتذكّر كلمة مرور أخرى فقط لتجربة التطبيق.',
      },
      story: {
        en: "Verify the new SocialAuthButtons component (the 'أو قم بالتسجيل باستخدام' divider + Google icon button + Apple's native AppleAuthenticationButton, rendered on both IndividualLoginForm and IndividualSignupForm) correctly drives POST /auth/google and POST /auth/apple, and — critically for this environment — confirm whether GOOGLE_CLIENT_ID/APPLE_CLIENT_ID are actually configured on the target API environment before treating any failure here as a bug: both services are designed to fail closed with a clear 'غير مُفعّل حالياً' (not currently enabled) error rather than silently succeeding when unconfigured, and the buttons themselves are native modules that do not work inside Expo Go — they require a build produced by `eas build`/`expo prebuild` with the Google/Apple config plugins applied.",
        ar: "تحقق من أن مكوّن SocialAuthButtons الجديد (الفاصل النصي 'أو قم بالتسجيل باستخدام' + زر أيقونة Google + زر Apple الأصلي AppleAuthenticationButton، المعروضان في كل من IndividualLoginForm وIndividualSignupForm) يستدعيان بشكل صحيح POST /auth/google وPOST /auth/apple، وتأكد — وهذا أمر حاسم في هذه البيئة — ما إذا كانت GOOGLE_CLIENT_ID/APPLE_CLIENT_ID مُهيَّأتين فعلياً في بيئة الواجهة الخلفية المستهدفة قبل اعتبار أي فشل هنا خللاً: كلتا الخدمتين مصمَّمتان للفشل بأمان (fail closed) برسالة واضحة 'غير مُفعّل حالياً' بدلاً من النجاح بصمت عند عدم التهيئة، كما أن الزرّين أنفسهما وحدتان أصليّتان (native modules) لا تعملان داخل Expo Go — تتطلبان نسخة مبنية عبر `eas build`/`expo prebuild` مع تفعيل إضافات (plugins) إعداد Google/Apple.",
      },
      acceptanceCriteria: {
        en: [
          'Both buttons render on the Login screen and on step 1 of Signup, below the existing submit button, matching the divider + two-button layout in the mockups shared for this update.',
          'The Apple button only renders on iOS (Android has no Apple Sign-In) — confirm Android shows the Google button alone with no layout gap or crash.',
          'Tapping Google opens the native Google account picker; tapping Apple opens the native Apple Sign-In sheet — cancelling either flow returns silently to the auth screen with no error alert (this is a deliberate no-op, not a bug).',
          "On successful sign-in via either provider, the user is logged in and routed to the identity home screen exactly like a normal email/phone login — there is no separate 'social signup success' screen.",
          "If GOOGLE_CLIENT_ID/APPLE_CLIENT_ID are not configured on the API, tapping the corresponding button surfaces a clear Arabic error ('تسجيل الدخول عبر Google/Apple غير مُفعّل حالياً') rather than a generic network-error message or a silent failure.",
          "A brand-new social sign-in (no prior account with that email) results in a fully usable account with an active Identity immediately — same regression class as mobile-signup-verification, verify it doesn't recur here on a different code path.",
        ],
        ar: [
          'يظهر كلا الزرّين في شاشة تسجيل الدخول وفي الخطوة الأولى من التسجيل، أسفل زر الإرسال الحالي، بما يطابق تخطيط الفاصل والزرّين في التصاميم المُشارَكة لهذا التحديث.',
          'زر Apple يظهر فقط على iOS (أندرويد لا يدعم تسجيل الدخول عبر Apple) — تأكد أن أندرويد يعرض زر Google وحده دون أي فجوة في التخطيط أو تعطّل.',
          'الضغط على زر Google يفتح منتقي حسابات Google الأصلي؛ والضغط على زر Apple يفتح شاشة تسجيل الدخول الأصلية من Apple — إلغاء أي من المسارين يعيد المستخدم بصمت إلى شاشة المصادقة دون رسالة خطأ (هذا سلوك مقصود، لا خلل).',
          "عند نجاح تسجيل الدخول عبر أي من المزوّدين، يتم تسجيل دخول المستخدم وتوجيهه إلى الشاشة الرئيسية لهويته تماماً كما في تسجيل الدخول العادي بالبريد/الهاتف — لا توجد شاشة نجاح منفصلة لـ 'التسجيل عبر مزوّد اجتماعي'.",
          "إذا لم تكن GOOGLE_CLIENT_ID/APPLE_CLIENT_ID مُهيَّأتين في الواجهة الخلفية، فإن الضغط على الزر المعني يُظهر رسالة خطأ عربية واضحة ('تسجيل الدخول عبر Google/Apple غير مُفعّل حالياً') بدلاً من رسالة خطأ شبكة عامة أو فشل صامت.",
          'تسجيل دخول اجتماعي جديد تماماً (لا يوجد حساب سابق بذلك البريد) ينتج عنه حساب قابل للاستخدام بالكامل مع Identity نشطة فوراً — نفس فئة العلة الموثّقة في mobile-signup-verification، تأكد من عدم تكرارها هنا على مسار كود مختلف.',
        ],
      },
      testScenarios: {
        en: [
          'Environment check first: confirm with the backend team whether GOOGLE_CLIENT_ID/APPLE_CLIENT_ID are set on the environment under test, and whether this build was produced via eas build/expo prebuild (not Expo Go) — record the answer, since it determines whether a tap failure is expected or a real bug.',
          "On a properly configured build, tap 'Continue with Google', complete the picker with a real Google account, and confirm you land on the identity home screen already logged in.",
          "Repeat with Apple on iOS, including once with 'Hide My Email' selected, and confirm the account still links correctly (the relay email address is acceptable as the stored email).",
          'Cancel the Google picker mid-flow and confirm the app returns to the auth screen with no error alert and isLoading resets (button is tappable again immediately).',
          'Sign in with a Google/Apple account whose email already has a password-based account on Buyootna, and confirm it links to the existing account (same identities, not a duplicate) rather than erroring or creating a second account.',
          "On Android, confirm only the Google button is visible and the layout doesn't leave an awkward empty space where the Apple button would be on iOS.",
        ],
        ar: [
          'تحقّق من البيئة أولاً: تأكد مع فريق الواجهة الخلفية ما إذا كانت GOOGLE_CLIENT_ID/APPLE_CLIENT_ID مُعدَّتين في بيئة الاختبار، وما إذا كانت هذه النسخة مبنية عبر eas build/expo prebuild (لا Expo Go) — سجّل الإجابة، لأنها تحدّد ما إذا كان فشل الضغط متوقَّعاً أم خللاً حقيقياً.',
          "على نسخة مُهيَّأة بشكل صحيح، اضغط 'المتابعة عبر Google'، أكمل المنتقي بحساب Google حقيقي، وتأكد من الوصول إلى الشاشة الرئيسية للهوية وأنت مسجَّل الدخول بالفعل.",
          "كرر نفس الخطوة مع Apple على iOS، بما في ذلك مرة مع تفعيل 'إخفاء بريدي الإلكتروني'، وتأكد أن الحساب لا يزال يُربَط بشكل صحيح (عنوان البريد الوسيط مقبول كبريد مُخزَّن).",
          'ألغِ منتقي Google في منتصف العملية وتأكد أن التطبيق يعود إلى شاشة المصادقة دون رسالة خطأ وأن isLoading يُعاد ضبطه (الزر قابل للضغط فوراً مجدداً).',
          'سجّل الدخول بحساب Google/Apple يملك بريده الإلكتروني حساباً قائماً بكلمة مرور على بيوتنا، وتأكد أنه يُربَط بالحساب الموجود (نفس الهويات، لا حساب مكرر) بدلاً من ظهور خطأ أو إنشاء حساب ثانٍ.',
          'على أندرويد، تأكد أن زر Google فقط هو الظاهر وأن التخطيط لا يترك فراغاً غريباً في مكان زر Apple الموجود على iOS.',
        ],
      },
      updatedIn: 'feat/docs-platform',
    },
    {
      id: 'mobile-otp-resend-countdown',
      title: {
        en: 'OTP verification: 45s resend countdown behaves correctly at the boundary',
        ar: 'التحقق برمز OTP: عداد إعادة الإرسال (45 ثانية) يعمل بشكل صحيح عند الحد الفاصل',
      },
      priority: 'P1',
      figmaFrameUrls: [
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=271-22306&m=dev',
          label: {
            en: 'Forgot-password OTP: countdown running (00:45)',
            ar: 'رمز تحقق استعادة كلمة المرور: العداد يعمل (00:45)',
          },
        },
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=324-16604&m=dev',
          label: {
            en: 'Forgot-password OTP: resend link visible',
            ar: 'رمز تحقق استعادة كلمة المرور: رابط إعادة الإرسال ظاهر',
          },
        },
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=1850-76860&m=dev',
          label: {
            en: 'Signup OTP: countdown running (00:45)',
            ar: 'رمز تحقق التسجيل: العداد يعمل (00:45)',
          },
        },
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=1850-77001&m=dev',
          label: {
            en: 'Signup OTP: resend link visible',
            ar: 'رمز تحقق التسجيل: رابط إعادة الإرسال ظاهر',
          },
        },
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=1857-118241&m=dev',
          label: {
            en: 'Signup OTP: disabled state (no digits entered)',
            ar: 'رمز تحقق التسجيل: الحالة المعطَّلة (دون إدخال أرقام)',
          },
        },
      ],
      endUserStory: {
        en: "As an individual user verifying my phone number, I want to see clearly how long I have to wait before I can request a new code, and get an easy way to resend it once that time is up, so that I'm never left wondering whether my code is still valid or the app is just stuck.",
        ar: 'بصفتي مستخدماً فردياً أتحقق من رقم هاتفي، أريد أن أرى بوضوح المدة المتبقية قبل أن أستطيع طلب رمز جديد، وطريقة سهلة لإعادة إرساله بعد انتهاء تلك المدة، حتى لا أبقى متسائلاً عمّا إذا كان رمزي لا يزال صالحاً أم أن التطبيق متعطّل فقط.',
      },
      story: {
        en: "Verify the OTP screen's 6-box input and 45-second resend countdown (ForgotPasswordStep2, and the equivalent IndividualSignupOtpStep) match the Figma frame exactly and handle the boundary correctly, so that a user is never stuck unable to resend and never able to spam resends before the timer expires.",
        ar: 'تحقق من أن مدخل الأرقام الستة في شاشة رمز التحقق وعداد إعادة الإرسال البالغ 45 ثانية (في ForgotPasswordStep2، ونظيره IndividualSignupOtpStep) يطابقان إطار Figma تماماً ويتعاملان مع الحد الفاصل بشكل صحيح، حتى لا يعلق المستخدم عاجزاً عن إعادة الإرسال أبداً، ولا يستطيع إغراق النظام بطلبات إعادة إرسال قبل انتهاء المؤقت.',
      },
      acceptanceCriteria: {
        en: [
          'The 6 OTP boxes fill left-to-right as digits are typed, with the active box highlighted and an error state (red border) shown only after a failed verify attempt.',
          "The countdown starts at 00:45 and counts down to 0, then swaps to an 'إعادة إرسال الرمز' (resend) link.",
          'Tapping resend before the timer hits 0 is not possible (no resend UI is shown yet), and tapping it after reset the timer back to 45.',
          "The verify button stays disabled until exactly 6 digits are entered, matching the 'grey when disabled' state shown in the design.",
        ],
        ar: [
          'مربعات رمز التحقق الستة تُملأ من اليسار إلى اليمين أثناء الكتابة، مع تمييز المربع النشط وإظهار حالة خطأ (حدّ أحمر) فقط بعد محاولة تحقق فاشلة.',
          "العداد يبدأ من 00:45 وينخفض حتى 0، ثم يتحول إلى رابط 'إعادة إرسال الرمز'.",
          'الضغط على إعادة الإرسال قبل وصول المؤقت لـ 0 غير ممكن (لا تظهر واجهة إعادة الإرسال بعد)، والضغط عليها بعد ذلك يعيد ضبط المؤقت إلى 45.',
          "زر التحقق يبقى معطَّلاً حتى إدخال 6 أرقام بالضبط، مطابقاً لحالة 'رمادي عند التعطيل' الظاهرة في التصميم.",
        ],
      },
      testScenarios: {
        en: [
          'Start the OTP step and confirm the timer reads exactly 00:45 initially, matching the Figma frame.',
          'Let the timer run to 0 and confirm the resend link appears immediately with no dead gap where neither the timer nor the link is visible.',
          "Enter an incorrect 6-digit code and confirm the boxes/border show an error state consistent with the design's error styling, with the actual error message visible.",
          'Enter 5 digits and confirm the verify button remains disabled (grey); enter the 6th and confirm it becomes enabled.',
        ],
        ar: [
          'ابدأ خطوة رمز التحقق وتأكد أن المؤقت يعرض 00:45 بالضبط في البداية، مطابقاً لإطار Figma.',
          'اترك المؤقت يصل إلى 0 وتأكد أن رابط إعادة الإرسال يظهر فوراً دون أي فجوة ميتة لا يظهر فيها المؤقت ولا الرابط.',
          'أدخل رمزاً خاطئاً من 6 أرقام وتأكد أن المربعات/الحد يُظهران حالة خطأ متسقة مع تنسيق الخطأ في التصميم، مع ظهور رسالة الخطأ الفعلية.',
          'أدخل 5 أرقام وتأكد أن زر التحقق يبقى معطَّلاً (رمادي)؛ أدخل الرقم السادس وتأكد أنه يصبح مفعَّلاً.',
        ],
      },
      updatedIn: 'feat/docs-platform',
    },
    {
      id: 'mobile-forgot-password-inline-error',
      title: {
        en: "Forgot-password 'account not found' error: design shows inline text, code shows a popup Alert (mismatch)",
        ar: "خطأ 'الحساب غير موجود' في استعادة كلمة المرور: التصميم يعرض نصاً داخل الشاشة، والكود يعرض تنبيهاً منبثقاً (تعارض)",
      },
      priority: 'P2',
      figmaFrameUrls: [
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=271-22014&m=dev',
          label: { en: 'Default state', ar: 'الحالة الافتراضية' },
        },
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=271-21893&m=dev',
          label: { en: 'Inline error state', ar: 'حالة الخطأ داخل الشاشة' },
        },
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=271-22217&m=dev',
          label: {
            en: 'Disabled (empty field) state',
            ar: 'حالة التعطيل (حقل فارغ)',
          },
        },
      ],
      endUserStory: {
        en: "As an individual user who forgot my password, I want to be told clearly and right there on the screen if the email or phone I entered doesn't match any account, so that I immediately understand what went wrong instead of guessing why nothing happened.",
        ar: 'بصفتي مستخدماً فردياً نسيت كلمة مروري، أريد أن يُخبرني التطبيق بوضوح ومباشرة داخل الشاشة إذا كان البريد الإلكتروني أو الهاتف الذي أدخلته لا يطابق أي حساب، حتى أفهم فوراً ما الخطأ بدلاً من تخمين سبب عدم حدوث شيء.',
      },
      story: {
        en: "Flag that the Figma design for step 1 of Forgot Password shows an inline error message under the field ('لم نتمكن من العثور على حساب مرتبط بهذه البيانات') for an unrecognized identifier, but ForgotPasswordStep1.tsx has no inline error rendering at all — the actual implementation only surfaces failures via a native showAlert('خطأ', ...) in app/(auth)/forgot-password.tsx popup — so this is a real design/implementation mismatch worth a product decision, not just a QA pass/fail.",
        ar: "أبلغ بأن تصميم Figma للخطوة 1 من استعادة كلمة المرور يعرض رسالة خطأ داخل الشاشة تحت الحقل ('لم نتمكن من العثور على حساب مرتبط بهذه البيانات') لمعرّف غير معروف، لكن ForgotPasswordStep1.tsx لا يعرض أي خطأ داخل الشاشة إطلاقاً — التنفيذ الفعلي يُظهر الفشل فقط عبر تنبيه أصلي showAlert('خطأ', ...) in app/(auth)/forgot-password.tsx منبثق — فهذا تعارض حقيقي بين التصميم والتنفيذ يستحق قراراً من فريق المنتج، لا مجرد نجاح/فشل في اختبار الجودة.",
      },
      acceptanceCriteria: {
        en: [
          'Submitting an unrecognized identifier on the real Forgot Password step 1 screen triggers a native Alert dialog, not the inline red-text error shown in Figma.',
          "The submit button's disabled/enabled (grey vs. navy) states do match the design exactly — that part of the frame is implemented correctly.",
          'Decide and document whether the inline-error version should be built to match Figma, or whether the Figma frame should be updated to reflect the Alert-based pattern actually shipped.',
        ],
        ar: [
          'إرسال معرّف غير معروف في شاشة استعادة كلمة المرور الحقيقية (الخطوة 1) يُطلق مربع تنبيه أصلي، لا رسالة الخطأ النصية الحمراء داخل الشاشة الظاهرة في Figma.',
          'حالتا زر الإرسال (معطَّل رمادي مقابل مفعَّل كحلي) تطابقان التصميم تماماً — هذا الجزء من الإطار منفَّذ بشكل صحيح.',
          'اتخذ ووثّق قراراً بشأن ما إذا كان يجب بناء نسخة الخطأ داخل الشاشة لتطابق Figma، أو تحديث إطار Figma ليعكس نمط التنبيه المنبثق المنشور فعلياً.',
        ],
      },
      testScenarios: {
        en: [
          'Submit step 1 with an email/phone that has no matching account and confirm exactly what UI appears — screenshot it next to the Figma frame to make the mismatch concrete for the ticket.',
          "Confirm the disabled (grey, 'إرسال رمز التحقق' unclickable) state when the field is empty, and the enabled (navy) state once text is entered — this part should match the design.",
          'Repeat with a clearly malformed identifier (e.g. random string) to confirm the same Alert-based error path fires, not a different one.',
        ],
        ar: [
          'أرسل الخطوة 1 ببريد إلكتروني/هاتف لا يطابق أي حساب وتأكد بالضبط من الواجهة التي تظهر — التقط لقطة شاشة لها بجانب إطار Figma لتوثيق التعارض بشكل ملموس للتذكرة.',
          "تأكد من الحالة المعطَّلة (رمادية، 'إرسال رمز التحقق' غير قابل للضغط) عندما يكون الحقل فارغاً، ومن الحالة المفعَّلة (كحلية) بعد إدخال نص — هذا الجزء يجب أن يطابق التصميم.",
          'كرر الاختبار بمعرّف مشوَّه بوضوح (مثل نص عشوائي) للتأكد من إطلاق نفس مسار الخطأ المبني على Alert، لا مساراً مختلفاً.',
        ],
      },
      updatedIn: 'feat/docs-platform',
    },
    {
      id: 'mobile-reset-password-skip-button',
      title: {
        en: "Create-new-password step: design has a 'تخطي' skip option, code does not (mismatch)",
        ar: "خطوة إنشاء كلمة مرور جديدة: التصميم يحتوي خيار 'تخطي'، والكود لا يحتويه (تعارض)",
      },
      priority: 'P2',
      figmaFrameUrls: [
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=271-22453&m=dev',
          label: {
            en: 'Create new password screen',
            ar: 'شاشة إنشاء كلمة مرور جديدة',
          },
        },
      ],
      endUserStory: {
        en: "As an individual user resetting my password, I want the option to back out of the process without being forced to pick a new password right then, so that I'm not stuck finishing a flow I started by mistake or no longer want to complete.",
        ar: 'بصفتي مستخدماً فردياً أُعيد ضبط كلمة مروري، أريد خيار التراجع عن العملية دون إجباري على اختيار كلمة مرور جديدة في تلك اللحظة، حتى لا أُضطر لإكمال تدفق بدأته بالخطأ أو لم أعد أرغب بإكماله.',
      },
      story: {
        en: "Flag that the Figma frame for the final 'إنشاء كلمة مرور جديدة' (create new password) step shows a 'تخطي' (skip) link in the top-right corner, but ForgotPasswordStep3.tsx has no skip affordance at all — the user must set a new password to proceed, there's no way to abandon the reset and keep the old password from this screen — so this is a design/implementation mismatch that should be resolved deliberately rather than left ambiguous.",
        ar: "أبلغ بأن إطار Figma للخطوة الأخيرة 'إنشاء كلمة مرور جديدة' يعرض رابط 'تخطي' في الزاوية العلوية اليمنى، لكن ForgotPasswordStep3.tsx لا يحتوي أي وسيلة تخطٍّ إطلاقاً — يجب على المستخدم تعيين كلمة مرور جديدة للمتابعة، ولا توجد طريقة للتراجع عن إعادة الضبط والاحتفاظ بكلمة المرور القديمة من هذه الشاشة — فهذا تعارض بين التصميم والتنفيذ يجب حسمه بوعي، لا تركه غامضاً.",
      },
      acceptanceCriteria: {
        en: [
          "Confirm the real screen has no 'تخطي' button, contrary to the Figma frame.",
          "Password (8-char min) and confirmPassword (must match) validation blocks the 'تحديث كلمة المرور' button until both are valid — the disabled/enabled grey-vs-navy states should match the design.",
          "Decide whether 'skip' should mean 'cancel the whole reset flow and return to login unchanged' — if so, that needs an actual back/close affordance, since currently the ForgotPasswordHeader's back button is the only way out and it steps back to the OTP screen, not out of the flow entirely.",
        ],
        ar: [
          "تأكد أن الشاشة الحقيقية لا تحتوي زر 'تخطي'، على عكس إطار Figma.",
          "التحقق من كلمة المرور (8 أحرف كحد أدنى) وconfirmPassword (يجب أن يطابقها) يمنع زر 'تحديث كلمة المرور' حتى يكون كلاهما صحيحاً — حالتا التعطيل/التفعيل (رمادي مقابل كحلي) يجب أن تطابقا التصميم.",
          "احسم ما إذا كان 'تخطي' يعني 'إلغاء تدفق إعادة الضبط بالكامل والعودة لتسجيل الدخول دون تغيير' — إن كان كذلك، فهذا يحتاج وسيلة رجوع/إغلاق فعلية، لأن زر الرجوع في ForgotPasswordHeader هو الطريق الوحيد للخروج حالياً وهو يعيد فقط لشاشة رمز التحقق، لا خارج التدفق بالكامل.",
        ],
      },
      testScenarios: {
        en: [
          "Reach the create-new-password step and confirm there is genuinely no skip control anywhere on screen — check the header row specifically, since that's where Figma places it.",
          'Enter a 7-character password and confirm the update button stays disabled; enter 8 and confirm it enables (once confirmPassword also matches).',
          "Use the screen's back button from this step and confirm exactly where it lands (expected: back to the OTP step, per handleBack's step-- logic) — compare that against what 'تخطي' in the design likely intended.",
        ],
        ar: [
          'صل إلى خطوة إنشاء كلمة المرور الجديدة وتأكد أنه لا يوجد فعلياً أي عنصر تحكم للتخطي في أي مكان بالشاشة — تحقق تحديداً من صف الرأس، لأن هذا مكانه في Figma.',
          'أدخل كلمة مرور من 7 أحرف وتأكد أن زر التحديث يبقى معطَّلاً؛ أدخل 8 أحرف وتأكد أنه يُفعَّل (بمجرد تطابق confirmPassword أيضاً).',
          "استخدم زر الرجوع في الشاشة من هذه الخطوة وتأكد بالضبط أين ينتهي (المتوقع: العودة لخطوة رمز التحقق، حسب منطق step-- في handleBack) — قارن ذلك بما كان يُقصد على الأرجح بـ 'تخطي' في التصميم.",
        ],
      },
      updatedIn: 'feat/docs-platform',
    },
    {
      id: 'mobile-auth-success-copy',
      title: {
        en: 'Success screens: account-created button copy differs between design and code (minor)',
        ar: 'شاشات النجاح: نص زر إنشاء الحساب يختلف بين التصميم والكود (طفيف)',
      },
      priority: 'P2',
      figmaFrameUrls: [
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=301-29535&m=dev',
          label: {
            en: 'Password-reset success (in context)',
            ar: 'نجاح إعادة ضبط كلمة المرور (ضمن السياق)',
          },
        },
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=312-12837&m=dev',
          label: {
            en: 'Password-reset success (isolated component)',
            ar: 'نجاح إعادة ضبط كلمة المرور (مكوّن منفصل)',
          },
        },
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=468-21712&m=dev',
          label: {
            en: "Account-created success — 'ابدأ الاستكشاف' per design",
            ar: "نجاح إنشاء الحساب — 'ابدأ الاستكشاف' حسب التصميم",
          },
        },
      ],
      endUserStory: {
        en: 'As an individual user who just created my account, I want a clear, encouraging confirmation that tells me what to do next, so that I feel confident the signup worked and know exactly where to go from there.',
        ar: 'بصفتي مستخدماً فردياً أنشأت حسابي للتو، أريد تأكيداً واضحاً ومشجّعاً يخبرني بالخطوة التالية، حتى أشعر بالثقة أن التسجيل نجح وأعرف بالضبط إلى أين أذهب من هنا.',
      },
      story: {
        en: "Flag a small copy drift: the Figma frame for 'تم إنشاء حسابك بنجاح' (account created) shows a button labeled 'ابدأ الاستكشاف' (start exploring), while the actual SuccessBottomSheet rendered in individual-auth.tsx uses buttonText='ابدأ الآن' (start now) — a minor but real inconsistency worth a one-line fix. Confirm the password-reset success screen ('تم تحديث كلمة المرور بنجاح' / 'تسجيل الدخول') matches its Figma frame exactly.",
        ar: "أبلغ عن انحراف بسيط في الصياغة: إطار Figma الخاص بـ 'تم إنشاء حسابك بنجاح' يعرض زراً بنص 'ابدأ الاستكشاف'، بينما SuccessBottomSheet الفعلي المعروض في individual-auth.tsx يستخدم buttonText='ابدأ الآن' — تعارض طفيف لكنه حقيقي يستحق إصلاحاً بسطر واحد. تأكد أن شاشة نجاح إعادة ضبط كلمة المرور ('تم تحديث كلمة المرور بنجاح' / 'تسجيل الدخول') تطابق إطار Figma الخاص بها تماماً.",
      },
      acceptanceCriteria: {
        en: [
          "Password-reset success sheet: title, description, and button text ('تسجيل الدخول') match the Figma frame exactly — verified, no action needed.",
          "Account-created success sheet: button currently reads 'ابدأ الآن' where the design specifies 'ابدأ الاستكشاف' — needs either a copy fix in code or a design-doc update, whichever is actually correct per product.",
          "Both success sheets correctly navigate on button press: password-reset → individual-auth (login), account-created → the identity's home route.",
        ],
        ar: [
          "شاشة نجاح إعادة ضبط كلمة المرور: العنوان والوصف ونص الزر ('تسجيل الدخول') يطابقون إطار Figma تماماً — تم التحقق، لا حاجة لأي إجراء.",
          "شاشة نجاح إنشاء الحساب: الزر يعرض حالياً 'ابدأ الآن' بينما يحدّد التصميم 'ابدأ الاستكشاف' — يحتاج إما إصلاح صياغة في الكود أو تحديث مستند التصميم، أيهما الصحيح فعلياً حسب فريق المنتج.",
          'كلتا شاشتَي النجاح تنتقلان بشكل صحيح عند الضغط على الزر: إعادة ضبط كلمة المرور ← individual-auth (تسجيل الدخول)، إنشاء الحساب ← الصفحة الرئيسية للهوية.',
        ],
      },
      testScenarios: {
        en: [
          'Trigger both success sheets (complete a password reset, and complete a no-phone signup) and read the exact button text on each against the two Figma frames side by side.',
          "Tap through both buttons and confirm the navigation destinations match what's described above.",
          'File the copy fix as a trivial ticket rather than a QA blocker — this is cosmetic, not functional.',
        ],
        ar: [
          'فعّل كلتا شاشتَي النجاح (أكمل إعادة ضبط كلمة مرور، وأكمل تسجيلاً دون هاتف) واقرأ نص الزر بالضبط في كل منهما مقابل إطارَي Figma جنباً إلى جنب.',
          'اضغط الزرين وتأكد أن وجهات التنقل تطابق ما وُصف أعلاه.',
          'قدّم إصلاح الصياغة كتذكرة بسيطة لا كعائق يمنع اجتياز اختبار الجودة — هذا خلل تجميلي، لا وظيفي.',
        ],
      },
      updatedIn: 'feat/docs-platform',
    },
    {
      id: 'mobile-identity-switcher-sheet',
      title: {
        en: 'Profile/identity switcher bottom sheet matches design functionally, with a minor label difference',
        ar: 'شاشة تبديل الملف الشخصي/الهوية السفلية تطابق التصميم وظيفياً، مع اختلاف طفيف في التسمية',
      },
      priority: 'P2',
      figmaFrameUrls: [
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=466-13601&m=dev',
          label: {
            en: 'Profile/identity switcher sheet',
            ar: 'شاشة تبديل الملف الشخصي/الهوية',
          },
        },
      ],
      endUserStory: {
        en: "As an individual user who also manages a company or office account, I want to see all of my identities in one place and switch between them with a tap, so that I don't have to log out and back in every time I need to act under a different role.",
        ar: 'بصفتي مستخدماً فردياً أدير أيضاً حساب شركة أو مكتب عقاري، أريد رؤية كل هوياتي في مكان واحد والتبديل بينها بضغطة واحدة، حتى لا أضطر لتسجيل الخروج والدخول مجدداً في كل مرة أحتاج فيها التصرف بدور مختلف.',
      },
      story: {
        en: "Verify ProfileBottomSheet (opened via 'المتابعة بحساب محفوظ' on login, or the profile icon elsewhere) correctly lists all of a user's identities with type badges and lets them switch or add a new one, matching the Figma 'اختر الملف الشخصي' frame functionally, while noting the add-account button reads 'إضافة هوية جديدة' (add new identity) in code versus 'اضافة حساب جديد' (add new account) in the design — a wording nit, not a functional gap.",
        ar: "تحقق من أن ProfileBottomSheet (تُفتح عبر 'المتابعة بحساب محفوظ' عند تسجيل الدخول، أو أيقونة الملف الشخصي في مواضع أخرى) تسرد بشكل صحيح كل هويات المستخدم مع شارات النوع وتتيح التبديل بينها أو إضافة هوية جديدة، مطابقة وظيفياً لإطار Figma 'اختر الملف الشخصي'، مع الإشارة إلى أن زر إضافة الحساب يعرض 'إضافة هوية جديدة' في الكود مقابل 'اضافة حساب جديد' في التصميم — ملاحظة صياغة، لا نقص وظيفي.",
      },
      acceptanceCriteria: {
        en: [
          "Every identity the user owns (individual/company/office) appears in the list with the correct type badge and icon, and the currently-active one is visually marked ('الهوية النشطة').",
          "Tapping a non-active identity shows a loading spinner on that row, then switches and routes to that identity's home screen.",
          'Tapping the already-active identity simply closes the sheet with no network call.',
          "The add-identity button opens the signup flow (onAddAccount → handleModeChange('signup')) rather than a dead end.",
        ],
        ar: [
          "كل هوية يملكها المستخدم (فرد/شركة/مكتب عقاري) تظهر في القائمة بشارة وأيقونة النوع الصحيحتين، وتُميَّز الهوية النشطة حالياً بصرياً ('الهوية النشطة').",
          'الضغط على هوية غير نشطة يُظهر مؤشر تحميل على ذلك الصف، ثم يبدّل وينتقل إلى الشاشة الرئيسية لتلك الهوية.',
          'الضغط على الهوية النشطة أصلاً يُغلق الشاشة فقط دون أي طلب شبكة.',
          "زر إضافة هوية يفتح تدفق التسجيل (onAddAccount → handleModeChange('signup')) لا طريقاً مسدوداً.",
        ],
      },
      testScenarios: {
        en: [
          "As a user with 2+ identities, open the sheet and confirm all are listed with correct labels ('فرد' vs. company/office labels) and the right one is marked active.",
          'Switch identities and confirm the sheet closes and the app navigates to the correct home route for the new identity type — for a company/office identity, confirm it lands cleanly on ComingSoonGate (see mobile-company-office-gate in Mobile — Shared) rather than something broken.',
          "Tap the currently-active identity's row and confirm it just closes the sheet without a spinner or network call.",
          "Tap 'إضافة هوية جديدة' and confirm it opens the signup form step (individual signup only — company/office signup is gated, see Mobile — Shared).",
        ],
        ar: [
          "بصفتك مستخدماً بهويتين أو أكثر، افتح الشاشة وتأكد أن الجميع مُدرَجون بالتسميات الصحيحة ('فرد' مقابل تسميات الشركة/المكتب العقاري) وأن الهوية الصحيحة مُميَّزة كنشطة.",
          'بدّل الهويات وتأكد أن الشاشة تُغلق وأن التطبيق ينتقل إلى الصفحة الرئيسية الصحيحة لنوع الهوية الجديدة — بالنسبة لهوية شركة/مكتب عقاري، تأكد من الوصول بسلاسة إلى ComingSoonGate (راجع mobile-company-office-gate في الجوال — مشترك) لا شيء معطوب.',
          'اضغط على صف الهوية النشطة حالياً وتأكد أنه يُغلق الشاشة فقط دون مؤشر تحميل أو طلب شبكة.',
          "اضغط 'إضافة هوية جديدة' وتأكد أنها تفتح خطوة نموذج التسجيل (تسجيل فردي فقط — تسجيل الشركة/المكتب العقاري مقفل، راجع الجوال — مشترك).",
        ],
      },
      updatedIn: 'feat/docs-platform',
    },
    {
      id: 'mobile-account-suspension',
      title: {
        en: 'Deactivate the account for a while or until you come back, reactivated by signing in or when the period ends',
        ar: 'تعطيل الحساب لمدة أو حتى العودة، ويُعاد تفعيله بتسجيل الدخول أو بانتهاء المدة',
      },
      priority: 'P0',
      endUserStory: {
        en: "As a user taking a break, I want to hide my account and ads temporarily — until I come back or for a set period — and return just by signing in, so that I don't lose my data.",
        ar: 'بصفتي مستخدماً يأخذ استراحة، أريد إخفاء حسابي وإعلاناتي مؤقتاً — حتى أعود أو لمدة محددة — والعودة بمجرد تسجيل الدخول، حتى لا أفقد بياناتي.',
      },
      story: {
        en: "Verify Settings → deactivate: after the reasons, 'مدة التعطيل' offers حتى أعود (default) / 7 أيام / 14 يوم / 30 يوم. POST /users/account/suspend/request-otp sends a code by SMS (or email for accounts without a phone); POST /users/account/suspend with the code, reasons and optional durationDays deactivates the account (status deactivated_by_user), stores suspendedUntil for a period, ends every session so all devices are signed out, and hides the user's ads, profile and chats from others. Signing in reactivates an open-ended deactivation. For a period still running, any sign-in (password, Google, Apple) answers 409 ACCOUNT_SCHEDULED_DEACTIVATION and the app asks 'حسابك معطل حالياً وسيُعاد تفعيله تلقائياً خلال {n} أيام. هل تريد إلغاء التعطيل وتسجيل الدخول الآن؟' — نعم reactivates via POST /auth/reactivate and signs in; لا stays on the login screen with the account still deactivated. An hourly job reactivates accounts whose period has ended.",
        ar: "تحقق من الإعدادات ← تعطيل الحساب: بعد الأسباب يعرض 'مدة التعطيل' الخيارات حتى أعود (افتراضي) / 7 أيام / 14 يوم / 30 يوم. POST /users/account/suspend/request-otp يرسل رمزاً عبر SMS (أو البريد للحسابات دون هاتف)؛ و POST /users/account/suspend مع الرمز والأسباب و durationDays الاختياري يعطّل الحساب (الحالة deactivated_by_user)، ويحفظ suspendedUntil عند اختيار مدة، وينهي كل الجلسات فيُسجَّل الخروج من كل الأجهزة، ويخفي إعلانات المستخدم وملفه ومحادثاته عن الآخرين. تسجيل الدخول يعيد تفعيل التعطيل المفتوح. أما إذا كانت المدة لم تنتهِ فأي تسجيل دخول (كلمة المرور، Google، Apple) يُرجع 409 ACCOUNT_SCHEDULED_DEACTIVATION ويسأل التطبيق 'حسابك معطل حالياً وسيُعاد تفعيله تلقائياً خلال {n} أيام. هل تريد إلغاء التعطيل وتسجيل الدخول الآن؟' — نعم يعيد التفعيل عبر POST /auth/reactivate ويسجّل الدخول؛ لا يبقى في شاشة الدخول والحساب ما زال معطلاً. مهمة كل ساعة تعيد تفعيل الحسابات التي انتهت مدتها.",
      },
      acceptanceCriteria: {
        en: [
          "A wrong or expired code is refused with 'رمز التحقق غير صحيح أو منتهي الصلاحية' and nothing changes.",
          "After deactivating, every device is signed out and the user's ads disappear from home, search, favorites and the map for others; opening a chat with them is refused.",
          "With 'حتى أعود', signing in again restores the account ('مرحباً بعودتك') and the ads reappear.",
          'With 7/14/30 days, the success message names the period, and signing in before it ends shows the question with the days left.',
          "'نعم' signs in and restores the ads; 'لا' leaves the user on the login screen and the account stays deactivated.",
          'Once the period passes, the account is active again within the hour with no action from the user.',
          "An account an admin suspended can't reactivate itself — see admin-account-suspension.",
        ],
        ar: [
          "الرمز الخاطئ أو المنتهي يُرفض برسالة 'رمز التحقق غير صحيح أو منتهي الصلاحية' ولا يتغير شيء.",
          'بعد التعطيل يُسجَّل الخروج من كل الأجهزة وتختفي إعلانات المستخدم من الرئيسية والبحث والمفضلة والخريطة للآخرين، ويُرفض فتح محادثة معه.',
          "مع 'حتى أعود'، تسجيل الدخول مجدداً يعيد الحساب ('مرحباً بعودتك') وتعود الإعلانات للظهور.",
          'مع 7/14/30 يوماً، تذكر رسالة النجاح المدة، وتسجيل الدخول قبل انتهائها يعرض السؤال مع الأيام المتبقية.',
          "'نعم' يسجّل الدخول ويعيد الإعلانات؛ 'لا' يُبقي المستخدم في شاشة الدخول ويبقى الحساب معطلاً.",
          'بعد انتهاء المدة يعود الحساب نشطاً خلال ساعة دون أي إجراء من المستخدم.',
          'الحساب الذي أوقفته الإدارة لا يمكنه إعادة التفعيل بنفسه — راجع admin-account-suspension.',
        ],
      },
      testScenarios: {
        en: [
          "Deactivate 'حتى أعود' with the SMS code; from a second account search for one of the ads — not found. Sign back in — visible again.",
          'Deactivate for 7 days, sign in: the question says 7 أيام. Tap لا — still on login, ads still hidden. Sign in again, tap نعم — home screen, ads visible.',
          'Deactivate for 7 days on two devices signed in — both are signed out.',
          '(Dev DB) set suspendedUntil to the past for a test account and wait for the hourly job (or run it) — the account is active and its ads are back.',
          'Request a code, wait until it expires, then submit it — refused.',
        ],
        ar: [
          "عطّل 'حتى أعود' برمز SMS؛ ومن حساب آخر ابحث عن أحد الإعلانات — غير موجود. سجّل الدخول مجدداً — يظهر من جديد.",
          'عطّل لمدة 7 أيام ثم سجّل الدخول: يذكر السؤال 7 أيام. اضغط لا — تبقى في شاشة الدخول والإعلانات مخفية. سجّل الدخول مجدداً واضغط نعم — الشاشة الرئيسية والإعلانات ظاهرة.',
          'عطّل لمدة 7 أيام وأنت مسجّل على جهازين — يُسجَّل الخروج من الاثنين.',
          '(قاعدة بيانات التطوير) اجعل suspendedUntil في الماضي لحساب اختبار وانتظر مهمة الساعة (أو شغّلها) — يعود الحساب نشطاً وتعود إعلاناته.',
          'اطلب رمزاً وانتظر انتهاءه ثم أرسله — يُرفض.',
        ],
      },
      updatedIn: 'feat/account-state',
    },
    {
      id: 'mobile-my-ads-lifecycle',
      title: {
        en: 'My Activity: drafts, archive, republish, hide, delete and delete-all',
        ar: 'نشاطي: المسودات والأرشفة وإعادة النشر والإخفاء والحذف وحذف الكل',
      },
      priority: 'P0',
      endUserStory: {
        en: 'As an advertiser, I want to manage my ads from one place, so that I can pause, bring back or remove them without contacting support.',
        ar: 'بصفتي معلناً، أريد إدارة إعلاناتي من مكان واحد، حتى أتمكن من إيقافها أو إعادتها أو حذفها دون التواصل مع الدعم.',
      },
      story: {
        en: "Verify My Activity (GET /properties/me/activity): publish a draft (PATCH /properties/:id isDraft:false, spends a credit or the free ad; draft images show); archive an ad (POST /properties/:id/archive → the 'مؤرشفة' tab); republish an archived ad (POST /properties/:id/renew with the chosen credit — fresh publish date and duration); hide/show all (PATCH isHidden on each); delete one with a reason (DELETE /properties/:id) or delete all. Edit opens the edit form, not 'add new'.",
        ar: "تحقق من نشاطي (GET /properties/me/activity): نشر مسودة (PATCH /properties/:id مع isDraft:false، يستهلك رصيداً أو الإعلان المجاني؛ وتظهر صور المسودة)؛ أرشفة إعلان (POST /properties/:id/archive ← تبويب 'مؤرشفة')؛ إعادة نشر إعلان مؤرشف (POST /properties/:id/renew بالرصيد المختار — تاريخ نشر ومدة جديدان)؛ إخفاء/إظهار الكل (PATCH isHidden لكل إعلان)؛ حذف إعلان مع السبب (DELETE /properties/:id) أو حذف الكل. زر التعديل يفتح نموذج التعديل وليس 'إضافة جديد'.",
      },
      acceptanceCriteria: {
        en: [
          'Republishing spends exactly one credit; a second tap while the first is in flight is refused without spending (409).',
          "A republished ad moves to the top of 'الأحدث' (its publish date is now).",
          "A company/office persona still under review can save drafts but can't publish or republish ('حسابك قيد المراجعة…').",
          "Hidden ads are invisible to others but still listed in My Activity; 'show all' brings them back.",
          "Deleted ads disappear everywhere, including other users' favorites.",
        ],
        ar: [
          'إعادة النشر تستهلك رصيداً واحداً بالضبط؛ والضغط الثاني أثناء تنفيذ الأول يُرفض دون استهلاك (409).',
          "الإعلان المعاد نشره ينتقل لأعلى 'الأحدث' (تاريخ نشره الآن).",
          "هوية الشركة/المكتب قيد المراجعة يمكنها حفظ المسودات ولا يمكنها النشر أو إعادة النشر ('حسابك قيد المراجعة…').",
          "الإعلانات المخفية لا يراها الآخرون لكنها تظهر في نشاطي؛ و'إظهار الكل' يعيدها.",
          'الإعلانات المحذوفة تختفي في كل مكان بما في ذلك مفضلة المستخدمين الآخرين.',
        ],
      },
      testScenarios: {
        en: [
          'Create a draft with 3 images, reopen it — images visible; publish — status ACTIVE, credit −1.',
          'Archive an ad, republish with a Silver credit — featured days and duration follow Silver.',
          "Double-tap 'إعادة النشر' — one credit spent, one success, one refusal.",
          'Hide all, check from another account — none visible; show all — visible again.',
          'Delete all ads — My Activity is empty, and a favorite of one of them is gone for the other account.',
        ],
        ar: [
          'أنشئ مسودة بثلاث صور ثم أعد فتحها — الصور ظاهرة؛ انشرها — الحالة ACTIVE والرصيد −1.',
          'أرشف إعلاناً ثم أعد نشره برصيد فضي — أيام التمييز والمدة تتبع الفضية.',
          "اضغط 'إعادة النشر' مرتين — يُستهلك رصيد واحد، نجاح واحد ورفض واحد.",
          'أخفِ الكل وتحقق من حساب آخر — لا شيء ظاهر؛ أظهر الكل — تظهر مجدداً.',
          'احذف كل الإعلانات — نشاطي فارغ، والمفضلة لأحدها اختفت عند الحساب الآخر.',
        ],
      },
      updatedIn: 'feat/docs-platform',
    },
    {
      id: 'mobile-home-sort',
      title: {
        en: 'Home sort: default, featured, newest, most viewed, oldest and price (high→low, low→high)',
        ar: 'ترتيب الرئيسية: الافتراضي والمميزة والأحدث والأكثر مشاهدة والأقدم والسعر (من الأعلى والأقل)',
      },
      priority: 'P1',
      story: {
        en: "Verify 'الترتيب' on the listings screen and Home's gold filter button both open 'الترتيب حسب' with, in order: الكل، المميزة، الأحدث أولاً، الأكثر مشاهدة، الأقدم أولاً، السعر (من الأعلى للأقل)، السعر (من الأقل للأعلى), and reload GET /properties with sort=DEFAULT|FEATURED|NEWEST|MOST_VIEWED|OLDEST|PRICE_DESC|PRICE_ASC. FEATURED: featured ads first, then newest. MOST_VIEWED: most views first, then newest. تصفية البحث now opens only from the Search screens, not from Home. Default puts priority and featured ads first, then newest; Newest/Oldest order strictly by publish date; the price orders sort strictly by price, with ads that have no price at the end; pages never repeat or skip ads.",
        ar: "تحقق من أن 'الترتيب' في شاشة الإعلانات وزر الفلتر الذهبي في الرئيسية يفتحان 'الترتيب حسب' بالترتيب: الكل، المميزة، الأحدث أولاً، الأكثر مشاهدة، الأقدم أولاً، السعر (من الأعلى للأقل)، السعر (من الأقل للأعلى)، ويعيدان تحميل GET /properties مع sort=DEFAULT|FEATURED|NEWEST|MOST_VIEWED|OLDEST|PRICE_DESC|PRICE_ASC. FEATURED: الإعلانات المميزة أولاً ثم الأحدث. MOST_VIEWED: الأكثر مشاهدة أولاً ثم الأحدث. وتصفية البحث تُفتح الآن من شاشات البحث فقط لا من الرئيسية. الافتراضي يضع إعلانات الأولوية والمميزة أولاً ثم الأحدث؛ الأحدث/الأقدم يرتبان حسب تاريخ النشر فقط؛ وترتيبا السعر حسب السعر فقط مع الإعلانات بلا سعر في النهاية؛ ولا تتكرر الصفحات أو تتخطى إعلانات.",
      },
      acceptanceCriteria: {
        en: [
          'The chosen option stays selected when the sheet is reopened.',
          'المميزة starts with featured ads; الأكثر مشاهدة starts with the ad with the most views.',
          'Newest shows a just-republished ad first; Oldest shows it last.',
          'Price high→low starts with the most expensive ad; low→high with the cheapest.',
          'Scrolling through several pages shows each ad exactly once.',
        ],
        ar: [
          'يبقى الخيار المختار محدداً عند إعادة فتح النافذة.',
          'المميزة تبدأ بالإعلانات المميزة؛ والأكثر مشاهدة تبدأ بالإعلان الأعلى مشاهدات.',
          'الأحدث يعرض الإعلان المعاد نشره للتو أولاً؛ والأقدم يعرضه أخيراً.',
          'السعر من الأعلى يبدأ بأغلى إعلان؛ ومن الأقل يبدأ بأرخص إعلان.',
          'التمرير عبر عدة صفحات يعرض كل إعلان مرة واحدة فقط.',
        ],
      },
      testScenarios: {
        en: [
          'Tap Home\'s gold filter button, switch between the seven sorts and compare the first 5 ads.',
          "Republish an ad, then choose الأحدث أولاً — it's first.",
          'Choose each price order on the sale and rent tabs and check the prices go down / up.',
        ],
        ar: [
          'اضغط زر الفلتر الذهبي في الرئيسية، وبدّل بين الترتيبات السبعة وقارن أول 5 إعلانات.',
          'أعد نشر إعلان ثم اختر الأحدث أولاً — يظهر أولاً.',
          'اختر كل ترتيب سعر في تبويبي البيع والإيجار وتأكد أن الأسعار تنزل / تصعد.',
        ],
      },
      updatedIn: 'feat/home-sort-sheet',
    },
    {
      id: 'mobile-settings',
      title: {
        en: 'Settings lists every section and each row opens its screen',
        ar: 'الإعدادات تعرض كل الأقسام وكل صف يفتح شاشته',
      },
      priority: 'P1',
      story: {
        en: 'Verify More → اعدادات الحساب shows, in order: الاشعارات (notification preferences), الحساب والامان (change password, registered devices), الخصوصية (show phone, show WhatsApp, hide activity, hide office ads — saved through PATCH /settings and rolled back with a message if saving fails), الدعم والمساعدة (about, FAQ, contact), السياسات (privacy, terms), then delete account and temporary deactivation. Regression: a refactor had dropped the notifications, account & security, support rows and the show-phone switch.',
        ar: 'تحقق من أن المزيد ← اعدادات الحساب تعرض بالترتيب: الاشعارات (تفضيلات الإشعارات)، الحساب والامان (تغيير كلمة المرور، الأجهزة المسجلة)، الخصوصية (اظهار رقم الهاتف، اظهار رقم الواتساب، اخفاء النشاط، اخفاء اعلانات المكاتب — تُحفظ عبر PATCH /settings وتُعاد مع رسالة إذا فشل الحفظ)، الدعم والمساعدة (عن بيوتنا، الأسئلة الشائعة، تواصل معنا)، السياسات (الخصوصية، الشروط)، ثم حذف الحساب والتعطيل المؤقت. فحص تراجع: إعادة هيكلة سابقة أسقطت صفوف الإشعارات والحساب والأمان والدعم ومفتاح اظهار رقم الهاتف.',
      },
      acceptanceCriteria: {
        en: [
          'Each row opens its screen: notifications, change password, devices, about, FAQ, contact, privacy, terms.',
          'Each privacy switch keeps its value after leaving and reopening the screen.',
          "Turning off 'اظهار رقم الهاتف' removes «اتصال» from every ad the user posted as an individual (ad page, sheet and feed cards), for everyone, whatever the ad was published with; 'اظهار رقم الواتساب' does the same for «واتساب».",
          'With both switches off, no number of the user is sent with their ads at all: not in the ad, not in the host card, and not in the ad page\'s hidden data (before this fix the ad page\'s raw data carried the account\'s phone even with the switch off).',
          'The ad page never sends the account\'s own phone or a profile\'s contact number in its raw data, whatever the switches say; the host card\'s phone is the only number it gives.',
          'Company and office ads keep their own contact number: these switches are in the individual app\'s settings.',
        ],
        ar: [
          'كل صف يفتح شاشته: الإشعارات، تغيير كلمة المرور، الأجهزة، عن بيوتنا، الأسئلة الشائعة، تواصل معنا، الخصوصية، الشروط.',
          'كل مفتاح خصوصية يحتفظ بقيمته بعد مغادرة الشاشة وإعادة فتحها.',
          "إيقاف 'اظهار رقم الهاتف' يزيل زر «اتصال» من كل إعلان نشره المستخدم كفرد (صفحة الإعلان ونافذته وبطاقات الصفحة الرئيسية) عند الجميع، أياً كان اختيار الإعلان عند نشره؛ و'اظهار رقم الواتساب' يفعل الشيء نفسه مع «واتساب».",
          'عند إيقاف المفتاحين لا يُرسل أي رقم للمستخدم مع إعلاناته: لا في الإعلان ولا في بطاقة المعلن ولا في البيانات المخفية لصفحة الإعلان (قبل هذا الإصلاح كانت بيانات صفحة الإعلان تحمل رقم الحساب حتى مع إيقاف المفتاح).',
          'صفحة الإعلان لا ترسل أبداً رقم الحساب نفسه ولا رقم التواصل الخاص بالملف ضمن بياناتها الخام، أياً كانت المفاتيح؛ ورقم بطاقة المعلن هو الرقم الوحيد الذي تعطيه.',
          'إعلانات الشركات والمكاتب تحتفظ برقم تواصلها الخاص: هذه المفاتيح في إعدادات التطبيق الفردي.',
        ],
      },
      testScenarios: {
        en: [
          'Open settings and tap every row, returning each time.',
          'Toggle show phone off, check one of your ads from another account.',
          'Turn off only اظهار رقم الهاتف, open one of your ads from another account: «اتصال» is gone, «واتساب» and «مراسلة» stay.',
          'Turn off both switches, open one of your ads from another account: only «مراسلة» shows, and GET /properties/:id has no phone number of yours anywhere in the response.',
          'Turn both back on: the ad shows the buttons it was published with again.',
        ],
        ar: [
          'افتح الإعدادات واضغط كل صف مع الرجوع في كل مرة.',
          'أوقف اظهار رقم الهاتف ثم افحص أحد إعلاناتك من حساب آخر.',
          'أوقف اظهار رقم الهاتف وحده، وافتح أحد إعلاناتك من حساب آخر: يختفي «اتصال» ويبقى «واتساب» و«مراسلة».',
          'أوقف المفتاحين، وافتح أحد إعلاناتك من حساب آخر: يظهر «مراسلة» فقط، ولا يحتوي رد GET /properties/:id على أي رقم لك.',
          'أعد تشغيل المفتاحين: يعرض الإعلان من جديد الأزرار التي نُشر بها.',
        ],
      },
      updatedIn: 'fix/hide-phone-everywhere',
    },
    {
      id: "mobile-delete-profile",
      title: {
        en: "Delete account: one profile only, or the whole account",
        ar: "حذف الحساب: ملف واحد فقط، أو الحساب بالكامل",
      },
      priority: "P0",
      story: {
        en: "اعدادات الحساب → حذف الحساب. An account with a single profile gets the final confirmation and, on حذف, the whole account is deleted and the app signs out (DELETE /users/account), as before. An account with more than one profile (personal, company, office) is first asked which: 'حذف هذا الملف فقط' names the profile in use (e.g. ملف الشركة «البنيان») and, after a second confirmation, removes only that profile (DELETE /identities/:id); the app stays signed in and lands on the personal profile when there is one, otherwise on another remaining profile. 'حذف الحساب بالكامل' leads to the same final confirmation as before and removes every profile. A profile that still has ads is refused by the server, and the app shows that reason and stays on the profile.",
        ar: "اعدادات الحساب ← حذف الحساب. الحساب الذي له ملف واحد يرى التأكيد النهائي، وعند حذف يُحذف الحساب كله ويخرج التطبيق (DELETE /users/account) كما كان. والحساب الذي له أكثر من ملف (شخصي، شركة، مكتب) يُسأل أولاً أيهما: 'حذف هذا الملف فقط' يسمّي الملف المستخدم (مثل ملف الشركة «البنيان») وبعد تأكيد ثانٍ يحذف هذا الملف وحده (DELETE /identities/:id)؛ ويبقى التطبيق مسجلاً ويفتح الملف الشخصي إن وُجد، وإلا ملفاً آخر باقياً. و'حذف الحساب بالكامل' يقود إلى التأكيد النهائي نفسه ويحذف كل الملفات. والملف الذي ما زالت له إعلانات يرفضه الخادم، فيعرض التطبيق السبب ويبقى على الملف.",
      },
      acceptanceCriteria: {
        en: [
          "One profile: حذف الحساب shows 'حذف الحساب نهائياً' directly, with no profile choice.",
          "Several profiles: the first dialog offers حذف هذا الملف فقط, حذف الحساب بالكامل and إلغاء, and names the profile in use.",
          "Deleting the company profile only: the personal and office profiles remain, with their ads, chats and favourites; the same login still works; the deleted company is gone from the profile switcher and from the companies directory.",
          "After deleting one profile the app is still signed in, on the home of a remaining profile.",
          "A profile with ads: refused with the server's message ('لا يمكن حذف هذه الهوية لأنها تحتوي على … عقار'), and the app is back on that profile with nothing deleted.",
          "حذف الحساب بالكامل then حذف removes everything and signs out, as before.",
          "إلغاء at either step deletes nothing.",
        ],
        ar: [
          "ملف واحد: حذف الحساب يعرض 'حذف الحساب نهائياً' مباشرة دون اختيار ملف.",
          "عدة ملفات: النافذة الأولى تعرض حذف هذا الملف فقط وحذف الحساب بالكامل وإلغاء، وتسمّي الملف المستخدم.",
          "حذف ملف الشركة فقط: يبقى الملف الشخصي وملف المكتب بإعلاناتهما ومحادثاتهما ومفضلتهما؛ ويعمل تسجيل الدخول نفسه؛ وتختفي الشركة المحذوفة من مبدّل الملفات ومن دليل الشركات.",
          "بعد حذف ملف واحد يبقى التطبيق مسجلاً، على رئيسية ملف باقٍ.",
          "ملف له إعلانات: يُرفض برسالة الخادم ('لا يمكن حذف هذه الهوية لأنها تحتوي على … عقار')، ويعود التطبيق إلى ذلك الملف دون حذف شيء.",
          "حذف الحساب بالكامل ثم حذف يزيل كل شيء ويخرج من الحساب كما كان.",
          "إلغاء في أي خطوة لا يحذف شيئاً.",
        ],
      },
      testScenarios: {
        en: [
          "Account with personal, company and office profiles: switch to the company, delete this profile only, then sign out and in again — personal and office are still there.",
          "Same account, on the office profile that has an ad: try to delete this profile only — refused; delete the ad and try again — removed.",
          "Account with one profile: delete account — signed out, and the login no longer works.",
          "Account with two profiles: choose حذف الحساب بالكامل — both are gone.",
        ],
        ar: [
          "حساب له ملف شخصي وشركة ومكتب: انتقل إلى الشركة واحذف هذا الملف فقط، ثم اخرج وادخل من جديد — الشخصي والمكتب ما زالا موجودين.",
          "الحساب نفسه على ملف المكتب وله إعلان: حاول حذف هذا الملف فقط — يُرفض؛ احذف الإعلان وحاول مجدداً — يُحذف.",
          "حساب له ملف واحد: احذف الحساب — يخرج، ولا يعمل تسجيل الدخول بعدها.",
          "حساب له ملفان: اختر حذف الحساب بالكامل — يُحذف الاثنان.",
        ],
      },
      updatedIn: "fix/delete-profile-not-account",
    },
    {
      id: 'mobile-change-password',
      title: {
        en: 'Change password with an SMS code',
        ar: 'تغيير كلمة المرور برمز SMS',
      },
      priority: 'P0',
      story: {
        en: "Verify Settings → تغيير كلمة المرور: the form (current, new, confirm, 'تسجيل الخروج من جميع الأجهزة' — on by default) validates new ≠ current and confirm = new; submitting checks the current password first (POST /auth/change-password/request-otp with oldPassword) and only then sends the SMS code; the 'تحقق من الرقم' sheet shows the masked phone, six boxes and a 45 s resend; 'التحقق من الرمز' changes the password (PATCH /auth/change-password), signs out other devices if the switch is on, clears the form and returns. Accounts without a phone change it directly with the current password.",
        ar: "تحقق من الإعدادات ← تغيير كلمة المرور: النموذج (الحالية، الجديدة، التأكيد، 'تسجيل الخروج من جميع الأجهزة' — مفعّل افتراضياً) يتحقق أن الجديدة تختلف عن الحالية وأن التأكيد يطابق الجديدة؛ الإرسال يتحقق من كلمة المرور الحالية أولاً (POST /auth/change-password/request-otp مع oldPassword) ثم يرسل رمز SMS فقط؛ نافذة 'تحقق من الرقم' تعرض الرقم المخفي وست خانات وإعادة الإرسال بعد 45 ثانية؛ 'التحقق من الرمز' يغيّر كلمة المرور (PATCH /auth/change-password)، ويسجّل خروج الأجهزة الأخرى إذا كان المفتاح مفعّلاً، ويمسح النموذج ويعود. الحسابات دون رقم هاتف تغيّرها مباشرة بكلمة المرور الحالية.",
      },
      acceptanceCriteria: {
        en: [
          "A wrong current password shows 'كلمة المرور الحالية غير صحيحة' and no SMS is sent.",
          'A new password equal to the current one is refused in the form.',
          'A wrong code shows an inline error in the sheet and clears the boxes; the right one changes the password.',
          'With the switch on, other devices are signed out; the current device stays signed in.',
          'Leaving the screen clears every field.',
        ],
        ar: [
          "كلمة المرور الحالية الخاطئة تعرض 'كلمة المرور الحالية غير صحيحة' ولا يُرسل SMS.",
          'كلمة مرور جديدة مطابقة للحالية تُرفض في النموذج.',
          'الرمز الخاطئ يعرض خطأ داخل النافذة ويمسح الخانات؛ والصحيح يغيّر كلمة المرور.',
          'مع تفعيل المفتاح تُسجّل الأجهزة الأخرى خروجها؛ ويبقى الجهاز الحالي مسجلاً.',
          'مغادرة الشاشة تمسح كل الحقول.',
        ],
      },
      testScenarios: {
        en: [
          'Type a wrong current password — error, no SMS arrives.',
          'Change the password with the switch on; a second device is signed out on its next action.',
          'Wait 45 s in the sheet and resend — a new code arrives and works.',
        ],
        ar: [
          'اكتب كلمة مرور حالية خاطئة — خطأ ولا يصل SMS.',
          'غيّر كلمة المرور مع تفعيل المفتاح؛ الجهاز الثاني يُسجّل خروجه عند الإجراء التالي.',
          'انتظر 45 ثانية في النافذة وأعد الإرسال — يصل رمز جديد ويعمل.',
        ],
      },
      updatedIn: 'fix/change-password-flow',
    },
    {
      id: 'mobile-more-profile-card',
      title: {
        en: "More: the profile card has a single 'تعديل' button",
        ar: "المزيد: بطاقة الملف الشخصي فيها زر 'تعديل' فقط",
      },
      priority: 'P2',
      story: {
        en: "Verify the profile card at the top of the individual More tab (AccountProfileHeaderCard): avatar, name, email/phone and the persona switcher (فرد ▾), then one full-width 'تعديل' button that opens Edit Profile. The 'معاينة' and 'مشاركة' buttons were removed — they had no action.",
        ar: "تحقق من بطاقة الملف الشخصي أعلى تبويب المزيد للفرد (AccountProfileHeaderCard): الصورة والاسم والبريد/الهاتف ومبدّل الهوية (فرد ▾)، ثم زر 'تعديل' واحد بعرض البطاقة يفتح تعديل الملف الشخصي. أُزيل زرا 'معاينة' و'مشاركة' — لم يكن لهما أي إجراء.",
      },
      acceptanceCriteria: {
        en: [
          "Only 'تعديل' appears under the name, spanning the card's width.",
          'Tapping it opens Edit Profile.',
        ],
        ar: [
          "يظهر زر 'تعديل' فقط تحت الاسم وبعرض البطاقة.",
          'الضغط عليه يفتح تعديل الملف الشخصي.',
        ],
      },
      testScenarios: {
        en: [
          "Open More as a signed-in individual — no 'معاينة' or 'مشاركة' buttons; tap 'تعديل' — Edit Profile opens.",
        ],
        ar: [
          "افتح المزيد كفرد مسجّل — لا يوجد زرا 'معاينة' أو 'مشاركة'؛ اضغط 'تعديل' — يفتح تعديل الملف الشخصي.",
        ],
      },
      updatedIn: 'feat/account-state',
    },
    {
      id: 'mobile-login-method',
      title: {
        en: 'Login method: sign in with email, phone, or either — the phone only once verified by SMS',
        ar: 'طريقة تسجيل الدخول: البريد أو الهاتف أو أيهما — والهاتف فقط بعد التحقق منه برمز SMS',
      },
      priority: 'P1',
      endUserStory: {
        en: 'As a user, I want to choose which identifier my account signs in with, so that only the one I trust works with my password.',
        ar: 'بصفتي مستخدماً، أريد اختيار المعرّف الذي يُسجَّل به الدخول إلى حسابي، حتى لا يعمل مع كلمة المرور إلا المعرّف الذي أثق به.',
      },
      story: {
        en: "Verify Settings → الحساب والامان → 'طريقة تسجيل الدخول' opens a sheet with three choices: 'البريد الالكتروني أو رقم الهاتف' (the default for every account), 'البريد الالكتروني' with the address, and 'رقم الهاتف' with the number. A phone that isn't SMS-verified is greyed out; tapping it shows 'يجب التحقق من رقم الهاتف أولاً، يمكنك التحقق من رقم الهاتف من تعديل الملف الشخصي.' حفظ saves (PATCH /users/account/login-method) and shows 'تم تحديث طريقة تسجيل الدخول بنجاح.'; تراجع closes without saving. With email or phone chosen, password login with the other identifier is refused (403) — only after the password is proven. In Edit Profile, a new phone number is texted a code and only saved once the code is right; a saved phone that isn't verified shows 'الرقم غير موثق — تحقق من الرقم'. Google/Apple sign-in and password recovery are unaffected.",
        ar: "تحقق من الإعدادات ← الحساب والامان ← 'طريقة تسجيل الدخول': تفتح نافذة بثلاثة خيارات: 'البريد الالكتروني أو رقم الهاتف' (الافتراضي لكل الحسابات)، و'البريد الالكتروني' مع العنوان، و'رقم الهاتف' مع الرقم. الهاتف غير الموثق برمز SMS يظهر باهتاً؛ والضغط عليه يعرض 'يجب التحقق من رقم الهاتف أولاً، يمكنك التحقق من رقم الهاتف من تعديل الملف الشخصي.' زر حفظ يحفظ (PATCH /users/account/login-method) ويعرض 'تم تحديث طريقة تسجيل الدخول بنجاح.'؛ وتراجع يغلق دون حفظ. عند اختيار البريد أو الهاتف يُرفض الدخول بكلمة المرور بالمعرّف الآخر (403) — بعد التحقق من كلمة المرور فقط. في تعديل الملف الشخصي يُرسل رمز إلى رقم الهاتف الجديد ولا يُحفظ إلا بعد إدخال الرمز الصحيح؛ والرقم المحفوظ غير الموثق يعرض 'الرقم غير موثق — تحقق من الرقم'. تسجيل الدخول عبر Google/Apple واستعادة كلمة المرور لا يتأثران.",
      },
      acceptanceCriteria: {
        en: [
          "Every account starts on 'البريد الالكتروني أو رقم الهاتف'; both identifiers sign in.",
          "With 'رقم الهاتف' saved, signing in with the email and the right password shows 'طريقة تسجيل الدخول المحددة لحسابك هي رقم الهاتف، يرجى تسجيل الدخول به.'; with a wrong password the usual invalid-credentials message shows.",
          "With 'البريد الالكتروني' saved, the phone is refused the same way.",
          "An unverified phone can't be chosen and the warning toast explains why.",
          'Changing the phone in Edit Profile sends a code to the new number; a wrong code saves nothing; the right code saves the number and the rest of the form.',
          "A number already on another account is refused ('رقم الهاتف مستخدم في حساب آخر').",
        ],
        ar: [
          "كل الحسابات تبدأ على 'البريد الالكتروني أو رقم الهاتف'؛ والمعرّفان يعملان.",
          "عند حفظ 'رقم الهاتف'، الدخول بالبريد وكلمة المرور الصحيحة يعرض 'طريقة تسجيل الدخول المحددة لحسابك هي رقم الهاتف، يرجى تسجيل الدخول به.'؛ ومع كلمة مرور خاطئة تظهر رسالة بيانات الدخول المعتادة.",
          "عند حفظ 'البريد الالكتروني' يُرفض الهاتف بنفس الطريقة.",
          'لا يمكن اختيار هاتف غير موثق ويشرح التنبيه السبب.',
          'تغيير الهاتف في تعديل الملف الشخصي يرسل رمزاً للرقم الجديد؛ الرمز الخاطئ لا يحفظ شيئاً؛ والصحيح يحفظ الرقم وبقية النموذج.',
          "الرقم المستخدم في حساب آخر يُرفض ('رقم الهاتف مستخدم في حساب آخر').",
        ],
      },
      testScenarios: {
        en: [
          'On an email-only account open the sheet: phone is greyed; tap it — warning toast. Add a phone in Edit Profile, enter the SMS code, reopen the sheet — phone is selectable.',
          'Choose رقم الهاتف, save — success toast. Sign out and sign in with the email — refused with the message; sign in with the phone — works.',
          "Choose 'البريد الالكتروني أو رقم الهاتف' again — both work.",
          'In Edit Profile enter a new number, save, type a wrong code — error in the sheet; type the right code — profile saved with the new number.',
        ],
        ar: [
          'على حساب ببريد فقط افتح النافذة: الهاتف باهت؛ اضغطه — يظهر التنبيه. أضف هاتفاً من تعديل الملف الشخصي وأدخل رمز SMS ثم افتح النافذة — يمكن اختيار الهاتف.',
          'اختر رقم الهاتف واحفظ — يظهر تنبيه النجاح. سجّل الخروج وادخل بالبريد — يُرفض بالرسالة؛ وادخل بالهاتف — يعمل.',
          "اختر 'البريد الالكتروني أو رقم الهاتف' مجدداً — يعمل الاثنان.",
          'في تعديل الملف الشخصي أدخل رقماً جديداً واحفظ واكتب رمزاً خاطئاً — خطأ في النافذة؛ ثم الرمز الصحيح — يُحفظ الملف بالرقم الجديد.',
        ],
      },
      updatedIn: 'feat/account-state',
    },
    {
      id: 'mobile-service-invoices',
      title: {
        en: 'فواتير الخدمات: invoices companies issued to you — search, sort, details, download, share, delete',
        ar: 'فواتير الخدمات: الفواتير التي أصدرتها الشركات لك — بحث وترتيب وتفاصيل وتحميل ومشاركة وحذف',
      },
      priority: 'P1',
      endUserStory: {
        en: 'As a client, I want every invoice a company issued me in one place, so that I can check what I paid for and keep a copy.',
        ar: 'بصفتي عميلاً، أريد كل فاتورة أصدرتها لي شركة في مكان واحد، حتى أراجع ما دفعت مقابله وأحتفظ بنسخة.',
      },
      story: {
        en: "Verify More → فواتير الخدمات opens the list (it no longer says قريباً). Each card shows the invoice number, the service, the amount, 'تم الدفع في: {date}' (or 'بانتظار الدفع' until the company marks it paid) and تحميل. The search box matches the invoice number, the service or the company name; the sort button opens 'الترتيب حسب' (الكل / الأحدث أولاً / الأقدم أولاً). Tapping a card opens 'تفاصيل الفاتورة': company logo, name and specialty, invoice number, issue date and time, service, warranty, line items, discount and total, with تحميل / مشاركة (a PDF via the share sheet) and حذف, which asks 'حذف فاتورة الخدمة ؟' and removes it from your list only. The download icon at the top exports the whole list as one PDF. With no invoices the empty state shows 'لا توجد فواتير للخدمات حتى الآن'. A new invoice and its payment also arrive as notifications.",
        ar: "تحقق من أن المزيد ← فواتير الخدمات يفتح القائمة (لم تعد تظهر قريباً). كل بطاقة تعرض رقم الفاتورة والخدمة والمبلغ و'تم الدفع في: {التاريخ}' (أو 'بانتظار الدفع' حتى تؤكد الشركة الدفع) وزر تحميل. البحث يطابق رقم الفاتورة أو الخدمة أو اسم الشركة؛ وزر الترتيب يفتح 'الترتيب حسب' (الكل / الأحدث أولاً / الأقدم أولاً). الضغط على بطاقة يفتح 'تفاصيل الفاتورة': شعار الشركة واسمها وتخصصها ورقم الفاتورة وتاريخ ووقت الإصدار والخدمة والكفالة والبنود والخصم والإجمالي، مع تحميل / مشاركة (ملف PDF عبر نافذة المشاركة) وحذف، الذي يسأل 'حذف فاتورة الخدمة ؟' ويزيلها من قائمتك فقط. أيقونة التحميل في الأعلى تصدّر القائمة كاملة كملف PDF واحد. عند عدم وجود فواتير تظهر حالة 'لا توجد فواتير للخدمات حتى الآن'. وتصل الفاتورة الجديدة وتأكيد دفعها كإشعارات أيضاً.",
      },
      acceptanceCriteria: {
        en: [
          'Only invoices addressed to the signed-in persona appear.',
          "Search and sort change the list; a search with no match shows 'لا توجد نتائج مطابقة'.",
          'The details total equals the items minus the discount.',
          'تحميل and مشاركة open the share sheet with a PDF of that invoice; the header icon exports the visible list.',
          'حذف asks first; after confirming the invoice disappears and stays gone after reopening the screen. تراجع keeps it.',
          "A card shows 'بانتظار الدفع' until the company marks it paid, then 'تم الدفع في'.",
          "Tapping an invoice notification (in الإشعارات or a push) opens that invoice's details, as the profile it was sent to; one deleted from the list says 'الفاتورة غير موجودة'.",
        ],
        ar: [
          'تظهر فقط الفواتير الموجهة للهوية المسجّل بها الدخول.',
          "البحث والترتيب يغيّران القائمة؛ والبحث بلا نتائج يعرض 'لا توجد نتائج مطابقة'.",
          'إجمالي التفاصيل يساوي البنود ناقص الخصم.',
          'تحميل ومشاركة يفتحان نافذة المشاركة بملف PDF للفاتورة؛ وأيقونة الأعلى تصدّر القائمة الظاهرة.',
          'حذف يسأل أولاً؛ وبعد التأكيد تختفي الفاتورة وتبقى مختفية بعد إعادة فتح الشاشة. وتراجع يبقيها.',
          "البطاقة تعرض 'بانتظار الدفع' حتى تؤكد الشركة الدفع، ثم 'تم الدفع في'.",
          "الضغط على إشعار فاتورة (في الإشعارات أو إشعار الهاتف) يفتح تفاصيل تلك الفاتورة بالملف الشخصي الذي أُرسلت إليه؛ والمحذوفة من القائمة تعرض 'الفاتورة غير موجودة'.",
        ],
      },
      testScenarios: {
        en: [
          "As an individual, send a request to a test company; as the company accept it and issue an invoice picking that client. Back as the individual: a notification arrives and the invoice is in فواتير الخدمات with 'بانتظار الدفع'.",
          "As the company mark it paid — the individual's card shows 'تم الدفع في' with today's date.",
          'Search by part of the company name and by the invoice number; switch to الأقدم أولاً.',
          "Open the details, tap تحميل and save to Files; tap مشاركة and send it; delete it and confirm it's gone.",
          'Have a company issue you an invoice, open الإشعارات and tap its notification: تفاصيل الفاتورة opens on that invoice. Close it, go back and tap it again: it opens again.',
        ],
        ar: [
          "كفرد أرسل طلباً لشركة اختبار؛ وكشركة اقبله وأصدر فاتورة باختيار ذلك العميل. عد كفرد: يصل إشعار وتظهر الفاتورة في فواتير الخدمات مع 'بانتظار الدفع'.",
          "كشركة أكّد الدفع — تعرض بطاقة الفرد 'تم الدفع في' بتاريخ اليوم.",
          'ابحث بجزء من اسم الشركة وبرقم الفاتورة؛ وبدّل إلى الأقدم أولاً.',
          'افتح التفاصيل واضغط تحميل واحفظ في الملفات؛ واضغط مشاركة وأرسلها؛ ثم احذفها وتأكد أنها اختفت.',
          'اجعل شركة تصدر لك فاتورة، ثم افتح الإشعارات واضغط إشعارها: تفتح تفاصيل الفاتورة نفسها. أغلقها وارجع واضغط الإشعار مرة أخرى: تفتح من جديد.',
        ],
      },
      updatedIn: 'hotfix/invoice-notification-opens',
    },
    {
      id: 'mobile-activity-open-ad',
      title: {
        en: 'Tapping an ad in نشاطي opens its details sheet',
        ar: 'الضغط على إعلان في نشاطي يفتح نافذة تفاصيله',
      },
      priority: 'P0',
      story: {
        en: "Regression check for a fixed bug: in نشاطي, tapping a published ad did nothing, so the user couldn't open their own ad. The active ad card had no tap action, only its ⋮ menu. Now tapping anywhere on an active, hidden or featured ad opens its details sheet (photos, price, publish date, specs, location, features, description, views / saves / contacts) with a visible/hidden switch, share, ✕, and تعديل / تمييز / حذف buttons. The card's ⋮ menu is gone — those actions live in the sheet. Archived ads still open with their republish action; tapping a draft opens its preview. The photos of active, hidden, featured and draft cards swipe sideways, with one dot per photo marking the one shown (they used to show only the first photo under three fixed dots); a swipe only pages, a tap still opens. On the card and in the sheet, مرات الحفظ and عدد التواصل are real (they used to be a fixed 80 and 4): GET /properties/me/activity returns favoritesCount (profiles that saved the ad) and chatsCount (chats on this ad with at least one message; opening a chat without writing doesn't count). A chat belongs to one ad at a time: if the same two people later chat from another ad, it moves to that ad's count. An ad with no description shows - in the sheet (it used to show made-up text).",
        ar: 'فحص تراجع لخطأ تم إصلاحه: في نشاطي كان الضغط على إعلان منشور لا يفعل شيئاً، فلا يستطيع المستخدم فتح إعلانه. بطاقة الإعلان النشط لم يكن لها أي إجراء عند الضغط، فقط قائمة ⋮. الآن الضغط في أي مكان على إعلان نشط أو مخفي أو مميز يفتح نافذة تفاصيله (الصور والسعر وتاريخ النشر والمواصفات والموقع والمزايا والوصف والمشاهدات/الحفظ/التواصل) مع مفتاح إظهار/إخفاء ومشاركة و✕ وأزرار تعديل / تمييز / حذف. وأُزيلت قائمة ⋮ من البطاقة — هذه الإجراءات صارت داخل النافذة. والإعلانات المؤرشفة ما زالت تفتح مع إجراء إعادة النشر؛ والضغط على مسودة يفتح معاينتها. وصور بطاقات الإعلانات النشطة والمخفية والمميزة والمسودات تُسحب جانبياً، مع نقطة لكل صورة تبيّن المعروضة (كانت تُظهر الصورة الأولى فقط تحت ثلاث نقاط ثابتة)؛ والسحب يقلّب الصور فقط، والضغط ما زال يفتح. وعلى البطاقة وفي النافذة صارت مرات الحفظ وعدد التواصل حقيقية (كانت 80 و4 ثابتة): يعيد GET /properties/me/activity الحقل favoritesCount (الهويات التي حفظت الإعلان) وchatsCount (المحادثات على هذا الإعلان وفيها رسالة واحدة على الأقل؛ وفتح محادثة دون كتابة لا يُحتسب). والمحادثة تتبع إعلاناً واحداً في كل مرة: إذا تحدث الشخصان نفسهما لاحقاً من إعلان آخر، تنتقل إلى عدّاد ذلك الإعلان. والإعلان بلا وصف يعرض - في النافذة (كان يعرض نصاً مختلقاً).',
      },
      acceptanceCriteria: {
        en: [
          "Tapping the image or the text of an active ad opens that ad's details sheet, with its real publish date.",
          'Hidden (اعلان مخفي) and featured (إعلان مميز) ads open the same way; the active card has no ⋮ button.',
          'The اعلان مخفي badge sits in the same corner as نشط, with the same shape and font, on translucent white.',
          'A hidden ad is not counted or listed under نشطة; it stays under الكل (and مميزة when featured), and showing it again returns it to نشطة.',
          'In the sheet: the switch shows/hides just this ad, تعديل opens the edit screen, تمييز opens the feature sheet, حذف asks to confirm, share opens the share sheet, ✕ closes it.',
          'An archived ad opens its details with the republish action, as before.',
          'Tapping a draft card opens its preview; its حذف button still only deletes.',
          'An ad with several photos swipes through all of them on its card, and the dot follows; an ad with one photo shows no dots and does not swipe.',
          'مرات الحفظ and عدد التواصل show the ad\'s real numbers on the card and in the sheet; a new ad shows 0 and 0, never 80 and 4.',
        ],
        ar: [
          'الضغط على صورة أو نص إعلان نشط يفتح نافذة تفاصيل هذا الإعلان بتاريخ نشره الحقيقي.',
          'الإعلانات المخفية (اعلان مخفي) والمميزة (إعلان مميز) تفتح بنفس الطريقة؛ ولا يوجد زر ⋮ في البطاقة.',
          'شارة اعلان مخفي في نفس زاوية نشط، وبنفس الشكل والخط، على خلفية بيضاء شفافة.',
          'الإعلان المخفي لا يُحسب ولا يظهر ضمن نشطة؛ ويبقى ضمن الكل (ومميزة إن كان مميزاً)، وإظهاره مجدداً يعيده إلى نشطة.',
          'داخل النافذة: المفتاح يُظهر/يُخفي هذا الإعلان فقط، وتعديل يفتح شاشة التعديل، وتمييز يفتح نافذة التمييز، وحذف يطلب التأكيد، والمشاركة تفتح نافذة المشاركة، و✕ تغلقها.',
          'الإعلان المؤرشف يفتح تفاصيله مع إجراء إعادة النشر كما كان.',
          'الضغط على بطاقة مسودة يفتح معاينتها؛ وزر حذف فيها ما زال يحذف فقط.',
          'الإعلان ذو الصور المتعددة تُسحب كل صوره على بطاقته وتتبعها النقطة؛ والإعلان ذو الصورة الواحدة بلا نقاط ولا يُسحب.',
          'مرات الحفظ وعدد التواصل تعرض أرقام الإعلان الحقيقية على البطاقة وفي النافذة؛ والإعلان الجديد يعرض 0 و0، لا 80 و4 أبداً.',
        ],
      },
      testScenarios: {
        en: [
          "Open نشاطي, tap an active ad's image, close the sheet, tap its price text — both open its details sheet.",
          'In the sheet flip the switch off — the card gets اعلان مخفي and نشطة drops by 1; flip it on — it goes back to نشط and نشطة goes up by 1.',
          'In the sheet tap تمييز, then حذف — each closes the sheet and opens its own sheet.',
          'Switch to المؤرشفة and tap an ad — details open with إعادة نشر.',
          'Tap a draft card — its preview sheet opens.',
          'On an active ad with 3 photos, swipe its photo left and right — each photo shows and the dot moves; then tap the photo — the details sheet opens.',
          'From another account save the ad: pull to refresh on نشاطي — مرات الحفظ goes up by 1. From that account tap chat on the ad and go back without writing — عدد التواصل stays; send a message — it goes up by 1.',
        ],
        ar: [
          'افتح نشاطي، اضغط على صورة إعلان نشط، أغلق النافذة، ثم اضغط على نص السعر — كلاهما يفتح نافذة تفاصيله.',
          'أطفئ المفتاح في النافذة — تظهر على البطاقة اعلان مخفي وتنقص نشطة 1؛ وأشعله — تعود إلى نشط وتزيد نشطة 1.',
          'اضغط تمييز في النافذة ثم حذف — كل منهما يغلق النافذة ويفتح نافذته.',
          'انتقل إلى المؤرشفة واضغط على إعلان — تفتح التفاصيل مع إعادة نشر.',
          'اضغط على بطاقة مسودة — تفتح نافذة معاينتها.',
          'على إعلان نشط بثلاث صور، اسحب صورته يميناً ويساراً — تظهر كل صورة وتتحرك النقطة؛ ثم اضغط على الصورة — تفتح نافذة التفاصيل.',
          'من حساب آخر احفظ الإعلان: اسحب للتحديث في نشاطي — تزيد مرات الحفظ 1. ومن ذلك الحساب اضغط محادثة على الإعلان وارجع دون كتابة — لا يتغير عدد التواصل؛ وأرسل رسالة — يزيد 1.',
        ],
      },
      updatedIn: 'fix/activity-hidden-not-active',
    },
    {
      id: 'mobile-user-profile-options',
      title: {
        en: "The ⋮ on a user's profile reports or blocks them",
        ar: 'زر ⋮ في الملف الشخصي للمستخدم يبلّغ عنه أو يحظره',
      },
      priority: 'P1',
      story: {
        en: "QA bug fix: the ⋮ at the top of a user's profile did nothing. It now opens خيارات with إبلاغ عن المستخدم, حظر المستخدم (إلغاء حظر المستخدم once blocked) and إلغاء, using the same report sheet and block confirmation as company and office profiles. A guest gets the sign-in sheet instead. There is no ⋮ on your own profile, or until the profile has loaded. Individual profiles have no public web page, so unlike company and office profiles there is no share option.",
        ar: 'إصلاح بلاغ QA: كان زر ⋮ أعلى الملف الشخصي للمستخدم لا يفعل شيئاً. الآن يفتح خيارات مع إبلاغ عن المستخدم وحظر المستخدم (إلغاء حظر المستخدم بعد الحظر) وإلغاء، بنفس نافذة البلاغ وتأكيد الحظر في ملفات الشركات والمكاتب. ويرى الزائر نافذة تسجيل الدخول بدلاً من ذلك. ولا يظهر ⋮ في ملفك الشخصي أو قبل تحميل الملف. وليس لملفات الأفراد صفحة ويب عامة، لذا لا يوجد خيار مشاركة بخلاف ملفات الشركات والمكاتب.',
      },
      acceptanceCriteria: {
        en: [
          "Tapping ⋮ on another user's profile opens خيارات.",
          'إبلاغ عن المستخدم opens the report sheet, and a sent report reaches the admin reports list.',
          'حظر المستخدم asks to confirm; once blocked, the option reads إلغاء حظر المستخدم.',
          'A guest gets the sign-in sheet for both.',
          'Your own profile has no ⋮.',
        ],
        ar: [
          'الضغط على ⋮ في ملف مستخدم آخر يفتح خيارات.',
          'إبلاغ عن المستخدم يفتح نافذة البلاغ، والبلاغ المرسل يصل إلى قائمة البلاغات في لوحة الإدارة.',
          'حظر المستخدم يطلب التأكيد؛ وبعد الحظر يصبح الخيار إلغاء حظر المستخدم.',
          'يرى الزائر نافذة تسجيل الدخول لكليهما.',
          'لا يوجد ⋮ في ملفك الشخصي.',
        ],
      },
      testScenarios: {
        en: [
          "Open an ad, tap the advertiser's name, tap ⋮ — خيارات opens. Send a report, then block and unblock.",
          'As a guest, tap ⋮ then حظر المستخدم — the sign-in sheet opens.',
          'Open your own profile — no ⋮.',
        ],
        ar: [
          'افتح إعلاناً، واضغط اسم المعلن، ثم ⋮ — تفتح خيارات. أرسل بلاغاً، ثم احظر وألغِ الحظر.',
          'كزائر، اضغط ⋮ ثم حظر المستخدم — تفتح نافذة تسجيل الدخول.',
          'افتح ملفك الشخصي — لا يوجد ⋮.',
        ],
      },
      updatedIn: 'fix/profile-menu-button',
    },
    {
      id: 'mobile-user-profile-stats',
      title: {
        en: "A user's profile shows views, saves and contacts instead of sold",
        ar: 'الملف الشخصي للمستخدم يعرض المشاهدات والمفضلة والتواصل بدلاً من المباعة',
      },
      priority: 'P1',
      story: {
        en: "QA request: العقارات المباعة only counted ads the owner deleted with تم البيع, so it was self-reported and usually 0. The profile's stats bar now reads الإعلانات, المشاهدات (lifetime views of the advertiser's ads), المفضلة (times they were saved) and التواصل (chats where someone else wrote to them; opening a chat without writing doesn't count). سرعة الرد, once there are enough answered chats, moves to its own line under them. Numbers are for the profile shown, not the whole account.",
        ar: 'طلب QA: كانت العقارات المباعة تحسب فقط الإعلانات التي حذفها مالكها باختيار تم البيع، فهي بإقرار المالك وغالباً 0. يعرض شريط الملف الآن الإعلانات والمشاهدات (إجمالي مشاهدات إعلانات المعلن) والمفضلة (مرات حفظها) والتواصل (المحادثات التي كتب فيها شخص آخر إليه؛ وفتح محادثة دون كتابة لا يُحتسب). وتنتقل سرعة الرد، عند توفر محادثات كافية، إلى سطر خاص تحتها. والأرقام للملف المعروض لا للحساب كله.',
      },
      acceptanceCriteria: {
        en: [
          'The bar shows الإعلانات, المشاهدات, المفضلة and التواصل; العقارات المباعة is gone.',
          'A new advertiser shows 0 for the last three.',
          'Saving one of the ads raises المفضلة by 1; a chat with a message from someone else raises التواصل by 1.',
          'سرعة الرد appears on its own line once there are enough answered chats.',
        ],
        ar: [
          'يعرض الشريط الإعلانات والمشاهدات والمفضلة والتواصل؛ واختفت العقارات المباعة.',
          'المعلن الجديد يعرض 0 في الثلاثة الأخيرة.',
          'حفظ أحد الإعلانات يزيد المفضلة 1؛ ومحادثة فيها رسالة من شخص آخر تزيد التواصل 1.',
          'تظهر سرعة الرد في سطر خاص عند توفر محادثات كافية مُجاب عنها.',
        ],
      },
      testScenarios: {
        en: [
          "From another account, save one of the advertiser's ads and reopen the profile — المفضلة goes up by 1.",
          'From that account, tap chat and go back without writing — التواصل stays. Send a message — it goes up by 1.',
          'Open an ad of theirs, then reopen the profile — المشاهدات has gone up.',
        ],
        ar: [
          'من حساب آخر احفظ أحد إعلانات المعلن وأعد فتح الملف — تزيد المفضلة 1.',
          'ومن ذلك الحساب اضغط محادثة وارجع دون كتابة — لا يتغير التواصل. وأرسل رسالة — يزيد 1.',
          'افتح أحد إعلاناته ثم أعد فتح الملف — تزيد المشاهدات.',
        ],
      },
      updatedIn: 'feat/profile-engagement-stats',
    },
    {
      id: 'mobile-profile-listings-favorite-heart',
      title: {
        en: "The heart on an advertiser's ads works (profile and office pages)",
        ar: 'قلب المفضلة في إعلانات المعلن يعمل (صفحة الملف الشخصي والمكتب)',
      },
      priority: 'P2',
      story: {
        en: "QA bug fix: on an advertiser's profile (and an office's page), the heart on their other ads did nothing — no visual change and no request — while the same heart worked on the home feed. The listings there never passed the saved state or the tap handler to the cards. They now use the same favorites as the home feed: the heart fills at once, the ad is added to / removed from المفضلة, and a failed request rolls the heart back. Both the card and the list view are fixed.",
        ar: 'إصلاح بلاغ QA: في ملف المعلن (وصفحة المكتب) كان قلب المفضلة على إعلاناته الأخرى لا يفعل شيئاً — لا تغيّر مرئي ولا طلب — بينما يعمل القلب نفسه في الرئيسية. لم تكن القوائم هناك تمرر حالة الحفظ ولا معالج الضغط إلى البطاقات. الآن تستخدم المفضلة نفسها كما في الرئيسية: يمتلئ القلب فوراً ويُضاف الإعلان إلى المفضلة أو يُزال منها، وإذا فشل الطلب يعود القلب كما كان. وأُصلح عرض البطاقات وعرض القائمة معاً.',
      },
      acceptanceCriteria: {
        en: [
          "On an advertiser's profile, tapping a heart on one of their ads fills it and the ad appears in المفضلة.",
          'Tapping it again empties it and removes the ad from المفضلة.',
          'An ad already saved shows a filled heart when the profile opens.',
          "The same works in the card view and the list view, and on an office's page.",
        ],
        ar: [
          'في ملف المعلن الضغط على قلب أحد إعلاناته يملؤه ويظهر الإعلان في المفضلة.',
          'الضغط عليه مجدداً يُفرغه ويزيل الإعلان من المفضلة.',
          'الإعلان المحفوظ مسبقاً يظهر بقلب ممتلئ عند فتح الملف.',
          'الأمر نفسه في عرض البطاقات وعرض القائمة وفي صفحة المكتب.',
        ],
      },
      testScenarios: {
        en: [
          'Open an ad → its advertiser → tap a heart on another ad — it fills; open المفضلة — the ad is there.',
          'Tap the heart again — it empties and the ad leaves المفضلة.',
        ],
        ar: [
          'افتح إعلاناً ← معلنه ← اضغط قلب إعلان آخر — يمتلئ؛ افتح المفضلة — الإعلان موجود.',
          'اضغط القلب مجدداً — يُفرغ ويخرج الإعلان من المفضلة.',
        ],
      },
      updatedIn: 'fix/profile-ad-card-favorite',
    },
    {
      id: 'mobile-list-card-price-not-announced',
      title: {
        en: "List-view property card: 'السعر غير معلن' instead of a lone currency",
        ar: "بطاقة العقار في عرض القائمة: 'السعر غير معلن' بدل العملة وحدها",
      },
      priority: 'P2',
      story: {
        en: "QA bug fix: in the list view of an advertiser's profile, a listing without a price showed only 'د.ك'. It now says 'السعر غير معلن', like the grid card.",
        ar: "إصلاح بلاغ QA: في عرض القائمة داخل ملف المعلن كان الإعلان بلا سعر يعرض 'د.ك' فقط. الآن يعرض 'السعر غير معلن' مثل بطاقة الشبكة.",
      },
      acceptanceCriteria: {
        en: [
          "A listing without a price shows 'السعر غير معلن' and no lone 'د.ك'.",
          "A listing with a price still shows the amount and 'د.ك'.",
        ],
        ar: [
          "الإعلان بلا سعر يعرض 'السعر غير معلن' ولا تظهر 'د.ك' وحدها.",
          "الإعلان ذو السعر يعرض المبلغ و'د.ك' كما كان.",
        ],
      },
      testScenarios: {
        en: [
          "Open an advertiser's profile, switch to the list view and check a listing with no price.",
        ],
        ar: ['افتح ملف معلن وبدّل إلى عرض القائمة وتحقق من إعلان بلا سعر.'],
      },
      updatedIn: 'fix/profile-ad-card-favorite',
    },
    {
      id: 'mobile-edit-profile-verify-contacts',
      title: {
        en: 'Edit Profile: a new email or phone is verified with a code, and phone-only accounts can save',
        ar: 'تعديل الملف الشخصي: البريد أو الرقم الجديد يُتحقق منه برمز، وحسابات الهاتف فقط تستطيع الحفظ',
      },
      priority: 'P0',
      story: {
        en: "In تعديل الملف الشخصي the email is now editable and optional. A new or added email shows 'ارسال رمز التحقق'; it opens the 'تحقق من البريد الإلكتروني' sheet with the 6-digit code sent to that address and a 45-second resend timer. Saving before verifying shows 'يرجى التحقق من البريد الإلكتروني قبل حفظ التغييرات.'; a correct code shows 'تم التحقق من البريد الالكتروني بنجاح.' and the profile can then be saved. A new or added phone still opens the 'تحقق من الرقم' SMS sheet on save. Fixes a bug: an account made with a phone number (no email) could never save, because the empty email was required.",
        ar: "في تعديل الملف الشخصي أصبح البريد الإلكتروني قابلاً للتعديل واختيارياً. البريد الجديد أو المضاف يُظهر 'ارسال رمز التحقق'، الذي يفتح نافذة 'تحقق من البريد الإلكتروني' مع رمز من 6 أرقام يُرسل إلى ذلك العنوان ومؤقت إعادة إرسال 45 ثانية. الحفظ قبل التحقق يُظهر 'يرجى التحقق من البريد الإلكتروني قبل حفظ التغييرات.'؛ والرمز الصحيح يُظهر 'تم التحقق من البريد الالكتروني بنجاح.' ثم يمكن حفظ الملف. الرقم الجديد أو المضاف ما زال يفتح نافذة 'تحقق من الرقم' برسالة SMS عند الحفظ. يصلح خطأ: الحساب المُنشأ برقم هاتف (بدون بريد) لم يكن يستطيع الحفظ أبداً لأن البريد الفارغ كان مطلوباً.",
      },
      acceptanceCriteria: {
        en: [
          'A user who signed up with a phone number (no email) can change their name and save.',
          'A phone sign-in user who has an email can clear the field and save: the email is removed, and the field is empty when the screen is reopened (individual and company profiles). With EMAIL or BOTH sign-in the email cannot be cleared, and the app says why.',
          "Typing a new valid email shows 'ارسال رمز التحقق' under the field; an invalid one shows 'بريد الكتروني غير صالح' and no link.",
          'Tapping the link sends a code to that email and opens the sheet showing the full address.',
          'Pressing تعديل البيانات before verifying shows the amber toast and saves nothing.',
          'The right code shows the green toast, the link disappears, and saving works.',
          'Changing or adding a phone number opens the SMS code sheet on save; the rest is saved after the code.',
          "طريقة تسجيل الدخول decides what is required: PHONE → phone required, email '(اختياري)'; EMAIL → email required, phone '(اختياري)'; BOTH → both required. An account registered with an email only saves its name and photo without adding a phone.",
          'رقم الواتساب is optional: cleared, the profile still saves.',
          'Closing تعديل الملف الشخصي without saving and opening it again shows the saved profile, not the unsaved edits.',
          "A note above the fields says which is required and why, with 'يمكنك تغييرها من الإعدادات' opening Settings.",
          "Saving with a required field empty shows an amber toast naming it ('البريد الإلكتروني مطلوب حسب طريقة تسجيل الدخول لديك.' / 'رقم الهاتف مطلوب حسب طريقة تسجيل الدخول لديك.') and saves nothing.",
        ],
        ar: [
          'المستخدم الذي سجّل برقم هاتف (بدون بريد) يستطيع تغيير اسمه والحفظ.',
          'مستخدم تسجيل الدخول بالهاتف الذي لديه بريد يستطيع إفراغ الحقل والحفظ: يُحذف البريد، ويظهر الحقل فارغاً عند إعادة فتح الشاشة (في ملف الفرد وملف الشركة). ومع تسجيل الدخول بالبريد أو بالاثنين لا يمكن إفراغ البريد، ويذكر التطبيق السبب.',
          "كتابة بريد جديد صحيح تُظهر 'ارسال رمز التحقق' تحت الحقل؛ والبريد غير الصحيح يُظهر 'بريد الكتروني غير صالح' بدون الرابط.",
          'الضغط على الرابط يرسل رمزاً إلى ذلك البريد ويفتح النافذة مع العنوان كاملاً.',
          'الضغط على تعديل البيانات قبل التحقق يُظهر التنبيه البرتقالي ولا يحفظ شيئاً.',
          'الرمز الصحيح يُظهر التنبيه الأخضر ويختفي الرابط ويعمل الحفظ.',
          'تغيير أو إضافة رقم هاتف يفتح نافذة رمز SMS عند الحفظ؛ ويُحفظ الباقي بعد الرمز.',
          "طريقة تسجيل الدخول تحدد المطلوب: PHONE ← الهاتف مطلوب والبريد '(اختياري)'؛ EMAIL ← البريد مطلوب والهاتف '(اختياري)'؛ BOTH ← كلاهما مطلوب. والحساب المسجّل ببريد فقط يحفظ اسمه وصورته دون إضافة رقم هاتف.",
          'رقم الواتساب اختياري: عند مسحه يُحفظ الملف.',
          'إغلاق تعديل الملف الشخصي دون حفظ ثم فتحه مجدداً يعرض الملف المحفوظ وليس التعديلات غير المحفوظة.',
          "ملاحظة فوق الحقول توضح المطلوب وسببه، مع 'يمكنك تغييرها من الإعدادات' التي تفتح الإعدادات.",
          "الحفظ مع حقل مطلوب فارغ يُظهر تنبيهاً برتقالياً يسميه ('البريد الإلكتروني مطلوب حسب طريقة تسجيل الدخول لديك.' / 'رقم الهاتف مطلوب حسب طريقة تسجيل الدخول لديك.') ولا يحفظ شيئاً.",
        ],
      },
      testScenarios: {
        en: [
          'Sign in with a phone-only account, edit the name, tap تعديل البيانات — it saves.',
          'Add an email, tap تعديل البيانات — amber toast; tap ارسال رمز التحقق, enter the emailed code — green toast; save — the email is on the profile.',
          'Enter a wrong code — the error shows and the boxes clear for a retry.',
          'Change the phone number and save — the SMS sheet opens; after the code the profile saves.',
        ],
        ar: [
          'سجّل الدخول بحساب هاتف فقط، عدّل الاسم، اضغط تعديل البيانات — يُحفظ.',
          'أضف بريداً، اضغط تعديل البيانات — تنبيه برتقالي؛ اضغط ارسال رمز التحقق وأدخل الرمز المرسل — تنبيه أخضر؛ احفظ — يظهر البريد في الملف.',
          'أدخل رمزاً خاطئاً — يظهر الخطأ وتُفرغ الخانات لإعادة المحاولة.',
          'غيّر رقم الهاتف واحفظ — تفتح نافذة رمز SMS؛ وبعد الرمز يُحفظ الملف.',
        ],
      },
      updatedIn: 'fix/phone-optional-email-accounts',
    },
    {
      id: 'mobile-plans-wallet-real-balance',
      title: {
        en: 'Plans wallet section shows the real remaining-ad balance (no hardcoded counters)',
        ar: 'قسم محفظتك الإعلانية في الباقات يعرض رصيد الإعلانات الحقيقي (بدون أرقام ثابتة)',
      },
      priority: 'P1',
      story: {
        en: "QA bug fix: the 'الإعلان المجاني الترحيبي' card on الباقات used to hardcode 'متبقي 1 إعلان' regardless of the account's actual balance. It now renders the real freeAdsRemaining ('متبقي إعلان مجاني واحد' for one, 'متبقي N إعلانات' otherwise) and the whole wallet section disappears when the balance is zero and there are no plan slots — matching رصيد الحساب and My Activity.",
        ar: "إصلاح بلاغ QA: كانت بطاقة 'الإعلان المجاني الترحيبي' في الباقات تعرض 'متبقي 1 إعلان' ثابتة مهما كان الرصيد الفعلي. الآن تعرض freeAdsRemaining الحقيقي ('متبقي إعلان مجاني واحد' لواحد، 'متبقي N إعلانات' لغيره) ويختفي قسم المحفظة بالكامل عند صفر الرصيد وعدم وجود حصص باقات — بما يطابق رصيد الحساب ونشاطي.",
      },
      acceptanceCriteria: {
        en: [
          "The welcome free-ad card shows the account's real remaining count (singular wording for 1, plural otherwise) — never a hardcoded 1.",
          "With 0 free ads and no plan slots the whole 'محفظتك الإعلانية' section is hidden.",
          "Plan-tier rows keep rendering each tier's real remaining/total ads.",
        ],
        ar: [
          'بطاقة الإعلان المجاني الترحيبي تعرض العدد الحقيقي المتبقي (صيغة المفرد للواحد والجمع لغيره) — وليس رقماً ثابتاً.',
          "عند صفر إعلانات مجانية وعدم وجود حصص باقات يختفي قسم 'محفظتك الإعلانية' بالكامل.",
          'صفوف الباقات تستعرض رصيد كل باقة الحقيقي المتبقي من الإجمالي.',
        ],
      },
      testScenarios: {
        en: [
          "With a wallet of 3 free ads, الباقات shows 'متبقي 3 إعلانات' (not 1).",
          "With 1 free ad it shows 'متبقي إعلان مجاني واحد'.",
          "With 0 free ads and no slots the wallet section doesn't render at all.",
        ],
        ar: [
          "بمحفظة 3 إعلانات مجانية تعرض الباقات 'متبقي 3 إعلانات' (وليس 1).",
          "بإعلان مجاني واحد تعرض 'متبقي إعلان مجاني واحد'.",
          'بصفر إعلانات وبدون حصص لا يُعرض قسم المحفظة إطلاقاً.',
        ],
      },
      updatedIn: 'feat/company-more-edit-profile',
    },
    {
      id: 'mobile-activity-offers-tab-state',
      title: {
        en: 'My Activity → عروضي: clean empty state, no auth buttons, and no ads ⋮ menu',
        ar: 'نشاطي ← عروضي: حالة فارغة نظيفة بدون أزرار تسجيل، وبدون قائمة الإعلانات',
      },
      priority: 'P1',
      story: {
        en: "QA bug fix: the عروضي (price-quote requests) tab used the shared GuestEmptyState, so it always rendered 'إنشاء حساب' / 'تسجيل الدخول' buttons even though the tab is only reachable signed-in (guests get the ActivityGuestView instead). It now renders a neutral empty state (icon + title + description, no auth actions). Also, the header ⋮ on عروضي used to open the ADS options menu (اخفاء/حذف جميع الاعلانات — the delete-ad flow), which has no meaning for quote requests: the ⋮ button is hidden on عروضي and only appears on إعلاناتي and تنبيهاتي where their dropdown menus apply.",
        ar: "إصلاح بلاغ QA: كان تبويب عروضي (طلبات عروض السعر) يستخدم GuestEmptyState المشترك، فيعرض دائماً زرّي 'إنشاء حساب' / 'تسجيل الدخول' رغم أن التبويب لا يُفتح إلا مسجلاً (الزائر يرى ActivityGuestView بدلاً منه). الآن يعرض حالة فارغة محايدة (أيقونة + عنوان + وصف بدون أزرار تسجيل). كما أن زر ⋮ في الترويسة على عروضي كان يفتح قائمة الإعلانات (اخفاء/حذف جميع الاعلانات — فلو حذف الإعلان) بلا معنى لطلبات عرض السعر: زر ⋮ مخفي على عروضي ويظهر فقط على إعلاناتي وتنبيهاتي حيث تنطبق قائماهما المنسدلتان.",
      },
      acceptanceCriteria: {
        en: [
          "With no submitted requests, عروضي shows the icon, 'لا توجد طلبات بعد' and the description — no إنشاء حساب/تسجيل الدخول buttons (signed-in or otherwise).",
          'The header ⋮ button is hidden on عروضي; it appears on إعلاناتي (dropdown: اخفاء/اظهار جميع الاعلانات + حذف جميع الاعلانات → confirmation sheet) and تنبيهاتي (its own dropdown).',
          'The + button on عروضي still routes to add-alert.',
        ],
        ar: [
          "بدون طلبات مرسلة يعرض عروضي الأيقونة و'لا توجد طلبات بعد' والوصف — بدون زرّي إنشاء حساب/تسجيل الدخول (مسجلاً كان أم لا).",
          'زر ⋮ في الترويسة مخفي على عروضي؛ ويظهر على إعلاناتي (قائمة منسدلة: اخفاء/اظهار جميع الاعلانات + حذف جميع الاعلانات ← نافذة التأكيد) وتنبيهاتي (قائمتها الخاصة).',
          'زر + على عروضي لا يزال ينقل إلى إضافة تنبيه.',
        ],
      },
      testScenarios: {
        en: [
          'Signed-in with no requests, open نشاطي → عروضي — the empty state shows without auth buttons.',
          'Switch to إعلاناتي — the ⋮ appears and opens the dropdown; switch to عروضي — the ⋮ disappears.',
          'Tap + on عروضي — the add-alert flow opens.',
        ],
        ar: [
          'مسجلاً وبدون طلبات، افتح نشاطي ← عروضي — تظهر الحالة الفارغة بدون أزرار تسجيل.',
          'انتقل إلى إعلاناتي — يظهر ⋮ ويفتح القائمة؛ وانتقل إلى عروضي — يختفي ⋮.',
          'اضغط + على عروضي — يُفتح فلو إضافة تنبيه.',
        ],
      },
      updatedIn: 'feat/company-more-edit-profile',
    },
    {
      id: 'mobile-review-avatar-fallback',
      title: {
        en: 'Reviews: a reviewer without a picture shows the app logo, not a random photo',
        ar: 'التقييمات: المقيِّم بلا صورة تظهر له شعار التطبيق لا صورة عشوائية',
      },
      priority: 'P2',
      story: {
        en: 'QA bug fix: a review written by someone with no profile picture showed the same stock portrait of a stranger (the API substituted an Unsplash photo), so it looked like a different person wrote it. The reviews list now returns no avatar for such a reviewer and the app shows its own logo placeholder; a reviewer who has a picture (personal photo, or a company / office logo) shows it as before. Applies to the profile reviews tab and the reviews screen.',
        ar: 'إصلاح بلاغ QA: التقييم الذي يكتبه شخص بلا صورة شخصية كان يظهر بصورة شخص غريب نفسها (كانت الواجهة البرمجية تضع صورة Unsplash)، فيبدو كأن شخصاً آخر كتبه. الآن لا ترجع قائمة التقييمات صورة لهذا المقيِّم ويعرض التطبيق شعاره البديل؛ ومن له صورة (صورة شخصية أو شعار شركة/مكتب) تظهر كما كانت. ينطبق على تبويب التقييمات في الملف الشخصي وشاشة التقييمات.',
      },
      acceptanceCriteria: {
        en: [
          'The reviewer\'s name starts on the right, next to the avatar, for Latin and Arabic names.',
          'إبلاغ is not offered on your own reviews, from any profile of your account (GET reviews returns isMine; the server refuses such a report anyway). Other people\'s reviews still offer it.',
          'On a user\'s profile, الترتيب حسب is vertically centred on its icon.',
          'A review by an account with no picture shows the Buyootna logo in the avatar circle.',
          'A review by an account with a personal photo, or a company / office logo, shows that image.',
          "Two reviewers without pictures never show the same stranger's face.",
          'GET /reviews returns avatarUrl: null for a reviewer with no picture.',
        ],
        ar: [
          'يبدأ اسم المقيّم من اليمين بجانب الصورة، للأسماء اللاتينية والعربية.',
          'لا يظهر إبلاغ على تقييماتك، من أي ملف في حسابك (يعيد GET reviews الحقل isMine؛ والخادم يرفض هذا البلاغ أصلاً). وما زال يظهر على تقييمات الآخرين.',
          'في ملف المستخدم، الترتيب حسب في المنتصف رأسياً مع أيقونته.',
          'تقييم من حساب بلا صورة يعرض شعار بيوتنا داخل دائرة الصورة.',
          'تقييم من حساب له صورة شخصية أو شعار شركة/مكتب يعرض تلك الصورة.',
          'لا يظهر لمقيِّمين بلا صور وجه الغريب نفسه أبداً.',
          'GET /reviews يرجع avatarUrl: null للمقيِّم بلا صورة.',
        ],
      },
      testScenarios: {
        en: [
          'With an account that has no picture, rate a company and open its reviews — the new review shows the logo.',
          'Add a profile photo and rate another company — the review shows the photo.',
        ],
        ar: [
          'بحساب بلا صورة قيّم شركة وافتح تقييماتها — يظهر الشعار في التقييم الجديد.',
          'أضف صورة للملف الشخصي وقيّم شركة أخرى — تظهر الصورة في التقييم.',
        ],
      },
      updatedIn: 'fix/review-name-align',
    },
    {
      id: 'mobile-account-balance-history-rtl',
      title: {
        en: 'رصيد الحساب → سجل الاعلانات rows are right-aligned (RTL)',
        ar: 'صفوف سجل الاعلانات في رصيد الحساب محاذاة لليمين (RTL)',
      },
      priority: 'P2',
      story: {
        en: 'QA bug fix: the ad-package history on رصيد الحساب (and the full list behind عرض الكل) was laid out as if the screen were LTR — package name, status dot and expiry date sat on the left with the ID on the right, and the section title was on the left with عرض الكل on the right. The app forces RTL, so rows now start from the right: status dot + package name with the expiry date under it on the right, the ID on the left; the section header shows سجل الاعلانات on the right and عرض الكل on the left.',
        ar: 'إصلاح بلاغ QA: كان سجل الباقات في رصيد الحساب (والقائمة الكاملة خلف عرض الكل) مرتباً كأن الشاشة LTR — اسم الباقة ونقطة الحالة وتاريخ الانتهاء على اليسار والمعرّف على اليمين، وعنوان القسم على اليسار وعرض الكل على اليمين. التطبيق يفرض RTL، فأصبحت الصفوف تبدأ من اليمين: نقطة الحالة + اسم الباقة وتحته تاريخ الانتهاء على اليمين، والمعرّف على اليسار؛ وترويسة القسم تعرض سجل الاعلانات على اليمين وعرض الكل على اليسار.',
      },
      acceptanceCriteria: {
        en: [
          'On رصيد الحساب, each history row shows the status dot, package name and expiry date aligned to the right, and the ID (ID:XXXX) on the left.',
          'The section header shows سجل الاعلانات on the right and عرض الكل on the left.',
          'عرض الكل → سجل الاعلانات uses the same right-aligned row layout.',
        ],
        ar: [
          'في رصيد الحساب، يعرض كل صف في السجل نقطة الحالة واسم الباقة وتاريخ الانتهاء محاذاة لليمين، والمعرّف (ID:XXXX) على اليسار.',
          'ترويسة القسم تعرض سجل الاعلانات على اليمين وعرض الكل على اليسار.',
          'عرض الكل ← سجل الاعلانات يستخدم نفس تخطيط الصفوف المحاذى لليمين.',
        ],
      },
      testScenarios: {
        en: [
          'With purchased packages, open المزيد → رصيد الحساب — history rows and the section header read right-to-left.',
          'Tap عرض الكل — the full list rows are right-aligned too, including after toggling تصفية.',
        ],
        ar: [
          'مع باقات مشتراة، افتح المزيد ← رصيد الحساب — صفوف السجل وترويسة القسم تُقرأ من اليمين لليسار.',
          'اضغط عرض الكل — صفوف القائمة الكاملة محاذاة لليمين أيضاً، بما في ذلك بعد تبديل تصفية.',
        ],
      },
      updatedIn: 'feat/company-more-edit-profile',
    },
    {
      id: 'mobile-package-tiers-normal-gold-only',
      title: {
        en: 'Package balances show two tiers only: عادي and ذهبي (no فضي)',
        ar: 'أرصدة الباقات تعرض فئتين فقط: عادي وذهبي (بلا فضي)',
      },
      priority: 'P2',
      story: {
        en: 'QA bug fix: رصيد الحساب (and the package counts at the top of نشاطي ← إعلاناتي) showed three cards — عادي, فضي, ذهبي — although only two tiers are sold. Both now show عادي and ذهبي. Credits someone still holds from the retired silver tier are not lost: they are counted under ذهبي (the same featured pool republishing already uses). The office add-listing quota selector is unchanged.',
        ar: 'إصلاح بلاغ QA: كان رصيد الحساب (وعدادات الباقات أعلى نشاطي ← إعلاناتي) يعرض ثلاث بطاقات — عادي وفضي وذهبي — مع أن المباع فئتان فقط. الآن يعرضان عادي وذهبي. والأرصدة التي ما زالت لدى المستخدم من الفئة الفضية الملغاة لا تضيع: تُحتسب ضمن ذهبي (المجموعة المميزة نفسها التي تستخدمها إعادة النشر). ومحدد حصص المكتب عند إضافة إعلان كما هو.',
      },
      acceptanceCriteria: {
        en: [
          'رصيد الحساب shows two cards: عادي and ذهبي; there is no فضي card.',
          'نشاطي ← إعلاناتي shows the same two package counts.',
          'An account with 2 gold and 4 leftover silver credits shows 6 under ذهبي.',
          "The two tiers' regular (عادي) count is unchanged.",
        ],
        ar: [
          'رصيد الحساب يعرض بطاقتين: عادي وذهبي؛ ولا توجد بطاقة فضي.',
          'نشاطي ← إعلاناتي يعرض عدادي الباقات نفسيهما.',
          'حساب فيه 2 ذهبي و4 أرصدة فضية متبقية يعرض 6 تحت ذهبي.',
          'عدد عادي لا يتغير.',
        ],
      },
      testScenarios: {
        en: [
          'Open رصيد الحساب and نشاطي — only عادي and ذهبي appear.',
          'With a wallet holding 2 gold + 4 silver, ذهبي reads 6 on both screens.',
        ],
        ar: [
          'افتح رصيد الحساب ونشاطي — يظهر عادي وذهبي فقط.',
          'بمحفظة فيها 2 ذهبي + 4 فضي يظهر ذهبي 6 في الشاشتين.',
        ],
      },
      updatedIn: 'fix/hide-silver-package',
    },
    {
      id: 'mobile-account-balance-figma',
      title: {
        en: 'رصيد الحساب as Figma: free-ad card, مجاني / باقة اساسية / باقة ذهبية, white history cards, buttons under the list',
        ar: 'رصيد الحساب كما في فيجما: بطاقة الإعلان المجاني، مجاني / باقة اساسية / باقة ذهبية، بطاقات سجل بيضاء، والأزرار تحت القائمة',
      },
      priority: 'P2',
      story: {
        en: "رصيد الحساب (person and office, Figma 10634:93343 empty and 10634:93463 with bundles) is redrawn: a light grey page; the intro line; «أعلن عن عقارك مجاناً» while free ads are left; three cards side by side, «مجاني» (light green, the free ads left) on the right, «باقة اساسية» (light blue) in the middle and «باقة ذهبية» (orange-to-yellow) on the left, each with its label and count on one line (leftover silver credits still count as ذهبية); «سجل الاعلانات» with «عرض الكل» and the last three bundles as white cards (green dot when active, red when ended, ID on the left); then «إضافة إعلان» (navy) and «استعرض الباقات» (gold outline) under the list instead of pinned to the bottom. With no bundles only a navy «استعرض الباقات» shows. Dates use western digits: an active bundle reads «تاريخ الانتهاء: 12 يوليو 2027», an ended one «12 مارس ← 12 أكتوبر 2027» (the API now also sends expiresAt; older APIs fall back to their text). The «عرض الكل» list shows the same cards on a grey page.",
        ar: "أعيد رسم رصيد الحساب (للفرد والمكتب، فيجما 10634:93343 فارغ و10634:93463 مع باقات): صفحة رمادية فاتحة؛ سطر التعريف؛ «أعلن عن عقارك مجاناً» ما دامت هناك إعلانات مجانية؛ ثلاث بطاقات متجاورة، «مجاني» (أخضر فاتح، الإعلانات المجانية المتبقية) على اليمين و«باقة اساسية» (أزرق فاتح) في الوسط و«باقة ذهبية» (برتقالي إلى أصفر) على اليسار، في كل منها الاسم والعدد في سطر واحد (الأرصدة الفضية المتبقية ما زالت تُحتسب ذهبية)؛ «سجل الاعلانات» مع «عرض الكل» وآخر ثلاث باقات كبطاقات بيضاء (نقطة خضراء للنشطة وحمراء للمنتهية، والمعرّف على اليسار)؛ ثم «إضافة إعلان» (كحلي) و«استعرض الباقات» (إطار ذهبي) تحت القائمة بدل تثبيتهما أسفل الشاشة. بلا باقات يظهر «استعرض الباقات» كحلي فقط. التواريخ بالأرقام الإنجليزية: الباقة النشطة «تاريخ الانتهاء: 12 يوليو 2027» والمنتهية «12 مارس ← 12 أكتوبر 2027» (يرسل الـ API الآن expiresAt أيضاً، ومع API أقدم يُعرض نصه). وقائمة «عرض الكل» تعرض البطاقات نفسها على صفحة رمادية.",
      },
      acceptanceCriteria: {
        en: [
          'The page is light grey; the header is the back arrow on the right and «رصيد الحساب» centred.',
          '«مجاني» (light green) on the right, «باقة اساسية» (light blue), «باقة ذهبية» (orange-yellow) on the left, label and number on one line; «أعلن عن عقارك مجاناً» above them only while free ads are left.',
          'History rows are white cards: dot + name + date on the right, ID on the left; green dot active, red ended.',
          'Active: «تاريخ الانتهاء: <day month year>»; ended: «<day month> ← <day month year>»; western digits.',
          'With history: «إضافة إعلان» navy then «استعرض الباقات» gold outline, right under the list. Without: one navy «استعرض الباقات», no history.',
        ],
        ar: [
          'الصفحة رمادية فاتحة؛ الترويسة سهم الرجوع يميناً و«رصيد الحساب» في الوسط.',
          '«مجاني» (أخضر فاتح) يميناً ثم «باقة اساسية» (أزرق فاتح) ثم «باقة ذهبية» (برتقالي أصفر) يساراً، الاسم والرقم في سطر واحد؛ و«أعلن عن عقارك مجاناً» فوقها فقط ما دامت هناك إعلانات مجانية.',
          'صفوف السجل بطاقات بيضاء: النقطة والاسم والتاريخ يميناً والمعرّف يساراً؛ نقطة خضراء للنشطة وحمراء للمنتهية.',
          'النشطة: «تاريخ الانتهاء: <يوم شهر سنة>»؛ المنتهية: «<يوم شهر> ← <يوم شهر سنة>»؛ بالأرقام الإنجليزية.',
          'مع سجل: «إضافة إعلان» كحلي ثم «استعرض الباقات» بإطار ذهبي، مباشرة تحت القائمة. بدونه: «استعرض الباقات» كحلي واحد بلا سجل.',
        ],
      },
      testScenarios: {
        en: [
          'A new account with its free ad: «أعلن عن عقارك مجاناً», مجاني 1, اساسية 0, ذهبية 0 and only «استعرض الباقات».',
          'An account with an active and an ended bundle: check the cards, dots, dates and both buttons; «عرض الكل» opens the full list with the same cards.',
          'Repeat from an office account (المزيد → رصيد الحساب).',
        ],
        ar: [
          'حساب جديد بإعلانه المجاني: «أعلن عن عقارك مجاناً» ومجاني 1 واساسية 0 وذهبية 0 و«استعرض الباقات» فقط.',
          'حساب فيه باقة نشطة وأخرى منتهية: تحقق من البطاقات والنقاط والتواريخ والزرين؛ و«عرض الكل» يفتح القائمة الكاملة بالبطاقات نفسها.',
          'كرر من حساب مكتب (المزيد ← رصيد الحساب).',
        ],
      },
      updatedIn: 'hotfix/account-balance-figma',
    },
    {
      id: 'mobile-activity-filter-sheet-autofill',
      title: {
        en: "My Activity: تصفية البحث opens a filter sheet; free-text/number fields don't offer email/password autofill",
        ar: 'نشاطي: تصفية البحث تفتح نافذة تصفية؛ وحقول النص/الأرقام لا تقترح البريد/كلمة المرور',
      },
      priority: 'P2',
      story: {
        en: "QA bug fixes: (1) the تصفية البحث (filter) button next to الترتيب حسب on نشاطي had no UI — it silently toggled between الكل and نشطة. It now opens a 'تصفية البحث' bottom sheet that filters by deal type, per the Figma sheet: الكل / البيع / الايجار / البدل (the status pills الكل / نشطة / مميزة / مسودة / مؤرشفة stay on the screen, combine with it, and count only the picked deal type); the button shows a dot while a deal type other than الكل is applied, and it is hidden on عروضي and تنبيهاتي, which have no filters. (2) The 'سبب اخر' reason box in the delete-ad flow and the price/area inputs in Add Alert opened the OS autofill bar with saved email/password suggestions, as if they were login fields; they're now marked as plain fields so autofill stays out.",
        ar: "إصلاح بلاغات QA: (1) زر تصفية البحث بجوار الترتيب حسب في نشاطي لم يكن له أي واجهة — كان يبدّل بصمت بين الكل ونشطة. الآن يفتح نافذة 'تصفية البحث' تصفّي حسب نوع الإعلان كما في تصميم فيجما: الكل / البيع / الايجار / البدل (وتبقى أزرار الحالة الكل / نشطة / مميزة / مسودة / مؤرشفة على الشاشة وتعمل معها وتحسب نوع الإعلان المختار فقط)؛ ويظهر على الزر نقطة عند اختيار نوع غير الكل، ويُخفى في عروضي وتنبيهاتي لعدم وجود فلاتر فيهما. (2) خانة 'سبب اخر' في فلو حذف الإعلان وحقول السعر/المساحة في إضافة تنبيه كانت تفتح شريط الملء التلقائي باقتراحات البريد/كلمة المرور المحفوظة كأنها حقول تسجيل دخول؛ الآن معرّفة كحقول عادية فلا يظهر الملء التلقائي.",
      },
      acceptanceCriteria: {
        en: [
          "On اعلاناتي, tapping the filter button opens 'تصفية البحث' with الكل / البيع / الايجار / البدل; picking one shows only that deal type, and the status pills' counts follow it.",
          "A dot shows on the filter button while the deal type isn't الكل.",
          "The filter button doesn't appear on تنبيهاتي; عروضي has its own (see its story).",
          "Typing a 'سبب اخر' delete reason, or a price/area in Add Alert, shows no email/password autofill suggestions (iOS and Android).",
        ],
        ar: [
          "في اعلاناتي، الضغط على زر التصفية يفتح 'تصفية البحث' بخيارات الكل / البيع / الايجار / البدل؛ واختيار أحدها يعرض ذلك النوع فقط وتتبعه أعداد أزرار الحالة.",
          'تظهر نقطة على زر التصفية طالما نوع الإعلان ليس الكل.',
          'زر التصفية لا يظهر في تنبيهاتي؛ ولعروضي تصفيتها الخاصة (انظر قصتها).',
          "كتابة سبب حذف 'سبب اخر'، أو سعر/مساحة في إضافة تنبيه، لا تُظهر اقتراحات البريد/كلمة المرور (iOS وAndroid).",
        ],
      },
      testScenarios: {
        en: [
          'Open نشاطي → اعلاناتي, tap the filter button, pick الايجار — only rent ads show, the pills count rent ads only, and the button has a dot; tap مؤرشفة — only archived rent ads; pick الكل in the sheet — the dot disappears.',
          'Switch to عروضي and تنبيهاتي — only the sort button remains.',
          'Delete an ad → choose سبب اخر → tap the text box — no saved-login suggestions; same for السعر/المساحة in Add Alert.',
        ],
        ar: [
          'افتح نشاطي ← اعلاناتي، اضغط زر التصفية واختر الايجار — تظهر إعلانات الإيجار فقط وتحسب الأزرار الإيجار فقط ويظهر على الزر نقطة؛ اضغط مؤرشفة — إعلانات الإيجار المؤرشفة فقط؛ اختر الكل في النافذة — تختفي النقطة.',
          'انتقل إلى عروضي وتنبيهاتي — يبقى زر الترتيب فقط.',
          'احذف إعلاناً ← اختر سبب اخر ← اضغط خانة النص — لا تظهر اقتراحات تسجيل الدخول المحفوظة؛ وكذلك السعر/المساحة في إضافة تنبيه.',
        ],
      },
      updatedIn: 'fix/activity-ads-deal-filter',
    },
    {
      id: 'mobile-activity-offers-status-tabs',
      title: {
        en: 'عروضي: status tabs with counts, and a card per status',
        ar: 'عروضي: تبويبات الحالة بالأعداد وبطاقة لكل حالة',
      },
      priority: 'P1',
      story: {
        en: "The عروضي tab lists the price-quote requests you sent, split by status with pills that show their counts: قيد الانتظار, تم الرد, المقبولة, مرفوضة (قيد الانتظار is the default). A pending / replied / rejected card shows 'طلب رقم #…', the title and either the company it was sent to or '{n} عروض'. An accepted card shows the executing company (logo, name, verified tick, specialty) with a chat button. Under مرفوضة a note says rejected requests disappear after 30 days, and the API stops returning them after that. The cards are no longer the company-side cards with الرد / التفاصيل buttons.",
        ar: "يعرض تبويب عروضي طلبات عروض السعر التي أرسلتها، مقسّمة حسب الحالة بأزرار تعرض أعدادها: قيد الانتظار، تم الرد، المقبولة، مرفوضة (قيد الانتظار هو الافتراضي). بطاقة الطلب قيد الانتظار / تم الرد / المرفوض تعرض 'طلب رقم #…' والعنوان ثم الشركة المرسل إليها أو '{n} عروض'. وبطاقة المقبول تعرض الشركة المنفذة (الشعار والاسم وعلامة التوثيق والتخصص) مع زر محادثة. وتحت مرفوضة تظهر ملاحظة أن الطلبات المرفوضة تختفي بعد 30 يوم، وتتوقف الواجهة البرمجية عن إرجاعها بعدها. ولم تعد البطاقات هي بطاقات جهة الشركة بزرّي الرد / التفاصيل.",
      },
      acceptanceCriteria: {
        en: [
          'Four pills show with counts that match the list; tapping one filters the cards to that status.',
          "A directed request shows the company name under its title; a public one shows '{n} عروض' (0 when none).",
          "An accepted request shows الشركة المنفذة with the company's logo, name, verified tick and specialty; the chat button opens a conversation with that company.",
          "Under مرفوضة the note 'الطلبات المرفوضة تختفي بعد 30 يوم' shows, and a request rejected more than 30 days ago is not listed.",
          'There are no الرد / التفاصيل buttons on these cards.',
        ],
        ar: [
          'تظهر أربعة أزرار بأعداد تطابق القائمة؛ والضغط على أحدها يفلتر البطاقات حسب تلك الحالة.',
          "الطلب الموجه يعرض اسم الشركة تحت العنوان؛ والعام يعرض '{n} عروض' (0 عند عدم وجودها).",
          'الطلب المقبول يعرض الشركة المنفذة بشعارها واسمها وعلامة التوثيق وتخصصها؛ وزر المحادثة يفتح محادثة مع تلك الشركة.',
          "تحت مرفوضة تظهر ملاحظة 'الطلبات المرفوضة تختفي بعد 30 يوم'، ولا يُعرض طلب رُفض منذ أكثر من 30 يوم.",
          'لا توجد أزرار الرد / التفاصيل في هذه البطاقات.',
        ],
      },
      testScenarios: {
        en: [
          'Open نشاطي → عروضي with 3 pending, 2 replied, 2 accepted, 2 rejected requests — the pills read (3) (2) (2) (2) and each filters its cards.',
          'Open المقبولة, tap the chat button on a card — a chat with that company opens.',
          'Open مرفوضة — the 30-day note is visible.',
        ],
        ar: [
          'افتح نشاطي ← عروضي بوجود 3 قيد الانتظار و2 تم الرد و2 مقبول و2 مرفوض — تظهر الأعداد (3) (2) (2) (2) ويفلتر كل زر بطاقاته.',
          'افتح المقبولة واضغط زر المحادثة في بطاقة — تفتح محادثة مع تلك الشركة.',
          'افتح مرفوضة — تظهر ملاحظة الـ 30 يوم.',
        ],
      },
      updatedIn: 'feat/activity-offers-status-tabs',
    },
    {
      id: 'mobile-activity-offers-actions',
      title: {
        en: 'عروضي: sort, service filter, delete all, and accept / reject / delete a request',
        ar: 'عروضي: الترتيب وتصفية الخدمة وحذف الكل وقبول/رفض/حذف الطلب',
      },
      priority: 'P1',
      story: {
        en: "On عروضي the sort button opens 'الترتيب حسب' (الكل / الأحدث أولاً / الأقدم أولاً) and the filter button opens 'تصفية البحث' (الكل, then a checkbox per service the user asked for). The header ⋮ opens a dropdown with 'حذف جميع العروض', which asks 'هل أنت متأكد من حذف جميع عروضك؟' and, on 'حذف العروض', deletes every request the user sent (DELETE /company-requests/me) and shows 'تم حذف جميع عروضك بنجاح.'. In a request's details, the trash icon asks to delete that request (DELETE /company-requests/:id); on a replied request 'قبول العرض' asks 'هل انت متأكد من قبول العرض ؟' and on 'تأكيد القبول' accepts it (PATCH …/accept-offer) with the toast 'تم قبول العرض بنجاح'; 'رفض العرض' asks to confirm and rejects it (PATCH …/reject-offer). Only the requester can do any of these, and accept / reject only work on a replied request that has a company. Toasts now follow the Figma style (green border, 8px radius).",
        ar: "في عروضي يفتح زر الترتيب 'الترتيب حسب' (الكل / الأحدث أولاً / الأقدم أولاً) ويفتح زر التصفية 'تصفية البحث' (الكل ثم خانة لكل خدمة طلبها المستخدم). ويفتح زر ⋮ في الأعلى قائمة فيها 'حذف جميع العروض' تسأل 'هل أنت متأكد من حذف جميع عروضك؟' وعند 'حذف العروض' تحذف كل الطلبات التي أرسلها المستخدم (DELETE /company-requests/me) وتظهر 'تم حذف جميع عروضك بنجاح.'. وفي تفاصيل الطلب تطلب أيقونة السلة تأكيد حذف الطلب (DELETE /company-requests/:id)؛ وفي الطلب المردود عليه يسأل 'قبول العرض' 'هل انت متأكد من قبول العرض ؟' وعند 'تأكيد القبول' يقبله (PATCH …/accept-offer) مع رسالة 'تم قبول العرض بنجاح'؛ و'رفض العرض' يطلب التأكيد ثم يرفضه (PATCH …/reject-offer). صاحب الطلب فقط يستطيع أياً من هذه، ولا يعمل القبول/الرفض إلا على طلب تم الرد عليه وله شركة. والإشعارات المنبثقة صارت بنمط Figma (حد أخضر وزاوية 8).",
      },
      acceptanceCriteria: {
        en: [
          'Sort الأحدث أولاً / الأقدم أولاً reorders the cards of the active status pill by date; الكل keeps the default order.',
          "The filter lists only the services present in the user's requests; ticking some shows only those; الكل clears them; the filter button shows the active mark while any is ticked.",
          "'حذف جميع العروض' → confirm 'حذف العروض' removes every request, the tab becomes empty and the green toast shows; 'تراجع' changes nothing.",
          'Trash in the details deletes only that request and returns to the list; it is hidden for accepted and rejected requests.',
          'قبول العرض → تأكيد القبول: the request becomes مقبول and the toast shows; رفض العرض → confirm: it becomes مرفوضة.',
          'Another account calling these endpoints gets 404; accepting a request that is not replied gets 409.',
        ],
        ar: [
          'ترتيب الأحدث أولاً / الأقدم أولاً يعيد ترتيب بطاقات حالة الزر النشط حسب التاريخ؛ والكل يبقي الترتيب الافتراضي.',
          'تعرض التصفية الخدمات الموجودة في طلبات المستخدم فقط؛ وتحديد بعضها يعرض طلباتها فقط؛ والكل يمسحها؛ ويظهر على زر التصفية علامة النشاط ما دام شيء محدداً.',
          "'حذف جميع العروض' ← تأكيد 'حذف العروض' يحذف كل الطلبات ويصبح التبويب فارغاً وتظهر الرسالة الخضراء؛ و'تراجع' لا يغيّر شيئاً.",
          'السلة في التفاصيل تحذف هذا الطلب فقط وتعود للقائمة؛ وتختفي في الطلبات المقبولة والمرفوضة.',
          'قبول العرض ← تأكيد القبول: يصبح الطلب مقبولاً وتظهر الرسالة؛ ورفض العرض ← تأكيد: يصبح مرفوضاً.',
          'حساب آخر يستدعي هذه المسارات يحصل على 404؛ وقبول طلب لم يُرد عليه يعطي 409.',
        ],
      },
      testScenarios: {
        en: [
          'With 3 pending requests of two services, open the filter, tick one service — only its requests remain; clear with الكل.',
          'Open the ⋮ menu → حذف جميع العروض → حذف العروض — all requests disappear and the toast shows.',
          'Open a replied directed request → قبول العرض → تأكيد القبول — it moves to المقبولة and the toast shows.',
          'Open a pending request → trash → تأكيد الحذف — it is gone from the list.',
        ],
        ar: [
          'بوجود 3 طلبات قيد الانتظار من خدمتين افتح التصفية وحدد خدمة — تبقى طلباتها فقط؛ وامسحها بـ الكل.',
          'افتح قائمة ⋮ ← حذف جميع العروض ← حذف العروض — تختفي كل الطلبات وتظهر الرسالة.',
          'افتح طلباً موجهاً تم الرد عليه ← قبول العرض ← تأكيد القبول — ينتقل إلى المقبولة وتظهر الرسالة.',
          'افتح طلباً قيد الانتظار ← السلة ← تأكيد الحذف — يختفي من القائمة.',
        ],
      },
      updatedIn: 'feat/activity-offers-status-tabs',
    },
    {
      id: 'mobile-favorites-loading-skeleton',
      title: {
        en: "المفضلة: loading placeholders match each tab's cards",
        ar: 'المفضلة: عناصر التحميل تشبه بطاقات كل تبويب',
      },
      priority: 'P2',
      story: {
        en: "QA bug fix: while المفضلة loaded, its placeholders were the home slider's property cards (75% of the screen wide, pushed off to one side) on every tab, and the header already said 'لا توجد عناصر محفوظة'. Now each tab shows full-width placeholders shaped like its own cards — the compact property card, the company card, the office card — and the header shows a small placeholder instead of a count until the list has loaded.",
        ar: "إصلاح بلاغ QA: أثناء تحميل المفضلة كانت عناصر التحميل بطاقات عقارات سلايدر الرئيسية (بعرض 75% من الشاشة ومنحرفة إلى جانب) في كل تبويب، وكان العنوان يقول 'لا توجد عناصر محفوظة' من البداية. الآن يعرض كل تبويب عناصر تحميل بعرض كامل على شكل بطاقاته — بطاقة العقار المدمجة وبطاقة الشركة وبطاقة المكتب — ويعرض العنوان عنصراً صغيراً بدل العدد حتى تُحمَّل القائمة.",
      },
      acceptanceCriteria: {
        en: [
          "On عقارات, شركات and مكاتب the placeholders span the list's full width and look like that tab's cards.",
          "While loading, the line next to الترتيب حسب shows a placeholder, never 'لا توجد عناصر محفوظة'.",
          'Once loaded, the real cards (or the empty state) replace the placeholders and the count appears.',
        ],
        ar: [
          'في عقارات وشركات ومكاتب تمتد عناصر التحميل بعرض القائمة كله وتشبه بطاقات ذلك التبويب.',
          "أثناء التحميل يظهر بجانب الترتيب حسب عنصر تحميل ولا تظهر 'لا توجد عناصر محفوظة' أبداً.",
          'بعد التحميل تحل البطاقات الحقيقية (أو الحالة الفارغة) محل العناصر ويظهر العدد.',
        ],
      },
      testScenarios: {
        en: [
          'Open المفضلة on a slow connection and switch between the three tabs — each shows full-width placeholders of its own shape.',
        ],
        ar: [
          'افتح المفضلة باتصال بطيء وبدّل بين التبويبات الثلاثة — يعرض كل منها عناصر تحميل بعرض كامل وبشكله.',
        ],
      },
      updatedIn: 'fix/favorites-skeleton',
    },
    {
      id: 'mobile-activity-package-balance',
      title: {
        en: 'My Activity shows the remaining ads from purchased packages',
        ar: 'نشاطي يعرض الإعلانات المتبقية من الباقات المشتراة',
      },
      priority: 'P1',
      story: {
        en: "QA bug fix: after buying an ad package, رصيد الحساب showed the remaining ads but نشاطي → إعلاناتي never did. My Activity decided between the free-quota banner and the عادي / فضي / ذهبي counters from /users/me's hasSubscription/subscription, which the API still returns as a placeholder (hardcoded 5/12/1, only for test emails/company/office). It now reads the real wallet (GET /plans/wallet balanceCounts — the same numbers as رصيد الحساب): with any remaining package ads it shows the three counters with the real per-tier remaining counts; with none it falls back to the free-quota banner. If the wallet request fails the ad list still loads with the free-quota banner. The republish sheet's fallback credit counts use the same real numbers.",
        ar: 'إصلاح بلاغ QA: بعد شراء باقة إعلانات كان رصيد الحساب يعرض الإعلانات المتبقية بينما لم يعرضها نشاطي ← إعلاناتي أبداً. كان نشاطي يختار بين شريط الإعلان المجاني وعدادات عادي / فضي / ذهبي بناءً على hasSubscription/subscription من /users/me، والتي لا تزال الواجهة الخلفية ترجعها كقيمة مؤقتة (5/12/1 ثابتة، لحسابات الاختبار/الشركات/المكاتب فقط). الآن يقرأ المحفظة الحقيقية (GET /plans/wallet balanceCounts — نفس أرقام رصيد الحساب): عند وجود إعلانات متبقية في أي باقة تظهر العدادات الثلاثة بالأرقام الحقيقية لكل فئة؛ وعند عدم وجودها يظهر شريط الإعلان المجاني. وإذا فشل طلب المحفظة تُحمّل قائمة الإعلانات مع شريط الإعلان المجاني. كما تستخدم أعداد الرصيد الاحتياطية في نافذة إعادة النشر نفس الأرقام الحقيقية.',
      },
      acceptanceCriteria: {
        en: [
          "With a purchased package that has ads remaining, نشاطي → إعلاناتي shows the عادي / فضي / ذهبي counters, and each equals the same tier's number on رصيد الحساب.",
          'With no remaining package ads and a free ad left, the free-quota banner shows instead (with the real free-ad count).',
          'With no remaining package ads and no free ad left, the banner is gone and only the اشتر باقة إعلانات button stays.',
          'No placeholder numbers (1 / 12 / 5) ever appear.',
          'Counters update after publishing with a package credit, on returning to نشاطي.',
        ],
        ar: [
          'مع باقة مشتراة بها إعلانات متبقية، يعرض نشاطي ← إعلاناتي عدادات عادي / فضي / ذهبي، وكل منها يساوي رقم نفس الفئة في رصيد الحساب.',
          'بدون إعلانات متبقية في الباقات ومع إعلان مجاني متبقٍ يظهر شريط الإعلان المجاني بدلاً منها (بعدد الإعلانات المجانية الحقيقي).',
          'بدون إعلانات متبقية في الباقات وبلا إعلان مجاني، يختفي الشريط ويبقى زر اشتر باقة إعلانات فقط.',
          'لا تظهر أبداً أرقام مؤقتة (1 / 12 / 5).',
          'تتحدّث العدادات بعد النشر برصيد باقة، عند العودة إلى نشاطي.',
        ],
      },
      testScenarios: {
        en: [
          'Buy a silver package (or use an account that has one), open رصيد الحساب and note the counts, then open نشاطي — the same counts show.',
          'Publish an ad with that package, return to نشاطي — the فضي counter dropped by one.',
          'With an account that has never bought a package — the free-quota banner shows, no counters.',
        ],
        ar: [
          'اشترِ باقة فضية (أو استخدم حساباً لديه واحدة)، افتح رصيد الحساب ودوّن الأرقام، ثم افتح نشاطي — تظهر نفس الأرقام.',
          'انشر إعلاناً بتلك الباقة وارجع إلى نشاطي — نقص عداد فضي بواحد.',
          'بحساب لم يشترِ باقة من قبل — يظهر شريط الإعلان المجاني بدون عدادات.',
        ],
      },
      updatedIn: 'fix/activity-hide-empty-free-banner',
    },
    {
      id: 'mobile-required-optional-field-marks',
      title: {
        en: 'Add Alert and Request a Quote mark required fields with * and optional ones with (اختياري)',
        ar: 'إضافة تنبيه وطلب عرض سعر: * للحقول الإلزامية و(اختياري) للاختيارية',
      },
      priority: 'P2',
      story: {
        en: "QA bug fix: nothing told the user which fields had to be filled before pressing send. Required fields now carry a red * after their label and optional ones '(اختياري)'. Add Alert (real estate and auctions): المحافظة is required; المنطقة, فئة العقار, price / rent / area, rooms / baths / floors, years, المزايا and both dates are optional. Request a Quote (the screen and a company's quote sheet): the service (مجال التخصص / نوع الطلب in the sheet), العنوان and وصف are required; نوع الطلب (screen), نطاق السعر and مرفقات are optional. The description is now checked before sending (the API rejects an empty one), with 'يرجى كتابة وصف الطلب'.",
        ar: "إصلاح بلاغ QA: لم يكن هناك ما يخبر المستخدم أي الحقول يجب ملؤها قبل الإرسال. الآن تحمل الحقول الإلزامية * أحمر بعد عنوانها والاختيارية '(اختياري)'. إضافة تنبيه (عقارات ومزادات): المحافظة إلزامية؛ والمنطقة وفئة العقار والسعر/الإيجار/المساحة والغرف/الحمامات/الأدوار والسنوات والمزايا والتاريخان اختيارية. طلب عرض سعر (الشاشة ونافذة الشركة): الخدمة (مجال التخصص / نوع الطلب في النافذة) والعنوان والوصف إلزامية؛ ونوع الطلب (في الشاشة) ونطاق السعر والمرفقات اختيارية. والوصف يُفحص قبل الإرسال (الواجهة البرمجية ترفض الوصف الفارغ) برسالة 'يرجى كتابة وصف الطلب'.",
      },
      acceptanceCriteria: {
        en: [
          'Add Alert → عقارات: المحافظة shows *; المنطقة, فئة العقار, السعر, المساحة and المزايا show (اختياري); exchange shows the rooms, baths, floors and years as optional.',
          'Add Alert → مزادات: المحافظة shows *; المنطقة, فئة العقار, التاريخ من and التاريخ الى show (اختياري).',
          'Request a Quote (screen and company sheet): the service, العنوان and وصف show *; نطاق السعر and مرفقات show (اختياري).',
          "Sending a quote with an empty description shows 'يرجى كتابة وصف الطلب' and sends nothing.",
          'Search / listing filters that reuse these fields are unchanged (no marks).',
        ],
        ar: [
          'إضافة تنبيه ← عقارات: المحافظة عليها *؛ والمنطقة وفئة العقار والسعر والمساحة والمزايا عليها (اختياري)؛ وفي التبادل الغرف والحمامات والأدوار والسنوات اختيارية.',
          'إضافة تنبيه ← مزادات: المحافظة عليها *؛ والمنطقة وفئة العقار والتاريخ من والتاريخ الى عليها (اختياري).',
          'طلب عرض سعر (الشاشة ونافذة الشركة): الخدمة والعنوان ووصف عليها *؛ ونطاق السعر ومرفقات عليها (اختياري).',
          "إرسال طلب بوصف فارغ يعرض 'يرجى كتابة وصف الطلب' ولا يرسل شيئاً.",
          'فلاتر البحث والإعلانات التي تعيد استخدام هذه الحقول لم تتغير (بلا علامات).',
        ],
      },
      testScenarios: {
        en: [
          'Open Add Alert on each tab and check the labels as above, then tap create with nothing chosen — the governorate message appears.',
          "Open Request a Quote, fill everything but the description and send — 'يرجى كتابة وصف الطلب' appears.",
        ],
        ar: [
          'افتح إضافة تنبيه في كل تبويب وافحص العناوين كما أعلاه، ثم اضغط إنشاء دون اختيار — تظهر رسالة المحافظة.',
          "افتح طلب عرض سعر واملأ كل شيء عدا الوصف وأرسل — تظهر 'يرجى كتابة وصف الطلب'.",
        ],
      },
      updatedIn: 'fix/form-required-optional-labels',
    },
    {
      id: 'mobile-companies-search-filter-sort',
      title: {
        en: 'شركات tab: search keeps the keyboard, تصفية البحث + الترتيب حسب sheets, dimmed طلب عرض سعر sheet',
        ar: 'تبويب الشركات: البحث لا يغلق الكيبورد، ونافذتا تصفية البحث والترتيب حسب، ونافذة طلب عرض سعر بخلفية داكنة',
      },
      priority: 'P1',
      story: {
        en: "QA bug fixes on the شركات tab: (1) typing in 'ابحث باسم الشركة' closed the keyboard after every letter — the list header was rebuilt as a new component on each keystroke, remounting the input. (2) The row next to the search box now has the two icons from the design: تصفية البحث opens the company category sheet (الكل + categories, عرض النتائج / إعادة التعيين), and الترتيب حسب opens a sort sheet (الكل / الأعلى تقييماً / الأقل تقييماً / الأكثر مشاريعاً). Previously the single icon pushed the property search screen full-screen with the property (بيع/ايجار/بدل) filter sheet on top. (3) The طلب عرض سعر sheet now has the same dimmed backdrop as the app's other sheets, so it reads as a bottom sheet. API: GET /users/companies accepts sort=NEWEST|RATING_DESC|RATING_ASC|PROJECTS_DESC (default NEWEST = newest first; rating sorts break ties by review count).",
        ar: "إصلاح بلاغات QA في تبويب الشركات: (1) الكتابة في 'ابحث باسم الشركة' كانت تغلق الكيبورد بعد كل حرف — كانت ترويسة القائمة تُبنى كمكوّن جديد مع كل ضغطة فيُعاد تركيب الحقل. (2) بجوار خانة البحث أصبحت هناك الأيقونتان حسب التصميم: تصفية البحث تفتح نافذة تصنيفات الشركات (الكل + التصنيفات، عرض النتائج / إعادة التعيين)، والترتيب حسب تفتح نافذة ترتيب (الكل / الأعلى تقييماً / الأقل تقييماً / الأكثر مشاريعاً). سابقاً كانت الأيقونة الوحيدة تفتح شاشة بحث العقارات بملء الشاشة وفوقها فلتر العقارات (بيع/ايجار/بدل). (3) نافذة طلب عرض سعر أصبحت بخلفية داكنة مثل باقي النوافذ في التطبيق لتظهر كنافذة سفلية. API: يقبل GET /users/companies المعامل sort=NEWEST|RATING_DESC|RATING_ASC|PROJECTS_DESC (الافتراضي NEWEST = الأحدث أولاً؛ ترتيب التقييم يفصل التعادل بعدد المراجعات).",
      },
      acceptanceCriteria: {
        en: [
          'Typing a full company name in the search box keeps the keyboard open; results update after a short pause.',
          'The تصفية البحث icon (and the التصنيف row) opens the Figma "services filters" sheet: التخصص, نوع الخدمة, المحافظة and المنطقة, each picked from a list like the governorate and area (several allowed). عرض النتائج is grey until something changes, then filters the list (specialty, category and location sent to the API; picked areas narrow further than their governorates); إعادة التعيين clears the picks. The icon shows a dot while a filter is applied.',
          'The الترتيب حسب icon opens الكل / الأعلى تقييماً / الأقل تقييماً / الأكثر مشاريعاً; each reorders the whole list, also across pages.',
          'طلب عرض سعر opens as a bottom sheet over a dimmed background.',
          "The chat button opens a chat with the company itself, even when the company's owner also has an individual profile (it used to reach that individual).",
        ],
        ar: [
          'كتابة اسم شركة كامل في خانة البحث تُبقي الكيبورد مفتوحاً؛ وتتحدّث النتائج بعد توقف قصير.',
          'أيقونة تصفية البحث (وصف التصنيف) تفتح نافذة الفلاتر حسب تصميم فيجما: التخصص ونوع الخدمة والمحافظة والمنطقة، ويُختار كل منها من قائمة مثل المحافظة والمنطقة (ويمكن اختيار أكثر من واحد). زر عرض النتائج رمادي حتى يتغير شيء ثم يصفّي القائمة (يُرسل التخصص والتصنيف والموقع للـ API؛ والمناطق المختارة أضيق من محافظاتها)؛ وإعادة التعيين تمسح الاختيارات. وتظهر على الأيقونة نقطة ما دام فلتر مطبقاً.',
          'أيقونة الترتيب حسب تفتح الكل / الأعلى تقييماً / الأقل تقييماً / الأكثر مشاريعاً؛ وكل خيار يعيد ترتيب القائمة كاملة عبر الصفحات أيضاً.',
          'طلب عرض سعر يُفتح كنافذة سفلية فوق خلفية داكنة.',
          'زر المحادثة يفتح محادثة مع الشركة نفسها، حتى لو كان لصاحب الشركة حساب فرد أيضاً (كانت تصل إلى حساب الفرد).',
        ],
      },
      testScenarios: {
        en: [
          "On شركات type 'بابل' letter by letter — the keyboard never closes and the list narrows.",
          'Tap تصفية البحث, pick التخصص التشطيب and المحافظة حولي, tap عرض النتائج — only matching companies show and the icon has a dot; reopen and tap إعادة التعيين then عرض النتائج — all companies again.',
          'Tap الترتيب حسب → الأعلى تقييماً — highest-rated first; scroll to load more and the order continues; الأكثر مشاريعاً orders by مشاريع مكتملة.',
          'Tap طلب عرض سعر on a card — the sheet slides up over a darkened list.',
          "As an individual, tap المحادثة on a company whose owner also has an individual profile — the chat header shows the company's name and logo, not the owner's.",
        ],
        ar: [
          "في الشركات اكتب 'بابل' حرفاً حرفاً — لا يُغلق الكيبورد وتضيق القائمة.",
          'اضغط تصفية البحث، اختر التخصص التشطيب والمحافظة حولي، اضغط عرض النتائج — تظهر الشركات المطابقة فقط وعلى الأيقونة نقطة؛ افتحها مجدداً واضغط إعادة التعيين ثم عرض النتائج — تعود كل الشركات.',
          'اضغط الترتيب حسب ← الأعلى تقييماً — الأعلى تقييماً أولاً؛ مرّر لتحميل المزيد ويستمر الترتيب؛ والأكثر مشاريعاً يرتب حسب المشاريع المكتملة.',
          'اضغط طلب عرض سعر على بطاقة — تظهر النافذة فوق قائمة معتمة.',
          'كفرد، اضغط المحادثة على شركة لصاحبها حساب فرد أيضاً — رأس المحادثة يعرض اسم الشركة وشعارها لا اسم صاحبها.',
        ],
      },
      updatedIn: 'fix/company-chat-persona',
    },
    {
      id: 'mobile-alert-success-view-alerts',
      title: {
        en: "After creating an alert, 'عرض تنبيهاتي' opens the alerts list",
        ar: "بعد إنشاء تنبيه، زر 'عرض تنبيهاتي' يفتح قائمة التنبيهات",
      },
      priority: 'P1',
      story: {
        en: "On the success popup after creating an alert, 'عرض تنبيهاتي' closes the popup and opens نشاطي on the تنبيهاتي tab, whichever screen the form was opened from (activity, search results…). It no longer just goes back one screen.",
        ar: "في نافذة النجاح بعد إنشاء تنبيه، يغلق زر 'عرض تنبيهاتي' النافذة ويفتح نشاطي على تبويب تنبيهاتي، أياً كانت الشاشة التي فُتح منها النموذج (النشاط، نتائج البحث…). ولم يعد يرجع شاشة واحدة فقط.",
      },
      acceptanceCriteria: {
        en: [
          "From نشاطي → تنبيهاتي → +, create an alert and tap 'عرض تنبيهاتي': the alerts tab is shown with the new alert.",
          "From search results ('إنشاء تنبيه'), create an alert and tap 'عرض تنبيهاتي': نشاطي opens on تنبيهاتي (not back to the results).",
          "From search results on a company or office profile, create an alert and tap 'عرض تنبيهاتي': نشاطي opens on تنبيهاتي, not the profile's home.",
          "'العودة للرئيسية' still goes home.",
        ],
        ar: [
          "من نشاطي ← تنبيهاتي ← +، أنشئ تنبيهاً واضغط 'عرض تنبيهاتي': يظهر تبويب تنبيهاتي مع التنبيه الجديد.",
          "من نتائج البحث ('إنشاء تنبيه') أنشئ تنبيهاً واضغط 'عرض تنبيهاتي': يفتح نشاطي على تنبيهاتي (لا العودة للنتائج).",
          "من نتائج البحث بحساب شركة أو مكتب، أنشئ تنبيهاً واضغط 'عرض تنبيهاتي': يفتح نشاطي على تنبيهاتي، لا الصفحة الرئيسية للملف.",
          "'العودة للرئيسية' ما زال يذهب للرئيسية.",
        ],
      },
      testScenarios: {
        en: [
          "Create an alert from the search results screen, tap 'عرض تنبيهاتي' — the تنبيهاتي tab lists it.",
          "As a company, and again as an office, search, create an alert from the results and tap 'عرض تنبيهاتي' — the تنبيهاتي tab lists it, and swiping back returns to the results.",
          "Create one from نشاطي, tap it again — same result, no stacked screens (swipe back doesn't return to the form).",
        ],
        ar: [
          "أنشئ تنبيهاً من شاشة نتائج البحث واضغط 'عرض تنبيهاتي' — يظهر في تبويب تنبيهاتي.",
          'بحساب شركة ثم بحساب مكتب، ابحث وأنشئ تنبيهاً من النتائج واضغط \'عرض تنبيهاتي\' — يظهر في تبويب تنبيهاتي، والسحب للخلف يعيد إلى النتائج.',
          'أنشئ آخر من نشاطي واضغط الزر — النتيجة نفسها دون تكدّس شاشات (السحب للخلف لا يعيد إلى النموذج).',
        ],
      },
      updatedIn: 'fix/company-view-alerts',
    },
    {
      id: 'mobile-date-range-field-order',
      title: {
        en: 'Date range fields read من before الى (auction alert and the auction / deal filters)',
        ar: 'حقول التاريخ تُقرأ من قبل الى (تنبيه المزادات وفلاتر المزادات والصفقات)',
      },
      priority: 'P2',
      story: {
        en: "QA bug fix: in the auction alert form (إضافة تنبيه ← مزادات) 'التاريخ الى' came before 'التاريخ من', which is backwards for setting a range. The shared date-range pair now puts 'التاريخ من' first (on the right, reading right-to-left) and 'التاريخ الى' after it. The same pair is used by the auction and deal filter sheets, which are fixed too. Each field still opens its own picker.",
        ar: "إصلاح بلاغ QA: في نموذج تنبيه المزادات (إضافة تنبيه ← مزادات) كان 'التاريخ الى' قبل 'التاريخ من' وهذا معكوس عند تحديد نطاق. الآن يضع زوج حقول التاريخ المشترك 'التاريخ من' أولاً (على اليمين عند القراءة من اليمين لليسار) ثم 'التاريخ الى'. ويُستخدم الزوج نفسه في نافذتي فلتر المزادات والصفقات وقد صُحّحتا أيضاً. وكل حقل ما زال يفتح منتقيه.",
      },
      acceptanceCriteria: {
        en: [
          "In إضافة تنبيه ← مزادات, 'التاريخ من' is the first date field and 'التاريخ الى' follows it.",
          'The auction and deal filter sheets show the same order.',
          'Tapping each field opens the picker for that date and fills that field only.',
        ],
        ar: [
          "في إضافة تنبيه ← مزادات يكون 'التاريخ من' أول حقل تاريخ ويليه 'التاريخ الى'.",
          'تظهر نافذتا فلتر المزادات والصفقات بالترتيب نفسه.',
          'الضغط على كل حقل يفتح منتقي ذلك التاريخ ويملأ ذلك الحقل فقط.',
        ],
      },
      testScenarios: {
        en: [
          'Open an auction alert and look at the date row — من on the right, الى on its left.',
          "Pick a 'من' date, then an 'الى' date — each lands in its own field.",
        ],
        ar: [
          'افتح تنبيه مزادات وانظر إلى صف التاريخ — من على اليمين والى على يساره.',
          "اختر تاريخ 'من' ثم تاريخ 'الى' — كل منهما يظهر في حقله.",
        ],
      },
      updatedIn: 'fix/auction-alert-date-order',
    },
    {
      id: 'mobile-request-quote-form-reset',
      title: {
        en: "Request a Quote: the form is cleared after sending, and can't be sent twice",
        ar: 'طلب عرض سعر: يُفرَّغ النموذج بعد الإرسال ولا يُرسَل مرتين',
      },
      priority: 'P1',
      story: {
        en: 'QA bug fix: after a quote request was sent, the request-a-quote screen (طلب عرض سعر) kept every value, so tapping the send button again sent an identical request and spammed the company. The form now empties as soon as the request is sent (specialty, request type, price range, address, description and photos); a second tap is refused until the user fills it in again, and a failed send keeps what was entered. On both this screen and the company-profile quote sheet the send button also ignores a second tap while the first is still in flight.',
        ar: 'إصلاح بلاغ QA: بعد إرسال طلب عرض سعر كانت شاشة طلب عرض سعر تحتفظ بكل القيم، فيرسل الضغط مجدداً طلباً مطابقاً ويزعج الشركة. الآن يُفرَّغ النموذج فور إرسال الطلب (مجال التخصص ونوع الطلب ونطاق السعر والعنوان والوصف والصور)؛ ويُرفض الضغط الثاني حتى يملأه المستخدم من جديد، وإذا فشل الإرسال يحتفظ بما أُدخل. وفي هذه الشاشة ونافذة عرض السعر في ملف الشركة يتجاهل زر الإرسال الضغطة الثانية ما دامت الأولى قيد التنفيذ.',
      },
      acceptanceCriteria: {
        en: [
          'After a successful send, the form is empty (no specialty, type, price, address, description or photos).',
          "Tapping send again straight away shows 'يرجى اختيار مجال التخصص' and sends nothing.",
          'A failed send keeps every entered value and shows the error.',
          "Two quick taps on send create one request, on the screen and on a company profile's quote sheet.",
        ],
        ar: [
          'بعد إرسال ناجح يكون النموذج فارغاً (بلا تخصص أو نوع أو سعر أو عنوان أو وصف أو صور).',
          "الضغط على إرسال مجدداً مباشرة يعرض 'يرجى اختيار مجال التخصص' ولا يرسل شيئاً.",
          'الإرسال الفاشل يحتفظ بكل القيم ويعرض الخطأ.',
          'ضغطتان سريعتان على إرسال تنشئان طلباً واحداً، في الشاشة وفي نافذة عرض السعر بملف الشركة.',
        ],
      },
      testScenarios: {
        en: [
          'Fill the request-a-quote form and send; dismiss the popup — the form is empty; tap send — only the specialty message shows.',
          'Open a company profile, send a quote from its sheet, reopen the sheet — it is empty.',
          'Turn the network off and send — the error shows and the values stay.',
        ],
        ar: [
          'املأ نموذج طلب عرض سعر وأرسله؛ أغلق النافذة — النموذج فارغ؛ اضغط إرسال — تظهر رسالة التخصص فقط.',
          'افتح ملف شركة وأرسل عرض سعر من نافذتها ثم افتحها مجدداً — تكون فارغة.',
          'اقطع الإنترنت وأرسل — يظهر الخطأ وتبقى القيم.',
        ],
      },
      updatedIn: 'fix/request-quote-reset-after-submit',
    },
    {
      id: 'mobile-add-alert-form-reset',
      title: {
        en: 'Add Alert: the form is cleared after an alert is created',
        ar: 'إضافة تنبيه: يُفرَّغ النموذج بعد إنشاء التنبيه',
      },
      priority: 'P1',
      story: {
        en: "QA bug fix: after creating an alert (real estate or auctions) the form kept every value, so tapping the create button again saved an identical alert — duplicate alerts and duplicate push notifications. The form now resets to empty as soon as the alert is created; a second tap is refused with 'يرجى اختيار المحافظة أولاً' until the user fills it in again. If saving fails the form keeps what was entered. Editing an alert is unchanged.",
        ar: "إصلاح بلاغ QA: بعد إنشاء تنبيه (عقارات أو مزادات) كان النموذج يحتفظ بكل القيم، فيحفظ الضغط مجدداً على زر الإنشاء تنبيهاً مطابقاً — تنبيهات مكررة وإشعارات مكررة. الآن يُفرَّغ النموذج فور إنشاء التنبيه؛ ويُرفض الضغط الثاني برسالة 'يرجى اختيار المحافظة أولاً' حتى يملأه المستخدم من جديد. وإذا فشل الحفظ يحتفظ النموذج بما أُدخل. وتعديل التنبيه كما هو.",
      },
      acceptanceCriteria: {
        en: [
          'After a successful create (عقارات or مزادات), dismissing the success popup shows an empty form with no selections.',
          "Tapping 'إنشاء تنبيه' again without filling it in shows 'يرجى اختيار المحافظة أولاً' and creates nothing.",
          'A failed create keeps all entered values and shows the error.',
          'Editing an existing alert still saves it and goes back.',
        ],
        ar: [
          'بعد إنشاء ناجح (عقارات أو مزادات) يظهر النموذج فارغاً بلا اختيارات عند إغلاق نافذة النجاح.',
          "الضغط على 'إنشاء تنبيه' مجدداً دون ملئه يعرض 'يرجى اختيار المحافظة أولاً' ولا ينشئ شيئاً.",
          'الإنشاء الفاشل يحتفظ بكل القيم ويعرض الخطأ.',
          'تعديل تنبيه موجود ما زال يحفظه ويعود للخلف.',
        ],
      },
      testScenarios: {
        en: [
          'Create a real-estate alert, dismiss the popup — the form is empty; tap create again — only the governorate message appears.',
          'Repeat on مزادات.',
          'Turn the network off, tap create — the error shows and the entered values stay.',
        ],
        ar: [
          'أنشئ تنبيه عقارات وأغلق النافذة — النموذج فارغ؛ اضغط إنشاء مجدداً — تظهر رسالة المحافظة فقط.',
          'كرّر على المزادات.',
          'اقطع الإنترنت واضغط إنشاء — يظهر الخطأ وتبقى القيم المدخلة.',
        ],
      },
      updatedIn: 'fix/add-alert-reset-after-create',
    },
    {
      id: "mobile-activity-menu-text-android",
      title: {
        en: "نشاطي: the ⋮ menu's «حذف جميع العروض» / «حذف جميع التنبيهات» shows in full on Android",
        ar: "نشاطي: «حذف جميع العروض» و«حذف جميع التنبيهات» في قائمة ⋮ تظهر كاملة في Android",
      },
      priority: "P2",
      story: {
        en: "On عروضي and تنبيهاتي the header ⋮ opens a one-item menu (حذف جميع العروض / حذف جميع التنبيهات). On Android the lower half of the red text was cut off: the row was fixed at 32px with 8px padding top and bottom, leaving 16px for a 21px line. The row is now at least 32px with 4px padding, like the اعلاناتي menu, so the whole line shows.",
        ar: "في عروضي وتنبيهاتي يفتح زر ⋮ قائمة بعنصر واحد (حذف جميع العروض / حذف جميع التنبيهات). وفي Android كان النصف السفلي من النص الأحمر مقصوصاً: ارتفاع الصف ثابت 32px مع حشوة 8px أعلى وأسفل فيبقى 16px لسطر ارتفاعه 21px. الآن الصف 32px على الأقل بحشوة 4px مثل قائمة اعلاناتي، فيظهر السطر كاملاً.",
      },
      acceptanceCriteria: {
        en: ["On Android and iOS, «حذف جميع العروض» and «حذف جميع التنبيهات» show in full, with no cut letters.", "Tapping the item still opens its delete-all confirmation; on عروضي with no requests it stays dimmed."],
        ar: ["في Android وiOS يظهر «حذف جميع العروض» و«حذف جميع التنبيهات» كاملين دون حروف مقصوصة.", "الضغط على العنصر ما زال يفتح تأكيد الحذف؛ وفي عروضي بلا طلبات يبقى باهتاً."],
      },
      testScenarios: {
        en: ["On Android open نشاطي › عروضي › ⋮, then تنبيهاتي › ⋮: both labels are whole."],
        ar: ["في Android افتح نشاطي ثم عروضي ثم ⋮، ثم تنبيهاتي ثم ⋮: النصان كاملان."],
      },
      updatedIn: "fix/activity-menu-text-clipped",
    },
    {
      id: "mobile-request-details-info-card-android",
      title: {
        en: "Request details: نوع الخدمة and نطاق السعر side by side on Android",
        ar: "تفاصيل العرض: نوع الخدمة ونطاق السعر جنباً إلى جنب في Android",
      },
      priority: "P2",
      story: {
        en: "On a quote request's details (تفاصيل العرض), the card's second row shows نوع الخدمة and نطاق السعر in two columns, the same as رقم الطلب and تاريخ الطلب above them. On Android the price cell took the whole row, so نوع الخدمة showed only its icon and the card had a tall empty gap.",
        ar: "في تفاصيل طلب عرض السعر (تفاصيل العرض) يعرض الصف الثاني من البطاقة نوع الخدمة ونطاق السعر في عمودين، مثل رقم الطلب وتاريخ الطلب فوقهما. وكانت خلية السعر في Android تأخذ الصف كاملاً فلا يظهر من نوع الخدمة سوى أيقونته وتظهر مساحة فارغة طويلة في البطاقة.",
      },
      acceptanceCriteria: {
        en: ["نوع الخدمة shows its label and value beside نطاق السعر, on Android and iOS.", "The row is as tall as its text, with no empty gap; نطاق السعر lines up under تاريخ الطلب."],
        ar: ["نوع الخدمة يعرض عنوانه وقيمته بجانب نطاق السعر في Android وiOS.", "ارتفاع الصف بقدر نصه بلا فراغ؛ ونطاق السعر محاذٍ لتاريخ الطلب."],
      },
      testScenarios: {
        en: ["On Android, open نشاطي > عروضي and a request with a service and a price range: both show in one compact row."],
        ar: ["في Android افتح نشاطي ثم عروضي وطلباً فيه نوع خدمة ونطاق سعر: يظهران في صف واحد مضغوط."],
      },
      updatedIn: "fix/request-details-android-row",
    },
    {
      id: "mobile-exchange-card-years",
      title: {
        en: "Exchange cards show سنة الطلب and السنة المطلوبة",
        ar: "بطاقات البدل تعرض سنة الطلب والسنة المطلوبة",
      },
      priority: "P1",
      story: {
        en: "An exchange (بدل) ad has no price; what matters is its two years. The home's بدل tab, the exchange slider, the office and profile listings and the alert matches showed these cards with an empty price («د.ك» alone or «السعر غير معلن») and no years. The API already sends requestYear and requiredYear; both card styles (PropertyCard with images, PropertyListItem in the list) now show «سنة الطلب 2019» and «السنة المطلوبة 2025» in the price's place. An exchange that also has a price keeps the price and shows the years under the facts. An ad without both years shows nothing extra.",
        ar: "إعلان البدل بلا سعر؛ والمهم فيه سنتاه. كانت تبويبة بدل في الرئيسية وسلايدر البدل وإعلانات المكتب والملف الشخصي ونتائج التنبيه تعرض هذه البطاقات بسعر فارغ («د.ك» وحدها أو «السعر غير معلن») ودون السنتين. الـAPI يرسل requestYear وrequiredYear أصلاً؛ والآن يعرض نوعا البطاقة (PropertyCard بالصور وPropertyListItem في القائمة) «سنة الطلب 2019» و«السنة المطلوبة 2025» مكان السعر. وإعلان البدل الذي له سعر أيضاً يبقي السعر ويعرض السنتين تحت البيانات. والإعلان الذي لا يحمل السنتين لا يعرض شيئاً إضافياً.",
      },
      acceptanceCriteria: {
        en: ["On الرئيسية › بدل, in the card and list views, an exchange card shows سنة الطلب and السنة المطلوبة with their years where the price was.", "No exchange card shows a lone «د.ك» or «السعر غير معلن» when it has its years.", "An exchange with a price shows the price and, below the facts, the two years.", "Sale and rent cards are unchanged."],
        ar: ["في الرئيسية › بدل، بعرض البطاقات والقائمة، تعرض بطاقة البدل سنة الطلب والسنة المطلوبة بسنتيهما مكان السعر.", "لا تعرض بطاقة بدل «د.ك» وحدها أو «السعر غير معلن» إذا كانت لها السنتان.", "البدل الذي له سعر يعرض السعر، وتحت البيانات السنتين.", "بطاقات البيع والإيجار دون تغيير."],
      },
      testScenarios: {
        en: ["Open الرئيسية › بدل and switch between the two views: each exchange card shows its two years.", "Open an office profile's governorate list on بدل: the cards show the same two years."],
        ar: ["افتح الرئيسية › بدل وبدّل بين العرضين: كل بطاقة بدل تعرض سنتيها.", "افتح قائمة محافظة في ملف مكتب على بدل: البطاقات تعرض السنتين نفسيهما."],
      },
      updatedIn: "fix/exchange-card-years",
    },
    {
      id: "mobile-number-fields-start-right",
      title: {
        en: "Number fields (رقم الواتساب) start from the right",
        ar: "حقول الأرقام (رقم الواتساب) تبدأ من اليمين",
      },
      priority: "P2",
      story: {
        en: "On إضافة هوية فردية the empty رقم الواتساب field showed its placeholder «مثال: 96512345678» at the left on iOS, while every other field starts at the right. FormInput forced both right alignment and an RTL writing direction; on a phone-pad field with a mixed Arabic-and-digits placeholder that put the text on the left. Number fields in FormInput (phone, number, decimal keyboards) now keep only the right alignment, the same as the add-ad phone box, and the placeholder is the digits alone (96512345678), like the app's other phone fields.",
        ar: "في إضافة هوية فردية كان حقل رقم الواتساب الفارغ يعرض نصه التوضيحي «مثال: 96512345678» على اليسار في iOS، بينما تبدأ بقية الحقول من اليمين. كان FormInput يفرض المحاذاة لليمين واتجاه الكتابة من اليمين لليسار معاً؛ وفي حقل أرقام هاتف بنص توضيحي يجمع العربية والأرقام وضع ذلك النص على اليسار. الآن تُبقي حقول الأرقام في FormInput (لوحات الهاتف والأرقام والكسور) المحاذاة لليمين فقط، مثل حقل الهاتف في إضافة إعلان، والنص التوضيحي أرقام فقط (96512345678) مثل حقول الهاتف الأخرى في التطبيق.",
      },
      acceptanceCriteria: {
        en: ["On إضافة هوية فردية the empty رقم الواتساب field shows 96512345678 at the right.", "A typed number also starts at the right.", "Text fields (الاسم الكامل) are unchanged."],
        ar: ["في إضافة هوية فردية يعرض حقل رقم الواتساب الفارغ 96512345678 على اليمين.", "والرقم المكتوب يبدأ من اليمين كذلك.", "حقول النص (الاسم الكامل) دون تغيير."],
      },
      testScenarios: {
        en: ["On iOS open المزيد › add an individual identity: the WhatsApp field's placeholder and typed digits sit at the right."],
        ar: ["في iOS افتح المزيد ثم إضافة هوية فردية: النص التوضيحي لحقل الواتساب والأرقام المكتوبة على اليمين."],
      },
      updatedIn: "fix/whatsapp-input-rtl",
    },
    {
      id: "mobile-guest-menu-icons-clipped",
      title: {
        en: "Guest المزيد: support and policy icons show whole",
        ar: "المزيد للزائر: أيقونات الدعم والسياسات تظهر كاملة",
      },
      priority: "P2",
      story: {
        en: "Signed out, the المزيد screen cut off the right edge of the عن بيوتنا, الأسئلة الشائعة, تواصل معنا, سياسة الخصوصية and الشروط والأحكام icons. They are Feather font glyphs, and MenuItem draws its icon at 22pt inside a 20pt box: an SVG icon overflows that box unharmed, but a glyph is text and gets clipped at its box. These rows now use the same SVG icons as the signed-in settings screen (InfoIcon, ShowIcon, CallIcon, PrivacyIcon, TermsIcon from assets/icons/settings), drawn whole in the app's thin-line style.",
        ar: "عند تسجيل الخروج كانت شاشة المزيد تقص الحافة اليمنى لأيقونات عن بيوتنا والأسئلة الشائعة وتواصل معنا وسياسة الخصوصية والشروط والأحكام. هذه الأيقونات حروف من خط Feather، وMenuItem يرسم الأيقونة بحجم 22 داخل مربع 20: أيقونة SVG تتجاوز المربع دون ضرر، أما الحرف فهو نص فيُقص عند حدود مربعه. الآن تستخدم هذه الصفوف أيقونات SVG نفسها في شاشة الإعدادات للمستخدم المسجّل (InfoIcon وShowIcon وCallIcon وPrivacyIcon وTermsIcon من assets/icons/settings)، فتظهر كاملة بأسلوب الخطوط الرفيعة نفسه في التطبيق.",
      },
      acceptanceCriteria: {
        en: ["Signed out, the five support and policy icons on المزيد show whole, on iOS and Android.", "They are the same icons as the signed-in settings screen."],
        ar: ["عند تسجيل الخروج تظهر أيقونات الدعم والسياسات الخمس في المزيد كاملة في iOS وAndroid.", "وهي الأيقونات نفسها في شاشة الإعدادات للمستخدم المسجّل."],
      },
      testScenarios: {
        en: ["Sign out, open المزيد and scroll to الدعم والمساعدة and السياسات: no icon is cut."],
        ar: ["سجّل الخروج وافتح المزيد ومرّر إلى الدعم والمساعدة والسياسات: لا أيقونة مقصوصة."],
      },
      updatedIn: "fix/guest-menu-icons-match",
    },
    {
      id: "mobile-add-ad-opens-instantly",
      title: {
        en: "«اضافة اعلان» opens the form at once",
        ar: "«اضافة اعلان» يفتح النموذج فوراً",
      },
      priority: "P1",
      story: {
        en: "Tapping اضافة اعلان in the + sheet showed a spinner and waited for GET /plans/wallet/publish-options before opening the form, which felt slow on a weak connection. The sheet (mounted with the tabs) now fetches that answer ahead for a signed-in user and keeps it in the shared ['publishOptions'] cache. A tap opens the form immediately when the user is known to have credit or the answer isn't in yet, and refreshes it in the background; publishing still checks the credit on submit. Only when the cache says there's no credit does the tap check again (a plan may have just been bought) before showing the quota sheet.",
        ar: "كان الضغط على اضافة اعلان في نافذة + يعرض مؤشر تحميل وينتظر GET /plans/wallet/publish-options قبل فتح النموذج، فيبدو بطيئاً على اتصال ضعيف. الآن تجلب النافذة (المحمّلة مع التبويبات) هذه المعلومة مسبقاً للمستخدم المسجّل وتحفظها في ['publishOptions'] المشتركة. فيفتح الضغط النموذج فوراً إذا كان للمستخدم رصيد أو لم تصل المعلومة بعد، ويحدّثها في الخلفية؛ ويبقى التحقق من الرصيد عند النشر. وفقط إذا كانت المعلومة المحفوظة تقول لا رصيد يتحقق الضغط مجدداً (فقد تكون باقة اشتُريت للتو) قبل عرض نافذة نفاد الرصيد.",
      },
      acceptanceCriteria: {
        en: ["With credit, tapping اضافة اعلان opens the form with no spinner.", "With no credit, the quota sheet still appears instead of the form.", "Right after buying a plan, اضافة اعلان opens the form, not the quota sheet."],
        ar: ["مع وجود رصيد، يفتح اضافة اعلان النموذج دون مؤشر تحميل.", "بلا رصيد، تظهر نافذة نفاد الرصيد بدل النموذج.", "بعد شراء باقة مباشرة، يفتح اضافة اعلان النموذج وليس نافذة نفاد الرصيد."],
      },
      testScenarios: {
        en: ["Open the app, tap + then اضافة اعلان: the form opens at once.", "Use up the free ad, then tap اضافة اعلان: the quota sheet shows."],
        ar: ["افتح التطبيق واضغط + ثم اضافة اعلان: يفتح النموذج فوراً.", "استهلك الإعلان المجاني ثم اضغط اضافة اعلان: تظهر نافذة نفاد الرصيد."],
      },
      updatedIn: "fix/add-ad-opens-instantly",
    },
    {
      id: "mobile-price-emphasis",
      title: {
        en: "Prices stand out: bold amount, light currency; price under the title on the ad page",
        ar: "الأسعار أوضح: رقم عريض وعملة خفيفة، والسعر تحت العنوان في صفحة الإعلان",
      },
      priority: "P2",
      story: {
        en: "Prices were hard to read: on the ad page the amount used the system font at semibold (thin on Android) and sat below the licence number, and across the cards the amount and «د.ك» had nearly the same weight and colour. Every property price now uses one style: the amount in Cairo Bold, «د.ك» smaller in Cairo Regular and grey (#6B6A6A), so the number carries the weight. On the ad page (PropertyOverview) the price moves right under the title and رقم الرخصة follows it; with no price it reads «السعر غير معلن» instead of «0 د.ك». Applied to the home cards (photo and list), the details sheet, المفضلة, the map preview, نشاطي ad cards and preview, the chat property bubble, and the office and company home cards.",
        ar: "كانت الأسعار صعبة القراءة: في صفحة الإعلان كان الرقم بخط النظام وبوزن متوسط (رفيع في Android) وتحت رقم الرخصة، وفي البطاقات كان للرقم و«د.ك» الوزن واللون نفسيهما تقريباً. الآن كل أسعار العقارات بنمط واحد: الرقم بخط Cairo العريض، و«د.ك» أصغر بخط Cairo العادي وبالرمادي (#6B6A6A)، فيبرز الرقم. وفي صفحة الإعلان (PropertyOverview) ينتقل السعر تحت العنوان مباشرة ويليه رقم الرخصة؛ وإذا لم يكن هناك سعر يظهر «السعر غير معلن» بدل «0 د.ك». يشمل ذلك بطاقات الرئيسية (بالصور والقائمة)، ونافذة التفاصيل، والمفضلة، ومعاينة الخريطة، وبطاقات إعلانات نشاطي ومعاينتها، وفقاعة العقار في المحادثة، وبطاقات الرئيسية للمكتب والشركة.",
      },
      acceptanceCriteria: {
        en: ["On an ad page the price is the line right under the title; رقم الرخصة comes after it.", "Everywhere a property price shows, the amount is bold and «د.ك» is visibly lighter and grey.", "An ad page with no price reads «السعر غير معلن», never «0 د.ك»."],
        ar: ["في صفحة الإعلان يكون السعر هو السطر التالي للعنوان مباشرة، ويأتي رقم الرخصة بعده.", "في كل مكان يظهر فيه سعر عقار يكون الرقم عريضاً و«د.ك» أخف وأصغر وبالرمادي.", "صفحة إعلان بلا سعر تعرض «السعر غير معلن» وليس «0 د.ك»."],
      },
      testScenarios: {
        en: ["On Android open an office ad with a licence: price under the title, licence below, the amount clearly bolder than «د.ك».", "Scroll the home cards, المفضلة and نشاطي: the same price style on every card."],
        ar: ["في Android افتح إعلان مكتب له رخصة: السعر تحت العنوان والرخصة تحته، والرقم أعرض بوضوح من «د.ك».", "مرّر بطاقات الرئيسية والمفضلة ونشاطي: نمط السعر نفسه في كل بطاقة."],
      },
      updatedIn: "fix/price-emphasis",
    },
    {
      id: "mobile-guest-more-auth-buttons",
      title: {
        en: "Guest المزيد: إنشاء حساب and تسجيل الدخول side by side in the welcome card",
        ar: "المزيد للزائر: إنشاء حساب وتسجيل الدخول متجاوران في بطاقة الترحيب",
      },
      priority: "P2",
      story: {
        en: "Signed out, المزيد had إنشاء حساب in the welcome card at the top and تسجيل الدخول as a separate full-width button at the very bottom, under every menu section. Both now sit side by side in the welcome card: إنشاء حساب (filled, opens the account-type selection) on the right and تسجيل الدخول (outlined, opens the individual sign-in) on the left. The bottom button is gone. «تخطي والمتابعة كزائر» on the account-type screen goes back where the guest came from (المزيد here), or to the guest home when the app opened on it; it no longer adds another copy of the tabs each time.",
        ar: "عند تسجيل الخروج كان في المزيد زر إنشاء حساب في بطاقة الترحيب أعلى الشاشة، وزر تسجيل الدخول منفصلاً بعرض كامل في أسفلها تحت كل أقسام القائمة. الآن الزران متجاوران في بطاقة الترحيب: إنشاء حساب (ممتلئ، يفتح اختيار نوع الحساب) على اليمين، وتسجيل الدخول (بإطار، يفتح دخول الفرد) على اليسار. وأُزيل الزر السفلي. و«تخطي والمتابعة كزائر» في شاشة نوع الحساب يعود إلى حيث كان الزائر (المزيد هنا)، أو إلى رئيسية الزائر إذا فُتح التطبيق عليها؛ ولم يعد يضيف نسخة أخرى من التبويبات في كل مرة.",
      },
      acceptanceCriteria: {
        en: ["Signed out, the welcome card shows إنشاء حساب and تسجيل الدخول in one row.", "There is no تسجيل الدخول button at the bottom of المزيد.", "Each button opens the same screen as before.", "إنشاء حساب keeps working after تخطي والمتابعة كزائر or a swipe back: it opens the account screen every time.", "تخطي والمتابعة كزائر returns to المزيد, repeated as often as wanted."],
        ar: ["عند تسجيل الخروج تعرض بطاقة الترحيب إنشاء حساب وتسجيل الدخول في صف واحد.", "لا يوجد زر تسجيل الدخول في أسفل المزيد.", "كل زر يفتح الشاشة نفسها كما كان.", "إنشاء حساب يبقى يعمل بعد تخطي والمتابعة كزائر أو السحب للرجوع: يفتح شاشة الحساب في كل مرة.", "تخطي والمتابعة كزائر يعود إلى المزيد، مهما تكرر."],
      },
      testScenarios: {
        en: ["Sign out and open المزيد: both buttons in the card; tap each and check where it goes.", "Tap إنشاء حساب › تخطي والمتابعة كزائر, back on المزيد tap إنشاء حساب again: it opens. Do it five times, then repeat leaving with a swipe back.", "Check المزيد › عن التطبيق shows the latest update (1.7.0); the 1.6.1 app does not get this fix."],
        ar: ["سجّل الخروج وافتح المزيد: الزران في البطاقة؛ اضغط كلاً منهما وتحقق من وجهته.", "اضغط إنشاء حساب › تخطي والمتابعة كزائر، ثم في المزيد اضغط إنشاء حساب مرة أخرى: تُفتح. كرّر خمس مرات، ثم كرّر مع الرجوع بالسحب.", "تحقق أن المزيد › عن التطبيق يعرض آخر تحديث (1.7.0)؛ نسخة 1.6.1 لا يصلها هذا الإصلاح."],
      },
      updatedIn: "fix/guest-create-account-again",
    },
    {
      id: "mobile-selection-back-after-logout",
      title: {
        en: "After تسجيل خروج, «اختيار نوع الحساب» back works",
        ar: "بعد تسجيل الخروج يعمل الرجوع في «اختيار نوع الحساب»",
      },
      priority: "P1",
      story: {
        en: "The add-ad, add-alert and request-quote forms send a guest to «اختيار نوع الحساب». The tabs keep a visited form open in the background, and on تسجيل خروج those forms replaced whatever screen was open (المزيد) with «اختيار نوع الحساب». Its back arrow then had nowhere to go, or led to the same screen again. Now a form sends a guest there only while the form itself is open. And the back arrow, with nothing under it, opens the guest home instead of doing nothing.",
        ar: "نماذج إضافة إعلان وإضافة تنبيه وطلب عرض سعر ترسل الزائر إلى «اختيار نوع الحساب». وكانت التبويبات تُبقي النموذج الذي زاره المستخدم مفتوحاً في الخلفية، فعند تسجيل الخروج تستبدل هذه النماذج الشاشة المفتوحة (المزيد) بـ«اختيار نوع الحساب»، فلا يجد زر الرجوع مكاناً يعود إليه أو يعود إلى الشاشة نفسها. والآن يرسل النموذج الزائر إليها فقط وهو مفتوح أمامه، وزر الرجوع إذا لم يكن تحته شيء يفتح رئيسية الزائر بدلاً من ألا يفعل شيئاً.",
      },
      acceptanceCriteria: {
        en: [
          "After تسجيل خروج, the app stays on المزيد; «اختيار نوع الحساب» doesn't open by itself.",
          "From المزيد, «إنشاء حساب» opens «اختيار نوع الحساب», and back returns to المزيد.",
          "A guest opening إضافة إعلان (or إضافة تنبيه, طلب عرض سعر) still gets «اختيار نوع الحساب», and back returns.",
          "The back arrow is never a dead tap.",
        ],
        ar: [
          "بعد تسجيل الخروج يبقى التطبيق على المزيد، ولا تُفتح «اختيار نوع الحساب» من تلقاء نفسها.",
          "من المزيد يفتح «إنشاء حساب» شاشة «اختيار نوع الحساب»، والرجوع يعود إلى المزيد.",
          "الزائر الذي يفتح إضافة إعلان (أو إضافة تنبيه، طلب عرض سعر) ما زال يصل إلى «اختيار نوع الحساب»، والرجوع يعود.",
          "زر الرجوع لا يكون معطلاً أبداً.",
        ],
      },
      testScenarios: {
        en: [
          "Signed in as an individual, open + › إضافة إعلان, then add an alert, then go to المزيد and tap تسجيل خروج.",
          "On المزيد tap «إنشاء حساب», then the back arrow: back on المزيد. Repeat a few times.",
          "As the guest, tap + › إضافة إعلان: «اختيار نوع الحساب»; tap back.",
        ],
        ar: [
          "بحساب فرد افتح + › إضافة إعلان، ثم أضف تنبيهاً، ثم اذهب إلى المزيد واضغط تسجيل خروج.",
          "في المزيد اضغط «إنشاء حساب» ثم زر الرجوع: تعود إلى المزيد. كرّر عدة مرات.",
          "كزائر اضغط + › إضافة إعلان: «اختيار نوع الحساب»؛ اضغط رجوع.",
        ],
      },
      updatedIn: "fix/selection-back-after-logout",
    },
    {
      id: "mobile-draft-publish-package",
      title: {
        en: "Publishing a draft asks which package, like a new ad",
        ar: "نشر المسودة يسأل عن الباقة كما في الإعلان الجديد",
      },
      priority: "P1",
      story: {
        en: "«نشر» on a draft (نشاطي › مسودات, and the office's drafts) sent no package. With more than one package the server refused with «لديك أكثر من باقة…», and there was no way to choose one. Now it goes through the same package step as a new ad. With one package it publishes from it at once. With several, «اختر الباقة لنشر الإعلان» opens (one row per kind of package) and it publishes from the chosen one. With none, the packages sheet opens. A «مميز» draft is offered only packages with featured ads, or told it has none. A draft with more photos than any package allows is told how many to remove. The package sheet now always has a package selected, so «تأكيد» works straight away.",
        ar: "كان «نشر» على المسودة (نشاطي › مسودات، ومسودات المكتب) لا يرسل الباقة، فإذا كان لدى المستخدم أكثر من باقة يرفض الخادم برسالة «لديك أكثر من باقة…» دون وسيلة لاختيارها. والآن يمر بخطوة الباقة نفسها كالإعلان الجديد: مع باقة واحدة يُنشر منها مباشرة، ومع عدة باقات تفتح «اختر الباقة لنشر الإعلان» (صف لكل نوع باقة) ويُنشر من المختارة، ودون باقة تفتح نافذة الباقات. والمسودة «المميزة» تُعرض عليها الباقات التي تشمل الإعلانات المميزة فقط أو تُبلَّغ بعدم وجودها، والمسودة التي صورها أكثر مما تسمح به أي باقة تُبلَّغ بعدد الصور المطلوب حذفها. ونافذة الباقات فيها دائماً باقة مختارة، فيعمل «تأكيد» مباشرة.",
      },
      acceptanceCriteria: {
        en: [
          "With two or more packages, «نشر» on a draft opens «اختر الباقة لنشر الإعلان», and the chosen package publishes it.",
          "With one package, it publishes at once from it.",
          "With no package, the packages sheet opens; nothing is published.",
          "A «مميز» draft only offers packages with featured ads.",
          "The ad shows under النشطة, and the chosen package has one ad fewer.",
        ],
        ar: [
          "مع باقتين أو أكثر يفتح «نشر» على المسودة نافذة «اختر الباقة لنشر الإعلان»، وتنشرها الباقة المختارة.",
          "مع باقة واحدة يُنشر منها مباشرة.",
          "دون باقة تفتح نافذة الباقات ولا يُنشر شيء.",
          "المسودة «المميزة» لا تُعرض عليها إلا الباقات التي تشمل الإعلانات المميزة.",
          "يظهر الإعلان ضمن النشطة، وينقص إعلان من الباقة المختارة.",
        ],
      },
      testScenarios: {
        en: [
          "With two different packages: add an ad, حفظ كمسودة, then نشاطي › مسودات › the draft › نشر: pick a package, check it publishes and that package's count drops.",
          "Repeat with one package left: it publishes without asking.",
          "Save a «مميز» draft with no featured package: نشر says there's no featured package.",
          "As an office, publish a draft from its ads.",
        ],
        ar: [
          "بباقتين مختلفتين: أضف إعلاناً واحفظه كمسودة، ثم نشاطي › مسودات › المسودة › نشر: اختر باقة وتحقق من النشر ونقص رصيدها.",
          "كرّر مع باقة واحدة متبقية: يُنشر دون سؤال.",
          "احفظ مسودة «مميزة» دون باقة مميزة: يخبرك النشر بعدم وجود باقة مميزة.",
          "كمكتب، انشر مسودة من إعلاناته.",
        ],
      },
      updatedIn: "fix/draft-publish-package",
    },
    {
      id: "mobile-add-ad-package-first",
      title: {
        en: "Adding an ad asks which package first, then opens the form",
        ar: "إضافة إعلان تسأل عن الباقة أولاً ثم تفتح النموذج",
      },
      priority: "P0",
      story: {
        en: "The package (the free ad or a bought package) used to be asked only at «نشر», after the whole form was filled. Now «+» › «اضافة اعلان» (and the office's «إضافة جديد» › إضافة إعلان) asks first. With more than one kind of package, «اختر الباقة لنشر الإعلان» opens and the form opens on the chosen one. With one it opens straight away, and with none the packages sheet opens. The package decides عادي/مميز (so the form no longer asks «عادي / مميز») and how many photos the ad may have. «نشر» publishes from it with no sheet, and «حفظ كمسودة» keeps it. If it ran out meanwhile, «نشر» says «الباقة لم تعد متاحة» and asks again. Every other way to start an ad does the same: «نشاطي»'s own «+», the free-ad banners, «إضافة إعلان» in the account balance and the map's button.",
        ar: "كانت الباقة (الإعلان المجاني أو باقة مشتراة) تُسأل فقط عند «نشر» بعد تعبئة النموذج كاملاً. والآن يسأل «+» › «اضافة اعلان» (و«إضافة جديد» › إضافة إعلان للمكتب) أولاً: مع أكثر من نوع باقة تفتح «اختر الباقة لنشر الإعلان» ثم يُفتح النموذج على الباقة المختارة، ومع باقة واحدة يفتح مباشرة، ودون باقة تفتح نافذة الباقات. والباقة تحدد عادي/مميز (فلم يعد النموذج يسأل «عادي / مميز») وعدد الصور المسموح. و«نشر» ينشر منها دون نافذة، و«حفظ كمسودة» يحتفظ بها. وإذا نفدت أثناء ذلك يقول «نشر» «الباقة لم تعد متاحة» ويسأل مجدداً. وكذلك كل طريق آخر لبدء إعلان: «+» في «نشاطي» نفسها، وبانرات الإعلان المجاني، و«إضافة إعلان» في رصيد الحساب، وزر الخريطة.",
      },
      acceptanceCriteria: {
        en: [
          "With the free ad and a package: «اضافة اعلان» opens «اختر الباقة» before the form.",
          "With one package: the form opens directly. With none: the packages sheet, no form.",
          "After choosing, the form has no «عادي / مميز», and the photo limit is the package's.",
          "«نشر» publishes from the chosen package without a sheet; that package has one ad fewer.",
          "If the chosen package ran out meanwhile, «نشر» says so and asks again.",
          "The same for an office's إضافة إعلان.",
          "«نشاطي»'s own «+» (اعلاناتي), the free-ad banners and the map's button ask for the package first too.",
        ],
        ar: [
          "مع الإعلان المجاني وباقة: يفتح «اضافة اعلان» نافذة «اختر الباقة» قبل النموذج.",
          "مع باقة واحدة: يفتح النموذج مباشرة. ودون باقة: نافذة الباقات دون نموذج.",
          "بعد الاختيار لا يظهر «عادي / مميز» في النموذج، وحد الصور هو حد الباقة.",
          "«نشر» ينشر من الباقة المختارة دون نافذة، وينقص منها إعلان.",
          "إذا نفدت الباقة المختارة أثناء ذلك يخبر «نشر» بذلك ويسأل مجدداً.",
          "وكذلك إضافة إعلان للمكتب.",
          "و«+» في «نشاطي» (اعلاناتي) وبانرات الإعلان المجاني وزر الخريطة تسأل عن الباقة أولاً أيضاً.",
        ],
      },
      testScenarios: {
        en: [
          "Account with the free ad and a featured package: + › اضافة اعلان: pick the featured package; fill the form (up to its photos); نشر: published as مميز, no sheet.",
          "Same account: pick the free ad; the form allows 5 photos; publish.",
          "Account with one package: + › اضافة اعلان opens the form at once.",
          "Office: إضافة جديد › إضافة إعلان with two packages.",
        ],
        ar: [
          "حساب لديه الإعلان المجاني وباقة مميزة: + › اضافة اعلان: اختر الباقة المميزة؛ عبّئ النموذج (حتى عدد صورها)؛ نشر: يُنشر مميزاً دون نافذة.",
          "الحساب نفسه: اختر الإعلان المجاني؛ يسمح النموذج بخمس صور؛ انشر.",
          "حساب بباقة واحدة: + › اضافة اعلان يفتح النموذج مباشرة.",
          "مكتب: إضافة جديد › إضافة إعلان مع باقتين.",
        ],
      },
      updatedIn: "feat/new-ad-package-step-everywhere",
    },
    {
      id: "mobile-add-ad-clean-after-edit",
      title: {
        en: "«إضافة إعلان» always starts on an empty form, even after editing an ad",
        ar: "«إضافة إعلان» يبدأ دائماً بنموذج فارغ، حتى بعد تعديل إعلان",
      },
      priority: "P0",
      story: {
        en: "Adding an ad and editing one share the same form. The edit screen stays open in the background once left, so after editing an ad (saved, or left with back), «إضافة إعلان» opened on that ad's details, photos and choices until the app was restarted. A refresh of the ad in the background could also fill the form again. Now a new ad (individual or office) never starts on an ad that was being edited, and the edit screen fills the form only while it's on screen, once per ad, so it doesn't overwrite your changes either. A new ad you were writing and left is still kept.",
        ar: "إضافة إعلان وتعديله يشتركان في النموذج نفسه. وكانت شاشة التعديل تبقى مفتوحة في الخلفية بعد مغادرتها، فبعد تعديل إعلان (بالحفظ أو بالرجوع) كانت «إضافة إعلان» تفتح على تفاصيل ذلك الإعلان وصوره واختياراته حتى إعادة تشغيل التطبيق، وقد يملأ تحديثُ الإعلان في الخلفية النموذجَ من جديد. والآن لا يبدأ الإعلان الجديد (للفرد أو المكتب) أبداً على إعلان كان قيد التعديل، وشاشة التعديل لا تملأ النموذج إلا وهي ظاهرة ومرة واحدة لكل إعلان فلا تمحو تعديلاتك. أما إعلان جديد بدأته وتركته فيبقى كما هو.",
      },
      acceptanceCriteria: {
        en: [
          "After editing an ad and saving, + › إضافة إعلان opens an empty form.",
          "After opening an ad's تعديل and leaving with back, the same.",
          "The same for an office's إضافة إعلان.",
          "Editing an ad still shows its data, and leaving to pick a location and coming back keeps the changes.",
          "A new ad started and left (not an edit) is kept when you come back to it.",
        ],
        ar: [
          "بعد تعديل إعلان وحفظه يفتح + › إضافة إعلان نموذجاً فارغاً.",
          "بعد فتح تعديل إعلان والرجوع دون حفظ، الأمر نفسه.",
          "وكذلك إضافة إعلان للمكتب.",
          "تعديل الإعلان ما زال يعرض بياناته، والذهاب لاختيار الموقع ثم العودة يحفظ التعديلات.",
          "الإعلان الجديد الذي بدأته وتركته (لا التعديل) يبقى عند العودة إليه.",
        ],
      },
      testScenarios: {
        en: [
          "نشاطي › an ad › تعديل › change the price › حفظ; then + › إضافة إعلان: empty, no photos.",
          "نشاطي › an ad › تعديل › back; then + › إضافة إعلان: empty.",
          "As an office, edit an ad, then إضافة إعلان: empty.",
        ],
        ar: [
          "نشاطي › إعلان › تعديل › غيّر السعر › حفظ؛ ثم + › إضافة إعلان: فارغ دون صور.",
          "نشاطي › إعلان › تعديل › رجوع؛ ثم + › إضافة إعلان: فارغ.",
          "كمكتب، عدّل إعلاناً ثم إضافة إعلان: فارغ.",
        ],
      },
      updatedIn: "fix/add-ad-clean-after-edit",
    },
    {
      id: "mobile-edited-ad-fresh-everywhere",
      title: {
        en: "An edited ad shows its new details everywhere, and «اتصال» dials the new number",
        ar: "الإعلان المعدّل يظهر ببياناته الجديدة في كل مكان، و«اتصال» يتصل بالرقم الجديد",
      },
      priority: "P0",
      story: {
        en: "After an ad was edited and saved, nothing in the app was refreshed. Its page and its cards kept the old details, and «اتصال» dialled the old phone number, although the server already had the new one. Now saving an edit reloads the ad's page (the old details are never shown again) and every list that shows ads: home and its sale, rent and exchange tabs, نشاطي, عقارات السوق, favorites and profiles.",
        ar: "بعد تعديل الإعلان وحفظه لم يكن التطبيق يحدّث شيئاً، فبقيت صفحة الإعلان وبطاقاته على البيانات القديمة، وكان «اتصال» يتصل بالرقم القديم مع أن الخادم لديه الرقم الجديد. والآن حفظ التعديل يعيد تحميل صفحة الإعلان (فلا تظهر البيانات القديمة مجدداً) وكل قائمة تعرض الإعلانات: الرئيسية وتبويبات البيع والإيجار والبدل، ونشاطي، وعقارات السوق، والمفضلة، والملفات.",
      },
      acceptanceCriteria: {
        en: [
          "After changing an ad's phone and saving, its page's «اتصال» dials the new number.",
          "The same from the home card's details sheet.",
          "A changed price or description shows on the ad page and the cards straight away.",
        ],
        ar: [
          "بعد تغيير رقم هاتف الإعلان وحفظه يتصل «اتصال» في صفحته بالرقم الجديد.",
          "وكذلك من نافذة تفاصيل البطاقة في الرئيسية.",
          "السعر أو الوصف المعدّل يظهر في صفحة الإعلان والبطاقات مباشرة.",
        ],
      },
      testScenarios: {
        en: [
          "Open an ad of yours and note its number; نشاطي › the ad › تعديل › change رقم الهاتف › حفظ; open the ad again and tap «اتصال»: the new number.",
          "From the home feed, open the same ad's details and tap «اتصال».",
        ],
        ar: [
          "افتح إعلاناً لك ولاحظ رقمه؛ نشاطي › الإعلان › تعديل › غيّر رقم الهاتف › حفظ؛ افتح الإعلان مجدداً واضغط «اتصال»: الرقم الجديد.",
          "من الرئيسية افتح تفاصيل الإعلان نفسه واضغط «اتصال».",
        ],
      },
      updatedIn: "fix/edited-ad-fresh-everywhere",
    },
    {
      id: "mobile-edit-unannounced-price",
      title: {
        en: "Editing an ad: «سعر غير معلن» and «مدخول العقار» off are saved",
        ar: "تعديل الإعلان: «سعر غير معلن» وإيقاف «مدخول العقار» يُحفظان",
      },
      priority: "P1",
      story: {
        en: "Turning on «سعر غير معلن» while editing a published ad was ignored: the edit didn't send a price at all, so the server kept the old one, and the ad still showed it. Turning «مدخول العقار» off was ignored the same way. Now an edit clears them, and the ad shows «السعر غير معلن». A new ad is unchanged. A company's or office's sale or rent ad still needs a price (the Ministry of Commerce rule), so for them the edit is refused with that message.",
        ar: "كان تفعيل «سعر غير معلن» أثناء تعديل إعلان منشور يُتجاهل: التعديل لا يرسل السعر إطلاقاً فيُبقي الخادم السعر القديم ويستمر الإعلان في عرضه، وكذلك إيقاف «مدخول العقار». والآن يمسحهما التعديل ويعرض الإعلان «السعر غير معلن». والإعلان الجديد كما هو. أما إعلان البيع أو الإيجار لشركة أو مكتب فما زال يتطلب سعراً (قرار وزارة التجارة)، فيُرفض التعديل برسالة القاعدة.",
      },
      acceptanceCriteria: {
        en: [
          "An individual's ad edited to «سعر غير معلن» shows «السعر غير معلن» on its page and cards after saving.",
          "Turning «مدخول العقار» off on an edit removes it from the ad.",
          "A shown price edited to another number shows the new number.",
          "A company's or office's sale or rent ad can't be edited to no price: the price rule message.",
        ],
        ar: [
          "إعلان الفرد المعدّل إلى «سعر غير معلن» يعرض «السعر غير معلن» في صفحته وبطاقاته بعد الحفظ.",
          "إيقاف «مدخول العقار» في التعديل يزيله من الإعلان.",
          "تعديل السعر الظاهر إلى رقم آخر يعرض الرقم الجديد.",
          "إعلان البيع أو الإيجار لشركة أو مكتب لا يُعدّل إلى دون سعر: رسالة قاعدة السعر.",
        ],
      },
      testScenarios: {
        en: [
          "As an individual: نشاطي › an active ad with a price › تعديل › turn on «سعر غير معلن» › حفظ; open the ad.",
          "Same with «مدخول العقار» on a sale ad.",
        ],
        ar: [
          "كفرد: نشاطي › إعلان نشط بسعر › تعديل › فعّل «سعر غير معلن» › حفظ؛ افتح الإعلان.",
          "وكذلك «مدخول العقار» في إعلان بيع.",
        ],
      },
      updatedIn: "fix/edit-unannounced-price",
    },
    {
      id: "mobile-ad-publisher-opens-its-profile",
      title: {
        en: "An ad's publisher opens its own profile: an office's ad opens the office",
        ar: "ناشر الإعلان يفتح ملفه الصحيح: إعلان المكتب يفتح ملف المكتب",
      },
      priority: "P1",
      story: {
        en: "On an ad's page, tapping the publisher (name or logo) of an office's ad opened the company profile, which can't load an office: «تعذر تحميل بيانات الشركة» and an empty page. Now an office's ad opens the office profile (its details, contact and other ads), a company's ad the company profile, and an individual's ad their profile.",
        ar: "في صفحة الإعلان كان الضغط على الناشر (الاسم أو الشعار) في إعلان مكتب يفتح ملف الشركة الذي لا يستطيع تحميل مكتب: «تعذر تحميل بيانات الشركة» وصفحة فارغة. والآن إعلان المكتب يفتح ملف المكتب (بياناته وتواصله وإعلاناته الأخرى)، وإعلان الشركة يفتح ملف الشركة، وإعلان الفرد يفتح ملفه.",
      },
      acceptanceCriteria: {
        en: [
          "An office's ad › the publisher opens the office profile with its details and ads, with no error.",
          "A company's ad › the publisher opens the company profile.",
          "An individual's ad › the publisher opens their profile.",
        ],
        ar: [
          "إعلان مكتب › الناشر يفتح ملف المكتب ببياناته وإعلاناته دون خطأ.",
          "إعلان شركة › الناشر يفتح ملف الشركة.",
          "إعلان فرد › الناشر يفتح ملفه.",
        ],
      },
      testScenarios: {
        en: [
          "Open an office's ad from the home feed, scroll to the publisher, tap its name: the office profile.",
          "Repeat with an individual's ad.",
        ],
        ar: [
          "افتح إعلان مكتب من الرئيسية، انزل إلى الناشر واضغط اسمه: ملف المكتب.",
          "كرّر مع إعلان فرد.",
        ],
      },
      updatedIn: "fix/office-ad-publisher-profile",
    },
    {
      id: "mobile-company-office-logout",
      title: {
        en: "Signing out of a company or office account leaves for the guest home",
        ar: "تسجيل الخروج من حساب شركة أو مكتب ينقل إلى الرئيسية كزائر",
      },
      priority: "P1",
      story: {
        en: "Signing out from المزيد on a company or office account cleared the session but stayed on that account's tabs. With no identity, the header card and menu had nothing to load, so the screen stayed on its loading skeleton for good. The individual tabs don't have this problem, because they switch to the guest view. The company and office sign-out now waits for the session to clear, then resets navigation to the guest home (the individual tabs), the same place a guest opens the app on.",
        ar: "كان تسجيل الخروج من المزيد في حساب شركة أو مكتب يمسح الجلسة لكنه يبقى على تبويبات ذلك الحساب. ودون هوية لم يكن لبطاقة الرأس والقائمة ما تحمّله، فتبقى الشاشة على هيكل التحميل دائماً. تبويبات الفرد لا تعاني من ذلك لأنها تتحول إلى عرض الزائر. الآن ينتظر تسجيل الخروج في الشركة والمكتب مسح الجلسة ثم ينقل إلى الرئيسية كزائر (تبويبات الفرد)، المكان نفسه الذي يفتح عليه الزائر التطبيق.",
      },
      acceptanceCriteria: {
        en: ["Signing out of a company account opens the guest home, never a skeleton.", "The same for an office account.", "Back doesn't return to the company or office tabs."],
        ar: ["تسجيل الخروج من حساب شركة يفتح الرئيسية كزائر وليس هيكل تحميل.", "وكذلك لحساب مكتب.", "الرجوع لا يعيد إلى تبويبات الشركة أو المكتب."],
      },
      testScenarios: {
        en: ["Sign in as a company, open المزيد › تسجيل الخروج › confirm: the guest home shows.", "Repeat as an office."],
        ar: ["سجّل الدخول كشركة وافتح المزيد ثم تسجيل الخروج وأكّد: تظهر الرئيسية كزائر.", "كرّر كمكتب."],
      },
      updatedIn: "fix/company-logout-stuck",
    },
    {
      id: "mobile-property-back-arrow",
      title: {
        en: "The ad page's back arrow always responds",
        ar: "سهم الرجوع في صفحة الإعلان يستجيب دائماً",
      },
      priority: "P1",
      story: {
        en: "The back arrow at the top of an ad page sometimes did nothing. Opened as the first screen (a notification, a shared link, a chat card) the page had nothing under it, and router.back() silently did nothing; it now goes to the user's home instead (usePropertyActions.handleBack). The arrow's box is also small (32pt) and the photos were drawn after the buttons, which on Android can take the tap: the buttons are now drawn last with elevation, and the arrow gets a 12pt hit slop.",
        ar: "كان سهم الرجوع أعلى صفحة الإعلان أحياناً لا يفعل شيئاً. فعند فتح الصفحة كأول شاشة (من إشعار أو رابط مشاركة أو بطاقة في المحادثة) لم يكن تحتها شيء، فلا يفعل router.back() شيئاً بصمت؛ الآن ينتقل إلى الرئيسية بدلاً من ذلك (usePropertyActions.handleBack). كما أن مربع السهم صغير (32 نقطة) وكانت الصور تُرسم بعد الأزرار، وهو ما قد يأخذ اللمسة في Android: الآن تُرسم الأزرار أخيراً مع elevation، ويحصل السهم على مساحة لمس إضافية 12 نقطة.",
      },
      acceptanceCriteria: {
        en: ["From a list, the back arrow returns to that list.", "Opened from a notification or link, the back arrow goes to home.", "The arrow responds on ads with and without photos, on iOS and Android."],
        ar: ["من القائمة يعيد سهم الرجوع إلى تلك القائمة.", "عند الفتح من إشعار أو رابط ينقل سهم الرجوع إلى الرئيسية.", "يستجيب السهم في الإعلانات بصور ودون صور، في iOS وAndroid."],
      },
      testScenarios: {
        en: ["Open an ad without photos from home and tap back.", "Open an ad from a chat card or shared link and tap back: home opens."],
        ar: ["افتح إعلاناً دون صور من الرئيسية واضغط رجوع.", "افتح إعلاناً من بطاقة محادثة أو رابط مشاركة واضغط رجوع: تفتح الرئيسية."],
      },
      updatedIn: "fix/property-back-arrow",
    },
    {
      id: "mobile-cards-text-overflow-android",
      title: {
        en: "Property and company cards keep their text inside the card on Android",
        ar: "بطاقات العقارات والشركات تُبقي نصها داخل البطاقة في Android",
      },
      priority: "P1",
      story: {
        en: "On Android, text ran past the edge of property and company cards. On property cards (the home sliders, PropertyCard; and the list cards, PropertyListItem) the location in the middle row couldn't shrink, so a long location pushed out of the card instead of ending in «…». On the home's service-company card the النطاق value had no limit and sat in a full-width row with extra padding, so a long list of areas ran out of the card. The location now shrinks to the room left and ends in «…»; النطاق takes the room beside مشاريع مكتملة and ends in «…»; the company name and its categories wrap to at most two lines. On المفضلة > شركات a long category line made the company's name block take the whole width and pushed the heart outside the card; the block now takes only the room the heart leaves.",
        ar: "في Android كان النص يخرج عن حافة بطاقات العقارات والشركات. في بطاقات العقارات (سلايدرات الرئيسية PropertyCard، وبطاقات القائمة PropertyListItem) لم يكن الموقع في الصف الأوسط قابلاً للانكماش، فيخرج الموقع الطويل من البطاقة بدل أن ينتهي بـ«…». وفي بطاقة شركة الخدمات في الرئيسية لم يكن لقيمة النطاق حد، وكانت في صف بعرض كامل مع حشوة إضافية، فتخرج قائمة المناطق الطويلة من البطاقة. الآن ينكمش الموقع إلى المساحة المتبقية وينتهي بـ«…»؛ والنطاق يأخذ المساحة بجانب مشاريع مكتملة وينتهي بـ«…»؛ واسم الشركة وتصنيفاتها يلتفّان في سطرين على الأكثر. وفي المفضلة > شركات كان سطر التصنيفات الطويل يجعل كتلة اسم الشركة تأخذ العرض كله ويدفع القلب خارج البطاقة؛ الآن تأخذ الكتلة المساحة التي يتركها القلب فقط.",
      },
      acceptanceCriteria: {
        en: ["A property with a long location shows it in one line ending in «…», inside the card, on Android and iOS.", "A company serving many areas shows النطاق in one line ending in «…»; مشاريع مكتملة stays visible beside it.", "A long company name or category list wraps to two lines at most and stays inside the card.", "On المفضلة > شركات the heart stays inside the card's top corner whatever the category line's length."],
        ar: ["العقار ذو الموقع الطويل يعرضه في سطر واحد ينتهي بـ«…» داخل البطاقة في Android وiOS.", "الشركة التي تخدم مناطق كثيرة تعرض النطاق في سطر واحد ينتهي بـ«…»، وتبقى مشاريع مكتملة ظاهرة بجانبه.", "اسم الشركة الطويل أو قائمة التصنيفات الطويلة يلتفّان في سطرين على الأكثر ويبقيان داخل البطاقة.", "في المفضلة > شركات يبقى القلب داخل زاوية البطاقة مهما طال سطر التصنيفات."],
      },
      testScenarios: {
        en: ["On Android scroll the home's property sliders and شركات الخدمات: no text crosses a card's edge.", "Open a governorate list on an office profile: the list cards keep the location inside."],
        ar: ["في Android مرّر سلايدرات العقارات وشركات الخدمات في الرئيسية: لا نص يتجاوز حافة البطاقة.", "افتح قائمة محافظة في ملف مكتب: بطاقات القائمة تُبقي الموقع داخلها."],
      },
      updatedIn: "fix/cards-text-overflow-android",
    },
    {
      id: "mobile-auctions-deals-hidden",
      title: {
        en: "Auctions and deals are hidden until they're built",
        ar: "المزادات والصفقات مخفية حتى تُبنى",
      },
      priority: "P1",
      story: {
        en: "Auctions (المزادات) and deals (الصفقات) aren't offered yet, so the app no longer shows them anywhere: the More menu (signed in and guest) has no الخدمات section with الصفقات and المزادات rows, إضافة تنبيه has no عقارات / مزادات tabs and opens straight on the property alert, and its intro and the empty تنبيهاتي text no longer mention auctions. Everything is behind one switch, shared/config/features.ts (auctions, deals), so turning a feature on brings its entry points back. An auctions alert saved earlier still shows in تنبيهاتي and still opens its own form when edited.",
        ar: "المزادات والصفقات غير متاحة بعد، فلم يعد التطبيق يعرضها في أي مكان: قائمة المزيد (للمسجّل والزائر) بلا قسم الخدمات وصفّي الصفقات والمزادات، وإضافة تنبيه بلا تبويبي عقارات / مزادات وتفتح مباشرة على تنبيه العقارات، ونصها التعريفي ونص تنبيهاتي الفارغة لم يعودا يذكران المزادات. كل ذلك خلف مفتاح واحد في shared/config/features.ts (auctions وdeals)، فتفعيل الميزة يعيد مداخلها. وتنبيه المزادات المحفوظ سابقاً ما زال يظهر في تنبيهاتي ويفتح نموذجه عند التعديل.",
      },
      acceptanceCriteria: {
        en: ["The More menu shows no الصفقات or المزادات, signed in or as a guest.", "إضافة تنبيه has no tabs; the property form shows directly and the intro reads «تابع العقارات والخدمات التي تهمك…».", "The empty تنبيهاتي text mentions properties only.", "Editing an existing auctions alert still opens the auctions form."],
        ar: ["قائمة المزيد لا تعرض الصفقات ولا المزادات، للمسجّل أو الزائر.", "إضافة تنبيه بلا تبويبات؛ ويظهر نموذج العقارات مباشرة ونصه «تابع العقارات والخدمات التي تهمك…».", "نص تنبيهاتي الفارغة يذكر العقارات فقط.", "تعديل تنبيه مزادات موجود ما زال يفتح نموذج المزادات."],
      },
      testScenarios: {
        en: ["Open المزيد signed in and signed out: no الخدمات section.", "Open إضافة تنبيه from نشاطي: no مزادات tab."],
        ar: ["افتح المزيد مسجلاً ثم زائراً: لا قسم للخدمات.", "افتح إضافة تنبيه من نشاطي: لا يوجد تبويب مزادات."],
      },
      updatedIn: "feat/hide-auctions-deals",
    },
    {
      id: "mobile-office-public-profile",
      title: {
        en: "Office profile: عن المكتب / الخدمات / الاعلانات by governorate, with ابدأ المحادثة and اتصال",
        ar: "ملف المكتب: عن المكتب / الخدمات / الاعلانات حسب المحافظة، مع ابدأ المحادثة واتصال",
      },
      priority: "P1",
      story: {
        en: "An office's public profile (/office/<id>) follows the Figma frames. The bottom bar has ابدأ المحادثة (opens a chat with the office; a guest is asked to sign in) and اتصال (calls the office's contact number). An office with no contact number, or one it hides, shows ابدأ المحادثة alone; the old طلب عرض سعر button is gone. The tabs read عن المكتب / الخدمات / الاعلانات in Almarai 14. الخدمات shows each service as a card with a round navy icon above its title and description. الاعلانات shows one card per governorate where the office has live ads: the governorate, the categories it lists there (five, then +N), how many ads, and when the newest went up. A card opens that governorate's screen: its name as the title, بيع / ايجار / بدل tabs, the number of ads, and the office's ads there as list cards; an exchange ad shows «طلب <year> مع <year>». Only live ads count: drafts, expired and hidden ads no longer appear on the profile or in its الاعلانات number.",
        ar: "ملف المكتب العام (/office/<id>) يتبع إطارات فيجما. الشريط السفلي فيه ابدأ المحادثة (يفتح محادثة مع المكتب، ويُطلب من الزائر تسجيل الدخول) واتصال (يتصل برقم المكتب). المكتب الذي لا رقم له أو يخفي رقمه يظهر له ابدأ المحادثة وحده، وأُزيل زر طلب عرض سعر القديم. التبويبات عن المكتب / الخدمات / الاعلانات بخط المراعي 14. الخدمات تعرض كل خدمة في بطاقة فوق عنوانها ووصفها أيقونة دائرية كحلية. الاعلانات تعرض بطاقة لكل محافظة فيها إعلانات منشورة للمكتب: اسم المحافظة، والفئات التي يعلن عنها هناك (خمس ثم +N)، وعدد الإعلانات، ومتى نُشر أحدثها. البطاقة تفتح شاشة المحافظة: اسمها عنواناً، وتبويبات بيع / ايجار / بدل، وعدد الإعلانات، وإعلانات المكتب هناك كبطاقات قائمة؛ وإعلان البدل يعرض «طلب <سنة> مع <سنة>». تُحسب الإعلانات المنشورة فقط: المسودات والمنتهية والمخفية لم تعد تظهر في الملف ولا في عدد الاعلانات.",
      },
      acceptanceCriteria: {
        en: ["With a contact number the bar shows ابدأ المحادثة and اتصال; without one only ابدأ المحادثة.", "اتصال dials the office's number; ابدأ المحادثة opens the chat, or asks a guest to sign in.", "Each service card has the round navy icon, then the title and description.", "الاعلانات lists one card per governorate with its categories, ad count and last-ad time; a card opens that governorate.", "The governorate screen's بيع / ايجار / بدل tabs show only that deal's ads there, with the count; exchange cards show both years.", "Draft, expired and hidden ads don't appear anywhere on the profile."],
        ar: ["مع رقم تواصل يعرض الشريط ابدأ المحادثة واتصال؛ ودونه ابدأ المحادثة فقط.", "اتصال يطلب رقم المكتب؛ وابدأ المحادثة يفتح المحادثة أو يطلب من الزائر تسجيل الدخول.", "كل بطاقة خدمة فيها الأيقونة الدائرية الكحلية ثم العنوان والوصف.", "الاعلانات تعرض بطاقة لكل محافظة بفئاتها وعدد إعلاناتها ووقت آخر إعلان؛ والبطاقة تفتح المحافظة.", "تبويبات بيع / ايجار / بدل في شاشة المحافظة تعرض إعلانات ذلك النوع هناك فقط مع العدد؛ وبطاقات البدل تعرض السنتين.", "المسودات والإعلانات المنتهية والمخفية لا تظهر في أي مكان من الملف."],
      },
      testScenarios: {
        en: ["Open an office with a number and one without: compare the bottom bars.", "Open الاعلانات on an office with ads in two governorates; open one, switch to ايجار and بدل."],
        ar: ["افتح مكتباً له رقم وآخر بلا رقم: قارن الشريط السفلي.", "افتح الاعلانات لمكتب له إعلانات في محافظتين؛ افتح إحداهما وبدّل إلى ايجار ثم بدل."],
      },
      figmaFrameUrls: [
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=1326-43048", label: { en: "About tab", ar: "عن المكتب" } },
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=1258-120465", label: { en: "Services, no phone", ar: "الخدمات بلا رقم" } },
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=1258-120961", label: { en: "Ads by governorate", ar: "الاعلانات حسب المحافظة" } },
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=1258-121320", label: { en: "Governorate ads", ar: "إعلانات المحافظة" } },
      ],
      updatedIn: "feat/office-profile-figma",
    },
    {
      id: 'mobile-add-ad-categories-industrial-jakhour',
      title: {
        en: 'Add ad: «صناعي» and «جاخور» categories for sale and rent',
        ar: 'إضافة إعلان: فئتا «صناعي» و«جاخور» للبيع والإيجار',
      },
      priority: 'P2',
      story: {
        en: "Owner request (2026-12-09): «فئة العقار» on a sale or rent ad (person and office) now ends with «صناعي» and «جاخور», after مزرعة. صناعي has تجاري's fields (عمر العقار، عدد الوحدات أو المحلات، الدخل الشهري); جاخور has مزرعة's (مزروعة / مبنية). بدل still offers أرض and بيت only. جاخور is a new API category (JAKHOUR, an additive migration); صناعي (INDUSTRIAL) already existed but was no longer offered. Both show on the ad, in alerts' فئة العقار, in the website's search and add-ad form, and in the admin.",
        ar: "طلب المالك (2026-12-09): «فئة العقار» في إعلان البيع أو الإيجار (للفرد والمكتب) تنتهي الآن بـ«صناعي» و«جاخور» بعد مزرعة. لصناعي حقول تجاري (عمر العقار، عدد الوحدات أو المحلات، الدخل الشهري)، ولجاخور حقول مزرعة (مزروعة / مبنية). والبدل ما زال يعرض أرض وبيت فقط. جاخور فئة جديدة في الـ API (JAKHOUR، ترحيل إضافي)، وصناعي (INDUSTRIAL) كانت موجودة لكنها لم تعد معروضة. وتظهر الفئتان على الإعلان وفي فئة العقار بالتنبيهات وفي بحث الموقع ونموذج إضافة الإعلان فيه وفي لوحة الإدارة.",
      },
      acceptanceCriteria: {
        en: [
          'Sale and rent: «فئة العقار» lists بيت … مزرعة, then صناعي, جاخور.',
          'صناعي shows عمر العقار، عدد الوحدات أو المحلات، الدخل الشهري; جاخور shows مزروعة / مبنية.',
          'بدل lists أرض and بيت only.',
          'A published صناعي / جاخور ad shows its category label in the app, the website and the admin.',
        ],
        ar: [
          'البيع والإيجار: «فئة العقار» تعرض بيت … مزرعة ثم صناعي وجاخور.',
          'صناعي يعرض عمر العقار وعدد الوحدات أو المحلات والدخل الشهري؛ وجاخور يعرض مزروعة / مبنية.',
          'البدل يعرض أرض وبيت فقط.',
          'إعلان صناعي / جاخور المنشور يعرض اسم فئته في التطبيق والموقع ولوحة الإدارة.',
        ],
      },
      testScenarios: {
        en: [
          'As a person and as an office: إضافة إعلان › بيع › فئة العقار › جاخور; fill مزروعة; publish; open the ad.',
          'Same with صناعي and الإيجار; check عدد الوحدات and الدخل الشهري on the ad.',
          'Make an alert for جاخور; publish a matching ad: the alert fires.',
        ],
        ar: [
          'كفرد وكمكتب: إضافة إعلان › بيع › فئة العقار › جاخور؛ اختر مزروعة؛ انشر؛ افتح الإعلان.',
          'كرر مع صناعي والإيجار؛ تحقق من عدد الوحدات والدخل الشهري على الإعلان.',
          'أنشئ تنبيهاً لجاخور؛ انشر إعلاناً مطابقاً: يصل التنبيه.',
        ],
      },
      updatedIn: 'hotfix/categories-industrial-jakhour',
    },
    {
      id: "mobile-add-ad-category-fields",
      title: {
        en: "Add ad: fields follow the property category (requirements document), with phone and WhatsApp toggles",
        ar: "إضافة إعلان: الحقول تتبع فئة العقار (وثيقة المتطلبات)، مع مفاتيح رقم الهاتف والواتساب",
      },
      priority: "P1",
      story: {
        en: "The إضافة إعلان form, its preview and the edit screen follow the Figma frames, and which fields show depends on the property category, per the client's requirements document: بيت: عمر العقار، الغرف، الحمامات، عدد الأدوار. شقة: عمر العقار، الغرف، الحمامات، رقم الدور (0 shows as الأرضي) instead of a floors count. عمارة: عمر العقار، عدد الأدوار، عدد الشقق، حالة التأجير (مؤجرة بالكامل / مؤجرة جزئياً / غير مؤجرة) and مدخول العقار; no rooms or baths. أرض: نوع التخصيص (سكني / استثماري / تجاري / حرفي) and حالة التخصيص. تجاري and استثماري: عمر العقار، عدد الوحدات أو المحلات، الدخل الشهري; no rooms or baths. شاليه: عمر العقار، الغرف، الحمامات. مزرعة: مزروعة and مبنية (yes / no). بيع and إيجار offer بيت، شقة، عمارة، أرض، تجاري، استثماري، شاليه، مزرعة (مكتب is no longer offered; an older ad keeps it); بدل offers أرض and بيت only. حالة التخصيص of an exchange ad stays in its own section. السعر، مدخول العقار، رقم الهاتف and رقم الواتساب are switches that reveal their input; a number is on the ad only while its switch is on. المزايا is a dropdown with a multi-select sheet. Package holders choose إعلان عادي or إعلان مميز. Saving a draft lands on نشاطي > مسودة with a green toast. The ad page shows the category's facts that have a value.",
        ar: "نموذج إضافة إعلان ومعاينته وشاشة التعديل تتبع إطارات فيجما، والحقول الظاهرة تعتمد على فئة العقار وفق وثيقة متطلبات العميل: بيت: عمر العقار، الغرف، الحمامات، عدد الأدوار. شقة: عمر العقار، الغرف، الحمامات، رقم الدور (0 يظهر «الأرضي») بدل عدد الأدوار. عمارة: عمر العقار، عدد الأدوار، عدد الشقق، حالة التأجير (مؤجرة بالكامل / مؤجرة جزئياً / غير مؤجرة) ومدخول العقار؛ بلا غرف أو حمامات. أرض: نوع التخصيص (سكني / استثماري / تجاري / حرفي) وحالة التخصيص. تجاري واستثماري: عمر العقار، عدد الوحدات أو المحلات، الدخل الشهري؛ بلا غرف أو حمامات. شاليه: عمر العقار، الغرف، الحمامات. مزرعة: مزروعة ومبنية (نعم / لا). البيع والإيجار يعرضان: بيت، شقة، عمارة، أرض، تجاري، استثماري، شاليه، مزرعة (لم يعد مكتب متاحاً، والإعلان القديم يحتفظ به)؛ والبدل يعرض أرض وبيت فقط. وحالة التخصيص لإعلان البدل تبقى في قسمها. السعر ومدخول العقار ورقم الهاتف ورقم الواتساب مفاتيح تُظهر حقلها؛ والرقم يظهر في الإعلان فقط ما دام مفتاحه مفعّلاً. المزايا قائمة منسدلة باختيار متعدد. أصحاب الباقات يختارون إعلان عادي أو إعلان مميز. حفظ المسودة ينقل إلى نشاطي ثم مسودة مع إشعار أخضر. وصفحة الإعلان تعرض حقائق الفئة التي لها قيمة.",
      },
      acceptanceCriteria: {
        en: ["Each of the eight categories shows exactly its fields from the table and none of the others.", "شقة shows رقم الدور and no عدد الأدوار; the preview shows «الأرضي» for floor 0.", "عمارة on a rent ad shows مدخول العقار in the category block; on a sale ad it is the مدخول العقار switch in the price section.", "Switching category drops what the old one had: the published ad carries only the new category's fields.", "Switching to بدل clears a category that بدل does not offer; the category sheet lists only أرض and بيت.", "With both contact switches off the ad is published with no phone or WhatsApp number.", "حفظ كمسودة opens نشاطي on the مسودة filter with the toast 'تم حفظ الاعلان كمسودة بنجاح.'", "Editing an older ad in a category no longer offered (e.g. مكتب or سكني) keeps its category.", "The ad page lists رقم الدور، عدد الشقق، حالة التأجير، نوع التخصيص، عدد الوحدات، الدخل الشهري، مزروعة / مبنية where the ad has them.", "On the ad page each fact's label is grey and its value bold navy (#15304D), like the stats on the ad card."],
        ar: ["كل فئة من الفئات الثماني تعرض حقولها من الجدول فقط ولا شيء غيرها.", "الشقة تعرض رقم الدور دون عدد الأدوار؛ والمعاينة تعرض «الأرضي» للدور 0.", "العمارة في إعلان الإيجار تعرض مدخول العقار ضمن حقول الفئة؛ وفي البيع يبقى مفتاح مدخول العقار في قسم السعر.", "تغيير الفئة يُسقط حقول الفئة السابقة: الإعلان المنشور يحمل حقول الفئة الجديدة فقط.", "التحويل إلى بدل يمسح الفئة غير المتاحة للبدل؛ وقائمة الفئات تعرض أرض وبيت فقط.", "عند إيقاف مفتاحي التواصل يُنشر الإعلان بلا رقم هاتف أو واتساب.", "حفظ كمسودة يفتح نشاطي على تصفية مسودة مع الإشعار 'تم حفظ الاعلان كمسودة بنجاح.'", "تعديل إعلان قديم بفئة لم تعد متاحة (مثل مكتب أو سكني) يُبقي فئته.", "صفحة الإعلان تعرض رقم الدور وعدد الشقق وحالة التأجير ونوع التخصيص وعدد الوحدات والدخل الشهري ومزروعة / مبنية حيث وُجدت.", "في صفحة الإعلان تكون تسمية كل حقل رمادية وقيمته بالأزرق الداكن العريض (#15304D)، مثل إحصاءات بطاقة الإعلان."],
      },
      testScenarios: {
        en: ["For each of the eight categories, open إضافة إعلان and compare the fields with the table.", "Publish a land ad with نوع التخصيص تجاري and a farm marked مزروعة; open each ad: the facts show.", "Pick عمارة, fill عدد الشقق, switch to شقة: عدد الشقق is gone and رقم الدور shows.", "Pick شقة, switch to بدل: the category is empty and the sheet shows أرض and بيت."],
        ar: ["لكل فئة من الفئات الثماني افتح إضافة إعلان وقارن الحقول بالجدول.", "انشر إعلان أرض بنوع تخصيص تجاري وإعلان مزرعة مزروعة؛ افتح كل إعلان: تظهر الحقائق.", "اختر عمارة واملأ عدد الشقق ثم حوّل إلى شقة: يختفي عدد الشقق ويظهر رقم الدور.", "اختر شقة ثم حوّل إلى بدل: الفئة تُمسح والقائمة تعرض أرض وبيت."],
      },
      figmaFrameUrls: [
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=8782-33090',
          label: { en: 'Default (free ad)', ar: 'الافتراضي (إعلان مجاني)' },
        },
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=8796-70046',
          label: { en: 'Switches on/off', ar: 'المفاتيح مفعّلة/موقوفة' },
        },
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=8789-50290',
          label: { en: 'With packages', ar: 'مع الباقات' },
        },
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=8791-50919',
          label: { en: 'Three steppers', ar: 'ثلاثة عدّادات' },
        },
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=8791-52501',
          label: { en: 'Exchange', ar: 'بدل' },
        },
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=8796-58476',
          label: { en: 'Preview', ar: 'المعاينة' },
        },
        {
          url: 'https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=8796-59268',
          label: { en: 'Draft saved', ar: 'حفظ المسودة' },
        },
      ],
      updatedIn: "fix/property-details-colors",
    },
    {
      id: "mobile-add-ad-clear-price-owner",
      title: {
        en: "Add ad: a clear price (the owner box is gone)",
        ar: "إضافة إعلان: سعر واضح (أُزيلت خانة المالك)",
      },
      priority: "P0",
      story: {
        en: "Per the Ministry of Commerce decision (December 2024) an advertised price must be clear and fixed. Publishing an ad whose تفاصيل الاعلان qualifies the price with «حد», «سوم» or «مراجعة» stops with «السعر غير واضح» and the rule; the server refuses it too. The individual's preview no longer has the «أنا مالك العقار» box (removed by the owner), and publishing doesn't ask about ownership. Ads published with it before keep «المعلن هو المالك» on their page. Saving a draft is not blocked by the price check.",
        ar: "وفق قرار وزارة التجارة (ديسمبر 2024) يجب أن يكون السعر المعلن واضحاً ومحدداً. نشر إعلان في تفاصيله «حد» أو «سوم» أو «مراجعة» بجانب السعر يتوقف برسالة «السعر غير واضح» ونص القاعدة؛ والخادم يرفضه أيضاً. ولم تعد في معاينة الفرد خانة «أنا مالك العقار» (أزالها المالك)، ولا يسأل النشر عن الملكية. والإعلانات التي نُشرت بها من قبل تبقى صفحتها تعرض «المعلن هو المالك». وحفظ المسودة لا يمنعه فحص السعر.",
      },
      acceptanceCriteria: {
        en: ["«السعر على السوم» in the details blocks publishing with the rule's message; «الحد الشمالي شارع» does not.", "The preview has no «أنا مالك العقار» box, and an individual's ad publishes without «أكّد ملكية العقار».", "حفظ كمسودة works with an unclear price."],
        ar: ["«السعر على السوم» في التفاصيل يمنع النشر برسالة القاعدة؛ و«الحد الشمالي شارع» لا يمنعه.", "لا توجد خانة «أنا مالك العقار» في المعاينة، ويُنشر إعلان الفرد دون رسالة «أكّد ملكية العقار».", "حفظ كمسودة يعمل مع سعر غير واضح."],
      },
      testScenarios: {
        en: ["Write «السعر حد 120 ألف» in the details and press نشر: refused with the message.", "Remove it and press نشر: it publishes, with no owner box or ownership question."],
        ar: ["اكتب «السعر حد 120 ألف» في التفاصيل واضغط نشر: يُرفض مع الرسالة.", "احذفها واضغط نشر: يُنشر دون خانة المالك أو سؤال عن الملكية."],
      },
      updatedIn: "fix/remove-owner-checkbox",
    },
    {
      id: "mobile-ad-contact-methods-respected",
      title: {
        en: "Ad page: only the contact methods chosen in «طرق التواصل»",
        ar: "صفحة الإعلان: طرق التواصل المختارة فقط",
      },
      priority: "P0",
      story: {
        en: "When adding or editing an ad, «طرق التواصل» has «رقم الهاتف» and «الواتساب» toggles. The ad keeps that choice: its page and sheet show «اتصال» only when «رقم الهاتف» is on, and «واتساب» only when «الواتساب» is on. «مراسلة» is always there. With both off, the server doesn't give out the advertiser's number for that ad either; before this fix, the page fell back to the account's phone and still showed both buttons. Ads published before this change keep showing what they had.",
        ar: "عند إضافة إعلان أو تعديله، تحتوي «طرق التواصل» على مفتاحي «رقم الهاتف» و«الواتساب». ويحفظ الإعلان هذا الاختيار: فتعرض صفحته ونافذته زر «اتصال» فقط عند تفعيل «رقم الهاتف»، وزر «واتساب» فقط عند تفعيل «الواتساب»، أما «مراسلة» فتظهر دائماً. وعند إيقاف الاثنين لا يعطي الخادم رقم المعلن لهذا الإعلان أيضاً؛ وقبل هذا الإصلاح كانت الصفحة تعود إلى رقم الحساب وتعرض الزرين. والإعلانات المنشورة قبل هذا التغيير تبقى كما كانت.",
      },
      acceptanceCriteria: {
        en: ["Both toggles off: the published ad shows only «مراسلة».", "Only «رقم الهاتف» on: «اتصال» and «مراسلة», no «واتساب».", "Editing the ad, switching a toggle counts as a change (leaving unsaved asks first), and after saving the page follows the new choice."],
        ar: ["إيقاف المفتاحين: يعرض الإعلان المنشور «مراسلة» فقط.", "تفعيل «رقم الهاتف» فقط: «اتصال» و«مراسلة» دون «واتساب».", "عند تعديل الإعلان يُعدّ تغيير المفتاح تعديلاً (والخروج دون حفظ يسأل أولاً)، وبعد الحفظ تتبع الصفحة الاختيار الجديد."],
      },
      testScenarios: {
        en: ["Add an ad with «رقم الهاتف» and «الواتساب» off and publish it; open it from another account: only «مراسلة».", "Edit it, turn «الواتساب» on with a number and save: «واتساب» appears, «اتصال» doesn't."],
        ar: ["أضف إعلاناً مع إيقاف «رقم الهاتف» و«الواتساب» وانشره؛ افتحه من حساب آخر: «مراسلة» فقط.", "عدّله وفعّل «الواتساب» برقم واحفظ: يظهر «واتساب» ولا يظهر «اتصال»."],
      },
      updatedIn: "fix/ad-contact-preferences",
    },
    {
      id: "mobile-activity-active-ad-title-rtl",
      title: {
        en: "My Activity: an active ad's title starts on the right",
        ar: "نشاطي: عنوان الإعلان النشط يبدأ من اليمين",
      },
      priority: "P2",
      story: {
        en: "In «نشاطي» › الإعلانات, an active ad's card title (e.g. «شقة للبيع») reads right to left and starts on the right, like the price row, the archived and draft cards and the rest of the Arabic screen. It used to sit on the left.",
        ar: "في «نشاطي» › الإعلانات، يُقرأ عنوان بطاقة الإعلان النشط (مثل «شقة للبيع») من اليمين إلى اليسار ويبدأ من اليمين، مثل صف السعر وبطاقات المؤرشف والمسودة وبقية الشاشة العربية. وكان يظهر على اليسار.",
      },
      acceptanceCriteria: {
        en: ["An active ad's title starts at the card's right edge.", "Hidden and featured active ads show their title the same way."],
        ar: ["عنوان الإعلان النشط يبدأ من الحافة اليمنى للبطاقة.", "الإعلانات النشطة المخفية والمميزة تعرض عنوانها بالطريقة نفسها."],
      },
      testScenarios: {
        en: ["Open نشاطي › الإعلانات with an active ad: its title sits on the right, above the price."],
        ar: ["افتح نشاطي › الإعلانات مع إعلان نشط: يظهر عنوانه على اليمين فوق السعر."],
      },
      updatedIn: "fix/activity-ad-title-rtl",
    },
    {
      id: "mobile-add-ad-back-after-draft",
      title: {
        en: "Add ad: Back from a new ad returns where it was opened, never to an empty preview",
        ar: "إضافة إعلان: الرجوع من إعلان جديد يعود إلى مكان فتحه، لا إلى معاينة فارغة",
      },
      priority: "P1",
      story: {
        en: "After «حفظ كمسودة» (or publishing) takes the user to نشاطي, tapping «+» opens a fresh ad form. Back from that form returns to نشاطي as it was. Before this fix, the old «معاينة الإعلان» stayed behind the new form, so Back opened an empty preview. Every later «+» starts from the form too, and the form's own «معاينة» and Back work as before.",
        ar: "بعد أن ينقل «حفظ كمسودة» (أو النشر) المستخدم إلى نشاطي، يفتح «+» نموذج إعلان جديداً. والرجوع من هذا النموذج يعود إلى نشاطي كما كانت. وقبل هذا الإصلاح كانت «معاينة الإعلان» القديمة تبقى خلف النموذج الجديد، فيفتح الرجوع معاينة فارغة. وكل «+» بعد ذلك يبدأ من النموذج أيضاً، و«معاينة» النموذج والرجوع منها يعملان كما كانا.",
      },
      acceptanceCriteria: {
        en: ["Save a draft, then «+» › Back: نشاطي, not «معاينة الإعلان».", "Repeating «+» › Back keeps returning to نشاطي.", "From the form, «معاينة» then Back returns to the form with its data."],
        ar: ["احفظ مسودة، ثم «+» › رجوع: نشاطي، لا «معاينة الإعلان».", "تكرار «+» › رجوع يعود دائماً إلى نشاطي.", "من النموذج، «معاينة» ثم رجوع يعود إلى النموذج ببياناته."],
      },
      testScenarios: {
        en: ["Create an ad, open its preview, tap «حفظ كمسودة»; on نشاطي tap «+», then Back.", "Do the same as a company account (its home instead of نشاطي)."],
        ar: ["أنشئ إعلاناً وافتح معاينته واضغط «حفظ كمسودة»؛ في نشاطي اضغط «+» ثم رجوع.", "كرر ذلك بحساب شركة (صفحتها الرئيسية بدلاً من نشاطي)."],
      },
      updatedIn: "fix/add-ad-back-after-draft",
    },
    {
      id: "mobile-activity-toast-auto-dismiss",
      title: {
        en: "My Activity: the draft-saved and ad-updated toasts hide by themselves",
        ar: "نشاطي: رسالتا حفظ المسودة وتحديث الإعلان تختفيان تلقائياً",
      },
      priority: "P1",
      story: {
        en: "After «حفظ كمسودة» the user lands on نشاطي › مسودة with «تم حفظ الاعلان كمسودة بنجاح.». After saving an ad edit, the app goes back to the screen the edit was opened from (نشاطي for a user), with «تم تحديث بيانات الإعلان بنجاح.». Either toast fades out by itself about 3.5 seconds later. Before this fix, both stayed on screen until the user left. A second toast shown meanwhile gets its own full time.",
        ar: "بعد «حفظ كمسودة» ينتقل المستخدم إلى نشاطي › مسودة مع رسالة «تم حفظ الاعلان كمسودة بنجاح.»، وبعد حفظ تعديل إعلان يعود التطبيق إلى الشاشة التي فُتح منها التعديل (نشاطي للمستخدم) مع «تم تحديث بيانات الإعلان بنجاح.». وتختفي كل منهما تلقائياً بعد نحو 3.5 ثانية. وقبل هذا الإصلاح كانتا تبقيان على الشاشة حتى يغادرها المستخدم. وأي رسالة ثانية تظهر في الأثناء تأخذ وقتها كاملاً.",
      },
      acceptanceCriteria: {
        en: ["Save a draft: the toast shows on نشاطي and disappears within about 4 seconds without touching anything.", "Save an ad edit: «تم تحديث بيانات الإعلان بنجاح.» disappears the same way."],
        ar: ["احفظ مسودة: تظهر الرسالة في نشاطي وتختفي خلال نحو 4 ثوانٍ دون لمس أي شيء.", "احفظ تعديل إعلان: تختفي «تم تحديث بيانات الإعلان بنجاح.» بالطريقة نفسها."],
      },
      testScenarios: {
        en: ["Add an ad, open its preview, tap «حفظ كمسودة» and wait 10 seconds on نشاطي: the toast is gone.", "Edit an active ad, save, and wait on نشاطي: the toast is gone."],
        ar: ["أضف إعلاناً وافتح معاينته واضغط «حفظ كمسودة» وانتظر 10 ثوانٍ في نشاطي: اختفت الرسالة.", "عدّل إعلاناً نشطاً واحفظ وانتظر في نشاطي: اختفت الرسالة."],
      },
      updatedIn: "fix/office-edit-ad-layout",
    },
    {
      id: "mobile-request-quote-description-above-keyboard",
      title: {
        en: "Request a quote: «وصف» stays above the keyboard while typing",
        ar: "طلب عرض سعر: حقل «وصف» يبقى فوق لوحة المفاتيح أثناء الكتابة",
      },
      priority: "P1",
      story: {
        en: "In «+» › طلب عرض سعر, tapping «وصف» opens the keyboard and scrolls the form so the box and its label sit just above it, with the «تم» bar. The user sees what they type. Before this fix, the box stayed under the keyboard. Tapping «تم» closes the keyboard, and the form can still be scrolled to «مرفقات» and the submit button.",
        ar: "في «+» › طلب عرض سعر، يؤدي الضغط على «وصف» إلى فتح لوحة المفاتيح وتمرير النموذج بحيث يظهر الحقل وعنوانه فوقها مباشرة مع شريط «تم»، فيرى المستخدم ما يكتبه. وقبل هذا الإصلاح كان الحقل يبقى تحت لوحة المفاتيح. والضغط على «تم» يغلق لوحة المفاتيح، ويمكن تمرير النموذج إلى «مرفقات» وزر الإرسال.",
      },
      acceptanceCriteria: {
        en: ["Tapping «وصف» shows the whole box above the keyboard.", "Several lines typed stay visible inside the box.", "Moving from the price fields to «وصف» also brings it into view."],
        ar: ["الضغط على «وصف» يُظهر الحقل كاملاً فوق لوحة المفاتيح.", "الأسطر المكتوبة تبقى ظاهرة داخل الحقل.", "الانتقال من حقول السعر إلى «وصف» يُظهره أيضاً."],
      },
      testScenarios: {
        en: ["On an iPhone (a small one too), open «+» › طلب عرض سعر, tap «وصف» and type a few lines.", "Type a price, then tap «وصف» without closing the keyboard."],
        ar: ["على آيفون (وصغير أيضاً) افتح «+» › طلب عرض سعر واضغط «وصف» واكتب عدة أسطر.", "اكتب سعراً ثم اضغط «وصف» دون إغلاق لوحة المفاتيح."],
      },
      updatedIn: "fix/request-form-keyboard",
    },
    {
      id: "mobile-guest-favorite-sign-in",
      title: {
        en: "Guest: tapping a heart asks to sign in or create an account",
        ar: "الزائر: الضغط على القلب يطلب تسجيل الدخول أو إنشاء حساب",
      },
      priority: "P1",
      story: {
        en: "A guest who taps the heart on an ad (its sheet from Home or search, a card, an alert's matches, an office's ads) or on a company or office card sees the sign-in sheet, with «تسجيل الدخول» and «إنشاء حساب». Nothing is saved. Before this fix, an ad's heart did nothing at all, and a company's heart showed a plain alert with no way to sign in. The ad page's heart already asked, and still does. Signed-in users save favorites as before.",
        ar: "عندما يضغط الزائر على القلب في إعلان (نافذته من الرئيسية أو البحث، أو بطاقة، أو نتائج تنبيه، أو إعلانات مكتب) أو في بطاقة شركة أو مكتب، تظهر نافذة تسجيل الدخول مع «تسجيل الدخول» و«إنشاء حساب»، ولا يُحفظ شيء. وقبل هذا الإصلاح لم يكن قلب الإعلان يفعل شيئاً، وكان قلب الشركة يعرض تنبيهاً بلا طريقة لتسجيل الدخول. وصفحة الإعلان كانت تطلب ذلك وما زالت. والمستخدم المسجّل يحفظ المفضلة كما كان.",
      },
      acceptanceCriteria: {
        en: ["As a guest, the heart on an ad's sheet opens the sign-in sheet.", "The heart on a company or office card opens the same sheet.", "Its buttons lead to sign-in or account creation; closing it returns to the ad.", "Signed in, the heart saves and unsaves as before."],
        ar: ["كزائر، القلب في نافذة الإعلان يفتح نافذة تسجيل الدخول.", "القلب في بطاقة شركة أو مكتب يفتح النافذة نفسها.", "أزرارها تقود إلى تسجيل الدخول أو إنشاء حساب، وإغلاقها يعيد إلى الإعلان.", "بعد تسجيل الدخول، القلب يحفظ ويلغي الحفظ كما كان."],
      },
      testScenarios: {
        en: ["Without logging in, open an ad from Home and tap its heart.", "Tap the heart on a company card in الشركات and on a search result."],
        ar: ["دون تسجيل الدخول افتح إعلاناً من الرئيسية واضغط قلبه.", "اضغط القلب في بطاقة شركة في الشركات وفي نتيجة بحث."],
      },
      updatedIn: "fix/guest-favorite-auth-prompt",
    },
    {
      id: "mobile-company-quote-sheet-description-above-keyboard",
      title: {
        en: "A company's «تقديم طلب سعر» sheet: «وصف» stays above the keyboard",
        ar: "نافذة «تقديم طلب سعر» للشركة: حقل «وصف» يبقى فوق لوحة المفاتيح",
      },
      priority: "P1",
      story: {
        en: "On a company's or office's profile, «طلب عرض سعر» opens the «تقديم طلب سعر» sheet. Tapping «وصف» there opens the keyboard and scrolls the sheet so the box and its label sit above «إرسال الطلب» and the keyboard, and the user sees what they type. Before this fix, the sheet rose with the keyboard but its content didn't scroll, so «وصف» stayed hidden under the button. The «+» › طلب عرض سعر form got the same fix earlier (mobile-request-quote-description-above-keyboard).",
        ar: "في ملف شركة أو مكتب، يفتح «طلب عرض سعر» نافذة «تقديم طلب سعر». والضغط على «وصف» فيها يفتح لوحة المفاتيح ويمرّر النافذة بحيث يظهر الحقل وعنوانه فوق «إرسال الطلب» ولوحة المفاتيح، فيرى المستخدم ما يكتبه. وقبل هذا الإصلاح كانت النافذة ترتفع مع لوحة المفاتيح دون أن يتحرك محتواها، فيبقى «وصف» مخفياً تحت الزر. ونموذج «+» › طلب عرض سعر حصل على الإصلاح نفسه سابقاً.",
      },
      acceptanceCriteria: {
        en: ["Tapping «وصف» shows the whole box above «إرسال الطلب».", "Several typed lines stay visible.", "Closing the keyboard leaves the sheet usable, and «مرفقات» can still be reached."],
        ar: ["الضغط على «وصف» يُظهر الحقل كاملاً فوق «إرسال الطلب».", "الأسطر المكتوبة تبقى ظاهرة.", "إغلاق لوحة المفاتيح يُبقي النافذة قابلة للاستخدام، ويمكن الوصول إلى «مرفقات»."],
      },
      testScenarios: {
        en: ["Open a company's profile, tap «طلب عرض سعر», tap «وصف» and type a few lines (a small iPhone too).", "Type a price, then tap «وصف» without closing the keyboard."],
        ar: ["افتح ملف شركة واضغط «طلب عرض سعر» ثم «وصف» واكتب عدة أسطر (وعلى آيفون صغير أيضاً).", "اكتب سعراً ثم اضغط «وصف» دون إغلاق لوحة المفاتيح."],
      },
      updatedIn: "fix/quote-sheet-keyboard",
    },
    {
      id: "mobile-delete-account-leaves-to-guest",
      title: {
        en: "Deleting the whole account leaves no account screens behind",
        ar: "حذف الحساب بالكامل لا يترك أي شاشة من شاشات الحساب",
      },
      priority: "P1",
      story: {
        en: "From «اعدادات الحساب», «حذف الحساب بالكامل» (or deleting a single-profile account) signs out at once and opens the login screen over the guest home. Back or closing the login shows the guest home, never the deleted account's screens. Before this fix, from a company or office, the company's layout stayed beneath, signed out, until the app was restarted. Deactivating the account and «تسجيل الخروج من جميع الأجهزة» end the same way.",
        ar: "من «اعدادات الحساب»، يؤدي «حذف الحساب بالكامل» (أو حذف حساب بملف واحد) إلى تسجيل الخروج فوراً وفتح شاشة تسجيل الدخول فوق صفحة الزائر. والرجوع أو إغلاق شاشة الدخول يُظهر صفحة الزائر، لا شاشات الحساب المحذوف. وقبل هذا الإصلاح، من شركة أو مكتب، كان تصميم الشركة يبقى تحتها دون تسجيل دخول حتى إعادة تشغيل التطبيق. وتعطيل الحساب و«تسجيل الخروج من جميع الأجهزة» ينتهيان بالطريقة نفسها.",
      },
      acceptanceCriteria: {
        en: ["As a user with a company, delete the whole account from the company profile: the login opens; Back shows the guest home.", "No company tabs or screens appear without a restart.", "Deactivating the account and logging out of all devices land the same way."],
        ar: ["كمستخدم لديه شركة، احذف الحساب بالكامل من ملف الشركة: تُفتح شاشة الدخول، والرجوع يُظهر صفحة الزائر.", "لا تظهر تبويبات أو شاشات الشركة دون إعادة تشغيل.", "تعطيل الحساب والخروج من جميع الأجهزة ينتهيان بالطريقة نفسها."],
      },
      testScenarios: {
        en: ["Log in to an account with a person and a company, switch to the company, open اعدادات الحساب › حذف الحساب › حذف الحساب بالكامل › حذف; then tap Back.", "Repeat with a personal-only account."],
        ar: ["سجّل الدخول بحساب فيه فرد وشركة وانتقل إلى الشركة، ثم اعدادات الحساب › حذف الحساب › حذف الحساب بالكامل › حذف، ثم اضغط رجوع.", "كرر ذلك بحساب فردي فقط."],
      },
      updatedIn: "fix/delete-account-to-guest",
    },
    {
      id: "mobile-quote-price-range-from-right",
      title: {
        en: "Request a quote: «نطاق السعر» reads «من» on the right, «الى» on the left",
        ar: "طلب عرض سعر: «نطاق السعر» يبدأ بـ«من» على اليمين ثم «الى» على اليسار",
      },
      priority: "P2",
      story: {
        en: "In «+» › طلب عرض سعر and in a company's or office's «تقديم طلب سعر» sheet, «نطاق السعر» shows «من» (the minimum) on the right and «الى» (the maximum) on the left, so it reads right to left as «من … الى». Before this fix, the two fields were the other way round.",
        ar: "في «+» › طلب عرض سعر وفي نافذة «تقديم طلب سعر» للشركة أو المكتب، يعرض «نطاق السعر» حقل «من» (الحد الأدنى) على اليمين و«الى» (الحد الأعلى) على اليسار، فيُقرأ من اليمين «من … الى». وقبل هذا الإصلاح كان الحقلان معكوسين.",
      },
      acceptanceCriteria: {
        en: ["«من» is the right-hand field and «الى» the left-hand one, in both forms.", "The number typed in «من» is sent as the minimum, the one in «الى» as the maximum."],
        ar: ["«من» هو الحقل الأيمن و«الى» الأيسر في النموذجين.", "الرقم في «من» يُرسل حداً أدنى، والرقم في «الى» حداً أعلى."],
      },
      testScenarios: {
        en: ["Open «+» › طلب عرض سعر and look at نطاق السعر.", "Open a company's profile › طلب عرض سعر and look at نطاق السعر."],
        ar: ["افتح «+» › طلب عرض سعر وانظر إلى نطاق السعر.", "افتح ملف شركة › طلب عرض سعر وانظر إلى نطاق السعر."],
      },
      updatedIn: "fix/price-range-from-right",
    },
    {
      id: "mobile-ad-preview-sheet-below-status-bar",
      title: {
        en: "Ad preview sheet stops below the status bar",
        ar: "نافذة معاينة الإعلان تتوقف أسفل شريط الحالة",
      },
      priority: "P2",
      story: {
        en: "In نشاطي, an ad's «معاينة» sheet opens at 85% of the screen and stays there. Swiping up scrolls its content (photos, details, actions); the sheet itself never moves past that height, so it never reaches the status bar, the notch or the Dynamic Island. Before this fix, dragging up slid the whole sheet under them. A company's «تقديم طلب سعر» sheet stops at 90% the same way.",
        ar: "في نشاطي، تُفتح نافذة «معاينة» الإعلان على 85% من الشاشة وتبقى عندها. والسحب للأعلى يمرّر محتواها (الصور والتفاصيل والأزرار)، ولا تتحرك النافذة نفسها فوق هذا الارتفاع، فلا تصل إلى شريط الحالة أو النوتش أو الـDynamic Island. وقبل هذا الإصلاح كان السحب للأعلى يُدخل النافذة كاملة تحتها. ونافذة «تقديم طلب سعر» للشركة تتوقف عند 90% بالطريقة نفسها.",
      },
      acceptanceCriteria: {
        en: ["Swiping up on the preview never moves its top edge above 85%; the content scrolls instead.", "The status bar (time, battery) stays clear on notch and Dynamic Island iPhones.", "Swiping down still closes the sheet."],
        ar: ["السحب للأعلى في المعاينة لا يرفع حافتها فوق 85%، بل يمرّر المحتوى.", "يبقى شريط الحالة (الوقت والبطارية) ظاهراً على أجهزة النوتش والـDynamic Island.", "السحب للأسفل ما زال يغلق النافذة."],
      },
      testScenarios: {
        en: ["On an iPhone with a notch or Dynamic Island, open نشاطي › مسودة › an ad's معاينة and keep swiping up.", "Do the same on a company's «طلب عرض سعر» sheet."],
        ar: ["على آيفون بنوتش أو Dynamic Island افتح نشاطي › مسودة › معاينة إعلان واستمر في السحب للأعلى.", "كرر ذلك في نافذة «طلب عرض سعر» لشركة."],
      },
      updatedIn: "fix/ad-preview-sheet-safe-area",
    },
    {
      id: "mobile-ad-owner-badge-line-height",
      title: {
        en: "Ad page: «المعلن هو المالك» has room in its badge",
        ar: "صفحة الإعلان: «المعلن هو المالك» واضحة داخل شارتها",
      },
      priority: "P2",
      story: {
        en: "On an ad whose advertiser declared they own it, the «المعلن هو المالك» badge gives its text a 22px line, so the words sit centred with room above and below instead of cramped against the badge's edges.",
        ar: "في الإعلان الذي أقرّ معلنه بملكيته، تعطي شارة «المعلن هو المالك» نصها سطراً بارتفاع 22 بكسل، فتظهر الكلمات في المنتصف مع مساحة أعلاها وأسفلها بدلاً من أن تكون ملاصقة لحواف الشارة.",
      },
      acceptanceCriteria: {
        en: ["The badge's text is fully visible and centred vertically."],
        ar: ["نص الشارة ظاهر كاملاً ومتوسط عمودياً."],
      },
      testScenarios: {
        en: ["Open an older ad published with «أنا مالك العقار» ticked (the box is gone for new ads) and look at the badge."],
        ar: ["افتح إعلاناً قديماً نُشر مع تحديد «أنا مالك العقار» (أُزيلت الخانة للإعلانات الجديدة) وانظر إلى الشارة."],
      },
      updatedIn: "fix/owner-badge-line-height",
    },
    {
      id: "mobile-plus-sheet-opens-without-pause",
      title: {
        en: "«+» opens its sheet on every tap, without a pause",
        ar: "«+» يفتح نافذته عند كل ضغطة دون تأخير",
      },
      priority: "P1",
      story: {
        en: "Tapping «+» in the bottom bar opens its sheet («إضافة إعلان» / «تنبيه» / «طلب عرض سعر», or the sign-in sheet for a guest) every time, straight away, including right after closing it by swiping down or tapping outside. Before this fix, every second tap opened it only after a noticeable pause: the tap landed while the previous sheet's close was finishing and was lost, and the app's half-second safety retry opened it. That retry now checks every 50 ms and re-opens the sheet as soon as the close has settled. The same applies to the app's other sheets opened by a tap (home filter, quota sheet).",
        ar: "الضغط على «+» في الشريط السفلي يفتح نافذته («إضافة إعلان» / «تنبيه» / «طلب عرض سعر»، أو نافذة تسجيل الدخول للزائر) في كل مرة وفوراً، حتى بعد إغلاقها مباشرة بالسحب للأسفل أو الضغط خارجها. وقبل هذا الإصلاح كانت كل ضغطة ثانية تفتحها بعد تأخير واضح: إذ تقع الضغطة أثناء انتهاء إغلاق النافذة السابقة فتضيع، ثم يفتحها الاحتياط بعد نصف ثانية. وصار هذا الاحتياط يتحقق كل 50 جزءاً من الثانية ويعيد الفتح فور انتهاء الإغلاق. وينطبق ذلك على بقية النوافذ التي تُفتح بضغطة (فلتر الرئيسية ونافذة الرصيد).",
      },
      acceptanceCriteria: {
        en: ["Tap «+», close the sheet, tap «+» again at once: it opens without a visible pause.", "Repeated 5 times in a row, every tap opens it.", "As a guest, «+» opens the sign-in sheet the same way."],
        ar: ["اضغط «+» ثم أغلق النافذة واضغط «+» فوراً: تُفتح دون تأخير ملحوظ.", "عند التكرار 5 مرات متتالية تُفتح عند كل ضغطة.", "كزائر، يفتح «+» نافذة تسجيل الدخول بالطريقة نفسها."],
      },
      testScenarios: {
        en: ["Signed in: tap «+», swipe the sheet down, tap «+» again quickly; repeat with a tap outside to close.", "As a guest: the same with the sign-in sheet."],
        ar: ["مسجلاً الدخول: اضغط «+» واسحب النافذة للأسفل ثم اضغط «+» بسرعة، وكرر مع الإغلاق بالضغط خارجها.", "كزائر: الشيء نفسه مع نافذة تسجيل الدخول."],
      },
      updatedIn: "fix/plus-sheet-every-tap",
    },
    {
      id: "mobile-guest-review-sign-in-every-tap",
      title: {
        en: "Guest: «شارك برأيك» asks to sign in on every tap",
        ar: "الزائر: «شارك برأيك» يطلب تسجيل الدخول عند كل ضغطة",
      },
      priority: "P1",
      story: {
        en: "On a company's, office's or person's profile, a guest who taps «شارك برأيك» gets the sign-in sheet («تسجيل الدخول» / «إنشاء حساب») and no review form. This works every time, including after closing the sheet by swiping it down. Before this fix, the sheet opened the first time, but once swiped closed, the next tap could do nothing. The same applies to every other action that asks a guest to sign in (report, block, contact a company).",
        ar: "في ملف شركة أو مكتب أو شخص، يحصل الزائر الذي يضغط «شارك برأيك» على نافذة تسجيل الدخول («تسجيل الدخول» / «إنشاء حساب») ولا يظهر له نموذج التقييم. ويعمل ذلك في كل مرة، حتى بعد إغلاق النافذة بالسحب للأسفل. وقبل هذا الإصلاح كانت النافذة تظهر في المرة الأولى، ثم بعد إغلاقها بالسحب قد لا تفعل الضغطة التالية شيئاً. وينطبق ذلك على كل إجراء آخر يطلب من الزائر تسجيل الدخول (الإبلاغ والحظر والتواصل مع شركة).",
      },
      acceptanceCriteria: {
        en: ["As a guest, «شارك برأيك» opens the sign-in sheet, never the review form.", "After swiping it closed, tapping «شارك برأيك» again opens it again.", "Signed in, «شارك برأيك» opens the review form as before."],
        ar: ["كزائر، يفتح «شارك برأيك» نافذة تسجيل الدخول، لا نموذج التقييم.", "بعد إغلاقها بالسحب، يفتحها الضغط على «شارك برأيك» مرة أخرى.", "بعد تسجيل الدخول، يفتح «شارك برأيك» نموذج التقييم كما كان."],
      },
      testScenarios: {
        en: ["Without logging in, open a company's profile › «شارك برأيك»; swipe the sheet down; tap again. Repeat on an office."],
        ar: ["دون تسجيل الدخول افتح ملف شركة › «شارك برأيك» واسحب النافذة للأسفل واضغط مرة أخرى. كرر ذلك في مكتب."],
      },
      updatedIn: "fix/guest-review-sign-in",
    },
  ],
}
