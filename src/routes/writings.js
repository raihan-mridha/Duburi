/**
 * Duburi Writings, Series Follows, Quiz Submissions & Custom Categories Routes
 */

import {
  collectAllActiveD1MediaKeys,
  deleteR2KeysSafely,
  ensureSchema,
  errorResponse,
  extractMediaKeysFromWritingRow,
  isAdminRequest,
  jsonResponse,
  makeAutoExcerpt,
  makeSlug,
  notifyAllUsersNewUpload,
  parseJsonSafe,
  requirePermission,
  resolveActor,
  todayIso
} from '../lib/helpers.js';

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

export async function handleListWritings(request, env, url) {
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

export async function handleGetWriting(request, env, slugOrId) {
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

export async function handleUpsertWriting(request, env, existingId = null) {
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

  // Notify series followers + all users when a new writing is published (or transitions draft -> published)
  const wasPublishedBefore = Boolean(existing && String(existing.status || '').toLowerCase() === 'published');
  if (status === 'published' && !wasPublishedBefore) {
    const alreadyNotified = [];
    if (seriesSlug) {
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
            alreadyNotified.push(fEmail);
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
    await notifyAllUsersNewUpload(env.DB, {
      type: 'new_writing',
      title: 'New writing published',
      body: title,
      href: 'writing.html?slug=' + encodeURIComponent(slug),
      onlyEmails: accessLevel === 'private' ? allowedUsersList : null,
      excludeEmails: alreadyNotified
    });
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

export async function handleDeleteWriting(request, env, id) {
  const auth = await requirePermission(request, env, 'write');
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

export async function handleReactWriting(request, env, id) {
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

export async function handleGetFollowedSeries(request, env) {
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

export async function handleToggleFollowSeries(request, env) {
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

export async function handleListQuizSubmissions(request, env) {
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

export async function handleCreateQuizSubmission(request, env) {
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

export async function handleUpdateQuizSubmission(request, env, id) {
  const auth = await requirePermission(request, env, 'comments');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => ({}));
  const rev = p && p.is_reviewed ? 1 : 0;
  await env.DB.prepare('UPDATE quiz_submissions SET is_reviewed = ? WHERE id = ?').bind(rev, id).run();
  return jsonResponse({ ok: true, id, is_reviewed: Boolean(rev) }, 200, request);
}

export async function handleDeleteQuizSubmission(request, env, id) {
  const auth = await requirePermission(request, env, 'comments');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  await env.DB.prepare('DELETE FROM quiz_submissions WHERE id = ?').bind(id).run();
  return jsonResponse({ ok: true, deleted: id }, 200, request);
}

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

export async function handleListCategories(request, env) {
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

export async function handleAddCategory(request, env) {
  const auth = await requirePermission(request, env, 'write');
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

export async function handleDeleteCategory(request, env, url) {
  const auth = await requirePermission(request, env, 'write');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const kind = url.searchParams.get('kind') === 'book' ? 'book' : (url.searchParams.get('kind') === 'writing' ? 'writing' : '');
  const name = String(url.searchParams.get('name') || '').trim();
  if (!kind || !name) return errorResponse('kind and name query parameters are required.', 400, request);

  await env.DB.prepare('DELETE FROM categories WHERE kind = ? AND name = ?').bind(kind, name).run();
  return await handleListCategories(request, env);
}
