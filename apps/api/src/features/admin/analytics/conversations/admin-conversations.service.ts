import { BadRequestException, Injectable } from '@nestjs/common';
import { IdentityType, Prisma } from '@prisma/client';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import {
  addDays,
  daysBetween,
  isDay,
  kuwaitDay,
} from '../../../analytics/activity/kuwait-day';
import {
  internalAccountsWhere,
  percentChange,
} from '../../services/dashboard/dashboard-metrics.rules';

export const CONVERSATIONS_MAX_DAYS = 92;
const DEFAULT_DAYS = 30;
const BUSINESS_LIMIT = 50;
export const CONVERSATION_PAGE_MAX = 50;
// A business «replied in time» within this many hours of the first message
export const REPLY_HOURS = 24;

// Where a conversation was started from
export const SOURCES = ['listing', 'request', 'story', 'direct'] as const;
export type ConversationSource = (typeof SOURCES)[number];

const BUSINESS_TYPES: IdentityType[] = ['COMPANY', 'OFFICE', 'PROVIDER'];

const SOURCE_SQL = Prisma.sql`CASE
  WHEN c."propertyId" IS NOT NULL THEN 'listing'
  WHEN c."requestId" IS NOT NULL THEN 'request'
  WHEN EXISTS (SELECT 1 FROM "Message" sm WHERE sm."conversationId" = c.id AND sm."storyId" IS NOT NULL) THEN 'story'
  ELSE 'direct' END`;

const KW = (col: string) => Prisma.raw(`((${col} + interval '3 hours')::date)`);

const NAME_SQL = Prisma.sql`COALESCE(co."name", o."name", pr."name", ind."name")`;
const NAME_JOINS = Prisma.sql`
  LEFT JOIN "CompanyIdentityData" co ON co."identityId" = i.id
  LEFT JOIN "OfficeIdentityData" o ON o."identityId" = i.id
  LEFT JOIN "ProviderIdentityData" pr ON pr."identityId" = i.id
  LEFT JOIN "IndividualIdentityData" ind ON ind."identityId" = i.id`;

const round1 = (v: number | null | undefined) =>
  v === null || v === undefined ? null : Math.round(Number(v) * 10) / 10;

export interface Participant {
  identityId: string;
  userId: string;
  type: IdentityType;
  name: string | null;
}

type Counts = Record<ConversationSource, number>;
const zero = (): Counts =>
  Object.fromEntries(SOURCES.map((s) => [s, 0])) as Counts;

/**
 * «المحادثات» (super-admin plan P2-4, F5): how much people talk, where
 * conversations start, and how fast businesses answer. METADATA ONLY: no
 * query here reads Message.content, a caption, a file, a location or a
 * proposal note, and no response carries them (plan section 6). Reading a
 * conversation's text is a separate feature (P2-5, owner decision D6).
 */
@Injectable()
export class AdminConversationsService {
  constructor(private readonly prisma: PrismaService) {}

  resolveRange(query: { from?: string; to?: string }, now = new Date()) {
    const today = kuwaitDay(now);
    if (query.from && !isDay(query.from))
      throw new BadRequestException('from: تاريخ غير صحيح');
    if (query.to && !isDay(query.to))
      throw new BadRequestException('to: تاريخ غير صحيح');
    const to = query.to && query.to < today ? query.to : today;
    const from = query.from ?? addDays(to, -(DEFAULT_DAYS - 1));
    if (from > to) throw new BadRequestException('بداية المدة بعد نهايتها');
    const length = daysBetween(from, to) + 1;
    if (length > CONVERSATIONS_MAX_DAYS)
      throw new BadRequestException(
        `أقصى مدة ${CONVERSATIONS_MAX_DAYS} يوماً في الطلب الواحد`,
      );
    return {
      from,
      to,
      previousFrom: addDays(from, -length),
      previousTo: addDays(from, -1),
    };
  }

  private async internalIdentityIds(): Promise<string[]> {
    const rows = await this.prisma.identity.findMany({
      where: { user: internalAccountsWhere() },
      select: { id: true },
    });
    return rows.map((r) => r.id);
  }

  async overview(query: { from?: string; to?: string }, now = new Date()) {
    const range = this.resolveRange(query, now);
    const { from, to, previousFrom } = range;
    const internal = await this.internalIdentityIds();
    // Admin, App Store review and test accounts are left out everywhere
    const noInternal = internal.length
      ? Prisma.sql`AND NOT EXISTS (
          SELECT 1 FROM "ConversationParticipant" xp
          WHERE xp."conversationId" = c.id
            AND xp."identityId" = ANY(${internal}::text[]))`
      : Prisma.empty;
    const senderReal = internal.length
      ? Prisma.sql`AND (m."senderIdentityId" IS NULL OR m."senderIdentityId" <> ALL(${internal}::text[]))`
      : Prisma.empty;

    const r = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SET LOCAL statement_timeout = '10s'`;

      const started = await tx.$queryRaw<
        { day: Date; source: ConversationSource; n: bigint }[]
      >`
        SELECT ${KW('c."createdAt"')} AS day, ${SOURCE_SQL} AS source, count(*) AS n
        FROM "Conversation" c
        WHERE ${KW('c."createdAt"')} BETWEEN ${previousFrom}::date AND ${to}::date
          ${noInternal}
        GROUP BY 1, 2`;

      const messages = await tx.$queryRaw<
        { day: Date; n: bigint; media: bigint }[]
      >`
        SELECT ${KW('m."createdAt"')} AS day, count(*) AS n,
          count(*) FILTER (WHERE m."type" IN ('IMAGE', 'VIDEO', 'VOICE', 'FILE')) AS media
        FROM "Message" m
        WHERE ${KW('m."createdAt"')} BETWEEN ${previousFrom}::date AND ${to}::date
          ${senderReal}
        GROUP BY 1`;

      const proposals = await tx.$queryRaw<
        {
          cur: boolean;
          kind: 'OFFER' | 'APPOINTMENT';
          made: bigint;
          accepted: bigint;
        }[]
      >`
        SELECT ${KW('p."createdAt"')} >= ${from}::date AS cur, p."kind"::text AS kind,
          count(*) AS made, count(*) FILTER (WHERE p."status" = 'ACCEPTED') AS accepted
        FROM "ChatProposal" p JOIN "Message" m ON m.id = p."messageId"
        WHERE ${KW('p."createdAt"')} BETWEEN ${previousFrom}::date AND ${to}::date
          ${senderReal}
        GROUP BY 1, 2`;

      // Per (conversation started in the range, business on the receiving
      // side): the other side's first message, and the business's first
      // message after it
      const businesses = await tx.$queryRaw<
        {
          identityId: string;
          userId: string;
          type: IdentityType;
          name: string | null;
          received: bigint;
          replied: bigint;
          inTime: bigint;
          unanswered: bigint;
          median: number | null;
        }[]
      >`
        WITH conv AS (
          SELECT c.id, COALESCE(c."startedByIdentityId", (
            SELECT fm."senderIdentityId" FROM "Message" fm
            WHERE fm."conversationId" = c.id ORDER BY fm."createdAt" LIMIT 1
          )) AS starter
          FROM "Conversation" c
          WHERE ${KW('c."createdAt"')} BETWEEN ${from}::date AND ${to}::date
            ${noInternal}
        ), pairs AS (
          SELECT conv.id AS cid, p."identityId" AS biz,
            (SELECT min(m."createdAt") FROM "Message" m
              WHERE m."conversationId" = conv.id
                AND m."senderIdentityId" IS DISTINCT FROM p."identityId") AS asked
          FROM conv
          JOIN "ConversationParticipant" p ON p."conversationId" = conv.id
          JOIN "Identity" bi ON bi.id = p."identityId"
          WHERE bi."type"::text = ANY(${BUSINESS_TYPES}::text[])
            AND p."identityId" IS DISTINCT FROM conv.starter
        ), timed AS (
          SELECT pairs.*, (SELECT min(m."createdAt") FROM "Message" m
            WHERE m."conversationId" = pairs.cid AND m."senderIdentityId" = pairs.biz
              AND m."createdAt" >= pairs.asked) AS answered
          FROM pairs WHERE pairs.asked IS NOT NULL
        )
        SELECT i.id AS "identityId", i."userId" AS "userId", i."type"::text AS type,
          ${NAME_SQL} AS name,
          count(*) AS received,
          count(t.answered) AS replied,
          count(*) FILTER (WHERE t.answered - t.asked <= make_interval(hours => ${REPLY_HOURS}::int)) AS "inTime",
          count(*) FILTER (WHERE t.answered IS NULL) AS unanswered,
          percentile_cont(0.5) WITHIN GROUP (
            ORDER BY EXTRACT(EPOCH FROM (t.answered - t.asked)) / 3600.0
          ) FILTER (WHERE t.answered IS NOT NULL) AS median
        FROM timed t
        JOIN "Identity" i ON i.id = t.biz
        ${NAME_JOINS}
        GROUP BY i.id, i."userId", i."type", co."name", o."name", pr."name", ind."name"`;

      return { started, messages, proposals, businesses };
    });

    const days: string[] = [];
    for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
    const dayKey = (d: Date) => d.toISOString().slice(0, 10);

    const cur = zero();
    const prev = zero();
    const perDay = new Map(
      days.map((d) => [d, { ...zero(), messages: 0, media: 0 }]),
    );
    for (const row of r.started) {
      const day = dayKey(row.day);
      const n = Number(row.n);
      if (day >= from) {
        cur[row.source] += n;
        const p = perDay.get(day);
        if (p) p[row.source] += n;
      } else prev[row.source] += n;
    }
    let messagesCur = 0;
    let messagesPrev = 0;
    for (const row of r.messages) {
      const day = dayKey(row.day);
      const n = Number(row.n);
      if (day >= from) {
        messagesCur += n;
        const p = perDay.get(day);
        if (p) {
          p.messages = n;
          p.media = Number(row.media);
        }
      } else messagesPrev += n;
    }
    const sum = (x: Counts) => SOURCES.reduce((s, k) => s + x[k], 0);
    const proposal = (kind: 'OFFER' | 'APPOINTMENT', c: boolean) => {
      const row = r.proposals.find((p) => p.kind === kind && p.cur === c);
      return {
        made: Number(row?.made ?? 0),
        accepted: Number(row?.accepted ?? 0),
      };
    };

    const businesses = r.businesses
      .map((b) => {
        const received = Number(b.received);
        const inTime = Number(b.inTime);
        return {
          identityId: b.identityId,
          userId: b.userId,
          type: b.type,
          name: b.name,
          received,
          replied: Number(b.replied),
          replyRate24h:
            received > 0 ? Math.round((inTime / received) * 1000) / 1000 : null,
          medianFirstReplyHours: round1(b.median),
          unanswered: Number(b.unanswered),
        };
      })
      // Worst first: the lowest share answered in time, then the busiest
      .sort(
        (a, b) =>
          (a.replyRate24h ?? 0) - (b.replyRate24h ?? 0) ||
          b.received - a.received ||
          a.identityId.localeCompare(b.identityId),
      );

    return {
      ...range,
      timezone: 'Asia/Kuwait' as const,
      replyHours: REPLY_HOURS,
      started: {
        current: sum(cur),
        previous: sum(prev),
        changePct: percentChange(sum(cur), sum(prev)),
        bySource: { current: cur, previous: prev },
      },
      messages: {
        current: messagesCur,
        previous: messagesPrev,
        changePct: percentChange(messagesCur, messagesPrev),
      },
      proposals: {
        offers: {
          current: proposal('OFFER', true),
          previous: proposal('OFFER', false),
        },
        appointments: {
          current: proposal('APPOINTMENT', true),
          previous: proposal('APPOINTMENT', false),
        },
      },
      days: days.map((day) => ({ day, ...perDay.get(day)! })),
      businessesTotal: businesses.length,
      businesses: businesses.slice(0, BUSINESS_LIMIT),
    };
  }

  /**
   * The conversation list: who, when, where from, and how many messages,
   * files and proposals. Names only (no phone or email), and never what was
   * said.
   */
  async list(query: { page?: number; limit?: number; identityId?: string }) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, CONVERSATION_PAGE_MAX);
    const where: Prisma.ConversationWhereInput = query.identityId
      ? { participants: { some: { identityId: query.identityId } } }
      : {};
    const [total, convs] = await Promise.all([
      this.prisma.conversation.count({ where }),
      this.prisma.conversation.findMany({
        where,
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        select: { id: true },
      }),
    ]);
    const ids = convs.map((c) => c.id);
    const rows = ids.length
      ? await this.prisma.$queryRaw<
          {
            id: string;
            createdAt: Date;
            source: ConversationSource;
            propertyId: string | null;
            requestId: string | null;
            messages: bigint;
            attachments: bigint;
            proposals: bigint;
            lastMessageAt: Date | null;
            participants: Participant[];
          }[]
        >`
          SELECT c.id, c."createdAt", ${SOURCE_SQL} AS source,
            c."propertyId", c."requestId",
            (SELECT count(*) FROM "Message" m WHERE m."conversationId" = c.id) AS messages,
            (SELECT count(*) FROM "MessageAttachment" a WHERE a."conversationId" = c.id) AS attachments,
            (SELECT count(*) FROM "ChatProposal" p JOIN "Message" pm ON pm.id = p."messageId"
              WHERE pm."conversationId" = c.id) AS proposals,
            (SELECT max(m."createdAt") FROM "Message" m WHERE m."conversationId" = c.id) AS "lastMessageAt",
            (SELECT coalesce(json_agg(json_build_object(
                'identityId', i.id, 'userId', i."userId", 'type', i."type", 'name', ${NAME_SQL}
              ) ORDER BY cp."joinedAt"), '[]'::json)
              FROM "ConversationParticipant" cp JOIN "Identity" i ON i.id = cp."identityId"
              ${NAME_JOINS}
              WHERE cp."conversationId" = c.id) AS participants
          FROM "Conversation" c
          WHERE c.id = ANY(${ids}::text[])`
      : [];
    const byId = new Map(rows.map((r) => [r.id, r]));
    return {
      data: ids
        .map((id) => byId.get(id))
        .filter((r): r is NonNullable<typeof r> => !!r)
        .map((r) => ({
          id: r.id,
          createdAt: r.createdAt.toISOString(),
          source: r.source,
          propertyId: r.propertyId,
          requestId: r.requestId,
          messages: Number(r.messages),
          attachments: Number(r.attachments),
          proposals: Number(r.proposals),
          lastMessageAt: r.lastMessageAt?.toISOString() ?? null,
          participants: r.participants,
        })),
      meta: {
        total,
        currentPage: page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }
}
