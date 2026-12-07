import type { Account, CredentialsInput, CurrentAccount, RegistrationInput, TokenPair } from '../../../../contracts/api';
import { apiRequest } from '../../shared/api/http';

const base = '/api/v1/auth/';

export interface MessageResponse { message: string }

export const authApi = {
  register: (details: RegistrationInput) => apiRequest<Account>(`${base}register/`, { method: 'POST', json: details }),
  login: (credentials: CredentialsInput) => apiRequest<TokenPair>(`${base}login/`, { method: 'POST', json: credentials }),
  refresh: (refreshToken: string) => apiRequest<TokenPair>(`${base}refresh/`, { method: 'POST', json: { refresh_token: refreshToken } }),
  logout: (refreshToken: string) => apiRequest<MessageResponse>(`${base}logout/`, { method: 'POST', json: { refresh_token: refreshToken } }),
  me: (accessToken: string) => apiRequest<CurrentAccount>(`${base}me/`, { token: accessToken }),
};
