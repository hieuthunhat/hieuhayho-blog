import type { Timestamp } from 'firebase-admin/firestore';

export type PostStatus = 'draft' | 'published';

export type PostDoc = {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  tags: string[];
  status: PostStatus;
  publishedAt: Timestamp | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  readingMinutes: number;
  coverImageUrl: string | null;
};

export type PostSummary = Omit<PostDoc, 'content'>;

export type PostInput = {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  tags: string[];
  status: PostStatus;
  coverImageUrl: string | null;
};

export type ContactStatus = 'new' | 'read' | 'replied';

export type ContactReply = {
  body: string;
  sentAt: Timestamp;
};

export type ContactDoc = {
  name: string;
  email: string;
  message: string;
  createdAt: Timestamp;
  ip: string | null;
  /** Missing on messages stored before the admin inbox existed: treat as 'new'. */
  status?: ContactStatus;
  replies?: ContactReply[];
};

/** Fixed-window counter, one doc per rate-limited key. */
export type RateLimitDoc = {
  windowStart: number;
  count: number;
};

export type ContactPayload = {
  name: string;
  email: string;
  message: string;
};

export type JwtPayload = {
  sub: 'admin';
  iat: number;
  exp: number;
};

export type ProjectKind = 'work' | 'personal';
export type ProjectShape = 'square' | 'circle' | 'parallelogram';

export type ProjectLinks = { live?: string; repo?: string };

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
  links: ProjectLinks;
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

export type ProjectDoc = ProjectInput & {
  createdAt: Timestamp;
  updatedAt: Timestamp;
};

export type IntroStat = { label: string; value: string };

/**
 * One hero slide; `body` paragraphs are separated by a blank line.
 * `image` is an http(s) URL or a site path (`/intro/…`), shown beside the text.
 */
export type IntroSlide = { label: string; body: string; image: string | null };

/** Home page intro, stored as `site/intro`. */
export type IntroInput = {
  /** 1–5 slides in the hero card, in order. */
  slides: IntroSlide[];
  /** At most 4. */
  stats: IntroStat[];
};

export type IntroDoc = IntroInput & { updatedAt: Timestamp };
