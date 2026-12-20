import type { Prisma } from '@prisma/client';

import { notBlockedUserWhere } from '../../blocks/block.rules';

/**
 * The accounts a business's private story can reach: active, not the
 * business's own, and no block either way with it. The audience is made of
 * them, and the matching insights count only them.
 */
export function reachableUserWhere(
  businessUserId: string,
): Prisma.UserWhereInput {
  return {
    id: { not: businessUserId },
    isDisabled: false,
    isBlocked: false,
    ...notBlockedUserWhere(businessUserId),
  };
}
