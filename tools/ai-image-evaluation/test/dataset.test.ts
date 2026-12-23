import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { findLeaks, parseManifest, type ManifestEntry } from '../src/dataset/manifest.ts';
import { assignSplits } from '../src/dataset/split.ts';
import { FIXTURE_ENTRIES } from '../src/dataset/synthetic-fixtures.ts';

const jsonl = (entries: readonly unknown[]) => entries.map((e) => JSON.stringify(e)).join('\n');
const first = FIXTURE_ENTRIES[0] as ManifestEntry;

describe('parseManifest', () => {
  it('parses the fixtures with no problems', () => {
    const { entries, problems } = parseManifest(jsonl(FIXTURE_ENTRIES));
    assert.deepEqual(problems, []);
    assert.equal(entries.length, FIXTURE_ENTRIES.length);
  });

  it('refuses real-user images (source S5) and unknown sources', () => {
    const { problems } = parseManifest(jsonl([{ ...first, source: 'S5' }]));
    assert.match(problems[0]?.message ?? '', /real user images are not allowed/);
  });

  it('requires consistent expectations', () => {
    const bad = [
      { ...first, id: 'a', expected: { decision: 'REJECT', reason: null, pendingRule: null } },
      { ...first, id: 'b', expected: { decision: 'ACCEPT', reason: 'IMG_COLLAGE', pendingRule: null } },
      { ...first, id: 'c', expected: { decision: 'OWNER_PENDING', reason: null, pendingRule: null } },
    ];
    const { problems } = parseManifest(jsonl(bad));
    assert.equal(problems.length, 3);
  });

  it('validates the ground-truth observations with the same rules as model output', () => {
    const { problems } = parseManifest(jsonl([{ ...first, observations: { ...first.observations, content_type: 'poster' } }]));
    assert.match(problems[0]?.message ?? '', /observations/);
  });

  it('reports duplicate ids and bad lines without stopping', () => {
    const text = [JSON.stringify(first), JSON.stringify(first), 'not json'].join('\n');
    const { problems } = parseManifest(text);
    assert.deepEqual(problems.map((p) => p.message), ['duplicate id', 'not valid JSON']);
  });
});

describe('splits and leakage', () => {
  it('keeps every source group in one split', () => {
    const split = assignSplits(FIXTURE_ENTRIES, 'seed-1');
    assert.deepEqual(findLeaks(split), []);
    const g01 = new Set(split.filter((e) => e.sourceGroup === 'g01').map((e) => e.split));
    assert.equal(g01.size, 1, 'an original and its poster/watermark/screenshot variants share a split');
  });

  it('is deterministic for a seed and changes with another seed', () => {
    const a = assignSplits(FIXTURE_ENTRIES, 'seed-1').map((e) => e.split);
    const b = assignSplits(FIXTURE_ENTRIES, 'seed-1').map((e) => e.split);
    assert.deepEqual(a, b);
    const groups = Array.from({ length: 40 }, (_, i) => ({ ...first, id: `x${i}`, sourceGroup: `x${i}`, category: 'c' }));
    assert.notDeepEqual(
      assignSplits(groups, 'seed-1').map((e) => e.split),
      assignSplits(groups, 'seed-2').map((e) => e.split),
    );
  });

  it('puts about 30% of groups in dev, per category', () => {
    const groups = Array.from({ length: 100 }, (_, i) => ({ ...first, id: `x${i}`, sourceGroup: `x${i}`, category: i < 50 ? 'a' : 'b' }));
    const split = assignSplits(groups, 'seed-1');
    for (const cat of ['a', 'b']) {
      assert.equal(split.filter((e) => e.category === cat && e.split === 'dev').length, 15);
    }
  });

  it('never moves a frozen split, and its group follows it', () => {
    const entries = [
      { ...first, id: 'p', sourceGroup: 'gx', split: 'test' as const },
      { ...first, id: 'q', sourceGroup: 'gx' },
    ];
    for (const seed of ['s1', 's2', 's3']) {
      assert.deepEqual(assignSplits(entries, seed).map((e) => e.split), ['test', 'test']);
    }
  });

  it('detects a leak in a hand-edited manifest', () => {
    const leaked = [
      { ...first, id: 'p', sourceGroup: 'gx', split: 'dev' },
      { ...first, id: 'q', sourceGroup: 'gx', split: 'test' },
    ];
    const { problems } = parseManifest(jsonl(leaked));
    assert.match(problems[0]?.message ?? '', /leakage/);
  });
});
