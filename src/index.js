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
  'image/webp': 'webp'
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
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Token, X-Duburi-Session, X-Duburi-User-Email, X-Duburi-User-Role, X-Duburi-Guest-Token',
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
            gender: String((userRow && userRow.gender) || sessRow.gender || '').trim().toLowerCase(),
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
    let userGender = '';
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
          if (userRow.gender) userGender = String(userRow.gender).trim().toLowerCase();
        }
      } catch (_) {}
    }
    const perms = await lookupRolePermissions(env.DB, effectiveRole);
    return {
      authenticated: true,
      source: 'user_header',
      user: { id: 'hdr-' + hdrEmail, email: hdrEmail, name: userName, gender: userGender, role: perms.slug },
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
      is_guest INTEGER NOT NULL DEFAULT 0,
      guest_token TEXT NOT NULL DEFAULT '',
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
      back_cover_url TEXT NOT NULL DEFAULT '',
      cover_title TEXT NOT NULL DEFAULT '',
      cover_subtitle TEXT NOT NULL DEFAULT '',
      cover_author TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Reflections',
      formatting TEXT NOT NULL DEFAULT '',
      chapters TEXT NOT NULL DEFAULT '[]',
      audio_chapters TEXT NOT NULL DEFAULT '[]',
      featured INTEGER NOT NULL DEFAULT 0,
      access_type TEXT NOT NULL DEFAULT 'free',
      price TEXT NOT NULL DEFAULT '',
      price_usd TEXT NOT NULL DEFAULT '',
      product_code TEXT NOT NULL DEFAULT '',
      preview_pages INTEGER NOT NULL DEFAULT 2,
      language_mode TEXT NOT NULL DEFAULT '',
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
    `CREATE TABLE IF NOT EXISTS book_chapters (
      id TEXT PRIMARY KEY,
      book_id TEXT NOT NULL,
      chapter_number INTEGER NOT NULL,
      title_en TEXT NOT NULL DEFAULT '',
      title_bn TEXT NOT NULL DEFAULT '',
      content_en TEXT NOT NULL DEFAULT '',
      content_bn TEXT NOT NULL DEFAULT '',
      audio_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
    )`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_book_chapters_order ON book_chapters(book_id, chapter_number)`,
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
      gender TEXT NOT NULL DEFAULT '',
      role_slug TEXT NOT NULL DEFAULT 'user',
      is_blocked INTEGER NOT NULL DEFAULT 0,
      password_hash TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS user_sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      email TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT '',
      gender TEXT NOT NULL DEFAULT '',
      role_slug TEXT NOT NULL DEFAULT 'user',
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_user_sessions_email ON user_sessions(email)`,
    `CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      product_code TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      bn_subtitle TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'ready',
      badge_label TEXT NOT NULL DEFAULT 'Course Series',
      episodes_label TEXT NOT NULL DEFAULT 'Video Series',
      video_count INTEGER NOT NULL DEFAULT 0,
      duration TEXT NOT NULL DEFAULT '',
      language TEXT NOT NULL DEFAULT 'Bengali & English',
      instructor TEXT NOT NULL DEFAULT 'Duburi',
      details TEXT NOT NULL DEFAULT '',
      what_you_learn TEXT NOT NULL DEFAULT '[]',
      curriculum TEXT NOT NULL DEFAULT '[]',
      preview_youtube_url TEXT NOT NULL DEFAULT '',
      delivery_note TEXT NOT NULL DEFAULT 'Private Telegram Channel',
      access_type TEXT NOT NULL DEFAULT 'free',
      price TEXT NOT NULL DEFAULT '',
      access_url TEXT NOT NULL DEFAULT '',
      cover_url TEXT NOT NULL DEFAULT 'assets/img/illus-course-cover.webp',
      gender_restriction TEXT NOT NULL DEFAULT 'all',
      access_level TEXT NOT NULL DEFAULT 'public',
      allowed_users TEXT NOT NULL DEFAULT '[]',
      featured INTEGER NOT NULL DEFAULT 1,
      is_compact INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'published',
      sort_order INTEGER NOT NULL DEFAULT 10,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_courses_status_order ON courses(status, sort_order ASC, created_at DESC)`,
    `CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_email TEXT NOT NULL DEFAULT '',
      user_name TEXT NOT NULL DEFAULT '',
      sender_role TEXT NOT NULL DEFAULT 'user',
      sender_name TEXT NOT NULL DEFAULT '',
      message_type TEXT NOT NULL DEFAULT 'text',
      body TEXT NOT NULL DEFAULT '',
      payload TEXT NOT NULL DEFAULT '{}',
      is_read_by_user INTEGER NOT NULL DEFAULT 1,
      is_read_by_admin INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_messages_user_id ON messages(user_id, created_at ASC)`,
    `CREATE INDEX IF NOT EXISTS idx_messages_unread_admin ON messages(is_read_by_admin, created_at DESC)`,
    `CREATE INDEX IF NOT EXISTS idx_messages_user_unread ON messages(user_id, is_read_by_user)`,
    `CREATE TABLE IF NOT EXISTS user_access (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_email TEXT NOT NULL,
      item_type TEXT NOT NULL,
      item_id TEXT NOT NULL,
      item_title TEXT NOT NULL DEFAULT '',
      product_code TEXT NOT NULL DEFAULT '',
      granted_by TEXT NOT NULL DEFAULT '',
      granted_at TEXT NOT NULL,
      UNIQUE(user_email, item_type, item_id)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_user_access_email ON user_access(user_email, item_type)`,
    `CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_email TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'general',
      title TEXT NOT NULL,
      body TEXT NOT NULL DEFAULT '',
      href TEXT NOT NULL DEFAULT 'messages.html',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_email, is_read, created_at DESC)`,
    `CREATE TABLE IF NOT EXISTS series_follows (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_email TEXT NOT NULL DEFAULT '',
      series_slug TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(user_id, series_slug)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_series_follows_slug ON series_follows(series_slug)`,
    `CREATE INDEX IF NOT EXISTS idx_series_follows_user ON series_follows(user_id)`,
    `CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    )`
  ];

  await db.batch(statements.map((sql) => db.prepare(sql)));
  const migrations = [
    `ALTER TABLE books ADD COLUMN back_cover_url TEXT NOT NULL DEFAULT ''`,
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
    `ALTER TABLE books ADD COLUMN access_type TEXT NOT NULL DEFAULT 'free'`,
    `ALTER TABLE books ADD COLUMN price TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN product_code TEXT NOT NULL DEFAULT ''`,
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
    `ALTER TABLE book_pages ADD COLUMN full_image_scale INTEGER NOT NULL DEFAULT 100`,
    `ALTER TABLE users ADD COLUMN gender TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE user_sessions ADD COLUMN gender TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE courses ADD COLUMN video_count INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE courses ADD COLUMN duration TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE courses ADD COLUMN language TEXT NOT NULL DEFAULT 'Bengali & English'`,
    `ALTER TABLE courses ADD COLUMN instructor TEXT NOT NULL DEFAULT 'Duburi'`,
    `ALTER TABLE courses ADD COLUMN details TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE courses ADD COLUMN what_you_learn TEXT NOT NULL DEFAULT '[]'`,
    `ALTER TABLE courses ADD COLUMN curriculum TEXT NOT NULL DEFAULT '[]'`,
    `ALTER TABLE courses ADD COLUMN preview_youtube_url TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE courses ADD COLUMN gender_restriction TEXT NOT NULL DEFAULT 'all'`,
    `ALTER TABLE courses ADD COLUMN access_level TEXT NOT NULL DEFAULT 'public'`,
    `ALTER TABLE courses ADD COLUMN allowed_users TEXT NOT NULL DEFAULT '[]'`,
    `ALTER TABLE courses ADD COLUMN featured INTEGER NOT NULL DEFAULT 1`,
    `ALTER TABLE messages ADD COLUMN is_guest INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE messages ADD COLUMN guest_token TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN preview_pages INTEGER NOT NULL DEFAULT 2`,
    `ALTER TABLE books ADD COLUMN language_mode TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN price_usd TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE users ADD COLUMN password_hash TEXT NOT NULL DEFAULT ''`
  ];
  const SCHEMA_VER = 'v126';
  let currentVer = '';
  try {
    const vRow = await db.prepare("SELECT value FROM site_settings WHERE key = 'schema_version' LIMIT 1").first();
    currentVer = vRow ? String(vRow.value || '') : '';
  } catch (_) {}

  if (currentVer !== SCHEMA_VER) {
    for (const mSql of migrations) {
      try { await db.prepare(mSql).run(); } catch (_) {}
    }
    await seedDefaultRolesIfEmpty(db);
    await seedDummyBookIfEmpty(db);
    await seedDefaultCoursesIfEmpty(db);
    await backfillMissingProductCodes(db);
    try {
      await db.prepare(
        "INSERT INTO site_settings (key, value, updated_at) VALUES ('schema_version', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"
      ).bind(SCHEMA_VER, new Date().toISOString()).run();
    } catch (_) {}
  }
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
    access_type: row.access_type === 'premium' ? 'premium' : 'free',
    price: row.price != null ? String(row.price) : '',
    product_code: row.product_code || '',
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
  const cacheHdr = includeDrafts ? { 'Cache-Control': 'private, no-store' } : { 'Cache-Control': 'public, max-age=20, stale-while-revalidate=90' };
  return jsonResponse({ ok: true, writings: items }, 200, request, cacheHdr);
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

  // Notify every follower of this series when a new part is published (or transitions draft -> published)
  const wasPublishedBefore = Boolean(existing && String(existing.status || '').toLowerCase() === 'published');
  if (status === 'published' && !wasPublishedBefore && seriesSlug) {
    try {
      const fRes = await env.DB.prepare(
        'SELECT DISTINCT user_id, user_email FROM series_follows WHERE series_slug = ?'
      ).bind(seriesSlug).all();
      const followers = fRes.results || [];
      if (followers.length > 0) {
        const partPrefix = seriesPart ? ('Part ' + seriesPart + ': ') : '';
        const nTitle = 'New part in ' + (seriesName || seriesSlug);
        const nBody = (partPrefix + title).slice(0, 180);
        const nHref = 'writing.html?slug=' + encodeURIComponent(slug);
        const nStmts = [];
        const seenEmails = new Set();
        followers.forEach((fRow, idx) => {
          const fEmail = String(fRow.user_email || fRow.user_id || '').trim().toLowerCase();
          if (!fEmail || !fEmail.includes('@') || seenEmails.has(fEmail)) return;
          seenEmails.add(fEmail);
          const nId = 'ntf-' + Date.now().toString(36) + '-' + idx + '-' + Math.random().toString(36).slice(2, 6);
          nStmts.push(
            env.DB.prepare(`
              INSERT INTO notifications (id, user_id, user_email, type, title, body, href, is_read, created_at)
              VALUES (?, ?, ?, 'series_new_part', ?, ?, ?, 0, ?)
            `).bind(nId, fEmail, fEmail, nTitle, nBody, nHref, now)
          );
        });
        for (let i = 0; i < nStmts.length; i += 50) {
          await env.DB.batch(nStmts.slice(i, i + 50));
        }
      }
    } catch (_) {}
  }

  if (existing && env.MEDIA_BUCKET) {
    try {
      const oldKeys = extractMediaKeysFromWritingRow(existing);
      const newKeys = extractMediaKeysFromWritingRow(saved);
      const removed = Array.from(oldKeys).filter((k) => !newKeys.has(k));
      if (removed.length) {
        const activeOther = await collectAllActiveD1MediaKeys(env.DB);
        await deleteR2KeysSafely(env.MEDIA_BUCKET, removed, activeOther);
      }
    } catch (_) {}
  }
  return jsonResponse({ ok: true, writing: hydrateWritingRow(saved) }, existing ? 200 : 201, request);
}

async function handleDeleteWriting(request, env, id) {
  const auth = await requireAdmin(request, env);
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const existing = await env.DB.prepare('SELECT * FROM writings WHERE id = ?').bind(id).first();
  await env.DB.prepare('DELETE FROM writings WHERE id = ?').bind(id).run();
  await env.DB.prepare('DELETE FROM comments WHERE writing_id = ?').bind(id).run();

  if (existing && env.MEDIA_BUCKET) {
    try {
      const oldKeys = extractMediaKeysFromWritingRow(existing);
      if (oldKeys.size) {
        const activeOther = await collectAllActiveD1MediaKeys(env.DB);
        await deleteR2KeysSafely(env.MEDIA_BUCKET, oldKeys, activeOther);
      }
    } catch (_) {}
  }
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

  try {
    const wTitleClean = String(payload.writing_title || 'a writing').trim();
    if (parentId && canModerate) {
      const rootRow = await env.DB.prepare('SELECT author_email, writing_slug, writing_title FROM comments WHERE id = ? LIMIT 1').bind(rootId).first();
      const targetEmail = rootRow && rootRow.author_email ? String(rootRow.author_email).trim().toLowerCase() : '';
      const targetSlug = (rootRow && rootRow.writing_slug) || writingSlug;
      if (targetEmail && targetSlug) {
        const nId = 'ntf-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
        const href = 'writing.html?slug=' + encodeURIComponent(targetSlug) + '#writing-comments-section';
        await env.DB.prepare(`
          INSERT INTO notifications (id, user_id, user_email, type, title, body, href, is_read, created_at)
          VALUES (?, ?, ?, 'comment_reply', ?, ?, ?, 0, ?)
        `).bind(
          nId, targetEmail, targetEmail,
          'Duburi Admin replied to your comment',
          'On "' + ((rootRow && rootRow.writing_title) || wTitleClean) + '": ' + body.slice(0, 140),
          href,
          now
        ).run();
      }
    } else if (!canModerate) {
      const aNotifId = 'ntf-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
      await env.DB.prepare(`
        INSERT INTO notifications (id, user_id, user_email, type, title, body, href, is_read, created_at)
        VALUES (?, '__admin__', '__admin__', 'user_comment', ?, ?, ?, 0, ?)
      `).bind(
        aNotifId,
        'New comment from ' + authorName,
        'On "' + wTitleClean + '": ' + body.slice(0, 140),
        'admin.html?view=comments',
        now
      ).run();
    }
  } catch (_) {}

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
      'Unsupported file type. Only AVIF (.avif) and WebP (.webp) images and MP3/M4A/AAC/OGG/WAV/WebM/FLAC audio are allowed.',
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

  const cleanKey = normalizeValidMediaKey(key);
  if (!cleanKey) {
    return errorResponse('Invalid media key or restricted folder.', 400, request);
  }

  const activeRefs = env.DB ? await collectAllActiveD1MediaKeys(env.DB) : new Set();
  if (activeRefs.has(cleanKey)) {
    return jsonResponse({ ok: true, deleted: null, skippedReferenced: [cleanKey] }, 200, request);
  }

  await env.MEDIA_BUCKET.delete(cleanKey);
  return jsonResponse({ ok: true, deleted: cleanKey }, 200, request);
}

/* ==========================================================================
   AUTOMATIC R2 MEDIA CLEANUP HELPERS (VALID FOLDERS + D1 REF CHECK + BATCH)
   ========================================================================== */
const VALID_MEDIA_DELETE_FOLDERS = ['audio/', 'writings/', 'covers/', 'books/', 'courses/', 'avatars/'];

function normalizeValidMediaKey(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let s = raw.trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) {
    try { s = new URL(s).pathname; } catch (_) { return ''; }
  }
  s = s.split('?')[0].split('#')[0];
  s = s.replace(/^\/+/, '');
  if (s.startsWith('media/')) s = s.slice('media/'.length);
  else if (s.startsWith('api/audio/')) s = s.slice('api/audio/'.length);
  s = s.replace(/^\/+/, '');
  try { s = decodeURIComponent(s); } catch (_) { return ''; }
  s = s.replace(/^\/+/, '');
  if (!s || s.includes('..') || s.includes('\\')) return '';
  if (!VALID_MEDIA_DELETE_FOLDERS.some((prefix) => s.startsWith(prefix))) return '';
  return s;
}

function extractMediaKeysFromText(text, outSet) {
  const s = String(text || '');
  if (!s.includes('/media/')) return;
  const re = /\/media\/([^\s"'()<>`]+)/g;
  let m;
  while ((m = re.exec(s)) !== null) {
    const k = normalizeValidMediaKey('/media/' + m[1]);
    if (k) outSet.add(k);
  }
}

function extractMediaKeysFromWritingRow(row) {
  const keys = new Set();
  if (!row || typeof row !== 'object') return keys;
  [row.cover_image, row.audio_url, row.alt_audio_url].forEach((u) => {
    const k = normalizeValidMediaKey(u);
    if (k) keys.add(k);
  });
  const inlineObj = parseJsonSafe(row.inline_images, {});
  if (inlineObj && typeof inlineObj === 'object') {
    Object.values(inlineObj).forEach((u) => {
      const k = normalizeValidMediaKey(u);
      if (k) keys.add(k);
    });
  }
  extractMediaKeysFromText(row.body, keys);
  extractMediaKeysFromText(row.alt_body, keys);
  return keys;
}

function extractMediaKeysFromBookRows(bookRow, pageRows, chapterRows) {
  const keys = new Set();
  if (bookRow && typeof bookRow === 'object') {
    [bookRow.cover_url, bookRow.back_cover_url].forEach((u) => {
      const k = normalizeValidMediaKey(u);
      if (k) keys.add(k);
    });
    const audioChs = parseJsonSafe(bookRow.audio_chapters, []);
    if (Array.isArray(audioChs)) {
      audioChs.forEach((ch) => {
        const k = normalizeValidMediaKey(ch && ch.audio_url);
        if (k) keys.add(k);
      });
    }
  }
  if (Array.isArray(pageRows)) {
    pageRows.forEach((pg) => {
      if (!pg || typeof pg !== 'object') return;
      [pg.full_image_url, pg.audio_url].forEach((u) => {
        const k = normalizeValidMediaKey(u);
        if (k) keys.add(k);
      });
      extractMediaKeysFromText(pg.content_en, keys);
      extractMediaKeysFromText(pg.content_bn, keys);
    });
  }
  if (Array.isArray(chapterRows)) {
    chapterRows.forEach((ch) => {
      if (!ch || typeof ch !== 'object') return;
      const ak = normalizeValidMediaKey(ch.audio_url);
      if (ak) keys.add(ak);
      extractMediaKeysFromText(ch.content_en, keys);
      extractMediaKeysFromText(ch.content_bn, keys);
    });
  }
  return keys;
}

async function collectAllActiveD1MediaKeys(db, opts = {}) {
  const active = new Set();
  if (!db) return active;
  await ensureSchema(db);
  const exW = String(opts.excludeWritingId || '').trim();
  const exB = String(opts.excludeBookId || '').trim();

  try {
    const wRes = await db.prepare(
      'SELECT id, cover_image, inline_images, audio_url, alt_audio_url, body, alt_body FROM writings'
    ).all();
    const wRows = wRes.results || [];
    for (const row of wRows) {
      if (exW && row.id === exW) continue;
      extractMediaKeysFromWritingRow(row).forEach((k) => active.add(k));
    }
  } catch (_) {}

  try {
    const bRes = await db.prepare('SELECT id, cover_url, back_cover_url, audio_chapters FROM books').all();
    const bRows = bRes.results || [];
    for (const row of bRows) {
      if (exB && row.id === exB) continue;
      extractMediaKeysFromBookRows(row, []).forEach((k) => active.add(k));
    }
  } catch (_) {}

  const exC = String(opts.excludeCourseId || '').trim();
  try {
    const pRes = await db.prepare(
      'SELECT book_id, full_image_url, audio_url, content_en, content_bn FROM book_pages'
    ).all();
    const pRows = pRes.results || [];
    for (const row of pRows) {
      if (exB && row.book_id === exB) continue;
      extractMediaKeysFromBookRows(null, [row]).forEach((k) => active.add(k));
    }
  } catch (_) {}

  try {
    const chRes = await db.prepare(
      'SELECT book_id, audio_url, content_en, content_bn FROM book_chapters'
    ).all();
    const chRows = chRes.results || [];
    for (const row of chRows) {
      if (exB && row.book_id === exB) continue;
      extractMediaKeysFromBookRows(null, [], [row]).forEach((k) => active.add(k));
    }
  } catch (_) {}

  try {
    const cRes = await db.prepare('SELECT id, cover_url FROM courses').all();
    const cRows = cRes.results || [];
    for (const row of cRows) {
      if (exC && row.id === exC) continue;
      const k = normalizeValidMediaKey(row && row.cover_url);
      if (k) active.add(k);
    }
  } catch (_) {}

  return active;
}

async function deleteR2KeysSafely(bucket, candidateKeys, activeRefSet = null) {
  if (!bucket) return [];
  const unique = [];
  const seen = new Set();
  const srcList = candidateKeys || [];
  for (const raw of srcList) {
    const k = normalizeValidMediaKey(raw);
    if (!k || seen.has(k)) continue;
    if (activeRefSet && activeRefSet.has(k)) continue;
    seen.add(k);
    unique.push(k);
  }
  if (!unique.length) return [];

  for (let i = 0; i < unique.length; i += 1000) {
    const chunk = unique.slice(i, i + 1000);
    try {
      await bucket.delete(chunk.length === 1 ? chunk[0] : chunk);
    } catch (_) {
      for (const k of chunk) {
        try { await bucket.delete(k); } catch (__) {}
      }
    }
  }
  return unique;
}

async function handleMediaDeleteBatch(request, env) {
  const auth = await requirePermission(request, env, 'upload');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.MEDIA_BUCKET) return errorResponse('R2 bucket binding (MEDIA_BUCKET) is not connected.', 503, request);

  const payload = await request.json().catch(() => null);
  if (!payload || typeof payload !== 'object') {
    return errorResponse('Invalid JSON payload.', 400, request);
  }

  const rawList = [];
  if (payload.url) rawList.push(payload.url);
  if (payload.key) rawList.push(payload.key);
  if (Array.isArray(payload.urls)) rawList.push(...payload.urls);
  if (Array.isArray(payload.keys)) rawList.push(...payload.keys);

  const validKeys = [];
  const rejected = [];
  rawList.forEach((item) => {
    const k = normalizeValidMediaKey(String(item || ''));
    if (k) validKeys.push(k);
    else if (item) rejected.push(String(item));
  });

  if (!validKeys.length) {
    return jsonResponse({ ok: true, deleted: [], skippedReferenced: [], rejected }, 200, request);
  }

  const activeRefs = env.DB
    ? await collectAllActiveD1MediaKeys(env.DB, {
        excludeWritingId: payload.excludeWritingId || '',
        excludeBookId: payload.excludeBookId || ''
      })
    : new Set();

  const skippedReferenced = validKeys.filter((k) => activeRefs.has(k));
  const deleted = await deleteR2KeysSafely(env.MEDIA_BUCKET, validKeys, activeRefs);

  return jsonResponse(
    { ok: true, deleted, skippedReferenced, rejected },
    200,
    request
  );
}

async function handleMediaCleanupOrphans(request, env) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.MEDIA_BUCKET) return errorResponse('R2 bucket binding (MEDIA_BUCKET) is not connected.', 503, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);

  const activeKeys = await collectAllActiveD1MediaKeys(env.DB);
  const orphanKeys = [];
  let scannedCount = 0;
  let freedBytes = 0;
  let cursor = undefined;
  let guardLoops = 0;

  while (guardLoops < 100) {
    guardLoops++;
    const listOpts = { limit: 1000 };
    if (cursor) listOpts.cursor = cursor;
    const listed = await env.MEDIA_BUCKET.list(listOpts);
    const objs = listed.objects || [];
    for (const obj of objs) {
      const k = normalizeValidMediaKey(obj.key || '');
      if (!k) continue;
      scannedCount++;
      if (!activeKeys.has(k)) {
        orphanKeys.push(k);
        freedBytes += Number(obj.size) || 0;
      }
    }
    if (!listed.truncated || !listed.cursor) break;
    cursor = listed.cursor;
  }

  const deleted = await deleteR2KeysSafely(env.MEDIA_BUCKET, orphanKeys, null);
  const freedMB = Number((freedBytes / (1024 * 1024)).toFixed(2));

  return jsonResponse(
    {
      ok: true,
      scannedCount,
      activeCount: activeKeys.size,
      deletedCount: deleted.length,
      freedBytes,
      freedMB
    },
    200,
    request
  );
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
function resolveBookLanguageMeta(row, hasPageEnOpt, hasPageBnOpt) {
  const rawMode = String((row && row.language_mode) || '').trim().toLowerCase();
  if (rawMode === 'bn') return { language_mode: 'bn', has_en: false, has_bn: true };
  if (rawMode === 'en') return { language_mode: 'en', has_en: true, has_bn: false };
  if (rawMode === 'bilingual') return { language_mode: 'bilingual', has_en: true, has_bn: true };

  const hasPageEn = hasPageEnOpt !== undefined ? Boolean(hasPageEnOpt) : Boolean(row && row.has_page_en);
  const hasPageBn = hasPageBnOpt !== undefined ? Boolean(hasPageBnOpt) : Boolean(row && row.has_page_bn);
  if (hasPageEn || hasPageBn) {
    return {
      language_mode: (hasPageEn && hasPageBn) ? 'bilingual' : (hasPageBn ? 'bn' : 'en'),
      has_en: hasPageEn,
      has_bn: hasPageBn
    };
  }
  const tEn = String((row && row.title_en) || '').trim();
  const tBn = String((row && row.title_bn) || '').trim();
  const isDupBanglaInEn = Boolean(tEn && tBn && tEn === tBn && /[\u0980-\u09FF]/.test(tEn));
  const enTitleValid = Boolean(tEn) && !isDupBanglaInEn && !/[\u0980-\u09FF]/.test(tEn);
  const bnTitleValid = Boolean(tBn) || /[\u0980-\u09FF]/.test(tEn);
  const hEn = enTitleValid || (!bnTitleValid);
  const hBn = bnTitleValid;
  return {
    language_mode: (hEn && hBn) ? 'bilingual' : (hBn ? 'bn' : 'en'),
    has_en: hEn,
    has_bn: hBn
  };
}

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
    back_cover_url: row.back_cover_url || '',
    cover_title: row.cover_title != null ? String(row.cover_title) : '',
    cover_subtitle: row.cover_subtitle != null ? String(row.cover_subtitle) : '',
    cover_author: row.cover_author != null ? String(row.cover_author) : '',
    category: row.category || 'Reflections',
    formatting: parseJsonSafe(row.formatting, null),
    chapters: parseJsonSafe(row.chapters, []),
    audio_chapters: parseJsonSafe(row.audio_chapters, []),
    featured: Boolean(row.featured),
    access_type: row.access_type === 'premium' ? 'premium' : 'free',
    price: row.price || '',
    price_usd: row.price_usd || '',
    product_code: row.product_code || '',
    preview_pages: Math.max(1, Math.min(500, parseInt(row.preview_pages, 10) || 2)),
    access_level: row.access_level === 'private' ? 'private' : 'members',
    allowed_users: parseJsonSafe(row.allowed_users, []),
    status: row.status === 'draft' ? 'draft' : 'published',
    created_at: row.created_at || '',
    page_count: row.page_count != null ? Number(row.page_count) : undefined,
    chapter_count: row.chapter_count != null ? Number(row.chapter_count) : undefined,
    language_mode: resolveBookLanguageMeta(row).language_mode,
    has_en: resolveBookLanguageMeta(row).has_en,
    has_bn: resolveBookLanguageMeta(row).has_bn
  };
}

function formatBookPricePair(priceBdt, priceUsd) {
  const bdt = String(priceBdt || '').trim();
  const rawUsd = String(priceUsd || '').trim();
  const usd = rawUsd ? (/^[$€£]/.test(rawUsd) || /usd/i.test(rawUsd) ? rawUsd : ('$' + rawUsd)) : '';
  const parts = [];
  if (bdt) parts.push(bdt);
  if (usd) parts.push(usd);
  return parts.join(' · ');
}

function hydrateBookChapterRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    book_id: row.book_id,
    chapter_number: Number(row.chapter_number) || 1,
    title_en: row.title_en || '',
    title_bn: row.title_bn || '',
    content_en: row.content_en || '',
    content_bn: row.content_bn || '',
    audio_url: row.audio_url || '',
    created_at: row.created_at || ''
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
  const bookListCols = `b.*,
    (SELECT COUNT(*) FROM book_pages p WHERE p.book_id = b.id) AS page_count,
    (SELECT COUNT(*) FROM book_chapters c WHERE c.book_id = b.id) AS chapter_count,
    (CASE WHEN EXISTS(SELECT 1 FROM book_pages p WHERE p.book_id = b.id AND trim(p.content_en) != '') OR EXISTS(SELECT 1 FROM book_chapters c WHERE c.book_id = b.id AND trim(c.content_en) != '') THEN 1 ELSE 0 END) AS has_page_en,
    (CASE WHEN EXISTS(SELECT 1 FROM book_pages p WHERE p.book_id = b.id AND trim(p.content_bn) != '') OR EXISTS(SELECT 1 FROM book_chapters c WHERE c.book_id = b.id AND trim(c.content_bn) != '') THEN 1 ELSE 0 END) AS has_page_bn`;
  const sql = includeDrafts
    ? `SELECT ${bookListCols} FROM books b ORDER BY b.created_at DESC`
    : `SELECT ${bookListCols} FROM books b WHERE b.status = 'published' ORDER BY b.created_at DESC`;

  const res = await env.DB.prepare(sql).all();
  const books = (res.results || []).map(hydrateBookRow);
  const cacheHdr = includeDrafts ? { 'Cache-Control': 'private, no-store' } : { 'Cache-Control': 'public, max-age=20, stale-while-revalidate=90' };
  return jsonResponse({ ok: true, books }, 200, request, cacheHdr);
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

  const [pagesRes, chaptersRes] = await Promise.all([
    env.DB.prepare('SELECT * FROM book_pages WHERE book_id = ? ORDER BY page_number ASC').bind(row.id).all(),
    env.DB.prepare('SELECT * FROM book_chapters WHERE book_id = ? ORDER BY chapter_number ASC').bind(row.id).all()
  ]);

  const allPages = (pagesRes.results || []).map(hydrateBookPageRow);
  const allChapters = (chaptersRes.results || []).map(hydrateBookChapterRow);
  const hasPageEn = allPages.some((p) => Boolean(p && String(p.content_en || '').trim())) ||
    allChapters.some((ch) => Boolean(ch && String(ch.content_en || '').trim()));
  const hasPageBn = allPages.some((p) => Boolean(p && String(p.content_bn || '').trim())) ||
    allChapters.some((ch) => Boolean(ch && String(ch.content_bn || '').trim()));
  const book = hydrateBookRow(row);
  const langMeta = resolveBookLanguageMeta(row, hasPageEn, hasPageBn);
  book.language_mode = langMeta.language_mode;
  book.has_en = langMeta.has_en;
  book.has_bn = langMeta.has_bn;
  book.page_count = allPages.length;

  book.chapter_count = allChapters.length;
  let isPreviewOnly = false;
  let pagesOut = allPages;
  let chaptersOut = allChapters;
  if (book.access_type === 'premium' && !allowDraft) {
    const actor = await resolveActor(request, env);
    let unlocked = Boolean(actor.authenticated && actorHasPermission(actor, 'write'));
    if (!unlocked && actor.authenticated && actor.user && actor.user.email) {
      const uaRow = await env.DB.prepare(
        "SELECT id FROM user_access WHERE user_email = ? AND item_type = 'book' AND item_id = ? LIMIT 1"
      ).bind(String(actor.user.email).trim().toLowerCase(), book.id).first();
      if (uaRow) unlocked = true;
    }
    if (!unlocked) {
      isPreviewOnly = true;
      const cfgPreview = Math.max(1, Math.min(500, parseInt(book.preview_pages, 10) || 2));
      const previewLimit = Math.min(cfgPreview, Math.max(1, allPages.length));
      pagesOut = allPages.slice(0, previewLimit);
      if (allChapters.length > 0) {
        const charBudget = Math.max(3600, cfgPreview * 2600);
        const slicedCh = [];
        let accChars = 0;
        for (const ch of allChapters) {
          if (slicedCh.length > 0 && accChars >= charBudget) break;
          const rem = Math.max(1200, charBudget - accChars);
          const trimTxt = (s) => {
            const str = String(s || '');
            if (str.length <= rem) return str;
            const cut = str.lastIndexOf('\n\n', rem);
            return str.slice(0, cut > rem * 0.5 ? cut : rem);
          };
          slicedCh.push(Object.assign({}, ch, {
            content_en: trimTxt(ch.content_en),
            content_bn: trimTxt(ch.content_bn)
          }));
          accChars += Math.max(String(ch.content_en || '').length, String(ch.content_bn || '').length);
        }
        chaptersOut = slicedCh;
      }
    }
  }

  return jsonResponse({
    ok: true,
    book,
    pages: pagesOut,
    book_chapters: chaptersOut,
    is_preview: isPreviewOnly,
    total_pages: allPages.length,
    total_chapters: allChapters.length
  }, 200, request);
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
  const existingPagesRes = existing
    ? await env.DB.prepare('SELECT full_image_url, audio_url, content_en, content_bn FROM book_pages WHERE book_id = ?').bind(id).all()
    : { results: [] };
  const existingChRes = existing
    ? await env.DB.prepare('SELECT audio_url, content_en, content_bn FROM book_chapters WHERE book_id = ?').bind(id).all()
    : { results: [] };
  const existingBookMediaKeys = existing
    ? extractMediaKeysFromBookRows(existing, existingPagesRes.results || [], existingChRes.results || [])
    : new Set();

  const rawLangMode = String(payload.language_mode != null ? payload.language_mode : (existing?.language_mode || '')).trim().toLowerCase();
  const languageMode = ['en', 'bn', 'bilingual'].includes(rawLangMode) ? rawLangMode : '';
  const titleEn = languageMode === 'bn'
    ? ''
    : String(payload.title_en != null ? payload.title_en : (existing?.title_en || '')).trim();
  const titleBn = languageMode === 'en'
    ? ''
    : String(payload.title_bn != null ? payload.title_bn : (existing?.title_bn || '')).trim();
  if (!titleEn && !titleBn) {
    return errorResponse('Book title (English or Bangla) is required.', 400, request);
  }

  const authorEn = String(payload.author_en != null ? payload.author_en : (existing?.author_en || 'Duburi')).trim() || 'Duburi';
  const authorBn = String(payload.author_bn != null ? payload.author_bn : (existing?.author_bn || '')).trim();
  const coverUrl = String(payload.cover_url != null ? payload.cover_url : (existing?.cover_url || '')).trim();
  const backCoverUrl = String(payload.back_cover_url != null ? payload.back_cover_url : (existing?.back_cover_url || '')).trim();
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
  const accessType = (payload.access_type || existing?.access_type) === 'premium' ? 'premium' : 'free';
  const priceStr = accessType === 'premium'
    ? String(payload.price != null ? payload.price : (existing?.price || '')).trim().slice(0, 64)
    : '';
  const priceUsdStr = accessType === 'premium'
    ? String(payload.price_usd != null ? payload.price_usd : (existing?.price_usd || '')).trim().slice(0, 64)
    : '';
  let productCode = String(payload.product_code || existing?.product_code || '').trim();
  if (!productCode) {
    productCode = await generateNextProductCode(env.DB, 'books', 'BK');
  }
  const rawPrevPages = payload.preview_pages !== undefined ? parseInt(payload.preview_pages, 10) : parseInt(existing?.preview_pages, 10);
  const previewPages = Number.isFinite(rawPrevPages) ? Math.max(1, Math.min(500, rawPrevPages)) : 2;
  const accessLevel = (payload.access_level || existing?.access_level) === 'private' ? 'private' : 'members';
  const allowedUsersList = Array.isArray(payload.allowed_users)
    ? Array.from(new Set(payload.allowed_users.map(e => String(e || '').trim().toLowerCase()).filter(Boolean)))
    : parseJsonSafe(existing?.allowed_users, []);
  const allowedUsersStr = JSON.stringify(allowedUsersList);
  const stmts = [
    env.DB.prepare(`
      INSERT INTO books (id, slug, title_en, title_bn, author_en, author_bn, cover_url, back_cover_url, cover_title, cover_subtitle, cover_author, category, formatting, chapters, audio_chapters, featured, access_type, price, price_usd, product_code, preview_pages, language_mode, access_level, allowed_users, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        slug = excluded.slug,
        title_en = excluded.title_en,
        title_bn = excluded.title_bn,
        author_en = excluded.author_en,
        author_bn = excluded.author_bn,
        cover_url = excluded.cover_url,
        back_cover_url = excluded.back_cover_url,
        cover_title = excluded.cover_title,
        cover_subtitle = excluded.cover_subtitle,
        cover_author = excluded.cover_author,
        category = excluded.category,
        formatting = excluded.formatting,
        chapters = excluded.chapters,
        audio_chapters = excluded.audio_chapters,
        featured = excluded.featured,
        access_type = excluded.access_type,
        price = excluded.price,
        price_usd = excluded.price_usd,
        product_code = excluded.product_code,
        preview_pages = excluded.preview_pages,
        language_mode = excluded.language_mode,
        access_level = excluded.access_level,
        allowed_users = excluded.allowed_users,
        status = excluded.status
    `).bind(id, slug, titleEn, titleBn, authorEn, authorBn, coverUrl, backCoverUrl, coverTitle, coverSubtitle, coverAuthor, category, formattingStr, chaptersStr, audioChaptersStr, featuredFlag, accessType, priceStr, priceUsdStr, productCode, previewPages, languageMode, accessLevel, allowedUsersStr, status, createdAt)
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

  if (Array.isArray(payload.book_chapters)) {
    stmts.push(env.DB.prepare('DELETE FROM book_chapters WHERE book_id = ?').bind(id));
    payload.book_chapters.forEach((ch, idx) => {
      const chNum = idx + 1;
      const chId = String(ch && ch.id ? ch.id : '').trim() || ('bch-' + id + '-' + chNum + '-' + Date.now().toString(36).slice(-4));
      const tEn = languageMode === 'bn' ? '' : String(ch && ch.title_en != null ? ch.title_en : '').trim().slice(0, 180);
      const tBn = languageMode === 'en' ? '' : String(ch && ch.title_bn != null ? ch.title_bn : '').trim().slice(0, 180);
      const cEn = languageMode === 'bn' ? '' : String(ch && ch.content_en != null ? ch.content_en : '').trim();
      const cBn = languageMode === 'en' ? '' : String(ch && ch.content_bn != null ? ch.content_bn : '').trim();
      const audUrl = String(ch && ch.audio_url != null ? ch.audio_url : '').trim();
      stmts.push(
        env.DB.prepare(
          'INSERT INTO book_chapters (id, book_id, chapter_number, title_en, title_bn, content_en, content_bn, audio_url, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).bind(chId, id, chNum, tEn, tBn, cEn, cBn, audUrl, now)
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
  if (existing && env.MEDIA_BUCKET && existingBookMediaKeys.size) {
    try {
      const newBookMediaKeys = extractMediaKeysFromBookRows(savedBook, savedPages.results || []);
      const removed = Array.from(existingBookMediaKeys).filter((k) => !newBookMediaKeys.has(k));
      if (removed.length) {
        const activeOther = await collectAllActiveD1MediaKeys(env.DB);
        await deleteR2KeysSafely(env.MEDIA_BUCKET, removed, activeOther);
      }
    } catch (_) {}
  }
  hydrated.page_count = pages.length;
  return jsonResponse({ ok: true, book: hydrated, pages }, existing ? 200 : 201, request);
}

async function handleDeleteBook(request, env, id) {
  const auth = await requirePermission(request, env, 'books');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const existingBook = await env.DB.prepare('SELECT * FROM books WHERE id = ?').bind(id).first();
  const existingPagesRes = existingBook
    ? await env.DB.prepare('SELECT full_image_url, audio_url, content_en, content_bn FROM book_pages WHERE book_id = ?').bind(id).all()
    : { results: [] };
  const existingChRes = existingBook
    ? await env.DB.prepare('SELECT audio_url, content_en, content_bn FROM book_chapters WHERE book_id = ?').bind(id).all()
    : { results: [] };

  await env.DB.batch([
    env.DB.prepare('DELETE FROM book_pages WHERE book_id = ?').bind(id),
    env.DB.prepare('DELETE FROM book_chapters WHERE book_id = ?').bind(id),
    env.DB.prepare('DELETE FROM books WHERE id = ?').bind(id)
  ]);

  if (existingBook && env.MEDIA_BUCKET) {
    try {
      const oldKeys = extractMediaKeysFromBookRows(existingBook, existingPagesRes.results || [], existingChRes.results || []);
      if (oldKeys.size) {
        const activeOther = await collectAllActiveD1MediaKeys(env.DB);
        await deleteR2KeysSafely(env.MEDIA_BUCKET, oldKeys, activeOther);
      }
    } catch (_) {}
  }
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

let categoriesSeeded = false;

async function seedDefaultCategoriesIfEmpty(db) {
  if (categoriesSeeded) return;
  try {
    const cntRow = await db.prepare('SELECT COUNT(*) AS cnt FROM categories').first();
    if (cntRow && Number(cntRow.cnt) > 0) {
      categoriesSeeded = true;
      return;
    }
    const now = new Date().toISOString();
    const stmts = [];
    DEFAULT_WRITING_CATS.forEach((name, idx) => {
      stmts.push(db.prepare('INSERT OR IGNORE INTO categories (id, kind, name, created_at) VALUES (?, ?, ?, ?)').bind('cat-w-' + idx, 'writing', name, now));
    });
    DEFAULT_BOOK_CATS.forEach((name, idx) => {
      stmts.push(db.prepare('INSERT OR IGNORE INTO categories (id, kind, name, created_at) VALUES (?, ?, ?, ?)').bind('cat-b-' + idx, 'book', name, now));
    });
    await db.batch(stmts);
    categoriesSeeded = true;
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
  return jsonResponse({ ok: true, writing, book }, 200, request, { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' });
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

async function hashUserPassword(email, password) {
  const canonical = String(email || '').trim().toLowerCase() + '::' + String(password || '');
  const data = new TextEncoder().encode(canonical);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function handleVerifyPasswordLogin(request, env) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  const email = String(p && p.email || '').trim().toLowerCase();
  const password = String(p && p.password || '');
  if (!email || !password) {
    return errorResponse('Email and password are required.', 400, request);
  }

  const row = await env.DB.prepare('SELECT * FROM users WHERE lower(email) = ? LIMIT 1').bind(email).first();
  if (!row) {
    return jsonResponse({ ok: true, matched: false, fallback_local: true }, 200, request);
  }
  if (row.is_blocked) {
    return errorResponse('This account has been blocked by an administrator and cannot sign in.', 403, request);
  }
  const storedHash = String(row.password_hash || '').trim().toLowerCase();
  if (!storedHash) {
    return jsonResponse({ ok: true, matched: false, fallback_local: true }, 200, request);
  }

  const computed = await hashUserPassword(email, password);
  if (computed !== storedHash) {
    return errorResponse('Incorrect password. Please verify and try again.', 401, request);
  }

  return jsonResponse({
    ok: true,
    matched: true,
    user: {
      id: row.id || ('u-' + email),
      email: row.email,
      name: row.name || email.split('@')[0],
      gender: row.gender || '',
      role: row.role_slug || 'user',
      is_blocked: Boolean(row.is_blocked),
      password_hash: storedHash
    }
  }, 200, request);
}

async function handleAdminResetUserPassword(request, env, rawTargetId) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const targetKey = decodeURIComponent(String(rawTargetId || '')).trim();
  const p = await request.json().catch(() => null);
  const newPassword = String(p && p.password || '');
  if (newPassword.length < 6) {
    return errorResponse('New password must be at least 6 characters long.', 400, request);
  }
  if (newPassword.length > 128) {
    return errorResponse('Password is too long (128 characters max).', 400, request);
  }

  const hintEmail = String(p && p.email || '').trim().toLowerCase();
  const existing = await env.DB.prepare(
    'SELECT * FROM users WHERE id = ? OR lower(email) = ? OR lower(email) = ? LIMIT 1'
  ).bind(targetKey, targetKey.toLowerCase(), hintEmail || '__none__').first();

  const targetEmail = String((existing && existing.email) || hintEmail || (targetKey.includes('@') ? targetKey : '')).trim().toLowerCase();
  if (!targetEmail || !targetEmail.includes('@')) {
    return errorResponse('Target user email could not be resolved.', 400, request);
  }

  const targetRole = String((existing && existing.role_slug) || (p && p.role) || 'user').trim().toLowerCase();
  if (targetRole === 'admin' || targetEmail === 'admin@duburi.org') {
    return errorResponse('Primary Admin password cannot be reset from this user card.', 403, request);
  }

  const targetId = String((existing && existing.id) || (targetKey && !targetKey.includes('@') ? targetKey : ('u-' + targetEmail))).trim().slice(0, 80);
  const targetName = String((existing && existing.name) || (p && p.name) || targetEmail.split('@')[0]).trim().slice(0, 100);
  const targetBlocked = existing ? (existing.is_blocked ? 1 : 0) : (p && p.is_blocked ? 1 : 0);
  const newHash = await hashUserPassword(targetEmail, newPassword);
  const now = new Date().toISOString();

  await env.DB.batch([
    env.DB.prepare(`
      INSERT INTO users (email, id, name, role_slug, is_blocked, password_hash, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(email) DO UPDATE SET
        password_hash = excluded.password_hash,
        updated_at = excluded.updated_at
    `).bind(targetEmail, targetId, targetName, targetRole || 'user', targetBlocked, newHash, now),
    env.DB.prepare('DELETE FROM user_sessions WHERE lower(email) = ?').bind(targetEmail)
  ]);

  return jsonResponse({
    ok: true,
    id: targetId,
    email: targetEmail,
    password_hash: newHash,
    sessions_invalidated: true
  }, 200, request);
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
  const rawG = String(p.gender || '').trim().toLowerCase();
  const reqGender = (rawG === 'male' || rawG === 'female') ? rawG : '';
  const reqRole = makeSlug(p.role || 'user', 'user').slice(0, 40);
  const now = new Date().toISOString();

  const existingUser = await env.DB.prepare('SELECT * FROM users WHERE email = ? LIMIT 1').bind(email).first();
  if (existingUser && existingUser.is_blocked) {
    return errorResponse('This account has been blocked.', 403, request);
  }

  const rawPwHash = String(p && p.password_hash || '').trim().toLowerCase();
  const validPwHash = /^[a-f0-9]{64}$/.test(rawPwHash) ? rawPwHash : '';
  const curTokCheck = getSessionTokenFromRequest(request);
  let hasActiveOwnSess = false;
  if (curTokCheck && existingUser) {
    const sChk = await env.DB.prepare('SELECT email, expires_at FROM user_sessions WHERE token = ? LIMIT 1').bind(curTokCheck).first();
    if (sChk && String(sChk.email || '').toLowerCase() === email && Number(sChk.expires_at) > Date.now()) {
      hasActiveOwnSess = true;
    }
  }

  let effectiveRole = reqRole || 'user';
  let effectiveGender = reqGender || (existingUser && existingUser.gender ? String(existingUser.gender).trim().toLowerCase() : '');
  if (existingUser && existingUser.role_slug) {
    effectiveRole = existingUser.role_slug;
    const nextPwHash = validPwHash && (!existingUser.password_hash || hasActiveOwnSess)
      ? validPwHash
      : (existingUser.password_hash || '');
    if ((name && name !== existingUser.name) || (reqGender && reqGender !== existingUser.gender) || (nextPwHash !== (existingUser.password_hash || ''))) {
      await env.DB.prepare('UPDATE users SET name = ?, gender = ?, password_hash = ?, updated_at = ? WHERE email = ?')
        .bind(name || existingUser.name, effectiveGender, nextPwHash, now, email).run();
    }
  } else {
    await env.DB.prepare(
      'INSERT OR REPLACE INTO users (email, id, name, gender, role_slug, is_blocked, password_hash, updated_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?)'
    ).bind(email, userId, name, effectiveGender, effectiveRole, validPwHash, now).run();
  }

  const perms = await lookupRolePermissions(env.DB, effectiveRole);

  let sessToken = getSessionTokenFromRequest(request);
  let reuseValid = false;
  if (sessToken) {
    const prev = await env.DB.prepare('SELECT * FROM user_sessions WHERE token = ? LIMIT 1').bind(sessToken).first();
    if (prev && prev.email === email && Number(prev.expires_at) > Date.now() + 3600000) {
      reuseValid = true;
      await env.DB.prepare('UPDATE user_sessions SET name = ?, gender = ?, role_slug = ? WHERE token = ?')
        .bind(name, effectiveGender, perms.slug, sessToken)
        .run();
    }
  }

  const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 14;
  if (!reuseValid) {
    sessToken = generateSecureSessionToken();
    await env.DB.prepare(
      'INSERT INTO user_sessions (token, user_id, email, name, gender, role_slug, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(sessToken, userId, email, name, effectiveGender, perms.slug, expiresAt, now).run();
  }

  return jsonResponse(
    {
      ok: true,
      sessionToken: sessToken,
      user: { id: userId, email, name, gender: effectiveGender, role: perms.slug },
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
   COURSES, PREMIUM ACCESS, TEXT-ONLY MESSAGES, PAYMENT FLOW & NOTIFICATIONS
   ========================================================================== */
const DEFAULT_COURSES_SEED = [
  {
    id: 'course-law-of-change',
    slug: 'law-of-change',
    product_code: 'CRS-01',
    title: 'Law of Change',
    bn_subtitle: '৬ পর্বের ভিডিও সিরিজ',
    description: 'Six foundational episodes on inner transformation and lasting spiritual growth through an Islamic lens.',
    category: 'ready',
    badge_label: 'Flagship Series',
    episodes_label: '6 Episodes',
    delivery_note: 'Immediate access',
    access_type: 'premium',
    price: '500 BDT',
    access_url: '',
    cover_url: 'assets/img/illus-course-cover.webp',
    is_compact: 0,
    status: 'published',
    sort_order: 1
  },
  {
    id: 'course-ramadan-prep',
    slug: 'ramadan-preparation',
    product_code: 'CRS-02',
    title: 'Ramadan Preparation',
    bn_subtitle: '৬ পর্বের সিরিজ',
    description: 'A calm six-part spiritual and psychological roadmap to enter Ramadan awake, softened, and intentional.',
    category: 'ready',
    badge_label: 'Universal Reset',
    episodes_label: '6 Episodes',
    delivery_note: 'Immediate access',
    access_type: 'premium',
    price: '500 BDT',
    access_url: '',
    cover_url: 'assets/img/illus-course-cover.webp',
    is_compact: 0,
    status: 'published',
    sort_order: 2
  },
  {
    id: 'course-dua-series',
    slug: 'dua-series',
    product_code: 'CRS-03',
    title: 'Dua Series',
    bn_subtitle: 'দুআ সিরিজ',
    description: 'Learning to converse with Allah with presence, adab, and quiet conviction — Part 1 ready now, Part 2 in preparation.',
    category: 'ready ongoing',
    badge_label: 'Ongoing Series',
    episodes_label: 'Part 1 Ready',
    delivery_note: 'Part 2 upcoming',
    access_type: 'free',
    price: '',
    access_url: '',
    cover_url: 'assets/img/illus-course-cover.webp',
    is_compact: 0,
    status: 'published',
    sort_order: 3
  },
  {
    id: 'course-qaanitah',
    slug: 'qaanitah-series',
    product_code: 'CRS-04',
    title: 'Qaanitah Series',
    bn_subtitle: 'ক্বানিতা সিরিজ',
    description: 'Devoted stillness, humility, and steady obedience in everyday Muslim life — currently in careful production.',
    category: 'upcoming',
    badge_label: 'In Production',
    episodes_label: 'Upcoming Series',
    delivery_note: 'Waitlist open',
    access_type: 'premium',
    price: '600 BDT',
    access_url: '',
    cover_url: 'assets/img/illus-course-cover.webp',
    is_compact: 0,
    status: 'published',
    sort_order: 4
  },
  {
    id: 'course-consistency-dhikr',
    slug: 'consistency-in-dhikr',
    product_code: 'CRS-05',
    title: 'Consistency in Dhikr',
    bn_subtitle: 'দৈনন্দিন জিকিরে ধারাবাহিকতার প্রয়োজনীয়তা',
    description: 'Why small, guarded remembrances anchor the restless heart far more deeply than occasional bursts of emotion.',
    category: 'ready masterclass',
    badge_label: 'Masterclass',
    episodes_label: 'Single Session',
    delivery_note: 'Private access',
    access_type: 'free',
    price: '',
    access_url: '',
    cover_url: 'assets/img/illus-course-cover.webp',
    is_compact: 1,
    status: 'published',
    sort_order: 5
  },
  {
    id: 'course-istiqamah',
    slug: 'istiqamah',
    product_code: 'CRS-06',
    title: 'Istiqamah',
    bn_subtitle: 'সার্বিক জীবনে অবিচলতা ও ধারাবাহিকতার মূলনীতি',
    description: 'Practical prophetic principles for holding steady on the straight path through seasons of both ease and weariness.',
    category: 'ready masterclass',
    badge_label: 'Masterclass',
    episodes_label: 'Single Session',
    delivery_note: 'Private access',
    access_type: 'premium',
    price: '300 BDT',
    access_url: '',
    cover_url: 'assets/img/illus-course-cover.webp',
    is_compact: 1,
    status: 'published',
    sort_order: 6
  },
  {
    id: 'course-virtues-durood',
    slug: 'virtues-of-durood',
    product_code: 'CRS-07',
    title: 'Virtues of Durood',
    bn_subtitle: 'দুরুদের আত্মিক ও বাস্তবিক বারাকাহ',
    description: 'Exploring the mercy, inner calm, and lived barakah of sending abundant blessings upon the Prophet ﷺ.',
    category: 'ready masterclass',
    badge_label: 'Masterclass',
    episodes_label: 'Single Session',
    delivery_note: 'Private access',
    access_type: 'free',
    price: '',
    access_url: '',
    cover_url: 'assets/img/illus-course-cover.webp',
    is_compact: 1,
    status: 'published',
    sort_order: 7
  }
];

async function generateNextProductCode(db, tableName, prefix) {
  let maxNum = 0;
  try {
    const res = await db.prepare(`SELECT product_code FROM ${tableName}`).all();
    const rows = res.results || [];
    const re = new RegExp('^' + prefix + '-(\\d+)$', 'i');
    for (const r of rows) {
      const m = String(r && r.product_code || '').trim().match(re);
      if (m) {
        const n = parseInt(m[1], 10);
        if (Number.isFinite(n) && n > maxNum) maxNum = n;
      }
    }
  } catch (_) {}
  const next = maxNum + 1;
  return prefix + '-' + (next < 10 ? '0' + next : String(next));
}

async function seedDefaultCoursesIfEmpty(db) {
  try {
    const cntRow = await db.prepare('SELECT COUNT(*) AS cnt FROM courses').first();
    if (cntRow && Number(cntRow.cnt) > 0) return;
    const now = new Date().toISOString();
    const stmts = DEFAULT_COURSES_SEED.map((c) =>
      db.prepare(`
        INSERT OR IGNORE INTO courses (
          id, slug, product_code, title, bn_subtitle, description, category,
          badge_label, episodes_label, delivery_note, access_type, price,
          access_url, cover_url, is_compact, status, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        c.id, c.slug, c.product_code, c.title, c.bn_subtitle, c.description, c.category,
        c.badge_label, c.episodes_label, c.delivery_note, c.access_type, c.price,
        c.access_url, c.cover_url, c.is_compact, c.status, c.sort_order, now, now
      )
    );
    await db.batch(stmts);
  } catch (_) {}
}

async function backfillMissingProductCodes(db) {
  try {
    const bRes = await db.prepare("SELECT id, product_code FROM books ORDER BY created_at ASC").all();
    const bRows = bRes.results || [];
    let maxBk = 0;
    const missingBk = [];
    for (const r of bRows) {
      const m = String(r.product_code || '').trim().match(/^BK-(\d+)$/i);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxBk) maxBk = n;
      } else {
        missingBk.push(r.id);
      }
    }
    if (missingBk.length) {
      const stmts = missingBk.map((bid) => {
        maxBk++;
        const code = 'BK-' + (maxBk < 10 ? '0' + maxBk : String(maxBk));
        return db.prepare('UPDATE books SET product_code = ? WHERE id = ?').bind(code, bid);
      });
      await db.batch(stmts);
    }

    const cRes = await db.prepare("SELECT id, product_code FROM courses ORDER BY sort_order ASC, created_at ASC").all();
    const cRows = cRes.results || [];
    let maxCrs = 0;
    const missingCrs = [];
    for (const r of cRows) {
      const m = String(r.product_code || '').trim().match(/^CRS-(\d+)$/i);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxCrs) maxCrs = n;
      } else {
        missingCrs.push(r.id);
      }
    }
    if (missingCrs.length) {
      const stmts = missingCrs.map((cid) => {
        maxCrs++;
        const code = 'CRS-' + (maxCrs < 10 ? '0' + maxCrs : String(maxCrs));
        return db.prepare('UPDATE courses SET product_code = ? WHERE id = ?').bind(code, cid);
      });
      await db.batch(stmts);
    }
  } catch (_) {}
}

function hydrateCourseRow(row) {
  if (!row) return null;
  const gr = String(row.gender_restriction || 'all').trim().toLowerCase();
  const genderRestriction = (gr === 'male' || gr === 'female') ? gr : 'all';
  return {
    id: row.id,
    slug: row.slug,
    product_code: row.product_code || '',
    title: row.title || '',
    bn_subtitle: row.bn_subtitle || '',
    description: row.description || '',
    category: row.category || 'ready',
    badge_label: row.badge_label || 'Course Series',
    episodes_label: row.episodes_label || 'Video Series',
    video_count: Number(row.video_count) || 0,
    duration: row.duration || '',
    language: row.language || 'Bengali & English',
    instructor: row.instructor || 'Duburi',
    details: row.details || '',
    what_you_learn: parseJsonSafe(row.what_you_learn, []),
    curriculum: parseJsonSafe(row.curriculum, []),
    preview_youtube_url: row.preview_youtube_url || '',
    delivery_note: row.delivery_note || 'Private Telegram Channel',
    access_type: row.access_type === 'premium' ? 'premium' : 'free',
    price: row.price != null ? String(row.price) : '',
    access_url: row.access_url || '',
    cover_url: row.cover_url || 'assets/img/illus-course-cover.webp',
    gender_restriction: genderRestriction,
    access_level: row.access_level === 'private' ? 'private' : 'public',
    allowed_users: parseJsonSafe(row.allowed_users, []),
    featured: row.featured === undefined ? true : Boolean(row.featured),
    is_compact: Boolean(row.is_compact),
    status: row.status === 'draft' ? 'draft' : 'published',
    sort_order: Number(row.sort_order) || 10,
    created_at: row.created_at || '',
    updated_at: row.updated_at || ''
  };
}

function canActorSeeCourse(course, actor, unlockedCourseIds) {
  if (!course) return false;
  // Admin / Staff with write access always see all courses
  if (actor && actor.authenticated && actorHasPermission(actor, 'write')) return true;

  const actorEmail = (actor && actor.authenticated && actor.user && actor.user.email)
    ? String(actor.user.email).trim().toLowerCase()
    : '';
  const actorGender = (actor && actor.authenticated && actor.user && actor.user.gender)
    ? String(actor.user.gender).trim().toLowerCase()
    : '';

  // Already unlocked by Admin overrides restrictions
  if (unlockedCourseIds && unlockedCourseIds.has(course.id)) return true;

  // Private selected-users check
  if (course.access_level === 'private') {
    if (!actorEmail) return false;
    const allowed = Array.isArray(course.allowed_users)
      ? course.allowed_users.map((e) => String(e || '').trim().toLowerCase())
      : [];
    if (!allowed.includes(actorEmail)) return false;
  }

  // Gender-specific visibility check
  if (course.gender_restriction === 'male' || course.gender_restriction === 'female') {
    if (!actorEmail) return false;
    if (actorGender !== course.gender_restriction) return false;
  }

  return true;
}

function hydrateMessageRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    user_id: row.user_id,
    user_email: row.user_email || row.user_id,
    user_name: row.user_name || '',
    sender_role: row.sender_role === 'admin' ? 'admin' : 'user',
    sender_name: row.sender_name || '',
    message_type: row.message_type || 'text',
    body: row.body || '',
    payload: parseJsonSafe(row.payload, {}),
    is_guest: Boolean(row.is_guest) || String(row.user_id || '').startsWith('guest:'),
    guest_token: row.guest_token || '',
    is_read_by_user: Boolean(row.is_read_by_user),
    is_read_by_admin: Boolean(row.is_read_by_admin),
    created_at: row.created_at || ''
  };
}

function sanitizeGuestToken(raw) {
  const s = String(raw || '').trim();
  if (/^guest_[A-Za-z0-9_-]{12,64}$/.test(s)) return s;
  return '';
}

function generateGuestToken() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return 'guest_' + hex;
}

function hydrateNotificationRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    user_id: row.user_id,
    user_email: row.user_email,
    type: row.type || 'general',
    title: row.title || '',
    body: row.body || '',
    href: row.href || 'messages.html',
    is_read: Boolean(row.is_read),
    created_at: row.created_at || ''
  };
}

async function getSettingValue(db, key, fallback = '') {
  if (!db) return fallback;
  try {
    const row = await db.prepare('SELECT value FROM site_settings WHERE key = ? LIMIT 1').bind(key).first();
    return row ? String(row.value || '') : fallback;
  } catch (_) {
    return fallback;
  }
}

async function setSettingValue(db, key, value) {
  const now = new Date().toISOString();
  await db.prepare(`
    INSERT INTO site_settings (key, value, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `).bind(key, String(value || ''), now).run();
}

// ---- COURSES CRUD HANDLERS ----
async function handleListCourses(request, env, url) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);
  const actor = await resolveActor(request, env);
  const isStaff = actor.authenticated && actorHasPermission(actor, 'write');
  const includeDrafts = url.searchParams.get('includeDrafts') === '1' && isStaff;

  const sql = includeDrafts
    ? 'SELECT * FROM courses ORDER BY sort_order ASC, created_at DESC'
    : "SELECT * FROM courses WHERE status = 'published' ORDER BY sort_order ASC, created_at DESC";
  const res = await env.DB.prepare(sql).all();
  let courses = (res.results || []).map(hydrateCourseRow);

  if (!includeDrafts && !isStaff) {
    let unlockedSet = new Set();
    if (actor.authenticated && actor.user && actor.user.email) {
      const uaRes = await env.DB.prepare(
        "SELECT item_id FROM user_access WHERE user_email = ? AND item_type = 'course'"
      ).bind(String(actor.user.email).trim().toLowerCase()).all();
      unlockedSet = new Set((uaRes.results || []).map((r) => r.item_id));
    }
    courses = courses.filter((c) => canActorSeeCourse(c, actor, unlockedSet));
    // Never expose private Telegram access_url to non-unlocked users on premium courses
    courses = courses.map((c) => {
      if (c.access_type === 'premium' && !unlockedSet.has(c.id)) {
        return Object.assign({}, c, { access_url: '' });
      }
      return c;
    });
  }
  const cacheHdr = (!includeDrafts && !actor.authenticated) ? { 'Cache-Control': 'public, max-age=20, stale-while-revalidate=90' } : { 'Cache-Control': 'private, no-store' };
  return jsonResponse({ ok: true, courses }, 200, request, cacheHdr);
}

async function handleGetCourse(request, env, slugOrId) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);
  const actor = await resolveActor(request, env);
  const isStaff = actor.authenticated && actorHasPermission(actor, 'write');
  const row = await env.DB.prepare(
    'SELECT * FROM courses WHERE (slug = ? OR id = ?)' + (isStaff ? '' : " AND status = 'published'") + ' LIMIT 1'
  ).bind(slugOrId, slugOrId).first();
  if (!row) return errorResponse('Course not found.', 404, request);

  const course = hydrateCourseRow(row);
  const unlockedSet = new Set();
  if (!isStaff && actor.authenticated && actor.user && actor.user.email && (course.access_type === 'premium' || course.access_level === 'private' || course.gender_restriction !== 'all')) {
    const uaRow = await env.DB.prepare(
      "SELECT item_id FROM user_access WHERE user_email = ? AND item_type = 'course' AND item_id = ? LIMIT 1"
    ).bind(String(actor.user.email).trim().toLowerCase(), course.id).first();
    if (uaRow && uaRow.item_id) unlockedSet.add(uaRow.item_id);
  }

  if (!canActorSeeCourse(course, actor, unlockedSet)) {
    const reason = course.access_level === 'private'
      ? 'private_restricted'
      : (!actor.authenticated ? 'login_required_gender' : 'gender_restricted');
    return jsonResponse({
      ok: false,
      restricted: true,
      reason,
      gender_restriction: course.gender_restriction,
      error: reason === 'private_restricted'
        ? 'This course is restricted to selected members.'
        : (reason === 'login_required_gender'
          ? 'Please sign in to view this gender-specific course.'
          : ('This course is exclusively available for ' + (course.gender_restriction === 'female' ? 'Sisters (Female)' : 'Brothers (Male)') + '.'))
    }, 403, request, { 'Cache-Control': 'private, no-store' });
  }

  const isUnlocked = isStaff || course.access_type !== 'premium' || unlockedSet.has(course.id);
  const outCourse = isUnlocked ? course : Object.assign({}, course, { access_url: '' });
  const isPublicCacheable = !actor.authenticated && course.access_level !== 'private' && course.gender_restriction === 'all';
  const cacheHdr = isPublicCacheable
    ? { 'Cache-Control': 'public, max-age=30, stale-while-revalidate=120' }
    : { 'Cache-Control': 'private, no-store' };
  return jsonResponse({ ok: true, course: outCourse, unlocked: isUnlocked }, 200, request, cacheHdr);
}

async function handleUpsertCourse(request, env, existingId = null) {
  const auth = await requirePermission(request, env, 'write');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  if (!p || typeof p !== 'object') return errorResponse('Invalid JSON payload.', 400, request);

  const now = new Date().toISOString();
  const id = existingId || String(p.id || '').trim() || ('course-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5));
  const existing = await env.DB.prepare('SELECT * FROM courses WHERE id = ?').bind(id).first();

  const title = String(p.title != null ? p.title : (existing?.title || '')).trim();
  if (!title) return errorResponse('Course title is required.', 400, request);

  const baseSlug = String(p.slug || existing?.slug || makeSlug(title, 'course')).trim();
  let slug = baseSlug;
  const conflict = await env.DB.prepare('SELECT id FROM courses WHERE slug = ? AND id != ? LIMIT 1').bind(slug, id).first();
  if (conflict) slug = baseSlug + '-' + Date.now().toString(36).slice(-4);

  let productCode = String(p.product_code || existing?.product_code || '').trim();
  if (!productCode) productCode = await generateNextProductCode(env.DB, 'courses', 'CRS');

  const bnSubtitle = String(p.bn_subtitle != null ? p.bn_subtitle : (existing?.bn_subtitle || '')).trim();
  const description = String(p.description != null ? p.description : (existing?.description || '')).trim();
  const category = String(p.category != null ? p.category : (existing?.category || 'ready')).trim() || 'ready';
  const badgeLabel = String(p.badge_label != null ? p.badge_label : (existing?.badge_label || 'Course Series')).trim();
  const episodesLabel = String(p.episodes_label != null ? p.episodes_label : (existing?.episodes_label || 'Video Series')).trim();
  const rawVc = p.video_count !== undefined ? parseInt(p.video_count, 10) : parseInt(existing?.video_count, 10);
  const videoCount = Number.isFinite(rawVc) && rawVc >= 0 ? rawVc : 0;
  const duration = String(p.duration != null ? p.duration : (existing?.duration || '')).trim().slice(0, 80);
  const language = String(p.language != null ? p.language : (existing?.language || 'Bengali & English')).trim().slice(0, 80);
  const instructor = String(p.instructor != null ? p.instructor : (existing?.instructor || 'Duburi')).trim().slice(0, 80);
  const details = String(p.details != null ? p.details : (existing?.details || '')).trim();

  const learnArr = Array.isArray(p.what_you_learn)
    ? p.what_you_learn.map((x) => String(x || '').trim()).filter(Boolean)
    : parseJsonSafe(existing?.what_you_learn, []);
  const currArr = Array.isArray(p.curriculum)
    ? p.curriculum.map((x) => String(x || '').trim()).filter(Boolean)
    : parseJsonSafe(existing?.curriculum, []);
  const previewYt = String(p.preview_youtube_url != null ? p.preview_youtube_url : (existing?.preview_youtube_url || '')).trim().slice(0, 300);

  const deliveryNote = String(p.delivery_note != null ? p.delivery_note : (existing?.delivery_note || 'Private Telegram Channel')).trim();
  const accessType = (p.access_type || existing?.access_type) === 'premium' ? 'premium' : 'free';
  const priceStr = accessType === 'premium'
    ? String(p.price != null ? p.price : (existing?.price || '')).trim().slice(0, 64)
    : '';
  const accessUrl = String(p.access_url != null ? p.access_url : (existing?.access_url || '')).trim();
  const coverUrl = String(p.cover_url != null ? p.cover_url : (existing?.cover_url || 'assets/img/illus-course-cover.webp')).trim() || 'assets/img/illus-course-cover.webp';

  const rawGr = String(p.gender_restriction != null ? p.gender_restriction : (existing?.gender_restriction || 'all')).trim().toLowerCase();
  const genderRestriction = (rawGr === 'male' || rawGr === 'female') ? rawGr : 'all';
  const accessLevel = (p.access_level || existing?.access_level) === 'private' ? 'private' : 'public';
  const allowedList = Array.isArray(p.allowed_users)
    ? Array.from(new Set(p.allowed_users.map((e) => String(e || '').trim().toLowerCase()).filter(Boolean)))
    : parseJsonSafe(existing?.allowed_users, []);

  const featuredFlag = p.featured !== undefined ? (p.featured ? 1 : 0) : (existing ? (existing.featured ? 1 : 0) : 1);
  const isCompact = p.is_compact !== undefined ? (p.is_compact ? 1 : 0) : (existing?.is_compact ? 1 : 0);
  const status = (p.status || existing?.status) === 'draft' ? 'draft' : 'published';
  const sortOrder = Number.isFinite(Number(p.sort_order)) ? Number(p.sort_order) : (Number(existing?.sort_order) || 10);
  const createdAt = existing?.created_at || now;

  await env.DB.prepare(`
    INSERT INTO courses (
      id, slug, product_code, title, bn_subtitle, description, category,
      badge_label, episodes_label, video_count, duration, language, instructor,
      details, what_you_learn, curriculum, preview_youtube_url,
      delivery_note, access_type, price, access_url, cover_url,
      gender_restriction, access_level, allowed_users,
      featured, is_compact, status, sort_order, created_at, updated_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?,
      ?, ?, ?, ?, ?, ?
    )
    ON CONFLICT(id) DO UPDATE SET
      slug = excluded.slug,
      product_code = excluded.product_code,
      title = excluded.title,
      bn_subtitle = excluded.bn_subtitle,
      description = excluded.description,
      category = excluded.category,
      badge_label = excluded.badge_label,
      episodes_label = excluded.episodes_label,
      video_count = excluded.video_count,
      duration = excluded.duration,
      language = excluded.language,
      instructor = excluded.instructor,
      details = excluded.details,
      what_you_learn = excluded.what_you_learn,
      curriculum = excluded.curriculum,
      preview_youtube_url = excluded.preview_youtube_url,
      delivery_note = excluded.delivery_note,
      access_type = excluded.access_type,
      price = excluded.price,
      access_url = excluded.access_url,
      cover_url = excluded.cover_url,
      gender_restriction = excluded.gender_restriction,
      access_level = excluded.access_level,
      allowed_users = excluded.allowed_users,
      featured = excluded.featured,
      is_compact = excluded.is_compact,
      status = excluded.status,
      sort_order = excluded.sort_order,
      updated_at = excluded.updated_at
  `).bind(
    id, slug, productCode, title, bnSubtitle, description, category,
    badgeLabel, episodesLabel, videoCount, duration, language, instructor,
    details, JSON.stringify(learnArr), JSON.stringify(currArr), previewYt,
    deliveryNote, accessType, priceStr, accessUrl, coverUrl,
    genderRestriction, accessLevel, JSON.stringify(allowedList),
    featuredFlag, isCompact, status, sortOrder, createdAt, now
  ).run();

  const saved = await env.DB.prepare('SELECT * FROM courses WHERE id = ?').bind(id).first();
  if (existing && env.MEDIA_BUCKET) {
    try {
      const oldKey = normalizeValidMediaKey(existing.cover_url || '');
      const newKey = normalizeValidMediaKey((saved && saved.cover_url) || '');
      if (oldKey && oldKey !== newKey) {
        const activeOther = await collectAllActiveD1MediaKeys(env.DB);
        await deleteR2KeysSafely(env.MEDIA_BUCKET, [oldKey], activeOther);
      }
    } catch (_) {}
  }
  return jsonResponse({ ok: true, course: hydrateCourseRow(saved) }, existing ? 200 : 201, request);
}

async function handleDeleteCourse(request, env, id) {
  const auth = await requirePermission(request, env, 'write');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);
  const existing = await env.DB.prepare('SELECT cover_url FROM courses WHERE id = ?').bind(id).first();
  await env.DB.prepare('DELETE FROM courses WHERE id = ?').bind(id).run();
  if (existing && existing.cover_url && env.MEDIA_BUCKET) {
    try {
      const k = normalizeValidMediaKey(existing.cover_url);
      if (k) {
        const activeOther = await collectAllActiveD1MediaKeys(env.DB);
        await deleteR2KeysSafely(env.MEDIA_BUCKET, [k], activeOther);
      }
    } catch (_) {}
  }
  return jsonResponse({ ok: true, deleted: id }, 200, request);
}

// ---- PREMIUM CATALOG SEARCH (FOR ADMIN PAYMENT COMPOSER TYPE-TO-SEARCH) ----
async function handlePremiumCatalog(request, env) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);
  const [cRes, bRes] = await Promise.all([
    env.DB.prepare("SELECT id, slug, product_code, title, price, access_type FROM courses WHERE status = 'published' ORDER BY sort_order ASC, title ASC").all(),
    env.DB.prepare("SELECT id, slug, product_code, title_en, title_bn, price, price_usd, access_type FROM books WHERE status = 'published' ORDER BY created_at DESC").all()
  ]);

  const items = [];
  for (const c of (cRes.results || [])) {
    if (c.access_type !== 'premium') continue;
    items.push({
      item_type: 'course',
      item_id: c.id,
      product_code: c.product_code || '',
      item_title: c.title || 'Course',
      price: c.price || '',
      slug: c.slug || '',
      open_url: 'course.html?slug=' + encodeURIComponent(c.slug || c.id)
    });
  }
  for (const b of (bRes.results || [])) {
    if (b.access_type !== 'premium') continue;
    items.push({
      item_type: 'book',
      item_id: b.id,
      product_code: b.product_code || '',
      item_title: b.title_en || b.title_bn || 'Book',
      price: formatBookPricePair(b.price, b.price_usd),
      slug: b.slug || '',
      open_url: 'book.html?slug=' + encodeURIComponent(b.slug || b.id)
    });
  }
  return jsonResponse({ ok: true, items }, 200, request);
}

// ---- HOMEPAGE FEATURED COURSES DISPLAY SETTINGS (/api/settings/home-featured-courses) ----
async function handleGetHomeFeaturedCoursesSettings(request, env) {
  let cfg = { desktop: 3, mobile: 2 };
  if (env.DB) {
    try {
      await ensureSchema(env.DB);
      const raw = await getSettingValue(env.DB, 'home_featured_courses_counts', '');
      if (raw) {
        const parsed = parseJsonSafe(raw, null);
        if (parsed && typeof parsed === 'object') {
          const d = parseInt(parsed.desktop, 10);
          const m = parseInt(parsed.mobile, 10);
          if (Number.isFinite(d) && d >= 0 && d <= 12) cfg.desktop = d;
          if (Number.isFinite(m) && m >= 0 && m <= 12) cfg.mobile = m;
        }
      }
    } catch (_) {}
  }
  return jsonResponse({ ok: true, desktop: cfg.desktop, mobile: cfg.mobile }, 200, request, { 'Cache-Control': 'public, max-age=30, stale-while-revalidate=120' });
}

async function handleSaveHomeFeaturedCoursesSettings(request, env) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);
  const p = await request.json().catch(() => ({}));
  const d = Math.min(12, Math.max(0, parseInt(p && p.desktop, 10) || 0));
  const m = Math.min(12, Math.max(0, parseInt(p && p.mobile, 10) || 0));
  await setSettingValue(env.DB, 'home_featured_courses_counts', JSON.stringify({ desktop: d, mobile: m }));
  return jsonResponse({ ok: true, desktop: d, mobile: m }, 200, request);
}

let lastNotifCleanupTs = 0;

async function cleanupExpiredNotifications(db) {
  if (!db) return;
  const nowMs = Date.now();
  if (nowMs - lastNotifCleanupTs < 30 * 60 * 1000) return;
  lastNotifCleanupTs = nowMs;
  try {
    const cutoffIso = new Date(nowMs - 30 * 24 * 60 * 60 * 1000).toISOString();
    await db.prepare('DELETE FROM notifications WHERE created_at < ?').bind(cutoffIso).run();
  } catch (_) {}
}

// ---- DEFAULT PAYMENT SETTINGS (/api/settings/payment) ----
const DEFAULT_PAYMENT_INSTRUCTIONS = 'Send payment via bKash / Nagad (Personal) or Bank Transfer, then enter your payment number and TrxID below.';

async function handleGetPaymentSettings(request, env) {
  const auth = await requirePermission(request, env, 'dashboard');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);
  const details = await getSettingValue(env.DB, 'default_payment_details', DEFAULT_PAYMENT_INSTRUCTIONS);
  return jsonResponse({ ok: true, default_payment_details: details }, 200, request);
}

async function handleSavePaymentSettings(request, env) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);
  const p = await request.json().catch(() => null);
  const details = String(p && p.default_payment_details != null ? p.default_payment_details : '').trim().slice(0, 2000);
  await setSettingValue(env.DB, 'default_payment_details', details);
  return jsonResponse({ ok: true, default_payment_details: details }, 200, request);
}

// ---- MY UNLOCKED ACCESS (/api/my-access) ----
async function handleGetMyAccess(request, env) {
  const actor = await resolveActor(request, env);
  if (!actor.authenticated) {
    return jsonResponse({ ok: true, authenticated: false, items: [], keys: [] }, 200, request);
  }
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const email = String(actor.user.email || '').trim().toLowerCase();
  const res = await env.DB.prepare('SELECT * FROM user_access WHERE user_email = ? ORDER BY granted_at DESC').bind(email).all();
  const rows = res.results || [];

  // Enrich with live slug / open URLs
  const [cRes, bRes] = await Promise.all([
    env.DB.prepare('SELECT id, slug, title, product_code, cover_url, access_url, episodes_label FROM courses').all(),
    env.DB.prepare('SELECT id, slug, title_en, title_bn, product_code, cover_url FROM books').all()
  ]);
  const courseMap = {};
  (cRes.results || []).forEach((c) => { courseMap[c.id] = c; });
  const bookMap = {};
  (bRes.results || []).forEach((b) => { bookMap[b.id] = b; });

  const items = rows.map((r) => {
    const isCourse = r.item_type === 'course';
    const meta = isCourse ? courseMap[r.item_id] : bookMap[r.item_id];
    const title = meta ? (isCourse ? meta.title : (meta.title_en || meta.title_bn)) : r.item_title;
    const slug = meta ? meta.slug : r.item_id;
    const openUrl = isCourse
      ? ((meta && meta.access_url) ? meta.access_url : ('course.html?slug=' + encodeURIComponent(slug)))
      : ('book.html?slug=' + encodeURIComponent(slug));
    return {
      id: r.id,
      item_type: r.item_type,
      item_id: r.item_id,
      item_title: title || r.item_title,
      product_code: (meta && meta.product_code) || r.product_code || '',
      cover_url: (meta && meta.cover_url) || (isCourse ? 'assets/img/illus-course-cover.webp' : 'assets/img/illus-writing-cover.webp'),
      open_url: openUrl,
      granted_at: r.granted_at
    };
  });

  const keys = items.map((it) => it.item_type + ':' + it.item_id);
  return jsonResponse({ ok: true, authenticated: true, items, keys }, 200, request);
}

// ---- LIGHTWEIGHT UNREAD SUMMARY (/api/unread-summary — CALLED ON LOAD ONLY, NO POLLING!) ----
async function handleUnreadSummary(request, env) {
  const actor = await resolveActor(request, env);
  if (!actor.authenticated) {
    return jsonResponse({
      ok: true,
      authenticated: false,
      unread_messages: 0,
      unread_notifications: 0,
      unread_replies: 0,
      total_unread: 0,
      unlocked_keys: []
    }, 200, request);
  }
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const email = String(actor.user.email || '').trim().toLowerCase();
  const isStaffAdmin = actorHasPermission(actor, 'admin') || actorHasPermission(actor, 'comments');

  let unreadMessages = 0;
  let unreadNotifications = 0;
  let unreadReplies = 0;
  let unlockedKeys = [];

  try {
    if (isStaffAdmin) {
      const mRow = await env.DB.prepare(
        "SELECT COUNT(DISTINCT user_id) AS cnt FROM messages WHERE sender_role = 'user' AND is_read_by_admin = 0"
      ).first();
      unreadMessages = Number(mRow && mRow.cnt) || 0;

      await cleanupExpiredNotifications(env.DB);
      const nAdmRow = await env.DB.prepare(
        "SELECT COUNT(*) AS cnt FROM notifications WHERE (user_email = ? OR user_email = '__admin__') AND is_read = 0"
      ).bind(email).first();
      unreadNotifications = Number(nAdmRow && nAdmRow.cnt) || 0;

      const cRow = await env.DB.prepare(
        "SELECT COUNT(DISTINCT root_id) AS cnt FROM comments WHERE author_role NOT IN ('admin', 'moderator') AND is_read_by_admin = 0"
      ).first();
      unreadReplies = Number(cRow && cRow.cnt) || 0;
    } else {
      const mRow = await env.DB.prepare(
        "SELECT COUNT(*) AS cnt FROM messages WHERE user_id = ? AND sender_role = 'admin' AND is_read_by_user = 0"
      ).bind(email).first();
      unreadMessages = Number(mRow && mRow.cnt) || 0;

      await cleanupExpiredNotifications(env.DB);
      const nRow = await env.DB.prepare(
        'SELECT COUNT(*) AS cnt FROM notifications WHERE user_email = ? AND is_read = 0'
      ).bind(email).first();
      unreadNotifications = Number(nRow && nRow.cnt) || 0;

      const cRow = await env.DB.prepare(`
        SELECT COUNT(*) AS cnt FROM comments c
        WHERE c.parent_id IS NOT NULL
          AND c.author_role IN ('admin', 'moderator')
          AND c.is_read_by_user = 0
          AND c.root_id IN (SELECT id FROM comments WHERE parent_id IS NULL AND LOWER(author_email) = ?)
      `).bind(email).first();
      unreadReplies = Number(cRow && cRow.cnt) || 0;
    }

    const uaRes = await env.DB.prepare('SELECT item_type, item_id FROM user_access WHERE user_email = ?').bind(email).all();
    unlockedKeys = (uaRes.results || []).map((r) => r.item_type + ':' + r.item_id);
  } catch (_) {}

  const totalUnread = isStaffAdmin ? (unreadMessages + unreadNotifications) : (unreadMessages + unreadNotifications);
  return jsonResponse({
    ok: true,
    authenticated: true,
    is_admin: isStaffAdmin,
    unread_messages: unreadMessages,
    unread_notifications: unreadNotifications,
    unread_replies: unreadReplies,
    total_unread: totalUnread,
    unlocked_keys: unlockedKeys
  }, 200, request);
}

// ---- NOTIFICATIONS FEED (/api/notifications) ----
async function handleListNotifications(request, env, url) {
  const actor = await resolveActor(request, env);
  if (!actor.authenticated) return errorResponse('Please sign in first.', 401, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);
  await cleanupExpiredNotifications(env.DB);

  const email = String(actor.user.email || '').trim().toLowerCase();
  const rawLim = parseInt(url.searchParams.get('limit'), 10);
  const limit = (Number.isFinite(rawLim) && rawLim > 0 && rawLim <= 200) ? rawLim : 120;

  const isStaffAdmin = actorHasPermission(actor, 'admin') || actorHasPermission(actor, 'comments');
  const res = isStaffAdmin
    ? await env.DB.prepare(
        "SELECT * FROM notifications WHERE (user_email = ? OR user_email = '__admin__') ORDER BY created_at DESC LIMIT ?"
      ).bind(email, limit).all()
    : await env.DB.prepare(
        'SELECT * FROM notifications WHERE user_email = ? ORDER BY created_at DESC LIMIT ?'
      ).bind(email, limit).all();
  const notifications = (res.results || []).map(hydrateNotificationRow);

  if (url.searchParams.get('markRead') === '1') {
    if (isStaffAdmin) {
      await env.DB.prepare("UPDATE notifications SET is_read = 1 WHERE (user_email = ? OR user_email = '__admin__') AND is_read = 0").bind(email).run();
    } else {
      await env.DB.prepare('UPDATE notifications SET is_read = 1 WHERE user_email = ? AND is_read = 0').bind(email).run();
    }
  }
  return jsonResponse({ ok: true, notifications }, 200, request);
}

async function handleMarkNotificationsRead(request, env) {
  const actor = await resolveActor(request, env);
  if (!actor.authenticated) return errorResponse('Please sign in first.', 401, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);
  await cleanupExpiredNotifications(env.DB);

  const email = String(actor.user.email || '').trim().toLowerCase();
  const isStaffAdmin = actorHasPermission(actor, 'admin') || actorHasPermission(actor, 'comments');
  if (isStaffAdmin) {
    await env.DB.prepare("UPDATE notifications SET is_read = 1 WHERE (user_email = ? OR user_email = '__admin__') AND is_read = 0").bind(email).run();
  } else {
    await env.DB.prepare('UPDATE notifications SET is_read = 1 WHERE user_email = ? AND is_read = 0').bind(email).run();
  }
  return jsonResponse({ ok: true }, 200, request);
}

// ---- MULTI-PART SERIES FOLLOW API (GET /api/series/following, POST /api/series/follow) ----
async function handleGetFollowedSeries(request, env) {
  const actor = await resolveActor(request, env);
  if (!actor.authenticated || !actor.user || !actor.user.email) {
    return jsonResponse({ ok: true, authenticated: false, series: [] }, 200, request);
  }
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const email = String(actor.user.email || '').trim().toLowerCase();
  const uid = String(actor.user.id || email).trim();
  const res = await env.DB.prepare(
    'SELECT DISTINCT series_slug FROM series_follows WHERE user_id = ? OR lower(user_email) = ? ORDER BY created_at DESC'
  ).bind(uid, email).all();
  const slugs = (res.results || []).map((r) => String(r.series_slug || '').trim()).filter(Boolean);
  return jsonResponse({ ok: true, authenticated: true, series: slugs }, 200, request);
}

async function handleToggleFollowSeries(request, env) {
  const actor = await resolveActor(request, env);
  if (!actor.authenticated || !actor.user || !actor.user.email) {
    return errorResponse('Please sign in to follow a series.', 401, request);
  }
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  const rawSlug = String(p && (p.series_slug || p.series_name) || '').trim();
  const seriesSlug = rawSlug ? makeSlug(rawSlug, '').slice(0, 120) : '';
  if (!seriesSlug) {
    return errorResponse('Valid series_slug is required.', 400, request);
  }

  const email = String(actor.user.email || '').trim().toLowerCase();
  const uid = email;
  const existing = await env.DB.prepare(
    'SELECT id FROM series_follows WHERE (user_id = ? OR lower(user_email) = ?) AND series_slug = ? LIMIT 1'
  ).bind(uid, email, seriesSlug).first();

  if (existing) {
    await env.DB.prepare(
      'DELETE FROM series_follows WHERE (user_id = ? OR lower(user_email) = ?) AND series_slug = ?'
    ).bind(uid, email, seriesSlug).run();
    return jsonResponse({ ok: true, following: false, series_slug: seriesSlug }, 200, request);
  }

  const now = new Date().toISOString();
  const fId = 'sf-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  await env.DB.prepare(`
    INSERT OR IGNORE INTO series_follows (id, user_id, user_email, series_slug, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).bind(fId, uid, email, seriesSlug, now).run();

  return jsonResponse({ ok: true, following: true, series_slug: seriesSlug }, 200, request);
}

// ---- MESSAGES INBOX & PAYMENT WORKFLOW ----
function extractPinnedRequestsFromMessages(messages, unlockedKeySet) {
  const map = new Map();
  for (const m of (messages || [])) {
    const p = m.payload || {};
    const items = Array.isArray(p.items) ? p.items : [];
    for (const it of items) {
      if (!it || !it.item_id) continue;
      const k = (it.item_type || 'course') + ':' + it.item_id;
      const status = unlockedKeySet && unlockedKeySet.has(k)
        ? 'unlocked'
        : (m.message_type === 'payment_submitted' ? 'payment_submitted' : (m.message_type === 'payment_form' ? 'payment_sent' : 'requested'));
      const prev = map.get(k);
      if (!prev || status === 'unlocked' || (prev.status === 'requested' && status !== 'requested')) {
        map.set(k, {
          item_type: it.item_type || 'course',
          item_id: it.item_id,
          product_code: it.product_code || '',
          item_title: it.item_title || 'Premium Item',
          price: it.price || '',
          open_url: it.open_url || '',
          status
        });
      }
    }
  }
  return Array.from(map.values());
}

async function handleListMessageThreads(request, env) {
  const auth = await requirePermission(request, env, 'comments');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const res = await env.DB.prepare('SELECT * FROM messages ORDER BY created_at ASC').all();
  const rows = (res.results || []).map(hydrateMessageRow);
  const uaRes = await env.DB.prepare('SELECT user_email, item_type, item_id FROM user_access').all();
  const unlockedByEmail = {};
  for (const r of (uaRes.results || [])) {
    const em = String(r.user_email || '').toLowerCase();
    if (!unlockedByEmail[em]) unlockedByEmail[em] = new Set();
    unlockedByEmail[em].add(r.item_type + ':' + r.item_id);
  }

  const byUser = new Map();
  for (const m of rows) {
    const uid = String(m.user_id || '').toLowerCase();
    if (!uid) continue;
    if (!byUser.has(uid)) {
      const isGuestThread = Boolean(m.is_guest) || uid.startsWith('guest:');
      byUser.set(uid, {
        user_id: uid,
        is_guest: isGuestThread,
        user_email: isGuestThread ? (m.user_email && !m.user_email.startsWith('guest:') ? m.user_email : '') : (m.user_email || uid),
        user_name: m.user_name || (m.sender_role === 'user' ? m.sender_name : (isGuestThread ? 'Guest User' : uid)),
        unread_count: 0,
        last_message: m.body || m.message_type,
        last_type: m.message_type,
        last_at: m.created_at,
        messages: []
      });
    }
    const t = byUser.get(uid);
    t.messages.push(m);
    if (m.sender_role === 'user' && m.sender_name && (!t.user_name || t.user_name === uid)) {
      t.user_name = m.sender_name;
    }
    if (m.sender_role === 'user' && !m.is_read_by_admin) {
      t.unread_count++;
    }
    t.last_message = m.body || (
      m.message_type === 'access_request' ? 'Requested access' :
      m.message_type === 'payment_form' ? 'Payment details sent' :
      m.message_type === 'payment_submitted' ? 'Payment details submitted' :
      m.message_type === 'access_granted' ? 'Access granted' :
      m.message_type === 'access_declined' ? 'Payment declined' : 'Message'
    );
    t.last_type = m.message_type;
    t.last_at = m.created_at;
  }

  const threads = Array.from(byUser.values()).map((t) => ({
    user_id: t.user_id,
    is_guest: Boolean(t.is_guest),
    user_email: t.user_email,
    user_name: t.user_name || (t.is_guest ? 'Guest User' : t.user_email),
    unread_count: t.unread_count,
    last_message: t.last_message,
    last_type: t.last_type,
    last_at: t.last_at,
    message_count: t.messages.length,
    pinned_requests: extractPinnedRequestsFromMessages(t.messages, unlockedByEmail[t.user_id] || new Set())
  }));

  threads.sort((a, b) => String(b.last_at || '').localeCompare(String(a.last_at || '')));
  const defaultPayment = await getSettingValue(env.DB, 'default_payment_details', DEFAULT_PAYMENT_INSTRUCTIONS);
  return jsonResponse({ ok: true, threads, default_payment_details: defaultPayment }, 200, request);
}

async function handleGetMessages(request, env, url) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const actor = await resolveActor(request, env);
  const guestTok = sanitizeGuestToken(url.searchParams.get('guest_token') || request.headers.get('X-Duburi-Guest-Token'));

  if (!actor.authenticated && !guestTok) {
    return errorResponse('Please sign in to view messages.', 401, request);
  }

  const isStaff = actor.authenticated && (actorHasPermission(actor, 'comments') || actorHasPermission(actor, 'admin'));
  const actorEmail = actor.authenticated ? String(actor.user.email || '').trim().toLowerCase() : '';
  const reqUser = String(url.searchParams.get('user_id') || url.searchParams.get('email') || '').trim().toLowerCase();
  const isGuestMode = !actor.authenticated && Boolean(guestTok);
  const targetUser = isGuestMode ? ('guest:' + guestTok) : ((isStaff && reqUser) ? reqUser : actorEmail);

  const res = await env.DB.prepare(
    'SELECT * FROM messages WHERE user_id = ? ORDER BY created_at ASC'
  ).bind(targetUser).all();
  const messages = (res.results || []).map(hydrateMessageRow);

  if (url.searchParams.get('markRead') === '1') {
    if (isStaff && reqUser) {
      await env.DB.prepare(
        "UPDATE messages SET is_read_by_admin = 1 WHERE user_id = ? AND sender_role = 'user' AND is_read_by_admin = 0"
      ).bind(targetUser).run();
    } else {
      await env.DB.prepare(
        "UPDATE messages SET is_read_by_user = 1 WHERE user_id = ? AND sender_role = 'admin' AND is_read_by_user = 0"
      ).bind(targetUser).run();
    }
  }

  let unlockedSet = new Set();
  if (!isGuestMode && !targetUser.startsWith('guest:')) {
    const uaRes = await env.DB.prepare('SELECT item_type, item_id FROM user_access WHERE user_email = ?').bind(targetUser).all();
    unlockedSet = new Set((uaRes.results || []).map((r) => r.item_type + ':' + r.item_id));
  }
  const pinnedRequests = extractPinnedRequestsFromMessages(messages, unlockedSet);
  const defaultPayment = isStaff
    ? await getSettingValue(env.DB, 'default_payment_details', DEFAULT_PAYMENT_INSTRUCTIONS)
    : '';

  return jsonResponse({
    ok: true,
    user_id: targetUser,
    is_guest: isGuestMode || targetUser.startsWith('guest:'),
    messages,
    pinned_requests: pinnedRequests,
    unlocked_keys: Array.from(unlockedSet),
    default_payment_details: defaultPayment
  }, 200, request);
}

async function handleCreateMessage(request, env) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  if (!p || typeof p !== 'object') return errorResponse('Invalid JSON payload.', 400, request);

  const actor = await resolveActor(request, env);
  const incomingGuestTok = sanitizeGuestToken(p.guest_token || request.headers.get('X-Duburi-Guest-Token'));
  const allowGuestSend = !actor.authenticated && (Boolean(incomingGuestTok) || Boolean(p.is_guest));

  if (!actor.authenticated && !allowGuestSend) {
    return errorResponse('Please sign in to send messages.', 401, request);
  }

  let guestTokenUsed = '';
  let isGuestMsg = false;
  let isStaff = false;
  let actorEmail = '';
  let actorName = '';
  let targetUser = '';
  let targetUserEmail = '';

  if (allowGuestSend) {
    guestTokenUsed = incomingGuestTok || generateGuestToken();
    isGuestMsg = true;
    const rawGuestName = String(p.guest_name || p.user_name || '').replace(/<[^>]*>/g, '').trim().slice(0, 80);
    const rawGuestEmail = String(p.guest_email || '').replace(/<[^>]*>/g, '').trim().toLowerCase().slice(0, 120);
    actorName = rawGuestName || 'Guest User';
    actorEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawGuestEmail) ? rawGuestEmail : '';
    targetUser = 'guest:' + guestTokenUsed;
    targetUserEmail = actorEmail;
  } else {
    isStaff = actorHasPermission(actor, 'comments') || actorHasPermission(actor, 'admin');
    actorEmail = String(actor.user.email || '').trim().toLowerCase();
    actorName = String(actor.user.name || actorEmail.split('@')[0] || 'Member').trim().slice(0, 80);
    targetUser = (isStaff && p.user_id)
      ? String(p.user_id).trim().toLowerCase()
      : actorEmail;
    isGuestMsg = targetUser.startsWith('guest:');
    if (isGuestMsg) {
      guestTokenUsed = targetUser.slice('guest:'.length);
    }
    targetUserEmail = isGuestMsg ? '' : targetUser;
  }
  if (!targetUser) return errorResponse('Target user is required.', 400, request);

  const senderRole = (isStaff && p.as_admin !== false && (p.user_id || p.message_type === 'payment_form')) ? 'admin' : 'user';
  let msgType = String(p.message_type || 'text').trim().toLowerCase();
  if (senderRole === 'user' && !['text', 'access_request'].includes(msgType)) {
    msgType = 'text';
  }
  if (senderRole === 'admin' && !['text', 'payment_form'].includes(msgType)) {
    msgType = 'text';
  }

  // Strictly text-only: strip any base64 or HTML tags
  const body = String(p.body || '').replace(/<[^>]*>/g, '').trim().slice(0, 3000);
  const rawPayload = (p.payload && typeof p.payload === 'object') ? p.payload : {};
  const cleanItems = Array.isArray(rawPayload.items)
    ? rawPayload.items
        .filter((it) => it && it.item_id)
        .map((it) => ({
          item_type: it.item_type === 'book' ? 'book' : 'course',
          item_id: String(it.item_id).trim(),
          product_code: String(it.product_code || '').trim().slice(0, 24),
          item_title: String(it.item_title || 'Item').trim().slice(0, 140),
          price: String(it.price || '').trim().slice(0, 48),
          open_url: String(it.open_url || '').trim().slice(0, 220)
        }))
    : [];

  if (msgType === 'text' && !body) {
    return errorResponse('Please write a message before sending.', 400, request);
  }
  if (msgType === 'access_request' && !cleanItems.length && !body) {
    return errorResponse('Select an item or write a message.', 400, request);
  }

  let payloadObj = {};
  if (msgType === 'access_request') {
    payloadObj = { items: cleanItems };
  } else if (msgType === 'payment_form') {
    if (!cleanItems.length) {
      return errorResponse('Attach at least one Premium Course or Book to send a payment option.', 400, request);
    }
    const payInstr = String(rawPayload.payment_instructions || '').replace(/<[^>]*>/g, '').trim().slice(0, 2000);
    const totalAmt = String(rawPayload.total_amount || '').replace(/<[^>]*>/g, '').trim().slice(0, 80);
    payloadObj = {
      items: cleanItems,
      payment_instructions: payInstr || (await getSettingValue(env.DB, 'default_payment_details', DEFAULT_PAYMENT_INSTRUCTIONS)),
      total_amount: totalAmt,
      form_status: 'open',
      payer_email: '',
      payer_number: '',
      trx_id: ''
    };
  }

  // Resolve target user display name & email for thread list
  let targetUserName = String(p.user_name || '').replace(/<[^>]*>/g, '').trim().slice(0, 80);
  if (isGuestMsg) {
    if (allowGuestSend) {
      const prevGuest = await env.DB.prepare(
        'SELECT user_name, user_email FROM messages WHERE user_id = ? ORDER BY created_at DESC LIMIT 1'
      ).bind(targetUser).first();
      if (!targetUserName || targetUserName === 'Guest User') {
        targetUserName = (prevGuest && prevGuest.user_name) || actorName || 'Guest User';
      }
      if (!targetUserEmail && prevGuest && prevGuest.user_email) {
        targetUserEmail = prevGuest.user_email;
      }
    } else {
      const prevGuest = await env.DB.prepare(
        'SELECT user_name, user_email FROM messages WHERE user_id = ? ORDER BY created_at DESC LIMIT 1'
      ).bind(targetUser).first();
      targetUserName = targetUserName || (prevGuest && prevGuest.user_name) || 'Guest User';
      targetUserEmail = (prevGuest && prevGuest.user_email) || '';
    }
  } else if (!targetUserName) {
    if (targetUser === actorEmail) {
      targetUserName = actorName;
    } else {
      const uRow = await env.DB.prepare('SELECT name FROM users WHERE email = ? LIMIT 1').bind(targetUser).first();
      targetUserName = (uRow && uRow.name) || targetUser.split('@')[0];
    }
  }

  const id = 'msg-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  const now = new Date().toISOString();
  const isReadUser = senderRole === 'user' ? 1 : 0;
  const isReadAdmin = senderRole === 'admin' ? 1 : 0;

  const stmts = [
    env.DB.prepare(`
      INSERT INTO messages (
        id, user_id, user_email, user_name, sender_role, sender_name,
        message_type, body, payload, is_guest, guest_token, is_read_by_user, is_read_by_admin, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      id, targetUser, targetUserEmail, targetUserName, senderRole,
      senderRole === 'admin' ? 'Duburi Admin' : (isGuestMsg ? targetUserName : actorName),
      msgType, body, JSON.stringify(payloadObj), isGuestMsg ? 1 : 0, guestTokenUsed, isReadUser, isReadAdmin, now
    )
  ];

  // Create notification for signed-in users whenever Admin sends a payment option or direct message
  if (senderRole === 'admin' && !isGuestMsg) {
    const notifId = 'ntf-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    const nTitle = msgType === 'payment_form'
      ? 'Payment details received'
      : 'New message from Duburi Admin';
    const nBody = msgType === 'payment_form'
      ? ('Admin sent payment details' + (payloadObj.total_amount ? (' (' + payloadObj.total_amount + ')') : '') + ' for ' + cleanItems.map(i => i.item_title).join(', ') + '.')
      : body.slice(0, 140);
    stmts.push(
      env.DB.prepare(`
        INSERT INTO notifications (id, user_id, user_email, type, title, body, href, is_read, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
      `).bind(notifId, targetUser, targetUser, msgType === 'payment_form' ? 'payment_form' : 'admin_message', nTitle, nBody, 'messages.html', now)
    );
  } else if (senderRole === 'user') {
    const aNotifId = 'ntf-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    const aTitle = msgType === 'access_request'
      ? ('Access request from ' + senderName)
      : ('New message from ' + senderName);
    const aHref = 'messages.html?user=' + encodeURIComponent(targetUser);
    stmts.push(
      env.DB.prepare(`
        INSERT INTO notifications (id, user_id, user_email, type, title, body, href, is_read, created_at)
        VALUES (?, '__admin__', '__admin__', ?, ?, ?, ?, 0, ?)
      `).bind(aNotifId, msgType === 'access_request' ? 'access_request' : 'user_message', aTitle, body.slice(0, 140), aHref, now)
    );
  }

  await env.DB.batch(stmts);
  const saved = await env.DB.prepare('SELECT * FROM messages WHERE id = ?').bind(id).first();
  return jsonResponse({ ok: true, message: hydrateMessageRow(saved), guest_token: guestTokenUsed || undefined }, 201, request);
}

async function handleSubmitPaymentForm(request, env, msgId) {
  const actor = await resolveActor(request, env);
  if (!actor.authenticated) return errorResponse('Please sign in to submit payment details.', 401, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const formRow = await env.DB.prepare('SELECT * FROM messages WHERE id = ? LIMIT 1').bind(msgId).first();
  if (!formRow || formRow.message_type !== 'payment_form') {
    return errorResponse('Payment form not found.', 404, request);
  }
  const actorEmail = String(actor.user.email || '').trim().toLowerCase();
  if (formRow.user_id !== actorEmail && !actorHasPermission(actor, 'admin')) {
    return errorResponse('Forbidden.', 403, request);
  }

  const formPayload = parseJsonSafe(formRow.payload, {});
  if (formPayload.form_status === 'submitted' || formPayload.form_status === 'approved') {
    return errorResponse('This payment form has already been submitted.', 409, request);
  }

  const p = await request.json().catch(() => null);
  const payerEmail = String(p && p.payer_email || '').replace(/<[^>]*>/g, '').trim().slice(0, 140);
  const payerNumber = String(p && p.payer_number || '').replace(/<[^>]*>/g, '').trim().slice(0, 120);
  const trxId = String(p && p.trx_id || '').replace(/<[^>]*>/g, '').trim().slice(0, 300);

  if (!payerNumber) return errorResponse('Payment Number / Bank Account is required.', 400, request);
  if (!trxId) return errorResponse('Transaction ID (TrxID) / Other Info is required.', 400, request);

  const updatedFormPayload = Object.assign({}, formPayload, {
    form_status: 'submitted',
    payer_email: payerEmail,
    payer_number: payerNumber,
    trx_id: trxId
  });

  const subMsgId = 'msg-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  const now = new Date().toISOString();
  const subPayload = {
    source_form_id: msgId,
    items: Array.isArray(formPayload.items) ? formPayload.items : [],
    total_amount: formPayload.total_amount || '',
    payer_email: payerEmail,
    payer_number: payerNumber,
    trx_id: trxId,
    form_status: 'submitted'
  };

  await env.DB.batch([
    env.DB.prepare('UPDATE messages SET payload = ? WHERE id = ?')
      .bind(JSON.stringify(updatedFormPayload), msgId),
    env.DB.prepare(`
      INSERT INTO messages (
        id, user_id, user_email, user_name, sender_role, sender_name,
        message_type, body, payload, is_read_by_user, is_read_by_admin, created_at
      ) VALUES (?, ?, ?, ?, 'user', ?, 'payment_submitted', ?, ?, 1, 0, ?)
    `).bind(
      subMsgId,
      formRow.user_id,
      formRow.user_email || formRow.user_id,
      formRow.user_name || actor.user.name || actorEmail,
      actor.user.name || formRow.user_name || actorEmail,
      'Submitted payment details for verification.',
      JSON.stringify(subPayload),
      now
    ),
    env.DB.prepare(`
      INSERT INTO notifications (id, user_id, user_email, type, title, body, href, is_read, created_at)
      VALUES (?, '__admin__', '__admin__', 'payment_submitted', ?, ?, ?, 0, ?)
    `).bind(
      'ntf-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
      'Payment submitted by ' + (formRow.user_name || payerEmail),
      'TrxID: ' + trxId + (formPayload.total_amount ? (' · ' + formPayload.total_amount) : ''),
      'messages.html?user=' + encodeURIComponent(formRow.user_id),
      now
    )
  ]);

  const savedSub = await env.DB.prepare('SELECT * FROM messages WHERE id = ?').bind(subMsgId).first();
  return jsonResponse({ ok: true, message: hydrateMessageRow(savedSub) }, 200, request);
}

async function handleApprovePayment(request, env, msgId) {
  const auth = await requirePermission(request, env, 'comments');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const row = await env.DB.prepare('SELECT * FROM messages WHERE id = ? LIMIT 1').bind(msgId).first();
  if (!row || !['payment_submitted', 'payment_form'].includes(row.message_type)) {
    return errorResponse('Payment submission not found.', 404, request);
  }

  const payload = parseJsonSafe(row.payload, {});
  const items = Array.isArray(payload.items) ? payload.items : [];
  if (!items.length) return errorResponse('No attached items to unlock.', 400, request);

  const now = new Date().toISOString();
  const targetEmail = String(row.user_email || row.user_id).trim().toLowerCase();
  const granter = (auth.actor && auth.actor.user && auth.actor.user.email) || 'admin@duburi.org';

  // Fetch live slugs so Open Now links are 100% accurate
  const [cRes, bRes] = await Promise.all([
    env.DB.prepare('SELECT id, slug, title, access_url FROM courses').all(),
    env.DB.prepare('SELECT id, slug, title_en, title_bn FROM books').all()
  ]);
  const cMap = {};
  (cRes.results || []).forEach((c) => { cMap[c.id] = c; });
  const bMap = {};
  (bRes.results || []).forEach((b) => { bMap[b.id] = b; });

  const enrichedItems = items.map((it) => {
    const isCourse = it.item_type === 'course';
    const meta = isCourse ? cMap[it.item_id] : bMap[it.item_id];
    const openUrl = isCourse
      ? ((meta && meta.access_url) ? meta.access_url : ('course.html?slug=' + encodeURIComponent((meta && meta.slug) || it.item_id)))
      : ('book.html?slug=' + encodeURIComponent((meta && meta.slug) || it.item_id));
    return Object.assign({}, it, {
      item_title: (meta ? (isCourse ? meta.title : (meta.title_en || meta.title_bn)) : it.item_title) || it.item_title,
      open_url: openUrl
    });
  });

  const stmts = [];

  // 1. Unlock every attached Premium Course / Book in one batch
  for (const it of enrichedItems) {
    const uaId = 'ua-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    stmts.push(
      env.DB.prepare(`
        INSERT INTO user_access (id, user_id, user_email, item_type, item_id, item_title, product_code, granted_by, granted_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_email, item_type, item_id) DO UPDATE SET
          item_title = excluded.item_title,
          product_code = excluded.product_code,
          granted_by = excluded.granted_by,
          granted_at = excluded.granted_at
      `).bind(uaId, targetEmail, targetEmail, it.item_type, it.item_id, it.item_title, it.product_code || '', granter, now)
    );
  }

  // 2. Mark payment submission & source payment form as approved
  const updatedSubPayload = Object.assign({}, payload, { form_status: 'approved', items: enrichedItems });
  stmts.push(env.DB.prepare('UPDATE messages SET payload = ?, is_read_by_admin = 1 WHERE id = ?').bind(JSON.stringify(updatedSubPayload), msgId));

  if (payload.source_form_id) {
    const srcForm = await env.DB.prepare('SELECT payload FROM messages WHERE id = ? LIMIT 1').bind(payload.source_form_id).first();
    if (srcForm) {
      const sp = Object.assign({}, parseJsonSafe(srcForm.payload, {}), { form_status: 'approved' });
      stmts.push(env.DB.prepare('UPDATE messages SET payload = ? WHERE id = ?').bind(JSON.stringify(sp), payload.source_form_id));
    }
  }

  // 3. Post congratulations chat message with direct Open Now links
  const namesList = enrichedItems.map((i) => i.item_title).join(', ');
  const grantMsgId = 'msg-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  const congratsText = 'Congratulations, you now have access to ' + namesList + '!';
  stmts.push(
    env.DB.prepare(`
      INSERT INTO messages (
        id, user_id, user_email, user_name, sender_role, sender_name,
        message_type, body, payload, is_read_by_user, is_read_by_admin, created_at
      ) VALUES (?, ?, ?, ?, 'admin', 'Duburi Admin', 'access_granted', ?, ?, 0, 1, ?)
    `).bind(
      grantMsgId, targetEmail, targetEmail, row.user_name || targetEmail,
      congratsText, JSON.stringify({ items: enrichedItems }), now
    )
  );

  // 4. Insert user notification
  const notifId = 'ntf-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  stmts.push(
    env.DB.prepare(`
      INSERT INTO notifications (id, user_id, user_email, type, title, body, href, is_read, created_at)
      VALUES (?, ?, ?, 'access_granted', ?, ?, ?, 0, ?)
    `).bind(
      notifId, targetEmail, targetEmail,
      'Access Granted!',
      congratsText,
      'account.html?tab=purchases',
      now
    )
  );

  await env.DB.batch(stmts);
  const savedMsg = await env.DB.prepare('SELECT * FROM messages WHERE id = ?').bind(grantMsgId).first();
  return jsonResponse({ ok: true, unlocked: enrichedItems, message: hydrateMessageRow(savedMsg) }, 200, request);
}

async function handleDeclinePayment(request, env, msgId) {
  const auth = await requirePermission(request, env, 'comments');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const row = await env.DB.prepare('SELECT * FROM messages WHERE id = ? LIMIT 1').bind(msgId).first();
  if (!row || !['payment_submitted', 'payment_form'].includes(row.message_type)) {
    return errorResponse('Payment submission not found.', 404, request);
  }

  const reqBody = await request.json().catch(() => ({}));
  const reason = String(reqBody && reqBody.reason || '').replace(/<[^>]*>/g, '').trim().slice(0, 1000);
  const payload = parseJsonSafe(row.payload, {});
  const now = new Date().toISOString();
  const targetEmail = String(row.user_email || row.user_id).trim().toLowerCase();

  const stmts = [];
  const updatedSub = Object.assign({}, payload, { form_status: 'declined', decline_reason: reason });
  stmts.push(env.DB.prepare('UPDATE messages SET payload = ?, is_read_by_admin = 1 WHERE id = ?').bind(JSON.stringify(updatedSub), msgId));

  // Automatically re-open the user's 3-field form so they can resubmit without starting over!
  const sourceFormId = payload.source_form_id || (row.message_type === 'payment_form' ? msgId : '');
  if (sourceFormId) {
    const srcForm = await env.DB.prepare('SELECT payload FROM messages WHERE id = ? LIMIT 1').bind(sourceFormId).first();
    if (srcForm) {
      const sp = Object.assign({}, parseJsonSafe(srcForm.payload, {}), {
        form_status: 'open',
        decline_reason: reason
      });
      stmts.push(env.DB.prepare('UPDATE messages SET payload = ? WHERE id = ?').bind(JSON.stringify(sp), sourceFormId));
    }
  }

  const decMsgId = 'msg-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  const decText = reason
    ? ('Payment could not be verified: ' + reason + ' — Please review and resubmit the payment form above.')
    : 'Payment could not be verified yet. Your payment form has been re-opened above so you can update and resubmit.';

  stmts.push(
    env.DB.prepare(`
      INSERT INTO messages (
        id, user_id, user_email, user_name, sender_role, sender_name,
        message_type, body, payload, is_read_by_user, is_read_by_admin, created_at
      ) VALUES (?, ?, ?, ?, 'admin', 'Duburi Admin', 'access_declined', ?, ?, 0, 1, ?)
    `).bind(
      decMsgId, targetEmail, targetEmail, row.user_name || targetEmail,
      decText, JSON.stringify({ items: payload.items || [], source_form_id: sourceFormId, reason }), now
    )
  );

  const notifId = 'ntf-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  stmts.push(
    env.DB.prepare(`
      INSERT INTO notifications (id, user_id, user_email, type, title, body, href, is_read, created_at)
      VALUES (?, ?, ?, 'access_declined', 'Payment Update Needed', ?, ?, 0, ?)
    `).bind(notifId, targetEmail, targetEmail, decText.slice(0, 180), 'messages.html', now)
  );

  await env.DB.batch(stmts);
  const savedMsg = await env.DB.prepare('SELECT * FROM messages WHERE id = ?').bind(decMsgId).first();
  return jsonResponse({ ok: true, message: hydrateMessageRow(savedMsg) }, 200, request);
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
      if (pathname === '/api/auth/login' && request.method === 'POST') {
        return await handleVerifyPasswordLogin(request, env);
      }
      if (pathname === '/api/auth/session') {
        if (request.method === 'POST') return await handleCreateOrSyncSession(request, env);
        if (request.method === 'GET') return await handleGetSession(request, env);
        if (request.method === 'DELETE') return await handleDeleteSession(request, env);
      }
      const adminResetPwMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)\/password$/);
      if (adminResetPwMatch && request.method === 'POST') {
        return await handleAdminResetUserPassword(request, env, adminResetPwMatch[1]);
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

      // --- COURSES CRUD & PREMIUM CATALOG API ---
      if (pathname === '/api/courses') {
        if (request.method === 'GET') return await handleListCourses(request, env, url);
        if (request.method === 'POST') return await handleUpsertCourse(request, env, null);
      }
      const courseMatch = pathname.match(/^\/api\/courses\/([^/]+)$/);
      if (courseMatch) {
        const cKey = decodeURIComponent(courseMatch[1]);
        if (request.method === 'GET') return await handleGetCourse(request, env, cKey);
        if (request.method === 'PUT' || request.method === 'PATCH') return await handleUpsertCourse(request, env, cKey);
        if (request.method === 'DELETE') return await handleDeleteCourse(request, env, cKey);
      }
      if (pathname === '/api/catalog/premium' && request.method === 'GET') {
        return await handlePremiumCatalog(request, env);
      }

      // --- PAYMENT SETTINGS, UNLOCKED ACCESS, UNREAD SUMMARY & NOTIFICATIONS ---
      if (pathname === '/api/settings/payment') {
        if (request.method === 'GET') return await handleGetPaymentSettings(request, env);
        if (request.method === 'PUT' || request.method === 'POST') return await handleSavePaymentSettings(request, env);
      }
      if (pathname === '/api/settings/home-featured-courses') {
        if (request.method === 'GET') return await handleGetHomeFeaturedCoursesSettings(request, env);
        if (request.method === 'PUT' || request.method === 'POST') return await handleSaveHomeFeaturedCoursesSettings(request, env);
      }
      if (pathname === '/api/my-access' && request.method === 'GET') {
        return await handleGetMyAccess(request, env);
      }
      if (pathname === '/api/unread-summary' && request.method === 'GET') {
        return await handleUnreadSummary(request, env);
      }
      if (pathname === '/api/notifications' && request.method === 'GET') {
        return await handleListNotifications(request, env, url);
      }
      if (pathname === '/api/notifications/read' && request.method === 'POST') {
        return await handleMarkNotificationsRead(request, env);
      }
      if (pathname === '/api/series/following' && request.method === 'GET') {
        return await handleGetFollowedSeries(request, env);
      }
      if (pathname === '/api/series/follow' && request.method === 'POST') {
        return await handleToggleFollowSeries(request, env);
      }

      // --- TEXT-ONLY MESSAGES INBOX & PAYMENT WORKFLOW ---
      if (pathname === '/api/messages/threads' && request.method === 'GET') {
        return await handleListMessageThreads(request, env);
      }
      if (pathname === '/api/messages') {
        if (request.method === 'GET') return await handleGetMessages(request, env, url);
        if (request.method === 'POST') return await handleCreateMessage(request, env);
      }
      const msgSubmitMatch = pathname.match(/^\/api\/messages\/([^/]+)\/submit-payment$/);
      if (msgSubmitMatch && request.method === 'POST') {
        return await handleSubmitPaymentForm(request, env, decodeURIComponent(msgSubmitMatch[1]));
      }
      const msgApproveMatch = pathname.match(/^\/api\/messages\/([^/]+)\/approve$/);
      if (msgApproveMatch && request.method === 'POST') {
        return await handleApprovePayment(request, env, decodeURIComponent(msgApproveMatch[1]));
      }
      const msgDeclineMatch = pathname.match(/^\/api\/messages\/([^/]+)\/decline$/);
      if (msgDeclineMatch && request.method === 'POST') {
        return await handleDeclinePayment(request, env, decodeURIComponent(msgDeclineMatch[1]));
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

      // --- R2 MEDIA UPLOAD / DELETE / ORPHAN CLEANUP ---
      if (pathname === '/api/media/upload' && request.method === 'POST') {
        return await handleMediaUpload(request, env);
      }
      if (pathname === '/api/media/delete' && request.method === 'POST') {
        return await handleMediaDeleteBatch(request, env);
      }
      if (pathname === '/api/media/cleanup' && request.method === 'POST') {
        return await handleMediaCleanupOrphans(request, env);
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
