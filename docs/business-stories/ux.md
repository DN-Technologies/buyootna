# UX architecture

Phase 2 of the plan. Everything follows the app as it is: Arabic, forced right-to-left, NativeWind, bottom sheets, the story glass style. No separate dashboard.

## 1. Design system in use (extracted from the code)

| Token | Value | Where |
|---|---|---|
| Brand navy | `primary #0B2239`, `secondary #15304D` | `apps/mobile/tailwind.config.js` |
| Surfaces | `accent #F1F5F9`, white | same |
| Text | `charcoal #111111`, `gray-medium #6B6A6A` | same |
| Danger | `danger #DC2626` | same |
| Gold accent | the «مميز»/featured gold used by `GoldSegment`, story rings | `shared/components/ui/GoldSegment.tsx`, `StoryRing.tsx` |
| Fonts | Cairo 400/500/600/700 (default `font-sans`), Readex Pro, Almarai | tailwind `fontFamily` |
| Radii | `rounded-full` (chips, avatars, icon buttons), `rounded-md`/`rounded-xl`/`rounded-2xl` (cards), `rounded-[24px]` (sheets, story cards) | counts from `features/stories`, `features/company-clients` |
| Spacing | `px-4` screen gutter, `gap-2`/`gap-3` in rows, `py-2`–`py-4` | same |
| Story glass | border 0.83 white 80 %, fill `rgba(17,17,17,0.45)`; scrim `rgba(0,0,0,0.55)` | `features/stories/components/composer/storyGlass.ts` |
| Sheets | `@gorhom/bottom-sheet` via `SafeBottomSheetView`, `SelectionBottomSheet`, `SuccessBottomSheet`, `SheetOptionRow` | `shared/components/feedback`, `features/stories/components` |
| Feedback | `StoryToast`, `UndoToast`, `AppAlertModal` | stories, `shared/components/ui` |
| Loading | skeletons per list (`ListRowSkeleton`, `PropertyListSkeleton`, …) | `shared/components/skeletons` |
| Segments | `SlidingSegment`, `ModeSwitch`, `StudioModeSwitch` | `shared/components/ui`, studio |
| Client book parts | `ClientListItem`, `ClientStatusBadge`, `Pills`, `StatCard`, `SheetField`, `BottomBar` | `features/company-clients/components` |
| RTL | `text-left` = start (rule 6), `lint:rtl` in CI | `docs/ai/context.md` |

Theme: light only (no dark mode in the app). Breakpoints: phones; iPad uses the existing iPad layout rules (`docs/plans/07-ipad-layout.md`).

New components reuse these; anything new (e.g. `AudienceRow`) is built from `SheetOptionRow`, `Pills`, `StatCard` styles.

## 2. Information architecture

```
Business persona (company / office)
├─ Story tray «قصتك» → Composer  (new: advanced options)
├─ Story Studio (القصص)            (existing)
│   ├─ Live / Archive / Highlights  (existing)
│   ├─ Scheduled «مجدولة»            F3
│   ├─ In review «قيد المراجعة»       F2
│   └─ Campaigns «الحملات»            E1–E3, F5
├─ Client book «قائمة العملاء»      (existing; offices added)
│   ├─ Clients | Lists «القوائم» | Segments «الشرائح»   A3, A2
│   └─ Client profile → Preferences «التفضيلات»         D1
├─ Leads «العملاء المحتملون»          C4 (+ questions inbox C3, viewings B3)
├─ Insights «الأداء»                 E2, D3
└─ Settings → Team «فريق العمل», Viewing hours «مواعيد المعاينة», notifications

Customer (individual persona)
├─ Story viewer: card · «مهتم» · «اطلب تفاصيل» · «حجز معاينة» · poll · «اسأل» · Q&A
├─ Chat (details, viewings)
└─ Settings → «مشاركة التفضيلات» (D1)
```

Entry points are added to existing menus (business profile menu, studio tabs, client book header), behind the flag. No new tab in the tab bar (shared `CustomTabBar` untouched).

## 3. Story composer workflow

Existing: pick media → preview (caption, listing link) → «نشر». New steps are optional rows on the preview screen, under one «خيارات متقدمة» disclosure; a basic story is still pick → «نشر».

```
┌──────────────── preview (glass controls) ────────────────┐
│ ✕                                     [قالب] [Aa] [📊]    │  ← template, text, poll
│                                                         │
│                     photo / video                       │
│                                                         │
│ ┌──────── property card (if attached) ───────┐          │
│ │ 🏠  شقة للبيع · السالمية · ١٥٠ م² · ٣ غرف   │          │
│ │ ١٢٠٬٠٠٠ د.ك                 [عرض العقار]    │          │
│ └─────────────────────────────────────────────┘          │
│ [ إرفاق عقار ]  [ عملاء مطابقون ١٢ ]                     │
│ ▾ خيارات متقدمة                                          │
│   الجمهور: الجميع ›            (A1/A4/A5)               │
│   وصول مبكر: لا ›             (B7)                      │
│   الأسئلة: مغلقة ›            (C3)                      │
│   ضمن حملة: — ›               (E1)                      │
│ [ جدولة ]                     [ نشر ]                   │
└─────────────────────────────────────────────────────────┘
```

Steps map to the brief: 1 media · 2 content (caption, template, poll, chapters) · 3 property · 4 actions (questions, viewing on by default when a listing is attached) · 5 audience · 6 publishing options (schedule, early access, campaign) · 7 preview (the screen itself is the real result) · 8 publish/schedule.

## 4. Audience selection workflow (A1–A5, A2, D2)

```
الجمهور ›  ─► sheet
   ○ الجميع
   ○ كل العملاء (٢١٠)
   ○ مخصص  ─► [عملاء] [قوائم] [شرائح] [مطابقون]    ← tabs with multi-select
   ─────────
   استثناء  ─► [عملاء] [قوائم]
   ─────────
   سيرى القصة ٤٣ عميلاً   [عرض الجمهور]            ← A5 preview sheet
   [ تم ]
```

Preview sheet: big count; groups «من القوائم», «من الشرائح», «مطابقون», «مستثنون», «خارج التطبيق — لن يروا القصة»; each row: avatar, name (internal name if set), reason chips.

## 5. Lead management workflow (C1–C4)

```
العملاء المحتملون
[الكل ٣٢] [مهتم ١٢] [محادثة ٨] [معاينة ٥] [مؤهل ٤] [تم ٢] [خسارة ١]   ← scrollable chips
┌ lead row ───────────────────────────────┐
│ ● محمد العتيبي     مهتم · منذ ساعتين      │
│   شقة السالمية · من قصة ٧ ديسمبر          │
└─────────────────────────────────────────┘
lead → timeline (شاهد القصة · مهتم · راسل · طلب معاينة) + actions bar:
[محادثة] [إضافة للعملاء] [تغيير الحالة ▾]
```

## 6. Appointment workflow (B3)

Customer: card → «حجز معاينة» → day strip (7 days) → time chips (free only) → «تأكيد» → chat opens with the appointment bubble (existing). Business: push → chat bubble → «قبول / رفض / وقت آخر» (existing) → lead moves; «مواعيد المعاينة» settings: weekly windows per day, slot length.

## 7. Campaign workflow (E1–E3, F5)

Studio → «الحملات» → «حملة جديدة»: name → listings (multi-select) → audience (same sheet as §4) → dates → save. Campaign screen tabs: «القصص» (add story = composer with campaign preselected; «مجموعة» = F5), «الأداء» (E2 tiles: الوصول، المشاهدات، المشاهدون، التفاعل، الاستفسارات، طلبات المعاينة، مؤهلون، صفقات). Status pill + actions (جدولة، إيقاف مؤقت، استئناف، إنهاء، أرشفة).

## 8. Employee approval workflow (F1, F2)

Editor composer: «نشر» becomes «إرسال للمراجعة». Manager: studio tab «قيد المراجعة (٣)» → full-screen preview → bottom bar [رفض] [طلب تعديل] [موافقة ونشر]; reason sheet for reject/changes. Editor sees the reason on the draft and «إعادة الإرسال». History timeline on each story (أنشأها، أرسلها، راجعها، نشرها).

## 9. Screen inventory

| Screen / sheet | Feature | New / changed |
|---|---|---|
| Composer preview rows | B1, A1, B7, C3, E1, F3 | changed (flag) |
| AudienceSheet, AudiencePreviewSheet, ClientPicker, ListPicker | A1, A4, A5 | new |
| StoryPropertyCard, InterestButton, DetailsRequestSheet, AskSheet, PublicQnASheet, StoryPollSticker, ViewingSlotPicker, TourChapters | viewer | new |
| Viewers sheet tabs «المهتمون», poll results | C1, B2 | changed |
| Client book tabs «القوائم», «الشرائح»; list screen; segment editor | A3, A2 | new |
| Client profile «التفضيلات» | D1 | changed |
| Settings «مشاركة التفضيلات», «مواعيد المعاينة», «فريق العمل», notification categories | D1, B3, F1, C1 | new |
| Leads, lead detail, questions inbox | C4, C3 | new |
| Studio «مجدولة», «قيد المراجعة», «الحملات», campaign, collection composer, insights | F3, F2, E1–E3, F5, E2, D3 | new |
| Listing close reason + live stories sheet; price-drop toast | B6, B5 | changed |

## 10. States every new screen has

Skeleton while loading (existing skeleton style), empty state with one-line explanation + primary action, inline error with «إعادة المحاولة», success via `StoryToast`/`SuccessBottomSheet`, offline: cached last page read-only.
