/**
 * Duburi Native Web Push Notifications (RFC 8291 aes128gcm + RFC 8292 VAPID ES256)
 * - 100% pure Web Crypto API (zero external dependencies, zero third-party services)
 * - Auto-generates & persists P-256 VAPID keys in D1 site_settings if Worker secrets are not set
 * - Automatically prunes expired (404 / 410) device subscriptions
 */

import {
  actorHasPermission,
  errorResponse,
  jsonResponse,
  resolveActor
} from '../lib/helpers.js';
import { ensureSchema } from '../lib/schema.js';

function b64UrlEncode(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = '';
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function b64UrlDecode(str) {
  const clean = String(str || '').trim().replace(/-/g, '+').replace(/_/g, '/');
  const pad = clean.length % 4 ? '='.repeat(4 - (clean.length % 4)) : '';
  const bin = atob(clean + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function concatBytes(...parts) {
  let total = 0;
  for (const p of parts) total += p.length;
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

async function hmacSha256(keyBytes, dataBytes) {
  const key = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, dataBytes);
  return new Uint8Array(sig);
}

let cachedVapidRaw = null;

async function importVapidPrivateKey(privJwk) {
  return await crypto.subtle.importKey(
    'jwk',
    privJwk,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );
}

/**
 * Load or auto-generate P-256 VAPID keypair (supports optional env.VAPID_PUBLIC_KEY + env.VAPID_PRIVATE_KEY_JWK)
 */
export async function getOrCreateVapidKeys(env) {
  if (cachedVapidRaw) {
    return {
      publicKeyB64: cachedVapidRaw.publicKeyB64,
      privateKey: await importVapidPrivateKey(cachedVapidRaw.privJwk)
    };
  }

  // 1. Optional Cloudflare Worker secrets override
  if (env && env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY_JWK) {
    try {
      const privJwk = JSON.parse(env.VAPID_PRIVATE_KEY_JWK);
      const privateKey = await importVapidPrivateKey(privJwk);
      cachedVapidRaw = { publicKeyB64: String(env.VAPID_PUBLIC_KEY).trim(), privJwk };
      return { publicKeyB64: cachedVapidRaw.publicKeyB64, privateKey };
    } catch (_) {}
  }

  if (!env || !env.DB) return null;
  await ensureSchema(env.DB);

  const [pubRow, privRow] = await Promise.all([
    env.DB.prepare("SELECT value FROM site_settings WHERE key = 'vapid_public_key' LIMIT 1").first(),
    env.DB.prepare("SELECT value FROM site_settings WHERE key = 'vapid_private_jwk' LIMIT 1").first()
  ]);

  if (pubRow && pubRow.value && privRow && privRow.value) {
    try {
      const privJwk = JSON.parse(privRow.value);
      const privateKey = await importVapidPrivateKey(privJwk);
      cachedVapidRaw = { publicKeyB64: String(pubRow.value).trim(), privJwk };
      return { publicKeyB64: cachedVapidRaw.publicKeyB64, privateKey };
    } catch (_) {}
  }

  // Generate fresh P-256 ECDSA keypair and persist cleanly in D1
  const kp = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
  );
  const rawPub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
  const privJwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
  const publicKeyB64 = b64UrlEncode(rawPub);
  const now = new Date().toISOString();

  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO site_settings (key, value, updated_at) VALUES ('vapid_public_key', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"
    ).bind(publicKeyB64, now),
    env.DB.prepare(
      "INSERT INTO site_settings (key, value, updated_at) VALUES ('vapid_private_jwk', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"
    ).bind(JSON.stringify(privJwk), now)
  ]);

  cachedVapidRaw = { publicKeyB64, privJwk };
  return { publicKeyB64, privateKey: kp.privateKey };
}

/**
 * Create RFC 8292 VAPID Authorization header (ES256 JWT)
 */
async function buildVapidAuthHeader(endpoint, vapid, subject = 'mailto:admin@duburi.org') {
  const aud = new URL(endpoint).origin;
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
  const te = new TextEncoder();
  const headerB64 = b64UrlEncode(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const payloadB64 = b64UrlEncode(te.encode(JSON.stringify({ aud, exp, sub: subject })));
  const signingInput = headerB64 + '.' + payloadB64;

  const sigBuf = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    vapid.privateKey,
    te.encode(signingInput)
  );
  const jwt = signingInput + '.' + b64UrlEncode(new Uint8Array(sigBuf));
  return `vapid t=${jwt}, k=${vapid.publicKeyB64}`;
}

/**
 * Encrypt Web Push JSON payload per RFC 8291 (aes128gcm)
 */
export async function encryptWebPushPayload(payloadObj, p256dhB64, authB64) {
  const te = new TextEncoder();
  const uaPubBytes = b64UrlDecode(p256dhB64);
  const authSecret = b64UrlDecode(authB64);
  if (uaPubBytes.length !== 65 || authSecret.length !== 16) {
    throw new Error('Invalid push subscription key lengths.');
  }

  const uaPubKey = await crypto.subtle.importKey(
    'raw',
    uaPubBytes,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );

  const asKeyPair = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits']
  );
  const asPubBytes = new Uint8Array(await crypto.subtle.exportKey('raw', asKeyPair.publicKey));
  const sharedSecret = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'ECDH', public: uaPubKey }, asKeyPair.privateKey, 256)
  );

  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);

  // RFC 8291 Section 3.3 Key Derivation
  const prkKey = await hmacSha256(authSecret, sharedSecret);
  const keyInfo = concatBytes(te.encode('WebPush: info\0'), uaPubBytes, asPubBytes, new Uint8Array([1]));
  const ikm = await hmacSha256(prkKey, keyInfo);

  const prk = await hmacSha256(salt, ikm);
  const cekInfo = concatBytes(te.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1]));
  const cekBytes = (await hmacSha256(prk, cekInfo)).slice(0, 16);

  const nonceInfo = concatBytes(te.encode('Content-Encoding: nonce\0'), new Uint8Array([1]));
  const nonceBytes = (await hmacSha256(prk, nonceInfo)).slice(0, 12);

  const cekKey = await crypto.subtle.importKey('raw', cekBytes, { name: 'AES-GCM' }, false, ['encrypt']);
  const plaintext = concatBytes(te.encode(JSON.stringify(payloadObj)), new Uint8Array([2]));
  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonceBytes, tagLength: 128 },
    cekKey,
    plaintext
  );

  // RFC 8188 aes128gcm header: salt (16) || rs (4, uint32 BE = 4096) || idlen (1 = 65) || keyid (65)
  const rsBytes = new Uint8Array([0, 0, 16, 0]); // 4096
  const idLenBytes = new Uint8Array([asPubBytes.length]);
  return concatBytes(salt, rsBytes, idLenBytes, asPubBytes, new Uint8Array(cipherBuf));
}

async function sendSinglePush(sub, payloadObj, vapid, db) {
  try {
    const bodyBytes = await encryptWebPushPayload(payloadObj, sub.p256dh, sub.auth);
    const authHeader = await buildVapidAuthHeader(sub.endpoint, vapid);
    const res = await fetch(sub.endpoint, {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/octet-stream',
        'Content-Encoding': 'aes128gcm',
        TTL: '86400',
        Urgency: 'high'
      },
      body: bodyBytes
    });

    if (res.status === 404 || res.status === 410) {
      // Subscription expired or revoked in Chrome — prune automatically
      if (db) {
        await db.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').bind(sub.endpoint).run().catch(() => {});
      }
      return { ok: false, status: res.status, pruned: true };
    }
    return { ok: res.ok, status: res.status };
  } catch (err) {
    return { ok: false, error: String(err && err.message || err) };
  }
}

/**
 * Dispatch native Web Push notifications in the background (non-blocking via ctx.waitUntil when provided)
 */
export function dispatchWebPush(env, ctx, { toEmails = [], toAdmins = false, title, body, href = 'notifications.html', tag = 'duburi-notif' }) {
  if (!env || !env.DB) return;
  const task = (async () => {
    try {
      await ensureSchema(env.DB);
      const vapid = await getOrCreateVapidKeys(env);
      if (!vapid) return;

      const cleanEmails = Array.from(
        new Set(
          (Array.isArray(toEmails) ? toEmails : [])
            .map((e) => String(e || '').trim().toLowerCase())
            .filter((e) => e && e.includes('@'))
        )
      );

      const subs = [];
      const seenEndpoints = new Set();

      if (toAdmins) {
        const admRes = await env.DB.prepare(
          'SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE is_admin = 1'
        ).all();
        for (const r of (admRes.results || [])) {
          if (r && r.endpoint && !seenEndpoints.has(r.endpoint)) {
            seenEndpoints.add(r.endpoint);
            subs.push(r);
          }
        }
      }

      if (cleanEmails.length) {
        for (let i = 0; i < cleanEmails.length; i += 40) {
          const chunk = cleanEmails.slice(i, i + 40);
          const ph = chunk.map(() => '?').join(', ');
          const uRes = await env.DB.prepare(
            `SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE lower(user_email) IN (${ph})`
          ).bind(...chunk).all();
          for (const r of (uRes.results || [])) {
            if (r && r.endpoint && !seenEndpoints.has(r.endpoint)) {
              seenEndpoints.add(r.endpoint);
              subs.push(r);
            }
          }
        }
      }

      if (!subs.length) return;

      const payloadObj = {
        title: String(title || 'Duburi').slice(0, 120),
        body: String(body || 'You have a new notification.').slice(0, 220),
        href: String(href || 'notifications.html').slice(0, 220),
        tag: String(tag || 'duburi-notif').slice(0, 60)
      };

      await Promise.allSettled(subs.map((sub) => sendSinglePush(sub, payloadObj, vapid, env.DB)));
    } catch (_) {}
  })();

  if (ctx && typeof ctx.waitUntil === 'function') {
    ctx.waitUntil(task);
  }
  return task;
}

export async function handleGetPushPublicKey(request, env) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  const vapid = await getOrCreateVapidKeys(env);
  if (!vapid || !vapid.publicKeyB64) {
    return errorResponse('Push service unavailable.', 503, request);
  }
  return jsonResponse({ ok: true, publicKey: vapid.publicKeyB64 }, 200, request, {
    'Cache-Control': 'no-cache'
  });
}

export async function handleSubscribePush(request, env) {
  const actor = await resolveActor(request, env);
  if (!actor.authenticated) {
    return errorResponse('Please sign in to enable notifications.', 401, request);
  }
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  const endpoint = String(p && p.endpoint || '').trim();
  const p256dh = String(p && p.keys && p.keys.p256dh || '').trim();
  const authKey = String(p && p.keys && p.keys.auth || '').trim();

  if (!endpoint.startsWith('https://') || endpoint.length > 1000 || !p256dh || !authKey) {
    return errorResponse('Invalid push subscription payload.', 400, request);
  }

  const email = String(actor.user.email || '').trim().toLowerCase();
  const isAdmin = (actorHasPermission(actor, 'admin') || actorHasPermission(actor, 'comments')) ? 1 : 0;
  const ua = String(request.headers.get('User-Agent') || '').slice(0, 180);
  const now = new Date().toISOString();

  await env.DB.prepare(`
    INSERT INTO push_subscriptions (endpoint, user_email, is_admin, p256dh, auth, user_agent, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(endpoint) DO UPDATE SET
      user_email = excluded.user_email,
      is_admin = excluded.is_admin,
      p256dh = excluded.p256dh,
      auth = excluded.auth,
      user_agent = excluded.user_agent,
      updated_at = excluded.updated_at
  `).bind(endpoint, email, isAdmin, p256dh, authKey, ua, now, now).run();

  return jsonResponse({ ok: true, subscribed: true }, 200, request, { 'Cache-Control': 'private, no-store' });
}

export async function handleUnsubscribePush(request, env) {
  const actor = await resolveActor(request, env);
  if (!actor.authenticated) {
    return errorResponse('Sign in required.', 401, request);
  }
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const p = await request.json().catch(() => null);
  const endpoint = String(p && p.endpoint || '').trim();
  if (!endpoint) return errorResponse('Endpoint required.', 400, request);

  await env.DB.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').bind(endpoint).run();
  return jsonResponse({ ok: true, unsubscribed: true }, 200, request, { 'Cache-Control': 'private, no-store' });
}

export async function handleTestPush(request, env) {
  const actor = await resolveActor(request, env);
  if (!actor.authenticated) return errorResponse('Sign in required.', 401, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const email = String(actor.user.email || '').trim().toLowerCase();
  const vapid = await getOrCreateVapidKeys(env);
  const res = await env.DB.prepare(
    'SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE lower(user_email) = ?'
  ).bind(email).all();
  const subs = res.results || [];
  if (!subs.length) {
    return errorResponse('No subscribed device found for your account yet.', 404, request);
  }

  const results = await Promise.all(
    subs.map((sub) =>
      sendSinglePush(
        sub,
        {
          title: 'Duburi Notifications Active',
          body: 'You will now receive instant alerts on this device whenever new messages or updates arrive.',
          href: 'notifications.html',
          tag: 'duburi-test'
        },
        vapid,
        env.DB
      )
    )
  );
  const sent = results.filter((r) => r.ok).length;
  return jsonResponse({ ok: true, sent, total: subs.length }, 200, request, { 'Cache-Control': 'private, no-store' });
}
