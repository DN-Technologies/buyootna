/**
 * Turns run records into the numbers the owner asked for (progress.md §17.7
 * and the Phase 3 amendments): per category FAR / FRR / NEEDS_REVIEW with n
 * and 95% intervals, consistency across repeated runs, and operational
 * figures from reported usage. Repeated runs are collapsed to one decision
 * per image first, so n is always the number of images, never images × runs.
 */
import type { Decision, ReasonCode } from '../core/policy-engine.ts';
import { costUsd, type PriceEntry } from '../core/pricing.ts';
import type { ManifestEntry } from '../dataset/manifest.ts';
import type { AttemptOutcome } from '../runner/analyze-with-retry.ts';
import type { RunRecord } from '../runner/run-evaluation.ts';
import { mean, percentile, wilson, type Rate } from './stats.ts';

export interface ImageVerdict {
  imageId: string;
  category: string;
  expected: ManifestEntry['expected'];
  /** Majority over runs; a tie goes to NEEDS_REVIEW (never to ACCEPT) */
  decision: Decision;
  reason: ReasonCode | null;
  runDecisions: Decision[];
  consistent: boolean;
}

export function collapseRuns(entries: readonly ManifestEntry[], records: readonly RunRecord[]): ImageVerdict[] {
  const byImage = new Map<string, RunRecord[]>();
  for (const r of records) {
    const list = byImage.get(r.imageId) ?? [];
    list.push(r);
    byImage.set(r.imageId, list);
  }
  return entries
    .filter((e) => byImage.has(e.id))
    .map((e) => {
      const runs = (byImage.get(e.id) ?? []).sort((a, b) => a.run - b.run);
      const counts = new Map<Decision, number>();
      for (const r of runs) counts.set(r.policy.decision, (counts.get(r.policy.decision) ?? 0) + 1);
      const top = Math.max(...counts.values());
      const leaders = [...counts.entries()].filter(([, c]) => c === top).map(([d]) => d);
      const decision: Decision = leaders.length === 1 && leaders[0] ? leaders[0] : 'NEEDS_REVIEW';
      // The most frequent reason among runs that reached that decision
      const reasons = new Map<ReasonCode, number>();
      for (const r of runs) {
        if (r.policy.decision === decision && r.policy.reason) reasons.set(r.policy.reason, (reasons.get(r.policy.reason) ?? 0) + 1);
      }
      const reason = [...reasons.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null;
      const runDecisions = runs.map((r) => r.policy.decision);
      return {
        imageId: e.id,
        category: e.category,
        expected: e.expected,
        decision,
        reason,
        runDecisions,
        consistent: runDecisions.every((d) => d === runDecisions[0]),
      };
    });
}

export interface CategoryMetrics {
  category: string;
  expectedDecision: ManifestEntry['expected']['decision'];
  n: number;
  accepted: number;
  rejected: number;
  needsReview: number;
  /** Should-REJECT images that were ACCEPTED (reject categories only) */
  far: Rate | null;
  /** Should-ACCEPT images that were REJECTED (accept categories only) */
  frr: Rate | null;
  needsReviewRate: Rate;
  /** Rejected, but with another reason code than expected */
  wrongReason: Rate | null;
  consistency: Rate;
  latencyP50Ms: number | null;
  latencyP95Ms: number | null;
  meanCostPerCallUsd: number | null;
}

export interface ReasonMetrics {
  reason: ReasonCode;
  precision: Rate;
  recall: Rate;
}

export interface OperationalMetrics {
  calls: number;
  firstAttemptValid: Rate;
  finalSuccess: Rate;
  outcomes: Partial<Record<AttemptOutcome, number>>;
  finalStatuses: Record<string, number>;
  retries: number;
  latencyP50Ms: number | null;
  latencyP95Ms: number | null;
  totalLatencyP95Ms: number | null;
  meanInputTokens: number | null;
  meanOutputTokens: number | null;
  meanImageTokens: number | null;
  /** null when no price is known for the model */
  meanCostPerCallUsd: number | null;
  meanCostPerImageUsd: number | null;
  pricedAs: string | null;
}

export interface Report {
  images: number;
  scoredImages: number;
  confusion: Record<'ACCEPT' | 'REJECT', Record<Decision, number>>;
  categories: CategoryMetrics[];
  reasons: ReasonMetrics[];
  ownerPending: { category: string; pendingRule: string; decisions: Record<Decision, number> }[];
  consistency: Rate;
  decisionChanges: { imageId: string; runDecisions: Decision[] }[];
  moderation: { expected: string; got: Record<string, number> }[];
  aiHint: { provenance: string; evidence: Record<string, number> }[];
  duplicatesFlagged: number;
  operational: OperationalMetrics;
}

const emptyDecisions = (): Record<Decision, number> => ({ ACCEPT: 0, REJECT: 0, NEEDS_REVIEW: 0 });

export function buildReport(
  entries: readonly ManifestEntry[],
  records: readonly RunRecord[],
  price: PriceEntry | null,
): Report {
  const verdicts = collapseRuns(entries, records);
  const scored = verdicts.filter((v) => v.expected.decision !== 'OWNER_PENDING');
  const recordsByImage = new Map<string, RunRecord[]>();
  for (const r of records) recordsByImage.set(r.imageId, [...(recordsByImage.get(r.imageId) ?? []), r]);
  const callCost = (r: RunRecord) => (price ? costUsd(price, r.analysis.usage) : null);
  const definedNumbers = (xs: (number | null)[]) => xs.filter((x): x is number => x !== null);

  const confusion: Report['confusion'] = { ACCEPT: emptyDecisions(), REJECT: emptyDecisions() };
  for (const v of scored) {
    if (v.expected.decision === 'ACCEPT' || v.expected.decision === 'REJECT') confusion[v.expected.decision][v.decision] += 1;
  }

  const categoryNames = [...new Set(scored.map((v) => v.category))].sort();
  const categories: CategoryMetrics[] = categoryNames.map((category) => {
    const vs = scored.filter((v) => v.category === category);
    const n = vs.length;
    const count = (d: Decision) => vs.filter((v) => v.decision === d).length;
    const expectedDecision = vs[0]?.expected.decision ?? 'ACCEPT';
    const isReject = expectedDecision === 'REJECT';
    const rejectedOnes = vs.filter((v) => v.decision === 'REJECT');
    const catRecords = vs.flatMap((v) => recordsByImage.get(v.imageId) ?? []);
    const lat = definedNumbers(catRecords.map((r) => r.analysis.successLatencyMs));
    const costs = definedNumbers(catRecords.map(callCost));
    return {
      category,
      expectedDecision,
      n,
      accepted: count('ACCEPT'),
      rejected: count('REJECT'),
      needsReview: count('NEEDS_REVIEW'),
      far: isReject ? wilson(count('ACCEPT'), n) : null,
      frr: isReject ? null : wilson(count('REJECT'), n),
      needsReviewRate: wilson(count('NEEDS_REVIEW'), n),
      wrongReason: isReject
        ? wilson(rejectedOnes.filter((v) => v.reason !== v.expected.reason).length, rejectedOnes.length)
        : null,
      consistency: wilson(vs.filter((v) => v.consistent).length, n),
      latencyP50Ms: percentile(lat, 50),
      latencyP95Ms: percentile(lat, 95),
      meanCostPerCallUsd: price ? mean(costs) : null,
    };
  });

  const reasonCodes = [...new Set(scored.flatMap((v) => [v.reason, v.expected.reason]).filter((r): r is ReasonCode => r !== null))].sort();
  const reasons: ReasonMetrics[] = reasonCodes.map((reason) => {
    const predicted = scored.filter((v) => v.decision === 'REJECT' && v.reason === reason);
    const actual = scored.filter((v) => v.expected.reason === reason);
    return {
      reason,
      precision: wilson(predicted.filter((v) => v.expected.reason === reason).length, predicted.length),
      recall: wilson(actual.filter((v) => v.decision === 'REJECT' && v.reason === reason).length, actual.length),
    };
  });

  const pendingKey = (v: ImageVerdict) => `${v.category}|${v.expected.pendingRule ?? ''}`;
  const pendingMap = new Map<string, Record<Decision, number>>();
  for (const v of verdicts.filter((x) => x.expected.decision === 'OWNER_PENDING')) {
    const d = pendingMap.get(pendingKey(v)) ?? emptyDecisions();
    d[v.decision] += 1;
    pendingMap.set(pendingKey(v), d);
  }
  const ownerPending = [...pendingMap.entries()].map(([key, decisions]) => {
    const [category = '', pendingRule = ''] = key.split('|');
    return { category, pendingRule, decisions };
  });

  // Moderation and AI hint: separate tracks, from the first valid run of each image
  const firstObs = new Map(
    verdicts.map((v) => [v.imageId, (recordsByImage.get(v.imageId) ?? []).find((r) => r.analysis.observations)?.analysis.observations ?? null]),
  );
  const tally = (pairs: [string, string][]) => {
    const out = new Map<string, Record<string, number>>();
    for (const [k, v] of pairs) {
      const row = out.get(k) ?? {};
      row[v] = (row[v] ?? 0) + 1;
      out.set(k, row);
    }
    return [...out.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  };
  const moderation = tally(
    entries.filter((e) => firstObs.has(e.id)).map((e) => [e.observations.moderation, firstObs.get(e.id)?.moderation ?? 'no_answer']),
  ).map(([expected, got]) => ({ expected, got }));
  const aiHint = tally(
    entries.filter((e) => firstObs.has(e.id)).map((e) => [e.aiProvenance, firstObs.get(e.id)?.ai_generated_evidence ?? 'no_answer']),
  ).map(([provenance, evidence]) => ({ provenance, evidence }));

  const outcomes: Partial<Record<AttemptOutcome, number>> = {};
  const finalStatuses: Record<string, number> = {};
  for (const r of records) {
    for (const a of r.analysis.attempts) outcomes[a.outcome] = (outcomes[a.outcome] ?? 0) + 1;
    finalStatuses[r.analysis.status] = (finalStatuses[r.analysis.status] ?? 0) + 1;
  }
  const costs = definedNumbers(records.map(callCost));
  const runsPerImage = records.length / Math.max(1, verdicts.length);
  const meanCall = price ? mean(costs) : null;

  return {
    images: verdicts.length,
    scoredImages: scored.length,
    confusion,
    categories,
    reasons,
    ownerPending,
    consistency: wilson(verdicts.filter((v) => v.consistent).length, verdicts.length),
    decisionChanges: verdicts.filter((v) => !v.consistent).map((v) => ({ imageId: v.imageId, runDecisions: v.runDecisions })),
    moderation,
    aiHint,
    duplicatesFlagged: verdicts.filter((v) => (recordsByImage.get(v.imageId) ?? []).some((r) => r.policy.flags.includes('POSSIBLE_DUPLICATE'))).length,
    operational: {
      calls: records.length,
      firstAttemptValid: wilson(records.filter((r) => r.analysis.attempts[0]?.outcome === 'ok').length, records.length),
      finalSuccess: wilson(records.filter((r) => r.analysis.status === 'ok').length, records.length),
      outcomes,
      finalStatuses,
      retries: records.reduce((s, r) => s + Math.max(0, r.analysis.attempts.length - 1), 0),
      latencyP50Ms: percentile(definedNumbers(records.map((r) => r.analysis.successLatencyMs)), 50),
      latencyP95Ms: percentile(definedNumbers(records.map((r) => r.analysis.successLatencyMs)), 95),
      totalLatencyP95Ms: percentile(records.map((r) => r.analysis.totalLatencyMs), 95),
      meanInputTokens: mean(definedNumbers(records.map((r) => r.analysis.usage.inputTokens))),
      meanOutputTokens: mean(definedNumbers(records.map((r) => r.analysis.usage.outputTokens))),
      meanImageTokens: mean(definedNumbers(records.map((r) => r.analysis.usage.imageTokens))),
      meanCostPerCallUsd: meanCall,
      meanCostPerImageUsd: meanCall === null ? null : meanCall * runsPerImage,
      pricedAs: price ? `${price.modelId} (${price.inputPerMTok}/${price.outputPerMTok} USD per MTok, docs ${price.docsDate})` : null,
    },
  };
}
