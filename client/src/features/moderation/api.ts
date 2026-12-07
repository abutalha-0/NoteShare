import type { ModerationActionInput, ModerationCase, ModerationCaseDetail, Page, ReportInput, ReportReceipt } from '../../../../contracts/api';
import { authSession } from '../auth/session';
import { apiPath } from '../../shared/api/query';

const base = '/api/v1/moderation/';
export const moderationApi = {
  report: (input: ReportInput) => authSession.request<ReportReceipt>(`${base}reports/`, { method: 'POST', json: input }),
  cases: (status?: string) => authSession.request<Page<ModerationCase>>(apiPath(`${base}cases/`, { status })),
  detail: (id: string) => authSession.request<ModerationCaseDetail>(`${base}cases/${encodeURIComponent(id)}/`),
  action: (id: string, input: ModerationActionInput) => authSession.request<ModerationCaseDetail>(`${base}cases/${encodeURIComponent(id)}/actions/`, { method: 'POST', json: input }),
};
