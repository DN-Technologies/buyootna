import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { internalAccountsWhere } from '../../services/dashboard/dashboard-metrics.rules';
import { METRIC } from '../overview/overview-metrics';
import {
  CLOSE_REASONS,
  CloseReason,
  Compared,
  MarketDay,
  MarketRange,
  PLACES_AREA_LIMIT,
  resolveMarketRange,
  round1,
  shapeMarketDays,
  splitByPeriod,
} from './marketplace-math';

export type PlacesLevel = 'governorate' | 'area';

export interface PlaceRow {
  // null: ads with no governorate (or area) set
  id: string | null;
  name: string | null;
  // For an area: its governorate
  governorate: string | null;
  live: number;
  published: number;
  // Lifetime view counter of the ads published in the range
  views: number;
  chats: number;
  closings: number;
}

export interface AdminMarketplaceResponse extends MarketRange {
  timezone: 'Asia/Kuwait';
  excludedAccounts: number;
  supply: {
    // Live now: ACTIVE and not hidden
    liveNow: number;
    liveByType: { key: string; value: number }[];
    liveByCategory: { key: string; value: number }[];
    published: Compared;
    // Every closing, and the ones that were a deal (sold / rented / exchanged)
    closings: Compared;
    deals: Compared;
    closingsByReason: Record<CloseReason, Compared>;
    // publishedAt → closedAt of the deals closed in the range, in days
    medianDaysToClose: { current: number | null; previous: number | null };
    priceDrops: Compared;
    priceDropListings: number;
  };
  demand: {
    favorites: Compared;
    alertsCreated: Compared;
    alertsActive: number;
    alertMatches: Compared;
    // Searches aren't recorded yet (plan P2-2, server events)
    searches: null;
    searchesPendingOn: 'P2-2';
  };
  requests: {
    created: Compared;
    // Of the requests created in the range
    withOffer: number;
    accepted: number;
    completed: number;
    offersSent: Compared;
    // Request created → its first offer, in hours
    medianHoursToFirstOffer: number | null;
  };
  days: MarketDay[];
  places: {
    level: PlacesLevel;
    governorateId: string | null;
    rows: PlaceRow[];
  };
}

type DayN = { day: string; n: bigint };

const KW_DAY = (col: Prisma.Sql) =>
  Prisma.sql`((${col} + interval '3 hours')::date)`;

/**
 * «السوق» (super-admin plan P1-3): supply and demand from the tables that
 * exist (ads, closings, price changes, favorites, alerts, company requests
 * and offers, chats on ads), plus the nightly live-ads snapshot from
 * MetricDaily (P1-1). Read only; internal accounts left out.
 */
@Injectable()
export class AdminMarketplaceService {
  constructor(private readonly prisma: PrismaService) {}

  async marketplace(
    query: {
      from?: string;
      to?: string;
      places?: PlacesLevel;
      governorateId?: string;
    },
    now = new Date(),
  ): Promise<AdminMarketplaceResponse> {
    const range = resolveMarketRange(query, now);
    const { from, to, previousFrom } = range;
    const level: PlacesLevel = query.places === 'area' ? 'area' : 'governorate';
    const governorateId = query.governorateId ?? null;

    const internal = (
      await this.prisma.user.findMany({
        where: internalAccountsWhere(),
        select: { id: true },
      })
    ).map((u) => u.id);
    // The ad's owner: its persona's account, or the legacy userId
    const realOwner = Prisma.sql`(COALESCE(o."userId", pr."userId") IS NULL
      OR COALESCE(o."userId", pr."userId") <> ALL(${internal}::text[]))`;
    const ownerJoin = Prisma.sql`LEFT JOIN "Identity" o ON o."id" = pr."identityId"`;
    const realPersona = (alias: string) =>
      Prisma.sql`${Prisma.raw(`${alias}."userId"`)} <> ALL(${internal}::text[])`;
    const both = Prisma.sql`BETWEEN ${previousFrom}::date AND ${to}::date`;
    const inRange = Prisma.sql`BETWEEN ${from}::date AND ${to}::date`;

    const r = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SET LOCAL statement_timeout = '10s'`;

      const live = await tx.$queryRaw<
        { type: string; category: string; n: bigint }[]
      >`
        SELECT pr."type"::text AS "type", pr."category"::text AS "category", count(*) AS n
        FROM "Property" pr ${ownerJoin}
        WHERE pr."status" = 'ACTIVE' AND pr."isHidden" = false AND ${realOwner}
        GROUP BY 1, 2`;

      const published = await tx.$queryRaw<DayN[]>`
        SELECT to_char(${KW_DAY(Prisma.sql`pr."publishedAt"`)}, 'YYYY-MM-DD') AS "day", count(*) AS n
        FROM "Property" pr ${ownerJoin}
        WHERE ${KW_DAY(Prisma.sql`pr."publishedAt"`)} ${both} AND ${realOwner}
        GROUP BY 1`;

      const closings = await tx.$queryRaw<
        { day: string; reason: CloseReason; n: bigint }[]
      >`
        SELECT to_char(${KW_DAY(Prisma.sql`c."closedAt"`)}, 'YYYY-MM-DD') AS "day",
               c."reason"::text AS "reason", count(*) AS n
        FROM "ListingClosing" c
        JOIN "Property" pr ON pr."id" = c."propertyId" ${ownerJoin}
        WHERE ${KW_DAY(Prisma.sql`c."closedAt"`)} ${both} AND ${realOwner}
        GROUP BY 1, 2`;

      const closeTime = await tx.$queryRaw<
        { current: number | null; previous: number | null }[]
      >`
        SELECT
          percentile_cont(0.5) WITHIN GROUP (ORDER BY d) FILTER (WHERE cur) AS "current",
          percentile_cont(0.5) WITHIN GROUP (ORDER BY d) FILTER (WHERE NOT cur) AS "previous"
        FROM (
          -- Never below zero, should a closing predate the publish time
          SELECT GREATEST(0, EXTRACT(EPOCH FROM (c."closedAt" - COALESCE(pr."publishedAt", pr."createdAt")))) / 86400.0 AS d,
                 ${KW_DAY(Prisma.sql`c."closedAt"`)} >= ${from}::date AS cur
          FROM "ListingClosing" c
          JOIN "Property" pr ON pr."id" = c."propertyId" ${ownerJoin}
          WHERE ${KW_DAY(Prisma.sql`c."closedAt"`)} ${both}
            AND c."reason" <> 'OTHER' AND ${realOwner}
        ) x`;

      const drops = await tx.$queryRaw<DayN[]>`
        SELECT to_char(${KW_DAY(Prisma.sql`ch."changedAt"`)}, 'YYYY-MM-DD') AS "day", count(*) AS n
        FROM "ListingPriceChange" ch
        JOIN "Property" pr ON pr."id" = ch."propertyId" ${ownerJoin}
        WHERE ch."newPrice" < ch."oldPrice"
          AND ${KW_DAY(Prisma.sql`ch."changedAt"`)} ${both} AND ${realOwner}
        GROUP BY 1`;
      const dropListings = await tx.$queryRaw<{ n: bigint }[]>`
        SELECT count(DISTINCT ch."propertyId") AS n
        FROM "ListingPriceChange" ch
        JOIN "Property" pr ON pr."id" = ch."propertyId" ${ownerJoin}
        WHERE ch."newPrice" < ch."oldPrice"
          AND ${KW_DAY(Prisma.sql`ch."changedAt"`)} ${inRange} AND ${realOwner}`;

      const favorites = await tx.$queryRaw<DayN[]>`
        SELECT to_char(${KW_DAY(Prisma.sql`f."createdAt"`)}, 'YYYY-MM-DD') AS "day", count(*) AS n
        FROM "Favorite" f JOIN "Identity" i ON i."id" = f."identityId"
        WHERE ${KW_DAY(Prisma.sql`f."createdAt"`)} ${both} AND ${realPersona('i')}
        GROUP BY 1`;

      const alerts = await tx.$queryRaw<DayN[]>`
        SELECT to_char(${KW_DAY(Prisma.sql`a."createdAt"`)}, 'YYYY-MM-DD') AS "day", count(*) AS n
        FROM "Alert" a JOIN "Identity" i ON i."id" = a."identityId"
        WHERE ${KW_DAY(Prisma.sql`a."createdAt"`)} ${both} AND ${realPersona('i')}
        GROUP BY 1`;
      const alertsActive = await tx.$queryRaw<{ n: bigint }[]>`
        SELECT count(*) AS n FROM "Alert" a JOIN "Identity" i ON i."id" = a."identityId"
        WHERE a."isActive" = true AND ${realPersona('i')}`;
      const matches = await tx.$queryRaw<DayN[]>`
        SELECT to_char(${KW_DAY(Prisma.sql`m."createdAt"`)}, 'YYYY-MM-DD') AS "day", count(*) AS n
        FROM "AlertMatch" m
        JOIN "Alert" a ON a."id" = m."alertId"
        JOIN "Identity" i ON i."id" = a."identityId"
        WHERE ${KW_DAY(Prisma.sql`m."createdAt"`)} ${both} AND ${realPersona('i')}
        GROUP BY 1`;

      const requests = await tx.$queryRaw<DayN[]>`
        SELECT to_char(${KW_DAY(Prisma.sql`q."createdAt"`)}, 'YYYY-MM-DD') AS "day", count(*) AS n
        FROM "CompanyRequest" q JOIN "Identity" i ON i."id" = q."clientIdentityId"
        WHERE ${KW_DAY(Prisma.sql`q."createdAt"`)} ${both} AND ${realPersona('i')}
        GROUP BY 1`;
      const funnel = await tx.$queryRaw<
        {
          withOffer: bigint;
          accepted: bigint;
          completed: bigint;
          hours: number | null;
        }[]
      >`
        SELECT
          count(*) FILTER (WHERE fo.first IS NOT NULL) AS "withOffer",
          count(*) FILTER (WHERE q."status" = 'ACCEPTED' OR q."acceptedByIdentityId" IS NOT NULL) AS "accepted",
          count(*) FILTER (WHERE q."completedAt" IS NOT NULL) AS "completed",
          percentile_cont(0.5) WITHIN GROUP (
            ORDER BY EXTRACT(EPOCH FROM (fo.first - q."createdAt")) / 3600.0
          ) FILTER (WHERE fo.first IS NOT NULL) AS "hours"
        FROM "CompanyRequest" q
        JOIN "Identity" i ON i."id" = q."clientIdentityId"
        LEFT JOIN LATERAL (
          SELECT min(ro."createdAt") AS first FROM "RequestOffer" ro WHERE ro."requestId" = q."id"
        ) fo ON true
        WHERE ${KW_DAY(Prisma.sql`q."createdAt"`)} ${inRange} AND ${realPersona('i')}`;
      const offers = await tx.$queryRaw<DayN[]>`
        SELECT to_char(${KW_DAY(Prisma.sql`ro."createdAt"`)}, 'YYYY-MM-DD') AS "day", count(*) AS n
        FROM "RequestOffer" ro JOIN "Identity" i ON i."id" = ro."providerIdentityId"
        WHERE ${KW_DAY(Prisma.sql`ro."createdAt"`)} ${both} AND ${realPersona('i')}
        GROUP BY 1`;

      const snapshot = await tx.$queryRaw<{ day: string; value: number }[]>`
        SELECT to_char("day", 'YYYY-MM-DD') AS "day", "value"
        FROM "MetricDaily"
        WHERE "metric" = ${METRIC.listingsLive} AND "dimKey" = ''
          AND "day" ${inRange}`;

      const places = await this.places(tx, level, governorateId, range, {
        ownerJoin,
        realOwner,
        internal,
      });

      return {
        live,
        published,
        closings,
        closeTime: closeTime[0],
        drops,
        dropListings: Number(dropListings[0]?.n ?? 0),
        favorites,
        alerts,
        alertsActive: Number(alertsActive[0]?.n ?? 0),
        matches,
        requests,
        funnel: funnel[0],
        offers,
        snapshot,
        places,
      };
    });

    const num = (rows: DayN[]) =>
      rows.map((x) => ({ day: x.day, n: Number(x.n) }));
    const liveByType = new Map<string, number>();
    const liveByCategory = new Map<string, number>();
    let liveNow = 0;
    for (const x of r.live) {
      const n = Number(x.n);
      liveNow += n;
      liveByType.set(x.type, (liveByType.get(x.type) ?? 0) + n);
      liveByCategory.set(x.category, (liveByCategory.get(x.category) ?? 0) + n);
    }
    const sorted = (m: Map<string, number>) =>
      [...m]
        .map(([key, value]) => ({ key, value }))
        .sort((a, b) => b.value - a.value);

    const closingRows = r.closings.map((x) => ({
      day: x.day,
      reason: x.reason,
      n: Number(x.n),
    }));
    const closingsByReason = Object.fromEntries(
      CLOSE_REASONS.map((reason) => [
        reason,
        splitByPeriod(
          closingRows.filter((x) => x.reason === reason),
          range,
        ),
      ]),
    ) as Record<CloseReason, Compared>;
    const deals = splitByPeriod(
      closingRows.filter((x) => x.reason !== 'OTHER'),
      range,
    );

    return {
      ...range,
      timezone: 'Asia/Kuwait',
      excludedAccounts: internal.length,
      supply: {
        liveNow,
        liveByType: sorted(liveByType),
        liveByCategory: sorted(liveByCategory),
        published: splitByPeriod(num(r.published), range),
        closings: splitByPeriod(closingRows, range),
        deals,
        closingsByReason,
        medianDaysToClose: {
          current: round1(r.closeTime?.current),
          previous: round1(r.closeTime?.previous),
        },
        priceDrops: splitByPeriod(num(r.drops), range),
        priceDropListings: r.dropListings,
      },
      demand: {
        favorites: splitByPeriod(num(r.favorites), range),
        alertsCreated: splitByPeriod(num(r.alerts), range),
        alertsActive: r.alertsActive,
        alertMatches: splitByPeriod(num(r.matches), range),
        searches: null,
        searchesPendingOn: 'P2-2',
      },
      requests: {
        created: splitByPeriod(num(r.requests), range),
        withOffer: Number(r.funnel?.withOffer ?? 0),
        accepted: Number(r.funnel?.accepted ?? 0),
        completed: Number(r.funnel?.completed ?? 0),
        offersSent: splitByPeriod(num(r.offers), range),
        medianHoursToFirstOffer: round1(r.funnel?.hours),
      },
      days: shapeMarketDays(
        range,
        num(r.published),
        closingRows,
        new Map(r.snapshot.map((x) => [x.day, Number(x.value)])),
      ),
      places: { level, governorateId, rows: r.places },
    };
  }

  /**
   * Per governorate (or per area, the busiest first): ads live now, ads
   * published, their views, chats opened on ads there, and closings.
   */
  private async places(
    tx: Prisma.TransactionClient,
    level: PlacesLevel,
    governorateId: string | null,
    range: MarketRange,
    sql: { ownerJoin: Prisma.Sql; realOwner: Prisma.Sql; internal: string[] },
  ): Promise<PlaceRow[]> {
    const { from, to } = range;
    const key =
      level === 'area'
        ? Prisma.sql`pr."areaId"`
        : Prisma.sql`pr."governorateId"`;
    const govFilter = governorateId
      ? Prisma.sql`AND pr."governorateId" = ${governorateId}`
      : Prisma.empty;
    const rows = await tx.$queryRaw<
      {
        id: string | null;
        name: string | null;
        governorate: string | null;
        live: bigint;
        published: bigint;
        views: bigint;
        chats: bigint;
        closings: bigint;
      }[]
    >`
      WITH ads AS (
        SELECT ${key} AS "place", pr."id", pr."status", pr."isHidden", pr."views",
               ${KW_DAY(Prisma.sql`pr."publishedAt"`)} AS "pubDay"
        FROM "Property" pr ${sql.ownerJoin}
        WHERE ${sql.realOwner} ${govFilter}
      ),
      agg AS (
        SELECT "place",
          count(*) FILTER (WHERE "status" = 'ACTIVE' AND "isHidden" = false) AS "live",
          count(*) FILTER (WHERE "pubDay" BETWEEN ${from}::date AND ${to}::date) AS "published",
          COALESCE(sum("views") FILTER (WHERE "pubDay" BETWEEN ${from}::date AND ${to}::date), 0) AS "views"
        FROM ads GROUP BY 1
      ),
      chats AS (
        SELECT ads."place", count(*) AS n
        FROM "Conversation" c
        JOIN ads ON ads."id" = c."propertyId"
        LEFT JOIN "Identity" s ON s."id" = c."startedByIdentityId"
        WHERE ${KW_DAY(Prisma.sql`c."createdAt"`)} BETWEEN ${from}::date AND ${to}::date
          AND EXISTS (SELECT 1 FROM "Message" m WHERE m."conversationId" = c."id")
          AND (s."userId" IS NULL OR s."userId" <> ALL(${sql.internal}::text[]))
        GROUP BY 1
      ),
      closed AS (
        SELECT ads."place", count(*) AS n
        FROM "ListingClosing" lc JOIN ads ON ads."id" = lc."propertyId"
        WHERE ${KW_DAY(Prisma.sql`lc."closedAt"`)} BETWEEN ${from}::date AND ${to}::date
        GROUP BY 1
      )
      SELECT agg."place" AS "id",
        ${level === 'area' ? Prisma.sql`ar."name"` : Prisma.sql`g."name"`} AS "name",
        ${level === 'area' ? Prisma.sql`ag."name"` : Prisma.sql`NULL::text`} AS "governorate",
        agg."live", agg."published", agg."views",
        COALESCE(chats.n, 0) AS "chats", COALESCE(closed.n, 0) AS "closings"
      FROM agg
      LEFT JOIN chats ON chats."place" IS NOT DISTINCT FROM agg."place"
      LEFT JOIN closed ON closed."place" IS NOT DISTINCT FROM agg."place"
      ${
        level === 'area'
          ? Prisma.sql`LEFT JOIN "Area" ar ON ar."id" = agg."place"
                       LEFT JOIN "Governorate" ag ON ag."id" = ar."governorateId"`
          : Prisma.sql`LEFT JOIN "Governorate" g ON g."id" = agg."place"`
      }
      WHERE agg."live" + agg."published" + COALESCE(chats.n, 0) + COALESCE(closed.n, 0) > 0
      ORDER BY agg."live" DESC, agg."published" DESC, 2
      LIMIT ${level === 'area' ? PLACES_AREA_LIMIT : 1000}`;
    return rows.map((x) => ({
      id: x.id,
      name: x.name,
      governorate: x.governorate,
      live: Number(x.live),
      published: Number(x.published),
      views: Number(x.views),
      chats: Number(x.chats),
      closings: Number(x.closings),
    }));
  }
}
