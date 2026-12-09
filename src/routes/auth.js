/**
 * Duburi Auth, Sessions, Admin Password Reset & Dynamic Roles Routes
 */

import {
  DEFAULT_ROLE_DEFINITIONS,
  ensureSchema,
  errorResponse,
  getSessionTokenFromRequest,
  jsonResponse,
  lookupRolePermissions,
  makeSlug,
  normalizeRoleRow,
  randomHex,
  requirePermission,
  resolveActor
} from '../lib/helpers.js';

function generateSecureSessionToken() {
  return 'dsess_' + randomHex(24);
}

function buildSessionCookie(token, request, clear = false) {
  const isHttps = new URL(request.url).protocol === 'https:';
  const parts = [
    'duburi_sid=' + (clear ? '' : encodeURIComponent(token)),
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    clear ? 'Max-Age=0' : 'Max-Age=1209600'
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

async function hashUserPassword(email, password) {
  const canonical = String(email || '').trim().toLowerCase() + '::' + String(password || '');
  const data = new TextEncoder().encode(canonical);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function handleRegisterUser(request, env) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  const name = String(p && p.name || '').trim().slice(0, 100);
  const email = String(p && p.email || '').trim().toLowerCase();
  const password = String(p && p.password || '');
  const rawG = String(p && p.gender || '').trim().toLowerCase();
  const gender = (rawG === 'male' || rawG === 'female') ? rawG : '';

  if (name.length < 2) {
    return errorResponse('Please enter your full name (at least 2 characters).', 400, request);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return errorResponse('Please enter a valid email address.', 400, request);
  }
  if (email === 'admin@duburi.org') {
    return errorResponse('This email is reserved for the Duburi administrator. Please sign in instead.', 403, request);
  }
  if (password.length < 6) {
    return errorResponse('Password must be at least 6 characters long.', 400, request);
  }
  if (password.length > 128) {
    return errorResponse('Password is too long (128 characters max).', 400, request);
  }

  const existing = await env.DB.prepare('SELECT email FROM users WHERE lower(email) = ? LIMIT 1').bind(email).first();
  if (existing) {
    return errorResponse('An account with this email already exists. Please sign in instead.', 409, request);
  }

  const userId = 'u-' + Date.now().toString(36) + '-' + randomHex(3);
  const pwHash = await hashUserPassword(email, password);
  const now = new Date().toISOString();
  const perms = await lookupRolePermissions(env.DB, 'user');
  const sessToken = generateSecureSessionToken();
  const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 14;

  await env.DB.batch([
    env.DB.prepare(
      'INSERT INTO users (email, id, name, gender, role_slug, is_blocked, password_hash, updated_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?)'
    ).bind(email, userId, name, gender, perms.slug, pwHash, now),
    env.DB.prepare(
      'INSERT INTO user_sessions (token, user_id, email, name, gender, role_slug, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(sessToken, userId, email, name, gender, perms.slug, expiresAt, now)
  ]);

  return jsonResponse(
    {
      ok: true,
      sessionToken: sessToken,
      user: {
        id: userId,
        email,
        name,
        gender,
        role: perms.slug,
        is_blocked: false,
        password_hash: pwHash,
        created_at: now
      },
      permissions: perms
    },
    201,
    request,
    { 'Set-Cookie': buildSessionCookie(sessToken, request, false) }
  );
}

export async function handleListUsers(request, env) {
  const auth = await requirePermission(request, env, 'comments');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const res = await env.DB.prepare(
    'SELECT id, email, name, gender, role_slug, is_blocked, qualification, subjects, tutor_bio, experience, updated_at FROM users ORDER BY updated_at DESC, name ASC'
  ).all();

  const users = (res.results || []).map((r) => ({
    id: r.id || ('u-' + String(r.email || '').toLowerCase()),
    email: String(r.email || '').trim().toLowerCase(),
    name: r.name || String(r.email || '').split('@')[0],
    gender: r.gender || '',
    role: r.role_slug || 'user',
    is_blocked: Boolean(r.is_blocked),
    qualification: r.qualification || '',
    subjects: r.subjects || '',
    tutor_bio: r.tutor_bio || '',
    experience: r.experience || '',
    created_at: r.updated_at || '',
    updated_at: r.updated_at || ''
  }));

  return jsonResponse({ ok: true, users }, 200, request);
}

export async function handleDeleteUser(request, env, rawTarget) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const key = decodeURIComponent(String(rawTarget || '')).trim();
  if (!key) return errorResponse('Target user identifier is required.', 400, request);

  const existing = await env.DB.prepare(
    'SELECT id, email, role_slug FROM users WHERE lower(email) = ? OR id = ? LIMIT 1'
  ).bind(key.toLowerCase(), key).first();

  if (!existing) {
    return jsonResponse({ ok: true, deleted: true, email: key.toLowerCase() }, 200, request);
  }
  const targetEmail = String(existing.email || '').trim().toLowerCase();
  if (existing.role_slug === 'admin' || targetEmail === 'admin@duburi.org') {
    return errorResponse('Cannot remove the primary Admin account.', 403, request);
  }

  await env.DB.batch([
    env.DB.prepare('DELETE FROM user_sessions WHERE lower(email) = ?').bind(targetEmail),
    env.DB.prepare('DELETE FROM users WHERE lower(email) = ?').bind(targetEmail)
  ]);

  return jsonResponse({ ok: true, deleted: true, email: targetEmail }, 200, request);
}

const DEFAULT_ADMIN_EMAIL = 'admin@duburi.org';
const DEFAULT_ADMIN_PASSWORD_HASH = '4606c56869e3a391d758df69b55d1a5635782d625d39586b3905ab53059c0d44';

export async function handleVerifyPasswordLogin(request, env) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  const email = String(p && p.email || '').trim().toLowerCase();
  const password = String(p && p.password || '');
  if (!email || !password) {
    return errorResponse('Email and password are required.', 400, request);
  }

  let row = await env.DB.prepare('SELECT * FROM users WHERE lower(email) = ? LIMIT 1').bind(email).first();
  if (row && row.is_blocked) {
    return errorResponse('This account has been blocked by an administrator and cannot sign in.', 403, request);
  }

  const computed = await hashUserPassword(email, password);
  const now = new Date().toISOString();
  const storedHash = row ? String(row.password_hash || '').trim().toLowerCase() : '';
  const adminEmail = String(env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
  const adminFallbackHash = String(env.ADMIN_PASSWORD_HASH || DEFAULT_ADMIN_PASSWORD_HASH).trim().toLowerCase();

  if (storedHash) {
    if (computed !== storedHash) {
      return errorResponse('Incorrect password. Please verify and try again.', 401, request);
    }
  } else if (email === adminEmail && adminFallbackHash && computed === adminFallbackHash) {
    // Bootstrap/hydrate founder password hash into D1 on first verified password login
    const adminId = (row && row.id) || 'u-founder-duburi';
    const adminName = (row && row.name) || 'Duburi';
    const adminGender = (row && row.gender) || '';
    if (row) {
      await env.DB.prepare('UPDATE users SET password_hash = ?, role_slug = ?, updated_at = ? WHERE lower(email) = ?')
        .bind(computed, row.role_slug || 'admin', now, email).run();
    } else {
      await env.DB.prepare(
        'INSERT INTO users (email, id, name, gender, role_slug, is_blocked, password_hash, updated_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?)'
      ).bind(email, adminId, adminName, adminGender, 'admin', computed, now).run();
    }
    row = await env.DB.prepare('SELECT * FROM users WHERE lower(email) = ? LIMIT 1').bind(email).first();
  } else if (!row) {
    return jsonResponse({ ok: true, matched: false, fallback_local: true }, 200, request);
  } else {
    return errorResponse('Incorrect password. Please verify and try again.', 401, request);
  }

  const userId = row.id || ('u-' + email);
  const userName = row.name || email.split('@')[0];
  const userGender = row.gender || '';
  const perms = await lookupRolePermissions(env.DB, row.role_slug || 'user');
  const sessToken = generateSecureSessionToken();
  const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 14;

  await env.DB.prepare(
    'INSERT INTO user_sessions (token, user_id, email, name, gender, role_slug, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).bind(sessToken, userId, email, userName, userGender, perms.slug, expiresAt, now).run();

  return jsonResponse({
    ok: true,
    matched: true,
    sessionToken: sessToken,
    user: {
      id: userId,
      email: row.email,
      name: userName,
      gender: userGender,
      role: perms.slug,
      is_blocked: Boolean(row.is_blocked)
    },
    permissions: perms
  }, 200, request, {
    'Set-Cookie': buildSessionCookie(sessToken, request, false)
  });
}

export async function handleAdminResetUserPassword(request, env, rawTargetId) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const targetKey = decodeURIComponent(String(rawTargetId || '')).trim();
  const p = await request.json().catch(() => null);
  const newPassword = String(p && p.password || '');
  if (newPassword.length < 6) {
    return errorResponse('New password must be at least 6 characters long.', 400, request);
  }
  if (newPassword.length > 128) {
    return errorResponse('Password is too long (128 characters max).', 400, request);
  }

  const hintEmail = String(p && p.email || '').trim().toLowerCase();
  const existing = await env.DB.prepare(
    'SELECT * FROM users WHERE id = ? OR lower(email) = ? OR lower(email) = ? LIMIT 1'
  ).bind(targetKey, targetKey.toLowerCase(), hintEmail || '__none__').first();

  const targetEmail = String((existing && existing.email) || hintEmail || (targetKey.includes('@') ? targetKey : '')).trim().toLowerCase();
  if (!targetEmail || !targetEmail.includes('@')) {
    return errorResponse('Target user email could not be resolved.', 400, request);
  }

  const targetRole = String((existing && existing.role_slug) || (p && p.role) || 'user').trim().toLowerCase();
  if (targetRole === 'admin' || targetEmail === 'admin@duburi.org') {
    return errorResponse('Primary Admin password cannot be reset from this user card.', 403, request);
  }

  const targetId = String((existing && existing.id) || (targetKey && !targetKey.includes('@') ? targetKey : ('u-' + targetEmail))).trim().slice(0, 80);
  const targetName = String((existing && existing.name) || (p && p.name) || targetEmail.split('@')[0]).trim().slice(0, 100);
  const targetBlocked = existing ? (existing.is_blocked ? 1 : 0) : (p && p.is_blocked ? 1 : 0);
  const newHash = await hashUserPassword(targetEmail, newPassword);
  const now = new Date().toISOString();

  await env.DB.batch([
    env.DB.prepare(`
      INSERT INTO users (email, id, name, role_slug, is_blocked, password_hash, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(email) DO UPDATE SET
        password_hash = excluded.password_hash,
        updated_at = excluded.updated_at
    `).bind(targetEmail, targetId, targetName, targetRole || 'user', targetBlocked, newHash, now),
    env.DB.prepare('DELETE FROM user_sessions WHERE lower(email) = ?').bind(targetEmail)
  ]);

  return jsonResponse({
    ok: true,
    id: targetId,
    email: targetEmail,
    password_hash: newHash,
    sessions_invalidated: true
  }, 200, request);
}

export async function handleCreateOrSyncSession(request, env) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  const email = String(p && p.email || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return errorResponse('Valid email is required to establish session.', 400, request);
  }

  const curTok = getSessionTokenFromRequest(request);
  let activeSess = null;
  if (curTok) {
    const sRow = await env.DB.prepare('SELECT * FROM user_sessions WHERE token = ? LIMIT 1').bind(curTok).first();
    if (sRow && String(sRow.email || '').toLowerCase() === email && Number(sRow.expires_at) > Date.now()) {
      activeSess = sRow;
    }
  }

  // Require an already-authenticated session matching this email (never mint sessions from untrusted client payloads)
  if (!activeSess) {
    return errorResponse('Authentication required. Please sign in with your password.', 401, request);
  }

  const existingUser = await env.DB.prepare('SELECT * FROM users WHERE lower(email) = ? LIMIT 1').bind(email).first();
  if (!existingUser) {
    return errorResponse('Account not found. Please sign in again.', 401, request);
  }
  if (existingUser.is_blocked) {
    return errorResponse('This account has been blocked.', 403, request);
  }

  const userId = existingUser.id || activeSess.user_id || ('u-' + email);
  const name = String(p.name || existingUser.name || email.split('@')[0]).trim().slice(0, 100);
  const rawG = String(p.gender || '').trim().toLowerCase();
  const reqGender = (rawG === 'male' || rawG === 'female') ? rawG : '';
  const effectiveGender = reqGender || (existingUser.gender ? String(existingUser.gender).trim().toLowerCase() : '');
  const now = new Date().toISOString();

  const rawPwHash = String(p && p.password_hash || '').trim().toLowerCase();
  const validPwHash = /^[a-f0-9]{64}$/.test(rawPwHash) ? rawPwHash : '';
  const nextPwHash = validPwHash || existingUser.password_hash || '';

  // Never trust client-supplied role — always enforce role_slug stored in D1
  const effectiveRole = existingUser.role_slug || 'user';
  if ((name && name !== existingUser.name) || (effectiveGender !== (existingUser.gender || '')) || (nextPwHash !== (existingUser.password_hash || ''))) {
    await env.DB.prepare('UPDATE users SET name = ?, gender = ?, password_hash = ?, updated_at = ? WHERE lower(email) = ?')
      .bind(name || existingUser.name, effectiveGender, nextPwHash, now, email).run();
  }

  const perms = await lookupRolePermissions(env.DB, effectiveRole);
  let sessToken = curTok;
  if (Number(activeSess.expires_at) > Date.now() + 3600000) {
    await env.DB.prepare('UPDATE user_sessions SET name = ?, gender = ?, role_slug = ? WHERE token = ?')
      .bind(name, effectiveGender, perms.slug, sessToken)
      .run();
  } else {
    const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 14;
    sessToken = generateSecureSessionToken();
    await env.DB.batch([
      env.DB.prepare('DELETE FROM user_sessions WHERE token = ?').bind(curTok),
      env.DB.prepare(
        'INSERT INTO user_sessions (token, user_id, email, name, gender, role_slug, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      ).bind(sessToken, userId, email, name, effectiveGender, perms.slug, expiresAt, now)
    ]);
  }

  return jsonResponse(
    {
      ok: true,
      sessionToken: sessToken,
      user: { id: userId, email, name, gender: effectiveGender, role: perms.slug },
      permissions: perms
    },
    200,
    request,
    { 'Set-Cookie': buildSessionCookie(sessToken, request, false) }
  );
}

export async function handleGetSession(request, env) {
  const actor = await resolveActor(request, env);
  if (!actor.authenticated) {
    return jsonResponse({ ok: true, authenticated: false, user: null, permissions: null }, 200, request);
  }
  return jsonResponse(
    { ok: true, authenticated: true, user: actor.user, permissions: actor.permissions },
    200,
    request
  );
}

export async function handleDeleteSession(request, env) {
  const tok = getSessionTokenFromRequest(request);
  if (tok && env.DB) {
    try {
      await ensureSchema(env.DB);
      await env.DB.prepare('DELETE FROM user_sessions WHERE token = ?').bind(tok).run();
    } catch (_) {}
  }
  return jsonResponse({ ok: true, signedOut: true }, 200, request, {
    'Set-Cookie': buildSessionCookie('', request, true)
  });
}

export async function handleListRoles(request, env) {
  if (!env.DB) {
    return jsonResponse({ ok: true, roles: DEFAULT_ROLE_DEFINITIONS.map(normalizeRoleRow) }, 200, request);
  }
  await ensureSchema(env.DB);
  const res = await env.DB.prepare('SELECT * FROM roles ORDER BY is_system DESC, created_at ASC, name ASC').all();
  const roles = (res.results || []).map(normalizeRoleRow);
  return jsonResponse({ ok: true, roles }, 200, request);
}

export async function handleUpsertRole(request, env, slugParam = null) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  if (!p || typeof p !== 'object') return errorResponse('Invalid JSON payload.', 400, request);

  const name = String(p.name || '').trim().slice(0, 48);
  const slug = makeSlug(slugParam || p.slug || name, 'role').slice(0, 40);
  if (!slug || !name) return errorResponse('Role name is required.', 400, request);

  const existing = await env.DB.prepare('SELECT * FROM roles WHERE slug = ? LIMIT 1').bind(slug).first();
  if (slug === 'admin') {
    return await handleListRoles(request, env);
  }

  const canWrite = p.can_write ? 1 : 0;
  const canBooks = p.can_publish_books ? 1 : 0;
  const canComments = p.can_manage_comments ? 1 : 0;
  const canUsers = p.can_manage_users ? 1 : 0;
  const canDash = (p.can_access_dashboard || canWrite || canBooks || canComments || canUsers) ? 1 : 0;
  const canUpload = p.can_upload_media !== undefined
    ? (p.can_upload_media ? 1 : 0)
    : ((canWrite || canBooks || canDash) ? 1 : 0);
  const isSys = existing ? Number(existing.is_system || 0) : 0;

  await env.DB.prepare(`
    INSERT INTO roles (
      slug, name, can_write, can_publish_books, can_upload_media,
      can_manage_comments, can_manage_users, can_access_dashboard, is_system, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      name = excluded.name,
      can_write = excluded.can_write,
      can_publish_books = excluded.can_publish_books,
      can_upload_media = excluded.can_upload_media,
      can_manage_comments = excluded.can_manage_comments,
      can_manage_users = excluded.can_manage_users,
      can_access_dashboard = excluded.can_access_dashboard
  `).bind(
    slug, name, canWrite, canBooks, canUpload,
    canComments, canUsers, canDash, isSys, existing?.created_at || new Date().toISOString()
  ).run();

  return await handleListRoles(request, env);
}

export async function handleDeleteRole(request, env, slugParam) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const slug = String(slugParam || '').trim().toLowerCase();
  const row = await env.DB.prepare('SELECT * FROM roles WHERE slug = ? LIMIT 1').bind(slug).first();
  if (!row) return await handleListRoles(request, env);
  if (row.is_system) return errorResponse('Core system roles cannot be deleted.', 400, request);

  await env.DB.batch([
    env.DB.prepare('UPDATE users SET role_slug = ? WHERE role_slug = ?').bind('user', slug),
    env.DB.prepare('UPDATE user_sessions SET role_slug = ? WHERE role_slug = ?').bind('user', slug),
    env.DB.prepare('DELETE FROM roles WHERE slug = ?').bind(slug)
  ]);

  return await handleListRoles(request, env);
}

export async function handleSyncUserRole(request, env, rawEmail) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const email = decodeURIComponent(String(rawEmail || '')).trim().toLowerCase();
  const p = await request.json().catch(() => ({}));
  const roleSlug = makeSlug(p.role || 'user', 'user').slice(0, 40);
  const name = String(p.name || email.split('@')[0]).trim().slice(0, 100);
  const id = String(p.id || ('u-' + email)).trim().slice(0, 80);
  const rawG = String(p.gender || '').trim().toLowerCase();
  const gender = (rawG === 'male' || rawG === 'female') ? rawG : '';
  const blocked = p.is_blocked ? 1 : 0;
  const now = new Date().toISOString();

  const stmts = [
    env.DB.prepare(`
      INSERT INTO users (email, id, name, gender, role_slug, is_blocked, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(email) DO UPDATE SET
        name = excluded.name,
        gender = CASE WHEN excluded.gender != '' THEN excluded.gender ELSE users.gender END,
        role_slug = excluded.role_slug,
        is_blocked = excluded.is_blocked,
        updated_at = excluded.updated_at
    `).bind(email, id, name, gender, roleSlug, blocked, now),
    blocked
      ? env.DB.prepare('DELETE FROM user_sessions WHERE lower(email) = ?').bind(email)
      : env.DB.prepare('UPDATE user_sessions SET role_slug = ? WHERE lower(email) = ?').bind(roleSlug, email)
  ];
  await env.DB.batch(stmts);

  return jsonResponse({ ok: true, email, role: roleSlug, is_blocked: Boolean(blocked) }, 200, request);
}
