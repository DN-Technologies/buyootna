// Builds src/i18n/terms/en.json: the English of the Arabic terms the site
// shows as data (areas, property categories, specialties and services).
// The mobile app already translates them, so the site takes the same words
// from its JSON (same keys in ar/ and en/), plus src/i18n/terms/extra.en.json
// for the few the app doesn't have. Run after the app's lists change:
//   node apps/web/landing/scripts/sync-terms.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const app = join(here, '../../../mobile/src/shared/i18n')
const out = join(here, '../src/i18n/terms')
const FILES = ['locations', 'propertyCategories', 'serviceCatalog']

const terms = {}
const walk = (ar, en) => {
  if (ar && typeof ar === 'object') {
    for (const key of Object.keys(ar)) if (en && key in en) walk(ar[key], en[key])
  } else if (typeof ar === 'string' && typeof en === 'string' && !ar.includes('{{')) {
    terms[ar.trim()] ??= en.trim()
  }
}
for (const file of FILES) {
  const read = (lng) => JSON.parse(readFileSync(join(app, lng, `${file}.json`), 'utf8'))
  walk(read('ar'), read('en'))
}
Object.assign(terms, JSON.parse(readFileSync(join(out, 'extra.en.json'), 'utf8')))

const sorted = Object.fromEntries(Object.entries(terms).sort(([a], [b]) => a.localeCompare(b, 'ar')))
writeFileSync(join(out, 'en.json'), `${JSON.stringify(sorted, null, 2)}\n`)
console.log(`✓ ${Object.keys(sorted).length} terms`)
