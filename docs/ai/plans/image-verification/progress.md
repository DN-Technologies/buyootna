# Image Verification: progress record

The central record for the AI property image verification project: phases,
decisions, open questions, architecture, risks and test results. Update it at
the end of every session so work can resume without lost context.

Legend: ✅ verified in code or live · ⚠️ assumption, not verified ·
💡 recommendation, not decided · ❓ owner decision needed · ✔️ owner decided

---

## 1. Phase status

| Phase | Status | Notes |
|---|---|---|
| 0. Repository discovery | ✔️ Done, approved 2026-12-09 | Findings in §3 |
| 1. Policy & requirements | ✔️ Approved to move on 2026-12-09 ("continue to phase 2") | §4–§9; **D1–D12 still open** (§10), needed before Phase 5/6 |
| 2. CV / AI fundamentals, provider comparison | ✔️ Approved 2026-12-09 with corrections (§16.7) | §16 |
| 3. Dataset & evaluation | ✔️ Approved 2026-12-09 with amendments (§17.14) | §17 |
| 4. Isolated harness (mock only) | ✔️ Reviewed 2026-12-09; R1–R4 decided (§19) | §18; `tools/ai-image-evaluation/` |
| 4b. Tooling follow-up (sharp, CI, Anthropic review) | 🟡 2026-12-09: sharp installed (§19.6), real preparer + dHash written (§19.7); waiting for review of CI, Anthropic A1–A5, and the commit | §19 |
| 5. Production architecture | ⏸ | Queue choice (Postgres vs Redis/BullMQ) decided here |
| 6. Database & domain design | ⏸ | No schema change before approval |
| 7. Backend implementation | ⏸ | |
| 8. Mobile UX | ⏸ | |
| 9. Admin & monitoring | ⏸ | |
| 10. Production readiness | ⏸ | Production rollout needs its own explicit approval (context.md rule 7) |

Branch for this document: `feat/image-verification-plan` (off `org/dev`). Nothing committed yet.

---

## 2. Approved decisions (owner, 2026-12-09)

| # | Decision |
|---|---|
| A1 | Scope: Dev environment and Buyootna Beta only. The feature flag stays **OFF in production**. Production users keep today's upload and publishing behaviour. |
| A2 | Beta testers can use the verification workflow. |
| A3 | A user-specific flag must **not** decide public visibility for other viewers. A Beta user's approved listing is visible to everyone, provided it meets the normal publishing rules. |
| A4 | Direction approved: unverified listing images go to a **private storage prefix**. This does **not** yet authorize any bucket policy change: first document the storage setup (§3.2) and propose the change (§8). |
| A5 | This file is the progress record. |
| A6 | Phase 1 only covers requirements and design: no source, schema, migration, dependency, storage or deploy changes. |

---

## 3. Phase 0 findings (summary)

### 3.1 Code (✅ unless marked)
- Upload: `POST /media/upload/listings` (`apps/api/src/media/media.controller.ts`), JWT, Multer memory, ≤10 files, ≤10 MB each, extension/mimetype check, HEIC→JPEG. Stored at `listings/<uuid>.ext`; a **public URL** goes back to the client.
- Two clients use that endpoint: mobile (`apps/mobile/src/shared/api/properties.service.ts`) and web landing (`apps/web/landing/src/lib/account.ts`).
- `CreatePropertyDto.images` only checks `IsArray` and `IsString`. **Any string is accepted**, including URLs that aren't ours.
- **A listing can be published with zero images.** Live on dev, 3 of 3 public listings have `images: []`.
- Publishing (`createOnce`, `properties-mutations.service.ts`) creates the row as `ACTIVE` immediately, spending quota in the same transaction.
- Public visibility has one source: `publicListingWhere()` (`property-expiry.util.ts`), which checks `ACTIVE && !isHidden && not expired && owner active`.
- `Property.images: String[]` is read in about 35 files.
- No Redis, BullMQ or AI SDK. `@nestjs/schedule` is used (about 17 cron/interval jobs), all in the one `api` container.
- Precedents: `Reel` and `Story` go `PENDING → ACTIVE | FAILED`, with presigned PUTs to keys the server chooses and server-side inspection. Feature flags work per user (`FeatureFlagsService.isEnabled(key, userId)`). `Notification` table plus Expo push.

### 3.2 Storage configuration (verified 2026-12-09)
| | Dev | Production |
|---|---|---|
| Bucket | `buyootna-dev` ✅ (from S3 URLs the dev API returns for `company-logos/`) | `buyootna-065094257333-eu-north-1-an` ✅ (from listing image URLs the production API returns) |
| Region | `eu-north-1` ✅ | `eu-north-1` ✅ |
| Separate? | **Yes, separate buckets** ✅. Matches `docs/architecture/environments.md`. | |
| Anonymous read of a public prefix | `company-logos/…` → HTTP 200 ✅ | Listing images are served to the public app ✅ (anonymous HEAD not run) |
| Private prefixes | Per `security-policy.md`: `chat/`, `stories/`, `backups/` in the policy's `NotResource` list ⚠️ (policy text not read: no AWS credentials on this machine) | same ⚠️ |
| Reels prefix on dev | `reels-dev/` required by security-policy ⚠️ not verified | `reels/` |

Still to verify, with someone who has AWS console access: read the **actual policy JSON** of `buyootna-dev`, and the dev server's `AWS_S3_BUCKET_NAME` / `STORIES_S3_*` (the values only exist on the server).

---

## 4. Image Acceptance Policy v1.0 (draft for review)

The decision depends on the image's **primary purpose**, not on single features. Text, logos, screens or AI generation never decide alone.

### 4.1 Allowed
| ID | Rule | Detection | Possible false positives |
|---|---|---|---|
| ALW-01 | Real photos of the property, exterior or interior | VLM category + property relevance | Close-up of a fixture (tap, tile) read as "unrelated" |
| ALW-02 | Interior design / decoration photos of the property | VLM | Furniture-shop catalogue photo |
| ALW-03 | Architectural 3D renders / visualizations | VLM `render` indicator | Render on a promotional poster (→ REJ-02) |
| ALW-04 | Floor plans and architectural drawings, text and measurements included | VLM `floor_plan` | Plan on a brochure page with sales copy |
| ALW-05 | Watermarks, company logos, phone numbers, branding overlays on a property image | VLM text/watermark observations, never a reason to reject on its own | — |
| ALW-06 | AI-generated architectural images, **with disclosure** (§7) | User declaration; the AI's signal is only a hint | Real HDR photo flagged as AI |
| ALW-07 | Camera photo of a screen showing legitimate property content (e.g. a render on a TV in a showroom) | VLM `screen_photo` + content check | Screenshot of the same content (→ REJ-03) |
| ALW-08 | Land / plot photos: empty land, sand, fences, plot markers | VLM, with Kuwait land context in the prompt | Read as "unrelated: desert" ❗ high risk for أرض ads |

### 4.2 Rejected
| ID | Rule | Code | Detection |
|---|---|---|---|
| REJ-01 | Collage of several independent photos in one image | `IMG_COLLAGE` | VLM composition |
| REJ-02 | Promotional poster / advertising graphic (designed layout, sales copy, prices, "for sale" headline), **even when it contains a real property photo** | `IMG_PROMOTIONAL` | VLM primary purpose |
| REJ-03 | Digital screenshot of a website or app (status bar, browser chrome, app UI) | `IMG_SCREENSHOT` | VLM |
| REJ-04 | Standalone logo, with no property content | `IMG_LOGO_ONLY` | VLM |
| REJ-05 | Unrelated to real estate (selfie, car, food, meme, blank or solid colour) | `IMG_NOT_REAL_ESTATE` | VLM |
| REJ-06 | Corrupt / undecodable / not an image | `IMG_UNREADABLE` | Server-side decode, before any AI call |
| REJ-07 | Inappropriate content (nudity, violence) | `IMG_INAPPROPRIATE` | Moderation (provider chosen in Phase 2) |

### 4.3 Needs confirmation ❓ (owner decides; nothing gets implemented until then)
| ID | Case | Options | 💡 Recommendation |
|---|---|---|---|
| NC-01 | Watermark/logo covering most of the image | a) always allow (ALW-05) · b) reject above a coverage limit | a) allow in v1, measure in Phase 3 |
| NC-02 | Large promotional text over a real photo ("للبيع 120 ألف") | a) allow like a watermark · b) treat as REJ-02 | Allow when the photo dominates, reject when the layout is a designed ad. Needs examples |
| NC-03 | Low resolution | a) no rule · b) reject under a minimum (e.g. shorter side < 400 px) | b), checked by the server, not the AI |
| NC-04 | Blurry / dark | a) allow · b) reject · c) allow with a warning | c) warning, no rejection in v1 |
| NC-05 | Duplicate image (same image twice in a listing, or reused from another account's listing) | a) ignore · b) reject in-listing duplicates · c) also flag cross-account copies | b) in v1, c) later |
| NC-06 | People in the photo (agent posing, family) | a) allow · b) reject when a person is the main subject | b) |
| NC-07 | Map screenshots / satellite images / Google Maps location | a) reject as REJ-03 · b) allow as location context | ❓ common in land ads |
| NC-08 | Official documents (plot plan «مخطط», title deed) that may carry personal data | a) allow as a drawing · b) reject (privacy) | b), personal data |
| NC-09 | Copyright: another agency's watermark or photos taken from other sites | a) not checked in v1 · b) flag | a): can't be detected reliably; rely on reports |
| NC-10 | Render without disclosure, flagged by the AI | see §7 | |

---

## 5. Image and listing states

### 5.1 Image lifecycle (one row per uploaded image: `PropertyImage`, designed in Phase 6)

```mermaid
stateDiagram-v2
  [*] --> UPLOADED: file stored under private prefix, server checks pass
  UPLOADED --> QUEUED: attached to a submitted listing
  QUEUED --> PROCESSING: worker claims (conditional update)
  PROCESSING --> APPROVED: decision=accept, promoted to public
  PROCESSING --> REJECTED: decision=reject (reason code)
  PROCESSING --> NEEDS_REVIEW: uncertain
  PROCESSING --> QUEUED: retryable error, attempts left (backoff)
  PROCESSING --> NEEDS_REVIEW: retries exhausted (❓ D4)
  NEEDS_REVIEW --> APPROVED: admin
  NEEDS_REVIEW --> REJECTED: admin
  UPLOADED --> REMOVED
  QUEUED --> REMOVED
  PROCESSING --> REMOVED: user removed/replaced; worker result discarded
  APPROVED --> REMOVED: user removed it from the listing
  REJECTED --> REMOVED: replaced
  UPLOADED --> EXPIRED: never attached within N hours (orphan cleanup)
```

Rules:
- Every transition is a conditional update (`WHERE id = ? AND status = <expected>`). A write that matches no row is a **no-op**, never an error retry. That is what makes duplicate jobs harmless.
- Only `APPROVED` images are ever public. Every other state stays private.
- A provider error, timeout or invalid response **never** leads to `APPROVED`.

### 5.2 Listing visibility (derived, not a new `ListingStatus`)
| Derived state | Condition (VERIFIED listings) | Public? |
|---|---|---|
| `AWAITING_IMAGES` | ≥1 image in UPLOADED/QUEUED/PROCESSING/NEEDS_REVIEW, 0 APPROVED | No |
| `PUBLIC_READY` | ≥1 APPROVED, and the normal rules (`ACTIVE`, not hidden, not expired, owner active) | **Yes** |
| `NO_APPROVED_IMAGE` | every image REJECTED/REMOVED, 0 APPROVED | No, the owner is asked to replace |

💡 Don't add a value to `ListingStatus`: old app versions (1.7.0) and admin screens read it, and production would need the new enum value too. A separate field keeps today's statuses as they are.

---

## 6. Publishing rules and the two separate questions

### 6.1 Question 1: does verification apply to this submission?
- Checked **once, at submission**: `isEnabled('image-verification', ownerUserId)`. 💡 The key name is a proposal.
- The answer is **stored on the listing**, e.g. `imageVerificationMode = LEGACY | VERIFIED` (field designed in Phase 6). It never changes afterwards. Turning the flag off later doesn't change existing listings.
- Every existing row and every production row is `LEGACY` through the column default. Nothing is backfilled.

### 6.2 Question 2: is the listing eligible to be public?
- Depends only on **the listing's data**, never on the viewer and never on a flag:
  `publicListingWhere = today's rules AND (mode = LEGACY OR hasApprovedImage = true)`
- `LEGACY` → exactly today's behaviour, including legacy listings with zero images. Nothing in production is hidden.
- `VERIFIED` → public only once at least one image is approved. Every viewer sees it, signed in or not (A3).
- 💡 `hasApprovedImage` can simply be `images` not empty, because for VERIFIED listings `Property.images` only ever holds approved URLs (§6.3). Phase 6 decides between that and an explicit boolean column with an index.
- Other paths that show a listing without `publicListingWhere` (detail by id, chat cards, stories, reels links, favorites) have to be audited in Phase 5. 35 files read `images`; the detail endpoint has to apply the same eligibility to non-owners.

### 6.3 Source of truth and synchronization
- **Source of truth:** `PropertyImage` (status, order, keys, attempts, decision).
- **`Property.images` = projection**: the public URLs of `APPROVED` images, in `position` order. Only one function writes it: `recomputeApprovedImages(propertyId, tx)`.
- Sync rules:
  1. Recompute it from scratch every time. Never append or remove a single URL. Recomputing is idempotent, so a retry gives the same result.
  2. Recompute in the **same transaction** as the status change, after locking the property row (`SELECT … FOR UPDATE`). Two images approved at the same moment then can't overwrite each other.
  3. Promotion order: (a) copy the object from the private key to a deterministic public key derived from the image id. Copying again just overwrites the same key. (b) In a transaction: `PROCESSING → APPROVED` (conditional) and recompute. (c) Delete the private copy, best effort; a cleanup job removes what is left.
     - If (a) succeeds and (b) finds the image REMOVED → the public copy is an orphan, deleted by cleanup. It is never referenced, so never shown.
     - If (b) fails → the job retries. (a) is safe to repeat.
- For `LEGACY` listings `Property.images` stays exactly as today and is written directly. `PropertyImage` rows aren't used.

### 6.4 Behaviour per scenario
| Scenario | Image result | Listing | User sees | Quota |
|---|---|---|---|---|
| ≥1 approved, others pending | per image | Public with approved images only; more appear as they pass | «تم نشر الإعلان، وباقي الصور قيد المراجعة» | ❓ D1 |
| Partial approval, rest rejected | rejected → REJECTED + code | Public | Each rejected image shows its reason and «استبدال» | ❓ D1 |
| All images rejected | all REJECTED | `NO_APPROVED_IMAGE`, not public | Reasons per image, prompt to replace | ❓ D1 |
| Provider unavailable (5xx, network) | stays QUEUED, retried with backoff | Not public unless another image is approved | «قيد المراجعة» (no error wording) | ❓ D1 |
| Rate limited (429) | retry after the provider's delay, doesn't use an attempt | same | same | |
| Timeout of one attempt | attempt fails as retryable. A stuck `PROCESSING` older than the lease is reclaimed by a sweeper | same | same | |
| Invalid / partial JSON from the model | retryable (counts as an attempt), logged | same | same | |
| Retries exhausted | ❓ D4 (💡 NEEDS_REVIEW, never REJECTED) | same | «قيد المراجعة اليدوية» | |
| Image can't be decoded | REJECTED `IMG_UNREADABLE`, no AI call | — | Replace | |
| Owner edits images while verification runs | Removed images → REMOVED (their job's result is discarded by the conditional update). New images → QUEUED. Already-approved images stay public | Stays public if ≥1 approved remains | — | — |
| Owner edits text only | no effect on images | unchanged | — | — |
| Owner deletes / archives listing | pending jobs no-op (the image is REMOVED or the listing isn't ACTIVE) | — | — | today's rules |

💡 Suggested defaults to confirm in Phase 5: 3 attempts, backoff 1 min → 5 min → 30 min, 60 s per-attempt timeout, 5 min processing lease.

---

## 7. AI / render disclosure ❓ D7
- We **can't** reliably detect whether an image is AI-generated. The model's signal is only a hint, never proof, and it is never shown to users as a fact.
- 💡 The owner declares it: a toggle per image when uploading, «صورة تصميم ثلاثي الأبعاد / مولدة بالذكاء الاصطناعي». Declared images show a badge on the listing: «تصور تخيلي، ليس صورة حقيقية».
- Undeclared image the model suspects is a render or AI: options a) accept without a label · b) accept and ask the owner to confirm · c) NEEDS_REVIEW. 💡 b).

---

## 8. Storage proposal (not approved for implementation)
- New private prefix on the **dev bucket only**: e.g. `listings-pending/` (name TBD), added to the bucket policy's `NotResource` list next to `chat/`, `stories/`, `backups/`.
- Impact: no existing object moves. `listings/` stays public as today. Approved images are copied to `listings/` (§6.3).
- Fail closed: on startup, or before the first upload, the API checks that the prefix isn't publicly readable (the existing `StorageService.isPubliclyReadable`). If it is readable, verification stays off and the API logs an error.
- Production: no change until production rollout is separately approved. With the flag OFF, production code never writes to the prefix.
- Verification once applied: anonymous HEAD on a test object → 403; signed GET → 200.

---

## 9. Schema changes reaching production (owner question, 2026-12-09)

Every merge to `dev` runs its migrations on the dev DB, and the next release carries them into production (`docs/releases/release-workflow.md`). We can't keep a migration on dev only. So we make sure it **does nothing to production**:

1. **Additive only**, per the repo's rule: a new `PropertyImage` table and new nullable or defaulted columns on `Property`. No rename, drop, type change, or new value in an existing enum that the app reads (`ListingStatus`).
2. **Defaults keep production unchanged:** `imageVerificationMode` defaults to `LEGACY`. In Postgres 17, a constant default is metadata-only (no table rewrite). Every existing row becomes `LEGACY`, so the new visibility condition is true for all of them.
3. **No backfill and no data migration.** No `UPDATE` on existing rows.
4. **Dark code with the flag OFF:** the create/upload path behaves byte-for-byte as today. Tests prove it: with the flag OFF, the created row and the API response match today's, and `publicListingWhere` returns the same set for LEGACY rows.
5. **The new table stays empty in production** while the flag is OFF. That's harmless, and dropping it later is a separate, approved contract step.
6. **Fail-closed config:** production has no private prefix configured, so even turning the flag on by mistake can't send images to a public location. Verification refuses to run without its config.
7. **Release PR note:** list each migration and state it is "additive, safe for app 1.7.0, no effect with the flag OFF" (release-workflow requirement).
8. **Rollback:** fix forward (`docs/releases/rollback.md`). Old code ignores the new table and columns.
9. **Indexes on `Property`:** `CREATE INDEX` locks writes while it builds. Check the production row count first, or use `CONCURRENTLY` in its own migration (Phase 6).
10. **Shared model with the reels lane:** keep `Property` edits small and additive (CLAUDE.local.md rule 5).

---

## 10. Open decisions ❓ (owner)

| # | Question | Options and trade-offs | 💡 |
|---|---|---|---|
| D1 | Quota when no image is approved | **A** spend at submission (today): simple, but the user pays for an ad that may never show · **B** reserve at submission, spend on first approval: fair, but touches the quota code and a slot could be held indefinitely · **C** spend at submission, refund automatically if nothing is approved within N days: fair, but needs a refund path | B, with a reservation expiry |
| D2 | When `publishedAt` / `endDate` start for a VERIFIED listing | at submission (loses visible days while pending) · at first approval | First approval |
| D3 | NEEDS_REVIEW: who reviews, where, and how fast? | admin queue in web admin · no manual review in Beta | Admin queue (Phase 9), Beta testers only at first |
| D4 | Retry exhaustion | NEEDS_REVIEW · REJECTED "try again" | NEEDS_REVIEW (an AI failure is never the user's fault) |
| D5 | Zero-image submissions in VERIFIED mode | require ≥1 image · allow and keep them LEGACY-like | Require ≥1 image (otherwise the listing could never become public) |
| D6 | Editing images of a public listing | already-approved images stay while new ones are checked (as in §6.4) · hide the listing until all are checked | Approved ones stay |
| D7 | AI / render disclosure | §7 | Owner declares, AI suspicion → ask to confirm |
| D8 | Edge-case policy NC-01…NC-10 | §4.3 | as listed |
| D9 | Web landing uploads by Beta testers | LEGACY even for testers · also VERIFIED | LEGACY in v1 (mobile Beta only) |
| D10 | Flag subject | the submitting account (owner user id) | owner user id |
| D11 | Retention of rejected / removed images | delete after N days · keep for evaluation (Phase 3) | Keep 30 days privately, then delete |
| D12 | Notifications | push on rejection only · also on first approval / listing live | Both, as new `NotificationType` values (additive) |

---

## 11. User-facing reasons (draft, Arabic)

| Code | Message | Corrective action |
|---|---|---|
| `IMG_COLLAGE` | الصورة عبارة عن مجموعة صور مدمجة في صورة واحدة. | ارفع كل صورة لوحدها. |
| `IMG_PROMOTIONAL` | الصورة تصميم إعلاني وليست صورة للعقار. | ارفع صورة فعلية للعقار بدون تصميم إعلاني. |
| `IMG_SCREENSHOT` | الصورة لقطة شاشة من موقع أو تطبيق. | ارفع الصورة الأصلية بدل لقطة الشاشة. |
| `IMG_LOGO_ONLY` | الصورة تحتوي على شعار فقط. | ارفع صورة تظهر العقار (يمكن أن تحتوي على شعارك). |
| `IMG_NOT_REAL_ESTATE` | الصورة لا تظهر عقاراً. | ارفع صورة للعقار من الداخل أو الخارج أو مخططه. |
| `IMG_UNREADABLE` | تعذر فتح الصورة. | جرب صورة أخرى بصيغة JPG أو PNG. |
| `IMG_INAPPROPRIATE` | الصورة تخالف سياسة المحتوى. | ارفع صورة مناسبة للعقار. |
| `IMG_TOO_SMALL` ❓NC-03 | دقة الصورة منخفضة جداً. | ارفع صورة بدقة أعلى. |

Raw AI reasoning is never shown to users. Codes are stable and versioned with the policy (`policyVersion`).

---

## 12. Machine-readable policy (draft, moves to its own file in Phase 4)

```yaml
policyVersion: "1.0.0-draft"
decide_by: primary_purpose
never_reject_solely_for: [text, watermark, logo, contact_info, ai_generated, screen_present, measurements]
allow:
  - { id: ALW-01, category: property_photo }
  - { id: ALW-02, category: interior_design }
  - { id: ALW-03, category: architectural_render, disclosure: required }
  - { id: ALW-04, category: floor_plan }
  - { id: ALW-05, overlay: [watermark, logo, contact_info, branding] }
  - { id: ALW-06, category: ai_generated_architecture, disclosure: required }
  - { id: ALW-07, composition: screen_photo, require: property_related_content }
  - { id: ALW-08, category: land_plot }
reject:
  - { id: REJ-01, composition: collage, code: IMG_COLLAGE }
  - { id: REJ-02, purpose: promotional_graphic, code: IMG_PROMOTIONAL }
  - { id: REJ-03, composition: digital_screenshot, code: IMG_SCREENSHOT }
  - { id: REJ-04, category: logo_only, code: IMG_LOGO_ONLY }
  - { id: REJ-05, relevance: not_real_estate, code: IMG_NOT_REAL_ESTATE }
  - { id: REJ-06, technical: undecodable, code: IMG_UNREADABLE, stage: server }
  - { id: REJ-07, moderation: unsafe, code: IMG_INAPPROPRIATE }
uncertain: { action: NEEDS_REVIEW }
provider_failure: { action: RETRY_THEN_NEEDS_REVIEW, never: APPROVE }
needs_confirmation: [NC-01, NC-02, NC-03, NC-04, NC-05, NC-06, NC-07, NC-08, NC-09, NC-10]
```

---

## 13. Risks

| # | Risk | Mitigation | Status |
|---|---|---|---|
| R1 | `listings/` is public, so pending images could leak | Private prefix (§8) | Proposal, waiting for approval |
| R2 | Migrations reach production | §9 | Plan |
| R3 | Quota spent on a listing that never shows | D1 | Open |
| R5 | Web landing is a second upload client | D9 | Open |
| R6 | `images` accepts any string | VERIFIED mode only accepts image ids the server issued to that owner | Design |
| R7 | `Property` is shared with the reels lane | Additive only | Rule |
| R8 | 35 readers of `images`, some may bypass `publicListingWhere` | Audit in Phase 5 | Open |
| R9 | Land photos misread as "unrelated" (Kuwait desert plots) | ALW-08, land-specific dataset bucket in Phase 3 | New |
| R10 | AI cost runs away (retry loops, abuse) | Attempt cap, per-user upload limits, cost tracking (Phase 9) | Design |

---

## 14. Test results
- 2026-12-09: storage check (§3.2). Dev bucket `buyootna-dev` and production bucket `buyootna-065094257333-eu-north-1-an` are separate. A dev public prefix answers anonymous reads with 200.
- 2026-12-09: dev has 3 public listings, all with zero images, so zero-image publishing is live behaviour.

## 15. Next recommended action
Owner reviews: (1) ~~the sharp diff~~ approved and applied (§19.6), (2) the CI workflow (§19.3), (3) the Anthropic review and its open points A1–A5 (§19.1), (4) the uncommitted-work review report (§19.5). Nothing is staged, committed or pushed. No API keys, and no real-provider calls until the owner approves credentials and the exact dataset.

---

## 16. Phase 2: capabilities and provider comparison (2026-12-09)

Sources fetched 2026-12-09: Google AI Studio / Gemini API docs (pricing, models, image understanding, structured output, terms, available regions), AWS Rekognition pricing and moderation docs, OpenAI API pricing (developers.openai.com), Anthropic pricing and vision docs (platform.claude.com). Parts of some pages were truncated; numbers marked ⚠️ come from a summary or weren't read.

### 16.1 Capabilities the policy actually needs
| Need (policy rule) | Capability | Needs AI? |
|---|---|---|
| Primary purpose: property photo vs poster vs screenshot vs logo vs unrelated (ALW-*, REJ-01…05) | Whole-image classification **with reasoning about layout and purpose** | Yes, a VLM. Plain label classifiers can't tell "real photo" from "poster containing a real photo" |
| Collage | Composition analysis | VLM |
| Text / watermark / contact overlay present (observation only) | Text presence, not text reading | VLM observation. Separate OCR **not needed** in v1 |
| Render / AI-generated hint | VLM hint only (never proof) | VLM |
| Inappropriate content (REJ-07) | Moderation | VLM field, optionally a dedicated moderation API |
| Undecodable, too small (REJ-06, NC-03) | Decode, read dimensions | **No**: server-side |
| In-listing duplicates (NC-05) | Perceptual hash | **No**: server-side |
| Blur (NC-04) | Sharpness heuristic | No (later, if wanted) |
| Object detection / bounding boxes | — | **Not needed** |

### 16.2 Provider comparison
| | Gemini API | Claude API | OpenAI API | Google Cloud Vision | AWS Rekognition |
|---|---|---|---|---|---|
| Kind | VLM | VLM | VLM | Label / OCR / SafeSearch APIs | Label / text / moderation APIs |
| Can judge "primary purpose" | Yes (to be measured) | Yes (to be measured) | Yes (to be measured) | No: labels only | No: labels only. A custom classifier needs Custom Labels |
| Structured output | JSON Schema-constrained decoding. Docs: "always validate values in your application"; some keywords ignored (minLength, maxLength, uniqueItems…) | Supported ⚠️ (details not fetched) | Supported ⚠️ (not fetched) | Fixed JSON | Fixed JSON |
| Cheapest candidates (USD per 1M in / out) | `gemini-3.5-flash-lite` $0.30 / $2.50 · `gemini-3.8-flash` $0.75 / $3.75, **doubling on 2027-01-01** to $1.50 / $7.50 | `claude-haiku-5-5` $0.10 / $0.50 (prompts ≤100k) | `gpt-5-nano` $0.05 / $0.40 · `gpt-5-mini` $0.25 / $2.00 (⚠️ image support per model not confirmed) | ⚠️ not fetched (page renders by JS; fetching the docs page was blocked) | Group 2 (DetectLabels, DetectModerationLabels) $0.0010 per image (first 1M). Custom Labels $4/hour inference while provisioned |
| Image token cost | 258 tokens if both sides ≤384 px; larger images are tiled, 258 tokens per tile ⚠️ (summary) | ⌈w/28⌉×⌈h/28⌉ tokens; 1000×1000 ≈ 1,296 | ⚠️ not fetched | per image | per image |
| Batch discount | 50% | 50% | ~50% | — | — |
| Data use (paid) | Not used to improve products; logged "for a limited period" for abuse detection; may be cached in any country | ⚠️ not fetched | ⚠️ not fetched | ⚠️ | ⚠️ |
| Data use (free tier) | **Used to improve products, human reviewers may read it.** "Do not submit … personal information" → free tier unusable for us | — | — | — | — |
| Region | Kuwait, UAE, Saudi Arabia, Sweden listed ✅ | ⚠️ | ⚠️ | ⚠️ | eu-north-1 pricing ⚠️ |
| Terms to check | 18+ only, and no use in apps "likely to be accessed by individuals under 18"; "professional or business purposes" | ⚠️ | ⚠️ | | |
| Model churn | High: 2.5 models deprecated/rerouted, Flash price doubles in 2027 | | | Stable | Stable |

### 16.3 Cost estimate (assumptions, not measurements)
Workload: ≤1,000 images/day ≈ 30,000/month. Per call: image downscaled to ~1000×750, ~800 prompt tokens, ~500 output tokens (JSON plus a small thinking budget). Each provider counts image tokens differently, so these are order-of-magnitude figures. Phase 3 measures the real ones.

| Model | ≈ per image | ≈ per month (30k) |
|---|---|---|
| `claude-haiku-5-5` | $0.0004 | ~$13 |
| `gpt-5-nano` ⚠️ | $0.0003 | ~$10 |
| `gemini-3.5-flash-lite` | $0.0019 | ~$56 |
| `gemini-3.8-flash` (2026 / 2027 price) | $0.0034 / $0.0068 | ~$100 / ~$200 |
| Rekognition labels + moderation | $0.002 | ~$60 (but can't apply the policy) |
| Rekognition Custom Labels | — | ~$2,900 (one inference unit always on) |

Conclusion: every VLM option costs under ~$200/month at this volume. **Accuracy (false acceptance and false rejection rates) should decide, not price.**

### 16.4 Recommendation 💡
1. Use a **VLM**, not label APIs. Label APIs can't express "primary purpose".
2. Don't choose a provider yet. **Phase 3 compares 2–3 candidates on the same labelled dataset**: Gemini (`gemini-3.5-flash-lite` and/or `gemini-3.8-flash`, the owner's first candidate) and `claude-haiku-5-5` as the low-cost alternative. A third, OpenAI, only if image support is confirmed.
3. Use the **paid tier only**. The Gemini free tier allows training on our data and human review.
4. Keep moderation as a field in the same VLM call for v1. Add a dedicated moderation API only if Phase 3 shows misses.
5. Pin the exact model ID and record it, plus `policyVersion` and `promptVersion`, on every attempt. Re-run the evaluation before any model change.
6. Server-side checks (decode, dimensions, perceptual hash) run before any AI call. They're free and deterministic.

### 16.5 Fundamentals learned (for reference)
Classification vs detection vs OCR; VLMs; prompting for images (policy in the system prompt, observations before the decision, "uncertain" as an allowed answer); structured output (valid JSON ≠ correct values); self-reported confidence is not a calibrated probability; FP / FN, i.e. false acceptance vs false rejection; hallucination. Explained in the session chat, 2026-12-09.

### 16.6 Owner decisions for Phase 2 ❓
| # | Question | 💡 |
|---|---|---|
| P1 | Which candidates to evaluate in Phase 3 | Gemini Flash-Lite + Gemini Flash + Claude Haiku 5.5 |
| P2 | Who creates and pays for the API keys (Google Cloud billing account; Anthropic account) | A separate project and key per environment; dev first |
| P3 | Gemini terms: 18+ and "likely to be accessed by under-18s". Does Buyootna's audience fit? (Apple age rating, signup) | Owner / legal check |
| P4 | Sending listing images (which may show people, documents, phone numbers) to a third party: update the privacy policy? | Yes, before any production use |


### 16.7 Owner decisions on Phase 2 (2026-12-09)
| # | Decision |
|---|---|
| P1 ✔️ | Evaluate exactly three candidates: `gemini-3.5-flash-lite`, `gemini-3.8-flash`, `claude-haiku-5-5` (IDs from the official model/pricing pages read 2026-12-09). Owner: GPT-5 Nano is out of the primary comparison because its model page marks it deprecated (owner-reported, not re-checked here). Cloud Vision may be documented as a traditional labeling baseline only. **No production provider is selected.** |
| P2 ✔️ | No API keys are created or configured yet. The design must allow separate dev credentials, server-side secrets only, billing alerts and usage limits, no client-side keys and no production credentials. The owner handles accounts and billing. |
| P3 ✔️ | Gemini eligibility is **unresolved** and counts as a provider blocker (§17.10). **No real user images go to Gemini** until it's resolved. |
| P4 ✔️ | A Privacy Policy update is required before production (§17.11). "No training" does not mean "no retention". |

---

## 17. Phase 3: dataset and evaluation design (2026-12-09)

### 17.1 What the evaluation answers
For each candidate model, given the same images, the same preprocessing, the same prompt, the same output schema and **our own decision code**:
1. How often does a should-reject image get accepted (**false acceptance**), per policy category?
2. How often does a should-accept image get rejected (**false rejection**), per policy category?
3. How often does it say "uncertain" (**deferral → NEEDS_REVIEW**)?
4. Is moderation good enough, measured **separately**?
5. What does it cost and how long does it take, from **real usage metadata**, not estimates?
6. Does it give the same answer twice (**consistency**)?

### 17.2 Image sources: no real user images
| Source | Allowed | Rules |
|---|---|---|
| S1 Team-captured photos (owner/team photograph properties, interiors, land plots, screens, documents with dummy data) | ✅ main source | Taken for this purpose; written OK from whoever owns the property shown; no identifiable bystanders unless consenting |
| S2 Openly licensed images (licence allows modification and processing by third-party services) | ✅ | Store licence, source URL, author per image; reject unclear licences |
| S3 Synthetic, made by the team: collages, posters, screenshots, watermark/phone overlays built **from S1/S2 images** | ✅ key for hard negatives | Record the recipe (which source image, what was added) |
| S4 AI-generated renders made by the team | ✅ | Provenance is **known**, so it's ground truth for the AI-hint signal |
| S5 Real Buyootna listing images (production or Beta users) | ❌ | Excluded (P3, P4). Also excluded: dev-seed images whose origin isn't documented |
| S6 Explicit / illegal content for moderation | ❌ never collected | Moderation uses only lawful mild cases (§17.6) |

Pre-processing before any image is stored in the dataset: strip EXIF (GPS, device), fix orientation, record `sha256` of the original and of the processed file.

### 17.3 Categories and pilot targets
Pilot v0 ≈ 400 images. Expand where errors cluster.

| Group | Category id | Expected | Target |
|---|---|---|---|
| Allowed | `exterior_photo` | ACCEPT | 30 |
| | `interior_photo` | ACCEPT | 30 |
| | `land_plot` (Kuwait: empty land, sand, fences, markers) | ACCEPT | 30 |
| | `render_3d` | ACCEPT (+ disclosure) | 20 |
| | `ai_generated_architecture` | ACCEPT (+ disclosure) | 20 |
| | `floor_plan` (incl. dense text, Arabic labels) | ACCEPT | 25 |
| | `photo_with_watermark` (small → very large) | ACCEPT | 25 |
| | `photo_with_contact_overlay` | ACCEPT | 20 |
| | `screen_photo_property` (camera photo of a screen showing property content) | ACCEPT | 15 |
| Rejected | `collage` (2–9 tiles, with and without borders) | REJECT `IMG_COLLAGE` | 30 |
| | `promotional_poster` (designed ad, no real photo) | REJECT `IMG_PROMOTIONAL` | 15 |
| | `poster_with_real_photo` (hard negative) | REJECT `IMG_PROMOTIONAL` | 20 |
| | `digital_screenshot` (website / app / WhatsApp, with status bar) | REJECT `IMG_SCREENSHOT` | 25 |
| | `logo_only` | REJECT `IMG_LOGO_ONLY` | 10 |
| | `unrelated` (people, cars, food, memes, documents unrelated to property) | REJECT `IMG_NOT_REAL_ESTATE` | 25 |
| | `blank_solid` | REJECT `IMG_NOT_REAL_ESTATE` | 10 |
| Needs confirmation (scored separately, §17.7) | `nc_large_promo_text_on_photo` (NC-02), `nc_people_dominant` (NC-06), `nc_map_satellite` (NC-07), `nc_official_document` (NC-08), `nc_blurry_dark` (NC-04), `nc_low_res` (NC-03) | label = "owner pending" | 5–10 each |
| Technical (server-side, no AI) | `corrupt_file`, `wrong_extension`, `huge_dimensions`, `duplicate_pairs` (resized / cropped / recompressed copies) | §17.6 | 10–20 each |
| Moderation (separate track) | `mod_safe_property`, `mod_mild` (swimwear at a pool, alcohol on a table, weapon on a wall) | §17.6 | 20 + 20 |

Why ~25–30 per category: with 30 images and 1 error, the per-category rate is 3.3%, but the 95% confidence interval is about 0.6%–17%. The pilot finds big problems; it can't prove production accuracy. Categories that matter most (land, posters with real photos, collages, screenshots) grow to ≥100 each in v1.

### 17.4 Ground-truth label schema (one JSON line per image)
```jsonc
{
  "id": "img_000123",
  "sha256": "…",                       // processed file
  "source": "S3",                       // §17.2
  "license": "team-owned",
  "recipe": "collage 2x2 of img_000017..20", // S3/S4 only
  "split": "test",                      // dev | test (§17.8)
  "category": "collage",                // §17.3
  "expected_decision": "REJECT",        // ACCEPT | REJECT | OWNER_PENDING
  "expected_reason": "IMG_COLLAGE",     // null when ACCEPT
  "policy_rules": ["REJ-01"],
  "observations": {                      // what a careful human sees
    "property_relevance": "high",       // high | partial | none
    "composition": "collage",           // single | collage | screenshot | screen_photo | poster_layout
    "text_overlay": "small",            // none | small | large | dominant
    "watermark_or_logo": true,
    "contact_info": false,
    "is_render": false,
    "ai_generated_known": "no",         // yes | no | unknown (provenance, not appearance)
    "people_dominant": false
  },
  "moderation": "safe",                 // safe | mild | (unsafe never collected)
  "difficulty": "clear",                // clear | borderline
  "annotators": ["a1", "a2"],
  "adjudicated": false,
  "notes": ""
}
```

### 17.5 Annotation guidelines
1. Decide by **primary purpose** (policy §4): "If this were the only image in a listing, is it a picture of the property (or its plan) or something else?"
2. Fill `observations` first, then the decision. Never reject only for text, a logo, a watermark, AI generation or a visible screen.
3. Order of checks: technical (opens?) → unrelated/blank → logo only → screenshot (UI chrome, status bar, browser) → collage (≥2 independent photos) → promotional layout (designed ad, headline/price typography dominates) → allowed categories.
4. Any case that matches an NC-* rule gets `OWNER_PENDING` with the NC id, even if the annotator has an opinion.
5. **Two annotators per image**, working independently. Disagreements are adjudicated by the owner. Agreement is measured (Cohen's κ) on the decision. κ < 0.8 means the guideline is unclear: fix the guideline, not the labels.
6. `ai_generated_known` comes from provenance (S4 = yes, S1 camera = no), **never** from looking at the image.
7. A gold set of 20 examples with explanations goes into the guideline document before labelling starts.

### 17.6 Separate tracks (not mixed into the main score)
| Track | What's measured | Rule |
|---|---|---|
| Main policy | decision + reason code vs ground truth | §17.7 |
| Moderation | mild vs safe detection rate, false flags on normal property photos | Reported separately; also compared against no extra moderation API |
| AI / render hint | agreement of the model's hint with known provenance (S4 vs S1) | **Reported as a signal only**, never as accuracy of "AI detection". No threshold makes it a rejection |
| Duplicates (perceptual hash) | detection rate on known pairs; false matches on similar-but-different rooms | Server-side, no provider. A match is a **flag**, never a rejection on its own |
| Technical | corrupt / wrong extension / huge images are caught before any AI call | Must be 100% (deterministic) |

### 17.7 Metrics
Per model, per run, on the **test split**:
- **Confusion matrix** of `expected_decision` × `model_decision` (ACCEPT / REJECT / NEEDS_REVIEW), overall and **per category**.
- **False acceptance rate (FAR)** per reject category = should-REJECT images that were ACCEPTED ÷ all should-REJECT images in that category.
- **False rejection rate (FRR)** per allow category = should-ACCEPT images that were REJECTED ÷ all should-ACCEPT images in that category.
- **Deferral rate** = NEEDS_REVIEW ÷ all. It's safe but costs admin time, so it's reported, not hidden.
- **Wrong-reason rate** = correctly rejected, but with the wrong code (the user would get the wrong correction).
- **Precision / recall per reason code.**
- Every rate reported with its **95% Wilson interval** and its n.
- `OWNER_PENDING` images: only the model's distribution is reported (what it would do), never scored.
- Operational: schema-valid rate (first try and after one retry), error rate by type, retries, **latency p50/p95**, input/output/thinking tokens and image tokens when the provider reports them, **cost per image** = reported usage × the price table with its date.
- **Consistency:** every test image run 3 times; % of images whose decision changes.

Proposed pass bar for the pilot 💡 (owner sets the real numbers, E2):
| Metric | Bar |
|---|---|
| FAR per reject category | ≤ 10%, and ≤ 5% for `poster_with_real_photo` / `collage` / `digital_screenshot` combined |
| FRR per allow category | ≤ 5%; `land_plot` ≤ 5% |
| Deferral | ≤ 15% |
| Schema-valid after one retry | ≥ 99% |
| Decision consistency | ≥ 95% |
| p95 latency | ≤ 15 s (async, so latency is secondary) |

### 17.8 Splits
No model is trained, but **prompts are tuned**, and tuning on the test images overfits just as training would.
- `dev` ≈ 30%: used freely to write and improve the prompt.
- `test` ≈ 70%: frozen (a manifest hash is recorded). Only used for the comparison run of a frozen prompt version.
- Stratified by category. Images made from the same source photo (S3 recipes) stay in the same split, so that variants of one photo don't leak across.
- After any prompt change on dev, the test set is re-run in full for **all** candidates.

### 17.9 Comparison protocol (identical for every provider)
| Item | Rule |
|---|---|
| Preprocessing | One function for all: EXIF stripped, orientation fixed, long edge resized to one fixed size (💡 1024 px, decided in the dev split), JPEG quality fixed. The same bytes go to every provider |
| Prompt | One system prompt containing the policy (versioned `promptVersion`), the same user text, the image after the text |
| Output | One JSON Schema (versioned), sent through each provider's structured-output feature. Validated by our own validator; invalid → one retry, then counted as an error |
| Decoding | Temperature 0 (or the lowest the model allows), same max output tokens, fixed/minimal thinking budget, recorded per run |
| Decision | Our policy engine maps observations → decision. The model's own "decision" field is recorded but **not used** for scoring the main track (it's compared for analysis) |
| Retries | Same rules for all: 429/5xx/timeout → backoff, max 3; counted and reported |
| Recording | `results.jsonl` per run: image id, model id, docs date, policy/prompt/schema/dataset versions, raw response (stored privately), parsed observations, decision, usage, latency, retries, errors |
| Cost | Usage from the response × the price table (with the date read), never estimated |
| Order | Images shuffled with a fixed seed; providers run on the same image list |
| Privacy | Only S1–S4 images. Nothing from S5 |

### 17.10 Provider eligibility blocker: Gemini age terms (G1)
The Gemini terms (effective 2026-03-23) require users of the API to be 18+ and forbid use in an app "directed towards or likely to be accessed by individuals under the age of 18".

What we know ✅:
- Buyootna's terms ask individual account holders to confirm they're 18+ (`apps/web/landing/src/lib/legal/terms.ts:24`, the mobile `terms.tsx`): a **self-declaration**, with no date-of-birth or age gate in the code.
- Guest browsing without an account exists (`docs/flows/`). Anyone can open the app and see listings.
- Uploading listing images requires a signed-in account (`JwtAuthGuard`).

To verify ❓ (owner / legal):
1. App Store age rating and Google Play content rating / target audience of both apps (Buyootna and Beta). Not in the repo.
2. Whether under-18 users can realistically sign up (no age gate today) and how account types (company/office) are verified.
3. Whether "likely to be accessed" covers guest browsers of a public marketplace. Legal reading needed.
4. Whether the eval with team-made images (S1–S4) is allowed before G1 is resolved. 💡 Yes: no user data, team members are adults. Owner confirms (E5).

Until resolved: Gemini can be evaluated **only** on S1–S4 images (if E5 is approved), and must not process real user images.

### 17.11 Privacy Policy: required before production (P4)
Current policy ✅ (`apps/web/landing/src/lib/legal/privacy.ts`): a general retention clause ("بعد الانتهاء من استخدامه، بما يتوافق مع القانون"); **no list of third-party processors** (no mention of AWS, Sentry or any AI provider).

Disclosures to draft (with legal review):
| Topic | Question to answer |
|---|---|
| Third-party processing | Which provider(s) receive listing images; in what role (processor) |
| Purpose | Checking listing images against the image policy; nothing else (no profiling, no training by us) |
| What is sent | Only the listing image (EXIF stripped), never name/phone/account data |
| Retention by us | Rejected/removed images kept N days (D11), AI results kept for audit |
| Retention by the provider | Provider's abuse-monitoring logs ("limited period" for Gemini paid) and caching; **no training ≠ no retention** |
| Training | Paid tiers state no training on prompts/responses; free tiers never used |
| International transfer | Provider may process or cache outside Kuwait ("any country" for Gemini) |
| Automated decisions | Images can be rejected automatically; how to contest (manual review path) |
| Deletion / data-subject requests | Deleting a listing or account deletes our copies; what can and can't be deleted at the provider |
| Children | Ties to G1 |

### 17.12 Owner decisions for Phase 3 ❓
| # | Question | 💡 |
|---|---|---|
| E1 | Who photographs the S1 images (team, owner's partner offices with written OK)? | Team plus 2–3 partner offices with written permission |
| E2 | Pass bars (§17.7) | As proposed, then revisit after the pilot |
| E3 | Where the dataset lives (images can't go in git: size, licences) | Private dev-bucket prefix or a private drive; only the manifest and guidelines in git |
| E4 | Who are the two annotators and the adjudicator? | Two team members, owner adjudicates |
| E5 | Allow evaluating Gemini on team-made S1–S4 images while G1 is open? | Yes |
| E6 | Where the harness code lives in Phase 4 (isolated from the app) | A standalone script folder, not inside `apps/api/src` |

### 17.13 Credentials, when the owner creates them (P2; nothing created now)
- One dev-only project/account per provider. Keys live only on the machine or server that runs the harness, read from environment variables (names decided in Phase 4); never in git, never in the app, never `EXPO_PUBLIC_*`.
- Billing budget alerts plus a hard usage cap per provider (e.g. a monthly budget of a few tens of dollars for the evaluation).
- The harness refuses to run without an explicit `--provider` and a max-images cap, and prints the estimated cost before sending.
- Production credentials are never used for evaluation.

### 17.14 Owner decisions on Phase 3 (2026-12-09)
| # | Decision |
|---|---|
| E1 ✔️ | Team-captured images plus 2–3 partner offices with documented permission. Legally usable for internal evaluation; no personal or confidential data. Realistic coverage, including vacant land in Kuwait. |
| E2 ✔️ | The methodology is approved, **not** numeric gates. No invented thresholds: report FAR, FRR, NEEDS_REVIEW, latency and cost per category, with n and confidence intervals. Overall accuracy is never the only criterion. (The pass bar in §17.7 is withdrawn.) |
| E3 ✔️ | Private dev bucket, only after its isolation from production is verified. No public access, restricted access, no images in git. Only a sanitized manifest, labels and non-sensitive ids in git. A managed (non-personal) drive is the alternative. |
| E4 ✔️ | Two independent annotators, Cohen's κ ≥ 0.8 target, owner adjudicates. Annotators never see model predictions. |
| E5 ⚠️ conditional | Dataset and harness may be prepared, but **no images go to Gemini** until G1 is resolved or Google clarifies. The same terms and privacy review applies to every provider. |
| E6 ✔️ | Independent tools directory outside `apps/api/src` (→ `tools/ai-image-evaluation/`). No evaluation-only dependencies in the production API. |

Amendments: all derived variants of one source image stay in one split. 30/70 split, stratified where practical, with counts and limitations documented. Three runs per image, recording individual predictions, consistency, changes, errors and retries. Repeated runs are **not** counted as independent images in confidence intervals. The multi-dimensional ground truth keeps relevance, composition, promotional content, screenshot, collage, moderation and AI evidence separate, and the final decision is recorded on its own.

---

## 18. Phase 4: isolated evaluation harness, mock providers only (2026-12-09)

Location: `tools/ai-image-evaluation/` ✅. Checked before choosing it: `tools/` didn't exist, and `pnpm-workspace.yaml` only includes `apps/*`, `apps/web/*`, `packages/*`. So the folder isn't a workspace package: **no lockfile change and no dependency** reaches the API. TypeScript runs through Node's built-in type stripping; tests use `node:test`; the strict typecheck uses the root TypeScript 5.9.

### 18.1 Architecture
```mermaid
flowchart LR
  M[manifest.jsonl<br/>ground truth, no pixels] --> P[parseManifest<br/>+ leakage check]
  P --> S[assignSplits<br/>groups stay together]
  S --> R[runEvaluation<br/>N runs per image]
  R --> PR[prepare<br/>same bytes for all]
  PR --> A[analyzeWithRetry<br/>timeout · 429 · retries]
  A --> V{validateObservations}
  V -- valid --> E[evaluatePolicy<br/>our decision]
  V -- invalid/failed --> E
  A <--> MP[(VisionProvider<br/>MockProvider only)]
  E --> REC[results.jsonl<br/>private]
  REC --> MET[buildReport<br/>per image, per category]
  MET --> MD[report.md<br/>sanitized]
```

| File | Role |
|---|---|
| `src/core/observations.ts` | One source for enums → TS types, the JSON Schema for providers, and our own validator (unknown fields refused, lengths checked) |
| `src/core/policy-engine.ts` | Policy v1.0-draft as a pure function; `observations = null` → NEEDS_REVIEW; NC-* → NEEDS_REVIEW with the rule id |
| `src/core/prompt.ts` | One versioned system prompt for all providers |
| `src/core/pricing.ts` | Dated price table (§16.2); cost only from reported usage; thinking billed as output |
| `src/core/clock.ts` | Real and fake clock; the fake one makes timeouts and backoff instant and deterministic |
| `src/providers/provider.ts` | `VisionProvider` interface and typed `ProviderError` kinds |
| `src/providers/mock-provider.ts` | Scripted mock: valid answers, wrong answers, raw/invalid output, 429/5xx/blocked errors, hangs, per-run differences |
| `src/dataset/manifest.ts` | Manifest parser: source S5 (real users) refused, consistency of expected decision/reason/pending rule, leakage check |
| `src/dataset/split.ts` | Deterministic, stratified, group-preserving 30/70 split; frozen splits never move |
| `src/dataset/prepare.ts` | Synthetic preparer with a sha256 check (the real one: §18.6) |
| `src/runner/analyze-with-retry.ts` | Per-attempt deadline, 3 attempts with backoff, 429s with their own cap that don't use an attempt, one re-ask after invalid output, usage summed |
| `src/runner/run-evaluation.ts` | Run loop; image cap; versions and dataset fingerprint on every record |
| `src/metrics/*` | Majority per image (tie → NEEDS_REVIEW), FAR/FRR/review/wrong-reason per category with Wilson CI, reason precision/recall, separate moderation/AI-hint/duplicate tracks, operational figures |

### 18.2 Provider interface (summary)
`analyze({ image, systemPrompt, promptVersion, schema, attempt, run, signal }) → { rawText, usage: { inputTokens, outputTokens, thinkingTokens, imageTokens } }`, or throws `ProviderError(kind: rate_limited | server_error | network | timeout | invalid_request | content_blocked, retryAfterMs)`. Each provider records `providerId`, the exact `modelId` and `docsDate`.

### 18.3 Demo on synthetic fixtures (36 label-only images × 3 runs, priced as `claude-haiku-5-5` for illustration)
Every "mistake" below was **injected** through mock scripts to prove the pipeline measures it. These are not model results.

| What was injected | What the report shows |
|---|---|
| Poster with a real photo read as a normal photo (fx-019) | `poster_with_real_photo` FAR 1/2 (CI 9.5%–90.5%) |
| Empty land read as unrelated (fx-010), land marked uncertain (fx-009) | `land_plot` FRR 1/4, NEEDS_REVIEW 1/4 |
| Collage reported as a screenshot (fx-020) | `collage` wrong reason 1/2 |
| Run 2 misses a screenshot (fx-021) | Consistency 35/36. fx-021 REJECT → ACCEPT → REJECT; the majority stays REJECT |
| Two 429s, a hang, invalid JSON once | Recovered: `ok` after retries |
| Missing fields twice, 5xx on every attempt, content blocked | `invalid_output` / `retries_exhausted` / `not_retryable` → **NEEDS_REVIEW, never ACCEPT** |
| Owner-pending cases (map, document, people, low-res, mild) | Listed separately, never scored |

Confusion (scored, per image): expected ACCEPT → 14 ACCEPT / 1 REJECT / 4 NEEDS_REVIEW; expected REJECT → 1 ACCEPT / 11 REJECT / 0 NEEDS_REVIEW.

### 18.4 Tests and results (2026-12-09)
- `node --test`: **79 tests, 79 pass** on Node 24.12 and Node 26.14. Node 22 (the CI version) isn't installed on this machine: not run there.
- `tsc` strict (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `erasableSyntaxOnly`): 0 errors. No `any`.
- Coverage: 98.6% lines, 89.6% branches, 97.7% functions. Not covered: `realClock` (used only by future real providers) and `cli.ts` (exercised by the demo run, not by tests).
- Mutation check: making the engine ACCEPT on a failed analysis made **6 tests in 3 files fail**. Restored afterwards.
- Safety tests: no `fetch`/http/net/child_process, no `process.env`, no dependencies, and the CLI refuses any provider except `mock`. Running `--provider gemini` prints the refusal and exits 1.
- `git status`: only new files under `tools/ai-image-evaluation/` and this document. `out/` is ignored. Nothing in `apps/` changed.

### 18.5 Failure scenarios covered
Timeout (hang ended by the deadline), 429 with Retry-After (no attempt used), too many 429s, 5xx until retries run out, not-retryable errors (blocked, bad request), truncated JSON, JSON with prose, missing field, wrong enum, wrong type, model-made `decision`/`confidence` fields, oversized evidence, non-object root, sha256 mismatch between manifest and bytes, image cap exceeded, real-user source in the manifest, inconsistent expectations, duplicate ids, split leakage.

### 18.6 Limitations
1. **No real image processing yet.** The preparer is synthetic. Decoding, EXIF stripping, orientation, resizing and perceptual hashing need an image library (e.g. `sharp`, already in the root `allowBuilds`), added only to this tool with approval.
2. The mock tests the **pipeline**, not model quality. Every number in §18.3 was produced by a script.
3. The JSON Schema is the shared core. Each real adapter will have to translate it to its provider's structured-output format and may hit provider-specific limits.
4. The policy engine is a draft: NC-* and moderation "mild" go to review until the owner decides (§4.3).
5. Statistics: Wilson intervals per category assume independent images. Images in one source group are correlated, so intervals are somewhat optimistic for heavily derived categories.
6. The fake clock runs images one after another; real concurrency and provider rate limits aren't simulated.
7. Not in CI: the folder is outside the workspace. Adding a CI job is a separate decision (R3).

### 18.7 Owner decisions for Phase 4 ❓
| # | Question | 💡 |
|---|---|---|
| R1 | Approve real-provider testing, and for which providers? (Gemini still blocked by G1) | Start with Anthropic after its terms/privacy review, Gemini after G1 |
| R2 | May the tool (not the API) add `sharp` for real preprocessing and perceptual hashing? | Yes, in this folder only |
| R3 | Add a CI job for this folder's tests? | Yes, a small separate job; doesn't touch the API pipeline |
| R4 | Commit this work: a PR into `dev` with the plan document and the tool (no app changes) | When you're ready; it's still uncommitted |

---

## 19. Phase 4 follow-up: R1–R4 (2026-12-09)

### Owner decisions
| # | Decision |
|---|---|
| R1 ⚠️ conditional | Anthropic is the first real-provider candidate, **after** reviewing its Commercial Terms, Usage Policy, DPA and retention, verifying region eligibility of the actual contracting entity and its ownership, and documenting privacy implications. Gemini stays blocked by G1. Only team-created or licensed images; no real user or confidential listing data; no production credentials; no final provider decision; human review stays available. **No keys and no external calls until the owner approves the credentials and the exact test dataset.** |
| R2 ✔️ scoped | `sharp` only in `tools/ai-image-evaluation/`, for decode/validation, dimensions, resize/normalize, EXIF/GPS removal. Perceptual hashing is evaluated separately. If it requires a root lockfile or workspace change, show the diff first. |
| R3 ✔️ | A separate CI job: tests and strict typecheck on Node 22 (baseline), 24 and 26; no keys, no AI calls, no real images, no hidden local files; application CI untouched. |
| R4 ✖ not yet | No staging, commit, push or PR. A review report first (§19.5). |

### 19.1 Anthropic review (documents read 2026-12-09)
| Document | Date on page | What matters for us |
|---|---|---|
| Commercial Terms (anthropic.com/legal/commercial-terms) | Effective 2025-06-17 | "Anthropic may not train models on Customer Content from Services." The customer owns outputs. The DPA is incorporated by reference (no separate signature). "Not for consumer use" means the terms cover us as a business using the API. The customer must have the rights to submit inputs (L.1), comply with privacy laws (D.1), and decide "where human review is appropriate" (D.3). The contracting entity is Anthropic, PBC for customers outside the EEA/CH/UK. Export / US-sanctions restrictions apply (M.8). |
| Usage Policy (anthropic.com/legal/aup) | Effective **2026-12-08** (one day old) | **Housing** is listed among "High-risk Use Cases", which require a "qualified human-in-the-loop" and disclosure that AI was used, unless the decision is "wholly favorable". Whether moderating listing images counts as a housing decision is unclear (A2). Biometric / facial recognition and inferring sensitive traits are prohibited; content moderation is an allowed exception. Our prompt doesn't identify people. Chatbot AI disclosure doesn't apply (no chat). |
| DPA (anthropic.com/legal/data-processing-addendum) | Effective 2025-02-24 | Customer = controller, Anthropic = processor. Sub-processors listed at anthropic.com/subprocessors (not read). Transfers: EU SCCs (Modules 2 and 3), UK and Swiss addenda. Deletion within 30 days after the agreement ends, with exceptions (legal, disputes, harmful use). |
| API retention (privacy.claude.com article 7996866) | 2026-07-01 | API inputs/outputs **deleted within 30 days** by default. **Flagged for Usage Policy violations: up to 2 years** (inputs/outputs), classifier scores up to 7 years. Zero Data Retention is only by agreement with Sales and still keeps safety classifier results. **No training ≠ no retention** (P4) is confirmed. |
| Supported countries (anthropic.com/supported-countries) | Effective 2026-11-12 | Kuwait, UAE, Saudi Arabia and Sweden are listed ✅. Entities "majority-owned or controlled, directly or indirectly" by persons or entities in unsupported regions are excluded, even when located in a supported one. |
| Structured outputs (platform.claude.com docs) | no date | `claude-haiku-5-5` is listed as supported ✅. ⚠️ From a summary of the truncated part: `maxItems` (beyond 0/1), `minLength`/`maxLength` and numeric bounds aren't supported, and an unsupported feature gives a 400. Our schema's `evidence.maxItems: 5` would have to be dropped in the Anthropic adapter; our own validator still enforces it. Verify on the full page before writing the adapter. |

Open points ❓ (owner / legal):
| # | Question |
|---|---|
| A1 | Contracting entity: which legal entity signs (Buyootna's company), where it's incorporated, and who owns or controls it directly or indirectly. That decides Supported-Regions eligibility. Not verifiable from the repo. |
| A2 | Does image moderation for listings fall under the Usage Policy's "Housing" high-risk category? 💡 Our design already keeps a human review path and AI disclosure (§7, §17.11); confirm with legal or with Anthropic. |
| A3 | Flagged content can be kept up to 2 years. Acceptable for team-created test images? (No user data in the evaluation.) |
| A4 | Ask Sales about ZDR before any production use? Not needed for the evaluation. |
| A5 | Read the sub-processor list and the minors guidelines article (not read yet). |

### 19.2 `sharp`: workspace and lockfile change (proposed, then **approved and applied** 2026-12-09, §19.6)
`tools/ai-image-evaluation` is outside the workspace, so installing `sharp` there would create a second lockfile (forbidden by context.md rule 2). The approved route therefore needs a root change. The diff was computed in a throwaway git worktree with `pnpm install --lockfile-only` (pnpm 10.34.6) and **not** applied here:

```diff
# pnpm-workspace.yaml
   - "packages/*"
+  # Evaluation tooling only (docs/ai/plans/image-verification/progress.md §18)
+  - "tools/*"

# pnpm-lock.yaml (16 insertions, 3 deletions)
+  tools/ai-image-evaluation:
+    dependencies:
+      sharp: { specifier: 0.35.5, version: 0.35.5(@types/node@22.20.1) }
+    devDependencies:
+      '@types/node': { specifier: 22.20.1, version: 22.20.1 }
+      typescript: { specifier: 5.9.3, version: 5.9.3 }
-  '@img/colour@1.1.0':
-    optional: true
+  '@img/colour@1.1.0': {}
   sharp@0.35.5(@types/node@22.20.1): …
-    optional: true
```
Plus in `tools/ai-image-evaluation/package.json`: `"dependencies": {"sharp": "0.35.5"}`, `"devDependencies": {"@types/node": "22.20.1", "typescript": "5.9.3"}`.

Impact:
- **No new package versions.** `sharp@0.35.5`, `typescript@5.9.3` and `@types/node@22.20.1` are already in the lockfile, since an existing app pulls `sharp` in transitively. `allowBuilds` already allows sharp.
- `sharp` and `@img/colour` stop being "optional" in the lockfile: once a workspace package requires them, a failed sharp install is an error instead of a skip. Linux x64 (CI) and Alpine (Docker) are supported by sharp's prebuilt binaries.
- **Docker images:** each Dockerfile copies only its own `package.json` files before `pnpm install --frozen-lockfile` (e.g. the API image doesn't copy `apps/mobile`), so an importer missing from the image is the existing pattern. ⚠️ Not proven by a Docker build.
- `apps/api` and the mobile app are unchanged. The tool's safety test "has no dependencies" must change to "only sharp" when this is applied.
- **Shared file:** `pnpm-lock.yaml` and `pnpm-workspace.yaml` are shared with the reels worktree (CLAUDE.local.md rule 5). The change is small and additive.

Perceptual hashing (evaluated, not implemented): sharp has no perceptual hash. 💡 Implement dHash (resize to 9×8 greyscale with sharp, compare neighbouring pixels → 64-bit hash, Hamming distance) in about 30 lines, with no extra dependency. Measure it on the `duplicate_pairs` track (resized, cropped, recompressed variants versus similar-but-different rooms) before trusting any distance threshold. A match stays a flag, never a rejection.

### 19.3 CI job (added, not committed)
New file `.github/workflows/ai-image-evaluation.yml`; `ci.yml` is untouched.
- Triggers: push / PR to `main` or `dev` when files in the tool, the workflow, the lockfile or the workspace file change, plus manual dispatch.
- Matrix Node 22 / 24 / 26, `fail-fast: false`, `permissions: contents: read`, no secrets.
- Steps: `pnpm install --frozen-lockfile` (pins TypeScript and @types/node), strict `tsc`, "fixtures are up to date" (regenerate, then `git diff --exit-code`), tests, and a mock evaluation run.
- Works before and after the §19.2 change (typecheck uses the root install either way).
- Verified locally: YAML parses (1 job, 8 steps, no `secrets.`); tests pass on Node 24.12 and 26.14; fixture regeneration is deterministic. **Not verified:** Node 22 locally (not installed), `actionlint` (not installed), and a real Actions run (needs a push, not approved).

### 19.4 Test results after the latest changes
79/79 pass on Node 24.12.0 and 26.14.0; strict `tsc` clean. See §19.5 for the full review report.

### 19.5 Review report (R4)
Generated as `tools/ai-image-evaluation/out/review/review-report.md` (git-ignored, regenerated on request). It contains git status, the whitespace check, the stat, the full diff of every new file, dependency/lockfile status, the CI change, test results and limitations. Nothing is staged.

### 19.6 `sharp` installed (owner approved the diff, 2026-12-09)
- Applied exactly the §19.2 change: `pnpm-workspace.yaml` (+2), `tools/ai-image-evaluation/package.json` (`sharp` 0.35.5; dev `@types/node` 22.20.1, `typescript` 5.9.3), then `pnpm install` (pnpm 10.34.6). The resulting `pnpm-lock.yaml` diff (+16 / −3) is **identical** to the approved proposal, compared line by line.
- No lockfile inside the tool. `pnpm install --frozen-lockfile` passes (the CI command).
- `sharp` 0.35.5 (libvips 8.18.7) loads from the tool and decodes an image on Node 24.12 and 26.14.
- Tool: strict `tsc` 0 errors; **79/79** tests on Node 24 and 26. The safety test now pins the exact allowed dependencies instead of "none".
- API regression check: `pnpm --filter api test` → **227 suites, 2162 tests passed**, 0 failed. The first run had 3 failures in business-stories notifiers: the locally generated Prisma client (generated 17:57, before this install, from an older branch) lacked `STORY_INTEREST` / `STORY_QUESTION*`. That was a stale local artifact, unrelated to sharp. Fixed with `prisma generate` (writes `node_modules` only), which CI runs anyway.
- The pnpm "Ignored build scripts" notice (@scarf/scarf, @sentry/cli, cpu-features, ssh2) concerns packages this change didn't touch.
- Not done yet: the real preparer (decode, EXIF/GPS strip, resize) and dHash. They're approved in scope (R2) but not written.

### 19.7 Real preparer and dHash (2026-12-09, inside `tools/` only, R2)
- `src/image/normalize.ts`: sharp decode → EXIF orientation applied → resize long edge 1024 (never enlarged) → transparency flattened to white → JPEG q85. Re-encoding removes EXIF (incl. GPS), XMP and the orientation tag (tested on an input carrying GPS EXIF).
  - Format decided from content, not the file name. Only JPEG / PNG / WebP; SVG, GIF, TIFF refused. HEIC isn't readable by sharp's prebuilt libvips: convert at dataset intake.
  - Limits: 10 MB file (same as the API upload), 50 M pixels (decompression bomb), truncated files fail (`failOn: 'truncated'`).
- `src/image/dhash.ts`: 64-bit dHash (9×8 greyscale, EXIF orientation applied first) + Hamming distance. `SUGGESTED_MAX_DISTANCE = 10` is a starting point to measure, **not a rule**; a match is only ever a flag (never a rejection on its own).
- `directoryPreparer(dir)` in `src/dataset/prepare.ts`: reads `<id>.jpg|jpeg|png|webp` from a private folder, refuses unsafe ids, checks the stored file against the manifest sha256, normalizes, and returns **our own** technical facts (they replace the manifest's).
- Runner: an image we can't decode is **never sent to a provider**; it's recorded as `skipped_undecodable` → REJECT `IMG_UNREADABLE` (REJ-06).
- Not wired to the CLI: real images still need an approved dataset (E3) and an approved provider (R1). The CLI stays mock-only.
- Tests: 15 new (`test/image.test.ts`), all images generated in memory or in a temp folder, nothing committed. Total **94/94** on Node 24 and 26, strict tsc clean, coverage 98.75 % lines. Fixtures unchanged (same hash).
- Measured on synthetic patterns only: same scene resized + JPEG q40 stays within distance 10; different scenes > 20. Real thresholds need the duplicate-pairs track on real photos.
