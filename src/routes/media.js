/**
 * Duburi R2 Media Upload, Range-Capable Media/Audio Streaming & Orphan Cleanup Routes
 */

import {
  collectAllActiveD1MediaKeys,
  deleteR2KeysSafely,
  encodeAudioKeyPath,
  errorResponse,
  jsonResponse,
  makeSlug,
  normalizeValidMediaKey,
  requirePermission
} from '../lib/helpers.js';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = {
  'image/avif': 'avif',
  'image/webp': 'webp'
};

const MAX_AUDIO_UPLOAD_BYTES = 50 * 1024 * 1024;

const MAX_VIDEO_UPLOAD_BYTES = 50 * 1024 * 1024;

const ALLOWED_VIDEO_TYPES = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov'
};

const ALLOWED_AUDIO_TYPES = {
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/webm': 'webm',
  'audio/flac': 'flac'
};

const AUDIO_EXT_TO_MIME = {
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
  webm: 'audio/webm',
  flac: 'audio/flac'
};

const MEDIA_EXT_TO_MIME = Object.assign(
  {
    avif: 'image/avif',
    webp: 'image/webp',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg'
  },
  AUDIO_EXT_TO_MIME
);

function parseHttpByteRange(rangeHeader, totalSize) {
  if (!rangeHeader || !Number.isFinite(totalSize) || totalSize <= 0) return null;
  const match = String(rangeHeader).trim().match(/^bytes=(\d*)-(\d*)$/i);
  if (!match) return { invalid: true };
  const startRaw = match[1];
  const endRaw = match[2];

  let start = 0;
  let end = totalSize - 1;

  if (startRaw === '' && endRaw === '') return { invalid: true };
  if (startRaw === '') {
    const suffix = parseInt(endRaw, 10);
    if (!Number.isFinite(suffix) || suffix <= 0) return { invalid: true };
    start = Math.max(0, totalSize - suffix);
    end = totalSize - 1;
  } else {
    start = parseInt(startRaw, 10);
    end = endRaw !== '' ? parseInt(endRaw, 10) : totalSize - 1;
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= totalSize || end < start) {
      return { invalid: true };
    }
    if (end >= totalSize) end = totalSize - 1;
  }

  return { invalid: false, start, end, length: end - start + 1 };
}

function inferContentType(key, metaContentType, audioOnly = false) {
  const m = String(metaContentType || '').split(';')[0].trim().toLowerCase();
  if (audioOnly) {
    if (m && m.startsWith('audio/')) return m === 'audio/mp3' ? 'audio/mpeg' : m;
  } else if (m && m !== 'application/octet-stream') {
    return m === 'audio/mp3' ? 'audio/mpeg' : m;
  }
  const extMatch = String(key || '').toLowerCase().match(/\.([a-z0-9]+)$/);
  const ext = extMatch ? extMatch[1] : '';
  return audioOnly ? (AUDIO_EXT_TO_MIME[ext] || '') : (MEDIA_EXT_TO_MIME[ext] || 'application/octet-stream');
}

async function streamR2Object(request, bucket, key, head, { contentType, cacheControl, preserveCacheControl = false, notFoundText = 'Media not found' }) {
  const totalSize = Number(head.size) || 0;
  const headers = new Headers();
  head.writeHttpMetadata(headers);
  headers.set('Content-Type', contentType);
  headers.set('Content-Disposition', 'inline');
  headers.set('ETag', head.httpEtag);
  headers.set('Accept-Ranges', 'bytes');
  if (!preserveCacheControl || !headers.get('Cache-Control')) {
    headers.set('Cache-Control', cacheControl);
  }
  headers.set('Access-Control-Allow-Origin', '*');
  headers.set('Access-Control-Expose-Headers', 'Content-Length, Content-Range, Accept-Ranges, ETag');

  if (request.method === 'HEAD') {
    headers.set('Content-Length', String(totalSize));
    return new Response(null, { status: 200, headers });
  }

  const rangeHeader = request.headers.get('Range');
  if (rangeHeader) {
    const parsedRange = parseHttpByteRange(rangeHeader, totalSize);
    if (!parsedRange || parsedRange.invalid) {
      headers.set('Content-Range', `bytes */${totalSize}`);
      return new Response('Range Not Satisfiable', { status: 416, headers });
    }

    const rangedObj = await bucket.get(key, {
      range: { offset: parsedRange.start, length: parsedRange.length }
    });
    if (!rangedObj) {
      return new Response(notFoundText, { status: 404 });
    }

    headers.set('Content-Range', `bytes ${parsedRange.start}-${parsedRange.end}/${totalSize}`);
    headers.set('Content-Length', String(parsedRange.length));
    return new Response(rangedObj.body, { status: 206, headers });
  }

  const fullObj = await bucket.get(key);
  if (!fullObj) {
    return new Response(notFoundText, { status: 404 });
  }
  headers.set('Content-Length', String(totalSize));
  return new Response(fullObj.body, { status: 200, headers });
}

function formatEpisodeTitleFromKey(key) {
  const base = String(key || '').split('/').pop() || 'Episode';
  return base
    .replace(/\.[^.]+$/, '')
    .replace(/^[a-z0-9]{6,10}-(?=[a-z])/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase()) || 'Podcast Episode';
}

async function resolveAudioObjectMeta(bucket, rawKey) {
  let cleanKey = '';
  try {
    cleanKey = decodeURIComponent(String(rawKey || '')).replace(/^\/+/, '');
  } catch (_) {
    return null;
  }
  if (!cleanKey || cleanKey.includes('..') || cleanKey.includes('\\')) return null;

  const candidates = [cleanKey];
  if (!cleanKey.includes('/')) {
    candidates.push('podcasts/' + cleanKey);
    candidates.push('audio/' + cleanKey);
  } else if (cleanKey.startsWith('media/')) {
    candidates.push(cleanKey.slice('media/'.length));
  }

  for (const cand of candidates) {
    const head = await bucket.head(cand);
    if (head) return { key: cand, head };
  }
  return null;
}

export async function handleMediaUpload(request, env) {
  const auth = await requirePermission(request, env, 'upload');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.MEDIA_BUCKET) return errorResponse('R2 bucket binding (MEDIA_BUCKET) is not connected.', 503, request);

  const reqUrl = new URL(request.url);
  const contentTypeHeader = (request.headers.get('Content-Type') || '').toLowerCase();
  let fileBytes = null;
  let mime = '';
  let folder = 'covers';
  let baseName = 'asset';
  let reqSlug = '';
  let reqLang = '';
  let reqPageNum = '';

  if (contentTypeHeader.includes('multipart/form-data')) {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!file || typeof file.arrayBuffer !== 'function') {
      return errorResponse('Missing "file" field in multipart form upload.', 400, request);
    }
    const reqFolder = String(formData.get('folder') || reqUrl.searchParams.get('folder') || 'covers').trim().toLowerCase();
    if (['writings', 'covers', 'books', 'courses', 'tuition', 'avatars', 'inline', 'audio', 'podcasts'].includes(reqFolder)) folder = reqFolder;
    reqSlug = String(formData.get('slug') || reqUrl.searchParams.get('slug') || '').trim();
    reqLang = String(formData.get('lang') || reqUrl.searchParams.get('lang') || '').trim().toLowerCase();
    reqPageNum = String(formData.get('page_number') || formData.get('pageNumber') || reqUrl.searchParams.get('page_number') || '').trim();

    mime = String(file.type || '').toLowerCase();
    const rawName = String(file.name || 'asset');
    baseName = makeSlug(rawName.replace(/\.[^.]+$/, ''), 'asset').slice(0, 48);
    if (!mime || mime === 'application/octet-stream') {
      const lowerName = rawName.toLowerCase();
      if (lowerName.endsWith('.avif')) mime = 'image/avif';
      else if (lowerName.endsWith('.webp')) mime = 'image/webp';
      else if (lowerName.endsWith('.mp3')) mime = 'audio/mpeg';
      else if (lowerName.endsWith('.m4a')) mime = 'audio/mp4';
      else if (lowerName.endsWith('.aac')) mime = 'audio/aac';
      else if (lowerName.endsWith('.ogg')) mime = 'audio/ogg';
      else if (lowerName.endsWith('.wav')) mime = 'audio/wav';
      else if (lowerName.endsWith('.webm')) mime = 'audio/webm';
      else if (lowerName.endsWith('.flac')) mime = 'audio/flac';
      else if (lowerName.endsWith('.mp4')) mime = 'video/mp4';
      else if (lowerName.endsWith('.mov')) mime = 'video/quicktime';
    }
    fileBytes = await file.arrayBuffer();
  } else {
    mime = contentTypeHeader.split(';')[0].trim();
    const reqFolder = (reqUrl.searchParams.get('folder') || 'covers').toLowerCase();
    if (['writings', 'covers', 'books', 'courses', 'tuition', 'avatars', 'inline', 'audio', 'podcasts'].includes(reqFolder)) folder = reqFolder;
    reqSlug = String(reqUrl.searchParams.get('slug') || '').trim();
    reqLang = String(reqUrl.searchParams.get('lang') || '').trim().toLowerCase();
    reqPageNum = String(reqUrl.searchParams.get('page_number') || reqUrl.searchParams.get('pageNumber') || '').trim();
    baseName = makeSlug(reqUrl.searchParams.get('name') || 'asset', 'asset').slice(0, 48);
    fileBytes = await request.arrayBuffer();
  }

  if (!fileBytes || fileBytes.byteLength === 0) {
    return errorResponse('Uploaded file is empty.', 400, request);
  }

  const isAudioUpload = Boolean(ALLOWED_AUDIO_TYPES[mime]);
  const isVideoUpload = Boolean(ALLOWED_VIDEO_TYPES[mime]);
  const ext = ALLOWED_IMAGE_TYPES[mime] || ALLOWED_AUDIO_TYPES[mime] || ALLOWED_VIDEO_TYPES[mime];
  if (!ext) {
    return errorResponse(
      'Unsupported file type. Only AVIF (.avif) and WebP (.webp) images and MP3/M4A/AAC/OGG/WAV/WebM/FLAC audio are allowed.',
      415,
      request
    );
  }

  const maxLimit = isAudioUpload ? MAX_AUDIO_UPLOAD_BYTES : MAX_UPLOAD_BYTES;
  if (fileBytes.byteLength > maxLimit) {
    return errorResponse(
      isAudioUpload ? 'Audio file exceeds the 50 MB limit.' : 'Image file exceeds the 5 MB limit.',
      413,
      request
    );
  }

  const cleanSlug = makeSlug(reqSlug || baseName, 'duburi').slice(0, 48);
  const ts = Date.now();
  let key = '';

  if (isAudioUpload || folder === 'audio') {
    const cleanLang = makeSlug(reqLang || 'en', 'en').slice(0, 16);
    const audioFolder = folder === 'podcasts' ? 'podcasts' : 'audio';
    key = `${audioFolder}/${cleanSlug}-${cleanLang}-${ts}.${ext}`;
  } else if (folder === 'books') {
    const pNum = parseInt(reqPageNum, 10);
    if (Number.isFinite(pNum) && pNum >= 1) {
      key = `books/${cleanSlug}/page-${pNum}.${ext}`;
    } else {
      key = `books/${cleanSlug}/${baseName}-${ts}.${ext}`;
    }
  } else if (folder === 'writings' || folder === 'inline') {
    key = `writings/${cleanSlug}-${ts}.${ext}`;
  } else if (folder === 'covers') {
    key = `covers/${cleanSlug}-${ts}.${ext}`;
  } else if (folder === 'courses') {
    key = `courses/${cleanSlug}-${ts}.${ext}`;
  } else if (folder === 'avatars') {
    const actorUid = (auth && auth.actor && auth.actor.user && auth.actor.user.id) ? auth.actor.user.id : 'user';
    const cleanUid = makeSlug(reqSlug || actorUid, 'user').slice(0, 48);
    key = `avatars/${cleanUid}-${ts}.${ext}`;
  } else {
    key = `${folder}/${cleanSlug}-${ts}.${ext}`;
  }

  const storedMime = isAudioUpload ? (AUDIO_EXT_TO_MIME[ext] || mime) : (MEDIA_EXT_TO_MIME[ext] || mime);
  await env.MEDIA_BUCKET.put(key, fileBytes, {
    httpMetadata: {
      contentType: storedMime,
      cacheControl: 'public, max-age=31536000'
    }
  });

  const publicUrl = '/media/' + encodeAudioKeyPath(key);
  return jsonResponse(
    {
      ok: true,
      key,
      contentType: storedMime,
      size: fileBytes.byteLength,
      url: publicUrl
    },
    201,
    request
  );
}

export async function handleMediaServe(request, env, key) {
  if (!env.MEDIA_BUCKET) return errorResponse('R2 bucket binding (MEDIA_BUCKET) is not connected.', 503, request);

  let cleanKey = '';
  try {
    cleanKey = decodeURIComponent(String(key || '')).replace(/^\/+/, '');
  } catch (_) {
    return errorResponse('Invalid media key.', 400, request);
  }
  if (!cleanKey || cleanKey.includes('..') || cleanKey.includes('\\')) {
    return errorResponse('Invalid media key.', 400, request);
  }

  const head = await env.MEDIA_BUCKET.head(cleanKey);
  if (!head) {
    return new Response('Media not found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' }
    });
  }

  const contentType = inferContentType(cleanKey, head.httpMetadata && head.httpMetadata.contentType, false);
  return await streamR2Object(request, env.MEDIA_BUCKET, cleanKey, head, {
    contentType,
    cacheControl: 'public, max-age=31536000',
    notFoundText: 'Media not found'
  });
}

export async function handleMediaDelete(request, env, key) {
  const auth = await requirePermission(request, env, 'upload');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.MEDIA_BUCKET) return errorResponse('R2 bucket binding (MEDIA_BUCKET) is not connected.', 503, request);

  const cleanKey = normalizeValidMediaKey(key);
  if (!cleanKey) {
    return errorResponse('Invalid media key or restricted folder.', 400, request);
  }

  const activeRefs = env.DB ? await collectAllActiveD1MediaKeys(env.DB) : new Set();
  if (activeRefs.has(cleanKey)) {
    return jsonResponse({ ok: true, deleted: null, skippedReferenced: [cleanKey] }, 200, request);
  }

  await env.MEDIA_BUCKET.delete(cleanKey);
  return jsonResponse({ ok: true, deleted: cleanKey }, 200, request);
}

export async function handleMediaDeleteBatch(request, env) {
  const auth = await requirePermission(request, env, 'upload');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.MEDIA_BUCKET) return errorResponse('R2 bucket binding (MEDIA_BUCKET) is not connected.', 503, request);

  const payload = await request.json().catch(() => null);
  if (!payload || typeof payload !== 'object') {
    return errorResponse('Invalid JSON payload.', 400, request);
  }

  const rawList = [];
  if (payload.url) rawList.push(payload.url);
  if (payload.key) rawList.push(payload.key);
  if (Array.isArray(payload.urls)) rawList.push(...payload.urls);
  if (Array.isArray(payload.keys)) rawList.push(...payload.keys);

  const validKeys = [];
  const rejected = [];
  rawList.forEach((item) => {
    const k = normalizeValidMediaKey(String(item || ''));
    if (k) validKeys.push(k);
    else if (item) rejected.push(String(item));
  });

  if (!validKeys.length) {
    return jsonResponse({ ok: true, deleted: [], skippedReferenced: [], rejected }, 200, request);
  }

  const activeRefs = env.DB
    ? await collectAllActiveD1MediaKeys(env.DB, {
        excludeWritingId: payload.excludeWritingId || '',
        excludeBookId: payload.excludeBookId || ''
      })
    : new Set();

  const skippedReferenced = validKeys.filter((k) => activeRefs.has(k));
  const deleted = await deleteR2KeysSafely(env.MEDIA_BUCKET, validKeys, activeRefs);

  return jsonResponse(
    { ok: true, deleted, skippedReferenced, rejected },
    200,
    request
  );
}

export async function handleMediaCleanupOrphans(request, env) {
  const auth = await requirePermission(request, env, 'admin');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.MEDIA_BUCKET) return errorResponse('R2 bucket binding (MEDIA_BUCKET) is not connected.', 503, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);

  const activeKeys = await collectAllActiveD1MediaKeys(env.DB);
  const orphanKeys = [];
  let scannedCount = 0;
  let freedBytes = 0;
  let cursor = undefined;
  let guardLoops = 0;

  while (guardLoops < 100) {
    guardLoops++;
    const listOpts = { limit: 1000 };
    if (cursor) listOpts.cursor = cursor;
    const listed = await env.MEDIA_BUCKET.list(listOpts);
    const objs = listed.objects || [];
    for (const obj of objs) {
      const k = normalizeValidMediaKey(obj.key || '');
      if (!k) continue;
      scannedCount++;
      if (!activeKeys.has(k)) {
        orphanKeys.push(k);
        freedBytes += Number(obj.size) || 0;
      }
    }
    if (!listed.truncated || !listed.cursor) break;
    cursor = listed.cursor;
  }

  const deleted = await deleteR2KeysSafely(env.MEDIA_BUCKET, orphanKeys, null);
  const freedMB = Number((freedBytes / (1024 * 1024)).toFixed(2));

  return jsonResponse(
    {
      ok: true,
      scannedCount,
      activeCount: activeKeys.size,
      deletedCount: deleted.length,
      freedBytes,
      freedMB
    },
    200,
    request
  );
}

export async function handleAudioList(request, env, url) {
  if (!env.MEDIA_BUCKET) {
    return errorResponse('R2 bucket binding (MEDIA_BUCKET) is not connected.', 503, request);
  }
  const reqPrefix = String(url.searchParams.get('prefix') || '').replace(/^\/+/, '');
  if (reqPrefix.includes('..')) {
    return errorResponse('Invalid prefix.', 400, request);
  }

  const listOpts = { limit: 200 };
  if (reqPrefix) listOpts.prefix = reqPrefix;

  const listed = await env.MEDIA_BUCKET.list(listOpts);
  const episodes = [];
  for (const obj of listed.objects || []) {
    const key = obj.key || '';
    if (/^(writings|covers|inline|books|courses|avatars)\//i.test(key)) continue;
    const contentType = inferContentType(key, obj.httpMetadata && obj.httpMetadata.contentType, true);
    if (!contentType) continue;
    episodes.push({
      key,
      title: formatEpisodeTitleFromKey(key),
      contentType,
      size: obj.size || 0,
      uploaded: obj.uploaded ? obj.uploaded.toISOString() : '',
      url: '/media/' + encodeAudioKeyPath(key)
    });
  }

  episodes.sort((a, b) => String(b.uploaded || '').localeCompare(String(a.uploaded || '')));
  return jsonResponse({ ok: true, count: episodes.length, episodes }, 200, request, {
    'Cache-Control': 'public, max-age=60, stale-while-revalidate=300'
  });
}

export async function handleAudioStream(request, env, rawKey) {
  if (!env.MEDIA_BUCKET) {
    return errorResponse('R2 bucket binding (MEDIA_BUCKET) is not connected.', 503, request);
  }

  const resolved = await resolveAudioObjectMeta(env.MEDIA_BUCKET, rawKey);
  if (!resolved) {
    return new Response('Audio not found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' }
    });
  }

  const { key, head } = resolved;
  const contentType = inferContentType(key, head.httpMetadata && head.httpMetadata.contentType, true);
  if (!contentType) {
    return new Response('Unsupported audio object', { status: 415 });
  }

  return await streamR2Object(request, env.MEDIA_BUCKET, key, head, {
    contentType,
    cacheControl: 'public, max-age=3600, stale-while-revalidate=86400',
    preserveCacheControl: true,
    notFoundText: 'Audio not found'
  });
}
