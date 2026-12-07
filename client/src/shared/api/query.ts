import type { Page } from '../../../../contracts/api';

export function apiPath(base: string, params: Record<string, string | number | null | undefined> = {}): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined && value !== '') query.set(key, String(value));
  }
  const suffix = query.toString();
  return suffix ? `${base}?${suffix}` : base;
}

export async function allPages<T>(load: (offset: number) => Promise<Page<T>>): Promise<Page<T>> {
  const first = await load(0);
  const results = [...first.results];
  while (results.length < first.count) {
    const next = await load(results.length);
    if (!next.results.length) break;
    results.push(...next.results);
  }
  return { ...first, results };
}
