import { existsSync, mkdtempSync, readFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { Readable } from 'stream';
import { gzipSync } from 'zlib';

import { extractMmdb } from './mmdb-archive';

// A tar entry: a 512-byte ustar header, then the data padded to 512
function entry(name: string, data: Buffer, type = '0', linkname = '') {
  const header = Buffer.alloc(512);
  header.write(name.slice(0, 100), 0, 'utf8');
  header.write('0000644\0', 100);
  header.write('0000000\0', 108);
  header.write('0000000\0', 116);
  header.write(data.length.toString(8).padStart(11, '0') + '\0', 124);
  header.write('00000000000\0', 136);
  header.write(type, 156);
  header.write(linkname, 157);
  header.write('ustar\0', 257);
  header.write('00', 263);
  const padding = (512 - (data.length % 512)) % 512;
  return Buffer.concat([header, data, Buffer.alloc(padding)]);
}

function pax(path: string) {
  const body = ` path=${path}\n`;
  // The record's length counts its own digits
  let length = body.length + 1;
  if (String(length).length + body.length !== length) length += 1;
  return entry('PaxHeader', Buffer.from(`${length}${body}`), 'x');
}

const archive = (...entries: Buffer[]) =>
  gzipSync(Buffer.concat([...entries, Buffer.alloc(1024)]));

// Feeds the archive in small pieces, as a download arrives
const stream = (bytes: Buffer, chunk = 777) =>
  Readable.from(
    Array.from({ length: Math.ceil(bytes.length / chunk) }, (_, i) =>
      bytes.subarray(i * chunk, (i + 1) * chunk),
    ),
  );

describe('extractMmdb (GeoLite2 download, without the tar package)', () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'mmdb-'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  // MaxMind's layout: a dated folder with the licence files and the database
  it('writes the .mmdb out of a MaxMind-like archive, byte for byte', async () => {
    const db = Buffer.from(Array.from({ length: 5000 }, (_, i) => i % 251));
    const dest = join(dir, 'out.mmdb');
    const found = await extractMmdb(
      stream(
        archive(
          entry('GeoLite2-City_20261205/', Buffer.alloc(0), '5'),
          entry(
            'GeoLite2-City_20261205/COPYRIGHT.txt',
            Buffer.from('(c) MaxMind'),
          ),
          entry('GeoLite2-City_20261205/LICENSE.txt', Buffer.from('licence')),
          entry('GeoLite2-City_20261205/GeoLite2-City.mmdb', db),
        ),
      ),
      dest,
    );
    expect(found).toBe(true);
    expect(readFileSync(dest).equals(db)).toBe(true);
  });

  // Found with a Mac-made archive: its «._» metadata file came first
  it("skips a Mac's ._ metadata file that also ends in .mmdb", async () => {
    const dest = join(dir, 'out.mmdb');
    const found = await extractMmdb(
      stream(
        archive(
          entry(
            'GeoLite2-City_20261205/._GeoLite2-City.mmdb',
            Buffer.from('apple'),
          ),
          entry(
            'GeoLite2-City_20261205/GeoLite2-City.mmdb',
            Buffer.from('database'),
          ),
        ),
      ),
      dest,
    );
    expect(found).toBe(true);
    expect(readFileSync(dest, 'utf8')).toBe('database');
  });

  it('follows a PAX header that names the file', async () => {
    const db = Buffer.from('database');
    const dest = join(dir, 'out.mmdb');
    const found = await extractMmdb(
      stream(
        archive(
          pax('a-very-long-folder-name/GeoLite2-City.mmdb'),
          entry('truncated-name', db),
        ),
        100,
      ),
      dest,
    );
    expect(found).toBe(true);
    expect(readFileSync(dest, 'utf8')).toBe('database');
  });

  it('never creates links or other files from the archive', async () => {
    const dest = join(dir, 'out.mmdb');
    const found = await extractMmdb(
      stream(
        archive(
          entry('evil.mmdb', Buffer.alloc(0), '2', '/etc/passwd'),
          entry('../escape.txt', Buffer.from('x')),
        ),
      ),
      dest,
    );
    expect(found).toBe(false);
    expect(existsSync(dest)).toBe(false);
    expect(existsSync(join(dir, '..', 'escape.txt'))).toBe(false);
  });

  it('reports an archive without a database', async () => {
    const found = await extractMmdb(
      stream(archive(entry('README.txt', Buffer.from('hello')))),
      join(dir, 'out.mmdb'),
    );
    expect(found).toBe(false);
  });

  it('rejects a download that is not gzip', async () => {
    await expect(
      extractMmdb(stream(Buffer.from('<html>error</html>')), join(dir, 'x')),
    ).rejects.toThrow();
  });
});
