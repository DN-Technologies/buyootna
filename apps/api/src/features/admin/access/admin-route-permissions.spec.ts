import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { Controller, Get } from '@nestjs/common';
import {
  GUARDS_METADATA,
  METHOD_METADATA,
  PATH_METADATA,
} from '@nestjs/common/constants';
import { AdminApi } from '../controllers/admin-api.decorator';
import { isAdminPermission } from './admin-permissions';
import { AdminPermissionsGuard } from './admin-permissions.guard';
import {
  ADMIN_PERMISSION_KEY,
  ADMIN_SELF_KEY,
  RequirePermission,
} from './require-permission.decorator';

type Ctor = abstract new (...args: never[]) => unknown;

const SRC = join(__dirname, '..', '..', '..');

function controllerFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return controllerFiles(path);
    return name.endsWith('.controller.ts') ? [path] : [];
  });
}

/** Every problem with one controller class: a missing guard, or a route without a permission. */
function problemsOf(ctor: Ctor): string[] {
  const path: unknown = Reflect.getMetadata(PATH_METADATA, ctor);
  const paths = Array.isArray(path) ? path : [path];
  if (!paths.some((p) => typeof p === 'string' && /^\/?admin(\/|$)/.test(p)))
    return [];

  const problems: string[] = [];
  const guards =
    (Reflect.getMetadata(GUARDS_METADATA, ctor) as unknown[] | undefined) ?? [];
  if (!guards.includes(AdminPermissionsGuard)) {
    problems.push(`${ctor.name}: no AdminPermissionsGuard (use @AdminApi())`);
  }
  const proto = ctor.prototype as Record<string, unknown>;
  for (const name of Object.getOwnPropertyNames(proto)) {
    const handler = proto[name];
    if (name === 'constructor' || typeof handler !== 'function') continue;
    if (Reflect.getMetadata(METHOD_METADATA, handler) === undefined) continue;
    const keys: unknown = Reflect.getMetadata(ADMIN_PERMISSION_KEY, handler);
    const self: unknown = Reflect.getMetadata(ADMIN_SELF_KEY, handler);
    if (self === true) continue;
    if (!Array.isArray(keys) || keys.length === 0) {
      problems.push(`${ctor.name}.${name}: no @RequirePermission`);
    } else if (
      !keys.every((k) => typeof k === 'string' && isAdminPermission(k))
    ) {
      problems.push(
        `${ctor.name}.${name}: unknown permission ${JSON.stringify(keys)}`,
      );
    }
  }
  return problems;
}

function isCtor(value: unknown): value is Ctor {
  return typeof value === 'function' && 'prototype' in value;
}

describe('every /admin route names a permission', () => {
  let adminControllers: Ctor[] = [];

  // Every *.controller.ts under src, so a new admin controller anywhere is checked
  beforeAll(() => {
    const modules = controllerFiles(SRC).map(
      // A file list found at run time; Jest runs CommonJS, where import() of
      // a path needs --experimental-vm-modules
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      (file) => require(file) as Record<string, unknown>,
    );
    adminControllers = modules
      .flatMap((m) => Object.values(m).filter(isCtor))
      .filter((c) => {
        const path: unknown = Reflect.getMetadata(PATH_METADATA, c);
        return typeof path === 'string' && /^\/?admin(\/|$)/.test(path);
      });
  });

  it('finds the admin controllers (the scan itself works)', () => {
    const names = adminControllers.map((c) => c.name);
    expect(names).toEqual(
      expect.arrayContaining([
        'AdminDashboardController',
        'AdminUsersController',
        'AdminModerationController',
        'AdminUserProfileController',
        'AdminBillingController',
        'AdminFeatureFlagsController',
        'AdminAccessController',
        'AdminAuditController',
      ]),
    );
  });

  it('has a permission on each route, and the permissions guard on each controller', () => {
    const problems = adminControllers.flatMap(problemsOf);
    expect(problems).toEqual([]);
  });

  it('would catch a route that forgets its permission', () => {
    @AdminApi()
    class ForgetfulController {
      @Get('tagged')
      @RequirePermission('users.view')
      tagged() {}

      @Get('untagged')
      untagged() {}
    }
    @Controller('admin')
    class NoGuardController {
      @Get('x')
      @RequirePermission('users.view')
      x() {}
    }
    expect(problemsOf(ForgetfulController)).toEqual([
      'ForgetfulController.untagged: no @RequirePermission',
    ]);
    expect(problemsOf(NoGuardController)).toEqual([
      'NoGuardController: no AdminPermissionsGuard (use @AdminApi())',
    ]);
  });
});
