import type { OfficeDashboard } from '@/features/office/types';
import apiClient from '@/shared/api/api';
import { CompanyServiceItemData } from '@/shared/components/company/CompanyServicesTab';
import { ResponseTime } from '@/shared/utils/helpers/activity';
import type { WorkingDay } from '@/shared/utils/workingHours';
import { PropertyDto } from '@/types/feed';

export interface OfficeHeaderData {
  id: string;
  userId?: string;
  name: string;
  logoUrl?: string;
  coverUrl?: string | null;
  isVerified?: boolean;
  isActiveNow?: boolean;
  lastSeenAt?: string | null;
  rating: number;
  reviewsCount: number;
  bio?: string;
  location?: string;
  // The address's map pin (null: not picked on the map yet)
  latitude?: number | null;
  longitude?: number | null;
  licenseNumber?: string;
  listingsCount: number;
  servicesCount: number;
  responseTime?: ResponseTime | null;
  instagramUrl?: string;
  twitterUrl?: string;
  phone?: string;
  whatsapp?: string;
}

export interface OfficeDetailsResponse extends OfficeHeaderData {
  // مواعيد العمل as the office set them (null: not set)
  workingHours?: WorkingDay[] | null;
  services: CompanyServiceItemData[];
  properties: PropertyDto[];
}

/** «اختر نوع الخدمة» (Figma 4494:142347); the API accepts these only. */
export const OFFICE_SERVICE_TYPES = [
  'البحث عن عقار للايجار',
  'البحث عن عقار للشراء',
  'البحث عن طلبات للبدل',
] as const;

export interface OfficeServiceInput {
  type: string;
  title: string;
  description: string;
}

export interface OfficeService extends OfficeServiceInput {
  id: string;
  createdAt: string;
}

/** «ادارة الاعلانات»: the office's switches. */
export interface OfficeAdSettings {
  allowCall: boolean;
  notifyExpiry: boolean;
  notifyMessages: boolean;
}

export const officeService = {
  getAdSettings: async (): Promise<OfficeAdSettings> => {
    const response = await apiClient.get<OfficeAdSettings>(
      '/offices/me/ad-settings',
    );
    return response.data;
  },

  updateAdSettings: async (
    patch: Partial<OfficeAdSettings>,
  ): Promise<OfficeAdSettings> => {
    const response = await apiClient.patch<OfficeAdSettings>(
      '/offices/me/ad-settings',
      patch,
    );
    return response.data;
  },

  /** «إضافة خدمة»: one service for the signed-in office. */
  createService: async (input: OfficeServiceInput): Promise<OfficeService> => {
    const response = await apiClient.post<{ service: OfficeService }>(
      '/offices/me/services',
      input,
    );
    return response.data.service;
  },

  /**
   * The signed-in office's home: stats, ad-package state, its active ads
   * and its services (403 for any other persona).
   */
  getDashboard: async (): Promise<OfficeDashboard> => {
    const response = await apiClient.get<OfficeDashboard>(
      '/offices/me/dashboard',
    );
    return response.data;
  },

  /**
   * Fetches full office profile details by profile ID or user ID.
   */
  getOfficeDetails: async (id: string): Promise<OfficeDetailsResponse> => {
    const response = await apiClient.get<OfficeDetailsResponse>(
      `/users/office/${id}`,
    );
    return response.data;
  },
};
