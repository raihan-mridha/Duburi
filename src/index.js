/**
 * Duburi (duburi.org) — Cloudflare Worker Backend
 * Connects:
 *   - env.MEDIA_BUCKET (Cloudflare R2)  -> AVIF/WebP image & article audio storage + streaming
 *   - env.DB           (Cloudflare D1)  -> Writings (Bilingual EN/বাংলা + Series), Reactions & Comments
 *   - env.AI           (Workers AI)     -> Article Text-to-Speech (TTS) & editorial helpers
 *   - env.ASSETS       (Static Assets)  -> Serves index.html, admin.html, writing.html, writings.html, etc.
 */

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB max per media file

const ALLOWED_IMAGE_TYPES = {
  'image/avif': 'avif',
  'image/webp': 'webp',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg'
};

const MAX_AUDIO_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB for podcast audio episodes

const ALLOWED_AUDIO_TYPES = {
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/webm': 'webm',
  'audio/flac': 'flac'
};

const AUDIO_EXT_TO_MIME = {
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
  webm: 'audio/webm',
  flac: 'audio/flac'
};

const MEDIA_EXT_TO_MIME = Object.assign(
  {
    avif: 'image/avif',
    webp: 'image/webp',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg'
  },
  AUDIO_EXT_TO_MIME
);

function inferMediaContentType(key, metaContentType) {
  const m = String(metaContentType || '').split(';')[0].trim().toLowerCase();
  if (m && m !== 'application/octet-stream') {
    return m === 'audio/mp3' ? 'audio/mpeg' : m;
  }
  const extMatch = String(key || '').toLowerCase().match(/\.([a-z0-9]+)$/);
  const ext = extMatch ? extMatch[1] : '';
  return MEDIA_EXT_TO_MIME[ext] || 'application/octet-stream';
}

const BLOCKED_STATIC_PATHS = [
  '/src/',
  '/.git/',
  '/.git',
  '/.github/',
  '/.wrangler/',
  '/.wrangler',
  '/.assetsignore',
  '/.gitignore',
  '/.dev.vars',
  '/wrangler.jsonc',
  '/wrangler.toml',
  '/readme-deploy.txt',
  '/supabase-setup.sql',
  '/d1-books-schema.sql'
];

let schemaInitialized = false;

/* ==========================================================================
   RESPONSE & AUTH HELPERS
   ========================================================================== */
const DEFAULT_ROLE_DEFINITIONS = [
  { slug: 'admin',     name: 'Admin',            can_write: 1, can_publish_books: 1, can_upload_media: 1, can_manage_comments: 1, can_manage_users: 1, can_access_dashboard: 1, is_system: 1 },
  { slug: 'writer',    name: 'Writer',           can_write: 1, can_publish_books: 1, can_upload_media: 1, can_manage_comments: 0, can_manage_users: 0, can_access_dashboard: 1, is_system: 1 },
  { slug: 'author',    name: 'Author',           can_write: 1, can_publish_books: 1, can_upload_media: 1, can_manage_comments: 0, can_manage_users: 0, can_access_dashboard: 1, is_system: 0 },
  { slug: 'moderator', name: 'Moderator',        can_write: 0, can_publish_books: 0, can_upload_media: 1, can_manage_comments: 1, can_manage_users: 0, can_access_dashboard: 1, is_system: 1 },
  { slug: 'student',   name: 'Student',          can_write: 0, can_publish_books: 0, can_upload_media: 1, can_manage_comments: 0, can_manage_users: 0, can_access_dashboard: 1, is_system: 0 },
  { slug: 'user',      name: 'Member / Student', can_write: 0, can_publish_books: 0, can_upload_media: 1, can_manage_comments: 0, can_manage_users: 0, can_access_dashboard: 1, is_system: 1 }
];

function corsHeaders(request) {
  const origin = request ? (request.headers.get('Origin') || '') : '';
  const headers = {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Token, X-Duburi-Session, X-Duburi-User-Email, X-Duburi-User-Role',
    'Vary': 'Origin'
  };
  if (origin) {
    headers['Access-Control-Allow-Credentials'] = 'true';
  }
  return headers;
}

function jsonResponse(data, status = 200, request = null, extraHeaders = {}) {
  const headers = Object.assign(
    { 'Content-Type': 'application/json; charset=utf-8' },
    request ? corsHeaders(request) : {},
    extraHeaders
  );
  return new Response(JSON.stringify(data), { status, headers });
}

function errorResponse(message, status = 400, request = null) {
  return jsonResponse({ ok: false, error: message }, status, request);
}

function getAuthToken(request) {
  const auth = request.headers.get('Authorization') || '';
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  return (request.headers.get('X-Admin-Token') || '').trim();
}

function parseCookies(request) {
  const raw = request.headers.get('Cookie') || '';
  const out = {};
  raw.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx <= 0) return;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try { out[k] = decodeURIComponent(v); } catch (_) { out[k] = v; }
    }
  });
  return out;
}

function getSessionTokenFromRequest(request) {
  const headerTok = (request.headers.get('X-Duburi-Session') || '').trim();
  if (headerTok) return headerTok;
  const cookies = parseCookies(request);
  if (cookies.duburi_sid) return String(cookies.duburi_sid).trim();
  const bearer = getAuthToken(request);
  if (bearer && bearer.startsWith('dsess_')) return bearer;
  return '';
}

function hasValidExternalApiToken(request, env) {
  const expected = String(env.ADMIN_API_TOKEN || '').trim();
  if (!expected) return false;
  const provided = getAuthToken(request);
  return Boolean(provided && timingSafeEqual(provided, expected));
}

function normalizeRoleRow(row) {
  if (!row) return null;
  const canWrite = Boolean(row.can_write);
  const canBooks = Boolean(row.can_publish_books);
  const canDash = Boolean(row.can_access_dashboard);
  const canUsers = Boolean(row.can_manage_users);
  const canUpload = Boolean(row.can_upload_media) || canWrite || canBooks || canUsers;
  return {
    slug: String(row.slug || 'user').trim().toLowerCase(),
    name: String(row.name || row.slug || 'Member').trim(),
    can_write: canWrite,
    can_publish_books: canBooks,
    can_upload_media: canUpload,
    can_manage_comments: Boolean(row.can_manage_comments) || canUsers,
    can_manage_users: canUsers,
    can_access_dashboard: canDash || canWrite || canBooks || Boolean(row.can_manage_comments) || canUsers,
    is_system: Boolean(row.is_system)
  };
}

async function seedDefaultRolesIfEmpty(db) {
  if (!db) return;
  try {
    const now = new Date().toISOString();
    const stmts = DEFAULT_ROLE_DEFINITIONS.map((r) =>
      db.prepare(`
        INSERT OR IGNORE INTO roles (
          slug, name, can_write, can_publish_books, can_upload_media,
          can_manage_comments, can_manage_users, can_access_dashboard, is_system, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        r.slug, r.name, r.can_write, r.can_publish_books, r.can_upload_media,
        r.can_manage_comments, r.can_manage_users, r.can_access_dashboard, r.is_system, now
      )
    );
    await db.batch(stmts);
  } catch (_) {}
}

async function lookupRolePermissions(db, roleSlug) {
  const cleanSlug = String(roleSlug || 'user').trim().toLowerCase() || 'user';
  if (db) {
    try {
      await ensureSchema(db);
      const row = await db.prepare('SELECT * FROM roles WHERE slug = ? LIMIT 1').bind(cleanSlug).first();
      if (row) return normalizeRoleRow(row);
    } catch (_) {}
  }
  const def = DEFAULT_ROLE_DEFINITIONS.find((r) => r.slug === cleanSlug);
  if (def) return normalizeRoleRow(def);
  return normalizeRoleRow({
    slug: cleanSlug,
    name: cleanSlug,
    can_write: 0,
    can_publish_books: 0,
    can_upload_media: 1,
    can_manage_comments: 0,
    can_manage_users: 0,
    can_access_dashboard: 1,
    is_system: 0
  });
}

async function resolveActor(request, env) {
  // 1. Optional external API fallback token (never blocks logged-in website users)
  if (hasValidExternalApiToken(request, env)) {
    return {
      authenticated: true,
      source: 'api_token',
      user: { id: 'api-token', email: 'admin@duburi.org', name: 'Duburi Admin', role: 'admin' },
      permissions: normalizeRoleRow(DEFAULT_ROLE_DEFINITIONS[0])
    };
  }

  // 2. Active D1 Session (via HttpOnly cookie `duburi_sid` OR `X-Duburi-Session` header)
  const sessTok = getSessionTokenFromRequest(request);
  if (sessTok && env.DB) {
    try {
      await ensureSchema(env.DB);
      const sessRow = await env.DB.prepare('SELECT * FROM user_sessions WHERE token = ? LIMIT 1').bind(sessTok).first();
      if (sessRow && (!sessRow.expires_at || Date.now() <= Number(sessRow.expires_at))) {
        const userEmail = String(sessRow.email || '').trim().toLowerCase();
        const userRow = userEmail
          ? await env.DB.prepare('SELECT * FROM users WHERE email = ? LIMIT 1').bind(userEmail).first()
          : null;
        if (userRow && userRow.is_blocked) {
          return { authenticated: false, blocked: true, error: 'This account has been blocked.' };
        }
        const effectiveRole = (userRow && userRow.role_slug) ? userRow.role_slug : (sessRow.role_slug || 'user');
        const perms = await lookupRolePermissions(env.DB, effectiveRole);
        return {
          authenticated: true,
          source: 'session',
          user: {
            id: sessRow.user_id || (userRow ? userRow.id : ''),
            email: userEmail,
            name: (userRow && userRow.name) || sessRow.name || userEmail,
            role: perms.slug
          },
          permissions: perms
        };
      }
    } catch (_) {}
  }

  // 3. Seamless logged-in session header lookup (works immediately for already signed-in users!)
  const hdrEmail = String(request.headers.get('X-Duburi-User-Email') || '').trim().toLowerCase();
  const hdrRole = String(request.headers.get('X-Duburi-User-Role') || '').trim().toLowerCase();
  if (hdrEmail && hdrEmail.includes('@')) {
    let effectiveRole = hdrRole || 'user';
    let userName = hdrEmail.split('@')[0];
    if (env.DB) {
      try {
        await ensureSchema(env.DB);
        const userRow = await env.DB.prepare('SELECT * FROM users WHERE email = ? LIMIT 1').bind(hdrEmail).first();
        if (userRow) {
          if (userRow.is_blocked) {
            return { authenticated: false, blocked: true, error: 'This account has been blocked.' };
          }
          if (userRow.role_slug) effectiveRole = userRow.role_slug;
          if (userRow.name) userName = userRow.name;
        }
      } catch (_) {}
    }
    const perms = await lookupRolePermissions(env.DB, effectiveRole);
    return {
      authenticated: true,
      source: 'user_header',
      user: { id: 'hdr-' + hdrEmail, email: hdrEmail, name: userName, role: perms.slug },
      permissions: perms
    };
  }

  return { authenticated: false };
}

function actorHasPermission(actor, perm) {
  if (!actor || !actor.authenticated || !actor.permissions) return false;
  const p = actor.permissions;
  if (p.can_manage_users) return true;
  if (perm === 'upload') {
    return Boolean(p.can_upload_media || p.can_write || p.can_publish_books || p.can_access_dashboard);
  }
  if (perm === 'write') return Boolean(p.can_write || p.can_publish_books);
  if (perm === 'books') return Boolean(p.can_publish_books || p.can_write);
  if (perm === 'comments') return Boolean(p.can_manage_comments);
  if (perm === 'dashboard') return Boolean(p.can_access_dashboard || p.can_write || p.can_publish_books || p.can_manage_comments);
  if (perm === 'admin') return Boolean(p.can_manage_users);
  return Boolean(p.can_access_dashboard);
}

async function requirePermission(request, env, perm = 'upload') {
  const actor = await resolveActor(request, env);
  if (actor.blocked) {
    return { ok: false, status: 403, error: actor.error || 'Account is blocked.' };
  }
  if (!actor.authenticated) {
    return {
      ok: false,
      status: 401,
      error: 'Please sign in to your Duburi account to perform this action.'
    };
  }
  if (!actorHasPermission(actor, perm)) {
    return {
      ok: false,
      status: 403,
      error: 'Your role (' + (actor.permissions.name || actor.user.role) + ') does not have permission for this action.'
    };
  }
  return { ok: true, actor };
}

async function requireAdmin(request, env) {
  return await requirePermission(request, env, 'write');
}

async function isAdminRequest(request, env) {
  const actor = await resolveActor(request, env);
  return actorHasPermission(actor, 'dashboard');
}

function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function makeSlug(text, fallback = 'writing') {
  const base = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 64);
  if (base) return base;
  return fallback + '-' + Date.now().toString(36).slice(-5);
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function makeAutoExcerpt(bodyText) {
  const plain = String(bodyText || '')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/\[color:[^\]]+\]|\[\/color\]/g, '')
    .replace(/^#+\s*/gm, '')
    .replace(/^>\s*/gm, '')
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > 155 ? plain.slice(0, 152).trim() + '…' : plain;
}

function stripMarkdownForSpeech(text) {
  return String(text || '')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
    .replace(/\[color:[^\]]+\]|\[\/color\]/g, '')
    .replace(/^#+\s*/gm, '')
    .replace(/^>\s*/gm, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/\n{2,}/g, '. ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseJsonSafe(str, fallback) {
  if (str && typeof str === 'object') return str;
  try {
    return JSON.parse(str);
  } catch (_) {
    return fallback;
  }
}

/* ==========================================================================
   D1 DATABASE SCHEMA INITIALIZATION (Idempotent — Matches Duburi v45)
   ========================================================================== */
async function ensureSchema(db) {
  if (!db || schemaInitialized) return;

  const statements = [
    `CREATE TABLE IF NOT EXISTS writings (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      bn_subtitle TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Reflections',
      primary_lang TEXT NOT NULL DEFAULT 'en',
      alt_lang TEXT NOT NULL DEFAULT '',
      alt_title TEXT NOT NULL DEFAULT '',
      alt_excerpt TEXT NOT NULL DEFAULT '',
      alt_body TEXT NOT NULL DEFAULT '',
      series_name TEXT NOT NULL DEFAULT '',
      series_slug TEXT NOT NULL DEFAULT '',
      series_part INTEGER,
      series_total INTEGER,
      excerpt TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL,
      cover_image TEXT NOT NULL DEFAULT '',
      inline_images TEXT NOT NULL DEFAULT '{}',
      formatting TEXT NOT NULL DEFAULT '',
      quiz TEXT NOT NULL DEFAULT '[]',
      audio_url TEXT NOT NULL DEFAULT '',
      alt_audio_url TEXT NOT NULL DEFAULT '',
      featured INTEGER NOT NULL DEFAULT 0,
      access_level TEXT NOT NULL DEFAULT 'members',
      allowed_users TEXT NOT NULL DEFAULT '[]',
      author_id TEXT NOT NULL DEFAULT '',
      author_name TEXT NOT NULL DEFAULT 'Duburi',
      author_email TEXT NOT NULL DEFAULT 'admin@duburi.org',
      status TEXT NOT NULL DEFAULT 'published',
      likes INTEGER NOT NULL DEFAULT 0,
      dislikes INTEGER NOT NULL DEFAULT 0,
      published_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_writings_status_date ON writings(status, published_at DESC)`,
    `CREATE INDEX IF NOT EXISTS idx_writings_series ON writings(series_slug, series_part)`,
    `CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      writing_id TEXT NOT NULL,
      writing_slug TEXT NOT NULL,
      writing_title TEXT NOT NULL DEFAULT '',
      parent_id TEXT,
      root_id TEXT NOT NULL,
      user_id TEXT NOT NULL DEFAULT '',
      author_name TEXT NOT NULL,
      author_email TEXT NOT NULL DEFAULT '',
      author_role TEXT NOT NULL DEFAULT 'user',
      body TEXT NOT NULL,
      is_read_by_user INTEGER NOT NULL DEFAULT 1,
      is_read_by_admin INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_comments_writing ON comments(writing_id, created_at ASC)`,
    `CREATE INDEX IF NOT EXISTS idx_comments_root ON comments(root_id, created_at ASC)`,
    `CREATE TABLE IF NOT EXISTS books (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title_en TEXT NOT NULL,
      title_bn TEXT NOT NULL DEFAULT '',
      author_en TEXT NOT NULL DEFAULT 'Duburi',
      author_bn TEXT NOT NULL DEFAULT '',
      cover_url TEXT NOT NULL DEFAULT '',
      cover_title TEXT NOT NULL DEFAULT '',
      cover_subtitle TEXT NOT NULL DEFAULT '',
      cover_author TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Reflections',
      formatting TEXT NOT NULL DEFAULT '',
      chapters TEXT NOT NULL DEFAULT '[]',
      audio_chapters TEXT NOT NULL DEFAULT '[]',
      featured INTEGER NOT NULL DEFAULT 0,
      access_level TEXT NOT NULL DEFAULT 'members',
      allowed_users TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'published',
      created_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_books_status_created ON books(status, created_at DESC)`,
    `CREATE TABLE IF NOT EXISTS book_pages (
      id TEXT PRIMARY KEY,
      book_id TEXT NOT NULL,
      page_number INTEGER NOT NULL,
      page_type TEXT NOT NULL DEFAULT 'text',
      content_en TEXT NOT NULL DEFAULT '',
      content_bn TEXT NOT NULL DEFAULT '',
      full_image_url TEXT NOT NULL DEFAULT '',
      full_image_fit TEXT NOT NULL DEFAULT 'cover',
      full_image_scale INTEGER NOT NULL DEFAULT 100,
      chapter_id TEXT NOT NULL DEFAULT '',
      audio_url TEXT NOT NULL DEFAULT '',
      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
    )`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_book_pages_order ON book_pages(book_id, page_number)`,
    `CREATE TABLE IF NOT EXISTS quiz_submissions (
      id TEXT PRIMARY KEY,
      writing_id TEXT NOT NULL DEFAULT '',
      writing_slug TEXT NOT NULL DEFAULT '',
      writing_title TEXT NOT NULL DEFAULT '',
      question_id TEXT NOT NULL DEFAULT '',
      question_prompt TEXT NOT NULL,
      answer_text TEXT NOT NULL,
      user_name TEXT NOT NULL DEFAULT 'Guest Reader',
      user_email TEXT NOT NULL DEFAULT '',
      is_reviewed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_quiz_subs_created ON quiz_submissions(created_at DESC)`,
    `CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(kind, name)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_categories_kind ON categories(kind, created_at ASC)`,
    `CREATE TABLE IF NOT EXISTS roles (
      slug TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      can_write INTEGER NOT NULL DEFAULT 0,
      can_publish_books INTEGER NOT NULL DEFAULT 0,
      can_upload_media INTEGER NOT NULL DEFAULT 1,
      can_manage_comments INTEGER NOT NULL DEFAULT 0,
      can_manage_users INTEGER NOT NULL DEFAULT 0,
      can_access_dashboard INTEGER NOT NULL DEFAULT 1,
      is_system INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS users (
      email TEXT PRIMARY KEY,
      id TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT '',
      role_slug TEXT NOT NULL DEFAULT 'user',
      is_blocked INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS user_sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      email TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT '',
      role_slug TEXT NOT NULL DEFAULT 'user',
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_user_sessions_email ON user_sessions(email)`
  ];

  await db.batch(statements.map((sql) => db.prepare(sql)));
  const migrations = [
    `ALTER TABLE books ADD COLUMN cover_title TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN cover_subtitle TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN cover_author TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN category TEXT NOT NULL DEFAULT 'Reflections'`,
    `ALTER TABLE books ADD COLUMN formatting TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN chapters TEXT NOT NULL DEFAULT '[]'`,
    `ALTER TABLE books ADD COLUMN audio_chapters TEXT NOT NULL DEFAULT '[]'`,
    `ALTER TABLE book_pages ADD COLUMN chapter_id TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE book_pages ADD COLUMN audio_url TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN featured INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE books ADD COLUMN access_level TEXT NOT NULL DEFAULT 'members'`,
    `ALTER TABLE books ADD COLUMN allowed_users TEXT NOT NULL DEFAULT '[]'`,
    `ALTER TABLE writings ADD COLUMN formatting TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE writings ADD COLUMN quiz TEXT NOT NULL DEFAULT '[]'`,
    `ALTER TABLE writings ADD COLUMN audio_url TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE writings ADD COLUMN alt_audio_url TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE writings ADD COLUMN featured INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE writings ADD COLUMN access_level TEXT NOT NULL DEFAULT 'members'`,
    `ALTER TABLE writings ADD COLUMN allowed_users TEXT NOT NULL DEFAULT '[]'`,
    `ALTER TABLE writings ADD COLUMN author_id TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE writings ADD COLUMN author_name TEXT NOT NULL DEFAULT 'Duburi'`,
    `ALTER TABLE writings ADD COLUMN author_email TEXT NOT NULL DEFAULT 'admin@duburi.org'`,
    `ALTER TABLE book_pages ADD COLUMN page_type TEXT NOT NULL DEFAULT 'text'`,
    `ALTER TABLE book_pages ADD COLUMN full_image_url TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE book_pages ADD COLUMN full_image_fit TEXT NOT NULL DEFAULT 'cover'`,
    `ALTER TABLE book_pages ADD COLUMN full_image_scale INTEGER NOT NULL DEFAULT 100`
  ];
  for (const mSql of migrations) {
    try { await db.prepare(mSql).run(); } catch (_) {}
  }
  await seedDefaultRolesIfEmpty(db);
  await seedDummyBookIfEmpty(db);
  schemaInitialized = true;
}

const DUMMY_BOOK_SEED = {"id": "book-surface-to-depth", "slug": "from-the-surface-to-the-depth", "title_en": "From the Surface to the Depth", "title_bn": "অগভীরতা থেকে গভীরতায়", "author_en": "Duburi", "author_bn": "ডুবুরি এডিটোরিয়াল", "cover_url": "assets/img/illus-writing-cover.webp", "cover_title": "From the Surface to the Depth", "cover_subtitle": "অগভীরতা থেকে গভীরতায়", "cover_author": "Duburi", "category": "Reflections", "featured": true, "status": "published", "created_at": "2026-12-01T00:00:00.000Z", "pages": [{"page_number": 1, "content_en": "## Chapter I · The Noise of the Surface\n\nThere is a quiet exhaustion that does not come from heavy labor. It comes from spending entire weeks skimming across the surface of our own lives—checking, reacting, hurrying from one small urgency to the next while the heart never gets a single silent minute to settle.\n\nWe recite prayers at the speed of our notifications. We carry good intentions, yet leave them no stillness in which to take root.\n\n> The ocean is restless only where the wind meets its skin. Descend a few quiet fathoms, and the storm above loses its voice.\n\nThis short volume is an invitation to step beneath the hurry—one deliberate page, one honest pause, and one sincere breath at a time.", "content_bn": "## অধ্যায় ১ · উপরিভাগের কোলাহল\n\nএক ধরনের নীরব ক্লান্তি আছে, যা কেবল কায়িক পরিশ্রম থেকে আসে না। এটি আসে সপ্তাহের পর সপ্তাহ নিজের জীবনের উপরিভাগ ছুঁয়ে ভেসে থাকার কারণে—এক ব্যস্ততা থেকে আরেক ব্যস্ততায় ছুটতে ছুটতে হৃদয় কখনো এক মিনিট স্থির হয়ে বসার সুযোগ পায় না।\n\nআমরা নামাজ পড়ি নোটিফিকেশনের গতিতে। আমাদের ভেতর ভালো নিয়ত থাকে, কিন্তু সেগুলো শিকড় গাড়ার মতো নীরবতা পায় না।\n\n> সমুদ্র অশান্ত থাকে কেবল তার উপরিভাগেই, যেখানে বাতাস আছড়ে পড়ে। কয়েক হাত গভীরে নামলেই ওপরের ঝড় তার শব্দ হারিয়ে ফেলে।\n\nএই ছোট্ট বইটি সেই তাড়াহুড়োর নিচে নেমে আসার একটি শান্ত আহ্বান—একটি করে পৃষ্ঠা, একটি করে সৎ বিরতি, এবং একটি করে সচেতন নিঃশ্বাসের মাধ্যমে।"}, {"page_number": 2, "content_en": "## Chapter II · Learning to Pause Before Dawn\n\nBefore the street wakes and before the first screen lights up, there is a narrow window of mercy. In those quiet minutes around Fajr, the soul is still unguarded by pride or noise.\n\nYou do not need an elaborate schedule to begin. Start with **ten protected minutes** where your first spoken words belong solely to Allah.\n\nRead a single page of the Qur’an slowly enough to notice how your chest responds. Sit with one verse until it stops feeling like text on paper and begins to sound like guidance addressed directly to your heart.", "content_bn": "## অধ্যায় ২ · ফজরের আগে থেমে দাঁড়ানো\n\nরাস্তা জেগে ওঠার আগে এবং ফোনের পর্দা জ্বলে ওঠার আগে রহমতের এক সংক্ষিপ্ত জানালা খোলা থাকে। ফজরের সেই নীরব মুহূর্তগুলোতে অন্তর তখনো অহংকার বা কোলাহলের আবরণে ঢাকা পড়ে না।\n\nশুরু করার জন্য জটিল কোনো রুটিনের প্রয়োজন নেই। কেবল **দশটি সুরক্ষিত মিনিট** দিয়ে শুরু করুন, যেখানে আপনার দিনের প্রথম সচেতন শব্দগুলো কেবল আল্লাহর জন্যই থাকবে।\n\nকুরআনের একটি পৃষ্ঠা এতটা ধীরে পড়ুন যেন বুঝতে পারেন আপনার হৃদয় কীভাবে সাড়া দিচ্ছে। একটি আয়াতের সামনে থেমে থাকুন, যতক্ষণ না তা কেবল কাগজের লেখা না থেকে সরাসরি আপনার অন্তরের পথনির্দেশ হয়ে ওঠে।"}, {"page_number": 3, "content_en": "## Chapter III · The Hidden Stitching of Sincerity\n\nAn old bookbinder once pointed to the linen thread hidden deep inside a book’s spine. Once the cloth cover is pressed over it, no reader ever sees those stitches—yet if the craftsman grows careless with what is unseen, the entire volume falls apart the moment it is opened.\n\nSo it is with *ikhlas*—sincerity. Public moments may attract admiration, but it is the **unseen acts of devotion** that hold a believer’s life together when hardship arrives.\n\n> A lamp lit before dawn does not ask who noticed its glow. It burns steadily because its oil was poured for the One who never sleeps.", "content_bn": "## অধ্যায় ৩ · ইখলাসের অদৃশ্য সেলাই\n\nএক প্রবীণ বই বাঁধাইকার একবার একটি বইয়ের মেরুদণ্ডের ভেতর লুকানো সুতার সেলাই দেখিয়েছিলেন। ওপরে কাপড়ের মলাট বসে গেলে কোনো পাঠক আর সেই সেলাই দেখতে পায় না—অথচ কারিগর যদি সেই অদৃশ্য সেলাইয়ে অবহেলা করেন, তবে বইটি খুলতেই পুরোটা খুলে পড়ে যায়।\n\n*ইখলাস* বা আন্তরিকতাও ঠিক তেমনই। প্রকাশ্য কাজ হয়তো মানুষের প্রশংসা আনে, কিন্তু কঠিন সময়ে মুমিনের জীবনকে শক্তভাবে ধরে রাখে সেই **অদৃশ্য ইবাদতগুলোই**।\n\n> ভোরের আগে জ্বলা প্রদীপ কখনো জিজ্ঞেস করে না কে তার আলো দেখল। তা স্থিরভাবে জ্বলে ওঠে সেই মহান রবের জন্য, যিনি কখনো ঘুমান না।"}, {"page_number": 4, "content_en": "## Chapter IV · Gratitude Inside Ordinary Days\n\nWe often wait for dramatic relief before saying *Alhamdulillah* with our whole heart. Yet the Prophet ﷺ asked Allah for *qalban shaakirah*—a deeply grateful heart that sees mercy inside ordinary afternoons.\n\nNotice three quiet gifts today that never asked for applause: the steady rhythm of your breathing, the unseen harms turned away from your home, and the fact that your heart still longs to return to its Lord.\n\nGratitude does not deny sorrow; it simply refuses to let temporary heaviness erase the memory of a Lord who has carried you through every storm thus far.", "content_bn": "## অধ্যায় ৪ · সাধারণ দিনের মাঝে কৃতজ্ঞতা\n\nআমরা প্রায়ই পূর্ণ হৃদয়ে *আলহামদুলিল্লাহ* বলার জন্য বড় কোনো সুখবরের অপেক্ষা করি। অথচ নবী ﷺ আল্লাহর কাছে চেয়েছিলেন *ক্বলবান শাকেরা*—এমন এক কৃতজ্ঞ হৃদয়, যা সাধারণ বিকেলের ভেতরেও আল্লাহর মমতা দেখতে পায়।\n\nআজকের দিনের এমন তিনটি নীরব নেয়ামত খেয়াল করুন যা কখনো করতালি চায়নি: আপনার শ্বাস-প্রশ্বাসের শান্ত ছন্দ, আপনার ঘর থেকে অদৃশ্যভাবে সরে যাওয়া বহু বিপদ, আর রবের দিকে ফিরে যাওয়ার জন্য আপনার হৃদয়ের ভেতরের সেই নীরব ব্যাকুলতা।\n\nকৃতজ্ঞতা কখনো দুঃখকে অস্বীকার করে না; বরং সাময়িক ভার যেন আপনাকে সেই মহান রবকে ভুলিয়ে না দেয়, যিনি প্রতিটি ঝড়ের ভেতর দিয়ে আপনাকে এতদূর বয়ে এনেছেন।"}, {"page_number": 5, "content_en": "## Chapter V · Parenting the Nafs With Patience\n\nPerfectionism disguises itself as high ambition, yet it quietly destroys consistency. We promise ourselves sudden transformation overnight, burn out by Thursday, and conclude that we are incapable of change.\n\nProphetic wisdom teaches gradualism. A compassionate parent does not abandon a child the first time they stumble, nor demand a marathon on the first morning.\n\nChoose one **modest daily anchor** you can keep even on your hardest day—two unhurried rak’ahs, five minutes of evening *adhkar*, or one honest pause before reacting in anger. Guard that small rhythm until it becomes who you are.", "content_bn": "## অধ্যায় ৫ · ধৈর্যের সাথে নাফসের পরিচর্যা\n\nনিখুঁত হওয়ার মোহ অনেক সময় উচ্চাকাঙ্ক্ষার ছদ্মবেশে আসে, অথচ নীরবে তা আমাদের ধারাবাহিকতাকে ভেঙে দেয়। আমরা রাতারাতি পুরো জীবন বদলে ফেলার প্রতিজ্ঞা করি, দু-তিন দিনেই ক্লান্ত হয়ে পড়ি, আর তারপর ভেবে নিই—আমাদের দ্বারা বোধহয় আর বদলানো সম্ভব নয়।\n\nনববী প্রজ্ঞা আমাদের শেখায় ক্রমান্বয়ে এগিয়ে চলার শিল্প। একজন মমতাময় অভিভাবক সন্তান প্রথমবার হোঁচট খেলেই তাকে ছেড়ে দেন না, আবার প্রথম দিনেই তাকে দৌড় প্রতিযোগিতায় নামিয়ে দেন না।\n\nএমন একটি **ছোট্ট দৈনন্দিন আমল** বেছে নিন, যা আপনার সবচেয়ে ব্যস্ত ও কঠিন দিনেও ধরে রাখতে পারবেন—দুই রাকাত ধীরস্থির নামাজ, সন্ধ্যার পাঁচ মিনিটের আজকার, কিংবা রাগের মুহূর্তে নিজেকে সামলে নেওয়ার একটি সৎ বিরতি।"}, {"page_number": 6, "content_en": "## Chapter VI · Letting the Seed Settle\n\nA farmer does not dig up his field every afternoon to check whether the seed has turned into a tree. He softens the soil, waters it faithfully, shields it from harsh winds, and trusts the unseen work Allah performs beneath the earth.\n\nTreat your own heart with that same dignified patience. Whenever you slip, decline the invitation to despair. Make fresh wudu, whisper *Astaghfirullah* with genuine hope, and take the very next calm step forward.\n\n> You do not need to repair your entire life tonight. Only step one layer deeper than yesterday—from the surface, into the depth.", "content_bn": "## অধ্যায় ৬ · বীজটিকে শিকড় গাড়তে দিন\n\nএকজন কৃষক প্রতিদিন বিকেলে মাটি খুঁড়ে দেখেন না তাঁর রোপণ করা বীজটি গাছ হলো কি না। তিনি যত্ন করে মাটি নরম করেন, নিয়মিত পানি দেন, ঝোড়ো বাতাস থেকে আগলে রাখেন এবং মাটির নিচে আল্লাহর অদৃশ্য কাজের ওপর ভরসা রাখেন।\n\nনিজের হৃদয়ের সঙ্গেও সেই মর্যাদাপূর্ণ ধৈর্য রাখুন। যখনই পা পিছলে যাবে, হতাশার আমন্ত্রণ ফিরিয়ে দিন। নতুন করে ওযু করুন, আশাবাদী হৃদয়ে *আস্তাগফিরুল্লাহ* বলুন এবং শান্তভাবে পরবর্তী ছোট্ট পদক্ষেপটি নিন।\n\n> আজ রাতেই পুরো জীবন বদলে ফেলতে হবে না। গতকালের চেয়ে কেবল এক স্তর গভীরে নামুন—অগভীরতা ছেড়ে গভীরতার প্রশান্ত আলোয়।"}]};

async function seedDummyBookIfEmpty(db) {
  try {
    const cntRow = await db.prepare('SELECT COUNT(*) AS cnt FROM books').first();
    if (cntRow && Number(cntRow.cnt) > 0) return;
    const b = DUMMY_BOOK_SEED;
    const stmts = [
      db.prepare(
        'INSERT OR IGNORE INTO books (id, slug, title_en, title_bn, author_en, author_bn, cover_url, cover_title, cover_subtitle, cover_author, featured, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).bind(b.id, b.slug, b.title_en, b.title_bn, b.author_en, b.author_bn, b.cover_url, b.cover_title || '', b.cover_subtitle || '', b.cover_author || '', b.featured ? 1 : 0, b.status, b.created_at)
    ];
    for (const p of b.pages) {
      stmts.push(
        db.prepare(
          'INSERT OR IGNORE INTO book_pages (id, book_id, page_number, content_en, content_bn) VALUES (?, ?, ?, ?, ?)'
        ).bind('bp-surface-' + p.page_number, b.id, p.page_number, p.content_en, p.content_bn)
      );
    }
    await db.batch(stmts);
  } catch (_) {}
}

function hydrateWritingRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    bn_subtitle: row.bn_subtitle || '',
    category: row.category || 'Reflections',
    primary_lang: row.primary_lang === 'bn' ? 'bn' : 'en',
    alt_lang: row.alt_lang || '',
    alt_title: row.alt_title || '',
    alt_excerpt: row.alt_excerpt || '',
    alt_body: row.alt_body || '',
    series_name: row.series_name || '',
    series_slug: row.series_slug || '',
    series_part: row.series_part != null ? Number(row.series_part) : null,
    series_total: row.series_total != null ? Number(row.series_total) : null,
    excerpt: row.excerpt || '',
    body: row.body || '',
    cover_image: row.cover_image || '',
    inline_images: parseJsonSafe(row.inline_images, {}),
    formatting: parseJsonSafe(row.formatting, null),
    quiz: parseJsonSafe(row.quiz, []),
    audio_url: row.audio_url || '',
    alt_audio_url: row.alt_audio_url || '',
    featured: Boolean(row.featured),
    access_level: row.access_level === 'private' ? 'private' : 'members',
    allowed_users: parseJsonSafe(row.allowed_users, []),
    author_id: row.author_id || 'u-admin-primary',
    author_name: row.author_name || 'Duburi',
    author_email: row.author_email || 'admin@duburi.org',
    status: row.status === 'draft' ? 'draft' : 'published',
    likes: Number(row.likes) || 0,
    dislikes: Number(row.dislikes) || 0,
    published_at: row.published_at || todayIso(),
    created_at: row.created_at || '',
    updated_at: row.updated_at || ''
  };
}

function hydrateCommentRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    writing_id: row.writing_id,
    writing_slug: row.writing_slug,
    writing_title: row.writing_title || '',
    parent_id: row.parent_id || null,
    root_id: row.root_id,
    user_id: row.user_id || '',
    author_name: row.author_name,
    author_email: row.author_email || '',
    author_role: row.author_role || 'user',
    body: row.body,
    is_read_by_user: Boolean(row.is_read_by_user),
    is_read_by_admin: Boolean(row.is_read_by_admin),
    created_at: row.created_at
  };
}

/* ==========================================================================
   D1 WRITINGS HANDLERS (Admin Panel + Article Page)
   ========================================================================== */
async function handleListWritings(request, env, url) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const includeDrafts = url.searchParams.get('includeDrafts') === '1' && (await isAdminRequest(request, env));
  const category = (url.searchParams.get('category') || '').trim();
  const series = (url.searchParams.get('series') || '').trim();
  const slug = (url.searchParams.get('slug') || '').trim();

  const clauses = [];
  const binds = [];

  if (!includeDrafts) {
    clauses.push('status = ?');
    binds.push('published');
  }
  if (category) {
    clauses.push('category = ?');
    binds.push(category);
  }
  if (series) {
    clauses.push('series_slug = ?');
    binds.push(series);
  }
  if (slug) {
    clauses.push('slug = ?');
    binds.push(slug);
  }

  const whereSql = clauses.length ? ' WHERE ' + clauses.join(' AND ') : '';
  const orderSql = series
    ? ' ORDER BY COALESCE(series_part, 9999) ASC, published_at ASC'
    : ' ORDER BY published_at DESC, created_at DESC';

  const result = await env.DB.prepare('SELECT * FROM writings' + whereSql + orderSql)
    .bind(...binds)
    .all();

  const items = (result.results || []).map(hydrateWritingRow);
  return jsonResponse({ ok: true, writings: items }, 200, request);
}

async function handleGetWriting(request, env, slugOrId) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const allowDraft = (await isAdminRequest(request, env));
  const row = await env.DB.prepare(
    'SELECT * FROM writings WHERE (slug = ? OR id = ?)' + (allowDraft ? '' : " AND status = 'published'") + ' LIMIT 1'
  )
    .bind(slugOrId, slugOrId)
    .first();

  if (!row) return errorResponse('Writing not found.', 404, request);
  const writing = hydrateWritingRow(row);

  let seriesParts = [];
  if (writing.series_slug) {
    const sRes = await env.DB.prepare(
      'SELECT id, slug, title, alt_title, primary_lang, alt_lang, series_name, series_slug, series_part, series_total, published_at FROM writings WHERE series_slug = ?' +
        (allowDraft ? '' : " AND status = 'published'") +
        ' ORDER BY COALESCE(series_part, 9999) ASC, published_at ASC'
    )
      .bind(writing.series_slug)
      .all();
    seriesParts = sRes.results || [];
  }

  return jsonResponse({ ok: true, writing, series_parts: seriesParts }, 200, request);
}

async function handleUpsertWriting(request, env, existingId = null) {
  const auth = await requirePermission(request, env, 'write');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const payload = await request.json().catch(() => null);
  if (!payload || typeof payload !== 'object') {
    return errorResponse('Invalid JSON payload.', 400, request);
  }

  const now = new Date().toISOString();
  const id = existingId || String(payload.id || '').trim() || ('w-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6));
  const existing = await env.DB.prepare('SELECT * FROM writings WHERE id = ?').bind(id).first();

  const title = String(payload.title != null ? payload.title : (existing?.title || '')).trim();
  const body = String(payload.body != null ? payload.body : (existing?.body || '')).trim();
  if (!title || !body) {
    return errorResponse('Title and writing body are required.', 400, request);
  }

  const primaryLang = (payload.primary_lang || existing?.primary_lang) === 'bn' ? 'bn' : 'en';
  const altBody = String(payload.alt_body != null ? payload.alt_body : (existing?.alt_body || '')).trim();
  const hasAlt = altBody.length > 0;
  const altLang = hasAlt ? (primaryLang === 'bn' ? 'en' : 'bn') : '';
  const altTitle = hasAlt ? String(payload.alt_title != null ? payload.alt_title : (existing?.alt_title || '')).trim() : '';
  let altExcerpt = hasAlt ? String(payload.alt_excerpt != null ? payload.alt_excerpt : (existing?.alt_excerpt || '')).trim() : '';
  if (hasAlt && !altExcerpt) altExcerpt = makeAutoExcerpt(altBody);

  const seriesName = String(payload.series_name != null ? payload.series_name : (existing?.series_name || '')).trim();
  const seriesSlug = seriesName ? String(payload.series_slug || makeSlug(seriesName, 'series')).trim() : '';
  const rawPart = payload.series_part !== undefined ? parseInt(payload.series_part, 10) : existing?.series_part;
  const rawTotal = payload.series_total !== undefined ? parseInt(payload.series_total, 10) : existing?.series_total;
  const seriesPart = (seriesName && Number.isFinite(rawPart) && rawPart > 0) ? rawPart : null;
  const seriesTotal = (seriesName && Number.isFinite(rawTotal) && rawTotal > 0) ? rawTotal : null;

  const excerptRaw = String(payload.excerpt != null ? payload.excerpt : (existing?.excerpt || '')).trim();
  const excerpt = excerptRaw || makeAutoExcerpt(body);
  const baseSlug = String(payload.slug || existing?.slug || makeSlug(title, 'writing')).trim();
  let slug = baseSlug;
  const slugConflict = await env.DB.prepare('SELECT id FROM writings WHERE slug = ? AND id != ? LIMIT 1')
    .bind(slug, id)
    .first();
  if (slugConflict) {
    slug = baseSlug + '-' + Date.now().toString(36).slice(-4);
  }

  const bnSubtitle = String(payload.bn_subtitle != null ? payload.bn_subtitle : (existing?.bn_subtitle || '')).trim();
  const category = String(payload.category || existing?.category || 'Reflections').trim();
  const coverImage = String(payload.cover_image != null ? payload.cover_image : (existing?.cover_image || '')).trim();
  const inlineImagesObj = payload.inline_images !== undefined
    ? (typeof payload.inline_images === 'object' && payload.inline_images !== null ? payload.inline_images : {})
    : parseJsonSafe(existing?.inline_images, {});
  const formattingStr = payload.formatting !== undefined
    ? (payload.formatting && typeof payload.formatting === 'object' ? JSON.stringify(payload.formatting) : '')
    : (existing?.formatting || '');
  const quizStr = payload.quiz !== undefined
    ? JSON.stringify(Array.isArray(payload.quiz) ? payload.quiz : [])
    : (existing?.quiz || '[]');
  const audioUrl = String(payload.audio_url != null ? payload.audio_url : (existing?.audio_url || '')).trim();
  const altAudioUrl = String(payload.alt_audio_url != null ? payload.alt_audio_url : (existing?.alt_audio_url || '')).trim();
  const featuredFlag = payload.featured !== undefined ? (payload.featured ? 1 : 0) : (existing?.featured ? 1 : 0);
  const status = (payload.status || existing?.status) === 'draft' ? 'draft' : 'published';
  const publishedAt = String(payload.published_at || existing?.published_at || todayIso()).trim();
  const accessLevel = (payload.access_level || existing?.access_level) === 'private' ? 'private' : 'members';
  const allowedUsersList = Array.isArray(payload.allowed_users)
    ? Array.from(new Set(payload.allowed_users.map(e => String(e || '').trim().toLowerCase()).filter(Boolean)))
    : parseJsonSafe(existing?.allowed_users, []);
  const allowedUsersStr = JSON.stringify(allowedUsersList);
  const actorUser = (auth && auth.actor && auth.actor.user) ? auth.actor.user : {};
  const authorId = String(payload.author_id || existing?.author_id || actorUser.id || 'u-admin-primary').trim();
  const authorName = String(payload.author_name || existing?.author_name || actorUser.name || 'Duburi').trim();
  const authorEmail = String(payload.author_email || existing?.author_email || actorUser.email || 'admin@duburi.org').trim().toLowerCase();
  const createdAt = existing?.created_at || now;
  const likes = existing ? Number(existing.likes || 0) : (Number(payload.likes) || 0);
  const dislikes = existing ? Number(existing.dislikes || 0) : (Number(payload.dislikes) || 0);

  await env.DB.prepare(`
    INSERT INTO writings (
      id, slug, title, bn_subtitle, category,
      primary_lang, alt_lang, alt_title, alt_excerpt, alt_body,
      series_name, series_slug, series_part, series_total,
      excerpt, body, cover_image, inline_images, formatting, quiz,
      audio_url, alt_audio_url, featured, access_level, allowed_users,
      author_id, author_name, author_email,
      status, likes, dislikes, published_at, created_at, updated_at
    ) VALUES (
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?,
      ?, ?, ?, ?, ?, ?
    )
    ON CONFLICT(id) DO UPDATE SET
      slug = excluded.slug,
      title = excluded.title,
      bn_subtitle = excluded.bn_subtitle,
      category = excluded.category,
      primary_lang = excluded.primary_lang,
      alt_lang = excluded.alt_lang,
      alt_title = excluded.alt_title,
      alt_excerpt = excluded.alt_excerpt,
      alt_body = excluded.alt_body,
      series_name = excluded.series_name,
      series_slug = excluded.series_slug,
      series_part = excluded.series_part,
      series_total = excluded.series_total,
      excerpt = excluded.excerpt,
      body = excluded.body,
      cover_image = excluded.cover_image,
      inline_images = excluded.inline_images,
      formatting = excluded.formatting,
      quiz = excluded.quiz,
      audio_url = excluded.audio_url,
      alt_audio_url = excluded.alt_audio_url,
      featured = excluded.featured,
      access_level = excluded.access_level,
      allowed_users = excluded.allowed_users,
      author_id = excluded.author_id,
      author_name = excluded.author_name,
      author_email = excluded.author_email,
      status = excluded.status,
      published_at = excluded.published_at,
      updated_at = excluded.updated_at
  `)
    .bind(
      id, slug, title, bnSubtitle, category,
      primaryLang, altLang, altTitle, altExcerpt, altBody,
      seriesName, seriesSlug, seriesPart, seriesTotal,
      excerpt, body, coverImage, JSON.stringify(inlineImagesObj), formattingStr, quizStr,
      audioUrl, altAudioUrl, featuredFlag, accessLevel, allowedUsersStr,
      authorId, authorName, authorEmail,
      status, likes, dislikes, publishedAt, createdAt, now
    )
    .run();

  const saved = await env.DB.prepare('SELECT * FROM writings WHERE id = ?').bind(id).first();
  return jsonResponse({ ok: true, writing: hydrateWritingRow(saved) }, existing ? 200 : 201, request);
}

async function handleDeleteWriting(request, env, id) {
  const auth = await requireAdmin(request, env);
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  await env.DB.prepare('DELETE FROM writings WHERE id = ?').bind(id).run();
  await env.DB.prepare('DELETE FROM comments WHERE writing_id = ?').bind(id).run();
  return jsonResponse({ ok: true, deleted: id }, 200, request);
}

async function handleReactWriting(request, env, id) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const payload = await request.json().catch(() => ({}));
  const likeDelta = Number(payload.likeDelta || 0);
  const dislikeDelta = Number(payload.dislikeDelta || 0);
  if (![-1, 0, 1].includes(likeDelta) || ![-1, 0, 1].includes(dislikeDelta)) {
    return errorResponse('Invalid reaction delta.', 400, request);
  }

  await env.DB.prepare(
    "UPDATE writings SET likes = MAX(0, likes + ?), dislikes = MAX(0, dislikes + ?) WHERE id = ? AND status = 'published'"
  )
    .bind(likeDelta, dislikeDelta, id)
    .run();

  const row = await env.DB.prepare('SELECT likes, dislikes FROM writings WHERE id = ?').bind(id).first();
  if (!row) return errorResponse('Writing not found.', 404, request);

  return jsonResponse({ ok: true, likes: Number(row.likes) || 0, dislikes: Number(row.dislikes) || 0 }, 200, request);
}

/* ==========================================================================
   D1 COMMENTS HANDLERS
   ========================================================================== */
async function handleListComments(request, env, url) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const writingId = (url.searchParams.get('writing_id') || '').trim();
  const stmt = writingId
    ? env.DB.prepare('SELECT * FROM comments WHERE writing_id = ? ORDER BY created_at ASC').bind(writingId)
    : env.DB.prepare('SELECT * FROM comments ORDER BY created_at ASC');

  const res = await stmt.all();
  return jsonResponse({ ok: true, comments: (res.results || []).map(hydrateCommentRow) }, 200, request);
}

async function handleCreateComment(request, env) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const payload = await request.json().catch(() => null);
  if (!payload || typeof payload !== 'object') return errorResponse('Invalid JSON payload.', 400, request);

  const body = String(payload.body || '').trim();
  const writingId = String(payload.writing_id || '').trim();
  const writingSlug = String(payload.writing_slug || '').trim();
  const authorName = String(payload.author_name || '').trim();
  if (!writingId || !authorName || !body) {
    return errorResponse('writing_id, author_name, and body are required.', 400, request);
  }
  if (body.length > 2000) return errorResponse('Comment exceeds 2,000 character limit.', 400, request);

  const actor = await resolveActor(request, env);
  const canModerate = actorHasPermission(actor, 'comments');
  const parentId = payload.parent_id ? String(payload.parent_id).trim() : null;
  const id = String(payload.id || '').trim() || ('c-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6));
  const rootId = parentId ? String(payload.root_id || parentId).trim() : id;

  if (parentId && !canModerate) {
    const root = await env.DB.prepare('SELECT * FROM comments WHERE id = ? AND parent_id IS NULL').bind(rootId).first();
    const adminRep = await env.DB.prepare(
      "SELECT id FROM comments WHERE root_id = ? AND parent_id IS NOT NULL AND author_role IN ('admin', 'moderator') LIMIT 1"
    )
      .bind(rootId)
      .first();
    const callerEmail = String((actor.authenticated && actor.user.email) || payload.author_email || '').trim().toLowerCase();
    const ownerMatch = Boolean(root && callerEmail && String(root.author_email || '').toLowerCase() === callerEmail);
    if (!ownerMatch || !adminRep) {
      return errorResponse('Only Duburi Admin can reply to reader comments.', 403, request);
    }
  }

  const authorRole = (actor.authenticated && actor.user && actor.user.role)
    ? actor.user.role
    : (canModerate ? 'admin' : 'user');
  const adminCaller = canModerate;
  const now = new Date().toISOString();

  await env.DB.prepare(`
    INSERT INTO comments (
      id, writing_id, writing_slug, writing_title, parent_id, root_id,
      user_id, author_name, author_email, author_role, body,
      is_read_by_user, is_read_by_admin, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
    .bind(
      id,
      writingId,
      writingSlug,
      String(payload.writing_title || '').trim(),
      parentId,
      rootId,
      String(payload.user_id || '').trim(),
      authorName,
      String(payload.author_email || '').trim().toLowerCase(),
      authorRole,
      body,
      adminCaller ? 0 : 1,
      adminCaller ? 1 : 0,
      now
    )
    .run();

  const row = await env.DB.prepare('SELECT * FROM comments WHERE id = ?').bind(id).first();
  return jsonResponse({ ok: true, comment: hydrateCommentRow(row) }, 201, request);
}

async function handleDeleteComment(request, env, id) {
  const actor = await resolveActor(request, env);
  if (!actor.authenticated) {
    return errorResponse('Please sign in to delete comments.', 401, request);
  }
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const canModerate = actorHasPermission(actor, 'comments');
  if (!canModerate) {
    const target = await env.DB.prepare('SELECT author_email, user_id FROM comments WHERE id = ? LIMIT 1').bind(id).first();
    if (!target) return jsonResponse({ ok: true, deleted: id }, 200, request);
    const actorEmail = String(actor.user.email || '').trim().toLowerCase();
    const isOwner = Boolean(
      (actorEmail && String(target.author_email || '').trim().toLowerCase() === actorEmail) ||
      (actor.user.id && target.user_id && target.user_id === actor.user.id)
    );
    if (!isOwner) {
      return errorResponse('You do not have permission to delete this comment.', 403, request);
    }
  }

  await env.DB.prepare('DELETE FROM comments WHERE id = ? OR root_id = ? OR parent_id = ?')
    .bind(id, id, id)
    .run();
  return jsonResponse({ ok: true, deleted: id }, 200, request);
}

/* ==========================================================================
   R2 MEDIA BUCKET HANDLERS (Upload + Streaming with Range Support)
   ========================================================================== */
async function handleMediaUpload(request, env) {
  const auth = await requirePermission(request, env, 'upload');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.MEDIA_BUCKET) return errorResponse('R2 bucket binding (MEDIA_BUCKET) is not connected.', 503, request);

  const reqUrl = new URL(request.url);
  const contentTypeHeader = (request.headers.get('Content-Type') || '').toLowerCase();
  let fileBytes = null;
  let mime = '';
  let folder = 'covers';
  let baseName = 'asset';
  let reqSlug = '';
  let reqLang = '';
  let reqPageNum = '';

  if (contentTypeHeader.includes('multipart/form-data')) {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!file || typeof file.arrayBuffer !== 'function') {
      return errorResponse('Missing "file" field in multipart form upload.', 400, request);
    }
    const reqFolder = String(formData.get('folder') || reqUrl.searchParams.get('folder') || 'covers').trim().toLowerCase();
    if (['writings', 'covers', 'books', 'courses', 'avatars', 'inline', 'audio', 'podcasts'].includes(reqFolder)) folder = reqFolder;
    reqSlug = String(formData.get('slug') || reqUrl.searchParams.get('slug') || '').trim();
    reqLang = String(formData.get('lang') || reqUrl.searchParams.get('lang') || '').trim().toLowerCase();
    reqPageNum = String(formData.get('page_number') || formData.get('pageNumber') || reqUrl.searchParams.get('page_number') || '').trim();

    mime = String(file.type || '').toLowerCase();
    const rawName = String(file.name || 'asset');
    baseName = makeSlug(rawName.replace(/\.[^.]+$/, ''), 'asset').slice(0, 48);
    if (!mime || mime === 'application/octet-stream') {
      const lowerName = rawName.toLowerCase();
      if (lowerName.endsWith('.avif')) mime = 'image/avif';
      else if (lowerName.endsWith('.webp')) mime = 'image/webp';
      else if (lowerName.endsWith('.png')) mime = 'image/png';
      else if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) mime = 'image/jpeg';
      else if (lowerName.endsWith('.mp3')) mime = 'audio/mpeg';
      else if (lowerName.endsWith('.m4a')) mime = 'audio/mp4';
      else if (lowerName.endsWith('.aac')) mime = 'audio/aac';
      else if (lowerName.endsWith('.ogg')) mime = 'audio/ogg';
      else if (lowerName.endsWith('.wav')) mime = 'audio/wav';
      else if (lowerName.endsWith('.webm')) mime = 'audio/webm';
      else if (lowerName.endsWith('.flac')) mime = 'audio/flac';
    }
    fileBytes = await file.arrayBuffer();
  } else {
    mime = contentTypeHeader.split(';')[0].trim();
    const reqFolder = (reqUrl.searchParams.get('folder') || 'covers').toLowerCase();
    if (['writings', 'covers', 'books', 'courses', 'avatars', 'inline', 'audio', 'podcasts'].includes(reqFolder)) folder = reqFolder;
    reqSlug = String(reqUrl.searchParams.get('slug') || '').trim();
    reqLang = String(reqUrl.searchParams.get('lang') || '').trim().toLowerCase();
    reqPageNum = String(reqUrl.searchParams.get('page_number') || reqUrl.searchParams.get('pageNumber') || '').trim();
    baseName = makeSlug(reqUrl.searchParams.get('name') || 'asset', 'asset').slice(0, 48);
    fileBytes = await request.arrayBuffer();
  }

  if (!fileBytes || fileBytes.byteLength === 0) {
    return errorResponse('Uploaded file is empty.', 400, request);
  }

  const isAudioUpload = Boolean(ALLOWED_AUDIO_TYPES[mime]);
  const ext = ALLOWED_IMAGE_TYPES[mime] || ALLOWED_AUDIO_TYPES[mime];
  if (!ext) {
    return errorResponse(
      'Unsupported file type. Only AVIF/WebP/PNG/JPG images and MP3/M4A/AAC/OGG/WAV/WebM/FLAC audio are allowed.',
      415,
      request
    );
  }

  const maxLimit = isAudioUpload ? MAX_AUDIO_UPLOAD_BYTES : MAX_UPLOAD_BYTES;
  if (fileBytes.byteLength > maxLimit) {
    return errorResponse(
      isAudioUpload ? 'Audio file exceeds the 50 MB limit.' : 'Image file exceeds the 5 MB limit.',
      413,
      request
    );
  }

  const cleanSlug = makeSlug(reqSlug || baseName, 'duburi').slice(0, 48);
  const ts = Date.now();
  let key = '';

  if (isAudioUpload || folder === 'audio') {
    const cleanLang = makeSlug(reqLang || 'en', 'en').slice(0, 16);
    const audioFolder = folder === 'podcasts' ? 'podcasts' : 'audio';
    key = `${audioFolder}/${cleanSlug}-${cleanLang}-${ts}.${ext}`;
  } else if (folder === 'books') {
    const pNum = parseInt(reqPageNum, 10);
    if (Number.isFinite(pNum) && pNum >= 1) {
      key = `books/${cleanSlug}/page-${pNum}.${ext}`;
    } else {
      key = `books/${cleanSlug}/${baseName}-${ts}.${ext}`;
    }
  } else if (folder === 'writings' || folder === 'inline') {
    key = `writings/${cleanSlug}-${ts}.${ext}`;
  } else if (folder === 'covers') {
    key = `covers/${cleanSlug}-${ts}.${ext}`;
  } else if (folder === 'courses') {
    key = `courses/${cleanSlug}-${ts}.${ext}`;
  } else if (folder === 'avatars') {
    const actorUid = (auth && auth.actor && auth.actor.user && auth.actor.user.id) ? auth.actor.user.id : 'user';
    const cleanUid = makeSlug(reqSlug || actorUid, 'user').slice(0, 48);
    key = `avatars/${cleanUid}-${ts}.${ext}`;
  } else {
    key = `${folder}/${cleanSlug}-${ts}.${ext}`;
  }

  const storedMime = isAudioUpload ? (AUDIO_EXT_TO_MIME[ext] || mime) : (MEDIA_EXT_TO_MIME[ext] || mime);
  await env.MEDIA_BUCKET.put(key, fileBytes, {
    httpMetadata: {
      contentType: storedMime,
      cacheControl: 'public, max-age=31536000'
    }
  });

  const publicUrl = '/media/' + encodeAudioKeyPath(key);
  return jsonResponse(
    {
      ok: true,
      key,
      contentType: storedMime,
      size: fileBytes.byteLength,
      url: publicUrl
    },
    201,
    request
  );
}

async function handleMediaServe(request, env, key) {
  if (!env.MEDIA_BUCKET) return errorResponse('R2 bucket binding (MEDIA_BUCKET) is not connected.', 503, request);

  let cleanKey = '';
  try {
    cleanKey = decodeURIComponent(String(key || '')).replace(/^\/+/, '');
  } catch (_) {
    return errorResponse('Invalid media key.', 400, request);
  }
  if (!cleanKey || cleanKey.includes('..') || cleanKey.includes('\\')) {
    return errorResponse('Invalid media key.', 400, request);
  }

  const head = await env.MEDIA_BUCKET.head(cleanKey);
  if (!head) {
    return new Response('Media not found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' }
    });
  }

  const totalSize = Number(head.size) || 0;
  const contentType = inferMediaContentType(cleanKey, head.httpMetadata && head.httpMetadata.contentType);
  const headers = new Headers();
  head.writeHttpMetadata(headers);
  headers.set('Content-Type', contentType);
  headers.set('Content-Disposition', 'inline');
  headers.set('ETag', head.httpEtag);
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Cache-Control', 'public, max-age=31536000');
  headers.set('Access-Control-Allow-Origin', '*');
  headers.set('Access-Control-Expose-Headers', 'Content-Length, Content-Range, Accept-Ranges, ETag');

  if (request.method === 'HEAD') {
    headers.set('Content-Length', String(totalSize));
    return new Response(null, { status: 200, headers });
  }

  const rangeHeader = request.headers.get('Range');
  if (rangeHeader) {
    const parsedRange = parseHttpByteRange(rangeHeader, totalSize);
    if (!parsedRange || parsedRange.invalid) {
      headers.set('Content-Range', `bytes */${totalSize}`);
      return new Response('Range Not Satisfiable', { status: 416, headers });
    }

    const rangedObj = await env.MEDIA_BUCKET.get(cleanKey, {
      range: { offset: parsedRange.start, length: parsedRange.length }
    });
    if (!rangedObj) {
      return new Response('Media not found', { status: 404 });
    }

    headers.set('Content-Range', `bytes ${parsedRange.start}-${parsedRange.end}/${totalSize}`);
    headers.set('Content-Length', String(parsedRange.length));
    return new Response(rangedObj.body, { status: 206, headers });
  }

  const fullObj = await env.MEDIA_BUCKET.get(cleanKey);
  if (!fullObj) {
    return new Response('Media not found', { status: 404 });
  }
  headers.set('Content-Length', String(totalSize));
  return new Response(fullObj.body, { status: 200, headers });
}

async function handleMediaDelete(request, env, key) {
  const auth = await requirePermission(request, env, 'upload');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.MEDIA_BUCKET) return errorResponse('R2 bucket binding (MEDIA_BUCKET) is not connected.', 503, request);

  const cleanKey = decodeURIComponent(key).replace(/^\/+/, '');
  if (!cleanKey || cleanKey.includes('..')) return errorResponse('Invalid media key.', 400, request);

  await env.MEDIA_BUCKET.delete(cleanKey);
  return jsonResponse({ ok: true, deleted: cleanKey }, 200, request);
}

/* ==========================================================================
   PUBLIC PODCAST & AUDIO STREAMING VIA /api/audio/* (R2 MEDIA_BUCKET)
   - Keeps R2 Public Development URL disabled
   - Full HTTP Range (206 Partial Content) + HEAD + Audio Content-Type + CORS
   ========================================================================== */
function inferAudioContentType(key, metaContentType) {
  const m = String(metaContentType || '').split(';')[0].trim().toLowerCase();
  if (m && m.startsWith('audio/')) return m === 'audio/mp3' ? 'audio/mpeg' : m;
  const extMatch = String(key || '').toLowerCase().match(/\.([a-z0-9]+)$/);
  const ext = extMatch ? extMatch[1] : '';
  return AUDIO_EXT_TO_MIME[ext] || '';
}

function encodeAudioKeyPath(key) {
  return String(key || '')
    .split('/')
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

function formatEpisodeTitleFromKey(key) {
  const base = String(key || '').split('/').pop() || 'Episode';
  return base
    .replace(/\.[^.]+$/, '')
    .replace(/^[a-z0-9]{6,10}-(?=[a-z])/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase()) || 'Podcast Episode';
}

function parseHttpByteRange(rangeHeader, totalSize) {
  if (!rangeHeader || !Number.isFinite(totalSize) || totalSize <= 0) return null;
  const match = String(rangeHeader).trim().match(/^bytes=(\d*)-(\d*)$/i);
  if (!match) return { invalid: true };
  const startRaw = match[1];
  const endRaw = match[2];

  let start = 0;
  let end = totalSize - 1;

  if (startRaw === '' && endRaw === '') return { invalid: true };
  if (startRaw === '') {
    const suffix = parseInt(endRaw, 10);
    if (!Number.isFinite(suffix) || suffix <= 0) return { invalid: true };
    start = Math.max(0, totalSize - suffix);
    end = totalSize - 1;
  } else {
    start = parseInt(startRaw, 10);
    end = endRaw !== '' ? parseInt(endRaw, 10) : totalSize - 1;
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= totalSize || end < start) {
      return { invalid: true };
    }
    if (end >= totalSize) end = totalSize - 1;
  }

  return { invalid: false, start, end, length: end - start + 1 };
}

async function resolveAudioObjectMeta(bucket, rawKey) {
  let cleanKey = '';
  try {
    cleanKey = decodeURIComponent(String(rawKey || '')).replace(/^\/+/, '');
  } catch (_) {
    return null;
  }
  if (!cleanKey || cleanKey.includes('..') || cleanKey.includes('\\')) return null;

  const candidates = [cleanKey];
  if (!cleanKey.includes('/')) {
    candidates.push('podcasts/' + cleanKey);
    candidates.push('audio/' + cleanKey);
  } else if (cleanKey.startsWith('media/')) {
    candidates.push(cleanKey.slice('media/'.length));
  }

  for (const cand of candidates) {
    const head = await bucket.head(cand);
    if (head) return { key: cand, head };
  }
  return null;
}

async function handleAudioList(request, env, url) {
  if (!env.MEDIA_BUCKET) {
    return errorResponse('R2 bucket binding (MEDIA_BUCKET) is not connected.', 503, request);
  }
  const reqPrefix = String(url.searchParams.get('prefix') || '').replace(/^\/+/, '');
  if (reqPrefix.includes('..')) {
    return errorResponse('Invalid prefix.', 400, request);
  }

  const listOpts = { limit: 200 };
  if (reqPrefix) listOpts.prefix = reqPrefix;

  const listed = await env.MEDIA_BUCKET.list(listOpts);
  const episodes = [];
  for (const obj of listed.objects || []) {
    const key = obj.key || '';
    if (/^(writings|covers|inline|books|courses|avatars)\//i.test(key)) continue;
    const contentType = inferAudioContentType(key, obj.httpMetadata && obj.httpMetadata.contentType);
    if (!contentType) continue;
    episodes.push({
      key,
      title: formatEpisodeTitleFromKey(key),
      contentType,
      size: obj.size || 0,
      uploaded: obj.uploaded ? obj.uploaded.toISOString() : '',
      url: '/media/' + encodeAudioKeyPath(key)
    });
  }

  episodes.sort((a, b) => String(b.uploaded || '').localeCompare(String(a.uploaded || '')));
  return jsonResponse({ ok: true, count: episodes.length, episodes }, 200, request, {
    'Cache-Control': 'public, max-age=60, stale-while-revalidate=300'
  });
}

async function handleAudioStream(request, env, rawKey) {
  if (!env.MEDIA_BUCKET) {
    return errorResponse('R2 bucket binding (MEDIA_BUCKET) is not connected.', 503, request);
  }

  const resolved = await resolveAudioObjectMeta(env.MEDIA_BUCKET, rawKey);
  if (!resolved) {
    return new Response('Audio not found', {
      status: 404,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Access-Control-Allow-Origin': '*'
      }
    });
  }

  const { key, head } = resolved;
  const contentType = inferAudioContentType(key, head.httpMetadata && head.httpMetadata.contentType);
  if (!contentType) {
    return new Response('Unsupported audio object', { status: 415 });
  }

  const totalSize = Number(head.size) || 0;
  const baseHeaders = new Headers();
  head.writeHttpMetadata(baseHeaders);
  baseHeaders.set('Content-Type', contentType);
  baseHeaders.set('Content-Disposition', 'inline');
  baseHeaders.set('Accept-Ranges', 'bytes');
  baseHeaders.set('ETag', head.httpEtag);
  baseHeaders.set('Access-Control-Allow-Origin', '*');
  baseHeaders.set('Access-Control-Expose-Headers', 'Content-Length, Content-Range, Accept-Ranges, ETag');
  if (!baseHeaders.get('Cache-Control')) {
    baseHeaders.set('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
  }

  if (request.method === 'HEAD') {
    baseHeaders.set('Content-Length', String(totalSize));
    return new Response(null, { status: 200, headers: baseHeaders });
  }

  const rangeHeader = request.headers.get('Range');
  if (rangeHeader) {
    const parsedRange = parseHttpByteRange(rangeHeader, totalSize);
    if (!parsedRange || parsedRange.invalid) {
      baseHeaders.set('Content-Range', `bytes */${totalSize}`);
      return new Response('Range Not Satisfiable', { status: 416, headers: baseHeaders });
    }

    const rangedObj = await env.MEDIA_BUCKET.get(key, {
      range: { offset: parsedRange.start, length: parsedRange.length }
    });
    if (!rangedObj) {
      return new Response('Audio not found', { status: 404 });
    }

    baseHeaders.set('Content-Range', `bytes ${parsedRange.start}-${parsedRange.end}/${totalSize}`);
    baseHeaders.set('Content-Length', String(parsedRange.length));
    return new Response(rangedObj.body, { status: 206, headers: baseHeaders });
  }

  const fullObj = await env.MEDIA_BUCKET.get(key);
  if (!fullObj) {
    return new Response('Audio not found', { status: 404 });
  }
  baseHeaders.set('Content-Length', String(totalSize));
  return new Response(fullObj.body, { status: 200, headers: baseHeaders });
}


/* ==========================================================================
   WORKERS AI HANDLERS (Article Audio TTS Cached in R2 + Excerpt Helper)
   ========================================================================== */
async function handleAiTts(request, env) {
  if (!env.AI) return errorResponse('Workers AI binding (AI) is not connected.', 503, request);

  const payload = await request.json().catch(() => null);
  if (!payload || typeof payload !== 'object') {
    return errorResponse('Invalid JSON payload.', 400, request);
  }

  const lang = payload.lang === 'bn' ? 'bn' : 'en';
  const slug = makeSlug(payload.slug || payload.writingId || 'article', 'article');
  const writingId = String(payload.writingId || '').trim();
  const forceRegenerate = Boolean(payload.force) && (await isAdminRequest(request, env));
  const audioKey = `audio/${slug}-${lang}.mp3`;

  // 1. Return cached audio from R2 immediately if already generated
  if (env.MEDIA_BUCKET && !forceRegenerate) {
    const existingAudio = await env.MEDIA_BUCKET.head(audioKey);
    if (existingAudio) {
      return jsonResponse(
        { ok: true, cached: true, key: audioKey, url: '/media/' + encodeAudioKeyPath(audioKey) },
        200,
        request
      );
    }
  }

  // 2. Resolve article text (either provided in request or loaded from D1)
  let rawText = String(payload.text || '').trim();
  if (!rawText && env.DB && (writingId || payload.slug)) {
    await ensureSchema(env.DB);
    const row = await env.DB.prepare('SELECT * FROM writings WHERE id = ? OR slug = ? LIMIT 1')
      .bind(writingId || '', String(payload.slug || ''))
      .first();
    if (row) {
      const useAlt = row.alt_body && ((lang === 'bn' && row.primary_lang !== 'bn') || (lang === 'en' && row.primary_lang === 'bn'));
      const titlePart = useAlt ? (row.alt_title || row.title) : row.title;
      const bodyPart = useAlt ? row.alt_body : row.body;
      rawText = `${titlePart}. ${bodyPart}`;
    }
  }

  const promptText = stripMarkdownForSpeech(rawText).slice(0, 4500);
  if (!promptText) {
    return errorResponse('Article text is required to generate audio.', 400, request);
  }

  const ttsModel = String(env.AI_TTS_MODEL || '@cf/myshell-ai/melotts').trim();
  const aiOut = await env.AI.run(ttsModel, {
    prompt: promptText,
    lang: lang === 'bn' ? 'en' : 'en'
  });

  // Normalize Workers AI TTS return format (base64 JSON, ReadableStream, or ArrayBuffer/Uint8Array)
  let audioBytes = null;
  let contentType = 'audio/mpeg';

  if (aiOut instanceof Response) {
    contentType = aiOut.headers.get('Content-Type') || 'audio/mpeg';
    audioBytes = await aiOut.arrayBuffer();
  } else if (aiOut instanceof ArrayBuffer || ArrayBuffer.isView(aiOut)) {
    audioBytes = aiOut;
  } else if (aiOut && typeof aiOut.getReader === 'function') {
    audioBytes = await new Response(aiOut).arrayBuffer();
  } else if (aiOut && typeof aiOut.audio === 'string') {
    const binStr = atob(aiOut.audio);
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
    audioBytes = bytes;
  }

  if (!audioBytes || (audioBytes.byteLength !== undefined && audioBytes.byteLength === 0)) {
    return errorResponse('Workers AI did not return playable audio bytes.', 502, request);
  }

  // 3. Cache generated audio in R2 & link it on the writing record in D1
  if (env.MEDIA_BUCKET) {
    await env.MEDIA_BUCKET.put(audioKey, audioBytes, {
      httpMetadata: {
        contentType,
        cacheControl: 'public, max-age=31536000, immutable'
      }
    });

    if (env.DB && writingId) {
      await ensureSchema(env.DB);
      const col = lang === 'bn' ? 'alt_audio_url' : 'audio_url';
      await env.DB.prepare(`UPDATE writings SET ${col} = ?, updated_at = ? WHERE id = ?`)
        .bind('/media/' + encodeAudioKeyPath(audioKey), new Date().toISOString(), writingId)
        .run();
    }

    return jsonResponse(
      { ok: true, cached: false, key: audioKey, url: '/media/' + encodeAudioKeyPath(audioKey) },
      200,
      request
    );
  }

  // Fallback: stream directly if R2 isn't bound yet
  return new Response(audioBytes, {
    status: 200,
    headers: Object.assign({ 'Content-Type': contentType }, corsHeaders(request))
  });
}

async function handleAiExcerpt(request, env) {
  const auth = await requireAdmin(request, env);
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.AI) return errorResponse('Workers AI binding (AI) is not connected.', 503, request);

  const payload = await request.json().catch(() => null);
  const body = stripMarkdownForSpeech(payload?.body || '').slice(0, 4000);
  const lang = payload?.lang === 'bn' ? 'Bangla' : 'English';
  if (!body) return errorResponse('Article body is required.', 400, request);

  const textModel = String(env.AI_TEXT_MODEL || '@cf/meta/llama-3.1-8b-instruct').trim();
  const result = await env.AI.run(textModel, {
    messages: [
      {
        role: 'system',
        content: `Write a calm, clear 1-2 sentence preview excerpt in ${lang} for an editorial essay. Keep it under 155 characters. Return only the excerpt text with no quotes or labels.`
      },
      { role: 'user', content: body }
    ]
  });

  const excerpt = String(result?.response || '').trim();
  return jsonResponse({ ok: true, excerpt }, 200, request);
}

/* ==========================================================================
   D1 BOOKS & MANUAL BOOK PAGES HANDLERS (3D Books Library + Full-Screen Reader + Admin)
   ========================================================================== */
function hydrateBookRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    title_en: row.title_en || '',
    title_bn: row.title_bn || '',
    author_en: row.author_en || 'Duburi',
    author_bn: row.author_bn || '',
    cover_url: row.cover_url || '',
    cover_title: row.cover_title != null ? String(row.cover_title) : '',
    cover_subtitle: row.cover_subtitle != null ? String(row.cover_subtitle) : '',
    cover_author: row.cover_author != null ? String(row.cover_author) : '',
    category: row.category || 'Reflections',
    formatting: parseJsonSafe(row.formatting, null),
    chapters: parseJsonSafe(row.chapters, []),
    audio_chapters: parseJsonSafe(row.audio_chapters, []),
    featured: Boolean(row.featured),
    access_level: row.access_level === 'private' ? 'private' : 'members',
    allowed_users: parseJsonSafe(row.allowed_users, []),
    status: row.status === 'draft' ? 'draft' : 'published',
    created_at: row.created_at || '',
    page_count: row.page_count != null ? Number(row.page_count) : undefined
  };
}

function hydrateBookPageRow(row) {
  if (!row) return null;
  const sc = parseInt(row.full_image_scale, 10);
  return {
    id: row.id,
    book_id: row.book_id,
    page_number: Number(row.page_number) || 1,
    page_type: row.page_type === 'image' ? 'image' : 'text',
    content_en: row.content_en || '',
    content_bn: row.content_bn || '',
    full_image_url: row.full_image_url || '',
    full_image_fit: row.full_image_fit === 'contain' ? 'contain' : 'cover',
    full_image_scale: (Number.isFinite(sc) && sc >= 40 && sc <= 100) ? sc : 100,
    chapter_id: row.chapter_id || '',
    audio_url: row.audio_url || ''
  };
}

async function handleListBooks(request, env, url) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const includeDrafts = url.searchParams.get('includeDrafts') === '1' && (await isAdminRequest(request, env));
  const sql = includeDrafts
    ? `SELECT b.*, (SELECT COUNT(*) FROM book_pages p WHERE p.book_id = b.id) AS page_count FROM books b ORDER BY b.created_at DESC`
    : `SELECT b.*, (SELECT COUNT(*) FROM book_pages p WHERE p.book_id = b.id) AS page_count FROM books b WHERE b.status = 'published' ORDER BY b.created_at DESC`;

  const res = await env.DB.prepare(sql).all();
  const books = (res.results || []).map(hydrateBookRow);
  return jsonResponse({ ok: true, books }, 200, request);
}

async function handleGetBook(request, env, slugOrId) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const allowDraft = (await isAdminRequest(request, env));
  const row = await env.DB.prepare(
    'SELECT * FROM books WHERE (slug = ? OR id = ?)' + (allowDraft ? '' : " AND status = 'published'") + ' LIMIT 1'
  )
    .bind(slugOrId, slugOrId)
    .first();

  if (!row) return errorResponse('Book not found.', 404, request);

  const pagesRes = await env.DB.prepare(
    'SELECT * FROM book_pages WHERE book_id = ? ORDER BY page_number ASC'
  )
    .bind(row.id)
    .all();

  const book = hydrateBookRow(row);
  const pages = (pagesRes.results || []).map(hydrateBookPageRow);
  book.page_count = pages.length;
  return jsonResponse({ ok: true, book, pages }, 200, request);
}

async function handleUpsertBook(request, env, existingId = null) {
  const auth = await requirePermission(request, env, 'books');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const payload = await request.json().catch(() => null);
  if (!payload || typeof payload !== 'object') {
    return errorResponse('Invalid JSON payload.', 400, request);
  }

  const now = new Date().toISOString();
  const id = existingId || String(payload.id || '').trim() || ('book-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6));
  const existing = await env.DB.prepare('SELECT * FROM books WHERE id = ?').bind(id).first();

  const titleEn = String(payload.title_en != null ? payload.title_en : (existing?.title_en || '')).trim();
  const titleBn = String(payload.title_bn != null ? payload.title_bn : (existing?.title_bn || '')).trim();
  if (!titleEn && !titleBn) {
    return errorResponse('Book title (English or Bangla) is required.', 400, request);
  }

  const authorEn = String(payload.author_en != null ? payload.author_en : (existing?.author_en || 'Duburi')).trim() || 'Duburi';
  const authorBn = String(payload.author_bn != null ? payload.author_bn : (existing?.author_bn || '')).trim();
  const coverUrl = String(payload.cover_url != null ? payload.cover_url : (existing?.cover_url || '')).trim();
  const status = (payload.status || existing?.status) === 'draft' ? 'draft' : 'published';
  const createdAt = existing?.created_at || now;
  const baseSlug = String(payload.slug || existing?.slug || makeSlug(titleEn || titleBn, 'book')).trim();

  // Ensure slug uniqueness if creating a new book with colliding slug
  let slug = baseSlug;
  const slugConflict = await env.DB.prepare('SELECT id FROM books WHERE slug = ? AND id != ? LIMIT 1')
    .bind(slug, id)
    .first();
  if (slugConflict) {
    slug = baseSlug + '-' + Date.now().toString(36).slice(-4);
  }

  const coverTitle = String(payload.cover_title != null ? payload.cover_title : (existing?.cover_title || '')).trim();
  const coverSubtitle = String(payload.cover_subtitle != null ? payload.cover_subtitle : (existing?.cover_subtitle || '')).trim();
  const coverAuthor = String(payload.cover_author != null ? payload.cover_author : (existing?.cover_author || '')).trim();
  const category = String(payload.category != null ? payload.category : (existing?.category || 'Reflections')).trim() || 'Reflections';
  const formattingStr = payload.formatting !== undefined
    ? (payload.formatting && typeof payload.formatting === 'object' ? JSON.stringify(payload.formatting) : '')
    : (existing?.formatting || '');
  const chaptersList = Array.isArray(payload.chapters)
    ? payload.chapters
        .filter((ch) => ch && typeof ch === 'object' && String(ch.title || '').trim())
        .map((ch, i) => ({
          id: String(ch.id || ('chap-' + (i + 1))).trim(),
          title: String(ch.title || ('Chapter ' + (i + 1))).trim().slice(0, 140),
          start_page: Math.max(2, parseInt(ch.start_page, 10) || 2)
        }))
    : (payload.chapters !== undefined ? [] : parseJsonSafe(existing?.chapters, []));
  const chaptersStr = JSON.stringify(chaptersList);

  const audioChaptersList = Array.isArray(payload.audio_chapters)
    ? payload.audio_chapters
        .filter((ch) => ch && typeof ch === 'object' && String(ch.audio_url || '').trim())
        .map((ch, i) => ({
          id: String(ch.id || ('ch-' + (i + 1))).trim(),
          title: String(ch.title || ('Chapter ' + (i + 1))).trim().slice(0, 120),
          start_page: Math.max(1, parseInt(ch.start_page, 10) || 1),
          audio_url: String(ch.audio_url || '').trim()
        }))
        .sort((a, b) => a.start_page - b.start_page)
    : parseJsonSafe(existing?.audio_chapters, []);
  const audioChaptersStr = JSON.stringify(audioChaptersList);

  const featuredFlag = payload.featured !== undefined ? (payload.featured ? 1 : 0) : (existing?.featured ? 1 : 0);
  const accessLevel = (payload.access_level || existing?.access_level) === 'private' ? 'private' : 'members';
  const allowedUsersList = Array.isArray(payload.allowed_users)
    ? Array.from(new Set(payload.allowed_users.map(e => String(e || '').trim().toLowerCase()).filter(Boolean)))
    : parseJsonSafe(existing?.allowed_users, []);
  const allowedUsersStr = JSON.stringify(allowedUsersList);
  const stmts = [
    env.DB.prepare(`
      INSERT INTO books (id, slug, title_en, title_bn, author_en, author_bn, cover_url, cover_title, cover_subtitle, cover_author, category, formatting, chapters, audio_chapters, featured, access_level, allowed_users, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        slug = excluded.slug,
        title_en = excluded.title_en,
        title_bn = excluded.title_bn,
        author_en = excluded.author_en,
        author_bn = excluded.author_bn,
        cover_url = excluded.cover_url,
        cover_title = excluded.cover_title,
        cover_subtitle = excluded.cover_subtitle,
        cover_author = excluded.cover_author,
        category = excluded.category,
        formatting = excluded.formatting,
        chapters = excluded.chapters,
        audio_chapters = excluded.audio_chapters,
        featured = excluded.featured,
        access_level = excluded.access_level,
        allowed_users = excluded.allowed_users,
        status = excluded.status
    `).bind(id, slug, titleEn || titleBn, titleBn, authorEn, authorBn, coverUrl, coverTitle, coverSubtitle, coverAuthor, category, formattingStr, chaptersStr, audioChaptersStr, featuredFlag, accessLevel, allowedUsersStr, status, createdAt)
  ];

  // Manual page-by-page replacement (supports Text + Resizable Inline Images & Full-Page Manga/Illustration!)
  if (Array.isArray(payload.pages)) {
    stmts.push(env.DB.prepare('DELETE FROM book_pages WHERE book_id = ?').bind(id));
    payload.pages.forEach((pg, idx) => {
      const pageNum = idx + 1;
      const pageId = String(pg && pg.id ? pg.id : '').trim() || ('bp-' + id + '-' + pageNum + '-' + Date.now().toString(36).slice(-4));
      const pType = (pg && pg.page_type === 'image') ? 'image' : 'text';
      const cEn = String(pg && pg.content_en != null ? pg.content_en : '').trim();
      const cBn = String(pg && pg.content_bn != null ? pg.content_bn : '').trim();
      const fullImg = String(pg && pg.full_image_url != null ? pg.full_image_url : '').trim();
      const fullFit = (pg && pg.full_image_fit === 'contain') ? 'contain' : 'cover';
      const rawSc = parseInt(pg && pg.full_image_scale, 10);
      const fullScale = (Number.isFinite(rawSc) && rawSc >= 40 && rawSc <= 100) ? rawSc : 100;
      const chapterId = String(pg && pg.chapter_id != null ? pg.chapter_id : '').trim().slice(0, 64);
      const pageAudioUrl = String(pg && pg.audio_url != null ? pg.audio_url : '').trim();
      stmts.push(
        env.DB.prepare(
          'INSERT INTO book_pages (id, book_id, page_number, page_type, content_en, content_bn, full_image_url, full_image_fit, full_image_scale, chapter_id, audio_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).bind(pageId, id, pageNum, pType, cEn, cBn, fullImg, fullFit, fullScale, chapterId, pageAudioUrl)
      );
    });
  }

  await env.DB.batch(stmts);

  const savedBook = await env.DB.prepare('SELECT * FROM books WHERE id = ?').bind(id).first();
  const savedPages = await env.DB.prepare('SELECT * FROM book_pages WHERE book_id = ? ORDER BY page_number ASC')
    .bind(id)
    .all();

  const hydrated = hydrateBookRow(savedBook);
  const pages = (savedPages.results || []).map(hydrateBookPageRow);
  hydrated.page_count = pages.length;
  return jsonResponse({ ok: true, book: hydrated, pages }, existing ? 200 : 201, request);
}

async function handleDeleteBook(request, env, id) {
  const auth = await requirePermission(request, env, 'books');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  await env.DB.batch([
    env.DB.prepare('DELETE FROM book_pages WHERE book_id = ?').bind(id),
    env.DB.prepare('DELETE FROM books WHERE id = ?').bind(id)
  ]);
  return jsonResponse({ ok: true, deleted: id }, 200, request);
}


/* ==========================================================================
   D1 OPEN-ENDED QUIZ SUBMISSIONS HANDLERS
   ========================================================================== */
async function handleListQuizSubmissions(request, env) {
  const auth = await requirePermission(request, env, 'comments');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const res = await env.DB.prepare('SELECT * FROM quiz_submissions ORDER BY created_at DESC').all();
  const submissions = (res.results || []).map((r) => ({
    id: r.id,
    writing_id: r.writing_id || '',
    writing_slug: r.writing_slug || '',
    writing_title: r.writing_title || '',
    question_id: r.question_id || '',
    question_prompt: r.question_prompt || '',
    answer_text: r.answer_text || '',
    user_name: r.user_name || 'Guest Reader',
    user_email: r.user_email || '',
    is_reviewed: Boolean(r.is_reviewed),
    created_at: r.created_at || ''
  }));
  return jsonResponse({ ok: true, submissions }, 200, request);
}

async function handleCreateQuizSubmission(request, env) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  if (!p || typeof p !== 'object') return errorResponse('Invalid JSON payload.', 400, request);
  const prompt = String(p.question_prompt || '').trim();
  const answer = String(p.answer_text || '').trim();
  if (!prompt || !answer) return errorResponse('question_prompt and answer_text are required.', 400, request);

  const id = String(p.id || '').trim() || ('qs-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6));
  const now = String(p.created_at || new Date().toISOString());

  await env.DB.prepare(`
    INSERT OR REPLACE INTO quiz_submissions (
      id, writing_id, writing_slug, writing_title, question_id,
      question_prompt, answer_text, user_name, user_email, is_reviewed, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    id,
    String(p.writing_id || '').trim(),
    String(p.writing_slug || '').trim(),
    String(p.writing_title || '').trim(),
    String(p.question_id || '').trim(),
    prompt.slice(0, 500),
    answer.slice(0, 2000),
    String(p.user_name || 'Guest Reader').trim().slice(0, 80),
    String(p.user_email || '').trim().toLowerCase().slice(0, 120),
    0,
    now
  ).run();

  return jsonResponse({ ok: true, id }, 201, request);
}

async function handleUpdateQuizSubmission(request, env, id) {
  const auth = await requirePermission(request, env, 'comments');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => ({}));
  const rev = p && p.is_reviewed ? 1 : 0;
  await env.DB.prepare('UPDATE quiz_submissions SET is_reviewed = ? WHERE id = ?').bind(rev, id).run();
  return jsonResponse({ ok: true, id, is_reviewed: Boolean(rev) }, 200, request);
}

async function handleDeleteQuizSubmission(request, env, id) {
  const auth = await requirePermission(request, env, 'comments');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  await env.DB.prepare('DELETE FROM quiz_submissions WHERE id = ?').bind(id).run();
  return jsonResponse({ ok: true, deleted: id }, 200, request);
}


/* ==========================================================================
   D1 CUSTOM CATEGORIES HANDLERS (WRITINGS & BOOKS)
   ========================================================================== */
const DEFAULT_WRITING_CATS = ['Reflections', 'Stories', 'Tazkiyah', 'Qalban Shaakirah', 'Parenting the Nafs', 'Ramadan', 'Guidance'];
const DEFAULT_BOOK_CATS = ['Reflections', 'Tazkiyah', 'Short Stories', 'Study Guides', 'Islamic History', 'Manga & Art'];

async function seedDefaultCategoriesIfEmpty(db) {
  try {
    const cntRow = await db.prepare('SELECT COUNT(*) AS cnt FROM categories').first();
    if (cntRow && Number(cntRow.cnt) > 0) return;
    const now = new Date().toISOString();
    const stmts = [];
    DEFAULT_WRITING_CATS.forEach((name, idx) => {
      stmts.push(db.prepare('INSERT OR IGNORE INTO categories (id, kind, name, created_at) VALUES (?, ?, ?, ?)').bind('cat-w-' + idx, 'writing', name, now));
    });
    DEFAULT_BOOK_CATS.forEach((name, idx) => {
      stmts.push(db.prepare('INSERT OR IGNORE INTO categories (id, kind, name, created_at) VALUES (?, ?, ?, ?)').bind('cat-b-' + idx, 'book', name, now));
    });
    await db.batch(stmts);
  } catch (_) {}
}

async function handleListCategories(request, env) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);
  await seedDefaultCategoriesIfEmpty(env.DB);

  const res = await env.DB.prepare('SELECT * FROM categories ORDER BY created_at ASC, name ASC').all();
  const writing = [];
  const book = [];
  (res.results || []).forEach((r) => {
    if (r.kind === 'book') book.push(r.name);
    else if (r.kind === 'writing') writing.push(r.name);
  });
  return jsonResponse({ ok: true, writing, book }, 200, request);
}

async function handleAddCategory(request, env) {
  const auth = await requireAdmin(request, env);
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);
  await seedDefaultCategoriesIfEmpty(env.DB);

  const p = await request.json().catch(() => null);
  const kind = p && p.kind === 'book' ? 'book' : (p && p.kind === 'writing' ? 'writing' : '');
  const name = String(p && p.name || '').trim().slice(0, 48);
  if (!kind || !name) return errorResponse('kind ("writing" or "book") and name are required.', 400, request);

  const id = 'cat-' + kind[0] + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5);
  await env.DB.prepare('INSERT OR IGNORE INTO categories (id, kind, name, created_at) VALUES (?, ?, ?, ?)')
    .bind(id, kind, name, new Date().toISOString())
    .run();

  return await handleListCategories(request, env);
}

async function handleDeleteCategory(request, env, url) {
  const auth = await requireAdmin(request, env);
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const kind = url.searchParams.get('kind') === 'book' ? 'book' : (url.searchParams.get('kind') === 'writing' ? 'writing' : '');
  const name = String(url.searchParams.get('name') || '').trim();
  if (!kind || !name) return errorResponse('kind and name query parameters are required.', 400, request);

  await env.DB.prepare('DELETE FROM categories WHERE kind = ? AND name = ?').bind(kind, name).run();
  return await handleListCategories(request, env);
}


/* ==========================================================================
   DYNAMIC SESSION & ROLE PERMISSIONS API (/api/auth/session & /api/roles)
   ========================================================================== */
function generateSecureSessionToken() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) hex += bytes[i].toString(16).padStart(2, '0');
  return 'dsess_' + hex;
}

function buildSessionCookie(token, request, clear = false) {
  const isHttps = new URL(request.url).protocol === 'https:';
  const parts = [
    'duburi_sid=' + (clear ? '' : encodeURIComponent(token)),
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    clear ? 'Max-Age=0' : 'Max-Age=1209600'
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

async function handleCreateOrSyncSession(request, env) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  const email = String(p && p.email || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return errorResponse('Valid email is required to establish session.', 400, request);
  }

  const userId = String(p.id || ('u-' + email)).trim().slice(0, 80);
  const name = String(p.name || email.split('@')[0]).trim().slice(0, 100);
  const reqRole = makeSlug(p.role || 'user', 'user').slice(0, 40);
  const now = new Date().toISOString();

  const existingUser = await env.DB.prepare('SELECT * FROM users WHERE email = ? LIMIT 1').bind(email).first();
  if (existingUser && existingUser.is_blocked) {
    return errorResponse('This account has been blocked.', 403, request);
  }

  let effectiveRole = reqRole || 'user';
  if (existingUser && existingUser.role_slug) {
    effectiveRole = existingUser.role_slug;
    if (name && name !== existingUser.name) {
      await env.DB.prepare('UPDATE users SET name = ?, updated_at = ? WHERE email = ?').bind(name, now, email).run();
    }
  } else {
    await env.DB.prepare(
      'INSERT OR REPLACE INTO users (email, id, name, role_slug, is_blocked, updated_at) VALUES (?, ?, ?, ?, 0, ?)'
    ).bind(email, userId, name, effectiveRole, now).run();
  }

  const perms = await lookupRolePermissions(env.DB, effectiveRole);

  let sessToken = getSessionTokenFromRequest(request);
  let reuseValid = false;
  if (sessToken) {
    const prev = await env.DB.prepare('SELECT * FROM user_sessions WHERE token = ? LIMIT 1').bind(sessToken).first();
    if (prev && prev.email === email && Number(prev.expires_at) > Date.now() + 3600000) {
      reuseValid = true;
      await env.DB.prepare('UPDATE user_sessions SET name = ?, role_slug = ? WHERE token = ?')
        .bind(name, perms.slug, sessToken)
        .run();
    }
  }

  const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 14;
  if (!reuseValid) {
    sessToken = generateSecureSessionToken();
    await env.DB.prepare(
      'INSERT INTO user_sessions (token, user_id, email, name, role_slug, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).bind(sessToken, userId, email, name, perms.slug, expiresAt, now).run();
  }

  return jsonResponse(
    {
      ok: true,
      sessionToken: sessToken,
      user: { id: userId, email, name, role: perms.slug },
      permissions: perms
    },
    200,
    request,
    { 'Set-Cookie': buildSessionCookie(sessToken, request, false) }
  );
}

async function handleGetSession(request, env) {
  const actor = await resolveActor(request, env);
  if (!actor.authenticated) {
    return jsonResponse({ ok: true, authenticated: false, user: null, permissions: null }, 200, request);
  }
  return jsonResponse(
    { ok: true, authenticated: true, user: actor.user, permissions: actor.permissions },
    200,
    request
  );
}

async function handleDeleteSession(request, env) {
  const tok = getSessionTokenFromRequest(request);
  if (tok && env.DB) {
    try {
      await ensureSchema(env.DB);
      await env.DB.prepare('DELETE FROM user_sessions WHERE token = ?').bind(tok).run();
    } catch (_) {}
  }
  return jsonResponse({ ok: true, signedOut: true }, 200, request, {
    'Set-Cookie': buildSessionCookie('', request, true)
  });
}

async function handleListRoles(request, env) {
  if (!env.DB) {
    return jsonResponse({ ok: true, roles: DEFAULT_ROLE_DEFINITIONS.map(normalizeRoleRow) }, 200, request);
  }
  await ensureSchema(env.DB);
  const res = await env.DB.prepare('SELECT * FROM roles ORDER BY is_system DESC, created_at ASC, name ASC').all();
  const roles = (res.results || []).map(normalizeRoleRow);
  return jsonResponse({ ok: true, roles }, 200, request);
}

async function handleUpsertRole(request, env, slugParam = null) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  if (!p || typeof p !== 'object') return errorResponse('Invalid JSON payload.', 400, request);

  const name = String(p.name || '').trim().slice(0, 48);
  const slug = makeSlug(slugParam || p.slug || name, 'role').slice(0, 40);
  if (!slug || !name) return errorResponse('Role name is required.', 400, request);

  const existing = await env.DB.prepare('SELECT * FROM roles WHERE slug = ? LIMIT 1').bind(slug).first();
  if (slug === 'admin') {
    return await handleListRoles(request, env);
  }

  const canWrite = p.can_write ? 1 : 0;
  const canBooks = p.can_publish_books ? 1 : 0;
  const canComments = p.can_manage_comments ? 1 : 0;
  const canUsers = p.can_manage_users ? 1 : 0;
  const canDash = (p.can_access_dashboard || canWrite || canBooks || canComments || canUsers) ? 1 : 0;
  const canUpload = p.can_upload_media !== undefined
    ? (p.can_upload_media ? 1 : 0)
    : ((canWrite || canBooks || canDash) ? 1 : 0);
  const isSys = existing ? Number(existing.is_system || 0) : 0;

  await env.DB.prepare(`
    INSERT INTO roles (
      slug, name, can_write, can_publish_books, can_upload_media,
      can_manage_comments, can_manage_users, can_access_dashboard, is_system, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      name = excluded.name,
      can_write = excluded.can_write,
      can_publish_books = excluded.can_publish_books,
      can_upload_media = excluded.can_upload_media,
      can_manage_comments = excluded.can_manage_comments,
      can_manage_users = excluded.can_manage_users,
      can_access_dashboard = excluded.can_access_dashboard
  `).bind(
    slug, name, canWrite, canBooks, canUpload,
    canComments, canUsers, canDash, isSys, existing?.created_at || new Date().toISOString()
  ).run();

  return await handleListRoles(request, env);
}

async function handleDeleteRole(request, env, slugParam) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const slug = String(slugParam || '').trim().toLowerCase();
  const row = await env.DB.prepare('SELECT * FROM roles WHERE slug = ? LIMIT 1').bind(slug).first();
  if (!row) return await handleListRoles(request, env);
  if (row.is_system) return errorResponse('Core system roles cannot be deleted.', 400, request);

  await env.DB.batch([
    env.DB.prepare('UPDATE users SET role_slug = ? WHERE role_slug = ?').bind('user', slug),
    env.DB.prepare('UPDATE user_sessions SET role_slug = ? WHERE role_slug = ?').bind('user', slug),
    env.DB.prepare('DELETE FROM roles WHERE slug = ?').bind(slug)
  ]);

  return await handleListRoles(request, env);
}

async function handleSyncUserRole(request, env, rawEmail) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const email = decodeURIComponent(String(rawEmail || '')).trim().toLowerCase();
  const p = await request.json().catch(() => ({}));
  const roleSlug = makeSlug(p.role || 'user', 'user').slice(0, 40);
  const name = String(p.name || email.split('@')[0]).trim().slice(0, 100);
  const id = String(p.id || ('u-' + email)).trim().slice(0, 80);
  const blocked = p.is_blocked ? 1 : 0;
  const now = new Date().toISOString();

  await env.DB.batch([
    env.DB.prepare(`
      INSERT INTO users (email, id, name, role_slug, is_blocked, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(email) DO UPDATE SET
        name = excluded.name,
        role_slug = excluded.role_slug,
        is_blocked = excluded.is_blocked,
        updated_at = excluded.updated_at
    `).bind(email, id, name, roleSlug, blocked, now),
    env.DB.prepare('UPDATE user_sessions SET role_slug = ? WHERE email = ?').bind(roleSlug, email)
  ]);

  return jsonResponse({ ok: true, email, role: roleSlug, is_blocked: Boolean(blocked) }, 200, request);
}


/* ==========================================================================
   PUBLIC HOMEPAGE STATS ENDPOINT (GET /api/stats — REAL D1 COUNTS)
   ========================================================================== */
async function handlePublicStats(request, env) {
  let coursesCount = 6; // Default static catalog count on courses.html
  let writingsCount = 0;
  let booksCount = 0;

  if (env.DB) {
    try {
      await ensureSchema(env.DB);
      const [wRow, bRow] = await Promise.all([
        env.DB.prepare("SELECT COUNT(*) AS cnt FROM writings WHERE status = 'published'").first(),
        env.DB.prepare("SELECT COUNT(*) AS cnt FROM books WHERE status = 'published'").first()
      ]);
      writingsCount = Number(wRow && wRow.cnt) || 0;
      booksCount = Number(bRow && bRow.cnt) || 0;

      // Optional dynamic courses table support if added later in D1
      try {
        const cTbl = await env.DB.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'courses' LIMIT 1").first();
        if (cTbl) {
          const cRow = await env.DB.prepare("SELECT COUNT(*) AS cnt FROM courses WHERE status = 'published'").first();
          const cVal = Number(cRow && cRow.cnt);
          if (Number.isFinite(cVal) && cVal > 0) coursesCount = cVal;
        }
      } catch (_) {}
    } catch (_) {}
  }

  return jsonResponse(
    {
      ok: true,
      courses: coursesCount,
      writings: writingsCount,
      books: booksCount
    },
    200,
    request,
    { 'Cache-Control': 'public, max-age=30, stale-while-revalidate=120' }
  );
}

/* ==========================================================================
   MAIN WORKER ROUTER
   ========================================================================== */
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const lowerPath = pathname.toLowerCase();

    // Never expose Worker source, git/wrangler state, SQL schemas, or non-public docs
    if (lowerPath.endsWith('.sql') || BLOCKED_STATIC_PATHS.some((p) => lowerPath === p || lowerPath.startsWith(p))) {
      return new Response('Not Found', { status: 404 });
    }

    // Handle CORS preflight cleanly for API routes
    if (request.method === 'OPTIONS' && pathname.startsWith('/api/')) {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    try {
      // --- DYNAMIC SESSION & ROLE PERMISSIONS API ---
      if (pathname === '/api/auth/session') {
        if (request.method === 'POST') return await handleCreateOrSyncSession(request, env);
        if (request.method === 'GET') return await handleGetSession(request, env);
        if (request.method === 'DELETE') return await handleDeleteSession(request, env);
      }
      if (pathname === '/api/roles') {
        if (request.method === 'GET') return await handleListRoles(request, env);
        if (request.method === 'POST') return await handleUpsertRole(request, env, null);
      }
      const roleMatch = pathname.match(/^\/api\/roles\/([^/]+)$/);
      if (roleMatch) {
        const rSlug = decodeURIComponent(roleMatch[1]);
        if (request.method === 'PUT' || request.method === 'PATCH') return await handleUpsertRole(request, env, rSlug);
        if (request.method === 'DELETE') return await handleDeleteRole(request, env, rSlug);
      }
      const userRoleMatch = pathname.match(/^\/api\/users\/([^/]+)\/role$/);
      if (userRoleMatch && (request.method === 'PATCH' || request.method === 'PUT')) {
        return await handleSyncUserRole(request, env, userRoleMatch[1]);
      }

      // --- PUBLIC D1 COUNTS FOR HOMEPAGE CARD ---
      if (pathname === '/api/stats' && request.method === 'GET') {
        return await handlePublicStats(request, env);
      }

      // --- HEALTH CHECK ---
      if (pathname === '/api/health' && request.method === 'GET') {
        return jsonResponse(
          {
            ok: true,
            service: 'duburi-worker',
            bindings: {
              db: Boolean(env.DB),
              r2: Boolean(env.MEDIA_BUCKET),
              ai: Boolean(env.AI),
              assets: Boolean(env.ASSETS),
              adminTokenConfigured: Boolean(env.ADMIN_API_TOKEN)
            }
          },
          200,
          request
        );
      }

      // --- PUBLIC PODCAST & AUDIO STREAMING VIA /api/audio/* (R2 MEDIA_BUCKET) ---
      if ((pathname === '/api/audio' || pathname === '/api/audio/') && request.method === 'GET') {
        return await handleAudioList(request, env, url);
      }
      if (pathname.startsWith('/api/audio/') && (request.method === 'GET' || request.method === 'HEAD')) {
        return await handleAudioStream(request, env, pathname.slice('/api/audio/'.length));
      }

      // --- R2 MEDIA STREAMING ---
      if (pathname.startsWith('/media/') && (request.method === 'GET' || request.method === 'HEAD')) {
        return await handleMediaServe(request, env, pathname.slice('/media/'.length));
      }

      // --- R2 MEDIA UPLOAD / DELETE ---
      if (pathname === '/api/media/upload' && request.method === 'POST') {
        return await handleMediaUpload(request, env);
      }
      if (pathname.startsWith('/api/media/') && request.method === 'DELETE') {
        return await handleMediaDelete(request, env, pathname.slice('/api/media/'.length));
      }

      // --- D1 WRITINGS API ---
      if (pathname === '/api/writings' && request.method === 'GET') {
        return await handleListWritings(request, env, url);
      }
      if (pathname === '/api/writings' && request.method === 'POST') {
        return await handleUpsertWriting(request, env, null);
      }

      const reactMatch = pathname.match(/^\/api\/writings\/([^/]+)\/react$/);
      if (reactMatch && request.method === 'POST') {
        return await handleReactWriting(request, env, decodeURIComponent(reactMatch[1]));
      }

      const writingMatch = pathname.match(/^\/api\/writings\/([^/]+)$/);
      if (writingMatch) {
        const key = decodeURIComponent(writingMatch[1]);
        if (request.method === 'GET') return await handleGetWriting(request, env, key);
        if (request.method === 'PATCH' || request.method === 'PUT') {
          return await handleUpsertWriting(request, env, key);
        }
        if (request.method === 'DELETE') return await handleDeleteWriting(request, env, key);
      }

      // --- D1 COMMENTS API ---
      if (pathname === '/api/comments' && request.method === 'GET') {
        return await handleListComments(request, env, url);
      }
      if (pathname === '/api/comments' && request.method === 'POST') {
        return await handleCreateComment(request, env);
      }
      const commentMatch = pathname.match(/^\/api\/comments\/([^/]+)$/);
      if (commentMatch && request.method === 'DELETE') {
        return await handleDeleteComment(request, env, decodeURIComponent(commentMatch[1]));
      }

      // --- D1 BOOKS & MANUAL PAGES API ---
      if (pathname === '/api/books' && request.method === 'GET') {
        return await handleListBooks(request, env, url);
      }
      if (pathname === '/api/books' && request.method === 'POST') {
        return await handleUpsertBook(request, env, null);
      }
      const bookMatch = pathname.match(/^\/api\/books\/([^/]+)$/);
      if (bookMatch) {
        const key = decodeURIComponent(bookMatch[1]);
        if (request.method === 'GET') return await handleGetBook(request, env, key);
        if (request.method === 'PUT' || request.method === 'PATCH') {
          return await handleUpsertBook(request, env, key);
        }
        if (request.method === 'DELETE') return await handleDeleteBook(request, env, key);
      }

      // Clean reader route: /books/:slug -> serves full-screen book.html
      if (pathname.match(/^\/books\/[^/]+\/?$/) && (request.method === 'GET' || request.method === 'HEAD') && env.ASSETS) {
        const bookAssetUrl = new URL('/book.html', url.origin);
        return await env.ASSETS.fetch(new Request(bookAssetUrl.toString(), request));
      }

      // --- D1 CUSTOM CATEGORIES API (WRITINGS & BOOKS) ---
      if (pathname === '/api/categories' && request.method === 'GET') {
        return await handleListCategories(request, env);
      }
      if (pathname === '/api/categories' && request.method === 'POST') {
        return await handleAddCategory(request, env);
      }
      if (pathname === '/api/categories' && request.method === 'DELETE') {
        return await handleDeleteCategory(request, env, url);
      }

      // --- D1 OPEN-ENDED QUIZ SUBMISSIONS API ---
      if (pathname === '/api/quiz-submissions' && request.method === 'GET') {
        return await handleListQuizSubmissions(request, env);
      }
      if (pathname === '/api/quiz-submissions' && request.method === 'POST') {
        return await handleCreateQuizSubmission(request, env);
      }
      const qSubMatch = pathname.match(/^\/api\/quiz-submissions\/([^/]+)$/);
      if (qSubMatch) {
        const sid = decodeURIComponent(qSubMatch[1]);
        if (request.method === 'PATCH') return await handleUpdateQuizSubmission(request, env, sid);
        if (request.method === 'DELETE') return await handleDeleteQuizSubmission(request, env, sid);
      }

      // --- WORKERS AI API ---
      if (pathname === '/api/ai/tts' && request.method === 'POST') {
        return await handleAiTts(request, env);
      }
      if (pathname === '/api/ai/excerpt' && request.method === 'POST') {
        return await handleAiExcerpt(request, env);
      }

      // Unknown /api/* route -> clean JSON 404
      if (pathname.startsWith('/api/')) {
        return errorResponse('API endpoint not found.', 404, request);
      }

      // --- SERVE STATIC WEBSITE ASSETS ---
      if (env.ASSETS) {
        return await env.ASSETS.fetch(request);
      }
      return new Response('Static assets binding (ASSETS) not configured.', { status: 500 });
    } catch (err) {
      return errorResponse(err && err.message ? err.message : 'Internal server error.', 500, request);
    }
  }
};
