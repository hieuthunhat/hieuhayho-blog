---
name: verify-blog
description: Verify hieublog browser behavior on an isolated local stack (Koa API + Vite client against the Firestore emulator) by driving the real UI with Chrome DevTools MCP and saving screenshots as evidence. Use for any change to public pages, the admin dashboard or editor, layout/theme, or when asked for screenshots or to "check it in the browser".
metadata:
  internal: true
---

# Verify hieublog

The product surface is a Vite SPA: public pages (`/`, `/blogs`, `/blogs/:slug`, `/contact`) and an admin area (`/admin/login`, `/admin`, `/admin/posts/new`, `/admin/posts/:slug/edit`). This skill launches one isolated instance, drives a feature the way a user does, and leaves evidence behind.

It proves browser behavior only. Use the check table in the root `AGENTS.md` for server-only changes.

## Choose the proof

1. Name the user action and the expected result. Pick the matching recipe in [features/README.md](features/README.md).
2. If an existing vitest covers the outcome, run it first (`cd client && npx vitest run <path>`).
3. Drive the interaction being changed in a real browser (below). Add a vitest case when a lasting regression check is needed.
4. Report the exercised path, evidence paths, and what was not verified.

## Launch

```bash
.agents/skills/verify-blog/scripts/blog-verify.sh launch
```

- Requires the Firestore emulator on :8080 (`npm run dev:emu`). The script never starts or stops it — it is shared with the user's dev stack.
- Starts the API on the first free port in 4480-4487 and Vite in 5480-5487, wired together (`VITE_API_BASE`, `CORS_ORIGIN`), and records pids/URLs in `.claude/verify-evidence/instance.json`. It never touches the user's own stack on 4000/5174.
- Data: emulator project `hieublog-local` (the dev data, seed with `npm run seed`). For throwaway data use `VERIFY_PROJECT=hieublog-verify ... launch` and seed it yourself; never use `hieublog-test` (tests wipe it).
- One instance per worktree. If launch reports one is recorded, run `doctor` and reuse it, or `cleanup`.

## Doctor

```bash
.agents/skills/verify-blog/scripts/blog-verify.sh doctor
```

Read-only: pids alive, ports listening, `/api/health` ok, client shell served, emulator reachable, log error counts. Run it before the first drive and after any failure. If doctor is green but the page is wedged, `cleanup` then `launch`.

## Drive (Chrome DevTools MCP)

1. `blog-verify.sh evidence <label>` — prints a fresh evidence dir.
2. `new_page` with the instance `base` URL (from `instance.json`), or `navigate_page` in an existing tab.
3. `take_snapshot` to get element uids; act with `click`, `fill`, `fill_form`, `press_key` — the real user path (nav links, buttons, ⌘S), not internal setters.
4. `wait_for` visible text rather than fixed sleeps.
5. `take_screenshot` with `filePath: <evidence dir>/NN-<step>.png` before and after the change.
6. Check the side effect next to the pixel: `list_network_requests` / `get_network_request` for the API call and status, `list_console_messages` for errors, and re-load the page to prove persistence. For data writes, `curl <api>/api/...` or read the emulator.
7. Responsive changes: `resize_page` to 390×844 and repeat the screenshot.

**Admin pages.** Admin sign-in is Google Sign-In, which cannot be completed in an automated browser. Instead:

1. `blog-verify.sh admin-cookie` prints `token=<jwt>`, signed with the instance's own random secret (generated at launch, deleted at cleanup) — it is useless against the dev stack or production.
2. On the instance `base` origin, `evaluate_script`: `() => { document.cookie = '<printed value>; path=/; SameSite=Strict'; }`. Cookies are shared across localhost ports, so the API on the instance port receives it.
3. `navigate_page` to `/admin`; `GET /api/auth/me` must return `{"admin":true}`.

Alternative: in Vite dev with the emulator, `/admin/login` shows **sign in (local dev)** (`POST /api/auth/dev`); clicking it issues the cookie for that stack's own `JWT_SECRET`.

The login page itself (button renders, "not configured" message when `VITE_GOOGLE_CLIENT_ID` is missing) can be verified; the Google round trip is covered by `server/src/__tests__/auth.test.ts` with verification mocked. Say so in the report.

Proof standards:

- Capture the action and its result, not just the final screen.
- A post saved in the editor must re-open with the same content, and published/draft visibility must match on `/blogs`.
- Inspect any 4xx/5xx or console error on the exercised path before calling it verified; a successful drive proves only what it asserted.

## Evidence

Each drive's dir under `.claude/verify-evidence/` holds the screenshots plus anything you save (network dumps, notes). `.claude/` is gitignored; cleanup never deletes evidence.

## Cleanup

```bash
.agents/skills/verify-blog/scripts/blog-verify.sh cleanup
```

Stops only the recorded pids and their children and deletes the instance JWT secret. Never `pkill vite`/`pkill node` — that kills the user's dev stack and other worktrees. Delete test posts you created (admin dashboard -> delete) unless the user wants them kept.

## Registration

Canonical copy: `.agents/skills/verify-blog/`. `.claude/skills/verify-blog` is a symlink to it for Claude Code discovery — edit the canonical copy only.
