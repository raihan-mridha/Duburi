/**
 * Duburi Books, Chapters & Manual Book Pages Routes
 */

import {
  actorHasPermission,
  collectAllActiveD1MediaKeys,
  deleteR2KeysSafely,
  ensureSchema,
  errorResponse,
  extractMediaKeysFromBookRows,
  generateNextProductCode,
  isAdminRequest,
  jsonResponse,
  makeSlug,
  notifyAllUsersNewUpload,
  parseJsonSafe,
  requirePermission,
  resolveActor
} from '../lib/helpers.js';

function resolveBookLanguageMeta(row, hasPageEnOpt, hasPageBnOpt) {
  const rawMode = String((row && row.language_mode) || '').trim().toLowerCase();
  if (rawMode === 'bn') return { language_mode: 'bn', has_en: false, has_bn: true };
  if (rawMode === 'en') return { language_mode: 'en', has_en: true, has_bn: false };
  if (rawMode === 'bilingual') return { language_mode: 'bilingual', has_en: true, has_bn: true };

  const hasPageEn = hasPageEnOpt !== undefined ? Boolean(hasPageEnOpt) : Boolean(row && row.has_page_en);
  const hasPageBn = hasPageBnOpt !== undefined ? Boolean(hasPageBnOpt) : Boolean(row && row.has_page_bn);
  if (hasPageEn || hasPageBn) {
    return {
      language_mode: (hasPageEn && hasPageBn) ? 'bilingual' : (hasPageBn ? 'bn' : 'en'),
      has_en: hasPageEn,
      has_bn: hasPageBn
    };
  }
  const tEn = String((row && row.title_en) || '').trim();
  const tBn = String((row && row.title_bn) || '').trim();
  const isDupBanglaInEn = Boolean(tEn && tBn && tEn === tBn && /[\u0980-\u09FF]/.test(tEn));
  const enTitleValid = Boolean(tEn) && !isDupBanglaInEn && !/[\u0980-\u09FF]/.test(tEn);
  const bnTitleValid = Boolean(tBn) || /[\u0980-\u09FF]/.test(tEn);
  const hEn = enTitleValid || (!bnTitleValid);
  const hBn = bnTitleValid;
  return {
    language_mode: (hEn && hBn) ? 'bilingual' : (hBn ? 'bn' : 'en'),
    has_en: hEn,
    has_bn: hBn
  };
}

function hydrateBookRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    title_en: row.title_en || '',
    title_bn: row.title_bn || '',
    author_en: row.author_en || 'Duburi',
    author_bn: row.author_bn || '',
    cover_url: row.cover_url || '',
    back_cover_url: row.back_cover_url || '',
    cover_title: row.cover_title != null ? String(row.cover_title) : '',
    cover_subtitle: row.cover_subtitle != null ? String(row.cover_subtitle) : '',
    cover_author: row.cover_author != null ? String(row.cover_author) : '',
    category: row.category || 'Reflections',
    formatting: parseJsonSafe(row.formatting, null),
    chapters: parseJsonSafe(row.chapters, []),
    audio_chapters: parseJsonSafe(row.audio_chapters, []),
    featured: Boolean(row.featured),
    access_type: row.access_type === 'premium' ? 'premium' : 'free',
    price: row.price || '',
    price_usd: row.price_usd || '',
    product_code: row.product_code || '',
    preview_pages: Math.max(1, Math.min(500, parseInt(row.preview_pages, 10) || 2)),
    access_level: row.access_level === 'private' ? 'private' : 'members',
    allowed_users: parseJsonSafe(row.allowed_users, []),
    status: row.status === 'draft' ? 'draft' : 'published',
    created_at: row.created_at || '',
    page_count: row.page_count != null ? Number(row.page_count) : undefined,
    chapter_count: row.chapter_count != null ? Number(row.chapter_count) : undefined,
    read_count: row.read_count != null ? Number(row.read_count) : 0,
    language_mode: resolveBookLanguageMeta(row).language_mode,
    has_en: resolveBookLanguageMeta(row).has_en,
    has_bn: resolveBookLanguageMeta(row).has_bn
  };
}

function hydrateBookChapterRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    book_id: row.book_id,
    chapter_number: Number(row.chapter_number) || 1,
    title_en: row.title_en || '',
    title_bn: row.title_bn || '',
    content_en: row.content_en || '',
    content_bn: row.content_bn || '',
    audio_url: row.audio_url || '',
    created_at: row.created_at || ''
  };
}

function hydrateBookPageRow(row) {
  if (!row) return null;
  const sc = parseInt(row.full_image_scale, 10);
  return {
    id: row.id,
    book_id: row.book_id,
    page_number: Number(row.page_number) || 1,
    page_type: row.page_type === 'image' ? 'image' : 'text',
    content_en: row.content_en || '',
    content_bn: row.content_bn || '',
    full_image_url: row.full_image_url || '',
    full_image_fit: row.full_image_fit === 'contain' ? 'contain' : 'cover',
    full_image_scale: (Number.isFinite(sc) && sc >= 40 && sc <= 100) ? sc : 100,
    chapter_id: row.chapter_id || '',
    audio_url: row.audio_url || ''
  };
}

export async function handleListBooks(request, env, url) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const includeDrafts = url.searchParams.get('includeDrafts') === '1' && (await isAdminRequest(request, env));
  const whereSql = includeDrafts ? '' : " WHERE b.status = 'published'";
  const sql = `
    SELECT
      b.*,
      COALESCE(ps.page_count, 0) AS page_count,
      COALESCE(cs.chapter_count, 0) AS chapter_count,
      COALESCE(rs.read_count, 0) AS read_count,
      (CASE WHEN COALESCE(ps.has_en, 0) = 1 OR COALESCE(cs.has_en, 0) = 1 THEN 1 ELSE 0 END) AS has_page_en,
      (CASE WHEN COALESCE(ps.has_bn, 0) = 1 OR COALESCE(cs.has_bn, 0) = 1 THEN 1 ELSE 0 END) AS has_page_bn
    FROM books b
    LEFT JOIN (
      SELECT
        book_id,
        COUNT(*) AS page_count,
        MAX(CASE WHEN trim(content_en) != '' THEN 1 ELSE 0 END) AS has_en,
        MAX(CASE WHEN trim(content_bn) != '' THEN 1 ELSE 0 END) AS has_bn
      FROM book_pages
      GROUP BY book_id
    ) ps ON ps.book_id = b.id
    LEFT JOIN (
      SELECT
        book_id,
        COUNT(*) AS chapter_count,
        MAX(CASE WHEN trim(content_en) != '' THEN 1 ELSE 0 END) AS has_en,
        MAX(CASE WHEN trim(content_bn) != '' THEN 1 ELSE 0 END) AS has_bn
      FROM book_chapters
      GROUP BY book_id
    ) cs ON cs.book_id = b.id
    LEFT JOIN (
      SELECT book_id, COUNT(*) AS read_count
      FROM book_reads
      GROUP BY book_id
    ) rs ON rs.book_id = b.id${whereSql}
    ORDER BY b.created_at DESC
  `;

  const res = await env.DB.prepare(sql).all();
  const books = (res.results || []).map(hydrateBookRow);
  const cacheHdr = includeDrafts ? { 'Cache-Control': 'private, no-store' } : { 'Cache-Control': 'public, max-age=20, stale-while-revalidate=90' };
  return jsonResponse({ ok: true, books }, 200, request, cacheHdr);
}

export async function handleGetBook(request, env, slugOrId) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const allowDraft = (await isAdminRequest(request, env));
  const row = await env.DB.prepare(
    'SELECT * FROM books WHERE (slug = ? OR id = ?)' + (allowDraft ? '' : " AND status = 'published'") + ' LIMIT 1'
  )
    .bind(slugOrId, slugOrId)
    .first();

  if (!row) return errorResponse('Book not found.', 404, request);

  const [pagesRes, chaptersRes, readsRow] = await Promise.all([
    env.DB.prepare('SELECT * FROM book_pages WHERE book_id = ? ORDER BY page_number ASC').bind(row.id).all(),
    env.DB.prepare('SELECT * FROM book_chapters WHERE book_id = ? ORDER BY chapter_number ASC').bind(row.id).all(),
    env.DB.prepare('SELECT COUNT(*) AS cnt FROM book_reads WHERE book_id = ?').bind(row.id).first()
  ]);

  const allPages = (pagesRes.results || []).map(hydrateBookPageRow);
  const allChapters = (chaptersRes.results || []).map(hydrateBookChapterRow);
  const hasPageEn = allPages.some((p) => Boolean(p && String(p.content_en || '').trim())) ||
    allChapters.some((ch) => Boolean(ch && String(ch.content_en || '').trim()));
  const hasPageBn = allPages.some((p) => Boolean(p && String(p.content_bn || '').trim())) ||
    allChapters.some((ch) => Boolean(ch && String(ch.content_bn || '').trim()));
  const book = hydrateBookRow(row);
  const langMeta = resolveBookLanguageMeta(row, hasPageEn, hasPageBn);
  book.language_mode = langMeta.language_mode;
  book.has_en = langMeta.has_en;
  book.has_bn = langMeta.has_bn;
  book.page_count = allPages.length;
  book.chapter_count = allChapters.length;
  book.read_count = Number(readsRow && readsRow.cnt) || 0;
  let isPreviewOnly = false;
  let pagesOut = allPages;
  let chaptersOut = allChapters;
  if (book.access_type === 'premium' && !allowDraft) {
    const actor = await resolveActor(request, env);
    let unlocked = Boolean(actor.authenticated && actorHasPermission(actor, 'write'));
    if (!unlocked && actor.authenticated && actor.user && actor.user.email) {
      const uaRow = await env.DB.prepare(
        "SELECT id FROM user_access WHERE user_email = ? AND item_type = 'book' AND item_id = ? LIMIT 1"
      ).bind(String(actor.user.email).trim().toLowerCase(), book.id).first();
      if (uaRow) unlocked = true;
    }
    if (!unlocked) {
      isPreviewOnly = true;
      const cfgPreview = Math.max(1, Math.min(500, parseInt(book.preview_pages, 10) || 2));
      const previewLimit = Math.min(cfgPreview, Math.max(1, allPages.length));
      pagesOut = allPages.slice(0, previewLimit);
      if (allChapters.length > 0) {
        const charBudget = Math.max(3600, cfgPreview * 2600);
        const slicedCh = [];
        let accChars = 0;
        for (const ch of allChapters) {
          if (slicedCh.length > 0 && accChars >= charBudget) break;
          const rem = Math.max(1200, charBudget - accChars);
          const trimTxt = (s) => {
            const str = String(s || '');
            if (str.length <= rem) return str;
            const cut = str.lastIndexOf('\n\n', rem);
            return str.slice(0, cut > rem * 0.5 ? cut : rem);
          };
          slicedCh.push(Object.assign({}, ch, {
            content_en: trimTxt(ch.content_en),
            content_bn: trimTxt(ch.content_bn)
          }));
          accChars += Math.max(String(ch.content_en || '').length, String(ch.content_bn || '').length);
        }
        chaptersOut = slicedCh;
      }
    }
  }

  const isPublicCacheable = !allowDraft &&
    row.status === 'published' &&
    row.access_level !== 'private' &&
    row.access_type !== 'premium' &&
    !isPreviewOnly;
  const bookCacheHdr = isPublicCacheable
    ? { 'Cache-Control': 'public, max-age=30, stale-while-revalidate=120' }
    : { 'Cache-Control': 'private, no-store' };

  return jsonResponse({
    ok: true,
    book,
    pages: pagesOut,
    book_chapters: chaptersOut,
    is_preview: isPreviewOnly,
    total_pages: allPages.length,
    total_chapters: allChapters.length
  }, 200, request, bookCacheHdr);
}

export async function handleUpsertBook(request, env, existingId = null) {
  const auth = await requirePermission(request, env, 'books');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const payload = await request.json().catch(() => null);
  if (!payload || typeof payload !== 'object') {
    return errorResponse('Invalid JSON payload.', 400, request);
  }

  const now = new Date().toISOString();
  const id = existingId || String(payload.id || '').trim() || ('book-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6));
  const existing = await env.DB.prepare('SELECT * FROM books WHERE id = ?').bind(id).first();
  const existingPagesRes = existing
    ? await env.DB.prepare('SELECT full_image_url, audio_url, content_en, content_bn FROM book_pages WHERE book_id = ?').bind(id).all()
    : { results: [] };
  const existingChRes = existing
    ? await env.DB.prepare('SELECT audio_url, content_en, content_bn FROM book_chapters WHERE book_id = ?').bind(id).all()
    : { results: [] };
  const existingBookMediaKeys = existing
    ? extractMediaKeysFromBookRows(existing, existingPagesRes.results || [], existingChRes.results || [])
    : new Set();

  const rawLangMode = String(payload.language_mode != null ? payload.language_mode : (existing?.language_mode || '')).trim().toLowerCase();
  const languageMode = ['en', 'bn', 'bilingual'].includes(rawLangMode) ? rawLangMode : '';
  const titleEn = languageMode === 'bn'
    ? ''
    : String(payload.title_en != null ? payload.title_en : (existing?.title_en || '')).trim();
  const titleBn = languageMode === 'en'
    ? ''
    : String(payload.title_bn != null ? payload.title_bn : (existing?.title_bn || '')).trim();
  if (!titleEn && !titleBn) {
    return errorResponse('Book title (English or Bangla) is required.', 400, request);
  }

  const authorEn = String(payload.author_en != null ? payload.author_en : (existing?.author_en || 'Duburi')).trim() || 'Duburi';
  const authorBn = String(payload.author_bn != null ? payload.author_bn : (existing?.author_bn || '')).trim();
  const coverUrl = String(payload.cover_url != null ? payload.cover_url : (existing?.cover_url || '')).trim();
  const backCoverUrl = String(payload.back_cover_url != null ? payload.back_cover_url : (existing?.back_cover_url || '')).trim();
  const status = (payload.status || existing?.status) === 'draft' ? 'draft' : 'published';
  const createdAt = existing?.created_at || now;
  const baseSlug = String(payload.slug || existing?.slug || makeSlug(titleEn || titleBn, 'book')).trim();

  // Ensure slug uniqueness if creating a new book with colliding slug
  let slug = baseSlug;
  const slugConflict = await env.DB.prepare('SELECT id FROM books WHERE slug = ? AND id != ? LIMIT 1')
    .bind(slug, id)
    .first();
  if (slugConflict) {
    slug = baseSlug + '-' + Date.now().toString(36).slice(-4);
  }

  const coverTitle = String(payload.cover_title != null ? payload.cover_title : (existing?.cover_title || '')).trim();
  const coverSubtitle = String(payload.cover_subtitle != null ? payload.cover_subtitle : (existing?.cover_subtitle || '')).trim();
  const coverAuthor = String(payload.cover_author != null ? payload.cover_author : (existing?.cover_author || '')).trim();
  const category = String(payload.category != null ? payload.category : (existing?.category || 'Reflections')).trim() || 'Reflections';
  const formattingStr = payload.formatting !== undefined
    ? (payload.formatting && typeof payload.formatting === 'object' ? JSON.stringify(payload.formatting) : '')
    : (existing?.formatting || '');
  const chaptersList = Array.isArray(payload.chapters)
    ? payload.chapters
        .filter((ch) => ch && typeof ch === 'object' && String(ch.title || '').trim())
        .map((ch, i) => ({
          id: String(ch.id || ('chap-' + (i + 1))).trim(),
          title: String(ch.title || ('Chapter ' + (i + 1))).trim().slice(0, 140),
          start_page: Math.max(2, parseInt(ch.start_page, 10) || 2)
        }))
    : (payload.chapters !== undefined ? [] : parseJsonSafe(existing?.chapters, []));
  const chaptersStr = JSON.stringify(chaptersList);

  const audioChaptersList = Array.isArray(payload.audio_chapters)
    ? payload.audio_chapters
        .filter((ch) => ch && typeof ch === 'object' && String(ch.audio_url || '').trim())
        .map((ch, i) => ({
          id: String(ch.id || ('ch-' + (i + 1))).trim(),
          title: String(ch.title || ('Chapter ' + (i + 1))).trim().slice(0, 120),
          start_page: Math.max(1, parseInt(ch.start_page, 10) || 1),
          audio_url: String(ch.audio_url || '').trim()
        }))
        .sort((a, b) => a.start_page - b.start_page)
    : parseJsonSafe(existing?.audio_chapters, []);
  const audioChaptersStr = JSON.stringify(audioChaptersList);

  const featuredFlag = payload.featured !== undefined ? (payload.featured ? 1 : 0) : (existing?.featured ? 1 : 0);
  const accessType = (payload.access_type || existing?.access_type) === 'premium' ? 'premium' : 'free';
  const priceStr = accessType === 'premium'
    ? String(payload.price != null ? payload.price : (existing?.price || '')).trim().slice(0, 64)
    : '';
  const priceUsdStr = accessType === 'premium'
    ? String(payload.price_usd != null ? payload.price_usd : (existing?.price_usd || '')).trim().slice(0, 64)
    : '';
  let productCode = String(payload.product_code || existing?.product_code || '').trim();
  if (!productCode) {
    productCode = await generateNextProductCode(env.DB, 'books', 'BK');
  }
  const rawPrevPages = payload.preview_pages !== undefined ? parseInt(payload.preview_pages, 10) : parseInt(existing?.preview_pages, 10);
  const previewPages = Number.isFinite(rawPrevPages) ? Math.max(1, Math.min(500, rawPrevPages)) : 2;
  const accessLevel = (payload.access_level || existing?.access_level) === 'private' ? 'private' : 'members';
  const allowedUsersList = Array.isArray(payload.allowed_users)
    ? Array.from(new Set(payload.allowed_users.map(e => String(e || '').trim().toLowerCase()).filter(Boolean)))
    : parseJsonSafe(existing?.allowed_users, []);
  const allowedUsersStr = JSON.stringify(allowedUsersList);
  const stmts = [
    env.DB.prepare(`
      INSERT INTO books (id, slug, title_en, title_bn, author_en, author_bn, cover_url, back_cover_url, cover_title, cover_subtitle, cover_author, category, formatting, chapters, audio_chapters, featured, access_type, price, price_usd, product_code, preview_pages, language_mode, access_level, allowed_users, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        slug = excluded.slug,
        title_en = excluded.title_en,
        title_bn = excluded.title_bn,
        author_en = excluded.author_en,
        author_bn = excluded.author_bn,
        cover_url = excluded.cover_url,
        back_cover_url = excluded.back_cover_url,
        cover_title = excluded.cover_title,
        cover_subtitle = excluded.cover_subtitle,
        cover_author = excluded.cover_author,
        category = excluded.category,
        formatting = excluded.formatting,
        chapters = excluded.chapters,
        audio_chapters = excluded.audio_chapters,
        featured = excluded.featured,
        access_type = excluded.access_type,
        price = excluded.price,
        price_usd = excluded.price_usd,
        product_code = excluded.product_code,
        preview_pages = excluded.preview_pages,
        language_mode = excluded.language_mode,
        access_level = excluded.access_level,
        allowed_users = excluded.allowed_users,
        status = excluded.status
    `).bind(id, slug, titleEn, titleBn, authorEn, authorBn, coverUrl, backCoverUrl, coverTitle, coverSubtitle, coverAuthor, category, formattingStr, chaptersStr, audioChaptersStr, featuredFlag, accessType, priceStr, priceUsdStr, productCode, previewPages, languageMode, accessLevel, allowedUsersStr, status, createdAt)
  ];

  // Manual page-by-page replacement (supports Text + Resizable Inline Images & Full-Page Manga/Illustration!)
  if (Array.isArray(payload.pages)) {
    stmts.push(env.DB.prepare('DELETE FROM book_pages WHERE book_id = ?').bind(id));
    payload.pages.forEach((pg, idx) => {
      const pageNum = idx + 1;
      const pageId = String(pg && pg.id ? pg.id : '').trim() || ('bp-' + id + '-' + pageNum + '-' + Date.now().toString(36).slice(-4));
      const pType = (pg && pg.page_type === 'image') ? 'image' : 'text';
      const cEn = String(pg && pg.content_en != null ? pg.content_en : '').trim();
      const cBn = String(pg && pg.content_bn != null ? pg.content_bn : '').trim();
      const fullImg = String(pg && pg.full_image_url != null ? pg.full_image_url : '').trim();
      const fullFit = (pg && pg.full_image_fit === 'contain') ? 'contain' : 'cover';
      const rawSc = parseInt(pg && pg.full_image_scale, 10);
      const fullScale = (Number.isFinite(rawSc) && rawSc >= 40 && rawSc <= 100) ? rawSc : 100;
      const chapterId = String(pg && pg.chapter_id != null ? pg.chapter_id : '').trim().slice(0, 64);
      const pageAudioUrl = String(pg && pg.audio_url != null ? pg.audio_url : '').trim();
      stmts.push(
        env.DB.prepare(
          'INSERT INTO book_pages (id, book_id, page_number, page_type, content_en, content_bn, full_image_url, full_image_fit, full_image_scale, chapter_id, audio_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).bind(pageId, id, pageNum, pType, cEn, cBn, fullImg, fullFit, fullScale, chapterId, pageAudioUrl)
      );
    });
  }

  if (Array.isArray(payload.book_chapters)) {
    stmts.push(env.DB.prepare('DELETE FROM book_chapters WHERE book_id = ?').bind(id));
    payload.book_chapters.forEach((ch, idx) => {
      const chNum = idx + 1;
      const chId = String(ch && ch.id ? ch.id : '').trim() || ('bch-' + id + '-' + chNum + '-' + Date.now().toString(36).slice(-4));
      const tEn = languageMode === 'bn' ? '' : String(ch && ch.title_en != null ? ch.title_en : '').trim().slice(0, 180);
      const tBn = languageMode === 'en' ? '' : String(ch && ch.title_bn != null ? ch.title_bn : '').trim().slice(0, 180);
      const cEn = languageMode === 'bn' ? '' : String(ch && ch.content_en != null ? ch.content_en : '').trim();
      const cBn = languageMode === 'en' ? '' : String(ch && ch.content_bn != null ? ch.content_bn : '').trim();
      const audUrl = String(ch && ch.audio_url != null ? ch.audio_url : '').trim();
      stmts.push(
        env.DB.prepare(
          'INSERT INTO book_chapters (id, book_id, chapter_number, title_en, title_bn, content_en, content_bn, audio_url, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).bind(chId, id, chNum, tEn, tBn, cEn, cBn, audUrl, now)
      );
    });
  }

  await env.DB.batch(stmts);

  const savedBook = await env.DB.prepare('SELECT * FROM books WHERE id = ?').bind(id).first();
  const savedPages = await env.DB.prepare('SELECT * FROM book_pages WHERE book_id = ? ORDER BY page_number ASC')
    .bind(id)
    .all();

  const hydrated = hydrateBookRow(savedBook);
  const pages = (savedPages.results || []).map(hydrateBookPageRow);

  // Notify every user when a new book is published (or transitions draft -> published)
  const wasPublishedBefore = Boolean(existing && String(existing.status || '').toLowerCase() === 'published');
  if (status === 'published' && !wasPublishedBefore) {
    const notifyBookTitle = titleEn || titleBn || 'New Book';
    await notifyAllUsersNewUpload(env.DB, {
      type: 'new_book',
      title: 'New book published',
      body: notifyBookTitle,
      href: 'book.html?slug=' + encodeURIComponent(slug),
      onlyEmails: accessLevel === 'private' ? allowedUsersList : null
    });
  }
  if (existing && env.MEDIA_BUCKET && existingBookMediaKeys.size) {
    try {
      const savedChRes = await env.DB.prepare('SELECT audio_url, content_en, content_bn FROM book_chapters WHERE book_id = ?').bind(id).all();
      const newBookMediaKeys = extractMediaKeysFromBookRows(savedBook, savedPages.results || [], savedChRes.results || []);
      const removed = Array.from(existingBookMediaKeys).filter((k) => !newBookMediaKeys.has(k));
      if (removed.length) {
        const activeOther = await collectAllActiveD1MediaKeys(env.DB);
        await deleteR2KeysSafely(env.MEDIA_BUCKET, removed, activeOther);
      }
    } catch (_) {}
  }
  hydrated.page_count = pages.length;
  return jsonResponse({ ok: true, book: hydrated, pages }, existing ? 200 : 201, request);
}

export async function handleDeleteBook(request, env, id) {
  const auth = await requirePermission(request, env, 'books');
  if (!auth.ok) return errorResponse(auth.error, auth.status, request);
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const existingBook = await env.DB.prepare('SELECT * FROM books WHERE id = ?').bind(id).first();
  const existingPagesRes = existingBook
    ? await env.DB.prepare('SELECT full_image_url, audio_url, content_en, content_bn FROM book_pages WHERE book_id = ?').bind(id).all()
    : { results: [] };
  const existingChRes = existingBook
    ? await env.DB.prepare('SELECT audio_url, content_en, content_bn FROM book_chapters WHERE book_id = ?').bind(id).all()
    : { results: [] };

  await env.DB.batch([
    env.DB.prepare('DELETE FROM book_reads WHERE book_id = ?').bind(id),
    env.DB.prepare('DELETE FROM book_pages WHERE book_id = ?').bind(id),
    env.DB.prepare('DELETE FROM book_chapters WHERE book_id = ?').bind(id),
    env.DB.prepare('DELETE FROM books WHERE id = ?').bind(id)
  ]);

  if (existingBook && env.MEDIA_BUCKET) {
    try {
      const oldKeys = extractMediaKeysFromBookRows(existingBook, existingPagesRes.results || [], existingChRes.results || []);
      if (oldKeys.size) {
        const activeOther = await collectAllActiveD1MediaKeys(env.DB);
        await deleteR2KeysSafely(env.MEDIA_BUCKET, oldKeys, activeOther);
      }
    } catch (_) {}
  }
  return jsonResponse({ ok: true, deleted: id }, 200, request);
}

export async function handleRecordBookRead(request, env, slugOrId) {
  if (!env.DB) return errorResponse('D1 database binding (DB) is not connected.', 503, request);
  await ensureSchema(env.DB);

  const row = await env.DB.prepare(
    'SELECT id, slug FROM books WHERE slug = ? OR id = ? LIMIT 1'
  ).bind(slugOrId, slugOrId).first();
  if (!row) return errorResponse('Book not found.', 404, request);

  const actor = await resolveActor(request, env);
  let counted = false;
  if (actor.authenticated && actor.user && actor.user.email) {
    const email = String(actor.user.email).trim().toLowerCase();
    if (email) {
      const ins = await env.DB.prepare(
        'INSERT OR IGNORE INTO book_reads (book_id, user_email, read_at) VALUES (?, ?, ?)'
      ).bind(row.id, email, new Date().toISOString()).run();
      counted = Boolean(ins && ins.meta && ins.meta.changes > 0);
    }
  }

  const cntRow = await env.DB.prepare(
    'SELECT COUNT(*) AS cnt FROM book_reads WHERE book_id = ?'
  ).bind(row.id).first();
  const readCount = Number(cntRow && cntRow.cnt) || 0;
  return jsonResponse({
    ok: true,
    book_id: row.id,
    slug: row.slug,
    counted,
    read_count: readCount
  }, 200, request, { 'Cache-Control': 'private, no-store' });
}
