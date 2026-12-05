/**
 * Duburi Workers AI Routes — Article Audio TTS (R2-Cached) & Editorial Excerpt Helper
 */

import {
  corsHeaders,
  encodeAudioKeyPath,
  ensureSchema,
  errorResponse,
  isAdminRequest,
  jsonResponse,
  makeSlug,
  requirePermission,
  stripMarkdownForSpeech
} from '../lib/helpers.js';

export async function handleAiTts(request, env) {
  if (!env.AI) return errorResponse('Workers AI binding (AI) is not connected.', 503, request);

  const payload = await request.json().catch(() => null);
  if (!payload || typeof payload !== 'object') {
    return errorResponse('Invalid JSON payload.', 400, request);
  }

  const lang = payload.lang === 'bn' ? 'bn' : 'en';
  const slug = makeSlug(payload.slug || payload.writingId || 'article', 'article');
  const writingId = String(payload.writingId || '').trim();
  const forceRegenerate = Boolean(payload.force) && (await isAdminRequest(request, env));
  const audioKey = `audio/${slug}-${lang}.mp3`;

  // 1. Return cached audio from R2 immediately if already generated
  if (env.MEDIA_BUCKET && !forceRegenerate) {
    const existingAudio = await env.MEDIA_BUCKET.head(audioKey);
    if (existingAudio) {
      return jsonResponse(
        { ok: true, cached: true, key: audioKey, url: '/media/' + encodeAudioKeyPath(audioKey) },
        200,
        request
      );
    }
  }

  // 2. Resolve article text (either provided in request or loaded from D1)
  let rawText = String(payload.text || '').trim();
  if (!rawText && env.DB && (writingId || payload.slug)) {
    await ensureSchema(env.DB);
    const row = await env.DB.prepare('SELECT * FROM writings WHERE id = ? OR slug = ? LIMIT 1')
      .bind(writingId || '', String(payload.slug || ''))
      .first();
    if (row) {
      const useAlt = row.alt_body && ((lang === 'bn' && row.primary_lang !== 'bn') || (lang === 'en' && row.primary_lang === 'bn'));
      const titlePart = useAlt ? (row.alt_title || row.title) : row.title;
      const bodyPart = useAlt ? row.alt_body : row.body;
      rawText = `${titlePart}. ${bodyPart}`;
    }
  }

  const promptText = stripMarkdownForSpeech(rawText).slice(0, 4500);
  if (!promptText) {
    return errorResponse('Article text is required to generate audio.', 400, request);
  }

  const ttsModel = String(env.AI_TTS_MODEL || '@cf/myshell-ai/melotts').trim();
  const aiOut = await env.AI.run(ttsModel, {
    prompt: promptText,
    lang: lang === 'bn' ? 'en' : 'en'
  });

  // Normalize Workers AI TTS return format (base64 JSON, ReadableStream, or ArrayBuffer/Uint8Array)
  let audioBytes = null;
  let contentType = 'audio/mpeg';

  if (aiOut instanceof Response) {
    contentType = aiOut.headers.get('Content-Type') || 'audio/mpeg';
    audioBytes = await aiOut.arrayBuffer();
  } else if (aiOut instanceof ArrayBuffer || ArrayBuffer.isView(aiOut)) {
    audioBytes = aiOut;
  } else if (aiOut && typeof aiOut.getReader === 'function') {
    audioBytes = await new Response(aiOut).arrayBuffer();
  } else if (aiOut && typeof aiOut.audio === 'string') {
    const binStr = atob(aiOut.audio);
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
    audioBytes = bytes;
  }

  if (!audioBytes || (audioBytes.byteLength !== undefined && audioBytes.byteLength === 0)) {
    return errorResponse('Workers AI did not return playable audio bytes.', 502, request);
  }

  // 3. Cache generated audio in R2 & link it on the writing record in D1
  if (env.MEDIA_BUCKET) {
    await env.MEDIA_BUCKET.put(audioKey, audioBytes, {
      httpMetadata: {
        contentType,
        cacheControl: 'public, max-age=31536000, immutable'
      }
    });

    if (env.DB && writingId) {
      await ensureSchema(env.DB);
      const col = lang === 'bn' ? 'alt_audio_url' : 'audio_url';
      await env.DB.prepare(`UPDATE writings SET ${col} = ?, updated_at = ? WHERE id = ?`)
        .bind('/media/' + encodeAudioKeyPath(audioKey), new Date().toISOString(), writingId)
        .run();
    }

    return jsonResponse(
      { ok: true, cached: false, key: audioKey, url: '/media/' + encodeAudioKeyPath(audioKey) },
      200,
      request
    );
  }

  // Fallback: stream directly if R2 isn't bound yet
  return new Response(audioBytes, {
    status: 200,
    headers: Object.assign({ 'Content-Type': contentType }, corsHeaders(request))
  });
}

export async function handleAiExcerpt(request, env) {
  const auth = await requirePermission(request, env, 'write');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.AI) return errorResponse('Workers AI binding (AI) is not connected.', 503, request);

  const payload = await request.json().catch(() => null);
  const body = stripMarkdownForSpeech(payload?.body || '').slice(0, 4000);
  const lang = payload?.lang === 'bn' ? 'Bangla' : 'English';
  if (!body) return errorResponse('Article body is required.', 400, request);

  const textModel = String(env.AI_TEXT_MODEL || '@cf/meta/llama-3.1-8b-instruct').trim();
  const result = await env.AI.run(textModel, {
    messages: [
      {
        role: 'system',
        content: `Write a calm, clear 1-2 sentence preview excerpt in ${lang} for an editorial essay. Keep it under 155 characters. Return only the excerpt text with no quotes or labels.`
      },
      { role: 'user', content: body }
    ]
  });

  const excerpt = String(result?.response || '').trim();
  return jsonResponse({ ok: true, excerpt }, 200, request);
}
