# Data model

All changes are **additive**: new tables, nullable or defaulted new columns, new enum values. Nothing existing is renamed or dropped (production has real users). Each feature adds only its own part, in its own migration.

## What exists (and is reused)

```
User 1─* Identity (INDIVIDUAL | COMPANY | OFFICE)
Identity(company/office) 1─* Story ─? Property            (story links to one own ACTIVE listing)
                         1─* StoryHighlight 1─* StoryHighlightItem ─ Story
                         1─* CompanyClient ─? Identity     (client book; app persona or external)
                                          1─* CompanyClientNote
Story 1─* StoryView (one per viewer identity)
Story 1─* Message (chat replies, Message.storyId)
Identity 1─* Alert 1─* AlertMatch ─ Property               (customer saved searches)
Message 1─1 ChatProposal (APPOINTMENT | OFFER)              (appointments with accept/decline/counter)
Notification (userId, type, data JSON) + NotificationPreferences (global app/email/phone)
FeatureFlag (key, state OFF/TESTERS/PERCENT/ON, testerUserIds)
```

## New, by feature

`biz` = the business persona (company or office identity). All `*IdentityId` columns are `Identity.id`.

### Step 0
- `FeatureFlag` row `business-stories` (OFF).

### F-1 Office client book (with A3)
- No schema change: `CompanyClient.companyIdentityId` already points at any `Identity`; the COMPANY-only check moves to COMPANY|OFFICE in the service.

### A3 Customer lists (built: `prisma/business-stories.prisma`, migration `20261208130000_client_lists`; relations `Identity.clientLists`, `CompanyClient.listMemberships`, cascade on both)
```prisma
model ClientList {
  id String @id @default(uuid())
  businessIdentityId String          // biz
  name String @db.VarChar(40)
  kind ClientListKind @default(CUSTOM) // VIP | INVESTORS | READY_TO_BUY | RENTAL | NEW_LEADS | CUSTOM
  color String?
  createdAt DateTime @default(now()); updatedAt DateTime @updatedAt
  members ClientListMember[]
  @@unique([businessIdentityId, name])
  @@index([businessIdentityId])
}
model ClientListMember {
  listId String; clientId String      // CompanyClient.id
  addedAt DateTime @default(now())
  @@id([listId, clientId]) @@index([clientId])
}
```

### A1 / A4 / A5 Private stories, exclusions, preview
```prisma
enum StoryAudience { EVERYONE  ALL_CLIENTS  SELECTED }
// on Story:
audience          StoryAudience @default(EVERYONE)
audienceSpec      Json?          // what the author chose (for "edit" and analytics)
publicAt          DateTime?      // B7 early access: on the private original, when its public copy goes up
earlyAccessOfId   String? @unique // B7: on the public copy, the original it was made from (SCHEDULED until publicAt)
createdByUserId   String?        // F1 groundwork (the owner's userId until teams exist)

model StoryAudienceMember {          // resolved at publish
  storyId String; viewerIdentityId String
  reason  String                     // "list:VIP", "client", "segment:<id>", "match" (D2)
  @@id([storyId, viewerIdentityId]) @@index([viewerIdentityId, storyId])
}
```

### F-3 Events (with C1)
```prisma
enum StoryEventKind { INTERESTED DETAILS_REQUESTED POLL_VOTE QUESTION VIEWING_REQUESTED PROPERTY_OPENED CARD_TAPPED }
model StoryEvent {
  id String @id @default(uuid())
  storyId String; actorIdentityId String; businessIdentityId String
  kind StoryEventKind; propertyId String?; campaignId String?
  createdAt DateTime @default(now())
  @@index([storyId, kind]) @@index([businessIdentityId, createdAt]) @@index([campaignId])
}
// one INTERESTED per (story, actor): partial unique index in SQL
model StoryStatsDaily {
  storyId String; day DateTime @db.Date
  views Int; uniqueViewers Int; interested Int; details Int; votes Int; questions Int; viewings Int
  @@id([storyId, day])
}
```

### F-4 / C4 Leads
```prisma
enum LeadStatus { VIEWED INTERESTED CONVERSATION VIEWING_REQUESTED QUALIFIED CONVERTED LOST }
model Lead {
  id String @id @default(uuid())
  businessIdentityId String; customerIdentityId String; propertyId String?
  firstStoryId String?; campaignId String?
  status LeadStatus; lostReason String?
  clientId String?                  // CompanyClient once added to the book
  createdAt DateTime @default(now()); updatedAt DateTime @updatedAt
  activities LeadActivity[]
  @@index([businessIdentityId, status, updatedAt])
}
// unique (business, customer, property) with NULL property treated as one: partial unique index in SQL
model LeadActivity {
  id String @id @default(uuid()); leadId String
  from LeadStatus?; to LeadStatus; byUserId String?; sourceEventId String?; note String?
  createdAt DateTime @default(now())
  @@index([leadId, createdAt])
}
```

### B2 Polls
```prisma
model StoryPoll { storyId String @id; question String @db.VarChar(80); options String[]; showResults Boolean @default(true) }
model StoryPollVote { storyId String; voterIdentityId String; option Int; createdAt DateTime @default(now()); @@id([storyId, voterIdentityId]) }
```

### C3 Q&A
```prisma
enum StoryQuestionState { PENDING ANSWERED_PRIVATE ANSWERED_PUBLIC HIDDEN }
model StoryQuestion {
  id String @id @default(uuid()); storyId String; askerIdentityId String
  body String @db.VarChar(300); answer String? @db.VarChar(500)
  state StoryQuestionState @default(PENDING); anonymous Boolean @default(true)
  createdAt DateTime @default(now()); answeredAt DateTime?
  @@index([storyId, state]) @@index([askerIdentityId])
}
// on Story: questionsEnabled Boolean @default(false)
```

### B3 Viewings
```prisma
model ViewingAvailability {            // weekly windows per business (optionally per property)
  id String @id @default(uuid()); businessIdentityId String; propertyId String?
  weekday Int; from String; to String; slotMinutes Int @default(30)
}
// a request is a ChatProposal APPOINTMENT; link it:
// on ChatProposal: propertyId String?, storyId String?, businessIdentityId String?
// conflict check: no two ACCEPTED/PENDING proposals of one business at the same scheduledAt (partial unique index)
```

### B6 / B5 Listing changes
```prisma
enum ListingCloseReason { SOLD RENTED EXCHANGED OTHER }
// its own table, not a column on Property (decision 36)
model ListingClosing { propertyId String @id; reason ListingCloseReason; closedAt DateTime @default(now()) }
model ListingPriceChange { id String @id @default(uuid()); propertyId String; oldPrice Float; newPrice Float; changedAt DateTime @default(now()); @@index([propertyId, changedAt]) }
model StoryPriceDrop { storyId String @id; oldPrice Float; newPrice Float } // at publish, worked out by the server
// on Story: kind StoryKind @default(STANDARD)   // STANDARD INVESTMENT TOUR (a closed deal and a price drop need none, decisions 37, 44)
```

### D1 Preferences
```prisma
model ClientPreference {               // recorded by the business on its client
  clientId String @id                 // CompanyClient.id
  intent ListingType?; categories PropertyCategory[]; governorateIds String[]; areaIds String[]
  budgetMin Float?; budgetMax Float?; bedsMin Int?; notes String?
  updatedAt DateTime @updatedAt
}
model PreferenceShare {                // the customer's opt-in, per business, revocable
  customerIdentityId String; businessIdentityId String
  sharedAt DateTime @default(now()); revokedAt DateTime?
  dismissedAt DateTime?                // the business's «تجاهل» (decision 47)
  @@id([customerIdentityId, businessIdentityId])
}
// a shared preference = the customer's own Alerts, read only while the share is active
```

### A2 Smart audiences
```prisma
model AudienceSegment {
  id String @id @default(uuid()); businessIdentityId String; name String @db.VarChar(40)
  rules Json                           // { op: ALL|ANY, conditions: [{ field, … }] }, segment-rules.ts
  createdAt DateTime @default(now()); updatedAt DateTime @updatedAt   // no cached count (decision 52)
  @@unique([businessIdentityId, name])
  @@index([businessIdentityId])
}
```

### D2 Matching
No new table. A match is worked out when asked for from `ClientPreference` and the active `PreferenceShare`s. The picked ones are kept in `Story.audienceSpec.match` (`{ propertyId, clientIds }`) and as `StoryAudienceMember.reason = "match"`.

### D3 Matching insights
No new table. Counted when asked from `StoryAudienceMember.reason = "match"`, `StoryView` and `StoryEvent` (INTERESTED, VIEWING_REQUESTED) of the business's own stories of the last 30 days, and «suits now» from the same matching as D2.

### B8 Investment (built, migration `20261222140000_story_investment`)
```prisma
model StoryInvestment { storyId String @id; annualRent Float; createdAt DateTime @default(now()) }
// price: the linked ad's, live; yieldPct: worked out on every read (decision 82)
```

### B4 / F4
```prisma
// on Story: overlay Json?   // { template, title, priceTag, tags[] }
// on Story: chapters Json?  // [{ atMs, label }] for video tours
model StoryTemplate { id String @id @default(uuid()); businessIdentityId String?; key String; name String; overlay Json; createdAt DateTime @default(now()) }
// businessIdentityId null = built-in
```

Built in F4 (migration `20261224140000_story_templates`): `Story.overlay Json?` as `{ template, title, tag?, style, showPrice }` (no price stored: it is the listing's, live); `StoryTemplate { id, businessIdentityId (Cascade), name (40), overlay, createdAt }` for «قوالبي» only; the built-ins are data in the API (`templates.data.ts`, decision 121), not rows. `chapters` came with B4.

### F3 Scheduling (built, migration `20261220220000_scheduled_stories`)
```prisma
// StoryStatus gains SCHEDULED; NotificationType gains STORY_SCHEDULE_FAILED
// On Story: publishAt DateTime? (UTC), schedule StorySchedule?,
// @@index([status, publishAt]). Why it failed: Story.failureReason = "schedule:<why>"
model StorySchedule {
  storyId String @id            // the SCHEDULED story; cascade
  options Json                  // { propertyId, listingActive, audience, poll, questionsEnabled, priceDrop }
  createdByUserId String
  revision Int @default(0)      // +1 on every change of time
  claimedUntil DateTime?        // the publishing instance's lease
  attempts Int @default(0)
  failedAt DateTime?
  createdAt DateTime @default(now()); updatedAt DateTime @updatedAt
}
```

### E1 / E3 / E2 / F5 Campaigns and collections
```prisma
enum CampaignStatus { DRAFT SCHEDULED ACTIVE PAUSED COMPLETED ARCHIVED }
model Campaign {
  id String @id @default(uuid()); businessIdentityId String
  name String @db.VarChar(60); description String? @db.VarChar(500)
  audienceSpec Json?; startsAt DateTime?; endsAt DateTime?; status CampaignStatus @default(DRAFT)
  propertyIds String[]; createdAt DateTime @default(now()); updatedAt DateTime @updatedAt
  @@index([businessIdentityId, status])
}
model StoryCollection { id String @id @default(uuid()); businessIdentityId String; campaignId String?; title String @db.VarChar(60); createdAt DateTime @default(now()) }
// on Story: campaignId String?, collectionId String?
```

Built in E1 (migration `20261223120000_story_campaigns`): `Campaign` as above, with the `business` relation (`onDelete: Cascade`) and `stories`; `Story.campaignId` with `onDelete: SetNull` and an index. `audienceSpec` keeps `StoryAudienceDto`'s shape without `match`. `StoryCollection` and `Story.collectionId` came with F5.

Built in F5 (migration `20261223180000_story_collections`): `StoryCollection { id, businessIdentityId, campaignId?, title? (60), publishedAt?, createdAt }` (a draft has no `publishedAt` and holds the pending uploads) and `Story.collectionId` (SetNull, indexed).

Built in E2 (migration `20261223160000_campaign_analytics`) instead of `StoryStatsDaily` (decision 101): `Lead.campaignId String?` (SetNull), `CampaignViewer { campaignId, viewerIdentityId, firstViewedAt, engagedAt? }` (one per campaign and persona), `CampaignStoryResult { campaignId, storyId, mediaType, publishedAt, views, interested, details, questions, votes, viewings, savedAt }` (saved before a story row is purged).

Built in E3 (migration `20261223140000_campaign_states`): `Story.campaignPausedAt DateTime?` (set while its campaign is paused; read by the visibility rule), `@@index([status, startsAt])` and `@@index([status, endsAt])` on `Campaign` for the cron, and `NotificationType.CAMPAIGN_UPDATE`.

### F1 / F2 Team and approvals
```prisma
enum BusinessRole { OWNER MANAGER EDITOR }
enum MemberStatus { INVITED ACTIVE REMOVED }
model BusinessMember {
  id String @id @default(uuid()); businessIdentityId String; userId String
  role BusinessRole; status MemberStatus @default(INVITED); invitedByUserId String
  createdAt DateTime @default(now()); updatedAt DateTime @updatedAt
  @@unique([businessIdentityId, userId])
}
enum StoryReviewState { NONE IN_REVIEW APPROVED REJECTED CHANGES_REQUESTED }
// on Story: reviewState StoryReviewState @default(NONE), publishedByUserId String?, reviewedByUserId String?
model StoryReview { id String @id @default(uuid()); storyId String; byUserId String; action String; reason String?; createdAt DateTime @default(now()); @@index([storyId, createdAt]) }
```

Built in F1 (migration `20261224100000_story_team`, security review `f1-security-review.md`): `BusinessRole { MANAGER EDITOR }` (the owner is the account owning the persona, not a row), `MemberStatus { INVITED ACTIVE REMOVED }`, `BusinessMember` as above plus `invitedPhone` (masked), `joinedAt?`, relations to the business (`Identity`, Cascade) and the member (`User`, Cascade), `@@index([userId, status])`; `BusinessMemberEvent { id, memberId (Cascade), businessIdentityId, actorUserId, action, role?, createdAt; @@index([businessIdentityId, createdAt]) }` (the audit log); `Story.createdByUserId String?` and `Story.publishedByUserId String?` (plain ids, empty for the owner's own stories) with `@@index([identityId, createdByUserId, status])`; `NotificationType.TEAM_INVITE`. F2 adds the review state.

Built in F2 (migration `20261224120000_story_reviews`): `StoryReviewState { IN_REVIEW APPROVED REJECTED CHANGES_REQUESTED }` (no NONE: an empty `Story.reviewState` means not a draft), `Story.reviewedByUserId String?`, `@@index([identityId, reviewState])`; `StoryReview { id, storyId (plain id, no relation: the history outlives the row), businessIdentityId, byUserId, action, reason? (300), createdAt }` indexed by story and by business; `NotificationType.STORY_REVIEW_REQUEST` and `STORY_REVIEW_RESULT`.

The shapes above are the plan; each feature's PR finalises its own part (names, indexes, `onDelete`) and updates this file.
