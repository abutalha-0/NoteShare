import type { Notification, NotificationPage } from '../../../../contracts/api';
import { authSession } from '../auth/session';
import { apiPath } from '../../shared/api/query';

const base = '/api/v1/notifications/';
export const notificationsApi = {
  list: (offset = 0) => authSession.request<NotificationPage>(apiPath(base, { limit: 30, offset })),
  markRead: (id: string) => authSession.request<Notification>(`${base}${encodeURIComponent(id)}/read/`, { method: 'POST' }),
};
