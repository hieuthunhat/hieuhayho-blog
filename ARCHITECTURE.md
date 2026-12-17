# Architecture

How hieublog is put together and why. For setup and day-to-day commands see [CONTRIBUTING.md](CONTRIBUTING.md); for production setup see [DEPLOYMENT.md](DEPLOYMENT.md); for terms see [CONCEPTS.md](CONCEPTS.md).

## 1. System overview

```
 Browser (React SPA)
   │  same-origin fetch, credentials: 'include'      Google Identity Services
   │  (dev: VITE_API_BASE=http://localhost:4000)  ◄── "Sign in with Google" button
   ▼
 Koa API  /api/*  ── firebase-admin ──► Cloud Firestore   (posts, contact_submissions)
   │                └─ google-auth-library: verify Google ID token
   └──────────── cloudinary SDK ───────► Cloudinary       (post images)
```

- The browser never talks to Firestore. Every read and write goes through the Koa API with the Admin SDK; `firestore.rules` denies all client access.
- Content is Markdown, stored as a string on the post document. The admin edits it in Tiptap (Markdown in/out), the public site renders it with react-markdown.
- One admin: a Google account hard-coded in `server/src/lib/admin.ts`. No user accounts.

## 2. Deployment topology

| Environment | Client | API | Firestore |
|---|---|---|---|
| Local dev | Vite :5173 (`dev:client`) | `tsx watch` :4000 (`dev:server`) | Emulator :8080, project `hieublog-local` |
| Server tests | — | supertest in-process | Emulator :8080, project `hieublog-test` (wiped per test) |
| Agent verification | Vite :5480-5487 | :4480-4487 (`verify-blog` skill) | Emulator, `hieublog-local` or a throwaway project |
| Production | Vercel static `client/dist` | Vercel Node function `api/index.ts` | `hieublog-6d1a4` (`.firebaserc` alias `prod`) |

Vercel (`vercel.json`): `buildCommand` builds the client only; `rewrites` send `/api/(.*)` to the `api` function and everything else to `index.html` (SPA routing). `api/index.ts` exports `buildApp().callback()`; `req.url` keeps the original path so the Koa routers match unchanged. `functions.includeFiles: server/**` bundles the server source into the function; `api/package.json` marks it ESM.

## 3. Frontend (`client/`)

- **Entry:** `main.tsx` -> `App.tsx` (`react-router-dom` v7 routes, `AuthProvider`, `Toaster`). Admin editor route is `lazy()`-loaded so Tiptap stays out of the public bundle.
- **Routes:** `/`, `/blogs`, `/blogs/:slug`, `/contact`, `/admin/login`, `/admin`, `/admin/posts/new`, `/admin/posts/:slug/edit`, `/admin/projects`, `/admin/projects/new`, `/admin/projects/:slug/edit`, `/admin/intro`, `*` (not found). Admin routes are wrapped in `RequireAdmin`.
- **Components:** `components/home` (greeting, about card, work reveal, chapters, work grid, tools, contact CTA), `components/blog` (post card, meta, `PostArticle`, `MarkdownContent`), `components/admin` (login, dashboard table, post editor, rich text editor, image uploader, project form), `components/layout` (nav, footer, `PageHeader`), `components/ui` (shadcn primitives).
- **Data:** `lib/api.ts` is the only HTTP client (`posts`, `projects`, `intro`, `contact`, `auth`, `admin` namespaces). No global store: pages fetch on mount; auth state lives in `lib/auth-provider.tsx` (`/api/auth/me` on load).
- **Home:** the v13 full-bleed greeting → panel → about card stage precedes the work reveal → experience stage. Three chapters follow: the untitled paper project list, sky stack (04), and night contact (05), then the site-wide footer. The greeting owns the only `h1`; WorkReveal owns `#work`. Reduced motion renders static final states.
- **Projects:** `lib/use-projects.ts` shares one `GET /api/projects` request across the work reveal, work grid and tools card; when empty or failed it falls back to `content/seed-projects.ts`.
- **Intro:** the greeting reads `GET /api/intro`; on 404 or failure it shows the bundled `content/default-intro.ts`.
- **Styling:** Tailwind v4 with theme tokens in `globals.css`; the blueprint dot grid is on the viewport background. `PROSE_CLASSES` is shared by the editor surface, the preview, and the public article so they look identical.

## 4. API layer (`server/`)

```
routes/*.routes.ts   path + middleware only (requireAdmin, uploadImage)
controllers/         parse input (validators/), call service, shape JSON (Timestamp -> ISO)
services/            business rules (publish date, reading time, admin check)
repositories/        the only code touching Firestore collections (lib/firestore.ts)
lib/                 firestore, jwt, cookies, google-id-token, admin, dev-login, github, cloudinary, slugify, reading-time, http-error
middleware/          request-logger, error-handler, require-admin, upload (multer, 5 MB, jpeg/png/webp/gif)
```

| Method + path | Auth | Purpose |
|---|---|---|
| `GET /api/health` | — | Liveness |
| `GET /api/posts` | — | Published post summaries, newest first |
| `GET /api/posts/:slug` | — | One published post (drafts 404) |
| `POST /api/contact` | — | Store a contact submission |
| `POST /api/auth/google` | — | Exchange a Google ID token for the admin cookie |
| `POST /api/auth/dev` | — | Local dev only: issue the admin cookie without Google; 404 unless `FIRESTORE_EMULATOR_HOST` is set, `NODE_ENV` is not `production` and `VERCEL` is unset |
| `GET /api/auth/me` | cookie | Is the session admin? |
| `POST /api/auth/logout` | — | Clear the cookie |
| `GET /api/projects` | — | Visible projects: work first, then `order`, then newest start; enriched with GitHub repo info |
| `GET /api/intro` | — | Home intro (404 until saved); CDN `s-maxage=60, stale-while-revalidate=60` |
| `GET/PUT /api/admin/intro` | admin | Read (uncached) / replace the home intro |
| `GET/POST /api/admin/projects`, `PUT/DELETE /api/admin/projects/:slug` | admin | Project CRUD (includes hidden projects) |
| `GET /api/admin/github/repo?name=owner/repo` | admin | Look up a GitHub repo for the project form |
| `GET/POST /api/admin/posts`, `GET/PUT/DELETE /api/admin/posts/:slug` | admin | Post CRUD (slug rename runs in a transaction) |
| `POST /api/admin/uploads` | admin | Image upload to Cloudinary |
| `GET /api/admin/contact-submissions` | admin | Read contact submissions |

Errors: throw `httpError(status, message)`; `error-handler.ts` returns `{ message }` and logs 5xx.

## 5. Data model (Firestore)

- **`posts/{slug}`** — `slug, title, excerpt, content (Markdown), tags[], status ('draft'|'published'), publishedAt|null, createdAt, updatedAt, readingMinutes, coverImageUrl|null`. `publishedAt` is set the first time status becomes `published`. `readingMinutes` is recomputed on every save. Index: `status ASC, publishedAt DESC` (`firestore.indexes.json`).
- **`projects/{slug}`** — `slug, kind ('work'|'personal'), name, summary, highlights[], role|null, company|null, startDate ('YYYY-MM'), endDate|null (ongoing), tags[], links {live?, repo?}, githubRepo ('owner/name')|null, order, visible, bg, accent, shape, image|null, createdAt, updatedAt`. GitHub info (description, language, stars, homepage) is fetched at read time and cached in memory (1 h, failures 5 min); set `GITHUB_TOKEN` to lift the 60 req/h anonymous limit. Seed with `npm run seed:projects` (does not touch posts).
- **`site/intro`** — `slides[] ({label, body, image|null}, 1–5; body paragraphs split on a blank line; image = http(s) URL or /path), stats[] ({label, value}, max 4), updatedAt`. One doc; `site` holds singleton page content. The intro model has no heading or badge; the greeting replaces that hero copy.
- **`contact_submissions/{autoId}`** — `name, email, message, createdAt, ip`.
- Types are mirrored in `server/src/types.ts` and `client/src/lib/types.ts`.

## 6. Security model

- **Trust boundaries:** request bodies, query params, uploaded files, and Markdown content are untrusted. Google ID tokens are verified server-side (signature, audience = `GOOGLE_CLIENT_ID`, issuer, expiry) and the email must be verified and equal to the admin email.
- **Session:** HS256 JWT (`sub: 'admin'`, 7 days) in cookie `token`, `httpOnly`, `sameSite: strict`, `secure` when `COOKIE_SECURE=true`. `requireAdmin` guards `/api/admin/*`.
- **Firestore:** deny-all rules; only the Admin SDK (service account) has access.
- **Secrets:** `server/.env`, `server/secrets/`, and Vercel env vars. Anything prefixed `VITE_` is public (baked into the client bundle).
- Details and reporting: [SECURITY.md](SECURITY.md).

## 7. Caching

None beyond Vercel's static asset CDN and browser caching of hashed assets. API responses are not cached; every page load reads Firestore. If traffic grows, add `Cache-Control` on the public `GET /api/posts*` routes first.

## 8. Testing

- **Client:** Vitest + jsdom + Testing Library, tests in `__tests__/` beside the code; `@/lib/api` is mocked; Tiptap needs the DOM polyfills in `src/test-setup.ts`.
- **Server:** Vitest + supertest against `buildApp()`, real Firestore emulator (project `hieublog-test`, wiped before each test). Google token verification and Cloudinary uploads are mocked; admin tests mint the cookie with `signAdminToken()`.
- **Browser:** the `verify-blog` skill runs an isolated stack and drives it with Chrome DevTools MCP.
- **Pre-push hook:** unicode check, typecheck, client tests, server tests when the emulator is up.

## 9. CI/CD

- Local gates: `.husky/pre-commit`, `.husky/pre-push`.
- GitHub Actions (`.github/workflows/ci.yml`) runs on every pull request and on pushes to `master`: `npm ci`, server typecheck (`build:server`), client build, client tests, then server tests inside `firebase emulators:exec`.
- Vercel builds every push; production deploys from `master`. Dependabot (`.github/dependabot.yml`) proposes weekly npm and Actions updates.

## 10. Directory reference

| Path | What |
|---|---|
| `client/src/routes/` | Page components |
| `client/src/components/` | UI by area; `ui/` is shadcn |
| `client/src/lib/` | `api.ts`, `auth-provider.tsx`, `google-identity.ts`, `types.ts`, `utils.ts` |
| `client/src/content/` | Bundled fallback content (home projects and intro when the API has none) |
| `server/src/` | `app.ts` (Koa app), `index.ts` (local listener), layers above |
| `server/src/scripts/seed-firestore.ts`, `seed-projects.ts` | Seed sample posts; seed projects only |
| `server/src/__tests__/` | API tests + helpers |
| `api/index.ts` | Vercel function |
| `firebase.json`, `.firebaserc`, `firestore.rules`, `firestore.indexes.json` | Firebase config |
| `.github/workflows/ci.yml` | CI |
| `docs/superpowers/` | Specs and implementation plans |
| `docs/solutions/` | Solved problems worth remembering |
| `decisions.md` | One-line architecture decisions |
| `.agents/skills/` | Agent skills (canonical; `.claude/skills/` symlinks here) |
