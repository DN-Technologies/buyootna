import { Alert, ListingType, Prisma, PropertyCategory } from '@prisma/client';

/**
 * Matching rules between a saved Alert and a Property listing. Two forms of
 * the same rules:
 *  - propertyMatchesAlert: in-memory check, used when a listing is published
 *    (one query for candidate alerts, then filter here -- no per-alert query)
 *  - alertMatchWhere: Prisma filter, used to list an alert's matches
 * Both must agree; the spec runs the same cases through each.
 *
 * Every criterion is optional: null / 0 / empty means "any". Amenities are
 * not matched -- alerts store ids ("pool") while listings store feature
 * labels, and there is no shared key between them yet.
 */

export type AlertCriteria = Pick<
  Alert,
  | 'type'
  | 'operationType'
  | 'governorateId'
  | 'areaId'
  | 'categoryId'
  | 'price'
  | 'rentValue'
  | 'areaSize'
  | 'rooms'
  | 'baths'
  | 'floors'
  | 'requestYear'
  | 'requiredYear'
  | 'startDate'
  | 'endDate'
>;

export interface MatchableProperty {
  type: ListingType;
  category: PropertyCategory;
  governorateId: string | null;
  areaId: string | null;
  price: number | null;
  areaSize: number | null;
  beds: number | null;
  baths: number | null;
  floors: number | null;
  requestYear: number | null;
  requiredYear: number | null;
  startDate: Date | null;
}

// Alert category ids are the lowercase PropertyCategory values ("apartment")
function toCategory(categoryId: string | null): PropertyCategory | null {
  if (!categoryId) return null;
  const upper = categoryId.toUpperCase();
  return upper in PropertyCategory ? (upper as PropertyCategory) : null;
}

const isSet = (value: number | null | undefined): value is number =>
  value !== null && value !== undefined && value > 0;

/** The listing type an alert targets. */
export function alertListingType(alert: AlertCriteria): ListingType | null {
  return alert.type === 'AUCTIONS' ? ListingType.AUCTION : alert.operationType;
}

/** Max price for the alert: the sale budget or the rent ceiling. */
function maxPrice(alert: AlertCriteria): number | null {
  if (alert.operationType === 'RENT') {
    return isSet(alert.rentValue) ? alert.rentValue : null;
  }
  if (alert.operationType === 'SALE') {
    return isSet(alert.price) ? alert.price : null;
  }
  return null;
}

/** A minimum («على الأقل»): an unknown value doesn't meet it. */
export const atLeast = (actual: number | null, min: number): boolean =>
  actual !== null && actual >= min;

/** A budget: a listing without a price doesn't fit it. */
export const withinBudget = (price: number | null, max: number): boolean =>
  price !== null && price <= max;

export type CriterionKey =
  | 'type'
  | 'location'
  | 'category'
  | 'price'
  | 'areaSize'
  | 'beds'
  | 'baths'
  | 'floors'
  | 'years'
  | 'startDate';

/** One thing asked for, and whether the listing has it. */
export interface Criterion {
  key: CriterionKey;
  met: boolean;
}

/**
 * Everything the alert states, each with whether the listing meets it;
 * what it leaves open isn't listed. An alert matches when all are met
 * (propertyMatchesAlert); Business Stories D2 scores the share that are.
 */
export function alertCriteria(
  alert: AlertCriteria,
  property: MatchableProperty,
): Criterion[] {
  const criteria: Criterion[] = [];
  const add = (key: CriterionKey, met: boolean) => criteria.push({ key, met });

  const listingType = alertListingType(alert);
  if (listingType) add('type', property.type === listingType);

  add(
    'location',
    property.governorateId === alert.governorateId &&
      (!alert.areaId || property.areaId === alert.areaId),
  );

  const category = toCategory(alert.categoryId);
  if (category) add('category', property.category === category);

  if (alert.type === 'AUCTIONS') {
    if (alert.startDate || alert.endDate) {
      const at = property.startDate;
      add(
        'startDate',
        !!at &&
          !(alert.startDate && at < alert.startDate) &&
          !(alert.endDate && at > alert.endDate),
      );
    }
    return criteria;
  }

  const priceCap = maxPrice(alert);
  if (priceCap !== null) add('price', withinBudget(property.price, priceCap));
  if (isSet(alert.areaSize)) {
    add('areaSize', atLeast(property.areaSize, alert.areaSize));
  }

  if (alert.operationType === 'EXCHANGE') {
    if (isSet(alert.rooms)) add('beds', atLeast(property.beds, alert.rooms));
    if (isSet(alert.baths)) add('baths', atLeast(property.baths, alert.baths));
    if (isSet(alert.floors)) {
      add('floors', atLeast(property.floors, alert.floors));
    }
    if (isSet(alert.requestYear) || isSet(alert.requiredYear)) {
      add(
        'years',
        (!isSet(alert.requestYear) ||
          property.requestYear === alert.requestYear) &&
          (!isSet(alert.requiredYear) ||
            property.requiredYear === alert.requiredYear),
      );
    }
  }
  return criteria;
}

export function propertyMatchesAlert(
  alert: AlertCriteria,
  property: MatchableProperty,
): boolean {
  return alertCriteria(alert, property).every((c) => c.met);
}

export function alertMatchWhere(
  alert: AlertCriteria,
): Prisma.PropertyWhereInput {
  const where: Prisma.PropertyWhereInput = {
    governorateId: alert.governorateId,
  };

  const listingType = alertListingType(alert);
  if (listingType) where.type = listingType;
  if (alert.areaId) where.areaId = alert.areaId;

  const category = toCategory(alert.categoryId);
  if (category) where.category = category;

  if (alert.type === 'AUCTIONS') {
    if (alert.startDate || alert.endDate) {
      where.startDate = {
        not: null,
        ...(alert.startDate ? { gte: alert.startDate } : {}),
        ...(alert.endDate ? { lte: alert.endDate } : {}),
      };
    }
    return where;
  }

  const priceCap = maxPrice(alert);
  if (priceCap !== null) where.price = { lte: priceCap };
  if (isSet(alert.areaSize)) where.areaSize = { gte: alert.areaSize };

  if (alert.operationType === 'EXCHANGE') {
    if (isSet(alert.rooms)) where.beds = { gte: alert.rooms };
    if (isSet(alert.baths)) where.baths = { gte: alert.baths };
    if (isSet(alert.floors)) where.floors = { gte: alert.floors };
    if (isSet(alert.requestYear)) where.requestYear = alert.requestYear;
    if (isSet(alert.requiredYear)) where.requiredYear = alert.requiredYear;
  }

  return where;
}
