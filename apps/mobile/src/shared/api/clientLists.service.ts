import apiClient from '@/shared/api/api';

// Business Stories A3 «القوائم» (docs/business-stories/feature-spec.md):
// a company's or office's named groups of its own clients. 404 while the
// `business-stories` flag is off for the account.

export type ClientListKind =
  | 'VIP'
  | 'INVESTORS'
  | 'READY_TO_BUY'
  | 'RENTAL'
  | 'NEW_LEADS'
  | 'CUSTOM';

export interface ClientList {
  id: string;
  name: string;
  kind: ClientListKind;
  color: string | null;
  memberCount: number;
  // Only when asked about one client
  hasClient?: boolean;
  createdAt: string;
}

export interface SuggestedClientList {
  kind: ClientListKind;
  name: string;
}

export interface ClientListsAnswer {
  lists: ClientList[];
  suggestions: SuggestedClientList[];
}

const BASE = '/business-stories/client-lists';

export const clientListsService = {
  all: async (clientId?: string): Promise<ClientListsAnswer> => {
    const response = await apiClient.get<ClientListsAnswer>(BASE, {
      params: clientId ? { clientId } : undefined,
    });
    return response.data;
  },

  create: async (data: {
    name: string;
    kind?: ClientListKind;
    color?: string;
  }): Promise<ClientList> => {
    const response = await apiClient.post<ClientList>(BASE, data);
    return response.data;
  },

  rename: async (id: string, name: string): Promise<ClientList> => {
    const response = await apiClient.patch<ClientList>(`${BASE}/${id}`, { name });
    return response.data;
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(`${BASE}/${id}`);
  },

  addMembers: async (id: string, clientIds: string[]): Promise<ClientList> => {
    const response = await apiClient.post<ClientList>(`${BASE}/${id}/members`, {
      clientIds,
    });
    return response.data;
  },

  removeMembers: async (id: string, clientIds: string[]): Promise<ClientList> => {
    const response = await apiClient.post<ClientList>(
      `${BASE}/${id}/members/remove`,
      { clientIds },
    );
    return response.data;
  },
};
