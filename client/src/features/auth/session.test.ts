import { afterEach, describe, expect, it, vi } from 'vitest';

import { AuthSession } from './session';

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
const denied = () => new Response(JSON.stringify({ error: 'Access token expired.' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
const credentials = { email: 'student@example.test', password: 'ExamplePassword123!' };
const account = { id: 'user-id', email: credentials.email, status: 'active', roles: ['student'] };
const initial = { access_token: 'access-1', refresh_token: 'refresh-1', token_type: 'Bearer', expires_in: 900 };
const rotated = { access_token: 'access-2', refresh_token: 'refresh-2', token_type: 'Bearer', expires_in: 900 };

afterEach(() => vi.unstubAllGlobals());

function fakeStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

describe('AuthSession', () => {
  it('logs in, refreshes once for concurrent expired requests, and retries each request once', async () => {
    let refreshCalls = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input);
      if (path.endsWith('/login/')) return ok(initial);
      if (path.endsWith('/me/')) return ok(account);
      if (path.endsWith('/refresh/')) {
        refreshCalls += 1;
        expect(init?.body).toBe(JSON.stringify({ refresh_token: 'refresh-1' }));
        return ok(rotated);
      }
      if (path.endsWith('/notes/')) {
        const authorization = new Headers(init?.headers).get('Authorization');
        return authorization === 'Bearer access-1' ? denied() : ok({ count: 0, results: [] });
      }
      throw new Error(`Unexpected request: ${path}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    const session = new AuthSession();
    expect(await session.login(credentials)).toEqual(account);
    const [first, second] = await Promise.all([
      session.request('/api/v1/notes/'),
      session.request('/api/v1/notes/'),
    ]);
    expect(first).toEqual({ count: 0, results: [] });
    expect(second).toEqual(first);
    expect(refreshCalls).toBe(1);
    expect(session.getSnapshot().signedIn).toBe(true);
  });

  it('clears local state when logout is requested and revokes the refresh token', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input);
      if (path.endsWith('/login/')) return ok(initial);
      if (path.endsWith('/me/')) return ok(account);
      if (path.endsWith('/logout/')) {
        expect(init?.body).toBe(JSON.stringify({ refresh_token: 'refresh-1' }));
        return ok({ message: 'Session revoked.' });
      }
      throw new Error(`Unexpected request: ${path}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    const session = new AuthSession();
    await session.login(credentials);
    await session.logout();
    expect(session.getSnapshot()).toEqual({ account: null, signedIn: false, restoring: false });
  });

  it('retries an expired authenticated PDF request after token refresh', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input);
      if (path.endsWith('/login/')) return ok(initial);
      if (path.endsWith('/me/')) return ok(account);
      if (path.endsWith('/refresh/')) return ok(rotated);
      if (path.endsWith('/pdf/')) {
        const authorization = new Headers(init?.headers).get('Authorization');
        return authorization === 'Bearer access-1' ? denied() : new Response(new Blob(['pdf data'], { type: 'application/pdf' }));
      }
      throw new Error(`Unexpected request: ${path}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    const session = new AuthSession();
    await session.login(credentials);
    const pdf = await session.requestBlob('/api/v1/notes/note-id/pdf/');
    expect(await pdf.text()).toBe('pdf data');
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });

  it('restores a session after a page reload and clears it on logout', async () => {
    const storage = fakeStorage();
    vi.stubGlobal('sessionStorage', storage);
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input);
      if (path.endsWith('/login/')) return ok(initial);
      if (path.endsWith('/refresh/')) {
        expect(init?.body).toBe(JSON.stringify({ refresh_token: initial.refresh_token }));
        return ok(rotated);
      }
      if (path.endsWith('/me/')) return ok(account);
      if (path.endsWith('/logout/')) return ok({ message: 'Session revoked.' });
      throw new Error(`Unexpected request: ${path}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    await new AuthSession().login(credentials);
    expect(storage.getItem('fieldnotes-refresh-token')).toBe(initial.refresh_token);

    const reloaded = new AuthSession();
    expect(reloaded.getSnapshot().restoring).toBe(true);
    await reloaded.restore();
    expect(reloaded.getSnapshot()).toEqual({ account, signedIn: true, restoring: false });
    expect(storage.getItem('fieldnotes-refresh-token')).toBe(rotated.refresh_token);
    await reloaded.logout();
    expect(storage.getItem('fieldnotes-refresh-token')).toBeNull();
  });
});
