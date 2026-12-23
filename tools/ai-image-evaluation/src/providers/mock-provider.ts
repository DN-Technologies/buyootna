/**
 * A scripted, deterministic stand-in for a real vision model. It never reads
 * pixels and never touches the network: for each image it replays a script
 * (what to answer on each run and attempt), so every failure the runner must
 * handle can be produced on demand.
 */
import type { Clock } from '../core/clock.ts'
import type { Observations } from '../core/observations.ts'
import {
  ProviderError,
  type AnalyzeRequest,
  type AnalyzeResponse,
  type ProviderErrorKind,
  type VisionProvider,
} from './provider.ts'

export type MockStep =
  /** A valid answer; `observations` replaces the default (simulates a mistake) */
  | { kind: 'ok'; observations?: Partial<Observations>; latencyMs?: number }
  /** Raw text as returned: invalid JSON, a missing field, an extra field… */
  | { kind: 'raw'; text: string; latencyMs?: number }
  | {
      kind: 'error'
      error: ProviderErrorKind
      retryAfterMs?: number
      latencyMs?: number
    }
  /** Never answers: only the runner's timeout ends it */
  | { kind: 'hang' }

export interface MockScript {
  /** Steps by call for every run (the last step repeats) */
  steps?: MockStep[]
  /** Overrides `steps` for a given run number (consistency testing) */
  byRun?: Record<number, MockStep[]>
}

export interface MockProviderOptions {
  clock: Clock
  /** The "true" observations for each image: the mock's default answer */
  truth: ReadonlyMap<string, Observations>
  scripts?: ReadonlyMap<string, MockScript>
  defaultLatencyMs?: number
}

export class MockProvider implements VisionProvider {
  readonly providerId = 'mock'
  readonly modelId = 'mock-oracle-1'
  readonly docsDate = 'n/a'
  private readonly options: MockProviderOptions
  /** Calls so far per image and run: steps advance per call, so 429s (which
   * don't use an attempt) still move the script forward */
  private readonly calls = new Map<string, number>()

  constructor(options: MockProviderOptions) {
    this.options = options
  }

  async analyze(request: AnalyzeRequest): Promise<AnalyzeResponse> {
    const { imageId } = request.image
    const script = this.options.scripts?.get(imageId)
    const steps = script?.byRun?.[request.run] ??
      script?.steps ?? [{ kind: 'ok' }]
    const key = `${imageId}#${request.run}`
    const call = (this.calls.get(key) ?? 0) + 1
    this.calls.set(key, call)
    const step = steps[Math.min(call, steps.length) - 1] ?? {
      kind: 'ok',
    }

    if (step.kind === 'hang') {
      // Waits "forever"; the runner's AbortSignal ends it
      await this.options.clock.sleep(Number.MAX_SAFE_INTEGER, request.signal)
      throw new ProviderError('network', 'unreachable')
    }

    await this.options.clock.sleep(
      step.latencyMs ?? this.options.defaultLatencyMs ?? 800,
      request.signal,
    )

    if (step.kind === 'error') {
      throw new ProviderError(
        step.error,
        `mock ${step.error}`,
        step.retryAfterMs ?? null,
      )
    }

    const rawText =
      step.kind === 'raw'
        ? step.text
        : JSON.stringify(this.answer(imageId, step.observations))

    // Deterministic, plausible usage figures so cost and token reports work
    const imageTokens = 1032
    return {
      rawText,
      usage: {
        inputTokens: imageTokens + Math.ceil(request.systemPrompt.length / 4),
        outputTokens: Math.ceil(rawText.length / 4),
        thinkingTokens: 0,
        imageTokens,
      },
    }
  }

  private answer(
    imageId: string,
    override?: Partial<Observations>,
  ): Observations {
    const truth = this.options.truth.get(imageId)
    if (!truth)
      throw new ProviderError('invalid_request', `unknown image ${imageId}`)
    return { ...truth, ...override }
  }
}
