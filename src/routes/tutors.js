/**
 * Duburi Personal Tutors API Module
 * Public endpoints:
 *   - GET  /api/tutors               -> All active tutors with auto-matched published books, writings & courses
 *   - GET  /api/tutors/:slug         -> Single tutor full profile, credentials, books, writings, courses, services & class notice
 * Authenticated Tutor endpoints:
 *   - GET  /api/tutor/me             -> Active tutor profile for signed-in tutor (or admin)
 *   - POST /api/tutor/quick-update   -> Update recurring zoom_link, class_notice, and basic profile fields
 * Admin Tutor management endpoints:
 *   - GET    /api/admin/tutors       -> List all tutors (active + inactive) for Admin Studio
 *   - POST   /api/admin/tutors       -> Create or assign a tutor profile to a user
 *   - PUT    /api/admin/tutors/:id   -> Update or toggle is_active on a tutor profile
 *   - DELETE /api/admin/tutors/:id   -> Remove a tutor profile
 */

import {
  actorHasPermission,
  ensureSchema,
  errorResponse,
  formatBookPricePair,
  jsonResponse,
  makeSlug,
  parseJsonSafe,
  requirePermission,
  resolveActor
} from '../lib/helpers.js';

function normalizeStringList(val) {
  if (Array.isArray(val)) {
    return val.map((x) => String(x || '').trim()).filter(Boolean).slice(0, 24);
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      const parsed = parseJsonSafe(trimmed, null);
      if (Array.isArray(parsed)) {
        return parsed.map((x) => String(x || '').trim()).filter(Boolean).slice(0, 24);
      }
    }
    return trimmed.split(/[,\n]+/).map((x) => x.trim()).filter(Boolean).slice(0, 24);
  }
  return [];
}

function normalizeTuitionServices(raw) {
  let arr = raw;
  if (typeof raw === 'string') {
    arr = parseJsonSafe(raw, []);
  }
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((item) => item && typeof item === 'object' && String(item.title || item.name || '').trim())
    .slice(0, 20)
    .map((item) => ({
      title: String(item.title || item.name || '').trim().slice(0, 140),
      subtitle: String(item.subtitle || '').trim().slice(0, 140),
      description: String(item.description || '').trim().slice(0, 600),
      schedule: String(item.schedule || item.duration || '').trim().slice(0, 120),
      fee: String(item.fee || item.price || '').trim().slice(0, 80),
      mode: String(item.mode || 'One-on-One').trim().slice(0, 60)
    }));
}

function normalizeTelegramUsername(raw) {
  return String(raw || '')
    .trim()
    .replace(/^https?:\/\/(?:t\.me|telegram\.me)\//i, '')
    .replace(/^@+/, '')
    .replace(/[^A-Za-z0-9_]/g, '')
    .slice(0, 64);
}

function normalizeSafeMeetingUrl(raw) {
  const s = String(raw || '').trim().slice(0, 500);
  if (!s) return '';
  if (/^https?:\/\/[^\s"'<>]+$/i.test(s)) return s;
  return '';
}

function computeMonogram(displayName, provided) {
  const clean = String(provided || '').trim().toUpperCase().slice(0, 3);
  if (clean) return clean;
  const parts = String(displayName || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'DT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function hydrateTutorRow(row, opts = {}) {
  if (!row) return null;
  const includePrivate = Boolean(opts.includePrivate);
  const subjects = normalizeStringList(row.subjects);
  const languages = normalizeStringList(row.languages);
  const tuitionServices = normalizeTuitionServices(row.tuition_services_json);
  const out = {
    id: row.id,
    user_id: row.user_id || '',
    slug: row.slug,
    display_name: row.display_name || '',
    monogram: computeMonogram(row.display_name, row.monogram),
    headline: row.headline || '',
    bio: row.bio || '',
    qualifications: row.qualifications || '',
    subjects,
    languages,
    telegram_username: normalizeTelegramUsername(row.telegram_username),
    tuition_services: tuitionServices,
    class_notice: row.class_notice || '',
    notice_updated_at: row.notice_updated_at || '',
    is_active: Boolean(row.is_active),
    created_at: row.created_at || ''
  };
  if (includePrivate) {
    out.zoom_link = row.zoom_link || '';
  } else {
    out.has_zoom_link = Boolean(String(row.zoom_link || '').trim());
  }
  return out;
}

function normalizeMatchToken(str) {
  return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function buildTutorMatcher(tutorRow, userRow) {
  const uid = normalizeMatchToken(tutorRow.user_id);
  const userEmail = normalizeMatchToken(userRow && userRow.email);
  const userRealId = normalizeMatchToken(userRow && userRow.id);
  const displayName = normalizeMatchToken(tutorRow.display_name);
  const slugToken = normalizeMatchToken(tutorRow.slug);
  const nameSlug = displayName ? makeSlug(displayName, '') : '';
  const userName = normalizeMatchToken(userRow && userRow.name);

  const idSet = new Set([uid, userRealId, userEmail].filter(Boolean));
  const nameSet = new Set([displayName, userName].filter(Boolean));
  const slugSet = new Set([slugToken, nameSlug].filter(Boolean));

  return {
    matchesWriting(w) {
      if (!w) return false;
      const wUid = normalizeMatchToken(w.author_id);
      const wEmail = normalizeMatchToken(w.author_email);
      const wName = normalizeMatchToken(w.author_name);
      const wNameSlug = wName ? makeSlug(wName, '') : '';
      if (wUid && idSet.has(wUid)) return true;
      if (wEmail && idSet.has(wEmail)) return true;
      if (wName && nameSet.has(wName)) return true;
      if (wNameSlug && slugSet.has(wNameSlug)) return true;
      return false;
    },
    matchesBook(b) {
      if (!b) return false;
      const aEn = normalizeMatchToken(b.author_en);
      const aBn = normalizeMatchToken(b.author_bn);
      const aEnSlug = aEn ? makeSlug(aEn, '') : '';
      if (aEn && nameSet.has(aEn)) return true;
      if (aBn && nameSet.has(aBn)) return true;
      if (aEnSlug && slugSet.has(aEnSlug)) return true;
      return false;
    },
    matchesCourse(c) {
      if (!c) return false;
      const inst = normalizeMatchToken(c.instructor);
      const instSlug = inst ? makeSlug(inst, '') : '';
      if (inst && nameSet.has(inst)) return true;
      if (instSlug && slugSet.has(instSlug)) return true;
      return false;
    }
  };
}

function projectPublicWritingSummary(w) {
  return {
    id: w.id,
    slug: w.slug,
    title: w.title || '',
    bn_subtitle: w.bn_subtitle || '',
    category: w.category || 'Reflections',
    excerpt: w.excerpt || '',
    cover_image: w.cover_image || '',
    series_name: w.series_name || '',
    series_part: w.series_part != null ? Number(w.series_part) : null,
    author_name: w.author_name || 'Duburi',
    published_at: w.published_at || ''
  };
}

function projectPublicBookSummary(b) {
  return {
    id: b.id,
    slug: b.slug,
    title_en: b.title_en || '',
    title_bn: b.title_bn || '',
    author_en: b.author_en || 'Duburi',
    author_bn: b.author_bn || '',
    cover_url: b.cover_url || '',
    category: b.category || 'Reflections',
    access_type: b.access_type === 'premium' ? 'premium' : 'free',
    price: formatBookPricePair(b.price, b.price_usd),
    language_mode: b.language_mode || '',
    created_at: b.created_at || ''
  };
}

function projectPublicCourseSummary(c) {
  return {
    id: c.id,
    slug: c.slug,
    title: c.title || '',
    bn_subtitle: c.bn_subtitle || '',
    badge_label: c.badge_label || 'Course Series',
    episodes_label: c.episodes_label || 'Video Series',
    duration: c.duration || '',
    access_type: c.access_type === 'premium' ? 'premium' : 'free',
    price: c.price || '',
    instructor: c.instructor || 'Duburi'
  };
}

async function loadPublishedCatalogForTutorMatching(db) {
  const [wRes, bRes, cRes, uRes] = await Promise.all([
    db.prepare(`
      SELECT id, slug, title, bn_subtitle, category, excerpt, cover_image,
             series_name, series_part, author_id, author_name, author_email, published_at
      FROM writings
      WHERE status = 'published' AND access_level != 'private'
      ORDER BY published_at DESC, created_at DESC
    `).all(),
    db.prepare(`
      SELECT id, slug, title_en, title_bn, author_en, author_bn, cover_url,
             category, access_type, price, price_usd, language_mode, created_at
      FROM books
      WHERE status = 'published' AND access_level != 'private'
      ORDER BY created_at DESC
    `).all(),
    db.prepare(`
      SELECT id, slug, title, bn_subtitle, badge_label, episodes_label, duration,
             access_type, price, instructor
      FROM courses
      WHERE status = 'published' AND access_level != 'private'
      ORDER BY sort_order ASC, created_at DESC
    `).all(),
    db.prepare('SELECT id, email, name FROM users').all()
  ]);

  const userByKey = new Map();
  for (const u of (uRes.results || [])) {
    if (u.id) userByKey.set(normalizeMatchToken(u.id), u);
    if (u.email) userByKey.set(normalizeMatchToken(u.email), u);
  }

  return {
    writings: wRes.results || [],
    books: bRes.results || [],
    courses: cRes.results || [],
    userByKey
  };
}

function attachCatalogToTutor(tutorRow, catalog, opts = {}) {
  const userRow = catalog.userByKey.get(normalizeMatchToken(tutorRow.user_id)) || null;
  const matcher = buildTutorMatcher(tutorRow, userRow);
  const matchedBooks = catalog.books.filter((b) => matcher.matchesBook(b)).map(projectPublicBookSummary);
  const matchedWritings = catalog.writings.filter((w) => matcher.matchesWriting(w)).map(projectPublicWritingSummary);
  const matchedCourses = catalog.courses.filter((c) => matcher.matchesCourse(c)).map(projectPublicCourseSummary);
  const hydrated = hydrateTutorRow(tutorRow, opts);
  hydrated.books = matchedBooks;
  hydrated.writings = matchedWritings;
  hydrated.courses = matchedCourses;
  hydrated.books_count = matchedBooks.length;
  hydrated.writings_count = matchedWritings.length;
  hydrated.courses_count = matchedCourses.length;
  return hydrated;
}

async function findTutorForActor(db, actor, requestedSlugOrId = '') {
  if (!actor || !actor.authenticated || !actor.user) return null;
  const isAdmin = actorHasPermission(actor, 'admin');
  const reqKey = String(requestedSlugOrId || '').trim();

  if (isAdmin && reqKey) {
    const byReq = await db.prepare(
      'SELECT * FROM tutors WHERE id = ? OR slug = ? LIMIT 1'
    ).bind(reqKey, reqKey).first();
    if (byReq) return byReq;
  }

  const uid = String(actor.user.id || '').trim();
  const email = String(actor.user.email || '').trim().toLowerCase();
  const row = await db.prepare(
    'SELECT * FROM tutors WHERE (user_id = ? OR lower(user_id) = ?) LIMIT 1'
  ).bind(uid || '__none__', email || '__none__').first();

  if (row && (row.is_active || isAdmin)) return row;

  if (isAdmin && !reqKey) {
    const firstActive = await db.prepare(
      'SELECT * FROM tutors ORDER BY is_active DESC, created_at ASC LIMIT 1'
    ).first();
    if (firstActive) return firstActive;
  }
  return null;
}

export async function handleListTutors(request, env) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const [tRes, catalog] = await Promise.all([
    env.DB.prepare('SELECT * FROM tutors WHERE is_active = 1 ORDER BY created_at ASC, display_name ASC').all(),
    loadPublishedCatalogForTutorMatching(env.DB)
  ]);

  const tutors = (tRes.results || []).map((row) => attachCatalogToTutor(row, catalog, { includePrivate: false }));
  return jsonResponse({ ok: true, tutors }, 200, request, {
    'Cache-Control': 'public, max-age=20, stale-while-revalidate=90'
  });
}

export async function handleGetTutor(request, env, slugOrId) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const key = String(slugOrId || '').trim();
  if (!key) return errorResponse('Tutor slug is required.', 400, request);

  const actor = await resolveActor(request, env);
  const isAdmin = actor.authenticated && actorHasPermission(actor, 'admin');

  const row = await env.DB.prepare(
    'SELECT * FROM tutors WHERE (slug = ? OR id = ?)' + (isAdmin ? '' : ' AND is_active = 1') + ' LIMIT 1'
  ).bind(key, key).first();

  if (!row) return errorResponse('Tutor not found.', 404, request);

  const isOwner = Boolean(
    actor.authenticated && actor.user && (
      (actor.user.id && String(row.user_id) === String(actor.user.id)) ||
      (actor.user.email && String(row.user_id || '').toLowerCase() === String(actor.user.email).toLowerCase())
    )
  );
  const includePrivate = isAdmin || isOwner;
  const catalog = await loadPublishedCatalogForTutorMatching(env.DB);
  const tutor = attachCatalogToTutor(row, catalog, { includePrivate });

  const cacheHdr = includePrivate
    ? { 'Cache-Control': 'private, no-store' }
    : { 'Cache-Control': 'public, max-age=20, stale-while-revalidate=90' };
  return jsonResponse({ ok: true, tutor }, 200, request, cacheHdr);
}

export async function handleGetTutorMe(request, env, url) {
  const actor = await resolveActor(request, env);
  if (actor.blocked) return errorResponse(actor.error || 'Account is blocked.', 403, request);
  if (!actor.authenticated) return errorResponse('Please sign in to access your tutor dashboard.', 401, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const reqSlug = url ? (url.searchParams.get('slug') || url.searchParams.get('id') || '') : '';
  const row = await findTutorForActor(env.DB, actor, reqSlug);
  if (!row) {
    return jsonResponse({ ok: true, is_tutor: false, tutor: null }, 200, request, {
      'Cache-Control': 'private, no-store'
    });
  }

  const catalog = await loadPublishedCatalogForTutorMatching(env.DB);
  const tutor = attachCatalogToTutor(row, catalog, { includePrivate: true });
  return jsonResponse({ ok: true, is_tutor: true, tutor }, 200, request, {
    'Cache-Control': 'private, no-store'
  });
}

export async function handleTutorQuickUpdate(request, env) {
  const actor = await resolveActor(request, env);
  if (actor.blocked) return errorResponse(actor.error || 'Account is blocked.', 403, request);
  if (!actor.authenticated) return errorResponse('Please sign in to update your tutor profile.', 401, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  if (!p || typeof p !== 'object') return errorResponse('Invalid JSON payload.', 400, request);

  const isAdmin = actorHasPermission(actor, 'admin');
  const reqTarget = isAdmin ? String(p.tutor_id || p.id || p.slug || '').trim() : '';
  const row = await findTutorForActor(env.DB, actor, reqTarget);
  if (!row) {
    return errorResponse('No active tutor profile is assigned to your account.', 403, request);
  }

  const now = new Date().toISOString();
  const displayName = p.display_name !== undefined
    ? (String(p.display_name || '').trim().slice(0, 100) || row.display_name)
    : row.display_name;
  const monogram = p.monogram !== undefined
    ? computeMonogram(displayName, p.monogram)
    : computeMonogram(displayName, row.monogram);
  const headline = p.headline !== undefined ? String(p.headline || '').trim().slice(0, 180) : row.headline;
  const bio = p.bio !== undefined ? String(p.bio || '').trim().slice(0, 2500) : row.bio;
  const qualifications = p.qualifications !== undefined ? String(p.qualifications || '').trim().slice(0, 1200) : row.qualifications;
  const subjectsStr = p.subjects !== undefined ? JSON.stringify(normalizeStringList(p.subjects)) : row.subjects;
  const languagesStr = p.languages !== undefined ? JSON.stringify(normalizeStringList(p.languages)) : row.languages;
  const telegram = p.telegram_username !== undefined
    ? normalizeTelegramUsername(p.telegram_username)
    : row.telegram_username;
  const servicesStr = (p.tuition_services !== undefined || p.tuition_services_json !== undefined)
    ? JSON.stringify(normalizeTuitionServices(p.tuition_services !== undefined ? p.tuition_services : p.tuition_services_json))
    : row.tuition_services_json;

  let zoomLink = row.zoom_link || '';
  if (p.zoom_link !== undefined) {
    const rawZoom = String(p.zoom_link || '').trim();
    if (rawZoom && !normalizeSafeMeetingUrl(rawZoom)) {
      return errorResponse('Meeting link must start with https:// or http://.', 400, request);
    }
    zoomLink = normalizeSafeMeetingUrl(rawZoom);
  }

  let classNotice = row.class_notice || '';
  let noticeUpdatedAt = row.notice_updated_at || '';
  if (p.class_notice !== undefined) {
    const nextNotice = String(p.class_notice || '').replace(/<[^>]*>/g, '').trim().slice(0, 1000);
    if (nextNotice !== classNotice) {
      noticeUpdatedAt = nextNotice ? now : '';
    }
    classNotice = nextNotice;
  }

  await env.DB.prepare(`
    UPDATE tutors SET
      display_name = ?,
      monogram = ?,
      headline = ?,
      bio = ?,
      qualifications = ?,
      subjects = ?,
      languages = ?,
      telegram_username = ?,
      tuition_services_json = ?,
      zoom_link = ?,
      class_notice = ?,
      notice_updated_at = ?
    WHERE id = ?
  `).bind(
    displayName, monogram, headline, bio, qualifications,
    subjectsStr, languagesStr, telegram, servicesStr,
    zoomLink, classNotice, noticeUpdatedAt, row.id
  ).run();

  const updated = await env.DB.prepare('SELECT * FROM tutors WHERE id = ? LIMIT 1').bind(row.id).first();
  const catalog = await loadPublishedCatalogForTutorMatching(env.DB);
  return jsonResponse({
    ok: true,
    tutor: attachCatalogToTutor(updated, catalog, { includePrivate: true })
  }, 200, request, { 'Cache-Control': 'private, no-store' });
}

export async function handleAdminListTutors(request, env) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const [tRes, catalog] = await Promise.all([
    env.DB.prepare('SELECT * FROM tutors ORDER BY is_active DESC, created_at DESC').all(),
    loadPublishedCatalogForTutorMatching(env.DB)
  ]);

  const tutors = (tRes.results || []).map((row) => attachCatalogToTutor(row, catalog, { includePrivate: true }));
  return jsonResponse({ ok: true, tutors }, 200, request, { 'Cache-Control': 'private, no-store' });
}

export async function handleAdminUpsertTutor(request, env, existingId = null) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  if (!p || typeof p !== 'object') return errorResponse('Invalid JSON payload.', 400, request);

  const now = new Date().toISOString();
  const lookupKey = existingId || String(p.id || '').trim();
  const userIdIn = String(p.user_id || p.email || '').trim().toLowerCase();

  let existing = null;
  if (lookupKey) {
    existing = await env.DB.prepare('SELECT * FROM tutors WHERE id = ? OR slug = ? LIMIT 1')
      .bind(lookupKey, lookupKey).first();
  }
  if (!existing && userIdIn) {
    existing = await env.DB.prepare('SELECT * FROM tutors WHERE lower(user_id) = ? LIMIT 1')
      .bind(userIdIn).first();
  }

  const id = (existing && existing.id) || lookupKey || ('tutor-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6));
  const userId = userIdIn || (existing && existing.user_id) || '';
  const displayName = String(p.display_name != null ? p.display_name : (existing && existing.display_name) || '').trim().slice(0, 100);
  if (!displayName) return errorResponse('Tutor display_name is required.', 400, request);

  const baseSlug = makeSlug(p.slug || (existing && existing.slug) || displayName, 'tutor');
  let slug = baseSlug;
  const conflict = await env.DB.prepare('SELECT id FROM tutors WHERE slug = ? AND id != ? LIMIT 1').bind(slug, id).first();
  if (conflict) slug = baseSlug + '-' + Date.now().toString(36).slice(-4);

  const monogram = computeMonogram(displayName, p.monogram !== undefined ? p.monogram : (existing && existing.monogram));
  const headline = String(p.headline != null ? p.headline : (existing && existing.headline) || '').trim().slice(0, 180);
  const bio = String(p.bio != null ? p.bio : (existing && existing.bio) || '').trim().slice(0, 2500);
  const qualifications = String(p.qualifications != null ? p.qualifications : (existing && existing.qualifications) || '').trim().slice(0, 1200);
  const subjectsStr = p.subjects !== undefined
    ? JSON.stringify(normalizeStringList(p.subjects))
    : ((existing && existing.subjects) || '[]');
  const languagesStr = p.languages !== undefined
    ? JSON.stringify(normalizeStringList(p.languages))
    : ((existing && existing.languages) || '[]');
  const telegram = p.telegram_username !== undefined
    ? normalizeTelegramUsername(p.telegram_username)
    : ((existing && existing.telegram_username) || '');
  const servicesStr = (p.tuition_services !== undefined || p.tuition_services_json !== undefined)
    ? JSON.stringify(normalizeTuitionServices(p.tuition_services !== undefined ? p.tuition_services : p.tuition_services_json))
    : ((existing && existing.tuition_services_json) || '[]');

  let zoomLink = (existing && existing.zoom_link) || '';
  if (p.zoom_link !== undefined) {
    const rawZoom = String(p.zoom_link || '').trim();
    if (rawZoom && !normalizeSafeMeetingUrl(rawZoom)) {
      return errorResponse('Meeting link must start with https:// or http://.', 400, request);
    }
    zoomLink = normalizeSafeMeetingUrl(rawZoom);
  }

  let classNotice = (existing && existing.class_notice) || '';
  let noticeUpdatedAt = (existing && existing.notice_updated_at) || '';
  if (p.class_notice !== undefined) {
    const nextNotice = String(p.class_notice || '').replace(/<[^>]*>/g, '').trim().slice(0, 1000);
    if (nextNotice !== classNotice) noticeUpdatedAt = nextNotice ? now : '';
    classNotice = nextNotice;
  }

  const isActive = p.is_active !== undefined
    ? (p.is_active ? 1 : 0)
    : (existing ? Number(existing.is_active) : 1);
  const createdAt = (existing && existing.created_at) || now;

  await env.DB.prepare(`
    INSERT INTO tutors (
      id, user_id, slug, display_name, monogram, headline, bio, qualifications,
      subjects, languages, telegram_username, tuition_services_json,
      zoom_link, class_notice, notice_updated_at, is_active, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      user_id = excluded.user_id,
      slug = excluded.slug,
      display_name = excluded.display_name,
      monogram = excluded.monogram,
      headline = excluded.headline,
      bio = excluded.bio,
      qualifications = excluded.qualifications,
      subjects = excluded.subjects,
      languages = excluded.languages,
      telegram_username = excluded.telegram_username,
      tuition_services_json = excluded.tuition_services_json,
      zoom_link = excluded.zoom_link,
      class_notice = excluded.class_notice,
      notice_updated_at = excluded.notice_updated_at,
      is_active = excluded.is_active
  `).bind(
    id, userId, slug, displayName, monogram, headline, bio, qualifications,
    subjectsStr, languagesStr, telegram, servicesStr,
    zoomLink, classNotice, noticeUpdatedAt, isActive, createdAt
  ).run();

  const saved = await env.DB.prepare('SELECT * FROM tutors WHERE id = ? LIMIT 1').bind(id).first();
  const catalog = await loadPublishedCatalogForTutorMatching(env.DB);
  return jsonResponse({
    ok: true,
    tutor: attachCatalogToTutor(saved, catalog, { includePrivate: true })
  }, existing ? 200 : 201, request, { 'Cache-Control': 'private, no-store' });
}

export async function handleAdminDeleteTutor(request, env, id) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const key = String(id || '').trim();
  await env.DB.prepare('DELETE FROM tutors WHERE id = ? OR slug = ?').bind(key, key).run();
  return jsonResponse({ ok: true, deleted: key }, 200, request);
}
