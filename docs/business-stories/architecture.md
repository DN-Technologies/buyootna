# Architecture

How Business Stories fits the existing API (`apps/api`, NestJS + Prisma) and app (`apps/mobile`, Expo Router + NativeWind). Read with `data-model.md`.

## 1. Where the code goes

| Layer | Existing | New |
|---|---|---|
| Prisma | `prisma/stories.prisma`, `company-clients.prisma`, `alerts.prisma`, `chat.prisma` | `prisma/business-stories.prisma` (lists, audiences, events, leads, polls, questions, campaigns, templates, team). New columns on `Story` stay in `stories.prisma` |
| API module | `features/stories` (publishing, feed, reads, views, highlights, cleanup cron), `features/company-clients` | `features/business-stories/` with one sub-folder per area: `audience/`, `engagement/` (interest, details, polls, Q&A), `leads/`, `viewings/`, `matching/`, `campaigns/`, `scheduling/`, `templates/`, `team/`. Each exports a service; `StoriesModule` imports only the visibility predicate |
| App | `src/features/stories` (composer, viewer, studio), `src/features/company-clients` | `src/features/business-stories/` (audience picker, leads inbox, campaign screens, sheets), with small, flag-guarded hooks into the composer and viewer. Routes under `src/app/business-stories/…` |
| QA docs | `apps/web/docs/src/data/*` | `businessStories.ts` section, one story per feature |

## 2. The feature flag

- Key `business-stories`, migration `20261208120000_business_stories_flag`, OFF.
- API: a guard `BusinessStoriesEnabledGuard` (uses `FeatureFlagsService.isEnabled(key, userId)`) on every new controller → **404** when off, as reels does.
- Existing story routes keep working when the flag is off. New fields on existing responses (e.g. `property` card, `poll`) are only filled when the flag is on for the caller, so the production app sees exactly today's payload. Pattern (B1): leave the mapper alone and fill the extra fields in the controller with a small service (`StoryListingCardsService.fill`) that returns the answer untouched, with no query, when the flag is off.
- Data rules are **not** gated by the flag: once a story is private, the server filters it for everybody, flag or not. (A flag is about visibility of features, never about security — `feature-flags.md`.)
- App: `useFeatureFlag('business-stories')`; while loading or offline it reads OFF, so the old UI shows.

## 3. Story visibility: one predicate

Today a viewer can reach a story through:

| Path | Code |
|---|---|
| Feed (raw SQL) | `stories-feed.service.ts` `rankQuery` + the per-author story fetch |
| Rings (circles on cards) | `stories-reads.ts` `findRings` |
| An author's stories | `stories-reads.ts` `findByAuthor` (`GET /stories/authors/:id`) |
| Recording a view | `stories-views.ts` `record` |
| Reporting | `POST /stories/:id/reports` |
| Chat reply to a story | `chat-messages.service.ts` (~line 425) |
| Home «Pulse» unseen stories | `pulse.service.ts` (~line 139) |
| Highlights on a profile | `stories-highlights.ts` `byAuthor` |

New file `features/stories/stories.visibility.ts`:

```ts
// The one rule: can this viewer see this story?
export function storyVisibleWhere(viewer: Viewer, now: Date): Prisma.StoryWhereInput;
export function storyVisibleSql(viewer: Viewer, alias: Prisma.Sql, now: Date): Prisma.Sql;
```

Rule: `audience = EVERYONE`, **or** the viewer is the author, **or** a `StoryAudienceMember` row exists for (story, viewer identity). Exclusions are applied when the members are resolved, so they never appear as members.

Every path above switches to the predicate in feature A1, **before** a non-public story can be created. A spec runs the same fixtures through both the SQL and the Prisma version and through each endpoint; a non-member calling any of them directly gets 404 (not 403, so a private story's existence isn't revealed).

Highlights: a non-public story can't be added to a highlight (highlights are public on the profile). Checked server-side in `stories-highlights.ts`.

## 4. Audience resolution

```
composer choices ─► AudienceSpec { mode, clientIds[], listIds[], segmentIds[], match?, exclude{clientIds[], listIds[]}, publicAt? }
                       │
     preview ◄─────────┤ resolveAudience(businessId, spec)  (pure SQL, read only)
                       │
     publish ─────────► same function inside the publish transaction ─► StoryAudienceMember rows
```

- Only clients with an app persona (`CompanyClient.clientIdentityId`) can be members; external clients are listed in the preview as «خارج التطبيق، لن يرى القصة».
- Blocked users, disabled accounts and blocked-either-way pairs are dropped (reuse `notBlockedSql`).
- Matches (D2): `matchingClients` scores the book against one of the business's live listings, for the «عملاء مطابقون» list and, limited to the picked clients, for the audience; so one who stopped sharing since is left out (decision 58). Customers' alerts are read only in `preferences/shared-searches.ts`, through an active share.
- Snapshot at publish (decision 7). Scheduled stories resolve at their publish time, not when scheduled.

## 5. Events, stats and leads

- `StoryEvent` records what people actually did (INTERESTED, DETAILS_REQUESTED, POLL_VOTE, QUESTION, VIEWING_REQUESTED, PROPERTY_OPENED, CARD_TAPPED). Views stay in `StoryView` (already one per viewer) and are joined, not copied.
- One-per-person events have a unique key; repeats are idempotent.
- Matching insights (D3, `matching/matching-insights.service.ts`) are counted live, for now, from the members with reason `match`, their views and events on those stories (people, not taps; reachable accounts only, `audience/reachable-user.ts`), and «suits now» from `loadMatchBook` / `matchBook`, the same code as the «عملاء مطابقون» list.
- `StoryStatsDaily` is rolled up by a nightly cron (Kuwait midnight) from `StoryView` + `StoryEvent`; campaign and matching insights read the rollup plus today's live counts. No metric is computed from estimates.
- `Lead` is the business's view of one customer's interest: unique per (business, customer, property or none). Events move it forward automatically (INTERESTED → CONVERSATION when the customer writes → VIEWING_REQUESTED), never backwards; QUALIFIED / CONVERTED / LOST are set by a person. Each change writes a `LeadActivity` row (who, when, from, to, source event) for attribution.

## 6. Background jobs

All in `@nestjs/schedule`, each claiming rows with `UPDATE … SET status = … WHERE … RETURNING` so two API replicas never do the same work:

| Job | Every | Does |
|---|---|---|
| `publishScheduledStories` | 1 min | SCHEDULED stories with `publishAt ≤ now` → resolve audience → ACTIVE; failure → FAILED + notification |
| (B7, no job of its own) | — | an early-access story's public copy is a SCHEDULED story that `publishScheduledStories` publishes at `publicAt`, copying the original's files first (decision 77) |
| `campaignTransitions` | 5 min | SCHEDULED→ACTIVE at start, ACTIVE→COMPLETED at end |
| `rollupStoryStats` | daily 00:10 Asia/Kuwait | `StoryStatsDaily` for yesterday |
| `closedListingStories` | on listing status change (service hook) + hourly sweep | warn authors of live stories on SOLD/RENTED/CLOSED listings |

Times are stored in UTC; the app shows and picks them in `Asia/Kuwait`. Only the scheduler and the rollup know about Kuwait time.

## 7. Notifications

- New `NotificationType` values per event (e.g. `STORY_INTEREST`, `STORY_QUESTION`, `STORY_QUESTION_ANSWERED`, `VIEWING_REQUEST`, `VIEWING_UPDATE`, `STORY_SCHEDULE_FAILED`, `STORY_LISTING_CLOSED`, `STORY_REVIEW_REQUEST`, `STORY_REVIEW_RESULT`, `CAMPAIGN_UPDATE`).
- Sent through `NotificationsService.create` + `PushService` as today.
- Bursts are grouped: one «٥ مهتمين جدد بقصتك» per story per hour instead of five pushes.
- Per-category switches (leads, questions, viewings, team) added to the business's notification settings in C1.

## 8. Permissions

| Actor | Can |
|---|---|
| Business owner (account that owns the company/office persona, active persona = it) | everything for that business |
| Team member (F1, later) | per role: EDITOR creates drafts; MANAGER approves/publishes, sees leads; OWNER manages members |
| Customer (any signed-in persona) | see stories the predicate allows; interact once per rule; see their own questions/viewings/leads never |
| Other businesses | nothing of another business's lists, segments, leads, events |

Ownership is always `where: { businessIdentityId: activeIdentityId }` in the query, never a check after loading.

## 9. Performance

- Indexes on every foreign key used in the feed: `StoryAudienceMember(viewerIdentityId, storyId)`, `StoryEvent(storyId, kind)`, `Lead(businessIdentityId, status, updatedAt)`.
- Segment evaluation is a single SQL query with bound parameters; the rule JSON is validated against a fixed schema (no user SQL).
- Lists, leads, questions, events: cursor pagination (like the feed).
- Analytics read rollups; today's numbers are counted live with an index.

## 10. Risks

| Risk | Mitigation |
|---|---|
| Private story leaks via a forgotten path | One predicate, a spec per path, A1 lands the predicate before the audience UI |
| Feed slows down | Membership join is indexed; measured with `EXPLAIN` on the dev DB before merge |
| Notification spam | Grouping, per-category switches, nothing sent to customers unless the business publishes |
| Customer data exposure | Lists/segments/leads only through ownership queries; matching only on opt-in data |
| Team access (F1) widens who acts as a business | Own sub-flag, security review (`docs/ai/security-policy.md`), audit log |
| Production app sees new payload | New fields only filled when the flag is on for the caller |
