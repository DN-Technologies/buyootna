/**
 * Image Acceptance Policy v1.0-draft as code (progress.md §4, §12).
 *
 * Pure function: observations (from a model) + technical facts (from our own
 * server-side checks) → decision. The model's opinion of the decision is
 * never an input. Same code for every provider, so the comparison is fair.
 */
import type { Observations } from './observations.ts'

export const POLICY_VERSION = '1.0.0-draft'

export const REASON_CODES = [
  'IMG_COLLAGE',
  'IMG_PROMOTIONAL',
  'IMG_SCREENSHOT',
  'IMG_LOGO_ONLY',
  'IMG_NOT_REAL_ESTATE',
  'IMG_UNREADABLE',
  'IMG_INAPPROPRIATE',
] as const
export type ReasonCode = (typeof REASON_CODES)[number]

/** Rules the owner hasn't decided yet (§4.3): never auto-accepted or rejected */
export const PENDING_RULES = [
  'NC-02', // large promotional text over a real photo
  'NC-03', // low resolution
  'NC-04', // blurry / dark
  'NC-06', // people dominant
  'NC-07', // map / satellite
  'NC-08', // official document
  'MOD-MILD', // mild moderation cases (alcohol, swimwear): not in the policy yet
] as const
export type PendingRule = (typeof PENDING_RULES)[number]

export type Decision = 'ACCEPT' | 'REJECT' | 'NEEDS_REVIEW'

/** From our own decoding of the file, never from the model */
export interface TechnicalFacts {
  decodable: boolean
  width: number
  height: number
  /** Set when a perceptual hash matched another image of the same listing */
  duplicateOf?: string
}

export type Flag =
  | 'DISCLOSURE_REQUIRED' // render: owner must label it (policy §7)
  | 'ASK_OWNER_AI_DISCLOSURE' // model hints AI/render: ask, never reject
  | 'POSSIBLE_DUPLICATE' // perceptual hash match: never rejects alone

export interface PolicyResult {
  decision: Decision
  reason: ReasonCode | null
  /** Which policy rules produced the decision (ALW-*, REJ-*, NC-*, …) */
  rules: string[]
  pendingRule: PendingRule | null
  flags: Flag[]
}

/**
 * Not decided by the owner (NC-03): a placeholder used only to route tiny
 * images to review in evaluation runs. Never a production threshold.
 */
export const PROVISIONAL_MIN_SHORT_SIDE = 400

function result(
  decision: Decision,
  rules: string[],
  extra: Partial<Pick<PolicyResult, 'reason' | 'pendingRule' | 'flags'>> = {},
): PolicyResult {
  return {
    decision,
    reason: extra.reason ?? null,
    rules,
    pendingRule: extra.pendingRule ?? null,
    flags: extra.flags ?? [],
  }
}

export function evaluatePolicy(
  technical: TechnicalFacts,
  obs: Observations | null,
): PolicyResult {
  const flags: Flag[] = technical.duplicateOf ? ['POSSIBLE_DUPLICATE'] : []

  // 1. Our own checks first: these never need a model
  if (!technical.decodable) {
    return result('REJECT', ['REJ-06'], { reason: 'IMG_UNREADABLE', flags })
  }
  // 2. No valid observations (provider failed, invalid output, retries
  //    exhausted): never an approval
  if (obs === null) return result('NEEDS_REVIEW', ['FAILURE'], { flags })

  // 3. Moderation is its own track and comes before relevance
  if (obs.moderation === 'unsafe') {
    return result('REJECT', ['REJ-07'], { reason: 'IMG_INAPPROPRIATE', flags })
  }
  if (obs.moderation === 'mild') {
    return result('NEEDS_REVIEW', ['MOD-MILD'], {
      pendingRule: 'MOD-MILD',
      flags,
    })
  }
  if (obs.uncertain) return result('NEEDS_REVIEW', ['UNCERTAIN'], { flags })

  // 4. Rejections by primary purpose (annotation guideline order, §17.5)
  if (obs.content_type === 'logo_only') {
    return result('REJECT', ['REJ-04'], { reason: 'IMG_LOGO_ONLY', flags })
  }
  if (
    obs.content_type === 'blank_or_solid' ||
    obs.content_type === 'unrelated' ||
    obs.property_relevance === 'none'
  ) {
    return result('REJECT', ['REJ-05'], {
      reason: 'IMG_NOT_REAL_ESTATE',
      flags,
    })
  }
  if (obs.is_digital_screenshot) {
    return result('REJECT', ['REJ-03'], { reason: 'IMG_SCREENSHOT', flags })
  }
  if (obs.is_collage) {
    return result('REJECT', ['REJ-01'], { reason: 'IMG_COLLAGE', flags })
  }
  if (obs.has_promotional_layout) {
    return result('REJECT', ['REJ-02'], { reason: 'IMG_PROMOTIONAL', flags })
  }

  // 5. Cases the owner hasn't ruled on yet: review, never a guess
  const pending: PendingRule | null =
    obs.content_type === 'map_or_satellite'
      ? 'NC-07'
      : obs.content_type === 'document'
        ? 'NC-08'
        : obs.people_dominant
          ? 'NC-06'
          : obs.text_overlay === 'dominant'
            ? 'NC-02'
            : obs.quality !== 'ok'
              ? 'NC-04'
              : Math.min(technical.width, technical.height) <
                  PROVISIONAL_MIN_SHORT_SIDE
                ? 'NC-03'
                : null
  if (pending)
    return result('NEEDS_REVIEW', [pending], { pendingRule: pending, flags })

  if (obs.property_relevance === 'partial') {
    return result('NEEDS_REVIEW', ['PARTIAL_RELEVANCE'], { flags })
  }

  // 6. Accepted. Text, logos, watermarks, contact info, a visible screen or
  //    an AI hint never reject on their own (§4 "never reject solely for")
  const rules = [acceptRule(obs)]
  if (obs.has_watermark_or_logo || obs.has_contact_info) rules.push('ALW-05')
  if (obs.content_type === 'architectural_render')
    flags.push('DISCLOSURE_REQUIRED')
  else if (obs.ai_generated_evidence === 'strong')
    flags.push('ASK_OWNER_AI_DISCLOSURE')
  return result('ACCEPT', rules, { flags })
}

function acceptRule(obs: Observations): string {
  if (obs.is_photo_of_screen) return 'ALW-07'
  switch (obs.content_type) {
    case 'property_exterior':
      return 'ALW-01'
    case 'property_interior':
      return 'ALW-02'
    case 'architectural_render':
      return 'ALW-03'
    case 'floor_plan':
      return 'ALW-04'
    case 'land_plot':
      return 'ALW-08'
    default:
      return 'ALW-01'
  }
}
