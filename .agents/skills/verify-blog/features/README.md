# Feature map

User entry points, what proves them, and gotchas. Update the row when routes or stable labels change.

| Feature | Entry point | Prove it by | Gotchas |
|---|---|---|---|
| Home | `/` | Hero, stats, work grid, tools, contact CTA render; nav links route correctly | Work grid reads `GET /api/projects` (seed with `npm run seed:projects`); empty or failing API falls back to `client/src/content/seed-projects.ts`, so check the network call to know which you saw |
| Blog list | `/blogs` | Published posts listed newest first, cards equal height; drafts absent | Seed data via `npm run seed`; check against `GET /api/posts` |
| Blog detail | `/blogs/:slug` | Title, meta (date, reading time, tags), cover, Markdown body (headings, code, tables, task lists) | Unknown slug -> not-found page; a draft slug must 404 publicly |
| Contact | `/contact` | Submit valid form -> success toast + `POST /api/contact` 200; short message -> inline error | Writes `contact_submissions` in the emulator; visible in admin |
| Admin login | `/admin/login` | Google button renders (or the "not configured" message without `VITE_GOOGLE_CLIENT_ID`); the "sign in (local dev)" button appears in Vite dev and lands on `/admin`; with `admin-cookie` set (or after dev sign-in), `/admin` loads and `GET /api/auth/me` is 200 `{admin:true}`; logout clears it | Real Google sign-in is not automatable — report it as unverified locally; only the email in `server/src/lib/admin.ts` is admin |
| Admin dashboard | `/admin` | Posts table with status badges; delete asks for confirmation and removes the row | Badge widths fixed; delete is destructive — use a test post |
| Post editor | `/admin/posts/new`, `/admin/posts/:slug/edit` | Type with Markdown shortcuts, toggle Write/Preview, ⌘S saves; reopen shows identical content; stored markdown is clean (`GET /api/admin/posts/:slug`) | Editor route is lazy-loaded (first open is slower); trailing blank lines are trimmed on save |
| Admin projects | `/admin/projects`, `/admin/projects/new`, `/admin/projects/:slug/edit` | List shows hidden + visible; create/edit saves (`PUT /api/admin/projects/:slug`); a hidden project disappears from `/` | GitHub lookup hits the real GitHub API (60 req/h without `GITHUB_TOKEN`) |
| Image upload | Editor sidebar cover / inline image | Upload returns a Cloudinary URL and the image renders | Needs real `CLOUDINARY_*` in `server/.env`; with test creds it fails — report as unverified |
| Layout / theme | All pages | Blueprint dot-grid background, `max-w-5xl` container, consistent card borders and gaps; 390px width has no horizontal scroll | Compare before/after screenshots at desktop and mobile |
