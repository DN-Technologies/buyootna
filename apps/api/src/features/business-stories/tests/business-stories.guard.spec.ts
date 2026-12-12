import { ExecutionContext, NotFoundException } from '@nestjs/common';

import type { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import {
  BusinessStoriesGuard,
  ClientBookGuard,
} from '../business-stories.guard';

const contextFor = (user: unknown) =>
  ({
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  }) as unknown as ExecutionContext;

const flags = (on: boolean) => {
  const isEnabled = jest.fn().mockResolvedValue(on);
  return {
    flags: { isEnabled } as unknown as FeatureFlagsService,
    isEnabled,
  };
};

describe('BusinessStoriesGuard', () => {
  it('lets the caller in while the flag is on for it', async () => {
    const f = flags(true);
    await expect(
      new BusinessStoriesGuard(f.flags).canActivate(
        contextFor({ userId: 'u1', identityType: 'COMPANY' }),
      ),
    ).resolves.toBe(true);
    expect(f.isEnabled).toHaveBeenCalledWith('business-stories', 'u1');
  });

  it('answers 404 (not 403) while the flag is off', async () => {
    await expect(
      new BusinessStoriesGuard(flags(false).flags).canActivate(
        contextFor({ userId: 'u1', identityType: 'COMPANY' }),
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('answers 404 without a caller', async () => {
    await expect(
      new BusinessStoriesGuard(flags(true).flags).canActivate(
        contextFor(undefined),
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('ClientBookGuard', () => {
  it('always lets a company in, without reading the flag', async () => {
    const f = flags(false);
    await expect(
      new ClientBookGuard(f.flags).canActivate(
        contextFor({ userId: 'u1', identityType: 'COMPANY' }),
      ),
    ).resolves.toBe(true);
    expect(f.isEnabled).not.toHaveBeenCalled();
  });

  it('lets an office in only while the flag is on for it', async () => {
    await expect(
      new ClientBookGuard(flags(true).flags).canActivate(
        contextFor({ userId: 'u2', identityType: 'OFFICE' }),
      ),
    ).resolves.toBe(true);
    await expect(
      new ClientBookGuard(flags(false).flags).canActivate(
        contextFor({ userId: 'u2', identityType: 'OFFICE' }),
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('leaves an individual to the service (404 there, as before)', async () => {
    await expect(
      new ClientBookGuard(flags(false).flags).canActivate(
        contextFor({ userId: 'u3', identityType: 'INDIVIDUAL' }),
      ),
    ).resolves.toBe(true);
  });
});
