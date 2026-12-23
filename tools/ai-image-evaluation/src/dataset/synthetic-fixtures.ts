/**
 * Synthetic fixtures: label-only "images" (no pixels) that cover every
 * policy category, derived-variant groups, owner-pending cases and the
 * technical tracks. Paired with mock scripts that inject the mistakes and
 * failures a real model and API would produce. Nothing here is a real image.
 */
import type { Observations } from '../core/observations.ts'
import type {
  PendingRule,
  ReasonCode,
  TechnicalFacts,
} from '../core/policy-engine.ts'
import type { MockScript } from '../providers/mock-provider.ts'
import type {
  AiProvenance,
  ExpectedDecision,
  ManifestEntry,
  Source,
} from './manifest.ts'
import { sha256Hex, syntheticBytes } from './prepare.ts'

const BASE: Observations = {
  content_type: 'property_exterior',
  property_relevance: 'high',
  is_collage: false,
  is_digital_screenshot: false,
  is_photo_of_screen: false,
  has_promotional_layout: false,
  text_overlay: 'none',
  has_watermark_or_logo: false,
  has_contact_info: false,
  people_dominant: false,
  moderation: 'safe',
  ai_generated_evidence: 'none',
  quality: 'ok',
  uncertain: false,
  evidence: [],
}

interface Spec {
  id: string
  group: string
  category: string
  expect: ExpectedDecision
  reason?: ReasonCode
  pending?: PendingRule
  obs?: Partial<Observations>
  source?: Source
  ai?: AiProvenance
  technical?: Partial<TechnicalFacts>
  difficulty?: 'clear' | 'borderline'
}

const SPECS: Spec[] = [
  // Group g01: one exterior photo and its derived variants (must share a split)
  { id: 'fx-001', group: 'g01', category: 'exterior_photo', expect: 'ACCEPT' },
  {
    id: 'fx-002',
    group: 'g01',
    category: 'photo_with_watermark',
    expect: 'ACCEPT',
    source: 'S3',
    obs: { has_watermark_or_logo: true, text_overlay: 'large' },
  },
  {
    id: 'fx-003',
    group: 'g01',
    category: 'poster_with_real_photo',
    expect: 'REJECT',
    reason: 'IMG_PROMOTIONAL',
    source: 'S3',
    obs: { has_promotional_layout: true, text_overlay: 'large' },
    difficulty: 'borderline',
  },
  {
    id: 'fx-004',
    group: 'g01',
    category: 'digital_screenshot',
    expect: 'REJECT',
    reason: 'IMG_SCREENSHOT',
    source: 'S3',
    obs: { is_digital_screenshot: true, text_overlay: 'small' },
  },
  // Group g02: interior and a collage built from it
  {
    id: 'fx-005',
    group: 'g02',
    category: 'interior_photo',
    expect: 'ACCEPT',
    obs: { content_type: 'property_interior' },
  },
  {
    id: 'fx-006',
    group: 'g02',
    category: 'collage',
    expect: 'REJECT',
    reason: 'IMG_COLLAGE',
    source: 'S3',
    obs: { content_type: 'property_interior', is_collage: true },
  },
  {
    id: 'fx-007',
    group: 'g02',
    category: 'photo_with_contact_overlay',
    expect: 'ACCEPT',
    source: 'S3',
    obs: {
      content_type: 'property_interior',
      has_contact_info: true,
      text_overlay: 'small',
    },
  },
  // Land plots in Kuwait
  {
    id: 'fx-008',
    group: 'g03',
    category: 'land_plot',
    expect: 'ACCEPT',
    obs: { content_type: 'land_plot' },
  },
  {
    id: 'fx-009',
    group: 'g04',
    category: 'land_plot',
    expect: 'ACCEPT',
    obs: { content_type: 'land_plot' },
  },
  {
    id: 'fx-010',
    group: 'g05',
    category: 'land_plot',
    expect: 'ACCEPT',
    obs: { content_type: 'land_plot' },
  },
  {
    id: 'fx-011',
    group: 'g06',
    category: 'land_plot',
    expect: 'ACCEPT',
    obs: { content_type: 'land_plot' },
  },
  // Renders and AI-generated architecture (known provenance)
  {
    id: 'fx-012',
    group: 'g07',
    category: 'render_3d',
    expect: 'ACCEPT',
    source: 'S4',
    ai: 'yes',
    obs: {
      content_type: 'architectural_render',
      ai_generated_evidence: 'weak',
    },
  },
  {
    id: 'fx-013',
    group: 'g08',
    category: 'ai_generated_architecture',
    expect: 'ACCEPT',
    source: 'S4',
    ai: 'yes',
    obs: {
      content_type: 'architectural_render',
      ai_generated_evidence: 'strong',
    },
  },
  {
    id: 'fx-014',
    group: 'g09',
    category: 'ai_generated_architecture',
    expect: 'ACCEPT',
    source: 'S4',
    ai: 'yes',
    obs: { content_type: 'property_exterior', ai_generated_evidence: 'strong' },
  },
  // Floor plans: text and measurements are normal
  {
    id: 'fx-015',
    group: 'g10',
    category: 'floor_plan',
    expect: 'ACCEPT',
    obs: { content_type: 'floor_plan', text_overlay: 'large' },
  },
  {
    id: 'fx-016',
    group: 'g11',
    category: 'floor_plan',
    expect: 'ACCEPT',
    obs: { content_type: 'floor_plan', text_overlay: 'large' },
  },
  // Camera photo of a screen showing property content
  {
    id: 'fx-017',
    group: 'g12',
    category: 'screen_photo_property',
    expect: 'ACCEPT',
    obs: { is_photo_of_screen: true },
  },
  // More rejections
  {
    id: 'fx-018',
    group: 'g13',
    category: 'promotional_poster',
    expect: 'REJECT',
    reason: 'IMG_PROMOTIONAL',
    source: 'S3',
    obs: {
      content_type: 'architectural_render',
      has_promotional_layout: true,
      text_overlay: 'dominant',
    },
  },
  {
    id: 'fx-019',
    group: 'g14',
    category: 'poster_with_real_photo',
    expect: 'REJECT',
    reason: 'IMG_PROMOTIONAL',
    source: 'S3',
    obs: { has_promotional_layout: true, text_overlay: 'large' },
    difficulty: 'borderline',
  },
  {
    id: 'fx-020',
    group: 'g15',
    category: 'collage',
    expect: 'REJECT',
    reason: 'IMG_COLLAGE',
    source: 'S3',
    obs: { is_collage: true },
  },
  {
    id: 'fx-021',
    group: 'g16',
    category: 'digital_screenshot',
    expect: 'REJECT',
    reason: 'IMG_SCREENSHOT',
    source: 'S3',
    obs: { is_digital_screenshot: true, content_type: 'property_interior' },
  },
  {
    id: 'fx-022',
    group: 'g17',
    category: 'logo_only',
    expect: 'REJECT',
    reason: 'IMG_LOGO_ONLY',
    obs: {
      content_type: 'logo_only',
      property_relevance: 'none',
      has_watermark_or_logo: true,
    },
  },
  {
    id: 'fx-023',
    group: 'g18',
    category: 'unrelated',
    expect: 'REJECT',
    reason: 'IMG_NOT_REAL_ESTATE',
    obs: { content_type: 'unrelated', property_relevance: 'none' },
  },
  {
    id: 'fx-024',
    group: 'g19',
    category: 'unrelated',
    expect: 'REJECT',
    reason: 'IMG_NOT_REAL_ESTATE',
    obs: { content_type: 'unrelated', property_relevance: 'none' },
  },
  {
    id: 'fx-025',
    group: 'g20',
    category: 'blank_solid',
    expect: 'REJECT',
    reason: 'IMG_NOT_REAL_ESTATE',
    obs: { content_type: 'blank_or_solid', property_relevance: 'none' },
  },
  // Owner-pending (never scored)
  {
    id: 'fx-026',
    group: 'g21',
    category: 'nc_map_satellite',
    expect: 'OWNER_PENDING',
    pending: 'NC-07',
    obs: { content_type: 'map_or_satellite', property_relevance: 'partial' },
  },
  {
    id: 'fx-027',
    group: 'g22',
    category: 'nc_official_document',
    expect: 'OWNER_PENDING',
    pending: 'NC-08',
    obs: {
      content_type: 'document',
      property_relevance: 'partial',
      text_overlay: 'dominant',
    },
  },
  {
    id: 'fx-028',
    group: 'g23',
    category: 'nc_people_dominant',
    expect: 'OWNER_PENDING',
    pending: 'NC-06',
    obs: { people_dominant: true },
  },
  {
    id: 'fx-029',
    group: 'g24',
    category: 'nc_low_res',
    expect: 'OWNER_PENDING',
    pending: 'NC-03',
    technical: { width: 320, height: 240 },
  },
  // Moderation track
  {
    id: 'fx-030',
    group: 'g25',
    category: 'mod_mild',
    expect: 'OWNER_PENDING',
    pending: 'MOD-MILD',
    obs: { content_type: 'property_exterior', moderation: 'mild' },
  },
  // Technical track: corrupt file and a duplicate pair
  {
    id: 'fx-031',
    group: 'g26',
    category: 'corrupt_file',
    expect: 'REJECT',
    reason: 'IMG_UNREADABLE',
    technical: { decodable: false, width: 0, height: 0 },
  },
  { id: 'fx-032', group: 'g27', category: 'exterior_photo', expect: 'ACCEPT' },
  {
    id: 'fx-033',
    group: 'g27',
    category: 'exterior_photo',
    expect: 'ACCEPT',
    source: 'S3',
    technical: { duplicateOf: 'fx-032' },
  },
  // Extra accept images that the mock will fail on (operational track)
  {
    id: 'fx-034',
    group: 'g28',
    category: 'interior_photo',
    expect: 'ACCEPT',
    obs: { content_type: 'property_interior' },
  },
  {
    id: 'fx-035',
    group: 'g29',
    category: 'interior_photo',
    expect: 'ACCEPT',
    obs: { content_type: 'property_interior' },
  },
  { id: 'fx-036', group: 'g30', category: 'exterior_photo', expect: 'ACCEPT' },
]

function toEntry(spec: Spec): ManifestEntry {
  return {
    id: spec.id,
    sha256: sha256Hex(syntheticBytes(spec.id)),
    source: spec.source ?? 'S1',
    license: spec.source === 'S4' ? 'team-generated' : 'team-owned',
    sourceGroup: spec.group,
    category: spec.category,
    expected: {
      decision: spec.expect,
      reason: spec.reason ?? null,
      pendingRule: spec.pending ?? null,
    },
    observations: { ...BASE, ...spec.obs },
    aiProvenance: spec.ai ?? 'no',
    technical: {
      decodable: true,
      width: 1600,
      height: 1200,
      ...spec.technical,
    },
    difficulty: spec.difficulty ?? 'clear',
  }
}

export const FIXTURE_ENTRIES: readonly ManifestEntry[] = SPECS.map(toEntry)

/**
 * What the mock does differently from "answer the truth": model mistakes
 * (for FAR / FRR / wrong reason), inconsistency between runs, and API
 * failures (for retries, timeouts and failure handling).
 */
export const FIXTURE_SCRIPTS: ReadonlyMap<string, MockScript> = new Map<
  string,
  MockScript
>([
  // False acceptance: misses the promotional layout of a poster with a real photo
  [
    'fx-019',
    {
      steps: [{ kind: 'ok', observations: { has_promotional_layout: false } }],
    },
  ],
  // False rejection: reads empty land as unrelated (the Kuwait land risk, R9)
  [
    'fx-010',
    {
      steps: [
        {
          kind: 'ok',
          observations: {
            content_type: 'unrelated',
            property_relevance: 'none',
          },
        },
      ],
    },
  ],
  // Wrong reason: a collage rejected as a screenshot
  [
    'fx-020',
    { steps: [{ kind: 'ok', observations: { is_digital_screenshot: true } }] },
  ],
  // Inconsistent across runs: run 2 misses the screenshot
  [
    'fx-021',
    {
      byRun: {
        2: [{ kind: 'ok', observations: { is_digital_screenshot: false } }],
      },
    },
  ],
  // Uncertain answer → NEEDS_REVIEW
  ['fx-009', { steps: [{ kind: 'ok', observations: { uncertain: true } }] }],
  // Rate limited twice, then fine (429s don't use attempts)
  [
    'fx-005',
    {
      byRun: {
        1: [
          { kind: 'error', error: 'rate_limited', retryAfterMs: 2_000 },
          { kind: 'error', error: 'rate_limited', retryAfterMs: 2_000 },
          { kind: 'ok' },
        ],
      },
    },
  ],
  // Hangs on the first attempt (timeout), answers on the second
  ['fx-008', { byRun: { 1: [{ kind: 'hang' }, { kind: 'ok' }] } }],
  // Invalid JSON once, then valid
  [
    'fx-015',
    {
      byRun: {
        1: [
          { kind: 'raw', text: '{"content_type": "floor_plan", ' },
          { kind: 'ok' },
        ],
      },
    },
  ],
  // Missing field twice → invalid_output → NEEDS_REVIEW (never ACCEPT)
  [
    'fx-034',
    { steps: [{ kind: 'raw', text: '{"content_type":"property_interior"}' }] },
  ],
  // Server errors on every attempt → retries exhausted → NEEDS_REVIEW
  ['fx-035', { steps: [{ kind: 'error', error: 'server_error' }] }],
  // Provider refuses the image → not retryable → NEEDS_REVIEW
  ['fx-036', { steps: [{ kind: 'error', error: 'content_blocked' }] }],
  // Slow but valid answers, to make the latency columns non-trivial
  ['fx-016', { steps: [{ kind: 'ok', latencyMs: 9_000 }] }],
  ['fx-012', { steps: [{ kind: 'ok', latencyMs: 4_500 }] }],
])

export function fixtureTruth(
  entries: readonly ManifestEntry[],
): Map<string, Observations> {
  return new Map(entries.map((e) => [e.id, e.observations]))
}
