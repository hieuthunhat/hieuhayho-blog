# Concepts

Shared vocabulary for this project — terms with a project-specific meaning. Glossary only, not a spec. One `###` per term; grep the term. Add a term when a review or bug shows two people meant different things by it.

## Content

### Post

A blog article: one Firestore document in `posts`, keyed by its **Slug**. Body is Markdown in `content`. Has a **Status**. Public endpoints return only published posts; list endpoints return a **Post Summary**.

### Post Summary

A post without `content` — what `/api/posts` and the admin list return, so list pages never download article bodies.

### Slug

The URL id of a post (`/blogs/:slug`) and its Firestore document id. Unique. Renaming a slug in the editor moves the document in a transaction (`updateInTransaction`), so old links 404 — there are no redirects.

### Status

`draft` or `published`. A draft is invisible publicly (list and detail both hide it; detail returns 404). Switching to published the first time stamps **Published At**; switching back to draft keeps it.

### Published At

When the post first became published; drives public sort order (`status ASC, publishedAt DESC` index). `null` for posts never published.

### Reading Minutes

Estimated reading time, recomputed server-side from `content` on every create/update (`lib/reading-time.ts`). The client also computes it for the editor preview.

### Excerpt

One-to-two sentence summary shown on post cards and in meta. Written by the author, not generated.

### Cover Image

Optional image URL (`coverImageUrl`) uploaded through `/api/admin/uploads` to Cloudinary.

### Prose Classes

`PROSE_CLASSES` — the shared Tailwind typography classes applied to the editor surface, the preview, and the public article so all three render identically.

### Contact Submission

A message from the contact form, stored in `contact_submissions` with the sender IP. Readable only by the admin.

### Project

A portfolio entry in `projects/{slug}`, shown in the home work grid and managed at `/admin/projects`. `kind` is `work` (job, with role and company) or `personal` (side project, usually with `githubRepo`). Hidden when `visible` is false.

### Intro

The about-card content (1–5 slides and up to 4 stats), stored in `site/intro` and edited at `/admin/intro`. The model has no heading or badge. The v13 home runs greeting → panel → about card → work reveal and experience → project list → stack → contact → footer; the greeting supplies the only `h1`. Scrolling drives the slides; reduced motion uses click-through tabs. Until it is saved, or when `GET /api/intro` fails, the home page shows `client/src/content/default-intro.ts`.

### Seed Projects

The bundled project list in `client/src/content/seed-projects.ts`, mirrored by `server/src/scripts/seed-projects.ts` (`npm run seed:projects`). The home work grid falls back to it when `GET /api/projects` is empty or fails.

## Auth

### Admin

The single owner account. Identity = a Google account whose verified email equals `ADMIN_EMAIL` in `server/src/lib/admin.ts`. There are no other users or roles.

### Admin Cookie

Cookie `token` holding an HS256 JWT `{ sub: 'admin' }`, valid 7 days, `httpOnly` + `sameSite: strict`. Issued by `POST /api/auth/google` (or, on a local emulator stack only, by [Dev Login](#dev-login)), checked by `requireAdmin`. Anyone holding `JWT_SECRET` can mint one, so the secret is as sensitive as the admin account.

### Dev Login

`POST /api/auth/dev` and the "sign in (local dev)" button on `/admin/login`. Issues the admin cookie without Google, so the admin is reachable locally. The server answers 404 unless `FIRESTORE_EMULATOR_HOST` is set, `NODE_ENV` is not `production` and `VERCEL` is unset; the button renders only in the Vite dev server.

### Google Credential

The ID token Google Identity Services gives the browser after sign-in. Sent once to `/api/auth/google`, verified server-side against `GOOGLE_CLIENT_ID`, never stored.

## Environments

### Emulator Project

A project id inside the local Firestore emulator. Isolates data between consumers of the one emulator: `hieublog-local` (dev data), `hieublog-test` (wiped before every server test), others for throwaway verification.

### Prod Project

Firebase project `hieublog-6d1a4` (`.firebaserc` alias `prod`). Reached only with service-account credentials and an empty `FIRESTORE_EMULATOR_HOST`. Never made the default `firebase use` target.

### Same-Origin API

In production the SPA and the API share a domain (Vercel rewrites `/api/*` to the function), so `VITE_API_BASE` is empty and cookies are first-party. In dev they run on different ports and `CORS_ORIGIN` + `VITE_API_BASE` bridge them.

### Verification Instance

The isolated API + client pair the `verify-blog` skill launches (ports 4480-4487 / 5480-5487), recorded in `.claude/verify-evidence/instance.json`, separate from the developer's own stack.
