# ai-image-evaluation

Isolated harness for comparing vision models on Buyootna's listing-image
policy. Plan and decisions: `docs/ai/plans/image-verification/progress.md`
(§17 design, §18 this harness).

**Phase 4 state: mock provider only.** There's no code path to any real AI
API, no API keys, and no real images. Adding a real provider needs the
owner's explicit approval.

- Not part of the pnpm workspace, no dependencies. Nothing here touches
  `apps/api` or `apps/mobile`.
- Runs TypeScript directly with Node's type stripping (Node ≥ 22.6).

```bash
cd tools/ai-image-evaluation
node --experimental-strip-types --no-warnings --test test/*.test.ts   # tests
../../node_modules/.bin/tsc -p tsconfig.json                          # strict typecheck
node --experimental-strip-types --no-warnings src/write-fixtures.ts   # regenerate fixtures
node --experimental-strip-types --no-warnings src/cli.ts \
  --provider mock --manifest fixtures/manifest.jsonl --runs 3 --split all \
  --out out/demo --price-as claude-haiku-5-5 --price-date 2026-12-09
```

`out/` (results with raw model text, reports) and any image files are
git-ignored and must never be committed.

| Folder | What |
|---|---|
| `src/core/` | Observation schema + validator, policy engine, prompt, prices, clock |
| `src/providers/` | `VisionProvider` interface, scripted mock |
| `src/dataset/` | Manifest parser, leakage-safe split, synthetic preparer and fixtures |
| `src/runner/` | Timeout / retry / validation per call; the run loop |
| `src/metrics/` | Per-image collapse of runs, FAR / FRR / review rates with Wilson CIs, report |
| `test/` | `node:test` suites, including safety guards (no network, no env, no deps) |
