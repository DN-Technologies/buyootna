import { Injectable, Logger, Optional } from '@nestjs/common';
import { apiText } from '../i18n/api-text';
import { PrismaService } from '../prisma/prisma.service';
import { BadgeService } from './badge.service';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
// Expo accepts at most 100 messages per request
const BATCH_SIZE = 100;

import { upperCode } from '../../features/analytics/events/server-events-catalogue';
import { ServerEventsService } from '../../features/analytics/events/server-events.service';

export interface PushMessage {
  title: string;
  body: string;
  data?: Record<string, unknown>;
  // A bundled sound file name (iOS plays 'default' if the build lacks it)
  sound?: string;
  // Android notification channel (posted to the fallback one if missing)
  channelId?: string;
}

interface ExpoPushTicket {
  status: 'ok' | 'error';
  message?: string;
  details?: { error?: string };
}

/**
 * Sends push notifications through Expo's push service to the Expo push
 * tokens the app registers per session (Session.pushToken). Never throws:
 * push is best-effort on top of the in-app notification.
 */
@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly badges: BadgeService,
    @Optional() private readonly events?: ServerEventsService,
  ) {}

  async sendToTokens(tokens: string[], message: PushMessage): Promise<void> {
    const unique = [...new Set(tokens.filter(Boolean))];
    const english = new Set<string>();
    const badges = await this.badgesFor(unique, english);
    for (let i = 0; i < unique.length; i += BATCH_SIZE) {
      await this.sendBatch(
        unique.slice(i, i + BATCH_SIZE),
        message,
        badges,
        english,
      );
    }
  }

  /**
   * The push in English for a device whose app is in English
   * (Session.language): the API's own Arabic texts are looked up in
   * src/i18n (core/i18n/api-text.ts); names and typed text stay as they are.
   */
  private inEnglish(message: PushMessage): PushMessage {
    const text = apiText();
    return {
      ...message,
      title: text.toEnglish(message.title),
      body: text.toEnglish(message.body),
    };
  }

  /**
   * The app-icon number for each device: what its account / active persona
   * hasn't read (counted after the notification being pushed was saved).
   * Best effort: a device without a count just keeps its current number.
   */
  private async badgesFor(
    tokens: string[],
    // Filled with the tokens of devices whose app is in English
    english: Set<string> = new Set(),
  ): Promise<Map<string, number>> {
    const result = new Map<string, number>();
    try {
      const sessions = await this.prisma.session.findMany({
        where: { pushToken: { in: tokens }, isActive: true },
        select: {
          pushToken: true,
          userId: true,
          activeIdentityId: true,
          language: true,
        },
      });
      const counts = new Map<string, number>();
      for (const s of sessions) {
        if (!s.pushToken) continue;
        if (s.language === 'en') english.add(s.pushToken);
        const key = `${s.userId}:${s.activeIdentityId ?? ''}`;
        if (!counts.has(key)) {
          const { count } = await this.badges.countFor(
            s.userId,
            s.activeIdentityId,
          );
          counts.set(key, count);
        }
        result.set(s.pushToken, counts.get(key)!);
      }
    } catch (error) {
      this.logger.warn(`Badge count failed: ${error}`);
    }
    return result;
  }

  /** push_sent / push_failed, one row per batch and error code. */
  private recordResults(
    message: PushMessage,
    sent: number,
    failures: ExpoPushTicket[],
  ) {
    if (!this.events) return;
    const type = upperCode(message.data?.type);
    if (sent > 0) this.events.record('push_sent', { type, count: sent });
    const byCode = new Map<string, number>();
    for (const f of failures) {
      const code = (f.details?.error ?? 'Unknown').replace(
        /[^A-Za-z0-9_]/g,
        '',
      );
      byCode.set(code || 'Unknown', (byCode.get(code || 'Unknown') ?? 0) + 1);
    }
    for (const [errorCode, count] of byCode)
      this.events.record('push_failed', { type, errorCode, count });
  }

  private async sendBatch(
    tokens: string[],
    message: PushMessage,
    badges: Map<string, number> = new Map(),
    english: Set<string> = new Set(),
  ) {
    const translated = english.size ? this.inEnglish(message) : message;
    try {
      const response = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          ...(process.env.EXPO_ACCESS_TOKEN
            ? { Authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` }
            : {}),
        },
        body: JSON.stringify(
          tokens.map((to) => ({
            to,
            title: english.has(to) ? translated.title : message.title,
            body: english.has(to) ? translated.body : message.body,
            data: message.data ?? {},
            sound: message.sound ?? 'default',
            ...(badges.has(to) ? { badge: badges.get(to) } : {}),
            ...(message.channelId ? { channelId: message.channelId } : {}),
          })),
        ),
      });

      if (!response.ok) {
        this.logger.warn(`Expo push request failed: HTTP ${response.status}`);
        return;
      }

      const { data: tickets = [] } = (await response.json()) as {
        data?: ExpoPushTicket[];
      };

      // Tickets come back in message order. A token Expo says is no longer
      // registered (app uninstalled / permission revoked) is cleared so it
      // isn't retried on every alert.
      const deadTokens = tokens.filter(
        (_, i) => tickets[i]?.details?.error === 'DeviceNotRegistered',
      );
      if (deadTokens.length > 0) {
        await this.prisma.session.updateMany({
          where: { pushToken: { in: deadTokens } },
          data: { pushToken: null },
        });
      }

      const failures = tickets.filter((t) => t.status === 'error');
      this.recordResults(message, tokens.length - failures.length, failures);
      if (failures.length > 0) {
        this.logger.warn(
          `Expo push: ${failures.length}/${tokens.length} failed (${failures
            .map((f) => f.details?.error ?? f.message)
            .join(', ')})`,
        );
      }
    } catch (error) {
      this.logger.warn(`Expo push send failed: ${error}`);
    }
  }
}
