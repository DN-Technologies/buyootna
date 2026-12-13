# Individual screens: super admin ↔ Figma

Tracker for the **individual user** screens of the super admin (`apps/web/admin`), from the Figma file *Byoutna App - Dashboard*:

- A. Users list: [`5634:68306`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-68306)
- B. User details: [`5634:106218`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-106218)
- C. Plans: [`5634:113766`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-113766)

## How we work

Four phases, in this order. A phase starts only when the one before it is done for the group:

1. **Design**: the screen in `apps/web/admin` matches its Figma frame.
2. **Backend**: the API has the logic the screen needs (routes, rules, tests).
3. **Wired**: the screen uses the real API, with no mock data left.
4. **Works**: checked by hand on the dev server: every button, state and error does what it should.

Each frame also has an **Identical check**: the built screen is set next to the Figma frame (screenshots, same size) and matches. It is ticked only after that side-by-side check, never from reading code.

**Status on 2026-12-13:** every group already has components in the admin, and most of them call the real API (`lib/admin-*.ts`). No frame has had its identical check yet, so every box below is still open. The first pass of phase 1 (design) does that check frame by frame and fixes what differs.

## Decisions needed from the owner

Answered 2026-12-13:

- [x] **D2. Plans: prices.** Keep the real prices from the API (the Plans page); the Figma numbers are sample data.
- [x] **D3. Deactivate vs Ban.** Deactivate is temporary and ends by itself; ban lasts until an admin lifts it.
- [x] **D5. Hidden tabs.** «صفقات» and «مزادات» stay out.
- [x] **D6. Company / office parts.** Out of scope here; left as they are.

Still open:

- [ ] **D1. «شراء الباقة» by the admin must create an invoice.** How it's paid changes the flow. Proposal below (D1a–D1e).
- [ ] **D4. Reset password without email.** Send it to the phone, or a new flow. Proposal below (D4a).

- [x] **D7. Stat cards: % change.** Answered: compared with **30 days ago** (rolling).
- [x] **D8. «+ شركة» / «+ مكتب عقاري» chips.** Answered: **keep them**; the identical check allows this difference.
- [x] **D9. Top bar.** Answered: **build all of it now** (design in phase 1; search, chat and notifications get their backend in phase 2).
- [x] **D10. Side menu.** Answered: **keep the admin's real pages**; add the design's items once their pages are built.

- [x] **D11. «تحديد الكل» in the table header.** (answered below) The admin has a select-all box in the header row; the users-list frames don't. Keep it (select a whole page at once) or remove it?

- [x] **D11. «تحديد الكل».** Answered: keep it.
- [x] **D12. Row ⋮ menu.** Answered: «شراء باقة» (as the Dropdown frame); keep «إعادة تعيين كلمة المرور» in the menu; «إعادة التفعيل» for a suspended account, «إلغاء حظر المستخدم» for a banned one.
- [x] **D13. Clearing a filter.** Answered: no «الكل»; choosing the chosen option again clears it.

- [x] **D14. «طريقة تطبيق الباقة» when adding a user.** Answered: as the design; «with balance» goes through the D1 payment flow (phase 2).
- [x] **D15. Bundles under a plan.** Answered: one bundle at a time.
- [x] **D16. Add user required fields.** Answered: email, phone, password and its confirmation all required.

- [x] **D17. «مدة التعطيل».** Answered: a number of days, as the design; empty = until an admin reactivates.
- [x] **D18. When the days are over.** Answered: reactivate automatically (phase 2 job, logged).

- [x] **D19. A banned user's plan.** Answered: freeze it: days stop counting, ads hidden; lifting the ban gives them back. No refund.
- [x] **D20. Lifting a ban.** Answered: confirm first, with the reactivate dialog's design.

- [x] **D21. «طريقة تطبيق الباقة» in شراء باقة.** Answered: not there (as the three drawer frames); buying a bundle always adds its ads.

- [x] **D22. Which coupons the dialog lists.** Answered: the real active, unexpired codes from «أكواد الخصم» (phase 2); the three hard-coded coupons go.
- [x] **D23. What granting a coupon means.** Answered: private: the code works only for the users it was granted to (an allowed-users list on the code, phase 2), plus the notice. A public code stays public.
- [x] **D24. Opening the group coupon dialog.** Answered: a «منح كوبون خصم» button in the selected-rows bar, after «ارسال اشعار جماعي». Not in Figma; note for the designer.
- [x] **D25. Icon squares on the details cards.** Answered: light yellow (`#FBEFCD`), from the newer card frame `10749:192713`, not the grey of the page frame `5634:106480`.
- [x] **D26. «رقم الواتس اب».** Answered: show the phone. Note: `User.whatsapp` exists, so it shows that when set and the phone otherwise.
- [x] **D27. Ads tab filters.** Answered: «الكل / نشطة / مميزة / مخفية / محذوف»: «مخفية» kept, «محذوف» added; it fills in phase 2, when a deleted ad is kept (who deleted it and why) instead of erased.
- [x] **D28. «تمييز» on ad cards.** Answered: keep it (not in Figma), styled as the frame's buttons, only on active ads that aren't featured. Note for the designer.
- [x] **D29. Card buttons by state.** Answered: as the frames (active: details, «اخفاء», copy, delete; hidden: details, «اعادة النشر»; deleted: details only), and archived (ended or closed, «مؤرشف») keeps «اعادة النشر».
- [x] **D30. Ads credits row.** Answered: three cards as the frame, no «باقة إعلانات» button; «/ total» and featured ads left come in phase 2 (the wallet doesn't track them), «—» meanwhile.
- [x] **D31. Admin line in «اسناد البلاغ».** Answered: the admin's email under the name for now; the frame's job titles («مشرف عام», «مسؤول الدعم الفني») come in phase 2 with admin roles.
- [x] **D32. «تراجع» after closing a report.** Answered: no undo for now (the API can't reopen a report, and the reporter is told it was closed); reopening goes to phase 2.
- [x] **D33. Reason and «ارسال اشعار» on the delete / hide / republish ad dialogs.** Answered: wire them now. The API takes `reason`, `notifyEmail` and `notifyApp` on delete, hide and republish; the reason goes to the audit log, and the owner gets an in-app notice (with push) and/or an email only on the ticked channels, best effort.
- [x] **D34. Deleted ads.** Answered: snapshot on delete. An admin's delete keeps a copy of the ad in `PropertyDeletionLog` (`snapshot`, `deletedByAdminId`, plus `identityId`; additive migration `20261213124659_property_deletion_snapshot`), and the user's details send those ads with status `DELETED` and who / when / why. Live ad queries and the app are untouched. Only ads deleted after the deploy appear; an owner's own deletes keep no copy; reports on a deleted ad lose their link (as before), so its «البلاغات» tab is empty.
- [x] **D35. «تحميل» on a service invoice.** Answered: a printable invoice. The admin prints the invoice as the app's (company, invoice and client, service, items, totals) from the page, and the browser's «Save as PDF» makes the file; no API PDF.
- [x] **D36. «الباقات» credit cards.** Answered: the free ad and one card per tier, «اعلان مجاني / عادي / فضي / ذهبي», in the newest frame's styles (10700:253888 shows «مجاني / اساسي / ذهبي»; silver gets a neutral tone of its own).
- [x] **D37. «إضافة ميزة استثنائية» toggles.** Answered: as the frame (9062:138895): «الاعلانات الاساسية», the new «الاعلانات المميزة» (a credit whose ads publish featured), عدد الصور, مدة نشر الإعلان, مدة المميزات; the «أولوية الظهور» and «الظهور في النتائج المميزة» toggles leave the drawer (the API still takes them; nothing granted changes).
- [x] **D38. The user page's «اجراءات» menu.** Answered: the frame's five (5634:112892) plus «منح كوبون خصم» after «منح ميزة استثنائية» (its dialog has frames over this page); «وضع علامة التوثيق» leaves the menu (it did nothing; verifying is in the verification queue).

### D1 proposal: the admin buys a package for a user

Today `POST /admin/users/:id/plan` gives the package straight away (`UserPlanSlot`, status ACTIVE) and writes **no invoice**. The `Invoice` model has no payment method and no record of who collected the money.

The popup gets a required **«طريقة الدفع»** choice. Every choice writes an invoice for the plan's real price and records the admin who did it:

| Choice | Invoice | Package | Money |
|---|---|---|---|
| **رابط دفع** (the user pays online) | PENDING, due in N days | Starts when the user pays | Comes through the payment gateway, as today |
| **نقداً / تحويل للمسؤول** (the user paid the admin outside the app) | PAID, method `CASH` or `BANK_TRANSFER`, «استلمها»: the admin, optional receipt number and note | Starts at once | Held by the admin until handed over: a «مبالغ نقدية» report per admin, each one marked «تم التسليم» |
| **هدية** (free from the company) | PAID, amount 0, original price kept, method `GIFT`, reason required | Starts at once | None. Shown in reports as gifts given, never as revenue |

Needs (phase 2): `paymentMethod`, `collectedById`, `receiptRef`, `adminNote` and `handedOverAt` on `Invoice`; the user sees the invoice in their app's invoices with the right label; the audit log records it.

Questions:

- [ ] **D1a.** Are these three choices right, or should one go (for example no pay link)?
- [ ] **D1b.** Cash: does someone have to approve it (a finance role) before the package starts, or does it start at once?
- [ ] **D1c.** Gift: can any admin give one, or only some roles? A limit per month?
- [ ] **D1d.** Pay link: how many days before it expires? Sent by push, SMS or both?
- [ ] **D1e.** Does the user get a notification for a cash or gift package («تم تفعيل باقة…»)?

### D4 proposal: reset password by phone

Today the admin's reset sends a link by email only and fails with «لا يوجد بريد إلكتروني مسجل» when there's none. The app's own «نسيت كلمة المرور» already sends a code by SMS (Twilio Verify, `RECOVERY`).

- [x] **D4a.** Answered: **SMS link** (the first option below). Pick one:
  - **Phone link:** the same 60-minute reset link, sent by SMS. It opens the app's reset screen with the link (web as a fallback). Needs Twilio Messaging with a sender name, which Kuwait may have to approve.
  - **Ask the user to reset in the app:** the admin presses «إرسال», the user gets a push and SMS saying «افتح التطبيق › نسيت كلمة المرور». No new screen, but it relies on the user doing it.
  - **Temporary password:** the admin sets a one-time password, and the user must change it at the next sign-in. Fastest for support, but the admin sees the password.

  The admin chooses email or phone when the user has both.

More questions will be added here as the identical checks turn them up.

## A. Users list (`5634:68306`)

### Main

Admin now: `app/(dashboard)/users/page.tsx`, `UserTable`, `UserTableFilters`, `users-page/UserStatsGrid`

- [ ] Backend  
- [ ] Wired  
- [ ] Works

Design pass (`feat/admin-users-list-design`): header, stat cards, filter row, table and pagination match the frame at 1440px, within 3px. The identical check stays open until D7–D10 are settled:

- Stat cards have no % change badge (D7).
- Rows of accounts that also have a company or office show «+ شركة» / «+ مكتب عقاري» chips, which make the row taller (D8).
- Top bar: no global search, no chat or bell icon, email shown instead of name and photo (D9).
- Side menu has more items than the frame (D10).

Backend list (phase 2): send `createdAt` with each row so recent sign-ups read «منذ ساعتين»; each stat card's % change against 30 days ago (D7); global search, chat and notifications for the top bar (D9).

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:68341`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-68341) | users | 1440×1066 | ☑ | ☐ |

### Selected user actions

Admin now: `SelectedUsersActions`

Design pass (`feat/admin-users-list-design`): the bar «3 محدد · ارسال اشعار جماعي · تصدير · ايقاف · حظر · إلغاء» is a full-width band under the filters, as the frame; checkboxes are the Figma icons; selected rows stay white. Identical check open: the admin keeps a «تحديد الكل» box in the table header, which the frame doesn't have (D11). The frame's title says «المستخدمون» while Main says «الأفراد»; the admin follows Main.

- [ ] Backend  
- [ ] Wired  
- [ ] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:69044`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-69044) | users - selected | 1440×1145 | ☑ | ☐ |

### Dropdown

Admin now: `UserActivityDropdown`

Design pass: the row ⋮ menu has no border, items flush, «شراء باقة» (D12; opens the plan drawer until D1 is built), «إعادة التفعيل» for a suspended account. Identical: ☑ for `5634:68317` (the reset-password item, kept by D12, is the one accepted difference). `5634:68326` (the suspended state) seen on screen in the Deactivate pass: ☑.


- [ ] Backend  
- [ ] Wired  
- [ ] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:68317`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-68317) | activity dropdown | 147×184 | ☑ | ☑ |
| [`5634:68326`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-68326) | activity dropdown (instance) | 147×184 | ☑ | ☑ |

### Filters

Admin now: `StatusFilterDropdown`, `TypeFilterDropdown`, `PlanFilterDropdown`

Design pass: the الحالة and الاشتراك menus have the frame's three options and no «الكل»; choosing the chosen one again clears the filter (D13), checked on screen. The buttons' arrows are 12px and black, as the frame. Identical: ☑.


- [ ] Backend  
- [ ] Wired  
- [ ] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:69406`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-69406) | Buttons | 73×34 | ☑ | ☑ |
| [`5634:69410`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-69410) | Buttons | 89×34 | ☑ | ☑ |
| [`5634:68327`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-68327) | activity dropdown | 147×112 | ☑ | ☑ |
| [`5634:68334`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-68334) | users | 147×112 | ☑ | ☑ |

### Dropdown view

Admin now: `UserActivityDropdown` (open over the table)

Design pass: the row menu opens under ⋮ at the frame's position. This frame shows an older menu («تغيير الباقة», no coupon); the admin follows the «Dropdown» frame (D12). Identical check open with Main (stat % badges, phase 2).


- [ ] Backend  
- [ ] Wired  
- [ ] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:68674`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-68674) | users - dropdown | 1440×1057 | ☑ | ☐ |

### Add user

Admin now: `AddUserDrawer`, `AddIndividualDialog`, `SuccessToast`

Design pass: the panel is rebuilt from the frames: plans from `GET /plans` as radio cards, the chosen one opens its bundles (one at a time, D15), then «طريقة تطبيق الباقة» (D14); all four fields required, «اضافة المستخدم» grey until they are valid (D16); Figma's icons (close, eye, radio, checkbox). The success message says «وارسال البيانات» only when the email notice is ticked. Checked on screen at 1440px against both frames (within 3px) and a real submit. Identical ☑ for the panel frames and the message; `5634:69416` (the page behind) waits on Main's stat % badges.

Phase 2 for this group: the API takes the bundle and the apply mode (with balance → the D1 payment flow) and sends the email notice; today only the plan is saved.


- [ ] Backend  
- [ ] Wired  
- [ ] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:69872`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-69872) | add user- default | 500×1024 | ☑ | ☑ |
| [`9040:40703`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=9040-40703) | add user- active | 500×1024 | ☑ | ☑ |
| [`5634:69416`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-69416) | users | 1440×1024 | ☑ | ☐ |
| [`5634:69914`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-69914) | update ad success mess | 445×66 | ☑ | ☑ |

### Deactivate

Admin now: `SuspendUserModal`, `ReactivateUserModal`

Design pass: «مدة التعطيل» is a number of days with the design's up/down arrows (D17; empty = until an admin reactivates), labels, «(اختياري)» and the textarea as the frame, no blur or ring on the icon; the reactivate email box starts unticked with the design's checkbox. Text boxes trimmed as Figma (CSS `text-box`). Checked on screen: suspend → «موقوف», the row menu shows «إعادة التفعيل» (so `5634:68326` is ☑ too), reactivate → «نشط». Within 8px of the frames' height.

Phase 2 for this group: the API stores the days and the reason, reactivates automatically when the days are over (D18, logged in سجل العمليات), and sends the reactivation email; today it only changes the status.


- [ ] Backend  
- [ ] Wired  
- [ ] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:70346`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-70346) | deactivate popup | 500×541 | ☑ | ☑ |
| [`5634:70397`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-70397) | account activation popup | 516×317 | ☑ | ☑ |

### Ban

Admin now: `BlockUserModal`

Design pass: the frame's icon, labels, «(اختياري)», placeholder «سبب الحظر...», textarea and checkboxes; no blur; the warning names «الباقة …» and adds «ينتهي في …» once the API sends the plan's end date (`planExpiresAt`, phase 2). Lifting a ban now asks first (D20) with the reactivate dialog's design, worded «إلغاء حظر المستخدم». Checked on screen: ban → «محظور», menu «إلغاء حظر المستخدم» → confirm → «نشط»; 483px against the frame's 482. `5634:69931` is the dialog over the older page (with tabs); its page part waits on Main.

Phase 2 for this group: the API stores the reason, sends the email, blocks a new account with the same email when ticked, freezes the plan and hides the ads while banned (D19), and sends `planExpiresAt`.


- [ ] Backend  
- [ ] Wired  
- [ ] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:70377`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-70377) | banned user | 500×482 | ☑ | ☑ |
| [`5634:69931`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-69931) | users | 1440×1024 | ☑ | ☐ |

### Change plan

Admin now: `ChangePlanDrawer` + `change-plan/*` (details page: `packages/ChangePackageDrawer`)

Design pass: one drawer for the list and the details page (`ChangePackageDrawer` wraps it), now «شراء باقة» (D12), on the right: the frame's title and close icon, the user card without the badge border or divider (the current plan as a grey chip, else «ـــــــ»), plans with their bundles through the shared `PlanPicker` (also used by Add user; one bundle at a time, D15), «متى يبدأ…» cards as the frame, the notice checkboxes next to their labels, «اضافة الباقة» grey until a plan and (for a plan sold in bundles) a bundle are chosen. No «طريقة تطبيق الباقة» here (D21). The bundle's ads are sent as `adsRemaining`. Checked on screen against all three drawer frames (within 3px) and with a real purchase; the message matches `5634:71105`. `5634:70414` is the drawer over the page; its page part waits on Main. `5634:72196` is the coupon message: checked with the Coupon group.

Phase 2 for this group: the D1 payment choice and invoice, «بعد الانتهاء من الباقة الحالية» (start after the current plan), and the email / in-app notices; today the plan and the bundle's ads start at once, with no invoice.


- [ ] Backend  
- [ ] Wired  
- [ ] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:71036`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-71036) | change plan-user | 500×1024 | ☑ | ☑ |
| [`5634:70967`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-70967) | change plan-user0 | 500×1024 | ☑ | ☑ |
| [`5634:70898`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-70898) | change plan-active | 500×1024 | ☑ | ☑ |
| [`5634:70414`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-70414) | users | 1440×1024 | ☑ | ☐ |
| [`5634:71105`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-71105) | update ad success mess | 445×66 | ☑ | ☑ |
| [`5634:72196`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-72196) | update ad success mess | 445×66 | ☑ | ☑ |

### Reset password

Admin now: `ResetPasswordModal`

Design pass: the frame's icons (lock, mail, clock, info), the send button on the right, the email on the right of the info row; the made-up «منذ 3 شهور» is gone: «آخر تغيير لكلمة المرور» shows only when the row carries `passwordChangedAt` (the column exists; the list sends it from phase 2). A phone-only user (D4a) sees the phone and «إلى رقم هاتفه», with the button disabled and «الإرسال برسالة نصية غير متاح بعد.» until the SMS link exists. Checked on screen with an email user and a phone-only user (no link sent); 353px against the frame's 361. `5634:71120` is the dialog over the page; its page part waits on Main.

Phase 2 for this group: the users list sends `passwordChangedAt`; the SMS link (D4a) through Twilio Messaging, opening the app's reset screen; when a user has both, the admin picks email or phone.


- [ ] Backend  
- [ ] Wired  
- [ ] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:71538`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-71538) | verification popup | 500×361 | ☑ | ☑ |
| [`5634:71120`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-71120) | users | 1440×1024 | ☑ | ☐ |

### Coupoun

Admin now: `AddCouponModal` + `add-coupon/*`

Design pass: the frame's tag, chevron and checkbox icons, labels and spacing; the coupon list as `5634:71598` (name over code); «ارسال الكوبون» on the right, grey until a coupon is chosen. The made-up fallback coupons in the admin are gone (D22): when the list fails the dialog says so; when it is empty it says «لا توجد كوبونات متاحة». A failed grant used to close the dialog and still say «بنجاح»; now the API's message shows in the dialog and it stays open. Checked on screen: 430px against 430, a failed grant (stays open, message shown) and a real one (toast matches `5634:72196`). `5634:71780` is the dialog over the page; its page part waits on Main.

Phase 2 for this group: `GET /admin/coupons` returns the real active codes for plans (D22); granting stores the users on the code so only they can use it (D23), checked at checkout; the grant shows in the user's coupon history.

- [ ] Backend  
- [ ] Wired  
- [ ] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:71560`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-71560) | hide ad popup | 500×430 | ☑ | ☑ |
| [`5634:71780`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-71780) | users - overview | 1440×1024 | ☑ | ☐ |
| [`5634:71598`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-71598) | hide ad popup | 500×430 | ☑ | ☑ |

### Coupoun for group

Admin now: `AddCouponModal` (several users) + `add-coupon/SelectedUsersSection`

Design pass: the same dialog with the selected-users box: «عرض القائمة» / «اخفاء القائمة», the list with avatar, name, type and the frame's remove icon. It opens from the new «منح كوبون خصم» button in the selected-rows bar (D24; before, nothing opened it). Checked on screen with 5 users: 498px collapsed and 720px open, against 498 and 720; removing a user updates the count. Figma shows `5634:71964` over a user's details page; its page part waits on group B.

Phase 2 for this group: as Coupoun, through `POST /admin/users/bulk/coupon`.

- [ ] Backend  
- [ ] Wired  
- [ ] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:71641`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-71641) | hide ad popup | 500×498 | ☑ | ☑ |
| [`5634:71685`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-71685) | hide ad popup | 500×720 | ☑ | ☑ |
| [`5634:71964`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-71964) | users - overview | 1440×1024 | ☑ | ☐ |

## B. User details (`5634:106218`)

### User profile

Admin now: `users/[id]/page.tsx`, `UserDetailHeader`, `profiles/IndividualProfileOverview`, `overview/*`

Design pass: breadcrumb «إدارة الحسابات › الأفراد › name» (the list's name follows the identity type), «العودة» in brand blue, the frame's chevrons and mail icon, «اجراءات», the plan chip as «الباقة …» in grey, no account type under an individual's email; the stats sit inside the header above its border, in the frame's order (الاعلانات first on the right); «البيانات الاساسية» in two columns with one divider (name, phone, type | email, WhatsApp) and «معلومات النشاط» starting with «تاريخ الانضمام», both with the yellow icon squares (D25). WhatsApp shows the phone when there's no WhatsApp number (D26). An empty identity-switcher slot no longer adds space. Checked on screen at 1440px: header rows on the frame's y (70 / 121 / 164 / stats 242), tabs and cards within 4px; an account with an office identity still shows the switcher.

Left as is (not in this group's frames): the small divider before «السجل» / «ملاحظات» (marks tabs about the whole account), the navy active tab (the page frame; the tab component `10749:192888` shows gold), and «الباقة العادية» when the user has no plan. «آخر نشاط» / «اخر تسجيل دخول» come from the user's sessions, so a user who never logged in shows «—».

- [ ] Backend  
- [ ] Wired  
- [ ] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:106480`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-106480) | users - overview | 1440×862 | ☑ | ☑ |
| [`10749:192713`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=10749-192713) | Frame 2147226241 | 1200×413 | ☑ | ☑ |
| [`10749:192888`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=10749-192888) | Component 24 (instance) | 1200×44 | ☑ | ☐ |

### Ads

Admin now: `ads/UserAdsTabContent`, `ads/UserAdCard`, `ads/AdDetailSheet`, `ads/UserAdsCreditCard`

Design pass:
- Credits row (`5634:106651`): full width under the tabs, the note and three cards (free ad, «رصيد الاعلانات الاساسية», «الاعلانات المميزة») with the frame's icons; no «باقة إعلانات» button (D30).
- Filters (`5634:106676`): one bordered bar, «الكل» first in brand blue; «مخفية» and «محذوف» (D27).
- Cards (`5634:106679` / `106680` / `106682` / `106683`): the frame's icons, «مهتم» (people who contacted about the ad), the badges «نشط / مخفي / مؤرشف / محذوف» («مؤرشف» = ended or closed, as in the app), buttons by state (D29), «تمييز» kept (D28).
- Sheet (`5634:111218` / `106271` / `111763`): 500px wide, the frame's close icon, «نوع الإعلان» as a noun («بيع») with the columns as the frame, stats and info spacing, features with dividers and the frame's icons, exchange «المطلوب» and features as text with dividers, footer buttons without icons, by state.
- The sheet's «مجاني» chip was made up (every ad said free): removed until phase 2 records whether an ad used the free credit or a bundle.

Checked on screen at 1440px with local test ads (active, featured, hidden, archived; rent and exchange): credits, filters and cards within 3px of the frame (cards 150px, as the frame), sheet within 4px; hiding a card's ad and «اعادة النشر» work and update the counts.

Phase 2 for this group: keep deleted ads (status, who, why) so «محذوف» fills (D27); the wallet sends each bundle's total and featured ads left (D30); record which credit an ad used, for the sheet's «مجاني» / bundle chip.

- [ ] Backend  
- [ ] Wired  
- [ ] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:106609`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-106609) | users - ads | 1440×1024 | ☑ | ☑ |
| [`5634:111218`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-111218) | ad details-sell | 1440×1024 | ☑ | ☑ |
| [`5634:106271`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-106271) | ad details-rent | 1440×1024 | ☑ | ☑ |
| [`5634:111763`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-111763) | ad details-exchange | 1440×1024 | ☑ | ☑ |

### Ads REPORT

Admin now: `ads/AdReportsTab`, `ads/AssignReportDialog`, `ads/ReportActionToast`

Design pass:
- List (`5634:111940`): full-width counts under the tabs, cards with the frame's menu icon, status then priority (a closed report shows only «مغلقة»), the row menu as `5634:106459` / `5634:112100`.
- Details (`5634:112267`): back arrow, date and chips, the reporter box with email and phone (each only when there is one) and a link that opens the reporter's account, reason and details with dividers, footer «اسناد لمسؤل» / «اغلاق البلاغ» / «حذف الاعلان».
- «اسناد البلاغ» (`5634:112746` / `5634:112832`): the field now filters by name or email as you type, as its placeholder says; email under each name (D31).
- Toast (`5634:112806`): the frame's icon and size; no «تراجع» after closing a report (D32).
- No attachments section: reports carry no attachments yet.
- Nothing in the app reports a listing yet, so on real data this tab shows its empty state.

Checked on screen at 1440px with three local test reports: tabs, counts, cards and menu within 4px of the frames (header now 94px, as the frame, which also lines up the ad details); assigning an admin from the row menu and closing a report from its details both save and update the counts.

Phase 2 for this group: admin job titles (D31); reopening a report (D32); attachments on reports; reporting a listing from the app.

- [ ] Backend  
- [ ] Wired  
- [ ] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:111940`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-111940) | ad details-report | 1440×1024 | ☑ | ☑ |
| [`5634:106459`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-106459) | activity dropdown | 147×116 | ☑ | ☑ |
| [`5634:112100`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-112100) | ad details-report dropdown | 1440×1024 | ☑ | ☑ |
| [`5634:112267`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-112267) | ad details-report details | 1440×1024 | ☑ | ☑ |
| [`5634:112806`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-112806) | update ad success mess | 445×58 | ☑ | ☑ |
| [`5634:112746`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-112746) | hide ad popup | 500×270 | ☑ | ☑ |
| [`5634:112832`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-112832) | dropdown | 464×196 | ☑ | ☑ |

### Actions (Ads)

Admin now: `ads/ConfirmActionDialog`, `ads/FeatureAdDialog`, `reports/AssignUserReportDialog`

Design pass: one dialog for the three frames (icon circle, title, text with the ad's full number, «السبب (اختياري)», the two notice boxes, buttons). It stays open while saving and shows the API's error if the action fails (it used to close first and fail silently on the cards). «اعادة النشر» on a hidden ad and «حذف الاعلان» in a report's details now open these dialogs too (the report used the browser's confirm box).

Backend (D33): `AdminUpdatePropertyDto` and `AdminRemovePropertyDto` take `reason`, `notifyEmail`, `notifyApp`; new `AdminAdNoticeService` tells the owner (persona of the ad) in the app with a push, and/or by email (reason escaped), never failing the action. Tests: notice service, properties service, reports service, controller and facade.

Checked locally: dialogs 500px wide, 493px tall against 500 for hide and republish (the delete one grows a line with a long ad name); hiding with a reason and «داخل التطبيق.» left the owner «تم إخفاء إعلانك … السبب: …» and `PROPERTY_HIDDEN {reason}` in the log; republish and delete sent their notices too. Email checked in unit tests only (no mail sent from local).

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:112538`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-112538) | delete ad popup | 500×500 | ☑ | ☑ |
| [`5634:112642`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-112642) | hide ad popup | 500×500 | ☑ | ☑ |
| [`5634:112702`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-112702) | hide ad popup | 500×500 | ☑ | ☑ |

### Deleted ad

Admin now: `ads/AdDetailSheet` (deleted state)

Design pass (`5634:111393`): the pink box with the red edge (تاريخ الحذف, بواسطة «name (مشرف)», السبب or «—»), then the ad as it was; «محذوف» chip; no footer. Deleted ads show only under «محذوف», not in «الكل» or the header's ad count.

Backend (D34): `removeReportedProperty` (both admin delete paths) stores the snapshot with the ad's save and chat counts; `findDeletedAds` (`ad-deletion.rules.ts`) adds them per persona to `GET /admin/users/:id`, with the admin's name; the default reason («تم حذف الإعلان بواسطة الإدارة بسبب بلاغ») shows as «—».

Checked locally: deleting AD103 with a reason moved the counts (الكل 3→2, محذوف 0→1) and its sheet matches the frame (box at the frame's y). Tests: snapshot write, deleted-ads read.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:111393`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-111393) | ad details-sell | 1440×1024 | ☑ | ☑ |

### Hide ad

Admin now: `ads/AdDetailSheet` (hidden state), `ads/ConfirmActionDialog`

Design pass (`5634:111577`): the blue box (تاريخ الاخفاء, بواسطة «name (مشرف)», السبب or «—») over the ad, «مخفي» chip, and one full-width «اعادة النشر» (no delete or feature on a hidden ad). Shared with the deleted box (`ModerationBox`).

Backend: `findAdminHides` (`ad-hide.rules.ts`) reads each hidden ad's newest admin `PROPERTY_HIDDEN` log entry (admin, time, and since D33 the reason) and `GET /admin/users/:id` sends it as `hiding`. No migration. An ad its owner hid, or one hidden before D33, shows no reason («—»), and one with no admin entry shows no box.

Checked locally: hiding AD101 with a reason shows the box at the frame's place (y155–271 vs 154–268) and the single button. Tests: newest entry wins, reason and admin, none when nothing is hidden.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:111577`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-111577) | ad details-sell | 1440×1024 | ☑ | ☑ |

### Empty state (Ads)

Admin now: empty state inside the tab next to it

Design pass: the ads tab with nothing to show (`5634:111211`): the frame's gold megaphone, title 16 and the grey line, 48px under the filters, no card around it (also for a filter with no ads). The reports tab with no reports (`5634:112517`): no counts row, the gold warning icon 100px under the tabs, «لا توجد أي بلاغات لهذا الاعلان» (the frame's «بلاغلات» is a typo). Nothing to wire.

Checked locally: icon 48px under the filters (as the frame) and the reports icon at y239 (frame 238).

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:111130`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-111130) | users - ads | 1440×1024 | ☑ | ☑ |
| [`5634:112415`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-112415) | ad details-report empty state | 1440×1024 | ☑ | ☑ |

### Requests

Admin now: `requests/UserRequestsTabContent`, `requests/IndividualRequestsView`, `requests/RequestDetailSheet`

Design pass:
- List (`5634:106684`): the frame's bar («الطلبات | فواتير الخدمات», النوع and الحالة menus as `5634:112536` / `112537`, «تصدير»), the table (type as plain text, the frame's status chips, offers «ـــــــ» for a private request, «منذ ساعتين» within a day, else the date), a real pager (8 a page; it used to be a fixed «6 من 8 طلبات» with three pages). «تصدير» downloads the filtered requests as CSV.
- Details (`5634:109931` private, `5634:110224` general, `5634:110841` general without offers): 500px, date / status / type chips, مجال التخصص, نوع الخدمة (the request's offer type), نطاق السعر, الموقع, آخر تحديث and, for a general request, عدد العروض; «الشركة» (the private request's company) or «الشركات» (those that sent an offer), each opening that company's account; الوصف; the request's photos as «مرفقات». The requester's own card at the bottom is gone from their own page (a company's view keeps it).
- The number keeps the app's «#000001» (the frame's «REQ-001» isn't what the app shows); «فواتير الخدمات» is the next group. The «users - plans» frame `10700:253888` filed here belongs to Plans and moved there.

Backend: `GET /admin/users/:id/requests` adds `offersCount`, `updatedAt`, `targetCompany` and `offerCompanies` (`withAdminExtras`, admin only; the app's request read is unchanged). Test added.

Checked locally with five test requests (private pending / answered, general with 0 / 2 offers, accepted): filters, menus, CSV and both sheets as the frames.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:106684`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-106684) | users - requests | 1440×1024 | ☑ | ☑ |
| [`5634:112528`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-112528) | Buttons | 68×34 | ☑ | ☑ |
| [`5634:112532`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-112532) | Buttons | 73×34 | ☑ | ☑ |
| [`5634:109931`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-109931) | users - requests details | 1440×1024 | ☑ | ☑ |
| [`5634:110224`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-110224) | users - requests details 1 | 1440×1024 | ☑ | ☑ |
| [`5634:110841`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-110841) | users - requests details state | 1440×1024 | ☑ | ☑ |
| [`5634:112536`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-112536) | Dropdown (instance) | 147×112 | ☑ | ☑ |
| [`5634:112537`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-112537) | Dropdown (instance) | 147×180 | ☑ | ☑ |

### Empty state (Requests)

Admin now: empty state inside the tab next to it

Design pass (`5634:107135`): the frame's gold clipboard and shadow, «لا توجد طلبات عروض أسعار» (or «لا توجد طلبات خاصة / عامة» under that filter) and «ستظهر الطلبات هنا فور اضافتها من المستخدم.», no card around it, under the bar (icon 70px below it; frame 69). Shared by the individual and company views. Nothing to wire.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:107055`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-107055) | users - requests | 1440×1024 | ☑ | ☑ |

### Requests-Invoices

Admin now: `requests/ServiceInvoicesView`, `requests/InvoicePrint` (the «فواتير الخدمات» switch did nothing before)

Design pass (`5634:106914`): the switch's second view: the invoices companies sent to the persona as the frame's cards (number, service, amount in green, «تم الدفع في: …» or «بانتظار الدفع / متأخرة · الاستحقاق: …» or «ملغاة» with the amount struck through, «تحميل»), 4 a page with the shared pager; the bar has only «تصدير» (CSV of the invoices). «تحميل» prints the invoice (D35).

Backend: `GET /admin/users/:id/service-invoices?identityId=` (`getServiceInvoicesForUser`): the persona's invoices as the client sees them in the app (one they removed from their list stays out), newest first, through the app's own invoice view. Tests added.

Checked locally with five test invoices (paid, pending, overdue, cancelled, a second page): cards, pager, CSV and the print preview.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:106914`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-106914) | users - invoices | 1440×1024 | ☑ | ☑ |

### Empty state (Requests-Invoices)

Admin now: empty state inside the tab next to it

Design pass (`5634:107225`): the gold receipt icon, «لا توجد فواتير خدمات حتى الان» and its line, under the bar (done with Requests-Invoices; «تصدير» disabled). The frame's النوع / الحالة buttons are left out: the invoices view has no such filters (`5634:106975` shows only «تصدير»).

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:107146`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-107146) | users - requests | 1440×1024 | ☑ | ☑ |

### Opened pic

Admin now: `requests/PhotoViewer` from `requests/RequestDetailSheet`

Design pass (`5634:110840`): a request's photo under «مرفقات» opens in the frame's 798×615 box (#2E2C36 behind it), centred over the page and the sheet, the photo fitted inside; a click outside or Escape closes only the viewer (it used to open the photo in a new tab). Nothing to wire.

Checked locally: the box at (321, 205) 798×615, as the frame; Escape leaves the sheet open.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:110529`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-110529) | users - requests details 8 | 1440×1024 | ☑ | ☑ |

### Plans

Admin now: `packages/UserPackagesTabContent`, `packages/UpgradePackageDialog`

Design pass (`10700:253888`, the newer of the two frames): the tab is «الباقات»; «رصيد الاعلانات» with «ترقية الباقة», the four credit cards (D36) and «الاعلان المجاني مستخدم / متاح.»; «سجل الباقات» with «تصدير الكل» and the history two to a row: dot, plan, «تاريخ الانتهاء» / «منتهية في», ID, the used-ads bar (navy, or red when finished) and «20/5» (the total, then the ads used).

Backend: the wallet's history items add `totalAds` (as the active slots already had) and an expired one says «منتهية في: …»; dates in Latin digits. Only the admin and the testing portal read `dateText`; the app formats its own dates.

The «ترقية الباقة» popup is the next group.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:107233`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-107233) | users - plans | 1440×1002 | ☑ | ☑ |
| [`10700:253888`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=10700-253888) | users - plans | 1440×1002 | ☑ | ☑ |

### Plans (packages popup)

Admin now: `packages/UserPackagesTabContent`, `packages/UpgradePackageDialog`

Design pass (`5771:124050`, over the tab in `5634:107324`): «باقات الإعلانات المتاحة», one 382px card per active plan for the persona (an office sees the office plans): the header (gold gradient for gold, a neutral silver, light grey for the rest), «مميزات الباقة» from the plan (تمييز, صور, مدة النشر, ظهور أعلى, then its own features), «خيارات الشراء» with the plan's bundles as radio cards, and «شراء الباقة» (disabled until a bundle is ticked). It gives the plan with that bundle's ads, the same call as the «شراء باقة» drawer; an API error shows on the card (it used to fail silently).

Checked locally: 875px wide as the frame; buying the gold 1-ad bundle took the gold card from 2 to 3 and closed the popup.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5771:124050`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5771-124050) | user plans | 875×604 | ☑ | ☑ |
| [`5634:107324`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-107324) | plans | 1440×1024 | ☑ | ☑ |

### Invoices

Admin now: `invoices/UserInvoicesDiscountsTabContent`

Design pass (`5634:107656`): «الفواتير» as the frame's table (رقم الفاتورة, المبلغ, الخصم «%10 (0.9 د.ك)» from the invoice's code, the status chips, «منذ 3 ساعات» within a day else the date, «تحميل»), «تصدير الكل» (CSV); «اكواد الخصم» as cards two to a row (name, code, «صالح حتى: … (ينتهي خلال N أيام)» or «انتهى في», «نشط / منتهي»), «اضافة كوبون» opening the coupon dialog of the actions and reloading the list after a grant. «تحميل» prints the invoice with Buyootna as the issuer, as D35's print view.

Backend: the granted coupons add `validUntil` and `status` from the code (on, started, not ended, not used up; a code no longer there counts as ended). Invoices already carried the discount. Tests added.

Also: «منذ 3 ساعات» (Arabic plural for 3–10) in the shared relative-time helper.

Checked locally (three test invoices, a 10% code ending in 4 days): table, CSV, print, the coupon card and the dialog.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:107656`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-107656) | users - invoices | 1440×1104 | ☑ | ☑ |

### Empty state (Invoices)

Admin now: empty state inside the tab next to it

Design pass (`5634:109867`): with no invoice and no coupon, the gold receipt, «لا توجد فواتير حتى الآن» and its two lines, no cards (done with Invoices). `5634:106466` is the reports row menu again (built in Ads REPORT), nothing here.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:109867`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-109867) | users - invoices | 1440×1024 | ☑ | ☑ |
| [`5634:106466`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-106466) | activity dropdown | 147×116 | ☑ | ☑ |

### Reports

Admin now: `reports/UserReportsTabContent`

Design pass (`5634:107809`): the counts as the frame's tinted cards (total orange, open blue, closed grey) with a full-width line under them; report cards three to a row (reason · number, «name · 12 يوليو 09:30 ص», status then priority, a closed report shows only «مغلقة»), the frame's ⋮ icon and row menu (as the ad reports). Reporter names are isolated so a Latin name doesn't reorder the date (here and in the ad reports). The toast, the dialogs and the empty state are their own groups below.

Data note: the tab lists reports against the selected persona (`targetIdentityId`), which the app sets on every report; nothing to wire.

Checked locally with four test reports (open / closed, three priorities): counts 64px tall and cards within 2px of the frame.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:107809`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-107809) | users - reports | 1440×1024 | ☑ | ☑ |

### Report details

Admin now: `reports/ReportDetailDrawer`, `reports/AssignReportModal`

Design pass (`5634:109716` open, `5634:109565` closed): 500px, «بلاغ رقم # RP-… · reason» (the doubled «#» is gone), «reporter · date» with the chips (status, and the priority while open), the frame's close icon; the reporter box (#F9FAFE, email and phone with their icons, the link to the account), reason and details as text with dividers; «اسناد لمسؤل» and «اغلاق البلاغ» only on an open report. Same look as the ad report details (Ads REPORT); no «مرفقات» (reports carry none). The assign dialog and the toast are Actions (Reports).

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:109565`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-109565) | users - report details | 1440×1024 | ☑ | ☑ |
| [`5634:109716`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-109716) | users - report details 1 | 1440×1024 | ☑ | ☑ |

### Actions (Reports)

Admin now: `ads/AssignReportDialog`, `ads/ReportActionToast` (shared with Ads REPORT)

Design pass (`5634:112756` / `112766` dialog, `5634:112862` admin list, `5634:112819` toast): the same dialog, list and toast as the ad reports, so the user reports tab and its drawer now use those (type a name or email, D31's email line; the toast without «تراجع», D32, at the top of the page). The tab's own copies (`AssignUserReportDialog`, `AssignReportModal`, `ReportSuccessToast`) and the old green bar above the cards are gone.

Checked locally: assigning from the row menu saved and showed «تم اسناد البلاغ إلى … بنجاح.»; closing from the drawer saved, closed the drawer and showed «تم وضع علامة تم الحل (مغلق) للبلاغ بنجاح.»; dialog 500px, toast 445px.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:112756`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-112756) | popup | 500×270 | ☑ | ☑ |
| [`5634:112862`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-112862) | dropdown | 452×196 | ☑ | ☑ |
| [`5634:112819`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-112819) | toast | 445×58 | ☑ | ☑ |
| [`5634:112766`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-112766) | popup | 500×272 | ☑ | ☑ |

### Empty state (Reports)

Admin now: empty state inside the tab next to it

Design pass (`5634:109558`): the gold warning icon (the same as the ad reports' empty state), «لا توجد بلاغات» and its line, no card, 153px under the tabs (as the frame, measured). Nothing to wire.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:109500`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-109500) | users - reports empty state | 1440×1024 | ☑ | ☑ |

### Reviews

Admin now: `ratings/UserRatingsTabContent`

Design pass (`5634:108975`): «ملخص التقييم» with a header line, the bars per star on the right and «★ 4.5 / N تقييم» on the left (they were swapped), the frame's bar colours; «اراء المستخدمين» with a header line and a scrolling list: photo, name, time, the delete icon, the text, and the frame's 👍 (n) | 👎 (n). Nothing to wire (the API already sends the breakdown and the reactions).

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:108975`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-108975) | users - review | 1440×1342 | ☑ | ☑ |

### Delete

Admin now: `ratings/DeleteReviewDialog`

Design pass (`5634:112560`): 500px, the red trash circle (the ad delete dialog's icon), «حذف التعليق نهائياً؟» and its text, «نعم، احذف» red and «إلغاء». It now waits for the delete: it used to close at once and drop a failed delete silently; now it stays open and shows the API's message.

Checked locally: 500×260 (frame 267); a failed delete (forced) kept it open with the server's message; a real one removed the review (4 → 3).

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:112560`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-112560) | delete ad popup | 500×267 | ☑ | ☑ |

### Empty state (Reviews)

Admin now: empty state inside the tab next to it

Design pass (`5634:109417`): the gold outline star with its shadow, «لا توجد أي اراء خاصة بالمستخدم» and its line, no card, where the frame puts it (star top 98px under the tabs, measured). Nothing to wire.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:109360`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-109360) | users - review empty state | 1440×1024 | ☑ | ☑ |

### Audit log

Admin now: `logs/UserLogsTabContent`

Design pass (`5634:107888`): the table as the frame, edge to edge in its card: «رقم العملية» (a short stable reference, «LOG-3F2A9C»: entries have no running number), «الاجراء» with what it was about on a second line, «المسؤل» with the avatar and «name (مشرف)» or «النظام», «8 يوليو 2026 - 10:30 ص», «عرض»; the shared pager under the card (it was «صفحة 1 من 3» with arrows), now showing up to five page numbers.

Backend: each entry adds `targetLabel` (`audit-target-label.rules.ts`, one query each for ads and reports): an ad «شقة للبيع بالسالمية» (a deleted one from its D34 copy), «بلاغ RP-…», «الباقة الذهبية», a coupon's name, «حظر / إيقاف / تفعيل الحساب», a notice's title. The admin's name falls back to their email instead of «مشرف». Tests added.

Checked locally (21 entries): labels on every row but one ad deleted before D34 kept copies.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:107888`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-107888) | users - audit log | 1440×1024 | ☑ | ☑ |

### Audit log details

Admin now: `logs/LogDetailDrawer`

Design pass (`5634:108076` delete, `5634:108496` hide, `5634:108752` other, `5634:112724` popup): 500px; «عملية رقم # LOG-… · action» and «8 يوليو 2026 - 10:30 ص»; the box (red for a delete, blue for a hide, grey otherwise) with نوع العملية, بواسطة and what the entry kept (السبب, الباقة, the coupon, the status, the notice's title, the report); for an ad entry «الاعلان» with its name and the ad as in the ad sheet (a deleted one from its D34 copy); on a hide entry whose ad is still hidden, «اعادة النشر» opens the republish dialog (the ads' one, with the reason and the notices, D33) and the page refreshes. The frame's popup button reads «اخفاء الاعلان», a slip: ours says «اعادة نشر الاعلان».

Data: the ads come from the user's page (already loaded, deleted copies included); no new API.

Checked locally: the three kinds of entry as their frames; republishing from a hide entry showed the ad again and added «إظهار اعلان» at the top of the log.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:108076`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-108076) | users - audit log details | 1440×1024 | ☑ | ☑ |
| [`5634:108496`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-108496) | users - audit log details 1 | 1440×1024 | ☑ | ☑ |
| [`5634:112724`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-112724) | unhide ad popup | 500×500 | ☑ | ☑ |
| [`5634:108752`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-108752) | users - audit log details 2 | 1440×1024 | ☑ | ☑ |

### Notes

Admin now: `notes/UserNotesTabContent`, `notes/DeleteNoteDialog`

Design pass (`5634:109222`): cards (title, text, «author · منذ …»), newest first, scrolling past 300px; the pencil only on one's own notes, the bin on all; the composer «اكتب ملاحظة داخلية....» with «اضف الملاحظة» / «إلغاء» (the frame's «إالغاء» is a typo); editing fills the composer and the button reads «تحديث الملاحظة»; a failed save shows the server's message.

Backend: `PATCH /admin/notes/:id` now takes the signed-in admin and refuses another admin's note (403, «يعدّل الملاحظة كاتبها فقط»); a note whose author was removed stays editable. Deleting is open to every admin, as the frame shows the bin on every card.

Checked locally: added and edited a note; another admin's note shows no pencil and the API answers 403 to editing it.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:109222`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-109222) | users - notes | 1440×1024 | ☑ | ☑ |

### Empty state (Notes)

Admin now: empty state inside the tab next to it

Design pass (`5634:109424`): no card; the gold note icon and its shadow from the frame, «لا توجد أي ملاحظات حاليا» and «ستظهر الملاحظات هنا فور اضافتها من المشرفين.», 20px above the composer, which stays usable. No API change.

Checked locally on an account with no notes: the icon sits 26px under the tabs, as in the frame.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:109424`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-109424) | users - notes empty state | 1440×1024 | ☑ | ☑ |

### Change plan

Admin now: `ChangePlanDrawer` + `change-plan/*` (details page: `packages/ChangePackageDrawer`)

Design pass (`6105:74004`, `6105:73916`, `6105:73828`): the list's drawer, titled «تغيير الباقة» here (the list keeps «شراء باقة», D12), with the frames' medium section titles and 14px bold plan names. Unchosen plans keep the radio (the frames draw a square box; it's one choice). No «طريقة تطبيق الباقة» (D21), though `6105:73325` (the drawer over a page) still shows it: the three drawer frames win. The success message «تم تغيير الباقة بنجاح.» is `5634:113517`; `5634:113530` is the coupon message, for the Coupon group.

Backend: a plan change from the admin now also sets the account's shown plan (`User.activePlanId`), as a purchase in the app does; before, the header, the list's «الاشتراك» and its filter kept the old plan. The page reloads after the change. Phase 2 as in the list's group: «بعد الانتهاء من الباقة الحالية», the notices and the D1 invoice.

Checked locally: from the details page, الذهبية with «باقة 1 اعلان» → the message, and the header went from «الباقة الاساسية» to «الباقة الذهبية».

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`6105:74004`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=6105-74004) | change plan-user | 500×1024 | ☑ | ☑ |
| [`6105:73916`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=6105-73916) | change plan-user0 | 500×1024 | ☑ | ☑ |
| [`6105:73828`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=6105-73828) | change plan-active | 500×1024 | ☑ | ☑ |
| [`6105:73325`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=6105-73325) | users | 1440×1024 | ☑ | ☐ |
| [`5634:113517`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-113517) | update ad success mess | 445×66 | ☑ | ☑ |
| [`5634:113530`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-113530) | update ad success mess | 445×66 | ☑ | ☑ |

### Coupoun

Admin now: `AddCouponModal` + `add-coupon/*`

Design pass (`5634:112664`): the list's dialog, opened from اجراءات › «منح كوبون خصم»; 430px against the frame's 428 (the list's `5634:71560` is 430), «ارسال الكوبون» grey until a coupon is chosen (as the list). The message «تم اضافة كوبون خصم للمستخدم “name” بنجاح.» is `5634:113530`. `5634:113126` is the dialog over the overview tab; its page part is the Overview group's.

Backend: the coupon emails escaped nothing: the user's name and the code went into the HTML as they were. Now escaped, through one shared `core/mail/escape-html.ts` (the ad notices use it too). Phase 2 as the list's Coupoun group: real codes (D22), the grant kept on the code (D23), the in-app notice.

Checked locally: granted a coupon from the user page; the message names the user.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:112664`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-112664) | hide ad popup | 500×428 | ☑ | ☑ |
| [`5634:113126`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-113126) | users - overview | 1440×1024 | ☑ | ☐ |

### Features override

Admin now: `packages/AddExceptionalFeatureDrawer`

Design pass (`9062:138895`, D37): rebuilt to the frame: 500px, the title and close icon, five fields (14px medium labels, 46px boxes with the frame's up/down caret: top +1, bottom −1, arrow keys too; digits only), «مدة المميزات» as a box with the frame's calendar opening the date picker (no past days), the notice boxes, «إضافة المزايا» grey until there is something to grant. The two toggles are gone (D37). A failed grant shows the API's message and the drawer stays open; it used to close silently. Opens empty each time. The message «تم منح مميزات استثنائية للمستخدم “name” بنجاح.» is `5634:113543`; `5634:113558` is the drawer over the overview tab (its page part is the Overview group's).

Backend: `featuredAdsCount` on `POST /admin/users/:id/exceptional-feature`: a second credit of that many ads with `perkFeatured` (until «مدة المميزات», like the basic ads), so each ad published from it is featured; the app's wallet already marks it featured. In the notices («N إعلان مميز») and the audit log. The page reloads after a grant.

Checked locally: 2 basic + 1 featured (the caret) + 10 photos with «داخل التطبيق» → the message, and two credits: 2 ads and 1 featured ad, both with 10 photos; the drawer within 1px of the frame.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:113558`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-113558) | users - overview | 1440×1024 | ☑ | ☐ |
| [`5634:113543`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-113543) | update ad success mess | 445×66 | ☑ | ☑ |
| [`9062:138895`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=9062-138895) | add user default | 500×1024 | ☑ | ☑ |

### User profile: activity dropdown

Admin now: `UserActivityDropdown` (the ⋮ menu on the user page)

Design pass (`5634:112892`, D38): the header's «اجراءات» menu as the frame: no icons, 14px regular, 32px rows, the frame's shadow, 147px wide; «ارسال اشعار», «شراء باقة», «منح ميزة استثنائية», «منح كوبون خصم», «تعطيل الحساب» (amber), «حظر المستخدم» (red). A suspended account gets «إعادة التفعيل» in place of «تعطيل الحساب», a banned one «إلغاء حظر المستخدم» in place of both, as the list (D12).

Wired: four of the old items did nothing on this page («ارسال اشعار», «وضع علامة التوثيق», «تعطيل الحساب», «حظر المستخدم»). They now open the list's dialogs (notice, suspend, ban, reactivate), and the page reloads with the new status. No API change; the suspend days and reason, and the ban options, stay phase 2 as in the list's groups.

Checked locally on a test user: a notice sent; suspend → «موقوف» and the menu offers «إعادة التفعيل»; reactivate → «نشط»; ban → «محظور» with «إلغاء حظر المستخدم»; unban → «نشط». Each with its message.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`5634:112892`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-112892) | activity dropdown (instance) | 147×184 | ☑ | ☑ |

## C. Plans (`5634:113766`)

### Plans tab with the «باقات الإعلانات المتاحة» popup

Admin now: `packages/UserPackagesTabContent`, `packages/UpgradePackageDialog`

Design pass: `10700:253672` is the same popup as `5771:124050` (B › Plans (packages popup)), and `5634:113769` is it over the user's «الباقات» tab (`5634:107324`, B › Plans); both were built and checked there. Rechecked on screen: 875px wide like the frame; its height follows each plan's feature list (the frame's gold plan lists five, the local one two: 528px against 604, the same rows and spacing). «شراء الباقة» stays grey until a bundle is ticked, as in B. No code change.

- [x] Backend  
- [x] Wired  
- [x] Works

| Node | Frame | Size | Design | Identical check |
|---|---|---|:-:|:-:|
| [`10700:253672`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=10700-253672) | user plans | 875×604 | ☑ | ☑ |
| [`5634:113769`](https://www.figma.com/design/UKbISBqMsuU82l0FGIev5L/?node-id=5634-113769) | plans | 1440×1024 | ☑ | ☑ |

---

103 frames in all. In the tables, change ☐ to ☑ when a frame is done.
