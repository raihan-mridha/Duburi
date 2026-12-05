# Duburi Coding & Deployment Rules

Always read and follow these rules before modifying any file in the Duburi codebase:

1. **Replace, Never Append:** Modify or replace existing CSS/JS rules in place—never append duplicate override blocks at the bottom of files.
2. **Zero Manual SQL & No Legacy Services:** Never create `.sql` files or reference Supabase. Gate any D1 schema change behind `site_settings.schema_version` inside `ensureSchema(db)` in `src/lib/schema.js`.
3. **Media Always Uses R2 (`/media/*`):** Never store Base64 `data:image` or audio strings in D1 on live domains, and always wire image/audio fields into R2 diff-delete on update/delete and `collectAllActiveD1MediaKeys()`.
4. **Keep Bundles Lightweight & Page-Scoped:** Do not load heavy page-specific scripts on unrelated pages, defer non-critical fetches until a tab/modal opens, and avoid `transition: all` or nested `backdrop-filter` layers inside scrolling grids.
5. **Clean GitHub ZIP:** Always exclude `node_modules` and `.wrangler`, bump the `?v=` asset cache-buster across all affected HTML files, and verify balanced delimiters, ES `import`s, and D1 `.bind()` counts before packaging.

## Modular Frontend Architecture (`v131`)

### Stylesheets (`assets/css/`)
* `duburi-v45.css` — Global variables, typography, header/nav, mobile drawer, notification bell, footer, buttons, forms, and shared utilities (all 15 HTML pages).
* `duburi-home.css` — Homepage hero, sanctuary arch, ecosystem tabs, featured section shell, and FAQ (`index.html`).
* `duburi-tutors.css` — Personal Tutors directory, Islamic attire SVG avatars, Monthly Tuition Program cards, frosted-glass short preview/video/enroll modals, and 2-tab full public profile view (`tutors.html`).
* `duburi-courses.css` — Courses hero, catalog cards, flagship curriculum, and course detail views (`courses.html`, `course.html`, `index.html`).
* `duburi-writings.css` — Writings hero, series filter/search/follow, quick composer, writing cards, reader, quiz, and comments (`writings.html`, `writing.html`, `index.html`).
* `duburi-books.css` — 3D book shelf, fullscreen interactive 3D book reader, and morphing inline audio player (`library.html`, `book.html`, `index.html`).
* `duburi-account.css` — Auth portal, shared dashboard workbench, member dashboard, always-visible Student **Live Tuition** tab (active classroom access, 3-day expiring warning, expired locked overlay, pending verification), Personal Tutor Workspace Quick-Update Box, standalone Messages app, and Notifications page (`account.html`, `messages.html`, `notifications.html`, `admin.html`).
* `duburi-admin.css` — Admin-only panels: user cards, roles/badges, categories, quiz builder, rich editor, and book-admin editor (`admin.html`).

### Scripts (`assets/js/` — always load `duburi-config.js` → `duburi-v45.js` first)
* `duburi-config.js` — Runtime site config (`window.DUBURI_CONFIG`).
* `duburi-v45.js` — Shared UI, navigation, water/motion engine, header account sync, and `window.DuburiCore` helpers (all 15 pages).
* `duburi-commerce.js` — Access/unread state, checkout/payment helpers, structured `tuition_request` chat cards, notification bell popover, and contact guest chat (all 15 pages).
* `duburi-tutors.js` — View-only Personal Tutors directory (zero Telegram/messaging CTAs), oceanic Islamic attire SVG avatars (male thobe/kufi, female hijab/niqab), Monthly Tuition Program cards with preview video player (YouTube + `<video>`) and Enroll-to-Admin-Message-Box flow, short preview modal, and `?tutor=<slug>` 2-tab full public profile view (`tutors.html`).
* `duburi-courses.js` — Courses catalog, clickable assigned-tutor profile links, enrollment modal, course detail, and homepage featured courses (`courses.html`, `course.html`, `index.html`).
* `duburi-writings.js` — Writings data store, series search/follow, feed, reader, and homepage featured writings (`writings.html`, `writing.html`, `index.html`, `account.html`, `admin.html`).
* `duburi-books.js` — Books D1/R2 data layer, 3D book shelf, and homepage featured books (`library.html`, `book.html`, `index.html`, `admin.html`).
* `duburi-reader.js` — Fullscreen 3D page-flip book reader, dynamic chapter pagination, PaperSound, and lazy inline audio player (`book.html`, `library.html`, `index.html`).
* `duburi-account.js` — Unified auth portal, member dashboard, always-visible Student **Live Tuition** tab (`/api/student/tuition`, `/api/student/tuition/request`, `/api/student/tuition/:id/cancel`), Personal Tutor Workspace Quick-Update Box (`/api/tutor/me`, `/api/tutor/quick-update` syncing Zoom link & class notice to active students), standalone Messages app, and standalone Notifications page (`account.html`, `messages.html`, `notifications.html`).
* `duburi-admin.js` — All Admin Studio logic (writings, users/roles/password reset, books manager, courses & payments — loaded ONLY on `admin.html`).
* `duburi-quiz.js` — Interactive article quiz & admin quiz builder (lazy-loaded dynamically on demand).

## Modular Backend Architecture (`src/`, `v131`)

### Core Router & Shared Libraries
* `src/index.js` — Clean Cloudflare Worker router entry point (`/api/health`, `/books/:slug` rewrite, `BLOCKED_STATIC_PATHS`, CORS preflight, all domain API routes, and `env.ASSETS` fallback).
* `src/lib/schema.js` — D1 `ensureSchema(db)` gated behind `site_settings.schema_version = 'v131'`, defining tables including `tutors` (with `gender`, `is_dummy`), `tuition_programs`, `tuition_subscriptions`, and `courses.assigned_tutor_ids_json`, plus default role/book/course/dummy-tutor/tuition seeders and product-code backfill.
* `src/lib/helpers.js` — Shared CORS/JSON/error responses, cookie/session/RBAC auth (`resolveActor`, `requirePermission`, `isAdminRequest`), text/slug/hex utilities, D1 setting helpers, and R2 active-key diff-delete cleanup (`collectAllActiveD1MediaKeys()` including `tuition_programs.preview_video_url`).

### Domain Route Modules (`src/routes/`)
* `src/routes/auth.js` — `/api/auth/login`, `/api/auth/session`, `/api/admin/users/:id/password`, `/api/roles*`, `/api/users/:email/role`.
* `src/routes/writings.js` — `/api/writings*`, `/api/writings/:id/react`, `/api/series/following`, `/api/series/follow`, `/api/categories`, `/api/quiz-submissions*`.
* `src/routes/comments.js` — `/api/comments`, `/api/comments/:id`.
* `src/routes/books.js` — `/api/books`, `/api/books/:slug` (chapters, manual pages, preview gating, R2 diff-delete).
* `src/routes/tutors.js` — Public & student/tutor endpoints: `GET /api/tutors`, `GET /api/tutors/:slug`, `GET /api/tuition-programs`, `GET /api/tuition-programs/:slug`, `GET /api/tutor/me`, `POST/PATCH/PUT /api/tutor/quick-update`, `GET /api/student/tuition` (active/expiring/expired lock enforcement + Zoom/notice gating), `POST /api/student/tuition/request` (enroll/renew/pay_early -> Admin Message Box), `POST /api/student/tuition/:id/cancel`.
* `src/routes/admin.js` — Admin mentorship & tuition endpoints: `GET/POST /api/admin/tutors`, `PUT/PATCH/DELETE /api/admin/tutors/:id`, `POST /api/admin/tutors/toggle-role`, `GET/POST /api/admin/tuition-programs`, `PUT/PATCH/DELETE /api/admin/tuition-programs/:id`, `POST /api/admin/courses/:id/assign-tutors`, `GET /api/admin/tuition-subscriptions`, `POST /api/admin/tuition-subscriptions/:id/approve`, `POST /api/admin/tuition-subscriptions/:id/cancel`.
* `src/routes/courses.js` — `/api/courses*` (with `assigned_tutor_ids`), `/api/catalog/premium`, `/api/settings/home-featured-courses`, `/api/stats`.
* `src/routes/messages.js` — `/api/messages*` (threads, guest/member messaging, payment submission/approve/decline), `/api/settings/payment`, `/api/my-access`, `/api/unread-summary`, `/api/notifications*`.
* `src/routes/media.js` — `/media/*`, `/api/media/upload` (including preview video uploads to R2), `/api/media/delete`, `/api/media/cleanup`, `/api/media/:key`, `/api/audio`, `/api/audio/*` (unified HTTP Range/HEAD streaming).
* `src/routes/ai.js` — `/api/ai/tts` (Workers AI + R2 cache), `/api/ai/excerpt`.

## Export & Delta Zip Protocol

Follow this protocol on every update:

1. **Modular Placement & Zero Bloat:** Put page-specific CSS/JS only in their dedicated split files (`assets/css/duburi-*.css`, `assets/js/duburi-*.js`)—never append page-specific rules to `duburi-v45.css` or `duburi-v45.js`. Put backend endpoints only in `src/routes/*.js` with shared helpers in `src/lib/helpers.js` (and D1 schema changes in `src/lib/schema.js`). Always delete replaced or dead code so files stay slim.
2. **Cache-Busting & Asset Protection:** Bump `?v=` across every affected `.html` file, keep `CODING-RULES.md` in sync, and leave all 11 `/assets/img/` files untouched unless explicitly asked.
3. **Python Execution + Delta Zips Only:** Apply all edits directly to the full unpacked project directory in Python, run syntax, ES `import`, D1 `.bind()`, and link checks, and output only a short summary of changed files plus a downloadable `duburi-delta-v[N].zip` containing only the modified/new files (including every `.html` file whose `?v=` changed)—never print long code blocks in chat. When a full backup is requested, export the complete project as `duburi-full-v[N].zip` (excluding `node_modules` and `.wrangler`).
