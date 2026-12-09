/**
 * Duburi Studio (Videos) Routes — Videos CRUD (Links Only), Categories, Views,
 * Role-Controlled Comments (Admin/Mod Replies & Hearts), and Homepage Featured Settings
 */

import {
  actorHasPermission,
  collectAllActiveD1MediaKeys,
  deleteR2KeysSafely,
  ensureSchema,
  errorResponse,
  getSettingValue,
  jsonResponse,
  makeSlug,
  normalizeValidMediaKey,
  notifyAllUsersNewUpload,
  requirePermission,
  resolveActor,
  setSettingValue
} from '../lib/helpers.js';

const DEFAULT_VIDEO_CATS = ['Reflections', 'Reminders', 'Stories', 'Documentary', 'Q&A'];
let videoCatsSeeded = false;

async function seedVideoCategoriesIfEmpty(db) {
  if (videoCatsSeeded || !db) return;
  try {
    const cnt = await db.prepare('SELECT COUNT(*) AS c FROM video_categories').first();
    if (!cnt || Number(cnt.c) === 0) {
      const now = new Date().toISOString();
      await db.batch(
        DEFAULT_VIDEO_CATS.map((name) =>
          db.prepare('INSERT OR IGNORE INTO video_categories (name, created_at) VALUES (?, ?)').bind(name, now)
        )
      );
    }
    videoCatsSeeded = true;
  } catch (_) {}
}

function isStaffVideoManager(actor) {
  return Boolean(actor && actor.authenticated && (actorHasPermission(actor, 'write') || actorHasPermission(actor, 'comments')));
}

function isAdminOrModRole(actor) {
  if (!actor || !actor.authenticated) return false;
  const r = String((actor.user && actor.user.role) || '').toLowerCase();
  return r === 'admin' || r === 'moderator' || actorHasPermission(actor, 'comments') || actorHasPermission(actor, 'admin');
}

function extractYouTubeId(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return '';
  const m = s.match(/(?:youtube\.com\/watch\?.*?\bv=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube-nocookie\.com\/embed\/)([A-Za-z0-9_-]{11})/i);
  return (m && m[1]) ? m[1] : '';
}

function isSafeVideoLink(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return false;
  if (s.startsWith('/media/') || s.startsWith('/api/audio/')) return true;
  return /^https?:\/\//i.test(s);
}

function hydrateVideoRow(row) {
  if (!row) return null;
  const ytId = extractYouTubeId(row.video_url || '');
  const thumb = String(row.thumbnail_url || '').trim() || (ytId ? ('https://i.ytimg.com/vi/' + ytId + '/hqdefault.jpg') : '');
  return {
    id: row.id,
    slug: row.slug,
    title: row.title || '',
    description: row.description || '',
    video_url: row.video_url || '',
    thumbnail_url: thumb,
    youtube_id: ytId,
    source_kind: ytId ? 'youtube' : 'direct',
    video_type: row.video_type === 'series' ? 'series' : (row.video_type === 'video' ? 'video' : 'short_film'),
    category: row.category || 'Reflections',
    duration: row.duration || '',
    featured: Boolean(row.featured),
    view_count: Number(row.view_count) || 0,
    like_count: Number(row.like_count) || 0,
    dislike_count: Number(row.dislike_count) || 0,
    status: row.status === 'draft' ? 'draft' : 'published',
    sort_order: Number(row.sort_order) || 10,
    created_at: row.created_at || '',
    updated_at: row.updated_at || ''
  };
}

function hydrateVideoCommentRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    video_id: row.video_id,
    parent_id: row.parent_id || null,
    author_id: row.author_id || '',
    author_name: row.author_name || 'Member',
    author_role: row.author_role || 'user',
    body: row.body || '',
    is_loved: Boolean(row.is_loved),
    loved_by: row.loved_by || '',
    created_at: row.created_at || ''
  };
}

export async function handleListVideos(request, env, url) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);
  await seedVideoCategoriesIfEmpty(env.DB);

  const actor = await resolveActor(request, env);
  const isStaff = isStaffVideoManager(actor);
  const includeDrafts = url.searchParams.get('includeDrafts') === '1' && isStaff;

  const typeParam = String(url.searchParams.get('type') || '').trim().toLowerCase();
  const catParam = String(url.searchParams.get('category') || '').trim();
  const featuredParam = url.searchParams.get('featured') === '1';
  const qParam = String(url.searchParams.get('q') || '').trim().toLowerCase();

  const rawLim = parseInt(url.searchParams.get('limit'), 10);
  const limit = (Number.isFinite(rawLim) && rawLim > 0 && rawLim <= 100) ? rawLim : 12;
  const rawOff = parseInt(url.searchParams.get('offset'), 10);
  const offset = (Number.isFinite(rawOff) && rawOff >= 0) ? rawOff : 0;

  const where = [];
  const binds = [];

  if (!includeDrafts) {
    where.push("status = 'published'");
  }
  if (typeParam === 'video' || typeParam === 'short_film' || typeParam === 'series') {
    where.push('video_type = ?');
    binds.push(typeParam);
  }
  if (catParam && catParam.toLowerCase() !== 'all') {
    where.push('lower(category) = lower(?)');
    binds.push(catParam);
  }
  if (featuredParam) {
    where.push('featured = 1');
  }
  if (qParam) {
    const like = '%' + qParam + '%';
    where.push('(lower(title) LIKE ? OR lower(description) LIKE ? OR lower(category) LIKE ?)');
    binds.push(like, like, like);
  }

  const whereSql = where.length ? ('WHERE ' + where.join(' AND ')) : '';

  const [cntRow, listRes] = await Promise.all([
    env.DB.prepare(`SELECT COUNT(*) AS cnt FROM videos ${whereSql}`).bind(...binds).first(),
    env.DB.prepare(
      `SELECT * FROM videos ${whereSql} ORDER BY featured DESC, sort_order ASC, created_at DESC LIMIT ? OFFSET ?`
    ).bind(...binds, limit, offset).all()
  ]);

  const total = Number(cntRow && cntRow.cnt) || 0;
  const videos = (listRes.results || []).map(hydrateVideoRow);
  const hasMore = (offset + videos.length) < total;

  const cacheHdr = (!includeDrafts && !qParam)
    ? { 'Cache-Control': 'public, max-age=20, stale-while-revalidate=90' }
    : { 'Cache-Control': 'private, no-store' };

  return jsonResponse({ ok: true, videos, total, has_more: hasMore, limit, offset }, 200, request, cacheHdr);
}

function resolveReactionActorKey(request, actor) {
  if (actor && actor.authenticated && actor.user && actor.user.email) {
    return 'u:' + String(actor.user.email).trim().toLowerCase();
  }
  const vis = String(request.headers.get('X-Duburi-Visitor') || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (vis && vis.length >= 8) return 'v:' + vis;
  const ip = String(request.headers.get('CF-Connecting-IP') || 'anon').trim().slice(0, 64);
  return 'ip:' + ip;
}

export async function handleGetVideo(request, env, slugOrId) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const actor = await resolveActor(request, env);
  const isStaff = isStaffVideoManager(actor);
  const row = await env.DB.prepare(
    'SELECT * FROM videos WHERE (slug = ? OR id = ?)' + (isStaff ? '' : " AND status = 'published'") + ' LIMIT 1'
  ).bind(slugOrId, slugOrId).first();

  if (!row) return errorResponse('Video not found.', 404, request);
  let userReaction = '';
  try {
    const aKey = resolveReactionActorKey(request, actor);
    const rRow = await env.DB.prepare(
      'SELECT reaction FROM video_reactions WHERE video_id = ? AND actor_key = ? LIMIT 1'
    ).bind(row.id, aKey).first();
    if (rRow && (rRow.reaction === 'like' || rRow.reaction === 'dislike')) {
      userReaction = rRow.reaction;
    }
  } catch (_) {}

  const video = Object.assign({}, hydrateVideoRow(row), { user_reaction: userReaction });
  return jsonResponse({ ok: true, video }, 200, request, { 'Cache-Control': 'private, no-store' });
}

export async function handleReactVideo(request, env, slugOrId) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  const want = String((p && p.reaction) || '').trim().toLowerCase();
  if (want !== 'like' && want !== 'dislike') {
    return errorResponse('Reaction must be like or dislike.', 400, request);
  }

  const row = await env.DB.prepare('SELECT id, slug FROM videos WHERE slug = ? OR id = ? LIMIT 1').bind(slugOrId, slugOrId).first();
  if (!row) return errorResponse('Video not found.', 404, request);

  const actor = await resolveActor(request, env);
  const aKey = resolveReactionActorKey(request, actor);
  const prev = await env.DB.prepare(
    'SELECT reaction FROM video_reactions WHERE video_id = ? AND actor_key = ? LIMIT 1'
  ).bind(row.id, aKey).first();

  let finalReaction = want;
  if (prev && prev.reaction === want) {
    finalReaction = '';
    await env.DB.prepare('DELETE FROM video_reactions WHERE video_id = ? AND actor_key = ?').bind(row.id, aKey).run();
  } else {
    await env.DB.prepare(`
      INSERT INTO video_reactions (video_id, actor_key, reaction, updated_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(video_id, actor_key) DO UPDATE SET
        reaction = excluded.reaction,
        updated_at = excluded.updated_at
    `).bind(row.id, aKey, want, new Date().toISOString()).run();
  }

  const [likesRow, dislikesRow] = await Promise.all([
    env.DB.prepare("SELECT COUNT(*) AS cnt FROM video_reactions WHERE video_id = ? AND reaction = 'like'").bind(row.id).first(),
    env.DB.prepare("SELECT COUNT(*) AS cnt FROM video_reactions WHERE video_id = ? AND reaction = 'dislike'").bind(row.id).first()
  ]);
  const likeCount = Number(likesRow && likesRow.cnt) || 0;
  const dislikeCount = Number(dislikesRow && dislikesRow.cnt) || 0;

  await env.DB.prepare('UPDATE videos SET like_count = ?, dislike_count = ? WHERE id = ?').bind(likeCount, dislikeCount, row.id).run();
  return jsonResponse({
    ok: true,
    id: row.id,
    slug: row.slug,
    like_count: likeCount,
    dislike_count: dislikeCount,
    user_reaction: finalReaction
  }, 200, request, { 'Cache-Control': 'private, no-store' });
}

export async function handleUpsertVideo(request, env, existingId = null) {
  const auth = await requirePermission(request, env, 'comments');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  if (!p || typeof p !== 'object') return errorResponse('Invalid JSON payload.', 400, request);

  const now = new Date().toISOString();
  const id = existingId || String(p.id || '').trim() || ('vid-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6));
  const existing = await env.DB.prepare('SELECT * FROM videos WHERE id = ? LIMIT 1').bind(id).first();

  const title = String(p.title != null ? p.title : (existing?.title || '')).trim().slice(0, 180);
  if (!title) return errorResponse('Video title is required.', 400, request);

  const videoUrl = String(p.video_url != null ? p.video_url : (existing?.video_url || '')).trim().slice(0, 800);
  if (!isSafeVideoLink(videoUrl)) {
    return errorResponse('Enter a valid YouTube, R2, or HTTPS video link.', 400, request);
  }

  const baseSlug = String(p.slug || existing?.slug || makeSlug(title, 'video')).trim();
  let slug = baseSlug;
  const conflict = await env.DB.prepare('SELECT id FROM videos WHERE slug = ? AND id != ? LIMIT 1').bind(slug, id).first();
  if (conflict) slug = baseSlug + '-' + Date.now().toString(36).slice(-4);

  const description = String(p.description != null ? p.description : (existing?.description || '')).trim().slice(0, 5000);
  const rawThumb = String(p.thumbnail_url != null ? p.thumbnail_url : (existing?.thumbnail_url || '')).trim().slice(0, 800);
  const thumbUrl = (rawThumb && isSafeVideoLink(rawThumb)) ? rawThumb : '';

  const rawType = String(p.video_type != null ? p.video_type : (existing?.video_type || 'video')).trim().toLowerCase();
  const videoType = rawType === 'series' ? 'series' : (rawType === 'short_film' ? 'short_film' : 'video');

  const category = String(p.category != null ? p.category : (existing?.category || 'Reflections')).trim().slice(0, 60) || 'Reflections';
  const duration = String(p.duration != null ? p.duration : (existing?.duration || '')).trim().slice(0, 24);
  const featured = p.featured !== undefined ? (p.featured ? 1 : 0) : (existing ? (existing.featured ? 1 : 0) : 0);
  const status = (p.status || existing?.status) === 'draft' ? 'draft' : 'published';
  const sortOrder = Number.isFinite(Number(p.sort_order)) ? Number(p.sort_order) : (Number(existing?.sort_order) || 10);
  const viewCount = Number(existing?.view_count) || 0;
  const createdAt = existing?.created_at || now;

  await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO video_categories (name, created_at) VALUES (?, ?)').bind(category, now),
    env.DB.prepare(`
      INSERT INTO videos (
        id, slug, title, description, video_url, thumbnail_url,
        video_type, category, duration, featured, view_count,
        status, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        slug = excluded.slug,
        title = excluded.title,
        description = excluded.description,
        video_url = excluded.video_url,
        thumbnail_url = excluded.thumbnail_url,
        video_type = excluded.video_type,
        category = excluded.category,
        duration = excluded.duration,
        featured = excluded.featured,
        status = excluded.status,
        sort_order = excluded.sort_order,
        updated_at = excluded.updated_at
    `).bind(
      id, slug, title, description, videoUrl, thumbUrl,
      videoType, category, duration, featured, viewCount,
      status, sortOrder, createdAt, now
    )
  ]);

  const saved = await env.DB.prepare('SELECT * FROM videos WHERE id = ? LIMIT 1').bind(id).first();

  // Notify every user when a new video is published (or transitions draft -> published)
  const wasPublishedBefore = Boolean(existing && String(existing.status || '').toLowerCase() === 'published');
  if (status === 'published' && !wasPublishedBefore) {
    await notifyAllUsersNewUpload(env.DB, {
      type: 'new_video',
      title: 'New video on Duburi Studio',
      body: title,
      href: 'https://studio.duburi.org/?v=' + encodeURIComponent(slug)
    });
  }

  if (existing && env.MEDIA_BUCKET) {
    try {
      const staleKeys = [];
      const oldThumb = normalizeValidMediaKey(existing.thumbnail_url || '');
      const newThumb = normalizeValidMediaKey((saved && saved.thumbnail_url) || '');
      if (oldThumb && oldThumb !== newThumb) staleKeys.push(oldThumb);
      const oldVid = normalizeValidMediaKey(existing.video_url || '');
      const newVid = normalizeValidMediaKey((saved && saved.video_url) || '');
      if (oldVid && oldVid !== newVid) staleKeys.push(oldVid);
      if (staleKeys.length) {
        const activeOther = await collectAllActiveD1MediaKeys(env.DB);
        await deleteR2KeysSafely(env.MEDIA_BUCKET, staleKeys, activeOther);
      }
    } catch (_) {}
  }
  return jsonResponse({ ok: true, video: hydrateVideoRow(saved) }, existing ? 200 : 201, request);
}

export async function handleDeleteVideo(request, env, id) {
  const auth = await requirePermission(request, env, 'comments');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const existing = await env.DB.prepare('SELECT thumbnail_url, video_url FROM videos WHERE id = ? LIMIT 1').bind(id).first();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM video_reactions WHERE video_id = ?').bind(id),
    env.DB.prepare('DELETE FROM video_comments WHERE video_id = ?').bind(id),
    env.DB.prepare('DELETE FROM videos WHERE id = ?').bind(id)
  ]);
  if (existing && env.MEDIA_BUCKET) {
    try {
      const oldKeys = [
        normalizeValidMediaKey(existing.thumbnail_url || ''),
        normalizeValidMediaKey(existing.video_url || '')
      ].filter(Boolean);
      if (oldKeys.length) {
        const activeOther = await collectAllActiveD1MediaKeys(env.DB);
        await deleteR2KeysSafely(env.MEDIA_BUCKET, oldKeys, activeOther);
      }
    } catch (_) {}
  }
  return jsonResponse({ ok: true, deleted: id }, 200, request);
}

export async function handleRecordVideoView(request, env, slugOrId) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const row = await env.DB.prepare('SELECT id, slug FROM videos WHERE slug = ? OR id = ? LIMIT 1').bind(slugOrId, slugOrId).first();
  if (!row) return errorResponse('Video not found.', 404, request);

  await env.DB.prepare('UPDATE videos SET view_count = view_count + 1 WHERE id = ?').bind(row.id).run();
  const updated = await env.DB.prepare('SELECT view_count FROM videos WHERE id = ? LIMIT 1').bind(row.id).first();
  return jsonResponse({
    ok: true,
    id: row.id,
    slug: row.slug,
    view_count: Number(updated && updated.view_count) || 0
  }, 200, request, { 'Cache-Control': 'private, no-store' });
}

export async function handleListVideoCategories(request, env) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);
  await seedVideoCategoriesIfEmpty(env.DB);

  const res = await env.DB.prepare('SELECT name FROM video_categories ORDER BY name ASC').all();
  const categories = (res.results || []).map((r) => r.name).filter(Boolean);
  return jsonResponse({ ok: true, categories }, 200, request, {
    'Cache-Control': 'public, max-age=30, stale-while-revalidate=120'
  });
}

export async function handleAddVideoCategory(request, env) {
  const auth = await requirePermission(request, env, 'comments');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  const name = String((p && p.name) || '').trim().slice(0, 60);
  if (!name) return errorResponse('Category name is required.', 400, request);

  await env.DB.prepare('INSERT OR IGNORE INTO video_categories (name, created_at) VALUES (?, ?)').bind(name, new Date().toISOString()).run();
  const res = await env.DB.prepare('SELECT name FROM video_categories ORDER BY name ASC').all();
  return jsonResponse({ ok: true, categories: (res.results || []).map((r) => r.name) }, 201, request);
}

export async function handleDeleteVideoCategory(request, env, url) {
  const auth = await requirePermission(request, env, 'comments');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const name = String(url.searchParams.get('name') || '').trim();
  if (!name) return errorResponse('Category name is required.', 400, request);

  await env.DB.prepare('DELETE FROM video_categories WHERE lower(name) = lower(?)').bind(name).run();
  const res = await env.DB.prepare('SELECT name FROM video_categories ORDER BY name ASC').all();
  return jsonResponse({ ok: true, categories: (res.results || []).map((r) => r.name) }, 200, request);
}

export async function handleListAllVideoComments(request, env) {
  const auth = await requirePermission(request, env, 'comments');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const res = await env.DB.prepare(
    `SELECT vc.*, v.title AS video_title, v.slug AS video_slug
     FROM video_comments vc
     LEFT JOIN videos v ON v.id = vc.video_id
     ORDER BY vc.created_at DESC
     LIMIT 400`
  ).all();

  const comments = (res.results || []).map((r) => Object.assign({}, hydrateVideoCommentRow(r), {
    video_title: r.video_title || 'Duburi Studio Video',
    video_slug: r.video_slug || r.video_id || ''
  }));
  return jsonResponse({ ok: true, comments }, 200, request, { 'Cache-Control': 'private, no-store' });
}

export async function handleListVideoComments(request, env, videoId, url) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const rawLim = parseInt(url.searchParams.get('limit'), 10);
  const limit = (Number.isFinite(rawLim) && rawLim > 0 && rawLim <= 50) ? rawLim : 15;
  const rawOff = parseInt(url.searchParams.get('offset'), 10);
  const offset = (Number.isFinite(rawOff) && rawOff >= 0) ? rawOff : 0;

  const [cntRow, topRes] = await Promise.all([
    env.DB.prepare('SELECT COUNT(*) AS cnt FROM video_comments WHERE video_id = ? AND parent_id IS NULL').bind(videoId).first(),
    env.DB.prepare(
      'SELECT * FROM video_comments WHERE video_id = ? AND parent_id IS NULL ORDER BY created_at DESC LIMIT ? OFFSET ?'
    ).bind(videoId, limit, offset).all()
  ]);

  const topComments = (topRes.results || []).map(hydrateVideoCommentRow);
  const parentIds = topComments.map((c) => c.id);
  const repliesMap = {};

  if (parentIds.length) {
    const ph = parentIds.map(() => '?').join(',');
    const repRes = await env.DB.prepare(
      `SELECT * FROM video_comments WHERE parent_id IN (${ph}) ORDER BY created_at ASC`
    ).bind(...parentIds).all();
    (repRes.results || []).forEach((r) => {
      const h = hydrateVideoCommentRow(r);
      if (!repliesMap[h.parent_id]) repliesMap[h.parent_id] = [];
      repliesMap[h.parent_id].push(h);
    });
  }

  const comments = topComments.map((c) => Object.assign({}, c, { replies: repliesMap[c.id] || [] }));
  const total = Number(cntRow && cntRow.cnt) || 0;
  return jsonResponse({
    ok: true,
    comments,
    total,
    has_more: (offset + comments.length) < total
  }, 200, request, { 'Cache-Control': 'private, no-store' });
}

export async function handleCreateVideoComment(request, env, videoId) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const actor = await resolveActor(request, env);
  if (!actor.authenticated || !actor.user) {
    return errorResponse('Please sign in to post a comment.', 401, request);
  }

  const p = await request.json().catch(() => null);
  const body = String((p && p.body) || '').replace(/<[^>]*>/g, '').trim().slice(0, 1500);
  if (!body) return errorResponse('Comment cannot be empty.', 400, request);

  const parentId = (p && p.parent_id) ? String(p.parent_id).trim() : null;
  const isMod = isAdminOrModRole(actor);

  // Strict role enforcement: ONLY Admin & Moderator may post replies
  if (parentId && !isMod) {
    return errorResponse('Only Admin and Moderators can reply to comments.', 403, request);
  }

  const vidRow = await env.DB.prepare('SELECT id FROM videos WHERE id = ? OR slug = ? LIMIT 1').bind(videoId, videoId).first();
  if (!vidRow) return errorResponse('Video not found.', 404, request);

  if (parentId) {
    const parRow = await env.DB.prepare('SELECT id FROM video_comments WHERE id = ? AND video_id = ? LIMIT 1').bind(parentId, vidRow.id).first();
    if (!parRow) return errorResponse('Parent comment not found.', 404, request);
  }

  const cid = 'vcmt-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  const now = new Date().toISOString();
  const aId = String(actor.user.id || '').trim();
  const aEmail = String(actor.user.email || '').trim().toLowerCase();
  const aName = String(actor.user.name || aEmail.split('@')[0] || 'Member').trim().slice(0, 80);
  const aRole = String(actor.user.role || 'user').trim().toLowerCase();

  await env.DB.prepare(`
    INSERT INTO video_comments (
      id, video_id, parent_id, author_id, author_name, author_email, author_role, body, is_loved, loved_by, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, '', ?)
  `).bind(cid, vidRow.id, parentId, aId, aName, aEmail, aRole, body, now).run();

  const saved = await env.DB.prepare('SELECT * FROM video_comments WHERE id = ? LIMIT 1').bind(cid).first();
  return jsonResponse({ ok: true, comment: Object.assign({}, hydrateVideoCommentRow(saved), { replies: [] }) }, 201, request);
}

export async function handleToggleVideoCommentLove(request, env, commentId) {
  const auth = await requirePermission(request, env, 'comments');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const row = await env.DB.prepare('SELECT * FROM video_comments WHERE id = ? LIMIT 1').bind(commentId).first();
  if (!row) return errorResponse('Comment not found.', 404, request);

  const nextLoved = row.is_loved ? 0 : 1;
  const lover = nextLoved ? String((auth.actor && auth.actor.user && auth.actor.user.name) || 'Duburi').trim().slice(0, 60) : '';
  await env.DB.prepare('UPDATE video_comments SET is_loved = ?, loved_by = ? WHERE id = ?').bind(nextLoved, lover, commentId).run();

  return jsonResponse({ ok: true, id: commentId, is_loved: Boolean(nextLoved), loved_by: lover }, 200, request);
}

export async function handleDeleteVideoComment(request, env, commentId) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const actor = await resolveActor(request, env);
  if (!actor.authenticated || !actor.user) return errorResponse('Please sign in first.', 401, request);

  const row = await env.DB.prepare('SELECT * FROM video_comments WHERE id = ? LIMIT 1').bind(commentId).first();
  if (!row) return errorResponse('Comment not found.', 404, request);

  const isOwner = String(row.author_email || '').toLowerCase() === String(actor.user.email || '').toLowerCase();
  if (!isOwner && !isAdminOrModRole(actor)) {
    return errorResponse('You do not have permission to delete this comment.', 403, request);
  }

  await env.DB.batch([
    env.DB.prepare('DELETE FROM video_comments WHERE parent_id = ?').bind(commentId),
    env.DB.prepare('DELETE FROM video_comments WHERE id = ?').bind(commentId)
  ]);
  return jsonResponse({ ok: true, deleted: commentId }, 200, request);
}

export async function handleGetHomeFeaturedVideosSettings(request, env) {
  let cfg = { desktop: 3, mobile: 2 };
  if (env.DB) {
    await ensureSchema(env.DB);
    try {
      const raw = await getSettingValue(env.DB, 'home_featured_videos', '');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          const d = parseInt(parsed.desktop, 10);
          const m = parseInt(parsed.mobile, 10);
          if (Number.isFinite(d) && d >= 0 && d <= 24) cfg.desktop = d;
          if (Number.isFinite(m) && m >= 0 && m <= 24) cfg.mobile = m;
        }
      }
    } catch (_) {}
  }
  return jsonResponse({ ok: true, desktop: cfg.desktop, mobile: cfg.mobile }, 200, request, {
    'Cache-Control': 'public, max-age=30, stale-while-revalidate=120'
  });
}

export async function handleSaveHomeFeaturedVideosSettings(request, env) {
  const auth = await requirePermission(request, env, 'comments');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  const desktop = Math.max(0, Math.min(24, parseInt(p && p.desktop, 10) || 0));
  const mobile = Math.max(0, Math.min(24, parseInt(p && p.mobile, 10) || 0));
  await setSettingValue(env.DB, 'home_featured_videos', JSON.stringify({ desktop, mobile }));
  return jsonResponse({ ok: true, desktop, mobile }, 200, request);
}
