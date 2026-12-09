import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { costUsd, priceFor } from '../src/core/pricing.ts';
import type { Decision } from '../src/core/policy-engine.ts';
import type { ManifestEntry } from '../src/dataset/manifest.ts';
import { FIXTURE_ENTRIES } from '../src/dataset/synthetic-fixtures.ts';
import { buildReport, collapseRuns } from '../src/metrics/metrics.ts';
import { percentile, wilson } from '../src/metrics/stats.ts';
import type { RunRecord } from '../src/runner/run-evaluation.ts';

const close = (a: number | null, b: number, eps = 1e-3) => assert.ok(a !== null && Math.abs(a - b) < eps, `${a} ≈ ${b}`);

describe('wilson', () => {
  it('matches reference values', () => {
    const r = wilson(1, 30);
    close(r.value, 0.0333);
    close(r.low, 0.0059);
    close(r.high, 0.1667);
    const zero = wilson(0, 30);
    assert.equal(zero.low, 0);
    close(zero.high, 0.1135);
  });
  it('has no value for n = 0', () => assert.equal(wilson(0, 0).value, null));
});

describe('percentile', () => {
  it('uses nearest rank', () => {
    assert.equal(percentile([5, 1, 3, 2, 4], 50), 3);
    assert.equal(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 95), 10);
    assert.equal(percentile([], 50), null);
  });
});

describe('pricing', () => {
  it('picks the price in force on the date (Gemini Flash doubles on 2027-01-01)', () => {
    assert.equal(priceFor('gemini-3.8-flash', '2026-12-31')?.inputPerMTok, 0.75);
    assert.equal(priceFor('gemini-3.8-flash', '2027-01-01')?.inputPerMTok, 1.5);
    assert.equal(priceFor('unknown-model', '2026-12-09'), null);
  });
  it('bills thinking tokens as output and refuses to guess unknown usage', () => {
    const p = priceFor('claude-haiku-5-5', '2026-12-09');
    assert.ok(p);
    close(costUsd(p, { inputTokens: 1_000_000, outputTokens: 500_000, thinkingTokens: 500_000 }), 0.6);
    assert.equal(costUsd(p, { inputTokens: null, outputTokens: 10, thinkingTokens: 0 }), null);
  });
});

function record(entry: ManifestEntry, run: number, decision: Decision): RunRecord {
  return {
    imageId: entry.id,
    category: entry.category,
    split: 'test',
    run,
    providerId: 'mock',
    modelId: 'mock',
    docsDate: 'n/a',
    policyVersion: 'p',
    promptVersion: 'q',
    schemaVersion: 's',
    imageSha256: entry.sha256,
    rawText: null,
    analysis: {
      status: 'ok',
      observations: entry.observations,
      attempts: [{ attempt: 1, outcome: 'ok', latencyMs: 100, detail: null }],
      usage: { inputTokens: 1000, outputTokens: 100, thinkingTokens: 0, imageTokens: 900 },
      totalLatencyMs: 100,
      successLatencyMs: 100,
    },
    policy: {
      decision,
      reason: decision === 'REJECT' ? (entry.expected.reason ?? 'IMG_COLLAGE') : null,
      rules: [],
      pendingRule: null,
      flags: [],
    },
  };
}

describe('collapseRuns and rates', () => {
  const poster = FIXTURE_ENTRIES.find((e) => e.id === 'fx-003') as ManifestEntry; // should REJECT
  const land = FIXTURE_ENTRIES.find((e) => e.id === 'fx-008') as ManifestEntry; // should ACCEPT

  it('uses the majority over runs, and a tie never becomes ACCEPT', () => {
    const v = collapseRuns([poster], [record(poster, 1, 'ACCEPT'), record(poster, 2, 'REJECT'), record(poster, 3, 'REJECT')]);
    assert.equal(v[0]?.decision, 'REJECT');
    assert.equal(v[0]?.consistent, false);
    const tie = collapseRuns([poster], [record(poster, 1, 'ACCEPT'), record(poster, 2, 'REJECT')]);
    assert.equal(tie[0]?.decision, 'NEEDS_REVIEW');
  });

  it('counts images, not runs: 3 runs of one image give n = 1', () => {
    const recs = [1, 2, 3].map((r) => record(poster, r, 'ACCEPT'));
    const report = buildReport([poster], recs, null);
    const cat = report.categories.find((c) => c.category === poster.category);
    assert.equal(cat?.n, 1);
    assert.equal(cat?.far?.k, 1);
    assert.equal(report.operational.calls, 3);
  });

  it('computes FAR for reject categories and FRR for accept categories', () => {
    const recs = [record(poster, 1, 'ACCEPT'), record(land, 1, 'REJECT')];
    const report = buildReport([poster, land], recs, null);
    const posterCat = report.categories.find((c) => c.category === poster.category);
    const landCat = report.categories.find((c) => c.category === land.category);
    assert.equal(posterCat?.far?.value, 1);
    assert.equal(posterCat?.frr, null);
    assert.equal(landCat?.frr?.value, 1);
    assert.equal(landCat?.far, null);
    assert.deepEqual(report.confusion.REJECT, { ACCEPT: 1, REJECT: 0, NEEDS_REVIEW: 0 });
  });

  it('keeps owner-pending images out of the scored rates', () => {
    const pending = FIXTURE_ENTRIES.find((e) => e.expected.decision === 'OWNER_PENDING') as ManifestEntry;
    const report = buildReport([pending], [record(pending, 1, 'NEEDS_REVIEW')], null);
    assert.equal(report.scoredImages, 0);
    assert.equal(report.ownerPending.length, 1);
  });
});
