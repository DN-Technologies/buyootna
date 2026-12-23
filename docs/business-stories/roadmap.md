# Roadmap

Order chosen to build foundations inside the first feature that needs them and to avoid rework. No feature leaves this list without the owner's approval. Each line is one PR into `dev` (branch `feat/bstories-<id>`), shipped to Buyootna Beta behind `business-stories`.

## Dependency map

```
Step 0 (flag, docs)
 ├─ B1 property card ──┬─ C1 interested ── C2 details ── C4 leads ── B3 viewings
 │                     ├─ B6 sold/rented ── B5 price drop
 │                     ├─ B8 investment (also C2)
 │                     └─ F4 templates
 ├─ F-1 office book ── A3 lists ── A1 private (+F-2 predicate) ── A4 exclusions ── A5 preview
 │                                  │
 │                    D1 prefs ── A2 segments ── D2 matching ── D3 insights
 │                                  │
 ├─ F3 scheduling ── B7 early access (also A1)
 │        └──────── E1 campaigns ── E3 management ── E2 analytics (also C4)
 │                       └──────── F5 collections
 ├─ B2 polls, C3 Q&A (need F-3 events, from C1)
 ├─ B4 video tours (independent)
 └─ F1 team (last, owner decision) ── F2 approvals
```

## Checklist

Legend: ☐ to do · ◐ in progress · ☑ done (merged into `dev`, on Beta)

### 0 · Step 0
- ☑ Docs set (`docs/business-stories/*`) — #910
- ☑ `business-stories` flag migration (OFF) — #910
- ☑ QA section `businessStories` in docs portal — #910

### 1 · B1 Interactive property cards
- ☑ Story payload card fields (flag-gated, per caller) · ☑ attach picker in composer (existed) · ☑ card in viewer · ☑ tap opens listing · ☑ tests · ☑ QA story — #911, Beta OTA b0a4c417
- Moved: closed listing «غير متاح» → B6; `StoryEvent` table → C1

### 2 · A3 Customer lists (+ F-1 office client book)
- ☑ Client book open to offices (API `ClientBookGuard` + office menu, invoices hidden) · ☑ lists CRUD · ☑ suggested lists (one tap, not auto-created) · ☑ add/remove, bulk (≤200) · ☑ lists screen, list screen, client's lists sheet · ☑ tests · ☑ QA — #913
- Groundwork: `company-clients.service.ts` split into parts (#912, pure refactor, owner request)

### 3 · A1 Private stories (+ F-2 predicate)
- ☑ Predicate (SQL + Prisma) · ☑ feed · ☑ rings · ☑ by author · ☑ views · ☑ reports · ☑ chat reply · ☑ pulse · ☑ highlights refusal · ☑ audience on publish + members · ☑ audience sheet (everyone/all clients/selected clients/lists) · ☑ lock badges · ☑ per-path specs · ☑ EXPLAIN check · ☑ QA — #915, Beta OTA f5f3f03f
- Not in A1: segments in the sheet (A2), exclusions (A4), preview with reasons (A5), `publicAt` (B7), `createdByUserId` (F1); added by those features
- Groundwork: `chat-messages.service.ts` split into parts, specs into `tests/` (#914, pure refactor, owner request)

### 4 · A4 Exclusions
- ☑ Resolver precedence (exclusions last, by person, same ownership check) · ☑ «استثناء» section in the audience sheet (closed by default, red boxes) · ☑ tests · ☑ QA — #918, Beta OTA 39f1ba6c

### 5 · A5 Audience preview
- ◐ Preview endpoint (shared core with publish) · ◐ live count in the audience sheet · ◐ preview sheet with reasons, excluded and external clients · ◐ parity test · ◐ QA
- Not done: the «preview older than 10 min → toast on publish» edge case; publish always re-resolves, so the count used is always the current one

### 6 · C1 Interested button
- ☑ `StoryEvent` table (from B1) · ☑ Interest endpoint + rate limit · ☑ Lead + LeadActivity tables · ☑ button (toggle instead of 5 s undo, decision 19) · ☑ «المهتمون» tab · ☑ grouped notification · ☐ notification categories (decision 20, before production) · ☑ tests · ☑ QA — #920

### 7 · C2 Request more details
- ◐ `POST …/stories/:id/details` (chat message with story + listing, lead → CONVERSATION, 1-minute repeat guard) · ◐ `ChatGateway.publishSent` (shared fan-out) · ◐ `advanceLead` (shared, forward only) · ◐ «اطلب تفاصيل» pill under the card · ◐ request sheet (read-only name and number, share switch, topics, note) · ◐ tests · ◐ QA

### 8 · C4 Lead tracking
- ☑ Leads list/detail/status API · ☑ auto forward moves (from C1/C2) · ☑ leads screens (menu entry for companies and offices) · ☑ add to client book (a lead counts as dealt with, decision 22) · ☑ tests · ☑ QA

### 9 · B2 Polls
- ☑ Poll + votes · ☑ editor sticker · ☑ viewer voting + results · ☑ voters list · ☑ tests · ☑ QA · ☑ owner: results visible to voters? (decisions 24, 25)

### 10 · C3 Q&A
- ☑ Questions API + moderation + rate limit · ☑ ask sheet · ☑ inbox · ☑ private (chat) / public answers · ☑ anonymity serializer test · ☑ notifications · ☑ QA (decisions 26–29)

### 11 · B3 Book a viewing
- ☑ Availability settings · ☑ free slots · ☑ request → chat appointment · ☑ double-booking index · ☑ lead stage · ☑ closed-listing auto-decline (done in B6, decision 34) · ☑ tests · ☑ QA · ☑ owner: availability model (decisions 30–31)

### 12 · B6 Sold / rented
- ☑ Close reason (`ListingClosing`, its own table, decision 36) · ☑ closed listing card «تم البيع» / «تم التأجير» / «تمت المبادلة» / «غير متاح» (from B1) · ☑ close sheet: how, then its live stories (keep / delete / announce) · ☑ refuse «مهتم», details and viewings on closed listings (409) · ☑ waiting viewings declined on closing (from B3) · ☑ hourly notice for an expired listing with live stories · ☑ tests · ☑ QA (decisions 36–40)

### 13 · B5 Price drop
- ☑ Price history (`ListingPriceChange`, live ads, flag on only) · ☑ suggestion endpoint (drop + «مهتمون سابقاً») · ☑ offer after saving a lower price, composer opened on the ad · ☑ server-worked old price on the card · ☑ tests · ☑ QA (decisions 41–45)

### 14 · D1 Preferences
- ☑ Business-recorded preferences · ☑ customer share/revoke · ☑ consent sheet · ☑ settings screen · ☑ seen before adding, add or ignore («شاركوا تفضيلاتهم») · ☑ tests · ☑ QA (decisions 46–50)

### 15 · A2 Smart audiences
- ☑ Segment rules schema + matcher (in code, not SQL, decision 52) · ☑ CRUD + count · ☑ editor · ☑ segments in audience sheet · ☑ tests · ☑ QA (decisions 51–55)

### 16 · D2 Matching
- ☑ Matching service (recorded preferences and shared searches, the alerts' own rules) · ☑ «عملاء مطابقون» chip and sheet in the composer · ☑ add to audience with reason `match`, checked again at publish · ☑ tests · ☑ QA (decisions 56–61)
- Not in D2: weights per business, an area picker in the preferences form

### 17 · D3 Matching insights
- ☑ Aggregates (people sent a story as a match, then viewed, interested, viewing requests; suits now by criterion) · ☑ «المطابقة» screen, card on «العملاء المحتملون» · ☑ tests · ☑ QA (decisions 62–65)
- Not in D3: deals from lead stages, a daily rollup (E2)

### 18 · F3 Scheduled stories
- ☑ SCHEDULED status + `publishAt` (+ `StorySchedule`) · ☑ cron with row claim (lease + revision) · ☑ failure handling + notification · ☑ schedule sheet · ☑ studio «مجدولة» (change time / cancel) · ☑ cleanup keeps scheduled media (only DELETED/FAILED/PENDING are purged) · ☑ tests · ☑ QA (decisions 66–75)
- Not in F3: changing the photo, caption or options of a waiting story (cancel and make it again), a «نُشرت» notice

### 19 · B7 Early access
- ☑ `publicAt` on the private original (its members and author only) · ☑ public copy via the F3 scheduler (files copied at publish) · ☑ «وصول مبكر» chip + hours sheet · ☑ «حصري لك» / «للجميع بعد n ساعة» badges · ☑ copy in «مجدولة», cancelled with its original · ☑ tests · ☑ QA · ☑ owner: the ad stays public (decisions 76–81)
- Not in B7: a custom length, a «أصبحت للجميع» notice, hiding the copy from the members

### 20 · B8 Investment stories
- ☑ `StoryInvestment` + server yield (from the card's live price) · ☑ editor sheet + figures panel · ☑ «تقديري» labels + disclaimer · ☑ «اطلب معلومات» (C2) · ☑ scheduled and early-access copies keep them · ☑ tests · ☑ QA (decisions 82–86)
- Not in B8: net yield (costs), figures on a rent ad, a template picker (F4)

### 21 · B4 Video tours
- ☐ Chapters validation · ☐ editor · ☐ chips + seek in viewer · ☐ tests · ☐ QA

### 22 · F4 Templates
- ☐ Template table + built-ins · ☐ gallery · ☐ auto-fill from listing · ☐ save custom · ☐ tests · ☐ QA · ☐ owner: template list

### 23 · E1 Campaigns
- ☑ Campaign CRUD (DRAFT only) · ☑ story → campaign (`Story.campaignId`, publish, schedule, B7 copy) · ☑ studio row + list + editor with «القصص» · ☑ «ضمن حملة» chip (starts from the campaign's audience) · ☑ tests · ☑ QA (decisions 91–95)
- Not in E1: status changes (E3), «الأداء» (E2), collections (F5), opening a campaign's story from its screen

### 24 · E3 Campaign management
- ☑ State machine (`campaign-states.ts`) + cron every minute · ☑ pause hides its stories from everyone but the author and holds its scheduled ones (`Story.campaignPausedAt`) · ☑ status panel + actions on the campaign screen, paused banner, archived read only · ☑ `CAMPAIGN_UPDATE` on automatic start / end · ☑ tests · ☑ QA (decisions 96–100)
- Not in E3: going back from SCHEDULED to DRAFT, a «تمت إعادة النشر» notice for stories held while paused

### 25 · E2 Campaign analytics
- ☑ Numbers that outlive stories: `CampaignViewer` (reach, engagement, written as it happens) and `CampaignStoryResult` (saved by the cleanup before a row goes), instead of a daily rollup (decision 101) · ☑ `Lead.campaignId` · ☑ `GET …/campaigns/:id/stats` · ☑ «الأداء» tab · ☑ tests · ☑ QA (decisions 101–105)

### 26 · F5 Collections
- ☑ `StoryCollection` + `Story.collectionId`, slots for all files at once, publish all or none · ☑ «مجموعة قصص» screen (listing photos, total size first) · ☑ combined numbers in the studio · ☑ tests · ☑ QA (decisions 106–110)
- Not in F5: scheduling a collection, videos in a collection, a caption per story in the app (the API takes one)

### 27 · F1 Team stories
- ☐ Membership + invites · ☐ acting as business (auth) · ☐ role checks everywhere · ☐ team screens · ☐ creator/publisher tracking · ☐ security review · ☐ sub-flag `bstories-team` · ☐ tests · ☐ QA

### 28 · F2 Approval workflow
- ☐ Review states + history · ☐ submit/approve/reject/changes/resubmit · ☐ review inbox · ☐ notifications · ☐ media retention for drafts · ☐ tests · ☐ QA
