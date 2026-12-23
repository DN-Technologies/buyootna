/**
 * Turns a manifest entry into the bytes a provider receives.
 *
 * - `prepareSynthetic`: label-only fixtures; the mock never reads pixels.
 * - `directoryPreparer`: real dataset images from a private folder. Checks the
 *   stored file against the manifest's sha256 (the file as stored, already
 *   EXIF-stripped at intake), then normalizes it with sharp (§17.9): the
 *   provider gets the normalized JPEG, and the technical facts come from our
 *   own decoding, not from the manifest.
 */
import { createHash } from 'node:crypto'
import type { ManifestEntry } from './manifest.ts'
import { readFile } from 'node:fs/promises'
import { join, resolve, sep } from 'node:path'
import {
  DEFAULT_NORMALIZE,
  normalizeImage,
  type NormalizeOptions,
} from '../image/normalize.ts'
import type { PreparedImage } from '../providers/provider.ts'

export function syntheticBytes(imageId: string): Uint8Array {
  return new TextEncoder().encode(`synthetic-fixture:${imageId}`)
}

export function sha256Hex(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex')
}

export async function prepareSynthetic(
  entry: ManifestEntry,
): Promise<PreparedImage> {
  const bytes = syntheticBytes(entry.id)
  const sha256 = sha256Hex(bytes)
  if (sha256 !== entry.sha256) {
    throw new Error(
      `sha256 mismatch for ${entry.id}: the manifest doesn't describe these bytes`,
    )
  }
  return { imageId: entry.id, sha256, mimeType: 'image/jpeg', bytes }
}

/** File names tried for an entry, in order: `<id>.jpg`, `<id>.jpeg`, … */
export const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'] as const

export function directoryPreparer(
  directory: string,
  options: NormalizeOptions = DEFAULT_NORMALIZE,
): (entry: ManifestEntry) => Promise<PreparedImage> {
  const root = resolve(directory)
  return async (entry) => {
    if (!/^[A-Za-z0-9_-]+$/.test(entry.id)) {
      throw new Error(
        `image id ${JSON.stringify(entry.id)} isn't a safe file name`,
      )
    }
    let original: Uint8Array | null = null
    for (const ext of IMAGE_EXTENSIONS) {
      const path = join(root, `${entry.id}${ext}`)
      if (!path.startsWith(root + sep))
        throw new Error('path escapes the images directory')
      try {
        original = new Uint8Array(await readFile(path))
        break
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      }
    }
    if (!original)
      throw new Error(`no image file for ${entry.id} in the images directory`)
    if (sha256Hex(original) !== entry.sha256) {
      throw new Error(
        `sha256 mismatch for ${entry.id}: the file isn't the one the manifest labels`,
      )
    }

    const normalized = await normalizeImage(original, options)
    if (!normalized.ok) {
      // Recorded as undecodable: the runner won't send it to any provider
      const empty = new Uint8Array(0)
      return {
        imageId: entry.id,
        sha256: sha256Hex(empty),
        mimeType: 'image/jpeg',
        bytes: empty,
        technical: normalized.technical,
      }
    }
    return {
      imageId: entry.id,
      sha256: sha256Hex(normalized.bytes),
      mimeType: normalized.mimeType,
      bytes: normalized.bytes,
      technical: normalized.technical,
    }
  }
}
