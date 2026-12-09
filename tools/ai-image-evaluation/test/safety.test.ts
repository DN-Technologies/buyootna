/**
 * Guards for the Phase 4 restrictions: the harness can't reach the network,
 * read API keys, or run a provider other than the mock.
 */
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const SRC = new URL('../src/', import.meta.url).pathname;

async function sourceFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await sourceFiles(full)));
    else if (entry.name.endsWith('.ts')) out.push(full);
  }
  return out;
}

describe('Phase 4 safety', () => {
  it('no source file uses the network or spawns processes', async () => {
    const forbidden = [/\bfetch\s*\(/, /from ['"]node:(http|https|net|tls|dgram|child_process)['"]/, /from ['"](undici|axios|@google|@anthropic-ai)/, /\bWebSocket\b/];
    for (const file of await sourceFiles(SRC)) {
      const text = await readFile(file, 'utf8');
      for (const pattern of forbidden) assert.ok(!pattern.test(text), `${file} matches ${pattern}`);
    }
  });

  it('no source file reads environment variables (no API keys)', async () => {
    for (const file of await sourceFiles(SRC)) {
      assert.ok(!/process\.env/.test(await readFile(file, 'utf8')), file);
    }
  });

  it('the CLI only accepts the mock provider', async () => {
    const cli = await readFile(join(SRC, 'cli.ts'), 'utf8');
    assert.match(cli, /values\.provider !== 'mock'/);
  });

  it('depends only on the approved, pinned packages (R2: sharp; typecheck tools)', async () => {
    const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')) as Record<string, unknown>;
    assert.deepEqual(pkg['dependencies'], { sharp: '0.35.5' });
    assert.deepEqual(pkg['devDependencies'], { '@types/node': '22.20.1', typescript: '5.9.3' });
  });
});
