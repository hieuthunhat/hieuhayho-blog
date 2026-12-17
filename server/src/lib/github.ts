export type GithubRepoInfo = {
  fullName: string;
  description: string | null;
  language: string | null;
  stars: number;
  homepage: string | null;
  url: string;
  pushedAt: string | null;
};

export const REPO_NAME_RE = /^[\w.-]+\/[\w.-]+$/;

const OK_TTL_MS = 60 * 60 * 1000;
// Failures (rate limit, network, 404) are cached briefly so one bad repo
// can't burn through the unauthenticated 60 req/h budget.
const FAIL_TTL_MS = 5 * 60 * 1000;

const cache = new Map<string, { expiresAt: number; value: GithubRepoInfo | null }>();

export function clearGithubCache() {
  cache.clear();
}

type RawRepo = {
  full_name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  homepage: string | null;
  html_url: string;
  pushed_at: string | null;
};

async function fetchRepo(fullName: string): Promise<GithubRepoInfo | null> {
  const headers: Record<string, string> = {
    accept: 'application/vnd.github+json',
    'user-agent': 'hieublog-server',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  try {
    const res = await fetch(`https://api.github.com/repos/${fullName}`, {
      headers,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const r = (await res.json()) as RawRepo;
    return {
      fullName: r.full_name,
      description: r.description || null,
      language: r.language || null,
      stars: r.stargazers_count ?? 0,
      homepage: r.homepage || null,
      url: r.html_url,
      pushedAt: r.pushed_at ?? null,
    };
  } catch {
    return null;
  }
}

/** Repo metadata from the GitHub REST API, cached in memory. Never throws. */
export async function getGithubRepo(fullName: string): Promise<GithubRepoInfo | null> {
  const key = fullName.toLowerCase();
  const hit = cache.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value;

  const value = await fetchRepo(fullName);
  cache.set(key, {
    value,
    expiresAt: Date.now() + (value ? OK_TTL_MS : FAIL_TTL_MS),
  });
  return value;
}
