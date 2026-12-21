/**
 * @jest-environment node
 */
/* eslint-disable @typescript-eslint/no-require-imports */
import { Linter } from 'eslint';

// The direction rules CI runs (pnpm --filter buyootna lint:rtl)
const rtlRules = require('../eslint.rtl-rule');
const parser = require('@typescript-eslint/parser');

const FILE = 'src/shared/components/Sample.tsx';

function errors(code: string, file = FILE): number {
  const messages = new Linter({ configType: 'flat' }).verify(
    code,
    [
      {
        files: ['**/*.{ts,tsx}'],
        languageOptions: { parser, parserOptions: { ecmaFeatures: { jsx: true } } },
      },
      ...rtlRules,
    ],
    { filename: file },
  );
  // A parse failure would otherwise count as a caught mistake
  expect(messages.filter((m) => m.fatal)).toEqual([]);
  return messages.filter((m) => m.ruleId === 'no-restricted-syntax').length;
}

describe('fixed writingDirection', () => {
  it.each([
    ['inline', `<Text style={{ writingDirection: 'rtl' }} />`],
    ['double quotes', `<Text style={{ writingDirection: "rtl" }} />`],
    ['in an input', `<TextInput style={{ writingDirection: 'rtl' }} />`],
    ['a constant', `const RTL = { writingDirection: 'rtl' as const };`],
    ['an as const object', `const RTL = { writingDirection: 'rtl' } as const;`],
    ['one side of a choice', `const A = { writingDirection: x ? 'rtl' : 'ltr' };`],
  ])('rejects %s', (_, code) => {
    expect(errors(code)).toBe(1);
  });

  it.each([
    ['the shared styles', `<Text style={{ ...TEXT_DIR, color }} />`],
    ['left-to-right text (a price, a phone number)', `<Text style={{ writingDirection: 'ltr' }} />`],
    [
      'an explained exception',
      `// eslint-disable-next-line no-restricted-syntax -- rtl-ok: always Arabic\nconst A = { writingDirection: 'rtl' };`,
    ],
  ])('allows %s', (_, code) => {
    expect(errors(code)).toBe(0);
  });

  it('leaves tests and, for now, reels alone', () => {
    const code = `const RTL = { writingDirection: 'rtl' };`;
    expect(errors(code, 'src/shared/__tests__/Sample.spec.tsx')).toBe(0);
    expect(errors(code, 'src/features/reels/components/Sample.tsx')).toBe(0);
  });
});

describe('right alignment', () => {
  it.each([
    ['a style', `<Text style={{ textAlign: 'right' }} />`, FILE],
    ['a class', `<Text className="flex-1 text-right" />`, FILE],
    ['a class in reels', `<Text className="text-right" />`, 'src/features/reels/Sample.tsx'],
  ])('still rejects %s on text', (_, code, file) => {
    expect(errors(code, file)).toBe(1);
  });

  it('still allows it on an input', () => {
    expect(errors(`<TextInput className="text-right" style={{ textAlign: 'right' }} />`)).toBe(0);
  });
});
