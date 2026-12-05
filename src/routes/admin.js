/**
 * Duburi Strict Admin-Only Tutors, Tuition Programs & Subscriptions Module (v131)
 */

import {
  collectAllActiveD1MediaKeys,
  deleteR2KeysSafely,
  ensureSchema,
  errorResponse,
  jsonResponse,
  makeSlug,
  normalizeValidMediaKey,
  parseJsonSafe,
  requirePermission
} from '../lib/helpers.js';

import {
  attachCatalogToTutor,
  computeMonogram,
  computeSubscriptionTiming,
  hydrateTuitionProgramRow,
  loadPublishedCatalogForTutorMatching,
  normalizeAudience,
  normalizeFixedDays,
  normalizeGender,
  normalizeSafeMeetingUrl,
  normalizeSafeVideoUrl,
  normalizeStringList,
  normalizeTuitionServices
} from './tutors.js';

function addMonthsUtcIso(baseIso, months) {
  const baseMs = baseIso ? Date.parse(baseIso) : NaN;
  const d = isNaN(baseMs) ? new Date() : new Date(baseMs);
  const m = Math.max(1, Math.min(36, parseInt(months, 10) || 1));
  d.setUTCMonth(d.getUTCMonth() + m);
  return d.toISOString();
}

export async function handleAdminListTutors(request, env) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const [tRes, catalog] = await Promise.all([
    env.DB.prepare('SELECT * FROM tutors ORDER BY is_active DESC, is_dummy ASC, created_at DESC').all(),
    loadPublishedCatalogForTutorMatching(env.DB)
  ]);

  const tutors = (tRes.results || []).map((row) => attachCatalogToTutor(row, catalog, { includePrivate: true }));
  return jsonResponse({ ok: true, tutors }, 200, request, { 'Cache-Control': 'private, no-store' });
}

export async function handleAdminToggleTutorRole(request, env) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  if (!p || typeof p !== 'object') return errorResponse('Invalid JSON payload.', 400, request);

  const rawEmail = String(p.email || p.user_email || '').trim().toLowerCase();
  const rawUid = String(p.user_id || '').trim();
  const lookupKey = rawEmail || rawUid;
  if (!lookupKey) return errorResponse('User email or user_id is required.', 400, request);

  const userRow = await env.DB.prepare(
    'SELECT id, email, name, gender FROM users WHERE lower(email) = ? OR id = ? LIMIT 1'
  ).bind(rawEmail || lookupKey.toLowerCase(), rawUid || lookupKey).first();

  const canonicalUserId = (userRow && userRow.email) ? String(userRow.email).toLowerCase() : lookupKey.toLowerCase();
  const existing = await env.DB.prepare(
    'SELECT * FROM tutors WHERE lower(user_id) = ? OR user_id = ? LIMIT 1'
  ).bind(canonicalUserId, (userRow && userRow.id) || '__none__').first();

  const wantActive = p.is_tutor !== undefined
    ? Boolean(p.is_tutor)
    : (p.is_active !== undefined ? Boolean(p.is_active) : !(existing && Number(existing.is_active) === 1));

  const now = new Date().toISOString();

  if (existing) {
    const nextGender = p.gender !== undefined ? normalizeGender(p.gender) : normalizeGender(existing.gender || (userRow && userRow.gender));
    await env.DB.prepare(
      'UPDATE tutors SET is_active = ?, gender = ? WHERE id = ?'
    ).bind(wantActive ? 1 : 0, nextGender, existing.id).run();

    const updated = await env.DB.prepare('SELECT * FROM tutors WHERE id = ? LIMIT 1').bind(existing.id).first();
    const catalog = await loadPublishedCatalogForTutorMatching(env.DB);
    return jsonResponse({
      ok: true,
      is_tutor: wantActive,
      tutor: attachCatalogToTutor(updated, catalog, { includePrivate: true })
    }, 200, request, { 'Cache-Control': 'private, no-store' });
  }

  if (!wantActive) {
    return jsonResponse({ ok: true, is_tutor: false, tutor: null }, 200, request, { 'Cache-Control': 'private, no-store' });
  }

  const displayName = String(p.display_name || (userRow && userRow.name) || canonicalUserId.split('@')[0] || 'Duburi Tutor').trim().slice(0, 100);
  const id = 'tutor-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  const baseSlug = makeSlug(p.slug || displayName, 'tutor');
  const conflict = await env.DB.prepare('SELECT id FROM tutors WHERE slug = ? LIMIT 1').bind(baseSlug).first();
  const slug = conflict ? (baseSlug + '-' + Date.now().toString(36).slice(-4)) : baseSlug;
  const monogram = computeMonogram(displayName, p.monogram);
  const gender = normalizeGender(p.gender || (userRow && userRow.gender));
  const headline = String(p.headline || 'Duburi Personal Tutor & Mentor').trim().slice(0, 180);

  await env.DB.prepare(`
    INSERT INTO tutors (
      id, user_id, slug, display_name, monogram, headline, bio, qualifications,
      subjects, languages, telegram_username, tuition_services_json,
      zoom_link, class_notice, notice_updated_at, gender, is_dummy, is_active, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, '', '', '[]', '["Bengali","English"]', '', '[]', '', '', '', ?, 0, 1, ?)
  `).bind(id, canonicalUserId, slug, displayName, monogram, headline, gender, now).run();

  const created = await env.DB.prepare('SELECT * FROM tutors WHERE id = ? LIMIT 1').bind(id).first();
  const catalog = await loadPublishedCatalogForTutorMatching(env.DB);
  return jsonResponse({
    ok: true,
    is_tutor: true,
    tutor: attachCatalogToTutor(created, catalog, { includePrivate: true })
  }, 201, request, { 'Cache-Control': 'private, no-store' });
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
  const gender = p.gender !== undefined ? normalizeGender(p.gender) : normalizeGender(existing && existing.gender);
  const isDummy = p.is_dummy !== undefined ? (p.is_dummy ? 1 : 0) : (existing ? Number(existing.is_dummy || 0) : 0);
  const headline = String(p.headline != null ? p.headline : (existing && existing.headline) || '').trim().slice(0, 180);
  const bio = String(p.bio != null ? p.bio : (existing && existing.bio) || '').trim().slice(0, 2500);
  const qualifications = String(p.qualifications != null ? p.qualifications : (existing && existing.qualifications) || '').trim().slice(0, 1200);
  const subjectsStr = p.subjects !== undefined
    ? JSON.stringify(normalizeStringList(p.subjects))
    : ((existing && existing.subjects) || '[]');
  const languagesStr = p.languages !== undefined
    ? JSON.stringify(normalizeStringList(p.languages))
    : ((existing && existing.languages) || '[]');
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
      zoom_link, class_notice, notice_updated_at, gender, is_dummy, is_active, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?)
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
      tuition_services_json = excluded.tuition_services_json,
      zoom_link = excluded.zoom_link,
      class_notice = excluded.class_notice,
      notice_updated_at = excluded.notice_updated_at,
      gender = excluded.gender,
      is_dummy = excluded.is_dummy,
      is_active = excluded.is_active
  `).bind(
    id, userId, slug, displayName, monogram, headline, bio, qualifications,
    subjectsStr, languagesStr, servicesStr,
    zoomLink, classNotice, noticeUpdatedAt, gender, isDummy, isActive, createdAt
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

export async function handleAdminListTuitionPrograms(request, env) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const catalog = await loadPublishedCatalogForTutorMatching(env.DB);
  const programs = (catalog.tuitionProgramsAll || []).map((tp) => hydrateTuitionProgramRow(tp, catalog));
  return jsonResponse({ ok: true, tuition_programs: programs }, 200, request, { 'Cache-Control': 'private, no-store' });
}

export async function handleAdminUpsertTuitionProgram(request, env, existingId = null) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  if (!p || typeof p !== 'object') return errorResponse('Invalid JSON payload.', 400, request);

  const lookupKey = existingId || String(p.id || '').trim();
  const existing = lookupKey
    ? await env.DB.prepare('SELECT * FROM tuition_programs WHERE id = ? OR slug = ? LIMIT 1').bind(lookupKey, lookupKey).first()
    : null;

  const title = String(p.title != null ? p.title : (existing && existing.title) || '').trim().slice(0, 160);
  if (!title) return errorResponse('Tuition program title is required.', 400, request);

  const now = new Date().toISOString();
  const id = (existing && existing.id) || lookupKey || ('tp-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6));
  const baseSlug = makeSlug(p.slug || (existing && existing.slug) || title, 'tuition');
  let slug = baseSlug;
  const conflict = await env.DB.prepare('SELECT id FROM tuition_programs WHERE slug = ? AND id != ? LIMIT 1').bind(slug, id).first();
  if (conflict) slug = baseSlug + '-' + Date.now().toString(36).slice(-4);

  const description = String(p.description != null ? p.description : (existing && existing.description) || '').trim().slice(0, 2500);
  const monthlyPrice = p.monthly_price !== undefined
    ? Math.max(0, Number(p.monthly_price) || 0)
    : (existing ? Number(existing.monthly_price) || 0 : 0);
  const currency = String(p.currency != null ? p.currency : (existing && existing.currency) || 'BDT').trim().toUpperCase().slice(0, 10) || 'BDT';

  const oldVideoKey = existing ? normalizeValidMediaKey(existing.preview_video_url) : '';
  let previewVideoUrl = (existing && existing.preview_video_url) || '';
  if (p.preview_video_url !== undefined) {
    const rawVid = String(p.preview_video_url || '').trim();
    if (rawVid && !normalizeSafeVideoUrl(rawVid)) {
      return errorResponse('Preview video URL must start with https://, http://, or /media/.', 400, request);
    }
    previewVideoUrl = normalizeSafeVideoUrl(rawVid);
  }
  const previewVideoType = p.preview_video_type !== undefined
    ? (String(p.preview_video_type).toLowerCase() === 'upload' ? 'upload' : 'youtube')
    : ((existing && existing.preview_video_type) || (previewVideoUrl.startsWith('/media/') ? 'upload' : 'youtube'));

  const scheduleType = p.schedule_type !== undefined
    ? (String(p.schedule_type).toLowerCase() === 'flexible' ? 'flexible' : 'fixed')
    : ((existing && existing.schedule_type) || 'fixed');

  const fixedDays = (p.fixed_days !== undefined || p.fixed_days_json !== undefined)
    ? normalizeFixedDays(p.fixed_days !== undefined ? p.fixed_days : p.fixed_days_json)
    : normalizeFixedDays(existing && existing.fixed_days_json);
  const hoursPerDay = p.hours_per_day !== undefined
    ? Math.max(0.25, Math.min(12, Number(p.hours_per_day) || 1))
    : (existing ? Number(existing.hours_per_day) || 1 : 1);
  const totalWeeklyHours = p.total_weekly_hours !== undefined
    ? Math.max(0.25, Math.min(60, Number(p.total_weekly_hours) || 3))
    : (scheduleType === 'fixed' && fixedDays.length ? Number((fixedDays.length * hoursPerDay).toFixed(2)) : (existing ? Number(existing.total_weekly_hours) || 3 : 3));

  const seatLimit = p.seat_limit !== undefined
    ? Math.max(1, Math.min(500, parseInt(p.seat_limit, 10) || 10))
    : (existing ? Number(existing.seat_limit) || 10 : 10);
  const audience = p.audience !== undefined
    ? normalizeAudience(p.audience)
    : normalizeAudience(existing && existing.audience);
  const assignedTutorIds = (p.assigned_tutor_ids !== undefined || p.assigned_tutor_ids_json !== undefined)
    ? normalizeStringList(p.assigned_tutor_ids !== undefined ? p.assigned_tutor_ids : p.assigned_tutor_ids_json)
    : normalizeStringList(existing && existing.assigned_tutor_ids_json);
  const isActive = p.is_active !== undefined
    ? (p.is_active ? 1 : 0)
    : (existing ? Number(existing.is_active) : 1);
  const createdAt = (existing && existing.created_at) || now;

  await env.DB.prepare(`
    INSERT INTO tuition_programs (
      id, slug, title, description, monthly_price, currency,
      preview_video_url, preview_video_type, schedule_type, fixed_days_json,
      hours_per_day, total_weekly_hours, seat_limit, audience,
      assigned_tutor_ids_json, is_active, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      slug = excluded.slug,
      title = excluded.title,
      description = excluded.description,
      monthly_price = excluded.monthly_price,
      currency = excluded.currency,
      preview_video_url = excluded.preview_video_url,
      preview_video_type = excluded.preview_video_type,
      schedule_type = excluded.schedule_type,
      fixed_days_json = excluded.fixed_days_json,
      hours_per_day = excluded.hours_per_day,
      total_weekly_hours = excluded.total_weekly_hours,
      seat_limit = excluded.seat_limit,
      audience = excluded.audience,
      assigned_tutor_ids_json = excluded.assigned_tutor_ids_json,
      is_active = excluded.is_active,
      updated_at = excluded.updated_at
  `).bind(
    id, slug, title, description, monthlyPrice, currency,
    previewVideoUrl, previewVideoType, scheduleType, JSON.stringify(fixedDays),
    hoursPerDay, totalWeeklyHours, seatLimit, audience,
    JSON.stringify(assignedTutorIds), isActive, createdAt, now
  ).run();

  const newVideoKey = normalizeValidMediaKey(previewVideoUrl);
  if (oldVideoKey && oldVideoKey !== newVideoKey) {
    const activeElsewhere = await collectAllActiveD1MediaKeys(env.DB, { excludeTuitionProgramId: id });
    if (!activeElsewhere.has(oldVideoKey)) {
      await deleteR2KeysSafely(env, [oldVideoKey]);
    }
  }

  const saved = await env.DB.prepare('SELECT * FROM tuition_programs WHERE id = ? LIMIT 1').bind(id).first();
  const catalog = await loadPublishedCatalogForTutorMatching(env.DB);
  return jsonResponse({
    ok: true,
    tuition_program: hydrateTuitionProgramRow(saved, catalog)
  }, existing ? 200 : 201, request, { 'Cache-Control': 'private, no-store' });
}

export async function handleAdminDeleteTuitionProgram(request, env, id) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const key = String(id || '').trim();
  const existing = await env.DB.prepare(
    'SELECT id, preview_video_url FROM tuition_programs WHERE id = ? OR slug = ? LIMIT 1'
  ).bind(key, key).first();
  if (!existing) return errorResponse('Tuition program not found.', 404, request);

  const oldVideoKey = normalizeValidMediaKey(existing.preview_video_url);
  await env.DB.prepare('DELETE FROM tuition_programs WHERE id = ?').bind(existing.id).run();

  if (oldVideoKey) {
    const activeElsewhere = await collectAllActiveD1MediaKeys(env.DB);
    if (!activeElsewhere.has(oldVideoKey)) {
      await deleteR2KeysSafely(env, [oldVideoKey]);
    }
  }

  return jsonResponse({ ok: true, deleted: existing.id }, 200, request);
}

export async function handleAdminAssignCourseTutors(request, env, courseKey) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  if (!p || typeof p !== 'object') return errorResponse('Invalid JSON payload.', 400, request);

  const key = String(courseKey || '').trim();
  const existing = await env.DB.prepare('SELECT id, slug FROM courses WHERE id = ? OR slug = ? LIMIT 1').bind(key, key).first();
  if (!existing) return errorResponse('Course not found.', 404, request);

  const tutorIds = normalizeStringList(p.assigned_tutor_ids !== undefined ? p.assigned_tutor_ids : p.assigned_tutor_ids_json);
  const now = new Date().toISOString();
  await env.DB.prepare(
    'UPDATE courses SET assigned_tutor_ids_json = ?, updated_at = ? WHERE id = ?'
  ).bind(JSON.stringify(tutorIds), now, existing.id).run();

  return jsonResponse({
    ok: true,
    course_id: existing.id,
    assigned_tutor_ids: tutorIds
  }, 200, request, { 'Cache-Control': 'private, no-store' });
}

export async function handleAdminListTuitionSubscriptions(request, env) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const [subRes, catalog] = await Promise.all([
    env.DB.prepare('SELECT * FROM tuition_subscriptions ORDER BY created_at DESC LIMIT 200').all(),
    loadPublishedCatalogForTutorMatching(env.DB)
  ]);

  const progById = new Map();
  for (const tp of (catalog.tuitionProgramsAll || [])) progById.set(tp.id, tp);

  const nowMs = Date.now();
  const subscriptions = (subRes.results || []).map((row) => {
    const timing = computeSubscriptionTiming(row, nowMs);
    const uRow = catalog.userByKey.get(String(row.user_id || '').trim().toLowerCase()) || null;
    const progRow = progById.get(row.program_id) || null;
    return {
      id: row.id,
      user_id: row.user_id,
      user_name: (uRow && uRow.name) || row.user_id,
      user_email: (uRow && uRow.email) || row.user_id,
      program_id: row.program_id,
      program_title: progRow ? progRow.title : row.program_id,
      monthly_price: progRow ? Number(progRow.monthly_price) || 0 : 0,
      currency: progRow ? (progRow.currency || 'BDT') : 'BDT',
      status: timing.effective_status,
      months_granted: Number(row.months_granted) || 1,
      start_date: row.start_date || '',
      end_date: row.end_date || '',
      days_elapsed: timing.days_elapsed,
      days_left: timing.days_left,
      is_expired: timing.is_expired,
      expiring_soon: timing.expiring_soon,
      selected_schedule: parseJsonSafe(row.selected_schedule_json, {}),
      payment_note: row.payment_note || '',
      admin_message_thread_id: row.admin_message_thread_id || '',
      created_at: row.created_at || '',
      updated_at: row.updated_at || ''
    };
  });

  return jsonResponse({ ok: true, subscriptions }, 200, request, { 'Cache-Control': 'private, no-store' });
}

export async function handleAdminApproveTuitionSubscription(request, env, subId) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const id = String(subId || '').trim();
  if (!id) return errorResponse('Subscription ID is required.', 400, request);

  const sub = await env.DB.prepare('SELECT * FROM tuition_subscriptions WHERE id = ? LIMIT 1').bind(id).first();
  if (!sub) return errorResponse('Tuition subscription not found.', 404, request);

  const p = await request.json().catch(() => ({})) || {};
  const months = Math.max(1, Math.min(36, parseInt(p.months != null ? p.months : sub.months_granted, 10) || 1));
  const adminNote = String(p.note || '').replace(/<[^>]*>/g, '').trim().slice(0, 400);

  const now = new Date().toISOString();
  const nowMs = Date.now();

  const activeExisting = await env.DB.prepare(`
    SELECT * FROM tuition_subscriptions
    WHERE lower(user_id) = ? AND program_id = ? AND status = 'active' AND id != ?
    ORDER BY end_date DESC LIMIT 1
  `).bind(String(sub.user_id || '').toLowerCase(), sub.program_id, sub.id).first();

  let targetSubId = sub.id;
  let startDate = now;
  let endDate = addMonthsUtcIso(now, months);
  let totalMonths = months;
  const stmts = [];

  if (activeExisting && activeExisting.end_date && Date.parse(activeExisting.end_date) > nowMs) {
    targetSubId = activeExisting.id;
    startDate = activeExisting.start_date || now;
    endDate = addMonthsUtcIso(activeExisting.end_date, months);
    totalMonths = (Number(activeExisting.months_granted) || 1) + months;
    stmts.push(
      env.DB.prepare(`
        UPDATE tuition_subscriptions SET
          status = 'active',
          months_granted = ?,
          start_date = ?,
          end_date = ?,
          updated_at = ?
        WHERE id = ?
      `).bind(totalMonths, startDate, endDate, now, activeExisting.id)
    );
    stmts.push(
      env.DB.prepare("UPDATE tuition_subscriptions SET status = 'cancelled', updated_at = ? WHERE id = ?")
        .bind(now, sub.id)
    );
  } else {
    const existingEndMs = sub.end_date ? Date.parse(sub.end_date) : NaN;
    if (sub.status === 'active' && !isNaN(existingEndMs) && existingEndMs > nowMs) {
      startDate = sub.start_date || now;
      endDate = addMonthsUtcIso(sub.end_date, months);
      totalMonths = (Number(sub.months_granted) || 1) + months;
    }
    stmts.push(
      env.DB.prepare(`
        UPDATE tuition_subscriptions SET
          status = 'active',
          months_granted = ?,
          start_date = ?,
          end_date = ?,
          updated_at = ?
        WHERE id = ?
      `).bind(totalMonths, startDate, endDate, now, sub.id)
    );
  }

  const prog = await env.DB.prepare('SELECT title FROM tuition_programs WHERE id = ? LIMIT 1').bind(sub.program_id).first();
  const progTitle = (prog && prog.title) || 'Monthly Tuition';
  const studentEmail = String(sub.user_id || '').trim().toLowerCase();

  const msgId = 'msg-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  const endDateShort = endDate.slice(0, 10);
  const body = `Your tuition for ${progTitle} is now active for ${months} month${months > 1 ? 's' : ''} (valid until ${endDateShort}).${adminNote ? ' ' + adminNote : ''}`;
  stmts.push(
    env.DB.prepare(`
      INSERT INTO messages (
        id, user_id, user_email, user_name, sender_role, sender_name,
        message_type, body, payload, is_read_by_user, is_read_by_admin, created_at
      ) VALUES (?, ?, ?, '', 'admin', 'Duburi Admin', 'access_granted', ?, ?, 0, 1, ?)
    `).bind(
      msgId, studentEmail, studentEmail, body,
      JSON.stringify({ kind: 'tuition_approved', subscription_id: targetSubId, program_id: sub.program_id, months, end_date: endDate }),
      now
    )
  );

  const notifId = 'ntf-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  stmts.push(
    env.DB.prepare(`
      INSERT INTO notifications (id, user_id, user_email, type, title, body, href, is_read, created_at)
      VALUES (?, ?, ?, 'tuition_approved', ?, ?, ?, 0, ?)
    `).bind(notifId, studentEmail, studentEmail, `Tuition Active: ${progTitle}`, body.slice(0, 160), 'account.html?tab=tuition', now)
  );

  await env.DB.batch(stmts);
  const updated = await env.DB.prepare('SELECT * FROM tuition_subscriptions WHERE id = ? LIMIT 1').bind(targetSubId).first();
  return jsonResponse({
    ok: true,
    subscription: updated,
    timing: computeSubscriptionTiming(updated)
  }, 200, request, { 'Cache-Control': 'private, no-store' });
}

export async function handleAdminCancelTuitionSubscription(request, env, subId) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const id = String(subId || '').trim();
  if (!id) return errorResponse('Subscription ID is required.', 400, request);

  const sub = await env.DB.prepare('SELECT * FROM tuition_subscriptions WHERE id = ? LIMIT 1').bind(id).first();
  if (!sub) return errorResponse('Tuition subscription not found.', 404, request);

  const now = new Date().toISOString();
  await env.DB.prepare(
    "UPDATE tuition_subscriptions SET status = 'cancelled', updated_at = ? WHERE id = ?"
  ).bind(now, sub.id).run();

  return jsonResponse({ ok: true, id: sub.id, status: 'cancelled' }, 200, request, {
    'Cache-Control': 'private, no-store'
  });
}
