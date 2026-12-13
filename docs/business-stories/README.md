# Business Stories: marketing and CRM for companies and offices

> **ملخص:** تحويل قصص الشركات والمكاتب إلى منظومة تسويق وإدارة عملاء: جمهور خاص، بطاقات عقار تفاعلية، اهتمام واستفسارات ومواعيد معاينة، مطابقة ذكية، حملات، وفريق عمل. كل ميزة تصل أولاً إلى تطبيق Buyootna Beta خلف مفتاح الميزة `business-stories`، ولا تصل إلى الإنتاج إلا بطلب صريح من المالك.

Status (2026-12-08): plan approved, step 0 (these docs and the flag) in progress.

| File | What it holds |
|---|---|
| [`vision.md`](./vision.md) | Why, who it serves, the five pillars, what "done" means |
| [`feature-spec.md`](./feature-spec.md) | All 28 features: objective, stories, flows, UI, API, data, permissions, notifications, edge cases, deps, tests, acceptance, size, risks |
| [`architecture.md`](./architecture.md) | How it fits the API and the app: visibility predicate, events, leads, crons, flag |
| [`data-model.md`](./data-model.md) | Current tables it builds on and every new table/column |
| [`ux.md`](./ux.md) | Design system in use, information architecture, screens, components, workflows, wireframe specs |
| [`roadmap.md`](./roadmap.md) | Order, dependencies, checklist per feature and sub-feature |
| [`progress.md`](./progress.md) | What's done, PR by PR |
| [`decisions.md`](./decisions.md) | Decision log (owner decisions and technical ones) |

## How each feature ships

1. Branch `feat/bstories-<id>` off `org/dev`, one feature per PR into `dev`.
2. Every new API route checks the `business-stories` flag (404 when off); the app hides the UI with `useFeatureFlag('business-stories')`.
3. On the dev server the flag is `TESTERS`, so testers see it in **Buyootna Beta** (OTA channel `beta`, published from `dev`).
4. In production the flag stays `OFF`. Turning it on, a release PR, CD or a production OTA each need the owner's explicit request (`docs/ai/context.md` rule 7).
