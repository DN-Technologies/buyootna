/** Small statistics helpers, kept dependency-free and tested. */

export interface Rate {
  k: number
  n: number
  /** null when n = 0 */
  value: number | null
  /** 95% Wilson score interval; null when n = 0 */
  low: number | null
  high: number | null
}

/**
 * Wilson score interval: unlike "p ± 1.96·√(p(1−p)/n)" it stays inside
 * [0, 1] and is honest for small n and for 0 or n successes, which is what
 * a 30-image category gives us.
 */
export function wilson(k: number, n: number, z = 1.959964): Rate {
  if (n === 0) return { k, n, value: null, low: null, high: null }
  const p = k / n
  const z2 = z * z
  const denom = 1 + z2 / n
  const centre = (p + z2 / (2 * n)) / denom
  const half = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denom
  return {
    k,
    n,
    value: p,
    low: Math.max(0, centre - half),
    high: Math.min(1, centre + half),
  }
}

/** Nearest-rank percentile; null for an empty list */
export function percentile(
  values: readonly number[],
  p: number,
): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const rank = Math.ceil((p / 100) * sorted.length)
  return sorted[Math.min(sorted.length, Math.max(1, rank)) - 1] ?? null
}

export function mean(values: readonly number[]): number | null {
  return values.length === 0
    ? null
    : values.reduce((a, b) => a + b, 0) / values.length
}
