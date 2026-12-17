# AGENTS.md

hieublog is a personal portfolio + blog. An npm-workspaces monorepo:

- `client/` — Vite + React 18 + TypeScript SPA, Tailwind v4, shadcn/ui, Tiptap v3 admin editor, react-markdown public rendering.
- `server/` — Koa API (`routes -> controllers -> validators/services -> repositories`) on Firestore (`firebase-admin`), Cloudinary for images, admin = one Google account (Google Sign-In -> JWT cookie).
- `api/index.ts` — Vercel function exporting `buildApp().callback()`; `vercel.json` rewrites `/api/*` to it and serves the client same-origin from `client/dist`.
- Firestore: local emulator (`hieublog-local` for dev, `hieublog-test` for tests), production project `hieublog-6d1a4` (alias `prod` in `.firebaserc`).

Docs: [README](README.md) · [ARCHITECTURE](ARCHITECTURE.md) · [CONTRIBUTING](CONTRIBUTING.md) · [DEPLOYMENT](DEPLOYMENT.md) · [SECURITY](SECURITY.md) · [CONCEPTS](CONCEPTS.md) · [CHANGELOG](CHANGELOG.md).

## Own the outcome

- Treat reports of broken behavior and requests to debug, investigate, or "figure out" a failure as requests to resolve it: prove the cause, make a scoped repair, verify it. Do not require the user to say "fix" again.
- Keep explicit diagnosis-only requests, standalone code reviews, and pure explanations read-only.
- Start from one observable user outcome. Trace the path (route -> component -> `client/src/lib/api.ts` -> Koa route -> controller -> service -> repository -> Firestore) before editing.
- Prefer the smallest complete change. No speculative flags, duplicate abstractions, or extra API fields "just because". When an approach fails repeatedly, investigate before retrying.
- Keep "locally verified", "committed", "pushed", "deployed to Vercel" and "observed in production" as separate claims. Report failures honestly. Follow [complete one change](CONTRIBUTING.md#complete-one-change) for the loop and [verify the changed path](CONTRIBUTING.md#verify-the-changed-path) for proof limits.
- Commit, push, deploy, seed production, or deploy Firestore rules only when the user asks in the current conversation.

## Start safely

1. `git status --short --branch`. Preserve unrelated work — this repo is usually checked out in several Orca worktrees at once, and other sessions may be editing nearby files. See [worktrees and preflight](CONTRIBUTING.md#worktrees-and-preflight).
2. `npm run agent:preflight -- --mode review|tests|repair`. Read each blocker's `reason` and `next`. Readiness is not a test result.
3. Never point local tooling at production by accident: `FIRESTORE_EMULATOR_HOST` selects the emulator; without it the server uses real credentials. `firebase use` must not be switched away from the emulator default (target prod explicitly with `--project prod`).
4. Secrets live in `server/.env` and `server/secrets/` (gitignored). Never print, commit, or paste them into tool calls or chat.

## Find the code and its checks

| Change | Code | Required verification |
|---|---|---|
| Public pages (home, /blogs, /blogs/:slug, /contact) | `client/src/routes/`, `client/src/components/{home,blog,layout}/` | Focused vitest, `npm run typecheck`, browser check via [verify-blog](.agents/skills/verify-blog/SKILL.md) |
| Admin (login, dashboard, editor) | `client/src/routes/admin/`, `client/src/components/admin/` | Focused vitest, typecheck, browser check with the emulator stack |
| UI primitives / theme | `client/src/components/ui/`, `client/src/globals.css` | Typecheck, screenshot of every page that uses the primitive |
| API routes and business logic | `server/src/{routes,controllers,services,validators,repositories}/` | Supertest suite in `server/src/__tests__/` against the emulator, typecheck |
| Firestore schema / rules | `server/src/lib/firestore.ts`, `server/src/types.ts`, `firestore.rules`, `firestore.indexes.json` | Server tests; rules deploy only when asked (`firebase deploy --only firestore:rules --project prod`) |
| Seed data | `server/src/scripts/seed-firestore.ts` | `npm run seed` against the emulator; never seed prod unless asked |
| Admin auth | `server/src/lib/{admin,google-id-token,jwt,cookies}.ts`, `services/auth.service.ts`, `client/src/lib/{auth-provider,google-identity}.ts`, `components/admin/login-form.tsx` | `auth.test.ts` (Google verification mocked), `require-admin.test.ts`; real sign-in only on a configured origin |
| Vercel deploy shape | `vercel.json`, `api/index.ts`, `api/package.json` | `npm run build:client`; confirm `/api/health` after a deploy the user asked for ([DEPLOYMENT](DEPLOYMENT.md)) |
| Docs | `*.md` at the root, `docs/` | Links resolve; `npx markdownlint-cli2 "**/*.md"`; update `CHANGELOG.md` for user-visible changes |

| Test path | Command | Needs |
|---|---|---|
| `client/src/**/__tests__/` | `npm run test:client` (or `npx vitest run <path>` in `client/`) | nothing |
| `server/src/__tests__/` | `npm run test:server` | Firestore emulator on :8080 (`npm run dev:emu`) |

## Critical boundaries

- `client/` never imports from `server/` and vice versa. Shared shapes are duplicated deliberately in `client/src/lib/types.ts` and `server/src/types.ts` — change both together.
- All client HTTP goes through `client/src/lib/api.ts` (`credentials: 'include'`, same-origin by default). No ad-hoc `fetch` in components.
- Server layering: routes only wire middleware + controller; controllers parse with a validator and shape the response; services hold logic; repositories are the only code that touches `db`/collections. Errors are thrown with `httpError(status, msg)` and rendered by `error-handler.ts`.
- Admin endpoints live under `/api/admin/*` and must use `requireAdmin`. Public endpoints must never return drafts.
- The client never imports Firebase. The browser reaches data only through the API; `firestore.rules` stays deny-all.
- Admin identity is the email in `server/src/lib/admin.ts`, verified from a Google ID token server-side. Do not reintroduce password login or put the admin check in the client.
- `VITE_*` vars are public (bundled). Secrets never get a `VITE_` prefix.
- Post content is stored as Markdown. The editor (Tiptap + `@tiptap/markdown`) and public renderer (`markdown-content.tsx`) share `PROSE_CLASSES`; do not introduce HTML/JSON storage. See `decisions.md`.
- Server tests use emulator project `hieublog-test` and wipe it per test; dev data lives in `hieublog-local`. Never point tests at the dev namespace.
- Imports in `server/` use `.js` suffixes (NodeNext ESM).

## Load guidance when relevant

- Browser behavior or screenshots: [verify-blog](.agents/skills/verify-blog/SKILL.md).
- New or changed API endpoint: [add-api-endpoint](.agents/skills/add-api-endpoint/SKILL.md).
- New Firestore collection / content type end to end: [add-content-type](.agents/skills/add-content-type/SKILL.md).
- Code review or self-review before a commit/PR: [review-blog-change](.agents/skills/review-blog-change/SKILL.md). A standalone review stays read-only.
- Folder rules: `client/AGENTS.md`, `server/AGENTS.md`. Read the one for the folder you edit.
- UI copy and visual decisions: [`.impeccable.md`](.impeccable.md) and `docs/SPEC.md`.
- Prior fixes: [`docs/solutions/`](docs/solutions/) (grep frontmatter `module`, `tags`). Decisions: `decisions.md`. Specs/plans: `docs/superpowers/`.
- Shared terms (post, slug, status, admin cookie, emulator project, …): [CONCEPTS.md](CONCEPTS.md) — grep the term. Trust boundaries: [SECURITY.md](SECURITY.md#threat-model). Production steps: [DEPLOYMENT.md](DEPLOYMENT.md).

Run the smallest meaningful proof first, heavy checks sequentially. A green pre-push hook proves only its local checks.

## Git hooks

`npm install` runs `prepare`, which sets `core.hooksPath` to `.husky`:

- `pre-commit` — refuses commits to a branch whose PR is merged/closed; scans staged files for invisible/bidi Unicode.
- `pre-push` — typecheck + client tests; server tests too when the emulator is up.

Do not bypass with `--no-verify` unless the user asks.
