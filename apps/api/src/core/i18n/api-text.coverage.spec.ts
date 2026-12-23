import * as fs from 'fs';
import * as path from 'path';
import * as ts from 'typescript';

import { loadLanguage } from './api-text';

/**
 * In a finished folder, every Arabic message the API throws or answers with
 * is in src/i18n/ar (so an English app gets it in English). A message is the
 * text in `new …Exception(…)`, a `message:` property, a `…MESSAGE` /
 * `…Message` / `…_ERRORS` / `…_TEXT` constant or an `invalid(…)` detail; values in it are matched
 * as {{…}}. Data (types, places), API docs and push, email and SMS text are
 * not messages and are left alone. A message that must stay Arabic takes
 * `// i18n-ok: <why>` on its line or the line above.
 */
const FINISHED = [
  'common/utils',
  'core/dto',
  'core/guards',
  'core/otp-rate-limiter',
  'core/storage',
  'core/twilio',
  'core/utils',
  'core/validators',
  'media',
  'features/auth',
  'features/devices',
  'features/identities',
  'features/recovery',
  'features/users',
  // 5b
  'features/alerts',
  'features/blocks',
  'features/favorites',
  'features/map',
  'features/properties',
  'features/reports',
  'features/reviews',
  'features/saved-locations',
  'features/search',
  // 5c
  'features/company',
  'features/company-clients',
  'features/company-subscriptions',
  'features/notifications',
  'features/office',
  'features/payments',
  'features/plans',
  'features/providers',
  'features/service-invoices',
  // 5d
  'features/chat',
  'features/stories',
  // Business stories (new messages there need their English too)
  'features/business-stories',
];

const SRC = path.join(__dirname, '..', '..');
const ARABIC = /[\u0621-\u064A]/;
const HOLE = '\u0000';

function files(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory())
      return /^(__tests__|node_modules)$/.test(entry.name) ? [] : files(full);
    return /\.ts$/.test(entry.name) &&
      !/\.(spec|e2e-spec|test)\.ts$/.test(entry.name)
      ? [full]
      : [];
  });
}

// The text with its values as holes: `a ${x} b`, 'a ' + x + ' b' -> «a \0 b»
function shape(node: ts.Node): string | null {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node))
    return node.text;
  if (ts.isTemplateExpression(node)) {
    return [
      node.head.text,
      ...node.templateSpans.map((s) => HOLE + s.literal.text),
    ].join('');
  }
  if (
    ts.isBinaryExpression(node) &&
    node.operatorToken.kind === ts.SyntaxKind.PlusToken
  ) {
    return (shape(node.left) ?? HOLE) + (shape(node.right) ?? HOLE);
  }
  if (ts.isParenthesizedExpression(node)) return shape(node.expression);
  return null;
}

function isMessage(node: ts.Node): boolean {
  for (let at: ts.Node | undefined = node.parent; at; at = at.parent) {
    if (ts.isNewExpression(at))
      return /Exception$/.test(at.expression.getText());
    if (ts.isPropertyAssignment(at) && at.name.getText() === 'message')
      return true;
    if (ts.isVariableDeclaration(at))
      return /(MESSAGE|Message|_ERRORS|_TEXT)$/.test(at.name.getText());
    if (ts.isCallExpression(at)) return at.expression.getText() === 'invalid';
    if (ts.isStatement(at) || ts.isDecorator(at)) return false;
  }
  return false;
}

describe('API messages in finished folders', () => {
  const ar = loadLanguage(path.join(SRC, 'i18n', 'ar'));
  const known = new Set(
    Object.values(ar).map((v) => v.replace(/\{\{\s*\w+\s*\}\}/g, HOLE)),
  );

  it('all have their English', () => {
    const missing: string[] = [];
    for (const folder of FINISHED) {
      for (const file of files(path.join(SRC, folder))) {
        const sf = ts.createSourceFile(
          file,
          fs.readFileSync(file, 'utf8'),
          ts.ScriptTarget.Latest,
          true,
        );
        const lines = sf.text.split('\n');
        const visit = (node: ts.Node) => {
          const text = shape(node);
          // The whole of a + chain or template, once
          if (
            text !== null &&
            !(
              node.parent &&
              shape(node.parent) !== null &&
              ts.isBinaryExpression(node.parent)
            )
          ) {
            if (ARABIC.test(text) && isMessage(node)) {
              const line = sf.getLineAndCharacterOfPosition(
                node.getStart(sf),
              ).line;
              const ok = [lines[line], lines[line - 1]].some((l) =>
                l?.includes('i18n-ok'),
              );
              if (!ok && !known.has(text.trim())) {
                missing.push(
                  `${path.relative(SRC, file)}:${line + 1}  ${text.replace(/\0/g, '${…}')}`,
                );
              }
            }
            return;
          }
          ts.forEachChild(node, visit);
        };
        visit(sf);
      }
    }
    expect(missing).toEqual([]);
  });
});
