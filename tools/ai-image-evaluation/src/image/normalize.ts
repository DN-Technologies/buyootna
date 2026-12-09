/**
 * Real image preparation with sharp (R2): decode and validate, read
 * dimensions, apply EXIF orientation, resize to one fixed size, re-encode as
 * JPEG. Re-encoding drops every metadata block (EXIF incl. GPS, XMP, ICC
 * comments), which the tests check. The same bytes then go to every provider.
 *
 * Formats are decided from the file's content (sharp's sniffing), never from
 * its name. Only JPEG, PNG and WebP are accepted: SVG (scriptable, can point
 * at external resources), GIF, TIFF and raw are refused. HEIC isn't readable
 * by sharp's prebuilt libvips; convert HEIC at dataset intake.
 */
import sharp, { type Metadata } from 'sharp';
import type { TechnicalFacts } from '../core/policy-engine.ts';

export const ACCEPTED_FORMATS = ['jpeg', 'png', 'webp'] as const;
export type AcceptedFormat = (typeof ACCEPTED_FORMATS)[number];

export interface NormalizeOptions {
  /** Longest edge after resizing; smaller images are never enlarged */
  longEdge: number;
  jpegQuality: number;
  /** Refuse bigger files before decoding (same limit as the API upload) */
  maxInputBytes: number;
  /** Decompression-bomb guard: width × height of the input */
  maxInputPixels: number;
}

export const DEFAULT_NORMALIZE: NormalizeOptions = {
  longEdge: 1024,
  jpegQuality: 85,
  maxInputBytes: 10 * 1024 * 1024,
  maxInputPixels: 50_000_000,
};

export type NormalizeResult =
  | {
      ok: true;
      bytes: Uint8Array;
      mimeType: 'image/jpeg';
      inputFormat: AcceptedFormat;
      /** Dimensions of the original, after applying its orientation */
      technical: TechnicalFacts;
      output: { width: number; height: number };
    }
  | {
      ok: false;
      reason: 'too_large' | 'unsupported_format' | 'undecodable' | 'too_many_pixels';
      detail: string;
      technical: TechnicalFacts;
    };

const UNDECODABLE: TechnicalFacts = { decodable: false, width: 0, height: 0 };

function isAccepted(format: string | undefined): format is AcceptedFormat {
  return (ACCEPTED_FORMATS as readonly string[]).includes(format ?? '');
}

export async function normalizeImage(
  input: Uint8Array,
  options: NormalizeOptions = DEFAULT_NORMALIZE,
): Promise<NormalizeResult> {
  if (input.byteLength > options.maxInputBytes) {
    return { ok: false, reason: 'too_large', detail: `${input.byteLength} bytes`, technical: UNDECODABLE };
  }
  const sharpOptions = { failOn: 'truncated' as const, limitInputPixels: options.maxInputPixels };

  let meta: Metadata;
  try {
    meta = await sharp(input, sharpOptions).metadata();
  } catch (error) {
    return { ok: false, reason: 'undecodable', detail: message(error), technical: UNDECODABLE };
  }
  if (!isAccepted(meta.format)) {
    return { ok: false, reason: 'unsupported_format', detail: String(meta.format), technical: UNDECODABLE };
  }
  const width = meta.autoOrient?.width ?? meta.width ?? 0;
  const height = meta.autoOrient?.height ?? meta.height ?? 0;
  if (width * height > options.maxInputPixels) {
    return { ok: false, reason: 'too_many_pixels', detail: `${width}x${height}`, technical: UNDECODABLE };
  }

  try {
    // Decoding the whole image here is what catches truncated / corrupt data
    const { data, info } = await sharp(input, sharpOptions)
      .rotate() // apply EXIF orientation, then the tag is gone
      .resize({ width: options.longEdge, height: options.longEdge, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' }) // transparent PNG/WebP → white, as JPEG has no alpha
      .jpeg({ quality: options.jpegQuality, chromaSubsampling: '4:2:0' })
      .toBuffer({ resolveWithObject: true });
    return {
      ok: true,
      bytes: new Uint8Array(data),
      mimeType: 'image/jpeg',
      inputFormat: meta.format,
      technical: { decodable: true, width, height },
      output: { width: info.width, height: info.height },
    };
  } catch (error) {
    return { ok: false, reason: 'undecodable', detail: message(error), technical: UNDECODABLE };
  }
}

function message(error: unknown): string {
  return error instanceof Error ? error.message.split('\n')[0] ?? 'error' : 'error';
}
