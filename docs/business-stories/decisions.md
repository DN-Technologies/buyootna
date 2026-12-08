# Decision log

Newest last. **Owner** = decided by the owner; **Tech** = a reversible technical choice made during the work, open to change.

| # | Date | Who | Decision | Why / consequence |
|---|---|---|---|---|
| 1 | 2026-12-08 | Owner | Everything ships to Buyootna Beta first, behind the `business-stories` flag (TESTERS on dev, OFF in production). | Real users in production since 2026-12-07. Production needs a separate explicit request. |
| 2 | 2026-12-08 | Owner | Employees: build a team-membership model, **last** (F1, F2). | No employee concept exists: one account owns a persona. Building it first would delay every visible feature and touches auth. Until then, the owner is the only creator/publisher; stories record `createdByUserId` from the start so history is complete. |
| 3 | 2026-12-08 | Owner | Arabic RTL only, like the rest of the app. | The app has no i18n library or English text. English is a separate app-wide project; new strings live in one `strings.ts` per feature to make it easy. |
| 4 | 2026-12-08 | Owner | Offices get the client book. | `CompanyClient` was company-only; audiences, leads and matching need it for both. The model keeps its name to keep the change small. |
| 5 | 2026-12-08 | Owner | Matching uses opt-in data only. | A business sees preferences it recorded itself on its own client, or ones the client chose to share with that business. A customer's Alerts (saved searches) are never read for a business without that opt-in. |
| 6 | 2026-12-08 | Tech | Docs in `docs/business-stories/` instead of `docs/product`, `docs/architecture`, `docs/implementation`. | Those folders don't exist; one folder keeps the set together. Linked from `docs/architecture/README.md`. |
| 7 | 2026-12-08 | Tech | A story's audience is resolved **at publish** into `StoryAudienceMember` rows. | Stories live 24 h; a snapshot makes the feed check one indexed join and makes the preview match exactly. A client added to a list after publishing doesn't see that story (documented in the composer). |
| 8 | 2026-12-08 | Tech | Background work uses `@nestjs/schedule` crons with row claims, not a queue. | Matches the existing cleanup/reminder jobs; no new infrastructure. Revisit if volume demands it. |
| 9 | 2026-12-08 | Tech | Templates and investment/price tags are **overlays drawn from data**, not text baked into the image. | No new native module (OTA rule), editable after publishing, translatable later, and the property card stays live. |
| 10 | 2026-12-08 | Tech | Viewings reuse chat appointments (`ChatProposal` APPOINTMENT). | Accept / decline / another time / 1-hour reminder already exist and are tested. |
| 11 | 2026-12-08 | Owner | New API fields must not change production: they are filled per caller only when the flag is on, never added unconditionally. | Owner asked that API edits don't affect production. B1 fills card fields after the answer is built (`StoryListingCardsService`); flag off = identical answer, no extra query. |
| 12 | 2026-12-08 | Tech | B1 scope: closed-listing «غير متاح» moved to B6, `StoryEvent` table moved to C1. | Both need changes (per-caller mapper rules, events) that belong to those features; keeps B1 small and production-safe. |
| 13 | 2026-12-08 | Owner | Split `company-clients.service.ts` into parts before building on it. | Owner asked to make it modular. Done as its own pure-refactor PR (#912), same facade pattern as stories. |
| 14 | 2026-12-08 | Tech | Suggested lists are one-tap chips, not created automatically. | Auto-creating five empty lists clutters the screen and needs a "first open" marker to avoid recreating deleted ones. |
| 15 | 2026-12-08 | Tech | A list's members are read through the existing book endpoint (`?listId=`). | Same rows, search, filters and sort; no duplicated client shaping. |
| 16 | 2026-12-08 | Tech | Offices use the company client-book screens and URLs; invoice parts are hidden for offices. | A second set of routes would clash in Expo Router; offices have no service invoices. |
