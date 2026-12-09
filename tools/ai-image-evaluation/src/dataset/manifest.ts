/**
 * The ground-truth manifest: one JSON line per image (progress.md §17.4).
 * Holds labels and non-sensitive identifiers only; never image bytes, paths
 * to personal files, or anything about real users (E3).
 */
import {
  validateObservations,
  type Observations,
} from '../core/observations.ts'
import {
  PENDING_RULES,
  REASON_CODES,
  type PendingRule,
  type ReasonCode,
  type TechnicalFacts,
} from '../core/policy-engine.ts'

export const SOURCES = ['S1', 'S2', 'S3', 'S4'] as const // S5 (real users) is never allowed
export type Source = (typeof SOURCES)[number]
export type Split = 'dev' | 'test'
export type ExpectedDecision = 'ACCEPT' | 'REJECT' | 'OWNER_PENDING'
export type AiProvenance = 'yes' | 'no' | 'unknown'

export interface ManifestEntry {
  id: string
  sha256: string
  source: Source
  license: string
  /**
   * Every image derived from one original (poster, watermark, collage,
   * screenshot variants…) shares the original's group: a group never spans
   * two splits (Phase 3 amendment, leakage).
   */
  sourceGroup: string
  category: string
  /** Assigned by `assignSplits`; may be pre-set for a frozen test set */
  split?: Split
  expected: {
    decision: ExpectedDecision
    reason: ReasonCode | null
    pendingRule: PendingRule | null
  }
  /** Ground truth per dimension, by annotators who never saw model output */
  observations: Observations
  /** From provenance (we made it with an AI tool, or a camera), not appearance */
  aiProvenance: AiProvenance
  technical: TechnicalFacts
  difficulty: 'clear' | 'borderline'
}

export interface ManifestProblem {
  line: number
  id: string | null
  message: string
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/** Parses and checks a JSONL manifest; returns every problem, not just the first */
export function parseManifest(text: string): {
  entries: ManifestEntry[]
  problems: ManifestProblem[]
} {
  const entries: ManifestEntry[] = []
  const problems: ManifestProblem[] = []
  const seen = new Set<string>()
  const lines = text.split('\n')

  lines.forEach((raw, index) => {
    const line = index + 1
    if (raw.trim() === '' || raw.trim().startsWith('//')) return
    let v: unknown
    try {
      v = JSON.parse(raw)
    } catch {
      problems.push({ line, id: null, message: 'not valid JSON' })
      return
    }
    if (!isRecord(v)) {
      problems.push({ line, id: null, message: 'not an object' })
      return
    }
    const id = typeof v['id'] === 'string' ? v['id'] : null
    const fail = (message: string) => problems.push({ line, id, message })

    if (!id) return fail('missing id')
    if (seen.has(id)) return fail('duplicate id')
    seen.add(id)
    for (const key of [
      'sha256',
      'license',
      'sourceGroup',
      'category',
    ] as const) {
      if (typeof v[key] !== 'string' || v[key] === '')
        return fail(`missing ${key}`)
    }
    if (!(SOURCES as readonly unknown[]).includes(v['source'])) {
      return fail(
        `source must be one of ${SOURCES.join(', ')} (real user images are not allowed)`,
      )
    }
    if (
      v['split'] !== undefined &&
      v['split'] !== 'dev' &&
      v['split'] !== 'test'
    )
      return fail('bad split')
    const expected = v['expected']
    if (!isRecord(expected)) return fail('missing expected')
    const decision = expected['decision']
    if (
      decision !== 'ACCEPT' &&
      decision !== 'REJECT' &&
      decision !== 'OWNER_PENDING'
    )
      return fail('bad expected.decision')
    const reason = expected['reason'] ?? null
    const pendingRule = expected['pendingRule'] ?? null
    if (
      decision === 'REJECT' &&
      !(REASON_CODES as readonly unknown[]).includes(reason)
    )
      return fail('REJECT needs a reason code')
    if (decision !== 'REJECT' && reason !== null)
      return fail('only REJECT has a reason')
    if (
      decision === 'OWNER_PENDING' &&
      !(PENDING_RULES as readonly unknown[]).includes(pendingRule)
    )
      return fail('OWNER_PENDING needs a pending rule')
    if (decision !== 'OWNER_PENDING' && pendingRule !== null)
      return fail('only OWNER_PENDING has a pending rule')

    const obs = validateObservations(JSON.stringify(v['observations']))
    if (!obs.ok) return fail(`observations: ${obs.errors.join('; ')}`)
    const prov = v['aiProvenance']
    if (prov !== 'yes' && prov !== 'no' && prov !== 'unknown')
      return fail('bad aiProvenance')
    const tech = v['technical']
    if (
      !isRecord(tech) ||
      typeof tech['decodable'] !== 'boolean' ||
      typeof tech['width'] !== 'number' ||
      typeof tech['height'] !== 'number'
    ) {
      return fail('bad technical')
    }
    if (
      tech['duplicateOf'] !== undefined &&
      typeof tech['duplicateOf'] !== 'string'
    )
      return fail('bad technical.duplicateOf')
    const difficulty = v['difficulty']
    if (difficulty !== 'clear' && difficulty !== 'borderline')
      return fail('bad difficulty')

    const technical: TechnicalFacts = {
      decodable: tech['decodable'],
      width: tech['width'],
      height: tech['height'],
    }
    if (typeof tech['duplicateOf'] === 'string')
      technical.duplicateOf = tech['duplicateOf']

    const entry: ManifestEntry = {
      id,
      sha256: v['sha256'] as string,
      source: v['source'] as Source,
      license: v['license'] as string,
      sourceGroup: v['sourceGroup'] as string,
      category: v['category'] as string,
      expected: {
        decision,
        reason: reason as ReasonCode | null,
        pendingRule: pendingRule as PendingRule | null,
      },
      observations: obs.value,
      aiProvenance: prov,
      technical,
      difficulty,
    }
    if (v['split'] === 'dev' || v['split'] === 'test') entry.split = v['split']
    entries.push(entry)
  })

  problems.push(...findLeaks(entries))
  return { entries, problems }
}

/** Groups whose images sit in more than one split */
export function findLeaks(
  entries: readonly ManifestEntry[],
): ManifestProblem[] {
  const splitsByGroup = new Map<string, Set<Split>>()
  for (const e of entries) {
    if (!e.split) continue
    const set = splitsByGroup.get(e.sourceGroup) ?? new Set<Split>()
    set.add(e.split)
    splitsByGroup.set(e.sourceGroup, set)
  }
  return [...splitsByGroup.entries()]
    .filter(([, splits]) => splits.size > 1)
    .map(([group]) => ({
      line: 0,
      id: null,
      message: `source group ${group} spans dev and test (leakage)`,
    }))
}
