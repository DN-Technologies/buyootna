import apiClient from '@/shared/api/api';
import type { ServiceInvoice } from '@/shared/api/serviceInvoices.service';
import { CompanyProjectItemData } from '@/shared/components/company/CompanyGalleryTab';
import { CompanyHeaderData } from '@/shared/components/company/CompanyHeaderCard';
import { CompanyServiceItemData } from '@/shared/components/company/CompanyServicesTab';
import type { WorkingDay } from '@/shared/utils/workingHours';

export type InvoiceSendOutcome =
  | 'sent'
  | 'failed'
  | 'skipped'
  | 'no_allowance'
  | 'limit';

export interface CompanyDetailsResponse extends CompanyHeaderData {
  userId: string;
  phone?: string;
  whatsapp?: string;
  services: CompanyServiceItemData[];
  projects: CompanyProjectItemData[];
  // مواعيد العمل as the company set them (null: not set)
  workingHours?: WorkingDay[] | null;
  // «التخصص» (the services catalogue's مجال التخصص); null for older
  // companies that never set one
  specialty?: string | null;
}

// One of the current company's projects, as GET /users/profile/projects
// returns it
export interface MyCompanyProject {
  id: string;
  title: string;
  description: string;
  images: string[];
  // حالة ظهور المشروع: hidden ones are off the public profile
  isHidden: boolean;
  createdAt: string;
}

// One sub-service (a CompanyService row)
export interface MyCompanyService {
  id: string;
  type: string;
  // "اخرى" services carry their own title
  title: string | null;
  description?: string | null;
  isHidden?: boolean;
  createdAt?: string;
}

// The company's service, as GET /users/profile/services returns it
export interface MyCompanyServices {
  specialty: string | null;
  // «اخفاء الخدمة»: off the profile, cards and search
  servicesHidden?: boolean;
  description?: string | null;
  createdAt?: string | null;
  services: MyCompanyService[];
}

// What تعديل الخدمة can change
export interface ServicesUpdate {
  servicesHidden?: boolean;
  // Each sub-service's own visibility and «الوصف»
  rows?: { id: string; isHidden?: boolean; description?: string }[];
}

// What تعديل المشروع can change
export interface ProjectUpdate {
  title?: string;
  description?: string;
  images?: string[];
  isHidden?: boolean;
}

export const companyService = {
  /**
   * Fetches full company profile details by profile ID or user ID.
   */
  getCompanyDetails: async (id: string): Promise<CompanyDetailsResponse> => {
    const response = await apiClient.get<CompanyDetailsResponse>(
      `/users/company/${id}`,
    );
    return response.data;
  },

  /**
   * Creates a portfolio project for the current company profile.
   */
  createProject: async (data: {
    title: string;
    description: string;
    images: string[];
  }): Promise<{ success: boolean }> => {
    const response = await apiClient.post('/users/profile/projects', data);
    return response.data;
  },

  /**
   * Adds services to the current company: one per chosen type. The first
   * one fixes the company's specialty.
   */
  createService: async (data: {
    specialty: string;
    types: string[];
    title?: string;
    // Each service's own «الوصف»; only the ones written
    descriptions?: { type: string; description: string }[];
  }): Promise<{ success: boolean; created: number }> => {
    const response = await apiClient.post('/users/profile/services', data);
    return response.data;
  },

  /**
   * The current company's services and its specialty.
   */
  getMyServices: async (): Promise<MyCompanyServices> => {
    const response = await apiClient.get('/users/profile/services');
    return response.data;
  },

  /** One sub-service hidden from the profile, or shown again. */
  setServiceHidden: async (
    id: string,
    isHidden: boolean,
  ): Promise<{ success: boolean }> => {
    const response = await apiClient.patch(`/users/profile/services/${id}`, {
      isHidden,
    });
    return response.data;
  },

  /**
   * تعديل الخدمة's save: the whole service hidden or shown, and each
   * sub-service's visibility and description.
   */
  updateServices: async (
    patch: ServicesUpdate,
  ): Promise<MyCompanyServices> => {
    const response = await apiClient.patch('/users/profile/services', patch);
    return response.data;
  },

  /** حذف الخدمة نهائيا: every sub-service, and the specialty is cleared. */
  deleteAllServices: async (): Promise<{ success: boolean; deleted: number }> => {
    const response = await apiClient.delete('/users/profile/services');
    return response.data;
  },

  /**
   * Removes one of the current company's services.
   */
  deleteService: async (id: string): Promise<{ success: boolean }> => {
    const response = await apiClient.delete(`/users/profile/services/${id}`);
    return response.data;
  },

  /**
   * The current company's معرض الأعمال projects, newest first.
   */
  getMyProjects: async (): Promise<MyCompanyProject[]> => {
    const response = await apiClient.get('/users/profile/projects');
    return response.data;
  },

  /**
   * Removes one of the current company's معرض الأعمال projects.
   */
  deleteProject: async (id: string): Promise<{ success: boolean }> => {
    const response = await apiClient.delete(`/users/profile/projects/${id}`);
    return response.data;
  },

  /**
   * Edits one of the current company's projects (text, photos, and
   * حالة ظهور المشروع).
   */
  updateProject: async (
    id: string,
    patch: ProjectUpdate,
  ): Promise<{ success: boolean; project: MyCompanyProject }> => {
    const response = await apiClient.patch(
      `/users/profile/projects/${id}`,
      patch,
    );
    return response.data;
  },

  /** اخفاء / اظهار جميع المشاريع. */
  setAllProjectsHidden: async (
    isHidden: boolean,
  ): Promise<{ success: boolean; updated: number }> => {
    const response = await apiClient.patch('/users/profile/projects', {
      isHidden,
    });
    return response.data;
  },

  /** حذف الكل: every project of the current company. */
  deleteAllProjects: async (): Promise<{ success: boolean; deleted: number }> => {
    const response = await apiClient.delete('/users/profile/projects');
    return response.data;
  },

  /**
   * Issues a service invoice from the current company persona. With
   * requestId (one of its accepted requests) it reaches that client's
   * فواتير الخدمات; otherwise clientName names a client outside the app.
   */
  createInvoice: async (data: {
    requestId?: string;
    // A client from «قائمة العملاء», or an app user it dealt with
    clientId?: string;
    identityId?: string;
    // «الاسم في الفاتورة»; with neither id above, a client outside the app
    clientName?: string;
    clientPhone?: string;
    clientEmail?: string;
    saveToClients?: boolean;
    // Outside clients only: send the private link
    send?: { email?: boolean; sms?: boolean };
    title: string;
    warrantyMonths?: string;
    issueDate: string;
    project?: string;
    clientLocation?: string;
    dueDate?: string;
    items: { name: string; price: number; qty: number }[];
    discount?: number;
  }): Promise<{
    success: boolean;
    // The issued invoice as every invoice view (its PDF is shared from it)
    invoice: ServiceInvoice;
    // What went out to an outside client
    sent?: { email: InvoiceSendOutcome; sms: InvoiceSendOutcome };
  }> => {
    const response = await apiClient.post('/users/profile/invoices', data);
    return response.data;
  },
};
