---
review_agents:
  - compound-engineering:review:kieran-typescript-reviewer
  - compound-engineering:review:security-sentinel
  - compound-engineering:review:performance-oracle
  - compound-engineering:review:architecture-strategist
  - compound-engineering:review:code-simplicity-reviewer
---

# hieublog Review Context

npm-workspaces monorepo: React 18 + Vite SPA (`client/`, Tailwind v4 + shadcn/ui, Tiptap editor), Koa API on Firestore (`server/`), deployed to Vercel as static client + one serverless function (`api/[...slug].ts`).

Key patterns:

- Server layering `routes -> controllers -> validators/services -> repositories`; only repositories touch Firestore collections from `lib/firestore.ts`
- Errors thrown as `httpError(status, msg)`, rendered by `middleware/error-handler.ts`
- Admin endpoints under `/api/admin/*` guarded by `requireAdmin` (JWT httpOnly cookie); public endpoints never return drafts
- Post content stored as Markdown; Tiptap editor and public `MarkdownContent` share `PROSE_CLASSES`
- All client HTTP through `client/src/lib/api.ts`; client/server types duplicated in `client/src/lib/types.ts` and `server/src/types.ts`
- Server tests: supertest against the Firestore emulator project `hieublog-test` (wiped per test)

The same lenses are available without the plugin via `.agents/skills/review-blog-change`.
