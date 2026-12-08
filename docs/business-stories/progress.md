# Progress

One entry per PR, newest last. Status of each feature is the checklist in `roadmap.md`.

| Date | Feature | Branch / PR | What landed | Verified | Beta |
|---|---|---|---|---|---|
| 2026-12-08 | Step 0 | `feat/bstories-0-foundation` (#910, merged) | Audit, plan, docs set, `business-stories` flag (OFF), QA section | docs check (467 stories); migration not applied locally (local Postgres down), same pattern as `20261204100000_reels_flag` | — (no app change) |
| 2026-12-08 | B1 property card | `feat/bstories-b1-property-card` | Card fields filled per caller when the flag is on (`StoryListingCardsService`), `StoryPropertyCard` in the viewer | API: curl on local API (flag OFF → old 5 fields; tester → card fields; non-tester while TESTERS → old fields); unit specs; simulator iPhone 17 Pro: card renders RTL with Western digits (flag on), pill unchanged (flag off). Tap-to-open covered by unit test only (Maestro driver crashed) | #911 merged; Beta OTA `b0a4c417` (needs the flag set to TESTERS on dev) |
| 2026-12-08 | Refactor | `refactor/company-clients-modular` (#912) | `company-clients.service.ts` split into a facade + parts (owner request) | specs 58/58; live list/page/candidates unchanged | — |
| 2026-12-08 | A3 client lists + office client book | `feat/bstories-a3-client-lists` | `ClientList`/`ClientListMember` (migration `20261208130000_client_lists`), `/business-stories/client-lists`, `?listId=` on the book, `ClientBookGuard`; app: lists screens, picker, client's lists sheet, office menu entry, invoices hidden for offices; `ClientsIcon` path fixed | API specs 75/75; app 2384/2384; curl: flag OFF → office 404 + lists 404, company 200; TESTERS → full flow, cross-business 404 ×6; simulator (office): menu entry on/off, lists, suggestions, bulk add, client page without invoices, lists sheet tick/untick | after merge |
