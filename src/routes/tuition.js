/**
 * Duburi Tuition Subscriptions, Expiry Alerts & Tutor Profile Routes
 */

import {
  ensureSchema,
  errorResponse,
  jsonResponse,
  parseJsonSafe,
  requirePermission,
  resolveActor
} from '../lib/helpers.js';

const MS_PER_DAY = 86400000;
const DAYS_PER_MONTH = 30;

export function computeDaysLeft(expiresAt) {
  const raw = String(expiresAt || '').trim();
  if (!raw) return null;
  const ts = Date.parse(raw);
  if (!Number.isFinite(ts)) return null;
  const diff = ts - Date.now();
  if (diff <= 0) return 0;
  return Math.ceil(diff / MS_PER_DAY);
}

export function isAccessRowActive(row) {
  if (!row) return false;
  const exp = String(row.expires_at || '').trim();
  if (!exp) return true;
  const ts = Date.parse(exp);
  return Number.isFinite(ts) && ts > Date.now();
}

export async function checkAndNotifyExpiringTuition(db, userEmail) {
  if (!db || !userEmail) return;
  const email = String(userEmail).trim().toLowerCase();
  if (!email || !email.includes('@')) return;
  try {
    const res = await db.prepare(
      "SELECT id, item_id, item_title, expires_at, expiry_notified_at FROM user_access WHERE user_email = ? AND item_type = 'course' AND expires_at != ''"
    ).bind(email).all();
    const rows = res.results || [];
    if (!rows.length) return;

    const nowIso = new Date().toISOString();
    const stmts = [];
    for (const r of rows) {
      if (String(r.expiry_notified_at || '').trim()) continue;
      const daysLeft = computeDaysLeft(r.expires_at);
      if (daysLeft === null || daysLeft <= 0 || daysLeft > 3) continue;
      const dayWord = daysLeft === 1 ? '1 day' : (daysLeft + ' days');
      const nId = 'ntf-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
      stmts.push(
        db.prepare(`
          INSERT INTO notifications (id, user_id, user_email, type, title, body, href, is_read, created_at)
          VALUES (?, ?, ?, 'tuition_expiring', ?, ?, ?, 0, ?)
        `).bind(
          nId,
          email,
          email,
          'Tuition ending soon',
          'Your tuition for ' + (r.item_title || 'this program') + ' has ' + dayWord + ' left. Please renew to keep going without a break.',
          'account.html?tab=purchases',
          nowIso
        )
      );
      stmts.push(
        db.prepare('UPDATE user_access SET expiry_notified_at = ? WHERE id = ?').bind(nowIso, r.id)
      );
    }
    if (stmts.length) {
      await db.batch(stmts);
    }
  } catch (_) {}
}

export async function resolveCourseTutors(db, rawTutorsJson) {
  const list = Array.isArray(rawTutorsJson) ? rawTutorsJson : parseJsonSafe(rawTutorsJson, []);
  if (!Array.isArray(list) || !list.length) return [];

  const emails = Array.from(new Set(
    list
      .filter((t) => t && t.type === 'user' && t.email)
      .map((t) => String(t.email).trim().toLowerCase())
      .filter(Boolean)
  ));

  const userMap = {};
  if (db && emails.length) {
    try {
      const ph = emails.map(() => '?').join(',');
      const uRes = await db.prepare(
        `SELECT email, id, name, gender, role_slug, qualification, subjects, tutor_bio, experience FROM users WHERE lower(email) IN (${ph})`
      ).bind(...emails).all();
      (uRes.results || []).forEach((u) => {
        userMap[String(u.email || '').trim().toLowerCase()] = u;
      });
    } catch (_) {}
  }

  const out = [];
  for (const t of list) {
    if (!t || typeof t !== 'object') continue;
    if (t.type === 'user' && t.email) {
      const em = String(t.email).trim().toLowerCase();
      const live = userMap[em];
      const gRaw = String((live && live.gender) || t.gender || '').trim().toLowerCase();
      out.push({
        type: 'user',
        email: em,
        name: String((live && live.name) || t.name || em.split('@')[0]).trim(),
        gender: (gRaw === 'male' || gRaw === 'female') ? gRaw : 'female',
        qualification: String((live && live.qualification) || t.qualification || '').trim(),
        subjects: String((live && live.subjects) || t.subjects || '').trim(),
        experience: String((live && live.experience) || t.experience || '').trim(),
        bio: String((live && live.tutor_bio) || t.bio || '').trim()
      });
    } else {
      const name = String(t.name || '').trim();
      if (!name) continue;
      const gRaw = String(t.gender || '').trim().toLowerCase();
      out.push({
        type: 'custom',
        email: '',
        name,
        gender: (gRaw === 'male' || gRaw === 'female') ? gRaw : 'female',
        qualification: String(t.qualification || '').trim(),
        subjects: String(t.subjects || '').trim(),
        experience: String(t.experience || '').trim(),
        bio: String(t.bio || '').trim()
      });
    }
  }
  return out;
}

export async function grantOrExtendTuitionAccess(db, { userEmail, courseId, courseTitle, productCode, months, grantedBy }) {
  const email = String(userEmail || '').trim().toLowerCase();
  const safeMonths = Math.max(1, Math.min(36, parseInt(months, 10) || 1));
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const existing = await db.prepare(
    "SELECT * FROM user_access WHERE user_email = ? AND item_type = 'course' AND item_id = ? LIMIT 1"
  ).bind(email, courseId).first();

  let baseMs = nowMs;
  let extended = false;
  let prevMonths = 0;
  if (existing && existing.expires_at) {
    const prevExp = Date.parse(existing.expires_at);
    if (Number.isFinite(prevExp) && prevExp > nowMs) {
      baseMs = prevExp;
      extended = true;
      prevMonths = Number(existing.months_total) || 0;
    }
  }

  const nextExpMs = baseMs + (safeMonths * DAYS_PER_MONTH * MS_PER_DAY);
  const nextExpIso = new Date(nextExpMs).toISOString();
  const nextMonthsTotal = extended ? (prevMonths + safeMonths) : safeMonths;
  const uaId = (existing && existing.id) || ('ua-' + nowMs.toString(36) + '-' + Math.random().toString(36).slice(2, 6));

  await db.prepare(`
    INSERT INTO user_access (
      id, user_id, user_email, item_type, item_id, item_title, product_code,
      granted_by, granted_at, expires_at, months_total, expiry_notified_at
    ) VALUES (?, ?, ?, 'course', ?, ?, ?, ?, ?, ?, ?, '')
    ON CONFLICT(user_email, item_type, item_id) DO UPDATE SET
      item_title = excluded.item_title,
      product_code = excluded.product_code,
      granted_by = excluded.granted_by,
      granted_at = excluded.granted_at,
      expires_at = excluded.expires_at,
      months_total = excluded.months_total,
      expiry_notified_at = ''
  `).bind(
    uaId, email, email, courseId, courseTitle || 'Tuition', productCode || '',
    grantedBy || 'admin@duburi.org', nowIso, nextExpIso, nextMonthsTotal
  ).run();

  return {
    id: uaId,
    expires_at: nextExpIso,
    days_left: computeDaysLeft(nextExpIso),
    months_added: safeMonths,
    months_total: nextMonthsTotal,
    extended
  };
}

export async function handleListTutors(request, env) {
  const auth = await requirePermission(request, env, 'write');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const res = await env.DB.prepare(
    "SELECT id, email, name, gender, role_slug, qualification, subjects, tutor_bio, experience FROM users WHERE role_slug = 'tutor' AND is_blocked = 0 ORDER BY name ASC, email ASC"
  ).all();

  const tutors = (res.results || []).map((u) => ({
    id: u.id,
    email: String(u.email || '').trim().toLowerCase(),
    name: u.name || u.email,
    gender: (u.gender === 'male' || u.gender === 'female') ? u.gender : 'female',
    qualification: u.qualification || '',
    subjects: u.subjects || '',
    bio: u.tutor_bio || '',
    experience: u.experience || ''
  }));
  return jsonResponse({ ok: true, tutors }, 200, request);
}

export async function handleGetTutorProfile(request, env) {
  const actor = await resolveActor(request, env);
  if (!actor.authenticated || !actor.user || !actor.user.email) {
    return errorResponse('Please sign in first.', 401, request);
  }
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const email = String(actor.user.email).trim().toLowerCase();
  const row = await env.DB.prepare(
    'SELECT id, email, name, gender, role_slug, qualification, subjects, tutor_bio, experience FROM users WHERE lower(email) = ? LIMIT 1'
  ).bind(email).first();

  return jsonResponse({
    ok: true,
    profile: {
      email,
      name: (row && row.name) || actor.user.name || '',
      gender: (row && (row.gender === 'male' || row.gender === 'female')) ? row.gender : (actor.user.gender || ''),
      role: (row && row.role_slug) || actor.user.role || 'user',
      qualification: (row && row.qualification) || '',
      subjects: (row && row.subjects) || '',
      tutor_bio: (row && row.tutor_bio) || '',
      experience: (row && row.experience) || ''
    }
  }, 200, request);
}

export async function handleSaveTutorProfile(request, env) {
  const actor = await resolveActor(request, env);
  if (!actor.authenticated || !actor.user || !actor.user.email) {
    return errorResponse('Please sign in first.', 401, request);
  }
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const email = String(actor.user.email).trim().toLowerCase();
  const existing = await env.DB.prepare('SELECT * FROM users WHERE lower(email) = ? LIMIT 1').bind(email).first();
  const role = String((existing && existing.role_slug) || actor.user.role || 'user').toLowerCase();
  if (role !== 'tutor' && role !== 'admin') {
    return errorResponse('Only Tutors can edit a tutor profile.', 403, request);
  }

  const p = await request.json().catch(() => null);
  if (!p || typeof p !== 'object') return errorResponse('Invalid JSON payload.', 400, request);

  const name = String(p.name != null ? p.name : ((existing && existing.name) || actor.user.name || '')).trim().slice(0, 100);
  const rawG = String(p.gender != null ? p.gender : ((existing && existing.gender) || '')).trim().toLowerCase();
  const gender = (rawG === 'male' || rawG === 'female') ? rawG : '';
  const qualification = String(p.qualification != null ? p.qualification : '').trim().slice(0, 300);
  const subjects = String(p.subjects != null ? p.subjects : '').trim().slice(0, 300);
  const experience = String(p.experience != null ? p.experience : '').trim().slice(0, 120);
  const tutorBio = String(p.tutor_bio != null ? p.tutor_bio : '').trim().slice(0, 1000);
  const now = new Date().toISOString();

  if (existing) {
    await env.DB.batch([
      env.DB.prepare(
        'UPDATE users SET name = ?, gender = ?, qualification = ?, subjects = ?, tutor_bio = ?, experience = ?, updated_at = ? WHERE lower(email) = ?'
      ).bind(name || existing.name, gender, qualification, subjects, tutorBio, experience, now, email),
      env.DB.prepare('UPDATE user_sessions SET name = ?, gender = ? WHERE lower(email) = ?').bind(name || existing.name, gender, email)
    ]);
  } else {
    const uid = actor.user.id || ('u-' + email);
    await env.DB.prepare(
      'INSERT INTO users (email, id, name, gender, role_slug, is_blocked, qualification, subjects, tutor_bio, experience, updated_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)'
    ).bind(email, uid, name || email.split('@')[0], gender, role, qualification, subjects, tutorBio, experience, now).run();
  }

  return jsonResponse({
    ok: true,
    profile: { email, name, gender, role, qualification, subjects, tutor_bio: tutorBio, experience }
  }, 200, request);
}

export async function handleListTutorAssigned(request, env) {
  const actor = await resolveActor(request, env);
  if (!actor.authenticated || !actor.user || !actor.user.email) {
    return errorResponse('Please sign in first.', 401, request);
  }
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const email = String(actor.user.email).trim().toLowerCase();
  const res = await env.DB.prepare(
    'SELECT id, slug, product_code, title, description, item_kind, price, days_per_week, days_per_month, hours_per_day, language, gender_restriction, access_url, tutors_json, status FROM courses ORDER BY sort_order ASC, created_at DESC'
  ).all();

  const assigned = [];
  for (const row of (res.results || [])) {
    const list = parseJsonSafe(row.tutors_json, []);
    if (!Array.isArray(list)) continue;
    const isTagged = list.some((t) => t && t.type === 'user' && String(t.email || '').trim().toLowerCase() === email);
    if (!isTagged) continue;
    assigned.push({
      id: row.id,
      slug: row.slug,
      product_code: row.product_code || '',
      title: row.title || '',
      description: row.description || '',
      item_kind: row.item_kind === 'tuition' ? 'tuition' : 'course',
      price: row.price || '',
      days_per_week: Number(row.days_per_week) || 0,
      days_per_month: Number(row.days_per_month) || 0,
      hours_per_day: row.hours_per_day || '',
      language: row.language || '',
      gender_restriction: row.gender_restriction || 'all',
      access_url: row.access_url || '',
      status: row.status || 'published',
      open_url: 'course.html?slug=' + encodeURIComponent(row.slug || row.id)
    });
  }

  return jsonResponse({ ok: true, items: assigned }, 200, request);
}

export async function handleListTuitionSubscribers(request, env, url) {
  const auth = await requirePermission(request, env, 'write');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const courseId = String(url.searchParams.get('course_id') || '').trim();
  if (!courseId) return errorResponse('course_id is required.', 400, request);

  const res = await env.DB.prepare(
    "SELECT * FROM user_access WHERE item_type = 'course' AND item_id = ? ORDER BY expires_at DESC, granted_at DESC"
  ).bind(courseId).all();

  const subscribers = (res.results || []).map((r) => {
    const daysLeft = computeDaysLeft(r.expires_at);
    return {
      id: r.id,
      user_email: r.user_email,
      item_id: r.item_id,
      item_title: r.item_title || '',
      granted_at: r.granted_at || '',
      expires_at: r.expires_at || '',
      months_total: Number(r.months_total) || 0,
      days_left: daysLeft,
      is_active: isAccessRowActive(r)
    };
  });

  return jsonResponse({ ok: true, subscribers }, 200, request);
}

export async function handleAdminGrantTuitionMonths(request, env) {
  const auth = await requirePermission(request, env, 'write');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  const email = String(p && p.user_email || '').trim().toLowerCase();
  const courseId = String(p && p.course_id || '').trim();
  const months = Math.max(1, Math.min(36, parseInt(p && p.months, 10) || 1));

  if (!email || !email.includes('@')) return errorResponse('Enter a valid student email.', 400, request);
  if (!courseId) return errorResponse('course_id is required.', 400, request);

  const cRow = await env.DB.prepare('SELECT id, slug, title, product_code, item_kind FROM courses WHERE id = ? LIMIT 1').bind(courseId).first();
  if (!cRow) return errorResponse('Course or tuition not found.', 404, request);

  const granter = (auth.actor && auth.actor.user && auth.actor.user.email) || 'admin@duburi.org';
  const result = await grantOrExtendTuitionAccess(env.DB, {
    userEmail: email,
    courseId: cRow.id,
    courseTitle: cRow.title,
    productCode: cRow.product_code || '',
    months,
    grantedBy: granter
  });

  try {
    const nId = 'ntf-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    const mWord = months === 1 ? '1 month' : (months + ' months');
    const title = result.extended ? 'Tuition extended' : 'Tuition active';
    const body = result.extended
      ? ('Added ' + mWord + ' to ' + cRow.title + '. You now have ' + result.days_left + ' days left.')
      : ('You now have ' + mWord + ' (' + result.days_left + ' days) of access to ' + cRow.title + '.');
    await env.DB.prepare(`
      INSERT INTO notifications (id, user_id, user_email, type, title, body, href, is_read, created_at)
      VALUES (?, ?, ?, 'access_granted', ?, ?, ?, 0, ?)
    `).bind(nId, email, email, title, body, 'account.html?tab=purchases', new Date().toISOString()).run();
  } catch (_) {}

  return jsonResponse({ ok: true, subscription: result }, 200, request);
}

export async function handleAdminRevokeTuitionAccess(request, env, accessId) {
  const auth = await requirePermission(request, env, 'write');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  await env.DB.prepare('DELETE FROM user_access WHERE id = ?').bind(accessId).run();
  return jsonResponse({ ok: true, deleted: accessId }, 200, request);
}
