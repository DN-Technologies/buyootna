import { ExecutionContext, NotFoundException } from '@nestjs/common';

import { ReelsEnabledGuard } from '../reels-enabled.guard';
import { ReelsAvailabilityController } from '../reels.controller';
import { reelsEnabledFor, reelsOpenFor } from '../reels.switch';

describe('reelsEnabledFor', () => {
  it('is off by default, for guests and signed-in callers', () => {
    expect(reelsEnabledFor(undefined, {})).toBe(false);
    expect(reelsEnabledFor('u1', {})).toBe(false);
  });

  it('REELS_ENABLED=true opens it to everyone, guests included', () => {
    const env = { REELS_ENABLED: 'true' };
    expect(reelsEnabledFor(undefined, env)).toBe(true);
    expect(reelsEnabledFor('u1', env)).toBe(true);
  });

  it('only exactly "true" opens it', () => {
    expect(reelsEnabledFor('u1', { REELS_ENABLED: '1' })).toBe(false);
  });

  it('otherwise only the listed testers get in', () => {
    const env = { REELS_TESTER_USER_IDS: ' u1, u2 ' };
    expect(reelsEnabledFor('u2', env)).toBe(true);
    expect(reelsEnabledFor('u3', env)).toBe(false);
    expect(reelsEnabledFor(undefined, env)).toBe(false);
  });

  it('an empty list lets nobody in, even with an empty id', () => {
    expect(reelsEnabledFor('', { REELS_TESTER_USER_IDS: '' })).toBe(false);
  });
});

describe('reelsOpenFor (flag OR env)', () => {
  const saved = { ...process.env };
  afterEach(() => {
    process.env = { ...saved };
  });
  const flagsWith = (on: string[]) => ({
    isEnabled: jest.fn((key: string, userId: string | null) =>
      Promise.resolve(key === 'reels' && !!userId && on.includes(userId)),
    ),
  });

  it('the flag alone opens it', async () => {
    delete process.env.REELS_ENABLED;
    delete process.env.REELS_TESTER_USER_IDS;
    const flags = flagsWith(['u1']);
    await expect(reelsOpenFor(flags as never, 'u1')).resolves.toBe(true);
    await expect(reelsOpenFor(flags as never, 'u2')).resolves.toBe(false);
    await expect(reelsOpenFor(flags as never, undefined)).resolves.toBe(false);
  });

  it('the env switch still opens it with the flag off (nothing closes)', async () => {
    process.env.REELS_ENABLED = 'true';
    const flags = flagsWith([]);
    await expect(reelsOpenFor(flags as never, undefined)).resolves.toBe(true);
    expect(flags.isEnabled).not.toHaveBeenCalled();
  });
});

describe('the routes behind the switch', () => {
  const saved = { ...process.env };
  const contextFor = (user?: { userId: string }) =>
    ({
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    delete process.env.REELS_ENABLED;
    process.env.REELS_TESTER_USER_IDS = 'tester';
  });
  afterAll(() => {
    process.env = saved;
  });

  const flagsOff = { isEnabled: jest.fn().mockResolvedValue(false) };
  const flagsOn = { isEnabled: jest.fn().mockResolvedValue(true) };

  it('answer 404 to anyone the switch is off for', async () => {
    const guard = new ReelsEnabledGuard(flagsOff as never);
    await expect(guard.canActivate(contextFor())).rejects.toThrow(NotFoundException);
    await expect(
      guard.canActivate(contextFor({ userId: 'someone' })),
    ).rejects.toThrow(NotFoundException);
    await expect(guard.canActivate(contextFor({ userId: 'tester' }))).resolves.toBe(true);
  });

  it('the reels flag opens the routes too', async () => {
    const guard = new ReelsEnabledGuard(flagsOn as never);
    await expect(guard.canActivate(contextFor({ userId: 'someone' }))).resolves.toBe(true);
  });

  it('availability always answers', async () => {
    const controller = new ReelsAvailabilityController(flagsOff as never);
    await expect(controller.availability()).resolves.toEqual({ enabled: false });
    await expect(
      controller.availability({ userId: 'tester' } as never),
    ).resolves.toEqual({ enabled: true });
  });
});
