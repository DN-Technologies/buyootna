#!/usr/bin/env node
// Checks the app's text against src/shared/i18n (docs/ai/architecture.md,
// "Languages"). CI: pnpm --filter buyootna lint:i18n
//
// 1. In a finished folder, Arabic outside the ar/*.json files fails: a
//    string, a template string or JSX text. A stored or sent value (a
//    specialty, a request type) stays Arabic with `// i18n-ok: <why>` on its
//    line or the line above.
// 2. t() takes a written-out English key, «feature.group.name», whose first
//    part is the file: ar/<feature>.json and en/<feature>.json. A context
//    reads «…_<context>», a count «…_one» / «…_other».
// 3. Every key has its Arabic: missing, the screen would show the key.
// 4. Every key has its English: missing, English shows the Arabic.
// 5. Every Arabic entry is used; every English entry has an Arabic one, with
//    the same {{values}}.
// 6. ar/ and en/ have the same files, all loaded in i18n/resources.ts.
//
// --missing prints the keys without English as JSON, with their Arabic, to
// draft them.
//
// A folder is added to FINISHED when its feature has been through phase 4.

const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const I18N = path.join(SRC, 'shared/i18n');

const FINISHED = [
  'src/shared/utils',
  // Phase 4, slice 2: sign-in, sign-up, recovery and adding a profile
  'src/features/auth',
  'src/app/(auth)',
  // Phase 4, slice 3: the individual's screens
  'src/app/(individual)',
  'src/features/individual',
  // Phase 4, slice 4: the office's screens and the business menu/profile
  'src/app/(office)',
  'src/app/office',
  'src/app/office-governorate',
  'src/features/office',
  'src/features/business-more',
  'src/features/business-edit-profile',
  // Phase 4, slice 5: the company's screens
  'src/app/(company)',
  'src/app/company',
  'src/features/company',
  'src/features/stories',
  'src/features/business-stories',
  // Phase 4, slice 6a: chat, checkout, the work hub and the app's own screens
  'src/shared/components/chat',
  'src/shared/components/business-hub',
  'src/shared/components/profile',
  'src/features/checkout',
  'src/shared/api',
  'src/shared/store',
  'src/shared/navigation',
  'src/app/_layout.tsx',
  'src/app/index.tsx',
  'src/app/chat',
  'src/app/stories',
  'src/app/checkout.tsx',
  'src/app/payment-callback.tsx',
  'src/app/property',
  'src/app/profile',
  'src/app/search',
  'src/app/edit-listing',
  'src/app/map.tsx',
  'src/app/(provider)',
  // Phase 4, slice 6e: the services catalogue (its Arabic is saved values)
  'src/shared/data',
  // Phase 4, slice 6d: clients, service invoices, providers
  'src/features/company-clients',
  'src/features/service-invoices',
  'src/features/providers',
  // Phase 4, slice 6c: shared components and hooks
  'src/shared/hooks',
  ...[
    'add-alert',
    'add-listing',
    'auth',
    'avatar-pill',
    'company',
    'edit-listing',
    'environment',
    'feedback',
    'filters',
    'forms',
    'launch',
    'map',
    'media',
    'navigation',
    'office',
    'profile',
    'property',
    'pulse',
    'report',
    'search',
    'skeletons',
    'ui',
  ].map((folder) => `src/shared/components/${folder}`),
];

// Inside a finished folder, but not finished yet or not app text
const NOT_FINISHED = [
  // Later slices of phase 4
  'src/shared/components/reels',
  'src/shared/utils/invoicePdf',
  'src/shared/utils/serviceInvoicePdf.ts',
  'src/shared/utils/invoiceExportHelper.ts',
  // Data: Arabic names stored and sent as they are, shown through
  // placeName() / categoryName() (phase 3)
  'src/shared/utils/data',
  'src/shared/data',
  // The map's Arabic address, tidied before it is saved
  'src/shared/utils/placeAddress.ts',
  // Sample reviews, people's own words (not used)
  'src/shared/components/profile/types.ts',
];

// Looked up by the stored value, t(`serviceCatalog.${key}`): not "unused"
const LOOKED_UP = ['serviceCatalog', 'locations', 'propertyCategories'];

// Arabic letters; Arabic-Indic digits alone are not text
const ARABIC = /[\u0621-\u064A\u066E-\u06D3\u06FA-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
const KEY = /^[a-z][a-zA-Z0-9]*(\.[a-z][a-zA-Z0-9]*)+$/;
const PLURAL = /_(zero|one|two|few|many|other)$/;

const rel = (file) => path.relative(ROOT, file).split(path.sep).join('/');
const under = (file, dirs) => dirs.some((d) => file === d || file.startsWith(`${d}/`));

function sourceFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== '__tests__' && entry.name !== 'node_modules') sourceFiles(full, out);
    } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.(spec|test)\.tsx?$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

const errors = [];
const used = new Map(); // key (with its context) -> where
const usedPlural = new Set(); // keys used with a count

function report(sf, node, message) {
  const { line, character } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
  errors.push(`${rel(sf.fileName)}:${line + 1}:${character + 1}  ${message}`);
}

const isT = (node) =>
  ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 't';

const literalText = (node) =>
  node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) ? node.text : null;

function prop(obj, name) {
  if (!obj || !ts.isObjectLiteralExpression(obj)) return undefined;
  return obj.properties.find(
    (p) =>
      (ts.isPropertyAssignment(p) || ts.isShorthandPropertyAssignment(p)) &&
      p.name &&
      (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) &&
      p.name.text === name,
  );
}

function recordT(sf, call) {
  const arg = call.arguments[0];
  const key = literalText(arg);
  if (key === null) {
    // A data name looked up by its stored value
    const head = arg && ts.isTemplateExpression(arg) ? arg.head.text : '';
    if (!LOOKED_UP.some((ns) => head.startsWith(`${ns}.`))) {
      report(sf, call, 't() takes a written-out key, so it can be checked');
    }
    return;
  }
  if (!KEY.test(key)) {
    report(sf, call, `not a key: «${key.slice(0, 50)}» (feature.group.name, in English)`);
    return;
  }
  const options = call.arguments[1];
  const context = prop(options, 'context');
  let full = key;
  if (context) {
    const value = ts.isPropertyAssignment(context) ? literalText(context.initializer) : null;
    if (value === null) {
      report(sf, call, 'a context is a plain string, so its key can be checked');
      return;
    }
    full = `${key}_${value}`;
  }
  const where = `${rel(sf.fileName)}:${sf.getLineAndCharacterOfPosition(call.getStart(sf)).line + 1}`;
  if (!used.has(full)) used.set(full, where);
  if (prop(options, 'count')) usedPlural.add(full);
}

function allowed(sf, node) {
  const lines = sf.text.split('\n');
  const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
  return [lines[line], lines[line - 1]].some((l) => l && l.includes('i18n-ok'));
}

function checkFile(file) {
  const sf = ts.createSourceFile(
    file,
    fs.readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const name = rel(file);
  const finished = under(name, FINISHED) && !under(name, NOT_FINISHED);

  const visit = (node) => {
    if (isT(node)) recordT(sf, node);
    // A type ('الفاتورة' | 'كشف الفواتير') is never shown
    if (ts.isLiteralTypeNode(node)) return;
    if (finished) {
      const text =
        ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isJsxText(node)
          ? node.text
          : ts.isTemplateExpression(node)
            ? [node.head, ...node.templateSpans.map((span) => span.literal)].map((l) => l.text).join('')
            : null;
      if (text !== null && ARABIC.test(text) && !allowed(sf, node)) {
        report(sf, node, `Arabic outside ar/*.json: ${text.trim().slice(0, 60)}`);
        return;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
}

sourceFiles(SRC).forEach(checkFile);

// The text files, as { "feature.group.name": value } per language
function flatten(obj, prefix, out) {
  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === 'object') flatten(v, `${prefix}${k}.`, out);
    else out.set(`${prefix}${k}`, v);
  }
  return out;
}
const texts = {};
const files = {};
const resources = fs.readFileSync(path.join(I18N, 'resources.ts'), 'utf8');
for (const lng of ['ar', 'en']) {
  texts[lng] = new Map();
  files[lng] = fs.readdirSync(path.join(I18N, lng)).filter((f) => f.endsWith('.json')).sort();
  for (const file of files[lng]) {
    const feature = file.replace(/\.json$/, '');
    flatten(JSON.parse(fs.readFileSync(path.join(I18N, lng, file), 'utf8')), `${feature}.`, texts[lng]);
    if (!resources.includes(`'./${lng}/${file}'`)) {
      errors.push(`${lng}/${file} is not loaded in i18n/resources.ts`);
    }
  }
}
for (const file of files.ar.filter((f) => !files.en.includes(f))) errors.push(`en/${file} is missing`);
for (const file of files.en.filter((f) => !files.ar.includes(f))) errors.push(`en/${file} has no ar/${file}`);

const { ar, en } = texts;
const missing = {};
for (const [key, where] of used) {
  const forms = usedPlural.has(key) ? [`${key}_one`, `${key}_other`] : [key];
  const arabicKey = usedPlural.has(key) ? `${key}_other` : key;
  if (!ar.has(arabicKey)) errors.push(`${where}  no Arabic for «${arabicKey}»`);
  for (const form of forms.filter((f) => !en.has(f))) {
    errors.push(`${where}  no English for «${form}»`);
    missing[form] = ar.get(form) ?? ar.get(arabicKey) ?? '';
  }
}

if (process.argv.includes('--missing')) {
  console.log(JSON.stringify(missing, null, 2));
  process.exit(0);
}

// A plural form's key without its suffix, when it is used with a count
const base = (key) => {
  const stripped = key.replace(PLURAL, '');
  return stripped !== key && usedPlural.has(stripped) ? stripped : key;
};
const lookedUp = (key) => LOOKED_UP.includes(key.split('.')[0]);
const values = (s) =>
  [...String(s).matchAll(/{{\s*(\w+)\s*}}/g)]
    .map((m) => m[1])
    .filter((v) => v !== 'count')
    .sort()
    .join(', ');

for (const key of ar.keys()) {
  if (!lookedUp(key) && !used.has(base(key))) errors.push(`ar: «${key}» is not used by any t()`);
}
for (const [key, value] of en) {
  const arabic = ar.has(key)
    ? ar.get(key)
    : base(key) !== key
      ? ar.get(`${base(key)}_other`)
      : undefined;
  if (arabic === undefined) {
    errors.push(`en: «${key}» has no Arabic`);
    continue;
  }
  // A count may be left out of the words ("an hour ago")
  if (values(arabic) !== values(value)) {
    errors.push(`en: «${key}» has {{${values(value)}}}, its Arabic {{${values(arabic)}}}`);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\nlint:i18n: ${errors.length} problem(s)`);
  process.exit(1);
}
console.log(
  `lint:i18n: ${used.size} keys used, ${ar.size} Arabic and ${en.size} English entries, all good`,
);
