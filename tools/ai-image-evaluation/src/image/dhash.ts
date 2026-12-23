/**
 * Difference hash (dHash) for near-duplicate detection (§19.2). sharp has no
 * perceptual hash, so it's computed here from sharp's greyscale pixels:
 * shrink to 9×8, compare each pixel with its right neighbour → 64 bits.
 * Resizing, recompression and small colour changes keep most bits; different
 * scenes flip about half. Distance = number of differing bits (Hamming).
 *
 * A match is only ever a flag (policy: never a rejection on its own). No
 * threshold is decided here: it has to be measured on the duplicate-pairs
 * track first. `SUGGESTED_MAX_DISTANCE` is a starting point to test, not a rule.
 */
import sharp from 'sharp'

export const SUGGESTED_MAX_DISTANCE = 10

/** 64-bit hash as 16 hex characters */
export async function dHash(input: Uint8Array): Promise<string> {
  const { data, info } = await sharp(input, { failOn: 'truncated' })
    .rotate()
    .greyscale()
    .resize(9, 8, { fit: 'fill', kernel: 'lanczos3' })
    .raw()
    .toBuffer({ resolveWithObject: true })
  if (info.width !== 9 || info.height !== 8 || info.channels !== 1) {
    throw new Error(
      `unexpected raw shape ${info.width}x${info.height}x${info.channels}`,
    )
  }
  let bits = 0n
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      const left = data[y * 9 + x] ?? 0
      const right = data[y * 9 + x + 1] ?? 0
      bits = (bits << 1n) | (left > right ? 1n : 0n)
    }
  }
  return bits.toString(16).padStart(16, '0')
}

export function hammingDistance(a: string, b: string): number {
  if (!/^[0-9a-f]{16}$/.test(a) || !/^[0-9a-f]{16}$/.test(b))
    throw new Error('not a 64-bit hex hash')
  let x = BigInt(`0x${a}`) ^ BigInt(`0x${b}`)
  let count = 0
  while (x > 0n) {
    count += Number(x & 1n)
    x >>= 1n
  }
  return count
}
