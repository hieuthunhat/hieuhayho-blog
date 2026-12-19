# Notebook site: owner checklist (2026-12-19)

The site now shows English only, without Vietnamese diacritics. What is stored in the production database (Firebase `hieublog-6d1a4`) was read on 2026-12-19 (read only, nothing changed). This is what to rewrite in `/admin` before the site goes live.

## Home intro (`/admin/intro`)

Nothing stored yet: the home page uses the default intro in `client/src/content/default-intro.ts`, which is already English (rating shown as `4.9/5`). If you save an intro in `/admin/intro`, write labels, bodies and stats in English without diacritics; labels may be lowercase, the site capitalises their first letter.

## Projects (`/admin/projects`)

Nothing stored yet: the home page uses the seed projects in the code, already English. Same rule when you add one.

## Posts (`/admin/posts`)

| Post | Status | Fields with Vietnamese |
|---|---|---|
| Cảm nghĩ của tôi về thời thế ngành IT sau hơn 1 năm làm app cho Shopify (`cam-nghi-cua-toi-ve-saas-sau-hon-1-nam-lam-app-cho-shopify`) | draft | title, content |
| The blueprint aesthetic | published | none |
| On building calm interfaces | draft | none |
| Koa notes — small server, big mileage | published | none |
| Shipping small, often | published | none |

The one Vietnamese post is a draft, so visitors do not see it. Before publishing it, rewrite it in English (or without diacritics), because the reading font has no Vietnamese accents.

## To look at on the preview

1. Home: light the candle, unroll the scroll, watch `Hello`; then scroll through About, Experience, Work, Stack and the contact sheet.
2. Sound: on by default after the first click; the quill button in the nav mutes it.
3. Blog list, one post, `/contact`, a missing page (404).
4. On a phone (390px wide): the same path.
