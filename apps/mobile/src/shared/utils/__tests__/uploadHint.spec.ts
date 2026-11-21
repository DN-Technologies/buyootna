import { uploadFormatsHint } from '../uploadHint';

// QA: on one line it wrapped inside the brackets and showed «(ملف» alone
describe('uploadFormatsHint', () => {
  it('puts the formats and the size on their own lines, without brackets', () => {
    expect(uploadFormatsHint()).toBe(
      'الصيغ المدعومة: SVG, JPG, PNG\nبحد أقصى 10 ميجا لكل ملف',
    );
    expect(uploadFormatsHint()).not.toMatch(/[()]/);
  });

  it('names other formats where the picker takes them (a licence: PDF)', () => {
    expect(uploadFormatsHint('JPG, PNG, PDF')).toMatch(/^الصيغ المدعومة: JPG, PNG, PDF\n/);
  });
});
