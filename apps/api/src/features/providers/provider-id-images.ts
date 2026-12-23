import { Logger } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import type { PrismaService } from '../../core/prisma/prisma.service';
import type { StorageService } from '../../core/storage/storage.service';

const logger = new Logger('ProviderIdImages');

/**
 * Deletes an account or a profile and, once that has happened, the civil ID
 * images of its provider checks (the rows cascade away; S3 doesn't). The
 * keys are read first, the files deleted after: a delete that fails leaves
 * the images, never rows pointing at nothing. Best effort: a file S3 keeps
 * is caught by the daily reconcile in production
 * (ProviderIdRetentionService).
 */
export async function withProviderIdImagesDeleted<T>(
  prisma: PrismaService,
  storage: StorageService,
  where: Prisma.ProviderIdentityCheckWhereInput,
  remove: () => Promise<T>,
): Promise<T> {
  const rows = await prisma.providerIdentityCheck.findMany({
    where,
    select: { frontKey: true, backKey: true, selfieKey: true },
  });
  const keys = rows.flatMap((r) =>
    [r.frontKey, r.backKey, r.selfieKey].filter((k): k is string => !!k),
  );
  const result = await remove();
  if (keys.length) {
    const { failed } = await storage.deleteKeysReporting(keys);
    if (failed.length) {
      logger.warn(
        `${failed.length} provider ID image(s) left for the daily reconcile`,
      );
    }
  }
  return result;
}
