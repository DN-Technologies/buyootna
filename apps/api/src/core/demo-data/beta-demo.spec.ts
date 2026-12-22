import { assertDevelopment } from './beta-demo';

// Production has real users: the Beta demo data never goes there
describe('beta-demo', () => {
  it('runs only on the development server', () => {
    expect(() => assertDevelopment({ APP_ENV: 'production' })).toThrow(
      /only on the development server/,
    );
    expect(() => assertDevelopment({})).toThrow(/got unset/);
    expect(() => assertDevelopment({ APP_ENV: 'development' })).not.toThrow();
  });
});
