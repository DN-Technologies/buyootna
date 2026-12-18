import type { AlertItem } from '@/shared/api/alerts.service';
import apiClient from '@/shared/api/api';

/** Business Stories D1: what a business noted one of its clients wants. */
export interface ClientPreference {
  intent: 'SALE' | 'RENT' | 'EXCHANGE' | null;
  // The API's PropertyCategory values ("APARTMENT")
  categories: string[];
  governorateIds: string[];
  areaIds: string[];
  budgetMin: number | null;
  budgetMax: number | null;
  bedsMin: number | null;
  notes: string | null;
  updatedAt?: string;
}

export type ClientPreferencePayload = Omit<ClientPreference, 'updatedAt'>;

/** A customer's saved search as a business sees it: the criteria only. */
export type SharedAlert = Pick<
  AlertItem,
  | 'id'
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
  | 'amenities'
  | 'createdAt'
>;

export interface SharedSearches {
  sharedAt: string;
  alerts: SharedAlert[];
}

export interface ClientPreferences {
  recorded: ClientPreference | null;
  // Only while the client shares their saved searches with this business
  shared: SharedSearches | null;
}

export interface PersonaBrief {
  id: string;
  name: string;
  avatarUrl: string | null;
}

/** A customer sharing with the business, in its book or not. */
export interface ReceivedShare {
  customer: PersonaBrief;
  sharedAt: string;
  clientId: string | null;
  alertsCount: number;
}

export interface ReceivedFrom extends SharedSearches {
  customer: PersonaBrief;
  clientId: string | null;
}

/** The customer's consent sheet: what sharing shows, and if it's on. */
export interface ShareState {
  shared: boolean;
  sharedAt: string | null;
  alerts: SharedAlert[];
}

export interface MyShare {
  business: PersonaBrief & { type: 'COMPANY' | 'OFFICE' };
  sharedAt: string;
}

const BASE = '/business-stories';

export const preferencesService = {
  // The business's side
  forClient: async (clientId: string) =>
    (await apiClient.get<ClientPreferences>(`${BASE}/clients/${clientId}/preferences`)).data,
  record: async (clientId: string, data: ClientPreferencePayload) =>
    (await apiClient.put<ClientPreference>(`${BASE}/clients/${clientId}/preferences`, data))
      .data,
  clear: async (clientId: string) => {
    await apiClient.delete(`${BASE}/clients/${clientId}/preferences`);
  },
  received: async () =>
    (await apiClient.get<ReceivedShare[]>(`${BASE}/shared-preferences`)).data,
  receivedFrom: async (customerId: string) =>
    (await apiClient.get<ReceivedFrom>(`${BASE}/shared-preferences/${customerId}`)).data,
  dismiss: async (customerId: string) => {
    await apiClient.post(`${BASE}/shared-preferences/${customerId}/dismiss`);
  },

  // The customer's side
  myShares: async () => (await apiClient.get<MyShare[]>(`${BASE}/preference-shares`)).data,
  shareState: async (businessId: string) =>
    (await apiClient.get<ShareState>(`${BASE}/preference-shares/${businessId}`)).data,
  share: async (businessId: string) => {
    await apiClient.put(`${BASE}/preference-shares/${businessId}`);
  },
  revoke: async (businessId: string) => {
    await apiClient.delete(`${BASE}/preference-shares/${businessId}`);
  },
};
