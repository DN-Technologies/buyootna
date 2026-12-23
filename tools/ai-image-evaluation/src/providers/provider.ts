/**
 * The one interface every provider adapter implements. Real adapters
 * (Gemini, Claude) come later and only with the owner's approval; this
 * harness ships with the mock only (progress.md §17, Phase 4 restrictions).
 */
import type { OBSERVATIONS_JSON_SCHEMA } from '../core/observations.ts'
import type { TechnicalFacts } from '../core/policy-engine.ts'

export interface PreparedImage {
  imageId: string
  /** sha256 of the exact bytes sent; the same for every provider */
  sha256: string
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp'
  bytes: Uint8Array
  /**
   * From our own decoding (real images). When present it replaces the
   * manifest's technical facts; synthetic fixtures leave it out
   */
  technical?: TechnicalFacts
}

export interface AnalyzeRequest {
  image: PreparedImage
  systemPrompt: string
  promptVersion: string
  schema: typeof OBSERVATIONS_JSON_SCHEMA
  /** 1-based attempt number within one run (retries increase it) */
  attempt: number
  /** 1-based repeated-run number (consistency runs) */
  run: number
  signal: AbortSignal
}

/** Token usage as the provider reports it; null when it doesn't */
export interface Usage {
  inputTokens: number | null
  outputTokens: number | null
  thinkingTokens: number | null
  imageTokens: number | null
}

export interface AnalyzeResponse {
  rawText: string
  usage: Usage
}

export type ProviderErrorKind =
  | 'rate_limited' // 429: retry after a delay, has its own cap
  | 'server_error' // 5xx: retryable
  | 'network' // connection reset etc.: retryable
  | 'timeout' // our own deadline: retryable
  | 'invalid_request' // 4xx other than 429: not retryable
  | 'content_blocked' // provider refused the image: not retryable, goes to review

export class ProviderError extends Error {
  readonly kind: ProviderErrorKind
  readonly retryAfterMs: number | null

  constructor(
    kind: ProviderErrorKind,
    message: string,
    retryAfterMs: number | null = null,
  ) {
    super(message)
    this.name = 'ProviderError'
    this.kind = kind
    this.retryAfterMs = retryAfterMs
  }
}

export interface VisionProvider {
  /** e.g. "mock"; later "gemini", "anthropic" */
  readonly providerId: string
  /** Exact model id, recorded on every result */
  readonly modelId: string
  /** Date the model id and prices were read from official docs */
  readonly docsDate: string
  analyze(request: AnalyzeRequest): Promise<AnalyzeResponse>
}
