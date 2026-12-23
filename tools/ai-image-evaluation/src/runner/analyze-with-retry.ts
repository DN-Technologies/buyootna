/**
 * One image, one run: call the provider with a deadline, retry what is
 * retryable, validate the answer, and always end with either valid
 * observations or a recorded failure. A failure is never an approval
 * (the policy engine turns `observations: null` into NEEDS_REVIEW).
 */
import type { Clock } from '../core/clock.ts'
import {
  OBSERVATIONS_JSON_SCHEMA,
  validateObservations,
  type Observations,
} from '../core/observations.ts'
import {
  ProviderError,
  type PreparedImage,
  type ProviderErrorKind,
  type Usage,
  type VisionProvider,
} from '../providers/provider.ts'

export interface RetryPolicy {
  /** Attempts for errors that consume one (5xx, network, timeout, bad output) */
  maxAttempts: number
  /** Separate cap for 429s, which don't consume an attempt */
  maxRateLimitWaits: number
  /** Backoff before attempt n+1 (index 0 = before attempt 2) */
  backoffMs: number[]
  /** Deadline per attempt */
  timeoutMs: number
  /** Re-asks after invalid JSON / schema violations (within maxAttempts) */
  maxInvalidOutputRetries: number
}

export const DEFAULT_RETRY_POLICY: RetryPolicy = {
  maxAttempts: 3,
  maxRateLimitWaits: 5,
  backoffMs: [60_000, 300_000],
  timeoutMs: 60_000,
  maxInvalidOutputRetries: 1,
}

export type AttemptOutcome =
  'ok' | 'invalid_json' | 'schema_violation' | ProviderErrorKind

export interface AttemptRecord {
  attempt: number
  outcome: AttemptOutcome
  latencyMs: number
  detail: string | null
}

export type FinalStatus =
  | 'ok'
  | 'retries_exhausted'
  | 'invalid_output'
  | 'not_retryable'
  | 'rate_limit_exhausted'
  /** Not sent to any provider: our own decoding failed (REJ-06) */
  | 'skipped_undecodable'

export interface AnalysisOutcome {
  status: FinalStatus
  observations: Observations | null
  /** Kept only in private run output, never in reports */
  rawText: string | null
  attempts: AttemptRecord[]
  /** Summed over every attempt that returned usage */
  usage: Usage
  /** Wall time including backoff and waits */
  totalLatencyMs: number
  /** Time of the successful call only */
  successLatencyMs: number | null
}

const RETRYABLE: ReadonlySet<ProviderErrorKind> = new Set([
  'server_error',
  'network',
  'timeout',
])

function addUsage(total: Usage, add: Usage): Usage {
  const sum = (a: number | null, b: number | null) =>
    a === null && b === null ? null : (a ?? 0) + (b ?? 0)
  return {
    inputTokens: sum(total.inputTokens, add.inputTokens),
    outputTokens: sum(total.outputTokens, add.outputTokens),
    thinkingTokens: sum(total.thinkingTokens, add.thinkingTokens),
    imageTokens: sum(total.imageTokens, add.imageTokens),
  }
}

const NO_USAGE: Usage = {
  inputTokens: null,
  outputTokens: null,
  thinkingTokens: null,
  imageTokens: null,
}

export interface AnalyzeParams {
  provider: VisionProvider
  image: PreparedImage
  systemPrompt: string
  promptVersion: string
  run: number
  clock: Clock
  policy?: RetryPolicy
}

export async function analyzeWithRetry(
  params: AnalyzeParams,
): Promise<AnalysisOutcome> {
  const { provider, image, clock } = params
  const policy = params.policy ?? DEFAULT_RETRY_POLICY
  const started = clock.now()
  const attempts: AttemptRecord[] = []
  let usage = NO_USAGE
  let attempt = 0
  let rateLimitWaits = 0
  let invalidOutputs = 0
  let lastRaw: string | null = null

  const finish = (
    status: FinalStatus,
    observations: Observations | null,
    successLatencyMs: number | null,
  ): AnalysisOutcome => ({
    status,
    observations,
    rawText: lastRaw,
    attempts,
    usage,
    totalLatencyMs: clock.now() - started,
    successLatencyMs,
  })

  while (attempt < policy.maxAttempts) {
    attempt += 1
    const callStart = clock.now()
    const controller = new AbortController()
    const timer = new AbortController()
    const deadline = clock.sleep(policy.timeoutMs, timer.signal).then(
      () => {
        controller.abort(
          new ProviderError(
            'timeout',
            `no answer within ${policy.timeoutMs} ms`,
          ),
        )
        throw new ProviderError(
          'timeout',
          `no answer within ${policy.timeoutMs} ms`,
        )
      },
      () => new Promise<never>(() => {}), // timer cancelled: never settles
    )

    let outcome: AttemptOutcome
    let detail: string | null = null
    let retryAfterMs: number | null = null
    try {
      const response = await Promise.race([
        provider.analyze({
          image,
          systemPrompt: params.systemPrompt,
          promptVersion: params.promptVersion,
          schema: OBSERVATIONS_JSON_SCHEMA,
          attempt,
          run: params.run,
          signal: controller.signal,
        }),
        deadline,
      ])
      usage = addUsage(usage, response.usage)
      lastRaw = response.rawText
      const validated = validateObservations(response.rawText)
      const latencyMs = clock.now() - callStart
      if (validated.ok) {
        attempts.push({ attempt, outcome: 'ok', latencyMs, detail: null })
        return finish('ok', validated.value, latencyMs)
      }
      outcome = validated.kind
      detail = validated.errors.slice(0, 3).join('; ')
    } catch (error) {
      if (error instanceof ProviderError) {
        outcome = error.kind
        detail = error.message
        retryAfterMs = error.retryAfterMs
      } else {
        // Anything unexpected is treated like a network failure: retryable,
        // recorded, never an approval
        outcome = 'network'
        detail = error instanceof Error ? error.message : 'unknown error'
      }
    } finally {
      timer.abort()
    }
    attempts.push({
      attempt,
      outcome,
      latencyMs: clock.now() - callStart,
      detail,
    })

    if (outcome === 'rate_limited') {
      rateLimitWaits += 1
      if (rateLimitWaits > policy.maxRateLimitWaits)
        return finish('rate_limit_exhausted', null, null)
      attempt -= 1 // a 429 doesn't consume an attempt
      await clock.sleep(retryAfterMs ?? policy.backoffMs[0] ?? 1_000)
      continue
    }
    if (outcome === 'invalid_json' || outcome === 'schema_violation') {
      invalidOutputs += 1
      if (invalidOutputs > policy.maxInvalidOutputRetries)
        return finish('invalid_output', null, null)
    } else if (!RETRYABLE.has(outcome)) {
      return finish('not_retryable', null, null)
    }
    if (attempt < policy.maxAttempts) {
      await clock.sleep(
        policy.backoffMs[attempt - 1] ?? policy.backoffMs.at(-1) ?? 1_000,
      )
    }
  }
  return finish('retries_exhausted', null, null)
}
