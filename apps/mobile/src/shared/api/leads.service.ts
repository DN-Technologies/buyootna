import apiClient from '@/shared/api/api';

// Business Stories C4 «العملاء المحتملون»: the active business profile's
// own leads. 404 while the `business-stories` flag is off for the account.

const BASE = '/business-stories/leads';

export type LeadStatus =
  | 'VIEWED'
  | 'INTERESTED'
  | 'CONVERSATION'
  | 'VIEWING_REQUESTED'
  | 'QUALIFIED'
  | 'CONVERTED'
  | 'LOST';

/** The stages a person sets by hand; the rest come from what customers do. */
export type ManualLeadStatus = 'QUALIFIED' | 'CONVERTED' | 'LOST';

export type LeadActivityKind =
  | 'INTERESTED'
  | 'DETAILS_REQUESTED'
  | 'VIEWING_REQUESTED'
  | 'MANUAL'
  | 'OTHER';

export interface Lead {
  id: string;
  status: LeadStatus;
  customer: { identityId: string; name: string; avatarUrl: string | null };
  // null: about the business, or the listing was deleted
  property: {
    id: string;
    type: string;
    category: string;
    location: string;
    coverUrl: string | null;
    active: boolean;
  } | null;
  firstStory: { id: string; publishedAt: string | null } | null;
  // Its «قائمة العملاء» entry, when the customer is in the book
  clientId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LeadActivity {
  id: string;
  from: LeadStatus | null;
  to: LeadStatus;
  kind: LeadActivityKind;
  note: string | null;
  at: string;
}

export interface LeadDetail extends Lead {
  activities: LeadActivity[];
}

export interface LeadsPage {
  items: Lead[];
  nextCursor: string | null;
  // Per stage, and ALL
  counts: Partial<Record<LeadStatus | 'ALL', number>>;
}

export const leadsService = {
  list: async (params: {
    status?: LeadStatus;
    cursor?: string;
    limit?: number;
  }): Promise<LeadsPage> => {
    const response = await apiClient.get<LeadsPage>(BASE, { params });
    return response.data;
  },
  get: async (id: string): Promise<LeadDetail> => {
    const response = await apiClient.get<LeadDetail>(`${BASE}/${id}`);
    return response.data;
  },
  setStatus: async (
    id: string,
    body: { status: ManualLeadStatus; note?: string },
  ): Promise<LeadDetail> => {
    const response = await apiClient.patch<LeadDetail>(`${BASE}/${id}/status`, body);
    return response.data;
  },
  /** «إضافة للعملاء» (repeat-safe): the client-book entry. */
  addToClients: async (id: string): Promise<{ clientId: string }> => {
    const response = await apiClient.post<{ clientId: string }>(`${BASE}/${id}/client`);
    return response.data;
  },
};
