import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { IdentityType, Prisma } from '@prisma/client';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import { kuwaitDay } from '../activity/kuwait-day';
import { PLATFORMS, checkEvent, isUuid } from './analytics-catalogue';

export const ANALYTICS_FLAG = 'analytics-events';
export const MAX_EVENTS_PER_BATCH = 50;
// Batches one caller (account, else install, else IP) may send a minute
export const BATCHES_PER_MINUTE = 30;
// The phone's clock is trusted for the day only within this much
const MAX_SKEW_MS = 24 * 3600_000;
const SHORT = /^[0-9A-Za-z._+-]{1,24}$/;

export interface IngestCaller {
  userId?: string;
  identityId?: string;
  identityType?: IdentityType;
  ip?: string;
}

export interface IngestBatch {
  anonId: string;
  platform?: string;
  appVersion?: string;
  runtime?: string;
  events: unknown[];
}

export interface IngestResult {
  // Kept (a retried event already stored counts as kept)
  accepted: number;
  rejected: { index: number; reason: string }[];
  // false while the analytics-events flag is off for this caller
  enabled: boolean;
}

const short = (v: unknown) =>
  typeof v === 'string' && SHORT.test(v) ? v : null;

/**
 * POST /analytics/events (super-admin plan P2-1): checks each event against
 * the catalogue, stores the good ones in one INSERT … ON CONFLICT DO NOTHING
 * (a retried batch is harmless), and links the install's anonId to the
 * signed-in account the first time (never re-pointed).
 */
@Injectable()
export class AnalyticsEventsService {
  private readonly windows = new Map<
    string,
    { start: number; count: number }
  >();

  constructor(
    private readonly prisma: PrismaService,
    private readonly flags: FeatureFlagsService,
  ) {}

  async ingest(
    caller: IngestCaller,
    batch: IngestBatch,
    now = new Date(),
  ): Promise<IngestResult> {
    this.limit(
      caller.userId ?? batch.anonId ?? caller.ip ?? 'unknown',
      now.getTime(),
    );
    if (!(await this.flags.isEnabled(ANALYTICS_FLAG, caller.userId ?? null)))
      return { accepted: 0, rejected: [], enabled: false };

    const platform = PLATFORMS.find((p) => p === batch.platform) ?? null;
    const appVersion = short(batch.appVersion);
    const runtime = short(batch.runtime);
    const rows: Prisma.AnalyticsEventCreateManyInput[] = [];
    const rejected: IngestResult['rejected'] = [];

    batch.events.forEach((raw, index) => {
      const e = (raw ?? {}) as Record<string, unknown>;
      if (!isUuid(e.eventId))
        return rejected.push({ index, reason: 'bad_event_id' });
      if (
        e.sessionId !== undefined &&
        e.sessionId !== null &&
        !isUuid(e.sessionId)
      )
        return rejected.push({ index, reason: 'bad_session_id' });
      const occurredAt =
        typeof e.occurredAt === 'string' ? new Date(e.occurredAt) : null;
      if (!occurredAt || Number.isNaN(occurredAt.getTime()))
        return rejected.push({ index, reason: 'bad_time' });
      const checked = checkEvent(
        typeof e.name === 'string' ? e.name : '',
        e.props,
      );
      if (!checked.ok) return rejected.push({ index, reason: checked.reason });

      const skewed =
        Math.abs(occurredAt.getTime() - now.getTime()) > MAX_SKEW_MS;
      rows.push({
        eventId: e.eventId.toLowerCase(),
        day: new Date(`${kuwaitDay(skewed ? now : occurredAt)}T00:00:00Z`),
        name: e.name as string,
        occurredAt: skewed ? now : occurredAt,
        receivedAt: now,
        anonId: batch.anonId.toLowerCase(),
        userId: caller.userId ?? null,
        identityId: caller.identityId ?? null,
        identityType: caller.identityType ?? null,
        sessionId:
          typeof e.sessionId === 'string' ? e.sessionId.toLowerCase() : null,
        platform,
        appVersion,
        runtime,
        props: checked.props,
      });
      return undefined;
    });

    if (rows.length > 0)
      await this.prisma.analyticsEvent.createMany({
        data: rows,
        skipDuplicates: true,
      });
    if (caller.userId)
      await this.prisma.anonLink.createMany({
        data: [{ anonId: batch.anonId.toLowerCase(), userId: caller.userId }],
        skipDuplicates: true,
      });
    return { accepted: rows.length, rejected, enabled: true };
  }

  /** A fixed one-minute window per caller, in this process. */
  private limit(key: string, now: number) {
    const w = this.windows.get(key);
    if (!w || now - w.start >= 60_000) {
      this.windows.set(key, { start: now, count: 1 });
      if (this.windows.size > 50_000) this.sweep(now);
      return;
    }
    w.count++;
    if (w.count > BATCHES_PER_MINUTE)
      throw new HttpException(
        'عدد كبير من الطلبات، حاول بعد دقيقة',
        HttpStatus.TOO_MANY_REQUESTS,
      );
  }

  private sweep(now: number) {
    for (const [k, w] of this.windows)
      if (now - w.start >= 60_000) this.windows.delete(k);
  }
}
