/**
 * Deterministic dev/test split (progress.md §17.8): whole source groups move
 * together (no leakage), stratified by the group's main category, the same
 * every time for the same seed.
 */
import { createHash } from 'node:crypto'
import type { ManifestEntry, Split } from './manifest.ts'

export const DEFAULT_DEV_SHARE = 0.3

function hash(seed: string, value: string): string {
  return createHash('sha256').update(`${seed}:${value}`).digest('hex')
}

/** The category that occurs most in a group (ties: alphabetical), its stratum */
function groupCategory(members: readonly ManifestEntry[]): string {
  const counts = new Map<string, number>()
  for (const m of members)
    counts.set(m.category, (counts.get(m.category) ?? 0) + 1)
  return (
    [...counts.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    )[0]?.[0] ?? 'unknown'
  )
}

/**
 * Returns entries with `split` set. Entries that already have a split keep
 * it (a frozen test set never moves), and so does the rest of their group.
 */
export function assignSplits(
  entries: readonly ManifestEntry[],
  seed: string,
  devShare = DEFAULT_DEV_SHARE,
): ManifestEntry[] {
  const groups = new Map<string, ManifestEntry[]>()
  for (const e of entries) {
    const list = groups.get(e.sourceGroup) ?? []
    list.push(e)
    groups.set(e.sourceGroup, list)
  }

  const assigned = new Map<string, Split>()
  const strata = new Map<string, string[]>()
  for (const [group, members] of groups) {
    const fixed = members.find((m) => m.split)?.split
    if (fixed) {
      assigned.set(group, fixed)
      continue
    }
    const stratum = groupCategory(members)
    const list = strata.get(stratum) ?? []
    list.push(group)
    strata.set(stratum, list)
  }

  for (const groupIds of strata.values()) {
    const ordered = [...groupIds].sort((a, b) =>
      hash(seed, a).localeCompare(hash(seed, b)),
    )
    const devCount = Math.round(ordered.length * devShare)
    ordered.forEach((g, i) => assigned.set(g, i < devCount ? 'dev' : 'test'))
  }

  return entries.map((e) => ({
    ...e,
    split: assigned.get(e.sourceGroup) ?? 'test',
  }))
}

export interface SplitSummaryRow {
  category: string
  dev: number
  test: number
}

export function summarizeSplits(
  entries: readonly ManifestEntry[],
): SplitSummaryRow[] {
  const rows = new Map<string, SplitSummaryRow>()
  for (const e of entries) {
    const row = rows.get(e.category) ?? {
      category: e.category,
      dev: 0,
      test: 0,
    }
    if (e.split === 'dev') row.dev += 1
    else row.test += 1
    rows.set(e.category, row)
  }
  return [...rows.values()].sort((a, b) => a.category.localeCompare(b.category))
}
