# Admin-editable home intro — design

Date: 2026-12-17 · Size: small change

## Intent

The home page intro (hero card + stats) is hard-coded placeholder copy for a
freelance designer. The owner is a fullstack developer and wants to (1) edit the
intro from the admin instead of code, and (2) have it rewritten to describe them
and their experience. Readers should go on to the projects and the blog; the
intro does not advertise availability for hire.

## Goals

- One Firestore document holds the intro: badge, heading, slides (1–5
  `{ label, body, image }`, image optional), stats (0–4 `{ label, value }`).
- The hero body is a horizontal slider, one slide at a time: label buttons,
  prev/next arrows, ←/→ on the focused slider, and swipe (CSS scroll-snap). No
  autoplay. Badge, heading, buttons and stats stay fixed around it.
- Public `GET /api/intro`; admin `PUT /api/admin/intro` behind `requireAdmin`.
- Admin page `/admin/intro` with a form for those fields, linked from the
  dashboard header.
- Home shows the stored intro; when the doc is missing or the API fails it shows
  the bundled default (same pattern as `work-grid` + `content/seed-projects`).
- New default copy (English) below.
- The three work projects link to their Shopify App Store listings
  (`links.live`); a card whose live link is on `apps.shopify.com` labels it
  "app store".

## Non-goals

- Buttons stay in code ("view work" → `#work`, "read the blog" → `/blogs`).
- No rich text / Markdown in a slide body; plain paragraphs split on a blank line.
- No change to prod data: seed files only. Prod project links are set in
  `/admin/projects` (or written to prod only if the owner asks).

## Approaches

- **Firestore doc `site/intro` + endpoints + admin form** — picked. Follows the
  existing layering and the projects feature.
- Store the intro as a special post — rejected: bends the post model (slug,
  status, drafts) for one block.
- JSON file in the repo — rejected: not editable from the admin, which is the
  point.

## Default copy

Revised 2026-12-17 after the owner asked for an intro about who they are, not only the job.

- Badge: `fullstack developer · Hanoi`
- Heading: `Hi, I’m Hiếu — a fullstack developer in Hanoi.`
- Slide images (owner asked for pictures found online; prev/next arrows are round
  buttons centred on the card's left and right borders, hidden at either end; the
  card is two columns — text slider left, a photo column right that cross-fades to
  the active slide's image and fills the card's height; on mobile the photo sits
  above the text at 3:2): about me → `/intro/hanoi-hoan-kiem-lake.jpg` (Hoàn Kiếm
  Lake, Daderot, Wikimedia Commons, CC0); study → `/intro/hanoi-university.jpg` (Hanoi
  University campus, Amenoc, Wikimedia Commons, CC0); work → `/projects/aov-post-purchase-upsell.jpg`.
- Slides (revised again 2026-12-17: the owner asked for 3 slides — me, study, work):
  - **about me** — I’m Nguyễn Trọng Hiếu. I started writing code at 17 and have
    kept at it ever since — today I build web products end to end, from the API
    and the database to the screens people click through.
  - **study** — I’m studying Software Engineering at Hanoi University (HANU). I
    started in 2022, just as AI was beginning to show up in everyday tools and
    people were asking whether learning to code still made sense. It didn’t
    shake my decision — I wanted to build software, and I still do.
  - **work** — I’ve been building software professionally since 2025 — mostly
    Shopify apps that thousands of stores run on, from the Koa and Firebase
    services behind them to the React admin merchants use every day. / Lately
    I’m most drawn to AI: putting models into real products and orchestrating
    agents so they get actual work done, while designing systems that meet what
    users expect and still make sense for the business that runs them.
- Stats: `6` production projects · `~5,500` Shopify stores served · `4.9★` app
  store rating · `2025` working since

## App Store links

- `aov-post-purchase-upsell` → <https://apps.shopify.com/aov-post-purchase-upsell>
- `aov-checkout-upsell` → <https://apps.shopify.com/aov-ai-checkout-upsell>
- `avada-shop-sim` → <https://apps.shopify.com/avada-shop-sim>

## Left to the builder

Validation limits (lengths), exact form layout, response caching header.
