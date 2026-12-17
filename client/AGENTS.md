# client

Applies to the Vite + React SPA under `client/`. Root `AGENTS.md` still applies.

- Routes in `src/routes/`, wired in `src/App.tsx`. Heavy admin routes (the Tiptap editor) are `lazy()`-loaded — keep them out of the main bundle.
- Feature components in `src/components/{home,blog,admin,layout}/`; shadcn primitives in `src/components/ui/` (edit sparingly — every page uses them). Use `cn()` from `src/lib/utils.ts`.
- Page titles use `PageHeader` / `SectionHeader` (`components/layout/page-header.tsx`). Cards use the `Card` primitive (`CardContent` owns `p-6`) — don't re-add padding overrides.
- Theme tokens live in `src/globals.css` `:root`. Use `bg-primary`, `text-muted-foreground`, etc.; no raw `bg-blue-700` overrides.
- Blog article rendering is shared: `components/blog/post-article.tsx` + `markdown-content.tsx` serve both `/blogs/:slug` and the editor preview. Change them once.
- Data: `src/lib/api.ts` only. Auth state: `src/lib/auth-provider.tsx`.
- Tests: vitest + Testing Library in `__tests__/` next to the code; mock `@/lib/api`. Tiptap needs the DOM polyfills in `src/test-setup.ts`.
- Copy and visual tone: `.impeccable.md` (sentence case, quiet blueprint aesthetic). UI changes need a browser check with the `verify-blog` skill.
