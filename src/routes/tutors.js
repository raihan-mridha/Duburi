/**
 * Duburi Personal Tutors, Monthly Tuition Programs & Student Subscriptions API (v131)
 */

import {
  actorHasPermission,
  ensureSchema,
  errorResponse,
  formatBookPricePair,
  jsonResponse,
  makeSlug,
  parseJsonSafe,
  resolveActor
} from '../lib/helpers.js';

export const ALLOWED_WEEKDAYS = [
  'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'
];

export function normalizeStringList(val) {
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

export function normalizeFixedDays(val) {
  const raw = normalizeStringList(val);
  const out = [];
  for (const item of raw) {
    const low = item.toLowerCase();
    const matched = ALLOWED_WEEKDAYS.find((d) => d.toLowerCase() === low || d.toLowerCase().startsWith(low.slice(0, 3)));
    if (matched && !out.includes(matched)) out.push(matched);
  }
  return out.slice(0, 7);
}

export function normalizeGender(raw) {
  const g = String(raw || '').trim().toLowerCase();
  return g === 'male' ? 'male' : 'female';
}

export function normalizeAudience(raw) {
  const a = String(raw || '').trim().toLowerCase();
  if (a === 'sisters' || a === 'female') return 'sisters';
  if (a === 'brothers' || a === 'male') return 'brothers';
  return 'all';
}

export function normalizeTuitionServices(raw) {
  let arr = raw;
  if (typeof raw === 'string') arr = parseJsonSafe(raw, []);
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

export function normalizeSafeMeetingUrl(raw) {
  const s = String(raw || '').trim().slice(0, 500);
  if (!s) return '';
  if (/^https?:\/\/[^\s"'<>]+$/i.test(s)) return s;
  return '';
}

export function normalizeSafeVideoUrl(raw) {
  const s = String(raw || '').trim().slice(0, 600);
  if (!s) return '';
  if (/^(?:https?:\/\/|\/media\/)[^\s"'<>]+$/i.test(s)) return s;
  return '';
}

export function computeMonogram(displayName, provided) {
  const clean = String(provided || '').trim().toUpperCase().slice(0, 3);
  if (clean) return clean;
  const parts = String(displayName || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'DT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function hydrateTutorRow(row, opts = {}) {
  if (!row) return null;
  const includePrivate = Boolean(opts.includePrivate);
  const subjects = normalizeStringList(row.subjects);
  const languages = normalizeStringList(row.languages);
  const tuitionServices = normalizeTuitionServices(row.tuition_services_json);
  const out = {
    id: row.id,
    user_id: includePrivate ? (row.user_id || '') : '',
    slug: row.slug,
    display_name: row.display_name || '',
    monogram: computeMonogram(row.display_name, row.monogram),
    gender: normalizeGender(row.gender),
    is_dummy: Boolean(Number(row.is_dummy || 0)),
    headline: row.headline || '',
    bio: row.bio || '',
    qualifications: row.qualifications || '',
    subjects,
    languages,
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

export function hydrateTutorMini(row) {
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    display_name: row.display_name || '',
    monogram: computeMonogram(row.display_name, row.monogram),
    gender: normalizeGender(row.gender),
    is_dummy: Boolean(Number(row.is_dummy || 0)),
    headline: row.headline || '',
    qualifications: row.qualifications || '',
    subjects: normalizeStringList(row.subjects),
    languages: normalizeStringList(row.languages)
  };
}

function normalizeMatchToken(str) {
  return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function buildTutorMatcher(tutorRow, userRow) {
  const tid = normalizeMatchToken(tutorRow.id);
  const uid = normalizeMatchToken(tutorRow.user_id);
  const userEmail = normalizeMatchToken(userRow && userRow.email);
  const userRealId = normalizeMatchToken(userRow && userRow.id);
  const displayName = normalizeMatchToken(tutorRow.display_name);
  const slugToken = normalizeMatchToken(tutorRow.slug);
  const nameSlug = displayName ? makeSlug(displayName, '') : '';
  const userName = normalizeMatchToken(userRow && userRow.name);

  const idSet = new Set([tid, uid, userRealId, userEmail].filter(Boolean));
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
      const assigned = normalizeStringList(c.assigned_tutor_ids_json).map(normalizeMatchToken);
      if (assigned.some((tok) => idSet.has(tok) || slugSet.has(tok))) return true;
      const inst = normalizeMatchToken(c.instructor);
      const instSlug = inst ? makeSlug(inst, '') : '';
      if (inst && nameSet.has(inst)) return true;
      if (instSlug && slugSet.has(instSlug)) return true;
      return false;
    },
    matchesProgram(tp) {
      if (!tp) return false;
      const assigned = normalizeStringList(tp.assigned_tutor_ids_json).map(normalizeMatchToken);
      return assigned.some((tok) => idSet.has(tok) || slugSet.has(tok));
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

export function hydrateTuitionProgramRow(row, catalog) {
  if (!row) return null;
  const assignedIds = normalizeStringList(row.assigned_tutor_ids_json);
  const tutorByKey = (catalog && catalog.tutorByKey) ? catalog.tutorByKey : new Map();
  const activeSeatsMap = (catalog && catalog.activeSeatsByProgram) ? catalog.activeSeatsByProgram : new Map();

  const assignedTutors = [];
  const seen = new Set();
  for (const key of assignedIds) {
    const tr = tutorByKey.get(normalizeMatchToken(key));
    if (tr && !seen.has(tr.id)) {
      seen.add(tr.id);
      assignedTutors.push(hydrateTutorMini(tr));
    }
  }

  const seatLimit = Math.max(1, Number(row.seat_limit) || 10);
  const enrolledCount = Number(activeSeatsMap.get(row.id) || 0);
  const remainingSeats = Math.max(0, seatLimit - enrolledCount);
  const fixedDays = normalizeFixedDays(row.fixed_days_json);
  const hoursPerDay = Math.max(0.25, Number(row.hours_per_day) || 1);
  const scheduleType = row.schedule_type === 'flexible' ? 'flexible' : 'fixed';
  const totalWeeklyHours = Number(row.total_weekly_hours) > 0
    ? Number(row.total_weekly_hours)
    : (scheduleType === 'fixed' && fixedDays.length ? Number((fixedDays.length * hoursPerDay).toFixed(2)) : hoursPerDay * 3);

  return {
    id: row.id,
    slug: row.slug,
    title: row.title || '',
    description: row.description || '',
    monthly_price: Number(row.monthly_price) || 0,
    currency: String(row.currency || 'BDT').trim().toUpperCase() || 'BDT',
    preview_video_url: row.preview_video_url || '',
    preview_video_type: row.preview_video_type === 'upload' ? 'upload' : 'youtube',
    schedule_type: scheduleType,
    fixed_days: fixedDays,
    hours_per_day: hoursPerDay,
    total_weekly_hours: totalWeeklyHours,
    seat_limit: seatLimit,
    enrolled_count: enrolledCount,
    remaining_seats: remainingSeats,
    is_full: remainingSeats <= 0,
    audience: normalizeAudience(row.audience),
    assigned_tutor_ids: assignedIds,
    assigned_tutors: assignedTutors,
    is_active: Boolean(row.is_active),
    created_at: row.created_at || '',
    updated_at: row.updated_at || ''
  };
}

export function computeSubscriptionTiming(subRow, nowMs = Date.now()) {
  const status = String(subRow.status || 'pending').toLowerCase();
  const startMs = subRow.start_date ? Date.parse(subRow.start_date) : NaN;
  const endMs = subRow.end_date ? Date.parse(subRow.end_date) : NaN;
  const DAY_MS = 86400000;

  let daysElapsed = 0;
  let daysLeft = 0;
  let isExpired = status === 'expired';

  if (!isNaN(startMs)) {
    daysElapsed = Math.max(0, Math.floor((nowMs - startMs) / DAY_MS));
  }
  if (!isNaN(endMs)) {
    const diff = endMs - nowMs;
    if (diff <= 0) {
      daysLeft = 0;
      if (status === 'active') isExpired = true;
    } else {
      daysLeft = Math.ceil(diff / DAY_MS);
    }
  }

  const effectiveStatus = (status === 'active' && isExpired) ? 'expired' : status;
  const expiringSoon = effectiveStatus === 'active' && daysLeft <= 3;
  const isLocked = effectiveStatus !== 'active';

  return {
    effective_status: effectiveStatus,
    days_elapsed: daysElapsed,
    days_left: daysLeft,
    is_expired: isExpired,
    expiring_soon: expiringSoon,
    is_locked: isLocked
  };
}

export async function loadPublishedCatalogForTutorMatching(db) {
  const nowIso = new Date().toISOString();
  const [wRes, bRes, cRes, uRes, tRes, tpRes, subRes] = await Promise.all([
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
             access_type, price, instructor, assigned_tutor_ids_json
      FROM courses
      WHERE status = 'published' AND access_level != 'private'
      ORDER BY sort_order ASC, created_at DESC
    `).all(),
    db.prepare('SELECT id, email, name, gender FROM users').all(),
    db.prepare('SELECT * FROM tutors ORDER BY created_at ASC').all(),
    db.prepare('SELECT * FROM tuition_programs ORDER BY is_active DESC, created_at DESC').all(),
    db.prepare(`
      SELECT program_id, COUNT(*) AS cnt
      FROM tuition_subscriptions
      WHERE status = 'active' AND (end_date = '' OR end_date > ?)
      GROUP BY program_id
    `).bind(nowIso).all()
  ]);

  const userByKey = new Map();
  for (const u of (uRes.results || [])) {
    if (u.id) userByKey.set(normalizeMatchToken(u.id), u);
    if (u.email) userByKey.set(normalizeMatchToken(u.email), u);
  }

  const tutorByKey = new Map();
  for (const t of (tRes.results || [])) {
    if (t.id) tutorByKey.set(normalizeMatchToken(t.id), t);
    if (t.slug) tutorByKey.set(normalizeMatchToken(t.slug), t);
  }

  const activeSeatsByProgram = new Map();
  for (const r of (subRes.results || [])) {
    activeSeatsByProgram.set(r.program_id, Number(r.cnt) || 0);
  }

  return {
    writings: wRes.results || [],
    books: bRes.results || [],
    courses: cRes.results || [],
    tutorsAll: tRes.results || [],
    tuitionProgramsAll: tpRes.results || [],
    userByKey,
    tutorByKey,
    activeSeatsByProgram
  };
}

export function attachCatalogToTutor(tutorRow, catalog, opts = {}) {
  const userRow = catalog.userByKey.get(normalizeMatchToken(tutorRow.user_id)) || null;
  const matcher = buildTutorMatcher(tutorRow, userRow);
  const matchedBooks = catalog.books.filter((b) => matcher.matchesBook(b)).map(projectPublicBookSummary);
  const matchedWritings = catalog.writings.filter((w) => matcher.matchesWriting(w)).map(projectPublicWritingSummary);
  const matchedCourses = catalog.courses.filter((c) => matcher.matchesCourse(c)).map(projectPublicCourseSummary);
  const includeInactivePrograms = Boolean(opts.includePrivate);
  const matchedPrograms = (catalog.tuitionProgramsAll || [])
    .filter((tp) => (includeInactivePrograms || Number(tp.is_active) === 1) && matcher.matchesProgram(tp))
    .map((tp) => hydrateTuitionProgramRow(tp, catalog));

  const hydrated = hydrateTutorRow(tutorRow, opts);
  hydrated.books = matchedBooks;
  hydrated.writings = matchedWritings;
  hydrated.courses = matchedCourses;
  hydrated.tuition_programs = matchedPrograms;
  hydrated.books_count = matchedBooks.length;
  hydrated.writings_count = matchedWritings.length;
  hydrated.courses_count = matchedCourses.length;
  hydrated.tuition_programs_count = matchedPrograms.length;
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
    env.DB.prepare('SELECT * FROM tutors WHERE is_active = 1 ORDER BY is_dummy ASC, created_at ASC, display_name ASC').all(),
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

export async function handleListTuitionPrograms(request, env) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const catalog = await loadPublishedCatalogForTutorMatching(env.DB);
  const programs = (catalog.tuitionProgramsAll || [])
    .filter((tp) => Number(tp.is_active) === 1)
    .map((tp) => hydrateTuitionProgramRow(tp, catalog));

  return jsonResponse({ ok: true, tuition_programs: programs }, 200, request, {
    'Cache-Control': 'public, max-age=20, stale-while-revalidate=90'
  });
}

export async function handleGetTuitionProgram(request, env, slugOrId) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const key = String(slugOrId || '').trim();
  if (!key) return errorResponse('Tuition program slug is required.', 400, request);

  const actor = await resolveActor(request, env);
  const isAdmin = actor.authenticated && actorHasPermission(actor, 'admin');

  const row = await env.DB.prepare(
    'SELECT * FROM tuition_programs WHERE (slug = ? OR id = ?)' + (isAdmin ? '' : ' AND is_active = 1') + ' LIMIT 1'
  ).bind(key, key).first();

  if (!row) return errorResponse('Tuition program not found.', 404, request);

  const catalog = await loadPublishedCatalogForTutorMatching(env.DB);
  const program = hydrateTuitionProgramRow(row, catalog);
  return jsonResponse({ ok: true, tuition_program: program }, 200, request, {
    'Cache-Control': isAdmin ? 'private, no-store' : 'public, max-age=20, stale-while-revalidate=90'
  });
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
  const gender = p.gender !== undefined ? normalizeGender(p.gender) : normalizeGender(row.gender);
  const headline = p.headline !== undefined ? String(p.headline || '').trim().slice(0, 180) : row.headline;
  const bio = p.bio !== undefined ? String(p.bio || '').trim().slice(0, 2500) : row.bio;
  const qualifications = p.qualifications !== undefined ? String(p.qualifications || '').trim().slice(0, 1200) : row.qualifications;
  const subjectsStr = p.subjects !== undefined ? JSON.stringify(normalizeStringList(p.subjects)) : row.subjects;
  const languagesStr = p.languages !== undefined ? JSON.stringify(normalizeStringList(p.languages)) : row.languages;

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
      gender = ?,
      headline = ?,
      bio = ?,
      qualifications = ?,
      subjects = ?,
      languages = ?,
      zoom_link = ?,
      class_notice = ?,
      notice_updated_at = ?
    WHERE id = ?
  `).bind(
    displayName, monogram, gender, headline, bio, qualifications,
    subjectsStr, languagesStr, zoomLink, classNotice, noticeUpdatedAt, row.id
  ).run();

  const updated = await env.DB.prepare('SELECT * FROM tutors WHERE id = ? LIMIT 1').bind(row.id).first();
  const catalog = await loadPublishedCatalogForTutorMatching(env.DB);
  return jsonResponse({
    ok: true,
    tutor: attachCatalogToTutor(updated, catalog, { includePrivate: true })
  }, 200, request, { 'Cache-Control': 'private, no-store' });
}

export async function handleGetStudentTuition(request, env) {
  const actor = await resolveActor(request, env);
  if (actor.blocked) return errorResponse(actor.error || 'Account is blocked.', 403, request);
  if (!actor.authenticated || !actor.user) {
    return errorResponse('Please sign in to view your tuition subscriptions.', 401, request);
  }
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const email = String(actor.user.email || '').trim().toLowerCase();
  const uid = String(actor.user.id || '').trim();
  const [subRes, catalog] = await Promise.all([
    env.DB.prepare(`
      SELECT * FROM tuition_subscriptions
      WHERE lower(user_id) = ? OR user_id = ?
      ORDER BY created_at DESC
    `).bind(email || '__none__', uid || '__none__').all(),
    loadPublishedCatalogForTutorMatching(env.DB)
  ]);

  const progById = new Map();
  for (const tp of (catalog.tuitionProgramsAll || [])) progById.set(tp.id, tp);

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const expireIds = [];
  const subscriptions = [];

  for (const row of (subRes.results || [])) {
    const timing = computeSubscriptionTiming(row, nowMs);
    if (row.status === 'active' && timing.is_expired) expireIds.push(row.id);

    const progRow = progById.get(row.program_id) || null;
    const hydratedProg = progRow ? hydrateTuitionProgramRow(progRow, catalog) : null;
    const canSeeClassroom = timing.effective_status === 'active' && !timing.is_expired;

    const assignedTutorDetails = [];
    let primaryZoom = '';
    let primaryNotice = '';
    let primaryNoticeUpdatedAt = '';
    if (progRow) {
      const assignedIds = normalizeStringList(progRow.assigned_tutor_ids_json);
      for (const tid of assignedIds) {
        const tr = catalog.tutorByKey.get(normalizeMatchToken(tid));
        if (!tr) continue;
        const mini = hydrateTutorMini(tr);
        if (canSeeClassroom) {
          mini.zoom_link = tr.zoom_link || '';
          mini.class_notice = tr.class_notice || '';
          mini.notice_updated_at = tr.notice_updated_at || '';
          if (!primaryZoom && tr.zoom_link) primaryZoom = tr.zoom_link;
          if (!primaryNotice && tr.class_notice) {
            primaryNotice = tr.class_notice;
            primaryNoticeUpdatedAt = tr.notice_updated_at || '';
          }
        }
        assignedTutorDetails.push(mini);
      }
    }

    subscriptions.push({
      id: row.id,
      user_id: row.user_id,
      program_id: row.program_id,
      status: timing.effective_status,
      months_granted: Number(row.months_granted) || 1,
      start_date: row.start_date || '',
      end_date: row.end_date || '',
      days_elapsed: timing.days_elapsed,
      days_left: timing.days_left,
      is_expired: timing.is_expired,
      expiring_soon: timing.expiring_soon,
      is_locked: timing.is_locked,
      selected_schedule: parseJsonSafe(row.selected_schedule_json, {}),
      payment_note: row.payment_note || '',
      admin_message_thread_id: row.admin_message_thread_id || '',
      zoom_link: canSeeClassroom ? primaryZoom : '',
      class_notice: canSeeClassroom ? primaryNotice : '',
      notice_updated_at: canSeeClassroom ? primaryNoticeUpdatedAt : '',
      assigned_tutors: assignedTutorDetails,
      program: hydratedProg,
      created_at: row.created_at || '',
      updated_at: row.updated_at || ''
    });
  }

  if (expireIds.length) {
    try {
      await env.DB.batch(
        expireIds.map((id) =>
          env.DB.prepare("UPDATE tuition_subscriptions SET status = 'expired', updated_at = ? WHERE id = ?")
            .bind(nowIso, id)
        )
      );
    } catch (_) {}
  }

  return jsonResponse({ ok: true, subscriptions }, 200, request, {
    'Cache-Control': 'private, no-store'
  });
}

export async function handleRequestStudentTuition(request, env) {
  const actor = await resolveActor(request, env);
  if (actor.blocked) return errorResponse(actor.error || 'Account is blocked.', 403, request);
  if (!actor.authenticated || !actor.user) {
    return errorResponse('Please sign in to enroll or renew monthly tuition.', 401, request);
  }
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  if (!p || typeof p !== 'object') return errorResponse('Invalid JSON payload.', 400, request);

  const progKey = String(p.program_id || p.program_slug || '').trim();
  if (!progKey) return errorResponse('Tuition program ID or slug is required.', 400, request);

  const progRow = await env.DB.prepare(
    'SELECT * FROM tuition_programs WHERE (id = ? OR slug = ?) AND is_active = 1 LIMIT 1'
  ).bind(progKey, progKey).first();
  if (!progRow) return errorResponse('Tuition program not found or inactive.', 404, request);

  const rawAction = String(p.action || 'enroll').trim().toLowerCase();
  const action = ['enroll', 'renew', 'pay_early'].includes(rawAction) ? rawAction : 'enroll';
  const months = Math.min(12, Math.max(1, parseInt(p.months, 10) || 1));
  const selectedSchedule = (p.selected_schedule && typeof p.selected_schedule === 'object')
    ? p.selected_schedule
    : parseJsonSafe(p.selected_schedule_json, {});
  const paymentNote = String(p.payment_note || '').replace(/<[^>]*>/g, '').trim().slice(0, 600);

  const actorEmail = String(actor.user.email || '').trim().toLowerCase();
  const actorName = String(actor.user.name || actorEmail.split('@')[0] || 'Student').trim().slice(0, 80);
  const now = new Date().toISOString();

  const existingSub = await env.DB.prepare(`
    SELECT * FROM tuition_subscriptions
    WHERE lower(user_id) = ? AND program_id = ? AND status IN ('pending', 'active', 'expired')
    ORDER BY created_at DESC
    LIMIT 1
  `).bind(actorEmail, progRow.id).first();

  if (action === 'enroll' && (!existingSub || existingSub.status === 'expired')) {
    const cntRow = await env.DB.prepare(`
      SELECT COUNT(*) AS cnt FROM tuition_subscriptions
      WHERE program_id = ? AND status = 'active' AND (end_date = '' OR end_date > ?)
    `).bind(progRow.id, now).first();
    const enrolled = cntRow ? Number(cntRow.cnt) : 0;
    const limit = Math.max(1, Number(progRow.seat_limit) || 10);
    if (enrolled >= limit) {
      return errorResponse('This tuition circle is currently full. Please check another schedule or message Admin.', 409, request);
    }
  }

  const msgId = 'msg-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  const actionLabel = action === 'pay_early'
    ? 'Pay Next Month Early'
    : (action === 'renew' ? 'Tuition Renewal' : 'Tuition Enrollment');
  const totalAmt = (Number(progRow.monthly_price) || 0) * months;
  const currency = String(progRow.currency || 'BDT').trim().toUpperCase() || 'BDT';

  let subId = '';
  const stmts = [];

  if (existingSub && existingSub.status === 'pending') {
    subId = existingSub.id;
    stmts.push(
      env.DB.prepare(`
        UPDATE tuition_subscriptions SET
          months_granted = ?,
          selected_schedule_json = ?,
          payment_note = ?,
          admin_message_thread_id = ?,
          updated_at = ?
        WHERE id = ?
      `).bind(months, JSON.stringify(selectedSchedule), paymentNote, msgId, now, subId)
    );
  } else if (existingSub && existingSub.status === 'active' && action === 'pay_early') {
    subId = 'tsub-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    stmts.push(
      env.DB.prepare(`
        INSERT INTO tuition_subscriptions (
          id, user_id, program_id, status, months_granted, start_date, end_date,
          selected_schedule_json, payment_note, admin_message_thread_id, created_at, updated_at
        ) VALUES (?, ?, ?, 'pending', ?, '', '', ?, ?, ?, ?, ?)
      `).bind(subId, actorEmail, progRow.id, months, JSON.stringify(selectedSchedule), paymentNote, msgId, now, now)
    );
  } else if (existingSub && existingSub.status === 'expired') {
    subId = existingSub.id;
    stmts.push(
      env.DB.prepare(`
        UPDATE tuition_subscriptions SET
          status = 'pending',
          months_granted = ?,
          selected_schedule_json = ?,
          payment_note = ?,
          admin_message_thread_id = ?,
          updated_at = ?
        WHERE id = ?
      `).bind(months, JSON.stringify(selectedSchedule), paymentNote, msgId, now, subId)
    );
  } else {
    subId = 'tsub-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    stmts.push(
      env.DB.prepare(`
        INSERT INTO tuition_subscriptions (
          id, user_id, program_id, status, months_granted, start_date, end_date,
          selected_schedule_json, payment_note, admin_message_thread_id, created_at, updated_at
        ) VALUES (?, ?, ?, 'pending', ?, '', '', ?, ?, ?, ?, ?)
      `).bind(subId, actorEmail, progRow.id, months, JSON.stringify(selectedSchedule), paymentNote, msgId, now, now)
    );
  }

  const schedSummary = selectedSchedule && Object.keys(selectedSchedule).length
    ? (' | Schedule: ' + JSON.stringify(selectedSchedule))
    : '';
  const msgBody = `${actionLabel}: ${progRow.title} (${months} month${months > 1 ? 's' : ''} · ${totalAmt} ${currency})${paymentNote ? ' — ' + paymentNote : ''}${schedSummary}`;
  const msgPayload = {
    kind: 'tuition_request',
    subscription_id: subId,
    program_id: progRow.id,
    program_slug: progRow.slug,
    program_title: progRow.title,
    action,
    months,
    monthly_price: Number(progRow.monthly_price) || 0,
    total_amount: `${totalAmt} ${currency}`,
    currency,
    selected_schedule: selectedSchedule,
    payment_note: paymentNote
  };

  stmts.push(
    env.DB.prepare(`
      INSERT INTO messages (
        id, user_id, user_email, user_name, sender_role, sender_name,
        message_type, body, payload, is_read_by_user, is_read_by_admin, created_at
      ) VALUES (?, ?, ?, ?, 'user', ?, 'access_request', ?, ?, 1, 0, ?)
    `).bind(msgId, actorEmail, actorEmail, actorName, actorName, msgBody, JSON.stringify(msgPayload), now)
  );

  const notifId = 'ntf-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  stmts.push(
    env.DB.prepare(`
      INSERT INTO notifications (id, user_id, user_email, type, title, body, href, is_read, created_at)
      VALUES (?, 'admin@duburi.org', 'admin@duburi.org', 'tuition_request', ?, ?, ?, 0, ?)
    `).bind(
      notifId,
      `${actionLabel} from ${actorName}`,
      `${progRow.title} (${months} mo · ${totalAmt} ${currency})`,
      'messages.html?user=' + encodeURIComponent(actorEmail),
      now
    )
  );

  await env.DB.batch(stmts);
  const saved = await env.DB.prepare('SELECT * FROM tuition_subscriptions WHERE id = ? LIMIT 1').bind(subId).first();
  return jsonResponse({ ok: true, subscription: saved, message_id: msgId }, 201, request, {
    'Cache-Control': 'private, no-store'
  });
}

export async function handleCancelStudentTuition(request, env, subId) {
  const actor = await resolveActor(request, env);
  if (actor.blocked) return errorResponse(actor.error || 'Account is blocked.', 403, request);
  if (!actor.authenticated || !actor.user) {
    return errorResponse('Please sign in to manage your tuition.', 401, request);
  }
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const id = String(subId || '').trim();
  if (!id) return errorResponse('Subscription ID is required.', 400, request);

  const row = await env.DB.prepare('SELECT * FROM tuition_subscriptions WHERE id = ? LIMIT 1').bind(id).first();
  if (!row) return errorResponse('Tuition subscription not found.', 404, request);

  const isAdmin = actorHasPermission(actor, 'admin');
  const email = String(actor.user.email || '').trim().toLowerCase();
  const uid = String(actor.user.id || '').trim();
  const isOwner = String(row.user_id || '').toLowerCase() === email || String(row.user_id || '') === uid;
  if (!isAdmin && !isOwner) {
    return errorResponse('You can only cancel your own tuition subscription.', 403, request);
  }

  const now = new Date().toISOString();
  await env.DB.prepare(
    "UPDATE tuition_subscriptions SET status = 'cancelled', updated_at = ? WHERE id = ?"
  ).bind(now, row.id).run();

  return jsonResponse({ ok: true, id: row.id, status: 'cancelled' }, 200, request, {
    'Cache-Control': 'private, no-store'
  });
}
