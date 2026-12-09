import fs from 'fs';
import path from 'path';

// react-native-svg on iOS files each SVG mask under its id
// (RNSVGSvgView defineMask: setObject:forKey:). A mask with no id crashes
// the app the moment it draws: «طلبك قيد المراجعة» closed the app on
// 2026-12-08 because the «تفاصيل طلب التوثيق» clock badge had a mask without one.
const SRC = path.resolve(__dirname, '../../../..');

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name === 'node_modules' ? [] : sourceFiles(full);
    }
    return /\.(tsx?|svg)$/.test(entry.name) && full !== __filename
      ? [full]
      : [];
  });
}

describe('SVG masks', () => {
  it('every <mask> in the app has an id', () => {
    const missing = sourceFiles(SRC).flatMap((file) =>
      (fs.readFileSync(file, 'utf8').match(/<mask\b[^>]*>/g) ?? [])
        .filter((tag) => !/\bid=/.test(tag))
        .map((tag) => `${path.relative(SRC, file)}: ${tag}`),
    );
    expect(missing).toEqual([]);
  });
});
