# Duburi Coding & Deployment Rules

Always read and follow these rules before modifying any file in the Duburi codebase:

1. **Replace, Never Append:** Modify or replace existing CSS/JS rules in place—never append duplicate override blocks at the bottom of files.
2. **Zero Manual SQL & No Legacy Services:** Never create `.sql` files or reference Supabase. Gate any D1 schema change behind `site_settings.schema_version` inside `ensureSchema(db)` in `src/lib/schema.js`.
3. **Media Always Uses R2 (`/media/*`):** Never store Base64 `data:image` or audio strings in D1 on live domains, and always wire image/audio fields into R2 diff-delete on update/delete and `collectAllActiveD1MediaKeys()`.
4. **Keep Bundles Lightweight & Page-Scoped:** Do not load heavy page-specific scripts on unrelated pages, defer non-critical fetches until a tab/modal opens, and avoid `transition: all` or nested `backdrop-filter` layers inside scrolling grids.
5. **Clean GitHub ZIP:** Always exclude `node_modules` and `.wrangler`, bump the `?v=` asset cache-buster across all HTML files, and verify balanced delimiters and D1 `.bind()` counts before packaging.

## Modular Frontend Architecture (`v127`)

### Stylesheets (`assets/css/`)
* `duburi-v45.css` — Global variables, typography, header/nav, mobile drawer, notification bell, footer, buttons, forms, and shared utilities (all 14 HTML pages).
* `duburi-home.css` — Homepage hero, sanctuary arch, ecosystem tabs, featured section shell, and FAQ (`index.html`).
* `duburi-courses.css` — Courses hero, catalog cards, flagship curriculum, and course detail views (`courses.html`, `course.html`, `index.html`).
* `duburi-videos.css` — Duburi Studio glossy glassmorphic video player, auto-scrolling slider, category pills, video grid, role-controlled comments, and homepage featured videos (`studio.html`, `index.html`).
* `duburi-writings.css` — Writings hero, series filter/search/follow, quick composer, writing cards, reader, quiz, and comments (`writings.html`, `writing.html`, `index.html`).
* `duburi-books.css` — 3D book shelf, fullscreen interactive 3D book reader, and morphing inline audio player (`library.html`, `book.html`, `index.html`).
* `duburi-account.css` — Auth portal, shared dashboard workbench, member dashboard, standalone Messages app, and Notifications page (`account.html`, `messages.html`, `notifications.html`, `admin.html`).
* `duburi-admin.css` — Admin-only panels: user cards, roles/badges, categories, quiz builder, rich editor, and book-admin editor (`admin.html`).

### Scripts (`assets/js/` — always load `duburi-config.js` → `duburi-v45.js` first)
* `duburi-config.js` — Runtime site config (`window.DUBURI_CONFIG`).
* `duburi-v45.js` — Shared UI, navigation, water/motion engine, header account sync, and `window.DuburiCore` helpers (all 14 pages).
* `duburi-commerce.js` — Access/unread state, checkout/payment helpers, notification bell popover, and contact guest chat (all 14 pages).
* `duburi-tuition.js` — Monthly tuition schedule/price helpers, minimal Muslim man/woman SVG icons, Tutor profile & teaching dashboard, and Admin tuition student/months manager (`courses.html`, `course.html`, `account.html`, `admin.html`).
* `duburi-courses.js` — Courses & Monthly Tuition tabbed catalog with `See More` pagination, course/tuition detail pages with month picker & tutors section, and homepage featured courses (`courses.html`, `course.html`, `index.html`).
* `duburi-videos.js` — Duburi Studio custom glossy HTML5 `<video>` & YouTube player, auto-scrolling slider, category filter, role-controlled comments, homepage featured videos, and Admin/Moderator video manager (`studio.html`, `index.html`, `admin.html`).
* `duburi-auth.js` — Unified auth, RBAC roles, users, badges, content access control, and comments engine (`writings.html`, `writing.html`, `index.html`, `account.html`, `admin.html`).
* `duburi-writings.js` — Writings core data store, categories, quiz submissions, bookmarks, reactions, shared card/toolbar helpers, and homepage featured writings (`writings.html`, `writing.html`, `index.html`, `account.html`, `admin.html`).
* `duburi-writings-ui.js` — Writings feed page, series search/follow, quick composer, and single-article reader with TOC & bookmarks (`writings.html`, `writing.html`).
* `duburi-books.js` — Books D1/R2 data layer, 3D book shelf, and homepage featured books (`library.html`, `book.html`, `index.html`, `admin.html`).
* `duburi-reader-audio.js` — 3D book reader fullscreen overlay helpers, 0 KB Web Audio `PaperSound` synthesizer, chapter flow parser, and lazy inline chapter audio player (loaded directly on `book.html`; lazy-loaded on demand on `library.html` & `index.html`).
* `duburi-reader.js` — Fullscreen 3D page-flip book reader, dynamic chapter pagination, persistent page deck, and gesture turn controller (loaded directly on `book.html`; lazy-loaded on demand on `library.html` & `index.html`).
* `duburi-account.js` — Unified auth portal, member dashboard, standalone Messages app, and standalone Notifications page (`account.html`, `messages.html`, `notifications.html`).
* `duburi-admin.js` — Admin Studio core (writings, users/roles/password reset, badges, comments, quiz — loaded ONLY on `admin.html`).
* `duburi-admin-books.js` — Admin Studio Books Manager (loaded ONLY on `admin.html`).
* `duburi-admin-courses.js` — Admin Studio Courses, Tuition & Payments manager (loaded ONLY on `admin.html`).
* `duburi-quiz.js` — Interactive article quiz & admin quiz builder (lazy-loaded dynamically on demand).
## Modular Backend Architecture (`src/`)

### Core Router & Shared Libraries
* `src/index.js` — Clean Cloudflare Worker router entry point (`/api/health`, `/books/:slug` rewrite, `BLOCKED_STATIC_PATHS`, CORS preflight, and `env.ASSETS` fallback).
* `src/lib/schema.js` — D1 `ensureSchema(db)` gated behind `site_settings.schema_version`, default role/book/course seeders, and product-code backfill.
* `src/lib/helpers.js` — Shared CORS/JSON/error responses, cookie/session/RBAC auth (`resolveActor`, `requirePermission`, `isAdminRequest`), text/slug/hex utilities, D1 setting helpers, and R2 active-key diff-delete cleanup helpers.

### Domain Route Modules (`src/routes/`)
* `src/routes/auth.js` — `/api/auth/login`, `/api/auth/session`, `/api/admin/users/:id/password`, `/api/roles*`, `/api/users/:email/role`.
* `src/routes/writings.js` — `/api/writings*`, `/api/writings/:id/react`, `/api/series/following`, `/api/series/follow`, `/api/categories`, `/api/quiz-submissions*`.
* `src/routes/comments.js` — `/api/comments`, `/api/comments/:id`.
* `src/routes/books.js` — `/api/books`, `/api/books/:slug` (chapters, manual pages, preview gating, R2 diff-delete).
* `src/routes/courses.js` — `/api/courses*` (one-time courses & monthly tuition), `/api/catalog/premium`, `/api/settings/home-featured-courses`, `/api/stats`.
* `src/routes/videos.js` — `/api/videos*`, `/api/videos/:slug/view`, `/api/videos/:id/comments`, `/api/video-comments/:id*`, `/api/video-categories`, `/api/settings/home-featured-videos`.
* `src/routes/tuition.js` — `/api/tutors`, `/api/tutor/profile`, `/api/tutor/assigned`, `/api/admin/tuition-access*`, plus shared multi-month stacking (`grantOrExtendTuitionAccess`) and 3-day expiry warning (`checkAndNotifyExpiringTuition`) helpers.
* `src/routes/messages.js` — `/api/messages*` (threads, guest/member messaging, payment submission/approve/decline), `/api/settings/payment`, `/api/my-access`, `/api/unread-summary`, `/api/notifications*`.
* `src/routes/push.js` — Native Web Push (RFC 8291 `aes128gcm` + RFC 8292 VAPID ES256) with auto-generated D1 VAPID keys, `/api/push/public-key`, `/api/push/subscribe`, `/api/push/unsubscribe`, `/api/push/test`, and `dispatchWebPush` (paired with root `sw.js` and `manifest.webmanifest`).
* `src/routes/media.js` — `/media/*`, `/api/media/upload`, `/api/media/delete`, `/api/media/cleanup`, `/api/media/:key`, `/api/audio`, `/api/audio/*` (unified HTTP Range/HEAD streaming).
* `src/routes/ai.js` — `/api/ai/tts` (Workers AI + R2 cache), `/api/ai/excerpt`.
## Export & Delta Zip Protocol

Follow this protocol on every update:

1. **Modular Placement & Zero Bloat:** Put page-specific CSS/JS only in their dedicated split files (`assets/css/duburi-*.css`, `assets/js/duburi-*.js`)—never append page-specific rules to `duburi-v45.css` or `duburi-v45.js`. Put backend endpoints only in `src/routes/*.js` with shared helpers in `src/lib/helpers.js` (and D1 schema changes in `src/lib/schema.js`). Always delete replaced or dead code so files stay slim.
2. **Cache-Busting & Asset Protection:** Bump `?v=` across every affected `.html` file, keep `CODING-RULES.md` in sync, and leave all 11 `/assets/img/` files untouched unless explicitly asked.
3. **Python Execution + Delta Zips Only:** Apply all edits directly to the full unpacked project directory in Python, run syntax, ES `import`, D1 `.bind()`, and link checks, and output only a short summary of changed files plus a downloadable `duburi-delta-v[N].zip` containing only the modified/new files (including every `.html` file whose `?v=` changed)—never print long code blocks in chat. When a full backup is requested, export the complete project as `duburi-full-v[N].zip` (excluding `node_modules` and `.wrangler`).
