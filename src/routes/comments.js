/**
 * Duburi Comments Routes
 */

import {
  actorHasPermission,
  ensureSchema,
  errorResponse,
  jsonResponse,
  resolveActor
} from '../lib/helpers.js';
import { dispatchWebPush } from './push.js';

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

export async function handleListComments(request, env, url) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const writingId = (url.searchParams.get('writing_id') || '').trim();
  const stmt = writingId
    ? env.DB.prepare('SELECT * FROM comments WHERE writing_id = ? ORDER BY created_at ASC').bind(writingId)
    : env.DB.prepare('SELECT * FROM comments ORDER BY created_at ASC');

  const res = await stmt.all();
  return jsonResponse({ ok: true, comments: (res.results || []).map(hydrateCommentRow) }, 200, request);
}

export async function handleCreateComment(request, env, ctx = null) {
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
        dispatchWebPush(env, ctx, {
          toEmails: [targetEmail],
          title: 'Duburi Admin replied to your comment',
          body: 'On "' + ((rootRow && rootRow.writing_title) || wTitleClean) + '": ' + body.slice(0, 140),
          href,
          tag: 'duburi-cmt-' + nId
        });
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
      dispatchWebPush(env, ctx, {
        toAdmins: true,
        title: 'New comment from ' + authorName,
        body: 'On "' + wTitleClean + '": ' + body.slice(0, 140),
        href: 'admin.html?view=comments',
        tag: 'duburi-cmt-' + aNotifId
      });
    }
  } catch (_) {}

  const row = await env.DB.prepare('SELECT * FROM comments WHERE id = ?').bind(id).first();
  return jsonResponse({ ok: true, comment: hydrateCommentRow(row) }, 201, request);
}

export async function handleDeleteComment(request, env, id) {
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
