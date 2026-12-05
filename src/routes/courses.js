/**
 * Duburi Courses, Premium Catalog, Featured Courses Settings & Public Stats Routes
 */

import {
  actorHasPermission,
  collectAllActiveD1MediaKeys,
  deleteR2KeysSafely,
  ensureSchema,
  errorResponse,
  formatBookPricePair,
  generateNextProductCode,
  getSettingValue,
  jsonResponse,
  makeSlug,
  normalizeValidMediaKey,
  parseJsonSafe,
  requirePermission,
  resolveActor,
  setSettingValue
} from '../lib/helpers.js';
import {
  computeDaysLeft,
  isAccessRowActive,
  resolveCourseTutors
} from './tuition.js';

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
    item_kind: row.item_kind === 'tuition' ? 'tuition' : 'course',
    days_per_week: Number(row.days_per_week) || 0,
    days_per_month: Number(row.days_per_month) || 0,
    hours_per_day: row.hours_per_day || '',
    tutors: parseJsonSafe(row.tutors_json, []),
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

export async function handleListCourses(request, env, url) {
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
        "SELECT item_id, expires_at FROM user_access WHERE user_email = ? AND item_type = 'course'"
      ).bind(String(actor.user.email).trim().toLowerCase()).all();
      unlockedSet = new Set((uaRes.results || []).filter(isAccessRowActive).map((r) => r.item_id));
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

export async function handleGetCourse(request, env, slugOrId) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);
  const actor = await resolveActor(request, env);
  const isStaff = actor.authenticated && actorHasPermission(actor, 'write');
  const row = await env.DB.prepare(
    'SELECT * FROM courses WHERE (slug = ? OR id = ?)' + (isStaff ? '' : " AND status = 'published'") + ' LIMIT 1'
  ).bind(slugOrId, slugOrId).first();
  if (!row) return errorResponse('Course not found.', 404, request);

  const course = hydrateCourseRow(row);
  course.tutors = await resolveCourseTutors(env.DB, row.tutors_json);

  const unlockedSet = new Set();
  let subscription = null;
  if (actor.authenticated && actor.user && actor.user.email) {
    const uaRow = await env.DB.prepare(
      "SELECT item_id, expires_at, months_total, granted_at FROM user_access WHERE user_email = ? AND item_type = 'course' AND item_id = ? LIMIT 1"
    ).bind(String(actor.user.email).trim().toLowerCase(), course.id).first();
    if (uaRow) {
      const active = isAccessRowActive(uaRow);
      if (active) unlockedSet.add(uaRow.item_id);
      if (course.item_kind === 'tuition' || uaRow.expires_at) {
        const dLeft = computeDaysLeft(uaRow.expires_at);
        subscription = {
          active,
          expired: Boolean(uaRow.expires_at) && !active,
          expires_at: uaRow.expires_at || '',
          days_left: dLeft,
          months_total: Number(uaRow.months_total) || 0,
          granted_at: uaRow.granted_at || ''
        };
      }
    }
  }

  if (!canActorSeeCourse(course, actor, unlockedSet)) {
    const reason = course.access_level === 'private'
      ? 'private_restricted'
      : (!actor.authenticated ? 'login_required_gender' : 'gender_restricted');
    const itemWord = course.item_kind === 'tuition' ? 'tuition program' : 'course';
    return jsonResponse({
      ok: false,
      restricted: true,
      reason,
      gender_restriction: course.gender_restriction,
      error: reason === 'private_restricted'
        ? ('This ' + itemWord + ' is only for selected students.')
        : (reason === 'login_required_gender'
          ? ('Please sign in to view this ' + itemWord + '.')
          : ('This ' + itemWord + ' is only for ' + (course.gender_restriction === 'female' ? 'Sisters (Female)' : 'Brothers (Male)') + '.'))
    }, 403, request, { 'Cache-Control': 'private, no-store' });
  }

  const isUnlocked = isStaff || course.access_type !== 'premium' || unlockedSet.has(course.id);
  const outCourse = isUnlocked ? course : Object.assign({}, course, { access_url: '' });
  const isPublicCacheable = !actor.authenticated && course.access_level !== 'private' && course.gender_restriction === 'all';
  const cacheHdr = isPublicCacheable
    ? { 'Cache-Control': 'public, max-age=30, stale-while-revalidate=120' }
    : { 'Cache-Control': 'private, no-store' };
  return jsonResponse({ ok: true, course: outCourse, unlocked: isUnlocked, subscription }, 200, request, cacheHdr);
}

export async function handleUpsertCourse(request, env, existingId = null) {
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

  const itemKind = (p.item_kind != null ? p.item_kind : (existing?.item_kind || 'course')) === 'tuition' ? 'tuition' : 'course';
  let productCode = String(p.product_code || existing?.product_code || '').trim();
  if (!productCode) productCode = await generateNextProductCode(env.DB, 'courses', itemKind === 'tuition' ? 'TUI' : 'CRS');

  const bnSubtitle = String(p.bn_subtitle != null ? p.bn_subtitle : (existing?.bn_subtitle || '')).trim();
  const description = String(p.description != null ? p.description : (existing?.description || '')).trim();
  const category = itemKind === 'tuition'
    ? 'ready'
    : (String(p.category != null ? p.category : (existing?.category || 'ready')).trim() || 'ready');
  const badgeLabel = itemKind === 'tuition'
    ? 'Monthly Tuition'
    : String(p.badge_label != null ? p.badge_label : (existing?.badge_label || 'Course Series')).trim();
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

  const deliveryNote = itemKind === 'tuition'
    ? 'Live Online Class (Zoom / Video Call)'
    : String(p.delivery_note != null ? p.delivery_note : (existing?.delivery_note || 'Private Telegram Channel')).trim();
  const accessType = itemKind === 'tuition'
    ? 'premium'
    : ((p.access_type || existing?.access_type) === 'premium' ? 'premium' : 'free');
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

  const rawDpw = p.days_per_week !== undefined ? parseInt(p.days_per_week, 10) : parseInt(existing?.days_per_week, 10);
  const daysPerWeek = Number.isFinite(rawDpw) && rawDpw >= 0 && rawDpw <= 7 ? rawDpw : 0;
  const rawDpm = p.days_per_month !== undefined ? parseInt(p.days_per_month, 10) : parseInt(existing?.days_per_month, 10);
  const daysPerMonth = Number.isFinite(rawDpm) && rawDpm >= 0 && rawDpm <= 31 ? rawDpm : 0;
  const hoursPerDay = String(p.hours_per_day != null ? p.hours_per_day : (existing?.hours_per_day || '')).trim().slice(0, 60);
  const rawTutors = Array.isArray(p.tutors) ? p.tutors : parseJsonSafe(existing?.tutors_json, []);
  const cleanTutors = (Array.isArray(rawTutors) ? rawTutors : [])
    .filter((t) => t && typeof t === 'object')
    .map((t) => {
      const g = String(t.gender || '').trim().toLowerCase();
      const gender = (g === 'male' || g === 'female') ? g : 'female';
      if (t.type === 'user' && t.email) {
        return {
          type: 'user',
          email: String(t.email).trim().toLowerCase(),
          name: String(t.name || '').trim().slice(0, 100),
          gender
        };
      }
      const nm = String(t.name || '').trim().slice(0, 100);
      if (!nm) return null;
      return {
        type: 'custom',
        email: '',
        name: nm,
        gender,
        qualification: String(t.qualification || '').trim().slice(0, 200),
        bio: String(t.bio || '').trim().slice(0, 500)
      };
    })
    .filter(Boolean);

  const featuredFlag = p.featured !== undefined ? (p.featured ? 1 : 0) : (existing ? (existing.featured ? 1 : 0) : (itemKind === 'tuition' ? 0 : 1));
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
      item_kind, days_per_week, days_per_month, hours_per_day, tutors_json,
      featured, is_compact, status, sort_order, created_at, updated_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?,
      ?, ?, ?, ?, ?,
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
      item_kind = excluded.item_kind,
      days_per_week = excluded.days_per_week,
      days_per_month = excluded.days_per_month,
      hours_per_day = excluded.hours_per_day,
      tutors_json = excluded.tutors_json,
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
    itemKind, daysPerWeek, daysPerMonth, hoursPerDay, JSON.stringify(cleanTutors),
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

export async function handleDeleteCourse(request, env, id) {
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

export async function handlePremiumCatalog(request, env) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);
  const [cRes, bRes] = await Promise.all([
    env.DB.prepare("SELECT id, slug, product_code, title, price, access_type, item_kind FROM courses WHERE status = 'published' ORDER BY sort_order ASC, title ASC").all(),
    env.DB.prepare("SELECT id, slug, product_code, title_en, title_bn, price, price_usd, access_type FROM books WHERE status = 'published' ORDER BY created_at DESC").all()
  ]);

  const items = [];
  for (const c of (cRes.results || [])) {
    if (c.access_type !== 'premium') continue;
    items.push({
      item_type: 'course',
      item_kind: c.item_kind === 'tuition' ? 'tuition' : 'course',
      item_id: c.id,
      product_code: c.product_code || '',
      item_title: c.title || 'Course',
      price: c.price || '',
      months: c.item_kind === 'tuition' ? 1 : 0,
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

export async function handleGetHomeFeaturedCoursesSettings(request, env) {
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

export async function handleSaveHomeFeaturedCoursesSettings(request, env) {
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

export async function handlePublicStats(request, env) {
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
