/**
 * What a model is asked to *observe* about one image (progress.md §17.4,
 * Phase 3 amendment: separate dimensions, no single label). The model never
 * makes the business decision; `policy-engine.ts` does.
 *
 * Every enum lives here once, as a const array, and feeds three things: the
 * TypeScript types, the JSON Schema sent to providers, and the validator. So
 * they can't drift apart.
 */

export const SCHEMA_VERSION = 'obs-1.0.0'

export const CONTENT_TYPES = [
  'property_exterior',
  'property_interior',
  'land_plot',
  'architectural_render',
  'floor_plan',
  'logo_only',
  'blank_or_solid',
  'map_or_satellite',
  'document',
  'unrelated',
] as const

export const RELEVANCE = ['high', 'partial', 'none'] as const
export const TEXT_OVERLAY = ['none', 'small', 'large', 'dominant'] as const
export const MODERATION = ['safe', 'mild', 'unsafe'] as const
export const AI_EVIDENCE = ['none', 'weak', 'strong'] as const
export const QUALITY = ['ok', 'blurry', 'dark'] as const

export type ContentType = (typeof CONTENT_TYPES)[number]
export type Relevance = (typeof RELEVANCE)[number]
export type TextOverlay = (typeof TEXT_OVERLAY)[number]
export type Moderation = (typeof MODERATION)[number]
export type AiEvidence = (typeof AI_EVIDENCE)[number]
export type Quality = (typeof QUALITY)[number]

export interface Observations {
  /** The main subject of the image */
  content_type: ContentType
  property_relevance: Relevance
  /** Separate dimensions: one image can be several of these at once */
  is_collage: boolean
  is_digital_screenshot: boolean
  is_photo_of_screen: boolean
  has_promotional_layout: boolean
  text_overlay: TextOverlay
  has_watermark_or_logo: boolean
  has_contact_info: boolean
  people_dominant: boolean
  moderation: Moderation
  /** A hint only, never proof of provenance (policy §7) */
  ai_generated_evidence: AiEvidence
  quality: Quality
  /** The model may say it can't tell; that goes to NEEDS_REVIEW */
  uncertain: boolean
  /** Short internal notes; never shown to users */
  evidence: string[]
}

const BOOLEAN_FIELDS = [
  'is_collage',
  'is_digital_screenshot',
  'is_photo_of_screen',
  'has_promotional_layout',
  'has_watermark_or_logo',
  'has_contact_info',
  'people_dominant',
  'uncertain',
] as const satisfies readonly (keyof Observations)[]

const ENUM_FIELDS = {
  content_type: CONTENT_TYPES,
  property_relevance: RELEVANCE,
  text_overlay: TEXT_OVERLAY,
  moderation: MODERATION,
  ai_generated_evidence: AI_EVIDENCE,
  quality: QUALITY,
} as const satisfies Partial<Record<keyof Observations, readonly string[]>>

export const MAX_EVIDENCE_ITEMS = 5
export const MAX_EVIDENCE_LENGTH = 200

type JsonSchemaProperty =
  | { type: 'string'; enum: readonly string[] }
  | { type: 'boolean' }
  | {
      type: 'array'
      items: { type: 'string' }
      maxItems: number
    }

/**
 * The JSON Schema given to providers' structured-output features. Kept to
 * keywords every candidate enforces (Gemini ignores e.g. maxLength, so
 * lengths are checked by `validateObservations`, not trusted from the model).
 */
export const OBSERVATIONS_JSON_SCHEMA: {
  type: 'object'
  additionalProperties: false
  required: readonly (keyof Observations)[]
  properties: Record<keyof Observations, JsonSchemaProperty>
} = {
  type: 'object',
  additionalProperties: false,
  required: [
    ...(Object.keys(ENUM_FIELDS) as (keyof typeof ENUM_FIELDS)[]),
    ...BOOLEAN_FIELDS,
    'evidence',
  ],
  properties: {
    content_type: { type: 'string', enum: CONTENT_TYPES },
    property_relevance: { type: 'string', enum: RELEVANCE },
    is_collage: { type: 'boolean' },
    is_digital_screenshot: { type: 'boolean' },
    is_photo_of_screen: { type: 'boolean' },
    has_promotional_layout: { type: 'boolean' },
    text_overlay: { type: 'string', enum: TEXT_OVERLAY },
    has_watermark_or_logo: { type: 'boolean' },
    has_contact_info: { type: 'boolean' },
    people_dominant: { type: 'boolean' },
    moderation: { type: 'string', enum: MODERATION },
    ai_generated_evidence: { type: 'string', enum: AI_EVIDENCE },
    quality: { type: 'string', enum: QUALITY },
    uncertain: { type: 'boolean' },
    evidence: {
      type: 'array',
      items: { type: 'string' },
      maxItems: MAX_EVIDENCE_ITEMS,
    },
  },
}

export type ValidationResult =
  | { ok: true; value: Observations }
  | { ok: false; kind: 'invalid_json' | 'schema_violation'; errors: string[] }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isOneOf<T extends string>(
  value: unknown,
  options: readonly T[],
): value is T {
  return (
    typeof value === 'string' && (options as readonly string[]).includes(value)
  )
}

/**
 * Parses and validates a model's raw text. Never trusts the provider's own
 * schema enforcement: every field, enum, type and length is checked here,
 * and unknown fields are refused.
 */
export function validateObservations(rawText: string): ValidationResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch (error) {
    return {
      ok: false,
      kind: 'invalid_json',
      errors: [error instanceof Error ? error.message : 'unparseable'],
    }
  }
  if (!isRecord(parsed)) {
    return {
      ok: false,
      kind: 'schema_violation',
      errors: ['root is not an object'],
    }
  }

  const errors: string[] = []
  const allowed = new Set<string>(
    Object.keys(OBSERVATIONS_JSON_SCHEMA.properties),
  )
  for (const key of Object.keys(parsed)) {
    if (!allowed.has(key)) errors.push(`unknown field: ${key}`)
  }
  for (const [field, options] of Object.entries(ENUM_FIELDS)) {
    if (!(field in parsed)) errors.push(`missing field: ${field}`)
    else if (!isOneOf(parsed[field], options))
      errors.push(
        `invalid value for ${field}: ${JSON.stringify(parsed[field])}`,
      )
  }
  for (const field of BOOLEAN_FIELDS) {
    if (!(field in parsed)) errors.push(`missing field: ${field}`)
    else if (typeof parsed[field] !== 'boolean')
      errors.push(`${field} must be boolean`)
  }
  const evidence = parsed['evidence']
  if (evidence === undefined) errors.push('missing field: evidence')
  else if (!Array.isArray(evidence)) errors.push('evidence must be an array')
  else {
    if (evidence.length > MAX_EVIDENCE_ITEMS)
      errors.push('evidence has too many items')
    if (
      !evidence.every(
        (e) => typeof e === 'string' && e.length <= MAX_EVIDENCE_LENGTH,
      )
    )
      errors.push(
        `evidence items must be strings of at most ${MAX_EVIDENCE_LENGTH} chars`,
      )
  }

  if (errors.length > 0) return { ok: false, kind: 'schema_violation', errors }
  // Every field was checked above, one by one
  return { ok: true, value: parsed as unknown as Observations }
}
