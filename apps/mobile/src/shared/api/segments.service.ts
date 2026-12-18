import apiClient from '@/shared/api/api';

// Business Stories A2 «شرائح ذكية». 404 while the flag is off.

export type SegmentCondition =
  | { field: 'intent'; value: 'SALE' | 'RENT' | 'EXCHANGE' }
  // The API's PropertyCategory values ("APARTMENT")
  | { field: 'category'; values: string[] }
  | { field: 'governorate'; values: string[] }
  | { field: 'budget'; min: number | null; max: number | null }
  | { field: 'rooms'; min: number | null; max: number | null }
  | { field: 'status'; values: ('ACTIVE' | 'FEATURED' | 'EXTERNAL')[] }
  | { field: 'list'; listIds: string[] }
  | { field: 'engaged'; days: 7 | 30 | 90 }
  | { field: 'leadStatus'; values: string[] };

export type SegmentField = SegmentCondition['field'];

export interface SegmentRules {
  op: 'ALL' | 'ANY';
  conditions: SegmentCondition[];
}

export interface Segment {
  id: string;
  name: string;
  // null: saved rules the server no longer reads (matches nobody)
  rules: SegmentRules | null;
  // Who a story sent to it would reach now
  count: number;
  updatedAt: string;
}

export interface SegmentReach {
  count: number;
  outsideApp: number;
}

const BASE = '/business-stories/segments';

export const segmentsService = {
  list: async () => (await apiClient.get<Segment[]>(BASE)).data,
  get: async (id: string) => (await apiClient.get<Segment>(`${BASE}/${id}`)).data,
  count: async (rules: SegmentRules) =>
    (await apiClient.post<SegmentReach>(`${BASE}/count`, { rules })).data,
  create: async (name: string, rules: SegmentRules) =>
    (await apiClient.post<Segment>(BASE, { name, rules })).data,
  update: async (id: string, data: { name?: string; rules?: SegmentRules }) =>
    (await apiClient.patch<Segment>(`${BASE}/${id}`, data)).data,
  remove: async (id: string) => {
    await apiClient.delete(`${BASE}/${id}`);
  },
};
