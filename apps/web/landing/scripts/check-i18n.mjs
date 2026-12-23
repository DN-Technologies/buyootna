// Keeps the site's two languages in step; the build runs it first.
//  1. src/i18n/messages/ar and en have the same files and the same keys,
//     none empty, each pair with the same {{params}}.
//  2. Every message key the code names (t('home.title'), 'layout.nav.home')
//     exists.
//  3. The files listed in FINISHED have no Arabic left outside comments:
//     their text comes from the messages (data labels from src/i18n/terms).
//     Add a file here once it is translated. A line that must keep Arabic
//     (a value sent to the API, Arabic punctuation for the Arabic page)
//     says why with an `i18n-ok: <why>` comment.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = join(root, 'src')
const messagesDir = join(src, 'i18n/messages')

const FINISHED = [
  'app/[locale]/(site)/about/page.tsx',
  'app/[locale]/(site)/activity/page.tsx',
  'app/[locale]/(site)/ads/new/page.tsx',
  'app/[locale]/(site)/alerts/new/page.tsx',
  'app/[locale]/(site)/chats/page.tsx',
  'app/[locale]/(site)/companies/[id]/page.tsx',
  'app/[locale]/(site)/companies/page.tsx',
  'app/[locale]/(site)/contact/page.tsx',
  'app/[locale]/(site)/favorites/page.tsx',
  'app/[locale]/(site)/invoice/[token]/PrintButton.tsx',
  'app/[locale]/(site)/invoice/[token]/page.tsx',
  'app/[locale]/(site)/not-found.tsx',
  'app/[locale]/(site)/offices/[id]/page.tsx',
  'app/[locale]/(site)/offices/page.tsx',
  'app/[locale]/(site)/privacy/page.tsx',
  'app/[locale]/(site)/properties/[id]/page.tsx',
  'app/[locale]/(site)/properties/page.tsx',
  'app/[locale]/(site)/quotes/new/page.tsx',
  'app/[locale]/(site)/reels/[id]/page.tsx',
  'app/[locale]/(site)/refund-policy/page.tsx',
  'app/[locale]/(site)/terms/page.tsx',
  'app/[locale]/auth/forgot-password/page.tsx',
  'app/[locale]/auth/layout.tsx',
  'app/[locale]/auth/login/page.tsx',
  'app/[locale]/auth/signup/page.tsx',
  'app/[locale]/layout.tsx',
  'components/account/AdForm.tsx',
  'components/account/AlertForm.tsx',
  'components/account/QuoteForm.tsx',
  'components/account/RequireAccount.tsx',
  'components/auth/AccountTypeDialog.tsx',
  'components/auth/AuthTabs.tsx',
  'components/auth/BusinessSignup.tsx',
  'components/auth/IndividualSignup.tsx',
  'components/auth/OtpStep.tsx',
  'components/auth/ProfilePickerDialog.tsx',
  'components/auth/SignupLink.tsx',
  'components/auth/SuccessDialog.tsx',
  'components/auth/fields.tsx',
  'components/cards/CompanyCard.tsx',
  'components/cards/OfficeCard.tsx',
  'components/cards/PropertyCard.tsx',
  'components/forms/MapPickerField.tsx',
  'components/forms/controls.tsx',
  'components/home/CompaniesSection.tsx',
  'components/home/FilterPanels.tsx',
  'components/home/Hero.tsx',
  'components/home/JoinBanner.tsx',
  'components/home/LatestProperties.tsx',
  'components/home/ListWithUsBanner.tsx',
  'components/home/MobileAppPromo.tsx',
  'components/home/NextSteps.tsx',
  'components/home/OfficesSection.tsx',
  'components/home/PropertyTabsSection.tsx',
  'components/home/SearchFilter.tsx',
  'components/layout/AuthPromptDialog.tsx',
  'components/layout/GuestDrawer.tsx',
  'components/layout/GuestPrompt.tsx',
  'components/layout/LanguageSwitch.tsx',
  'components/layout/LegalDocument.tsx',
  'components/layout/ListingShell.tsx',
  'components/layout/NavPopovers.tsx',
  'components/layout/PageHeader.tsx',
  'components/layout/SiteFooter.tsx',
  'components/layout/SiteNav.tsx',
  'components/profile/ProviderProfile.tsx',
  'components/properties/ActiveFilters.tsx',
  'components/properties/PropertiesMap.tsx',
  'components/properties/PropertiesToolbar.tsx',
  'components/properties/PropertyFilters.tsx',
  'components/property/AdvertiserCard.tsx',
  'components/property/PropertyActions.tsx',
  'components/property/PropertyGallery.tsx',
  'components/property/StickySummary.tsx',
  'components/property/ViewCounter.tsx',
  'components/ui/AccountAction.tsx',
  'components/ui/Carousel.tsx',
  'components/ui/ListSearchBar.tsx',
  'components/ui/Modal.tsx',
  'components/ui/Pagination.tsx',
  'components/ui/SectionHeader.tsx',
  'components/ui/ShareButton.tsx',
  'lib/accountTypes.ts',
  'lib/propertySorts.ts',
]

const errors = []
const ARABIC = /[\u0600-\u06FF]/

function flatten(node, prefix = '', out = {}) {
  for (const [key, value] of Object.entries(node)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (value && typeof value === 'object') flatten(value, path, out)
    else out[path] = value
  }
  return out
}

const read = (lng) => {
  const all = {}
  for (const file of readdirSync(join(messagesDir, lng)).filter((f) => f.endsWith('.json'))) {
    const area = file.replace(/\.json$/, '')
    const body = JSON.parse(readFileSync(join(messagesDir, lng, file), 'utf8'))
    Object.assign(all, flatten(body, area))
  }
  return all
}
const ar = read('ar')
const en = read('en')
const params = (text) => [...String(text).matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort().join(',')

for (const key of Object.keys(ar)) {
  if (!(key in en)) errors.push(`en is missing ${key}`)
  if (typeof ar[key] !== 'string' || !ar[key].trim()) errors.push(`ar ${key} is empty or not text`)
}
for (const key of Object.keys(en)) {
  if (!(key in ar)) errors.push(`ar is missing ${key}`)
  else if (typeof en[key] !== 'string' || !en[key].trim()) errors.push(`en ${key} is empty or not text`)
  else if (params(ar[key]) !== params(en[key])) errors.push(`${key}: ar and en use different {{params}}`)
}

// The code's keys: t('area.key') and plain strings starting with an area
const areas = new Set(readdirSync(join(messagesDir, 'ar')).map((f) => f.replace(/\.json$/, '')))
const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : /\.tsx?$/.test(name) ? [path] : []
  })
const stripComments = (code) =>
  code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1')

for (const file of walk(src)) {
  if (file.startsWith(messagesDir)) continue
  const code = stripComments(readFileSync(file, 'utf8'))
  for (const match of code.matchAll(/['"`]([a-z][A-Za-z]*(?:\.[A-Za-z0-9_]+)+)['"`]/g)) {
    const key = match[1]
    if (!areas.has(key.split('.')[0])) continue
    if (!(key in ar)) errors.push(`${relative(src, file)}: no message ${key}`)
  }
}

for (const name of FINISHED) {
  const raw = readFileSync(join(src, name), 'utf8')
    .split('\n')
    .map((line) => (line.includes('i18n-ok:') ? '' : line))
    .join('\n')
  const code = stripComments(raw)
  code.split('\n').forEach((line, index) => {
    if (ARABIC.test(line)) errors.push(`${name}:${index + 1} still has Arabic: ${line.trim()}`)
  })
}

if (errors.length) {
  console.error(`✗ i18n check failed:\n  ${errors.join('\n  ')}`)
  process.exit(1)
}
console.log(`✓ i18n: ${Object.keys(ar).length} messages in ar and en, ${FINISHED.length} files translated`)
