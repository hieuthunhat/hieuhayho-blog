# hieu.dev logo — design

Status: **approved**, 2026-12-18. Plan:
[`docs/superpowers/plans/2026-12-18-logo.md`](../plans/2026-12-18-logo.md).

History:

- The user rejected four abstract directions (A–D).
- They asked for "a leader sitting at a desk, writing".
- They rejected three hand-drawn SVG takes (E, E1–E3, P1–P3) as too fake.
- They approved **R2**: a posterised figure traced from a reference photo, keeping only the pose. There is no face, no hair and no flag.

Prototype: `.superpowers/brainstorm/42874-1797530014/content/logo-r2-refine.html`.
Assets and scripts: `.superpowers/brainstorm/42874-1797530014/assets/`.

## Intent

Replace the placeholder "H" square with a mark that reads as "someone at a desk, writing":

- a man in a suit, seen three-quarter
- head bowed, right hand writing, left hand raising a sheet

The rendering is a flat screen-print in the site's blue palette. It looks "real" because the outline and the suit folds come from a photo, not from hand-drawn shapes.

## The mark

Palette: five flat colours, all from the existing theme.

| Region | Colour |
|---|---|
| Background | `#1d4ed8` (blue-700) |
| Suit shadow, desk band | `#0b1433` |
| Suit lit folds | `#1a2b6b` |
| Head, hands | `#dbe4ff` (one flat tone, no features) |
| Shirt, cuffs, paper | `#ffffff` |

The mark has two crops:

- **Full** (`logo.svg`, 480×480): the whole figure, desk band included, in a rounded square with radius 20%. It is for large uses.
- **Small** (`logo-mark.svg`, 360×360): head, shoulders and tie only, with the same rounding. It is used at 32px in the nav and footer and at 16px as the favicon. At 16px it reads only as a light head on a dark suit. That is accepted.

## Where it goes

| Place | Today | After |
|---|---|---|
| `client/src/components/layout/nav.tsx` | `Avatar` with letter "H" | `<img src="/brand/logo-mark.svg" alt="" class="size-8 rounded-md">`. The `hieu.dev` text stays as the link's accessible name. |
| `client/src/components/layout/footer.tsx` | `size-8` square with "H" | Same `<img>`, `aria-hidden` |
| `client/public/favicon.svg` | Vite's default bolt | Replaced by the small mark |
| `client/public/brand/logo.svg` | — | Full mark. It is added as an asset only, and nothing uses it yet. |
| `docs/SPEC.md` nav section | Says avatar letter "M" / "minh.dev" (stale) | Describes the new mark |

Using the large mark on the home page or as an OG share image is **out of scope**. It needs its own placement decision.

## How the asset is produced

The pipeline is reproducible from any photo in the same pose. The scripts are in the assets folder.

1. `seg.py`: `rembg` with `u2net_human_seg` produces the person mask.
2. `poster.py` assigns each pixel inside the mask a label:
   - shadow / fold, split at the 60th luminance percentile after a 17px blur
   - skin
   - light
3. The head region is forced to one flat tone, so no facial features survive.
4. The script adds the desk band and crops to a square.
5. `refine.py` applies a median filter and merges islands under 120px. It then exports the full and small crops and traces them with `vtracer` (spline mode).
6. A final step snaps traced fills back to the exact palette hex values, because vtracer drifts them slightly (for example `#1E3B8C`).

The repo gets only the resulting SVGs. The Python pipeline is not added to the repo.

## Source photo — decided: B

The current trace comes from a news photo the user supplied, and that photo is likely copyrighted. The mark keeps only the pose, but it is still derived from that photo. Two options:

- **A (recommended).** The user photographs themself in the same pose, and the pipeline is re-run. The mark looks the same and the source is the user's own.
- **B.** Ship the current trace, with the user accepting the provenance risk.

The user chose **B** on 2026-12-18. A later re-shoot only replaces the three SVG files.

## Verification

- `npm run typecheck` passes.
- The nav test is updated: it now expects the logo `img`, not the "H" text. Then `npx vitest run src/components/layout` passes.
- Browser check via verify-blog, with screenshots of:
  - nav at desktop width and at 390px
  - footer
  - the browser tab favicon
- `CHANGELOG.md` gets an entry.

## Notes

`nav.tsx`, `footer.tsx` and the home files are being edited by other sessions right now. The implementation must touch only the logo lines and must preserve their uncommitted work.
