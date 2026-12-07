import type { CredentialsInput, CurrentAccount, TokenPair } from '../../../../contracts/api';
import { ApiError, apiBlobRequest, apiRequest, type RequestOptions } from '../../shared/api/http';
import { authApi } from './api';

export interface AuthSnapshot {
  account: CurrentAccount | null;
  signedIn: boolean;
  restoring: boolean;
}

const signedOut: AuthSnapshot = { account: null, signedIn: false, restoring: false };
const refreshStorageKey = 'fieldnotes-refresh-token';

function storedRefreshToken(): string | null {
  try { return sessionStorage.getItem(refreshStorageKey); } catch { return null; }
}

function persistRefreshToken(token: string | null): void {
  try {
    if (token) sessionStorage.setItem(refreshStorageKey, token);
    else sessionStorage.removeItem(refreshStorageKey);
  } catch { /* Sign-in still works when browser storage is unavailable. */ }
}

/** Access tokens stay in memory; the refresh token survives a tab reload. */
export class AuthSession {
  private tokens: TokenPair | null = null;
  private snapshot: AuthSnapshot = storedRefreshToken() ? { ...signedOut, restoring: true } : signedOut;
  private listeners = new Set<() => void>();
  private refreshInFlight: Promise<TokenPair> | null = null;
  private restoreInFlight: Promise<void> | null = null;

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly getSnapshot = () => this.snapshot;

  private publish(snapshot: AuthSnapshot) {
    this.snapshot = snapshot;
    this.listeners.forEach((listener) => listener());
  }

  restore(): Promise<void> {
    if (this.restoreInFlight) return this.restoreInFlight;
    if (!this.snapshot.restoring) return Promise.resolve();
    const refreshToken = storedRefreshToken();
    if (!refreshToken) {
      this.publish(signedOut);
      return Promise.resolve();
    }
    this.restoreInFlight = authApi.refresh(refreshToken)
      .then(async (tokens) => {
        persistRefreshToken(tokens.refresh_token);
        const account = await authApi.me(tokens.access_token);
        this.tokens = tokens;
        this.publish({ account, signedIn: true, restoring: false });
      })
      .catch(() => {
        persistRefreshToken(null);
        this.tokens = null;
        this.publish(signedOut);
      });
    return this.restoreInFlight;
  }

  async login(credentials: CredentialsInput): Promise<CurrentAccount> {
    const tokens = await authApi.login(credentials);
    try {
      const account = await authApi.me(tokens.access_token);
      this.tokens = tokens;
      persistRefreshToken(tokens.refresh_token);
      this.publish({ account, signedIn: true, restoring: false });
      return account;
    } catch (error) {
      await authApi.logout(tokens.refresh_token).catch(() => undefined);
      throw error;
    }
  }

  async logout(): Promise<void> {
    const refreshToken = this.tokens?.refresh_token;
    this.tokens = null;
    persistRefreshToken(null);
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
          if (this.tokens?.refresh_token === refreshToken) {
            this.tokens = tokens;
            persistRefreshToken(tokens.refresh_token);
          }
          return tokens;
        })
        .catch((error: unknown) => {
          if (error instanceof ApiError && error.status === 401 && this.tokens?.refresh_token === refreshToken) {
            this.tokens = null;
            persistRefreshToken(null);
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
