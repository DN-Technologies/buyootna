import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { kuwaitDay } from './kuwait-day';

// How long daily activity is kept: the plan's 25 months (owner decision D8,
// still open, so provisional: change it here if the owner picks otherwise)
export const ACTIVITY_RETENTION_MONTHS = 25;

/** The first Kuwait day still kept: today's date, 25 months earlier. */
export function activityCutoffDay(now: Date): string {
  const [y, m, d] = kuwaitDay(now).split('-').map(Number);
  // Day 31 in a 30-day month rolls into the next: a cutoff a day later at
  // most, never one that deletes too much
  return new Date(Date.UTC(y, m - 1 - ACTIVITY_RETENTION_MONTHS, d))
    .toISOString()
    .slice(0, 10);
}

/**
 * Nightly, 04:30 Kuwait (next to the other cleanup jobs): deletes daily
 * activity rows older than the retention period. A plain DELETE of rows
 * past a date, so it is safe when several API instances run it at once.
 */
@Injectable()
export class ActivityRetentionService {
  private readonly logger = new Logger(ActivityRetentionService.name);

  constructor(private readonly prisma: PrismaService) {}

  @Cron('30 4 * * *', { name: 'activity-retention', timeZone: 'Asia/Kuwait' })
  async prune(now = new Date()): Promise<number> {
    try {
      const cutoff = activityCutoffDay(now);
      const { count } = await this.prisma.activityDay.deleteMany({
        where: { day: { lt: new Date(`${cutoff}T00:00:00Z`) } },
      });
      if (count)
        this.logger.log(`Deleted ${count} activity rows before ${cutoff}`);
      return count;
    } catch (error) {
      this.logger.error('Activity retention failed', error as Error);
      return 0;
    }
  }
}
