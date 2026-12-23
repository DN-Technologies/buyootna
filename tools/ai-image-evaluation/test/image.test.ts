/**
 * Real image handling with sharp. Every test image is generated in memory
 * (or in a temp folder) from deterministic pixel patterns: no image files in
 * the repo, nothing from real users.
 */
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import sharp from 'sharp';
import { FakeClock } from '../src/core/clock.ts';
import { PROMPT_VERSION, SYSTEM_PROMPT } from '../src/core/prompt.ts';
import type { ManifestEntry } from '../src/dataset/manifest.ts';
import { directoryPreparer, sha256Hex } from '../src/dataset/prepare.ts';
import { FIXTURE_ENTRIES, fixtureTruth } from '../src/dataset/synthetic-fixtures.ts';
import { dHash, hammingDistance, SUGGESTED_MAX_DISTANCE } from '../src/image/dhash.ts';
import { DEFAULT_NORMALIZE, normalizeImage } from '../src/image/normalize.ts';
import { MockProvider } from '../src/providers/mock-provider.ts';
import type { AnalyzeRequest, AnalyzeResponse, VisionProvider } from '../src/providers/provider.ts';
import { runEvaluation } from '../src/runner/run-evaluation.ts';

/** A deterministic RGB pattern: `kind` picks a visibly different scene */
function pattern(width: number, height: number, kind: 'rooms' | 'stripes'): Buffer {
  const data = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 3;
      if (kind === 'rooms') {
        const wall = x < width * 0.6 ? 200 - Math.floor((x / width) * 120) : 90;
        const floor = y > height * 0.7 ? 60 + Math.floor((y / height) * 40) : wall;
        const window = x > width * 0.15 && x < width * 0.35 && y > height * 0.2 && y < height * 0.45 ? 250 : floor;
        data[i] = window;
        data[i + 1] = Math.max(0, window - 20);
        data[i + 2] = Math.max(0, window - 50);
      } else {
        const v = Math.floor(x / (width / 8)) % 2 === 0 ? 30 + Math.floor((y / height) * 180) : 220 - Math.floor((y / height) * 150);
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = 255 - v;
      }
    }
  }
  return data;
}

const raw = (w: number, h: number, kind: 'rooms' | 'stripes') => sharp(pattern(w, h, kind), { raw: { width: w, height: h, channels: 3 } });

describe('normalizeImage', () => {
  it('applies EXIF orientation and removes all EXIF, including GPS', async () => {
    const input = await raw(400, 200, 'rooms')
      .jpeg()
      .withExif({ IFD0: { Copyright: 'team' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '29/1 22/1 0/1' } })
      .withMetadata({ orientation: 6 })
      .toBuffer();
    const before = await sharp(input).metadata();
    assert.ok(before.exif && before.exif.length > 0, 'the input really has EXIF');
    assert.equal(before.orientation, 6);

    const r = await normalizeImage(input);
    assert.ok(r.ok);
    assert.deepEqual(r.technical, { decodable: true, width: 200, height: 400 }); // rotated
    const after = await sharp(r.bytes).metadata();
    assert.equal(after.format, 'jpeg');
    assert.equal(after.exif, undefined);
    assert.equal(after.xmp, undefined);
    assert.equal(after.orientation, undefined);
    assert.equal(after.width, 200);
    assert.equal(after.height, 400);
  });

  it('resizes the long edge to 1024 and never enlarges small images', async () => {
    const big = await normalizeImage(await raw(3000, 2000, 'rooms').png().toBuffer());
    assert.ok(big.ok);
    assert.deepEqual(big.output, { width: 1024, height: 683 });
    assert.deepEqual(big.technical, { decodable: true, width: 3000, height: 2000 });

    const small = await normalizeImage(await raw(320, 240, 'rooms').webp().toBuffer());
    assert.ok(small.ok);
    assert.deepEqual(small.output, { width: 320, height: 240 });
    assert.equal(small.inputFormat, 'webp');
  });

  it('flattens transparency (PNG) onto white', async () => {
    const png = await sharp({ create: { width: 10, height: 10, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer();
    const r = await normalizeImage(png);
    assert.ok(r.ok);
    const { data } = await sharp(r.bytes).raw().toBuffer({ resolveWithObject: true });
    assert.ok((data[0] ?? 0) > 240, 'transparent pixels become white, not black');
  });

  it('is deterministic: the same input gives the same bytes', async () => {
    const input = await raw(800, 600, 'rooms').jpeg({ quality: 95 }).toBuffer();
    const a = await normalizeImage(input);
    const b = await normalizeImage(input);
    assert.ok(a.ok && b.ok);
    assert.equal(sha256Hex(a.bytes), sha256Hex(b.bytes));
  });

  it('decides the format from content, and refuses SVG and GIF', async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>');
    const gif = await raw(10, 10, 'rooms').gif().toBuffer();
    for (const input of [svg, gif]) {
      const r = await normalizeImage(input);
      assert.equal(r.ok, false);
      assert.equal(!r.ok && r.reason, 'unsupported_format');
      assert.equal(r.technical.decodable, false);
    }
  });

  it('reports garbage and truncated files as undecodable', async () => {
    const garbage = await normalizeImage(Buffer.from('this is not an image at all'));
    assert.equal(!garbage.ok && garbage.reason, 'undecodable');
    const jpeg = await raw(400, 300, 'rooms').jpeg().toBuffer();
    const truncated = await normalizeImage(jpeg.subarray(0, Math.floor(jpeg.length / 2)));
    assert.equal(!truncated.ok && truncated.reason, 'undecodable');
  });

  it('refuses oversized files before decoding, and decompression bombs by pixel count', async () => {
    const input = await raw(200, 200, 'rooms').png().toBuffer();
    const tooBig = await normalizeImage(input, { ...DEFAULT_NORMALIZE, maxInputBytes: 100 });
    assert.equal(!tooBig.ok && tooBig.reason, 'too_large');
    const bomb = await normalizeImage(input, { ...DEFAULT_NORMALIZE, maxInputPixels: 10_000 });
    assert.equal(bomb.ok, false);
    assert.equal(bomb.technical.decodable, false);
  });
});

describe('dHash', () => {
  it('stays close for the same scene resized and recompressed', async () => {
    const original = await raw(1200, 900, 'rooms').jpeg({ quality: 95 }).toBuffer();
    const variant = await sharp(original).resize(600).jpeg({ quality: 40 }).toBuffer();
    const distance = hammingDistance(await dHash(original), await dHash(variant));
    assert.ok(distance <= SUGGESTED_MAX_DISTANCE, `distance ${distance}`);
  });

  it('is far apart for different scenes', async () => {
    const a = await dHash(await raw(800, 600, 'rooms').png().toBuffer());
    const b = await dHash(await raw(800, 600, 'stripes').png().toBuffer());
    assert.ok(hammingDistance(a, b) > 20, `distance ${hammingDistance(a, b)}`);
  });

  it('ignores EXIF rotation differences of the same scene', async () => {
    const upright = await raw(300, 400, 'rooms').jpeg().toBuffer();
    const rotatedWithTag = await sharp(upright).rotate(90).jpeg().withMetadata({ orientation: 8 }).toBuffer();
    assert.ok(hammingDistance(await dHash(upright), await dHash(rotatedWithTag)) <= SUGGESTED_MAX_DISTANCE);
  });

  it('hamming distance basics', () => {
    assert.equal(hammingDistance('0000000000000000', 'ffffffffffffffff'), 64);
    assert.equal(hammingDistance('00000000000000f0', '0000000000000000'), 4);
    assert.throws(() => hammingDistance('xyz', '0000000000000000'));
  });
});

describe('directoryPreparer and the runner', () => {
  let dir = '';
  const template = FIXTURE_ENTRIES[0] as ManifestEntry;
  const entryFor = (id: string, bytes: Uint8Array): ManifestEntry => ({ ...template, id, sha256: sha256Hex(bytes) });
  let photo: Buffer;
  let corrupt: Buffer;

  before(async () => {
    dir = await mkdtemp(join(tmpdir(), 'ai-eval-'));
    photo = await raw(1600, 1200, 'rooms').jpeg().toBuffer();
    corrupt = Buffer.from(photo.subarray(0, 300));
    await writeFile(join(dir, 'real-001.jpg'), photo);
    await writeFile(join(dir, 'real-002.jpg'), corrupt);
  });
  after(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('normalizes the file and reports our own technical facts', async () => {
    const prepared = await directoryPreparer(dir)(entryFor('real-001', photo));
    assert.equal(prepared.mimeType, 'image/jpeg');
    assert.deepEqual(prepared.technical, { decodable: true, width: 1600, height: 1200 });
    assert.equal(prepared.sha256, sha256Hex(prepared.bytes));
    assert.notEqual(prepared.sha256, sha256Hex(photo), 'the provider gets the normalized bytes');
  });

  it('refuses a file that is not the one the manifest labels', async () => {
    await assert.rejects(directoryPreparer(dir)({ ...template, id: 'real-001', sha256: '0'.repeat(64) }), /sha256 mismatch/);
  });

  it('refuses unsafe ids and missing files', async () => {
    await assert.rejects(directoryPreparer(dir)({ ...template, id: '../etc/passwd' }), /safe file name/);
    await assert.rejects(directoryPreparer(dir)({ ...template, id: 'missing' }), /no image file/);
  });

  it('never sends an undecodable file to a provider: REJECT IMG_UNREADABLE', async () => {
    const calls: string[] = [];
    const clock = new FakeClock();
    const mock = new MockProvider({ clock, truth: fixtureTruth(FIXTURE_ENTRIES) });
    const counting: VisionProvider = {
      providerId: 'counting',
      modelId: 'counting',
      docsDate: 'n/a',
      analyze: (request: AnalyzeRequest): Promise<AnalyzeResponse> => {
        calls.push(request.image.imageId);
        return mock.analyze({ ...request, image: { ...request.image, imageId: template.id } });
      },
    };
    const entries = [entryFor('real-001', photo), entryFor('real-002', corrupt)];
    const { records } = await runEvaluation({
      provider: counting,
      entries,
      runs: 2,
      systemPrompt: SYSTEM_PROMPT,
      promptVersion: PROMPT_VERSION,
      clock,
      prepare: directoryPreparer(dir),
      maxImages: 10,
    });
    assert.deepEqual(calls, ['real-001', 'real-001']);
    const bad = records.filter((r) => r.imageId === 'real-002');
    assert.equal(bad.length, 2);
    for (const r of bad) {
      assert.equal(r.analysis.status, 'skipped_undecodable');
      assert.equal(r.policy.decision, 'REJECT');
      assert.equal(r.policy.reason, 'IMG_UNREADABLE');
    }
  });
});
