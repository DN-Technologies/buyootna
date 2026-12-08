import apiClient from '@/shared/api/api';
import type { ServiceInvoice } from '@/shared/api/serviceInvoices.service';

// «قائمة العملاء»: the company's own book of clients (Figma 11012-11191).
// Everything here is private to the company: the client never sees it.

export type ClientStatus = 'ACTIVE' | 'FEATURED' | 'EXTERNAL';
export type ClientFilter = 'all' | 'active' | 'external' | 'featured';
export type ClientSort = 'default' | 'newest' | 'oldest';

// «تمييز العميل»: the colours the API accepts (CLIENT_COLORS)
export const CLIENT_COLORS = [
  '#D12121',
  '#E69B22',
  '#FACC15',
  '#018B1B',
  '#2563EB',
  '#7C3AED',
  '#DB2777',
  '#15304D',
] as const;

export interface CompanyClient {
  id: string;
  // The app user it is; null for a client outside the app
  clientIdentityId: string | null;
  isExternal: boolean;
  name: string;
  internalName: string | null;
  color: string | null;
  status: ClientStatus;
  pinned: boolean;
  avatarUrl: string | null;
  phone: string | null;
  email: string | null;
  requestsCount: number;
  activeRequests: number;
  completedRequests: number;
  invoicesCount: number;
  // د.ك, every invoice except cancelled ones
  invoicesTotal: number;
  lastDealtAt: string;
  createdAt: string;
  pinnedAt: string | null;
}

export interface ClientStats {
  total: number;
  newThisMonth: number;
  withActiveRequests: number;
  external: number;
}

export interface ClientRequest {
  id: string;
  title: string;
  category: string | null;
  location: string | null;
  priceRange: string | null;
  status: 'PENDING' | 'RESPONDED' | 'ACCEPTED' | 'REJECTED' | string;
  completedAt: string | null;
  createdAt: string;
  attachmentsCount: number;
  // This company's answer, when it sent one
  myOfferStatus: string | null;
}

export interface ClientNote {
  id: string;
  companyClientId: string;
  requestId: string | null;
  title: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyClientDetails extends CompanyClient {
  requests: ClientRequest[];
  invoices: ServiceInvoice[];
  notes: ClientNote[];
}

/** One row of the invoice's client picker (frames 01, 03). */
export interface ClientCandidate {
  // The list entry; null for someone it dealt with but hasn't added («+»)
  clientId: string | null;
  identityId: string | null;
  name: string;
  internalName: string | null;
  avatarUrl: string | null;
  phone: string | null;
  email: string | null;
  isExternal: boolean;
  inList: boolean;
  hasRequest: boolean;
  requestsCount: number;
  invoicesCount: number;
  lastDealtAt: string | null;
  lastInvoiceAt: string | null;
}

export interface ClientRequestExtras {
  invoicesCount: number;
  invoicesTotal: number;
  invoices: ServiceInvoice[];
  notes: ClientNote[];
}

export interface SmsAllowance {
  total: number;
  used: number;
  remaining: number;
  periodEndsAt: string | null;
  // Whether texts can go out at all
  available: boolean;
}

export interface ListClientsQuery {
  search?: string;
  filter?: ClientFilter;
  sort?: ClientSort;
  // Business Stories A3: one client list's members
  listId?: string;
}

export interface UpdateClientPayload {
  internalName?: string;
  color?: string | null;
  status?: ClientStatus;
  pinned?: boolean;
}

export interface ClientNotePayload {
  title: string;
  body: string;
  requestId?: string | null;
}

const BASE = '/users/profile/clients';

// Drops empty values so the API applies its defaults
const clean = (q: Record<string, string | undefined>) =>
  Object.fromEntries(
    Object.entries(q).filter(([, v]) => v !== undefined && v.trim() !== ''),
  );

export const companyClientsService = {
  list: async ({
    search,
    filter,
    sort,
    listId,
  }: ListClientsQuery = {}): Promise<{
    stats: ClientStats;
    items: CompanyClient[];
  }> => {
    const response = await apiClient.get(BASE, {
      params: clean({ search: search?.trim(), filter, sort, listId }),
    });
    return response.data;
  },

  candidates: async (search?: string): Promise<ClientCandidate[]> => {
    const response = await apiClient.get<ClientCandidate[]>(
      `${BASE}/candidates`,
      { params: clean({ search: search?.trim() }) },
    );
    return response.data;
  },

  /** «+» on someone it dealt with. */
  addUser: async (identityId: string): Promise<CompanyClient> => {
    const response = await apiClient.post<CompanyClient>(BASE, { identityId });
    return response.data;
  },

  /** «اضافة عميل خارجي»: at least a phone or an email. */
  addExternal: async (data: {
    name: string;
    phone?: string;
    email?: string;
  }): Promise<CompanyClient> => {
    const response = await apiClient.post<CompanyClient>(BASE, data);
    return response.data;
  },

  get: async (id: string): Promise<CompanyClientDetails> => {
    const response = await apiClient.get<CompanyClientDetails>(
      `${BASE}/${id}`,
    );
    return response.data;
  },

  update: async (
    id: string,
    data: UpdateClientPayload,
  ): Promise<CompanyClient> => {
    const response = await apiClient.patch<CompanyClient>(
      `${BASE}/${id}`,
      data,
    );
    return response.data;
  },

  /** Removes the entry and its notes; invoices and requests stay. */
  remove: async (id: string): Promise<void> => {
    await apiClient.delete(`${BASE}/${id}`);
  },

  addNote: async (id: string, data: ClientNotePayload): Promise<ClientNote> => {
    const response = await apiClient.post<ClientNote>(
      `${BASE}/${id}/notes`,
      data,
    );
    return response.data;
  },

  updateNote: async (
    id: string,
    noteId: string,
    data: Partial<ClientNotePayload>,
  ): Promise<ClientNote> => {
    const response = await apiClient.patch<ClientNote>(
      `${BASE}/${id}/notes/${noteId}`,
      data,
    );
    return response.data;
  },

  removeNote: async (id: string, noteId: string): Promise<void> => {
    await apiClient.delete(`${BASE}/${id}/notes/${noteId}`);
  },

  /** A request opened from the client's page: its invoices and notes. */
  requestExtras: async (
    id: string,
    requestId: string,
  ): Promise<ClientRequestExtras> => {
    const response = await apiClient.get<ClientRequestExtras>(
      `${BASE}/${id}/requests/${requestId}`,
    );
    return response.data;
  },

  smsAllowance: async (): Promise<SmsAllowance> => {
    const response = await apiClient.get<SmsAllowance>(
      '/users/profile/sms-allowance',
    );
    return response.data;
  },
};

/** The name the company sees: its internal name first. */
export const clientDisplayName = (c: {
  name: string;
  internalName: string | null;
}) => c.internalName?.trim() || c.name;
