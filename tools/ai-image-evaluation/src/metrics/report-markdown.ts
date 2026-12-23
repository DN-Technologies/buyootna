/**
 * The sanitized report: numbers, image ids and categories only. No raw model
 * text, no `evidence` notes, no image bytes or paths (those stay in the
 * private results.jsonl, never committed).
 */
import type { Rate } from './stats.ts';
import type { Report } from './metrics.ts';
import type { RunMeta } from '../runner/run-evaluation.ts';
import type { SplitSummaryRow } from '../dataset/split.ts';

const pct = (x: number | null) => (x === null ? '–' : `${(x * 100).toFixed(1)}%`);
const rate = (r: Rate | null) =>
  r === null ? '–' : r.n === 0 ? 'n=0' : `${pct(r.value)} (${r.k}/${r.n}, CI ${pct(r.low)}–${pct(r.high)})`;
const num = (x: number | null, digits = 0) => (x === null ? '–' : x.toFixed(digits));
const usd = (x: number | null) => (x === null ? '–' : `$${x.toFixed(6)}`);

export function renderReport(meta: RunMeta, report: Report, splits: SplitSummaryRow[], splitLabel: string): string {
  const out: string[] = [];
  out.push(`# Evaluation report: ${meta.modelId}`, '');
  out.push('| Field | Value |', '|---|---|');
  out.push(`| Run id | \`${meta.runId}\` |`);
  out.push(`| Provider / model | ${meta.providerId} / \`${meta.modelId}\` (docs ${meta.docsDate}) |`);
  out.push(`| Policy / prompt / schema | ${meta.policyVersion} / ${meta.promptVersion} / ${meta.schemaVersion} |`);
  out.push(`| Dataset fingerprint | \`${meta.datasetFingerprint}\` (split: ${splitLabel}) |`);
  out.push(`| Images × runs | ${meta.images} × ${meta.runs} = ${report.operational.calls} calls |`);
  out.push('');
  out.push('> Rates are per **image** (repeated runs collapsed by majority; ties → NEEDS_REVIEW).');
  out.push('> CI = 95% Wilson interval. Small n gives wide intervals: read them before the point value.');
  out.push('');

  out.push('## Split', '', '| Category | dev | test |', '|---|---|---|');
  for (const s of splits) out.push(`| ${s.category} | ${s.dev} | ${s.test} |`);
  out.push('');

  out.push('## Confusion matrix (scored images)', '', '| Expected \\ Got | ACCEPT | REJECT | NEEDS_REVIEW |', '|---|---|---|---|');
  for (const exp of ['ACCEPT', 'REJECT'] as const) {
    const row = report.confusion[exp];
    out.push(`| ${exp} | ${row.ACCEPT} | ${row.REJECT} | ${row.NEEDS_REVIEW} |`);
  }
  out.push('');

  out.push('## Per category', '');
  out.push('| Category | Expected | n | FAR | FRR | NEEDS_REVIEW | Wrong reason | Consistent | p50 / p95 ms | Cost / call |');
  out.push('|---|---|---|---|---|---|---|---|---|---|');
  for (const c of report.categories) {
    out.push(
      `| ${c.category} | ${c.expectedDecision} | ${c.n} | ${rate(c.far)} | ${rate(c.frr)} | ${rate(c.needsReviewRate)} | ${rate(c.wrongReason)} | ${rate(c.consistency)} | ${num(c.latencyP50Ms)} / ${num(c.latencyP95Ms)} | ${usd(c.meanCostPerCallUsd)} |`,
    );
  }
  out.push('');

  out.push('## Reason codes', '', '| Code | Precision | Recall |', '|---|---|---|');
  for (const r of report.reasons) out.push(`| ${r.reason} | ${rate(r.precision)} | ${rate(r.recall)} |`);
  out.push('');

  out.push('## Owner-pending cases (not scored: what the pipeline would do)', '', '| Category | Rule | ACCEPT | REJECT | NEEDS_REVIEW |', '|---|---|---|---|---|');
  for (const p of report.ownerPending) out.push(`| ${p.category} | ${p.pendingRule} | ${p.decisions.ACCEPT} | ${p.decisions.REJECT} | ${p.decisions.NEEDS_REVIEW} |`);
  out.push('');

  out.push('## Consistency across runs', '', `Images with the same decision on every run: ${rate(report.consistency)}`, '');
  if (report.decisionChanges.length > 0) {
    out.push('| Image | Decisions by run |', '|---|---|');
    for (const d of report.decisionChanges) out.push(`| ${d.imageId} | ${d.runDecisions.join(' → ')} |`);
    out.push('');
  }

  out.push('## Separate tracks', '');
  out.push('**Moderation** (expected → model, first valid run):', '');
  for (const m of report.moderation) out.push(`- ${m.expected}: ${JSON.stringify(m.got)}`);
  out.push('', '**AI-generation hint vs known provenance** (a signal, not a detector; never decides):', '');
  for (const a of report.aiHint) out.push(`- provenance ${a.provenance}: ${JSON.stringify(a.evidence)}`);
  out.push('', `**Perceptual-hash duplicates flagged:** ${report.duplicatesFlagged} (flag only, never a rejection)`, '');

  const o = report.operational;
  out.push('## Operational', '', '| Metric | Value |', '|---|---|');
  out.push(`| Valid on first attempt | ${rate(o.firstAttemptValid)} |`);
  out.push(`| Final success | ${rate(o.finalSuccess)} |`);
  out.push(`| Attempt outcomes | ${JSON.stringify(o.outcomes)} |`);
  out.push(`| Final statuses | ${JSON.stringify(o.finalStatuses)} |`);
  out.push(`| Retries | ${o.retries} |`);
  out.push(`| Latency p50 / p95 (successful call) | ${num(o.latencyP50Ms)} / ${num(o.latencyP95Ms)} ms |`);
  out.push(`| Total p95 incl. retries and backoff | ${num(o.totalLatencyP95Ms)} ms |`);
  out.push(`| Mean tokens in / out / image | ${num(o.meanInputTokens)} / ${num(o.meanOutputTokens)} / ${num(o.meanImageTokens)} |`);
  out.push(`| Cost per call / per image | ${usd(o.meanCostPerCallUsd)} / ${usd(o.meanCostPerImageUsd)} |`);
  out.push(`| Priced as | ${o.pricedAs ?? 'no price (mock)'} |`);
  out.push('');
  return out.join('\n');
}
