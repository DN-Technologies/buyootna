import type { BuiltInTemplate, StoryOverlay, TemplateStyle } from '@/shared/api/templates.service';
import { isEnglish, t } from '@/shared/i18n';

/** Each style's colours: the tag's background, the title's backing. */
export const TEMPLATE_COLORS: Record<TemplateStyle, { tag: string; tagText: string; band: string }> = {
  navy: { tag: '#15304D', tagText: '#FFFFFF', band: 'rgba(21,48,77,0.82)' },
  gold: { tag: '#C9A227', tagText: '#111111', band: 'rgba(17,17,17,0.72)' },
  red: { tag: '#B42318', tagText: '#FFFFFF', band: 'rgba(17,17,17,0.72)' },
  green: { tag: '#1E7A4C', tagText: '#FFFFFF', band: 'rgba(17,17,17,0.72)' },
};

export const TITLE_MAX = 60;
export const TAG_MAX = 24;

/** What a template fills its title from: the linked listing. */
export interface TemplateListing {
  type?: string | null;
  location?: string | null;
  area?: number | null;
}

const local = (text: { ar: string; en: string }) => (isEnglish ? text.en : text.ar);

/**
 * A built-in template made into the story's overlay: its title with
 * {{type}}, {{location}}, {{area}} from the linked listing (a missing one
 * and the space around it drop out), cut to the limits.
 */
export function overlayFrom(template: BuiltInTemplate, listing: TemplateListing | null): StoryOverlay {
  const values: Record<string, string> = {
    type: listing?.type ?? '',
    location: listing?.location ?? '',
    area: listing?.area ? t('storyTemplates.area', { n: Math.round(listing.area) }) : '',
  };
  const title = local(template.title)
    .replace(/\{\{(\w+)\}\}/g, (_, name: string) => values[name] ?? '')
    .replace(/\s+/g, ' ')
    .replace(/\s+(في|in)\s*$/u, '')
    .trim();
  return {
    template: template.key,
    title: (title || local(template.name)).slice(0, TITLE_MAX),
    tag: local(template.tag).slice(0, TAG_MAX),
    style: template.style,
    showPrice: template.showPrice,
  };
}

export const templateName = (template: BuiltInTemplate) => local(template.name);
