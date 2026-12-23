import type { BusinessRole } from '@prisma/client';

/**
 * Business Stories F1 «فريق العمل». See
 * docs/business-stories/f1-security-review.md: members never get the
 * business's identity; they act only through the team endpoints, checked on
 * every request.
 */
export const BSTORIES_TEAM_FLAG = 'bstories-team';

export const TEAM_LIMITS = {
  // Invited or active, besides the owner
  maxMembers: 10,
  // Invites a business may send in an hour
  invitesPerHour: 10,
  // The owner's activity log
  events: 50,
} as const;

export type TeamAction =
  'upload' | 'publish' | 'deleteOwn' | 'listOwn' | 'submit' | 'review';

/**
 * What each role may do for the business. F2: an editor uploads drafts and
 * sends them for review (and deletes a draft of theirs, never a live
 * story); a manager also reviews the editors' drafts.
 */
export const ROLE_CAN: Record<BusinessRole, TeamAction[]> = {
  MANAGER: ['upload', 'publish', 'deleteOwn', 'listOwn', 'review'],
  EDITOR: ['upload', 'submit', 'deleteOwn', 'listOwn'],
};

/** Business Stories F2 «مراجعة القصص». */
export const REVIEW_LIMITS = {
  // A draft in review (or sent back) keeps its files this long
  windowMs: 72 * 3600_000,
  // Drafts waiting (in review or sent back) per business
  maxWaiting: 10,
  reasonMin: 3,
  reasonMax: 300,
  history: 20,
} as const;

export const REVIEW_TEXT = {
  notDraft: 'هذه القصة لا يمكن إرسالها للمراجعة الآن',
  notInReview: 'هذه القصة ليست بانتظار المراجعة',
  tooMany: 'لدى النشاط 10 قصص بانتظار المراجعة، انتظر حتى تُراجع',
  ownDraft: 'لا يمكنك مراجعة قصة جهزتها بنفسك',
  liveStory: 'المحرر يحذف مسوداته فقط',
  reason: 'اكتب السبب (3 أحرف على الأقل)',
  requestTitle: 'قصة بانتظار مراجعتك',
  requestBody: 'قصة جديدة من فريقك بانتظار المراجعة',
  approvedBody: 'وافق فريقك على قصتك ونُشرت',
  approvedTitle: 'نُشرت قصتك',
  rejectedTitle: 'رُفضت قصتك',
  changesTitle: 'مطلوب تعديل على قصتك',
} as const;

export const TEAM_TEXT = {
  notFound: 'غير موجود',
  forbidden: 'صلاحياتك في فريق هذا النشاط لا تسمح بذلك',
  ownerOnly: 'إدارة فريق العمل لصاحب النشاط فقط',
  invalidPhone: 'رقم الهاتف غير صالح',
  self: 'لا يمكنك دعوة حسابك',
  tooMany: 'يمكن أن يضم الفريق 10 أعضاء على الأكثر',
  tooManyInvites: 'أرسلت دعوات كثيرة، حاول بعد ساعة',
  memberNotFound: 'العضو غير موجود',
  inviteNotFound: 'الدعوة غير موجودة',
  invalidRole: 'دور غير صالح',
  inviteTitle: 'دعوة إلى فريق عمل',
} as const;

/** "+96599998888" → "+965 •••• 88"; a local number gets +965. */
export function maskedPhone(local8: string): string {
  return `+965 •••• ${local8.slice(-2)}`;
}

/** The 8 local digits of a Kuwait mobile number, or null. */
export function localPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  const local =
    digits.length === 11 && digits.startsWith('965') ? digits.slice(3) : digits;
  return /^[569]\d{7}$/.test(local) ? local : null;
}
