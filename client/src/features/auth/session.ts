import type { CredentialsInput, CurrentAccount, TokenPair } from '../../../../contracts/api';
import { ApiError, apiBlobRequest, apiRequest, type RequestOptions } from '../../shared/api/http';
import { authApi } from './api';

export interface AuthSnapshot {
  account: CurrentAccount | null;
  signedIn: boolean;
}

const signedOut: AuthSnapshot = { account: null, signedIn: false };

/** Tokens stay in memory, never browser storage or a module outside auth. */
export class AuthSession {
  private tokens: TokenPair | null = null;
  private snapshot: AuthSnapshot = signedOut;
  private listeners = new Set<() => void>();
  private refreshInFlight: Promise<TokenPair> | null = null;

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly getSnapshot = () => this.snapshot;

  private publish(snapshot: AuthSnapshot) {
    this.snapshot = snapshot;
    this.listeners.forEach((listener) => listener());
  }

  async login(credentials: CredentialsInput): Promise<CurrentAccount> {
    const tokens = await authApi.login(credentials);
    try {
      const account = await authApi.me(tokens.access_token);
      this.tokens = tokens;
      this.publish({ account, signedIn: true });
      return account;
    } catch (error) {
      await authApi.logout(tokens.refresh_token).catch(() => undefined);
      throw error;
    }
  }

  async logout(): Promise<void> {
    const refreshToken = this.tokens?.refresh_token;
    this.tokens = null;
    this.publish(signedOut);
    if (refreshToken) await authApi.logout(refreshToken);
  }

  private async refresh(): Promise<TokenPair> {
    if (!this.tokens) throw new ApiError('Sign in to continue.', 401);
    if (!this.refreshInFlight) {
      const refreshToken = this.tokens.refresh_token;
      this.refreshInFlight = authApi.refresh(refreshToken)
        .then((tokens) => {
          // A logout or newer login must not be overwritten by an old refresh.
          if (this.tokens?.refresh_token === refreshToken) this.tokens = tokens;
          return tokens;
        })
        .catch((error: unknown) => {
          if (error instanceof ApiError && error.status === 401 && this.tokens?.refresh_token === refreshToken) {
            this.tokens = null;
            this.publish(signedOut);
          }
          throw error;
        })
        .finally(() => { this.refreshInFlight = null; });
    }
    return this.refreshInFlight;
  }

  async request<T>(path: string, options: Omit<RequestOptions, 'token'> = {}): Promise<T> {
    return this.withRefresh((token) => apiRequest<T>(path, { ...options, token }));
  }

  async requestBlob(path: string, options: Omit<RequestOptions, 'token'> = {}): Promise<Blob> {
    return this.withRefresh((token) => apiBlobRequest(path, { ...options, token }));
  }

  private async withRefresh<T>(send: (token: string | undefined) => Promise<T>): Promise<T> {
    const usedToken = this.tokens?.access_token;
    try {
      return await send(usedToken);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401 || !usedToken || !this.tokens) throw error;
      if (this.tokens.access_token === usedToken) await this.refresh();
      const newToken = this.tokens?.access_token;
      if (!newToken) throw error;
      return send(newToken);
    }
  }
}

export const authSession = new AuthSession();
