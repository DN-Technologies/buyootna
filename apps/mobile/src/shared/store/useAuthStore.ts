import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

import apiClient, {
  holdRequestsForNewToken,
  setAuthToken,
  setOnUnauthorized,
} from '@/shared/api/api';
import { t } from '@/shared/i18n';
import { socketService } from '@/shared/services/socket.service';
import type { WorkingDay } from '@/shared/utils/workingHours';

import { clearIdentityScopedStores } from './identityScopedStores';
import { hasInstallStorage } from './installStorage';
import { useChatStore } from './useChatStore';

// PROVIDER: «مزود خدمة فردي», an electrician, plumber… on their own
// (behind the individual-providers flag)
export type IdentityType = 'INDIVIDUAL' | 'COMPANY' | 'OFFICE' | 'PROVIDER';

// Lives in AsyncStorage, which — unlike the iOS Keychain — is wiped when
// the app is deleted. Its absence therefore signals a fresh install, and
// any Keychain session left over from a previous install must be dropped
// (QA: session survived delete + reinstall).
const INSTALL_SENTINEL_KEY = '@buyootna/install-sentinel';

export interface IndividualData {
  name: string | null;
  whatsapp: string | null;
  avatarUrl: string | null;
}

export interface CompanyData {
  id?: string;
  name: string;
  logoUrl: string | null;
  // Profile cover (3:1); null: the navy band
  coverUrl?: string | null;
  services?: string | null;
  hqLocation?: string | null;
  serviceAreas?: string | null;
  // التخصص, e.g. "مكتب هندسي"
  specialty?: string | null;
  about?: string | null;
  // مواعيد العمل, as saved (see shared/utils/workingHours)
  workingHours?: WorkingDay[] | null;
  // The HQ's map point (picked on edit profile)
  latitude?: number | null;
  longitude?: number | null;
  licenseActivity?: string | null;
  licenseNumber?: string;
  licenseExpiry?: string | null;
  licenseFileUrl?: string | null;
  isVerified?: boolean;
  status?: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export interface OfficeData {
  id?: string;
  name: string;
  logoUrl: string | null;
  // Profile cover (3:1); null: the navy band
  coverUrl?: string | null;
  services?: string | null;
  hqLocation?: string | null;
  // The address's map pin; null: picked before pins were saved
  latitude?: number | null;
  longitude?: number | null;
  about?: string | null;
  // مواعيد العمل, as saved (see shared/utils/workingHours)
  workingHours?: WorkingDay[] | null;
  licenseActivity?: string | null;
  licenseNumber?: string;
  licenseExpiry?: string | null;
  licenseFileUrl?: string | null;
  isVerified?: boolean;
  status?: 'PENDING' | 'APPROVED' | 'REJECTED';
}

/** Where a provider's application stands (GET /providers/me has the rest). */
export type ProviderStatus =
  | 'DRAFT'
  | 'PENDING'
  | 'CHANGES_REQUESTED'
  | 'APPROVED'
  | 'REJECTED';

export interface ProviderData {
  name: string;
  avatarUrl: string | null;
  status?: ProviderStatus;
}

export interface Identity {
  id: string;
  type: IdentityType;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  individualData?: IndividualData | null;
  companyData?: CompanyData | null;
  officeData?: OfficeData | null;
  providerData?: ProviderData | null;
}

export interface User {
  id: string;
  email: string | null;
  phone: string | null;
  whatsapp?: string | null;
  isDisabled: boolean;
  isBlocked: boolean;
  createdAt: string;
  // Legacy fields (for backward compatibility)
  role?: IdentityType | null;
  name?: string | null;
  avatarUrl?: string | null;
  freeAdsRemaining?: number | null;
}

export interface AuthState {
  user: User | null;
  activeIdentity: Identity | null;
  identities: Identity[];
  token: string | null;
  sessionId: string | null;
  isLoading: boolean;

  // Actions
  setAuth: (
    user: User,
    activeIdentity: Identity,
    identities: Identity[],
    token: string,
    sessionId: string
  ) => Promise<void>;
  switchIdentity: (identityId: string) => Promise<void>;
  logout: () => Promise<void>;
  loadPersistedAuth: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateActiveIdentity: (identity: Identity) => void;
  addIdentity: (identity: Identity) => void;
  removeIdentity: (identityId: string) => void;
}

// interface LoginResponse {
//   access_token: string;
//   user: User;
//   activeIdentity: Identity;
//   identities: Identity[];
// }

interface SwitchIdentityResponse {
  access_token: string;
  sessionId: string;
  user: User;
  activeIdentity: Identity;
  identities: Identity[];
}

export const useAuthStore = create<AuthState>((set, get) => {
  // Wire up the 401 callback once the store is created
  setOnUnauthorized(() => {
    get().logout();
  });

  return {
    user: null,
    activeIdentity: null,
    identities: [],
    token: null,
    sessionId: null,
    isLoading: true,

    // Called immediately on login or successful registration
    setAuth: async (user, activeIdentity, identities, token, sessionId) => {
      try {
        await SecureStore.setItemAsync('auth_token', token);
        await SecureStore.setItemAsync('session_id', sessionId);
        setAuthToken(token);
        socketService.connect(token);
        set({
          user,
          activeIdentity,
          identities,
          token,
          sessionId,
          isLoading: false,
        });
      } catch (e) {
        console.error('Failed to save secure token:', e);
      }
    },

    // Switch to a different identity. The new profile shows at once (its
    // screens can open and start loading); their requests wait for the new
    // token (holdRequestsForNewToken). If the switch fails, the previous
    // profile comes back and the error is thrown for the caller to report.
    switchIdentity: async (identityId: string) => {
      const previous = get();
      const target = previous.identities.find((i) => i.id === identityId);

      const release = holdRequestsForNewToken();
      const request = apiClient.post<SwitchIdentityResponse>(
        '/auth/identity/switch',
        { identityId },
        { skipTokenHold: true },
      );

      // Nothing of the old profile may show in the new one's screens
      socketService.disconnect();
      clearIdentityScopedStores();
      useChatStore.getState().clear();
      if (target) {
        set({
          activeIdentity: { ...target, isActive: true },
          identities: previous.identities.map((i) => ({
            ...i,
            isActive: i.id === identityId,
          })),
        });
      }

      try {
        const { access_token, sessionId, user, activeIdentity, identities } =
          (await request).data;

        // In memory first: the held requests go out with it on release
        setAuthToken(access_token);
        set({
          user,
          activeIdentity,
          identities,
          token: access_token,
          sessionId,
        });
        release();
        socketService.connect(access_token);
        await SecureStore.setItemAsync('auth_token', access_token);
      } catch (e) {
        console.error('Failed to switch identity:', e);
        set({
          activeIdentity: previous.activeIdentity,
          identities: previous.identities,
        });
        release();
        if (previous.token) socketService.connect(previous.token);
        throw e;
      }
    },

    // Completely clears auth context on logout or session expiration
    logout: async () => {
      const { sessionId } = get();
      if (sessionId) {
        // Best-effort — local logout must always succeed even if this fails
        // (offline, expired token, etc).
        apiClient.delete(`/devices/${sessionId}`).catch(() => undefined);
      }

      try {
        await SecureStore.deleteItemAsync('auth_token');
        await SecureStore.deleteItemAsync('session_id');
        setAuthToken(null);
        socketService.disconnect();
        clearIdentityScopedStores();
        useChatStore.getState().clear();
        set({
          user: null,
          activeIdentity: null,
          identities: [],
          token: null,
          sessionId: null,
          isLoading: false,
        });
      } catch (e) {
        console.error('Failed to delete secure token:', e);
      }
    },

    // Called once when the app cold boots to check if a valid session exists
    loadPersistedAuth: async () => {
      try {
        // iOS Keychain items survive app deletion, so a reinstall would
        // otherwise resurrect the previous session. AsyncStorage is wiped
        // on uninstall: a missing sentinel means this is a fresh install,
        // and any Keychain session left behind must be dropped. Failure
        // mode is fail-secure — if sentinel handling throws, we fall into
        // the outer catch and boot logged out.
        //
        // Binaries without the AsyncStorage native module (older 1.4.0
        // builds reached by OTA) skip the check: there every call throws,
        // and the fail-secure path would log the user out on every launch.
        if (hasInstallStorage()) {
          const installSentinel = await AsyncStorage.getItem(
            INSTALL_SENTINEL_KEY,
          );
          if (!installSentinel) {
            await SecureStore.deleteItemAsync('auth_token');
            await SecureStore.deleteItemAsync('session_id');
            await AsyncStorage.setItem(INSTALL_SENTINEL_KEY, '1');
            set({ token: null, sessionId: null, isLoading: false });
            return;
          }
          await AsyncStorage.setItem(INSTALL_SENTINEL_KEY, '1');
        }

        const token = await SecureStore.getItemAsync('auth_token');
        if (token) {
          const sessionId = await SecureStore.getItemAsync('session_id');
          setAuthToken(token);
          socketService.connect(token);
          set({ token, sessionId });
          try {
            const response = await apiClient.get<{
              user: User;
              activeIdentity: Identity;
              identities: Identity[];
            }>('/users/me');

            if (response.data) {
              const { user, activeIdentity, identities } = response.data;
              set({
                user,
                activeIdentity: activeIdentity || null,
                identities: identities || [],
                isLoading: false,
              });
            } else {
              set({ isLoading: false });
            }
          } catch {
            set({ isLoading: false });
          }
        } else {
          set({ isLoading: false });
        }
      } catch {
        set({ isLoading: false });
      }
    },

    refreshProfile: async () => {
      const { token } = useAuthStore.getState();
      if (!token) return;

      try {
        const response = await apiClient.get<{
          user: User;
          activeIdentity: Identity;
          identities: Identity[];
        }>('/users/me');

        if (response.data) {
          const { user, activeIdentity, identities } = response.data;
          set({
            user,
            activeIdentity: activeIdentity || null,
            identities: identities || [],
          });
        }
      } catch (e) {
        console.warn('Could not refresh user profile:', e);
      }
    },

    // Update active identity after profile edit
    updateActiveIdentity: (identity: Identity) => {
      const { identities } = get();
      const updatedIdentities = identities.map((i) =>
        i.id === identity.id ? identity : i
      );
      set({
        activeIdentity: identity,
        identities: updatedIdentities,
      });
    },

    // Add a new identity to the list
    addIdentity: (identity: Identity) => {
      const { identities } = get();
      set({
        identities: [...identities, identity],
      });
    },

    // Remove an identity from the list
    removeIdentity: (identityId: string) => {
      const { identities, activeIdentity } = get();
      const updatedIdentities = identities.filter((i) => i.id !== identityId);

      // If removed identity was active, switch to first available
      if (activeIdentity?.id === identityId && updatedIdentities.length > 0) {
        const newActive = updatedIdentities[0];
        get().switchIdentity(newActive.id);
      }

      set({ identities: updatedIdentities });
    },
  };
});

// Helper hook for identity-related utilities
export function getIdentityDisplayName(identity: Identity | null): string {
  if (!identity) return t('discover.property.user');

  switch (identity.type) {
    case 'INDIVIDUAL':
      return identity.individualData?.name || t('discover.property.user');
    case 'COMPANY':
      return identity.companyData?.name || t('auth.accountType.company');
    case 'OFFICE':
      return identity.officeData?.name || t('officeApp.more.office');
    case 'PROVIDER':
      return identity.providerData?.name || t('chat.provider');
    default:
      return t('discover.property.user');
  }
}

export function getIdentityAvatarUrl(identity: Identity | null): string | null {
  if (!identity) return null;

  switch (identity.type) {
    case 'INDIVIDUAL':
      return identity.individualData?.avatarUrl || null;
    case 'COMPANY':
      return identity.companyData?.logoUrl || null;
    case 'OFFICE':
      return identity.officeData?.logoUrl || null;
    case 'PROVIDER':
      return identity.providerData?.avatarUrl || null;
    default:
      return null;
  }
}

export function isVerifiedIdentity(identity: Identity | null): boolean {
  if (!identity) return false;

  switch (identity.type) {
    case 'COMPANY':
      return identity.companyData?.isVerified || false;
    case 'OFFICE':
      return identity.officeData?.isVerified || false;
    default:
      return false;
  }
}
