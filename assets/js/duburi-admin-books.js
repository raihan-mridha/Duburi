(function () {
  'use strict';
  const __B = window.__DuburiBooks;
  if (!__B) return;
  const {
    DEFAULT_BOOK_FORMATTING,
    DEFAULT_COVER,
    apiDeleteBook,
    apiGetBook,
    apiListBooks,
    apiSaveBook,
    apiUploadBookAudio,
    apiUploadBookMedia,
    applyBookFormattingVars,
    clampNum,
    computeBookPageStats,
    deleteBookR2Media,
    escHtml,
    getWorkerToken,
    isBookR2MediaUrl,
    isPrivateBook,
    isSafeBookImageUrl,
    normalizeBookAllowedUsers,
    parseBookListLine,
    parseInlineBookImageToken,
    populateBookCategorySelect,
    readAllUsersForBookAccess,
    readBookCategories,
    readBookHomeSettings,
    renderBookPageMarkdown,
    resolveBookAudioSrc,
    resolveCoverPrint,
    sanitizeBookFormatting,
    saveBookHomeSettings,
    setWorkerToken,
    showToast,
    toBnDigits,
    validateAvifWebpFile
  } = __B;

  /* ========================================================================
     3. MANUAL PAGE-BY-PAGE ADMIN BOOKS PANEL (admin.html)
     ======================================================================== */
  function initBooksAdminPanel() {
    const viewEl = document.querySelector('[data-admin-view="books"]');
    if (!viewEl) return;

    const listWrap = document.getElementById('admin-books-list-wrap');
    const listHost = document.getElementById('admin-books-list');
    const editorWrap = document.getElementById('admin-book-editor-wrap');
    const editorForm = document.getElementById('admin-book-form');
    const pagesHost = document.getElementById('book-pages-list');
    const navCountEl = document.getElementById('nav-count-books');
    const tokenIn = document.getElementById('worker-admin-token-input');
    const tokenSaveBtn = document.getElementById('worker-admin-token-save');

    let books = [];
    let editingBookId = null;
    // Each page: { id, page_type:'text'|'image', content_en, content_bn, full_image_url, full_image_fit, full_image_scale, activeTab:'en'|'bn', previewMode:false }
    let editingPages = [];
    let editingOrgMode = 'flow-chapters';
    let editingChaptersMode = false;
    let editingChapterBlocks = [];
    let editingFlowChapters = [];

    function makeBlankFlowChapter(num) {
      return {
        id: '',
        title_en: 'Chapter ' + (num || 1),
        title_bn: '',
        content_en: '',
        content_bn: '',
        audio_url: '',
        activeTab: 'en',
        previewMode: false
      };
    }
    let editingAudioChapters = [];
    let currentCoverUrl = '';
    let currentBackCoverUrl = '';
    let bookUnsavedUploads = new Set();

    function cleanupUnsavedBookUploads() {
      if (!bookUnsavedUploads.size) return;
      const toDel = Array.from(bookUnsavedUploads);
      bookUnsavedUploads.clear();
      deleteBookR2Media(toDel, '');
    }

    function collectPageMediaUrls(pg) {
      if (!pg) return [];
      const arr = [];
      if (isBookR2MediaUrl(pg.full_image_url)) arr.push(pg.full_image_url);
      if (isBookR2MediaUrl(pg.audio_url)) arr.push(pg.audio_url);
      arr.push(...extractBookTextMediaUrls(pg.content_en));
      arr.push(...extractBookTextMediaUrls(pg.content_bn));
      return arr;
    }
    let bkAccessLevel = 'members';
    let bkAllowedUsers = [];
    let bkAccessSearch = '';

    function syncBookAccessUI() {
      const isPriv = bkAccessLevel === 'private';
      const panel = document.getElementById('bk-access-panel');
      const wrap = document.getElementById('bk-access-users-wrap');
      const badge = document.getElementById('bk-access-badge');
      const list = document.getElementById('bk-access-users-list');
      if (panel) {
        panel.querySelectorAll('[data-bk-acc-opt]').forEach(function (lbl) {
          const val = lbl.getAttribute('data-bk-acc-opt');
          const active = val === bkAccessLevel;
          lbl.classList.toggle('is-active', active);
          const r = lbl.querySelector('input[type="radio"]');
          if (r) r.checked = active;
        });
      }
      if (wrap) wrap.hidden = !isPriv;
      if (badge) {
        badge.textContent = isPriv
          ? ('Private · ' + bkAllowedUsers.length + (bkAllowedUsers.length === 1 ? ' user' : ' users'))
          : 'All Members';
      }
      if (list && isPriv && typeof window.duburiRenderAccessChecklist === 'function') {
        list.innerHTML = window.duburiRenderAccessChecklist(readAllUsersForBookAccess(), bkAllowedUsers, bkAccessSearch);
      }
    }

    // Hidden shared AVIF/WebP file input for page inline/full-page image uploads
    let pageImgInput = document.getElementById('bk-page-img-file');
    if (!pageImgInput) {
      pageImgInput = document.createElement('input');
      pageImgInput.id = 'bk-page-img-file';
      pageImgInput.type = 'file';
      pageImgInput.accept = '.avif,.webp,image/avif,image/webp';
      pageImgInput.hidden = true;
      viewEl.appendChild(pageImgInput);
    }
    let pendingImgUpload = null; // { idx, mode: 'inline' | 'full' }
    let pendingBulkChapterId = '';
    let pageAudInput = document.getElementById('bk-page-aud-file');
    if (!pageAudInput) {
      pageAudInput = document.createElement('input');
      pageAudInput.id = 'bk-page-aud-file';
      pageAudInput.type = 'file';
      pageAudInput.accept = '.mp3,.m4a,audio/mpeg,audio/mp4,audio/x-m4a';
      pageAudInput.hidden = true;
      viewEl.appendChild(pageAudInput);
    }
    let pendingPageAudIdx = -1;

    function makeChapterId() {
      return 'chap-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5);
    }

    function makeBlankPageObj(chapterId) {
      return {
        id: '',
        page_type: 'text',
        content_en: '',
        content_bn: '',
        full_image_url: '',
        full_image_fit: 'cover',
        full_image_scale: 100,
        chapter_id: chapterId || '',
        audio_url: '',
        activeTab: 'en',
        previewMode: false
      };
    }

    function computeChaptersLayout() {
      if (!editingChaptersMode || !editingChapterBlocks.length) {
        return { chapters: [], orderedPages: editingPages.slice() };
      }
      const validIds = new Set(editingChapterBlocks.map(c => c.id));
      const fallbackId = editingChapterBlocks[0].id;
      editingPages.forEach(function (pg) {
        if (!pg.chapter_id || !validIds.has(pg.chapter_id)) pg.chapter_id = fallbackId;
      });
      const ordered = [];
      const chaptersOut = [];
      let nextPageNum = 2;
      editingChapterBlocks.forEach(function (ch, idx) {
        const chPages = editingPages.filter(p => p.chapter_id === ch.id);
        chaptersOut.push({
          id: ch.id,
          title: String(ch.title || '').trim() || ('Chapter ' + (idx + 1)),
          start_page: nextPageNum,
          pageCount: chPages.length
        });
        chPages.forEach(p => ordered.push(p));
        nextPageNum += Math.max(chPages.length, 0);
      });
      editingPages = ordered;
      return { chapters: chaptersOut, orderedPages: ordered };
    }

    function syncBookLangModeUI() {
      const lm = document.getElementById('bk-lang-mode')?.value || 'bilingual';
      const enF = document.getElementById('bk-title-en-field');
      const bnF = document.getElementById('bk-title-bn-field');
      if (enF) enF.hidden = (lm === 'bn');
      if (bnF) bnF.hidden = (lm === 'en');
    }

    function syncOrgModeUI() {
      const flowActs = document.getElementById('bk-flow-actions');
      const flatActs = document.getElementById('bk-flat-actions');
      const chActs = document.getElementById('bk-chapters-actions');
      const tocNote = document.getElementById('bk-toc-auto-note');
      const botBtn = document.getElementById('bk-add-page-bottom-btn');
      const isFlow = editingOrgMode === 'flow-chapters';
      const isManualCh = editingOrgMode === 'chapters';
      editingChaptersMode = isManualCh;

      if (flowActs) flowActs.hidden = !isFlow;
      if (flatActs) flatActs.hidden = (isFlow || isManualCh);
      if (chActs) chActs.hidden = !isManualCh;
      if (tocNote) {
        tocNote.hidden = (!isFlow && !isManualCh);
        tocNote.innerHTML = isFlow
          ? '<strong>Automatic Responsive Pagination:</strong> Write or paste each complete chapter below (unlimited length, with headings, subheadings, quotes, tables, lists, footnotes &amp; images). Desktop and mobile automatically split chapters into crisp pages with a live Page 1 Table of Contents.'
          : '<strong>Page 1 is reserved automatically for the Table of Contents.</strong> Chapter 1 starts on Page 2, and every chapter&rsquo;s starting page updates automatically as you add or reorder pages.';
      }
      if (botBtn) {
        const lblSpan = botBtn.querySelector('span:last-child');
        if (lblSpan) lblSpan.textContent = isFlow ? 'Add Chapter' : 'Add Page';
      }
      viewEl.querySelectorAll('[data-bk-org-mode]').forEach(function (btn) {
        const on = btn.getAttribute('data-bk-org-mode') === editingOrgMode;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-checked', String(on));
      });
    }

    if (tokenIn) tokenIn.value = getWorkerToken();
    if (tokenSaveBtn && tokenIn) {
      tokenSaveBtn.addEventListener('click', function () {
        setWorkerToken(tokenIn.value);
        showToast(tokenIn.value.trim() ? 'Cloudflare Worker Admin Token saved.' : 'Worker Admin Token cleared.');
        refreshBooks();
      });
    }

    function readBookEditorFormatting() {
      const pEl = document.getElementById('bk-sp-para');
      const lEl = document.getElementById('bk-sp-line');
      const iEl = document.getElementById('bk-sp-indent');
      const liEl = document.getElementById('bk-sp-list');
      if (!pEl || !lEl || !iEl || !liEl) return null;
      return sanitizeBookFormatting({
        paragraph_spacing: pEl.value,
        line_spacing: lEl.value,
        text_indent: iEl.value,
        list_indent: liEl.value
      });
    }

    function syncBookSpacingLabels() {
      const pVal = clampNum(document.getElementById('bk-sp-para')?.value, 0.5, 2.2, DEFAULT_BOOK_FORMATTING.paragraph_spacing);
      const lVal = clampNum(document.getElementById('bk-sp-line')?.value, 1.35, 2.25, DEFAULT_BOOK_FORMATTING.line_spacing);
      const iVal = clampNum(document.getElementById('bk-sp-indent')?.value, 0, 2.5, DEFAULT_BOOK_FORMATTING.text_indent);
      const liVal = clampNum(document.getElementById('bk-sp-list')?.value, 0.9, 2.8, DEFAULT_BOOK_FORMATTING.list_indent);
      const setT = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
      setT('bk-sp-para-val', pVal + ' rem');
      setT('bk-sp-line-val', String(lVal));
      setT('bk-sp-indent-val', iVal + ' em');
      setT('bk-sp-list-val', liVal + ' rem');
      const bdg = document.getElementById('bk-spacing-badge');
      if (bdg) bdg.textContent = readBookEditorFormatting() ? 'Custom' : 'Default';
      // Update any open live previews
      pagesHost?.querySelectorAll('.book-page-preview-body').forEach(el => {
        applyBookFormattingVars(el, readBookEditorFormatting());
      });
    }

    function setBookSpacingInputs(fmt) {
      const f = sanitizeBookFormatting(fmt) || DEFAULT_BOOK_FORMATTING;
      const setV = (id, v) => { const e = document.getElementById(id); if (e) e.value = String(v); };
      setV('bk-sp-para', f.paragraph_spacing);
      setV('bk-sp-line', f.line_spacing);
      setV('bk-sp-indent', f.text_indent);
      setV('bk-sp-list', f.list_indent);
      syncBookSpacingLabels();
    }

    ['bk-sp-para', 'bk-sp-line', 'bk-sp-indent', 'bk-sp-list'].forEach(function (id) {
      document.getElementById(id)?.addEventListener('input', syncBookSpacingLabels);
    });
    document.getElementById('bk-spacing-reset')?.addEventListener('click', function () {
      setBookSpacingInputs(null);
      showToast('Book spacing reset to defaults.');
    });

    // Synced 1:1 to Canonical Mobile & Desktop Book Page (360 x 620 -> 316px inner width x 540px inner body height, 16.5px / 1.72 = 19 lines!)
    const BOOK_PAGE_TARGET_LINES = 19;
    const BOOK_PAGE_REF_WIDTH = 316;
    const BOOK_PAGE_REF_FONT_PX = 16.5;
    const BOOK_PAGE_REF_LINE_H = 1.72;
    const BOOK_PAGE_MAX_HEIGHT_PX = 540;
    let pageMeasureEl = null;

    function getPageMeasureBox() {
      if (pageMeasureEl && document.body.contains(pageMeasureEl)) return pageMeasureEl;
      pageMeasureEl = document.createElement('div');
      pageMeasureEl.className = 'book-page__body bk-measure-mirror';
      pageMeasureEl.setAttribute('aria-hidden', 'true');
      pageMeasureEl.style.cssText =
        'position:fixed;left:-99999px;top:0;visibility:hidden;pointer-events:none;z-index:-1;' +
        'width:' + BOOK_PAGE_REF_WIDTH + 'px;font-size:' + BOOK_PAGE_REF_FONT_PX + 'px;line-height:' + BOOK_PAGE_REF_LINE_H + ';' +
        'padding:0;margin:0;box-sizing:border-box;overflow:visible;';
      document.body.appendChild(pageMeasureEl);
      return pageMeasureEl;
    }

    function measureBookPageFit(rawText, lang) {
      const str = String(rawText || '').trim();
      if (!str) return { lines: 0, maxLines: BOOK_PAGE_TARGET_LINES, pct: 0, overflow: false };
      const box = getPageMeasureBox();
      box.classList.toggle('is-lang-bn', lang === 'bn');
      applyBookFormattingVars(box, readBookEditorFormatting());
      box.innerHTML = renderBookPageMarkdown(str);
      const h = box.scrollHeight || 0;
      const linePx = BOOK_PAGE_REF_FONT_PX * BOOK_PAGE_REF_LINE_H;
      const estLines = Math.max(1, Math.round(h / linePx));
      const pct = Math.round((h / BOOK_PAGE_MAX_HEIGHT_PX) * 100);
      return { lines: estLines, maxLines: BOOK_PAGE_TARGET_LINES, pct: pct, overflow: h > BOOK_PAGE_MAX_HEIGHT_PX + 2 };
    }

    function enforceBookPageLimit(rawText, lang) {
      const m0 = measureBookPageFit(rawText, lang);
      if (!m0.overflow) return { text: rawText, trimmed: false, fit: m0 };
      let lo = 0;
      let hi = String(rawText || '').length;
      let best = 0;
      for (let step = 0; step < 12 && lo <= hi; step++) {
        const mid = (lo + hi) >> 1;
        const cand = rawText.slice(0, mid);
        if (!measureBookPageFit(cand, lang).overflow) {
          best = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }
      let trimmedStr = rawText.slice(0, best);
      if (best < rawText.length && !/\s/.test(rawText.charAt(best))) {
        const sp = Math.max(trimmedStr.lastIndexOf(' '), trimmedStr.lastIndexOf('\n'));
        if (sp > best - 28 && sp > 0) trimmedStr = trimmedStr.slice(0, sp);
      }
      return { text: trimmedStr, trimmed: true, fit: measureBookPageFit(trimmedStr, lang) };
    }

    function pageStatsHtml(text, lang) {
      const st = computeBookPageStats(text);
      const fit = measureBookPageFit(text, lang || 'en');
      let fitText = 'Empty page';
      let isFull = false;
      if (fit.pct > 0 && fit.pct < 35) fitText = 'Light page (' + fit.pct + '%)';
      else if (fit.pct >= 35 && fit.pct < 92) fitText = 'Fits page cleanly (' + fit.pct + '%)';
      else if (fit.pct >= 92) { fitText = 'Page full (' + Math.min(100, fit.pct) + '% — add next page)'; isFull = true; }
      return (
        '<span><strong>' + fit.lines + '</strong> / ' + fit.maxLines + ' lines' +
        ' &middot; <strong>' + st.words + '</strong> words' +
        ' &middot; <strong>' + st.paragraphs + '</strong> ' + (st.paragraphs === 1 ? 'paragraph' : 'paragraphs') + '</span>' +
        '<span class="book-page-fit' + (isFull ? ' is-full' : '') + '">' + fitText + '</span>'
      );
    }
    function extractInlineImages(text) {
      const found = [];
      const re = /^!\[([^\]]*)\]\(([^)]+)\)$/gm;
      let m;
      let imgIndex = 0;
      while ((m = re.exec(String(text || ''))) !== null) {
        const parsed = parseInlineBookImageToken(m[0]);
        if (parsed && isSafeBookImageUrl(parsed.url)) {
          found.push(Object.assign({ index: imgIndex++, raw: m[0] }, parsed));
        }
      }
      return found;
    }

    function updateInlineImageInText(text, imgIdx, nextSize, nextAlign) {
      let cur = 0;
      return String(text || '').replace(/^!\[([^\]]*)\]\(([^)]+)\)$/gm, function (full) {
        const parsed = parseInlineBookImageToken(full);
        if (!parsed || !isSafeBookImageUrl(parsed.url)) return full;
        if (cur++ !== imgIdx) return full;
        const sz = Math.min(100, Math.max(30, parseInt(nextSize, 10) || parsed.size || 100));
        const al = ['left', 'center', 'right'].includes(nextAlign) ? nextAlign : (parsed.align || 'center');
        const capPart = parsed.caption || '';
        const meta = '|size=' + sz + (al !== 'center' ? ('|align=' + al) : '');
        return '![' + capPart + meta + '](' + parsed.url + ')';
      });
    }

    function transformPageLines(textarea, fn) {
      const val = textarea.value;
      const s = textarea.selectionStart || 0;
      const ePos = textarea.selectionEnd || 0;
      const lineStart = val.lastIndexOf('\n', s - 1) + 1;
      const nextNl = val.indexOf('\n', ePos);
      const lineEnd = nextNl === -1 ? val.length : nextNl;
      const lines = val.slice(lineStart, lineEnd).split('\n');
      const updated = fn(lines).join('\n');
      textarea.value = val.slice(0, lineStart) + updated + val.slice(lineEnd);
      textarea.focus();
      textarea.setSelectionRange(lineStart, lineStart + updated.length);
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function applyPageFormat(textarea, kind) {
      const s = textarea.selectionStart || 0;
      const ePos = textarea.selectionEnd || 0;
      const sel = textarea.value.slice(s, ePos);

      if (kind === 'ul') {
        transformPageLines(textarea, function (lines) {
          if (!lines.some(l => l.trim())) return ['- List item'];
          return lines.map(function (l) {
            if (!l.trim()) return l;
            const m = l.match(/^(\s*)(?:[-*•]|\d+[.)])\s+(.*)$/);
            if (m) return m[1] + '- ' + m[2];
            const lead = (l.match(/^(\s*)/) || ['', ''])[1];
            return lead + '- ' + l.trim();
          });
        });
        return;
      }
      if (kind === 'ol') {
        transformPageLines(textarea, function (lines) {
          if (!lines.some(l => l.trim())) return ['1. First item'];
          let num = 1;
          return lines.map(function (l) {
            if (!l.trim()) return l;
            const m = l.match(/^(\s*)(?:[-*•]|\d+[.)])\s+(.*)$/);
            if (m) return m[1] + (num++) + '. ' + m[2];
            const lead = (l.match(/^(\s*)/) || ['', ''])[1];
            return lead + (num++) + '. ' + l.trim();
          });
        });
        return;
      }
      if (kind === 'indent') {
        transformPageLines(textarea, function (lines) {
          return lines.map(function (l) {
            if (!l.trim()) return l;
            const lead = (l.match(/^(\s*)/) || ['', ''])[1].replace(/\t/g, '  ');
            return lead.length >= 6 ? l : ('  ' + l);
          });
        });
        return;
      }
      if (kind === 'outdent') {
        transformPageLines(textarea, function (lines) {
          return lines.map(function (l) {
            if (l.startsWith('  ')) return l.slice(2);
            if (l.startsWith('\t') || l.startsWith(' ')) return l.slice(1);
            return l;
          });
        });
        return;
      }

      let ins = sel;
      if (kind === 'h2') ins = (s > 0 ? '\n\n' : '') + '## ' + (sel || 'Chapter Heading') + '\n\n';
      else if (kind === 'bold') ins = '**' + (sel || 'important phrase') + '**';
      else if (kind === 'italic') ins = '*' + (sel || 'emphasized word') + '*';
      else if (kind === 'quote') ins = (s > 0 ? '\n\n' : '') + '> ' + (sel || 'A reflective thought') + '\n\n';
      textarea.value = textarea.value.slice(0, s) + ins + textarea.value.slice(ePos);
      textarea.focus();
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function applyPageTextColor(textarea, colorVal) {
      const s = textarea.selectionStart || 0;
      const ePos = textarea.selectionEnd || 0;
      const sel = textarea.value.slice(s, ePos);
      if (!colorVal) {
        if (sel) {
          const stripped = sel.replace(/\[color:[^\]]+\]|\[\/color\]/g, '');
          textarea.value = textarea.value.slice(0, s) + stripped + textarea.value.slice(ePos);
          textarea.focus();
          textarea.setSelectionRange(s, s + stripped.length);
          textarea.dispatchEvent(new Event('input', { bubbles: true }));
        }
        return;
      }
      const cleanSel = sel ? sel.replace(/\[color:[^\]]+\]|\[\/color\]/g, '') : 'colored text';
      const wrapped = '[color:' + colorVal + ']' + cleanSel + '[/color]';
      textarea.value = textarea.value.slice(0, s) + wrapped + textarea.value.slice(ePos);
      textarea.focus();
      const innerStart = s + ('[color:' + colorVal + ']').length;
      textarea.setSelectionRange(innerStart, innerStart + cleanSel.length);
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function renderInlineResizerHtml(idx, textVal) {
      const imgs = extractInlineImages(textVal);
      if (!imgs.length) return '';
      return (
        '<div class="bk-inline-resizers">' +
          '<div class="bk-inline-resizers__head">Resize Inline Images on This Page</div>' +
          imgs.map(function (im) {
            return (
              '<div class="bk-img-resizer-row">' +
                '<img class="bk-img-resizer-thumb" src="' + escHtml(im.url) + '" alt="">' +
                '<div class="bk-img-resizer-ctrl">' +
                  '<div class="bk-img-resizer-top">' +
                    '<span>Image ' + (im.index + 1) + (im.caption ? (' &middot; ' + escHtml(im.caption)) : '') + '</span>' +
                    '<strong data-bp-img-sz-lbl="' + idx + '-' + im.index + '">' + im.size + '% width</strong>' +
                  '</div>' +
                  '<input type="range" min="30" max="100" step="5" value="' + im.size + '" data-bp-img-scale="' + idx + '" data-img-i="' + im.index + '">' +
                  '<div class="bk-img-resizer-btns">' +
                    '<button type="button" class="editor-fmt-btn" data-bp-img-preset="50" data-bp-i="' + idx + '" data-img-i="' + im.index + '">50%</button>' +
                    '<button type="button" class="editor-fmt-btn" data-bp-img-preset="75" data-bp-i="' + idx + '" data-img-i="' + im.index + '">75%</button>' +
                    '<button type="button" class="editor-fmt-btn" data-bp-img-preset="100" data-bp-i="' + idx + '" data-img-i="' + im.index + '">100%</button>' +
                    '<button type="button" class="editor-fmt-btn' + (im.align === 'left' ? ' is-active' : '') + '" data-bp-img-align="left" data-bp-i="' + idx + '" data-img-i="' + im.index + '">Left</button>' +
                    '<button type="button" class="editor-fmt-btn' + (im.align === 'center' ? ' is-active' : '') + '" data-bp-img-align="center" data-bp-i="' + idx + '" data-img-i="' + im.index + '">Center</button>' +
                    '<button type="button" class="editor-fmt-btn' + (im.align === 'right' ? ' is-active' : '') + '" data-bp-img-align="right" data-bp-i="' + idx + '" data-img-i="' + im.index + '">Right</button>' +
                  '</div>' +
                '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>'
      );
    }

    function colorPickerMarkup(idx) {
      return (
        '<span class="editor-color-wrap" data-bp-color-wrap="' + idx + '">' +
          '<button type="button" class="editor-fmt-btn editor-fmt-btn--color" data-bp-color-toggle="' + idx + '" aria-expanded="false" title="Color selected text">' +
            '<span class="editor-color-a">A</span>' +
            '<span class="editor-color-caret" aria-hidden="true">&#9662;</span>' +
          '</button>' +
          '<div class="editor-color-popover" data-bp-color-popover="' + idx + '" hidden>' +
            '<div class="editor-color-popover__label">Text Color</div>' +
            '<div class="editor-color-swatches">' +
              '<button type="button" class="editor-swatch" data-bp-apply-color="coral" data-bp-i="' + idx + '" title="Burnt Coral" style="--sw:#C2410C;"></button>' +
              '<button type="button" class="editor-swatch" data-bp-apply-color="ocean" data-bp-i="' + idx + '" title="Deep Ocean" style="--sw:#054A63;"></button>' +
              '<button type="button" class="editor-swatch" data-bp-apply-color="emerald" data-bp-i="' + idx + '" title="Emerald" style="--sw:#0F766E;"></button>' +
              '<button type="button" class="editor-swatch" data-bp-apply-color="gold" data-bp-i="' + idx + '" title="Warm Gold" style="--sw:#B45309;"></button>' +
              '<button type="button" class="editor-swatch" data-bp-apply-color="indigo" data-bp-i="' + idx + '" title="Royal Indigo" style="--sw:#3730A3;"></button>' +
              '<button type="button" class="editor-swatch" data-bp-apply-color="crimson" data-bp-i="' + idx + '" title="Crimson" style="--sw:#BE123C;"></button>' +
              '<button type="button" class="editor-swatch" data-bp-apply-color="plum" data-bp-i="' + idx + '" title="Plum" style="--sw:#7E22CE;"></button>' +
              '<button type="button" class="editor-swatch" data-bp-apply-color="slate" data-bp-i="' + idx + '" title="Slate" style="--sw:#475569;"></button>' +
            '</div>' +
            '<div class="editor-color-custom">' +
              '<input type="color" class="editor-color-native" value="#0D80A3" data-bp-custom-color="' + idx + '" aria-label="Pick custom text color">' +
              '<button type="button" class="editor-color-apply" data-bp-apply-custom="' + idx + '">Apply</button>' +
              '<button type="button" class="editor-color-clear" data-bp-clear-color="' + idx + '">Clear</button>' +
            '</div>' +
          '</div>' +
        '</span>'
      );
    }

    function renderAudioChaptersEditor() {
      const chHost = document.getElementById('bk-chapters-list');
      const countPill = document.getElementById('bk-chapters-count-pill');
      if (countPill) {
        countPill.textContent = '(' + editingAudioChapters.length + (editingAudioChapters.length === 1 ? ' chapter)' : ' chapters)');
      }
      if (!chHost) return;
      if (!editingAudioChapters.length) {
        chHost.innerHTML = '<div class="qb-empty">No chapter audio added yet. Click <strong>+ Add Chapter Audio</strong> to upload <code>.mp3</code> / <code>.m4a</code> narration for specific pages.</div>';
        return;
      }

      chHost.innerHTML = editingAudioChapters.map(function (ch, idx) {
        const hasUrl = Boolean(String(ch.audio_url || '').trim());
        const resSrc = resolveBookAudioSrc(ch.audio_url);
        return (
          '<div class="bk-chapter-row" data-bch-idx="' + idx + '">' +
            '<div class="bk-chapter-row__top">' +
              '<span class="book-page-editor-card__num">Chapter ' + (idx + 1) + '</span>' +
              '<button type="button" class="qb-icon-btn qb-icon-btn--del" data-bch-del="' + idx + '" title="Remove chapter" aria-label="Remove chapter">&times;</button>' +
            '</div>' +
            '<div class="form-grid form-grid--2">' +
              '<div class="field">' +
                '<label>Chapter Number / Title</label>' +
                '<input type="text" value="' + escHtml(ch.title || '') + '" placeholder="e.g., Chapter 1 — The Surface" data-bch-title="' + idx + '">' +
              '</div>' +
              '<div class="field">' +
                '<label>Starting Page Number</label>' +
                '<input type="number" min="1" max="999" value="' + escHtml(ch.start_page || 1) + '" data-bch-page="' + idx + '">' +
              '</div>' +
            '</div>' +
            '<div class="audio-upload-box audio-upload-box--nested">' +
              '<div class="upload-pill-row">' +
                '<label class="studio-btn studio-btn--primary" style="cursor:pointer;">' +
                  '<span>' + (hasUrl ? 'Replace .mp3 / .m4a' : 'Upload .mp3 / .m4a') + '</span>' +
                  '<input type="file" accept=".mp3,.m4a,audio/mpeg,audio/mp4,audio/x-m4a" data-bch-file="' + idx + '" hidden>' +
                '</label>' +
                (hasUrl ? '<button type="button" class="studio-btn studio-btn--subtle" data-bch-clear="' + idx + '">Remove Audio</button>' : '') +
              '</div>' +
              '<input type="text" value="' + escHtml(ch.audio_url || '') + '" placeholder="/media/audio/... (auto-filled on upload)" data-bch-url="' + idx + '">' +
              (hasUrl ? '<div class="audio-preview-wrap"><audio controls preload="metadata" src="' + escHtml(resSrc) + '"></audio></div>' : '') +
            '</div>' +
          '</div>'
        );
      }).join('');
    }

        function renderSinglePageCardMarkup(pg, idx, displayPageNum, siblingIdx, siblingTotal) {
      const isImgPage = pg.page_type === 'image';
      const bkLangMode = document.getElementById('bk-lang-mode')?.value || 'bilingual';
      const tab = bkLangMode === 'en' ? 'en' : (bkLangMode === 'bn' ? 'bn' : (pg.activeTab === 'bn' ? 'bn' : 'en'));
      const val = tab === 'bn' ? (pg.content_bn || '') : (pg.content_en || '');
      const isPrev = Boolean(pg.previewMode);
      const hasPgAud = Boolean(String(pg.audio_url || '').trim());
      const resPgAud = resolveBookAudioSrc(pg.audio_url);

      const modeToggleHtml =
        '<div class="book-page-mode-row">' +
          '<span class="book-page-mode-label">Page Type:</span>' +
          '<div class="book-page-lang-tabs" role="tablist">' +
            '<button type="button" class="book-page-lang-tab' + (!isImgPage ? ' is-active' : '') + '" data-bp-mode="' + idx + '" data-mode="text">Text &amp; Inline Images</button>' +
            '<button type="button" class="book-page-lang-tab' + (isImgPage ? ' is-active' : '') + '" data-bp-mode="' + idx + '" data-mode="image">Full-Page Image (Manga / Art)</button>' +
          '</div>' +
        '</div>';

      let bodyEditorHtml = '';
      if (isImgPage) {
        const imgUrl = pg.full_image_url || '';
        const fit = pg.full_image_fit === 'contain' ? 'contain' : 'cover';
        const sc = Math.min(100, Math.max(40, Number(pg.full_image_scale) || 100));
        bodyEditorHtml =
          '<div class="bk-fullpage-editor">' +
            '<div class="bk-fullpage-preview-frame">' +
              (isSafeBookImageUrl(imgUrl)
                ? '<img src="' + escHtml(imgUrl) + '" style="width:' + sc + '%;height:' + sc + '%;object-fit:' + fit + ';" alt="Full page preview">'
                : '<div class="bk-fullpage-empty">Upload an AVIF / WebP image below to fill this entire physical book page (ideal for manga panels &amp; digital illustrations).</div>') +
            '</div>' +
            '<div class="bk-fullpage-controls">' +
              '<div class="upload-pill-row">' +
                '<button type="button" class="studio-btn studio-btn--primary" data-bp-upload-full="' + idx + '">Upload AVIF / WebP Image</button>' +
                (imgUrl ? '<button type="button" class="studio-btn studio-btn--subtle" data-bp-clear-full="' + idx + '">Remove Image</button>' : '') +
              '</div>' +
              '<input type="text" value="' + escHtml(imgUrl) + '" placeholder="Or paste .avif / .webp image URL" data-bp-full-url="' + idx + '">' +
              '<div class="bk-fullpage-resize-grid">' +
                '<label class="spacing-ctrl">' +
                  '<span class="spacing-ctrl__top"><span>Image Size on Page</span><strong data-bp-full-sc-lbl="' + idx + '">' + sc + '%</strong></span>' +
                  '<input type="range" min="40" max="100" step="5" value="' + sc + '" data-bp-full-scale="' + idx + '">' +
                '</label>' +
                '<div class="field" style="gap:0.4rem;">' +
                  '<label style="font-size:0.84rem;">Fit Style</label>' +
                  '<select data-bp-full-fit="' + idx + '">' +
                    '<option value="cover"' + (fit === 'cover' ? ' selected' : '') + '>Edge-to-Edge Fill (Manga Bleed)</option>' +
                    '<option value="contain"' + (fit === 'contain' ? ' selected' : '') + '>Fit Whole Image (No Crop)</option>' +
                  '</select>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>';
      } else {
        bodyEditorHtml =
          '<div class="editor-toolbar-bar">' +
            '<div class="editor-fmt-btns">' +
              '<button type="button" class="editor-fmt-btn" data-bp-fmt="h2" data-bp-i="' + idx + '">Heading</button>' +
              '<button type="button" class="editor-fmt-btn" data-bp-fmt="bold" data-bp-i="' + idx + '"><strong>Bold</strong></button>' +
              '<button type="button" class="editor-fmt-btn" data-bp-fmt="italic" data-bp-i="' + idx + '"><em>Italic</em></button>' +
              colorPickerMarkup(idx) +
              '<button type="button" class="editor-fmt-btn" data-bp-fmt="quote" data-bp-i="' + idx + '">&ldquo; Quote</button>' +
              '<button type="button" class="editor-fmt-btn" data-bp-fmt="ul" data-bp-i="' + idx + '">&bull; List</button>' +
              '<button type="button" class="editor-fmt-btn" data-bp-fmt="ol" data-bp-i="' + idx + '">1. List</button>' +
              '<button type="button" class="editor-fmt-btn" data-bp-fmt="indent" data-bp-i="' + idx + '">&rarr; Indent</button>' +
              '<button type="button" class="editor-fmt-btn" data-bp-fmt="outdent" data-bp-i="' + idx + '">&larr; Outdent</button>' +
              '<button type="button" class="editor-fmt-btn" data-bp-upload-inline="' + idx + '" title="Insert AVIF or WebP image between paragraphs">&#128247; Image</button>' +
            '</div>' +
            '<div class="editor-fmt-btns">' +
              '<button type="button" class="editor-fmt-btn' + (!isPrev ? ' is-active' : '') + '" data-bp-view="' + idx + '" data-view="write">Write</button>' +
              '<button type="button" class="editor-fmt-btn' + (isPrev ? ' is-active' : '') + '" data-bp-view="' + idx + '" data-view="preview">Live Preview</button>' +
            '</div>' +
          '</div>' +
          '<div class="bk-page-sheet-tray">' +
            '<div class="bk-page-sheet-frame">' +
              (isPrev
                ? '<div class="editor-preview-box book-page-preview-box">' +
                    '<div class="book-page__body book-page-preview-body' + (tab === 'bn' ? ' is-lang-bn' : '') + '">' +
                      (renderBookPageMarkdown(val) || '<p style="opacity:0.5;">Nothing written on this page yet.</p>') +
                    '</div>' +
                    '<div class="bk-page-sheet-footer">&mdash; ' + (tab === 'bn' ? toBnDigits(displayPageNum) : displayPageNum) + ' &mdash;</div>' +
                  '</div>'
                : '<textarea class="editor-textarea book-page-textarea' + (tab === 'bn' ? ' book-page-textarea--bn' : '') + '" data-bp-text="' + idx + '" data-lang="' + tab + '" placeholder="' + (tab === 'bn' ? 'এই পৃষ্ঠার বাংলা লেখা লিখুন — হুবহু মোবাইল ও কম্পিউটারের বইয়ের পৃষ্ঠার মাপে দেখাবে...' : 'Write Page ' + displayPageNum + ' here — exact 1:1 mobile & desktop book page size.') + '">' + escHtml(val) + '</textarea>' +
                  '<div class="bk-page-sheet-footer">&mdash; ' + (tab === 'bn' ? toBnDigits(displayPageNum) : displayPageNum) + ' &mdash;</div>') +
            '</div>' +
          '</div>' +
          renderInlineResizerHtml(idx, val) +
          '<div class="book-page-hint" data-bp-hint="' + idx + '">' + pageStatsHtml(val, tab) + '</div>';
      }

      const pageAudioHtml =
        '<div class="bk-page-audio-row">' +
          '<div class="bk-page-audio-row__top">' +
            '<span class="bk-page-audio-row__lbl">&#127911; Page ' + displayPageNum + ' Audio <small>(Optional &middot; .mp3 / .m4a)</small></span>' +
            '<div class="upload-pill-row">' +
              '<button type="button" class="editor-fmt-btn" data-bp-aud-upload="' + idx + '">' + (hasPgAud ? 'Replace Audio' : 'Upload .mp3 / .m4a') + '</button>' +
              (hasPgAud ? '<button type="button" class="editor-fmt-btn" data-bp-aud-clear="' + idx + '">Remove</button>' : '') +
            '</div>' +
          '</div>' +
          (hasPgAud
            ? '<div class="audio-preview-wrap" style="margin-top:0.45rem;"><audio controls preload="metadata" src="' + escHtml(resPgAud) + '"></audio></div>'
            : '') +
        '</div>';

      return (
        '<div class="book-page-editor-card" data-bp-idx="' + idx + '">' +
          '<div class="book-page-editor-card__top">' +
            '<span class="book-page-editor-card__num">Page ' + displayPageNum + '</span>' +
            (function () {
              const isPremEd = document.getElementById('bk-access-type')?.value === 'premium';
              if (!isPremEd) return '';
              const prevLim = Math.max(1, parseInt(document.getElementById('bk-preview-pages')?.value, 10) || 2);
              return idx < prevLim
                ? '<span class="bk-preview-pill bk-preview-pill--free">Free Preview</span>'
                : '<span class="bk-preview-pill bk-preview-pill--paid">Paid</span>';
            })() +
            (!isImgPage
              ? (bkLangMode === 'bilingual'
                  ? '<div class="book-page-lang-tabs" role="tablist">' +
                      '<button type="button" class="book-page-lang-tab' + (tab === 'en' ? ' is-active' : '') + '" data-bp-tab="' + idx + '" data-lang="en">English</button>' +
                      '<button type="button" class="book-page-lang-tab' + (tab === 'bn' ? ' is-active' : '') + '" data-bp-tab="' + idx + '" data-lang="bn">বাংলা</button>' +
                    '</div>'
                  : '<span class="studio-subpanel__pill">' + (bkLangMode === 'bn' ? 'বাংলা Only' : 'English Only') + '</span>')
              : '<span class="studio-subpanel__pill">Full-Page Art</span>') +
            '<div class="book-page-editor-card__tools">' +
              (siblingIdx > 0 ? '<button type="button" class="qb-icon-btn" data-bp-move="' + idx + '" data-dir="-1" title="Move Page Up" aria-label="Move Page Up">&uarr;</button>' : '') +
              (siblingIdx < siblingTotal - 1 ? '<button type="button" class="qb-icon-btn" data-bp-move="' + idx + '" data-dir="1" title="Move Page Down" aria-label="Move Page Down">&darr;</button>' : '') +
              '<button type="button" class="qb-icon-btn qb-icon-btn--del" data-bp-del="' + idx + '" title="Delete Page" aria-label="Delete Page">&times;</button>' +
            '</div>' +
          '</div>' +
          modeToggleHtml +
          bodyEditorHtml +
          pageAudioHtml +
        '</div>'
      );
    }

    function renderFlowChapterCardMarkup(ch, idx, total) {
      const bkLm = document.getElementById('bk-lang-mode')?.value || 'bilingual';
      const tab = bkLm === 'en' ? 'en' : (bkLm === 'bn' ? 'bn' : (ch.activeTab === 'bn' ? 'bn' : 'en'));
      const val = tab === 'bn' ? (ch.content_bn || '') : (ch.content_en || '');
      const titleVal = tab === 'bn' ? (ch.title_bn || '') : (ch.title_en || '');
      const isPrev = Boolean(ch.previewMode);
      const hasAud = Boolean(String(ch.audio_url || '').trim());
      const resAud = resolveBookAudioSrc(ch.audio_url);
      const st = computeBookPageStats(val);

      return (
        '<div class="book-page-editor-card bk-flow-chapter-card" data-flow-ch-idx="' + idx + '">' +
          '<div class="book-page-editor-card__head">' +
            '<span class="book-page-editor-card__num">Chapter ' + (idx + 1) + '</span>' +
            (bkLm === 'bilingual'
              ? '<div class="book-page-lang-tabs" role="tablist">' +
                  '<button type="button" class="book-page-lang-tab' + (tab === 'en' ? ' is-active' : '') + '" data-fch-tab="' + idx + '" data-lang="en">English</button>' +
                  '<button type="button" class="book-page-lang-tab' + (tab === 'bn' ? ' is-active' : '') + '" data-fch-tab="' + idx + '" data-lang="bn">বাংলা</button>' +
                '</div>'
              : '<span class="studio-subpanel__pill">' + (bkLm === 'bn' ? 'বাংলা Only' : 'English Only') + '</span>') +
            '<div class="book-page-editor-card__tools">' +
              (idx > 0 ? '<button type="button" class="qb-icon-btn" data-fch-move="' + idx + '" data-dir="-1" title="Move Chapter Up" aria-label="Move Chapter Up">&uarr;</button>' : '') +
              (idx < total - 1 ? '<button type="button" class="qb-icon-btn" data-fch-move="' + idx + '" data-dir="1" title="Move Chapter Down" aria-label="Move Chapter Down">&darr;</button>' : '') +
              '<button type="button" class="qb-icon-btn qb-icon-btn--del" data-fch-del="' + idx + '" title="Delete Chapter" aria-label="Delete Chapter">&times;</button>' +
            '</div>' +
          '</div>' +

          '<div class="field" style="margin-bottom:0.75rem;">' +
            '<label style="font-size:0.84rem;">Chapter Title (' + (tab === 'bn' ? 'বাংলা' : 'English') + ')</label>' +
            '<input type="text" class="' + (tab === 'bn' ? 'book-page-textarea--bn' : '') + '" data-fch-title="' + idx + '" data-lang="' + tab + '" value="' + escHtml(titleVal) + '" placeholder="' + (tab === 'bn' ? 'যেমন: অধ্যায় ১ — সূচনা' : 'e.g., Chapter 1 — The Beginning') + '">' +
          '</div>' +

          '<div class="editor-toolbar-bar">' +
            '<div class="editor-fmt-btns">' +
              '<button type="button" class="editor-fmt-btn" data-fch-fmt="h2" data-fch-i="' + idx + '">Heading</button>' +
              '<button type="button" class="editor-fmt-btn" data-fch-fmt="h3" data-fch-i="' + idx + '">Subheading</button>' +
              '<button type="button" class="editor-fmt-btn" data-fch-fmt="bold" data-fch-i="' + idx + '"><strong>Bold</strong></button>' +
              '<button type="button" class="editor-fmt-btn" data-fch-fmt="italic" data-fch-i="' + idx + '"><em>Italic</em></button>' +
              '<button type="button" class="editor-fmt-btn" data-fch-fmt="quote" data-fch-i="' + idx + '">&ldquo; Quote</button>' +
              '<button type="button" class="editor-fmt-btn" data-fch-fmt="ul" data-fch-i="' + idx + '">&bull; List</button>' +
              '<button type="button" class="editor-fmt-btn" data-fch-fmt="ol" data-fch-i="' + idx + '">1. List</button>' +
              '<button type="button" class="editor-fmt-btn" data-fch-fmt="table" data-fch-i="' + idx + '">Table</button>' +
              '<button type="button" class="editor-fmt-btn" data-fch-fmt="footnote" data-fch-i="' + idx + '">Footnote</button>' +
              '<button type="button" class="editor-fmt-btn" data-fch-upload-img="' + idx + '" title="Insert AVIF or WebP image anywhere inside chapter">&#128247; Image</button>' +
            '</div>' +
            '<div class="editor-fmt-btns">' +
              '<button type="button" class="editor-fmt-btn' + (!isPrev ? ' is-active' : '') + '" data-fch-view="' + idx + '" data-view="write">Write</button>' +
              '<button type="button" class="editor-fmt-btn' + (isPrev ? ' is-active' : '') + '" data-fch-view="' + idx + '" data-view="preview">Live Preview</button>' +
            '</div>' +
          '</div>' +

          (isPrev
            ? '<div class="editor-preview-box bk-flow-preview-box">' +
                '<div class="book-page__body book-page-preview-body' + (tab === 'bn' ? ' is-lang-bn' : '') + '">' +
                  (renderBookPageMarkdown(val) || '<p style="opacity:0.5;">Nothing written in this chapter yet.</p>') +
                '</div>' +
              '</div>'
            : '<textarea class="editor-textarea bk-flow-textarea' + (tab === 'bn' ? ' book-page-textarea--bn' : '') + '" rows="12" data-fch-text="' + idx + '" data-lang="' + tab + '" placeholder="' + (tab === 'bn' ? 'এই অধ্যায়ের সম্পূর্ণ লেখা এখানে লিখুন বা পেস্ট করুন (ছবি, কোটেশন, টেবিল, লিস্ট ও ফুটনোটসহ)...' : 'Write or paste the complete chapter here — headings, images, quotes, tables, lists & footnotes are auto-paginated cleanly for desktop & mobile...') + '">' + escHtml(val) + '</textarea>') +

          '<div class="book-page-hint" data-fch-hint="' + idx + '">' +
            '<span><strong>' + st.words + '</strong> words &middot; <strong>' + st.paragraphs + '</strong> paragraphs</span>' +
            '<span class="book-page-fit">Auto-paginated on Desktop &amp; Mobile</span>' +
          '</div>' +

          '<div class="bk-page-audio-row">' +
            '<div class="bk-page-audio-row__top">' +
              '<span class="bk-page-audio-row__lbl">Chapter ' + (idx + 1) + ' Audio <span class="studio-subpanel__opt">(Optional &middot; .mp3 / .m4a)</span></span>' +
              '<div class="bk-page-audio-row__btns">' +
                '<button type="button" class="studio-btn studio-btn--subtle" style="padding:0.32rem 0.72rem;font-size:0.78rem;" data-fch-aud-upload="' + idx + '">' + (hasAud ? 'Replace Audio' : 'Upload Audio') + '</button>' +
                (hasAud ? '<button type="button" class="studio-btn studio-btn--subtle" style="padding:0.32rem 0.72rem;font-size:0.78rem;color:#B43B06;" data-fch-aud-del="' + idx + '">Remove</button>' : '') +
              '</div>' +
            '</div>' +
            (hasAud ? '<div class="audio-preview-wrap" style="margin-top:0.45rem;"><audio controls preload="metadata" src="' + escHtml(resAud) + '"></audio></div>' : '') +
          '</div>' +
        '</div>'
      );
    }

    function renderPagesEditor() {
      if (!pagesHost) return;
      syncOrgModeUI();
      const countLbl = document.getElementById('book-pages-count-label');

      if (editingOrgMode === 'flow-chapters') {
        if (!editingFlowChapters.length) {
          editingFlowChapters = [makeBlankFlowChapter(1)];
        }
        if (countLbl) {
          countLbl.textContent = '(' + editingFlowChapters.length + (editingFlowChapters.length === 1 ? ' chapter · Auto-Paginated)' : ' chapters · Auto-Paginated)');
        }
        pagesHost.innerHTML = editingFlowChapters.map(function (ch, idx) {
          return renderFlowChapterCardMarkup(ch, idx, editingFlowChapters.length);
        }).join('');
        const curFmtFlow = readBookEditorFormatting();
        pagesHost.querySelectorAll('.book-page-preview-body').forEach(el => {
          applyBookFormattingVars(el, curFmtFlow);
          el.querySelectorAll('img[data-lazy-src]').forEach(img => {
            img.src = img.getAttribute('data-lazy-src');
            img.removeAttribute('data-lazy-src');
          });
        });
        return;
      }

      if (editingChaptersMode) {
        if (!editingChapterBlocks.length) {
          editingChapterBlocks.push({ id: makeChapterId(), title: 'Chapter 1: The Beginning' });
        }
        const layout = computeChaptersLayout();
        if (countLbl) {
          countLbl.textContent = '(' + editingChapterBlocks.length + (editingChapterBlocks.length === 1 ? ' chapter' : ' chapters') + ' · ' + editingPages.length + (editingPages.length === 1 ? ' page' : ' pages') + ' + Page 1 TOC)';
        }

        let runningFlatIdx = 0;
        pagesHost.innerHTML = editingChapterBlocks.map(function (ch, cIdx) {
          const chMeta = layout.chapters[cIdx] || { start_page: 2, pageCount: 0 };
          const chPages = editingPages.filter(p => p.chapter_id === ch.id);
          const cardsHtml = chPages.length
            ? chPages.map(function (pg, localIdx) {
                const flatIdx = runningFlatIdx++;
                const realPageNum = flatIdx + 2;
                return renderSinglePageCardMarkup(pg, flatIdx, realPageNum, localIdx, chPages.length);
              }).join('')
            : '<div class="qb-empty">No pages in this chapter yet. Click <strong>+ Add Page to This Chapter</strong> below.</div>';

          return (
            '<div class="bk-chapter-block" data-chblk-id="' + escHtml(ch.id) + '" data-chblk-idx="' + cIdx + '">' +
              '<div class="bk-chapter-block__head">' +
                '<div class="bk-chapter-block__title-row">' +
                  '<span class="bk-chapter-block__badge">Chapter ' + (cIdx + 1) + '</span>' +
                  '<span class="bk-chapter-block__start">Starts on Page ' + chMeta.start_page + '</span>' +
                  '<span class="bk-chapter-block__count">' + chPages.length + (chPages.length === 1 ? ' page' : ' pages') + '</span>' +
                '</div>' +
                '<div class="book-page-editor-card__tools">' +
                  (cIdx > 0 ? '<button type="button" class="qb-icon-btn" data-chblk-move="' + cIdx + '" data-dir="-1" title="Move Chapter Up" aria-label="Move Chapter Up">&uarr;</button>' : '') +
                  (cIdx < editingChapterBlocks.length - 1 ? '<button type="button" class="qb-icon-btn" data-chblk-move="' + cIdx + '" data-dir="1" title="Move Chapter Down" aria-label="Move Chapter Down">&darr;</button>' : '') +
                  '<button type="button" class="qb-icon-btn qb-icon-btn--del" data-chblk-del="' + cIdx + '" title="Delete Chapter" aria-label="Delete Chapter">&times;</button>' +
                '</div>' +
              '</div>' +
              '<div class="field">' +
                '<label>Chapter Title / Name</label>' +
                '<input type="text" value="' + escHtml(ch.title || '') + '" placeholder="e.g., Chapter ' + (cIdx + 1) + ': The Beginning" data-chblk-title="' + cIdx + '">' +
              '</div>' +
              '<div class="bk-chapter-block__pages">' + cardsHtml + '</div>' +
              '<div class="bk-chapter-block__foot">' +
                '<div class="bk-chapter-add-group">' +
                  '<select class="bk-chapter-add-qty" data-chblk-qty="' + escHtml(ch.id) + '" aria-label="Number of pages to add">' +
                    '<option value="1">1 page</option>' +
                    '<option value="2">2 pages</option>' +
                    '<option value="3">3 pages</option>' +
                    '<option value="5">5 pages</option>' +
                    '<option value="10">10 pages</option>' +
                  '</select>' +
                  '<button type="button" class="studio-btn studio-btn--primary" data-chblk-add-page="' + escHtml(ch.id) + '">+ Add Page to This Chapter</button>' +
                '</div>' +
                '<button type="button" class="studio-btn studio-btn--subtle" data-chblk-bulk="' + escHtml(ch.id) + '">&#128247; Bulk Upload Images</button>' +
              '</div>' +
            '</div>'
          );
        }).join('');
      } else {
        if (countLbl) {
          countLbl.textContent = '(' + editingPages.length + (editingPages.length === 1 ? ' manual page)' : ' manual pages)');
        }
        if (!editingPages.length) {
          pagesHost.innerHTML = '<div class="qb-empty">No pages yet. Click <strong>+ Add Page</strong> to start writing Page 1 manually.</div>';
          return;
        }
        pagesHost.innerHTML = editingPages.map(function (pg, idx) {
          return renderSinglePageCardMarkup(pg, idx, idx + 1, idx, editingPages.length);
        }).join('');
      }

      const curFmt = readBookEditorFormatting();
      pagesHost.querySelectorAll('.book-page-preview-body').forEach(el => {
        applyBookFormattingVars(el, curFmt);
        el.querySelectorAll('img[data-lazy-src]').forEach(img => {
          img.src = img.getAttribute('data-lazy-src');
          img.removeAttribute('data-lazy-src');
        });
      });
    }

    function updateBookCoverPreview() {
      const prev = document.getElementById('bk-cover-preview');
      const st = document.getElementById('bk-cover-status');
      if (prev) prev.src = currentCoverUrl || DEFAULT_COVER;
      if (st) st.textContent = currentCoverUrl
        ? ('Cover: ' + (currentCoverUrl.startsWith('data:') ? 'AVIF/WebP preview image attached' : currentCoverUrl))
        : 'Upload Front Cover (.avif or .webp only — PNG & JPG are blocked for fast performance).';

      const cTitle = (document.getElementById('bk-cover-title')?.value || '').trim();
      const cSub = (document.getElementById('bk-cover-subtitle')?.value || '').trim();
      const cAuth = (document.getElementById('bk-cover-author')?.value || '').trim();
      const hasAny = Boolean(cTitle || cSub || cAuth);

      const washEl = document.getElementById('bk-cover-prev-wash');
      const printEl = document.getElementById('bk-cover-prev-print');
      if (washEl) washEl.hidden = !hasAny;
      if (printEl) printEl.hidden = !hasAny;
      const tEl = document.getElementById('bk-cover-prev-title');
      const sEl = document.getElementById('bk-cover-prev-sub');
      const aEl = document.getElementById('bk-cover-prev-author');
      if (tEl) tEl.textContent = cTitle;
      if (sEl) sEl.textContent = cSub;
      if (aEl) aEl.textContent = cAuth;
    }

    function updateBookBackCoverPreview() {
      const urlVal = (document.getElementById('bk-back-cover-url')?.value || currentBackCoverUrl || '').trim();
      const hasBack = Boolean(urlVal && isSafeBookImageUrl(urlVal));
      const imgEl = document.getElementById('bk-back-cover-preview');
      const phEl = document.getElementById('bk-back-cover-placeholder');
      const remBtn = document.getElementById('bk-back-cover-reset');
      const lblEl = document.getElementById('bk-back-cover-upload-lbl');
      if (imgEl) {
        if (hasBack) {
          imgEl.src = urlVal;
          imgEl.hidden = false;
        } else {
          imgEl.removeAttribute('src');
          imgEl.hidden = true;
        }
      }
      if (phEl) phEl.hidden = hasBack;
      if (remBtn) remBtn.hidden = !hasBack;
      if (lblEl) lblEl.textContent = hasBack ? 'Replace Back Cover' : 'Upload Back Cover';
    }

    function showBooksList() {
      if (editorWrap) editorWrap.hidden = true;
      if (listWrap) { listWrap.hidden = false; if (typeof window.duburiAnimateIn === 'function') window.duburiAnimateIn(listWrap); }
    }

    async function openBookEditor(bookSummary) {
      cleanupUnsavedBookUploads();
      if (listWrap) listWrap.hidden = true;
      if (editorWrap) { editorWrap.hidden = false; if (typeof window.duburiAnimateIn === 'function') window.duburiAnimateIn(editorWrap); }

      const heading = document.getElementById('book-editor-heading');
      if (bookSummary && bookSummary.id) {
        if (heading) heading.textContent = 'Edit Book & Manual Pages';
        const full = await apiGetBook(bookSummary.id, true);
        const b = (full && full.book) ? full.book : bookSummary;
        const pgs = (full && Array.isArray(full.pages)) ? full.pages : [];
        const loadedFlowChs = (full && Array.isArray(full.book_chapters)) ? full.book_chapters : [];
        editingBookId = b.id;
        currentCoverUrl = b.cover_url || '';
        document.getElementById('bk-id').value = b.id;
        document.getElementById('bk-slug').value = b.slug || '';
        document.getElementById('bk-title-en').value = b.title_en || '';
        document.getElementById('bk-title-bn').value = b.title_bn || '';
        const lmSel = document.getElementById('bk-lang-mode');
        if (lmSel) {
          const savedLm = String(b.language_mode || '').toLowerCase();
          if (['en', 'bn', 'bilingual'].includes(savedLm)) {
            lmSel.value = savedLm;
          } else {
            const pEnEd = pgs.some(p => p && p.page_type !== 'image' && String(p.content_en || '').trim()) || loadedFlowChs.some(c => String(c.content_en || '').trim());
            const pBnEd = pgs.some(p => p && p.page_type !== 'image' && String(p.content_bn || '').trim()) || loadedFlowChs.some(c => String(c.content_bn || '').trim());
            if (pEnEd || pBnEd) {
              lmSel.value = (pEnEd && pBnEd) ? 'bilingual' : (pBnEd ? 'bn' : 'en');
            } else {
              const tEnE = String(b.title_en || '').trim();
              const tBnE = String(b.title_bn || '').trim();
              const isDup = Boolean(tEnE && tBnE && tEnE === tBnE && /[\u0980-\u09FF]/.test(tEnE));
              lmSel.value = (tEnE && !isDup && tBnE) ? 'bilingual' : (tBnE ? 'bn' : 'en');
            }
          }
        }
        syncBookLangModeUI();
        populateBookCategorySelect(b.category || 'Reflections');
        document.getElementById('bk-author-en').value = b.author_en || 'Duburi';
        document.getElementById('bk-author-bn').value = b.author_bn || '';
        document.getElementById('bk-cover-url').value = b.cover_url || '';
        const cpEdit = resolveCoverPrint(b);
        const ctIn = document.getElementById('bk-cover-title');
        const csIn = document.getElementById('bk-cover-subtitle');
        const caIn = document.getElementById('bk-cover-author');
        if (ctIn) ctIn.value = cpEdit.title;
        if (csIn) csIn.value = cpEdit.subtitle;
        if (caIn) caIn.value = cpEdit.author;
        document.getElementById('bk-status').value = b.status === 'draft' ? 'draft' : 'published';
        const bkFeatEl = document.getElementById('bk-featured-toggle');
        if (bkFeatEl) bkFeatEl.checked = b.featured !== false;
        const atSel = document.getElementById('bk-access-type');
        const prIn = document.getElementById('bk-price');
        const prUsdIn = document.getElementById('bk-price-usd');
        const prFld = document.getElementById('bk-price-field');
        const cdPill = document.getElementById('bk-product-code-pill');
        const prevIn = document.getElementById('bk-preview-pages');
        const prevFld = document.getElementById('bk-preview-pages-field');
        if (atSel) atSel.value = b.access_type === 'premium' ? 'premium' : 'free';
        if (prIn) prIn.value = b.price || '';
        if (prUsdIn) prUsdIn.value = b.price_usd || '';
        if (prFld) prFld.hidden = b.access_type !== 'premium';
        if (prevIn) prevIn.value = String(Math.max(1, parseInt(b.preview_pages, 10) || 2));
        if (prevFld) prevFld.hidden = b.access_type !== 'premium';
        if (cdPill) cdPill.textContent = b.product_code || 'Auto Code';
        bkAccessLevel = b.access_level === 'private' ? 'private' : 'members';
        bkAllowedUsers = normalizeBookAllowedUsers(b.allowed_users);
        bkAccessSearch = '';
        if (document.getElementById('bk-access-user-search')) document.getElementById('bk-access-user-search').value = '';
        syncBookAccessUI();
        setBookSpacingInputs(b.formatting || null);
        const spPanel = document.getElementById('bk-spacing-panel');
        if (spPanel) spPanel.open = Boolean(sanitizeBookFormatting(b.formatting));

        editingAudioChapters = Array.isArray(b.audio_chapters)
          ? b.audio_chapters.map((c, i) => ({
              id: c.id || ('ch-' + (i + 1)),
              title: c.title || ('Chapter ' + (i + 1)),
              start_page: Math.max(1, parseInt(c.start_page, 10) || 1),
              audio_url: c.audio_url || ''
            }))
          : [];
        const savedChs = (Array.isArray(b.chapters) ? b.chapters : []).filter(c => c && String(c.title || '').trim());
        if (loadedFlowChs.length > 0) {
          editingOrgMode = 'flow-chapters';
          editingChaptersMode = false;
          editingChapterBlocks = [];
          editingFlowChapters = loadedFlowChs.map((c, i) => ({
            id: c.id || '',
            title_en: c.title_en || '',
            title_bn: c.title_bn || '',
            content_en: c.content_en || '',
            content_bn: c.content_bn || '',
            audio_url: c.audio_url || '',
            activeTab: (lmSel && lmSel.value === 'bn') ? 'bn' : 'en',
            previewMode: false
          }));
          editingPages = [makeBlankPageObj('')];
        } else {
          editingChaptersMode = savedChs.length > 0;
          editingOrgMode = editingChaptersMode ? 'chapters' : 'flat';
          editingFlowChapters = [makeBlankFlowChapter(1)];
          editingChapterBlocks = editingChaptersMode
            ? savedChs.map((c, i) => ({ id: c.id || ('chap-' + (i + 1)), title: c.title }))
            : [];

          editingPages = pgs.length
            ? pgs.map((p, idx) => {
                let chId = String(p.chapter_id || '').trim();
                if (editingChaptersMode && !chId) {
                  const absPage = idx + 2;
                  let matched = editingChapterBlocks[0].id;
                  savedChs.forEach((sc, si) => {
                    if (absPage >= (parseInt(sc.start_page, 10) || 2)) matched = editingChapterBlocks[si].id;
                  });
                  chId = matched;
                }
                return {
                  id: p.id || '',
                  page_type: p.page_type === 'image' ? 'image' : 'text',
                  content_en: p.content_en || '',
                  content_bn: p.content_bn || '',
                  full_image_url: p.full_image_url || '',
                  full_image_fit: p.full_image_fit === 'contain' ? 'contain' : 'cover',
                  full_image_scale: Number(p.full_image_scale) || 100,
                  chapter_id: chId,
                  audio_url: p.audio_url || '',
                  activeTab: (lmSel && lmSel.value === 'bn') ? 'bn' : 'en',
                  previewMode: false
                };
              })
            : [makeBlankPageObj(editingChaptersMode && editingChapterBlocks[0] ? editingChapterBlocks[0].id : '')];
        }
      } else {
        if (heading) heading.textContent = 'Create New Book';
        editingBookId = null;
        currentCoverUrl = '';
        if (editorForm) editorForm.reset();
        document.getElementById('bk-id').value = '';
        document.getElementById('bk-slug').value = '';
        populateBookCategorySelect(readBookCategories()[0] || 'Reflections');
        const lmNew = document.getElementById('bk-lang-mode');
        if (lmNew) lmNew.value = 'bilingual';
        syncBookLangModeUI();
        document.getElementById('bk-author-en').value = 'Duburi';
        const ctInN = document.getElementById('bk-cover-title');
        const csInN = document.getElementById('bk-cover-subtitle');
        const caInN = document.getElementById('bk-cover-author');
        if (ctInN) ctInN.value = '';
        if (csInN) csInN.value = '';
        if (caInN) caInN.value = '';
        document.getElementById('bk-status').value = 'published';
        const bkFeatNew = document.getElementById('bk-featured-toggle');
        if (bkFeatNew) bkFeatNew.checked = true;
        const atSel = document.getElementById('bk-access-type');
        const prIn = document.getElementById('bk-price');
        const prUsdIn = document.getElementById('bk-price-usd');
        const prFld = document.getElementById('bk-price-field');
        const cdPill = document.getElementById('bk-product-code-pill');
        const prevIn = document.getElementById('bk-preview-pages');
        const prevFld = document.getElementById('bk-preview-pages-field');
        if (atSel) atSel.value = 'free';
        if (prIn) prIn.value = '';
        if (prUsdIn) prUsdIn.value = '';
        if (prFld) prFld.hidden = true;
        if (prevIn) prevIn.value = '2';
        if (prevFld) prevFld.hidden = true;
        if (cdPill) cdPill.textContent = 'Auto Code';
        bkAccessLevel = 'members';
        bkAllowedUsers = [];
        bkAccessSearch = '';
        if (document.getElementById('bk-access-user-search')) document.getElementById('bk-access-user-search').value = '';
        syncBookAccessUI();
        setBookSpacingInputs(null);
        const spPanel = document.getElementById('bk-spacing-panel');
        if (spPanel) spPanel.open = false;
        editingAudioChapters = [];
        editingOrgMode = 'flow-chapters';
        editingChaptersMode = false;
        editingChapterBlocks = [];
        editingFlowChapters = [makeBlankFlowChapter(1)];
        editingPages = [makeBlankPageObj('')];
      }

      updateBookCoverPreview();
      updateBookBackCoverPreview();
      renderPagesEditor();
      renderAudioChaptersEditor();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function renderBooksList() {
      if (navCountEl) navCountEl.textContent = String(books.length);
      const feedBookCnt = document.getElementById('feed-stat-books');
      if (feedBookCnt) feedBookCnt.textContent = String(books.length);
      window.dispatchEvent(new CustomEvent('duburi:admin-counts-updated'));
      if (!listHost) return;
      if (!books.length) {
        listHost.innerHTML = '<div class="admin-empty"><p>No books yet. Click <strong>+ New Book</strong> to create your first physical book.</p></div>';
        return;
      }

      updateBookHomeFeaturedSummary();
      listHost.innerHTML = books.map(function (b) {
        const cover = b.cover_url || DEFAULT_COVER;
        const pCount = Number(b.page_count || (Array.isArray(b.pages) ? b.pages.length : 0));
        const isPub = b.status !== 'draft';
        const isFeat = b.featured !== false;
        const unitTxt = (Number(b.chapter_count) > 0 && pCount === 0)
          ? (Number(b.chapter_count) + (Number(b.chapter_count) === 1 ? ' chapter' : ' chapters'))
          : (pCount + (pCount === 1 ? ' page' : ' pages'));
        const readsTxt = (Number(b.read_count) || 0) + ((Number(b.read_count) || 0) === 1 ? ' read' : ' reads');
        return (
          '<article class="book-admin-card book-admin-card--book">' +
            '<div class="book-admin-card__main">' +
              '<div class="book-admin-card__thumb"><img src="' + escHtml(cover) + '" loading="lazy" decoding="async" alt=""></div>' +
              '<div class="book-admin-card__body">' +
                '<div class="book-admin-card__tags">' +
                  '<span class="eco-tag ' + (isPub ? 'eco-tag--live' : 'eco-tag--info') + '">' + (isPub ? 'Published' : 'Draft') + '</span>' +
                  (b.access_type === 'premium' ? '<span class="eco-tag eco-tag--prem">' + (b.price ? escHtml(b.price) : 'Premium') + '</span>' : '<span class="eco-tag eco-tag--free">Free</span>') +
                  (b.product_code ? '<span class="eco-tag eco-tag--info">' + escHtml(b.product_code) + '</span>' : '') +
                  (isPrivateBook(b) ? '<span class="eco-tag eco-tag--live">&#128274; ' + normalizeBookAllowedUsers(b.allowed_users).length + '</span>' : '') +
                '</div>' +
                '<h3 class="book-admin-card__title">' + escHtml(b.title_en || b.title_bn) + '</h3>' +
                (b.title_bn && b.title_bn !== (b.title_en || '') ? '<p class="book-admin-card__bn">' + escHtml(b.title_bn) + '</p>' : '') +
                '<div class="book-admin-card__stats">' +
                  '<span>' + escHtml(b.category || 'Reflections') + '</span>' +
                  '<span>&middot;</span>' +
                  '<span>' + escHtml(unitTxt) + '</span>' +
                  '<span>&middot;</span>' +
                  '<span>' + escHtml(readsTxt) + '</span>' +
                '</div>' +
                '<div class="book-admin-card__author">By <strong>' + escHtml(b.author_en || 'Duburi') + '</strong></div>' +
              '</div>' +
            '</div>' +
            '<div class="book-admin-card__actions">' +
              '<button type="button" class="bac-btn bac-btn--primary" data-bk-edit="' + escHtml(b.id) + '">Edit Pages</button>' +
              '<a href="book.html?slug=' + encodeURIComponent(b.slug) + '" class="bac-btn bac-btn--glass">Reader &#8599;</a>' +
              '<button type="button" class="bac-icon-btn' + (isFeat ? ' is-featured' : '') + '" data-bk-feat="' + escHtml(b.id) + '" aria-pressed="' + isFeat + '" title="' + (isFeat ? 'Remove from Homepage Featured Books' : 'Feature on Homepage') + '">' + (isFeat ? '&#9733;' : '&#9734;') + '</button>' +
              '<button type="button" class="bac-icon-btn' + (isPrivateBook(b) ? ' is-featured' : '') + '" data-bk-access="' + escHtml(b.id) + '" title="' + (isPrivateBook(b) ? ('Private (' + normalizeBookAllowedUsers(b.allowed_users).length + ' users) — Manage Access') : 'Members Only — Manage Private Access') + '" aria-label="Manage book user access"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></button>' +
              '<button type="button" class="bac-icon-btn bac-icon-btn--danger" data-bk-del="' + escHtml(b.id) + '" aria-label="Delete book" title="Delete book">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>' +
              '</button>' +
            '</div>' +
          '</article>'
        );
      }).join('');
    }

    function updateBookHomeFeaturedSummary() {
      const st = readBookHomeSettings();
      const dIn = document.getElementById('home-books-desktop');
      const mIn = document.getElementById('home-books-mobile');
      if (dIn) dIn.value = String(st.homeFeaturedBooksDesktop);
      if (mIn) mIn.value = String(st.homeFeaturedBooksMobile);
      const sumEl = document.getElementById('home-featured-books-summary');
      if (!sumEl) return;
      const featPub = books.filter(b => b.status !== 'draft' && b.featured !== false).length;
      if (st.homeFeaturedBooksDesktop === 0 && st.homeFeaturedBooksMobile === 0) {
        sumEl.textContent = 'Hidden on both Desktop & Mobile Homepage (set > 0 to display).';
      } else {
        const sD = Math.min(featPub, st.homeFeaturedBooksDesktop);
        const sM = Math.min(featPub, st.homeFeaturedBooksMobile);
        sumEl.textContent = featPub + ' featured book' + (featPub === 1 ? '' : 's') + ' · Showing ' + sD + ' on Desktop & ' + sM + ' on Mobile (0 hides).';
      }
    }

    const bkDeskIn = document.getElementById('home-books-desktop');
    const bkMobIn = document.getElementById('home-books-mobile');
    const applyBkDesk = function (val) {
      const n = parseInt(val, 10);
      const clamped = Number.isFinite(n) ? Math.max(0, Math.min(12, n)) : 3;
      saveBookHomeSettings({ homeFeaturedBooksDesktop: clamped });
      updateBookHomeFeaturedSummary();
      showToast(clamped === 0 ? 'Featured Books hidden on Desktop Homepage.' : ('Desktop Homepage will show up to ' + clamped + ' featured book' + (clamped === 1 ? '' : 's') + '.'));
    };
    const applyBkMob = function (val) {
      const n = parseInt(val, 10);
      const clamped = Number.isFinite(n) ? Math.max(0, Math.min(12, n)) : 2;
      saveBookHomeSettings({ homeFeaturedBooksMobile: clamped });
      updateBookHomeFeaturedSummary();
      showToast(clamped === 0 ? 'Featured Books hidden on Mobile Homepage.' : ('Mobile Homepage will show up to ' + clamped + ' featured book' + (clamped === 1 ? '' : 's') + '.'));
    };
    if (bkDeskIn) bkDeskIn.addEventListener('change', function () { applyBkDesk(bkDeskIn.value); });
    document.getElementById('home-books-desk-dec')?.addEventListener('click', function () { const cur = parseInt(bkDeskIn?.value, 10); applyBkDesk((Number.isFinite(cur) ? cur : 3) - 1); });
    document.getElementById('home-books-desk-inc')?.addEventListener('click', function () { const cur = parseInt(bkDeskIn?.value, 10); applyBkDesk((Number.isFinite(cur) ? cur : 3) + 1); });
    if (bkMobIn) bkMobIn.addEventListener('change', function () { applyBkMob(bkMobIn.value); });
    document.getElementById('home-books-mob-dec')?.addEventListener('click', function () { const cur = parseInt(bkMobIn?.value, 10); applyBkMob((Number.isFinite(cur) ? cur : 2) - 1); });
    document.getElementById('home-books-mob-inc')?.addEventListener('click', function () { const cur = parseInt(bkMobIn?.value, 10); applyBkMob((Number.isFinite(cur) ? cur : 2) + 1); });

        async function refreshBooks() {
      const res = await apiListBooks(true);
      books = res.books || [];
      renderBooksList();
    }

    // Bind Controls
    document.getElementById('admin-new-book-btn')?.addEventListener('click', function () {
      openBookEditor(null);
    });
    document.getElementById('bk-cancel-btn')?.addEventListener('click', function () { cleanupUnsavedBookUploads(); showBooksList(); });

    function appendNewFlowChapterAndFocus() {
      const nextNum = editingFlowChapters.length + 1;
      const lmCur = document.getElementById('bk-lang-mode')?.value || 'bilingual';
      const ch = makeBlankFlowChapter(nextNum);
      if (lmCur === 'bn') { ch.title_en = ''; ch.title_bn = 'অধ্যায় ' + toBnDigits(nextNum); ch.activeTab = 'bn'; }
      editingFlowChapters.push(ch);
      renderPagesEditor();
      const lastCard = pagesHost?.querySelector('[data-flow-ch-idx="' + (editingFlowChapters.length - 1) + '"]');
      if (lastCard) lastCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const lastIn = pagesHost?.querySelector('[data-fch-title="' + (editingFlowChapters.length - 1) + '"]');
      if (lastIn) { lastIn.focus(); lastIn.select(); }
    }

    function appendNewBookPageAndFocus() {
      if (editingOrgMode === 'flow-chapters') {
        appendNewFlowChapterAndFocus();
        return;
      }
      const lastChId = editingChaptersMode && editingChapterBlocks.length
        ? editingChapterBlocks[editingChapterBlocks.length - 1].id
        : '';
      editingPages.push({ id: '', chapter_id: lastChId, page_type: 'text', content_en: '', content_bn: '', full_image_url: '', full_image_fit: 'cover', full_image_scale: 100, activeTab: 'en', previewMode: false });
      renderPagesEditor();
      const lastCard = pagesHost?.querySelector('[data-bp-idx="' + (editingPages.length - 1) + '"]');
      if (lastCard) lastCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const lastTa = pagesHost?.querySelector('[data-bp-text="' + (editingPages.length - 1) + '"]');
      if (lastTa) lastTa.focus();
    }

    document.getElementById('bk-add-flow-chapter-btn')?.addEventListener('click', appendNewFlowChapterAndFocus);
    document.getElementById('bk-add-page-btn')?.addEventListener('click', appendNewBookPageAndFocus);
    document.getElementById('bk-add-page-bottom-btn')?.addEventListener('click', appendNewBookPageAndFocus);

    // Bulk Illustrated / Manga Pages Upload (.avif / .webp multi-select -> books/{slug}/page-{N}.avif)
    const bulkPagesIn = document.getElementById('bk-bulk-pages-file');
    const bulkStatusEl = document.getElementById('bk-bulk-status');
    const bulkLblEl = document.getElementById('bk-bulk-upload-label');
    if (bulkPagesIn) {
      bulkPagesIn.addEventListener('change', async function () {
        const rawList = Array.from(bulkPagesIn.files || []);
        bulkPagesIn.value = '';
        if (!rawList.length) return;

        rawList.sort(function (a, b) {
          return String(a.name || '').localeCompare(String(b.name || ''), undefined, { numeric: true, sensitivity: 'base' });
        });

        try {
          rawList.forEach(validateAvifWebpFile);
        } catch (err) {
          showToast(err.message || 'Only .avif and .webp images are allowed.', true);
          return;
        }

        const isOnlyBlankFirst =
          editingPages.length === 1 &&
          editingPages[0].page_type === 'text' &&
          !String(editingPages[0].content_en || '').trim() &&
          !String(editingPages[0].content_bn || '').trim();
        if (isOnlyBlankFirst) editingPages = [];

        const slugHint = document.getElementById('bk-slug')?.value || document.getElementById('bk-title-en')?.value || 'book';
        let uploadedCount = 0;
        if (bulkStatusEl) {
          bulkStatusEl.hidden = false;
          bulkStatusEl.textContent = 'Uploading 1 of ' + rawList.length + ' pages to R2...';
        }
        if (bulkLblEl) bulkLblEl.textContent = 'Uploading...';

        try {
          for (let i = 0; i < rawList.length; i++) {
            const pageNum = editingPages.length + 1;
            if (bulkStatusEl) {
              bulkStatusEl.textContent = 'Uploading page ' + (i + 1) + ' of ' + rawList.length + ' (' + rawList[i].name + ')...';
            }
            const up = await apiUploadBookMedia(rawList[i], {
              folder: 'books',
              slug: slugHint,
              pageNumber: pageNum
            });
            if (up.source === 'r2' && isBookR2MediaUrl(up.url)) bookUnsavedUploads.add(up.url);
            editingPages.push({
              id: '',
              page_type: 'image',
              content_en: '',
              content_bn: '',
              full_image_url: up.url,
              full_image_fit: 'cover',
              full_image_scale: 100,
              chapter_id: editingChaptersMode ? (pendingBulkChapterId || (editingChapterBlocks[0] ? editingChapterBlocks[0].id : '')) : '',
              audio_url: '',
              activeTab: 'en',
              previewMode: false
            });
            uploadedCount++;
          }
          renderPagesEditor();
          showToast('Uploaded ' + uploadedCount + ' illustrated page' + (uploadedCount === 1 ? '' : 's') + ' in order!');
        } catch (err) {
          renderPagesEditor();
          showToast(err.message || 'Bulk page upload stopped with an error.', true);
        } finally {
          if (bulkStatusEl) bulkStatusEl.hidden = true;
          pendingBulkChapterId = '';
          if (bulkLblEl) bulkLblEl.innerHTML = '&#128247; Bulk Upload Pages (.avif / .webp)';
        }
      });
    }

    // Chapter-by-Chapter Book Audio Uploader Controls
    document.getElementById('bk-add-chapter-btn')?.addEventListener('click', function () {
      const nextNum = editingAudioChapters.length + 1;
      const lastStart = editingAudioChapters.length ? (Number(editingAudioChapters[editingAudioChapters.length - 1].start_page) || 1) : 0;
      editingAudioChapters.push({
        id: 'ch-' + Date.now().toString(36) + '-' + nextNum,
        title: 'Chapter ' + nextNum,
        start_page: Math.max(1, lastStart + 1),
        audio_url: ''
      });
      renderAudioChaptersEditor();
    });

    const chHostEl = document.getElementById('bk-chapters-list');
    if (chHostEl) {
      chHostEl.addEventListener('click', function (e) {
        const delBtn = e.target.closest('[data-bch-del]');
        if (delBtn) {
          const idx = parseInt(delBtn.getAttribute('data-bch-del'), 10);
          const rem = editingAudioChapters.splice(idx, 1)[0];
          renderAudioChaptersEditor();
          if (rem && isBookR2MediaUrl(rem.audio_url)) {
            bookUnsavedUploads.delete(rem.audio_url);
            deleteBookR2Media([rem.audio_url], editingBookId || '');
          }
          return;
        }
        const clrBtn = e.target.closest('[data-bch-clear]');
        if (clrBtn) {
          const idx = parseInt(clrBtn.getAttribute('data-bch-clear'), 10);
          if (editingAudioChapters[idx]) {
            const oldU = editingAudioChapters[idx].audio_url;
            editingAudioChapters[idx].audio_url = '';
            renderAudioChaptersEditor();
            if (oldU && isBookR2MediaUrl(oldU)) {
              bookUnsavedUploads.delete(oldU);
              deleteBookR2Media([oldU], editingBookId || '');
            }
          }
        }
      });

      chHostEl.addEventListener('input', function (e) {
        const tIn = e.target.closest('[data-bch-title]');
        if (tIn) {
          const idx = parseInt(tIn.getAttribute('data-bch-title'), 10);
          if (editingAudioChapters[idx]) editingAudioChapters[idx].title = tIn.value;
          return;
        }
        const pIn = e.target.closest('[data-bch-page]');
        if (pIn) {
          const idx = parseInt(pIn.getAttribute('data-bch-page'), 10);
          if (editingAudioChapters[idx]) editingAudioChapters[idx].start_page = Math.max(1, parseInt(pIn.value, 10) || 1);
          return;
        }
        const uIn = e.target.closest('[data-bch-url]');
        if (uIn) {
          const idx = parseInt(uIn.getAttribute('data-bch-url'), 10);
          if (editingAudioChapters[idx]) editingAudioChapters[idx].audio_url = uIn.value.trim();
        }
      });

      chHostEl.addEventListener('change', async function (e) {
        const fIn = e.target.closest('[data-bch-file]');
        if (!fIn) return;
        const idx = parseInt(fIn.getAttribute('data-bch-file'), 10);
        const f = fIn.files && fIn.files[0];
        fIn.value = '';
        if (!f || !editingAudioChapters[idx]) return;
        const slugHint = document.getElementById('bk-slug')?.value || document.getElementById('bk-title-en')?.value || 'book';
        showToast('Uploading chapter audio to R2...');
        try {
          const prevChAud = editingAudioChapters[idx].audio_url;
          const up = await apiUploadBookAudio(f, slugHint, idx + 1);
          if (prevChAud && prevChAud !== up.url && isBookR2MediaUrl(prevChAud)) {
            bookUnsavedUploads.delete(prevChAud);
            deleteBookR2Media([prevChAud], editingBookId || '');
          }
          if (up.source === 'r2' && isBookR2MediaUrl(up.url)) bookUnsavedUploads.add(up.url);
          editingAudioChapters[idx].audio_url = up.url;
          renderAudioChaptersEditor();
          showToast(up.source === 'r2' ? ('Chapter audio uploaded: ' + up.url) : 'Chapter audio attached for preview!');
        } catch (err) {
          showToast(err.message || 'Chapter audio upload failed.', true);
        }
      });
    }

    const coverUrlIn = document.getElementById('bk-cover-url');
    if (coverUrlIn) {
      coverUrlIn.addEventListener('input', function () {
        currentCoverUrl = coverUrlIn.value.trim();
        updateBookCoverPreview();
      });
    }
    ['bk-cover-title', 'bk-cover-subtitle', 'bk-cover-author'].forEach(function (id) {
      document.getElementById(id)?.addEventListener('input', updateBookCoverPreview);
    });
    document.getElementById('bk-cover-fill-btn')?.addEventListener('click', function () {
      const t = document.getElementById('bk-title-en')?.value.trim() || '';
      const s = document.getElementById('bk-title-bn')?.value.trim() || '';
      const a = document.getElementById('bk-author-en')?.value.trim() || '';
      if (document.getElementById('bk-cover-title')) document.getElementById('bk-cover-title').value = t;
      if (document.getElementById('bk-cover-subtitle')) document.getElementById('bk-cover-subtitle').value = s;
      if (document.getElementById('bk-cover-author')) document.getElementById('bk-cover-author').value = a;
      updateBookCoverPreview();
    });
    document.getElementById('bk-cover-clear-btn')?.addEventListener('click', function () {
      if (document.getElementById('bk-cover-title')) document.getElementById('bk-cover-title').value = '';
      if (document.getElementById('bk-cover-subtitle')) document.getElementById('bk-cover-subtitle').value = '';
      if (document.getElementById('bk-cover-author')) document.getElementById('bk-cover-author').value = '';
      updateBookCoverPreview();
    });

    const coverFileIn = document.getElementById('bk-cover-file');
    if (coverFileIn) {
      coverFileIn.addEventListener('change', async function () {
        const f = coverFileIn.files && coverFileIn.files[0];
        coverFileIn.value = '';
        if (!f) return;
        try {
          const slugHint = document.getElementById('bk-slug')?.value || document.getElementById('bk-title-en')?.value || 'book';
          const prevCover = currentCoverUrl;
          const uploaded = await apiUploadBookMedia(f, { folder: 'covers', slug: slugHint });
          if (prevCover && prevCover !== uploaded.url && isBookR2MediaUrl(prevCover)) {
            bookUnsavedUploads.delete(prevCover);
            deleteBookR2Media([prevCover], editingBookId || '');
          }
          if (uploaded.source === 'r2' && isBookR2MediaUrl(uploaded.url)) bookUnsavedUploads.add(uploaded.url);
          currentCoverUrl = uploaded.url;
          if (coverUrlIn) coverUrlIn.value = uploaded.url;
          updateBookCoverPreview();
          showToast(uploaded.source === 'r2' ? 'AVIF/WebP cover uploaded to Cloudflare R2!' : 'AVIF/WebP cover attached!');
        } catch (err) {
          showToast(err.message || 'Cover upload failed.', true);
        }
      });
    }

    const backCovFileIn = document.getElementById('bk-back-cover-file');
    if (backCovFileIn) {
      backCovFileIn.addEventListener('change', async function () {
        const f = backCovFileIn.files && backCovFileIn.files[0];
        backCovFileIn.value = '';
        if (!f) return;
        const st = document.getElementById('bk-back-cover-status');
        if (st) st.textContent = 'Uploading back cover to R2...';
        try {
          const slugHint = (document.getElementById('bk-slug')?.value || document.getElementById('bk-title-en')?.value || 'book') + '-back';
          const prevBack = currentBackCoverUrl;
          const uploaded = await apiUploadBookMedia(f, { folder: 'covers', slug: slugHint });
          if (prevBack && prevBack !== uploaded.url && isBookR2MediaUrl(prevBack)) {
            bookUnsavedUploads.delete(prevBack);
            deleteBookR2Media([prevBack], editingBookId || '');
          }
          if (uploaded.source === 'r2' && isBookR2MediaUrl(uploaded.url)) bookUnsavedUploads.add(uploaded.url);
          currentBackCoverUrl = uploaded.url;
          const urlIn = document.getElementById('bk-back-cover-url');
          if (urlIn) urlIn.value = currentBackCoverUrl;
          updateBookBackCoverPreview();
          if (st) st.textContent = uploaded.source === 'r2' ? ('Uploaded to R2: ' + uploaded.url) : ('Attached: ' + f.name);
          showToast(uploaded.source === 'r2' ? 'Back cover uploaded to Cloudflare R2!' : 'Back cover attached!');
        } catch (err) {
          if (st) st.textContent = err.message || 'Back cover upload failed.';
          showToast(err.message || 'Back cover upload failed.', true);
        }
      });
    }

    document.getElementById('bk-back-cover-url')?.addEventListener('input', function (e) {
      currentBackCoverUrl = e.target.value.trim();
      updateBookBackCoverPreview();
    });

    document.getElementById('bk-back-cover-reset')?.addEventListener('click', function () {
      const prevBack = currentBackCoverUrl;
      currentBackCoverUrl = '';
      if (prevBack && isBookR2MediaUrl(prevBack)) {
        bookUnsavedUploads.delete(prevBack);
        deleteBookR2Media([prevBack], editingBookId || '');
      }
      const urlIn = document.getElementById('bk-back-cover-url');
      if (urlIn) urlIn.value = '';
      const st = document.getElementById('bk-back-cover-status');
      if (st) st.textContent = 'Back cover removed. Default ocean back cover will be shown when flipped.';
      updateBookBackCoverPreview();
      showToast('Back cover removed.');
    });

    // Shared AVIF/WebP Page Image Upload Handler (Both Full-Page Manga & Inline Page Image!)
    pageImgInput.addEventListener('change', async function () {
      const f = pageImgInput.files && pageImgInput.files[0];
      pageImgInput.value = '';
      if (!f || !pendingImgUpload) return;
      const req = pendingImgUpload;
      pendingImgUpload = null;
      const pg = editingPages[req.idx];
      if (!pg) return;

      try {
        const slugHint = document.getElementById('bk-slug')?.value || document.getElementById('bk-title-en')?.value || 'book';
        const prevFull = req.mode === 'full' ? pg.full_image_url : '';
        const uploaded = await apiUploadBookMedia(f, { folder: 'books', slug: slugHint, pageNumber: req.idx + 1 });
        if (uploaded.source === 'r2' && isBookR2MediaUrl(uploaded.url)) bookUnsavedUploads.add(uploaded.url);
        if (req.mode === 'full') {
          if (prevFull && prevFull !== uploaded.url && isBookR2MediaUrl(prevFull)) {
            bookUnsavedUploads.delete(prevFull);
            deleteBookR2Media([prevFull], editingBookId || '');
          }
          pg.full_image_url = uploaded.url;
          renderPagesEditor();
          showToast('Full-page AVIF/WebP illustration added!');
        } else {
          const tab = pg.activeTab === 'bn' ? 'bn' : 'en';
          const curTxt = tab === 'bn' ? (pg.content_bn || '') : (pg.content_en || '');
          const cleanCap = String(f.name || '').replace(/\.(avif|webp)$/i, '').replace(/[-_]+/g, ' ').trim();
          const token = '\n\n![' + cleanCap + '|size=80](' + uploaded.url + ')\n\n';
          const ta = pagesHost?.querySelector('[data-bp-text="' + req.idx + '"]');
          let nextTxt = '';
          if (ta) {
            const s = ta.selectionStart || curTxt.length;
            const ePos = ta.selectionEnd || s;
            nextTxt = curTxt.slice(0, s) + token + curTxt.slice(ePos);
          } else {
            nextTxt = curTxt + token;
          }
          if (tab === 'bn') pg.content_bn = nextTxt;
          else pg.content_en = nextTxt;
          renderPagesEditor();
          showToast('Inline AVIF/WebP image added! Use the slider below to resize.');
        }
      } catch (err) {
        showToast(err.message || 'Only .avif and .webp images are allowed.', true);
      }
    });

    if (listHost) {
      listHost.addEventListener('click', async function (e) {
        const accBtn = e.target.closest('[data-bk-access]');
        if (accBtn && typeof window.duburiOpenAccessModal === 'function') {
          const bid = accBtn.getAttribute('data-bk-access');
          const b = books.find(x => x.id === bid);
          if (b) {
            const full = await apiGetBook(bid, true);
            const curBook = (full && full.book) ? full.book : b;
            const curPages = (full && Array.isArray(full.pages)) ? full.pages : (b.pages || []);
            window.duburiOpenAccessModal({
              kind: 'Book',
              title: curBook.title_en || curBook.title_bn,
              access_level: curBook.access_level,
              allowed_users: curBook.allowed_users,
              onSave: async function (lvl, allowed) {
                await apiSaveBook(Object.assign({}, curBook, {
                  access_level: lvl,
                  allowed_users: allowed,
                  pages: curPages
                }));
                await refreshBooks();
                showToast(lvl === 'private'
                  ? ('Saved private book access (' + allowed.length + ' selected ' + (allowed.length === 1 ? 'user' : 'users') + ').')
                  : 'Book set to All Logged-In Members.');
              }
            });
          }
          return;
        }
        const featBtn = e.target.closest('[data-bk-feat]');
        if (featBtn) {
          const bid = featBtn.getAttribute('data-bk-feat');
          const b = books.find(x => x.id === bid);
          if (b) {
            const full = await apiGetBook(bid, true);
            const curBook = (full && full.book) ? full.book : b;
            const curPages = (full && Array.isArray(full.pages)) ? full.pages : (b.pages || []);
            const nextFeat = !(curBook.featured !== false);
            try {
              await apiSaveBook(Object.assign({}, curBook, { featured: nextFeat, pages: curPages }));
              await refreshBooks();
              showToast(nextFeat ? 'Added to Homepage Featured Books!' : 'Removed from Homepage Featured Books.');
            } catch (err) {
              showToast(err.message || 'Could not update Featured status.', true);
            }
          }
          return;
        }
        const editBtn = e.target.closest('[data-bk-edit]');
        if (editBtn) {
          const b = books.find(x => x.id === editBtn.getAttribute('data-bk-edit'));
          if (b) openBookEditor(b);
          return;
        }
        const delBtn = e.target.closest('[data-bk-del]');
        if (delBtn) {
          const bid = delBtn.getAttribute('data-bk-del');
          const b = books.find(x => x.id === bid);
          if (!window.confirm('Delete book "' + (b ? (b.title_en || b.title_bn) : 'this book') + '" and all its pages permanently?')) return;
          try {
            await apiDeleteBook(bid);
            await refreshBooks();
            showToast('Book deleted.');
          } catch (err) {
            showToast(err.message || 'Could not delete book.', true);
          }
        }
      });
    }

    // Close open page color popovers on outside click
    document.addEventListener('click', function (ev) {
      if (!pagesHost) return;
      pagesHost.querySelectorAll('[data-bp-color-popover]:not([hidden])').forEach(function (pop) {
        const wrap = pop.closest('[data-bp-color-wrap]');
        if (!wrap || !wrap.contains(ev.target)) {
          pop.hidden = true;
          const tBtn = wrap?.querySelector('[data-bp-color-toggle]');
          if (tBtn) tBtn.setAttribute('aria-expanded', 'false');
        }
      });
    });

    // Organization Mode Toggle (Chapters Auto-Paginated vs Manual by Chapter vs Flat/Manga)
    viewEl.querySelectorAll('[data-bk-org-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const nextMode = btn.getAttribute('data-bk-org-mode') || 'flow-chapters';
        if (nextMode === editingOrgMode) return;
        editingOrgMode = nextMode;
        editingChaptersMode = (nextMode === 'chapters');
        if (nextMode === 'flow-chapters') {
          if (!editingFlowChapters.length) {
            editingFlowChapters = [makeBlankFlowChapter(1)];
          }
        } else if (nextMode === 'chapters') {
          if (!editingChapterBlocks.length) {
            editingChapterBlocks = [{ id: makeChapterId(), title: 'Chapter 1' }];
          }
          const firstId = editingChapterBlocks[0].id;
          editingPages.forEach(function (p) { if (!p.chapter_id) p.chapter_id = firstId; });
          if (!editingPages.length) editingPages.push(makeBlankPageObj(firstId));
        } else {
          if (!editingPages.length) editingPages.push(makeBlankPageObj(''));
        }
        renderPagesEditor();
      });
    });

    // Dedicated hidden file pickers for Flow Chapter Image & Audio uploads (R2)
    let pendingFlowImgIdx = -1;
    let pendingFlowAudIdx = -1;
    const flowImgInput = document.createElement('input');
    flowImgInput.type = 'file';
    flowImgInput.accept = '.avif,.webp,image/avif,image/webp';
    flowImgInput.hidden = true;
    viewEl.appendChild(flowImgInput);

    const flowAudInput = document.createElement('input');
    flowAudInput.type = 'file';
    flowAudInput.accept = '.mp3,.m4a,audio/mpeg,audio/mp4,audio/x-m4a';
    flowAudInput.hidden = true;
    viewEl.appendChild(flowAudInput);

    flowImgInput.addEventListener('change', async function () {
      const f = flowImgInput.files && flowImgInput.files[0];
      flowImgInput.value = '';
      const idx = pendingFlowImgIdx;
      pendingFlowImgIdx = -1;
      if (!f || idx < 0 || !editingFlowChapters[idx]) return;
      const slugHint = document.getElementById('bk-slug')?.value || document.getElementById('bk-title-en')?.value || 'book';
      showToast('Uploading chapter image to R2...');
      try {
        const up = await apiUploadBookMedia(f, { folder: 'books', slug: slugHint, pageNumber: idx + 1 });
        if (up.source === 'r2' && isBookR2MediaUrl(up.url)) bookUnsavedUploads.add(up.url);
        const ta = pagesHost?.querySelector('[data-fch-text="' + idx + '"]');
        const ch = editingFlowChapters[idx];
        const bkLm = document.getElementById('bk-lang-mode')?.value || 'bilingual';
        const tab = bkLm === 'en' ? 'en' : (bkLm === 'bn' ? 'bn' : (ch.activeTab === 'bn' ? 'bn' : 'en'));
        const tok = '\n\n![Illustration|100|center](' + up.url + ')\n\n';
        if (ta) {
          const s = ta.selectionStart || ta.value.length;
          const ePos = ta.selectionEnd || s;
          ta.value = ta.value.slice(0, s) + tok + ta.value.slice(ePos);
          if (tab === 'bn') ch.content_bn = ta.value; else ch.content_en = ta.value;
        } else {
          if (tab === 'bn') ch.content_bn = (ch.content_bn || '') + tok;
          else ch.content_en = (ch.content_en || '') + tok;
        }
        renderPagesEditor();
        showToast('Image inserted into Chapter ' + (idx + 1) + '!');
      } catch (err) {
        showToast(err.message || 'Could not upload chapter image.', true);
      }
    });

    flowAudInput.addEventListener('change', async function () {
      const f = flowAudInput.files && flowAudInput.files[0];
      flowAudInput.value = '';
      const idx = pendingFlowAudIdx;
      pendingFlowAudIdx = -1;
      if (!f || idx < 0 || !editingFlowChapters[idx]) return;
      const slugHint = document.getElementById('bk-slug')?.value || document.getElementById('bk-title-en')?.value || 'book';
      showToast('Uploading Chapter ' + (idx + 1) + ' audio to R2...');
      try {
        const prevAud = editingFlowChapters[idx].audio_url;
        const up = await apiUploadBookAudio(f, slugHint, idx + 1);
        if (prevAud && prevAud !== up.url && isBookR2MediaUrl(prevAud)) {
          bookUnsavedUploads.delete(prevAud);
          deleteBookR2Media([prevAud], editingBookId || '');
        }
        if (up.source === 'r2' && isBookR2MediaUrl(up.url)) bookUnsavedUploads.add(up.url);
        editingFlowChapters[idx].audio_url = up.url;
        renderPagesEditor();
        showToast('Chapter ' + (idx + 1) + ' audio uploaded to R2!');
      } catch (err) {
        showToast(err.message || 'Could not upload chapter audio.', true);
      }
    });

    if (pagesHost) {
      pagesHost.addEventListener('input', function (e) {
        const fTitle = e.target.closest('[data-fch-title]');
        if (fTitle) {
          const idx = parseInt(fTitle.getAttribute('data-fch-title'), 10);
          const lang = fTitle.getAttribute('data-lang');
          if (editingFlowChapters[idx]) {
            if (lang === 'bn') editingFlowChapters[idx].title_bn = fTitle.value;
            else editingFlowChapters[idx].title_en = fTitle.value;
          }
          return;
        }
        const fTa = e.target.closest('[data-fch-text]');
        if (fTa) {
          const idx = parseInt(fTa.getAttribute('data-fch-text'), 10);
          const lang = fTa.getAttribute('data-lang');
          if (!editingFlowChapters[idx]) return;
          if (lang === 'bn') editingFlowChapters[idx].content_bn = fTa.value;
          else editingFlowChapters[idx].content_en = fTa.value;
          const hEl = pagesHost.querySelector('[data-fch-hint="' + idx + '"]');
          if (hEl) {
            const st = computeBookPageStats(fTa.value);
            hEl.innerHTML = '<span><strong>' + st.words + '</strong> words &middot; <strong>' + st.paragraphs + '</strong> paragraphs</span><span class="book-page-fit">Auto-paginated on Desktop &amp; Mobile</span>';
          }
        }
      });

      pagesHost.addEventListener('click', function (e) {
        const tabBtn = e.target.closest('[data-fch-tab]');
        if (tabBtn) {
          const idx = parseInt(tabBtn.getAttribute('data-fch-tab'), 10);
          if (editingFlowChapters[idx]) {
            editingFlowChapters[idx].activeTab = tabBtn.getAttribute('data-lang') === 'bn' ? 'bn' : 'en';
            renderPagesEditor();
          }
          return;
        }
        const viewBtn = e.target.closest('[data-fch-view]');
        if (viewBtn) {
          const idx = parseInt(viewBtn.getAttribute('data-fch-view'), 10);
          if (editingFlowChapters[idx]) {
            editingFlowChapters[idx].previewMode = viewBtn.getAttribute('data-view') === 'preview';
            renderPagesEditor();
          }
          return;
        }
        const mvBtn = e.target.closest('[data-fch-move]');
        if (mvBtn) {
          const idx = parseInt(mvBtn.getAttribute('data-fch-move'), 10);
          const dir = parseInt(mvBtn.getAttribute('data-dir'), 10);
          const tgt = idx + dir;
          if (tgt >= 0 && tgt < editingFlowChapters.length) {
            const tmp = editingFlowChapters[idx];
            editingFlowChapters[idx] = editingFlowChapters[tgt];
            editingFlowChapters[tgt] = tmp;
            renderPagesEditor();
          }
          return;
        }
        const delBtn = e.target.closest('[data-fch-del]');
        if (delBtn) {
          const idx = parseInt(delBtn.getAttribute('data-fch-del'), 10);
          if (editingFlowChapters.length <= 1) {
            showToast('A book needs at least 1 chapter.', true);
            return;
          }
          const rem = editingFlowChapters.splice(idx, 1)[0];
          if (rem && isBookR2MediaUrl(rem.audio_url) && bookUnsavedUploads.has(rem.audio_url)) {
            bookUnsavedUploads.delete(rem.audio_url);
            deleteBookR2Media([rem.audio_url], editingBookId || '');
          }
          renderPagesEditor();
          return;
        }
        const imgBtn = e.target.closest('[data-fch-upload-img]');
        if (imgBtn) {
          pendingFlowImgIdx = parseInt(imgBtn.getAttribute('data-fch-upload-img'), 10);
          flowImgInput.click();
          return;
        }
        const audBtn = e.target.closest('[data-fch-aud-upload]');
        if (audBtn) {
          pendingFlowAudIdx = parseInt(audBtn.getAttribute('data-fch-aud-upload'), 10);
          flowAudInput.click();
          return;
        }
        const audDel = e.target.closest('[data-fch-aud-del]');
        if (audDel) {
          const idx = parseInt(audDel.getAttribute('data-fch-aud-del'), 10);
          if (editingFlowChapters[idx]) {
            const oldA = editingFlowChapters[idx].audio_url;
            editingFlowChapters[idx].audio_url = '';
            if (isBookR2MediaUrl(oldA) && bookUnsavedUploads.has(oldA)) {
              bookUnsavedUploads.delete(oldA);
              deleteBookR2Media([oldA], editingBookId || '');
            }
            renderPagesEditor();
          }
          return;
        }
        const fmtBtn = e.target.closest('[data-fch-fmt]');
        if (fmtBtn) {
          const idx = parseInt(fmtBtn.getAttribute('data-fch-i'), 10);
          const kind = fmtBtn.getAttribute('data-fch-fmt');
          const ch = editingFlowChapters[idx];
          const ta = pagesHost.querySelector('[data-fch-text="' + idx + '"]');
          if (!ch || !ta) return;
          const s = ta.selectionStart || 0;
          const ePos = ta.selectionEnd || s;
          const sel = ta.value.slice(s, ePos);
          let rep = sel;
          if (kind === 'h2') rep = '## ' + (sel || 'Section Heading');
          else if (kind === 'h3') rep = '### ' + (sel || 'Subheading');
          else if (kind === 'bold') rep = '**' + (sel || 'bold text') + '**';
          else if (kind === 'italic') rep = '*' + (sel || 'italic text') + '*';
          else if (kind === 'quote') rep = '> ' + (sel || 'Quotation text');
          else if (kind === 'ul') rep = '- ' + (sel || 'List item');
          else if (kind === 'ol') rep = '1. ' + (sel || 'First item');
          else if (kind === 'table') rep = '\n| Column 1 | Column 2 |\n| --- | --- |\n| Value 1 | Value 2 |\n';
          else if (kind === 'footnote') rep = (sel || 'text') + '[^1]\n\n[^1]: Footnote explanation here.';
          ta.value = ta.value.slice(0, s) + rep + ta.value.slice(ePos);
          const lang = ta.getAttribute('data-lang');
          if (lang === 'bn') ch.content_bn = ta.value; else ch.content_en = ta.value;
          ta.focus();
          ta.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });
    }

    // + Add Chapter Block button
    document.getElementById('bk-add-chapter-block-btn')?.addEventListener('click', function () {
      const num = editingChapterBlocks.length + 1;
      const newId = makeChapterId();
      editingChapterBlocks.push({ id: newId, title: 'Chapter ' + num });
      editingPages.push(makeBlankPageObj(newId));
      renderPagesEditor();
      const inp = pagesHost?.querySelector('[data-chblk-title="' + (editingChapterBlocks.length - 1) + '"]');
      if (inp) { inp.focus(); inp.select(); }
    });

    // Per-page individual .mp3 / .m4a audio upload handler
    pageAudInput.addEventListener('change', async function () {
      const f = pageAudInput.files && pageAudInput.files[0];
      pageAudInput.value = '';
      const idx = pendingPageAudIdx;
      pendingPageAudIdx = -1;
      if (!f || idx < 0 || !editingPages[idx]) return;
      const slugHint = document.getElementById('bk-slug')?.value || document.getElementById('bk-title-en')?.value || 'book';
      const displayNum = idx + (editingChaptersMode ? 2 : 1);
      showToast('Uploading Page ' + displayNum + ' audio to R2...');
      try {
        const prevPgAud = editingPages[idx].audio_url;
        const up = await apiUploadBookAudio(f, slugHint, 'p' + displayNum);
        if (prevPgAud && prevPgAud !== up.url && isBookR2MediaUrl(prevPgAud)) {
          bookUnsavedUploads.delete(prevPgAud);
          deleteBookR2Media([prevPgAud], editingBookId || '');
        }
        if (up.source === 'r2' && isBookR2MediaUrl(up.url)) bookUnsavedUploads.add(up.url);
        editingPages[idx].audio_url = up.url;
        renderPagesEditor();
        showToast(up.source === 'r2' ? ('Page audio uploaded: ' + up.url) : 'Page audio attached!');
      } catch (err) {
        showToast(err.message || 'Page audio upload failed.', true);
      }
    });

    if (pagesHost) {
      pagesHost.addEventListener('click', function (e) {
        const chAddBtn = e.target.closest('[data-chblk-add-page]');
        if (chAddBtn) {
          const cid = chAddBtn.getAttribute('data-chblk-add-page');
          const qtySel = pagesHost.querySelector('[data-chblk-qty="' + cid + '"]');
          const qty = Math.min(20, Math.max(1, parseInt(qtySel?.value, 10) || 1));
          for (let q = 0; q < qty; q++) editingPages.push(makeBlankPageObj(cid));
          renderPagesEditor();
          return;
        }
        const chBulkBtn = e.target.closest('[data-chblk-bulk]');
        if (chBulkBtn) {
          pendingBulkChapterId = chBulkBtn.getAttribute('data-chblk-bulk') || '';
          document.getElementById('bk-bulk-pages-file')?.click();
          return;
        }
        const chMoveBtn = e.target.closest('[data-chblk-move]');
        if (chMoveBtn) {
          const ci = parseInt(chMoveBtn.getAttribute('data-chblk-move'), 10);
          const dir = parseInt(chMoveBtn.getAttribute('data-dir'), 10);
          const target = ci + dir;
          if (target >= 0 && target < editingChapterBlocks.length) {
            const tmp = editingChapterBlocks[ci];
            editingChapterBlocks[ci] = editingChapterBlocks[target];
            editingChapterBlocks[target] = tmp;
            renderPagesEditor();
          }
          return;
        }
        const chDelBtn = e.target.closest('[data-chblk-del]');
        if (chDelBtn) {
          const ci = parseInt(chDelBtn.getAttribute('data-chblk-del'), 10);
          if (editingChapterBlocks.length <= 1) {
            showToast('Keep at least 1 chapter, or switch to "No Chapters (Standard Pages)".', true);
            return;
          }
          const removed = editingChapterBlocks.splice(ci, 1)[0];
          if (removed) {
            const droppedPages = editingPages.filter(p => p.chapter_id === removed.id);
            const droppedUrls = [];
            droppedPages.forEach(p => droppedUrls.push(...collectPageMediaUrls(p)));
            if (droppedUrls.length) {
              droppedUrls.forEach(u => bookUnsavedUploads.delete(u));
              deleteBookR2Media(droppedUrls, editingBookId || '');
            }
            editingPages = editingPages.filter(p => p.chapter_id !== removed.id);
            if (!editingPages.length) editingPages.push(makeBlankPageObj(editingChapterBlocks[0].id));
          }
          renderPagesEditor();
          return;
        }

        const pgAudUp = e.target.closest('[data-bp-aud-upload]');
        if (pgAudUp) {
          pendingPageAudIdx = parseInt(pgAudUp.getAttribute('data-bp-aud-upload'), 10);
          pageAudInput.click();
          return;
        }
        const pgAudClr = e.target.closest('[data-bp-aud-clear]');
        if (pgAudClr) {
          const idx = parseInt(pgAudClr.getAttribute('data-bp-aud-clear'), 10);
          if (editingPages[idx]) {
            const oldU = editingPages[idx].audio_url;
            editingPages[idx].audio_url = '';
            renderPagesEditor();
            if (oldU && isBookR2MediaUrl(oldU)) { bookUnsavedUploads.delete(oldU); deleteBookR2Media([oldU], editingBookId || ''); }
          }
          return;
        }
        // Page Mode Switch (Text & Inline Images vs Full-Page Image)
        const modeBtn = e.target.closest('[data-bp-mode]');
        if (modeBtn) {
          const idx = parseInt(modeBtn.getAttribute('data-bp-mode'), 10);
          const mode = modeBtn.getAttribute('data-mode') === 'image' ? 'image' : 'text';
          if (editingPages[idx]) {
            editingPages[idx].page_type = mode;
            renderPagesEditor();
          }
          return;
        }

        // Upload Full-Page Image / Clear Full-Page Image / Upload Inline Image
        const upFull = e.target.closest('[data-bp-upload-full]');
        if (upFull) {
          pendingImgUpload = { idx: parseInt(upFull.getAttribute('data-bp-upload-full'), 10), mode: 'full' };
          pageImgInput.click();
          return;
        }
        const clrFull = e.target.closest('[data-bp-clear-full]');
        if (clrFull) {
          const idx = parseInt(clrFull.getAttribute('data-bp-clear-full'), 10);
          if (editingPages[idx]) {
            const oldU = editingPages[idx].full_image_url;
            editingPages[idx].full_image_url = '';
            renderPagesEditor();
            if (oldU && isBookR2MediaUrl(oldU)) { bookUnsavedUploads.delete(oldU); deleteBookR2Media([oldU], editingBookId || ''); }
          }
          return;
        }
        const upInline = e.target.closest('[data-bp-upload-inline]');
        if (upInline) {
          pendingImgUpload = { idx: parseInt(upInline.getAttribute('data-bp-upload-inline'), 10), mode: 'inline' };
          pageImgInput.click();
          return;
        }

        // Write / Live Preview toggle
        const viewBtn = e.target.closest('[data-bp-view]');
        if (viewBtn) {
          const idx = parseInt(viewBtn.getAttribute('data-bp-view'), 10);
          if (editingPages[idx]) {
            editingPages[idx].previewMode = viewBtn.getAttribute('data-view') === 'preview';
            renderPagesEditor();
          }
          return;
        }

        // Color Picker Popover actions
        const colTog = e.target.closest('[data-bp-color-toggle]');
        if (colTog) {
          e.stopPropagation();
          const idx = colTog.getAttribute('data-bp-color-toggle');
          const pop = pagesHost.querySelector('[data-bp-color-popover="' + idx + '"]');
          if (pop) {
            const open = pop.hidden;
            pop.hidden = !open;
            colTog.setAttribute('aria-expanded', String(open));
          }
          return;
        }
        const colSw = e.target.closest('[data-bp-apply-color]');
        if (colSw) {
          const idx = parseInt(colSw.getAttribute('data-bp-i'), 10);
          const col = colSw.getAttribute('data-bp-apply-color');
          const pop = pagesHost.querySelector('[data-bp-color-popover="' + idx + '"]');
          if (pop) pop.hidden = true;
          const ta = pagesHost.querySelector('[data-bp-text="' + idx + '"]');
          if (ta) applyPageTextColor(ta, col);
          return;
        }
        const colCust = e.target.closest('[data-bp-apply-custom]');
        if (colCust) {
          const idx = parseInt(colCust.getAttribute('data-bp-apply-custom'), 10);
          const nat = pagesHost.querySelector('[data-bp-custom-color="' + idx + '"]');
          const pop = pagesHost.querySelector('[data-bp-color-popover="' + idx + '"]');
          if (pop) pop.hidden = true;
          const ta = pagesHost.querySelector('[data-bp-text="' + idx + '"]');
          if (ta && nat) applyPageTextColor(ta, nat.value);
          return;
        }
        const colClr = e.target.closest('[data-bp-clear-color]');
        if (colClr) {
          const idx = parseInt(colClr.getAttribute('data-bp-clear-color'), 10);
          const pop = pagesHost.querySelector('[data-bp-color-popover="' + idx + '"]');
          if (pop) pop.hidden = true;
          const ta = pagesHost.querySelector('[data-bp-text="' + idx + '"]');
          if (ta) applyPageTextColor(ta, null);
          return;
        }

        // Inline Image Quick Preset Size & Alignment Buttons
        const imgPreset = e.target.closest('[data-bp-img-preset]');
        if (imgPreset) {
          const idx = parseInt(imgPreset.getAttribute('data-bp-i'), 10);
          const imgI = parseInt(imgPreset.getAttribute('data-img-i'), 10);
          const sz = parseInt(imgPreset.getAttribute('data-bp-img-preset'), 10);
          const pg = editingPages[idx];
          if (pg) {
            const tab = pg.activeTab === 'bn' ? 'bn' : 'en';
            const cur = tab === 'bn' ? pg.content_bn : pg.content_en;
            const next = updateInlineImageInText(cur, imgI, sz, null);
            if (tab === 'bn') pg.content_bn = next; else pg.content_en = next;
            renderPagesEditor();
          }
          return;
        }
        const imgAlign = e.target.closest('[data-bp-img-align]');
        if (imgAlign) {
          const idx = parseInt(imgAlign.getAttribute('data-bp-i'), 10);
          const imgI = parseInt(imgAlign.getAttribute('data-img-i'), 10);
          const al = imgAlign.getAttribute('data-bp-img-align');
          const pg = editingPages[idx];
          if (pg) {
            const tab = pg.activeTab === 'bn' ? 'bn' : 'en';
            const cur = tab === 'bn' ? pg.content_bn : pg.content_en;
            const next = updateInlineImageInText(cur, imgI, null, al);
            if (tab === 'bn') pg.content_bn = next; else pg.content_en = next;
            renderPagesEditor();
          }
          return;
        }

        const tabBtn = e.target.closest('[data-bp-tab]');
        if (tabBtn) {
          const idx = parseInt(tabBtn.getAttribute('data-bp-tab'), 10);
          const lang = tabBtn.getAttribute('data-lang');
          if (editingPages[idx]) {
            editingPages[idx].activeTab = lang === 'bn' ? 'bn' : 'en';
            renderPagesEditor();
          }
          return;
        }
        const fmtBtn = e.target.closest('[data-bp-fmt]');
        if (fmtBtn) {
          const idx = parseInt(fmtBtn.getAttribute('data-bp-i'), 10);
          const kind = fmtBtn.getAttribute('data-bp-fmt');
          const ta = pagesHost.querySelector('[data-bp-text="' + idx + '"]');
          if (ta) applyPageFormat(ta, kind);
          return;
        }
        const moveBtn = e.target.closest('[data-bp-move]');
        if (moveBtn) {
          const idx = parseInt(moveBtn.getAttribute('data-bp-move'), 10);
          const dir = parseInt(moveBtn.getAttribute('data-dir'), 10);
          const target = idx + dir;
          if (target >= 0 && target < editingPages.length) {
            if (!editingChaptersMode || editingPages[idx].chapter_id === editingPages[target].chapter_id) {
              const tmp = editingPages[idx];
              editingPages[idx] = editingPages[target];
              editingPages[target] = tmp;
              renderPagesEditor();
            }
          }
          return;
        }
        const delBtn = e.target.closest('[data-bp-del]');
        if (delBtn) {
          const idx = parseInt(delBtn.getAttribute('data-bp-del'), 10);
          if (editingPages.length <= 1) {
            showToast('A book needs at least 1 interior page.', true);
            return;
          }
          const remPg = editingPages.splice(idx, 1)[0];
          renderPagesEditor();
          if (remPg) {
            const urls = collectPageMediaUrls(remPg);
            if (urls.length) {
              urls.forEach(u => bookUnsavedUploads.delete(u));
              deleteBookR2Media(urls, editingBookId || '');
            }
          }
        }
      });

      // Tab / Shift+Tab list indentation inside book page textareas
      pagesHost.addEventListener('keydown', function (e) {
        if (e.key !== 'Tab') return;
        const ta = e.target.closest('[data-bp-text]');
        if (!ta) return;
        const val = ta.value;
        const s = ta.selectionStart || 0;
        const lineStart = val.lastIndexOf('\n', s - 1) + 1;
        const nextNl = val.indexOf('\n', s);
        const curLine = val.slice(lineStart, nextNl === -1 ? val.length : nextNl);
        if (parseBookListLine(curLine)) {
          e.preventDefault();
          applyPageFormat(ta, e.shiftKey ? 'outdent' : 'indent');
        }
      });

      pagesHost.addEventListener('input', function (e) {
        const chTitleIn = e.target.closest('[data-chblk-title]');
        if (chTitleIn) {
          const ci = parseInt(chTitleIn.getAttribute('data-chblk-title'), 10);
          if (editingChapterBlocks[ci]) editingChapterBlocks[ci].title = chTitleIn.value;
          return;
        }
        // Inline image size slider
        const imgSc = e.target.closest('[data-bp-img-scale]');
        if (imgSc) {
          const idx = parseInt(imgSc.getAttribute('data-bp-img-scale'), 10);
          const imgI = parseInt(imgSc.getAttribute('data-img-i'), 10);
          const sz = parseInt(imgSc.value, 10) || 100;
          const pg = editingPages[idx];
          if (pg) {
            const tab = pg.activeTab === 'bn' ? 'bn' : 'en';
            const cur = tab === 'bn' ? pg.content_bn : pg.content_en;
            const next = updateInlineImageInText(cur, imgI, sz, null);
            if (tab === 'bn') pg.content_bn = next; else pg.content_en = next;
            const ta = pagesHost.querySelector('[data-bp-text="' + idx + '"]');
            if (ta) ta.value = next;
            const lbl = pagesHost.querySelector('[data-bp-img-sz-lbl="' + idx + '-' + imgI + '"]');
            if (lbl) lbl.textContent = sz + '% width';
            if (pg.previewMode) {
              const prevBox = pagesHost.querySelector('[data-bp-idx="' + idx + '"] .book-page-preview-body');
              if (prevBox) prevBox.innerHTML = renderBookPageMarkdown(next);
            }
          }
          return;
        }

        // Full-page image URL or scale slider
        const fullUrlIn = e.target.closest('[data-bp-full-url]');
        if (fullUrlIn) {
          const idx = parseInt(fullUrlIn.getAttribute('data-bp-full-url'), 10);
          if (editingPages[idx]) {
            editingPages[idx].full_image_url = fullUrlIn.value.trim();
            const frame = pagesHost.querySelector('[data-bp-idx="' + idx + '"] .bk-fullpage-preview-frame');
            if (frame && isSafeBookImageUrl(editingPages[idx].full_image_url)) {
              const sc = editingPages[idx].full_image_scale || 100;
              const fit = editingPages[idx].full_image_fit || 'cover';
              frame.innerHTML = '<img src="' + escHtml(editingPages[idx].full_image_url) + '" style="width:' + sc + '%;height:' + sc + '%;object-fit:' + fit + ';" alt="Full page preview">';
            }
          }
          return;
        }
        const fullScIn = e.target.closest('[data-bp-full-scale]');
        if (fullScIn) {
          const idx = parseInt(fullScIn.getAttribute('data-bp-full-scale'), 10);
          const sc = parseInt(fullScIn.value, 10) || 100;
          if (editingPages[idx]) {
            editingPages[idx].full_image_scale = sc;
            const lbl = pagesHost.querySelector('[data-bp-full-sc-lbl="' + idx + '"]');
            if (lbl) lbl.textContent = sc + '%';
            const img = pagesHost.querySelector('[data-bp-idx="' + idx + '"] .bk-fullpage-preview-frame img');
            if (img) { img.style.width = sc + '%'; img.style.height = sc + '%'; }
          }
          return;
        }

        // Standard text textarea update
        const ta = e.target.closest('[data-bp-text]');
        if (!ta) return;
        const idx = parseInt(ta.getAttribute('data-bp-text'), 10);
        const lang = ta.getAttribute('data-lang');
        if (!editingPages[idx]) return;
        const lim = enforceBookPageLimit(ta.value, lang);
        if (lim.trimmed) {
          ta.value = lim.text;
          showToast('Page is full (' + BOOK_PAGE_TARGET_LINES + ' visual lines max). Click + Add Page below to continue on the next page.', true);
        }
        if (lang === 'bn') editingPages[idx].content_bn = ta.value;
        else editingPages[idx].content_en = ta.value;
        const hintEl = pagesHost.querySelector('[data-bp-hint="' + idx + '"]');
        if (hintEl) hintEl.innerHTML = pageStatsHtml(ta.value, lang);
      });

      pagesHost.addEventListener('change', function (e) {
        const fitSel = e.target.closest('[data-bp-full-fit]');
        if (fitSel) {
          const idx = parseInt(fitSel.getAttribute('data-bp-full-fit'), 10);
          if (editingPages[idx]) {
            editingPages[idx].full_image_fit = fitSel.value === 'contain' ? 'contain' : 'cover';
            renderPagesEditor();
          }
        }
      });
    }

    if (editorForm) {
      editorForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const bkLmSave = document.getElementById('bk-lang-mode')?.value || 'bilingual';
        const titleEn = bkLmSave === 'bn' ? '' : document.getElementById('bk-title-en').value.trim();
        const titleBn = bkLmSave === 'en' ? '' : document.getElementById('bk-title-bn').value.trim();
        if (!titleEn && !titleBn) {
          showToast('Please enter a Book Title for the selected language.', true);
          return;
        }
        const btn = editorForm.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        try {
          const chLayout = computeChaptersLayout();
          const finalPages = chLayout.orderedPages;
          const finalChapters = editingChaptersMode
            ? chLayout.chapters.map(c => ({ id: c.id, title: c.title, start_page: c.start_page }))
            : [];

          const res = await apiSaveBook({
            id: document.getElementById('bk-id').value || null,
            slug: document.getElementById('bk-slug').value || null,
            title_en: titleEn,
            title_bn: titleBn,
            language_mode: bkLmSave,
            author_en: document.getElementById('bk-author-en').value.trim() || 'Duburi',
            author_bn: document.getElementById('bk-author-bn').value.trim(),
            cover_url: (document.getElementById('bk-cover-url').value || currentCoverUrl || '').trim(),
            back_cover_url: (document.getElementById('bk-back-cover-url')?.value || currentBackCoverUrl || '').trim(),
            cover_title: (document.getElementById('bk-cover-title')?.value || '').trim(),
            cover_subtitle: (document.getElementById('bk-cover-subtitle')?.value || '').trim(),
            cover_author: (document.getElementById('bk-cover-author')?.value || '').trim(),
            category: (document.getElementById('bk-category')?.value || 'Reflections').trim() || 'Reflections',
            formatting: readBookEditorFormatting(),
            chapters: finalChapters,
            audio_chapters: editingAudioChapters
              .filter(c => c && String(c.audio_url || '').trim())
              .map((c, i) => ({
                id: c.id || ('ch-' + (i + 1)),
                title: String(c.title || ('Chapter ' + (i + 1))).trim(),
                start_page: Math.max(1, parseInt(c.start_page, 10) || 1),
                audio_url: String(c.audio_url || '').trim()
              })),
            featured: document.getElementById('bk-featured-toggle') ? Boolean(document.getElementById('bk-featured-toggle').checked) : true,
            access_type: document.getElementById('bk-access-type')?.value === 'premium' ? 'premium' : 'free',
            price: document.getElementById('bk-access-type')?.value === 'premium' ? (document.getElementById('bk-price')?.value || '').trim() : '',
            price_usd: document.getElementById('bk-access-type')?.value === 'premium' ? (document.getElementById('bk-price-usd')?.value || '').trim() : '',
            preview_pages: Math.max(1, Math.min(500, parseInt(document.getElementById('bk-preview-pages')?.value, 10) || 2)),
            access_level: 'members',
            allowed_users: [],
            status: document.getElementById('bk-status').value,
            pages: editingOrgMode === 'flow-chapters'
              ? []
              : finalPages.map(function (p, i) {
                  return {
                    id: p.id || '',
                    page_number: i + 1,
                    page_type: p.page_type === 'image' ? 'image' : 'text',
                    content_en: (p.page_type === 'image' || bkLmSave === 'bn') ? '' : (p.content_en || ''),
                    content_bn: (p.page_type === 'image' || bkLmSave === 'en') ? '' : (p.content_bn || ''),
                    full_image_url: p.full_image_url || '',
                    full_image_fit: p.full_image_fit === 'contain' ? 'contain' : 'cover',
                    full_image_scale: Number(p.full_image_scale) || 100,
                    chapter_id: editingChaptersMode ? (p.chapter_id || '') : '',
                    audio_url: String(p.audio_url || '').trim()
                  };
                }),
            book_chapters: editingOrgMode === 'flow-chapters'
              ? editingFlowChapters.map(function (ch, idx) {
                  return {
                    id: ch.id || '',
                    chapter_number: idx + 1,
                    title_en: bkLmSave === 'bn' ? '' : String(ch.title_en || '').trim(),
                    title_bn: bkLmSave === 'en' ? '' : String(ch.title_bn || '').trim(),
                    content_en: bkLmSave === 'bn' ? '' : String(ch.content_en || ''),
                    content_bn: bkLmSave === 'en' ? '' : String(ch.content_bn || ''),
                    audio_url: String(ch.audio_url || '').trim()
                  };
                })
              : []
          });
          await refreshBooks();
          showBooksList();
          bookUnsavedUploads.clear();
          showToast(res.source === 'd1' ? 'Book & manual pages saved to Cloudflare D1!' : 'Book & manual pages saved!');
        } catch (err) {
          showToast(err.message || 'Could not save book.', true);
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    }

    populateBookCategorySelect();
    window.addEventListener('duburi:categories-updated', function () { populateBookCategorySelect(); });
    const bkAccPanel = document.getElementById('bk-access-panel');
    if (bkAccPanel) {
      bkAccPanel.addEventListener('change', function (e) {
        if (e.target.name === 'bk-access-level') {
          bkAccessLevel = e.target.value === 'private' ? 'private' : 'members';
          syncBookAccessUI();
          return;
        }
        if (e.target.type === 'checkbox' && e.target.closest('#bk-access-users-list')) {
          const em = String(e.target.value || '').trim().toLowerCase();
          if (e.target.checked) {
            if (!bkAllowedUsers.includes(em)) bkAllowedUsers.push(em);
          } else {
            bkAllowedUsers = bkAllowedUsers.filter(x => x !== em);
          }
          syncBookAccessUI();
        }
      });
      document.getElementById('bk-access-user-search')?.addEventListener('input', function (e) {
        bkAccessSearch = e.target.value;
        syncBookAccessUI();
      });
      document.getElementById('bk-access-manual-add')?.addEventListener('click', function () {
        const inp = document.getElementById('bk-access-manual-email');
        const em = String(inp?.value || '').trim().toLowerCase();
        if (!em || !em.includes('@')) { showToast('Enter a valid email address.', true); return; }
        if (!bkAllowedUsers.includes(em)) bkAllowedUsers.push(em);
        if (inp) inp.value = '';
        syncBookAccessUI();
        showToast('Granted book access to ' + em);
      });
    }

    document.getElementById('bk-access-type')?.addEventListener('change', function (e) {
      const isP = e.target.value === 'premium';
      const pf = document.getElementById('bk-price-field');
      const prevF = document.getElementById('bk-preview-pages-field');
      if (pf) pf.hidden = !isP;
      if (prevF) prevF.hidden = !isP;
      renderPagesEditor();
    });
    document.getElementById('bk-preview-pages')?.addEventListener('input', function () {
      renderPagesEditor();
    });
    document.getElementById('bk-lang-mode')?.addEventListener('change', function () {
      syncBookLangModeUI();
      renderPagesEditor();
    });
    window.DuburiBooksAdmin = { refresh: refreshBooks };
    const initBookView = (new URLSearchParams(window.location.search).get('view') || '').toLowerCase();
    if (initBookView === 'books') {
      refreshBooks();
    }
  }


  document.addEventListener('DOMContentLoaded', function () {
    initBooksAdminPanel();
  });
})();
