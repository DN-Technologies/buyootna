/**
 * Command line entry. Mock provider only: there is no code path that calls
 * a real API (Phase 4 restriction). Real providers get added, and enabled,
 * only after the owner approves real-provider testing.
 *
 *   node --experimental-strip-types src/cli.ts --provider mock \
 *     --manifest fixtures/manifest.jsonl --runs 3 --split all --out out/demo
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { FakeClock } from './core/clock.ts'
import { priceFor } from './core/pricing.ts'
import { PROMPT_VERSION, SYSTEM_PROMPT } from './core/prompt.ts'
import { parseManifest } from './dataset/manifest.ts'
import { prepareSynthetic } from './dataset/prepare.ts'
import { assignSplits, summarizeSplits } from './dataset/split.ts'
import { FIXTURE_SCRIPTS, fixtureTruth } from './dataset/synthetic-fixtures.ts'
import { buildReport } from './metrics/metrics.ts'
import { renderReport } from './metrics/report-markdown.ts'
import { MockProvider } from './providers/mock-provider.ts'
import { runEvaluation } from './runner/run-evaluation.ts'

const { values } = parseArgs({
  options: {
    provider: { type: 'string' },
    manifest: { type: 'string' },
    runs: { type: 'string', default: '3' },
    split: { type: 'string', default: 'test' },
    seed: { type: 'string', default: 'eval-v0' },
    out: { type: 'string', default: 'out/run' },
    'max-images': { type: 'string', default: '500' },
    'price-as': { type: 'string' },
    'price-date': {
      type: 'string',
      default: new Date().toISOString().slice(0, 10),
    },
  },
})

async function main(): Promise<void> {
  if (values.provider !== 'mock') {
    throw new Error(
      "Only --provider mock exists in Phase 4. Real providers need the owner's approval.",
    )
  }
  if (!values.manifest) throw new Error('--manifest is required')
  const split = values.split
  if (split !== 'dev' && split !== 'test' && split !== 'all')
    throw new Error('--split must be dev, test or all')

  const { entries, problems } = parseManifest(
    await readFile(values.manifest, 'utf8'),
  )
  if (problems.length > 0) {
    for (const p of problems)
      console.error(`manifest line ${p.line} ${p.id ?? ''}: ${p.message}`)
    throw new Error(`${problems.length} manifest problem(s); nothing was run`)
  }
  const withSplits = assignSplits(entries, values.seed)
  const selected =
    split === 'all' ? withSplits : withSplits.filter((e) => e.split === split)

  const clock = new FakeClock()
  const provider = new MockProvider({
    clock,
    truth: fixtureTruth(entries),
    scripts: FIXTURE_SCRIPTS,
  })
  const { meta, records } = await runEvaluation({
    provider,
    entries: selected,
    runs: Number(values.runs),
    systemPrompt: SYSTEM_PROMPT,
    promptVersion: PROMPT_VERSION,
    clock,
    prepare: prepareSynthetic,
    maxImages: Number(values['max-images']),
  })

  const price = values['price-as']
    ? priceFor(values['price-as'], values['price-date'])
    : null
  if (values['price-as'] && !price)
    throw new Error(
      `No price for ${values['price-as']} on ${values['price-date']}`,
    )
  const report = buildReport(selected, records, price)
  const markdown = renderReport(meta, report, summarizeSplits(selected), split)

  await mkdir(values.out, { recursive: true })
  // Private: includes raw model text. out/ is git-ignored
  await writeFile(
    join(values.out, 'results.jsonl'),
    records.map((r) => JSON.stringify(r)).join('\n') + '\n',
  )
  await writeFile(
    join(values.out, 'report.json'),
    JSON.stringify({ meta, report }, null, 2),
  )
  await writeFile(join(values.out, 'report.md'), markdown)
  console.log(markdown)
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
