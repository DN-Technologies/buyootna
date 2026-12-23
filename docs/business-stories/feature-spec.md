# Feature specification

Each feature lists the 17 fields the brief asks for. Shared rules (flag, Arabic RTL, 404 for non-audience, notifications grouping, pagination, tests on every PR) are in `README.md` and `architecture.md` and are not repeated. "Biz" = the company or office persona. Sizes: S < 2 days, M ≈ 3–5, L ≈ 1–2 weeks, XL > 2 weeks.

Every feature's tests include: API unit/service specs, an authorization spec (another business and a random customer get 404), the existing stories/clients suites green, `tsc`, `lint:rtl`, docs check, and a manual run on the simulator against the local API.

---

## Module A — Audience and privacy

### A1 · Private stories · ✅ Done
1. **ID** A1 · 2. **Name** Private stories (قصص خاصة)
3. **Objective** Let a biz choose who can see each story.
4. **User stories** As a biz owner I post an offer only to my clients / chosen lists / chosen clients / a smart segment, so outsiders never see it. As a customer I only see stories meant for me.
5. **Flow** Composer → «الجمهور» row (default «الجميع») → sheet: الجميع · كل العملاء · عملاء محددون · قوائم · شرائح ذكية (A2) → choose → summary chip on the preview → publish.
6. **UX/UI** One row, closed by default; a lock icon on the preview and on the author's own story when not public; in the tray the author sees «خاصة · ٤٣».
7. **Front end** `AudienceRow`, `AudienceSheet`, `ClientPicker` (search, multi-select, sticky «تم (n)»), `ListPicker`; hooks `useAudienceSpec`.
8. **Back end** `stories.visibility.ts` (predicate) applied to all 8 read paths; `publish` accepts `audience` + `audienceSpec`; `AudienceResolver.resolve(bizId, spec)`; `StoryAudienceMember` rows written in the publish transaction.
9. **Database** `Story.audience`, `audienceSpec`, `createdByUserId`; `StoryAudienceMember`.
10. **Authorization/privacy** Only the biz's own clients/lists/segments are accepted (ids checked with `businessIdentityId`); non-members get 404 on every path; private stories can't go into highlights; chat reply to a private story only by a member.
11. **Notifications** None to customers (no "you were chosen" push; the story just appears).
12. **Edge cases** Empty audience → publish refused with «لا يوجد عملاء في هذا الجمهور»; client removed from book after publish keeps seeing until expiry (snapshot, shown in help text); viewer blocks the biz → dropped; external clients counted separately; author switching persona sees it as author only on the biz persona.
13. **Dependencies** A3, F-1, F-2.
14. **Tests** Predicate parity (SQL vs Prisma) on fixtures; each read path with member / non-member / author / blocked; publish with foreign list id → 400; feed EXPLAIN check.
15. **Acceptance** A story for list VIP is in VIP members' feed and rings, absent everywhere for others including direct `GET /stories/authors/:id` and view/report/chat-reply calls (404); public stories unchanged; production payload unchanged with flag off.
16. **Size** L · 17. **Risks** Leak via a missed path (mitigated by predicate + per-path specs); feed latency.

### A2 · Smart audiences · ✅ Done (decisions 51–55)
1. A2 · 2. Smart audiences (شرائح ذكية)
3. Dynamic segments the biz defines once and reuses.
4. As a biz I define «مشترون، الفروانية، ٢٠٠–٣٥٠ ألف، ٣ غرف» and post to it; it updates as clients change.
5. Clients → «الشرائح» → «شريحة جديدة» → add conditions (field · comparison · value), choose «كل الشروط / أي شرط» → live count → save. In the composer it appears under «شرائح ذكية».
6. Condition rows as chips; count updates as you edit (debounced); explain each condition in plain Arabic.
7. `SegmentsScreen`, `SegmentEditor`, `ConditionRow`, `SegmentCountBadge`.
8. `SegmentsService` CRUD; rules parsed field by field (`segment-rules.ts`) and matched in code over the book (`segment-matcher.ts`, decision 52), fields: intent, category, governorate, budget, rooms (recorded or shared, decision 51), client status, list membership, engagement (events in the last 7/30/90 days), lead stage. Count endpoint.
9. `AudienceSegment`.
10. Only own clients; rules validated by schema; only opt-in/business-recorded preferences (decision 5).
11. None.
12. Nested groups limited to one level (AND of ORs / OR of ANDs) to stay understandable; a deleted list referenced by a segment → condition shown as «قائمة محذوفة» and ignored; zero matches allowed but warned.
13. A3, D1, F-3.
14. Rule→SQL unit tests per field and op; injection attempts rejected; count equals resolver result.
15. Segment count equals the number of members a story gets; editing a client's preference changes the segment's next count.
16. L · 17. Query cost on large books (indexes, count cached 5 min).

### A3 · Customer lists · ✅ Done
1. A3 · 2. Customer lists (القوائم)
3. Named groups of clients for targeting and follow-up.
4. As a company or office I keep VIP, مستثمرون, جاهز للشراء, عملاء الإيجار, عملاء جدد and my own lists, and add or remove clients one by one or in bulk.
5. «قائمة العملاء» → «القوائم» → tap a suggested chip or «قائمة جديدة» → open a list → «إضافة عملاء» (multi-select from the book) / long press a member → «إزالة من القائمة» / ⋮ rename or delete. On a client's page: «القوائم» → «إدارة القوائم» → tick or untick lists.
6. List rows with colour dot and size («عميل واحد», «2 عملاء», «لا يوجد عملاء»); suggestions as gold-outlined chips with a plus icon; empty and error states; sheets in the client book's style (`ClientSheet`).
7. `ClientListsScreen`, `ClientListScreen`, `ListNameSheet`, `ListActionsSheet`, `PickClientsSheet`, `ClientInListsSheet`, `CheckRow`, `useClientLists`/`useClientListMutations`, `lists/strings.ts`. Routes `/client-lists`, `/client-list/[id]` (in the company group, also used by offices).
8. `ClientListsService` + `ClientListsController` at `/business-stories/client-lists` (lists + suggestions + `?clientId` membership, create, rename, delete, `POST :id/members`, `POST :id/members/remove`), `BusinessStoriesGuard` (404 when the flag is off). Members via `GET /users/profile/clients?listId=`. Offices: `ClientBookGuard` on the book's controller; `companyOf` accepts OFFICE.
9. `ClientList`, `ClientListMember`, enum `ClientListKind` (`prisma/business-stories.prisma`, migration `20261208130000_client_lists`).
10. Every query scoped to the business; another business's list or client → 404; bulk add refused entirely if one client isn't the business's.
11. None.
12. Duplicate names → 409 «يوجد قائمة بهذا الاسم»; >50 lists → 400; deleting a list keeps its clients; deleting a client removes its memberships (cascade); suggestions are chips (not auto-created), hidden once a list of that kind or name exists.
13. F-1 (office client book, built here).
14. API: `client-lists.service.spec.ts`, `business-stories.guard.spec.ts`, office + `listId` cases in `company-clients.service.spec.ts`. App: `clientLists.spec.tsx`, office menu entry in `office-more.spec.tsx`.
15. An office and a company can make lists, add several clients at once, see who is in which list, and nobody else can see or change them.
16. M · 17. Low.

### A4 · Audience exclusions · ✅ Done
1. A4 · 2. Exclusions (استثناء)
3. Hide a story from specific clients or lists without changing their lists.
4. As a biz I post to «كل العملاء» except «إيجار» and two named clients.
5. Audience sheet → «استثناء» section → pick clients/lists.
6. Excluded shown as red-outlined chips; summary «٤٣ عميلاً · مستثنى ٥».
7. Reuses pickers with `mode="exclude"`.
8. Resolver subtracts exclusions last (exclusion always wins).
9. Inside `audienceSpec`.
10. Same ownership checks.
11. None.
12. Excluding everyone → same empty-audience refusal; a client both included and excluded → excluded.
13. A1.
14. Resolver unit tests for precedence.
15. An excluded client in an included list gets 404 on the story.
16. S · 17. Low.

### A5 · Audience preview · ✅ Done
1. A5 · 2. Audience preview (معاينة الجمهور)
3. Show exactly who will see the story before publishing.
4. As a biz I see «سيرى القصة ٤٣ عميلاً» with where they come from, who is excluded, and why each person qualifies.
5. Audience sheet footer → «عرض الجمهور» → list with reason chips («قائمة VIP», «شريحة: مشترون الفروانية», «مطابقة ٨٥٪»).
6. Count large at top; sections «من القوائم», «من الشرائح», «مستثنون», «خارج التطبيق (لن يروا القصة)».
7. `AudiencePreviewSheet`.
8. `POST /business-stories/audience/preview` → `{ total, bySource[], excluded[], external[], members(page) }` using the same resolver as publish.
9. None.
10. Only names the biz already has in its book; no data from outside the book.
11. None.
12. Large audiences paginated; preview older than 10 min re-run on publish (count can differ: toast).
13. A1, A4 (A2 and D2 add reasons later).
14. Preview == published members on fixtures.
15. Preview total equals `StoryAudienceMember` count after publish.
16. M · 17. Low.

---

## Module B — Interactive stories and property marketing

### B1 · Interactive property cards · ✅ Done
1. B1 · 2. Property card (بطاقة العقار)
3. Turn the existing listing link into a live, tappable card.
4. As a customer I see the listing's photo, type, area, price, size, rooms and bathrooms on the story and open the listing with one tap. As a biz I attach one of my listings in the composer (existing picker).
5. Composer → existing «ربط إعلان» picker → publish. Viewer: card at the bottom → tap → listing.
6. Glass card (`STORY_GLASS`): cover photo at the start, «<category> <type> · <location>», price in KWD with Western digits (or «السعر غير معلن»), facts line «350 م² · 5 غرف · 1 حمام» with only what the listing has, chevron.
7. `StoryPropertyCard` (+ `storyCardFacts`, `hasStoryCard`), shown by `StoryFooter` instead of the «عرض الإعلان» pill when the flag is on **and** the server sent the card fields; otherwise the pill (app/API mismatch never shows a wrong «السعر غير معلن»).
8. `StoryListingCardsService.fill(userId, answer)` in the stories controller: with the flag on for the caller, one query fills `price`, `areaSize`, `beds`, `baths` on every `property` link of the answer (feed, mine, author, archive, highlights, publish). With it off it returns the answer untouched, with no query.
9. None (reads `Property`).
10. Unchanged: a card only for the author's own ACTIVE listing (existing mapper rule).
11. None.
12. Listing deleted / no longer active / moved → no card (existing rule). **Moved to B6:** showing a closed listing as «غير متاح» (needs the per-caller flag in the mapper; B6 changes those rules anyway). **Moved to C1:** the `StoryEvent` table and the «مهتم» button (first feature that needs events).
13. Step 0.
14. API: `story-listing-cards.service.spec.ts` (flag off: identical answer and no query; flag on: one query fills every link; nested highlights). App: `StoryFooter.spec.tsx` (flag off pill, flag on card, missing fields fall back to pill, missing facts, no listing). Simulator check (iPhone 17 Pro, local API).
15. Flag off: story answers byte-identical to before and the app shows the pill. Flag on: card shows the listing's current price/size/rooms; tapping it opens the listing.
16. M · 17. Card covering media on small phones (watch in Beta).

### B2 · Story polls · ✅ Done
1. B2 · 2. Polls (استطلاع)
3. Learn what customers want.
4. As a biz I ask «شقة أو فيلا؟» with 2–4 options; as a customer I vote once and see results.
5. Composer → «استطلاع» → question + options → publish. Viewer: tap an option → results bars.
6. Glass poll sticker; after voting, percentages animate; author sees counts and voter list.
7. `StoryPollSticker`, `PollEditorSheet`, `PollResultsSheet`.
8. `POST /business-stories/stories/:id/poll/votes`; results in story payload; author `GET …/poll/voters` (paginated).
9. `StoryPoll`, `StoryPollVote`; `POLL_VOTE` event.
10. Vote only if story visible (predicate); voter list only to author.
11. Grouped «٢٠ صوتاً جديداً» at most hourly (optional, off by default).
12. Vote change not allowed (one vote, like Instagram); story deleted → poll deleted; results visible to voters unless the business turns them off per poll (owner, decision 24); the business sees names and answers (decision 25).
13. F-3.
14. Unique vote race test; non-visible story vote → 404.
15. Votes persist; counts match; one vote per persona.
16. M · 17. Low.

### B3 · Book a viewing · ✅ Done
1. B3 · 2. Viewing request (حجز معاينة)
3. Turn interest into a booked visit.
4. As a customer I pick an available time from a story's property; as a biz I accept, decline or suggest another time; both get reminders.
5. Story card → «حجز معاينة» → day strip + free slots → confirm → a chat opens with the appointment proposal (existing UI) → biz accepts/declines/«وقت آخر».
6. Slots shown in Kuwait time; taken slots hidden; confirmation sheet; status visible in chat and in the leads inbox.
7. `ViewingSlotPicker`, `AvailabilitySettingsScreen` (biz); reuses chat proposal bubbles.
8. `ViewingsService`: availability CRUD, free slots (availability − accepted/pending proposals), `request` creates conversation + `ChatProposal` APPOINTMENT with `propertyId/storyId/businessIdentityId` in a transaction with a unique partial index to stop double booking; updates Lead → VIEWING_REQUESTED.
9. `ViewingAvailability`; 3 nullable columns on `ChatProposal`; partial unique index.
10. Only visible story + ACTIVE listing; slots only of that biz.
11. Biz: «طلب معاينة جديد»; customer: accepted/declined/new time (existing chat pushes) + 1-hour reminder (existing).
12. No availability set → «تواصل لتحديد موعد» opens chat instead; listing closes with pending requests → auto-decline with message; two customers same slot → second gets «هذا الموعد لم يعد متاحاً».
13. C4 (lead stage), B1.
14. Concurrency test on the unique slot; timezone tests (Kuwait, no DST).
15. A request appears in chat and leads; accepting blocks the slot for others.
16. L · 17. Availability model: weekly hours per business, the business accepts each booking (owner, decisions 30–31).

### B4 · Property video tours
1. B4 · 2. Video tour (جولة فيديو)
3. Richer video with room chapters.
4. As a biz I mark «الصالة 0:05، المطبخ 0:20»; as a customer I jump between rooms.
5. Composer (video) → «جولة» → scrub and add chapter labels → publish. Viewer: chapter chips above progress bar.
6. Chips scroll horizontally; tap seeks; current chip highlighted.
7. `TourChaptersEditor`, `TourChapters` overlay in `StoryVideo`.
8. `chapters` validated (sorted, inside duration, ≤ 12, label ≤ 20); `kind = TOUR`.
9. `Story.chapters`, `Story.kind`.
10. Author only.
11. None.
12. Chapters beyond trimmed length dropped; photo stories can't have chapters; existing 60 s cap kept (longer tours would need a new cap — not planned).
13. none (uses existing video pipeline + preload).
14. DTO validation tests; seek behaviour test.
15. Chapters show and seek on iOS and Android.
16. M · 17. expo-video seek accuracy on Android.

### B5 · Price drop stories · ✅ Done (decisions 41–45 replace points 6–9 and 12 where they differ)
1. B5 · 2. Price drop (تخفيض السعر)
3. Promote a reduced listing honestly.
4. When I lower a price, the app suggests a «تخفيض السعر» story showing old → new price and suggests clients who showed interest.
5. Edit listing price ↓ → toast «إنشاء قصة تخفيض؟» → composer pre-filled (overlay with old/new price, property card, audience suggestion «مهتمون سابقاً (٧)»).
6. Old price struck through, new price bold, percentage badge.
7. `PriceDropOverlay`, suggestion toast.
8. Property update records `PropertyPriceChange` when price decreases; `GET /business-stories/price-drops/:propertyId/suggestion` → overlay data + audience (own clients with INTERESTED/lead on it or a similar one).
9. `PropertyPriceChange`; `Story.kind = PRICE_DROP`, `overlay`.
10. Old price must be the real last price from history (server fills it, the app can't type it) — no misleading figures.
11. None automatic; nothing published without the author.
12. Price raised then lowered → compares with last price; drop < 1 % → no suggestion; story overlay refuses if price went back up since (re-validated at publish).
13. B1, C1, B6.
14. History write on edit; overlay validation.
15. Overlay shows server-verified prices; no story is created without the author tapping publish.
16. M · 17. Low.

### B6 · Sold / rented announcements · ✅ Done (decisions 36–40)
1. B6 · 2. Sold/rented (تم البيع / تم التأجير)
3. Keep stories truthful when a listing closes; let the biz celebrate a deal.
4. When I close a listing as sold, I'm warned about its live stories and can end them or post «تم البيع».
5. Close listing → reason (بيع/تأجير/أخرى) → sheet «لديك ٢ قصص نشطة لهذا العقار: إيقاف / إبقاء مع وسم «تم البيع» / نشر قصة إعلان».
6. Closed card shows «تم البيع» ribbon; actions hidden.
7. `ListingClosedSheet`, card ribbon.
8. Close endpoint accepts `closedReason`; service hook finds live stories, notifies author; interest/details/viewing endpoints refuse non-ACTIVE listings (409 «العقار لم يعد متاحاً»); hourly sweep for listings closed by expiry.
9. `Property.closedReason`, `Story.kind = CLOSED_DEAL`.
10. Author only.
11. Biz: `STORY_LISTING_CLOSED` when a listing with live stories closes by expiry.
12. Reopened listing → card active again; expiry (not a sale) → reason OTHER, no «تم البيع».
13. B1.
14. Refusal of actions on closed listings; sweep idempotence.
15. No customer can request a viewing or register interest on a closed listing; author is warned.
16. M · 17. Touches the listing close flow (shared with QA work) — small additive change.

### B7 · Early access
1. B7 · 2. Early access (وصول مبكر)
3. Reward VIP clients with first look at new listings.
4. As a biz I show a new listing to VIP for 48 h, then to everyone automatically.
5. Composer → audience (e.g. VIP) → «وصول مبكر» toggle → duration (24/48/72 h, custom) → publish. Badge «حصري لك» for members.
6. Countdown chip for the author; members see «حصري».
7. `EarlyAccessToggle`, badge.
8. `publicAt` honoured by the predicate (members before, everyone after); the story's 24 h lifetime counts from `publishedAt` → **the exclusive window can't exceed the story's life**, so B7 publishes a second, public story at `publicAt` (linked) via the scheduler.
9. `Story.publicAt`; uses F3 scheduling.
10. Enforced server-side by the predicate and the scheduler.
11. Optional author notice when it goes public.
12. Listing itself: stays public on the marketplace (stories-only exclusivity) — **confirm with owner**; listing closed during exclusivity → public story not posted.
13. A1, F3.
14. Time-travel tests around `publicAt`.
15. Non-members get 404 before `publicAt` and see the public story after.
16. M · 17. Product semantics (listing visibility) to confirm.

### B8 · Investment opportunity stories · ✅ Done (decisions 82–86 replace points 5, 8 and 9 where they differ)
1. B8 · 2. Investment opportunity (فرصة استثمارية)
3. Present income property figures clearly and honestly.
4. As a biz I show price, expected annual rent and yield; customers tap «اطلب معلومات».
5. Composer → template «فرصة استثمارية» → figures pre-filled from listing (`price`, `propertyIncome`) → editable expected rent → yield computed → publish.
6. Figures panel; every non-listing figure labelled «تقديري» and footer «الأرقام تقديرية وغير مضمونة».
7. `InvestmentOverlay`, `InvestmentEditor`.
8. Overlay validation: yield recomputed server-side from price and rent (app can't send a different %); `isEstimate` forced true for publisher-entered figures.
9. `Story.overlay`, `kind = INVESTMENT`.
10. Author only.
11. Via C2 for requests.
12. Missing price → can't compute yield, shows rent only; absurd yield (> 30 %) → confirm prompt.
13. B1, C2.
14. Yield computation and label enforcement tests.
15. No investment story shows a yield that doesn't follow from its displayed price and rent; disclaimer always shown.
16. M · 17. Regulatory wording — keep neutral.

---

## Module C — Leads and engagement

### C1 · Interested button · ✅ Done
1. C1 · 2. «مهتم»
3. One tap to say "I'm interested", recorded for follow-up.
4. As a customer I tap «مهتم»; as a biz I see who is interested per story and in my leads.
5. Viewer → heart/«مهتم» on the card or story footer → toast «تم إبلاغ الشركة باهتمامك» (undo 5 s).
6. Filled state persists; author's viewers sheet gets an «المهتمون» tab.
7. `InterestButton`, `InterestedTab`.
8. `POST/DELETE /business-stories/stories/:id/interest`; event INTERESTED (unique per story+actor); creates/updates Lead; rate limit (30/hour per persona); grouped notification.
9. `StoryEvent` (unique partial index), `Lead`, `LeadActivity`.
10. Only if story visible; biz can't be interested in own story; interest list only to author.
11. Biz `STORY_INTEREST` grouped hourly; per-category switch added to notification settings here.
12. Undo within 5 s deletes the event and reverts lead only if the lead was created by it; individual only (companies/offices can't express interest? → any persona except the author's account).
13. F-3, F-4, B1.
14. Idempotence, rate limit, lead creation/dedupe.
15. One lead per customer per property no matter how many stories they tap.
16. M · 17. Spam (rate limit, grouping).

### C2 · Request more details · ✅ Done
1. C2 · 2. «اطلب تفاصيل»
3. A short inquiry that lands where the biz already works: chat.
4. As a customer I ask for details without retyping my name and phone.
5. Card → «اطلب تفاصيل» → sheet with prefilled persona name/phone (read only), topic chips (السعر، الموقع، المعاينة، أخرى), optional note → send → chat opens with a structured message carrying the story and property.
6. Only missing fields asked; sent state; chat bubble shows the property card.
7. `DetailsRequestSheet`; chat bubble variant.
8. `POST /business-stories/stories/:id/details` → event DETAILS_REQUESTED → reuses `ChatMessagesService` to send a message with `storyId` (+ property) → Lead → CONVERSATION.
9. Event + lead only.
10. Visible story, ACTIVE listing.
11. Normal chat push.
12. Existing conversation reused; blocked pair → refused like chat today.
13. C1.
14. Chat integration test; duplicate within 1 min ignored.
15. The biz receives one chat message per request with the property attached; lead updated.
16. M · 17. Low.

### C3 · Story Q&A · ✅ Done
1. C3 · 2. Questions (أسئلة)
3. Public-friendly questions with moderated answers.
4. As a customer I ask a question; as a biz I answer privately (chat) or publicly (shown on the story, anonymous).
5. Author enables «الأسئلة» per story. Viewer → «اسأل» → text → sent. Author → questions inbox → answer privately / publicly / hide. Public answers show as a sticker sheet «أسئلة وأجوبة».
6. Public Q&A never shows asker name/avatar; author sees asker.
7. `AskSheet`, `QuestionsInbox`, `PublicQnASheet`.
8. `StoryQuestionsService`: ask (rate limit 5/hour/story, banned words via `core/content-filter`), list for author, answer(private→chat message; public→state ANSWERED_PUBLIC), hide, report.
9. `StoryQuestion`, `Story.questionsEnabled`.
10. Ask only if visible; public list only to story viewers; asker identity never in public payload (serializer test).
11. Biz `STORY_QUESTION` grouped; customer `STORY_QUESTION_ANSWERED`.
12. Story expired → questions still answerable for 7 days in inbox (private only); asker blocked biz → private answer refused.
13. F-3.
14. Anonymity serializer test, moderation, rate limit.
15. A public answer exposes no asker data in any API response.
16. L · 17. Abuse (filter + hide + report).

### C4 · Lead tracking · ✅ Done
1. C4 · 2. Leads (العملاء المحتملون)
3. One place to follow up every interested customer.
4. As a biz I see leads by stage, open one, see its history and move it forward, mark won/lost.
5. Profile → «العملاء المحتملون» → stage tabs/kanban-lite list → lead → timeline (story viewed, interested, chat, viewing) → actions: محادثة، إضافة للعملاء، تأهيل، تم، خسارة (سبب).
6. Stage chips with counts, filter by story/property/campaign, empty states per stage.
7. `LeadsScreen`, `LeadDetailScreen`, `LeadStatusSheet`.
8. `LeadsService`: list (cursor), detail with activities, manual status (QUALIFIED/CONVERTED/LOST + reason), add to client book; automatic forward moves from events; VIEWED stage only shown if the viewer later did something (a view alone never creates a lead).
9. `Lead`, `LeadActivity`.
10. Only own leads; customers never see leads.
11. None extra (events already notify).
12. Customer deletes account → lead keeps name snapshot, actions disabled; same customer, other property → separate lead.
13. C1, C2.
14. State machine tests (no backwards auto moves), dedupe.
15. Every interest/request/viewing appears on exactly one lead with full history.
16. L · 17. Scope creep into a full CRM — keep to stages + history.

---

## Module D — Smart matching

### D1 · Customer preference profiles
1. D1 · 2. Preferences (تفضيلات العميل)
3. Know what each client wants, with consent.
4. As a biz I record a client's wishes; as a customer I can share my saved searches with a business I choose and revoke it.
5. Biz: client profile → «التفضيلات» → form (بيع/إيجار، النوع، المناطق، الميزانية، الغرف). Customer: biz profile or a story → «شارك تفضيلاتي» → consent sheet listing exactly what is shared → share; Settings → «مشاركة التفضيلات» to revoke.
6. Consent copy explicit; shared badge on client profile «شاركها العميل».
7. `ClientPreferenceForm`, `SharePreferencesSheet`, `SharedPreferencesSettings`.
8. `PreferencesService`: business-recorded CRUD; share/revoke; read shared = customer's active Alerts while share active.
9. `ClientPreference`, `PreferenceShare`.
10. Shared data readable only by that biz, only while not revoked; never in other biz's queries.
11. Biz: «شارك عميل تفضيلاته معك», at most once a day per customer (decision 46).
12. Revoke → immediately excluded from segments/matching; customer not in book → sharing doesn't add them; the business sees what they shared first («شاركوا تفضيلاتهم»), then «إضافة إلى قائمة العملاء» or «تجاهل» (decision 47).
13. F-1.
14. Consent enforcement tests.
15. After revoke, no API returns that customer's alerts to the biz.
16. M · 17. Privacy wording — reviewed in PR.

### D2 · Smart property matching
1. D2 · 2. Matching (مطابقة ذكية)
3. Suggest who a property story is right for.
4. As a biz attaching a listing, I see «١٢ عميلاً مطابقاً» with reasons and add them to the audience.
5. Composer → after B1 attach → «عملاء مطابقون» row → list with score and reasons → select → audience SELECTED (+ reason "match").
6. Reason chips «✓ الميزانية ✓ المنطقة ✗ الغرف»; score as «٨/١٠ شروط».
7. `MatchesSheet`.
8. `MatchingService.forProperty(bizId, propertyId)`: own clients with preferences (D1), rules reuse `alert-matching.util` comparators; score = matched criteria / stated criteria; configurable weights per biz later (stored config, defaults equal).
9. None new (reads D1).
10. Opt-in data only; nothing sent to customers unless published to them.
11. None.
12. Client with no preferences → not listed; ties sorted by last interaction.
13. D1, A2, A1.
14. Scoring unit tests per criterion.
15. Every suggested client shows why; selecting them yields those exact audience members.
16. L · 17. Perceived accuracy — keep rules transparent.

### D3 · Matching insights · ✅ Done (decisions 62–65)
1. D3 · 2. Matching insights
3. Show whether matching works.
4. As a biz I see how many clients match my listings, on which criteria, and how matched audiences engaged.
5. Leads/insights screen → «المطابقة» card → per listing: matched, reached, interested, viewings.
6. Simple stat cards and per-criterion bars.
7. `MatchingInsightsScreen`.
8. Aggregates from `StoryAudienceMember(reason=match)` + events + leads.
9. None.
10. Own data only.
11. None.
12. No matched stories yet → empty state with how-to.
13. D2, F-3.
14. Aggregate tests on fixtures.
15. Numbers equal raw event counts.
16. M · 17. Low.

---

## Module E — Campaigns

### E1 · Story campaigns · ✅ Done (decisions 91–95)
1. E1 · 2. Campaigns (حملات)
3. Group stories and listings under one marketing effort.
4. As a biz I create «عروض الشتاء» with listings, audience and dates, and add stories to it.
5. Studio → «الحملات» → new → name, description, listings, audience, dates → save (DRAFT) → composer shows «ضمن حملة» picker.
6. Campaign card with status pill, dates, story count.
7. `CampaignsScreen`, `CampaignEditor`, `CampaignPicker`.
8. `CampaignsService` CRUD; story publish accepts `campaignId` (own, not archived); default audience from campaign.
9. `Campaign`, `Story.campaignId`.
10. Own only.
11. None.
12. Listing in campaign closes → flagged in campaign; campaign deleted → stories keep running, unlinked.
13. A1, F-3.
14. CRUD + ownership.
15. Stories carry their campaign; campaign shows them.
16. L · 17. Low.

### E2 · Campaign analytics · ✅ Done (decisions 101–105)
1. E2 · 2. Campaign analytics
3. Know what a campaign achieved.
4. As a biz I see reach, views, unique viewers, engagement, inquiries, viewing requests, qualified leads and attributed conversions.
5. Campaign → «الأداء» tab.
6. KPI tiles + per-story table that stacks into cards on phones; "تقديري" never used here (real counts).
7. `CampaignStatsTab`.
8. Reads `StoryStatsDaily` + today's live counts + leads with `campaignId`; reach = distinct viewers; engagement = viewers with ≥1 event / viewers.
9. Rollup (F-3).
10. Own only.
11. None.
12. Story removed from campaign → its past numbers stay counted until then? → counted by event's campaignId at event time.
13. E1, C4.
14. Aggregation equals raw counts.
15. Totals match the sum of stories' numbers; conversions only from leads marked CONVERTED with this campaign.
16. L · 17. Query cost (rollups).

### E3 · Campaign management · ✅ Done (decisions 96–100)
1. E3 · 2. Campaign states
3. Run campaigns over time.
4. As a biz I schedule, pause, resume, complete and archive.
5. Campaign → status actions.
6. Clear status pills; paused banner.
7. Status sheet in `CampaignEditor`.
8. State machine; cron for SCHEDULED→ACTIVE→COMPLETED; pause hides its live stories (predicate checks campaign not PAUSED) and pauses its scheduled ones.
9. `Campaign.status`.
10. Own only.
11. `CAMPAIGN_UPDATE` to the biz on automatic start/end.
12. Resume after end date → COMPLETED; archived read only.
13. E1, F3.
14. Transition table tests.
15. Paused campaign's stories are invisible to customers until resumed.
16. M · 17. Low.

---

## Module F — Team and publishing workflows

### F1 · Team stories
1. F1 · 2. Team (فريق العمل)
3. Employees create stories for the business.
4. As an owner I invite a Buyootna user as editor or manager; as an editor I switch to the business and draft stories.
5. Biz settings → «فريق العمل» → invite by phone → invitee accepts → the business appears in their persona switcher with a «عضو» badge.
6. Members list with roles; activity per member.
7. `TeamScreen`, `InviteMemberSheet`, persona switcher entry.
8. `BusinessMember`; auth: acting on a biz persona allowed for owner **or** active member; a `BusinessActor` resolved per request with role; every business-stories endpoint checks role; `createdByUserId`/`publishedByUserId` filled.
9. `BusinessMember`, Story user columns.
10. Owner only manages members; editors can't see leads/clients unless MANAGER; removal immediate. Security review + audit log.
11. Invite, accept, removal.
12. Invitee already owner of a company → still allowed (different biz); owner can't remove self; member's account disabled → access ends.
13. F3 (drafts) — built last by decision 2.
14. Role matrix tests on every endpoint.
15. An editor can't publish or read leads; removing a member cuts access on the next request.
16. XL · 17. Auth changes (own sub-flag `bstories-team`).

### F2 · Approval workflow
1. F2 · 2. Approvals (مراجعة القصص)
3. Managers check stories before they go out.
4. As an editor I submit; as a manager I approve, reject with reason or request changes; the editor resubmits.
5. Editor composer → «إرسال للمراجعة» → manager inbox → story preview → approve (publish now / at scheduled time) / reject / request changes.
6. Review inbox with badges; history timeline on each story.
7. `ReviewInbox`, `ReviewSheet`, `ReviewHistory`.
8. `reviewState` machine; publish requires APPROVED for editors; `StoryReview` rows.
9. `Story.reviewState`, `reviewedByUserId`, `StoryReview`.
10. Role checks from F1.
11. `STORY_REVIEW_REQUEST` to managers, `STORY_REVIEW_RESULT` to editor.
12. Media upload deadline vs long reviews → media kept while IN_REVIEW (PENDING upload deadline extended for review drafts, cleanup respects it).
13. F1.
14. State machine + role tests.
15. No editor story becomes visible without an approval record.
16. L · 17. Storage of unpublished media (cleanup rules).

### F3 · Scheduled stories · ✅ Done (decisions 66–75)
1. F3 · 2. Scheduling (جدولة)
3. Publish at the right time without being online.
4. As a biz I choose «غداً ٧:٠٠ م» and the story goes live then.
5. Composer → «نشر» long-press or «جدولة» → date/time picker (Kuwait time) → upload now → SCHEDULED in studio «مجدولة» row → edit time / cancel.
6. Scheduled row with countdowns; failure badge.
7. `ScheduleSheet`, `StudioScheduledRow`.
8. Status SCHEDULED + `publishAt`; media uploaded and checked at scheduling; cron claims due rows, re-checks limits/approval/subscription, resolves audience, sets ACTIVE (`publishedAt = now`, `expiresAt = +24 h`); failures → FAILED + reason + notification; cleanup keeps scheduled media.
9. `StoryStatus.SCHEDULED`, `Story.publishAt`, `scheduleError`, index.
10. Author only; max 30 scheduled per biz, ≤ 30 days ahead.
11. `STORY_SCHEDULE_FAILED`.
12. Limit reached at publish time → FAILED with reason; subscription lapsed → FAILED; listing closed → FAILED; two replicas → row claim; server down → publishes on next tick (late, not lost).
13. none.
14. Cron claim concurrency; time zone; each failure reason.
15. A scheduled story appears within 1 minute of its time; a failure notifies the author with a reason.
16. L · 17. Storage cost of waiting media (bounded by limits).

### F4 · Story templates
1. F4 · 2. Templates (قوالب)
3. Professional stories in seconds.
4. As a biz I pick «شقة للبيع» and my listing's details fill the design.
5. Composer → «قالب» → gallery (شقة للبيع، فيلا للإيجار، أرض استثمارية، عرض خاص، عقار جديد، تخفيض السعر، تم البيع/التأجير، قوالبي) → fields auto-filled from attached listing → edit → publish. Save current layout as «قالب جديد».
6. Overlays drawn by the viewer from data (decision 9): title, price badge, tag; consistent brand colours.
7. `TemplateGallery`, `TemplateOverlay`, `SaveTemplateSheet`.
8. `StoryTemplate` (built-ins seeded by migration), overlay schema validation.
9. `StoryTemplate`, `Story.overlay`.
10. Own custom templates only.
11. None.
12. Template needs a listing but none attached → asks to attach; long text truncated by schema limits.
13. B1.
14. Overlay schema tests; snapshot render tests.
15. Picking a template with a listing produces a story whose overlay shows the listing's live data.
16. M · 17. Template wording — **confirm list with owner**.

### F5 · Multi-property story collections · ✅ Done (decisions 106–110)
1. F5 · 2. Collections (مجموعة قصص)
3. Publish several property stories as one set.
4. As a biz I pick 5 listings, the app makes one story per listing in order, and I see the set's combined numbers.
5. Composer → «مجموعة» → choose listings → media per listing (listing photo by default) → shared audience/campaign → publish all (or schedule).
6. Collection header in studio; aggregate stats.
7. `CollectionComposer`, `CollectionStats`.
8. `StoryCollection`; batch publish in one transaction respecting limits (all or nothing).
9. `StoryCollection`, `Story.collectionId`.
10. Own only.
11. None.
12. Batch exceeds daily limit → refuse before uploading; one upload fails → none published, retry.
13. E1.
14. Batch atomicity tests.
15. All stories of a collection go live together with the same audience; aggregate equals sum.
16. M · 17. Upload of many files on mobile data (shows total size first).
