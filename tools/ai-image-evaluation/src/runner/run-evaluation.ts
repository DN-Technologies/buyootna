/**
 * Runs one provider over a manifest: every image, N repeated runs, the same
 * prepared bytes, prompt and policy for all. Produces one record per
 * (image, run). Images run one after another for reproducibility.
 */
import { createHash } from 'node:crypto'
import type { Clock } from '../core/clock.ts'
import { SCHEMA_VERSION } from '../core/observations.ts'
import {
  evaluatePolicy,
  POLICY_VERSION,
  type PolicyResult,
} from '../core/policy-engine.ts'
import type { ManifestEntry } from '../dataset/manifest.ts'
import type { PreparedImage, VisionProvider } from '../providers/provider.ts'
import {
  analyzeWithRetry,
  type AnalysisOutcome,
  type RetryPolicy,
} from './analyze-with-retry.ts'

export interface RunConfig {
  provider: VisionProvider
  entries: readonly ManifestEntry[]
  runs: number
  systemPrompt: string
  promptVersion: string
  clock: Clock
  retryPolicy?: RetryPolicy
  /** Turns a manifest entry into the exact bytes sent (same for every provider) */
  prepare: (entry: ManifestEntry) => Promise<PreparedImage>
  /** Refuse to start above this many images (cost guard for real providers) */
  maxImages: number
}

export interface RunRecord {
  imageId: string
  category: string
  split: string
  run: number
  providerId: string
  modelId: string
  docsDate: string
  policyVersion: string
  promptVersion: string
  schemaVersion: string
  imageSha256: string
  analysis: Omit<AnalysisOutcome, 'rawText'>
  /** Private output only (results.jsonl), never in the report */
  rawText: string | null
  policy: PolicyResult
}

export interface RunMeta {
  runId: string
  providerId: string
  modelId: string
  docsDate: string
  policyVersion: string
  promptVersion: string
  schemaVersion: string
  /** sha256 of the sorted image ids + hashes: proves which set was run */
  datasetFingerprint: string
  images: number
  runs: number
}

export function datasetFingerprint(entries: readonly ManifestEntry[]): string {
  const lines = entries.map((e) => `${e.id}:${e.sha256}`).sort()
  return createHash('sha256')
    .update(lines.join('\n'))
    .digest('hex')
    .slice(0, 16)
}

export async function runEvaluation(
  config: RunConfig,
): Promise<{ meta: RunMeta; records: RunRecord[] }> {
  if (config.entries.length > config.maxImages) {
    throw new Error(
      `Refusing to run ${config.entries.length} images: above --max-images ${config.maxImages}`,
    )
  }
  if (!Number.isInteger(config.runs) || config.runs < 1 || config.runs > 5) {
    throw new Error('runs must be an integer from 1 to 5')
  }
  const { provider } = config
  const fingerprint = datasetFingerprint(config.entries)
  const meta: RunMeta = {
    runId: `${provider.modelId}-${config.promptVersion}-${fingerprint}`,
    providerId: provider.providerId,
    modelId: provider.modelId,
    docsDate: provider.docsDate,
    policyVersion: POLICY_VERSION,
    promptVersion: config.promptVersion,
    schemaVersion: SCHEMA_VERSION,
    datasetFingerprint: fingerprint,
    images: config.entries.length,
    runs: config.runs,
  }

  const records: RunRecord[] = []
  for (const entry of config.entries) {
    const image = await config.prepare(entry)
    for (let run = 1; run <= config.runs; run += 1) {
      const technical = image.technical ?? entry.technical
      // An image we can't decode never reaches a provider (REJ-06)
      const outcome: AnalysisOutcome = technical.decodable
        ? await analyzeWithRetry({
            provider,
            image,
            systemPrompt: config.systemPrompt,
            promptVersion: config.promptVersion,
            run,
            clock: config.clock,
            ...(config.retryPolicy ? { policy: config.retryPolicy } : {}),
          })
        : {
            status: 'skipped_undecodable',
            observations: null,
            rawText: null,
            attempts: [],
            usage: { inputTokens: null, outputTokens: null, thinkingTokens: null, imageTokens: null },
            totalLatencyMs: 0,
            successLatencyMs: null,
          }
      const { rawText, ...analysis } = outcome
      records.push({
        imageId: entry.id,
        category: entry.category,
        split: entry.split ?? 'unassigned',
        run,
        providerId: provider.providerId,
        modelId: provider.modelId,
        docsDate: provider.docsDate,
        policyVersion: POLICY_VERSION,
        promptVersion: config.promptVersion,
        schemaVersion: SCHEMA_VERSION,
        imageSha256: image.sha256,
        analysis,
        rawText,
        // Our engine decides, from our own technical facts + the model's
        // observations (or null after a failure → never ACCEPT)
        policy: evaluatePolicy(technical, outcome.observations),
      })
    }
  }
  return { meta, records }
}
