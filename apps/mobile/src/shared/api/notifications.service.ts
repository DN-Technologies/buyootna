import apiClient from '@/shared/api/api';

export interface NotificationPrefsResponse {
  id: string;
  userId: string;
  appEnabled: boolean;
  emailEnabled: boolean;
  phoneEnabled: boolean;
}

export type NotificationType =
  | 'IDENTITY_APPROVED'
  | 'IDENTITY_REJECTED'
  | 'IDENTITY_EDIT_REQUESTED'
  | 'ADMIN_CUSTOM_MESSAGE'
  | 'ALERT_MATCH'
  | 'REPORT_RESOLVED'
  | 'REPORT_DISMISSED'
  | 'NEW_DEVICE_LOGIN'
  // A company issued, confirmed or cancelled the user's service invoice
  | 'SERVICE_INVOICE'
  // A company answered the user's quote request
  | 'REQUEST_REPLY'
  // A client sent the company/office (identityId) a quote request
  | 'REQUEST_RECEIVED'
  // Someone commented on the company's/office's reel
  | 'REEL_COMMENT'
  // The verified company's/office's licence expires within 30 days
  | 'IDENTITY_LICENSE_EXPIRING'
  // The office's live ads that end within days
  | 'AD_EXPIRING'
  // Business Stories B6: an ad expired while its story is live
  | 'STORY_LISTING_CLOSED'
  // Business Stories D1: a customer shared their saved searches with it
  | 'PREFERENCES_SHARED'
  // Business Stories F3: its scheduled story couldn't be published (why in
  // the body); opens a new story
  | 'STORY_SCHEDULE_FAILED'
  // Business Stories E3: its campaign started or ended on its own; opens it
  | 'CAMPAIGN_UPDATE'
  // Business Stories F1: an invite to a business's «فريق العمل»
  | 'TEAM_INVITE'
  // F2: a draft to review / a draft's review
  | 'STORY_REVIEW_REQUEST'
  | 'STORY_REVIEW_RESULT';

// What a notification points at, e.g. the matched listing for ALERT_MATCH
export interface NotificationData {
  propertyId?: string;
  // NEW_DEVICE_LOGIN: the session that just signed in
  sessionId?: string;
  // REQUEST_REPLY: the request that was answered; REQUEST_RECEIVED: the
  // request sent to the company
  requestId?: string;
  // REEL_COMMENT: the reel commented on
  reelId?: string;
  // «طلب التوثيق» notices: the screen to open (as the identity it's for)
  route?: string;
  // Admin grants («مميزات استثنائية»): also shown once as a popup
  popup?: boolean;
}

export interface AppNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  identityId: string | null;
  isRead: boolean;
  data?: NotificationData | null;
  createdAt: string;
}

export const notificationsService = {
  getPreferences: async (): Promise<NotificationPrefsResponse> => {
    const response = await apiClient.get<NotificationPrefsResponse>('/notifications/preferences');
    return response.data;
  },

  updatePreferences: async (dto: Partial<Omit<NotificationPrefsResponse, 'id' | 'userId'>>): Promise<NotificationPrefsResponse> => {
    const response = await apiClient.patch<NotificationPrefsResponse>('/notifications/preferences', dto);
    return response.data;
  },

  list: async (): Promise<AppNotification[]> => {
    const response = await apiClient.get<AppNotification[]>('/notifications');
    return response.data;
  },

  /** The app-icon number: unread chat messages + unread notifications. */
  getBadge: async (): Promise<number> => {
    const response = await apiClient.get<{ count: number }>(
      '/notifications/badge',
    );
    return response.data.count;
  },

  getUnreadCount: async (): Promise<number> => {
    const response = await apiClient.get<{ count: number }>(
      '/notifications/unread-count',
    );
    return response.data.count;
  },

  markAsRead: async (id: string): Promise<AppNotification> => {
    const response = await apiClient.patch<AppNotification>(
      `/notifications/${id}/read`,
    );
    return response.data;
  },

  markAllAsRead: async (): Promise<void> => {
    await apiClient.patch('/notifications/read-all');
  },

  markAsUnread: async (id: string): Promise<void> => {
    await apiClient.patch(`/notifications/${id}/unread`);
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(`/notifications/${id}`);
  },
};
