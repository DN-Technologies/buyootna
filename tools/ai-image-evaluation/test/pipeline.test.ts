import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { FakeClock } from '../src/core/clock.ts';
import { priceFor } from '../src/core/pricing.ts';
import { PROMPT_VERSION, SYSTEM_PROMPT } from '../src/core/prompt.ts';
import { prepareSynthetic } from '../src/dataset/prepare.ts';
import { assignSplits, summarizeSplits } from '../src/dataset/split.ts';
import { FIXTURE_ENTRIES, FIXTURE_SCRIPTS, fixtureTruth } from '../src/dataset/synthetic-fixtures.ts';
import { buildReport } from '../src/metrics/metrics.ts';
import { renderReport } from '../src/metrics/report-markdown.ts';
import { MockProvider } from '../src/providers/mock-provider.ts';
import { runEvaluation } from '../src/runner/run-evaluation.ts';

async function evaluateFixtures() {
  const entries = assignSplits(FIXTURE_ENTRIES, 'eval-v0');
  const clock = new FakeClock();
  const provider = new MockProvider({ clock, truth: fixtureTruth(entries), scripts: FIXTURE_SCRIPTS });
  const { meta, records } = await runEvaluation({
    provider,
    entries,
    runs: 3,
    systemPrompt: SYSTEM_PROMPT,
    promptVersion: PROMPT_VERSION,
    clock,
    prepare: prepareSynthetic,
    maxImages: 100,
  });
  const report = buildReport(entries, records, priceFor('claude-haiku-5-5', '2026-12-09'));
  return { entries, meta, records, report, markdown: renderReport(meta, report, summarizeSplits(entries), 'all') };
}

describe('end-to-end on synthetic fixtures (mock provider)', () => {
  it('runs every image three times', async () => {
    const { records, report } = await evaluateFixtures();
    assert.equal(records.length, FIXTURE_ENTRIES.length * 3);
    assert.equal(report.images, FIXTURE_ENTRIES.length);
  });

  it('is reproducible: same inputs, same report', async () => {
    const a = await evaluateFixtures();
    const b = await evaluateFixtures();
    assert.deepEqual(a.report, b.report);
    assert.equal(a.meta.runId, b.meta.runId);
  });

  it('never approves an image whose analysis failed', async () => {
    const { records } = await evaluateFixtures();
    const failed = records.filter((r) => r.analysis.status !== 'ok');
    assert.ok(failed.length > 0, 'fixtures include failures');
    for (const r of failed) assert.notEqual(r.policy.decision, 'ACCEPT', `${r.imageId} run ${r.run}`);
  });

  it('surfaces the injected mistakes as FAR, FRR, wrong reason and inconsistency', async () => {
    const { report } = await evaluateFixtures();
    const cat = (name: string) => report.categories.find((c) => c.category === name);
    assert.equal(cat('poster_with_real_photo')?.far?.k, 1); // fx-019 missed
    assert.equal(cat('land_plot')?.frr?.k, 1); // fx-010 read as unrelated
    assert.equal(cat('land_plot')?.needsReview, 1); // fx-009 uncertain
    assert.equal(cat('collage')?.wrongReason?.k, 1); // fx-020 called a screenshot
    assert.deepEqual(report.decisionChanges.map((d) => d.imageId), ['fx-021']);
  });

  it('recovers from 429s, a timeout and one invalid JSON answer', async () => {
    const { records } = await evaluateFixtures();
    for (const id of ['fx-005', 'fx-008', 'fx-015']) {
      const run1 = records.find((r) => r.imageId === id && r.run === 1);
      assert.equal(run1?.analysis.status, 'ok', id);
      assert.ok((run1?.analysis.attempts.length ?? 0) > 1, id);
    }
  });

  it('records versions and the dataset fingerprint on every record', async () => {
    const { records, meta } = await evaluateFixtures();
    for (const r of records) {
      assert.equal(r.policyVersion, meta.policyVersion);
      assert.equal(r.promptVersion, meta.promptVersion);
      assert.equal(r.schemaVersion, meta.schemaVersion);
      assert.match(r.imageSha256, /^[0-9a-f]{64}$/);
    }
  });

  it('keeps the markdown report sanitized: no raw model text or evidence notes', async () => {
    const { markdown, records } = await evaluateFixtures();
    for (const r of records) {
      if (r.rawText) assert.ok(!markdown.includes(r.rawText));
    }
    assert.ok(!markdown.includes('"evidence"'));
    assert.ok(!markdown.includes('synthetic-fixture:'));
  });

  it('refuses to run above the image cap', async () => {
    const clock = new FakeClock();
    await assert.rejects(
      runEvaluation({
        provider: new MockProvider({ clock, truth: fixtureTruth(FIXTURE_ENTRIES) }),
        entries: FIXTURE_ENTRIES,
        runs: 1,
        systemPrompt: SYSTEM_PROMPT,
        promptVersion: PROMPT_VERSION,
        clock,
        prepare: prepareSynthetic,
        maxImages: 5,
      }),
      /Refusing to run/,
    );
  });

  it('refuses bytes that do not match the manifest hash', async () => {
    const tampered = { ...FIXTURE_ENTRIES[0]!, sha256: '0'.repeat(64) };
    await assert.rejects(prepareSynthetic(tampered), /sha256 mismatch/);
  });
});
