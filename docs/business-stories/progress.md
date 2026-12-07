# Progress

One entry per PR, newest last. Status of each feature is the checklist in `roadmap.md`.

| Date | Feature | Branch / PR | What landed | Verified | Beta |
|---|---|---|---|---|---|
| 2026-12-08 | Step 0 | `feat/bstories-0-foundation` (#910, merged) | Audit, plan, docs set, `business-stories` flag (OFF), QA section | docs check (467 stories); migration not applied locally (local Postgres down), same pattern as `20261204100000_reels_flag` | — (no app change) |
| 2026-12-08 | B1 property card | `feat/bstories-b1-property-card` | Card fields filled per caller when the flag is on (`StoryListingCardsService`), `StoryPropertyCard` in the viewer | API: curl on local API (flag OFF → old 5 fields; tester → card fields; non-tester while TESTERS → old fields); unit specs; simulator iPhone 17 Pro: card renders RTL with Western digits (flag on), pill unchanged (flag off). Tap-to-open covered by unit test only (Maestro driver crashed) | after merge |
