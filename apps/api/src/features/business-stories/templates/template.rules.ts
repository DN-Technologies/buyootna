import { BadRequestException } from '@nestjs/common';

import { assertCleanContent } from '../../../core/content-filter/content-filter';
import {
  BUILT_IN_TEMPLATES,
  TEMPLATE_STYLES,
  type TemplateStyle,
} from './templates.data';

export const TEMPLATE_LIMITS = {
  titleMax: 60,
  tagMax: 24,
  nameMax: 40,
  // «قوالبي» per business
  mine: 20,
} as const;

export const TEMPLATE_TEXT = {
  tooMany: 'يمكن حفظ 20 قالباً على الأكثر',
  notFound: 'القالب غير موجود',
  badTemplate: 'قالب غير صالح',
} as const;

// `custom` for a story made from one of «قوالبي»
export const OVERLAY_TEMPLATE_KEYS = [
  ...BUILT_IN_TEMPLATES.map((t) => t.key),
  'custom',
];

/** What a story keeps of its template (Story.overlay, StoryTemplate.overlay). */
export interface StoryOverlay {
  template: string;
  title: string;
  tag?: string;
  style: TemplateStyle;
  showPrice: boolean;
}

/**
 * The overlay as stored: trimmed, the content filter run on its text, a
 * known template and style (the DTO checked the shape). An empty title is
 * refused: an overlay is its title.
 */
export function cleanOverlay(o: StoryOverlay): StoryOverlay {
  const title = o.title.trim();
  const tag = o.tag?.trim() || undefined;
  if (
    !title ||
    !OVERLAY_TEMPLATE_KEYS.includes(o.template) ||
    !TEMPLATE_STYLES.includes(o.style)
  ) {
    throw new BadRequestException(TEMPLATE_TEXT.badTemplate);
  }
  assertCleanContent(title, tag);
  return {
    template: o.template,
    title,
    ...(tag ? { tag } : {}),
    style: o.style,
    showPrice: !!o.showPrice,
  };
}
