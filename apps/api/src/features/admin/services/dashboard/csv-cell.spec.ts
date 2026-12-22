import { csvCell, safeCsvText } from './csv-cell';

describe('csvCell', () => {
  it.each([
    ['=1+1', "'=1+1"],
    ['+cmd|x', "'+cmd|x"],
    ['-2+3', "'-2+3"],
    ['@SUM(A1)', "'@SUM(A1)"],
    ['\t=1', "'\t=1"],
    ['\r=1', "'\r=1"],
  ])('%j opens as text', (input, out) => {
    expect(safeCsvText(input)).toBe(out);
  });

  it.each(['+96599993333', '-5', '1,250.5', '965 9999 3333', 'فهد', 'a=b'])(
    '%j stays as it is',
    (input) => {
      expect(safeCsvText(input)).toBe(input);
    },
  );

  it('quotes, doubles quotes, and leaves empty for null', () => {
    expect(csvCell('a "b"')).toBe('"a ""b"""');
    expect(csvCell(null)).toBe('""');
    expect(csvCell(undefined)).toBe('""');
    expect(csvCell(3)).toBe('"3"');
  });
});
