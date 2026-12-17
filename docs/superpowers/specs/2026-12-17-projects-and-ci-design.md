# Projects (work + personal) & CI-gated auto deploy — Design

> **Status:** approved 2026-12-17. Mở rộng [`2026-05-07-admin-backend-design.md`](./2026-05-07-admin-backend-design.md).

## 1. Hiện trạng

- **Deploy:** Vercel GitHub integration đã bật. Push `master` → Production, nhánh khác → Preview (deploy gần nhất `adf510c`, 2026-05-25, success). Không có bước test nào chặn trước khi deploy; repo chưa có `.github/workflows`.
- **Projects:** `WorkGrid` đọc mảng cứng `client/src/content/seed-projects.ts` — 4 project placeholder lấy từ design spec (Fenway Banking, Pulse Analytics…). Admin chưa quản lý được project.

## 2. Mục tiêu

1. Section project trên trang chủ chia hai nhóm, **kinh nghiệm thực tế lên trước**, project cá nhân sau.
2. Admin thêm/sửa/xoá/sắp xếp project ở `/admin/projects`.
3. Project cá nhân gắn với một repo GitHub; thông tin repo (mô tả, ngôn ngữ, sao, link demo) lấy trực tiếp từ GitHub, không cần deploy lại khi repo đổi.
4. Mọi push/PR chạy test + build trên GitHub Actions; `master` chỉ nhận code đã xanh, nên Production chỉ nhận code đã xanh.

## 3. Dữ liệu

Firestore collection `projects`, doc ID = `slug`.

```ts
type ProjectKind = 'work' | 'personal';

type ProjectDoc = {
  slug: string;
  kind: ProjectKind;          // 'work' = kinh nghiệm thực tế, 'personal' = project cá nhân
  name: string;
  summary: string;            // 1–2 câu
  highlights: string[];       // 2–4 gạch đầu dòng (con số, việc đã làm)
  role: string | null;        // vd "NodeJS Developer" — chỉ dùng cho work
  company: string | null;     // vd "Avada" — chỉ dùng cho work
  startDate: string;          // 'YYYY-MM'
  endDate: string | null;     // null = đang làm ("present")
  tags: string[];
  links: { live?: string; repo?: string };
  githubRepo: string | null;  // 'owner/name' — chỉ dùng cho personal
  order: number;              // nhỏ lên trước, trong cùng một nhóm
  visible: boolean;
  bg: string;                 // giữ visual hiện tại
  accent: string;
  shape: 'square' | 'circle' | 'parallelogram';
  createdAt: Timestamp;
  updatedAt: Timestamp;
};
```

Thứ tự hiển thị: `kind` (`work` trước) → `order` → `startDate` mới hơn trước.

## 4. API (Koa, theo đúng pattern posts: route → controller → service → repository)

| Method | Path | Auth | Ghi chú |
|---|---|---|---|
| GET | `/api/projects` | public | chỉ `visible`, đã sắp xếp, kèm `github` enrichment |
| GET | `/api/admin/projects` | admin | tất cả |
| POST | `/api/admin/projects` | admin | 409 nếu trùng slug |
| PUT | `/api/admin/projects/:slug` | admin | |
| DELETE | `/api/admin/projects/:slug` | admin | |
| GET | `/api/admin/github/repo?name=owner/repo` | admin | để form tự điền tên/mô tả/ngôn ngữ/homepage |

**GitHub enrichment** (`server/src/lib/github.ts`): với project có `githubRepo`, gọi `GET https://api.github.com/repos/{owner}/{repo}` để lấy `description`, `language`, `stars`, `homepage`, `pushedAt`. Cache trong bộ nhớ 1 giờ; nếu lỗi/hết rate limit thì trả project không kèm `github` (không làm vỡ trang). `GITHUB_TOKEN` là tuỳ chọn (repo public thì không bắt buộc, nhưng có token thì rate limit 5000/h thay vì 60/h theo IP). Response public đặt `Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400` để Vercel CDN cache.

Không cần Firestore composite index mới: sắp xếp làm trong code (vài chục doc).

## 5. Frontend

- `WorkGrid` gọi `api.projects.list()`; khi lỗi thì dùng `seed-projects.ts` (được thay bằng dữ liệu thật ở §7) làm fallback.
- Hai nhóm, mỗi nhóm có heading riêng: **"work experience"** rồi **"personal projects"**. Card giữ style hiện tại, thêm:
  - work: công ty + khoảng thời gian (`Mar 2026 — present`).
  - personal: ngôn ngữ + số sao từ GitHub, link repo/demo.
- Bỏ nhãn cứng `2024 — 2026`.
- Admin: trang `/admin/projects` (bảng + nút sửa/xoá + ô `order`) và `/admin/projects/new`, `/admin/projects/:slug/edit` (form; với personal có ô `githubRepo` + nút "Lấy từ GitHub" để tự điền). Thêm link "Projects" trong admin dashboard.

## 6. CI + auto deploy

`.github/workflows/ci.yml`, chạy trên `push` và `pull_request`:

1. `actions/setup-node` (Node 20, cache npm) + `actions/setup-java` (cho Firestore emulator).
2. `npm ci`.
3. `npm run build:server` (tsc) và `npm run build:client` (tsc + vite).
4. `npm run test:client`.
5. `npx firebase-tools emulators:exec --only firestore "npm run test:server"`.

Việc của bạn trên GitHub/Vercel (làm qua UI, ghi trong spec để không quên):
- GitHub → Settings → Branches: bảo vệ `master`, bắt buộc check `ci` pass trước khi merge.
- Đảm bảo env mới (`GITHUB_TOKEN`, tuỳ chọn) có trên Vercel Production + Preview.

Ngoài phạm vi: tự deploy `firestore.indexes.json` (chưa cần vì không thêm index).

## 7. Dữ liệu ban đầu (seed + fallback)

Nguồn: CV TopCV (03/12/2026). Chỉ lấy nội dung dự án; không đưa số điện thoại, email, địa chỉ, người giới thiệu lên site. Site viết tiếng Anh nên nội dung được dịch sang tiếng Anh.

**Work experience** (`kind: 'work'`, `company: 'Avada Group'`, `role: 'NodeJS Developer'`, `endDate: null` (present)):

1. **AOV.ai Post Purchase Upsell** — `2026-03`
   - summary: Shopify app that lifts merchants' average order value with post-purchase upsell and cross-sell offers. 140 reviews, 4.9/5 rating.
   - highlights: serves ~5,000 Shopify stores and their buyers · integrated an MCP Server and Shopify Sidekick extension · kept the system stable from everyday traffic through BFCM peak · handled merchant support tickets
   - tags: Polaris, Koa, Firebase, GraphQL, ShopifyQL, Shopify Functions, Checkout UI Extensions, MCP
2. **AOV.ai Checkout Upsell** — `2026-05`
   - summary: Shopify app that lets merchants customise how buyers check out on the Shopify checkout page.
   - highlights: serves ~500 Shopify stores · built features to raise merchants' AOV · maintained the system through BFCM · handled merchant support tickets
   - tags: Polaris, Koa, Firebase, GraphQL, Shopify Functions, Checkout UI Extensions, Liquid
3. **Avada Shop Sim** — `2026-10`
   - summary: AI shopping simulator that helps merchants evaluate and improve their storefront to catch buyers' attention.
   - highlights: reworked the UI to meet Built for Shopify requirements
   - tags: React, Polaris, Koa, Firebase, GraphQL

**Personal projects** (`kind: 'personal'`):

| order | repo | lý do chọn |
|---|---|---|
| 1 | `hieuthunhat/napoleonic-battlefield-simulator` | có live demo, mới nhất |
| 2 | `hieuthunhat/hr-management` | HRM solo project trong CV (React, Spring Boot, PostgreSQL, MCP Server) |
| 3 | `hieuthunhat/avada-search-tool` | RAG search cho Shopify (Weaviate + OpenAI) |
| 4 | `hieuthunhat/ati-crawl-data` | scraping + đánh giá bằng Gemini, export Shopify |

`summary` nhập tay luôn được ưu tiên; mô tả từ GitHub chỉ dùng khi `summary` trống (vd `hr-management` chưa có description trên GitHub).

## 8. Test

- Server (vitest + emulator, giống posts): CRUD admin cần cookie admin; public chỉ trả `visible` và đúng thứ tự; GitHub lỗi vẫn trả 200 không có `github`; cache không gọi lại GitHub trong TTL (mock `fetch`).
- Client (vitest + RTL): WorkGrid render hai nhóm đúng thứ tự, fallback khi API lỗi; form admin tạo/sửa project.
