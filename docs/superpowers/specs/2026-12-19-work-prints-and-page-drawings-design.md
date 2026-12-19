# Work section in ink, sealed prints, plain paper everywhere, drawings on every page

Date: 2026-12-19. Owner approved each part in conversation (Vietnamese). Builds on `2026-12-19-notebook-site-design.md` and the plain-paper home at `3c0f73e` (branch `master-2`).

## Intent

The home page moved to plain paper ("giấy trơn") and the owner likes it. Two things now look out of place:

1. The **Work** section (`/#work`, `client/src/components/home/work-reveal.tsx`): a giant "work." whose letters are filled with colourful project screenshots. On plain paper the photos fight the ink. The owner wants it redone "to suit plain paper better".
2. Only the home page shows the notebook drawings with their draw-in effect. The owner wants drawings on the other pages too, "to make the most of the effect".

The owner then asked for the **whole site** on plain paper, not only home.

Success: scrolling into Work feels like watching someone write "work." in a notebook and pin project photos beside it with red wax, the same wax that holds the About photo; every page is the same plain paper and has its own drawing that draws itself in.

## Goals

1. **"work." written stroke by stroke** like the intro's quill "Hello": hand-placed centreline strokes, ink follows the scroll. No photos inside the letters.
2. **Project photos become prints sealed with wax**: real `<img>` prints with a paper border, slightly rotated, each pinned by the existing `WaxSeal` (`client/src/components/blog/wax-seal.tsx`), the same component the About card and blog cards use. Owner: wax seal, not tape, "to match the About".
3. **Plain paper on every page**: blogs, post, contact, 404, admin and the footer, not only home.
4. **New notebook drawings** on the blog list, post, contact and 404 pages, in the same pen as the gear drawings, drawing in the first time they scroll into view.
5. Chapter 04 (Work grid) matches: each card photo pinned by a wax seal; its gear drawing no longer cut off by the cards.
6. Fix: the Work section paints `bg-background` (the old #f3ddb3), which hides the plain paper.

## Non-goals

- New API fields, admin features or content changes. Projects, experience rows and intro slides keep their data.
- Changing the intro (candle, roll, Hello) or the other home chapters beyond the paper and Chapter 04.
- Vietnamese copy. All visible text stays English; decorative notes stay Italian (`lib/notebook/italian.ts`).

## Anti-goals

- **A drawing or print over text, links or form fields**, at any width (carried over from the notebook spec). Drawings get their own column or empty space, and move below or hide on narrow screens.
- Colour photos bleeding into the ink lettering, or any letter filled with an image.
- The word looking typeset or "revealed" by a mask. It must look written, the way Hello does.
- Two kinds of paper on one site, or a page that still shows `old-paper.jpg`.
- Per-frame image compositing on scroll (the old per-letter scratch canvas). Scroll work stays cheap.

## Approaches (owner picked 1)

1. **Hand-written centreline strokes, like Hello (picked).** Hand-place control points for w-o-r-k and the full stop, smooth them and slice them by arc length, as `lib/notebook/hello.ts` does; render with the same pen as `drawHello` in `candle-scene.ts` (iron-gall ink, thin upstrokes, thick downstrokes). It reads as writing and matches Hello. Costs half a day of tuning the letter shapes.
2. Tangerine text revealed by a left-to-right mask. Fast, but it reads as "uncovered", not written, and does not match Hello.
3. Stroke-dashoffset on the font's glyph outlines. Gives hollow double-line letters: technical drawing, not handwriting.

Photos: the owner picked "ink lettering + photos as pinned prints" over keeping photos in sepia inside the letters, or dropping photos for sketches. Pin: wax seal (owner), not tape.

## Design

### Work section (`/#work`)

Same section, same 300svh scroll, same sticky stage, same ending (word shrinks to the top-left, experience rows rise). What changes is what fills the stage before the shrink.

```
  ┌──────────┐                        ┌──────────┐
  │ print 01 │ ● wax                ● │ print 03 │
  └──────────┘   w o r k .            └──────────┘
   01 · AOV       (ink, being written)
             ┌──────────┐     ┌──────────┐
           ● │ print 02 │   ● │ print 04 │
             └──────────┘     └──────────┘
```

- **The word.** A new module (e.g. `lib/notebook/script.ts`) holds the shared pieces of `hello.ts`: Catmull-Rom smoothing and an arc-length `strokeSlice` that takes any stroke set. `hello.ts` keeps its Hello strokes and uses it; a new `WORK_STROKES` set defines "work." in the same copperplate hand. The pen rendering in `drawHello` is moved out of `candle-scene.ts` into a shared function so the intro and Work draw with one pen. The Work canvas now draws only this word (no images).
- **Timeline (scroll progress p of the section):** the About photo arrives as today (the carry overlay, p < ~0.06) and lands as **print 1**, where its seal is pressed; the word is written over ~0.06–0.30, and prints 2–4 drop in one by one while it is written, each settling at its tilt and getting its seal and handwritten label (`01 · Project name`, from the project list, or the slide's letter name, as the letter labels do now); 0.30–0.52 the word shrinks to the top-left exactly as now, and the prints lift away and fade so they are gone before the experience rows arrive (rows keep their 0.46+ timing).
- **Which photos:** the existing `letterImages` logic (carried About photo, then work projects, then intro slides, no repeats) becomes the print list, up to four, minus any missing. Fewer photos means fewer prints, never an empty frame.
- **Prints** are DOM: `<img>` with `alt` (project name), `loading="lazy"`, a paper border and a soft shadow, rotated a few degrees, with a `WaxSeal` at the top edge exactly as the About card pins its photo. They sit in the free space around the word, never over it or over the labels.
- **The quill writes it** (call, not asked: "like Hello" means the visitor sees the pen): the quill drawing and its nib-following (`drawQuill` and friends in `candle-scene.ts`) are shared with the intro and scaled to the Work stage; the quill follows the nib while the word is written and leaves when the last stroke (the full stop) is done.
- **The full stop** stays a round dot, written last.
- **The "exp" gear drawing** (`NotebookArt stage="exp"`, the right side of the stage on xl) is where prints 3 and 4 sit. Call, not asked: it stays hidden while the prints are on stage and draws itself in with the experience rows (after the prints lift away, p ≈ 0.52), so it belongs to the rows it already sits beside. `NotebookArt` gets a way to start the draw-in on demand instead of on first view.
- **Background:** the section and stage drop `bg-background`, so the plain paper shows through.
- **Reduced motion / no canvas (static view):** the heading "Work." is shown fully written (static SVG or canvas of the full strokes, not the Tangerine text), the prints are laid out in a row beneath it, sealed, then the experience rows. No scroll pinning, as now.
- **Mobile (< 720px):** the word spans the width as now; prints are smaller and sit two above and two below the word, still clear of it.

### Chapter 04, Work grid (`work-grid.tsx`)

- Each card photo is pinned by a `WaxSeal` at its top-left corner, matching the blog post cards (`post-card.tsx`). The photo keeps its ink frame.
- The chapter's gear drawing is placed where the cards cannot cover it: its own band or column, fully visible at every width it shows at, hidden where there is no room.

### Plain paper on every page

- The plain-paper variables now in `html[data-page='home']` (`globals.css`: `--paper-image`, size, repeat, position, `--color-paper: #f2e5ca`) become the defaults in `:root`. Nothing still references `old-paper.jpg`; remove the file and update `client/public/textures/README.md`.
- The footer's home-only treatment (transparent, top border, no parchment gradient or inset shadow) becomes the footer on every page. Other `parchment` uses are checked and moved to the plain-paper tone.
- `data-page='home'` stays for what is really home-only (fixed nav, intro).
- **Admin** (call, not asked): takes the new paper colour (`--background`, `--color-paper`) but keeps its current exemptions in `globals.css` (no tiled texture behind tables, forms and the editor; no card texture; no image toning), so the editing tools stay as legible as now.

### New drawings

New stages in `lib/notebook/stages.ts`, drawn with the existing `Pen` (`lib/notebook/draw.ts`: construction lines, outlines, short hatching, sanguine wash, Italian notes and mirror writing), shown through `NotebookArt`, drawing in on first view like the gears. New `Pen` primitives may be added for the new subjects. New Italian notes go in `lib/notebook/italian.ts`.

| Page | Subject | Placement |
|---|---|---|
| Blog list (`routes/blogs.tsx`, "The Notebook") | A quill and an inkwell, with construction of the inkwell's round body | Beside the page header on wide screens; hidden or small under the header on narrow ones |
| Post (`routes/blog-detail.tsx`) | The quill laid down, small, as an end mark after the article | Below the last paragraph, centred |
| Contact (`routes/contact.tsx`) | A pair of dividers (compass) and an envelope sealed with wax (sanguine) | A column beside the form on wide screens; above the heading, small, on narrow ones |
| 404 (`routes/not-found.tsx`) | A labyrinth whose path ends in a dead end, marked with a note | Centred above "This page doesn't exist.", the page's main element, at every width |

## Constraints

- Branch `master-2` only; push for a preview, production waits for the owner.
- `npm run typecheck`, `npm run test:client` and `npm run build:client` pass. Existing tests of `letterImages`, the work reveal, the footer and the paper are updated to the new behaviour, not deleted.
- Drawings are deterministic (same seed, same markup), as the current stages are.
- `prefers-reduced-motion`: drawings appear complete, the word appears written, nothing animates.
- Leave the uncommitted `decisions.md` and the untracked handoff/lock files alone.

## Left to the builder

- Exact control points of "work.", print positions and tilts per width, timeline numbers within the ranges above.
- Composition of each new drawing, its seed, note texts and exact size.
- Whether the static "Work." heading is SVG or canvas.
