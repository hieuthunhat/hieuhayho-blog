import type {
  ContactInbox,
  ContactMessage,
  ContactPayload,
  GithubRepoInfo,
  ImportDefaultsResult,
  Intro,
  IntroInput,
  Project,
  ProjectInput,
  Post,
  PostInput,
  PostSummary,
  UploadResponse,
} from '@/lib/types';

const BASE = import.meta.env.VITE_API_BASE?.trim() ?? '';

if (!BASE && import.meta.env.DEV) {
  // eslint-disable-next-line no-console
  console.warn('VITE_API_BASE is not set; API calls will go to same origin.');
}

async function nullOn404<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch (e) {
    if ((e as { status?: number }).status === 404) return null;
    throw e;
  }
}

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    ...(init?.body && !(init.body instanceof FormData)
      ? { 'content-type': 'application/json' }
      : {}),
    ...((init?.headers as Record<string, string>) ?? {}),
  };
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: res.statusText }));
    throw { message: body.message ?? 'Request failed', status: res.status };
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  posts: {
    list: () => http<PostSummary[]>('/api/posts'),
    get: async (slug: string): Promise<Post | null> => {
      try {
        return await http<Post>(`/api/posts/${encodeURIComponent(slug)}`);
      } catch (e) {
        if ((e as { status?: number }).status === 404) return null;
        throw e;
      }
    },
  },
  projects: {
    list: () => http<Project[]>('/api/projects'),
  },
  intro: {
    /** null until the admin saves an intro. */
    get: () => nullOn404(http<Intro>('/api/intro')),
  },
  contact: {
    send: (payload: ContactPayload) =>
      http<{ ok: true }>('/api/contact', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },
  auth: {
    google: (credential: string) =>
      http<{ ok: true }>('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify({ credential }),
      }),
    me: async (): Promise<{ admin: boolean }> => {
      try {
        return await http<{ admin: boolean }>('/api/auth/me');
      } catch (e) {
        if ((e as { status?: number }).status === 401) return { admin: false };
        throw e;
      }
    },
    /** Local-dev admin sign-in; the API answers 404 unless it runs on the Firestore emulator. */
    dev: () => http<{ ok: true }>('/api/auth/dev', { method: 'POST' }),
    logout: () => http<{ ok: true }>('/api/auth/logout', { method: 'POST' }),
  },
  admin: {
    posts: {
      list: () => http<Post[]>('/api/admin/posts'),
      get: async (slug: string): Promise<Post | null> => {
        try {
          return await http<Post>(`/api/admin/posts/${encodeURIComponent(slug)}`);
        } catch (e) {
          if ((e as { status?: number }).status === 404) return null;
          throw e;
        }
      },
      create: (input: PostInput) =>
        http<Post>('/api/admin/posts', {
          method: 'POST',
          body: JSON.stringify(input),
        }),
      update: (slug: string, input: PostInput) =>
        http<Post>(`/api/admin/posts/${encodeURIComponent(slug)}`, {
          method: 'PUT',
          body: JSON.stringify(input),
        }),
      delete: (slug: string) =>
        http<{ ok: true }>(`/api/admin/posts/${encodeURIComponent(slug)}`, {
          method: 'DELETE',
        }),
    },
    projects: {
      list: () => http<Project[]>('/api/admin/projects'),
      create: (input: ProjectInput) =>
        http<Project>('/api/admin/projects', {
          method: 'POST',
          body: JSON.stringify(input),
        }),
      update: (slug: string, input: ProjectInput) =>
        http<Project>(`/api/admin/projects/${encodeURIComponent(slug)}`, {
          method: 'PUT',
          body: JSON.stringify(input),
        }),
      delete: (slug: string) =>
        http<{ ok: true }>(`/api/admin/projects/${encodeURIComponent(slug)}`, {
          method: 'DELETE',
        }),
      importDefaults: () =>
        http<ImportDefaultsResult>('/api/admin/projects/import-defaults', { method: 'POST' }),
    },
    messages: {
      list: () => http<ContactInbox>('/api/admin/contact-submissions'),
      unreadCount: () => http<{ count: number }>('/api/admin/contact-submissions/unread-count'),
      setStatus: (id: string, status: 'new' | 'read') =>
        http<ContactMessage>(`/api/admin/contact-submissions/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        }),
      reply: (id: string, body: string) =>
        http<ContactMessage>(`/api/admin/contact-submissions/${encodeURIComponent(id)}/reply`, {
          method: 'POST',
          body: JSON.stringify({ body }),
        }),
      delete: (id: string) =>
        http<{ ok: true }>(`/api/admin/contact-submissions/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        }),
    },
    intro: {
      /** Uncached admin read; null until an intro is saved. */
      get: () => nullOn404(http<Intro>('/api/admin/intro')),
      update: (input: IntroInput) =>
        http<Intro>('/api/admin/intro', {
          method: 'PUT',
          body: JSON.stringify(input),
        }),
    },
    github: {
      repo: (name: string) =>
        http<GithubRepoInfo>(`/api/admin/github/repo?name=${encodeURIComponent(name)}`),
    },
    uploads: {
      create: (file: File): Promise<UploadResponse> => {
        const fd = new FormData();
        fd.append('file', file);
        return http<UploadResponse>('/api/admin/uploads', {
          method: 'POST',
          body: fd,
        });
      },
    },
  },
};
