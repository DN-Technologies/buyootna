import apiClient from '@/shared/api/api';

/** { [flagKey]: on? } resolved by the API for the signed-in account. */
export type FeatureFlags = Record<string, boolean>;

export const featureFlagsService = {
  get: async (): Promise<FeatureFlags> => {
    const response = await apiClient.get<FeatureFlags>('/config/flags');
    return response.data;
  },
};
