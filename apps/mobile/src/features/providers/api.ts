import apiClient from '@/shared/api/api';
import type { ProviderStatus } from '@/shared/store/useAuthStore';
import type { PickedImage } from '@/shared/utils/pickImage';
import type { WorkingDay } from '@/shared/utils/workingHours';

/** «مزود خدمة فردي»: the `individual-providers` flag gates all of it. */
export const PROVIDERS_FLAG = 'individual-providers';

export interface ProviderTrade {
  id: string;
  label: string;
  services: { id: string; label: string }[];
}

/** GET /providers/me: the provider's own profile and its review. */
export type ProviderBadge = 'VERIFIED' | 'EXPIRED' | 'NONE';

export interface ProviderProfile {
  identityId: string;
  name: string;
  avatarUrl: string | null;
  dateOfBirth: string | null;
  mainTrade: string;
  trades: string[];
  services: string[];
  serviceAreas: string[];
  experienceYears: number | null;
  bio: string | null;
  workingHours: WorkingDay[] | null;
  acceptingRequests: boolean;
  portfolio: string[];
  certificates: string[];
  status: ProviderStatus;
  // What the admin asked to fix: { field -> reason }
  reviewIssues: Record<string, string> | null;
  // «موثّق»: approved with a valid civil ID; EXPIRED once it ends (older
  // servers don't send it)
  badge?: ProviderBadge;
  submittedAt: string | null;
  reviewedAt: string | null;
  identityCheck: {
    id: string;
    status: ProviderStatus;
    issues: Record<string, string> | null;
    submittedAt: string | null;
    reviewedAt: string | null;
    civilIdExpiry?: string | null;
    hasImages: boolean;
  } | null;
}

export interface ProviderDetails {
  name?: string;
  dateOfBirth?: string;
  mainTrade?: string;
  trades?: string[];
  services?: string[];
  serviceAreas?: string[];
  experienceYears?: number;
  bio?: string;
  workingHours?: WorkingDay[] | null;
  acceptingRequests?: boolean;
}

export interface IdentityCheckInput {
  front: PickedImage;
  back: PickedImage;
  selfie: PickedImage;
  civilIdNumber: string;
  civilIdExpiry?: string;
}

/** Kuwait's governorates as the API takes them (providers.dto.ts). */
// i18n-ok: saved as it is, shown through serviceAreaName
export const ALL_AREAS = 'جميع المحافظات';
export const SERVICE_AREAS = [
  ALL_AREAS,
  // i18n-ok: saved as it is
  'العاصمة',
  // i18n-ok: saved as it is
  'حولي',
  // i18n-ok: saved as it is
  'الفروانية',
  // i18n-ok: saved as it is
  'مبارك الكبير',
  // i18n-ok: saved as it is
  'الأحمدي',
  // i18n-ok: saved as it is
  'الجهراء',
];

export const EXTRA_TRADES_MAX = 2;
export const PORTFOLIO_MAX = 10;
export const BIO_MAX = 500;

const MULTIPART = { headers: { 'Content-Type': 'multipart/form-data' } };

const filePart = (image: PickedImage) =>
  ({
    uri: image.uri,
    name: image.name || 'photo.jpg',
    type: image.mimeType || 'image/jpeg',
  }) as unknown as Blob;

export const providersApi = {
  trades: async (): Promise<ProviderTrade[]> =>
    (await apiClient.get<ProviderTrade[]>('/providers/trades')).data,

  /** Adds the provider profile to the signed-in account (a DRAFT). */
  create: async (
    details: ProviderDetails & { name: string; mainTrade: string },
  ): Promise<ProviderProfile> =>
    (
      await apiClient.post<ProviderProfile>('/providers/me', {
        ...details,
        // Ticked on the trades step; the API records it
        acceptTerms: true,
      })
    ).data,

  mine: async (): Promise<ProviderProfile> =>
    (await apiClient.get<ProviderProfile>('/providers/me')).data,

  update: async (details: ProviderDetails): Promise<ProviderProfile> =>
    (await apiClient.patch<ProviderProfile>('/providers/me', details)).data,

  setAvatar: async (image: PickedImage): Promise<ProviderProfile> => {
    const form = new FormData();
    form.append('avatar', filePart(image));
    return (
      await apiClient.post<ProviderProfile>('/providers/me/avatar', form, MULTIPART)
    ).data;
  },

  addPortfolio: async (images: PickedImage[]): Promise<ProviderProfile> => {
    const form = new FormData();
    images.forEach((image) => form.append('photos', filePart(image)));
    return (
      await apiClient.post<ProviderProfile>('/providers/me/portfolio', form, MULTIPART)
    ).data;
  },

  removePortfolio: async (url: string): Promise<ProviderProfile> =>
    (
      await apiClient.delete<ProviderProfile>('/providers/me/portfolio', {
        params: { url },
      })
    ).data,

  /** The civil ID's two sides and a selfie, kept private by the API. */
  identityCheck: async (input: IdentityCheckInput) => {
    const form = new FormData();
    form.append('front', filePart(input.front));
    form.append('back', filePart(input.back));
    form.append('selfie', filePart(input.selfie));
    form.append('civilIdNumber', input.civilIdNumber);
    if (input.civilIdExpiry) form.append('civilIdExpiry', input.civilIdExpiry);
    // Ticked on the screen: the API refuses the check without it
    form.append('declaration', 'true');
    return (
      await apiClient.post<{ id: string; status: ProviderStatus }>(
        '/providers/me/identity-check',
        form,
        MULTIPART,
      )
    ).data;
  },

  submit: async (): Promise<ProviderProfile> =>
    (await apiClient.post<ProviderProfile>('/providers/me/submit')).data,
};
