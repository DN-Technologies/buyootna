#!/usr/bin/env node
// Checks the app's text against src/shared/i18n (docs/ai/architecture.md,
// "Languages"). CI: pnpm --filter buyootna lint:i18n
//
// 1. In a finished folder, Arabic outside t('…') fails: a string, a template
//    string or JSX text. A stored or sent value (a specialty, a request type)
//    stays Arabic with `// i18n-ok: <why>` on its line or the line above.
// 2. Every t('…') in the app has its English in en/*.json: «…_context» for
//    a context, «…_one» and «…_other» for a count.
// 3. Every English entry is used, and has the same {{values}} as its Arabic.
//
// --missing prints the texts without English as JSON, to draft them.
//
// A folder is added to FINISHED when its feature has been through phase 4.

const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const I18N = path.join(SRC, 'shared/i18n');

const FINISHED = ['src/shared/utils'];

// Inside a finished folder, but not finished yet or not app text
const NOT_FINISHED = [
  // Later slices of phase 4
  'src/shared/components/chat',
  'src/shared/components/stories',
  'src/shared/components/reels',
  'src/shared/utils/invoicePdf',
  'src/shared/utils/serviceInvoicePdf.ts',
  'src/shared/utils/invoiceExportHelper.ts',
  // Data: Arabic names stored and sent as they are, shown through
  // placeName() / categoryName() (phase 3)
  'src/shared/utils/data',
  // The map's Arabic address, tidied before it is saved
  'src/shared/utils/placeAddress.ts',
];

// Looked up with a value, t(value), rather than written out: not "unused"
const LOOKED_UP = ['serviceCatalog.json', 'locations.json', 'propertyCategories.json'];

// Arabic letters; Arabic-Indic digits alone are not text
const ARABIC = /[\u0621-\u064A\u066E-\u06D3\u06FA-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
const PLURAL_SUFFIXES = ['zero', 'one', 'two', 'few', 'many', 'other'];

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
const used = new Map(); // key (with its context) -> { where, arabic }
const usedPlural = new Set(); // keys used with a count

function report(sf, node, message) {
  const { line, character } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
  errors.push(`${rel(sf.fileName)}:${line + 1}:${character + 1}  ${message}`);
}

function isT(node) {
  return ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 't';
}

function literalText(node) {
  return node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node))
    ? node.text
    : null;
}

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
  const key = literalText(call.arguments[0]);
  if (key === null) {
    if (call.arguments[0] && ARABIC.test(call.arguments[0].getText(sf))) {
      report(sf, call, 't() takes the Arabic as a plain string, with {{values}} as its second argument');
    }
    return;
  }
  const options = call.arguments[1];
  const context = prop(options, 'context');
  let full = key;
  if (context) {
    const value = ts.isPropertyAssignment(context) ? literalText(context.initializer) : null;
    if (value === null) {
      report(sf, call, 'a context is a plain string, so its English can be checked');
      return;
    }
    full = `${key}_${value}`;
  }
  const where = `${rel(sf.fileName)}:${sf.getLineAndCharacterOfPosition(call.getStart(sf)).line + 1}`;
  if (!used.has(full)) used.set(full, { where, arabic: key });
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

  const visit = (node, inT) => {
    if (isT(node)) {
      recordT(sf, node);
      // Only the text itself is the key; its values are checked like any code
      node.arguments.slice(1).forEach((arg) => visit(arg, false));
      return;
    }
    // A type ('الفاتورة' | 'كشف الفواتير') is never shown
    if (ts.isLiteralTypeNode(node)) return;
    if (finished && !inT) {
      const text =
        ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isJsxText(node)
          ? node.text
          : ts.isTemplateExpression(node)
            ? [node.head, ...node.templateSpans.map((span) => span.literal)].map((l) => l.text).join('')
            : null;
      if (text !== null && ARABIC.test(text) && !allowed(sf, node)) {
        report(sf, node, `Arabic outside t(): ${text.trim().slice(0, 60)}`);
        return;
      }
    }
    ts.forEachChild(node, (child) => visit(child, inT));
  };
  visit(sf, false);
}

sourceFiles(SRC).forEach(checkFile);

// English entries
const enDir = path.join(I18N, 'en');
const english = new Map(); // key -> { value, file }
for (const file of fs.readdirSync(enDir).filter((f) => f.endsWith('.json'))) {
  const entries = JSON.parse(fs.readFileSync(path.join(enDir, file), 'utf8'));
  for (const [key, value] of Object.entries(entries)) {
    const other = english.get(key);
    if (other && other.value !== value) {
      errors.push(`en/${file}: «${key}» is also in en/${other.file} with another English`);
    }
    english.set(key, { value, file });
  }
  const index = fs.readFileSync(path.join(I18N, 'index.ts'), 'utf8');
  if (!index.includes(`./en/${file}`)) errors.push(`en/${file} is not loaded in i18n/index.ts`);
}
const arPlurals = JSON.parse(fs.readFileSync(path.join(I18N, 'ar/plurals.json'), 'utf8'));

const values = (s) => [...String(s).matchAll(/{{\s*(\w+)\s*}}/g)].map((m) => m[1]).sort().join(',');

const missing = {};
for (const [key, { where }] of used) {
  const forms = usedPlural.has(key) ? [`${key}_one`, `${key}_other`] : [key];
  for (const form of forms.filter((f) => !english.has(f))) {
    errors.push(`${where}  no English for «${form}»`);
    missing[form] = '';
  }
}

// --missing: the texts without English, as JSON to draft them in en/*.json
if (process.argv.includes('--missing')) {
  console.log(JSON.stringify(missing, null, 2));
  process.exit(0);
}

const base = (key) => {
  const m = key.match(new RegExp(`^(.*)_(${PLURAL_SUFFIXES.join('|')})$`));
  return m && usedPlural.has(m[1]) ? m[1] : key;
};

for (const [key, { value, file }] of english) {
  if (!LOOKED_UP.includes(file) && !used.has(base(key))) {
    errors.push(`en/${file}: «${key}» is not used by any t()`);
    continue;
  }
  // The English has the Arabic's {{values}}; a count may be left out ("an ad")
  const arabic = used.has(base(key)) ? used.get(base(key)).arabic : key;
  const want = values(arabic).split(',').filter((v) => v && v !== 'count');
  const have = values(value).split(',').filter((v) => v && v !== 'count');
  if (want.join(',') !== have.join(',')) {
    errors.push(`en/${file}: «${key}» has {{${have.join(', ')}}}, its Arabic {{${want.join(', ')}}}`);
  }
}

for (const key of Object.keys(arPlurals)) {
  if (!used.has(base(key))) errors.push(`ar/plurals.json: «${key}» is not used by any t()`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\nlint:i18n: ${errors.length} problem(s)`);
  process.exit(1);
}
console.log(`lint:i18n: ${used.size} texts, ${english.size} English entries, all good`);
