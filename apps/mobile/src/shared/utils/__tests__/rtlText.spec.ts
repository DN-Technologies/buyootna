function load(language: 'ar' | 'en'): typeof import('../rtlText') {
  jest.resetModules();
  jest.doMock('@/shared/i18n/language', () => ({ language }));
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('../rtlText');
}

describe('in Arabic', () => {
  const s = load('ar');

  it('writes everything right to left, exactly as before English', () => {
    expect(s.LAYOUT_DIR).toBe('rtl');
    expect(s.TEXT_DIR).toEqual({ writingDirection: 'rtl' });
    expect(s.CONTENT_TEXT).toEqual({ writingDirection: 'rtl' });
    expect(s.RTL_TEXT).toEqual({ writingDirection: 'rtl', textAlign: 'auto' });
  });

  it('starts inputs on the right', () => {
    expect(s.INPUT_ALIGN).toBe('right');
    expect(s.INPUT_ALIGN_CLASS).toBe('text-right');
    expect(s.INPUT_DIR).toEqual({ writingDirection: 'rtl', textAlign: 'right' });
  });

  it('points back to the right and forward to the left', () => {
    expect(s.BACK_CHEVRON).toBe('chevron-right');
    expect(s.BACK_ARROW).toBe('arrow-right');
    expect(s.FORWARD_CHEVRON).toBe('chevron-left');
    expect(s.FORWARD_MARK).toBe('‹');
    expect(s.FORWARD_ARROW).toBe('←');
    expect(s.MIRROR_IN_RTL).toEqual({ transform: [{ scaleX: -1 }] });
    expect(s.MIRROR_IN_LTR).toEqual({});
  });
});

describe('in English', () => {
  const s = load('en');

  it('writes its own text left to right', () => {
    expect(s.LAYOUT_DIR).toBe('ltr');
    expect(s.TEXT_DIR).toEqual({ writingDirection: 'ltr' });
    expect(s.RTL_TEXT).toEqual({ writingDirection: 'ltr', textAlign: 'auto' });
  });

  it("lets people's text read in its own direction, from the line's start", () => {
    expect(s.CONTENT_TEXT).toEqual({ writingDirection: 'auto', textAlign: 'left' });
  });

  it('starts inputs on the left', () => {
    expect(s.INPUT_ALIGN).toBe('left');
    expect(s.INPUT_ALIGN_CLASS).toBe('text-left');
    expect(s.INPUT_DIR).toEqual({ writingDirection: 'auto', textAlign: 'left' });
  });

  it('points back to the left and forward to the right', () => {
    expect(s.BACK_CHEVRON).toBe('chevron-left');
    expect(s.BACK_ARROW).toBe('arrow-left');
    expect(s.FORWARD_CHEVRON).toBe('chevron-right');
    expect(s.FORWARD_MARK).toBe('›');
    expect(s.FORWARD_ARROW).toBe('→');
    expect(s.MIRROR_IN_RTL).toEqual({});
    expect(s.MIRROR_IN_LTR).toEqual({ transform: [{ scaleX: -1 }] });
  });
});
