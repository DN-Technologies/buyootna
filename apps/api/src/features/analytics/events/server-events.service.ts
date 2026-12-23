import { createHash, randomUUID } from 'crypto';
import { Injectable, Logger } from '@nestjs/common';
import { IdentityType } from '@prisma/client';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import { kuwaitDay } from '../activity/kuwait-day';
import { checkProps } from './analytics-catalogue';
import { ANALYTICS_FLAG } from './analytics-events.service';
import { SERVER_EVENTS, ServerEventName } from './server-events-catalogue';

export interface EventActor {
  userId?: string | null;
  identityId?: string | null;
  identityType?: IdentityType | null;
}

export interface RecordOptions {
  // The same key on the same Kuwait day is stored once (per viewer per ad,
  // per invoice per result…)
  onceKey?: string;
  now?: Date;
}

// Keys already written today, kept so a repeat costs no query
const SEEN_MAX = 50_000;

/** A UUID made from a text, so the same text gives the same event id. */
export function eventIdOf(text: string): string {
  const h = createHash('sha256').update(text).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/**
 * Product events the API writes itself (super-admin plan P2-2), into the
 * same AnalyticsEvent table as the app's, behind the same flag
 * (analytics-events, for the account concerned; off for it means nothing is
 * written). record() never throws and never waits: the request that caused
 * the event is not slowed and cannot fail because of it.
 */
@Injectable()
export class ServerEventsService {
  private readonly logger = new Logger(ServerEventsService.name);
  private readonly pending = new Set<Promise<void>>();
  private seen = new Set<string>();
  private seenDay = '';

  constructor(
    private readonly prisma: PrismaService,
    private readonly flags: FeatureFlagsService,
  ) {}

  record(
    name: ServerEventName,
    props: Record<string, unknown>,
    actor: EventActor = {},
    options: RecordOptions = {},
  ): void {
    const work = this.write(name, props, actor, options).catch((error) => {
      this.logger.warn(`Event ${name} not stored: ${error}`);
    });
    this.pending.add(work);
    void work.finally(() => this.pending.delete(work));
  }

  /** Tests and shutdown: waits for the events still being written. */
  async settled(): Promise<void> {
    while (this.pending.size > 0) await Promise.all([...this.pending]);
  }

  async onApplicationShutdown() {
    await this.settled();
  }

  private async write(
    name: ServerEventName,
    props: Record<string, unknown>,
    actor: EventActor,
    options: RecordOptions,
  ) {
    const userId = actor.userId ?? null;
    if (!(await this.flags.isEnabled(ANALYTICS_FLAG, userId))) return;
    const checked = checkProps(SERVER_EVENTS[name], props);
    if (!checked.ok) {
      this.logger.warn(`Event ${name} refused: ${checked.reason}`);
      return;
    }
    const now = options.now ?? new Date();
    const day = kuwaitDay(now);
    let eventId: string = randomUUID();
    if (options.onceKey) {
      const key = `${name}|${options.onceKey}|${day}`;
      if (this.seenDay !== day || this.seen.size >= SEEN_MAX) {
        this.seen = new Set();
        this.seenDay = day;
      }
      if (this.seen.has(key)) return;
      this.seen.add(key);
      eventId = eventIdOf(key);
    }
    await this.prisma.analyticsEvent.createMany({
      data: [
        {
          eventId,
          day: new Date(`${day}T00:00:00Z`),
          name,
          occurredAt: now,
          receivedAt: now,
          anonId: null,
          userId,
          identityId: actor.identityId ?? null,
          identityType: actor.identityType ?? null,
          props: checked.props,
        },
      ],
      // The same onceKey from another restart of the API, or a deleted
      // account's id, must not fail anything
      skipDuplicates: true,
    });
  }
}
