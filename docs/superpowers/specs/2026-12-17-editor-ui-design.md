# Admin editor UI cleanup — design

Date: 2026-12-17 · Status: awaiting approval

## Intent

The owner finds the UI "a bit ugly" and wants it clean, modern, simple, and more accessible. This doc covers the first slice: the admin post editor (`/admin/posts/new`, `/admin/posts/:slug/edit`). Public pages come in a later slice with their own mockup. The home page is owned by the parallel "chapters" session and is out of scope.

## Goals

- The editor reads as one calm writing surface, not two cards floating on a dot grid.
- Text and controls meet WCAG 2.2 AA: 4.5:1 for text, 3:1 for input borders and icons, a visible keyboard focus everywhere, and state that is never shown by colour alone.
- Writing width matches the published article, so the editor shows what readers will see.

## Non-goals and anti-goals

- No rewrite of the editor. Build on the current `rich-text-editor.tsx` and `post-editor.tsx` (toolbar, selection menu, auto-growing title, word count, unsaved dot). Admin tests (17) must keep passing.
- No change to storage (Markdown), the API, or auth.
- Do not touch `routes/home.tsx` or `components/home/*`, the two blocks at the end of `globals.css` ("Tiptap editor surface" and "Home chapters"), or the `in-data-[page-tone=dark]` classes on nav and footer.
- Failure even if it works: the editor looks like a generic SaaS settings page, or loses something the owner relies on today (⌘S, preview, undo across write/preview).

## Approaches considered

- **A. Writing desk + settings column (picked by the owner).** One continuous white surface: the document on the left, "Post settings" on the right, split by a hairline. Everything stays visible.
- **B. Focus mode + settings drawer.** Document only, with settings in a slide-over. More focus, but every excerpt or cover edit needs an extra open and close.
- **C. Keep two cards, restyle only.** Smallest diff, but keeps the "boxes on a grid" feel the owner disliked.

## Design (option A)

- **Admin background.** Admin routes drop the dot grid and use `slate-50`. The writing surface and settings column are solid white. Public pages keep the grid, scoped by route; `main` stays transparent for the home layer.
- **Sticky top bar** (white, bottom hairline):
  - Left: "← Posts", then " / " and the post title (or "New post"), then a status pill ("Draft" in slate, "Published" in green, text plus colour).
  - Right: "Unsaved changes" with an amber dot (live region; text, not dot only), the Write/Preview segmented control, and Save with a ⌘S hint.
  - Replaces the separate back link and the "edit post" heading.
- **Toolbar.** Stays sticky directly under the top bar on a white background with a bottom hairline instead of the blue tint.
  - Icons use `slate-600`, about 7:1 contrast.
  - The active tool gets a `blue-50` background, a `blue-200` inset ring, and blue icon. It keeps `aria-pressed`.
  - Focus is a 2px blue outline with offset.
  - Buttons stay 32px.
- **Document column.** Same `max-w-3xl` measure and `PROSE_CLASSES` as the published page, centred in the left column. The title textarea stays big. The status bar (word count, reading time, Markdown hint) stays at the bottom.
- **Post settings column** (about 300px, `lg` and up; stacks below the document on small screens):
  - **Status.** Two radio cards: "Draft" with "Only you can see it", and "Published" with "Visible on /blogs". The selected card gets a 2px blue border. Built as a radio group with arrow-key support.
  - **Slug.** Shows a help line with the live URL `hieu.dev/blogs/<slug>`, linked through `aria-describedby`.
  - **Excerpt.** Shows a help line "Shown on the /blogs list".
  - **Tags.** The comma-separated input stays as is. The parsed tags show as chips beneath it, for display only.
  - **Cover image.** Shows the preview, or a dashed placeholder "No cover yet" with the hint "2:1, at least 1200 px wide", plus "Upload cover", "Replace cover" and "Remove" buttons.
  - **Delete post.** In edit mode only, at the bottom: outline button with red text and border, still behind a confirm.
- **Shared primitives** (affect every page that uses them):
  - `Input` and `Textarea`: solid white background, `#7c8aa0` border (3.5:1 on white; slate-300 would be only 1.48:1), `blue-600` focus ring at 3px.
  - Muted text token darkened to about `slate-600`.
  - Labels and buttons use sentence case.
- **Full screen.** The editor is the page's one big piece of content, so it fills the whole viewport. It is edge to edge, below the site nav, with no outer page margin and no floating card. It is at least `100dvh` minus the nav, so the settings column's divider runs to the bottom of the screen.
  - Rule for the owner's request "each big content takes 100% of the screen": in this slice it applies to the editor. Public pages get their own mockup in the next slice.
- **Loading, empty and error states** (owner request: no missing loading states):
  - While admin auth is being checked, show a page skeleton instead of a blank screen (today `RequireAdmin` renders nothing).
  - While the lazy editor chunk or the post loads, show an editor skeleton: top bar shape, toolbar row, title bar, a few body lines, and the settings column. It uses `role="status"` with the sr-only text "Loading post…".
  - Post not found: a designed empty state, "This post doesn't exist or was deleted", with a "Back to posts" button.
  - Failed load (network or 5xx): "Couldn't load this post", the error text, and a "Try again" button. Today the error escapes and the page shows "not found".
  - Admin post list: 4 row skeletons while loading. On error: "Couldn't load posts" with "Try again" (today only a toast, then an empty list). The empty list states "No posts yet" with a "New post" button.
  - Skeleton pulse stops under `prefers-reduced-motion`.
- **Preview.** Same layout. The left column shows `PostArticle`, the settings column stays.

## Left to the builder

- Exact class names and token values within the constraints above.
- Whether the top bar is a new component or lives inside `post-editor.tsx`.
- Test updates for changed copy (sentence case) and the new status radio cards.
- Verification: `npm run typecheck`, focused vitest, screenshots of new and edit in write and preview at 1280px and 390px, plus a keyboard-only pass (Tab through bar → toolbar → title → body → settings).
  - Admin needs a signed-in session. Use the `verify-blog` script's local JWT path the other session used; real Google sign-in is not configured locally.
