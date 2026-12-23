// How the properties list can be ordered (the API's `sort`) and shown; each
// one's name is the message lists.sorts.<id>
export const SORTS = [
  { id: 'DEFAULT' },
  { id: 'NEWEST' },
  { id: 'OLDEST' },
  { id: 'PRICE_ASC' },
  { id: 'PRICE_DESC' },
] as const
export type SortId = (typeof SORTS)[number]['id']

export type ViewId = 'cards' | 'list' | 'map'
