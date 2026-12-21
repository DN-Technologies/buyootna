import { SetMetadata } from '@nestjs/common';
import type { AdminPermission } from './admin-permissions';

export const ADMIN_PERMISSION_KEY = 'admin:permission';
export const ADMIN_SELF_KEY = 'admin:self';

/**
 * The permission an /admin route needs. Checked on the server by
 * AdminPermissionsGuard (inside AdminApi()); the portal only hides what an
 * admin can't use. Several keys: any one of them is enough.
 */
export const RequirePermission = (
  ...keys: [AdminPermission, ...AdminPermission[]]
) => SetMetadata(ADMIN_PERMISSION_KEY, keys);

/**
 * A route every admin may call about themselves (GET /admin/me). The only
 * way for an /admin route to have no permission, and it's explicit.
 */
export const AdminSelf = () => SetMetadata(ADMIN_SELF_KEY, true);
