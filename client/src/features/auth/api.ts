import type { Account, CredentialsInput, CurrentAccount, TokenPair } from '../../../../contracts/api';
import { apiRequest } from '../../shared/api/http';

const base = '/api/v1/auth/';

export interface MessageResponse { message: string }

export const authApi = {
  register: (credentials: CredentialsInput) => apiRequest<Account>(`${base}register/`, { method: 'POST', json: credentials }),
  verifyEmail: (token: string) => apiRequest<Account>(`${base}verify-email/`, { method: 'POST', json: { token } }),
  resendVerification: (email: string) => apiRequest<MessageResponse>(`${base}resend-verification/`, { method: 'POST', json: { email } }),
  login: (credentials: CredentialsInput) => apiRequest<TokenPair>(`${base}login/`, { method: 'POST', json: credentials }),
  refresh: (refreshToken: string) => apiRequest<TokenPair>(`${base}refresh/`, { method: 'POST', json: { refresh_token: refreshToken } }),
  logout: (refreshToken: string) => apiRequest<MessageResponse>(`${base}logout/`, { method: 'POST', json: { refresh_token: refreshToken } }),
  requestPasswordReset: (email: string) => apiRequest<MessageResponse>(`${base}password-reset/request/`, { method: 'POST', json: { email } }),
  confirmPasswordReset: (token: string, password: string) => apiRequest<MessageResponse>(`${base}password-reset/confirm/`, { method: 'POST', json: { token, password } }),
  me: (accessToken: string) => apiRequest<CurrentAccount>(`${base}me/`, { token: accessToken }),
};
