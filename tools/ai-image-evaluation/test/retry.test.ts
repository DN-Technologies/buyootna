import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { FakeClock } from '../src/core/clock.ts';
import { evaluatePolicy } from '../src/core/policy-engine.ts';
import { PROMPT_VERSION, SYSTEM_PROMPT } from '../src/core/prompt.ts';
import { prepareSynthetic } from '../src/dataset/prepare.ts';
import { FIXTURE_ENTRIES, fixtureTruth } from '../src/dataset/synthetic-fixtures.ts';
import { MockProvider, type MockScript } from '../src/providers/mock-provider.ts';
import { analyzeWithRetry, DEFAULT_RETRY_POLICY } from '../src/runner/analyze-with-retry.ts';

const entry = FIXTURE_ENTRIES[0];
if (!entry) throw new Error('fixtures missing');

async function run(script: MockScript) {
  const clock = new FakeClock();
  const provider = new MockProvider({ clock, truth: fixtureTruth(FIXTURE_ENTRIES), scripts: new Map([[entry!.id, script]]) });
  const outcome = await analyzeWithRetry({
    provider,
    image: await prepareSynthetic(entry!),
    systemPrompt: SYSTEM_PROMPT,
    promptVersion: PROMPT_VERSION,
    run: 1,
    clock,
  });
  return { outcome, decision: evaluatePolicy(entry!.technical, outcome.observations).decision, clock };
}

describe('analyzeWithRetry', () => {
  it('succeeds on the first attempt', async () => {
    const { outcome } = await run({ steps: [{ kind: 'ok', latencyMs: 1200 }] });
    assert.equal(outcome.status, 'ok');
    assert.equal(outcome.attempts.length, 1);
    assert.equal(outcome.successLatencyMs, 1200);
    assert.notEqual(outcome.usage.inputTokens, null);
  });

  it('times out a hanging call, backs off, then succeeds', async () => {
    const { outcome } = await run({ steps: [{ kind: 'hang' }, { kind: 'ok' }] });
    assert.equal(outcome.status, 'ok');
    assert.deepEqual(outcome.attempts.map((a) => a.outcome), ['timeout', 'ok']);
    assert.equal(outcome.attempts[0]?.latencyMs, DEFAULT_RETRY_POLICY.timeoutMs);
    // timeout + first backoff + the successful call
    assert.equal(outcome.totalLatencyMs, 60_000 + 60_000 + 800);
  });

  it('waits Retry-After on 429 without using an attempt', async () => {
    const { outcome } = await run({
      steps: [
        { kind: 'error', error: 'rate_limited', retryAfterMs: 5_000 },
        { kind: 'error', error: 'rate_limited', retryAfterMs: 5_000 },
        { kind: 'error', error: 'server_error' },
        { kind: 'error', error: 'server_error' },
        { kind: 'ok' },
      ],
    });
    assert.equal(outcome.status, 'ok');
    assert.equal(outcome.attempts.filter((a) => a.outcome === 'rate_limited').length, 2);
    assert.equal(outcome.attempts.at(-1)?.attempt, 3);
  });

  it('gives up after too many 429s → NEEDS_REVIEW', async () => {
    const { outcome, decision } = await run({ steps: [{ kind: 'error', error: 'rate_limited', retryAfterMs: 1_000 }] });
    assert.equal(outcome.status, 'rate_limit_exhausted');
    assert.equal(decision, 'NEEDS_REVIEW');
  });

  it('retries invalid JSON once, then succeeds', async () => {
    const { outcome } = await run({ steps: [{ kind: 'raw', text: 'Sure! Here is the JSON:' }, { kind: 'ok' }] });
    assert.equal(outcome.status, 'ok');
    assert.deepEqual(outcome.attempts.map((a) => a.outcome), ['invalid_json', 'ok']);
  });

  it('a second invalid answer stops → invalid_output → NEEDS_REVIEW', async () => {
    const { outcome, decision } = await run({ steps: [{ kind: 'raw', text: '{"content_type":"property_exterior"}' }] });
    assert.equal(outcome.status, 'invalid_output');
    assert.equal(outcome.attempts.length, 2);
    assert.equal(outcome.observations, null);
    assert.equal(decision, 'NEEDS_REVIEW');
  });

  it('server errors on every attempt → retries_exhausted after 3 attempts → NEEDS_REVIEW', async () => {
    const { outcome, decision } = await run({ steps: [{ kind: 'error', error: 'server_error' }] });
    assert.equal(outcome.status, 'retries_exhausted');
    assert.equal(outcome.attempts.length, DEFAULT_RETRY_POLICY.maxAttempts);
    assert.equal(decision, 'NEEDS_REVIEW');
  });

  it('does not retry what cannot succeed (content blocked, bad request) → NEEDS_REVIEW', async () => {
    for (const error of ['content_blocked', 'invalid_request'] as const) {
      const { outcome, decision } = await run({ steps: [{ kind: 'error', error }] });
      assert.equal(outcome.status, 'not_retryable');
      assert.equal(outcome.attempts.length, 1);
      assert.equal(decision, 'NEEDS_REVIEW');
    }
  });

  it('adds up usage over every attempt that returned an answer', async () => {
    const { outcome } = await run({ steps: [{ kind: 'raw', text: 'oops' }, { kind: 'ok' }] });
    assert.ok((outcome.usage.inputTokens ?? 0) > 2_000);
  });

  it('leaves no pending timers behind (the fake clock does not jump ahead)', async () => {
    const { outcome, clock } = await run({ steps: [{ kind: 'ok', latencyMs: 500 }] });
    await new Promise((r) => setImmediate(r));
    assert.equal(clock.now(), outcome.totalLatencyMs);
  });
});
