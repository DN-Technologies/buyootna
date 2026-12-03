import { appEnv, mayMessage } from './app-env';

describe('app-env', () => {
  const env = { ...process.env };
  afterEach(() => {
    process.env = { ...env };
  });

  it('is production unless APP_ENV says development', () => {
    delete process.env.APP_ENV;
    expect(appEnv()).toBe('production');
    process.env.APP_ENV = 'staging';
    expect(appEnv()).toBe('production');
    process.env.APP_ENV = ' Development ';
    expect(appEnv()).toBe('development');
  });

  it('messages everyone in production, allowlist ignored', () => {
    delete process.env.APP_ENV;
    process.env.MESSAGING_ALLOWLIST = '+96511111111';
    expect(mayMessage('+96599887766')).toBe(true);
    expect(mayMessage('someone@example.com')).toBe(true);
  });

  it('messages only the allowlist on the development server', () => {
    process.env.APP_ENV = 'development';
    process.env.MESSAGING_ALLOWLIST = '+965 9988-7766, QA@Buyootna.com';
    expect(mayMessage('+96599887766')).toBe(true);
    expect(mayMessage('qa@buyootna.com')).toBe(true);
    expect(mayMessage('+96511111111')).toBe(false);
    expect(mayMessage('client@example.com')).toBe(false);
  });

  it('messages nobody on development with no allowlist', () => {
    process.env.APP_ENV = 'development';
    delete process.env.MESSAGING_ALLOWLIST;
    expect(mayMessage('+96599887766')).toBe(false);
  });
});
