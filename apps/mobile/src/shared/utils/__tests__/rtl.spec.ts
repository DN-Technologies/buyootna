let reloadAsync: jest.Mock;
let allowRTL: jest.Mock;
let forceRTL: jest.Mock;
let isRTL: boolean;
const devReload = jest.fn();
let saveLanguage: jest.Mock;
let rtl: typeof import('../rtl');

function loadFresh() {
  jest.resetModules();
  reloadAsync = jest.fn().mockResolvedValue(undefined);
  allowRTL = jest.fn();
  forceRTL = jest.fn();
  saveLanguage = jest.fn();
  jest.doMock('@/shared/i18n/language', () => ({ language: 'ar', saveLanguage }));
  jest.doMock('expo-updates', () => ({ reloadAsync }));
  jest.doMock('react-native', () => ({
    DevSettings: { reload: devReload },
    I18nManager: {
      get isRTL() {
        return isRTL;
      },
      allowRTL,
      forceRTL,
    },
  }));
  rtl = require('../rtl');
}

describe('ensureDirection', () => {
  beforeEach(() => {
    isRTL = false;
    loadFresh();
  });

  it('persists the RTL flags and reloads once on a fresh LTR boot', () => {
    rtl.ensureDirection();

    expect(allowRTL).toHaveBeenCalledWith(true);
    expect(forceRTL).toHaveBeenCalledWith(true);
    expect(reloadAsync).toHaveBeenCalledTimes(1);
  });

  it('does nothing when the app already boots RTL', () => {
    isRTL = true;
    loadFresh();

    rtl.ensureDirection();

    expect(allowRTL).not.toHaveBeenCalled();
    expect(forceRTL).not.toHaveBeenCalled();
    expect(reloadAsync).not.toHaveBeenCalled();
  });

  it('never reloads twice within the same JS context', () => {
    rtl.ensureDirection();
    rtl.ensureDirection();

    expect(reloadAsync).toHaveBeenCalledTimes(1);
  });

  it('boots clean after the reload (flags persisted, no second reload)', () => {
    rtl.ensureDirection();

    // Simulates the post-reload JS context: fresh module state, and the
    // persisted flags now report isRTL = true from the native side.
    isRTL = true;
    loadFresh();
    rtl.ensureDirection();

    expect(reloadAsync).not.toHaveBeenCalled();
  });

  it('lays English out LTR: clears both flags and reloads once', () => {
    isRTL = true;
    loadFresh();

    rtl.ensureDirection('en');

    // allowRTL too, or a phone set to Arabic would still lay out RTL
    expect(allowRTL).toHaveBeenCalledWith(false);
    expect(forceRTL).toHaveBeenCalledWith(false);
    expect(reloadAsync).toHaveBeenCalledTimes(1);
  });

  it('does nothing when English already boots LTR', () => {
    rtl.ensureDirection('en');

    expect(forceRTL).not.toHaveBeenCalled();
    expect(reloadAsync).not.toHaveBeenCalled();
  });
});

describe('switchLanguage', () => {
  const dev = globalThis as unknown as { __DEV__: boolean };
  beforeEach(() => {
    isRTL = true;
    loadFresh();
    dev.__DEV__ = false;
  });
  afterEach(() => {
    dev.__DEV__ = true;
  });

  it('saves the language and its direction, then restarts', async () => {
    await rtl.switchLanguage('en');

    expect(saveLanguage).toHaveBeenCalledWith('en');
    expect(forceRTL).toHaveBeenCalledWith(false);
    expect(reloadAsync).toHaveBeenCalledTimes(1);
  });

  it('changes nothing when the choice could not be saved', async () => {
    saveLanguage.mockImplementation(() => {
      throw new Error('disk full');
    });

    await expect(rtl.switchLanguage('en')).rejects.toThrow('disk full');

    expect(forceRTL).not.toHaveBeenCalled();
    expect(reloadAsync).not.toHaveBeenCalled();
  });
});
