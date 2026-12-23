import apiClient from '@/shared/api/api';

export type TemplateStyle = 'navy' | 'gold' | 'red' | 'green';

/** Business Stories F4: what a story keeps of its template. */
export interface StoryOverlay {
  template: string;
  title: string;
  tag?: string;
  style: TemplateStyle;
  showPrice: boolean;
}

/** A built-in «قالب» (data on the API: edited there, not in the app). */
export interface BuiltInTemplate {
  key: string;
  name: { ar: string; en: string };
  tag: { ar: string; en: string };
  title: { ar: string; en: string };
  style: TemplateStyle;
  needsListing: boolean;
  showPrice: boolean;
}

export interface MyTemplate {
  id: string;
  name: string;
  overlay: StoryOverlay;
  createdAt: string;
}

const BASE = '/business-stories/templates';

export const templatesService = {
  list: async () => (await apiClient.get<{ builtIn: BuiltInTemplate[]; mine: MyTemplate[] }>(BASE)).data,
  save: async (name: string, overlay: StoryOverlay) =>
    (await apiClient.post<MyTemplate>(BASE, { name, overlay })).data,
  remove: async (id: string) => {
    await apiClient.delete(`${BASE}/${id}`);
  },
};
