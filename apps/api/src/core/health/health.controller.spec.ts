import { HealthController } from './health.controller';

describe('HealthController', () => {
  const env = { ...process.env };
  const res = () => ({ status: jest.fn(), setHeader: jest.fn() });

  afterEach(() => {
    process.env = { ...env };
  });

  it('reports ok, the commit and production by default', async () => {
    process.env.GIT_SHA = 'abc1234';
    delete process.env.APP_ENV;
    const prisma = { $queryRaw: jest.fn().mockResolvedValue([1]) };
    const r = res();
    const body = await new HealthController(prisma as never).check(r as never);
    expect(body).toEqual({
      status: 'ok',
      environment: 'production',
      commit: 'abc1234',
      database: 'up',
    });
    expect(r.status).not.toHaveBeenCalled();
  });

  it('answers 503 when the database is unreachable', async () => {
    process.env.APP_ENV = 'development';
    const prisma = { $queryRaw: jest.fn().mockRejectedValue(new Error('x')) };
    const r = res();
    const body = await new HealthController(prisma as never).check(r as never);
    expect(body).toMatchObject({
      status: 'degraded',
      environment: 'development',
      database: 'down',
    });
    expect(r.status).toHaveBeenCalledWith(503);
  });
});
