/**
 * Duburi Shared Worker Helpers — CORS, JSON Responses, Session/RBAC Auth, R2 Cleanup & D1 Utilities
 */

import { DEFAULT_ROLE_DEFINITIONS, ensureSchema } from './schema.js';

export { DEFAULT_ROLE_DEFINITIONS, ensureSchema };

export function corsHeaders(request) {
  const origin = request ? (request.headers.get('Origin') || '') : '';
  const headers = {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Token, X-Duburi-Session, X-Duburi-User-Email, X-Duburi-User-Role, X-Duburi-Guest-Token, X-Duburi-Visitor',
    'Vary': 'Origin'
  };
  if (origin) {
    headers['Access-Control-Allow-Credentials'] = 'true';
  }
  return headers;
}

export function jsonResponse(data, status = 200, request = null, extraHeaders = {}) {
  const headers = Object.assign(
    { 'Content-Type': 'application/json; charset=utf-8' },
    request ? corsHeaders(request) : {},
    extraHeaders
  );
  return new Response(JSON.stringify(data), { status, headers });
}

export function errorResponse(message, status = 400, request = null) {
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

export function getSessionTokenFromRequest(request) {
  const headerTok = (request.headers.get('X-Duburi-Session') || '').trim();
  if (headerTok) return headerTok;
  const cookies = parseCookies(request);
  if (cookies.duburi_sid) return String(cookies.duburi_sid).trim();
  const bearer = getAuthToken(request);
  if (bearer && bearer.startsWith('dsess_')) return bearer;
  return '';
}

export function isDuburiCookieHost(request) {
  try {
    const h = new URL(request.url).hostname.toLowerCase();
    return h === 'duburi.org' || h.endsWith('.duburi.org');
  } catch (_) {
    return false;
  }
}

export function formatSessionSetCookie(token, request, maxAgeSeconds = 2592000) {
  const isProdDuburi = isDuburiCookieHost(request);
  const isHttps = (() => {
    try { return new URL(request.url).protocol === 'https:'; } catch (_) { return true; }
  })();
  const parts = [
    `duburi_sid=${encodeURIComponent(String(token || ''))}`,
    'Path=/',
    `Max-Age=${Math.max(0, Math.floor(Number(maxAgeSeconds) || 0))}`,
    'HttpOnly',
    'SameSite=Lax'
  ];
  if (isProdDuburi) parts.push('Domain=.duburi.org');
  if (isProdDuburi || isHttps) parts.push('Secure');
  return parts.join('; ');
}

export async function withCrossSubdomainSessionCookie(request, response, opts = {}) {
  if (!response || !isDuburiCookieHost(request)) return response;
  const headers = new Headers(response.headers);
  const existingCookies = typeof headers.getSetCookie === 'function'
    ? headers.getSetCookie()
    : (headers.get('Set-Cookie') ? [headers.get('Set-Cookie')] : []);

  let touched = false;
  const rewritten = [];

  for (const rawCookie of existingCookies) {
    if (/^\s*duburi_sid=/i.test(rawCookie)) {
      touched = true;
      const hasDomain = /(?:^|;)\s*Domain=/i.test(rawCookie);
      const hasSecure = /(?:^|;)\s*Secure(?:\s*;|$)/i.test(rawCookie);
      const hasHttpOnly = /(?:^|;)\s*HttpOnly(?:\s*;|$)/i.test(rawCookie);
      const hasSameSite = /(?:^|;)\s*SameSite=/i.test(rawCookie);
      const hasPath = /(?:^|;)\s*Path=/i.test(rawCookie);
      let updated = rawCookie.trim();
      if (!hasDomain) updated += '; Domain=.duburi.org';
      if (!hasPath) updated += '; Path=/';
      if (!hasSecure) updated += '; Secure';
      if (!hasHttpOnly) updated += '; HttpOnly';
      if (!hasSameSite) updated += '; SameSite=Lax';
      rewritten.push(updated);
    } else {
      rewritten.push(rawCookie);
    }
  }

  if (opts.isLogout) {
    // Clear both legacy host-only cookie AND .duburi.org cross-subdomain cookie
    touched = true;
    rewritten.push('duburi_sid=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax');
    rewritten.push('duburi_sid=; Domain=.duburi.org; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax');
  } else if (opts.upgradeOnValid && !touched && response.status === 200) {
    // Seamlessly upgrade an already signed-in duburi.org session cookie to Domain=.duburi.org
    const tok = getSessionTokenFromRequest(request);
    if (tok) {
      try {
        const cloned = await response.clone().json();
        if (cloned && cloned.authenticated) {
          touched = true;
          rewritten.push(formatSessionSetCookie(tok, request, 2592000));
        }
      } catch (_) {}
    }
  }

  if (!touched) return response;

  headers.delete('Set-Cookie');
  const seen = new Set();
  for (const c of rewritten) {
    if (!seen.has(c)) {
      seen.add(c);
      headers.append('Set-Cookie', c);
    }
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

function hasValidExternalApiToken(request, env) {
  const expected = String(env.ADMIN_API_TOKEN || '').trim();
  if (!expected) return false;
  const provided = getAuthToken(request);
  return Boolean(provided && timingSafeEqual(provided, expected));
}

export function normalizeRoleRow(row) {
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

export async function lookupRolePermissions(db, roleSlug) {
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

export async function resolveActor(request, env) {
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

export function actorHasPermission(actor, perm) {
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

export async function requirePermission(request, env, perm = 'upload') {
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

export async function isAdminRequest(request, env) {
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

export function randomHex(byteCount = 16) {
  const bytes = new Uint8Array(byteCount);
  crypto.getRandomValues(bytes);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export function makeSlug(text, fallback = 'writing') {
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

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function makeAutoExcerpt(bodyText) {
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

export function stripMarkdownForSpeech(text) {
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

export function parseJsonSafe(str, fallback) {
  if (str && typeof str === 'object') return str;
  try {
    return JSON.parse(str);
  } catch (_) {
    return fallback;
  }
}

export function encodeAudioKeyPath(key) {
  return String(key || '')
    .split('/')
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

export function formatBookPricePair(priceBdt, priceUsd) {
  const bdt = String(priceBdt || '').trim();
  const rawUsd = String(priceUsd || '').trim();
  const usd = rawUsd ? (/^[$€£]/.test(rawUsd) || /usd/i.test(rawUsd) ? rawUsd : ('$' + rawUsd)) : '';
  const parts = [];
  if (bdt) parts.push(bdt);
  if (usd) parts.push(usd);
  return parts.join(' · ');
}

export async function generateNextProductCode(db, tableName, prefix) {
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

export async function getSettingValue(db, key, fallback = '') {
  if (!db) return fallback;
  try {
    const row = await db.prepare('SELECT value FROM site_settings WHERE key = ? LIMIT 1').bind(key).first();
    return row ? String(row.value || '') : fallback;
  } catch (_) {
    return fallback;
  }
}

export async function setSettingValue(db, key, value) {
  const now = new Date().toISOString();
  await db.prepare(`
    INSERT INTO site_settings (key, value, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `).bind(key, String(value || ''), now).run();
}

const VALID_MEDIA_DELETE_FOLDERS = ['audio/', 'writings/', 'covers/', 'books/', 'courses/', 'videos/', 'avatars/'];

export function normalizeValidMediaKey(raw) {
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

export function extractMediaKeysFromWritingRow(row) {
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

export function extractMediaKeysFromBookRows(bookRow, pageRows, chapterRows) {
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

export async function collectAllActiveD1MediaKeys(db, opts = {}) {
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

  try {
    const vRes = await db.prepare('SELECT id, thumbnail_url, video_url FROM videos').all();
    const vRows = vRes.results || [];
    for (const row of vRows) {
      const tk = normalizeValidMediaKey(row && row.thumbnail_url);
      if (tk) active.add(tk);
      const vk = normalizeValidMediaKey(row && row.video_url);
      if (vk) active.add(vk);
    }
  } catch (_) {}

  return active;
}

export async function deleteR2KeysSafely(bucket, candidateKeys, activeRefSet = null) {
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

export async function notifyAllUsersNewUpload(db, { type, title, body, href, onlyEmails = null, excludeEmails = null }) {
  if (!db) return 0;
  try {
    const excludeSet = new Set(
      (Array.isArray(excludeEmails) ? excludeEmails : [])
        .map((e) => String(e || '').trim().toLowerCase())
        .filter(Boolean)
    );
    const recipients = new Set();

    if (Array.isArray(onlyEmails)) {
      onlyEmails.forEach((e) => {
        const em = String(e || '').trim().toLowerCase();
        if (em && em.includes('@') && !excludeSet.has(em)) recipients.add(em);
      });
    } else {
      const [uRes, sRes] = await Promise.all([
        db.prepare("SELECT DISTINCT lower(email) AS email FROM users WHERE is_blocked = 0 AND email LIKE '%@%'").all(),
        db.prepare("SELECT DISTINCT lower(email) AS email FROM user_sessions WHERE email LIKE '%@%'").all()
      ]);
      const blockedRes = await db.prepare("SELECT lower(email) AS email FROM users WHERE is_blocked = 1").all();
      const blockedSet = new Set((blockedRes.results || []).map((r) => String(r.email || '').trim().toLowerCase()));

      (uRes.results || []).concat(sRes.results || []).forEach((r) => {
        const em = String(r && r.email || '').trim().toLowerCase();
        if (em && em.includes('@') && !blockedSet.has(em) && !excludeSet.has(em)) {
          recipients.add(em);
        }
      });
    }

    const emailList = Array.from(recipients);
    if (!emailList.length) return 0;

    const now = new Date().toISOString();
    const safeType = String(type || 'new_upload').trim().slice(0, 40);
    const safeTitle = String(title || 'New upload').trim().slice(0, 140);
    const safeBody = String(body || '').trim().slice(0, 220);
    const safeHref = String(href || 'index.html').trim().slice(0, 220);

    const stmts = emailList.map((em, idx) => {
      const nId = 'ntf-' + Date.now().toString(36) + '-' + idx + '-' + Math.random().toString(36).slice(2, 6);
      return db.prepare(`
        INSERT INTO notifications (id, user_id, user_email, type, title, body, href, is_read, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
      `).bind(nId, em, em, safeType, safeTitle, safeBody, safeHref, now);
    });

    for (let i = 0; i < stmts.length; i += 50) {
      await db.batch(stmts.slice(i, i + 50));
    }
    try {
      const { dispatchWebPush } = await import('../routes/push.js');
      await dispatchWebPush({ DB: db }, null, {
        toEmails: emailList,
        title: safeTitle,
        body: safeBody,
        href: safeHref,
        tag: 'duburi-upload-' + safeType
      });
    } catch (_) {}
    return emailList.length;
  } catch (_) {
    return 0;
  }
}
