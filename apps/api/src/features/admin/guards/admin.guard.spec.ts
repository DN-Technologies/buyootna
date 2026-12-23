import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AdminGuard } from './admin.guard';
import {
  ADMIN_PORTAL_ENTRY_KEY,
  ADMIN_TWO_STEP_SETUP_KEY,
} from '../access/two-step/admin-portal';

function ctx(user: unknown, meta: Record<string, boolean> = {}) {
  const handler = () => undefined;
  for (const [k, v] of Object.entries(meta))
    Reflect.defineMetadata(k, v, handler);
  return {
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
    getHandler: () => handler,
    getClass: () => class {},
  } as unknown as ExecutionContext;
}

const adminUser = (adminPortal?: { twoStep: boolean }) => ({
  userId: 'a',
  user: { isAdmin: true },
  ...(adminPortal ? { adminPortal } : {}),
});

describe('AdminGuard', () => {
  const guard = new AdminGuard(new Reflector());
  afterEach(() => {
    delete process.env.ADMIN_TWO_STEP_REQUIRED_FROM;
    delete process.env.ADMIN_PORTAL_SESSION_REQUIRED;
  });

  it('refuses a non-admin', () => {
    expect(() => guard.canActivate(ctx({ user: { isAdmin: false } }))).toThrow(
      'هذا الحساب لا يملك صلاحية الوصول إلى لوحة التحكم',
    );
  });

  it("refuses the app's token on /admin routes (401 ADMIN_SESSION_REQUIRED)", () => {
    try {
      guard.canActivate(ctx(adminUser()));
      throw new Error('passed');
    } catch (e) {
      expect((e as { getStatus: () => number }).getStatus()).toBe(401);
      expect((e as { getResponse: () => unknown }).getResponse()).toMatchObject(
        {
          code: 'ADMIN_SESSION_REQUIRED',
        },
      );
    }
  });

  it("takes the app's token on the session route only", () => {
    expect(
      guard.canActivate(ctx(adminUser(), { [ADMIN_PORTAL_ENTRY_KEY]: true })),
    ).toBe(true);
  });

  it('lets a portal token without 2-step through while 2-step is optional', () => {
    expect(guard.canActivate(ctx(adminUser({ twoStep: false })))).toBe(true);
    process.env.ADMIN_TWO_STEP_REQUIRED_FROM = '2999-01-01';
    expect(guard.canActivate(ctx(adminUser({ twoStep: false })))).toBe(true);
  });

  it('once required, only set-up routes take a token without 2-step', () => {
    process.env.ADMIN_TWO_STEP_REQUIRED_FROM = '2020-01-01';
    expect(() => guard.canActivate(ctx(adminUser({ twoStep: false })))).toThrow(
      'فعّل التحقق بخطوتين للمتابعة إلى لوحة التحكم',
    );
    expect(
      guard.canActivate(
        ctx(adminUser({ twoStep: false }), {
          [ADMIN_TWO_STEP_SETUP_KEY]: true,
        }),
      ),
    ).toBe(true);
    expect(guard.canActivate(ctx(adminUser({ twoStep: true })))).toBe(true);
  });

  it('ADMIN_PORTAL_SESSION_REQUIRED=false lets the app token in, as before', () => {
    process.env.ADMIN_PORTAL_SESSION_REQUIRED = 'false';
    expect(guard.canActivate(ctx(adminUser()))).toBe(true);
  });
});
