# Contributing

How to work on hieublog: setup, the change loop, verification, and delivery. Agents read [AGENTS.md](AGENTS.md) first; it links back here.

## Table of contents

- [Development setup](#development-setup)
- [Worktrees and preflight](#worktrees-and-preflight)
- [Complete one change](#complete-one-change)
- [Verify the changed path](#verify-the-changed-path)
- [Pull request process](#pull-request-process)
- [Coding standards](#coding-standards)
- [AI-assisted development](#ai-assisted-development)
- [Reporting bugs and ideas](#reporting-bugs-and-ideas)

## Development setup

See the [README quick start](README.md#quick-start). Prerequisites: Node 22 (`nvm use`), Java 11+ for the Firestore emulator, `firebase-tools` (via `npx`), and `gh` for PR work.

Environment files (never committed; `.env*` is ignored repo-wide):

| File | Keys |
|---|---|
| `server/.env` | `PORT`, `CORS_ORIGIN`, `JWT_SECRET` (≥32 chars), `GOOGLE_CLIENT_ID` (prod only; empty in dev), `COOKIE_SECURE`, `FIRESTORE_EMULATOR_HOST` **or** `FIREBASE_SERVICE_ACCOUNT_FILE` / `FIREBASE_SERVICE_ACCOUNT_JSON`, `CLOUDINARY_*`, `GITHUB_TOKEN` (optional; raises the GitHub API limit for project enrichment) |
| `client/.env` | `VITE_API_BASE` (dev: `http://localhost:4000`; prod: empty), `VITE_GOOGLE_CLIENT_ID` (prod only; empty in dev) |

`FIRESTORE_EMULATOR_HOST` decides where data goes: set -> emulator, empty/unset -> real Firestore with the service account. Keep it set for local work.

Dev has no Google admin login (by choice): Google Sign-In is set up only for the production origin. For local admin work, click **sign in (local dev)** on `/admin/login` (served by `POST /api/auth/dev`, which works only when `FIRESTORE_EMULATOR_HOST` is set and never on Vercel). Agents can also use `blog-verify.sh admin-cookie` from [verify-blog](.agents/skills/verify-blog/SKILL.md), which signs a cookie with an isolated instance's own secret.

To deliberately hit production from your machine, see [DEPLOYMENT.md](DEPLOYMENT.md#working-against-production-from-local).

## Worktrees and preflight

This repo is often checked out in several Orca worktrees (`/Users/MAC/orca/workspaces/hieuhayho-blog/<branch>`), sometimes with an agent in each.

- Start with `git status --short --branch` and leave changes you did not make alone.
- Run `npm run agent:preflight -- --mode review` (read-only work), `--mode tests` (before running tests), or `--mode repair` (before editing). Fix each `BLOCK`; `warn` lines are advisory.
- New worktree: `npm ci` (installs deps and runs `prepare`, which sets `core.hooksPath=.husky`), copy `server/.env` and `client/.env` from the main checkout.
- Ports: the user's stack uses 4000/5173-5174/8080/4500; the `verify-blog` skill uses 4480-4487 and 5480-5487. Never kill processes you did not start (`pkill node`/`pkill vite` are off-limits).
- The emulator is shared by all worktrees. Each consumer uses its own project id (`hieublog-local` dev, `hieublog-test` tests).
- Do not use bare `git stash`; the stash is shared across worktrees.

## Complete one change

1. Name the user-visible outcome and the smallest change that delivers it. For anything bigger than a bugfix, write or update a spec in `docs/superpowers/specs/` first.
2. Trace the path (page -> `lib/api.ts` -> route -> controller -> service -> repository) before editing.
3. Write the failing test first (supertest for API, Testing Library for UI), then the code.
4. Run the checks for the area ([below](#verify-the-changed-path)), and a browser check for UI.
5. Record non-obvious decisions in `decisions.md` (one line: date — choice — why — rejected alternative) and solved traps in `docs/solutions/`.
6. Add a line under `## [Unreleased]` in `CHANGELOG.md` for user-visible changes.
7. Commit with a conventional message; open a PR when asked.

## Verify the changed path

| Area | Minimum proof |
|---|---|
| Any TS change | `npm run typecheck` |
| Client component / page | Focused vitest (`cd client && npx vitest run <path>`), then `npm run test:client` |
| API | Focused supertest (`cd server && npx vitest run src/__tests__/<file>`), then `npm run test:server` (emulator up) |
| UI look or behavior | `verify-blog` skill: before/after screenshots, network + console checked; 390px width if layout changed |
| Bundle-affecting dependency | `npm run build:client` and compare chunk sizes |
| Firestore query shape | Matching entry in `firestore.indexes.json` (the emulator does not enforce indexes) |
| Vercel config / `api/` | `npm run build:client`; after an authorized deploy, `curl https://<domain>/api/health` |

Local proof limits: the emulator does not enforce indexes or security rules, Google Sign-In cannot be completed headlessly (tests mock token verification; browser checks mint a local cookie), and Cloudinary uploads need real credentials. Say which of these a change depends on and whether it was exercised.

Keep these claims separate when reporting: tested locally · committed · pushed · deployed · observed in production.

## Pull request process

- Branch from `master` (`feat/…`, `fix/…`, `chore/…`, `docs/…`). Do not commit to a branch whose PR is merged or closed (the pre-commit hook refuses).
- Title and commits follow Conventional Commits with an optional scope: `feat(client): …`, `fix(server): …`, `fix(vercel): …`, `chore: …`, `docs: …`. Body explains *why*.
- Fill in `.github/pull_request_template.md`. UI changes need screenshots in the PR description (`gh pr edit <n> --attach '/abs/path.png#caption'`); never push image-only branches.
- Before pushing, re-read the PR head (`gh pr view <n> --json headRefOid`) if someone else may have pushed.
- Merge and deploy only when the owner says so.

## Coding standards

### TypeScript

- `strict` everywhere. Prefer `unknown` + a guard over `any`. Export types used across files.
- Server is ESM with NodeNext resolution: relative imports end in `.js`.
- Client imports use the `@/` alias.

### Style

- Match the surrounding file: 2-space indent, single quotes, semicolons, trailing commas.
- Names from the domain (`post`, `slug`, `draft`, `admin`), not from the framework.
- Comments explain *why*, not *what*.
- UI copy: sentence case, short, tells the next action ([.impeccable.md](.impeccable.md)).

### File organization

- Client: kebab-case files, one component per file, tests in a sibling `__tests__/`.
- Server: `<feature>.<layer>.ts` (`posts.controller.ts`, `posts.service.ts`, …).
- New dependencies: justify in the PR; heavy client deps must be lazy-loaded.

## AI-assisted development

Agent instructions live in [AGENTS.md](AGENTS.md) (Claude Code reads it through `CLAUDE.md`). Repo skills live in `.agents/skills/` and are symlinked into `.claude/skills/` — edit the canonical copy:

| Skill | Use for |
|---|---|
| `verify-blog` | Browser verification with evidence |
| `review-blog-change` | Review or self-review |
| `add-api-endpoint` | New or changed `/api/*` route |
| `add-content-type` | New Firestore collection / content type |

Agent-generated work is held to the same checks; "the agent said it passed" is not evidence — the command output is.

## Reporting bugs and ideas

Use the GitHub issue templates (bug report / feature request). Security problems: see [SECURITY.md](SECURITY.md), not a public issue.
