import { Prisma, Property } from '@prisma/client';

import { ATTACHMENT_SELECT } from './chat-attachments.service';
import { PROPOSAL_SELECT } from './chat-proposals.service';
import type { StoryReplySource } from './chat-story-reply';

/** How a message is shown: shared selects, the ad card, pin, quote, time. */
// What a reply shows of the message it quotes
export const REPLY_SELECT = {
  id: true,
  type: true,
  content: true,
  imageUrl: true,
  senderIdentityId: true,
} as const;
const REPLY_PREVIEW_CHARS = 120;

export type ReplySource = {
  id: string;
  type: string;
  content: string | null;
  imageUrl: string | null;
  senderIdentityId: string | null;
  hiddenFor?: { identityId: string }[];
};
export type MessageWithReply = Prisma.MessageGetPayload<object> & {
  replyTo: ReplySource | null;
  attachments: Prisma.MessageAttachmentGetPayload<{
    select: typeof ATTACHMENT_SELECT;
  }>[];
  proposal: Prisma.ChatProposalGetPayload<{
    select: typeof PROPOSAL_SELECT;
  }> | null;
  story: StoryReplySource | null;
};

/** The ad card in a PROPERTY message; `unavailable` once it's off the market. */
export function propertyCard(prop: Property) {
  return {
    id: prop.id,
    imageUrl: prop.images[0] || '@/assets/images/no-image.png',
    price: prop.price,
    title: `${prop.category} ${prop.type}`,
    type: prop.type,
    area: prop.areaSize ?? undefined,
    bedrooms: prop.beds ?? undefined,
    bathrooms: prop.baths ?? undefined,
    location: prop.location,
    unavailable: prop.status !== 'ACTIVE',
  };
}

/** The pin of a LOCATION message. */
export function locationOf(msg: {
  latitude: number | null;
  longitude: number | null;
  locationLabel: string | null;
}) {
  return msg.latitude != null && msg.longitude != null
    ? {
        latitude: msg.latitude,
        longitude: msg.longitude,
        label: msg.locationLabel,
      }
    : undefined;
}

/**
 * The quoted message under a reply. A quoted message that's gone, or that
 * the viewer deleted on their side, shows as deleted.
 */
export function replyPreview(
  replyToId: string | null,
  source: ReplySource | null,
  viewerIdentityId?: string,
) {
  if (!replyToId) return null;
  if (!source || (source.hiddenFor?.length ?? 0) > 0) {
    return { id: replyToId, deleted: true as const };
  }
  const content = source.content ?? null;
  return {
    id: source.id,
    type: source.type,
    content:
      content && content.length > REPLY_PREVIEW_CHARS
        ? `${content.slice(0, REPLY_PREVIEW_CHARS)}…`
        : content,
    imageUrl: source.imageUrl,
    senderIdentityId: source.senderIdentityId,
    ...(viewerIdentityId
      ? { isMine: source.senderIdentityId === viewerIdentityId }
      : {}),
  };
}

/**
 * Kept for older app builds that show this string as-is; current builds
 * format createdAt on the device. 12-hour with ص/م, western digits, Kuwait
 * time (the server itself may run in UTC)
 */
export function formatChatTime(date: Date): string {
  return date.toLocaleTimeString('ar-KW-u-nu-latn', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kuwait',
  });
}
