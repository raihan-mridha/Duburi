/**
 * Duburi Messages, Payment Workflow, Unlocked Access, Unread Summary & Notifications Routes
 */

import {
  actorHasPermission,
  ensureSchema,
  errorResponse,
  getSettingValue,
  jsonResponse,
  parseJsonSafe,
  randomHex,
  requirePermission,
  resolveActor,
  setSettingValue
} from '../lib/helpers.js';
import {
  checkAndNotifyExpiringTuition,
  computeDaysLeft,
  grantOrExtendTuitionAccess,
  isAccessRowActive
} from './tuition.js';
import { dispatchWebPush } from './push.js';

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
  return 'guest_' + randomHex(12);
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

const DEFAULT_PAYMENT_INSTRUCTIONS = 'Send payment via bKash / Nagad (Personal) or Bank Transfer, then enter your payment number and TrxID below.';

export async function handleGetPaymentSettings(request, env) {
  const auth = await requirePermission(request, env, 'dashboard');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);
  const details = await getSettingValue(env.DB, 'default_payment_details', DEFAULT_PAYMENT_INSTRUCTIONS);
  return jsonResponse({ ok: true, default_payment_details: details }, 200, request);
}

export async function handleSavePaymentSettings(request, env) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);
  const p = await request.json().catch(() => null);
  const details = String(p && p.default_payment_details != null ? p.default_payment_details : '').trim().slice(0, 2000);
  await setSettingValue(env.DB, 'default_payment_details', details);
  return jsonResponse({ ok: true, default_payment_details: details }, 200, request);
}

export async function handleGetMyAccess(request, env) {
  const actor = await resolveActor(request, env);
  if (!actor.authenticated) {
    return jsonResponse({ ok: true, authenticated: false, items: [], keys: [] }, 200, request);
  }
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const email = String(actor.user.email || '').trim().toLowerCase();
  await checkAndNotifyExpiringTuition(env.DB, email);
  const res = await env.DB.prepare('SELECT * FROM user_access WHERE user_email = ? ORDER BY granted_at DESC').bind(email).all();
  const rows = res.results || [];

  // Enrich with live slug / open URLs / tuition schedule
  const [cRes, bRes] = await Promise.all([
    env.DB.prepare('SELECT id, slug, title, product_code, cover_url, access_url, episodes_label, item_kind, price, days_per_week, days_per_month, hours_per_day FROM courses').all(),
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
    const itemKind = (isCourse && ((meta && meta.item_kind === 'tuition') || Boolean(r.expires_at))) ? 'tuition' : r.item_type;
    const active = isAccessRowActive(r);
    const daysLeft = computeDaysLeft(r.expires_at);
    const detailUrl = isCourse ? ('course.html?slug=' + encodeURIComponent(slug)) : ('book.html?slug=' + encodeURIComponent(slug));
    const openUrl = isCourse
      ? ((active && meta && meta.access_url) ? meta.access_url : detailUrl)
      : detailUrl;
    return {
      id: r.id,
      item_type: r.item_type,
      item_kind: itemKind,
      item_id: r.item_id,
      slug,
      item_title: title || r.item_title,
      product_code: (meta && meta.product_code) || r.product_code || '',
      price: (meta && meta.price) || '',
      days_per_week: (meta && Number(meta.days_per_week)) || 0,
      days_per_month: (meta && Number(meta.days_per_month)) || 0,
      hours_per_day: (meta && meta.hours_per_day) || '',
      cover_url: (meta && meta.cover_url) || (isCourse ? 'assets/img/illus-course-cover.webp' : 'assets/img/illus-writing-cover.webp'),
      open_url: openUrl,
      detail_url: detailUrl,
      granted_at: r.granted_at,
      expires_at: r.expires_at || '',
      months_total: Number(r.months_total) || 0,
      days_left: daysLeft,
      is_active: active,
      is_expired: Boolean(r.expires_at) && !active
    };
  });

  const keys = items.filter((it) => it.is_active).map((it) => it.item_type + ':' + it.item_id);
  return jsonResponse({ ok: true, authenticated: true, items, keys }, 200, request);
}

export async function handleUnreadSummary(request, env) {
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
    }, 200, request, { 'Cache-Control': 'private, no-store' });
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
      await checkAndNotifyExpiringTuition(env.DB, email);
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

    const uaRes = await env.DB.prepare('SELECT item_type, item_id, expires_at FROM user_access WHERE user_email = ?').bind(email).all();
    unlockedKeys = (uaRes.results || []).filter(isAccessRowActive).map((r) => r.item_type + ':' + r.item_id);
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
  }, 200, request, { 'Cache-Control': 'private, no-store' });
}

export async function handleListNotifications(request, env, url) {
  const actor = await resolveActor(request, env);
  if (!actor.authenticated) return errorResponse('Please sign in first.', 401, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);
  await cleanupExpiredNotifications(env.DB);

  const email = String(actor.user.email || '').trim().toLowerCase();
  await checkAndNotifyExpiringTuition(env.DB, email);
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

export async function handleMarkNotificationsRead(request, env) {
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

export async function handleListMessageThreads(request, env) {
  const auth = await requirePermission(request, env, 'comments');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const [summaryRes, pinnedRes, uaRes, defaultPayment] = await Promise.all([
    env.DB.prepare(`
      WITH ranked AS (
        SELECT
          lower(user_id) AS uid,
          is_guest,
          user_email,
          user_name,
          sender_role,
          sender_name,
          message_type,
          body,
          created_at,
          ROW_NUMBER() OVER (PARTITION BY lower(user_id) ORDER BY created_at DESC, rowid DESC) AS rn
        FROM messages
        WHERE user_id IS NOT NULL AND user_id != ''
      ),
      agg AS (
        SELECT
          lower(user_id) AS uid,
          COUNT(*) AS message_count,
          SUM(CASE WHEN sender_role = 'user' AND is_read_by_admin = 0 THEN 1 ELSE 0 END) AS unread_count,
          MAX(CASE WHEN is_guest = 1 THEN 1 ELSE 0 END) AS any_guest,
          MAX(CASE WHEN sender_role = 'user' AND sender_name != '' THEN sender_name ELSE '' END) AS best_sender_name,
          MAX(CASE WHEN user_email != '' AND user_email NOT LIKE 'guest:%' THEN user_email ELSE '' END) AS best_email
        FROM messages
        WHERE user_id IS NOT NULL AND user_id != ''
        GROUP BY lower(user_id)
      )
      SELECT
        r.uid AS user_id,
        r.is_guest,
        r.user_email,
        r.user_name,
        r.sender_role,
        r.sender_name,
        r.message_type AS last_type,
        r.body AS last_body,
        r.created_at AS last_at,
        a.message_count,
        a.unread_count,
        a.any_guest,
        a.best_sender_name,
        a.best_email
      FROM ranked r
      JOIN agg a ON a.uid = r.uid
      WHERE r.rn = 1
      ORDER BY r.created_at DESC
    `).all(),
    env.DB.prepare(
      "SELECT id, user_id, message_type, payload, created_at FROM messages WHERE message_type IN ('access_request', 'payment_form', 'access_granted') ORDER BY created_at ASC"
    ).all(),
    env.DB.prepare('SELECT user_email, item_type, item_id FROM user_access').all(),
    getSettingValue(env.DB, 'default_payment_details', DEFAULT_PAYMENT_INSTRUCTIONS)
  ]);

  const unlockedByEmail = {};
  for (const r of (uaRes.results || [])) {
    const em = String(r.user_email || '').toLowerCase();
    if (!unlockedByEmail[em]) unlockedByEmail[em] = new Set();
    unlockedByEmail[em].add(r.item_type + ':' + r.item_id);
  }

  const pinnedMsgsByUser = new Map();
  for (const rawM of (pinnedRes.results || [])) {
    const uid = String(rawM.user_id || '').toLowerCase();
    if (!uid) continue;
    if (!pinnedMsgsByUser.has(uid)) pinnedMsgsByUser.set(uid, []);
    pinnedMsgsByUser.get(uid).push(hydrateMessageRow(rawM));
  }

  const threads = (summaryRes.results || []).map((r) => {
    const uid = String(r.user_id || '').toLowerCase();
    const isGuestThread = Boolean(r.any_guest || r.is_guest) || uid.startsWith('guest:');
    const userEmail = isGuestThread ? (r.best_email || '') : (r.best_email || r.user_email || uid);
    const userName = (r.user_name && r.user_name !== uid ? r.user_name : '') ||
      r.best_sender_name ||
      (isGuestThread ? 'Guest User' : (userEmail || uid));
    const mType = r.last_type || 'text';
    const lastMessage = r.last_body || (
      mType === 'access_request' ? 'Requested access' :
      mType === 'payment_form' ? 'Payment details sent' :
      mType === 'payment_submitted' ? 'Payment details submitted' :
      mType === 'access_granted' ? 'Access granted' :
      mType === 'access_declined' ? 'Payment declined' : 'Message'
    );
    const pMsgs = pinnedMsgsByUser.get(uid) || [];
    return {
      user_id: uid,
      is_guest: isGuestThread,
      user_email: userEmail,
      user_name: userName,
      unread_count: Number(r.unread_count) || 0,
      last_message: lastMessage,
      last_type: mType,
      last_at: r.last_at || '',
      message_count: Number(r.message_count) || 0,
      pinned_requests: pMsgs.length ? extractPinnedRequestsFromMessages(pMsgs, unlockedByEmail[uid] || new Set()) : []
    };
  });

  return jsonResponse({ ok: true, threads, default_payment_details: defaultPayment }, 200, request);
}

export async function handleGetMessages(request, env, url) {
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
  const afterIso = String(url.searchParams.get('after') || '').trim();

  const res = afterIso
    ? await env.DB.prepare(
        'SELECT * FROM messages WHERE user_id = ? AND created_at > ? ORDER BY created_at ASC'
      ).bind(targetUser, afterIso).all()
    : await env.DB.prepare(
        'SELECT * FROM messages WHERE user_id = ? ORDER BY created_at ASC'
      ).bind(targetUser).all();
  const messages = (res.results || []).map(hydrateMessageRow);

  // Fast-path empty incremental poll: skip markRead writes, user_access, and settings lookups
  if (afterIso && !messages.length) {
    return jsonResponse({
      ok: true,
      user_id: targetUser,
      is_guest: isGuestMode || targetUser.startsWith('guest:'),
      incremental: true,
      messages: []
    }, 200, request);
  }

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

  if (afterIso) {
    return jsonResponse({
      ok: true,
      user_id: targetUser,
      is_guest: isGuestMode || targetUser.startsWith('guest:'),
      incremental: true,
      messages
    }, 200, request);
  }

  let unlockedSet = new Set();
  const [uaRes, defaultPayment] = await Promise.all([
    (!isGuestMode && !targetUser.startsWith('guest:'))
      ? env.DB.prepare('SELECT item_type, item_id FROM user_access WHERE user_email = ?').bind(targetUser).all()
      : Promise.resolve({ results: [] }),
    isStaff
      ? getSettingValue(env.DB, 'default_payment_details', DEFAULT_PAYMENT_INSTRUCTIONS)
      : Promise.resolve('')
  ]);
  unlockedSet = new Set((uaRes.results || []).map((r) => r.item_type + ':' + r.item_id));
  const pinnedRequests = extractPinnedRequestsFromMessages(messages, unlockedSet);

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

export async function handleCreateMessage(request, env, ctx = null) {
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
        .map((it) => {
          const m = parseInt(it.months, 10);
          return {
            item_type: it.item_type === 'book' ? 'book' : 'course',
            item_kind: it.item_kind === 'tuition' ? 'tuition' : (it.item_type === 'book' ? 'book' : 'course'),
            item_id: String(it.item_id).trim(),
            product_code: String(it.product_code || '').trim().slice(0, 24),
            item_title: String(it.item_title || 'Item').trim().slice(0, 140),
            price: String(it.price || '').trim().slice(0, 48),
            months: Number.isFinite(m) && m >= 1 && m <= 36 ? m : 0,
            open_url: String(it.open_url || '').trim().slice(0, 220)
          };
        })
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
  const senderName = senderRole === 'admin' ? 'Duburi Admin' : (isGuestMsg ? targetUserName : actorName);

  const stmts = [
    env.DB.prepare(`
      INSERT INTO messages (
        id, user_id, user_email, user_name, sender_role, sender_name,
        message_type, body, payload, is_guest, guest_token, is_read_by_user, is_read_by_admin, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      id, targetUser, targetUserEmail, targetUserName, senderRole,
      senderName,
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
  if (senderRole === 'admin' && !isGuestMsg) {
    dispatchWebPush(env, ctx, {
      toEmails: [targetUser],
      title: msgType === 'payment_form' ? 'Payment details received' : 'New message from Duburi Admin',
      body: msgType === 'payment_form'
        ? ('Admin sent payment details' + (payloadObj.total_amount ? (' (' + payloadObj.total_amount + ')') : '') + '.')
        : body.slice(0, 140),
      href: 'messages.html',
      tag: 'duburi-msg-' + targetUser
    });
  } else if (senderRole === 'user') {
    dispatchWebPush(env, ctx, {
      toAdmins: true,
      title: msgType === 'access_request' ? ('Access request from ' + senderName) : ('New message from ' + senderName),
      body: body.slice(0, 140),
      href: 'messages.html?user=' + encodeURIComponent(targetUser),
      tag: 'duburi-msg-adm-' + targetUser
    });
  }
  const saved = await env.DB.prepare('SELECT * FROM messages WHERE id = ?').bind(id).first();
  return jsonResponse({ ok: true, message: hydrateMessageRow(saved), guest_token: guestTokenUsed || undefined }, 201, request);
}

export async function handleSubmitPaymentForm(request, env, msgId, ctx = null) {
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
  dispatchWebPush(env, ctx, {
    toAdmins: true,
    title: 'Payment submitted by ' + (formRow.user_name || payerEmail),
    body: 'TrxID: ' + trxId + (formPayload.total_amount ? (' · ' + formPayload.total_amount) : ''),
    href: 'messages.html?user=' + encodeURIComponent(formRow.user_id),
    tag: 'duburi-pay-' + subMsgId
  });
  return jsonResponse({ ok: true, message: hydrateMessageRow(savedSub) }, 200, request);
}

export async function handleApprovePayment(request, env, msgId, ctx = null) {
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

  // Fetch live slugs & item_kind so Open Now links and monthly tuition durations are 100% accurate
  const [cRes, bRes] = await Promise.all([
    env.DB.prepare('SELECT id, slug, title, access_url, item_kind FROM courses').all(),
    env.DB.prepare('SELECT id, slug, title_en, title_bn FROM books').all()
  ]);
  const cMap = {};
  (cRes.results || []).forEach((c) => { cMap[c.id] = c; });
  const bMap = {};
  (bRes.results || []).forEach((b) => { bMap[b.id] = b; });

  const enrichedItems = items.map((it) => {
    const isCourse = it.item_type === 'course';
    const meta = isCourse ? cMap[it.item_id] : bMap[it.item_id];
    const isTuition = Boolean(isCourse && ((meta && meta.item_kind === 'tuition') || it.item_kind === 'tuition'));
    const openUrl = isCourse
      ? ((meta && meta.access_url) ? meta.access_url : ('course.html?slug=' + encodeURIComponent((meta && meta.slug) || it.item_id)))
      : ('book.html?slug=' + encodeURIComponent((meta && meta.slug) || it.item_id));
    return Object.assign({}, it, {
      item_kind: isTuition ? 'tuition' : (isCourse ? 'course' : 'book'),
      months: isTuition ? Math.max(1, Math.min(36, parseInt(it.months, 10) || 1)) : 0,
      item_title: (meta ? (isCourse ? meta.title : (meta.title_en || meta.title_bn)) : it.item_title) || it.item_title,
      open_url: openUrl
    });
  });

  const stmts = [];

  // 1. Unlock every attached Course / Book / Monthly Tuition (stacking months for tuition!)
  for (const it of enrichedItems) {
    if (it.item_kind === 'tuition') {
      const subRes = await grantOrExtendTuitionAccess(env.DB, {
        userEmail: targetEmail,
        courseId: it.item_id,
        courseTitle: it.item_title,
        productCode: it.product_code || '',
        months: it.months || 1,
        grantedBy: granter
      });
      it.expires_at = subRes.expires_at;
      it.days_left = subRes.days_left;
    } else {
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

  // 3. Post confirmation chat message with direct Open Now links
  const namesList = enrichedItems.map((i) => i.item_kind === 'tuition' ? (i.item_title + ' (' + (i.months || 1) + (i.months === 1 ? ' month' : ' months') + ')') : i.item_title).join(', ');
  const grantMsgId = 'msg-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  const congratsText = 'You now have access to ' + namesList + '!';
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
  dispatchWebPush(env, ctx, {
    toEmails: [targetEmail],
    title: 'Access Granted!',
    body: congratsText,
    href: 'account.html?tab=purchases',
    tag: 'duburi-grant-' + grantMsgId
  });
  const savedMsg = await env.DB.prepare('SELECT * FROM messages WHERE id = ?').bind(grantMsgId).first();
  return jsonResponse({ ok: true, unlocked: enrichedItems, message: hydrateMessageRow(savedMsg) }, 200, request);
}

export async function handleDeclinePayment(request, env, msgId, ctx = null) {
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
  dispatchWebPush(env, ctx, {
    toEmails: [targetEmail],
    title: 'Payment Update Needed',
    body: decText.slice(0, 180),
    href: 'messages.html',
    tag: 'duburi-decline-' + decMsgId
  });
  const savedMsg = await env.DB.prepare('SELECT * FROM messages WHERE id = ?').bind(decMsgId).first();
  return jsonResponse({ ok: true, message: hydrateMessageRow(savedMsg) }, 200, request);
}
