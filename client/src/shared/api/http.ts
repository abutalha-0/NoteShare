export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  token?: string;
  json?: unknown;
  body?: BodyInit | null;
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  if (!path.startsWith('/api/v1/')) throw new Error('API paths must start with /api/v1/');

  const { token, json, body, headers: inputHeaders, ...init } = options;
  if (json !== undefined && body !== undefined) throw new Error('Send either json or body.');
  const headers = new Headers(inputHeaders);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (json !== undefined) headers.set('Content-Type', 'application/json');

  const response = await fetch(path, {
    ...init,
    headers,
    body: json !== undefined ? JSON.stringify(json) : body,
    credentials: 'omit',
    cache: 'no-store',
  });
  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null);
    const message = typeof payload === 'object' && payload !== null && 'error' in payload && typeof payload.error === 'string'
      ? payload.error
      : `Request failed (${response.status}).`;
    throw new ApiError(message, response.status);
  }
  return response;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await send(path, options);
  return response.json() as Promise<T>;
}

export async function apiBlobRequest(path: string, options: RequestOptions = {}): Promise<Blob> {
  const response = await send(path, options);
  return response.blob();
}
