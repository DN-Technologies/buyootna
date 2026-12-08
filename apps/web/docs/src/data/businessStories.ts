import { DocSection } from "./types";

export const businessStories: DocSection = {
  slug: "business-stories",
  title: { en: "Business Stories", ar: "قصص الأعمال" },
  summary: {
    en: "Stories for companies and offices grow into marketing and client tools: private audiences, property cards, interest, questions, viewings, leads, campaigns and a team. Each part reaches testers in Buyootna Beta first, behind the `business-stories` feature flag; these stories grow as each part ships. Plan: docs/business-stories/.",
    ar: "تتحول قصص الشركات والمكاتب إلى أدوات تسويق وإدارة عملاء: جمهور خاص، بطاقات عقار، اهتمام، أسئلة، معاينات، عملاء محتملون، حملات وفريق عمل. يصل كل جزء أولاً إلى المختبرين في تطبيق Buyootna Beta خلف مفتاح الميزة business-stories، وتتوسع هذه القصص مع كل جزء يُنشر.",
  },
  stories: [
    {
      id: "business-stories-flag",
      title: {
        en: "Business Stories stay hidden until the `business-stories` feature flag opens them",
        ar: "تبقى ميزات قصص الأعمال مخفية حتى يفتحها مفتاح الميزة business-stories",
      },
      priority: "P0",
      story: {
        en: "Verify that the flag exists and is OFF everywhere it was added. Migration 20261208120000_business_stories_flag adds it OFF; nothing in the app or API uses it yet, so stories behave exactly as before. Each later Business Stories feature adds its own story here and checks this flag: its new routes answer 404 and its screens stay hidden while the flag is off for the caller.",
        ar: "تحقق من وجود المفتاح وأنه مُطفأ. يضيفه الترحيل 20261208120000_business_stories_flag مُطفأً، ولا يستخدمه التطبيق أو الخادم بعد، فتبقى القصص كما هي تماماً. كل ميزة لاحقة من قصص الأعمال تضيف قصتها هنا وتعتمد على هذا المفتاح: مساراتها الجديدة تجيب 404 وشاشاتها مخفية ما دام المفتاح مُطفأً للمستخدم.",
      },
      acceptanceCriteria: {
        en: [
          "After the migration, admin → «مفاتيح الميزات» lists `business-stories`, state OFF, with its description.",
          "Running the migration twice changes nothing (ON CONFLICT DO NOTHING), and an existing row's state is kept.",
          "GET /config/flags answers business-stories: false for every caller while it is OFF.",
          "Posting, watching, replying to and highlighting stories work exactly as before.",
        ],
        ar: [
          "بعد الترحيل تظهر business-stories في لوحة الإدارة ← «مفاتيح الميزات» بحالة «مُطفأ» ومع وصفها.",
          "تشغيل الترحيل مرتين لا يغيّر شيئاً، وتبقى حالة الصف الموجود كما هي.",
          "يجيب GET /config/flags بـ business-stories: false لكل مستخدم ما دام المفتاح مُطفأً.",
          "نشر القصص ومشاهدتها والرد عليها وإضافتها إلى المميزة تعمل كما كانت تماماً.",
        ],
      },
      testScenarios: {
        en: [
          "Dev server: open admin.dev → «مفاتيح الميزات» and confirm `business-stories` is there and OFF.",
          "Call GET /config/flags signed in and signed out: confirm business-stories is false.",
          "Set it to TESTERS with your user ID: GET /config/flags shows true for you within 15 s and false for another account. Set it back as the release plan says (TESTERS on dev for Beta testers).",
          "Post a story and watch it from another account: same behaviour as before this release.",
        ],
        ar: [
          "خادم التطوير: افتح admin.dev ← «مفاتيح الميزات» وتأكد من وجود business-stories بحالة «مُطفأ».",
          "استدعِ GET /config/flags بحساب وبدون حساب: تأكد أن business-stories قيمتها false.",
          "اجعله «المختبرون فقط» بمعرفك: يظهر true لك خلال 15 ثانية و false لحساب آخر. ثم اتركه كما تقول خطة الإصدار (المختبرون على خادم التطوير لمختبري Beta).",
          "انشر قصة وشاهدها من حساب آخر: السلوك نفسه كما قبل هذا الإصدار.",
        ],
      },
      updatedIn: "feat/bstories-0-foundation",
    },
    {
      id: "business-stories-property-card",
      title: {
        en: "A story's linked listing shows as a card with its price, size and rooms (flag on)",
        ar: "يظهر الإعلان المرتبط بالقصة كبطاقة فيها السعر والمساحة والغرف (عند تفعيل المفتاح)",
      },
      priority: "P1",
      story: {
        en: "Business Stories B1. When a company or office links one of its active listings to a story, viewers for whom the `business-stories` flag is on see a card at the bottom of the story instead of the «عرض الإعلان» pill: the listing's first photo, «<category> <type> · <location>», the price in KWD with Western digits (or «السعر غير معلن»), and a line with only the facts the listing has (size in m², rooms, bathrooms). Tapping the card opens the listing. The figures are read live from the listing, so editing the listing's price changes the card. With the flag off nothing changes: the API answers exactly as before (no extra fields, no extra query) and the app shows the pill.",
        ar: "قصص الأعمال B1. عندما تربط شركة أو مكتب أحد إعلاناته النشطة بقصة، يرى المشاهدون المفعّل لهم مفتاح business-stories بطاقة أسفل القصة بدل زر «عرض الإعلان»: الصورة الأولى للإعلان، «النوع والغرض · المنطقة»، السعر بالدينار بأرقام إنجليزية (أو «السعر غير معلن»)، وسطراً فيه ما يتوفر فقط من المساحة بالمتر المربع والغرف والحمامات. الضغط على البطاقة يفتح الإعلان. الأرقام تُقرأ من الإعلان مباشرة، فتعديل سعر الإعلان يغيّر البطاقة. ومع إطفاء المفتاح لا يتغير شيء: يجيب الخادم كما كان تماماً (دون حقول أو استعلامات إضافية) ويُظهر التطبيق الزر كما هو.",
      },
      acceptanceCriteria: {
        en: [
          "Flag OFF for the caller: every story route (feed, /stories/me, /stories/authors/:id, archive, highlights, publish) returns the listing link with only id, type, category, location and coverUrl, exactly as before.",
          "Flag ON for the caller: the same routes add price, areaSize, beds and baths to each linked listing, from the listing's current values (null when the listing doesn't have one).",
          "While the flag is TESTERS, an account not in the list still gets the old answer.",
          "Flag ON in the app: the story shows the card instead of «عرض الإعلان»; tapping it opens the listing.",
          "The card shows only the facts the listing has, with Western digits, and «غرفة» / «حمام» for one, «غرف» / «حمامات» for more.",
          "If the app's flag is on but the server didn't send the card fields, the app shows the «عرض الإعلان» pill, never a card saying «السعر غير معلن» by mistake.",
          "A listing that is no longer active or no longer the author's shows no card and no pill (unchanged).",
        ],
        ar: [
          "المفتاح مُطفأ للمستخدم: كل مسارات القصص (الخلاصة، /stories/me، /stories/authors/:id، الأرشيف، المميزة، النشر) تعيد رابط الإعلان بالحقول id وtype وcategory وlocation وcoverUrl فقط، كما كانت تماماً.",
          "المفتاح مفعّل للمستخدم: تضيف المسارات نفسها price وareaSize وbeds وbaths لكل إعلان مرتبط من قيمه الحالية (null إن لم تتوفر).",
          "ما دام المفتاح «المختبرون فقط»، يحصل الحساب غير المدرج على الجواب القديم.",
          "المفتاح مفعّل في التطبيق: تظهر البطاقة بدل «عرض الإعلان»، والضغط عليها يفتح الإعلان.",
          "تعرض البطاقة ما يتوفر فقط بأرقام إنجليزية، و«غرفة» / «حمام» للواحد و«غرف» / «حمامات» للأكثر.",
          "إن كان المفتاح مفعّلاً في التطبيق ولم يرسل الخادم حقول البطاقة، يظهر زر «عرض الإعلان» ولا تظهر بطاقة تقول «السعر غير معلن» خطأً.",
          "الإعلان غير النشط أو الذي لم يعد للناشر لا تظهر له بطاقة ولا زر (دون تغيير).",
        ],
      },
      testScenarios: {
        en: [
          "Automated: features/stories/tests/story-listing-cards.service.spec.ts (API) and features/stories/__tests__/StoryFooter.spec.tsx (app).",
          "Dev server, flag OFF: GET /stories/authors/<office id> with any account: the listing has only the 5 old fields.",
          "Set the flag to TESTERS with your user ID: within 15 s the same call shows price, areaSize, beds, baths for you, and still the 5 old fields for another account.",
          "Buyootna Beta as a tester: open a story linked to a listing: the card shows the listing's photo, price and facts; tap it: the listing opens. Edit the listing's price and reopen the story: the card shows the new price.",
          "Production app (flag OFF): the same story shows the «عرض الإعلان» pill as before.",
        ],
        ar: [
          "آلياً: story-listing-cards.service.spec.ts في الخادم و StoryFooter.spec.tsx في التطبيق.",
          "خادم التطوير والمفتاح مُطفأ: GET /stories/authors/<معرف المكتب> بأي حساب: للإعلان الحقول الخمسة القديمة فقط.",
          "اجعل المفتاح «المختبرون فقط» بمعرفك: خلال 15 ثانية يُظهر الطلب نفسه price وareaSize وbeds وbaths لك، ويبقى بالحقول الخمسة لحساب آخر.",
          "في Buyootna Beta كمختبر: افتح قصة مرتبطة بإعلان: تظهر البطاقة بالصورة والسعر والتفاصيل؛ اضغطها: يفتح الإعلان. عدّل سعر الإعلان وافتح القصة: يظهر السعر الجديد.",
          "تطبيق الإنتاج (المفتاح مُطفأ): تُظهر القصة نفسها زر «عرض الإعلان» كما كان.",
        ],
      },
      updatedIn: "feat/bstories-b1-property-card",
    },
    {
      id: "business-stories-office-client-book",
      title: {
        en: "Offices get «قائمة العملاء» (flag on); companies are unchanged",
        ar: "تحصل المكاتب على «قائمة العملاء» (عند تفعيل المفتاح)، والشركات دون تغيير",
      },
      priority: "P1",
      story: {
        en: "Business Stories A3, owner decision 4. The client book was company-only. With the `business-stories` flag on for an office, its «المزيد» → «ادارة الأعمال» shows «قائمة العملاء», opening the same screens as a company's. An office has no service invoices, so its book hides them: no «الفواتير» tab, no «إجمالي الفواتير» card, no «إجمالي قيمة الفواتير», no «اصدار فاتورة», and rows read «3 طلبات» instead of «3 طلبات · 0 فواتير». With the flag off, an office gets 404 on /users/profile/clients as before and sees no menu entry. Companies get exactly what they had. Also fixed: the «قائمة العملاء» menu icon (ClientsIcon) had an invalid SVG path, which showed a red error screen in development.",
        ar: "قصص الأعمال A3، قرار المالك رقم 4. كانت قائمة العملاء للشركات فقط. عند تفعيل مفتاح business-stories لمكتب، تظهر «قائمة العملاء» في «المزيد» ← «ادارة الأعمال» وتفتح الشاشات نفسها التي تراها الشركة. لا توجد فواتير خدمات للمكتب، فتُخفى في قائمته: لا تبويب «الفواتير»، ولا بطاقة «إجمالي الفواتير»، ولا «إجمالي قيمة الفواتير»، ولا «اصدار فاتورة»، ويظهر في الصف «3 طلبات» بدل «3 طلبات · 0 فواتير». ومع إطفاء المفتاح يحصل المكتب على 404 من /users/profile/clients كما كان ولا يظهر له الخيار. والشركات تبقى كما هي تماماً. وأُصلحت أيضاً أيقونة «قائمة العملاء» التي كان مسارها غير صالح فتُظهر شاشة خطأ حمراء في وضع التطوير.",
      },
      acceptanceCriteria: {
        en: [
          "Flag OFF for an office: GET /users/profile/clients answers 404 and «المزيد» has no «قائمة العملاء».",
          "Flag ON for an office: «قائمة العملاء» appears under «ادارة الأعمال» and opens the book; adding an outside client, notes, status and pin work as for a company.",
          "An office's client page has no invoices tab, invoice card, invoice total or «اصدار فاتورة»; with an outside client and no chat, no empty bottom bar is left.",
          "A company's book, page and invoices are unchanged whether the flag is on or off.",
          "The «قائمة العملاء» icon draws (a group outline) in the company and office menus, with no red error screen.",
        ],
        ar: [
          "المفتاح مُطفأ لمكتب: GET /users/profile/clients يجيب 404 ولا تظهر «قائمة العملاء» في «المزيد».",
          "المفتاح مفعّل لمكتب: تظهر «قائمة العملاء» تحت «ادارة الأعمال» وتفتح القائمة؛ وإضافة عميل خارجي والملاحظات والحالة والتثبيت تعمل كما للشركة.",
          "صفحة عميل المكتب بلا تبويب فواتير ولا بطاقة فواتير ولا إجمالي فواتير ولا «اصدار فاتورة»؛ ومع عميل خارجي دون محادثة لا يبقى شريط سفلي فارغ.",
          "قائمة عملاء الشركة وصفحة العميل والفواتير دون تغيير سواء كان المفتاح مفعّلاً أو مُطفأً.",
          "تظهر أيقونة «قائمة العملاء» (أيقونة مجموعة) في قائمتي الشركة والمكتب دون شاشة خطأ.",
        ],
      },
      testScenarios: {
        en: [
          "Automated: business-stories.guard.spec.ts (ClientBookGuard), company-clients.service.spec.ts (office), office-more.spec.tsx (entry on/off).",
          "Dev server, flag OFF: as an office call GET /users/profile/clients: 404. As a company: 200.",
          "Set the flag to TESTERS with the office's user ID. Beta as that office: «المزيد» → «قائمة العملاء» → add an outside client → open it: no invoice tab, card, total or button.",
          "Beta as a company (flag on or off): the book, a client's page and «اصدار فاتورة» look and work as before.",
        ],
        ar: [
          "آلياً: business-stories.guard.spec.ts و company-clients.service.spec.ts و office-more.spec.tsx.",
          "خادم التطوير والمفتاح مُطفأ: كمكتب استدعِ GET /users/profile/clients: 404. وكشركة: 200.",
          "اجعل المفتاح «المختبرون فقط» بمعرف مستخدم المكتب. في Beta كمكتب: «المزيد» ← «قائمة العملاء» ← أضف عميلاً خارجياً ← افتحه: لا تبويب ولا بطاقة ولا إجمالي ولا زر فواتير.",
          "في Beta كشركة (المفتاح مفعّل أو مُطفأ): القائمة وصفحة العميل و«اصدار فاتورة» كما كانت.",
        ],
      },
      updatedIn: "feat/bstories-a3-client-lists",
    },
    {
      id: "business-stories-client-lists",
      title: {
        en: "Companies and offices group their clients into lists («القوائم») (flag on)",
        ar: "تجمع الشركات والمكاتب عملاءها في قوائم («القوائم») (عند تفعيل المفتاح)",
      },
      priority: "P1",
      story: {
        en: "Business Stories A3. In «قائمة العملاء», a «القوائم» button opens the business's lists: VIP, مستثمرون, جاهز للشراء, عملاء الإيجار and عملاء جدد are offered as one-tap suggestions, and «قائمة جديدة» makes its own. A list shows its members; «إضافة عملاء» picks several clients of the book at once; a long press takes one out (it stays in the book); ⋮ renames or deletes the list (its clients stay). On a client's page, «القوائم» → «إدارة القوائم» shows which lists the client is in, tick to add, untick to remove. Lists are private to the business: another business gets 404 on every route. Lists will be used to target stories (A1).",
        ar: "قصص الأعمال A3. في «قائمة العملاء» يفتح زر «القوائم» قوائم النشاط: تُقترح VIP ومستثمرون وجاهز للشراء وعملاء الإيجار وعملاء جدد بضغطة واحدة، و«قائمة جديدة» تنشئ قائمة باسم خاص. تعرض القائمة أعضاءها؛ و«إضافة عملاء» تختار عدة عملاء من القائمة دفعة واحدة؛ والضغط المطوّل يزيل عميلاً من القائمة (ويبقى في قائمة العملاء)؛ و⋮ تعدّل اسم القائمة أو تحذفها (ويبقى عملاؤها). وفي صفحة العميل يعرض «القوائم» ← «إدارة القوائم» القوائم التي هو فيها، بعلامة للإضافة وإزالتها للحذف. القوائم خاصة بالنشاط: أي نشاط آخر يحصل على 404. وستُستخدم القوائم لاحقاً لتحديد جمهور القصص (A1).",
      },
      acceptanceCriteria: {
        en: [
          "Flag OFF: every /business-stories/client-lists route answers 404 (signed in) and the «القوائم» button and row are hidden.",
          "GET /business-stories/client-lists returns the lists with memberCount and the suggested lists not made yet; with clientId it marks hasClient on each list.",
          "A suggested chip makes that list at once and disappears from the suggestions. A duplicate name answers 409 «يوجد قائمة بهذا الاسم»; more than 50 lists answers 400.",
          "«إضافة عملاء» offers only clients not in the list; «إضافة (n)» adds them in one call (up to 200); a client of another business answers 404 and nothing is added.",
          "Removing a member or deleting a list never removes the client from the book.",
          "GET /users/profile/clients?listId= lists only that list's members, with search, filters and sort as usual.",
          "Another business renaming, deleting, adding to or reading a list it doesn't own gets 404; a foreign listId lists nobody.",
          "Texts: «عميل واحد», «2 عملاء», «لا يوجد عملاء»; the sheets open full height.",
        ],
        ar: [
          "المفتاح مُطفأ: كل مسارات /business-stories/client-lists تجيب 404 ويختفي زر «القوائم» وصفها.",
          "يعيد GET /business-stories/client-lists القوائم بعدد أعضائها والقوائم المقترحة غير المنشأة؛ ومع clientId يحدد hasClient لكل قائمة.",
          "الضغط على قائمة مقترحة ينشئها فوراً وتختفي من الاقتراحات. الاسم المكرر يجيب 409 «يوجد قائمة بهذا الاسم»؛ وأكثر من 50 قائمة يجيب 400.",
          "«إضافة عملاء» تعرض فقط العملاء غير الموجودين في القائمة؛ و«إضافة (n)» تضيفهم في طلب واحد (حتى 200)؛ وعميل نشاط آخر يجيب 404 دون إضافة أحد.",
          "إزالة عضو أو حذف قائمة لا يحذف العميل من قائمة العملاء أبداً.",
          "GET /users/profile/clients?listId= يعرض أعضاء تلك القائمة فقط مع البحث والتصفية والترتيب كالعادة.",
          "أي نشاط آخر يحاول تعديل قائمة لا يملكها أو حذفها أو الإضافة إليها أو قراءتها يحصل على 404؛ ومعرف قائمة غريبة لا يعرض أحداً.",
          "النصوص: «عميل واحد»، «2 عملاء»، «لا يوجد عملاء»؛ والنوافذ السفلية تفتح بارتفاعها الكامل.",
        ],
      },
      testScenarios: {
        en: [
          "Automated: business-stories/tests/client-lists.service.spec.ts (API), company-clients/__tests__/clientLists.spec.tsx (app).",
          "Beta as a tester company or office: «قائمة العملاء» → «القوائم» → tap «VIP» → open it → «إضافة عملاء» → tick two → «إضافة (2)»: both appear, «2 عملاء».",
          "Long-press one → «إزالة من القائمة»: it leaves the list and is still in «قائمة العملاء».",
          "Open a client's page → «القوائم» → «إدارة القوائم»: VIP is ticked; untick it: VIP shows «عميل واحد».",
          "⋮ → «حذف القائمة» → «حذف»: the list is gone, its clients are still in the book.",
          "With a second business's token, PATCH/DELETE the first's list and POST its members: 404 each.",
        ],
        ar: [
          "آلياً: client-lists.service.spec.ts في الخادم و clientLists.spec.tsx في التطبيق.",
          "في Beta كشركة أو مكتب مختبر: «قائمة العملاء» ← «القوائم» ← اضغط «VIP» ← افتحها ← «إضافة عملاء» ← اختر اثنين ← «إضافة (2)»: يظهران و«2 عملاء».",
          "اضغط مطولاً على أحدهما ← «إزالة من القائمة»: يخرج من القائمة ويبقى في «قائمة العملاء».",
          "افتح صفحة عميل ← «القوائم» ← «إدارة القوائم»: VIP عليها علامة؛ أزلها: تظهر VIP «عميل واحد».",
          "⋮ ← «حذف القائمة» ← «حذف»: تختفي القائمة ويبقى عملاؤها في قائمة العملاء.",
          "برمز نشاط ثانٍ نفّذ PATCH و DELETE على قائمة الأول و POST لأعضائها: 404 لكل منها.",
        ],
      },
      updatedIn: "feat/bstories-a3-client-lists",
    },
    {
      id: "business-stories-private-stories",
      title: {
        en: "A company or office posts a story to its clients only («الجمهور») (flag on)",
        ar: "تنشر الشركة أو المكتب قصة لعملائها فقط («الجمهور») (عند تفعيل المفتاح)",
      },
      priority: "P0",
      story: {
        en: "Business Stories A1. In the composer, a «الجمهور» button (people icon) opens: «الجميع» (today's story), «كل العملاء» (every client in «قائمة العملاء» who has the app) or «عملاء محددون» (tick lists and clients). A private choice shows as a chip «الجمهور: …» with a lock. On publish the server turns the choice into the people who will see it (a snapshot: clients added later don't get it); clients outside the app can't see stories and are left out; an empty audience is refused «لا يوجد عملاء في هذا الجمهور». Everyone else never sees the story anywhere: not in the feed, rings, the author's page, Pulse, nor can they record a view, report it or reply to it in chat (404). The author sees «خاصة · n» on its own story; private stories can't be added to highlights (lock in the archive). One visibility rule on the server applies to every path, flag or not.",
        ar: "قصص الأعمال A1. في شاشة النشر يفتح زر «الجمهور» (أيقونة أشخاص): «الجميع» (القصة كما هي اليوم)، أو «كل العملاء» (كل من في «قائمة العملاء» ولديه التطبيق)، أو «عملاء محددون» (اختيار قوائم وعملاء). يظهر الاختيار الخاص كشارة «الجمهور: …» بقفل. عند النشر يحوّل الخادم الاختيار إلى الأشخاص الذين سيرون القصة (لقطة: من يُضاف لاحقاً لا يراها)؛ والعملاء خارج التطبيق لا يرون القصص فيُستبعدون؛ والجمهور الفارغ يُرفض «لا يوجد عملاء في هذا الجمهور». لا يرى غيرهم القصة في أي مكان: لا في القصص ولا الحلقات ولا صفحة الحساب ولا «النبض»، ولا يمكنهم تسجيل مشاهدة أو الإبلاغ عنها أو الرد عليها في المحادثة (404). يرى الناشر «خاصة · n» على قصته؛ ولا تضاف القصص الخاصة إلى المميزة (قفل في الأرشيف). قاعدة ظهور واحدة في الخادم لكل المسارات، سواء كان المفتاح مفعّلاً أم لا.",
      },
      acceptanceCriteria: {
        en: [
          "Flag OFF: no «الجمهور» button; POST /stories/:id/publish with a private audience answers 400 «هذه الميزة غير متاحة»; publishing without one is unchanged.",
          "A private story appears for its people in GET /stories/feed, /stories/rings, /stories/authors/:id and Pulse «providerStory», and for nobody else.",
          "Someone outside the audience: POST /stories/:id/reports answers 404; POST /stories/views skips it; a chat reply to it is sent as a plain message.",
          "A list or client of another business answers 400 («قائمة غير موجودة» / «عميل غير موجود»); «عملاء محددون» with nothing chosen answers 400 «اختر عملاء أو قوائم».",
          "Only app clients whose account is active and not blocked either way become members; the author's own account never does.",
          "The author's own stories (me, archive, publish) carry audience + audienceCount only when private; public answers are unchanged.",
          "A private story can't be added to a highlight (server 400; menu item hidden; archive tile locked).",
        ],
        ar: [
          "المفتاح مُطفأ: لا زر «الجمهور»؛ و POST /stories/:id/publish بجمهور خاص يجيب 400 «هذه الميزة غير متاحة»؛ والنشر بدونه كما هو.",
          "تظهر القصة الخاصة لجمهورها في GET /stories/feed و /stories/rings و /stories/authors/:id و«النبض» (providerStory)، ولا تظهر لغيرهم.",
          "لمن هو خارج الجمهور: POST /stories/:id/reports يجيب 404؛ و POST /stories/views يتجاهلها؛ والرد عليها في المحادثة يُرسل رسالة عادية.",
          "قائمة أو عميل لنشاط آخر يجيب 400 («قائمة غير موجودة» / «عميل غير موجود»)؛ و«عملاء محددون» دون اختيار يجيب 400 «اختر عملاء أو قوائم».",
          "لا يدخل الجمهور إلا عملاء التطبيق بحساب نشط وبلا حظر بين الطرفين؛ ولا يدخله حساب الناشر نفسه.",
          "قصص الناشر (me والأرشيف والنشر) تحمل audience و audienceCount للقصة الخاصة فقط؛ والقصص العامة كما هي.",
          "لا تضاف القصة الخاصة إلى المميزة (الخادم 400؛ والخيار مخفي في القائمة؛ والقصة مقفلة في الأرشيف).",
        ],
      },
      testScenarios: {
        en: [
          "Automated: stories.visibility.spec.ts, story-audience.resolver.spec.ts, and the feed / reads / views / reports / chat / publishing specs (API); business-stories/__tests__/audience.spec.tsx and stories/__tests__/privateStories.spec.tsx (app).",
          "Set the flag to TESTERS with the business's user id. In Beta as that business: «القوائم» → add a client who has the app to VIP. Compose a story → «الجمهور» → «عملاء محددون» → tick VIP → «تم (1)»: the chip «الجمهور: قائمة واحدة» shows → publish. Your own story shows «خاصة · 1».",
          "Sign in as that client: the story is in «القصص» and the ring. Sign in as another user who isn't in the list: the business shows only its public stories, or no ring at all.",
          "In the Studio archive tap «تحديد»: the private story has a lock and can't be picked.",
          "With the flag OFF on the business: no «الجمهور» button; publishing works as before.",
        ],
        ar: [
          "آلياً: stories.visibility.spec.ts و story-audience.resolver.spec.ts واختبارات القصص والقراءة والمشاهدات والبلاغات والمحادثة والنشر في الخادم؛ و audience.spec.tsx و privateStories.spec.tsx في التطبيق.",
          "اجعل المفتاح «المختبرون فقط» بمعرف مستخدم النشاط. في Beta كهذا النشاط: «القوائم» ← أضف عميلاً لديه التطبيق إلى VIP. أنشئ قصة ← «الجمهور» ← «عملاء محددون» ← اختر VIP ← «تم (1)»: تظهر الشارة «الجمهور: قائمة واحدة» ← انشر. تظهر على قصتك «خاصة · 1».",
          "ادخل بحساب ذلك العميل: القصة في «القصص» والحلقة. ادخل بحساب آخر ليس في القائمة: يظهر النشاط بقصصه العامة فقط أو بلا حلقة.",
          "في أرشيف الاستوديو اضغط «تحديد»: القصة الخاصة عليها قفل ولا يمكن اختيارها.",
          "والمفتاح مُطفأ للنشاط: لا زر «الجمهور» والنشر كما كان.",
        ],
      },
      updatedIn: "feat/bstories-a1-private-stories",
    },
    {
      id: "business-stories-audience-exclusions",
      title: {
        en: "Leave clients or lists out of a private story («استثناء») (flag on)",
        ar: "استثناء عملاء أو قوائم من القصة الخاصة («استثناء») (عند تفعيل المفتاح)",
      },
      priority: "P1",
      story: {
        en: "Business Stories A4. In «الجمهور», with «كل العملاء» or «عملاء محددون» chosen, a closed «استثناء» section opens to tick lists and clients to leave out (red boxes). An exclusion always wins: a client who is both chosen and excluded, or in an included list and an excluded one, doesn't see the story. The chip reads e.g. «الجمهور: كل العملاء · مستثنى 2». Excluding everyone is refused like an empty audience. Exclusions are checked like includes: another business's list or client is refused.",
        ar: "قصص الأعمال A4. في «الجمهور»، مع «كل العملاء» أو «عملاء محددون»، يفتح قسم «استثناء» (مغلق افتراضياً) لاختيار قوائم وعملاء يُستبعدون (مربعات حمراء). الاستثناء يغلب دائماً: العميل المختار والمستثنى معاً، أو الموجود في قائمة مختارة وقائمة مستثناة، لا يرى القصة. تظهر الشارة مثلاً «الجمهور: كل العملاء · مستثنى 2». واستثناء الجميع يُرفض كالجمهور الفارغ. ويُتحقق من الاستثناء كالاختيار: قائمة أو عميل نشاط آخر يُرفض.",
      },
      acceptanceCriteria: {
        en: [
          "POST /stories/:id/publish accepts audience.exclude { clientIds, listIds } with ALL_CLIENTS or SELECTED; nothing changes for a story for everyone.",
          "Excluded people are removed last: a member of an excluded list, or an excluded client, is not a member even if chosen or in a chosen list.",
          "An excluded list or client of another business answers 400 («قائمة غير موجودة» / «عميل غير موجود»).",
          "When the exclusions leave nobody: 400 «لا يوجد عملاء في هذا الجمهور».",
          "The story's audienceSpec keeps the exclusions (only when there are some).",
          "App: «استثناء» is closed by default, shows «مستثنى n» once something is ticked, and disappears for «الجميع».",
        ],
        ar: [
          "يقبل POST /stories/:id/publish الحقل audience.exclude { clientIds, listIds } مع ALL_CLIENTS أو SELECTED؛ ولا يتغير شيء للقصة العامة.",
          "يُستبعد المستثنون أخيراً: عضو القائمة المستثناة أو العميل المستثنى ليس من الجمهور ولو كان مختاراً أو في قائمة مختارة.",
          "قائمة أو عميل مستثنى لنشاط آخر يجيب 400 («قائمة غير موجودة» / «عميل غير موجود»).",
          "إذا لم يبقَ أحد بعد الاستثناء: 400 «لا يوجد عملاء في هذا الجمهور».",
          "يحفظ audienceSpec للقصة الاستثناءات (عند وجودها فقط).",
          "في التطبيق: «استثناء» مغلق افتراضياً، ويعرض «مستثنى n» بعد الاختيار، ويختفي مع «الجميع».",
        ],
      },
      testScenarios: {
        en: [
          "Automated: story-audience.resolver.spec.ts (exclusions block), business-stories/__tests__/audience.spec.tsx (exclusions).",
          "Beta as a tester business with two app clients A and B in VIP: «الجمهور» → «عملاء محددون» → VIP → «استثناء» → tick B → «تم»: chip «قائمة واحدة · مستثنى 1» → publish. As A the story shows; as B it doesn't (no ring, not on the page).",
          "«كل العملاء» → «استثناء» → tick VIP when VIP holds all your app clients → publish: «لا يوجد عملاء في هذا الجمهور».",
        ],
        ar: [
          "آلياً: story-audience.resolver.spec.ts (قسم الاستثناء) و audience.spec.tsx (الاستثناء).",
          "في Beta كنشاط مختبر لديه عميلان A و B من مستخدمي التطبيق في VIP: «الجمهور» ← «عملاء محددون» ← VIP ← «استثناء» ← اختر B ← «تم»: الشارة «قائمة واحدة · مستثنى 1» ← انشر. A يرى القصة؛ B لا يراها (لا حلقة ولا في الصفحة).",
          "«كل العملاء» ← «استثناء» ← اختر VIP وهي تضم كل عملاء التطبيق ← انشر: «لا يوجد عملاء في هذا الجمهور».",
        ],
      },
      updatedIn: "feat/bstories-a4-exclusions",
    },
    {
      id: "business-stories-audience-preview",
      title: {
        en: "See who will see a private story before publishing («عرض الجمهور») (flag on)",
        ar: "معرفة من سيرى القصة الخاصة قبل نشرها («عرض الجمهور») (عند تفعيل المفتاح)",
      },
      priority: "P1",
      story: {
        en: "Business Stories A5. In «الجمهور», once a private choice is made, a line reads «سيرى القصة n عملاء» and updates as lists, clients and exclusions change. «عرض الجمهور» opens the count large, where people come from («كل العملاء», «عملاء محددون», «قائمة VIP» with counts), each person with why, then «مستثنون» and «خارج التطبيق، لن يروا القصة». It comes from the same function publish uses, so it shows exactly who the story would reach now. Names come only from the business's own book (its internal name first).",
        ar: "قصص الأعمال A5. في «الجمهور»، بعد اختيار جمهور خاص، يظهر سطر «سيرى القصة n عملاء» ويتحدث مع تغيير القوائم والعملاء والاستثناءات. «عرض الجمهور» يفتح العدد بخط كبير، ومن أين جاء الجمهور («كل العملاء»، «عملاء محددون»، «قائمة VIP» مع الأعداد)، وكل شخص مع السبب، ثم «مستثنون» و«خارج التطبيق، لن يروا القصة». يأتي من الدالة نفسها التي يستخدمها النشر، فيعرض بالضبط من ستصله القصة الآن. والأسماء من قائمة عملاء النشاط فقط (الاسم الداخلي أولاً).",
      },
      acceptanceCriteria: {
        en: [
          "Flag OFF: POST /business-stories/audience/preview answers 404.",
          "It returns total, sources (with counts), members (first 200, by name, each with its reason), more, excluded and external; nothing is written.",
          "The total equals the number of StoryAudienceMember rows publish would write for the same choice at the same moment.",
          "«الجميع» answers 400; another business's list or client answers 400; a persona that isn't a company or office answers 403.",
          "An audience of nobody is a preview with total 0 (publish refuses it).",
          "App: no count for «الجميع» or «عملاء محددون» with nothing picked; the count follows changes (debounced).",
        ],
        ar: [
          "المفتاح مُطفأ: POST /business-stories/audience/preview يجيب 404.",
          "يعيد total و sources (بالأعداد) و members (أول 200 بالاسم، مع السبب) و more و excluded و external؛ ولا يكتب شيئاً.",
          "العدد يساوي عدد صفوف StoryAudienceMember التي سيكتبها النشر لنفس الاختيار في اللحظة نفسها.",
          "«الجميع» يجيب 400؛ وقائمة أو عميل لنشاط آخر يجيب 400؛ والحساب غير الشركة أو المكتب يجيب 403.",
          "الجمهور الفارغ معاينة بعدد 0 (والنشر يرفضه).",
          "في التطبيق: لا عدد مع «الجميع» أو «عملاء محددون» دون اختيار؛ ويتبع العدد التغييرات.",
        ],
      },
      testScenarios: {
        en: [
          "Automated: audience-preview.service.spec.ts and story-audience.resolver.spec.ts (A5 block, preview = publish) in the API; business-stories/__tests__/audience.spec.tsx (A5) in the app.",
          "Beta as a tester business with an app client in VIP and an outside client: «الجمهور» → «كل العملاء»: «سيرى القصة عميل واحد» → «عرض الجمهور»: the client with «كل العملاء», the outside client under «خارج التطبيق».",
          "«استثناء» → VIP: the line reads «لن يرى القصة أحد»; the preview lists the client under «مستثنون».",
        ],
        ar: [
          "آلياً: audience-preview.service.spec.ts و story-audience.resolver.spec.ts (قسم A5، المعاينة = النشر) في الخادم؛ و audience.spec.tsx (A5) في التطبيق.",
          "في Beta كنشاط مختبر لديه عميل من مستخدمي التطبيق في VIP وعميل خارجي: «الجمهور» ← «كل العملاء»: «سيرى القصة عميل واحد» ← «عرض الجمهور»: العميل مع «كل العملاء»، والعميل الخارجي تحت «خارج التطبيق».",
          "«استثناء» ← VIP: يصبح السطر «لن يرى القصة أحد»؛ والمعاينة تعرض العميل تحت «مستثنون».",
        ],
      },
      updatedIn: "feat/bstories-a5-audience-preview",
    },
    {
      id: "business-stories-interested",
      title: {
        en: "Tap «مهتم» on a company's or office's story; the business sees who and gets a lead (flag on)",
        ar: "الضغط على «مهتم» في قصة شركة أو مكتب؛ يرى النشاط المهتمين ويحصل على عميل محتمل (عند تفعيل المفتاح)",
      },
      priority: "P0",
      story: {
        en: "Business Stories C1. In the story viewer, someone else's story shows a heart next to «إرسال رسالة». Tapping it turns it gold and shows «تم إبلاغ <business> باهتمامك»; tapping again takes it back. The business gets a notice «<name> مهتم بقصتك» (grouped: within an hour it becomes «n مهتمين جدد بقصصك», with one push). On its own story, the viewers sheet gets a second tab «المهتمون · n». Each «مهتم» opens or moves forward the business's lead for that person and listing: one lead per person and listing however many stories they tap.",
        ar: "قصص الأعمال C1. في عارض القصص تظهر في قصة نشاط آخر أيقونة قلب بجانب «إرسال رسالة». الضغط عليها يلونها بالذهبي ويعرض «تم إبلاغ <النشاط> باهتمامك»؛ والضغط مرة أخرى يلغي الاهتمام. يصل للنشاط إشعار «<الاسم> مهتم بقصتك» (مجمّع: خلال ساعة يصبح «n مهتمين جدد بقصصك» مع تنبيه واحد). وفي قصته تظهر في نافذة المشاهدين علامة تبويب ثانية «المهتمون · n». كل «مهتم» ينشئ أو يقدّم العميل المحتمل للنشاط لذلك الشخص والإعلان: عميل محتمل واحد لكل شخص وإعلان مهما كان عدد القصص.",
      },
      acceptanceCriteria: {
        en: [
          "Flag OFF: no heart, no tab; every /business-stories/stories/… route answers 404.",
          "POST /business-stories/stories/:id/interest works only on a live story the person may see (a private story outside its audience is 404) and never on the person's own account's stories (404); repeating it changes nothing.",
          "More than 30 «مهتم» in an hour from one profile answers 429 «حاولت كثيراً، حاول بعد قليل».",
          "One lead per business, customer and listing (the story's linked active listing, else none); a later «مهتم» moves it forward only from VIEWED.",
          "DELETE …/interest takes it back; the lead is removed only when «مهتم» was all it had and no other «مهتم» on that listing remains.",
          "GET …/:id/interested is the author's only (others 404), newest first, without disabled or blocked accounts.",
          "Notices: one unread STORY_INTEREST per business per hour, its count going up; a push only for a new one; tapping opens the story.",
        ],
        ar: [
          "المفتاح مُطفأ: لا قلب ولا تبويب؛ وكل مسارات /business-stories/stories/… تجيب 404.",
          "يعمل POST /business-stories/stories/:id/interest فقط على قصة حية يحق للشخص رؤيتها (القصة الخاصة خارج جمهورها 404) ولا يعمل على قصص حسابه هو (404)؛ وتكراره لا يغير شيئاً.",
          "أكثر من 30 «مهتم» في الساعة من حساب واحد يجيب 429 «حاولت كثيراً، حاول بعد قليل».",
          "عميل محتمل واحد لكل نشاط وعميل وإعلان (الإعلان النشط المرتبط بالقصة، وإلا بلا إعلان)؛ و«مهتم» لاحق يقدّمه فقط من VIEWED.",
          "DELETE …/interest يلغي الاهتمام؛ ويُحذف العميل المحتمل فقط إذا كان «مهتم» كل ما فيه ولم يبق «مهتم» آخر على الإعلان نفسه.",
          "GET …/:id/interested للناشر فقط (غيره 404)، الأحدث أولاً، دون الحسابات المعطلة أو المحظورة.",
          "الإشعارات: إشعار واحد غير مقروء من نوع STORY_INTEREST لكل نشاط في الساعة يزيد عدده؛ وتنبيه فقط للجديد؛ والضغط عليه يفتح القصة.",
        ],
      },
      testScenarios: {
        en: [
          "Automated: interest.service.spec.ts and interest.notifier.spec.ts (API); business-stories/__tests__/interest.spec.tsx and interestedTab.spec.tsx (app).",
          "Beta, flag on for both: as a customer open a tester business's story → tap the heart: it turns gold and the toast shows; tap again: it goes back.",
          "As the business: the notice «<name> مهتم بقصتك» arrives (a second customer within the hour turns it into «2 مهتمين جدد بقصصك», no second push). Open the story → «المشاهدون» → «المهتمون»: the customers are listed.",
          "As a customer outside a private story's audience, POST its interest: 404.",
        ],
        ar: [
          "آلياً: interest.service.spec.ts و interest.notifier.spec.ts في الخادم؛ و interest.spec.tsx و interestedTab.spec.tsx في التطبيق.",
          "في Beta والمفتاح مفعّل للطرفين: كعميل افتح قصة نشاط مختبر ← اضغط القلب: يصبح ذهبياً ويظهر الإشعار؛ اضغط مرة أخرى: يعود.",
          "كالنشاط: يصل الإشعار «<الاسم> مهتم بقصتك» (عميل ثانٍ خلال الساعة يجعله «2 مهتمين جدد بقصصك» دون تنبيه ثانٍ). افتح القصة ← «المشاهدون» ← «المهتمون»: يظهر العملاء.",
          "كعميل خارج جمهور قصة خاصة نفّذ POST للاهتمام بها: 404.",
        ],
      },
      updatedIn: "feat/bstories-c1-interested",
    },
    {
      id: "business-stories-request-details",
      title: {
        en: "«اطلب تفاصيل» on a story's listing sends one chat message to the business (flag on)",
        ar: "«اطلب تفاصيل» على إعلان القصة يرسل رسالة واحدة في المحادثة مع النشاط (عند تفعيل المفتاح)",
      },
      priority: "P1",
      story: {
        en: "Business Stories C2. Under the property card of someone else's story, «اطلب تفاصيل» opens a sheet: the profile's name and contact number (read only, nothing to retype), «إظهار رقمي للشركة» (on by default), what they want to know (السعر، الموقع، المعاينة، أخرى) and an optional note. «إرسال الطلب» sends one message in their chat with the business (opened if new), quoting the story with the listing banner, then opens that chat. The business's lead for that customer and listing moves to CONVERSATION. Sending the same again within a minute only opens the chat.",
        ar: "قصص الأعمال C2. تحت بطاقة الإعلان في قصة نشاط آخر، يفتح «اطلب تفاصيل» نافذة: اسم الحساب ورقم التواصل (للعرض فقط، لا حاجة لإعادة الكتابة)، و«إظهار رقمي للشركة» (مفعّل افتراضياً)، وما يريد معرفته (السعر، الموقع، المعاينة، أخرى) وملاحظة اختيارية. «إرسال الطلب» يرسل رسالة واحدة في محادثته مع النشاط (تُنشأ إن لم توجد) مع اقتباس القصة وشريط الإعلان، ثم تفتح المحادثة. وينتقل العميل المحتمل لذلك العميل والإعلان إلى CONVERSATION. وإرسال الطلب نفسه خلال دقيقة يفتح المحادثة فقط.",
      },
      acceptanceCriteria: {
        en: [
          "Flag OFF: no pill; POST /business-stories/stories/:id/details answers 404.",
          "Only on a live story the person may see whose listing is still the author's and active (else 400 «لا يوجد إعلان مرتبط بهذه القصة»); the person's own account's stories and private stories outside the audience are 404.",
          "One message through the normal chat path: blocked or unavailable accounts are refused as in chat; the message carries the story (quoted) and the listing (banner); the number reads left to right («+965…»).",
          "The number is included only while «إظهار رقمي للشركة» is on; a profile with its own contact number sends that one.",
          "Lead for that customer and listing → CONVERSATION (opened if none; never moved back, never out of LOST).",
          "The same request within a minute answers sent:false with the same conversation and sends nothing.",
        ],
        ar: [
          "المفتاح مُطفأ: لا زر؛ و POST /business-stories/stories/:id/details يجيب 404.",
          "فقط على قصة حية يحق للشخص رؤيتها وإعلانها ما زال للناشر ونشطاً (وإلا 400 «لا يوجد إعلان مرتبط بهذه القصة»)؛ وقصص حسابه هو والقصص الخاصة خارج جمهورها 404.",
          "رسالة واحدة عبر مسار المحادثة المعتاد: الحساب المحظور أو غير المتاح يُرفض كما في المحادثة؛ وتحمل الرسالة القصة (مقتبسة) والإعلان (شريط)؛ ويظهر الرقم من اليسار لليمين («+965…»).",
          "يُرفق الرقم فقط ما دام «إظهار رقمي للشركة» مفعّلاً؛ والحساب الذي له رقم تواصل خاص يرسل ذلك الرقم.",
          "العميل المحتمل لذلك العميل والإعلان ← CONVERSATION (يُنشأ إن لم يوجد؛ لا يعود للخلف ولا يخرج من LOST).",
          "الطلب نفسه خلال دقيقة يجيب sent:false مع المحادثة نفسها ولا يرسل شيئاً.",
        ],
      },
      testScenarios: {
        en: [
          "Automated: details.service.spec.ts and lead-progress.spec.ts (API); business-stories/__tests__/details.spec.tsx (app).",
          "Beta, flag on: as a customer open a tester business's story with a listing → «اطلب تفاصيل» → pick «السعر» and «المعاينة», add a note → «إرسال الطلب»: the chat opens with the listing banner and the message quoting the story; the number reads «+965…».",
          "As the business: the chat message arrives with a push like any message.",
          "Send again at once: the chat opens, no second message.",
        ],
        ar: [
          "آلياً: details.service.spec.ts و lead-progress.spec.ts في الخادم؛ و details.spec.tsx في التطبيق.",
          "في Beta والمفتاح مفعّل: كعميل افتح قصة نشاط مختبر بها إعلان ← «اطلب تفاصيل» ← اختر «السعر» و«المعاينة» وأضف ملاحظة ← «إرسال الطلب»: تفتح المحادثة بشريط الإعلان والرسالة مقتبسة القصة؛ ويظهر الرقم «+965…».",
          "كالنشاط: تصل الرسالة مع تنبيه كأي رسالة.",
          "أرسل مرة أخرى فوراً: تفتح المحادثة دون رسالة ثانية.",
        ],
      },
      updatedIn: "feat/bstories-c2-details",
    },
    {
      id: "business-stories-leads",
      title: {
        en: "«العملاء المحتملون»: a business follows up its leads by stage (flag on)",
        ar: "«العملاء المحتملون»: النشاط يتابع عملاءه المحتملين حسب المرحلة (عند تفعيل المفتاح)",
      },
      priority: "P1",
      story: {
        en: "Business Stories C4. A company or office opens «العملاء المحتملون» from its menu: chips per stage with counts (الكل، مهتم، محادثة، معاينة، مؤهل، تم، خسارة) and its leads, newest activity first: who, the stage, the listing (or «استفسار عام»), the story they came from and when. A lead opens its page: the customer, the listing, the history (what the customer did, and every stage set by hand with its note), and «محادثة» (the chat about the listing), «إضافة للعملاء» (into «قائمة العملاء»; «ملف العميل» opens the client once added) and «تغيير الحالة» (مؤهل، تم، خسارة, with an optional note or reason). Customers never see leads.",
        ar: "قصص الأعمال C4. تفتح الشركة أو المكتب «العملاء المحتملون» من القائمة: شرائح لكل مرحلة مع العدد (الكل، مهتم، محادثة، معاينة، مؤهل، تم، خسارة) وعملاؤها المحتملون، الأحدث نشاطاً أولاً: من هو، المرحلة، الإعلان (أو «استفسار عام»)، القصة التي جاء منها ومتى. يفتح العميل المحتمل صفحته: العميل، الإعلان، السجل (ما فعله العميل، وكل تغيير يدوي للمرحلة مع ملاحظته)، و«محادثة» (المحادثة عن الإعلان)، و«إضافة للعملاء» (إلى «قائمة العملاء»؛ وبعد الإضافة يفتح «ملف العميل» صفحة العميل)، و«تغيير الحالة» (مؤهل، تم، خسارة، مع ملاحظة أو سبب اختياري). العملاء لا يرون العملاء المحتملين أبداً.",
      },
      acceptanceCriteria: {
        en: [
          "Flag OFF: no menu entry; every /business-stories/leads endpoint answers 404.",
          "Only the active profile's own leads; another business's lead is 404; leads of accounts blocked either way are hidden; a customer's own list is empty.",
          "One lead per customer and listing; «مهتم» and «اطلب تفاصيل» move it forward on their own, never back and never out of LOST.",
          "«تغيير الحالة» offers only مؤهل / تم / خسارة (any other value is 400); each change is in the history with who set it and the note; a person may take a lead out of LOST.",
          "«إضافة للعملاء» goes through the client book's own rule: a lead now counts as dealt with (owner decision 2026-12-08), so the customer is added; anyone with no lead, request or invoice is still refused «يمكن إضافة العملاء الذين تعاملت معهم فقط». Repeat-safe.",
          "A deleted listing: the lead stays, «استفسار عام»; a closed one shows «الإعلان غير متاح» and doesn't open.",
        ],
        ar: [
          "المفتاح مُطفأ: لا يظهر في القائمة؛ وكل طلبات /business-stories/leads تجيب 404.",
          "فقط العملاء المحتملون للملف النشط؛ عميل نشاط آخر 404؛ ويُخفى من بينه وبين النشاط حظر؛ والعميل يرى قائمة فارغة.",
          "عميل محتمل واحد لكل عميل وإعلان؛ «مهتم» و«اطلب تفاصيل» يقدمانه تلقائياً، ولا يعود للخلف ولا يخرج من خسارة.",
          "«تغيير الحالة» يعرض مؤهل / تم / خسارة فقط (وأي قيمة أخرى 400)؛ ويُسجَّل كل تغيير في السجل مع ملاحظته؛ ويمكن للشخص إخراج العميل من خسارة.",
          "«إضافة للعملاء» تمر بقاعدة قائمة العملاء نفسها: العميل المحتمل يُعد ممن تعاملت معهم (قرار المالك 2026-12-08) فيُضاف؛ ومن لا عميل محتمل ولا طلب ولا فاتورة له يُرفض «يمكن إضافة العملاء الذين تعاملت معهم فقط». والتكرار آمن.",
          "إعلان محذوف: يبقى العميل المحتمل «استفسار عام»؛ والإعلان المغلق يظهر «الإعلان غير متاح» ولا يُفتح.",
        ],
      },
      testScenarios: {
        en: [
          "Automated: leads.service.spec.ts and company-clients.entries.spec.ts (API); business-stories/__tests__/leads.spec.tsx, company-more and office-more specs (app).",
          "Beta, flag on: from a customer account tap «مهتم» on a tester office's story, then «اطلب تفاصيل» on another; as the office open «العملاء المحتملون»: one lead per listing, chips «مهتم 1» «محادثة 1».",
          "Open a lead: history shows «ضغط «مهتم» على قصة» / «طلب تفاصيل»; «تغيير الحالة» → «مؤهل» with a note → chip «مؤهل», the note in the history.",
          "«إضافة للعملاء» → added; the button becomes «ملف العميل» and opens the client.",
          "«محادثة» opens the chat with the listing.",
        ],
        ar: [
          "آلياً: leads.service.spec.ts و company-clients.entries.spec.ts في الخادم؛ و leads.spec.tsx واختبارات company-more و office-more في التطبيق.",
          "في Beta والمفتاح مفعّل: من حساب عميل اضغط «مهتم» على قصة مكتب مختبر، ثم «اطلب تفاصيل» على أخرى؛ ثم كالمكتب افتح «العملاء المحتملون»: عميل محتمل لكل إعلان، والشرائح «مهتم 1» «محادثة 1».",
          "افتح عميلاً محتملاً: يظهر في السجل «ضغط «مهتم» على قصة» / «طلب تفاصيل»؛ «تغيير الحالة» ← «مؤهل» مع ملاحظة ← الشريحة «مؤهل» والملاحظة في السجل.",
          "«إضافة للعملاء» ← تمت الإضافة؛ ويصبح الزر «ملف العميل» ويفتح صفحة العميل.",
          "«محادثة» تفتح المحادثة مع الإعلان.",
        ],
      },
      updatedIn: "feat/bstories-c4-leads",
    },
    {
      id: "business-stories-polls",
      title: {
        en: "«استطلاع»: a business asks a question on its story, customers vote once (flag on)",
        ar: "«استطلاع»: النشاط يطرح سؤالاً في قصته والعملاء يصوّتون مرة واحدة (عند تفعيل المفتاح)",
      },
      priority: "P1",
      story: {
        en: "Business Stories B2. When posting a story, a company or office taps the chart button next to «الجمهور» and writes a question with 2–4 answers; «إظهار النتائج للمصوّتين» is on by default (owner decision 2026-12-08: the business chooses per poll). The story shows a white poll card. A customer taps one answer: their vote is final; they then see the percentages with their answer marked, or, if the business hid results, «تم تسجيل صوتك، النتائج يراها صاحب القصة فقط». The author sees the results on its own stories (live and archived) and «عرض المصوّتين»: the percentage and count per answer and who voted for what (owner decision 2026-12-08: names and answers, like Instagram).",
        ar: "قصص الأعمال B2. عند نشر قصة تضغط الشركة أو المكتب زر الاستطلاع بجانب «الجمهور» وتكتب سؤالاً وخيارين إلى أربعة؛ و«إظهار النتائج للمصوّتين» مفعّل افتراضياً (قرار المالك 2026-12-08: النشاط يختار لكل استطلاع). تظهر في القصة بطاقة استطلاع بيضاء. يضغط العميل خياراً واحداً: صوته نهائي؛ ثم يرى النسب مع خياره محدداً، أو إن أخفى النشاط النتائج «تم تسجيل صوتك، النتائج يراها صاحب القصة فقط». صاحب القصة يرى النتائج على قصصه (الحالية والمؤرشفة) و«عرض المصوّتين»: النسبة والعدد لكل خيار ومن صوّت لماذا (قرار المالك 2026-12-08: الأسماء والخيارات كما في انستغرام).",
      },
      acceptanceCriteria: {
        en: [
          "Flag OFF: no poll button; publishing with a poll is refused «هذه الميزة غير متاحة»; every poll endpoint answers 404.",
          "A poll needs a question (≤ 80) and 2–4 different, non-empty answers (≤ 25 each); banned words are refused.",
          "One vote per profile, never changed: voting again returns the first vote. The author's own account can't vote.",
          "Only on a live story the voter may see: a private story's poll is invisible and 404 to people outside its audience.",
          "Results: the author always; a voter after voting only if the author left «إظهار النتائج للمصوّتين» on; nobody before voting.",
          "«المصوّتون»: the author only (anyone else 404); accounts disabled or blocked are left out of the list and the counts.",
        ],
        ar: [
          "المفتاح مُطفأ: لا زر استطلاع؛ والنشر مع استطلاع يُرفض «هذه الميزة غير متاحة»؛ وكل مسارات الاستطلاع تجيب 404.",
          "الاستطلاع يحتاج سؤالاً (80 حرفاً كحد أقصى) وخيارين إلى أربعة مختلفة وغير فارغة (25 حرفاً لكل خيار)؛ والكلمات المحظورة تُرفض.",
          "صوت واحد لكل ملف ولا يتغير: التصويت مرة أخرى يعيد الصوت الأول. وحساب صاحب القصة لا يصوّت.",
          "فقط على قصة حالية يراها المصوّت: استطلاع القصة الخاصة لا يظهر ويجيب 404 لمن هو خارج جمهورها.",
          "النتائج: لصاحب القصة دائماً؛ وللمصوّت بعد تصويته فقط إن أبقى صاحب القصة «إظهار النتائج للمصوّتين» مفعّلاً؛ ولا أحد قبل التصويت.",
          "«المصوّتون»: لصاحب القصة فقط (غيره 404)؛ والحسابات المعطلة أو المحظورة لا تظهر ولا تُحسب.",
        ],
      },
      testScenarios: {
        en: [
          "Automated: polls.service.spec.ts, story-poll.dto.spec.ts, stories.publish-business.spec.ts, stories.controller.spec.ts (API); business-stories/__tests__/polls.spec.tsx, publishStory.spec.ts (app).",
          "Beta, flag on: as a tester office post a photo story with «شقة أو فيلا؟» / «شقة» / «فيلا», results on.",
          "From a customer account open the story: tap «فيلا» → «✓ فيلا 100%»; close and reopen: the vote stays and can't change.",
          "As the office open «حالتي»: results on the card, «صوت واحد · عرض المصوّتين» → the customer with «فيلا».",
          "Post another with results off: the customer's vote shows «✓» and the toast, no percentages; the office still sees them.",
        ],
        ar: [
          "آلياً: polls.service.spec.ts و story-poll.dto.spec.ts و stories.publish-business.spec.ts و stories.controller.spec.ts في الخادم؛ و polls.spec.tsx و publishStory.spec.ts في التطبيق.",
          "في Beta والمفتاح مفعّل: كمكتب مختبر انشر قصة صورة مع «شقة أو فيلا؟» / «شقة» / «فيلا» والنتائج ظاهرة.",
          "من حساب عميل افتح القصة: اضغط «فيلا» ← «✓ فيلا 100%»؛ أغلق وافتح مجدداً: يبقى الصوت ولا يتغير.",
          "كالمكتب افتح «حالتي»: النتائج على البطاقة، و«صوت واحد · عرض المصوّتين» ← العميل مع «فيلا».",
          "انشر أخرى والنتائج مخفية: يظهر للعميل «✓» والرسالة دون نسب؛ والمكتب يراها.",
        ],
      },
      updatedIn: "feat/bstories-b2-polls",
    },
    {
      id: "business-stories-questions",
      title: {
        en: "«الأسئلة»: customers ask on a story, the business answers in the chat or publicly (flag on)",
        ar: "«الأسئلة»: العملاء يسألون على القصة والنشاط يجيب في المحادثة أو علناً (عند تفعيل المفتاح)",
      },
      priority: "P1",
      story: {
        en: "Business Stories C3. When posting, a company or office switches «الأسئلة» on (the speech-bubble button; a «الأسئلة مفتوحة» chip shows it). Viewers then get «اسأل» under the story: a short question goes to the business. The business finds it in «المزيد» → «الأسئلة» (tabs جديدة / تمت الإجابة / مخفية, with counts), or from «الأسئلة · n» on its own story, and answers: «رد في المحادثة» (a chat message to the asker quoting the question) or «رد علني على القصة» (shown to the story's viewers under «أسئلة وأجوبة», never with who asked), or «إخفاء السؤال». A public answer tells the asker. After the story ends, the business can still answer in the chat for 7 days.",
        ar: "قصص الأعمال C3. عند النشر تفعّل الشركة أو المكتب «الأسئلة» (زر الفقاعة، وتظهر شريحة «الأسئلة مفتوحة»). يظهر للمشاهدين «اسأل» تحت القصة: سؤال قصير يصل إلى النشاط. يجده النشاط في «المزيد» ← «الأسئلة» (جديدة / تمت الإجابة / مخفية مع العدد)، أو من «الأسئلة · n» على قصته، ويجيب: «رد في المحادثة» (رسالة للسائل تقتبس سؤاله) أو «رد علني على القصة» (يظهر لمشاهدي القصة في «أسئلة وأجوبة» دون اسم السائل أبداً) أو «إخفاء السؤال». الرد العلني يُبلَّغ به السائل. وبعد انتهاء القصة يمكن الرد في المحادثة لمدة 7 أيام.",
      },
      acceptanceCriteria: {
        en: [
          "Flag OFF: no switch, no «اسأل», no menu entry; publishing with questions is refused; every question endpoint answers 404.",
          "«اسأل» only when the author switched questions on; a closed story answers «الأسئلة مغلقة على هذه القصة».",
          "Only on a live story the person may see (a private story's questions are 404 outside its audience), never on the own account's stories; 5 questions an hour per story; banned words refused.",
          "A public answer exposes nothing about the asker in any response: no name, photo or id.",
          "Each question is answered once (a second answer is 409); in the chat it goes through the normal chat rules, so a block refuses it and the question stays waiting.",
          "Publicly only while the story is live; in the chat up to 7 days after it ends; «إخفاء السؤال» removes a public answer from the story.",
          "The business gets one «سؤال جديد» notice per hour, counting up; askers blocked either way or disabled are left out of the inbox.",
        ],
        ar: [
          "المفتاح مُطفأ: لا زر ولا «اسأل» ولا عنصر في القائمة؛ والنشر مع الأسئلة يُرفض؛ وكل مسارات الأسئلة تجيب 404.",
          "«اسأل» فقط إذا فعّل صاحب القصة الأسئلة؛ والقصة المغلقة تجيب «الأسئلة مغلقة على هذه القصة».",
          "فقط على قصة حالية يراها الشخص (أسئلة القصة الخاصة 404 لمن هو خارج جمهورها)، ولا على قصص حسابه؛ 5 أسئلة في الساعة لكل قصة؛ والكلمات المحظورة تُرفض.",
          "الرد العلني لا يكشف أي شيء عن السائل في أي استجابة: لا اسم ولا صورة ولا معرّف.",
          "يُجاب على السؤال مرة واحدة (الإجابة الثانية 409)؛ والرد في المحادثة يمر بقواعد المحادثة، فالحظر يمنعه ويبقى السؤال بانتظار الإجابة.",
          "علناً فقط ما دامت القصة حالية؛ وفي المحادثة حتى 7 أيام بعد انتهائها؛ و«إخفاء السؤال» يزيل الرد العلني من القصة.",
          "يصل النشاط إشعار «سؤال جديد» واحد في الساعة يزيد عدده؛ ومن بينه وبين النشاط حظر أو حسابه معطّل لا يظهر في الصندوق.",
        ],
      },
      testScenarios: {
        en: [
          "Automated: questions.service.spec.ts, questions-inbox.service.spec.ts, questions.notifier.spec.ts, questions.dto.spec.ts, stories.publish-business.spec.ts, stories.controller.spec.ts (API); business-stories/__tests__/questions.spec.tsx, company-more and office-more specs (app).",
          "Beta, flag on: as a tester office post a story with «الأسئلة» on.",
          "From a customer account open it, «اسأل» → «كم السعر؟» → «تم إرسال سؤالك»; the office gets «سؤال جديد».",
          "As the office open «المزيد» → «الأسئلة»: the question under «جديدة»; answer «رد علني على القصة» → it moves to «تمت الإجابة»; the customer gets «تمت الإجابة على سؤالك»; the story shows «أسئلة وأجوبة · 1» without the customer's name.",
          "Ask another; answer it «رد في المحادثة»: the customer's chat with the office shows «سؤالك على قصتنا: «…»» and the answer.",
          "«إخفاء السؤال» on the public one: «أسئلة وأجوبة» disappears from the story.",
        ],
        ar: [
          "آلياً: questions.service.spec.ts و questions-inbox.service.spec.ts و questions.notifier.spec.ts و questions.dto.spec.ts و stories.publish-business.spec.ts و stories.controller.spec.ts في الخادم؛ و questions.spec.tsx واختبارات company-more و office-more في التطبيق.",
          "في Beta والمفتاح مفعّل: كمكتب مختبر انشر قصة مع تفعيل «الأسئلة».",
          "من حساب عميل افتحها، «اسأل» ← «كم السعر؟» ← «تم إرسال سؤالك»؛ ويصل المكتب «سؤال جديد».",
          "كالمكتب افتح «المزيد» ← «الأسئلة»: السؤال في «جديدة»؛ أجب «رد علني على القصة» ← ينتقل إلى «تمت الإجابة»؛ ويصل العميل «تمت الإجابة على سؤالك»؛ وتُظهر القصة «أسئلة وأجوبة · 1» دون اسم العميل.",
          "اسأل سؤالاً آخر وأجب «رد في المحادثة»: تظهر في محادثة العميل مع المكتب «سؤالك على قصتنا: «…»» والجواب.",
          "«إخفاء السؤال» على الرد العلني: تختفي «أسئلة وأجوبة» من القصة.",
        ],
      },
      updatedIn: "feat/bstories-c3-questions",
    },
    {
      id: "business-stories-viewings",
      title: {
        en: "«حجز معاينة»: customers book a free viewing slot from a story; the business accepts it in the chat (flag on)",
        ar: "«حجز معاينة»: العملاء يحجزون موعد معاينة متاحاً من القصة، والنشاط يقبله في المحادثة (عند تفعيل المفتاح)",
      },
      priority: "P1",
      story: {
        en: "Business Stories B3. A company or office sets its weekly viewing hours in «المزيد» → «أوقات المعاينة»: each weekday on or off with its from/to time (Kuwait time) and how long a viewing takes (owner decision 2026-12-08: weekly hours). On its story with a listing card, a customer taps «حجز معاينة»: the next two weeks' free slots by day; picking one and «طلب معاينة …» sends the existing chat appointment («موعد معاينة», «بانتظار الرد») with the story and listing, and the chat opens. The business accepts, declines or offers another time there (owner decision 2026-12-08: the business accepts); the 1-hour reminder works as before. The lead moves to «معاينة». A business with no hours set: «تواصل لتحديد موعد» opens the chat instead.",
        ar: "قصص الأعمال B3. تحدد الشركة أو المكتب أوقات المعاينة الأسبوعية في «المزيد» ← «أوقات المعاينة»: كل يوم مفعّل أو مغلق مع وقت البداية والنهاية (بتوقيت الكويت) ومدة المعاينة (قرار المالك 2026-12-08: أوقات أسبوعية). على قصتها التي فيها بطاقة إعلان يضغط العميل «حجز معاينة»: المواعيد المتاحة للأسبوعين القادمين حسب اليوم؛ يختار موعداً و«طلب معاينة …» فيُرسَل موعد المعاينة المعتاد في المحادثة («موعد معاينة»، «بانتظار الرد») مع القصة والإعلان وتُفتح المحادثة. يقبل النشاط أو يرفض أو يقترح وقتاً آخر هناك (قرار المالك 2026-12-08: النشاط يقبل)؛ والتذكير قبل ساعة يعمل كما هو. ينتقل العميل المحتمل إلى «معاينة». نشاط لم يحدد أوقاتاً: «تواصل لتحديد موعد» يفتح المحادثة بدلاً من ذلك.",
      },
      acceptanceCriteria: {
        en: [
          "Flag OFF: no «حجز معاينة», no «أوقات المعاينة»; every viewing endpoint answers 404.",
          "Only on a live story the customer may see whose listing is the author's and active; never on the own account's stories.",
          "Slots: inside the weekly hours, at least an hour ahead, up to 14 days, Kuwait time; waiting or accepted bookings of the business are not offered.",
          "Two customers on the same slot: one gets it, the other «هذا الموعد لم يعد متاحاً» (a database rule, also when both tap at the same moment).",
          "One waiting request per customer and business («لديك طلب معاينة بانتظار الرد»); a declined or cancelled booking frees its slot.",
          "Weekly hours: end after start, a known viewing length; only companies and offices.",
        ],
        ar: [
          "المفتاح مُطفأ: لا «حجز معاينة» ولا «أوقات المعاينة»؛ وكل مسارات المعاينة تجيب 404.",
          "فقط على قصة حالية يراها العميل وإعلانها لصاحبها ونشط؛ ولا على قصص حسابه.",
          "المواعيد: ضمن الأوقات الأسبوعية، بعد ساعة على الأقل، حتى 14 يوماً، بتوقيت الكويت؛ والمواعيد المحجوزة (بانتظار الرد أو مقبولة) لا تُعرض.",
          "عميلان على الموعد نفسه: يحصل عليه أحدهما والآخر «هذا الموعد لم يعد متاحاً» (قاعدة في قاعدة البيانات، حتى لو ضغطا في اللحظة نفسها).",
          "طلب واحد بانتظار الرد لكل عميل ونشاط («لديك طلب معاينة بانتظار الرد»)؛ والموعد المرفوض أو الملغى يعود متاحاً.",
          "الأوقات الأسبوعية: النهاية بعد البداية، ومدة معاينة معروفة؛ للشركات والمكاتب فقط.",
        ],
      },
      testScenarios: {
        en: [
          "Automated: viewing-slots.spec.ts, viewings.service.spec.ts, viewings.dto.spec.ts, chat-proposals.service.spec.ts (API); business-stories/__tests__/viewings.spec.tsx, company-more and office-more specs (app).",
          "Beta, flag on: as a tester office open «أوقات المعاينة», turn on some days, save; post a story with one of its listings.",
          "From a customer account open the story, «حجز معاينة», pick a day and a time, «طلب معاينة …»: the chat opens with «موعد معاينة بانتظار الرد»; the office's lead shows «معاينة».",
          "From a second customer try the same time: it isn't offered (or «هذا الموعد لم يعد متاحاً»).",
          "As the office decline it in the chat: the time is offered again.",
          "An office with no hours: «حجز معاينة» says so and «تواصل لتحديد موعد» opens the chat.",
        ],
        ar: [
          "آلياً: viewing-slots.spec.ts و viewings.service.spec.ts و viewings.dto.spec.ts و chat-proposals.service.spec.ts في الخادم؛ و viewings.spec.tsx واختبارات company-more و office-more في التطبيق.",
          "في Beta والمفتاح مفعّل: كمكتب مختبر افتح «أوقات المعاينة»، فعّل بعض الأيام واحفظ؛ وانشر قصة مع أحد إعلاناته.",
          "من حساب عميل افتح القصة، «حجز معاينة»، اختر يوماً ووقتاً، «طلب معاينة …»: تُفتح المحادثة مع «موعد معاينة بانتظار الرد»؛ ويظهر العميل المحتمل عند المكتب في «معاينة».",
          "من عميل ثانٍ جرّب الوقت نفسه: لا يُعرض (أو «هذا الموعد لم يعد متاحاً»).",
          "كالمكتب ارفضه في المحادثة: يعود الوقت متاحاً.",
          "مكتب بلا أوقات: «حجز معاينة» يوضح ذلك و«تواصل لتحديد موعد» يفتح المحادثة.",
        ],
      },
      updatedIn: "feat/bstories-b3-viewings",
    },
  ],
};
