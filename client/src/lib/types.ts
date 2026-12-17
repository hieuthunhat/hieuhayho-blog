export type PostStatus = 'draft' | 'published';

export type Post = {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  publishedAt: string | null;
  readingMinutes: number;
  tags: string[];
  status: PostStatus;
  createdAt: string;
  updatedAt: string;
  coverImageUrl: string | null;
};

export type PostSummary = Omit<Post, 'content'>;

export type PostInput = {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  tags: string[];
  status: PostStatus;
  coverImageUrl: string | null;
};

export type ContactPayload = {
  name: string;
  email: string;
  message: string;
  /** Honeypot: hidden from people, filled by bots. Must stay empty. */
  website?: string;
};

export type ContactStatus = 'new' | 'read' | 'replied';

export type ContactReply = {
  body: string;
  sentAt: string;
};

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  status: ContactStatus;
  replies: ContactReply[];
};

export type ContactInbox = {
  messages: ContactMessage[];
  /** Server has Gmail credentials, so replies can be sent from the admin. */
  emailConfigured: boolean;
};

export type ApiError = {
  message: string;
  status: number;
};

export type UploadResponse = {
  url: string;
  publicId: string;
};

export type ProjectKind = 'work' | 'personal';
export type ProjectShape = 'square' | 'circle' | 'parallelogram';

export type GithubRepoInfo = {
  fullName: string;
  description: string | null;
  language: string | null;
  stars: number;
  homepage: string | null;
  url: string;
  pushedAt: string | null;
};

export type ProjectInput = {
  slug: string;
  kind: ProjectKind;
  name: string;
  summary: string;
  highlights: string[];
  role: string | null;
  company: string | null;
  /** 'YYYY-MM' */
  startDate: string;
  /** 'YYYY-MM', or null while ongoing */
  endDate: string | null;
  tags: string[];
  links: { live?: string; repo?: string };
  /** 'owner/name' */
  githubRepo: string | null;
  order: number;
  visible: boolean;
  bg: string;
  accent: string;
  shape: ProjectShape;
  /** Card image: an http(s) URL or a site path like '/projects/x.jpg'; null shows the shape. */
  image: string | null;
};

/** Result of importing the bundled default projects (create-missing-only). */
export type ImportDefaultsResult = { created: string[]; skipped: string[] };

export type Project = ProjectInput & {
  createdAt: string;
  updatedAt: string;
  /** Only on the public list; null when the repo is unset or GitHub failed. */
  github?: GithubRepoInfo | null;
};

// Mirrors server/src/types.ts IntroInput; `updatedAt` is ISO.
export type IntroStat = { label: string; value: string };

/**
 * One hero slide; `body` paragraphs are separated by a blank line.
 * `image` is an http(s) URL or a site path (`/intro/…`), shown beside the text.
 */
export type IntroSlide = { label: string; body: string; image: string | null };

export type IntroInput = {
  /** 1–5 slides in the hero card, in order. */
  slides: IntroSlide[];
  /** At most 4. */
  stats: IntroStat[];
};

export type Intro = IntroInput & { updatedAt: string };
