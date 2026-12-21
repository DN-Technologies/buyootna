import { DocSection } from "./types";

export const mobileCompany: DocSection = {
  slug: "mobile-company",
  title: { en: "Mobile — Company", ar: "الجوال — الشركة" },
  summary: {
    en: "The (company) route group (company-home, company-more, company-chats, company-requests) — live in every build (see mobile-company-office-gate). Some parts still show mock data (tracked in the stories below); the server-side company rules (one per account, unique licence, approval before publishing) are in API → api-persona-rules.",
    ar: "مجموعة مسارات (company) (company-home و company-more و company-chats و company-requests) — مفعّلة في كل النسخ (راجع mobile-company-office-gate). بعض الأجزاء ما زالت تعرض بيانات وهمية (موثّقة في القصص أدناه)؛ وقواعد الشركة في الخادم (واحدة لكل حساب، ترخيص فريد، اعتماد قبل النشر) في الواجهة البرمجية ← api-persona-rules.",
  },
  stories: [
    {
      id: "company-client-list",
      title: {
        en: "«قائمة العملاء»: the company's own client book",
        ar: "«قائمة العملاء»: دفتر عملاء الشركة",
      },
      story: {
        en: "المزيد › ادارة الأعمال › «قائمة العملاء» lists the company's clients: search by name, phone or email; the pills الكل / نشطون / خارجيون / مميزون; the sort button (الكل = pinned first then by last dealing, الأحدث / الأقدم أولاً by date added); four cards (إجمالي العملاء, عملاء جدد هذا الشهر — since the 1st in Kuwait time, لديهم طلبات نشطة, خارجيون). A row shows the photo, the internal name (else the name), «N طلبات · N فواتير», the status (نشط / مميز / خارج التطبيق), its colour dot and a pin when pinned. «اضافة عميل» adds someone the company dealt with (gold «+», with «تراجع» in the toast) or «اضافة عميل خارجي» (a name and a phone or email). A client's page has نظرة عامة / الطلبات / الفواتير / الملاحظات: four cards, the details (internal name, status, phone, email, client type, date added, last dealing, total invoice value), call and chat buttons for app users, the requests by status, the invoices and the notes; «اصدار فاتورة» and «ابدأ المحادثة» (app users) at the bottom. ⋮ (or a long press on a row) opens «اضافة اسم داخلي» / «تمييز العميل» (name and colour), «تغيير الحالة», pin / unpin (toast with «تراجع»), «اضافة ملاحظة» and «الحذف من قائمة العملاء» (asks first; invoices and requests stay, the notes go). A request opened from the client's page has تفاصيل الطلب / الفواتير / الملاحظات: the request's invoice count and value, its invoices and notes (added notes are tied to the request), and the usual accept / reject / invoice actions. All of this is private to the company.",
        ar: "المزيد ← ادارة الأعمال ← «قائمة العملاء» تعرض عملاء الشركة: بحث بالاسم أو الهاتف أو البريد؛ الكل / نشطون / خارجيون / مميزون؛ زر الترتيب (الكل = المثبّتون أولاً ثم بآخر تعامل، الأحدث / الأقدم أولاً بتاريخ الإضافة)؛ أربع بطاقات (إجمالي العملاء، عملاء جدد هذا الشهر — منذ أول الشهر بتوقيت الكويت، لديهم طلبات نشطة، خارجيون). الصف: الصورة، الاسم الداخلي (وإلا الاسم)، «N طلبات · N فواتير»، الحالة (نشط / مميز / خارج التطبيق)، نقطة اللون ودبوس عند التثبيت. «اضافة عميل» تضيف من تعاملت معه الشركة («+» ذهبي مع «تراجع») أو «اضافة عميل خارجي» (اسم وهاتف أو بريد). صفحة العميل: نظرة عامة / الطلبات / الفواتير / الملاحظات مع البطاقات والتفاصيل وأزرار الاتصال والمحادثة لمستخدمي التطبيق، وفي الأسفل «اصدار فاتورة» و«ابدأ المحادثة». ⋮ (أو ضغطة مطوّلة على الصف): «اضافة اسم داخلي» / «تمييز العميل»، «تغيير الحالة»، التثبيت وإلغاؤه (مع «تراجع»)، «اضافة ملاحظة»، «الحذف من قائمة العملاء» (بعد التأكيد؛ تبقى الفواتير والطلبات وتُحذف الملاحظات). الطلب المفتوح من صفحة العميل: تفاصيل الطلب / الفواتير / الملاحظات مع عدد فواتير الطلب وقيمتها وملاحظاته وإجراءات القبول والرفض والفاتورة المعتادة. كل ذلك خاص بالشركة.",
      },
      priority: "P1",
      acceptanceCriteria: {
        en: [
          "Only people the company dealt with can be added from the app; anyone else is added as an outside client.",
          "Pinned clients come first; a pin, name, colour, status or note shows at once on the list and the page.",
          "Removing a client keeps its invoices and requests.",
          "Another company (or the client) never sees this list.",
        ],
        ar: [
          "لا يُضاف من التطبيق إلا من تعاملت معهم الشركة؛ وغيرهم كعميل خارجي.",
          "المثبّتون أولاً؛ والاسم واللون والحالة والملاحظة تظهر فوراً في القائمة والصفحة.",
          "حذف العميل يُبقي فواتيره وطلباته.",
          "لا ترى القائمة شركة أخرى ولا العميل.",
        ],
      },
      testScenarios: {
        en: [
          "Add a client with «+» and undo it; add an outside client; pin, name and colour one; change its status; add, edit and delete a note; remove it.",
          "Filter and sort the list; search by phone in Arabic digits.",
          "Open a request from a client's page: its invoices and notes; add a note there.",
          "Automated: companyClients.spec; API: company-clients.service.spec, clients-invoices.e2e-spec.",
        ],
        ar: [
          "أضف عميلاً بـ «+» ثم تراجع؛ أضف عميلاً خارجياً؛ ثبّت وسمِّ ولوّن عميلاً؛ غيّر حالته؛ أضف ملاحظة وعدّلها واحذفها؛ احذفه.",
          "صفِّ القائمة ورتّبها؛ ابحث برقم هاتف بأرقام عربية.",
          "افتح طلباً من صفحة العميل: فواتيره وملاحظاته؛ أضف ملاحظة.",
          "آلياً: companyClients.spec؛ والـ API: company-clients.service.spec و clients-invoices.e2e-spec.",
        ],
      },
      figmaFrameUrls: [
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=11012-44629", label: { en: "The list", ar: "القائمة" } },
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=11071-151310", label: { en: "A client", ar: "صفحة العميل" } },
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=11168-31816", label: { en: "The row menu", ar: "قائمة الإجراءات" } },
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=11180-33943", label: { en: "A request from a client", ar: "طلب من صفحة العميل" } },
      ],
      updatedIn: "feat/company-clients-app",
    },
    {
      id: "company-invoice-to-clients",
      title: {
        en: "«اصدار فاتورة» picks a client, can link a request, and emails / texts outside clients",
        ar: "«اصدار فاتورة» يختار العميل ويربط الطلب ويرسل للعميل الخارجي بالبريد أو الرسائل",
      },
      story: {
        en: "Step 1's «العميل» drops down the company's clients and the people it dealt with (badges قائمة العملاء / فاتورة سابقة / طلب خدمة, «2 فاتورة · 3 طلبات», «آخر تعامل»; typing searches); «+» adds one to the list with «تراجع»; «اضافة عميل خارجي» takes a name and a phone or email (and «حفظه في قائمة العملاء»). «الفاتورة إلى» then shows the client; for app users «طلب الخدمة المرتبط» links one of their accepted or completed requests or «بدون ربط بطلب خدمة» (an app user gets the invoice in the app either way). «الاسم في الفاتورة» is the name printed on it (starts as the client's name). رقم الفاتورة is locked. Sending to an outside client with a contact first asks: البريد الالكتروني / رسالة نصية SMS («متبقي N رسالة» from the plan) / both / إنشاء فقط — options without the contact or with no SMS left are off. The success sheet says how it went (and what didn't go out), with عرض الفواتير / انشاء فاتورة جديدة / «مشاركة الفاتورة» (shares the PDF); the share sheet no longer opens by itself. Opened from a client's page or an accepted request, the client (and request) are already picked.",
        ar: "«العميل» في الخطوة الأولى يعرض عملاء الشركة ومن تعاملت معهم (قائمة العملاء / فاتورة سابقة / طلب خدمة، «2 فاتورة · 3 طلبات»، «آخر تعامل»؛ والكتابة تبحث)؛ «+» يضيفه للقائمة مع «تراجع»؛ «اضافة عميل خارجي» اسم وهاتف أو بريد (و«حفظه في قائمة العملاء»). ثم «الفاتورة إلى» تعرض العميل، ولمستخدم التطبيق «طلب الخدمة المرتبط» لربط طلب مقبول أو مكتمل أو «بدون ربط بطلب خدمة» (وتصله الفاتورة في التطبيق في الحالتين). «الاسم في الفاتورة» هو المطبوع عليها. رقم الفاتورة مقفل. للعميل الخارجي: البريد / رسالة SMS («متبقي N رسالة» من الباقة) / الاثنين / إنشاء فقط، وتتعطل الخيارات بلا وسيلة تواصل أو رصيد. شاشة النجاح تذكر ما أُرسل وما لم يُرسل، مع عرض الفواتير / انشاء فاتورة جديدة / «مشاركة الفاتورة» (ملف PDF)؛ ولم تعد المشاركة تفتح وحدها. ومن صفحة العميل أو طلب مقبول يكون العميل (والطلب) مختاراً.",
      },
      priority: "P1",
      acceptanceCriteria: {
        en: [
          "An app user gets the invoice in «فواتير الخدمات» with or without a linked request.",
          "Only the client's accepted or completed requests can be linked.",
          "SMS is offered only with a phone and SMS left this period; it uses one from the allowance.",
          "The printed name is «الاسم في الفاتورة».",
        ],
        ar: [
          "تصل الفاتورة لمستخدم التطبيق مع ربط طلب أو بدونه.",
          "لا يُربط إلا طلب مقبول أو مكتمل لنفس العميل.",
          "الرسالة النصية فقط مع رقم هاتف ورصيد في الفترة، وتُخصم من الرصيد.",
          "الاسم المطبوع هو «الاسم في الفاتورة».",
        ],
      },
      testScenarios: {
        en: [
          "Invoice an app user without a request; check their فواتير الخدمات.",
          "Invoice an outside client by SMS: «متبقي N رسالة» drops by one; the text carries the private link.",
          "Use up the SMS allowance: SMS is off and the success sheet says it wasn't sent.",
          "Automated: InvoiceSteps.spec, formsDismissKeyboard.spec, companyClients.spec.",
        ],
        ar: [
          "أصدر فاتورة لمستخدم تطبيق بلا طلب وتحقق من فواتير الخدمات لديه.",
          "أصدر فاتورة لعميل خارجي برسالة نصية: ينقص «متبقي N رسالة» واحدة والرسالة فيها الرابط الخاص.",
          "عند نفاد الرصيد: يتعطل الخيار وتذكر شاشة النجاح أنها لم تُرسل.",
          "آلياً: InvoiceSteps.spec و formsDismissKeyboard.spec و companyClients.spec.",
        ],
      },
      figmaFrameUrls: [
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=11057-13426", label: { en: "The client picker", ar: "اختيار العميل" } },
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=11057-13559", label: { en: "Step 1 with a request", ar: "الخطوة الأولى مع طلب" } },
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=11057-13762", label: { en: "Linking a request", ar: "ربط طلب" } },
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=11057-13478", label: { en: "An outside client", ar: "عميل خارجي" } },
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=10981-186698", label: { en: "Sent", ar: "تم الإرسال" } },
      ],
      updatedIn: "feat/company-clients-app",
    },
    {
      id: "company-invoice-details-cancel",
      title: {
        en: "Invoice details: تحميل / مشاركة / حذف (cancel) and تحديد كمدفوعة",
        ar: "تفاصيل الفاتورة: تحميل / مشاركة / حذف (إلغاء) وتحديد كمدفوعة",
      },
      story: {
        en: "A company's invoice (فواتير الخدمات, a client's page, a request) opens تفاصيل الفاتورة with تحميل (saves the PDF), مشاركة (shares the PDF) and, while unpaid, حذف and «تحديد كمدفوعة». حذف asks first, then cancels it: it leaves the company's list, the client sees it «ملغاة» and is notified, its number is never reused. A cancelled one shows «ملغاة» on top.",
        ar: "فاتورة الشركة (فواتير الخدمات، صفحة العميل، الطلب) تفتح تفاصيل الفاتورة مع تحميل (حفظ PDF) ومشاركة (مشاركة PDF)، وما دامت غير مدفوعة: حذف و«تحديد كمدفوعة». حذف يسأل أولاً ثم يلغيها: تختفي من قائمة الشركة، ويراها العميل «ملغاة» ويُبلّغ، ولا يُعاد استخدام رقمها. والملغاة تظهر «ملغاة» أعلاها.",
      },
      priority: "P1",
      acceptanceCriteria: {
        en: ["A paid invoice has no حذف.", "Nothing is cancelled without the confirmation.", "The client sees «ملغاة»."],
        ar: ["لا حذف للفاتورة المدفوعة.", "لا إلغاء بلا تأكيد.", "يرى العميل «ملغاة»."],
      },
      testScenarios: {
        en: [
          "Cancel an unpaid invoice; check the client's view and notification.",
          "Share an invoice: the PDF opens in the share sheet.",
          "Automated: ServiceInvoicesScreen.spec; API: clients-invoices.e2e-spec.",
        ],
        ar: [
          "ألغِ فاتورة غير مدفوعة وتحقق من عرض العميل وإشعاره.",
          "شارك فاتورة: يظهر ملف PDF في المشاركة.",
          "آلياً: ServiceInvoicesScreen.spec؛ والـ API: clients-invoices.e2e-spec.",
        ],
      },
      figmaFrameUrls: [
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=11180-36351", label: { en: "Invoice details", ar: "تفاصيل الفاتورة" } },
      ],
      updatedIn: "feat/company-clients-app",
    },
    {
      id: "company-invoice-project-location-due",
      title: {
        en: "«اصدار فاتورة» asks for the project, the client's location and the due date (optional)",
        ar: "«اصدار فاتورة» يطلب المشروع وموقع العميل وتاريخ الاستحقاق (اختيارية)",
      },
      priority: "P2",
      story: {
        en: "The invoice design shows «المشروع», the client's «الموقع» and «تاريخ الاستحقاق». Step 1 (بيانات عامة) adds three optional fields after تاريخ الاصدار: المشروع, موقع العميل (up to 100 characters each) and تاريخ الاستحقاق (a date picker that can't go before the issue date; «إزالة تاريخ الاستحقاق» clears it; moving the issue date after it drops it). They are sent with the invoice and printed on its PDF; past its due date an unpaid invoice reads «متأخرة».",
        ar: "يعرض تصميم الفاتورة «المشروع» و«الموقع» و«تاريخ الاستحقاق». الخطوة 1 (بيانات عامة) تضيف ثلاثة حقول اختيارية بعد تاريخ الاصدار: المشروع، موقع العميل (حتى 100 حرف لكل منهما)، وتاريخ الاستحقاق (لا يسبق تاريخ الاصدار؛ و«إزالة تاريخ الاستحقاق» تمسحه؛ ونقل تاريخ الاصدار بعده يمسحه). تُرسل مع الفاتورة وتُطبع في ملفها؛ وبعد تاريخ الاستحقاق تظهر الفاتورة غير المدفوعة «متأخرة».",
      },
      acceptanceCriteria: {
        en: ["The three fields are optional; an invoice without them is issued as before.", "A due date before the issue date can't be picked (and the API refuses it).", "The downloaded invoice shows them."],
        ar: ["الحقول الثلاثة اختيارية؛ والفاتورة دونها تصدر كما كانت.", "لا يمكن اختيار تاريخ استحقاق قبل تاريخ الاصدار (والخادم يرفضه).", "الفاتورة المحمّلة تعرضها."],
      },
      testScenarios: {
        en: ["المزيد › اصدار فاتورة: fill المشروع, موقع العميل and تاريخ الاستحقاق, send, then تحميل the invoice.", "Automated: InvoiceSteps.spec, formsDismissKeyboard.spec; API: company-invoices.service.spec."],
        ar: ["المزيد ← اصدار فاتورة: املأ المشروع وموقع العميل وتاريخ الاستحقاق وأرسل، ثم حمّل الفاتورة.", "آلياً: InvoiceSteps.spec و formsDismissKeyboard.spec؛ والـ API: company-invoices.service.spec."],
      },
      updatedIn: "feat/invoice-design",
    },
    {
      id: "verification-license-number-length",
      title: {
        en: "Verification request: «رقم الرخصة» takes 5 to 10 digits (inline error under 5, typing stops at 10)",
        ar: "طلب التوثيق: «رقم الرخصة» من 5 إلى 10 أرقام (رسالة تحت الحقل إن قل عن 5، والكتابة تتوقف عند 10)",
      },
      priority: "P1",
      story: {
        en: "QA (Medium): «رقم الرخصة» in «طلب التوثيق» accepted a single digit and 50+ characters. Owner: 5 to 10 digits. Typing keeps digits only (Arabic digits become western) and stops at 10; sending fewer than 5 shows «رقم الرخصة يجب أن يكون من 5 إلى 10 أرقام» under the field and sends nothing. «استكمال البيانات» applies the same rule. The API refuses anything else with the same message (SubmitVerificationDto), so older app versions can't send it either.",
        ar: "QA (متوسط): «رقم الرخصة» في طلب التوثيق قبل رقماً واحداً وأكثر من 50 حرفاً. المالك: من 5 إلى 10 أرقام. الحقل يقبل الأرقام فقط (وتتحول الأرقام العربية) ويتوقف عند 10، وإرسال أقل من 5 يُظهر «رقم الرخصة يجب أن يكون من 5 إلى 10 أرقام» تحت الحقل ولا يُرسل. ونفس القاعدة في «استكمال البيانات»، والخادم يرفض غيرها بنفس الرسالة.",
      },
      acceptanceCriteria: {
        en: ["Typing 50 digits keeps 10.", "1 digit then «ارسال الطلب»: the message under the field, nothing sent.", "5 or 10 digits: sends as before."],
        ar: ["كتابة 50 رقماً تُبقي 10.", "رقم واحد ثم «ارسال الطلب»: الرسالة تحت الحقل ولا يُرسل.", "5 أو 10 أرقام: يُرسل كما كان."],
      },
      testScenarios: {
        en: ["As an unverified company: المزيد → طلب التوثيق; try 1, 4, 5, 10 and 50 digits, and Arabic digits.", "Automated: SubmitVerificationScreen.spec, company-verification.dto.spec."],
        ar: ["كشركة غير موثقة: جرّب 1 و4 و5 و10 و50 رقماً وأرقاماً عربية.", "آلياً: SubmitVerificationScreen.spec وcompany-verification.dto.spec."],
      },
      updatedIn: "feat/verification-figma",
    },
    {
      id: "company-signup-figma-redesign",
      title: {
        en: "Company sign-up and adding a company follow the Figma design (two steps; one page)",
        ar: "تسجيل الشركة وإضافة هوية شركة حسب تصميم فيجما (خطوتان؛ وصفحة واحدة)",
      },
      priority: "P1",
      story: {
        en: "Owner: make the company sign-up exactly like Figma, and adding a company identity too. Sign-up (8782:31934 → 5550:132507): step 2/1 is the company name, phone or email, password and its confirmation with «التالي»; step 2/2 is «التخصص» (moved from step 1), «الخدمات», «المقر الرئيسي», «مناطق تقديم الخدمة», «نبذة عن الشركة» and «لوجو الشركة», with «إنشاء حساب» and «السابق» at its left; the progress reads «خطوة 2/1» / «خطوة 2/2» on a green (#00A447) bar. Adding a company to a logged-in account (8782:32221) is one page: name, specialty, services, head office, service areas, about, logo and «إنشاء حساب». Inputs use Figma's NewInput (46px, 8px radius, #ECECEC border, #D12121 *) through FormInput's opt-in variant, so other forms are unchanged; the design's icons (location, chevron, eye-off, file upload). «المقر الرئيسي» is now required for a company, and «مناطق تقديم الخدمة» on sign-up (as starred in the design). An office keeps its two steps, restyled. The terms box stays above the last button.",
        ar: "المالك: جعل تسجيل الشركة مطابقاً لفيجما، وكذلك إضافة هوية شركة. التسجيل: الخطوة 2/1 اسم الشركة ورقم الهاتف أو البريد وكلمة المرور وتأكيدها مع «التالي»؛ والخطوة 2/2 «التخصص» ثم «الخدمات» و«المقر الرئيسي» و«مناطق تقديم الخدمة» و«نبذة عن الشركة» و«لوجو الشركة» مع «إنشاء حساب» و«السابق». وإضافة شركة لحساب مسجل صفحة واحدة. الحقول بتصميم NewInput دون تغيير باقي النماذج. صار «المقر الرئيسي» مطلوباً للشركة، و«مناطق تقديم الخدمة» عند التسجيل. والمكتب يبقى بخطوتين بالتصميم الجديد.",
      },
      acceptanceCriteria: {
        en: [
          "Company sign-up step 2/1 matches Figma 8782:31934; «التالي» checks the name and account fields.",
          "Step 2/2 matches 5550:132507: «التخصص» first; «المقر الرئيسي» and «مناطق تقديم الخدمة» required; «السابق» goes back to 2/1.",
          "المزيد → إضافة حساب → شركة is one page like 8782:32221, with «إنشاء حساب»; service areas optional there.",
          "Other forms (login, add listing, profile) look unchanged.",
        ],
        ar: [
          "الخطوة 2/1 مطابقة للتصميم، و«التالي» يتحقق من الاسم وبيانات الحساب.",
          "الخطوة 2/2 مطابقة: «التخصص» أولاً، و«المقر الرئيسي» و«مناطق تقديم الخدمة» مطلوبان، و«السابق» يعود.",
          "إضافة هوية شركة صفحة واحدة مع «إنشاء حساب»، ومناطق الخدمة اختيارية فيها.",
          "باقي النماذج دون تغيير.",
        ],
      },
      testScenarios: {
        en: [
          "Sign up a new company end to end (code, success sheet); add a company from المزيد; compare each screen with Figma.",
          "Automated: CompanySignupForm.steps.spec, CompanySignupForm.terms.spec, companyAuthSchemas.spec.",
        ],
        ar: [
          "سجّل شركة جديدة حتى النهاية، وأضف هوية شركة من المزيد، وقارن كل شاشة بالتصميم.",
          "آلياً: CompanySignupForm.steps.spec وCompanySignupForm.terms.spec وcompanyAuthSchemas.spec.",
        ],
      },
      updatedIn: "feat/company-signup-figma",
    },
    {
      id: "verification-sheet-resets-on-close",
      title: {
        en: "Verification request: leaving the form without sending clears what was typed",
        ar: "طلب التوثيق: الخروج من النموذج دون إرسال يمسح ما تم إدخاله",
      },
      priority: "P2",
      story: {
        en: "QA (Low): «طلب التوثيق» kept the licence number, image, activity and date typed in it after being closed without sending (swipe down, tap outside, ×), so it reopened with the old inputs. The form was only cleared after a successful send. It was then cleared whenever the sheet closed. «تقديم طلب توثيق» is now a page (Figma 10541:181051): going back leaves it, and it always opens empty. The registered specialty (shown fixed) still comes from the profile.",
        ar: "QA (منخفض): كانت نافذة «طلب التوثيق» تحتفظ برقم الرخصة والصورة والنشاط والتاريخ بعد إغلاقها دون إرسال (السحب للأسفل، الضغط خارجها، ×)، فتُفتح بالبيانات القديمة. كان النموذج يُمسح فقط بعد الإرسال الناجح. ثم صار يُمسح كلما أُغلقت النافذة. و«تقديم طلب توثيق» الآن صفحة: الرجوع يتركها وتُفتح فارغة دائماً. ويبقى التخصص المسجل كما هو من الملف.",
      },
      acceptanceCriteria: {
        en: ["Type a licence number and pick an image, go back, reopen «طلب توثيق»: the form is empty.", "Sending still works and the page opens empty after it."],
        ar: ["أدخل رقم رخصة واختر صورة ثم ارجع وأعد فتح «طلب توثيق»: النموذج فارغ.", "الإرسال ما زال يعمل وتُفتح الصفحة فارغة بعده."],
      },
      testScenarios: {
        en: ["As an unverified company: المزيد → طلب التوثيق; fill, go back, reopen.", "Automated: SubmitVerificationScreen.spec."],
        ar: ["كشركة غير موثقة: املأ النموذج ثم ارجع وأعد فتحه.", "آلياً: SubmitVerificationScreen.spec."],
      },
      updatedIn: "feat/verification-figma",
    },
    {
      id: "verification-image-required-mark",
      title: {
        en: "Verification request: the licence image («الصورة») shows the required * like the other required fields",
        ar: "طلب التوثيق: صورة الرخصة («الصورة») تظهر بعلامة * مثل باقي الحقول المطلوبة",
      },
      priority: "P2",
      story: {
        en: "QA (Low): in «طلب التوثيق» the licence image is required — the request can't be sent without it («صورة الرخصة مطلوبة») — but its label «الصورة» had no *, so it looked optional until sending. It now has the red *, like «رقم الرخصة» (and an office's «النشاط»); on the page (Figma 10541:181051) the label reads «صورة الرخصة». A company's «النشاط» and «تاريخ انتهاء» stay unmarked: they may be left empty. On a renewal («تحديث البيانات») the image is optional and unmarked, and the expiry is marked.",
        ar: "QA (منخفض): في «طلب التوثيق» صورة الرخصة مطلوبة — لا يُرسل الطلب دونها — لكن عنوانها «الصورة» كان بلا *، فبدت اختيارية حتى الإرسال. صار يظهر بعلامة * الحمراء مثل «رقم الرخصة» (و«النشاط» للمكتب)، وعنوانه في الصفحة «صورة الرخصة». وفي التجديد («تحديث البيانات») الصورة اختيارية دون علامة وتاريخ الانتهاء بعلامة. ويبقى «النشاط» للشركة و«تاريخ انتهاء» دون علامة لأنهما اختياريان.",
      },
      acceptanceCriteria: {
        en: ["«صورة الرخصة» shows a red * on the verification request page, as «رقم الرخصة» does.", "Sending without an image still says «صورة الرخصة مطلوبة»."],
        ar: ["«صورة الرخصة» تظهر بعلامة * حمراء في صفحة طلب التوثيق مثل «رقم الرخصة».", "الإرسال دون صورة ما زال يُظهر «صورة الرخصة مطلوبة»."],
      },
      testScenarios: {
        en: ["As an unverified company: المزيد → طلب التوثيق; check the labels.", "Automated: SubmitVerificationScreen.spec (required marks)."],
        ar: ["كشركة غير موثقة: المزيد ← طلب التوثيق وتحقق من العناوين.", "آلياً: SubmitVerificationScreen.spec."],
      },
      updatedIn: "feat/verification-figma",
    },
    {
      id: "mobile-profile-cover",
      title: {
        en: "Companies and offices can set a cover photo instead of the navy band",
        ar: "الشركات والمكاتب يمكنها وضع صورة غلاف بدل الشريط الكحلي",
      },
      priority: "P2",
      story: {
        en: "Owner: the navy band at the top of a company's (and an office's) profile becomes a cover photo. In تعديل الملف الشخصي, «صورة الغلاف» at the top shows it at its real 3:1 shape; tapping it offers معرض الصور, الكاميرا and «إزالة الغلاف». The photo is cropped to 3:1 (iPhone: the middle band, from the fast photo picker; Android: framed by the person) and saved as a 1500 × 500 JPEG with the rest of the form. It shows on المزيد and on the public profile behind the logo, full width; without a cover both keep the navy band as before. Replacing or removing it deletes the old file.",
        ar: "المالك: الشريط الكحلي أعلى ملف الشركة (والمكتب) يصبح صورة غلاف. في تعديل الملف الشخصي تظهر «صورة الغلاف» أعلى الصفحة بشكلها الحقيقي 3:1، والضغط عليها يعرض معرض الصور والكاميرا و«إزالة الغلاف». تُقص الصورة إلى 3:1 (الآيفون: المنتصف من منتقي الصور السريع؛ أندرويد: يحدد الشخص الإطار) وتُحفظ JPEG بمقاس 1500 × 500 مع باقي الحقول. تظهر في المزيد وفي الملف العام خلف الشعار بعرض كامل، ودون غلاف يبقى الشريط الكحلي كما كان. وعند الاستبدال أو الإزالة يُحذف الملف القديم.",
      },
      acceptanceCriteria: {
        en: [
          "Edit profile: «صورة الغلاف» → معرض الصور / الكاميرا → preview at 3:1 → حفظ.",
          "Without a cover yet, «صورة الغلاف» still shows a 3:1 navy box with «أضف صورة غلاف» to tap (it was invisible).",
          "المزيد and the public profile show the cover behind the logo.",
          "«إزالة الغلاف» brings back the navy band; a profile without a cover looks as before.",
          "Same for offices.",
        ],
        ar: [
          "تعديل الملف: «صورة الغلاف» ← معرض الصور / الكاميرا ← معاينة 3:1 ← حفظ.",
          "دون غلاف بعد، تظهر «صورة الغلاف» كمربع كحلي 3:1 فيه «أضف صورة غلاف» للضغط (كانت غير ظاهرة).",
          "المزيد والملف العام يعرضان الغلاف خلف الشعار.",
          "«إزالة الغلاف» يعيد الشريط الكحلي، والملف دون غلاف كما كان.",
          "الأمر نفسه للمكاتب.",
        ],
      },
      testScenarios: {
        en: ["As a company and as an office: add, replace and remove a cover; check المزيد and the public profile.", "Automated: ProfileCover.spec, pickImage.spec (coverCropRect), identities.service.spec (cover)."],
        ar: ["كشركة وكمكتب: أضف غلافاً واستبدله وأزله؛ تحقق من المزيد والملف العام.", "آلياً: ProfileCover.spec وpickImage.spec وidentities.service.spec."],
      },
      updatedIn: "fix/cover-picker-visible",
    },
    {
      id: "mobile-license-upload-source",
      title: {
        en: "«صورة الرخصة»: choose the photo library, the camera or Files",
        ar: "«صورة الرخصة»: اختيار معرض الصور أو الكاميرا أو الملفات",
      },
      priority: "P1",
      story: {
        en: "QA (High): tapping the licence upload in «طلب التوثيق» opened only the iOS Files browser, so a licence saved as a photo couldn't be picked. It now asks «رفع الرخصة»: معرض الصور، الكاميرا، الملفات (PDF)، إلغاء — the system action sheet on iPhone, the app's alert on Android. Photos are saved as JPEG (an iPhone photo may be HEIC); the camera asks its permission and, if refused, explains how to allow it in Settings; Files still takes JPG, PNG and PDF. The 10 MB limit applies to all three. The same choice is on «استكمال البيانات».",
        ar: "QA (عالي): الضغط على رفع الرخصة في «طلب التوثيق» كان يفتح متصفح الملفات فقط على الآيفون، فلا يمكن اختيار رخصة محفوظة كصورة. صار يسأل «رفع الرخصة»: معرض الصور، الكاميرا، الملفات (PDF)، إلغاء — قائمة النظام على الآيفون وتنبيه التطبيق على أندرويد. تُحفظ الصور بصيغة JPEG (صور الآيفون قد تكون HEIC)، والكاميرا تطلب إذنها وإن رُفض تشرح كيفية تفعيله من الإعدادات، والملفات ما زالت تقبل JPG وPNG وPDF. وحد 10 ميجا على الثلاثة. والاختيار نفسه في «استكمال البيانات».",
      },
      acceptanceCriteria: {
        en: [
          "Tapping the licence upload offers معرض الصور, الكاميرا, الملفات (PDF) and إلغاء.",
          "A photo from the library or the camera uploads as JPEG.",
          "Files still uploads a PDF; anything over 10 MB is refused.",
          "A refused camera permission explains how to allow it.",
        ],
        ar: [
          "الضغط على رفع الرخصة يعرض معرض الصور والكاميرا والملفات (PDF) وإلغاء.",
          "الصورة من المعرض أو الكاميرا تُرفع بصيغة JPEG.",
          "الملفات ما زالت ترفع PDF، وأي ملف أكبر من 10 ميجا يُرفض.",
          "رفض إذن الكاميرا يشرح كيفية تفعيله.",
        ],
      },
      testScenarios: {
        en: ["المزيد › طلب التوثيق › صورة الرخصة: try each source.", "Automated: pickLicense.spec, SubmitVerificationScreen.spec."],
        ar: ["المزيد › طلب التوثيق › صورة الرخصة: جرّب كل مصدر.", "آلياً: pickLicense.spec وSubmitVerificationScreen.spec."],
      },
      updatedIn: "feat/verification-figma",
    },
    {
      id: "mobile-verification-expiry-picker-window",
      title: {
        en: "«طلب التوثيق»: تاريخ الانتهاء opens in its own window; the sheet never goes under the status bar",
        ar: "«طلب التوثيق»: تاريخ الانتهاء يُفتح في نافذة مستقلة؛ والنافذة لا تدخل تحت شريط الحالة",
      },
      priority: "P1",
      story: {
        en: "QA (High): on iPhone, tapping «تاريخ الانتهاء» in the verification sheet opened the date wheel inside the sheet, which grew until its top went under the status bar and the notch. The wheel now opens in its own window at the bottom of the screen («تاريخ الانتهاء», the wheel and «تم»; a tap outside closes it), so the sheet's size doesn't change. As a backstop the sheet stops below the status bar and scrolls its content if it is ever taller than the screen. The same window is used on «استكمال البيانات». Android keeps the system date dialog.",
        ar: "QA (عالي): على الآيفون كان الضغط على «تاريخ الانتهاء» في نافذة التوثيق يفتح عجلة التاريخ داخلها، فتكبر حتى يدخل أعلاها تحت شريط الحالة والنتوء. صارت العجلة تُفتح في نافذة مستقلة أسفل الشاشة («تاريخ الانتهاء» والعجلة و«تم»؛ والضغط خارجها يغلقها)، فلا يتغير حجم نافذة التوثيق. واحتياطاً تتوقف النافذة تحت شريط الحالة ويُمرَّر محتواها إن زاد عن الشاشة. والنافذة نفسها في «استكمال البيانات». أندرويد يبقى على نافذة التاريخ الخاصة بالنظام.",
      },
      acceptanceCriteria: {
        en: [
          "iPhone: «تاريخ الانتهاء» opens a separate window; the verification sheet keeps its size.",
          "«تم» sets the date; a tap outside closes without changing it.",
          "The verification sheet never reaches under the status bar or notch; its content scrolls if needed.",
        ],
        ar: [
          "آيفون: «تاريخ الانتهاء» يفتح نافذة مستقلة، ونافذة التوثيق تحتفظ بحجمها.",
          "«تم» تحدد التاريخ، والضغط خارجها يغلقها دون تغيير.",
          "نافذة التوثيق لا تصل أبداً تحت شريط الحالة أو النتوء، ويُمرَّر محتواها عند الحاجة.",
        ],
      },
      testScenarios: {
        en: ["المزيد › طلب التوثيق › تاريخ الانتهاء on an iPhone with a notch.", "Automated: ExpiryDatePicker.spec, SubmitVerificationScreen.spec."],
        ar: ["المزيد › طلب التوثيق › تاريخ الانتهاء على آيفون بنتوء.", "آلياً: ExpiryDatePicker.spec وSubmitVerificationScreen.spec."],
      },
      updatedIn: "feat/verification-figma",
    },
    {
      id: "mobile-provider-signup-phone-verified",
      title: {
        en: "A company or office that signs up with its phone (code by SMS) has that phone verified",
        ar: "الشركة أو المكتب المسجّل برقم الهاتف (رمز SMS) يكون رقمه موثقاً",
      },
      priority: "P1",
      story: {
        en: "QA (High): a company that signed up with its phone and entered the SMS code saw «الرقم غير موثق — تحقق من الرقم» in edit profile. The individual sign-up marks the phone verified after its SMS code; the company/office sign-up created the account without it. It now records the phone as verified when the sign-up code came by SMS to it. A sign-up by email still verifies only the email, so a phone given alongside stays unverified until checked. Accounts created before this fix keep their state; they can verify once with «تحقق من الرقم».",
        ar: "QA (عالي): الشركة التي سجّلت برقم هاتفها وأدخلت رمز SMS كانت ترى «الرقم غير موثق — تحقق من الرقم» في تعديل الملف الشخصي. تسجيل الأفراد يوثّق الرقم بعد رمز SMS، أما تسجيل الشركة/المكتب فكان ينشئ الحساب دون ذلك. صار يسجّل الرقم موثقاً عندما يصل رمز التسجيل إليه بالـSMS. والتسجيل بالبريد يوثّق البريد فقط، فالرقم المرفق يبقى غير موثق حتى يُتحقق منه. الحسابات المنشأة قبل الإصلاح تبقى كما هي، ويمكنها التوثيق مرة واحدة من «تحقق من الرقم».",
      },
      acceptanceCriteria: {
        en: [
          "Sign up a company or office with a phone and its SMS code: edit profile shows no «غير موثق».",
          "Sign up with an email: the email is verified; a phone given with it still offers «تحقق من الرقم».",
          "«طريقة تسجيل الدخول» allows «رقم الهاتف» right after a phone sign-up.",
        ],
        ar: [
          "سجّل شركة أو مكتباً برقم هاتف ورمز SMS: تعديل الملف الشخصي لا يعرض «غير موثق».",
          "سجّل ببريد إلكتروني: البريد موثق، والرقم المرفق ما زال يعرض «تحقق من الرقم».",
          "«طريقة تسجيل الدخول» تسمح بـ«رقم الهاتف» فور التسجيل بالهاتف.",
        ],
      },
      testScenarios: {
        en: ["Sign up a company with a phone; open تعديل الملف الشخصي.", "Automated: users-registration.service.spec."],
        ar: ["سجّل شركة برقم هاتف؛ افتح تعديل الملف الشخصي.", "آلياً: users-registration.service.spec."],
      },
      updatedIn: "fix/company-phone-verified",
    },
    {
      id: "mobile-public-request-claim-closed",
      title: {
        en: "An accepted public request is the accepting company's alone — gone from others' lists, with no invoice or finish for them",
        ar: "الطلب العام المقبول للشركة التي قبلته وحدها — يختفي من قوائم غيرها دون إصدار فاتورة أو إنهاء",
      },
      priority: "P0",
      story: {
        en: "QA (Critical): under «عرض الكل» › مقبولة, a company saw public requests another company had accepted, with «اصدار فاتورة» and «انهاء الطلب». A public request is a claim: the accepting company is recorded on it, and the list and the details already hid it from others — except when an accepted request had no company recorded (older data), which the rule treated as open to all. Now an accepted public request appears only to the company recorded on it, and one with no company recorded appears to no company. A migration fills in the company where it is known: the offer the client accepted, or the company a direct request was sent to. The app also offers «اصدار فاتورة» and «انهاء الطلب» only to the accepting company. The server already refused invoices and finishing from any other company.",
        ar: "QA (حرج): في «عرض الكل» › مقبولة كانت الشركة ترى طلبات عامة قبلتها شركة أخرى، مع «اصدار فاتورة» و«انهاء الطلب». الطلب العام حجز: تُسجَّل عليه الشركة التي قبلته، والقائمة والتفاصيل كانتا تخفيانه عن غيرها — إلا إذا كان مقبولاً دون شركة مسجلة (بيانات قديمة)، فكانت القاعدة تعتبره مفتوحاً للجميع. الآن لا يظهر الطلب العام المقبول إلا للشركة المسجلة عليه، والمقبول دون شركة لا يظهر لأي شركة. ويملأ ترحيل الشركة حيث تُعرف: العرض الذي قبله العميل، أو الشركة التي أُرسل إليها الطلب المباشر. ولا يعرض التطبيق «اصدار فاتورة» و«انهاء الطلب» إلا للشركة التي قبلت. والخادم كان يرفض الفاتورة والإنهاء من أي شركة أخرى.",
      },
      acceptanceCriteria: {
        en: [
          "Company B never sees a public request Company A accepted, in any tab (الكل، مقبولة…).",
          "Opening it by link gives «الطلب غير موجود».",
          "Company B can't issue an invoice for it or finish it (app hides the buttons; the server refuses).",
          "Company A still sees it under مقبولة with both actions.",
        ],
        ar: [
          "الشركة ب لا ترى أبداً طلباً عاماً قبلته الشركة أ، في أي تبويب (الكل، مقبولة…).",
          "فتحه برابط يعطي «الطلب غير موجود».",
          "لا تستطيع الشركة ب إصدار فاتورة له أو إنهاءه (التطبيق يخفي الزرين والخادم يرفض).",
          "الشركة أ ما زالت تراه في مقبولة بالإجراءين.",
        ],
      },
      testScenarios: {
        en: [
          "Company A accepts a public request; as Company B check الطلبات العامة › عرض الكل › الكل and مقبولة.",
          "Automated: company-requests.service.lists/company-actions specs, company-request-details.spec.",
        ],
        ar: [
          "الشركة أ تقبل طلباً عاماً؛ كالشركة ب تحقق من الطلبات العامة › عرض الكل › الكل ومقبولة.",
          "آلياً: company-requests.service.lists/company-actions وcompany-request-details.spec.",
        ],
      },
      updatedIn: "fix/public-request-claim",
    },
    {
      id: "mobile-invoice-items-aligned",
      title: {
        en: "إصدار فاتورة › بنود الفاتورة: the columns line up under their headings",
        ar: "إصدار فاتورة › بنود الفاتورة: الأعمدة تحت عناوينها",
      },
      priority: "P2",
      story: {
        en: "QA (Medium): the invoice items looked shifted. Each column's text aligned by its own language — the Arabic headings (السعر، الكمية، الاجمالي) on the right, the numbers under them on the left, a name in English on the left — and the header had no border while the rows had a 1px one, so the columns didn't meet. Now the header and every row share one rule per column: البند reads from the right (wrapping a long name to two lines instead of cutting it), the price, quantity and total are centred under their headings, and the header has the rows' border (transparent) so the columns line up.",
        ar: "QA (متوسط): كانت بنود الفاتورة تبدو مزاحة. كان نص كل عمود يُحاذى بحسب لغته — العناوين العربية (السعر، الكمية، الاجمالي) يميناً والأرقام تحتها يساراً، واسم البند بالإنجليزية يساراً — ورأس الجدول بلا إطار والصفوف بإطار 1px فلا تتطابق الأعمدة. الآن يتبع الرأس وكل صف قاعدة واحدة لكل عمود: البند من اليمين (والاسم الطويل يلتف على سطرين بدل قصه)، والسعر والكمية والإجمالي في منتصف أعمدتها تحت عناوينها، وللرأس إطار الصفوف (شفاف) فتتطابق الأعمدة.",
      },
      acceptanceCriteria: {
        en: [
          "Price, quantity and total are centred under their headings in every row.",
          "Item names read from the right, Arabic or English; a long name wraps to two lines.",
          "The header's columns line up with the rows'.",
        ],
        ar: [
          "السعر والكمية والإجمالي في المنتصف تحت عناوينها في كل صف.",
          "اسم البند من اليمين عربياً أو إنجليزياً؛ والاسم الطويل يلتف على سطرين.",
          "أعمدة الرأس مطابقة لأعمدة الصفوف.",
        ],
      },
      testScenarios: {
        en: [
          "Issue an invoice with short, long and English item names and different prices.",
          "Automated: InvoiceSteps.spec.",
        ],
        ar: [
          "أصدر فاتورة ببنود بأسماء قصيرة وطويلة وإنجليزية وأسعار مختلفة.",
          "آلياً: InvoiceSteps.spec.",
        ],
      },
      updatedIn: "fix/invoice-items-layout",
    },
    {
      id: "mobile-provider-profile-polish",
      title: {
        en: "Company / office profile: plain back and ⋮, the location pin in line, ad categories in Arabic",
        ar: "ملف الشركة / المكتب: زر الرجوع و⋮ بلا خلفية، ودبوس الموقع على مستوى النص، وتصنيف الإعلانات بالعربي",
      },
      priority: "P2",
      story: {
        en: "QA: on a company's (and an office's) profile, back and ⋮ sat on grey circles unlike the rest of the app; they are now plain icons. The location pin sat below its text; it is raised to the text's middle. In the company's المعرض, the ads showed their category in English («LAND - الجهراء», «APARTMENT»); the API now sends the Arabic name («أرض - الجهراء», «شقة»), from the same labels the rest of the app uses.",
        ar: "QA: في ملف الشركة (والمكتب) كان زرا الرجوع و⋮ على دوائر رمادية بخلاف باقي التطبيق؛ صارا أيقونتين بلا خلفية. وكان دبوس الموقع أدنى من نصه؛ رُفع إلى منتصف النص. وفي معرض الشركة كانت الإعلانات تعرض تصنيفها بالإنجليزية («LAND - الجهراء»، «APARTMENT»)؛ صار الـ API يرسل الاسم العربي («أرض - الجهراء»، «شقة») من التسميات نفسها المستخدمة في باقي التطبيق.",
      },
      acceptanceCriteria: {
        en: [
          "Back and ⋮ on company and office profiles have no background.",
          "The location pin lines up with its text.",
          "المعرض ads show their category in Arabic.",
        ],
        ar: [
          "زرا الرجوع و⋮ في ملف الشركة والمكتب بلا خلفية.",
          "دبوس الموقع على مستوى نصه.",
          "إعلانات المعرض تعرض تصنيفها بالعربي.",
        ],
      },
      testScenarios: {
        en: [
          "Open a company with ads and an office profile.",
          "Automated: CompanyNavBar.spec, users-directory.service.spec.",
        ],
        ar: [
          "افتح ملف شركة لها إعلانات وملف مكتب.",
          "آلياً: CompanyNavBar.spec وusers-directory.service.spec.",
        ],
      },
      updatedIn: "fix/company-profile-polish",
    },
    {
      id: "mobile-gallery-align-after-add-project",
      title: {
        en: "المعرض: titles aligned right, space between cards; «عرض المشروع» opens معرض الأعمال",
        ar: "المعرض: العناوين إلى اليمين ومسافة بين البطاقات؛ و«عرض المشروع» يفتح معرض الأعمال",
      },
      priority: "P2",
      story: {
        en: "QA: on a company's profile › المعرض, a project's title sat on the left while its description was on the right, and the cards touched each other. The title (and category) now align right-to-left like the description, with 16px between cards. After adding a project, «عرض المشروع» on the success sheet opened the public company profile; it now opens the company's own معرض الأعمال (replacing the form, so back doesn't return to it), where the new project can be opened in «تفاصيل العمل».",
        ar: "QA: في ملف الشركة › المعرض كان عنوان المشروع على اليسار ووصفه على اليمين، والبطاقات ملتصقة. صار العنوان (والتصنيف) من اليمين مثل الوصف، مع 16px بين البطاقات. وبعد إضافة مشروع كان «عرض المشروع» في رسالة النجاح يفتح ملف الشركة العام؛ صار يفتح معرض الأعمال الخاص بالشركة (بدلاً من النموذج، فلا يعود الرجوع إليه)، ومنه يُفتح المشروع الجديد في «تفاصيل العمل».",
      },
      acceptanceCriteria: {
        en: [
          "المعرض: each project's title and description are on the right.",
          "There is a visible gap between project cards.",
          "Add a project › «عرض المشروع» opens معرض الأعمال; back does not reopen the form.",
        ],
        ar: [
          "المعرض: عنوان كل مشروع ووصفه على اليمين.",
          "توجد مسافة واضحة بين بطاقات المشاريع.",
          "إضافة مشروع › «عرض المشروع» يفتح معرض الأعمال؛ والرجوع لا يعيد فتح النموذج.",
        ],
      },
      testScenarios: {
        en: [
          "Open a company profile › المعرض with two projects.",
          "As a company: add a project and tap «عرض المشروع».",
          "Automated: CompanyGalleryTab.spec, useAddProject.spec.",
        ],
        ar: [
          "افتح ملف شركة › المعرض بمشروعين.",
          "كشركة: أضف مشروعاً واضغط «عرض المشروع».",
          "آلياً: CompanyGalleryTab.spec وuseAddProject.spec.",
        ],
      },
      updatedIn: "fix/gallery-align-after-add",
    },
    {
      id: "mobile-project-details",
      title: {
        en: "«تفاصيل العمل»: a portfolio project opens in full, for the company and for clients",
        ar: "«تفاصيل العمل»: يُفتح مشروع معرض الأعمال كاملاً للشركة وللعملاء",
      },
      priority: "P2",
      story: {
        en: "QA (Medium): in معرض الأعمال a project could only be edited; tapping it did nothing, so the company couldn't see how it looks. There was no details screen at all — clients on the company's profile › المعرض only got the photos. Now one «تفاصيل العمل» screen shows a project in full: every photo (swipe; a tap opens it full screen), the title, when it was added and the whole description. The company opens it by tapping the project's photo or text (with «تعديل» still on the card) and gets, below it, «تعديل», «إخفاء» / «إظهار للعملاء» and «حذف» (with the same confirmation); a hidden project says «مخفي — لا يظهر للعملاء». Clients open the same screen from the profile's المعرض (a project card now also shows a line of its description); the ads in that list still open their photos.",
        ar: "QA (متوسط): في معرض الأعمال كان المشروع قابلاً للتعديل فقط؛ والضغط عليه لا يفعل شيئاً، فلا ترى الشركة كيف يبدو. لم تكن هناك شاشة تفاصيل أصلاً — والعملاء في ملف الشركة › المعرض يرون الصور فقط. الآن تعرض شاشة «تفاصيل العمل» المشروع كاملاً: كل الصور (بالسحب؛ والضغط يفتحها بملء الشاشة)، والعنوان، ووقت الإضافة، والوصف كاملاً. تفتحها الشركة بالضغط على صورة المشروع أو نصه (ويبقى «تعديل» على البطاقة) وتجد تحتها «تعديل» و«إخفاء» / «إظهار للعملاء» و«حذف» (بالتأكيد نفسه)؛ والمشروع المخفي يقول «مخفي — لا يظهر للعملاء». ويفتح العملاء الشاشة نفسها من المعرض في ملف الشركة (وصارت بطاقة المشروع تعرض سطراً من وصفه)؛ والإعلانات في تلك القائمة ما زالت تفتح صورها.",
      },
      acceptanceCriteria: {
        en: [
          "Company: tapping a project (photo or text) opens «تفاصيل العمل»; «تعديل» on the card still edits.",
          "The details show every photo (full screen on tap), title, date and the full description.",
          "«تعديل», «إخفاء» / «إظهار للعملاء» and «حذف» work from the details; delete goes back to the list.",
          "Client: the company's profile › المعرض › a project opens the same details, without actions.",
        ],
        ar: [
          "الشركة: الضغط على مشروع (الصورة أو النص) يفتح «تفاصيل العمل»؛ و«تعديل» على البطاقة ما زال يعدّل.",
          "تعرض التفاصيل كل الصور (بملء الشاشة عند الضغط) والعنوان والتاريخ والوصف كاملاً.",
          "«تعديل» و«إخفاء» / «إظهار للعملاء» و«حذف» تعمل من التفاصيل؛ والحذف يعود إلى القائمة.",
          "العميل: ملف الشركة › المعرض › مشروع يفتح التفاصيل نفسها دون إجراءات.",
        ],
      },
      testScenarios: {
        en: [
          "As a company: add a project, open it from معرض الأعمال, hide it, edit it, delete it.",
          "As a client: open that company's المعرض and the project.",
          "Automated: ProjectDetailsScreen.spec, PortfolioScreen.spec, CompanyGalleryTab.spec, company-project-details.spec.",
        ],
        ar: [
          "كشركة: أضف مشروعاً وافتحه من معرض الأعمال وأخفه وعدّله واحذفه.",
          "كعميل: افتح معرض تلك الشركة والمشروع.",
          "آلياً: ProjectDetailsScreen.spec وPortfolioScreen.spec وCompanyGalleryTab.spec وcompany-project-details.spec.",
        ],
      },
      updatedIn: "feat/project-details",
    },
    {
      id: "mobile-company-signup-otp-last",
      title: {
        en: "Company/office sign-up ends with «تحقق من الرمز»",
        ar: "تسجيل الشركة/المكتب ينتهي بـ«تحقق من الرمز»",
      },
      priority: "P0",
      story: {
        en: "After the three steps, «إنشاء حساب» now opens the code screen (the owner: it comes last): a code goes to the email entered, and only the right code creates the account and shows «تم إنشاء حساب شركتك بنجاح». «إعادة الإرسال» sends the form again. Adding a company/office from «إضافة حساب» (already signed in) is unchanged.",
        ar: "بعد الخطوات الثلاث أصبح «إنشاء حساب» يفتح شاشة الرمز (كما طلب المالك: في النهاية): يُرسل رمز إلى البريد المُدخل، ولا يُنشأ الحساب ولا تظهر «تم إنشاء حساب شركتك بنجاح» إلا بالرمز الصحيح. و«إعادة الإرسال» يرسل النموذج مجدداً. أما إضافة شركة/مكتب من «إضافة حساب» (مسجّل الدخول) فكما هي.",
      },
      acceptanceCriteria: {
        en: [
          "The code screen shows after «إنشاء حساب», naming the email.",
          "A wrong code says so and stays; the right one shows the success sheet.",
          "No company exists until the code is entered.",
        ],
        ar: [
          "تظهر شاشة الرمز بعد «إنشاء حساب» وتذكر البريد.",
          "الرمز الخاطئ يظهر خطأ ويبقى؛ والصحيح يظهر نافذة النجاح.",
          "لا توجد شركة قبل إدخال الرمز.",
        ],
      },
      testScenarios: {
        en: [
          "إنشاء حساب › شركة: fill the three steps with a new email; «إنشاء حساب» → the code screen; enter the code from الرموز: «تم إنشاء حساب شركتك بنجاح»; sign in with that email.",
        ],
        ar: [
          "إنشاء حساب ← شركة: املأ الخطوات الثلاث ببريد جديد؛ «إنشاء حساب» ← شاشة الرمز؛ أدخل الرمز من «الرموز»: «تم إنشاء حساب شركتك بنجاح»؛ ثم سجّل الدخول بذلك البريد.",
        ],
      },
      updatedIn: "fix/company-signup-otp",
    },
    {
      id: "mobile-company-plans-figma-prices",
      title: {
        en: "Company subscriptions: 29 / 48 / 87 KD with the stories line",
        ar: "اشتراكات الشركة: 29 / 48 / 87 د.ك مع سطر القصص",
      },
      priority: "P1",
      story: {
        en: "Company «الباقات» (Figma 10180:16350) is ثلاث شهور 29 KD, 6 شهور 48 KD and السنوية 87 KD (was 35 / 60 / 100), each listing «نشر القصص وإضافتها إلى المميزة.» after اصدار الفواتير. Data only (a migration): the screen already draws the plans from the backend, «باقتك الحالية» included.",
        ar: "أصبحت «الباقات» للشركة (Figma 10180:16350): ثلاث شهور 29 د.ك، 6 شهور 48 د.ك، السنوية 87 د.ك (كانت 35 / 60 / 100)، وفي كل منها «نشر القصص وإضافتها إلى المميزة.» بعد اصدار الفواتير. بيانات فقط (ترحيل): الشاشة تعرض الباقات من الخادم أصلاً ومعها «باقتك الحالية».",
      },
      acceptanceCriteria: {
        en: [
          "The three plans show 29, 48 and 87 دينار كويتي.",
          "Each lists six features, the last «نشر القصص وإضافتها إلى المميزة.».",
          "Subscribing charges the new price.",
        ],
        ar: [
          "تظهر الباقات الثلاث بـ29 و48 و87 دينار كويتي.",
          "في كل منها ست مزايا آخرها «نشر القصص وإضافتها إلى المميزة.».",
          "الاشتراك يحسب السعر الجديد.",
        ],
      },
      testScenarios: {
        en: [
          "As a company: المزيد › الباقات: check the three prices and features; «اشترك الان» on ثلاث شهور: الدفع shows 29 د.ك.",
        ],
        ar: [
          "كشركة: المزيد ← الباقات: تحقق من الأسعار الثلاثة والمزايا؛ «اشترك الان» على ثلاث شهور: يظهر في الدفع 29 د.ك.",
        ],
      },
      updatedIn: "feat/plans-prices-and-promo",
    },
    {
      id: "mobile-company-home-view-all-opens-its-list",
      title: {
        en: "Home's «عرض الكل» opens الطلبات on that section's list",
        ar: "«عرض الكل» في الرئيسية يفتح الطلبات على قائمة القسم نفسه",
      },
      priority: "P2",
      story: {
        en: "On a company's home, «عرض الكل» next to «طلبات عامة» opened الطلبات on the private list (QA): the screen always started on خاصة بالشركة. Each section's «عرض الكل» now passes its list, and الطلبات switches to it on every visit (it stays mounted as a tab), then drops the param so a later switch by hand isn't undone.",
        ar: "في رئيسية الشركة كان «عرض الكل» بجانب «طلبات عامة» يفتح الطلبات على القائمة الخاصة لأن الشاشة تبدأ دائماً على «خاصة بالشركة». أصبح «عرض الكل» في كل قسم يمرر قائمته، وتنتقل الطلبات إليها في كل زيارة (فهي تبويب يبقى مفتوحاً)، ثم يُحذف المعامل حتى لا يُلغى تبديل المستخدم لاحقاً.",
      },
      acceptanceCriteria: {
        en: [
          "«طلبات عامة» › «عرض الكل»: الطلبات opens on عامة.",
          "«طلبات خاصة بالشركة» › «عرض الكل»: on خاصة بالشركة.",
          "Again from home after switching tabs by hand: still the section's own list.",
        ],
        ar: [
          "«طلبات عامة» ← «عرض الكل»: تفتح الطلبات على «عامة».",
          "«طلبات خاصة بالشركة» ← «عرض الكل»: على «خاصة بالشركة».",
          "من الرئيسية مجدداً بعد التبديل يدوياً: ما زالت قائمة القسم نفسه.",
        ],
      },
      testScenarios: {
        en: [
          "Company home: «طلبات عامة» › «عرض الكل» → عامة; switch to خاصة, back to home, «طلبات عامة» › «عرض الكل» again → عامة.",
        ],
        ar: [
          "رئيسية الشركة: «طلبات عامة» ← «عرض الكل» ← عامة؛ بدّل إلى خاصة وارجع للرئيسية ثم «طلبات عامة» ← «عرض الكل» مجدداً ← عامة.",
        ],
      },
      updatedIn: "fix/public-requests-view-all-tab",
    },
    {
      id: "mobile-company-forms-dismiss-keyboard",
      title: {
        en: "Company forms close the keyboard when their button is pressed",
        ar: "نماذج الشركة تغلق لوحة المفاتيح عند الضغط على زرها",
      },
      priority: "P2",
      story: {
        en: "Pressing «ارسال الفاتورة», «إضافة المشروع» or «إضافة الخدمة» with the keyboard up left it on screen, and what came next (the success sheet, an error, the subscription prompt) opened underneath it (QA). Each now closes the keyboard first, before anything is sent. (إضافة خدمة no longer has a success sheet: it returns to الخدمات.)",
        ar: "كان الضغط على «ارسال الفاتورة» أو «إضافة المشروع» أو «إضافة الخدمة» ولوحة المفاتيح ظاهرة يتركها على الشاشة، فيُفتح ما بعدها (نافذة النجاح أو الخطأ أو طلب الاشتراك) تحتها. أصبح كل منها يغلق لوحة المفاتيح أولاً قبل الإرسال. (إضافة خدمة لم يعد لها نافذة نجاح: تعود إلى الخدمات.)",
      },
      acceptanceCriteria: {
        en: [
          "With the keyboard up, pressing the form's button closes it at once.",
          "The success sheet after an invoice or a project opens fully in view.",
          "An error after a failed save is in view, not under the keyboard.",
        ],
        ar: [
          "ولوحة المفاتيح ظاهرة، الضغط على زر النموذج يغلقها فوراً.",
          "نافذة النجاح بعد الفاتورة أو المشروع تظهر كاملة.",
          "الخطأ بعد فشل الحفظ ظاهر وليس تحت لوحة المفاتيح.",
        ],
      },
      testScenarios: {
        en: [
          "معرض الأعمال › إضافة مشروع: type the description and, keyboard still up, press «إضافة المشروع»: the keyboard closes and the success sheet is fully visible.",
        ],
        ar: [
          "معرض الأعمال ← إضافة مشروع: اكتب الوصف واضغط «إضافة المشروع» ولوحة المفاتيح ظاهرة: تُغلق اللوحة وتظهر نافذة النجاح كاملة.",
        ],
      },
      updatedIn: "fix/forms-dismiss-keyboard-on-submit",
    },
    {
      id: "mobile-company-phone-field-width",
      title: {
        en: "The company's edit profile shows the whole phone number",
        ar: "تعديل ملف الشركة يعرض رقم الهاتف كاملاً",
      },
      priority: "P2",
      story: {
        en: "On a company's تعديل الملف الشخصي, the رقم الهاتف box shrank to a sliver beside «+965» and the number couldn't be seen (QA). The screen gives the shared phone field its own input look, which replaced the field's classes and dropped flex-1. The number box now always fills the row beside «+965», whatever look a screen gives it.",
        ar: "في «تعديل الملف الشخصي» للشركة كان مربع «رقم الهاتف» ينكمش إلى شريط ضيق بجانب «+965» فلا يظهر الرقم. كانت الشاشة تعطي حقل الهاتف المشترك شكلها الخاص فيستبدل أصنافه ويسقط flex-1. أصبح مربع الرقم يملأ الصف بجانب «+965» دائماً مهما كان شكل الشاشة.",
      },
      acceptanceCriteria: {
        en: [
          "Company › المزيد › تعديل الملف الشخصي: رقم الهاتف shows the full number in a box filling the row beside «+965».",
          "The number can be edited; the individual's تعديل الحساب looks as before.",
        ],
        ar: [
          "شركة ← المزيد ← تعديل الملف الشخصي: يظهر رقم الهاتف كاملاً في مربع يملأ الصف بجانب «+965».",
          "يمكن تعديل الرقم، و«تعديل الحساب» للفرد كما كان.",
        ],
      },
      testScenarios: {
        en: [
          "As a company with a phone: open تعديل الملف الشخصي; the number is fully visible; change a digit and save.",
        ],
        ar: [
          "كشركة لها رقم هاتف: افتح «تعديل الملف الشخصي»؛ الرقم ظاهر كاملاً؛ غيّر رقماً واحفظ.",
        ],
      },
      updatedIn: "fix/company-phone-field-width",
    },
    {
      id: "mobile-add-sub-service-again",
      title: {
        en: "«اضافة خدمة فرعية» opens again after adding one",
        ar: "«اضافة خدمة فرعية» يفتح مرة أخرى بعد إضافة خدمة",
      },
      priority: "P1",
      story: {
        en: "After a sub-service was added, the button did nothing until the screen was left (QA). The add closed both the add sheet and the type picker, and the picker isn't open when adding from the sheet: dismiss() on a sheet that isn't shown leaves it marked as closing, so it ignores its next present(). Only an open sheet is closed now (dismissSheet), and the sheet and the picker open through presentSheet(), which clears a sheet left in that state.",
        ar: "بعد إضافة خدمة فرعية لم يكن الزر يستجيب حتى مغادرة الشاشة. كانت الإضافة تغلق نافذة الإضافة ونافذة الأنواع معاً، ونافذة الأنواع ليست مفتوحة عند الإضافة من النافذة نفسها، وإغلاق نافذة غير ظاهرة يتركها في حالة إغلاق فتتجاهل فتحها التالي. أصبحت تُغلق النافذة المفتوحة فقط، وتُفتح النافذتان عبر presentSheet() التي تعالج هذه الحالة.",
      },
      acceptanceCriteria: {
        en: [
          "After adding a sub-service, «اضافة خدمة فرعية» opens its sheet again at once, as many times as needed.",
          "Adding from the type picker (its «اضافة») works the same.",
        ],
        ar: [
          "بعد إضافة خدمة فرعية يفتح «اضافة خدمة فرعية» نافذته فوراً مرة بعد مرة.",
          "الإضافة من نافذة الأنواع («اضافة») تعمل بالطريقة نفسها.",
        ],
      },
      testScenarios: {
        en: [
          "As a company with a specialty: الخدمات › اضافة خدمة فرعية › pick a type › add; tap اضافة خدمة فرعية again: the sheet opens; add a second one.",
        ],
        ar: [
          "كشركة لها تخصص: الخدمات ← اضافة خدمة فرعية ← اختر نوعاً ← أضف؛ اضغط اضافة خدمة فرعية مرة أخرى: تفتح النافذة؛ أضف ثانية.",
        ],
      },
      updatedIn: "fix/add-sub-service-dead-tap",
    },
    {
      id: "mobile-undo-toast-safe-area",
      title: {
        en: "The «تراجع» success toast shows below the status bar",
        ar: "رسالة النجاح مع «تراجع» تظهر أسفل شريط الحالة",
      },
      priority: "P2",
      story: {
        en: "The success toast with «تراجع» (hiding a service or a project) is absolutely placed at the top; the screen's safe-area padding doesn't move such a view, so on iPhones with a notch or Dynamic Island it sat under the clock and battery (QA). It is now offset by the safe-area top inset, on «الخدمات» and «معرض الأعمال».",
        ar: "رسالة النجاح مع «تراجع» (إخفاء خدمة أو مشروع) موضوعة أعلى الشاشة بموضع مطلق لا تحركه الهوامش الآمنة، فكانت على أجهزة النوتش والجزيرة الديناميكية تحت الساعة والبطارية. أصبحت تنزل بمقدار الهامش الآمن في «الخدمات» و«معرض الأعمال».",
      },
      acceptanceCriteria: {
        en: [
          "On a notch or Dynamic Island iPhone, the toast is fully visible below the status bar.",
        ],
        ar: [
          "على أجهزة النوتش أو الجزيرة الديناميكية تظهر الرسالة كاملة أسفل شريط الحالة.",
        ],
      },
      testScenarios: {
        en: [
          "As a company: الخدمات › hide a service: «تم إخفاء الخدمة بنجاح» shows below the clock. Same for hiding a project in معرض الأعمال.",
        ],
        ar: [
          "كشركة: الخدمات ← أخفِ خدمة: تظهر «تم إخفاء الخدمة بنجاح» أسفل الساعة. وكذلك إخفاء مشروع في معرض الأعمال.",
        ],
      },
      updatedIn: "fix/undo-toast-safe-area",
    },
    {
      id: "mobile-company-request-back-to-list",
      title: {
        en: "Back from a public request returns to «الطلبات», not to a private request opened earlier",
        ar: "الرجوع من طلب عام يعيد إلى «الطلبات» لا إلى طلب خاص فُتح قبله",
      },
      priority: "P1",
      story: {
        en: "A company's request details live in their own stack inside the tabs. It kept every request opened before: a private request opened from the home stayed underneath, so «رجوع» from a public request opened from «الطلبات» showed that private request (QA, iOS). The stack now starts from the request just opened on each visit and is forgotten when left (as the «المزيد» stacks already do); moving inside a request (انهاء الطلب › back) is unchanged.",
        ar: "تفاصيل طلبات الشركة في مكدس خاص داخل التبويبات كان يحتفظ بكل طلب فُتح قبل: طلب خاص فُتح من الرئيسية يبقى تحته، فكان «رجوع» من طلب عام فُتح من «الطلبات» يعرض ذلك الطلب الخاص. أصبح المكدس يبدأ من الطلب المفتوح في كل زيارة ويُنسى عند المغادرة (كما في مكدسات «المزيد»)؛ والتنقل داخل الطلب (انهاء الطلب ← رجوع) كما هو.",
      },
      acceptanceCriteria: {
        en: [
          "Back from a request opened from «الطلبات» returns to that list, on the same tab (عامة / خاصة).",
          "Back never shows another request opened earlier from the home.",
          "From «انهاء الطلب», back returns to that request.",
        ],
        ar: [
          "الرجوع من طلب فُتح من «الطلبات» يعيد إلى القائمة نفسها وعلى التبويب نفسه (عامة / خاصة).",
          "لا يعرض الرجوع أبداً طلباً آخر فُتح قبل من الرئيسية.",
          "من «انهاء الطلب» يعيد الرجوع إلى ذلك الطلب.",
        ],
      },
      testScenarios: {
        en: [
          "As a company: open a private request's «التفاصيل» from the home, back; then الطلبات › عامة › a request's «التفاصيل» › رجوع: the public list shows.",
        ],
        ar: [
          "كشركة: افتح «التفاصيل» لطلب خاص من الرئيسية ثم ارجع؛ ثم الطلبات ← عامة ← «التفاصيل» لطلب ← رجوع: تظهر قائمة الطلبات العامة.",
        ],
      },
      updatedIn: "fix/company-request-back-stale",
    },
    {
      id: "mobile-company-verification-request",
      title: {
        en: "«طلب التوثيق»: a company sends its licence for the «موثق» badge",
        ar: "«طلب التوثيق»: الشركة ترسل رخصتها لشارة «موثق»",
      },
      priority: "P1",
      story: {
        en: "On المزيد the company card has a second button beside تعديل that follows its verification (Figma 11312:200011 – 10541:181179). «طلب توثيق» opens the «تقديم طلب توثيق» page (no longer a sheet): the blue badge and «أكمل بيانات شركتك…», then النشاط (a company's registered specialty, locked; an office ticks its activities in a dropdown), رقم الرخصة (required, 5–10 digits), تاريخ انتهاء and صورة الرخصة (required, up to 10 MB; once picked, the file and «استبدال صورة الرخصة»), and «ارسال الطلب» in a floating bar. Sent, the page closes and «تم إرسال طلبك بنجاح» shows over المزيد. The button then reads «طلبك قيد المراجعة» (blue) and opens «تفاصيل طلب التوثيق»: the blue clock, «تم استلام بياناتك بنجاح…», and «بيانات الرخصة» with the send time. If the admin sends fields back it reads «استكمال البيانات» (yellow) and opens «استكمال بيانات طلب التوثيق»: the amber warning, each field sent back in its card with the admin's reason (the image with a drop zone, the number with «ادخل رقم الرخصة»), «بيانات أخرى مقبولة», and «اعادة ارسال الطلب». Once approved it reads «حساب موثق» greyed out (nothing to press), the badge shows next to the name, and «حسابك موثق بنجاح» shows once. Company edit profile no longer edits the licence; it keeps «التخصص».",
        ar: "في المزيد لبطاقة الشركة زر ثانٍ بجانب تعديل يتبع حالة التوثيق. «طلب توثيق» يفتح صفحة «تقديم طلب توثيق» (لم تعد نافذة): الشارة الزرقاء و«أكمل بيانات شركتك…»، ثم النشاط (تخصص الشركة المسجل مقفلاً؛ والمكتب يختار أنشطته من قائمة منسدلة) ورقم الرخصة (مطلوب، 5–10 أرقام) وتاريخ الانتهاء وصورة الرخصة (مطلوبة، حتى 10 ميجا؛ وبعد اختيارها يظهر الملف و«استبدال صورة الرخصة»)، و«ارسال الطلب» في شريط عائم. بعد الإرسال تُغلق الصفحة ويظهر «تم إرسال طلبك بنجاح» فوق المزيد. ثم يصبح الزر «طلبك قيد المراجعة» (أزرق) ويفتح «تفاصيل طلب التوثيق»: الساعة الزرقاء و«تم استلام بياناتك بنجاح…» و«بيانات الرخصة» مع وقت الإرسال. وإن أعاد المشرف حقولاً يصبح «استكمال البيانات» (أصفر) ويفتح «استكمال بيانات طلب التوثيق»: علامة التنبيه، وكل حقل معاد في بطاقته مع سبب المشرف (الصورة مع منطقة الرفع، والرقم مع «ادخل رقم الرخصة»)، و«بيانات أخرى مقبولة»، و«اعادة ارسال الطلب». وعند الاعتماد يصبح «حساب موثق» رمادياً لا يُضغط، وتظهر الشارة بجانب الاسم و«حسابك موثق بنجاح» مرة واحدة. ولم يعد تعديل الملف يعدّل الرخصة؛ يبقى فيه «التخصص».",
      },
      acceptanceCriteria: {
        en: [
          "The button shows the right state: طلب توثيق / طلبك قيد المراجعة / استكمال البيانات / حساب موثق (grey, disabled) / تحديث البيانات.",
          "«تقديم طلب توثيق» is a full page as Figma 10541:181051 and can't be sent without the licence number and image.",
          "After sending, the page closes and «تم إرسال طلبك بنجاح» shows over المزيد.",
          "«استكمال البيانات» asks only the fields sent back and sends only those; a sent-back image shows the drop zone, then the file and «استبدال صورة الرخصة».",
          "«حسابك موثق بنجاح» shows once after approval.",
          "The line under each page's mark («أكمل بيانات مكتبك…», the renewal's, the amber one on «استكمال») and the details sheet's blue notice read right to left with joined letters, their lines not overlapping (QA: on iPhone letter spacing broke the Arabic apart).",
          "Company edit profile has «التخصص» and no licence fields.",
        ],
        ar: [
          "الزر يعرض الحالة الصحيحة: طلب توثيق / طلبك قيد المراجعة / استكمال البيانات / حساب موثق (رمادي معطّل) / تحديث البيانات.",
          "«تقديم طلب توثيق» صفحة كاملة كما في Figma 10541:181051 ولا تُرسل دون رقم الرخصة وصورتها.",
          "بعد الإرسال تُغلق الصفحة ويظهر «تم إرسال طلبك بنجاح» فوق المزيد.",
          "«استكمال البيانات» يطلب الحقول المعادة فقط ويرسلها فقط؛ والصورة المعادة تعرض منطقة الرفع ثم الملف و«استبدال صورة الرخصة».",
          "«حسابك موثق بنجاح» يظهر مرة واحدة بعد الاعتماد.",
          "السطر تحت علامة كل صفحة («أكمل بيانات مكتبك…» وسطر التجديد والسطر البرتقالي في «استكمال») وتنبيه نافذة التفاصيل الأزرق تُقرأ من اليمين بحروف متصلة دون تداخل الأسطر (QA: تباعد الحروف فكّك العربية على آيفون).",
          "تعديل ملف الشركة فيه «التخصص» دون حقول الرخصة.",
        ],
      },
      testScenarios: {
        en: [
          "New company: المزيد → «طلب توثيق» → fill and send → back on المزيد, «تم إرسال طلبك بنجاح»; the button reads «طلبك قيد المراجعة» and opens the details. Compare each screen with its frame.",
          "In the admin, request edits on صورة الرخصة and رقم الرخصة: the app shows «استكمال البيانات»; pick a new image (the file and «استبدال صورة الرخصة» appear), type the number, resend.",
          "Approve in the admin: «حساب موثق» greyed and not pressable, the badge by the name, and «حسابك موثق بنجاح» once.",
          "Automated: CompanyVerificationAction.spec, SubmitVerificationScreen.spec, CompleteVerificationScreen.spec, verificationState.spec.",
        ],
        ar: [
          "شركة جديدة: المزيد ← «طلب توثيق» ← املأ وأرسل ← في المزيد يظهر «تم إرسال طلبك بنجاح»؛ ويصبح الزر «طلبك قيد المراجعة» ويفتح التفاصيل. قارن كل شاشة بتصميمها.",
          "في لوحة الإدارة اطلب تعديل صورة الرخصة ورقمها: يظهر في التطبيق «استكمال البيانات»؛ اختر صورة جديدة (يظهر الملف و«استبدال صورة الرخصة») واكتب الرقم وأعد الإرسال.",
          "اعتمد في لوحة الإدارة: «حساب موثق» رمادي لا يُضغط والشارة بجانب الاسم و«حسابك موثق بنجاح» مرة واحدة.",
          "آلياً: CompanyVerificationAction.spec وSubmitVerificationScreen.spec وCompleteVerificationScreen.spec وverificationState.spec.",
        ],
      },
      figmaFrameUrls: [
        {
          url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=10541-181051&m=dev",
          label: { en: "Submit page", ar: "صفحة الإرسال" },
        },
        {
          url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=10541-181199&m=dev",
          label: { en: "Request details", ar: "تفاصيل الطلب" },
        },
        {
          url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=10541-180969&m=dev",
          label: { en: "Complete the request", ar: "استكمال الطلب" },
        },
        {
          url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=10541-181179&m=dev",
          label: { en: "Verified", ar: "تم التوثيق" },
        },
      ],
      updatedIn: "fix/verification-intro-text",
    },
    {
      id: "mobile-verification-renewal",
      title: {
        en: "«تحديث البيانات»: a verified company or office renews its licence before it expires",
        ar: "«تحديث البيانات»: الشركة أو المكتب الموثق يجدد رخصته قبل انتهائها",
      },
      priority: "P1",
      story: {
        en: "New (owner, Figma 10541:181264, 10541:181414, 10541:181415). From 30 days before a verified account's licence expires, its card's second button reads «تحديث البيانات» (yellow, the book-and-pen icon) instead of the grey «حساب موثق». It opens «تقديم طلب توثيق» in renewal mode: «اقترب موعد انتهاء رخصة شركتك…» (مكتبك for an office), النشاط and رقم الرخصة greyed with a padlock (they stay as verified), تاريخ انتهاء required, and صورة الرخصة optional (the verified image is kept unless a new one is picked). Sent, the button reads «طلبك قيد المراجعة» and the «موثق» badge stays while it is reviewed; if the admin sends fields back it reads «استكمال البيانات» as for a first request. Approved, the new expiry is the licence's and the button is «حساب موثق» again. What happens when a licence actually expires without renewal is not decided yet: the badge stays. Behind the `license-renewal` feature flag, OFF on every server until an admin turns it on («مفاتيح الميزات»; testers first): while off, the button stays «حساب موثق» and no reminder is sent.",
        ar: "جديد (المالك). قبل انتهاء رخصة الحساب الموثق بـ30 يوماً يصبح الزر الثاني في بطاقته «تحديث البيانات» (أصفر، أيقونة الكتاب والقلم) بدل «حساب موثق» الرمادي. ويفتح «تقديم طلب توثيق» في وضع التجديد: «اقترب موعد انتهاء رخصة شركتك…» (مكتبك للمكتب)، والنشاط ورقم الرخصة رماديان بقفل (يبقيان كما وُثّقا)، وتاريخ الانتهاء مطلوب، وصورة الرخصة اختيارية (تبقى الصورة الموثقة ما لم تُختر جديدة). بعد الإرسال يصبح الزر «طلبك قيد المراجعة» وتبقى شارة «موثق» أثناء المراجعة؛ وإن أعاد المشرف حقولاً يصبح «استكمال البيانات» كالطلب الأول. وعند الاعتماد يصبح تاريخ الانتهاء الجديد هو تاريخ الرخصة ويعود الزر «حساب موثق». ولم يُحدد بعد ما يحدث عند انتهاء الرخصة دون تجديد: تبقى الشارة. والميزة خلف مفتاح `license-renewal`، مطفأ على كل خادم حتى يشغّله المشرف («مفاتيح الميزات»؛ للمختبرين أولاً): ما دام مطفأً يبقى الزر «حساب موثق» ولا يُرسل تذكير.",
      },
      acceptanceCriteria: {
        en: [
          "A verified account whose licence expires within 30 days sees «تحديث البيانات»; more than 30 days away, «حساب موثق».",
          "The renewal form shows النشاط and رقم الرخصة locked, and needs only the new expiry.",
          "Sent without a new image, the verified image is kept.",
          "While it is reviewed the button reads «طلبك قيد المراجعة» and the badge stays.",
          "Approved: the new expiry shows in the admin and the button is «حساب موثق».",
        ],
        ar: [
          "الحساب الموثق الذي تنتهي رخصته خلال 30 يوماً يرى «تحديث البيانات»؛ وأبعد من ذلك «حساب موثق».",
          "نموذج التجديد يعرض النشاط ورقم الرخصة مقفلين ويطلب تاريخ الانتهاء الجديد فقط.",
          "عند الإرسال دون صورة جديدة تبقى الصورة الموثقة.",
          "أثناء المراجعة يصبح الزر «طلبك قيد المراجعة» وتبقى الشارة.",
          "عند الاعتماد يظهر تاريخ الانتهاء الجديد في لوحة الإدارة ويصبح الزر «حساب موثق».",
        ],
      },
      testScenarios: {
        en: [
          "On the dev server, set `license-renewal` to TESTERS with your account, verify a company whose licence expires in under 30 days: «تحديث البيانات» shows; send a renewal with a new date; approve it in the admin (tagged «تجديد»).",
          "The same for an office: the texts say «مكتبك».",
          "Automated: SubmitVerificationScreen.spec (the renewal form), CompanyVerificationAction.spec, verificationState.spec; API company-verification.service.spec and verification-review.service.spec.",
        ],
        ar: [
          "على خادم التطوير اجعل `license-renewal` للمختبرين بحسابك، ثم وثّق شركة تنتهي رخصتها خلال أقل من 30 يوماً: يظهر «تحديث البيانات»؛ أرسل تجديداً بتاريخ جديد واعتمده من الإدارة (بوسم «تجديد»).",
          "الأمر نفسه لمكتب: النصوص تقول «مكتبك».",
          "آلياً: SubmitVerificationScreen.spec وCompanyVerificationAction.spec وverificationState.spec؛ وفي الواجهة company-verification.service.spec وverification-review.service.spec.",
        ],
      },
      figmaFrameUrls: [
        {
          url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=10541-181264&m=dev",
          label: { en: "«تحديث البيانات» button", ar: "زر «تحديث البيانات»" },
        },
        {
          url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=10541-181415&m=dev",
          label: { en: "Renewal form", ar: "نموذج التجديد" },
        },
      ],
      updatedIn: "feat/verification-figma",
    },
    {
      id: "mobile-verification-notification-taps",
      title: {
        en: "Verification notifications open their screen, as the company or office they're for",
        ar: "إشعارات التوثيق تفتح شاشتها، باسم الشركة أو المكتب المعني",
      },
      priority: "P1",
      story: {
        en: "Tapping a «طلب التوثيق» notification did nothing. Now, in الإشعارات and from the phone's notification tray, «حسابك موثق بنجاح» opens المزيد, «طلب مراجعة بيانات توثيق شركتك» (Figma 10541:181178) opens «استكمال بيانات طلب التوثيق», and «جدّد رخصة شركتك للحفاظ على التوثيق» (10541:181414) opens the renewal form — each as the company or office it is for, switching to it first if another profile is in use. The admin's notices now also arrive as a push.",
        ar: "كان الضغط على إشعار «طلب التوثيق» لا يفعل شيئاً. الآن، في الإشعارات ومن إشعارات الهاتف، «حسابك موثق بنجاح» يفتح المزيد، و«طلب مراجعة بيانات توثيق شركتك» يفتح «استكمال بيانات طلب التوثيق»، و«جدّد رخصة شركتك للحفاظ على التوثيق» يفتح نموذج التجديد — كلٌّ باسم الشركة أو المكتب المعني، مع التبديل إليه أولاً إن كان ملف آخر مستخدماً. وصارت إشعارات المشرف تصل كإشعار فوري أيضاً.",
      },
      acceptanceCriteria: {
        en: [
          "Each of the three notices opens its screen from الإشعارات and from a push.",
          "Opened while on the individual profile, the app switches to the company/office first.",
          "Older notices without a route still open the right screen for the company or office.",
        ],
        ar: [
          "كل من الإشعارات الثلاثة يفتح شاشته من الإشعارات ومن الإشعار الفوري.",
          "عند فتحه من ملف الفرد يبدّل التطبيق إلى الشركة/المكتب أولاً.",
          "الإشعارات الأقدم دون مسار تفتح الشاشة الصحيحة للشركة أو المكتب.",
        ],
      },
      testScenarios: {
        en: [
          "Send a request back from the admin (in-app and email are ticked by default): tap the push and the notification; then approve and tap again.",
          "Automated: notificationRoute.spec (verification notices); API admin-identity.service.spec (route and push).",
        ],
        ar: [
          "أعد طلباً من لوحة الإدارة (الإشعار والبريد محددان افتراضياً): اضغط الإشعار الفوري والإشعار؛ ثم اعتمد واضغط مجدداً.",
          "آلياً: notificationRoute.spec؛ وفي الواجهة admin-identity.service.spec.",
        ],
      },
      figmaFrameUrls: [
        {
          url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=10541-181178&m=dev",
          label: { en: "Sent back", ar: "طلب مراجعة" },
        },
        {
          url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=10541-181414&m=dev",
          label: { en: "Renew the licence", ar: "تجديد الرخصة" },
        },
      ],
      updatedIn: "feat/verification-figma",
    },
    {
      id: "mobile-selection-sheet-scrolls-to-end",
      title: {
        en: "«اختر التخصص» (and every «اختر …» list sheet) scrolls to its last option",
        ar: "«اختر التخصص» (وكل قائمة «اختر …») تُمرَّر حتى آخر خيار",
      },
      priority: "P1",
      story: {
        en: "QA: on the last step of creating a company, the «التخصص» list couldn't be scrolled to its last options. The shared list sheet (SelectionBottomSheet) sized itself to its whole list, which laid the list out past the screen's edge, so there was nothing left to scroll. It now keeps its 50% / 75% heights and uses the sheet's own scroll list, which ends clear of the home bar. The same sheet serves «اختر النشاط», «اختر نطاقات الخدمة», the verification request's specialty and the office market's lists.",
        ar: "QA: في الخطوة الأخيرة من إنشاء شركة لم يكن ممكناً تمرير قائمة «التخصص» حتى آخر خياراتها. كانت ورقة القوائم المشتركة (SelectionBottomSheet) تأخذ طول القائمة كلها فتمتد القائمة خارج حافة الشاشة، فلا يبقى ما يُمرَّر. صارت تحافظ على ارتفاعي 50% و75% وتستخدم قائمة التمرير الخاصة بالورقة، وتنتهي فوق شريط الشاشة السفلي. والورقة نفسها تخدم «اختر النشاط» و«اختر نطاقات الخدمة» وتخصص طلب التوثيق وقوائم سوق المكتب.",
      },
      acceptanceCriteria: {
        en: [
          "Creating a company, last step: «التخصص» opens the list; scrolling reaches the last specialty, above the home bar, and choosing it fills the field.",
          "Dragging the sheet up to 75% still works, and the list scrolls there too.",
          "The other «اختر …» list sheets scroll to their end as well.",
        ],
        ar: [
          "عند إنشاء شركة، الخطوة الأخيرة: «التخصص» تفتح القائمة؛ والتمرير يصل إلى آخر تخصص فوق شريط الشاشة السفلي، واختياره يملأ الحقل.",
          "سحب الورقة إلى 75% ما زال يعمل، والقائمة تُمرَّر هناك أيضاً.",
          "قوائم «اختر …» الأخرى تُمرَّر حتى نهايتها كذلك.",
        ],
      },
      testScenarios: {
        en: [
          "On an iPhone with a home bar and on Android: create a company, open «التخصص», scroll to the end, choose the last option.",
          "Open «طلب التوثيق» and choose the last specialty there.",
          "Automated: SelectionBottomSheet.spec (fixed heights, scroll list padding, the last option selectable).",
        ],
        ar: [
          "على آيفون بشريط سفلي وعلى أندرويد: أنشئ شركة وافتح «التخصص» ومرّر إلى النهاية واختر آخر خيار.",
          "افتح «طلب التوثيق» واختر آخر تخصص هناك.",
          "آلياً: SelectionBottomSheet.spec (ارتفاعات ثابتة، وهامش قائمة التمرير، وإمكانية اختيار آخر خيار).",
        ],
      },
      updatedIn: "fix/selection-sheet-scroll-to-end",
    },
    {
      id: "mobile-company-requests-tab-badge",
      title: {
        en: "The company's الطلبات tab shows how many requests are waiting",
        ar: "تبويب الطلبات للشركة يعرض عدد الطلبات المنتظرة",
      },
      priority: "P2",
      story: {
        en: "Owner: the الطلبات icon in a company's tab bar gets a red count at its top right, like المحادثات: the requests waiting for the company — its private requests it hasn't answered plus the public ones it hasn't sent an offer on («قيد الانتظار» in خاصة بالشركة and عامة). It reads the same lists as those «قيد الانتظار» chips, so replying to a request lowers it at once; past 99 it reads «99+», and at 0 there's no badge. Individuals and offices are unchanged.",
        ar: "المالك: يظهر على أيقونة الطلبات في شريط الشركة عدد أحمر أعلى يمينها، مثل المحادثات: الطلبات المنتظرة للشركة — طلباتها الخاصة التي لم ترد عليها والعامة التي لم ترسل عليها عرضاً («قيد الانتظار» في خاصة بالشركة وعامة). ويقرأ القوائم نفسها لشرائح «قيد الانتظار»، فينقص فور الرد على طلب؛ وبعد 99 يظهر «99+»، وعند الصفر لا يظهر شيء. ولا يتغير شيء للأفراد والمكاتب.",
      },
      acceptanceCriteria: {
        en: [
          "A company with waiting requests sees their number on the الطلبات icon.",
          "It equals «قيد الانتظار» in خاصة بالشركة plus «قيد الانتظار» in عامة.",
          "Replying to a request lowers the number; none waiting: no badge.",
          "More than 99: «99+».",
        ],
        ar: [
          "الشركة التي لديها طلبات منتظرة ترى عددها على أيقونة الطلبات.",
          "يساوي «قيد الانتظار» في خاصة بالشركة زائد «قيد الانتظار» في عامة.",
          "الرد على طلب ينقص العدد؛ ولا طلبات منتظرة: لا شارة.",
          "أكثر من 99: «99+».",
        ],
      },
      testScenarios: {
        en: [
          "As a company: compare the badge with the two «قيد الانتظار» lists; reply to one and watch it drop.",
          "Automated: CustomTabBar.spec (a company's الطلبات badge) and useWaitingRequestsCount.spec.",
        ],
        ar: [
          "كشركة: قارن الشارة بقائمتي «قيد الانتظار»؛ رد على طلب ولاحظ نقصانها.",
          "آلياً: CustomTabBar.spec (شارة الطلبات للشركة) وuseWaitingRequestsCount.spec.",
        ],
      },
      updatedIn: "feat/company-requests-tab-badge",
    },
    {
      id: "mobile-verification-expiry-picker-closes",
      title: {
        en: "«طلب التوثيق»: the expiry date picker closes («تم») and keeps the picked date",
        ar: "«طلب التوثيق»: منتقي تاريخ الانتهاء يُغلق («تم») ويحتفظ بالتاريخ المختار",
      },
      priority: "P2",
      story: {
        en: "QA: on iPhone, after choosing «تاريخ انتهاء» in «تقديم طلب توثيق» (and when fixing a request), the date wheel stayed open with no way to close it, and it jumped back to today while being scrolled (the field showed one month, the wheel another). The wheel now keeps the picked date, and a «تم» button under it closes it (pressing «تم» without scrolling picks the date shown). Tapping the field still toggles it. On Android the system dialog closes itself; cancelling it changes nothing.",
        ar: "QA: على آيفون، بعد اختيار «تاريخ انتهاء» في «تقديم طلب توثيق» (وعند تعديل الطلب) كانت عجلة التاريخ تبقى مفتوحة دون طريقة لإغلاقها، وتعود إلى تاريخ اليوم أثناء التمرير (فيظهر الحقل شهراً والعجلة شهراً آخر). صارت العجلة تحتفظ بالتاريخ المختار، وزر «تم» تحتها يغلقها (و«تم» دون تمرير يختار التاريخ الظاهر). والضغط على الحقل ما زال يفتحها ويغلقها. وعلى أندرويد تُغلق نافذة النظام وحدها؛ والإلغاء لا يغير شيئاً.",
      },
      acceptanceCriteria: {
        en: [
          "iPhone: pick a date, press «تم»: the wheel closes and the field shows that date.",
          "Scrolling the wheel doesn't jump back to today; the field and the wheel agree.",
          "Android: picking closes the dialog; cancel leaves the field as it was.",
          "The same in «تقديم طلب توثيق» and when fixing a returned request.",
        ],
        ar: [
          "آيفون: اختر تاريخاً واضغط «تم»: تُغلق العجلة ويعرض الحقل التاريخ.",
          "تمرير العجلة لا يعيدها إلى اليوم؛ والحقل والعجلة متطابقان.",
          "أندرويد: الاختيار يغلق النافذة؛ والإلغاء يترك الحقل كما هو.",
          "الشيء نفسه في «تقديم طلب توثيق» وعند تعديل طلب أُعيد.",
        ],
      },
      testScenarios: {
        en: [
          "On an iPhone: المزيد › طلب التوثيق › تاريخ انتهاء: scroll to next December, «تم».",
          "Automated: ExpiryDatePicker.spec (iOS «تم», the wheel keeps the date; Android closes on its own).",
        ],
        ar: [
          "على آيفون: المزيد › طلب التوثيق › تاريخ انتهاء: مرّر إلى ديسمبر القادم ثم «تم».",
          "آلياً: ExpiryDatePicker.spec (iOS «تم» والعجلة تحتفظ بالتاريخ؛ وأندرويد يُغلق وحده).",
        ],
      },
      updatedIn: "fix/verification-expiry-picker-closes",
    },
    {
      id: "mobile-profile-long-address",
      title: {
        en: "Company and office profile: a long address wraps inside the card",
        ar: "ملف الشركة والمكتب: العنوان الطويل يلتف داخل البطاقة",
      },
      priority: "P2",
      story: {
        en: "On a company's or office's profile card, an address longer than one line ran past the card's edge and its second line sat on the left. It now wraps inside the card, every line starting on the right beside the pin, which stays on the first line. Tapping it still opens the map.",
        ar: "في بطاقة ملف الشركة أو المكتب كان العنوان الأطول من سطر يتجاوز حافة البطاقة ويظهر سطره الثاني على اليسار. أصبح يلتف داخل البطاقة، وتبدأ كل أسطره من اليمين بجانب علامة الموقع التي تبقى على السطر الأول. ويبقى الضغط عليه يفتح الخريطة.",
      },
      acceptanceCriteria: {
        en: [
          "A two-line address stays inside the card, both lines starting on the right.",
          "A short address looks as before, the pin level with it.",
        ],
        ar: [
          "العنوان ذو السطرين يبقى داخل البطاقة ويبدأ سطراه من اليمين.",
          "العنوان القصير كما كان، وعلامة الموقع بمحاذاته.",
        ],
      },
      testScenarios: {
        en: [
          "On iPhone and Android, open a company with a long address, then an office, then one with a short address.",
          "Automated: CompanyHeaderCard.spec.tsx, OfficeHeaderCard.spec.tsx.",
        ],
        ar: [
          "على آيفون وأندرويد افتح شركة عنوانها طويل، ثم مكتباً، ثم ملفاً عنوانه قصير.",
          "آلياً: CompanyHeaderCard.spec.tsx وOfficeHeaderCard.spec.tsx.",
        ],
      },
      updatedIn: "hotfix/profile-address-wrap",
    },
    {
      id: "mobile-company-profile-polish",
      title: {
        en: "Company profile & sign-up: specialty under the name, the «موثق» seal, address opens the map, «كل المحافظات», logo from the photo library",
        ar: "ملف الشركة والتسجيل: التخصص تحت الاسم، وختم «موثق»، والعنوان يفتح الخريطة، و«كل المحافظات»، والشعار من المعرض مباشرة",
      },
      priority: "P2",
      story: {
        en: "Owner notes. (1) On a company's public profile, «التخصص» shows right under its name. (2) A verified company or office shows the app's «موثق» seal (VerifiedBadgeIcon, as on stories and reels) instead of a generic blue tick. (3) Choosing a logo (company/office sign-up, «إضافة هوية», office edit profile) opens the photo library straight away, square-cropped, with no «إضافة صورة» choice first. (4) «مناطق تقديم الخدمة» says «كل المحافظات» (was «كل المناطق» in sign-up and «جميع مناطق الكويت» in edit profile); a value saved under an old label shows as «كل المحافظات». (5) Tapping the address on a company's profile opens the phone's maps app at the company's pin (searching the address when there's no pin); the API now returns the profile's latitude/longitude.",
        ar: "ملاحظات المالك. (1) في ملف الشركة العام يظهر «التخصص» مباشرة تحت اسمها. (2) الشركة أو المكتب الموثق يعرض ختم «موثق» الخاص بالتطبيق (كما في القصص والريلز) بدل علامة زرقاء عامة. (3) اختيار الشعار (تسجيل شركة/مكتب، «إضافة هوية»، تعديل ملف المكتب) يفتح معرض الصور مباشرة مع قص مربع، دون خيار «إضافة صورة» أولاً. (4) «مناطق تقديم الخدمة» تقول «كل المحافظات» (كانت «كل المناطق» في التسجيل و«جميع مناطق الكويت» في تعديل الملف)؛ والقيمة المحفوظة بالاسم القديم تظهر «كل المحافظات». (5) الضغط على العنوان في ملف الشركة يفتح تطبيق الخرائط عند موقع الشركة (ويبحث عن العنوان إن لم يكن هناك موقع)؛ وصارت الواجهة البرمجية تعيد خط العرض والطول للملف.",
      },
      acceptanceCriteria: {
        en: [
          "A company profile shows its specialty right under the name.",
          "A verified company/office shows the «موثق» seal; an unverified one shows none.",
          "«اضغط هنا لرفع ملف» (logo) in sign-up opens the photo library at once.",
          "The service-areas list starts with «كل المحافظات»; an old «كل المناطق» shows as «كل المحافظات».",
          "Tapping the company's address opens Maps at its pin, or searches the address.",
        ],
        ar: [
          "ملف الشركة يعرض تخصصها تحت الاسم مباشرة.",
          "الشركة/المكتب الموثق يعرض ختم «موثق»؛ وغير الموثق لا يعرض شيئاً.",
          "«اضغط هنا لرفع ملف» (الشعار) في التسجيل يفتح معرض الصور فوراً.",
          "قائمة مناطق الخدمة تبدأ بـ «كل المحافظات»؛ و«كل المناطق» القديمة تظهر «كل المحافظات».",
          "الضغط على عنوان الشركة يفتح الخرائط عند موقعها أو يبحث عن العنوان.",
        ],
      },
      testScenarios: {
        en: [
          "Open a verified company's profile: specialty under the name, the seal, tap the address (iPhone and Android).",
          "Sign up a company: pick a logo (library opens), open «مناطق تقديم الخدمة».",
          "Automated: CompanyHeaderCard.spec, openInMaps.spec, pickImage.spec, CompanyEditProfile.spec, users-directory.service.spec.",
        ],
        ar: [
          "افتح ملف شركة موثقة: التخصص تحت الاسم، والختم، واضغط العنوان (آيفون وأندرويد).",
          "سجّل شركة: اختر شعاراً (يفتح المعرض)، وافتح «مناطق تقديم الخدمة».",
          "آلياً: CompanyHeaderCard.spec وopenInMaps.spec وpickImage.spec وCompanyEditProfile.spec وusers-directory.service.spec.",
        ],
      },
      updatedIn: "feat/company-profile-polish",
    },
    {
      id: "mobile-verified-company-locks-name-specialty",
      title: {
        en: "A verified company can't change its name or «التخصص» (locked fields)",
        ar: "الشركة الموثقة لا يمكنها تغيير اسمها أو «التخصص» (حقول مقفلة)",
      },
      priority: "P1",
      story: {
        en: "Owner: once a company is verified («موثق», after «طلب التوثيق» is approved), its name and «التخصص» are fixed: the verification was granted for them. In «تعديل الملف الشخصي» both show greyed with a lock, the specialty opens no picker, and a note reads «الاسم والتخصص ثابتان بعد توثيق الحساب». The rest of the profile saves as before. The server refuses a change too (code VERIFIED_FIELDS_LOCKED, «لا يمكن تغيير اسم الشركة أو التخصص بعد توثيق الحساب»), so an older app can't change them either. Unverified companies edit both as before; an admin can still correct them.",
        ar: "المالك: بعد توثيق الشركة («موثق»، بعد قبول «طلب التوثيق») يصبح اسمها و«التخصص» ثابتين، لأن التوثيق مُنح لهما. في «تعديل الملف الشخصي» يظهر الحقلان رماديين بقفل، ولا يفتح التخصص أي قائمة، وتظهر ملاحظة «الاسم والتخصص ثابتان بعد توثيق الحساب». وبقية الملف تُحفظ كما كانت. ويرفض الخادم التغيير أيضاً (الرمز VERIFIED_FIELDS_LOCKED، «لا يمكن تغيير اسم الشركة أو التخصص بعد توثيق الحساب»)، فلا يمكن لإصدار أقدم من التطبيق تغييرهما. والشركات غير الموثقة تعدلهما كما كانت؛ ويبقى بإمكان الإدارة تصحيحهما.",
      },
      acceptanceCriteria: {
        en: [
          "A verified company: «الاسم» and «التخصص» are greyed with a lock and can't be edited; the note shows.",
          "Saving other changes (about, logo, location…) works.",
          "An unverified company still edits its name and specialty.",
          "The API refuses a verified company's new name or specialty with VERIFIED_FIELDS_LOCKED, from both PATCH /identities/:id and the profile update; nothing is written.",
        ],
        ar: [
          "الشركة الموثقة: «الاسم» و«التخصص» رماديان بقفل ولا يمكن تعديلهما؛ وتظهر الملاحظة.",
          "حفظ تغييرات أخرى (النبذة، الشعار، الموقع…) يعمل.",
          "الشركة غير الموثقة ما زالت تعدل اسمها وتخصصها.",
          "ترفض الواجهة البرمجية اسماً أو تخصصاً جديداً لشركة موثقة بالرمز VERIFIED_FIELDS_LOCKED، من PATCH /identities/:id ومن تحديث الملف؛ ولا يُكتب شيء.",
        ],
      },
      testScenarios: {
        en: [
          "As a verified company: المزيد › تعديل الملف الشخصي; the name and specialty are locked; change the about and save.",
          "As an unverified company: change the name and save.",
          "Automated: CompanyEditProfile.spec (a verified company), identities.service.spec and users-profile.service.spec (VERIFIED_FIELDS_LOCKED).",
        ],
        ar: [
          "كشركة موثقة: المزيد › تعديل الملف الشخصي؛ الاسم والتخصص مقفلان؛ غيّر النبذة واحفظ.",
          "كشركة غير موثقة: غيّر الاسم واحفظ.",
          "آلياً: CompanyEditProfile.spec (شركة موثقة)، وidentities.service.spec وusers-profile.service.spec (VERIFIED_FIELDS_LOCKED).",
        ],
      },
      updatedIn: "feat/verified-company-locks-name-specialty",
    },
    {
      id: "mobile-company-request-card-area-only",
      title: {
        en: "A company's request cards show only the area",
        ar: "بطاقات الطلبات للشركة تعرض المنطقة فقط",
      },
      priority: "P2",
      story: {
        en: "Owner: in الطلبات, a request's place read «الفروانية - جنوب عبدالله المبارك». Requests are saved as «المحافظة - المنطقة»; the cards in الطلبات (عامة and خاصة بالشركة) and on the company home now show the area alone («جنوب عبدالله المبارك»). A place saved otherwise (e.g. an older «الكويت») shows as it is. The request's details screen keeps the full place.",
        ar: "المالك: في الطلبات كان مكان الطلب يظهر «الفروانية - جنوب عبدالله المبارك». تُحفظ الطلبات بصيغة «المحافظة - المنطقة»؛ وصارت البطاقات في الطلبات (عامة وخاصة بالشركة) وفي الرئيسية للشركة تعرض المنطقة وحدها («جنوب عبدالله المبارك»). والمكان المحفوظ بصيغة أخرى (مثل «الكويت» القديمة) يظهر كما هو. وتبقى شاشة تفاصيل الطلب على المكان كاملاً.",
      },
      acceptanceCriteria: {
        en: [
          "الطلبات › عامة / خاصة بالشركة: a card shows «جنوب عبدالله المبارك», not «الفروانية - جنوب عبدالله المبارك».",
          "The company home's request cards do the same.",
          "An older request saved as «الكويت» still shows «الكويت».",
        ],
        ar: [
          "الطلبات › عامة / خاصة بالشركة: البطاقة تعرض «جنوب عبدالله المبارك» لا «الفروانية - جنوب عبدالله المبارك».",
          "بطاقات الطلبات في الرئيسية للشركة كذلك.",
          "الطلب القديم المحفوظ «الكويت» ما زال يعرض «الكويت».",
        ],
      },
      testScenarios: {
        en: [
          "As a company, open الطلبات and the home: check a request sent with a governorate and an area.",
          "Automated: location.spec (areaOfLocation) and company-home.spec (a card shows only its area).",
        ],
        ar: [
          "كشركة، افتح الطلبات والرئيسية: تحقق من طلب أُرسل بمحافظة ومنطقة.",
          "آلياً: location.spec (areaOfLocation) وcompany-home.spec (البطاقة تعرض منطقتها فقط).",
        ],
      },
      updatedIn: "fix/request-card-area-only",
    },
    {
      id: "mobile-company-signup-two-steps",
      title: {
        en: "Company sign-up in two steps: name and «التخصص» first, then the details",
        ar: "تسجيل الشركة في خطوتين: الاسم و«التخصص» أولاً، ثم التفاصيل",
      },
      priority: "P2",
      story: {
        en: "Owner: «إضافة هوية شركة» opened on a step with the company name alone (خطوة 1/3), and ended on one with «التخصص» alone. A company now signs up in two steps: step 1/2 has «اسم الشركة» and «التخصص» (plus the email or phone and password on a new sign-up); step 2/2 has the details (services, location, service areas, about, logo), the terms and «إضافة الهوية» / «إنشاء حساب». «التالي» on step 1 needs the specialty («التخصص مطلوب»). Offices keep three steps (their last one is the licence).",
        ar: "المالك: كانت «إضافة هوية شركة» تبدأ بخطوة فيها اسم الشركة وحده (خطوة 1/3) وتنتهي بخطوة فيها «التخصص» وحده. صارت الشركة تُسجل في خطوتين: الخطوة 1/2 فيها «اسم الشركة» و«التخصص» (مع البريد أو الهاتف وكلمة المرور في التسجيل الجديد)؛ والخطوة 2/2 فيها التفاصيل (الخدمات، الموقع، مناطق الخدمة، النبذة، الشعار) والشروط و«إضافة الهوية» / «إنشاء حساب». و«التالي» في الخطوة 1 يتطلب التخصص («التخصص مطلوب»). وتبقى المكاتب ثلاث خطوات (آخرها الرخصة).",
      },
      acceptanceCriteria: {
        en: [
          "«إضافة هوية شركة»: خطوة 1/2 shows «اسم الشركة» and «التخصص».",
          "«التالي» without a specialty stays on step 1 and shows «التخصص مطلوب».",
          "خطوة 2/2 shows the details, the terms and «إضافة الهوية»; the company is created.",
          "A new company sign-up (business-auth) also has two steps, then the emailed code.",
          "An office still has خطوة 1/3 … 3/3.",
        ],
        ar: [
          "«إضافة هوية شركة»: خطوة 1/2 تعرض «اسم الشركة» و«التخصص».",
          "«التالي» دون تخصص يبقى في الخطوة 1 ويعرض «التخصص مطلوب».",
          "خطوة 2/2 تعرض التفاصيل والشروط و«إضافة الهوية»؛ وتُنشأ الشركة.",
          "تسجيل شركة جديدة (business-auth) كذلك خطوتان ثم الرمز المرسل.",
          "المكتب ما زال خطوة 1/3 … 3/3.",
        ],
      },
      testScenarios: {
        en: [
          "Logged in: «إضافة حساب» › شركة: fill the name, choose «التخصص», «التالي», fill the details, tick the terms, «إضافة الهوية».",
          "A new company sign-up from the start, through to the code.",
          "Automated: CompanySignupForm.steps.spec (2 steps for a company, 3 for an office).",
        ],
        ar: [
          "بحساب مسجل: «إضافة حساب» › شركة: اكتب الاسم واختر «التخصص» ثم «التالي» واملأ التفاصيل ووافق على الشروط ثم «إضافة الهوية».",
          "تسجيل شركة جديدة من البداية حتى الرمز.",
          "آلياً: CompanySignupForm.steps.spec (خطوتان للشركة وثلاث للمكتب).",
        ],
      },
      updatedIn: "fix/company-signup-two-steps",
    },
    {
      id: "mobile-company-signup-services-list",
      title: {
        en: "Company sign-up: «الخدمات» is ticked from the specialty's list, not typed",
        ar: "تسجيل الشركة: «الخدمات» تُختار من قائمة التخصص ولا تُكتب",
      },
      priority: "P1",
      story: {
        en: "Owner QA (2026-12-20): on company sign-up and on «إضافة هوية شركة», «الخدمات» was a free text box, so a company typed its services by hand. It now opens the services of the chosen «التخصص» (the same picker as «اضافة خدمة فرعية»): الكل, the listed services and اخرى, which asks for a name. The choice is sent as the same text as before, so the API is unchanged. An office's «الخدمات» is still typed: offices have no «التخصص».",
        ar: "ملاحظة المالك (2026-12-20): في تسجيل الشركة وفي «إضافة هوية شركة» كانت «الخدمات» خانة كتابة حرة، فتكتب الشركة خدماتها بيدها. أصبحت تفتح خدمات «التخصص» المختار (نفس نافذة «اضافة خدمة فرعية»): الكل، والخدمات المدرجة، و«اخرى» التي تطلب اسماً. ويُرسل الاختيار بنفس النص السابق، فلا تغيير في الخادم. وتبقى «الخدمات» في المكتب كتابة لأن المكاتب بلا «تخصص».",
      },
      acceptanceCriteria: {
        en: [
          "Tapping «الخدمات» before «التخصص» opens the «التخصص» list.",
          "With a specialty chosen it lists that specialty's services; «اضافة» puts the ticked ones in the field.",
          "«الكل» ticks every listed service; «اخرى» needs a name before «اضافة».",
          "Choosing another specialty clears the services; choosing the same one keeps them.",
          "Going back without «اضافة» leaves the field as it was. «الخدمات» stays optional.",
        ],
        ar: [
          "الضغط على «الخدمات» قبل «التخصص» يفتح قائمة «التخصص».",
          "بعد اختيار التخصص تظهر خدماته؛ و«اضافة» تضع المحدد منها في الخانة.",
          "«الكل» تحدد كل الخدمات المدرجة؛ و«اخرى» تتطلب اسماً قبل «اضافة».",
          "اختيار تخصص آخر يمسح الخدمات؛ واختيار نفسه يبقيها.",
          "الرجوع دون «اضافة» يترك الخانة كما كانت. و«الخدمات» تبقى اختيارية.",
        ],
      },
      testScenarios: {
        en: [
          "On Android and iPhone: المزيد → add a company, choose a specialty, tick two services, finish; the company's profile shows both.",
          "Repeat on a new company sign-up (step 2).",
          "Automated: CompanySignupForm.services.spec.tsx.",
        ],
        ar: [
          "على أندرويد وآيفون: المزيد ← إضافة شركة، اختر تخصصاً، وحدد خدمتين، وأكمل؛ يعرض ملف الشركة الخدمتين.",
          "كرر ذلك في تسجيل شركة جديدة (الخطوة 2).",
          "آلياً: CompanySignupForm.services.spec.tsx.",
        ],
      },
      updatedIn: "hotfix/android-filter-tabs",
    },
    {
      id: "mobile-company-signup-specialty",
      title: {
        en: "Company sign-up asks «التخصص», not the licence; the quote sheet shows it fixed",
        ar: "تسجيل الشركة يطلب «التخصص» لا الرخصة؛ ونموذج طلب عرض السعر يظهره ثابتاً",
      },
      priority: "P1",
      story: {
        en: "Step 3 of company sign-up (and «إضافة حساب» → company) no longer has «رقم الرخصة», «تاريخ انتهاء الرخصة» or «صورة الرخصة»: the licence comes with «طلب التوثيق». It asks «التخصص» instead, a required pick from the services catalogue's مجال التخصص, sent as specialty with no licence fields. Office sign-up is unchanged. On company edit profile the field «النشاط» is now «التخصص» and saves the specialty (the API refuses a change while the company has services). On a company's profile and from the companies list, «طلب عرض سعر» shows the company's specialty as a fixed «مجال التخصص»; «نوع الطلب» lists its own services, or that specialty's types when it has none, and the request's category is the specialty. A company without a specialty (older accounts) keeps the catalogue picker.",
        ar: "لم تعد الخطوة الثالثة من تسجيل الشركة (و«إضافة حساب» ← شركة) تحتوي «رقم الرخصة» و«تاريخ انتهاء الرخصة» و«صورة الرخصة»: الرخصة تأتي مع «طلب التوثيق». وتطلب بدلها «التخصص»، اختياراً مطلوباً من مجالات التخصص في كتالوج الخدمات، ويُرسل دون حقول الرخصة. وتسجيل المكتب كما هو. وفي تعديل ملف الشركة أصبح حقل «النشاط» «التخصص» ويحفظ التخصص (ويرفض الخادم تغييره مع وجود خدمات). وفي ملف الشركة ومن قائمة الشركات يظهر «طلب عرض سعر» تخصص الشركة «مجال التخصص» ثابتاً؛ و«نوع الطلب» يعرض خدماتها، أو أنواع ذلك التخصص إن لم تكن لها خدمات، وفئة الطلب هي التخصص. والشركة دون تخصص (الحسابات القديمة) يبقى لها اختيار المجال من الكتالوج.",
      },
      acceptanceCriteria: {
        en: [
          "Company sign-up step 3 shows only «التخصص»; it can't finish without one («التخصص مطلوب»).",
          "The sign-up request carries specialty and no licenseNumber, licenseExpiry, licenseActivity or licence file.",
          "Office sign-up still shows and requires its licence.",
          "Company edit profile shows «التخصص» with the saved specialty.",
          "The quote sheet shows the company's specialty fixed; the sent request's category is that specialty.",
        ],
        ar: [
          "الخطوة الثالثة لتسجيل الشركة تعرض «التخصص» فقط؛ ولا يكتمل التسجيل دونه («التخصص مطلوب»).",
          "طلب التسجيل يحمل التخصص دون رقم الرخصة أو تاريخها أو النشاط أو ملفها.",
          "تسجيل المكتب ما زال يعرض رخصته ويطلبها.",
          "تعديل ملف الشركة يعرض «التخصص» بالتخصص المحفوظ.",
          "نموذج طلب عرض السعر يعرض تخصص الشركة ثابتاً؛ وفئة الطلب المرسل هي ذلك التخصص.",
        ],
      },
      testScenarios: {
        en: [
          "Sign up a new company, pick «مقاول عام» in step 3: the account is created and lands in the company app, without «موثق».",
          "As an individual, open that company and tap «طلب عرض سعر»: «مجال التخصص» reads «مقاول عام» and can't be changed; «نوع الطلب» lists its types.",
          "Sign up an office: step 3 still asks the licence number, expiry and image.",
        ],
        ar: [
          "سجّل شركة جديدة واختر «مقاول عام» في الخطوة الثالثة: يُنشأ الحساب ويفتح تطبيق الشركة دون «موثق».",
          "كفرد، افتح تلك الشركة واضغط «طلب عرض سعر»: «مجال التخصص» «مقاول عام» ولا يتغير؛ و«نوع الطلب» يعرض أنواعه.",
          "سجّل مكتباً: الخطوة الثالثة ما زالت تطلب رقم الرخصة وتاريخها وصورتها.",
        ],
      },
      updatedIn: "feat/company-signup-specialty-app",
    },
    {
      id: "mobile-company-service-own-description",
      title: {
        en: "Each company service has its own «الوصف»",
        ar: "لكل خدمة في الشركة «وصف» خاص بها",
      },
      priority: "P1",
      story: {
        en: "Owner QA (2026-12-20): إضافة خدمة lets several services be ticked at once, but had one «الوصف» that was copied onto all of them. Each ticked service now has its own optional «الوصف» under its name, and «تعديل الخدمة» has one per sub-service instead of one for all. Clients see it on the company's «الخدمات» tab, where a made-up line («خدمات … المقدمة من …») was always shown; a service with none keeps that line. API: POST /users/profile/services takes descriptions [{ type, description }], PATCH /users/profile/services takes rows[].description. Older app builds keep sending one description for all. The API must be deployed before the app update.",
        ar: "ملاحظة المالك (2026-12-20): تسمح إضافة خدمة بتحديد عدة خدمات معاً، لكن فيها «وصف» واحد يُنسخ عليها كلها. أصبح لكل خدمة محددة «وصف» اختياري تحت اسمها، وفي «تعديل الخدمة» وصف لكل خدمة فرعية بدل وصف واحد للكل. ويراه العملاء في تبويب «الخدمات» في ملف الشركة، حيث كان يظهر دائماً نص جاهز («خدمات … المقدمة من …»)؛ والخدمة بلا وصف تبقى بهذا النص. الخادم: يقبل POST /users/profile/services الحقل descriptions [{ type, description }]، ويقبل PATCH /users/profile/services الحقل rows[].description. وتبقى نسخ التطبيق الأقدم ترسل وصفاً واحداً للكل. ويجب نشر الخادم قبل تحديث التطبيق.",
      },
      acceptanceCriteria: {
        en: [
          "إضافة خدمة shows no «الوصف» until a service is ticked, then one per ticked service; unticking removes it.",
          "Each description is saved on its own service only, up to 100 characters; leaving one empty is fine.",
          "«تعديل الخدمة» shows each sub-service's description under it, and saves only the ones changed.",
          "The company's profile shows each service's own description to clients.",
        ],
        ar: [
          "لا تعرض إضافة خدمة «الوصف» حتى تُحدد خدمة، ثم وصفاً لكل خدمة محددة؛ وإلغاء التحديد يزيله.",
          "يُحفظ كل وصف على خدمته فقط، حتى 100 حرف؛ ويمكن ترك أي منها فارغاً.",
          "تعرض «تعديل الخدمة» وصف كل خدمة فرعية تحتها، وتحفظ ما تغيّر فقط.",
          "يعرض ملف الشركة للعملاء وصف كل خدمة الخاص بها.",
        ],
      },
      testScenarios: {
        en: [
          "As a company, add three services at once with two different descriptions and one empty; open the company as an individual: each shows its own text, the third the default line.",
          "In «تعديل الخدمة» change one description: the others stay as they were.",
          "Automated: AddServiceScreen.spec.tsx, EditServiceScreen.spec.tsx, company-services.service.spec.ts, users-directory.service.spec.ts.",
        ],
        ar: [
          "كشركة، أضف ثلاث خدمات معاً بوصفين مختلفين وثالثة بلا وصف؛ وافتح الشركة كفرد: تعرض كل خدمة نصها، والثالثة النص الجاهز.",
          "في «تعديل الخدمة» غيّر وصفاً واحداً: تبقى الأوصاف الأخرى كما هي.",
          "آلياً: AddServiceScreen.spec.tsx وEditServiceScreen.spec.tsx وcompany-services.service.spec.ts وusers-directory.service.spec.ts.",
        ],
      },
      updatedIn: "hotfix/company-service-descriptions",
    },
    {
      id: "mobile-company-services",
      title: {
        en: "More › الخدمات from Figma: sub-service switches, edit, add a sub-service, hide or delete the service",
        ar: "المزيد › الخدمات من التصميم: مفاتيح الخدمات الفرعية، والتعديل، وإضافة خدمة فرعية، وإخفاء الخدمة أو حذفها",
      },
      priority: "P2",
      story: {
        en: "More › الخدمات (Figma 4410:169834) shows the specialty with its description, then «الخدمات الفرعية», each with a switch: turning one off hides it at once (greyed) with «تم اخفاء الخدمة بنجاح.» and «تراجع»; turning it on shows «أصبحت الخدمة ظاهرة للعملاء.». ⋮ offers «اخفاء الخدمة» («اظهار الخدمة» when hidden; the card then shows «مخفية») and «حذف الخدمة نهائيا» after a confirmation, which clears the specialty and leads to «لا توجد خدمات بعد» with «إضافة خدمة». «اضافة خدمة فرعية» opens a sheet: «نوع الخدمة» opens «اختر الخدمة الفرعية» (الكل, the specialty's types with the ones already added ticked and greyed, and اخرى), and «اخرى» needs «عنوان الخدمة». «تعديل» opens «تعديل الخدمة» (Figma 4410:170024): the whole service's switch, the sub-services (collapsible to «N خدمات نشطة M خدمات مخفية»), each with its switch and a trash that deletes it after «حذف خدمة …؟», «اضافة خدمة فرعية», «الوصف» and «تاريخ الانشاء»; «حفظ التغييرات» is enabled once something changed. In إضافة خدمة, a locked «التخصص» now shows a padlock.",
        ar: "يعرض المزيد › الخدمات (التصميم 4410:169834) التخصص مع وصفه، ثم «الخدمات الفرعية»، ولكل منها مفتاح: إطفاؤه يخفيها فوراً (رمادية) مع «تم اخفاء الخدمة بنجاح.» و«تراجع»؛ وتشغيله يعرض «أصبحت الخدمة ظاهرة للعملاء.». وتعرض ⋮ «اخفاء الخدمة» («اظهار الخدمة» إن كانت مخفية؛ وتعرض البطاقة حينها «مخفية») و«حذف الخدمة نهائيا» بعد التأكيد، الذي يمسح التخصص ويؤدي إلى «لا توجد خدمات بعد» مع «إضافة خدمة». و«اضافة خدمة فرعية» تفتح نافذة: «نوع الخدمة» يفتح «اختر الخدمة الفرعية» (الكل، وأنواع التخصص مع المضاف منها محدداً ورمادياً، واخرى)، و«اخرى» تحتاج «عنوان الخدمة». و«تعديل» يفتح «تعديل الخدمة» (التصميم 4410:170024): مفتاح الخدمة كلها، والخدمات الفرعية (تُطوى إلى «N خدمات نشطة M خدمات مخفية»)، ولكل منها مفتاح وسلة تحذفها بعد «حذف خدمة …؟»، و«اضافة خدمة فرعية» و«الوصف» و«تاريخ الانشاء»؛ ويُفعَّل «حفظ التغييرات» حين يتغير شيء. وفي إضافة خدمة، يعرض «التخصص» المقفل الآن قفلاً.",
      },
      acceptanceCriteria: {
        en: [
          "The list and edit screens match Figma; switches show the right state.",
          "A list switch hides/shows at once with the toast; «تراجع» reverts it.",
          "Edit saves only changes; collapsing shows the summary; the trash deletes after confirming.",
          "Adding a sub-service greys the taken types; «اخرى» needs a title.",
          "Deleting the service leads to the empty state, and a new specialty can be picked.",
        ],
        ar: [
          "تطابق القائمة وشاشة التعديل التصميم؛ وتعرض المفاتيح الحالة الصحيحة.",
          "مفتاح القائمة يخفي أو يظهر فوراً مع الرسالة؛ و«تراجع» يعيده.",
          "التعديل يحفظ التغييرات فقط؛ والطي يعرض الملخص؛ والسلة تحذف بعد التأكيد.",
          "إضافة خدمة فرعية تجعل الأنواع المضافة رمادية؛ و«اخرى» تحتاج عنواناً.",
          "حذف الخدمة يؤدي إلى القائمة الفارغة، ويمكن اختيار تخصص جديد.",
        ],
      },
      testScenarios: {
        en: [
          "As a subscribed company with 3 sub-services: switch one off → toast → «تراجع»; تعديل › hide another and change the description › حفظ التغييرات; اضافة خدمة فرعية › pick a free type › اضافة; ⋮ › حذف الخدمة نهائيا › confirm → empty state → إضافة خدمة with another specialty.",
        ],
        ar: [
          "كشركة مشتركة لديها 3 خدمات فرعية: أطفئ إحداها ← الرسالة ← «تراجع»؛ تعديل › أخفِ أخرى وغيّر الوصف › حفظ التغييرات؛ اضافة خدمة فرعية › اختر نوعاً متاحاً › اضافة؛ ⋮ › حذف الخدمة نهائيا › التأكيد ← القائمة الفارغة ← إضافة خدمة بتخصص آخر.",
        ],
      },
      updatedIn: "feat/company-services-figma",
    },
    {
      id: "mobile-company-portfolio",
      title: {
        en: "More › معرض الأعمال from Figma: search, sort, hide or delete all, and editing a project",
        ar: "المزيد › معرض الأعمال من التصميم: البحث والترتيب وإخفاء الكل أو حذفه وتعديل المشروع",
      },
      priority: "P2",
      story: {
        en: "More › معرض الأعمال (Figma 4410:169500) lists the company's projects as cards: a photo carousel with dots, «مخفي» on a hidden one, the title, how long ago it was added, the description and «تعديل». The search field filters by title and description and shows «N نتائج بحث»; the sort button opens «الترتيب حسب» (الكل, الأحدث أولاً, الأقدم أولاً). No projects shows «لا توجد مشاريع في معرضك حاليا» with «إضافة مشروع»; no matches shows «لا توجد أي مشاريع مطابقة للبحث». ⋮ offers «اخفاء جميع المشاريع» (after a confirmation; «اظهار جميع المشاريع» once all are hidden) and «حذف الكل» (after a confirmation). «تعديل» opens the project (Figma 8464:26503): the «حالة ظهور المشروع» switch, title, description (100 characters at most), up to 3 photos (each can be removed or replaced, plus «اضافة صورة»), «تاريخ الانشاء», and «حذف المشروع نهائيا» after a confirmation. «حفظ التغييرات» is greyed out until something changes. Saving a change of visibility goes back to the list with «تم اخفاء المشروع بنجاح.» or «أصبح المشروع ظاهر للعملاء.» and «تراجع», which undoes it; hiding all shows the same kind of message.",
        ar: "يعرض المزيد › معرض الأعمال (التصميم 4410:169500) مشاريع الشركة كبطاقات: صور تُقلَّب مع نقاط، و«مخفي» على المشروع المخفي، والعنوان، ومنذ متى أُضيف، والوصف، و«تعديل». ويصفّي حقل البحث بالعنوان والوصف ويعرض «N نتائج بحث»؛ ويفتح زر الترتيب «الترتيب حسب» (الكل، الأحدث أولاً، الأقدم أولاً). ومن دون مشاريع تظهر «لا توجد مشاريع في معرضك حاليا» مع «إضافة مشروع»؛ ومن دون نتائج تظهر «لا توجد أي مشاريع مطابقة للبحث». وتعرض ⋮ «اخفاء جميع المشاريع» (بعد التأكيد؛ و«اظهار جميع المشاريع» إن كانت كلها مخفية) و«حذف الكل» (بعد التأكيد). ويفتح «تعديل» المشروع (التصميم 8464:26503): مفتاح «حالة ظهور المشروع»، والعنوان، والوصف (100 حرف على الأكثر)، وحتى 3 صور (لكل صورة حذف أو تبديل، مع «اضافة صورة»)، و«تاريخ الانشاء»، و«حذف المشروع نهائيا» بعد التأكيد. ويبقى «حفظ التغييرات» رمادياً حتى يتغير شيء. وحفظ تغيير الظهور يعود إلى القائمة مع «تم اخفاء المشروع بنجاح.» أو «أصبح المشروع ظاهر للعملاء.» و«تراجع» الذي يلغيه؛ وإخفاء الكل يعرض رسالة مماثلة.",
      },
      acceptanceCriteria: {
        en: [
          "The list matches Figma; a hidden project shows «مخفي».",
          "Search and the three sort options work, with the count and both empty states.",
          "Hide all / show all and delete all ask first and update the list.",
          "Edit: save is disabled until a change; photos can be removed, replaced and added up to 3; delete asks first.",
          "Hiding or showing a project shows the toast, and «تراجع» undoes it.",
        ],
        ar: [
          "تطابق القائمة التصميم؛ ويظهر «مخفي» على المشروع المخفي.",
          "يعمل البحث وخيارات الترتيب الثلاثة، مع العدد وحالتي القائمة الفارغة.",
          "إخفاء الكل وإظهاره وحذف الكل تسأل أولاً وتحدّث القائمة.",
          "التعديل: الحفظ معطل حتى يتغير شيء؛ والصور تُحذف وتُبدّل ويُضاف حتى 3؛ والحذف يسأل أولاً.",
          "إخفاء المشروع أو إظهاره يعرض الرسالة، و«تراجع» يلغيه.",
        ],
      },
      testScenarios: {
        en: [
          "As a subscribed company with two projects: search one; sort oldest first; edit one (title and a photo) and save; switch it off and save → «تم اخفاء المشروع بنجاح.» → «تراجع»; ⋮ › اخفاء جميع المشاريع › confirm; ⋮ › حذف الكل › confirm → the empty state.",
        ],
        ar: [
          "كشركة مشتركة لديها مشروعان: ابحث عن أحدهما؛ ورتّب الأقدم أولاً؛ وعدّل أحدهما (العنوان وصورة) واحفظ؛ وأطفئ ظهوره واحفظ ← «تم اخفاء المشروع بنجاح.» ← «تراجع»؛ و⋮ › اخفاء جميع المشاريع › التأكيد؛ و⋮ › حذف الكل › التأكيد ← القائمة الفارغة.",
        ],
      },
      updatedIn: "feat/company-portfolio-figma",
    },
    {
      id: "mobile-company-request-card-tag-clipped",
      title: {
        en: "Home request cards: the «مناسبة لك» tag shows in full",
        ar: "بطاقات الطلبات في الرئيسية: وسم «مناسبة لك» يظهر كاملاً",
      },
      priority: "P2",
      story: {
        en: "QA (iOS): on the company home, the «مناسبة لك» tag on public request cards was cut off at its right edge (the first letter clipped). The tag's text had a negative letter spacing, which iOS applies when measuring the Arabic word but not when drawing it, so the tag came out narrower than its text. The tag now sizes to its full text with its padding on both sides, stays on one line, and doesn't shrink next to a long title. The same applies to the status tags on the company's own request cards.",
        ar: "QA (iOS): في رئيسية الشركة كان وسم «مناسبة لك» على بطاقات الطلبات العامة مقطوعاً من طرفه الأيمن (الحرف الأول مقصوص). كان لنص الوسم تباعد أحرف سالب يطبقه iOS عند قياس الكلمة العربية لا عند رسمها، فيخرج الوسم أضيق من نصه. الآن يأخذ الوسم عرض نصه كاملاً مع الهوامش الداخلية على الجانبين، ويبقى في سطر واحد، ولا ينكمش بجانب عنوان طويل. وينطبق ذلك على وسوم الحالة في بطاقات طلبات الشركة الخاصة.",
      },
      acceptanceCriteria: {
        en: [
          "«مناسبة لك» shows in full, with even padding on the right and left.",
          "With a long request title, the tag keeps its full width and the title is cut with an ellipsis instead.",
          "The status tags (قيد الانتظار, تم الرد, مقبولة, مرفوضة) on private request cards show in full too.",
        ],
        ar: [
          "يظهر «مناسبة لك» كاملاً بهوامش متساوية يميناً ويساراً.",
          "مع عنوان طلب طويل يحتفظ الوسم بعرضه الكامل ويُختصر العنوان بنقاط بدلاً منه.",
          "وسوم الحالة (قيد الانتظار، تم الرد، مقبولة، مرفوضة) على بطاقات الطلبات الخاصة تظهر كاملة أيضاً.",
        ],
      },
      testScenarios: {
        en: [
          "On iOS, sign in as a company and scroll طلبات عامة on the home: every card's «مناسبة لك» is whole.",
          "Create a public request with a long title and check its card: the tag is whole, the title ends in «…».",
        ],
        ar: [
          "على iOS سجّل الدخول كشركة ومرّر طلبات عامة في الرئيسية: «مناسبة لك» كامل في كل بطاقة.",
          "أنشئ طلباً عاماً بعنوان طويل وافحص بطاقته: الوسم كامل والعنوان ينتهي بـ«…».",
        ],
      },
      updatedIn: "fix/suitable-badge-truncated",
    },
    {
      id: "mobile-company-replied-badge-own-reply",
      title: {
        en: "«تم الرد» only after this company sends its reply",
        ar: "«تم الرد» فقط بعد أن ترسل الشركة ردها",
      },
      priority: "P1",
      story: {
        en: "QA: a company saw «تم الرد» on requests it had only opened. Two causes: opening a chat from a request (الرد / ارسال عرض / the details chat button) marked it answered before anything was sent, and the status was shared, so on a public request every company saw «تم الرد» once any one of them answered or opened a chat. Now «تم الرد» is each company's own: a request shows it, and is under the تم الرد tab, only once that company sent its reply or offer from the reply sheet (ارسال الرد). Opening the details or a chat changes nothing; another company's reply doesn't either. The requester still sees their request as answered once any company replies. Accepted and rejected are unchanged.",
        ar: "QA: كانت الشركة ترى «تم الرد» على طلبات فتحتها فقط. سببان: فتح محادثة من الطلب (الرد / ارسال عرض / زر المحادثة في التفاصيل) كان يعلّمه كمردود عليه قبل إرسال أي شيء، والحالة كانت مشتركة، فعلى الطلب العام كانت كل الشركات ترى «تم الرد» بمجرد أن ترد أي شركة أو تفتح محادثة. الآن «تم الرد» خاص بكل شركة: يظهر على الطلب، ويكون تحت تبويب تم الرد، فقط بعد أن ترسل تلك الشركة ردها أو عرضها من نافذة الرد (ارسال الرد). فتح التفاصيل أو المحادثة لا يغيّر شيئاً، ولا رد شركة أخرى. وصاحب الطلب ما زال يرى طلبه مردوداً عليه بمجرد أن ترد أي شركة. والمقبول والمرفوض بلا تغيير.",
      },
      acceptanceCriteria: {
        en: [
          "Opening a pending request's details leaves it قيد الانتظار, in the details and the lists.",
          "Opening a chat from the request leaves it قيد الانتظار.",
          "Sending a reply from the reply sheet shows تم الرد and moves it to the تم الرد tab.",
          "Company A replies to a public request: company B still sees it قيد الانتظار.",
          "The requester sees their request answered once any company replied.",
        ],
        ar: [
          "فتح تفاصيل طلب قيد الانتظار يتركه قيد الانتظار في التفاصيل والقوائم.",
          "فتح محادثة من الطلب يتركه قيد الانتظار.",
          "إرسال رد من نافذة الرد يعرض تم الرد وينقله إلى تبويب تم الرد.",
          "الشركة أ ترد على طلب عام: الشركة ب ما زالت تراه قيد الانتظار.",
          "صاحب الطلب يرى طلبه مردوداً عليه بمجرد أن ترد أي شركة.",
        ],
      },
      testScenarios: {
        en: [
          "As a company, open a pending request's details, go back — still قيد الانتظار.",
          "Tap الرد on the home card or the details chat button, go back without writing — still قيد الانتظار.",
          "Open the reply sheet, send a reply — تم الرد, and it is under the تم الرد tab.",
          "With two companies: A replies to a public request; B opens the list and the details — قيد الانتظار.",
        ],
        ar: [
          "كشركة افتح تفاصيل طلب قيد الانتظار ثم ارجع — ما زال قيد الانتظار.",
          "اضغط الرد في بطاقة الرئيسية أو زر المحادثة في التفاصيل، ثم ارجع بدون كتابة — ما زال قيد الانتظار.",
          "افتح نافذة الرد وأرسل رداً — يظهر تم الرد ويكون تحت تبويب تم الرد.",
          "بشركتين: أ ترد على طلب عام، وب تفتح القائمة والتفاصيل — قيد الانتظار.",
        ],
      },
      updatedIn: "fix/replied-badge-own-reply",
    },
    {
      id: "mobile-company-request-chat-opens-fast",
      title: {
        en: "Opening a chat from a request: immediate feedback, one wait instead of two",
        ar: "فتح محادثة من طلب: استجابة فورية وانتظار واحد بدلاً من اثنين",
      },
      priority: "P1",
      story: {
        en: "QA: tapping الرد / ارسال عرض on a home request card, the chat button on a request's details, or ابدأ المحادثة on an accepted request seemed frozen for a second or two before the chat opened. The app waited for two server calls in a row (create the chat, then mark the request answered) with no sign anything was happening, and a second tap started it again. Now the button shows a spinner straight away and ignores more taps; the chat opens as soon as the conversation exists. Opening a chat no longer marks the request answered (see mobile-company-replied-badge-own-reply). If the chat can't be created, an alert says why and the button works again. On the details screen, a company without a plan now goes to the plans like elsewhere.",
        ar: "QA: الضغط على الرد / ارسال عرض في بطاقة طلب في الرئيسية، أو زر المحادثة في تفاصيل الطلب، أو ابدأ المحادثة في طلب مقبول كان يبدو متجمداً لثانية أو اثنتين قبل فتح المحادثة. كان التطبيق ينتظر طلبين للخادم متتاليين (إنشاء المحادثة ثم تعليم الطلب كمردود عليه) دون أي إشارة، والضغطة الثانية كانت تعيد العملية. الآن يعرض الزر مؤشر تحميل فوراً ويتجاهل الضغطات الإضافية، وتفتح المحادثة بمجرد إنشائها. ولم يعد فتح المحادثة يعلّم الطلب كمردود عليه (راجع mobile-company-replied-badge-own-reply). وإن تعذر إنشاء المحادثة يظهر تنبيه بالسبب ويعود الزر للعمل. وفي شاشة التفاصيل تنتقل الشركة بلا باقة إلى الباقات كما في بقية الشاشات.",
      },
      acceptanceCriteria: {
        en: [
          "Each of the three buttons shows a spinner as soon as it is tapped; tapping again does nothing.",
          "The chat opens after a single server call; it does not wait for the request status.",
          "Opening the chat leaves the request's status as it was.",
          "If the chat can't be created: an alert, no chat, the button works again.",
        ],
        ar: [
          "كل زر من الثلاثة يعرض مؤشر تحميل فور الضغط، والضغط مرة أخرى لا يفعل شيئاً.",
          "تفتح المحادثة بعد طلب واحد للخادم ولا تنتظر حالة الطلب.",
          "فتح المحادثة يترك حالة الطلب كما هي.",
          "إن تعذر إنشاء المحادثة: تنبيه، ولا محادثة، ويعود الزر للعمل.",
        ],
      },
      testScenarios: {
        en: [
          "As a company, tap الرد on a request on the home — a spinner shows at once, then the chat opens; back on the home the request is still قيد الانتظار.",
          "Tap the button several times quickly — only one chat opens.",
          "Repeat from a request's details (chat button) and from an accepted request (ابدأ المحادثة).",
        ],
        ar: [
          "كشركة اضغط الرد على طلب في الرئيسية — يظهر مؤشر التحميل فوراً ثم تفتح المحادثة؛ وعند الرجوع يبقى الطلب قيد الانتظار.",
          "اضغط الزر عدة مرات بسرعة — تفتح محادثة واحدة فقط.",
          "كرر من تفاصيل طلب (زر المحادثة) ومن طلب مقبول (ابدأ المحادثة).",
        ],
      },
      updatedIn: "fix/replied-badge-own-reply",
    },
    {
      id: "mobile-company-manage-services-projects",
      title: {
        en: "More › الخدمات and معرض الأعمال list what the company has",
        ar: "المزيد › الخدمات ومعرض الأعمال تعرضان ما لدى الشركة",
      },
      priority: "P1",
      story: {
        en: "QA: More › الخدمات opened the إضافة خدمة form directly, so a company could never see or remove the services it had added; معرض الأعمال did the same with اضافة مشروع. Both now open a list: الخدمات shows the specialty and one row per service (its type, or its own title for 'اخرى', with the description), معرض الأعمال one row per project with its first photo. Each row has a delete button that asks first. With nothing added, the list says so. The «إضافة خدمة» / «إضافة مشروع» button at the bottom opens the form, and back from the form returns to the list, which shows the new item. Editing a service or project is not available yet. The + sheet and the home banner still open the forms directly.",
        ar: "QA: كان المزيد › الخدمات يفتح نموذج إضافة خدمة مباشرة، فلا تستطيع الشركة رؤية خدماتها أو حذفها؛ ومعرض الأعمال كان يفعل الشيء نفسه مع اضافة مشروع. الآن يفتح كل منهما قائمة: الخدمات تعرض التخصص وصفاً لكل خدمة (نوعها، أو عنوانها الخاص لـ'اخرى'، مع الوصف)، ومعرض الأعمال صفاً لكل مشروع مع أول صورة. لكل صف زر حذف يطلب التأكيد أولاً. وإن لم يُضف شيء تقول القائمة ذلك. زر «إضافة خدمة» / «إضافة مشروع» في الأسفل يفتح النموذج، والرجوع من النموذج يعيد إلى القائمة وفيها العنصر الجديد. تعديل خدمة أو مشروع غير متاح بعد. وزر + وبطاقة الرئيسية ما زالا يفتحان النموذجين مباشرة.",
      },
      acceptanceCriteria: {
        en: [
          "More › الخدمات opens the services list, not the form; the specialty shows above the rows.",
          "More › معرض الأعمال opens the projects list, each with its first photo.",
          "Delete asks «حذف هذه الخدمة؟» / «حذف هذا المشروع؟»; تراجع keeps it, حذف removes it from the list and from the public company profile.",
          "A failed delete shows an alert and keeps the row.",
          "With nothing added: an empty message and the add button.",
          "Adding from the list, then back: the list shows the new item.",
        ],
        ar: [
          "المزيد › الخدمات يفتح قائمة الخدمات لا النموذج، والتخصص يظهر فوق الصفوف.",
          "المزيد › معرض الأعمال يفتح قائمة المشاريع، كل مشروع مع أول صورة له.",
          "الحذف يسأل «حذف هذه الخدمة؟» / «حذف هذا المشروع؟»؛ تراجع يبقيه، وحذف يزيله من القائمة ومن ملف الشركة العام.",
          "فشل الحذف يعرض تنبيهاً ويبقى الصف.",
          "بلا عناصر: رسالة فارغة وزر الإضافة.",
          "الإضافة من القائمة ثم الرجوع: تظهر القائمة وفيها العنصر الجديد.",
        ],
      },
      testScenarios: {
        en: [
          "As a company with services: More › الخدمات — the services list shows; tap «إضافة خدمة», add one, go back — it is in the list.",
          "Delete a service, confirm — it disappears here and from the company's public profile.",
          "Repeat with معرض الأعمال and a project.",
          "As a new company with nothing added — both lists show the empty message.",
        ],
        ar: [
          "كشركة لديها خدمات: المزيد › الخدمات — تظهر قائمة الخدمات؛ اضغط «إضافة خدمة» وأضف واحدة ثم ارجع — تظهر في القائمة.",
          "احذف خدمة وأكّد — تختفي هنا ومن ملف الشركة العام.",
          "كرر مع معرض الأعمال ومشروع.",
          "كشركة جديدة بلا إضافات — تعرض القائمتان الرسالة الفارغة.",
        ],
      },
      updatedIn: "fix/company-services-list",
    },
    {
      id: "mobile-company-dashboard-mock-data",
      title: {
        en: "Company Home: views, billing and messages are live; requests are still mock data",
        ar: "رئيسية الشركة: المشاهدات والفوترة والرسائل حقيقية؛ والطلبات ما زالت بيانات وهمية",
      },
      priority: "P1",
      story: {
        en: "On (company)/home.tsx the stats grid's views come from GET /companies dashboard data, the billing banner from the company's plan, and new messages from the chat store — but the requests count and both request sections (company requests, public requests) still render COMPANY_REQUESTS_MOCK / PUBLIC_REQUESTS_MOCK. Verify the live parts and track the mock parts until they're wired to /company-requests/me.",
        ar: "في (company)/home.tsx تأتي مشاهدات شبكة الإحصاءات من بيانات لوحة الشركة، وشريط الفوترة من باقة الشركة، والرسائل الجديدة من مخزن المحادثات — لكن عدد الطلبات وقسمي الطلبات (طلبات الشركة والطلبات العامة) ما زالت تعرض COMPANY_REQUESTS_MOCK / PUBLIC_REQUESTS_MOCK. تحقق من الأجزاء الحقيقية وتابع الأجزاء الوهمية حتى تُربط بـ /company-requests/me.",
      },
      acceptanceCriteria: {
        en: [
          "Views and the billing banner match the company's real data.",
          "Unread messages match the Chats tab.",
          "The requests count and request sections are known mock data — not reported as wrong numbers until wired.",
        ],
        ar: [
          "المشاهدات وشريط الفوترة يطابقان بيانات الشركة الحقيقية.",
          "الرسائل غير المقروءة تطابق تبويب المحادثات.",
          "عدد الطلبات وأقسامها بيانات وهمية معروفة — لا تُبلَّغ كأرقام خاطئة حتى تُربط.",
        ],
      },
      testScenarios: {
        en: [
          "With the flag on, compare Home's views with the company's ads, and send the company a message — the unread count goes up.",
        ],
        ar: [
          "مع تفعيل المفتاح قارن مشاهدات الرئيسية بإعلانات الشركة، وأرسل رسالة للشركة — يزداد عدد غير المقروءة.",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "mobile-company-more-actions",
      title: {
        en: "Company More: profile card shows real data with a single edit button (Figma 4410:159562)",
        ar: "المزيد للشركة: بطاقة الملف تعرض بيانات حقيقية مع زر تعديل واحد (فيجما 4410:159562)",
      },
      priority: "P2",
      story: {
        en: "Implements Figma node 4410:159562: CompanyProfileCard shows the company's real name, verified badge, persona pill, bio and HQ location only when the data exists, with a single full-width 'تعديل' button (preview/share buttons were removed per the design); the chats badge shows the real unread count and is hidden when it's zero; 'تعديل' opens /company-edit-profile.",
        ar: "تطبيق تصميم فيجما 4410:159562: بطاقة CompanyProfileCard تعرض اسم الشركة الحقيقي وشارة التحقق ومحدد الصفة والنبذة والمقر الرئيسي فقط عند توفر البيانات، مع زر 'تعديل' واحد بعرض كامل (أُزيل زرا المعاينة والمشاركة وفق التصميم)؛ وتُظهر شارة المحادثات عدد غير المقروء الحقيقي وتختفي عند صفر؛ و'تعديل' يفتح /company-edit-profile.",
      },
      acceptanceCriteria: {
        en: [
          "The card renders only the rows that have data — no design-sample fallback text (name/bio/location come from the active identity).",
          "A single full-width 'تعديل' button opens /company-edit-profile; 'معاينة' and 'مشاركة' no longer appear.",
          "The chats badge shows the real unread count and disappears when it's zero.",
          "Unit tests in CompanyProfileCard.spec.tsx and company-more.spec.tsx pass.",
        ],
        ar: [
          "تُعرض البطاقة بصفوفها التي لها بيانات فقط — دون نصوص نموذجية بديلة (الاسم والنبذة والموقع من هوية الشركة النشطة).",
          "زر 'تعديل' واحد بعرض كامل يفتح /company-edit-profile؛ ولا يظهر 'معاينة' أو 'مشاركة'.",
          "شارة المحادثات تعرض عدد غير المقروء الحقيقي وتختفي عند صفر.",
          "نجاح اختبارات الوحدة في CompanyProfileCard.spec.tsx و company-more.spec.tsx.",
        ],
      },
      testScenarios: {
        en: [
          "Open the company More tab: only 'تعديل' shows on the card; tapping it opens the edit form.",
          "Clear the company's bio/HQ location in the API and reopen the tab — those rows are hidden, not sample text.",
          "Read all chats, reopen the tab — the red badge is gone.",
        ],
        ar: [
          "افتح تبويب المزيد للشركة: يظهر 'تعديل' فقط على البطاقة؛ وضغطه يفتح نموذج التعديل.",
          "احذف نبذة الشركة/مقرها من الواجهة البرمجية وأعد فتح التبويب — تختفي تلك الصفوف ولا يظهر نص نموذجي.",
          "اقرأ كل المحادثات وأعد فتح التبويب — تختفي الشارة الحمراء.",
        ],
      },
      updatedIn: "feat/company-more-edit-profile",
    },
    {
      id: "mobile-company-add-service-specialty-types",
      title: {
        en: "إضافة خدمة: specialty, service types and saved services",
        ar: "إضافة خدمة: التخصص وأنواع الخدمة وحفظ الخدمات",
      },
      priority: "P1",
      story: {
        en: "The company's إضافة خدمة form now follows the design. التخصص is one choice from the 33 specialties of the services catalogue (see mobile-services-catalogue). نوع الخدمة is a checklist of that specialty's types plus الكل and اخرى. الكل ticks all listed types. Ticking اخرى reveals عنوان الخدمة, which is then required. الوصف is optional, up to 100 characters. Each chosen type is saved as its own service (before, saving replaced the company's whole services text). The company's first service fixes its specialty: from then on التخصص is shown greyed and cannot be changed. The home's خدمات نشطة figure counts the saved services.",
        ar: "أصبح نموذج إضافة خدمة للشركة مطابقاً للتصميم. التخصص اختيار واحد من 33 تخصصاً في قائمة الخدمات (انظر mobile-services-catalogue). نوع الخدمة قائمة اختيار بأنواع ذلك التخصص مع الكل واخرى. الكل يحدد كل الأنواع المدرجة. تحديد اخرى يُظهر عنوان الخدمة ويصبح مطلوباً. الوصف اختياري حتى 100 حرف. يُحفظ كل نوع مختار كخدمة مستقلة (كان الحفظ سابقاً يستبدل نص خدمات الشركة كله). أول خدمة للشركة تثبّت تخصصها: بعدها يظهر التخصص باهتاً ولا يمكن تغييره. رقم خدمات نشطة في الرئيسية يعدّ الخدمات المحفوظة.",
      },
      acceptanceCriteria: {
        en: [
          "التخصص opens a list of 32 options; choosing one closes it and clears any chosen types.",
          "For مكتب هندسي, نوع الخدمة lists الكل, 13 types and اخرى with a checkbox on the right of each row; ticked rows turn navy.",
          "الكل ticks and unticks all listed types; the closed field then reads الكل.",
          "With اخرى ticked, عنوان الخدمة appears and إضافة الخدمة stays disabled until it is filled.",
          "إضافة الخدمة is disabled until a specialty and at least one type are chosen.",
          "After a successful save the screen closes at once and الخدمات shows the new service; the button stays disabled while saving, so a second tap can't add it twice. (The Figma success sheet is no longer shown here, per QA.)",
          "A company that already has a service sees its التخصص greyed, without a chevron, and cannot open the list.",
          "Adding a type the company already offers does not duplicate it.",
        ],
        ar: [
          "التخصص يفتح قائمة من 32 خياراً؛ اختيار أحدها يغلقها ويمسح الأنواع المختارة.",
          "لمكتب هندسي تعرض نوع الخدمة الكل و13 نوعاً واخرى مع مربع اختيار على يمين كل صف؛ والصف المحدد يصبح كحلياً.",
          "الكل يحدد ويلغي كل الأنواع المدرجة؛ ويقرأ الحقل المغلق عندها الكل.",
          "عند تحديد اخرى يظهر عنوان الخدمة ويبقى إضافة الخدمة معطلاً حتى يُملأ.",
          "إضافة الخدمة معطل حتى يُختار تخصص ونوع واحد على الأقل.",
          "بعد نجاح الحفظ تُغلق الشاشة فوراً وتظهر الخدمة الجديدة في الخدمات؛ ويبقى الزر معطلاً أثناء الحفظ فلا يضيفها ضغط ثانٍ مرتين. (لم تعد نافذة النجاح من فيجما تظهر هنا، بطلب QA.)",
          "الشركة التي لديها خدمة ترى التخصص باهتاً بلا سهم ولا تستطيع فتح القائمة.",
          "إضافة نوع موجود مسبقاً لدى الشركة لا تكرره.",
        ],
      },
      testScenarios: {
        en: [
          "As a new company: + → اضافة خدمة → مكتب هندسي → tick two types → إضافة الخدمة; reopen the form and check التخصص is locked.",
          "Tick اخرى, leave عنوان الخدمة empty (button disabled), then fill it and save.",
          "Pick a specialty other than مكتب هندسي and check only الكل and اخرى are offered.",
        ],
        ar: [
          "كشركة جديدة: + ← اضافة خدمة ← مكتب هندسي ← حدد نوعين ← إضافة الخدمة؛ أعد فتح النموذج وتحقق أن التخصص مقفل.",
          "حدد اخرى واترك عنوان الخدمة فارغاً (الزر معطل) ثم املأه واحفظ.",
          "اختر تخصصاً غير مكتب هندسي وتحقق أن المعروض الكل واخرى فقط.",
        ],
      },
      updatedIn: "fix/add-service-returns",
    },
    {
      id: "mobile-company-add-service-second-time",
      title: {
        en: "إضافة خدمة the second time: types already added are greyed and locked",
        ar: "إضافة خدمة للمرة الثانية: الأنواع المضافة مسبقاً باهتة ومقفلة",
      },
      priority: "P1",
      story: {
        en: "After a company's first service, opening إضافة خدمة again offered every service type as new: ticking one already added did nothing on save or failed with «هذه الخدمات مضافة مسبقاً», and the التخصص lock read the profile in the auth store, which could still be empty right after the first service. The form now loads the company's services (GET /users/profile/services through useMyCompanyServices). التخصص is locked from the specialty the server returns. In نوع الخدمة the types already added show ticked and greyed (#A0A0A0) and can't be pressed (Figma 8453:24047). الكل picks only the types still free, and turns greyed once none are left (for a specialty without a list, once the specialty itself was added). اخرى stays available, since each اخرى service has its own title. The checklist waits for the services to load before it opens. Opening إضافة خدمة again after a success shows the types just added as taken. The rows of both lists have a minimum height and a 24pt line height, so Cairo's lower strokes are no longer cut.",
        ar: "بعد أول خدمة للشركة كان فتح إضافة خدمة مرة أخرى يعرض كل أنواع الخدمة كأنها جديدة: تحديد نوع مضاف سابقاً لا يفعل شيئاً عند الحفظ أو يفشل برسالة «هذه الخدمات مضافة مسبقاً»، وكان قفل التخصص يقرأ الملف من مخزن الجلسة الذي قد يكون فارغاً بعد أول خدمة مباشرة. الآن يحمّل النموذج خدمات الشركة (GET /users/profile/services عبر useMyCompanyServices). يُقفل التخصص حسب التخصص الذي يعيده الخادم. وفي نوع الخدمة تظهر الأنواع المضافة مسبقاً محددة وباهتة (#A0A0A0) ولا يمكن الضغط عليها (Figma 8453:24047). الكل يحدد الأنواع المتبقية فقط، ويصبح باهتاً عندما لا يتبقى شيء (وللتخصص الذي لا قائمة له، بعد إضافة التخصص نفسه). وتبقى اخرى متاحة لأن لكل خدمة اخرى عنواناً خاصاً بها. ولا تُفتح القائمة قبل تحميل الخدمات. وبعد النجاح يعرض فتح إضافة خدمة مجدداً الأنواع المضافة للتو كمأخوذة. وصار لصفوف القائمتين ارتفاع أدنى وارتفاع سطر 24 نقطة، فلا تُقص أطراف حروف خط Cairo السفلية.",
      },
      acceptanceCriteria: {
        en: [
          "Second time: التخصص shows the company's specialty, greyed, with no list.",
          "The types added before are ticked, greyed and do nothing when pressed.",
          "الكل sends only the types not added yet.",
          "With every listed type added, الكل is greyed; اخرى with a title still adds a service.",
          "Opening إضافة خدمة again, the types just added show as taken.",
        ],
        ar: [
          "في المرة الثانية: يعرض التخصص تخصص الشركة باهتاً ودون قائمة.",
          "الأنواع المضافة سابقاً محددة وباهتة ولا تفعل شيئاً عند الضغط.",
          "الكل يرسل الأنواع غير المضافة فقط.",
          "عند إضافة كل الأنواع المدرجة يكون الكل باهتاً، وتبقى اخرى مع عنوان تضيف خدمة.",
          "عند فتح إضافة خدمة مجدداً تظهر الأنواع المضافة للتو كمأخوذة.",
        ],
      },
      testScenarios: {
        en: [
          "As a company with an active subscription, add مكتب هندسي with three types. You're back on الخدمات with the new service; open إضافة خدمة again: التخصص is locked and those three are greyed and ticked.",
          "Pick اخرى, write a title and add it; open the company page: the new service is listed.",
        ],
        ar: [
          "كشركة باشتراك نشط أضف مكتب هندسي بثلاثة أنواع. تعود إلى الخدمات مع الخدمة الجديدة؛ افتح إضافة خدمة مجدداً: التخصص مقفل والأنواع الثلاثة باهتة ومحددة.",
          "اختر اخرى واكتب عنواناً وأضفها، ثم افتح صفحة الشركة: تظهر الخدمة الجديدة.",
        ],
      },
      updatedIn: "fix/add-service-returns",
    },
    {
      id: "mobile-company-requests-status-views",
      title: {
        en: "Company الطلبات by status (Figma): card actions, تفاصيل الرد, اصدار فاتورة, انهاء الطلب",
        ar: "طلبات الشركة حسب الحالة (فيجما): أزرار البطاقة، وتفاصيل الرد، واصدار فاتورة، وانهاء الطلب",
      },
      priority: "P1",
      story: {
        en: "Each request card's buttons now follow its status: قيد الانتظار keeps الرد and التفاصيل; تم الرد and مرفوضة show only التفاصيل; مقبولة shows «ابدأ المحادثة» (opens the chat pinned to the request) and a red trash that, after «إزالة الطلب من قائمتك؟», takes the request off the company's lists. A request the company ended shows a «منتهي» chip. Under مرفوضة the list says «الطلبات المرفوضة تختفي بعد 30يوم». The reply sheet has three optional fields, «العرض يشمل», «العرض لا يشمل» and «ملاحظات», shown on تفاصيل الطلب as «تفاصيل الرد» (and to the client in the company's reply). On تفاصيل الطلب, قبول / رفض show only while pending; an accepted request shows «اصدار فاتورة» (opens the invoice with this client and request already picked) and «انهاء الطلب»; a rejected one has no ⋮. انهاء الطلب asks «هل انتهى التعامل مع العميل؟» (نعم، انتهى / لا، مازال مستمرًا), then the انهاء الطلب screen asks whether the service is done and, if so, where the final agreement was made (من خلال التطبيق / خارج التطبيق); تحديث الحالة stays off until answered. «لا» changes nothing; «نعم» ends the request, returns to the list and shows «تم إنهاء الطلب بنجاح. شكراً لمساعدتك في تحسين جودة المنصة.»",
        ar: "أصبحت أزرار بطاقة الطلب تتبع حالته: قيد الانتظار يبقى فيها الرد والتفاصيل؛ وتم الرد والمرفوضة تعرض التفاصيل فقط؛ والمقبولة تعرض «ابدأ المحادثة» (تفتح المحادثة المرتبطة بالطلب) وسلة حمراء تزيل الطلب من قوائم الشركة بعد «إزالة الطلب من قائمتك؟». والطلب الذي أنهته الشركة يظهر بشارة «منتهي». وتحت «مرفوضة» تقول القائمة «الطلبات المرفوضة تختفي بعد 30يوم». ونافذة الرد فيها ثلاثة حقول اختيارية: «العرض يشمل» و«العرض لا يشمل» و«ملاحظات»، تظهر في تفاصيل الطلب كـ«تفاصيل الرد» (وللعميل في رد الشركة). وفي تفاصيل الطلب يظهر قبول / رفض أثناء الانتظار فقط؛ والطلب المقبول يعرض «اصدار فاتورة» (تفتح الفاتورة مع اختيار هذا العميل والطلب) و«انهاء الطلب»؛ والمرفوض بلا ⋮. ويسأل «انهاء الطلب»: «هل انتهى التعامل مع العميل؟» (نعم، انتهى / لا، مازال مستمرًا)، ثم تسأل شاشة انهاء الطلب إن انتهت الخدمة، وإن انتهت فأين تم الاتفاق النهائي (من خلال التطبيق / خارج التطبيق)؛ ويبقى «تحديث الحالة» معطلاً حتى الإجابة. و«لا» لا يغيّر شيئاً؛ و«نعم» يُنهي الطلب ويعود للقائمة ويعرض «تم إنهاء الطلب بنجاح. شكراً لمساعدتك في تحسين جودة المنصة.»",
      },
      acceptanceCriteria: {
        en: [
          "Card buttons match the status; the trash asks first and removes the request.",
          "مرفوضة shows the 30-day note.",
          "تفاصيل الرد shows only the parts the reply has.",
          "اصدار فاتورة opens the invoice with the client filled in.",
          "انهاء الطلب › نعم › a place › تحديث الحالة: the request leaves مقبولة and the toast shows.",
        ],
        ar: [
          "أزرار البطاقة تطابق الحالة؛ والسلة تسأل أولاً ثم تزيل الطلب.",
          "«مرفوضة» تعرض ملاحظة الثلاثين يوماً.",
          "«تفاصيل الرد» تعرض الأجزاء الموجودة في الرد فقط.",
          "«اصدار فاتورة» تفتح الفاتورة مع تعبئة العميل.",
          "انهاء الطلب › نعم › مكان › تحديث الحالة: يخرج الطلب من «مقبولة» ويظهر الإشعار.",
        ],
      },
      testScenarios: {
        en: ["As a company, open an accepted request › انهاء الطلب › نعم، انتهى › نعم › خارج التطبيق › تحديث الحالة: back on the list with the toast; مقبولة no longer lists it, الكل shows it as منتهي."],
        ar: ["كشركة: افتح طلباً مقبولاً › انهاء الطلب › نعم، انتهى › نعم › خارج التطبيق › تحديث الحالة: العودة للقائمة مع الإشعار؛ ولم تعد «مقبولة» تعرضه، و«الكل» تعرضه كمنتهي."],
      },
      updatedIn: "feat/company-requests-status-views",
    },
    {
      id: "mobile-company-requests-figma",
      title: {
        en: "Company الطلبات (Figma): reply sheet, reject confirmation, ⋮ save / report, تصفية البحث, مرفوضة and المفضلة",
        ar: "طلبات الشركة (فيجما): نافذة الرد، وتأكيد الرفض، وقائمة ⋮ للحفظ والإبلاغ، وتصفية البحث، والمرفوضة والمفضلة",
      },
      priority: "P1",
      story: {
        en: "The company's requests tab follows its Figma frames. The chips are الكل, قيد الانتظار, مقبولة, تم الرد, مرفوضة and المفضلة (requests the company saved). «الرد» on a card opens الرد على العميل instead of a chat: the request in short with its status, then رسالة الى العميل and ملاحظات, both optional; ارسال الرد turns on once either has text, sends the company's offer, and shows «تم إرسال ردك بنجاح!» with حسنًا; the client is notified. A company without a running plan gets the usual subscribe prompt. The filter button opens تصفية البحث: التخصص, نوع الخدمة (of that specialty), نطاق السعر من / الى, and المحافظة + المنطقة; عرض النتائج stays off until something changes, إعادة التعيين clears it, and a dot shows on the button while filters apply. On تفاصيل الطلب, قبول and رفض ask in a sheet instead of a system alert («هل أنت متأكد من رفض هذا الطلب؟ لن يظهر مرة أخرى ضمن طلباتك.»); رفض is offered on public requests too and hides the request for this company only, then goes back; neither button shows once the request is accepted or rejected. ⋮ opens اضافة الى المفضلة (إزالة من المفضلة once saved) and الإبلاغ عن المستخدم, which reports the client with the usual reasons. العروض shows how many offers there are instead of the offer type, the client card no longer falls back to a made-up client, and a client with no rating or photo shows no stars and their initial. Tapping a REQUEST_REPLY notification opens the request.",
        ar: "تتبع تبويبة طلبات الشركة إطارات فيجما. الشرائح: الكل وقيد الانتظار ومقبولة وتم الرد ومرفوضة والمفضلة (الطلبات التي حفظتها الشركة). «الرد» على البطاقة يفتح «الرد على العميل» بدلاً من المحادثة: ملخص الطلب وحالته، ثم «رسالة الى العميل» و«ملاحظات» وكلاهما اختياري؛ ويتفعل «ارسال الرد» عند كتابة أي منهما، فيرسل عرض الشركة ويعرض «تم إرسال ردك بنجاح!» مع «حسنًا»، ويُشعر العميل. والشركة بلا باقة سارية ترى رسالة الاشتراك المعتادة. وزر التصفية يفتح «تصفية البحث»: التخصص، ونوع الخدمة (لذلك التخصص)، ونطاق السعر من / الى، والمحافظة + المنطقة؛ ويبقى «عرض النتائج» معطلاً حتى يتغير شيء، و«إعادة التعيين» تمسحها، وتظهر نقطة على الزر أثناء التصفية. وفي «تفاصيل الطلب» يسأل «قبول» و«رفض» في نافذة سفلية بدل تنبيه النظام («هل أنت متأكد من رفض هذا الطلب؟ لن يظهر مرة أخرى ضمن طلباتك.»)؛ و«رفض» متاح للطلبات العامة أيضاً ويخفي الطلب عن هذه الشركة فقط ثم يعود؛ ولا يظهر الزران بعد قبول الطلب أو رفضه. و⋮ تفتح «اضافة الى المفضلة» («إزالة من المفضلة» بعد الحفظ) و«الإبلاغ عن المستخدم» الذي يبلّغ عن العميل بالأسباب المعتادة. و«العروض» تعرض عدد العروض بدل نوع العرض، ولم تعد بطاقة العميل تعرض عميلاً مختلقاً، والعميل بلا تقييم أو صورة يظهر بلا نجوم وبالحرف الأول من اسمه. والضغط على إشعار REQUEST_REPLY يفتح الطلب.",
      },
      acceptanceCriteria: {
        en: [
          "الرد opens the sheet; ارسال الرد is off until a field has text; sending shows تم إرسال ردك بنجاح!.",
          "رفض on a public request → confirm → back; the request is gone from عامة and listed under مرفوضة.",
          "⋮ › اضافة الى المفضلة, then المفضلة lists the request; ⋮ now says إزالة من المفضلة.",
          "⋮ › الإبلاغ عن المستخدم sends a report on the client.",
          "تصفية البحث narrows the list; نوع الخدمة waits for التخصص; إعادة التعيين clears it.",
        ],
        ar: [
          "«الرد» يفتح النافذة؛ و«ارسال الرد» معطل حتى يُكتب في حقل؛ والإرسال يعرض «تم إرسال ردك بنجاح!».",
          "«رفض» على طلب عام ← تأكيد ← رجوع؛ ويختفي الطلب من «عامة» ويظهر تحت «مرفوضة».",
          "⋮ › «اضافة الى المفضلة» ثم «المفضلة» تعرض الطلب؛ وتصبح ⋮ «إزالة من المفضلة».",
          "⋮ › «الإبلاغ عن المستخدم» يرسل بلاغاً عن العميل.",
          "«تصفية البحث» تضيّق القائمة؛ و«نوع الخدمة» ينتظر «التخصص»؛ و«إعادة التعيين» تمسحها.",
        ],
      },
      testScenarios: {
        en: [
          "As a company: الطلبات › الرد › write only ملاحظات › ارسال الرد: success sheet; as the client, the bell shows the reply and opens the request.",
          "عامة › التفاصيل › رفض › تأكيد الرفض: back on the list without it; مرفوضة shows it.",
        ],
        ar: [
          "كشركة: الطلبات › الرد › اكتب الملاحظات فقط › ارسال الرد: نافذة النجاح؛ وكعميل يظهر الرد في الإشعارات ويفتح الطلب.",
          "عامة › التفاصيل › رفض › تأكيد الرفض: العودة للقائمة بدونه؛ و«مرفوضة» تعرضه.",
        ],
      },
      updatedIn: "feat/company-requests-figma",
    },
    {
      id: "mobile-edit-profile-hq-map",
      title: {
        en: "Edit profile: المقر الرئيسي picked on the map; مناطق تقديم الخدمة aligned right",
        ar: "تعديل الملف: المقر الرئيسي يُحدد على الخريطة؛ ومناطق تقديم الخدمة لليمين",
      },
      priority: "P2",
      story: {
        en: "المقر الرئيسي on company and office edit profile was a free text box. It now opens the map picker (MapPickerModal, as in sign-up): the picked address name is what's shown and saved in hqLocation, and for a company the point too (latitude / longitude, sent as text in the multipart body and turned into numbers by the API). The office field no longer starts on a made-up «السالمية». The مناطق تقديم الخدمة value sat on the left: its Text had textAlign 'right', which the app's forced RTL swaps to the left; it now uses the rtl writing direction only and starts on the right.",
        ar: "كان المقر الرئيسي في تعديل ملف الشركة والمكتب حقل نص حر. الآن يفتح منتقي الخريطة (MapPickerModal كما في التسجيل): اسم العنوان المختار هو ما يُعرض ويُحفظ في hqLocation، وللشركة النقطة أيضاً (latitude / longitude، تُرسل كنص في جسم multipart ويحولها الخادم إلى أرقام). ولم يعد حقل المكتب يبدأ بـ«السالمية» مختلقة. وكانت قيمة مناطق تقديم الخدمة على اليسار: كان للنص textAlign 'right' الذي يقلبه اتجاه التطبيق المفروض (RTL) إلى اليسار؛ الآن يستخدم اتجاه الكتابة rtl فقط ويبدأ من اليمين.",
      },
      acceptanceCriteria: {
        en: [
          "Tapping المقر الرئيسي opens the map; confirming a place shows its address name in the field.",
          "After saving, the company/office page and المزيد card show that address.",
          "مناطق تقديم الخدمة shows its value on the right.",
        ],
        ar: [
          "الضغط على المقر الرئيسي يفتح الخريطة، وتأكيد مكان يعرض اسم عنوانه في الحقل.",
          "بعد الحفظ تعرض صفحة الشركة/المكتب وبطاقة المزيد ذلك العنوان.",
          "مناطق تقديم الخدمة تعرض قيمتها على اليمين.",
        ],
      },
      testScenarios: {
        en: ["As a company: edit profile › المقر الرئيسي › pick a place › save: المزيد shows the address."],
        ar: ["كشركة: تعديل الملف › المقر الرئيسي › اختر مكاناً › احفظ: تعرض المزيد العنوان."],
      },
      updatedIn: "fix/edit-profile-hq-map",
    },
    {
      id: "mobile-company-location-about",
      title: {
        en: "Company location shows an address, not coordinates; نبذة is capped at 300 characters",
        ar: "موقع الشركة يظهر كعنوان لا كإحداثيات؛ والنبذة بحد أقصى 300 حرف",
      },
      priority: "P1",
      story: {
        en: "Company sign-up saved the map pin as \"lat,lng\" in hqLocation, so the المزيد card, edit profile (المقر الرئيسي) and public cards showed raw coordinates, and location search (which matches governorate and area names) couldn't find the company. Sign-up now saves the picked address name. Coordinates already saved are hidden: the card leaves the row out, edit profile opens المقر الرئيسي empty to be written, and the API's public company/office cards fall back to the service areas (readableLocation in the app and in common/utils/location.util on the API). نبذة عن الشركة / المكتب is capped at 300 characters in sign-up, both edit-profile screens (company edit shows a «x/300» counter) and every API DTO that takes it (400 above that). The المزيد card shows at most four lines of the bio, so older long ones stay a summary.",
        ar: "كان تسجيل الشركة يحفظ دبوس الخريطة كـ\"lat,lng\" في hqLocation، فتظهر الإحداثيات الخام في بطاقة المزيد وتعديل الملف (المقر الرئيسي) والبطاقات العامة، ولا يجد البحث بالموقع (الذي يطابق أسماء المحافظات والمناطق) الشركة. الآن يحفظ التسجيل اسم العنوان المختار. والإحداثيات المحفوظة سابقاً تُخفى: البطاقة تحذف السطر، وتعديل الملف يفتح المقر الرئيسي فارغاً ليُكتب، والبطاقات العامة في الواجهة الخلفية تعرض مناطق الخدمة بدلاً منها (readableLocation في التطبيق وcommon/utils/location.util في الخادم). ونبذة عن الشركة / المكتب بحد أقصى 300 حرف في التسجيل وشاشتي تعديل الملف (تعديل الشركة يعرض عدّاد «x/300») وكل DTO في الخادم يقبلها (400 إذا زادت). وبطاقة المزيد تعرض أربعة أسطر على الأكثر من النبذة، فتبقى النبذ الطويلة القديمة ملخصاً.",
      },
      acceptanceCriteria: {
        en: [
          "A company that signed up with a map pin shows its address name, never numbers.",
          "A company with coordinates already saved shows no location row on المزيد; edit profile's المقر الرئيسي opens empty.",
          "نبذة can't be typed past 300 characters in sign-up or edit profile; the company edit shows the count.",
          "The API refuses a bio longer than 300 characters.",
        ],
        ar: [
          "الشركة التي سجلت بدبوس خريطة تعرض اسم العنوان لا أرقاماً.",
          "الشركة المحفوظ لها إحداثيات لا يظهر لها سطر موقع في المزيد، والمقر الرئيسي في تعديل الملف يفتح فارغاً.",
          "لا يمكن كتابة أكثر من 300 حرف في النبذة عند التسجيل أو التعديل، وتعديل الشركة يعرض العدد.",
          "الخادم يرفض نبذة أطول من 300 حرف.",
        ],
      },
      testScenarios: {
        en: ["Sign up a company and pick its HQ on the map: المزيد shows the address. Edit profile › نبذة: typing stops at 300 and the counter reads 300/300."],
        ar: ["سجّل شركة واختر مقرها على الخريطة: تعرض المزيد العنوان. تعديل الملف › النبذة: تتوقف الكتابة عند 300 ويعرض العداد 300/300."],
      },
      updatedIn: "fix/company-card-location-about",
    },
    {
      id: "mobile-company-add-flows-figma",
      title: {
        en: "Company + sheet, add project and invoice wizard match the design",
        ar: "نافذة + للشركة وإضافة مشروع ومعالج الفاتورة مطابقة للتصميم",
      },
      priority: "P2",
      story: {
        en: "Visual pass on the company's three + flows. The إضافة جديد sheet, the اضافة بند and اضافة خصم sheets share one header (title on the right, close on the left) and the design's icons. The form screens share a centred header with the back arrow on the right. اصدار فاتورة: the 'ابحث عن عميل...' pill now sits under the header on step 1 and العميل is a plain field (typing over a picked client unlinks it); the progress label reads خطوة 2/1 then 2/2; on step 2 the columns are right-aligned, the totals box has labels on the right and amounts on the left; the review receipt lists label on the right and value on the left, with the company's specialty under its name and the warranty line only when months were entered. The three success sheets use the same green-rosette sheet sized to its content.",
        ar: "تحسين بصري لمسارات + الثلاثة للشركة. نافذة إضافة جديد ونافذتا اضافة بند واضافة خصم تشترك في رأس واحد (العنوان يميناً والإغلاق يساراً) وأيقونات التصميم. شاشات النماذج تشترك في رأس متوسط العنوان وسهم الرجوع يميناً. اصدار فاتورة: حقل 'ابحث عن عميل...' أصبح تحت الرأس في الخطوة 1 والعميل حقل عادي (الكتابة فوق عميل مختار تفك ارتباطه)؛ نص التقدم خطوة 2/1 ثم 2/2؛ في الخطوة 2 الأعمدة محاذاة يميناً وصندوق الإجمالي تسمياته يميناً ومبالغه يساراً؛ إيصال المراجعة يعرض التسمية يميناً والقيمة يساراً مع تخصص الشركة تحت اسمها وسطر الكفالة فقط عند إدخال الشهور. نوافذ النجاح الثلاث تستخدم النافذة نفسها بحجم محتواها.",
      },
      acceptanceCriteria: {
        en: [
          "+ opens إضافة جديد with اضافة خدمة (navy), اصدار فاتورة and اضافة مشروع لمعرض الأعمال; each opens its screen.",
          "Step 1 of اصدار فاتورة shows the search pill above the progress bar; picking a client fills العميل.",
          "On step 2 the delete icon is on the left of each row and 'اضافة بند' has its + on the right.",
          "In اضافة بند the quantity + is on the right and − on the left; الاجمالي follows price × quantity.",
          "The review shows كفالة الخدمة (ضمان) only when a warranty was entered.",
          "Add project still requires a title, a description and 1 to 3 photos before نشر المشروع enables.",
        ],
        ar: [
          "+ يفتح إضافة جديد وفيها اضافة خدمة (كحلي) واصدار فاتورة واضافة مشروع لمعرض الأعمال؛ وكل منها يفتح شاشته.",
          "الخطوة 1 من اصدار فاتورة تعرض حقل البحث فوق شريط التقدم؛ واختيار عميل يملأ العميل.",
          "في الخطوة 2 أيقونة الحذف يسار كل صف و'اضافة بند' علامة + فيه يميناً.",
          "في اضافة بند زر + يميناً و− يساراً؛ والاجمالي يتبع السعر × الكمية.",
          "المراجعة تعرض كفالة الخدمة (ضمان) فقط عند إدخال كفالة.",
          "إضافة مشروع ما زالت تتطلب عنواناً ووصفاً ومن 1 إلى 3 صور قبل تفعيل نشر المشروع.",
        ],
      },
      testScenarios: {
        en: [
          "Issue an invoice end to end with two items, a discount and a 3-month warranty; check each step against the design.",
          "Publish a portfolio project with three photos.",
        ],
        ar: [
          "أصدر فاتورة كاملة ببندين وخصم وكفالة 3 شهور؛ وقارن كل خطوة بالتصميم.",
          "انشر مشروعاً في معرض الأعمال بثلاث صور.",
        ],
      },
      updatedIn: "feat/company-add-flows-figma",
    },
    {
      id: "mobile-company-edit-profile-figma",
      title: {
        en: "Company Edit Profile screen matches Figma 4410:159865 & 4410:162275 with real data and neutral placeholders",
        ar: "شاشة تعديل الملف الشخصي للشركة تطابق فيجما 4410:159865 و 4410:162275 ببيانات حقيقية وم placeholders محايدة",
      },
      priority: "P1",
      endUserStory: {
        en: "As a company user, I want a dedicated edit profile screen with sections for company info and commercial licence upload, so that I can keep my company details accurate and verify my account.",
        ar: "بصفتي مستخدم شركة، أريد شاشة تعديل ملف شخصي مخصصة مع أقسام لمعلومات الشركة ورفع السجل التجاري، حتى أُبقي بيانات شركتي دقيقة وأوثق حسابي.",
      },
      story: {
        en: "Implements Figma nodes 4410:159865 (disabled save) and 4410:162275 (active save): header with back button and title ('تعديل الملف الشخصي'); logo upload with camera button; section 'عن الشركة' (name, email, phone with +965, whatsapp with +965, HQ location with pin, service areas selector, about textarea, working hours with calendar icon); section 'الرخصة' (activity selector, licence number, expiry date with date picker, licence image dropzone with 'صورة الرخصة تؤهلك لتوثيق حسابك'); and sticky bottom 'حفظ التغييرات' button. Fields initialize from real identity data only — design-sample values (fake licence number/expiry, sample bio) were removed and replaced with neutral placeholders. The save is fully wired: a changed phone is proven with an SMS code and a new email with an emailed code BEFORE anything saves (the same rule as the individual edit-profile); user fields then go to PATCH /users/profile and company/licence fields (with any picked logo/licence files) go to PATCH /identities/:id as multipart — the profile endpoint rejects unknown properties with a 400, so licence fields must never go there.",
        ar: "تطبيق تصميمي فيجما 4410:159865 (حفظ معطل) و 4410:162275 (حفظ نشط): الترويسة مع زر الرجوع والعنوان ('تعديل الملف الشخصي')؛ رفع الشعار مع زر الكاميرا؛ قسم 'عن الشركة' (الاسم، البريد، الهاتف مع +965، الواتساب مع +965، المقر الرئيسي مع أيقونة الموقع، محدد مناطق الخدمة، نبذة، ومواعيد العمل بأيقونة التقويم)؛ قسم 'الرخصة' (محدد النشاط، رقم الرخصة، تاريخ الانتهاء مع محدد التاريخ، منطقة رفع صورة الرخصة مع عبارة 'صورة الرخصة تؤهلك لتوثيق حسابك')؛ وزر 'حفظ التغييرات' الثابت في الأسفل. تُهيأ الحقول من بيانات الهوية الحقيقية فقط — أُزيلت القيم النموذجية (رقم/تاريخ رخصة وهمي، نبذة تجريبية) واستُبدلت بم placeholders محايدة. الحفظ موصول بالكامل: رقم الهاتف الجديد يُثبت برمز SMS والبريد الجديد برمز مُرسل قبل حفظ أي شيء (نفس قاعدة شاشة تعديل الفرد)؛ ثم تُرسل حقول المستخدم إلى PATCH /users/profile وتُرسل حقول الشركة/الرخصة (مع ملفات الشعار/الرخصة المختارة) إلى PATCH /identities/:id كـ multipart — نقطة الملف الشخصي ترفض الخصائص غير المعروفة بخطأ 400، فلا يجوز إرسال حقول الرخصة إليها أبداً.",
      },
      acceptanceCriteria: {
        en: [
          "Empty fields show neutral Arabic placeholders (#979797) — never the design's sample data.",
          "'حفظ التغييرات' is disabled (grey #A6A6A6) when pristine and active (#15304D) once anything changes.",
          "A changed phone opens the SMS code sheet (request to /users/account/phone/request-otp with the +965 number) and nothing saves until the code verifies; a new email surfaces 'ارسال رمز التحقق' and saving is blocked with an alert until its code verifies.",
          "Saving calls PATCH /users/profile with user fields only (no licence fields) and PATCH /identities/:id as multipart with the changed company/licence fields and any picked logo/licence files.",
          "PATCH /identities/:id accepts multipart (logo, license) like POST /identities/company; uploaded files land in company-logos/company-licenses and a failed write deletes them.",
          "Unit tests in CompanyEditProfile.spec.tsx and identities.service.spec.tsx pass.",
        ],
        ar: [
          "الحقول الفارغة تعرض placeholders عربية محايدة (#979797) — وليس بيانات التصميم النموذجية أبداً.",
          "'حفظ التغييرات' معطل (رمادي #A6A6A6) عند عدم التغيير ونشط (#15304D) عند تعديل أي حقل.",
          "تغيير رقم الهاتف يفتح نافذة رمز SMS (طلب إلى /users/account/phone/request-otp بالرقم +965) ولا يُحفظ شيء حتى التحقق؛ والبريد الجديد يظهر رابط 'ارسال رمز التحقق' ويُمنع الحفظ بتنبيه حتى التحقق برمزه.",
          "الحفظ يستدعي PATCH /users/profile بحقول المستخدم فقط (بدون حقول الرخصة) و PATCH /identities/:id كـ multipart بحقول الشركة/الرخصة المتغيرة وملفات الشعار/الرخصة المختارة.",
          "نقطة PATCH /identities/:id تقبل multipart (logo، license) مثل POST /identities/company؛ وتُرفع الملفات إلى company-logos/company-licenses وتُحذف إذا فشل الحفظ.",
          "نجاح اختبارات الوحدة في CompanyEditProfile.spec.tsx و identities.service.spec.tsx.",
        ],
      },
      testScenarios: {
        en: [
          "Open /company-edit-profile for a company with empty licence fields — placeholders show and save is disabled.",
          "Change the licence number and save — the profile PATCH carries no licence fields and /identities/:id receives the change.",
          "Change the phone number and save — the SMS sheet opens first; enter the code and the save completes.",
          "Change the email and save — blocked with an alert until 'ارسال رمز التحقق' + code.",
          "Attach a new logo/licence image and save — the files land on the identity; a forced write failure removes them from storage.",
        ],
        ar: [
          "افتح /company-edit-profile لشركة بحقول رخصة فارغة — تظهر placeholders ويكون الحفظ معطلاً.",
          "غيّر رقم الرخصة واحفظ — لا تحمل استدعاء الملف الشخصي حقول الرخصة، وتستقبلها نقطة /identities/:id.",
          "غيّر رقم الهاتف واحفظ — تُفتح نافذة رمز SMS أولاً؛ أدخل الرمز فيكتمل الحفظ.",
          "غيّر البريد الإلكتروني واحفظ — يُمنع الحفظ بتنبيه حتى 'ارسال رمز التحقق' + الرمز.",
          "أرفق شعاراً/صورة رخصة جديدة واحفظ — تصل الملفات إلى الهوية؛ وعند إخفاق الكتابة يُحذفان من التخزين.",
        ],
      },
      updatedIn: "feat/company-more-edit-profile",
    },
    {
      id: "mobile-company-home-figma-layout",
      title: {
        en: "Company home: layout, figures and cards as in the design",
        ar: "رئيسية الشركة: التخطيط والأرقام والبطاقات كما في التصميم",
      },
      priority: "P1",
      story: {
        en: "The company home now follows its Figma frames. Header: the home pill alone (see mobile-business-home-pill); the greeting, name, bell and story row are gone. Four figures: خدمات نشطة, طلبات خاصة (requests sent to the company in the last 7 days), طلبات مقبولة and الرسائل الجديدة (unread messages). Under them at most one card: an overdue invoice notice, the trial countdown, 'استعرض الباقات' for a company without a plan, or 'اضافة خدمة' for a subscribed company without services; a company with a plan and services sees none. Then طلبات خاصة بالشركة and طلبات عامة as sideways lists of real requests (they were sample data before), up to five each; a list with no requests is not shown. The الخدمات, ads and latest conversations sections are no longer on the home.",
        ar: "أصبحت رئيسية الشركة مطابقة لتصميم Figma. الرأس: كبسولة الصورة وحدها (راجع mobile-business-home-pill)؛ وأزيلت التحية والاسم والجرس وشريط القصص. أربعة أرقام: خدمات نشطة، طلبات خاصة (الطلبات المرسلة للشركة خلال آخر 7 أيام)، طلبات مقبولة، الرسائل الجديدة (الرسائل غير المقروءة). تحتها بطاقة واحدة على الأكثر: تنبيه فاتورة متأخرة، أو عدّاد النسخة التجريبية، أو 'استعرض الباقات' لشركة بلا باقة، أو 'اضافة خدمة' لشركة مشتركة بلا خدمات؛ والشركة التي لديها باقة وخدمات لا ترى أي بطاقة. ثم طلبات خاصة بالشركة وطلبات عامة كقائمتين أفقيتين من طلبات حقيقية (كانت بيانات تجريبية)، حتى خمسة في كل قائمة؛ والقائمة بلا طلبات لا تظهر. لم تعد أقسام الخدمات والإعلانات وآخر المحادثات في الرئيسية.",
      },
      acceptanceCriteria: {
        en: [
          "The header is the home pill alone, as in mobile-business-home-pill.",
          "طلبات خاصة shows 'N هذا الأسبوع' for requests received in the last 7 days, or 0.",
          "A company without a plan sees the grey card with the 'استعرض الباقات' button; one with a plan but no services sees 'اضافة خدمة', which opens the add-service screen.",
          "A company with a plan and services sees no card between the figures and the requests.",
          "طلبات خاصة بالشركة is hidden when the company has received no direct requests.",
          "Each card shows title, client, area, budget ('لم يحدد' when none), two lines of description and the attachments count; the dark button is on the right and التفاصيل on the left.",
          "Private cards carry their status tag and 'الرد'; public cards carry 'مناسبة لك' and 'ارسال عرض'. Both open a chat with the client; التفاصيل opens the request.",
        ],
        ar: [
          "الرأس هو كبسولة الصورة وحدها، كما في mobile-business-home-pill.",
          "طلبات خاصة تعرض 'N هذا الأسبوع' للطلبات الواردة خلال آخر 7 أيام، أو 0.",
          "الشركة بلا باقة ترى البطاقة الرمادية بزر 'استعرض الباقات'؛ والتي لديها باقة بلا خدمات ترى 'اضافة خدمة' ويفتح شاشة إضافة خدمة.",
          "الشركة التي لديها باقة وخدمات لا ترى بطاقة بين الأرقام والطلبات.",
          "يختفي قسم طلبات خاصة بالشركة إذا لم تستقبل الشركة طلبات مباشرة.",
          "تعرض كل بطاقة العنوان والعميل والمنطقة والميزانية ('لم يحدد' عند غيابها) وسطرين من الوصف وعدد المرفقات؛ الزر الداكن على اليمين والتفاصيل على اليسار.",
          "بطاقات الطلبات الخاصة تحمل وسم الحالة و'الرد'؛ والعامة تحمل 'مناسبة لك' و'ارسال عرض'. كلاهما يفتح محادثة مع العميل؛ والتفاصيل تفتح الطلب.",
        ],
      },
      testScenarios: {
        en: [
          "Sign in as a company with a plan, services and requests: no card, both lists shown.",
          "Sign in as a new company with no plan: the 'استعرض الباقات' card and only طلبات عامة.",
          "Send the company a quote request from an individual account, then pull to refresh the home: it appears under طلبات خاصة بالشركة and the طلبات خاصة figure goes up.",
        ],
        ar: [
          "سجّل الدخول كشركة لديها باقة وخدمات وطلبات: لا بطاقة وتظهر القائمتان.",
          "سجّل الدخول كشركة جديدة بلا باقة: بطاقة 'استعرض الباقات' وطلبات عامة فقط.",
          "أرسل للشركة طلب عرض سعر من حساب فرد ثم اسحب لتحديث الرئيسية: يظهر تحت طلبات خاصة بالشركة ويزيد رقم طلبات خاصة.",
        ],
      },
      updatedIn: "feat/avatar-pill-idle-state",
    },
    {
      id: "mobile-company-requests",
      title: {
        en: "Company Requests list real requests, and nothing while under review",
        ar: "طلبات الشركة تعرض طلبات حقيقية، ولا شيء أثناء المراجعة",
      },
      priority: "P0",
      story: {
        en: "Verify company-requests.tsx loads GET /company-requests/me (directed and public requests) with its filters, lets the company open a request, accept it and mark it responded. A company still under review gets an empty list (see api-persona-rules).",
        ar: "تحقق من أن company-requests.tsx يحمّل GET /company-requests/me (الطلبات الموجهة والعامة) مع الفلاتر، ويسمح للشركة بفتح الطلب وقبوله وتعليمه كتم الرد. الشركة قيد المراجعة تحصل على قائمة فارغة (راجع api-persona-rules).",
      },
      acceptanceCriteria: {
        en: [
          "A request sent to the company appears under its filter; accepting it moves it to accepted.",
          "Accepting a public request another company already took is refused.",
          "A pending company sees no requests at all.",
          "A quote request sent to the company tells it: «طلب عرض سعر جديد» in the bell and as a push; tapping it opens the request as the company, even from another profile.",
        ],
        ar: [
          "الطلب المرسل للشركة يظهر تحت الفلتر المناسب؛ وقبوله ينقله إلى المقبولة.",
          "قبول طلب عام أخذته شركة أخرى يُرفض.",
          "الشركة قيد المراجعة لا ترى أي طلبات.",
          "طلب عرض سعر يُرسل إلى الشركة يُبلغها: إشعار «طلب عرض سعر جديد» في الجرس وإشعار فوري؛ والضغط عليه يفتح الطلب كملف الشركة حتى لو كان المستخدم على ملف آخر.",
        ],
      },
      testScenarios: {
        en: [
          "From an individual account send a quote request to an approved company; accept it from the company.",
          "As an individual, send the company a quote request (with the company on its owner's individual profile, or the app closed) — «طلب عرض سعر جديد» arrives as a push and in the bell; tapping it switches to the company profile and opens the request.",
        ],
        ar: [
          "من حساب فرد أرسل طلب عرض سعر لشركة معتمدة؛ ثم اقبله من الشركة.",
          "اطلب عرض سعر من الشركة كفرد (وصاحب الشركة على ملفه الفردي، أو التطبيق مغلق) — يصل «طلب عرض سعر جديد» بإشعار؛ والضغط عليه يبدّل إلى ملف الشركة ويفتح الطلب.",
        ],
      },
      updatedIn: "fix/request-received-notification",
    },
    {
      id: "mobile-company-add-tab-empty",
      title: {
        en: "Company '+' tab renders a completely blank screen (not even a redirect)",
        ar: "تبويب '+' للشركة يعرض شاشة فارغة تماماً (بلا حتى إعادة توجيه)",
      },
      priority: "P2",
      endUserStory: {
        en: "As a company user, I want a clear '+' action to create a new listing, service, or offer, so that I have an obvious way to add new content to my profile.",
        ar: "بصفتي مستخدم شركة، أريد إجراء '+' واضح لإنشاء إعلان أو خدمة أو عرض جديد، حتى تكون لدي طريقة واضحة لإضافة محتوى جديد إلى ملفي الشخصي.",
      },
      story: {
        en: "Flag that (company)/add.tsx is a literal `return <View />;` — a blank screen with no content, no redirect, and no action sheet — unlike the individual role's '+' button, which opens a real action sheet (Add Ad / Add Alert / Request Quote per docs/flows/guest-flow.md). If a company user ever taps '+' once the gate lifts, don't mistake this genuinely blank screen for a rendering bug — it is the current implementation as written.",
        ar: "لاحظ أن (company)/add.tsx هو حرفياً `return <View />;` — شاشة فارغة بلا محتوى ولا إعادة توجيه ولا شاشة إجراءات — بخلاف زر '+' لدور الفرد الذي يفتح شاشة إجراءات حقيقية (إضافة إعلان / إضافة تنبيه / طلب عرض سعر حسب docs/flows/guest-flow.md). إذا ضغط مستخدم شركة على '+' بمجرد رفع القفل، لا تفترض أن الشاشة الفارغة تماماً خطأ في العرض — فهي التنفيذ الحالي كما هو مكتوب فعلياً.",
      },
      acceptanceCriteria: {
        en: [
          "Tapping the '+' tab as a Company identity renders a blank screen with no visible content or action.",
          "Nothing crashes and no console error is thrown — it's empty, not unstable.",
          "This must be revisited before the gate lifts — shipping a genuinely blank tab to real company users would be a real regression, not just a documentation footnote.",
        ],
        ar: [
          "الضغط على تبويب '+' كهوية شركة يعرض شاشة فارغة دون أي محتوى أو إجراء مرئي.",
          "لا يحدث أي تعطّل ولا خطأ console — الشاشة فارغة فقط، لا غير مستقرة.",
          "يجب مراجعة هذا قبل رفع القفل — نشر تبويب فارغ تماماً لمستخدمي شركات حقيقيين سيكون تراجعاً فعلياً، لا مجرد ملاحظة توثيقية.",
        ],
      },
      testScenarios: {
        en: [
          "Tap the '+' tab as a Company identity and confirm literally nothing renders beyond a blank screen.",
          "Compare directly against the Individual role's '+' action sheet to make the gap concrete for a ticket.",
          "Repeat for Office (see mobile-office-add-tab-empty) since (office)/add.tsx has the identical empty stub.",
        ],
        ar: [
          "اضغط تبويب '+' كهوية شركة وتأكد أنه لا يُعرض حرفياً أي شيء عدا شاشة فارغة.",
          "قارن مباشرة بشاشة إجراءات '+' الخاصة بدور الفرد لتوضيح الفجوة بشكل ملموس عند فتح تذكرة.",
          "كرر الاختبار للمكتب العقاري (راجع mobile-office-add-tab-empty) لأن (office)/add.tsx يحتوي نفس النموذج الفارغ تماماً.",
        ],
      },
      updatedIn: "feat/docs-platform",
    },
    {
      id: "mobile-company-invoices-browse-plans",
      title: {
        en: "Company الفواتير: «استعرض الباقات» opens the company packages",
        ar: "الفواتير للشركة: «استعرض الباقات» يفتح باقات الشركات",
      },
      priority: "P1",
      story: {
        en: "On a company's More → الفواتير with no invoices, «استعرض الباقات» opens the company packages (company-plans). The screen is shared, and the button always went to the individual packages (/plans). Individuals and offices still go to /plans.",
        ar: "في المزيد ← الفواتير لحساب شركة بلا فواتير، يفتح «استعرض الباقات» باقات الشركات (company-plans). فالشاشة مشتركة وكان الزر يذهب دائماً إلى باقات الأفراد (/plans). ويبقى الأفراد والمكاتب على /plans.",
      },
      acceptanceCriteria: {
        en: [
          "As a company with no invoices, «استعرض الباقات» opens the same screen as More → الباقات.",
          "As an individual or an office, it still opens /plans.",
        ],
        ar: [
          "كشركة بلا فواتير، يفتح «استعرض الباقات» الشاشة نفسها التي يفتحها المزيد ← الباقات.",
          "كفرد أو مكتب، يبقى يفتح /plans.",
        ],
      },
      testScenarios: {
        en: [
          "Log in as a company with no invoices: More → الفواتير → استعرض الباقات shows the company packages.",
          "Switch to the account's individual profile and repeat: the individual packages show.",
        ],
        ar: [
          "سجل الدخول كشركة بلا فواتير: المزيد ← الفواتير ← استعرض الباقات يعرض باقات الشركات.",
          "بدّل إلى الملف الفردي للحساب وكرر: تظهر باقات الأفراد.",
        ],
      },
      updatedIn: "fix/company-invoices-plans",
    },
    {
      id: "mobile-company-service-invoices",
      title: {
        en: "Company فواتير الخدمات: issue to a client from an accepted request, track and mark paid",
        ar: "فواتير الخدمات للشركة: الإصدار لعميل من طلب مقبول والمتابعة وتأكيد الدفع",
      },
      priority: "P1",
      story: {
        en: "Verify company More → فواتير الخدمات opens the list of invoices the company issued (same list, search, sort and details as the client) with '+ فاتورة جديدة'. In اصدار فاتورة the العميل pill ('ابحث عن عميل...') opens a bottom sheet listing the company's accepted requests (client name and request title): picking one sends the invoice to that client's account; typing a name instead is allowed but warns 'لن تصل الفاتورة لحساب العميل في التطبيق'. The receipt review shows the optional كفالة الخدمة (ضمان) months row when set. After sending, the success sheet's 'عرض الفواتير' opens the invoices list. In the details sheet the company has تحميل / مشاركة and 'تم الدفع' (until paid), which records the payment date and notifies the client.",
        ar: "تحقق من أن المزيد للشركة ← فواتير الخدمات يفتح قائمة الفواتير التي أصدرتها (نفس القائمة والبحث والترتيب والتفاصيل كالعميل) مع '+ فاتورة جديدة'. في اصدار فاتورة يفتح حقل العميل ('ابحث عن عميل...') نافذة سفلية تعرض الطلبات المقبولة للشركة (اسم العميل وعنوان الطلب): اختيار أحدها يرسل الفاتورة لحساب ذلك العميل؛ ويمكن كتابة اسم بدلاً من ذلك مع تنبيه 'لن تصل الفاتورة لحساب العميل في التطبيق'. تعرض شاشة المراجعة سطر كفالة الخدمة (ضمان) بالشهور عند إدخاله. بعد الإرسال يفتح زر 'عرض الفواتير' في نافذة النجاح قائمة الفواتير. في نافذة التفاصيل لدى الشركة تحميل / مشاركة و'تم الدفع' (حتى الدفع)، الذي يسجّل تاريخ الدفع ويُشعر العميل.",
      },
      acceptanceCriteria: {
        en: [
          "The العميل pill opens a bottom sheet listing only the company's accepted requests; with none, a hint explains it.",
          "An invoice from a picked request appears in that client's فواتير الخدمات; a typed-name one doesn't.",
          "The review receipt shows the كفالة الخدمة (ضمان) months row only when it was filled in.",
          "'عرض الفواتير' on the success sheet opens the company's فواتير الخدمات list.",
          "The card shows who it was billed to (service • client).",
          "'تم الدفع' disappears after use and the card shows 'تم الدفع في'.",
          "The company can't delete issued invoices (no حذف).",
          "اضافة بند: the sheet rises above the keyboard while typing the name or price, so الكمية, الاجمالي and اضافة stay reachable; it settles back when the keyboard closes.",
        ],
        ar: [
          "يفتح حقل العميل نافذة سفلية تعرض فقط الطلبات المقبولة للشركة؛ وإن لم توجد يظهر تلميح يشرح ذلك.",
          "الفاتورة من طلب مختار تظهر في فواتير الخدمات لذلك العميل؛ والمكتوبة باسم لا تظهر.",
          "تعرض شاشة المراجعة سطر كفالة الخدمة (ضمان) بالشهور فقط عند إدخاله.",
          "'عرض الفواتير' في نافذة النجاح تفتح قائمة فواتير الخدمات للشركة.",
          "البطاقة تعرض لمن صدرت (الخدمة • العميل).",
          "'تم الدفع' يختفي بعد استخدامه وتعرض البطاقة 'تم الدفع في'.",
          "لا يمكن للشركة حذف الفواتير الصادرة (لا يوجد حذف).",
          "اضافة بند: ترتفع النافذة فوق لوحة المفاتيح أثناء كتابة الاسم أو السعر، فتبقى الكمية والاجمالي وزر اضافة في المتناول؛ وتعود لمكانها عند إغلاق لوحة المفاتيح.",
        ],
      },
      testScenarios: {
        en: [
          "Accept a request, then + فاتورة جديدة: tap the العميل pill, pick the client from the sheet, add items, review (warranty row shows if months were entered) and send.",
          "Issue one more with a typed name — the warning shows; it's listed for the company only.",
          "After sending, tap عرض الفواتير — the invoices list opens.",
          "Open the first invoice and tap تم الدفع — the button goes away and the client is notified.",
        ],
        ar: [
          "اقبل طلباً ثم + فاتورة جديدة: اضغط حقل العميل واختر العميل من النافذة، أضف البنود، راجع (يظهر سطر الكفالة إذا أُدخلت الشهور) وأرسل.",
          "أصدر فاتورة أخرى باسم مكتوب — يظهر التنبيه؛ وتظهر للشركة فقط.",
          "بعد الإرسال اضغط عرض الفواتير — تُفتح قائمة الفواتير.",
          "افتح الفاتورة الأولى واضغط تم الدفع — يختفي الزر ويُشعَر العميل.",
        ],
      },
      updatedIn: "fix/invoice-item-sheet-keyboard",
    },
    {
      id: "mobile-company-subscription-plans",
      title: {
        en: "Company plans: subscription periods, bought in the app on Android only",
        ar: "باقات الشركات: فترات اشتراك تُشترى من التطبيق في أندرويد فقط",
      },
      priority: "P1",
      story: {
        en: "الباقات in a company's More menu opens the company plans, not the individual ad packages. Three plans come from the API (ثلاث شهور 35, 6 شهور 60, السنوية 100 دينار كويتي), each listing what a subscription includes; a plan with a badge (الأكثر طلبا) has the orange border and tag, and the plan the company is on shows 'باقتك الحالية' with a grey disabled button. Tapping اشترك الان on Android opens the payment gateway and returns to this screen. On iOS the plans are shown without prices or a subscribe button, with one line saying that subscribing or renewing isn't possible in the app and, while covered, the date the subscription runs until; the app never says where else to subscribe (App Store rules). A company starts on a 30-day free trial. Without a running subscription or trial, adding a service or project, answering a request and issuing an invoice show 'اشترك للمتابعة' with a button to the plans (on iOS the prompt reads 'انتهت باقة شركتك' and the home banner drops its subscribe wording).",
        ar: "خيار الباقات في قائمة المزيد للشركة يفتح باقات الشركات لا باقات إعلانات الأفراد. تأتي ثلاث باقات من الخادم (ثلاث شهور 35، 6 شهور 60، السنوية 100 دينار كويتي) وكل منها يعرض ما يشمله الاشتراك؛ الباقة التي لها شارة (الأكثر طلبا) لها إطار وشارة برتقاليان، والباقة الحالية للشركة تعرض 'باقتك الحالية' مع زر رمادي معطل. الضغط على اشترك الان في أندرويد يفتح بوابة الدفع ثم يعود إلى هذه الشاشة. في iOS تُعرض الباقات بلا أسعار ولا زر اشتراك، مع سطر واحد يفيد بأنه لا يمكن الاشتراك أو التجديد من داخل التطبيق، وتاريخ انتهاء الاشتراك ما دام سارياً؛ ولا يذكر التطبيق أين يمكن الاشتراك (قواعد متجر التطبيقات). تبدأ الشركة بفترة تجريبية مجانية 30 يوماً. وبدون اشتراك أو فترة تجريبية سارية، إضافة خدمة أو مشروع والرد على طلب وإصدار فاتورة تُظهر 'اشترك للمتابعة' مع زر يفتح الباقات (وفي iOS نص التنبيه 'انتهت باقة شركتك' ولا تذكر لافتة الرئيسية الاشتراك).",
      },
      acceptanceCriteria: {
        en: [
          "More > الباقات for a company opens the company plans screen with the three plans, prices and feature lists from GET /company-plans.",
          "السنوية has the orange border and the 'الأكثر طلبا' tag.",
          "On a trial no plan carries 'باقتك الحالية'; after paying, the paid plan carries it and its button is grey and disabled.",
          "Android: اشترك الان opens the payment page; after a successful payment the app shows the success message and returns to the plans with the plan marked current.",
          "iOS: no prices and no اشترك الان button; the line 'لا يمكن الاشتراك أو تجديد الباقة من داخل التطبيق.' shows, with 'اشتراكك الحالي سارٍ حتى <date>' while covered. No text mentions a website or browser, and no payment request is made.",
          "Buying another plan while subscribed adds its period after the current end date.",
          "With an expired subscription, adding a service, adding a project, answering a request and creating an invoice show 'اشترك للمتابعة' on Android and 'انتهت باقة شركتك' on iOS, where neither the prompt nor the home banner asks the company to subscribe; 'عرض الباقات' opens the plans.",
          "The company home shows the trial countdown during the trial and the 'استعرض الباقات' card with no subscription; both open the company plans.",
        ],
        ar: [
          "المزيد > الباقات للشركة يفتح شاشة باقات الشركات بالباقات الثلاث وأسعارها ومزاياها من GET /company-plans.",
          "باقة السنوية لها الإطار البرتقالي وشارة 'الأكثر طلبا'.",
          "في الفترة التجريبية لا تحمل أي باقة 'باقتك الحالية'؛ وبعد الدفع تحملها الباقة المدفوعة وزرها رمادي معطل.",
          "أندرويد: اشترك الان يفتح صفحة الدفع؛ وبعد نجاح الدفع تظهر رسالة النجاح ويعود التطبيق إلى الباقات مع تمييز الباقة الحالية.",
          "iOS: بلا أسعار وبلا زر اشترك الان؛ يظهر السطر 'لا يمكن الاشتراك أو تجديد الباقة من داخل التطبيق.' مع 'اشتراكك الحالي سارٍ حتى <التاريخ>' ما دام الاشتراك سارياً. ولا يذكر أي نص موقعاً أو متصفحاً، ولا يُرسل أي طلب دفع.",
          "شراء باقة أخرى أثناء الاشتراك يضيف مدتها بعد تاريخ الانتهاء الحالي.",
          "مع اشتراك منتهٍ، إضافة خدمة وإضافة مشروع والرد على طلب وإنشاء فاتورة تعرض 'اشترك للمتابعة' في أندرويد و'انتهت باقة شركتك' في iOS حيث لا يطلب التنبيه ولا لافتة الرئيسية من الشركة الاشتراك؛ و'عرض الباقات' يفتح الباقات.",
          "رئيسية الشركة تعرض عدّاد الفترة التجريبية خلالها وبطاقة 'استعرض الباقات' بلا اشتراك؛ وكلاهما يفتح باقات الشركات.",
        ],
      },
      testScenarios: {
        en: [
          "As a company on Android, subscribe to ثلاث شهور with a test card: back on the plans, ثلاث شهور shows 'باقتك الحالية'.",
          "As the same company, subscribe to السنوية: the tag moves to السنوية and the end date is the old end date plus 12 months.",
          "On an iPhone open الباقات: plan names and features only, the cannot-subscribe-in-app line, and the current plan tag for a subscribed company.",
          "With an expired company, try إضافة خدمة: 'اشترك للمتابعة' shows; 'عرض الباقات' opens the plans.",
        ],
        ar: [
          "كشركة على أندرويد، اشترك في ثلاث شهور ببطاقة اختبار: عند العودة تحمل ثلاث شهور 'باقتك الحالية'.",
          "بالشركة نفسها اشترك في السنوية: تنتقل الشارة إلى السنوية وتاريخ الانتهاء هو القديم زائد 12 شهراً.",
          "على آيفون افتح الباقات: أسماء الباقات ومزاياها فقط، وسطر تعذر الاشتراك من التطبيق، وشارة الباقة الحالية للشركة المشتركة.",
          "بشركة منتهية الاشتراك جرّب إضافة خدمة: تظهر 'اشترك للمتابعة'؛ و'عرض الباقات' يفتح الباقات.",
        ],
      },
      figmaFrameUrls: [
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=4410-170162", label: { en: "Plans", ar: "الباقات" } },
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=8601-131497", label: { en: "Current plan", ar: "الباقة الحالية" } },
      ],
      updatedIn: "feat/company-subscriptions, feat/landing-home-figma",
    },
    {
      id: "mobile-company-account-balance",
      title: {
        en: "Company account balance: trial, current plan, expired plan and plan history",
        ar: "رصيد حساب الشركة: الفترة التجريبية والباقة الحالية والباقة المنتهية وسجل الباقات",
      },
      priority: "P1",
      story: {
        en: "رصيد الحساب in a company's More menu opens the company's own balance screen, not the individual ad-credits one. It shows one of four states from the company's subscription. Trial: a notice with the days left and the end date, and the 'حافظ على نمو شركتك' card with استعرض الباقات. Trial ended with no plan ever bought: a red-outlined 'انتهت الفترة التجريبية.' notice and the same card. Running plan: the 'الباقة الحالية' card with the plan name, price and end date, a تفاصيل toggle that expands the plan's features, and سجل الباقات with عرض الكل; a subscribed company with no services also sees the green 'لديك رصيد متاح ابدأ باضافة أول خدماتك.' line. Expired plan: an amber line, the card tagged منتهية with استعرض الباقات and تجديد الباقة, and the history. On iOS there is no تجديد الباقة button and the purchase wording is left out.",
        ar: "خيار رصيد الحساب في قائمة المزيد للشركة يفتح شاشة رصيد الشركة لا شاشة رصيد إعلانات الأفراد. تعرض إحدى أربع حالات حسب اشتراك الشركة. الفترة التجريبية: تنبيه بالأيام المتبقية وتاريخ الانتهاء، وبطاقة 'حافظ على نمو شركتك' مع زر استعرض الباقات. انتهاء التجربة دون شراء أي باقة: تنبيه بإطار أحمر 'انتهت الفترة التجريبية.' والبطاقة نفسها. باقة سارية: بطاقة 'الباقة الحالية' باسم الباقة وسعرها وتاريخ انتهائها، وزر تفاصيل يوسّع مزايا الباقة، وسجل الباقات مع عرض الكل؛ والشركة المشتركة بلا خدمات ترى أيضاً السطر الأخضر 'لديك رصيد متاح ابدأ باضافة أول خدماتك.'. باقة منتهية: سطر كهرماني، والبطاقة بشارة منتهية مع استعرض الباقات وتجديد الباقة، والسجل. وفي iOS لا يظهر زر تجديد الباقة وتُحذف عبارات الشراء.",
      },
      acceptanceCriteria: {
        en: [
          "More > رصيد الحساب for a company opens the company balance screen.",
          "Trial: 'أنت تستخدم النسخة التجريبية', 'يتبقى N يومًا...' and 'تنتهي في: <date>' match the subscription; استعرض الباقات opens the company plans.",
          "Trial ended, no plan bought: the red-outlined notice shows; no plan card and no history.",
          "Running plan: name, price and 'تاريخ الانتهاء: <date>' match; تفاصيل expands and collapses the feature list.",
          "سجل الباقات lists the latest paid periods with a green dot while running and a red one once ended; عرض الكل opens the full list.",
          "A subscribed company with no services sees the green add-first-service line; with at least one service it does not.",
          "Expired plan: the amber line and the منتهية tag show; تجديد الباقة starts the checkout for the same plan (Android).",
          "iOS: no تجديد الباقة button, the amber line reads 'نفذت الباقة لديك.' and the trial-ended notice has no subscribe sentence.",
          "If the balance can't be loaded, an error with إعادة المحاولة shows instead of a blank screen.",
        ],
        ar: [
          "المزيد > رصيد الحساب للشركة يفتح شاشة رصيد الشركة.",
          "الفترة التجريبية: 'أنت تستخدم النسخة التجريبية' و'يتبقى N يومًا...' و'تنتهي في: <التاريخ>' تطابق الاشتراك؛ واستعرض الباقات يفتح باقات الشركات.",
          "انتهاء التجربة بلا شراء: يظهر التنبيه بالإطار الأحمر؛ ولا بطاقة باقة ولا سجل.",
          "باقة سارية: الاسم والسعر و'تاريخ الانتهاء: <التاريخ>' مطابقة؛ وزر تفاصيل يوسّع قائمة المزايا ويطويها.",
          "سجل الباقات يعرض أحدث الفترات المدفوعة بنقطة خضراء ما دامت سارية وحمراء بعد انتهائها؛ وعرض الكل يفتح القائمة الكاملة.",
          "الشركة المشتركة بلا خدمات ترى السطر الأخضر لإضافة أول خدمة؛ ومع خدمة واحدة على الأقل لا تراه.",
          "باقة منتهية: يظهر السطر الكهرماني وشارة منتهية؛ وتجديد الباقة يبدأ الدفع للباقة نفسها (أندرويد).",
          "iOS: لا زر تجديد الباقة، والسطر الكهرماني نصه 'نفذت الباقة لديك.' وتنبيه انتهاء التجربة بلا جملة الاشتراك.",
          "عند تعذر تحميل الرصيد يظهر خطأ مع إعادة المحاولة بدل شاشة فارغة.",
        ],
      },
      testScenarios: {
        en: [
          "As a company on trial open رصيد الحساب: the trial notice shows the right days and date.",
          "Subscribe to ثلاث شهور, reopen: the current plan card shows 35 د.ك; tap تفاصيل: five features; the history has one row.",
          "With an expired plan on Android tap تجديد الباقة: the payment page for the same plan opens.",
          "With an expired plan on an iPhone: only استعرض الباقات shows.",
        ],
        ar: [
          "كشركة في الفترة التجريبية افتح رصيد الحساب: التنبيه يعرض الأيام والتاريخ الصحيحين.",
          "اشترك في ثلاث شهور وأعد فتح الشاشة: بطاقة الباقة الحالية تعرض 35 د.ك؛ اضغط تفاصيل: خمس مزايا؛ والسجل فيه صف واحد.",
          "بباقة منتهية على أندرويد اضغط تجديد الباقة: تُفتح صفحة الدفع للباقة نفسها.",
          "بباقة منتهية على آيفون: يظهر استعرض الباقات فقط.",
        ],
      },
      figmaFrameUrls: [
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=4410-160208", label: { en: "Trial", ar: "الفترة التجريبية" } },
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=4410-160266", label: { en: "Trial ended", ar: "انتهاء التجربة" } },
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=4410-160555", label: { en: "Current plan", ar: "الباقة الحالية" } },
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=4410-160743", label: { en: "Plan details open", ar: "تفاصيل الباقة" } },
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=4410-160606", label: { en: "Add first service", ar: "أضف أول خدمة" } },
        { url: "https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/Byoutna-App---Dashboard?node-id=4410-160662", label: { en: "Expired plan", ar: "باقة منتهية" } },
      ],
      updatedIn: "feat/company-subscriptions",
    },
    {
      id: "mobile-company-name-letters-only",
      title: {
        en: "Company or office name: Arabic or English letters and spaces only",
        ar: "اسم الشركة أو المكتب: حروف عربية أو إنجليزية ومسافات فقط",
      },
      priority: "P2",
      story: {
        en: "In «إنشاء حساب شركة» or مكتب, and when adding a company or office to an account, «اسم الشركة» / «اسم المكتب» takes only Arabic or English letters and spaces. Numbers (Arabic or English), emojis and symbols can't be typed or pasted: they're dropped as entered. If such a name still reaches «التالي», the field shows «الاسم يجب أن يحتوي على حروف عربية أو إنجليزية ومسافات فقط». The server refuses such names with the same message. Existing company names are unchanged.",
        ar: "في «إنشاء حساب شركة» أو مكتب، وعند إضافة شركة أو مكتب إلى الحساب، لا يقبل «اسم الشركة» / «اسم المكتب» إلا الحروف العربية أو الإنجليزية والمسافات. والأرقام (عربية أو إنجليزية) والرموز التعبيرية والرموز لا يمكن كتابتها أو لصقها، إذ تُحذف عند إدخالها. وإن وصل مثل هذا الاسم إلى «التالي» يظهر تحت الحقل «الاسم يجب أن يحتوي على حروف عربية أو إنجليزية ومسافات فقط». والخادم يرفض هذه الأسماء بالرسالة نفسها. وأسماء الشركات الحالية لا تتغير.",
      },
      acceptanceCriteria: {
        en: ["Typing «Company 123!@#» leaves «Company ».", "Typing «شركة البنيان 💲» leaves «شركة البنيان ».", "«البنيان للمقاولات» and «Al Bunyan» are accepted.", "The API returns 400 with the message for a name with numbers or symbols."],
        ar: ["كتابة «Company 123!@#» تُبقي «Company ».", "كتابة «شركة البنيان 💲» تُبقي «شركة البنيان ».", "«البنيان للمقاولات» و«Al Bunyan» مقبولان.", "الخادم يعيد 400 مع الرسالة لاسم فيه أرقام أو رموز."],
      },
      testScenarios: {
        en: ["Open إنشاء حساب شركة and type numbers, emojis and symbols in اسم الشركة.", "Paste «شركة ٣ 💲» into the field.", "Do the same for an office, and via «إضافة حساب»."],
        ar: ["افتح إنشاء حساب شركة واكتب أرقاماً ورموزاً تعبيرية ورموزاً في اسم الشركة.", "الصق «شركة ٣ 💲» في الحقل.", "كرر ذلك لمكتب، ومن «إضافة حساب»."],
      },
      updatedIn: "fix/company-name-letters-only",
    },
    {
      id: "mobile-company-signup-stays-signed-in",
      title: {
        en: "Company or office sign-up: «العودة الى الرئيسية» opens the new account, signed in",
        ar: "تسجيل شركة أو مكتب: «العودة الى الرئيسية» يفتح الحساب الجديد مسجلاً الدخول",
      },
      priority: "P1",
      story: {
        en: "After «إنشاء حساب شركة» (or مكتب), the emailed code creates the account, and the app signs in to it with the email and password just entered. «العودة الى الرئيسية» on the success sheet then opens the company's (or office's) home, signed in, with its own tabs and profile. Before this fix, it opened the guest home and the user had to log in by hand. If signing in fails (for example, the network drops at that moment), the guest home opens with «تم إنشاء الحساب» asking them to log in.",
        ar: "بعد «إنشاء حساب شركة» (أو مكتب)، يُنشئ الرمز المرسل بالبريد الحساب، ويسجّل التطبيق الدخول إليه بالبريد وكلمة المرور المدخلين. ثم يفتح «العودة الى الرئيسية» في نافذة النجاح الصفحة الرئيسية للشركة (أو المكتب) مسجلاً الدخول، بتبويباتها وملفها. وقبل هذا الإصلاح كان يفتح صفحة الزائر، ويضطر المستخدم لتسجيل الدخول يدوياً. وإن فشل تسجيل الدخول (كانقطاع الشبكة لحظتها) تُفتح صفحة الزائر مع «تم إنشاء الحساب» تطلب تسجيل الدخول.",
      },
      acceptanceCriteria: {
        en: ["After the code and «العودة الى الرئيسية», the company home opens, signed in as the new company.", "An office lands on its own home, signed in.", "Closing and reopening the app keeps the session."],
        ar: ["بعد الرمز و«العودة الى الرئيسية» تُفتح الصفحة الرئيسية للشركة مسجلاً الدخول بالشركة الجديدة.", "المكتب يصل إلى صفحته الرئيسية مسجلاً الدخول.", "إغلاق التطبيق وفتحه يُبقي الجلسة."],
      },
      testScenarios: {
        en: ["As a guest, create a company account, enter the emailed code, tap «العودة الى الرئيسية».", "Do the same for an office."],
        ar: ["كزائر أنشئ حساب شركة وأدخل الرمز ثم اضغط «العودة الى الرئيسية».", "كرر ذلك لمكتب."],
      },
      updatedIn: "fix/company-signup-stays-signed-in",
    },
    {
      id: "mobile-company-sub-service-other-title",
      title: {
        en: "Add a sub-service: «اخرى» asks its title in the picker, then adds",
        ar: "إضافة خدمة فرعية: «اخرى» يطلب عنوانها في القائمة نفسها ثم يضيفها",
      },
      priority: "P1",
      story: {
        en: "In الخدمات › «اضافة خدمة فرعية» › «اختر الخدمة الفرعية», ticking «اخرى» shows «عنوان الخدمة» under the list, kept above the keyboard while typed. «اضافة» turns on once a title is typed, and adds the service with that title, together with any other ticked types. Before this fix, the button read «التالي» and closed the picker so the title could be typed in the sheet beneath, but that sheet didn't come back, so the flow just ended and «اخرى» services couldn't be added.",
        ar: "في الخدمات › «اضافة خدمة فرعية» › «اختر الخدمة الفرعية»، يؤدي تحديد «اخرى» إلى ظهور «عنوان الخدمة» تحت القائمة، ويبقى فوق لوحة المفاتيح أثناء الكتابة. ويتفعّل «اضافة» بعد كتابة العنوان، فيضيف الخدمة بهذا العنوان مع أي أنواع أخرى محددة. وقبل هذا الإصلاح كان الزر «التالي» يغلق القائمة لكتابة العنوان في النافذة تحتها، لكنها لم تكن تعود، فينتهي المسار ولا يمكن إضافة خدمة «اخرى».",
      },
      acceptanceCriteria: {
        en: ["Ticking «اخرى» shows «عنوان الخدمة» in the picker.", "«اضافة» stays off until a title is typed.", "«اضافة» adds the service with its title; it appears in الخدمات.", "Without «اخرى», «اضافة» adds the ticked types at once, as before."],
        ar: ["تحديد «اخرى» يُظهر «عنوان الخدمة» في القائمة.", "يبقى «اضافة» معطلاً حتى كتابة العنوان.", "«اضافة» يضيف الخدمة بعنوانها، وتظهر في الخدمات.", "دون «اخرى» يضيف «اضافة» الأنواع المحددة فوراً كما كان."],
      },
      testScenarios: {
        en: ["As a company with services, open الخدمات › اضافة خدمة فرعية › نوع الخدمة, tick «اخرى», type a title and tap «اضافة».", "Tick «اخرى» and another type together, then add."],
        ar: ["كشركة لديها خدمات افتح الخدمات › اضافة خدمة فرعية › نوع الخدمة وحدد «اخرى» واكتب عنواناً واضغط «اضافة».", "حدد «اخرى» ونوعاً آخر معاً ثم أضف."],
      },
      updatedIn: "fix/service-other-custom-name",
    },
    {
      id: "mobile-business-signup-email-or-phone",
      title: {
        en: "Company or office sign-up: one «البريد الإلكتروني أو رقم الهاتف» field, code by email or SMS",
        ar: "تسجيل شركة أو مكتب: حقل واحد «البريد الإلكتروني أو رقم الهاتف» والرمز بالبريد أو برسالة نصية",
      },
      priority: "P1",
      story: {
        en: "Step 1 of «إنشاء حساب شركة» (or مكتب) asks one «البريد الإلكتروني أو رقم الهاتف» field instead of a required email and an optional phone, as an individual's sign-up does. An email gets the code by email, as before. A Kuwaiti mobile (e.g. 55123456 or +96555123456) gets it by SMS. «تحقق من الرمز» shows where it went, and «إعادة الإرسال» resends by the same way. Nothing is created until the code is entered. The account then logs in with that email or phone, and «العودة الى الرئيسية» opens it signed in. A business that signed up by phone has no email: payments, password recovery (by SMS) and push notices work as for a person who signed up by phone.",
        ar: "الخطوة الأولى من «إنشاء حساب شركة» (أو مكتب) تطلب حقلاً واحداً «البريد الإلكتروني أو رقم الهاتف» بدلاً من بريد إلزامي وهاتف اختياري، كما في تسجيل الأفراد. البريد يصله الرمز بالبريد كما كان، ورقم الجوال الكويتي (مثل 55123456 أو +96555123456) يصله برسالة نصية. وتعرض «تحقق من الرمز» أين أُرسل، و«إعادة الإرسال» يعيده بالطريقة نفسها. ولا يُنشأ شيء قبل إدخال الرمز، ثم يُسجّل الدخول بذلك البريد أو الهاتف، و«العودة الى الرئيسية» يفتح الحساب مسجلاً الدخول. والنشاط المسجل بالهاتف بلا بريد: الدفع واستعادة كلمة المرور (برسالة نصية) والإشعارات تعمل كما للفرد المسجل بالهاتف.",
      },
      acceptanceCriteria: {
        en: ["Step 1 shows one «البريد الإلكتروني أو رقم الهاتف» field.", "An email gets the code by email; a Kuwaiti mobile gets it by SMS.", "A wrong code is refused and nothing is created; the right one creates the account, signed in.", "Anything that is neither an email nor a Kuwaiti mobile shows «أدخل بريد إلكتروني أو رقم هاتف كويتي صحيح».", "A phone or email already registered is refused."],
        ar: ["تعرض الخطوة الأولى حقلاً واحداً «البريد الإلكتروني أو رقم الهاتف».", "البريد يصله الرمز بالبريد، والجوال الكويتي برسالة نصية.", "الرمز الخاطئ يُرفض ولا يُنشأ شيء، والصحيح يُنشئ الحساب مسجلاً الدخول.", "أي إدخال ليس بريداً ولا جوالاً كويتياً يُظهر «أدخل بريد إلكتروني أو رقم هاتف كويتي صحيح».", "الهاتف أو البريد المسجل مسبقاً يُرفض."],
      },
      testScenarios: {
        en: ["Sign up a company with a phone number: enter the SMS code, then «العودة الى الرئيسية».", "Sign up an office with an email: enter the emailed code.", "Log out and log back in with that phone or email."],
        ar: ["سجّل شركة برقم هاتف وأدخل رمز الرسالة ثم «العودة الى الرئيسية».", "سجّل مكتباً ببريد وأدخل الرمز المرسل بالبريد.", "سجّل الخروج ثم الدخول بذلك الهاتف أو البريد."],
      },
      updatedIn: "feat/business-signup-email-or-phone",
    },
    {
      id: "mobile-company-notified-of-public-request",
      title: {
        en: "Companies are notified of a public quote request",
        ar: "الشركات تصلها إشعارات طلبات عرض السعر العامة",
      },
      priority: "P1",
      story: {
        en: "When a person sends «+» › طلب عرض سعر to companies in general (not to one company), every company that will see it in «الطلبات» gets a notification «طلب عرض سعر جديد — <name> نشر طلب «<type>»». That means approved companies whose «التخصص» matches the request's «مجال التخصص», companies with no specialty yet, and, for a request with no specialty, all approved companies. It's a notice in the bell list and a push on their devices; tapping it opens the request as that company. The requester's own companies and companies blocked either way are left out. Offices are not notified (they have no requests screen). Before this fix, only a request sent to one company notified it; a public request notified no one.",
        ar: "عندما يرسل شخص «+» › طلب عرض سعر إلى الشركات عموماً (لا لشركة واحدة)، يصل إشعار «طلب عرض سعر جديد — <الاسم> نشر طلب «<النوع>»» إلى كل شركة ستراه في «الطلبات»: الشركات المعتمدة التي يطابق «التخصص» فيها «مجال التخصص» في الطلب، والشركات التي لم تحدد تخصصاً بعد، وكل الشركات المعتمدة لطلب بلا تخصص. ويكون إشعاراً في قائمة الإشعارات ودفعاً على أجهزتها، والضغط عليه يفتح الطلب باسم تلك الشركة. وتُستثنى شركات صاحب الطلب نفسه والشركات المحظورة من أي طرف. ولا تُشعر المكاتب (ليس لديها شاشة طلبات). وقبل هذا الإصلاح كان الطلب المرسل لشركة واحدة فقط يُشعرها، أما الطلب العام فلم يكن يُشعر أحداً.",
      },
      acceptanceCriteria: {
        en: ["A public request in a specialty notifies the approved companies of that specialty, with a push.", "A company of another specialty is not notified.", "Tapping the notice opens the request as that company.", "A request sent to one company still notifies only it."],
        ar: ["الطلب العام في تخصص يُشعر الشركات المعتمدة في ذلك التخصص مع إشعار دفع.", "الشركة في تخصص آخر لا تُشعر.", "الضغط على الإشعار يفتح الطلب باسم تلك الشركة.", "الطلب المرسل لشركة واحدة ما زال يُشعرها وحدها."],
      },
      testScenarios: {
        en: ["As a person, send «+» › طلب عرض سعر with مجال التخصص = a company's specialty; on that company's phone, check the push and الإشعارات.", "Send one with another specialty: that company gets nothing."],
        ar: ["كشخص أرسل «+» › طلب عرض سعر بمجال تخصص الشركة، وتحقق على هاتف الشركة من إشعار الدفع والإشعارات.", "أرسل طلباً بتخصص آخر: لا يصل شيء لتلك الشركة."],
      },
      updatedIn: "fix/public-request-notifies-companies",
    },
    {
      id: "mobile-company-request-details-area",
      title: {
        en: "Request details: «الموقع» shows the area only",
        ar: "تفاصيل الطلب: «الموقع» يعرض المنطقة فقط",
      },
      priority: "P2",
      story: {
        en: "On the company's «تفاصيل الطلب», «الموقع» shows the request's area alone (e.g. «جنوب عبدالله المبارك»), not «الفروانية - جنوب عبدالله المبارك». A location picked on the map, with no governorate, shows as it was. Long values in «الموقع» and «الميزانية» are cut with … inside their own half instead of running into each other.",
        ar: "في «تفاصيل الطلب» لدى الشركة، يعرض «الموقع» منطقة الطلب وحدها (مثل «جنوب عبدالله المبارك») بدلاً من «الفروانية - جنوب عبدالله المبارك». والموقع المختار من الخريطة دون محافظة يُعرض كما كان. والقيم الطويلة في «الموقع» و«الميزانية» تُقص بـ… داخل نصفها بدلاً من أن تتداخل.",
      },
      acceptanceCriteria: {
        en: ["A request with المحافظة «الفروانية» and المنطقة «جنوب عبدالله المبارك» shows «جنوب عبدالله المبارك» under الموقع.", "«الموقع» and «الميزانية» never overlap."],
        ar: ["الطلب بمحافظة «الفروانية» ومنطقة «جنوب عبدالله المبارك» يعرض «جنوب عبدالله المبارك» تحت الموقع.", "لا يتداخل «الموقع» و«الميزانية»."],
      },
      testScenarios: {
        en: ["As a company, open a request sent from «+» › طلب عرض سعر with a governorate and an area."],
        ar: ["كشركة افتح طلباً مرسلاً من «+» › طلب عرض سعر بمحافظة ومنطقة."],
      },
      updatedIn: "fix/request-details-area-only",
    },
    {
      id: "mobile-company-request-from-notification-never-blank",
      title: {
        en: "A request opened from a notification is never a blank page; «تم إرسال طلبك بنجاح» shows whole",
        ar: "الطلب المفتوح من إشعار لا يظهر صفحة بيضاء؛ و«تم إرسال طلبك بنجاح» يظهر كاملاً",
      },
      priority: "P1",
      story: {
        en: "Tapping a «طلب عرض سعر جديد» notification opens the request as that company. While it loads, «تفاصيل الطلب» shows its header (with back) and a loader. If the request can't be read, the reason shows with «إعادة المحاولة». Before this fix, the screen stayed white with no way back. The request is re-read for the profile in use, so switching to the company from a notification reads it as the company. Separately, after sending «طلب التوثيق», the success sheet's title «تم إرسال طلبك بنجاح» shows whole; its tops were cut.",
        ar: "الضغط على إشعار «طلب عرض سعر جديد» يفتح الطلب باسم تلك الشركة. وأثناء التحميل تظهر «تفاصيل الطلب» برأسها (مع الرجوع) ومؤشر تحميل، وإن تعذّرت قراءة الطلب يظهر السبب مع «إعادة المحاولة». وقبل هذا الإصلاح كانت الشاشة تبقى بيضاء بلا رجوع. ويُقرأ الطلب للملف المستخدم، فالانتقال إلى الشركة من إشعار يقرؤه باسم الشركة. ومن جهة أخرى، بعد إرسال «طلب التوثيق» يظهر عنوان «تم إرسال طلبك بنجاح» كاملاً، وكان أعلاه مقصوصاً.",
      },
      acceptanceCriteria: {
        en: ["From a notification, the request page shows its header and back while loading.", "A request that can't be opened shows why and «إعادة المحاولة».", "«تم إرسال طلبك بنجاح» is not cut at the top."],
        ar: ["من الإشعار تظهر صفحة الطلب برأسها والرجوع أثناء التحميل.", "الطلب الذي لا يمكن فتحه يعرض السبب و«إعادة المحاولة».", "«تم إرسال طلبك بنجاح» غير مقصوص من الأعلى."],
      },
      testScenarios: {
        en: ["As a person with a company profile, send a public «طلب عرض سعر»; on the company's phone tap the notification.", "Send «طلب التوثيق» and read the success sheet."],
        ar: ["كشخص لديه ملف شركة أرسل «طلب عرض سعر» عاماً، وعلى هاتف الشركة اضغط الإشعار.", "أرسل «طلب التوثيق» واقرأ نافذة النجاح."],
      },
      updatedIn: "fix/office-ui-batch",
    },
    {
      id: "mobile-company-verification-specialty-locked",
      title: {
        en: "Verification is for the company's registered specialty only",
        ar: "التوثيق يكون للتخصص المسجّل للشركة فقط",
      },
      priority: "P0",
      story: {
        en: "«تقديم طلب توثيق» let a company pick any activity from the list, so a company registered for one specialty could be verified under another; approval puts that activity on the company. Now the form shows «التخصص» filled in from the company's profile, fixed (with a lock and «لتغييره عدّل التخصص من تعديل الملف»), and the server always records the registered specialty, whatever the app sends. The same when the admin sends النشاط back («استكمال بيانات طلب التوثيق»). Only an older company with no specialty yet still picks one.",
        ar: "كانت «تقديم طلب توثيق» تسمح للشركة باختيار أي نشاط من القائمة، فيمكن لشركة مسجلة بتخصص أن تُوثَّق بآخر، والموافقة تضع ذلك النشاط على الشركة. والآن يعرض النموذج «التخصص» من ملف الشركة ثابتاً (مع قفل و«لتغييره عدّل التخصص من تعديل الملف»)، والخادم يسجّل دائماً التخصص المسجّل مهما أرسل التطبيق. وكذلك عندما يعيد المشرف النشاط («استكمال بيانات طلب التوثيق»). أما الشركة القديمة دون تخصص فما زالت تختاره.",
      },
      acceptanceCriteria: {
        en: [
          "A company with a specialty sees it fixed on «تقديم طلب توثيق»: no list to pick from.",
          "The request (and the company after approval) carries the registered specialty.",
          "Sent back for النشاط, «استكمال بيانات طلب التوثيق» shows the specialty fixed too.",
          "A request sent with another activity (an old app, the API) still records the registered specialty.",
          "A company without a specialty still picks النشاط.",
        ],
        ar: [
          "الشركة ذات التخصص تراه ثابتاً في «تقديم طلب توثيق» دون قائمة اختيار.",
          "الطلب (والشركة بعد الموافقة) يحمل التخصص المسجّل.",
          "عند إعادة النشاط، تعرض «استكمال بيانات طلب التوثيق» التخصص ثابتاً أيضاً.",
          "الطلب المرسل بنشاط آخر (تطبيق قديم أو الواجهة البرمجية) يسجّل التخصص المسجّل.",
          "الشركة دون تخصص ما زالت تختار النشاط.",
        ],
      },
      testScenarios: {
        en: [
          "As a company registered for مقاولات: المزيد › طلب التوثيق: «التخصص» shows مقاولات, locked; submit; in the admin, the request shows مقاولات.",
          "Admin: send النشاط back; the company's «استكمال» shows it locked; resubmit.",
        ],
        ar: [
          "كشركة مسجلة بتخصص مقاولات: المزيد › طلب التوثيق: «التخصص» يعرض مقاولات مقفلاً؛ أرسل؛ في لوحة الإدارة يظهر الطلب بمقاولات.",
          "المشرف: أعد النشاط؛ «استكمال» الشركة يعرضه مقفلاً؛ أعد الإرسال.",
        ],
      },
      updatedIn: "fix/verification-specialty-locked",
    },
    {
      id: "mobile-company-request-photos",
      title: {
        en: "Request details: the client's photos open full screen",
        ar: "تفاصيل الطلب: صور العميل تُفتح بملء الشاشة",
      },
      priority: "P1",
      story: {
        en: "On a request's «تفاصيل الطلب», tapping a photo under «الصور المرفقة» showed a placeholder alert («معاينة الصورة / عرض الصورة رقم … بالحجم الكامل»). It now opens the photo full screen, swipe and zoom, over all of the request's photos, with an «n / total» counter. A request without photos no longer shows three stock pictures: the section is hidden. And with exactly three photos, the third is no longer covered by «+1»; «+N» shows only when there are more than three.",
        ar: "في «تفاصيل الطلب» كان الضغط على صورة تحت «الصور المرفقة» يعرض تنبيهاً مؤقتاً («معاينة الصورة / عرض الصورة رقم … بالحجم الكامل»). والآن تُفتح الصورة بملء الشاشة مع التنقل والتكبير بين كل صور الطلب وعدّاد «n / الإجمالي». والطلب دون صور لم يعد يعرض ثلاث صور جاهزة: يُخفى القسم. ومع ثلاث صور بالضبط لم تعد الثالثة مغطاة بـ«+1»؛ ولا يظهر «+N» إلا مع أكثر من ثلاث صور.",
      },
      acceptanceCriteria: {
        en: [
          "Tapping any photo opens it full screen at that photo; swiping goes through the request's photos.",
          "A request without photos has no «الصور المرفقة» section.",
          "Three photos show all three; more than three show «+N» on the third, and tapping it opens the viewer.",
        ],
        ar: [
          "الضغط على أي صورة يفتحها بملء الشاشة عندها، والسحب ينتقل بين صور الطلب.",
          "الطلب دون صور ليس فيه قسم «الصور المرفقة».",
          "ثلاث صور تظهر كلها؛ وأكثر من ثلاث تُظهر «+N» على الثالثة، والضغط عليها يفتح العارض.",
        ],
      },
      testScenarios: {
        en: [
          "As a client, send a request with 5 photos and one with none; as the company, open each and tap the photos.",
        ],
        ar: [
          "كعميل أرسل طلباً بخمس صور وآخر دون صور؛ وكشركة افتح كلاً منهما واضغط الصور.",
        ],
      },
      updatedIn: "fix/request-photos-viewer",
    },
    {
      id: "mobile-company-home-send-offer",
      title: {
        en: "Company home: «ارسال عرض» / «الرد» open the offer sheet, not a chat",
        ar: "رئيسية الشركة: «ارسال عرض» / «الرد» يفتحان نافذة العرض لا المحادثة",
      },
      priority: "P1",
      story: {
        en: "On the company home, «ارسال عرض» on a «طلبات عامة» card and «الرد» on a «طلبات خاصة بالشركة» card opened a chat with the client. They now open the same reply sheet as «الطلبات» (the message, what's excluded, and notes), and sending it marks the request answered on the home too.",
        ar: "في رئيسية الشركة كان «ارسال عرض» في بطاقة «طلبات عامة» و«الرد» في بطاقة «طلبات خاصة بالشركة» يفتحان محادثة مع العميل. والآن يفتحان نافذة الرد نفسها في «الطلبات» (الرسالة وما لا يشمله العرض والملاحظات)، وإرسالها يعلّم الطلب مردوداً عليه في الرئيسية أيضاً.",
      },
      acceptanceCriteria: {
        en: [
          "«ارسال عرض» on a public request opens the reply sheet, not a chat.",
          "«الرد» on a private request does the same.",
          "After sending, the card shows it was answered, and the client gets the offer.",
        ],
        ar: [
          "«ارسال عرض» في طلب عام يفتح نافذة الرد لا المحادثة.",
          "و«الرد» في طلب خاص كذلك.",
          "بعد الإرسال تظهر البطاقة مردوداً عليها ويصل العرض للعميل.",
        ],
      },
      testScenarios: {
        en: ["As a company, on the home: «ارسال عرض» on a public request, write a message, send; then «الرد» on a private one."],
        ar: ["كشركة في الرئيسية: «ارسال عرض» في طلب عام، اكتب رسالة وأرسل؛ ثم «الرد» في طلب خاص."],
      },
      updatedIn: "fix/home-send-offer-sheet",
    },
    {
      id: "mobile-company-home-open-public-requests",
      title: {
        en: "Company home: «طلبات عامة» shows only open requests",
        ar: "رئيسية الشركة: «طلبات عامة» تعرض الطلبات المفتوحة فقط",
      },
      priority: "P2",
      story: {
        en: "The home's «طلبات عامة» listed every public request on the company's list, including one it had already accepted (or rejected). That card showed «مناسبة لك» and «ارسال عرض» as if it were still open, and was taken for another company's request. Now the home shows only open ones: waiting for an offer, or answered («تم الرد»). An accepted request stays under «الطلبات» with its status and «اصدار فاتورة» / «انهاء الطلب». The «مقبولة» count at the top still counts accepted ones.",
        ar: "كانت «طلبات عامة» في الرئيسية تعرض كل الطلبات العامة في قائمة الشركة، ومنها طلب قبلته (أو رفضته) بالفعل، فتظهر بطاقته «مناسبة لك» و«ارسال عرض» كأنه ما زال مفتوحاً، وظُنّ أنه طلب شركة أخرى. والآن تعرض الرئيسية المفتوحة فقط: بانتظار عرض أو تم الرد عليها. ويبقى الطلب المقبول في «الطلبات» بحالته و«اصدار فاتورة» / «انهاء الطلب». وعدّاد «مقبولة» في الأعلى ما زال يحسب المقبولة.",
      },
      acceptanceCriteria: {
        en: [
          "A public request the company accepted no longer appears in the home's «طلبات عامة».",
          "Open and answered public requests still appear, with «ارسال عرض».",
          "The accepted request is under «الطلبات» › مقبولة, and the home's «مقبولة» count includes it.",
        ],
        ar: [
          "الطلب العام الذي قبلته الشركة لم يعد يظهر في «طلبات عامة» بالرئيسية.",
          "الطلبات العامة المفتوحة والمردود عليها ما زالت تظهر مع «ارسال عرض».",
          "الطلب المقبول في «الطلبات» › مقبولة، وعدّاد «مقبولة» في الرئيسية يشمله.",
        ],
      },
      testScenarios: {
        en: ["As a company: accept a public request, then go to the home; check «طلبات عامة» and the «مقبولة» count, then «الطلبات» › مقبولة."],
        ar: ["كشركة: اقبل طلباً عاماً ثم اذهب للرئيسية؛ تحقق من «طلبات عامة» وعدّاد «مقبولة»، ثم «الطلبات» › مقبولة."],
      },
      updatedIn: "fix/home-public-open-only",
    },
  ],
};
