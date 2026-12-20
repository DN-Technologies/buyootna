import { Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { IdentityType, Prisma } from '@prisma/client';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { currentClientBuild } from '../../../core/observability/request-context';
import { kuwaitDay } from './kuwait-day';

export const ACTIVITY_FLUSH_MS = 60_000;
// Rows per batched statement
const FLUSH_CHUNK = 500;
// A long database outage must not grow memory without end: past this many
// personas waiting, further top-ups are dropped (the day's row still exists)
export const MAX_PENDING = 50_000;

export interface ActivitySighting {
  userId: string;
  identityId: string;
  identityType: IdentityType;
  // Defaults to the current request's app build headers, if any
  platform?: string | null;
  appVersion?: string | null;
}

interface PendingRow {
  day: string;
  userId: string;
  identityId: string;
  identityType: IdentityType;
  firstAt: Date;
  lastAt: Date;
  requests: number;
  platform: string | null;
  appVersion: string | null;
}

/**
 * «النشاط اليومي»: one ActivityDay row per persona per Kuwait day, the
 * history behind DAU / WAU / MAU (super-admin plan, P0-5).
 *
 * Cheap on the hot path: `record()` is synchronous and never throws. The
 * first sighting of a persona on a Kuwait day (per API instance) writes its
 * row at once, fire-and-forget, as one INSERT … ON CONFLICT upsert; later
 * requests that day only bump an in-memory counter, and every instance
 * writes all its counters in one batched upsert a minute. So the database
 * sees at most one write per persona per day per instance, plus one
 * statement a minute. A failed write is logged and its numbers are retried
 * with the next batch; it never slows or fails the user's request.
 */
// The persona was deleted after its request (foreign key violation, 23503)
function isMissingPersona(error: unknown): boolean {
  const text = String((error as { message?: string })?.message ?? error);
  return text.includes('23503') || /foreign key/i.test(text);
}

@Injectable()
export class ActivityService implements OnApplicationShutdown {
  private readonly logger = new Logger(ActivityService.name);
  // identityId -> the Kuwait day its row was already written on this instance
  private readonly counted = new Map<string, string>();
  private countedDay = '';
  // "day|identityId" -> requests seen since the last write
  private pending = new Map<string, PendingRow>();
  // First-sighting writes not yet answered
  private readonly inFlight = new Set<Promise<unknown>>();

  constructor(private readonly prisma: PrismaService) {}

  /** An authenticated request or a chat-socket connect from this persona. */
  record(seen: ActivitySighting, now = new Date()): void {
    try {
      const day = kuwaitDay(now);
      if (day !== this.countedDay) {
        // A new Kuwait day: everyone counts again
        this.counted.clear();
        this.countedDay = day;
      }
      const client = currentClientBuild();
      const row: PendingRow = {
        day,
        userId: seen.userId,
        identityId: seen.identityId,
        identityType: seen.identityType,
        firstAt: now,
        lastAt: now,
        requests: 1,
        platform: seen.platform ?? client?.platform ?? null,
        appVersion: seen.appVersion ?? client?.appVersion ?? null,
      };

      if (this.counted.get(seen.identityId) === day) {
        this.addPending(row);
        return;
      }
      this.counted.set(seen.identityId, day);
      const write = this.upsert([row])
        .catch((error) => {
          this.logger.warn(
            `Could not save today's activity row: ${String(error)}`,
          );
          // The next batch tries again, unless the persona is gone
          if (!isMissingPersona(error)) this.addPending(row);
        })
        .finally(() => this.inFlight.delete(write));
      this.inFlight.add(write);
    } catch (error) {
      this.logger.warn(`Activity not recorded: ${String(error)}`);
    }
  }

  /** Writes the counters gathered since the last flush (one statement per 500). */
  @Interval(ACTIVITY_FLUSH_MS)
  async flush(): Promise<void> {
    // First sightings still being written (their failures land in pending)
    if (this.inFlight.size) await Promise.all([...this.inFlight]);
    if (!this.pending.size) return;
    const batch = [...this.pending.values()];
    this.pending = new Map();
    for (let i = 0; i < batch.length; i += FLUSH_CHUNK) {
      const chunk = batch.slice(i, i + FLUSH_CHUNK);
      try {
        await this.upsert(chunk);
      } catch (error) {
        this.logger.warn(
          `Could not save ${chunk.length} activity rows: ${String(error)}`,
        );
        if (!isMissingPersona(error)) {
          // e.g. the database is unreachable: keep them for the next batch
          chunk.forEach((row) => this.addPending(row));
          continue;
        }
        // A persona deleted since its request fails the whole statement:
        // write the others one by one and drop only the missing ones
        if (chunk.length === 1) continue;
        for (const row of chunk) {
          await this.upsert([row]).catch((rowError) => {
            if (!isMissingPersona(rowError)) this.addPending(row);
          });
        }
      }
    }
  }

  async onApplicationShutdown(): Promise<void> {
    await this.flush();
  }

  private addPending(row: PendingRow) {
    const key = `${row.day}|${row.identityId}`;
    const waiting = this.pending.get(key);
    if (!waiting) {
      if (this.pending.size >= MAX_PENDING) return;
      this.pending.set(key, { ...row });
      return;
    }
    waiting.requests += row.requests;
    if (row.firstAt < waiting.firstAt) waiting.firstAt = row.firstAt;
    if (row.lastAt > waiting.lastAt) waiting.lastAt = row.lastAt;
    waiting.platform = row.platform ?? waiting.platform;
    waiting.appVersion = row.appVersion ?? waiting.appVersion;
  }

  /**
   * One INSERT … ON CONFLICT for these rows: a new row is created, an
   * existing one keeps its earliest firstAt and latest lastAt, adds the
   * requests, and keeps its platform/version unless a newer one is known.
   * Safe from several instances at once.
   */
  private upsert(rows: PendingRow[]) {
    const values = rows.map(
      (r) =>
        Prisma.sql`(${r.day}::date, ${r.identityId}, ${r.userId}, ${r.identityType}::"IdentityType", ${r.firstAt}, ${r.lastAt}, ${r.requests}, ${r.platform}, ${r.appVersion})`,
    );
    return this.prisma.$executeRaw(Prisma.sql`
      INSERT INTO "ActivityDay"
        ("day", "identityId", "userId", "identityType", "firstAt", "lastAt", "requests", "platform", "appVersion")
      VALUES ${Prisma.join(values)}
      ON CONFLICT ("identityId", "day") DO UPDATE SET
        "firstAt" = LEAST("ActivityDay"."firstAt", EXCLUDED."firstAt"),
        "lastAt" = GREATEST("ActivityDay"."lastAt", EXCLUDED."lastAt"),
        "requests" = "ActivityDay"."requests" + EXCLUDED."requests",
        "platform" = COALESCE(EXCLUDED."platform", "ActivityDay"."platform"),
        "appVersion" = COALESCE(EXCLUDED."appVersion", "ActivityDay"."appVersion")`);
  }
}
