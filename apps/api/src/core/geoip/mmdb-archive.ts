import { promises as fs } from 'fs';
import type { Readable } from 'stream';
import { createGunzip } from 'zlib';

const BLOCK = 512;

const field = (header: Buffer, start: number, length: number) => {
  const raw = header.subarray(start, start + length);
  const end = raw.indexOf(0);
  return raw.subarray(0, end === -1 ? length : end).toString('utf8');
};

const octal = (header: Buffer, start: number, length: number) => {
  const text = field(header, start, length).trim();
  return text ? parseInt(text, 8) : 0;
};

/**
 * The database itself: a `.mmdb` whose own name isn't hidden. An archive
 * made on a Mac carries `._GeoLite2-City.mmdb` metadata beside it.
 */
const isDatabase = (name: string) => {
  const base = name.replace(/\/+$/, '').split('/').pop() ?? '';
  return base.endsWith('.mmdb') && !base.startsWith('.');
};

/** The `path` a PAX extended header sets for the next entry, if any. */
const paxPath = (data: Buffer): string | null => {
  let offset = 0;
  while (offset < data.length) {
    const space = data.indexOf(0x20, offset);
    if (space === -1) break;
    const length = parseInt(data.subarray(offset, space).toString('utf8'), 10);
    if (!Number.isFinite(length) || length <= 0) break;
    const record = data
      .subarray(space + 1, offset + length - 1)
      .toString('utf8');
    if (record.startsWith('path=')) return record.slice(5);
    offset += length;
  }
  return null;
};

/**
 * Writes the one `.mmdb` file of a `.tar.gz` (MaxMind's GeoLite2 download)
 * to `dest`, streaming. Only that file's bytes are written, to the name we
 * give: nothing else in the archive (links, other paths) is ever created,
 * so no package is needed (owner: `tar` had alerts only tar 8 fixes).
 * Returns whether a `.mmdb` was found.
 */
export async function extractMmdb(
  archive: Readable,
  dest: string,
): Promise<boolean> {
  const gunzip = archive.pipe(createGunzip());
  archive.on('error', (error) => gunzip.destroy(error));

  let pending: Buffer = Buffer.alloc(0);
  // The entry being read: bytes left (padded to whole blocks), and the
  // file it goes to when it's the .mmdb
  let remaining = 0;
  let padding = 0;
  let paxData: Buffer[] | null = null;
  let nextName: string | null = null;
  let out: fs.FileHandle | null = null;
  let found = false;

  try {
    for await (const chunk of gunzip as AsyncIterable<Buffer>) {
      pending = pending.length ? Buffer.concat([pending, chunk]) : chunk;
      while (pending.length) {
        if (remaining > 0) {
          const take = Math.min(remaining, pending.length);
          const part = pending.subarray(0, take);
          if (out) await out.write(part);
          else if (paxData) paxData.push(Buffer.from(part));
          remaining -= take;
          pending = pending.subarray(take);
          if (remaining === 0) {
            if (out) {
              await out.close();
              out = null;
              found = true;
            }
            if (paxData) {
              nextName = paxPath(Buffer.concat(paxData));
              paxData = null;
            }
          }
          continue;
        }
        if (padding > 0) {
          const skip = Math.min(padding, pending.length);
          padding -= skip;
          pending = pending.subarray(skip);
          continue;
        }
        if (pending.length < BLOCK) break;
        const header = pending.subarray(0, BLOCK);
        pending = pending.subarray(BLOCK);
        // Two zero blocks end the archive; one is enough to stop here
        if (header.every((byte) => byte === 0)) return found;

        const prefix = field(header, 345, 155);
        const name =
          nextName ??
          (prefix
            ? `${prefix}/${field(header, 0, 100)}`
            : field(header, 0, 100));
        nextName = null;
        const size = octal(header, 124, 12);
        const type = String.fromCharCode(header[156] || 0x30);
        remaining = size;
        padding = (BLOCK - (size % BLOCK)) % BLOCK;

        if (type === 'x') {
          paxData = [];
        } else if (
          (type === '0' || type === '\0') &&
          isDatabase(name) &&
          !found
        ) {
          out = await fs.open(dest, 'w');
          if (size === 0) {
            await out.close();
            out = null;
            found = true;
          }
        }
        if (size === 0) padding = 0;
      }
    }
    return found;
  } finally {
    await out?.close();
  }
}
