// A tiny GitHub REST + GraphQL client. `fetch` is injectable so tests run against fixtures, never the real API.
// Any failure throws GitHubError; build-data.ts catches it and falls back. The token is only ever sent to GitHub.

export class GitHubError extends Error {
  readonly status: number;
  readonly rateLimited: boolean;
  constructor(message: string, status: number, rateLimited = false) {
    super(message);
    this.status = status;
    this.rateLimited = rateLimited;
  }
}

export interface ClientOptions {
  token: string;
  fetch?: typeof fetch;
  base?: string;
  timeoutMs?: number;
  retries?: number;
}

export type GitHub = ReturnType<typeof makeClient>;

export function makeClient({ token, fetch: f = globalThis.fetch, base = 'https://api.github.com', timeoutMs = 30_000, retries = 2 }: ClientOptions) {
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'kovrax-site-build',
  };

  async function req(path: string, init: RequestInit = {}): Promise<Response> {
    const url = path.startsWith('http') ? path : base + path;
    for (let attempt = 0; ; attempt++) {
      let res: Response;
      try {
        res = await f(url, { ...init, headers: { ...headers, ...(init.headers as Record<string, string>) }, signal: AbortSignal.timeout(timeoutMs) });
      } catch (e) {
        if (attempt < retries) continue;
        throw new GitHubError(`network error on ${path}: ${(e as Error).message}`, 0);
      }
      const limited =
        res.status === 429 || (res.status === 403 && (res.headers.get('x-ratelimit-remaining') === '0' || res.headers.has('retry-after')));
      if (limited) throw new GitHubError(`rate limited on ${path}`, res.status, true);
      if (res.status >= 500 && attempt < retries) continue;
      return res;
    }
  }

  async function json<T>(path: string): Promise<T> {
    const res = await req(path);
    if (!res.ok) throw new GitHubError(`GET ${path} → ${res.status}`, res.status);
    return (await res.json()) as T;
  }

  return {
    json,

    /** true on 200, false on 404, throws otherwise */
    async exists(path: string): Promise<boolean> {
      const res = await req(path);
      if (res.status === 404) return false;
      if (!res.ok) throw new GitHubError(`GET ${path} → ${res.status}`, res.status);
      await res.arrayBuffer();
      return true;
    },

    /** Every page body, following `Link: rel="next"` until the end. */
    async pages<T>(path: string): Promise<T[]> {
      const out: T[] = [];
      let next: string | null = path;
      while (next) {
        const res = await req(next);
        if (res.status === 409) return out; // empty repository
        if (!res.ok) throw new GitHubError(`GET ${next} → ${res.status}`, res.status);
        out.push((await res.json()) as T);
        next = res.headers.get('link')?.match(/<([^>]+)>;\s*rel="next"/)?.[1] ?? null;
      }
      return out;
    },

    /** A paginated list endpoint, concatenated. */
    async all<T>(path: string): Promise<T[]> {
      return (await this.pages<T[]>(path)).flat();
    },

    async bytes(path: string): Promise<Uint8Array> {
      const res = await req(path);
      if (!res.ok) throw new GitHubError(`GET ${path} → ${res.status}`, res.status);
      return new Uint8Array(await res.arrayBuffer());
    },

    async graphql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
      const res = await req('/graphql', { method: 'POST', body: JSON.stringify({ query, variables }), headers: { 'Content-Type': 'application/json' } });
      if (!res.ok) throw new GitHubError(`POST /graphql → ${res.status}`, res.status);
      const body = (await res.json()) as { data?: T; errors?: { message: string }[] };
      if (body.errors?.length || !body.data) throw new GitHubError(`GraphQL: ${body.errors?.[0]?.message ?? 'no data'}`, 200);
      return body.data;
    },
  };
}

/** Run `fn` over items with at most `n` in flight. */
export async function pool<T, R>(items: T[], n: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k]!);
      }
    }),
  );
  return out;
}
