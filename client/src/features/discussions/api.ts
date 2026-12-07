import type { DiscussionReply, DiscussionReplyInput, DiscussionTopic, DiscussionTopicInput, Page } from '../../../../contracts/api';
import { authSession } from '../auth/session';
import { allPages, apiPath } from '../../shared/api/query';

const base = '/api/v1/discussions/';
const topic = (id: string) => `${base}${encodeURIComponent(id)}/`;
export const discussionsApi = {
  list: (q = '', offset = 0) => authSession.request<Page<DiscussionTopic>>(apiPath(base, { q, offset, limit: 30 })),
  byAuthor: (author: string) => allPages(offset => authSession.request<Page<DiscussionTopic>>(apiPath(base, { author, limit: 100, offset }))),
  mine: () => allPages(offset => authSession.request<Page<DiscussionTopic>>(apiPath(`${base}me/`, { limit: 100, offset }))),
  detail: (id: string) => authSession.request<DiscussionTopic>(topic(id)),
  replies: (id: string) => allPages(offset => authSession.request<Page<DiscussionReply>>(apiPath(`${topic(id)}replies/`, { offset, limit: 100 }))),
  create: (input: DiscussionTopicInput) => authSession.request<DiscussionTopic>(base, { method: 'POST', json: input }),
  reply: (id: string, input: DiscussionReplyInput) => authSession.request<DiscussionReply>(`${topic(id)}replies/`, { method: 'POST', json: input }),
};
