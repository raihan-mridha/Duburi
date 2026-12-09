/* Duburi 3D Book Reader Media, PaperSound Synthesizer, Fullscreen Overlay & Chapter Audio Player */
(function () {
  'use strict';
  const __B = window.__DuburiBooks;
  if (!__B) return;
  const {
    escHtml,
    formatBookAudioTime,
    formatBookInlineWithFootnotes,
    normalizeBookSpaces,
    parseBookListLine,
    parseInlineBookImageToken,
    renderBookNestedList,
    renderBookTableBlock,
    resolveBookAudioSrc
  } = __B;

  const BOOK_FLOW_PARSE_CACHE = new Map();

  function ensureBookFsOverlay() {
    let el = document.getElementById('duburi-book-fs-overlay');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'duburi-book-fs-overlay';
    el.className = 'duburi-book-fs-overlay';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Duburi 3D Book Reader');
    el.hidden = true;
    el.innerHTML =
      '<button type="button" id="book-overlay-close-btn" class="book-overlay-close-btn" aria-label="Close Book">' +
        '<span aria-hidden="true">&times;</span><span>Close Book</span>' +
      '</button>' +
      '<div id="book-page-status" class="book-page-status" aria-live="polite">Front Cover</div>' +
      '<button type="button" id="book-prev-btn" class="book-edge-nav book-edge-nav--prev" aria-label="Previous page">&larr;</button>' +
      '<button type="button" id="book-next-btn" class="book-edge-nav book-edge-nav--next" aria-label="Next page">&rarr;</button>' +
      '<div id="book-reader-viewport" class="book-viewport">' +
        '<div id="book-open-loader" class="book-open-loader" aria-hidden="true"><span class="book-open-loader__mark">' + DUBURI_EMBLEM_SVG + '</span></div>' +
        '<div id="book-physical-shell" class="book-physical-shell">' +
          '<span class="book-desk-shadow" aria-hidden="true"></span>' +
          '<div id="book-stack-left" class="book-stack book-stack--left is-empty" aria-hidden="true"></div>' +
          '<div id="book-flip-stage" class="book-flip-stage" aria-label="Interactive book pages"></div>' +
          '<div id="book-stack-right" class="book-stack book-stack--right" aria-hidden="true"></div>' +
        '</div>' +
        '<div class="book-mobile-nav" role="group" aria-label="Turn book pages">' +
          '<button type="button" id="book-mob-prev" class="book-mob-nav-btn" aria-label="Previous page"><span class="book-mob-nav-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg></span><span>Prev</span></button>' +
          '<button type="button" id="book-mob-next" class="book-mob-nav-btn" aria-label="Next page"><span>Next</span><span class="book-mob-nav-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg></span></button>' +
        '</div>' +
      '</div>' +
      '<div id="book-float-bar" class="reader-float-bar" role="toolbar" aria-label="Book reading controls"></div>';
    document.body.appendChild(el);
    return el;
  }

  function requestBookFullscreenSync(overlayEl, onUnavailable) {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      if (typeof onUnavailable === 'function') onUnavailable();
      return;
    }
    const doneFail = function () { if (typeof onUnavailable === 'function') onUnavailable(); };
    const callFs = function (target) {
      if (!target) return null;
      const fn = target.requestFullscreen || target.webkitRequestFullscreen || target.msRequestFullscreen;
      if (typeof fn !== 'function') return null;
      try {
        try { return fn.call(target, { navigationUI: 'hide' }); }
        catch (_) { return fn.call(target); }
      } catch (_) { return null; }
    };
    const p1 = callFs(overlayEl);
    if (p1 && typeof p1.catch === 'function') {
      p1.catch(function () {
        const p2 = callFs(document.documentElement);
        if (p2 && typeof p2.catch === 'function') p2.catch(doneFail);
        else if (!p2) doneFail();
      });
    } else if (!p1) {
      const p2 = callFs(document.documentElement);
      if (p2 && typeof p2.catch === 'function') p2.catch(doneFail);
      else if (!p2) doneFail();
    }
  }


  const ICON_FS_ENTER_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/>' +
      '<line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>' +
    '</svg>';
  const ICON_FS_EXIT_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/>' +
      '<line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/>' +
    '</svg>';
  const ICON_BOOK_CLOSE_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>' +
    '</svg>';

  function syncFullscreenToggleBtn() {
    const btn = document.getElementById('book-fs-toggle-btn');
    if (!btn) return;
    const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    btn.setAttribute('aria-pressed', String(isFs));
    btn.setAttribute('aria-label', isFs ? 'Exit fullscreen' : 'Enter fullscreen');
    btn.setAttribute('title', isFs ? 'Exit fullscreen' : 'Enter fullscreen');
    btn.classList.toggle('is-fs-active', isFs);
    btn.innerHTML = isFs ? ICON_FS_EXIT_SVG : ICON_FS_ENTER_SVG;
  }

  function toggleBookFullscreen(targetEl) {
    const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    if (isFs) {
      try {
        if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
          document.exitFullscreen().catch(function () {});
        } else if (document.webkitFullscreenElement && typeof document.webkitExitFullscreen === 'function') {
          document.webkitExitFullscreen();
        }
      } catch (_) {}
    } else {
      requestBookFullscreenSync(targetEl || document.getElementById('duburi-book-fs-overlay') || document.documentElement);
    }
  }


  /* ========================================================================
     0 KB WEB AUDIO API 3-STAGE PAPER PAGE-TURN SYNTHESIZER (0.45s)
     1. Initial Lift  (0.00s - 0.08s): quiet high-passed noise (finger lifting edge)
     2. Paper Arc     (0.08s - 0.32s): pink/white noise bandpass sweep 800->2400->900Hz
     3. Page Settle   (0.30s - 0.45s): gentle low-passed soft flap around 250-400Hz
     - Random ±8% pitch/filter variation per flip
     - Single reused AudioContext resumed on first tap/click
     - Persistent Mute / Sound toggle
     ======================================================================== */
  const PaperSound = (function () {
    const MUTE_KEY = 'duburi_book_sound_muted';
    let ctx = null;
    let noiseBuffer = null;
    let muted = false;

    try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (_) { muted = false; }

    function isMuted() {
      return muted;
    }

    function setMuted(val) {
      muted = Boolean(val);
      try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (_) {}
      return muted;
    }

    function toggleMute() {
      return setMuted(!muted);
    }

    function getCtx() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) {
        try { ctx = new AC(); } catch (_) { return null; }
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
      return ctx;
    }

    // Build a single 0.6s blended pink/white noise buffer once on the reused AudioContext
    function getNoiseBuffer(ac) {
      if (noiseBuffer && noiseBuffer.sampleRate === ac.sampleRate) return noiseBuffer;
      const sr = ac.sampleRate;
      const len = Math.floor(sr * 0.6);
      const buf = ac.createBuffer(1, len, sr);
      const ch = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.16;
        b6 = w * 0.115926;
        // Smooth organic blend of warm pink + subtle white crispness
        ch[i] = pink * 0.86 + w * 0.14;
      }
      noiseBuffer = buf;
      return buf;
    }

    function unlock() {
      const ac = getCtx();
      if (ac) getNoiseBuffer(ac);
    }

    function playTurn(isSoftSettle, dir) {
      if (muted) return;
      const ac = getCtx();
      if (!ac) return;
      try {
        const buf = getNoiseBuffer(ac);
        const now = ac.currentTime;
        // Organic ±8% pitch & filter variation per flip (0.92 .. 1.08)
        const v = 0.92 + Math.random() * 0.16;

        // Shared master gain + gentle directional stereo pan
        const master = ac.createGain();
        master.gain.setValueAtTime(0.56, now);

        if (typeof ac.createStereoPanner === 'function') {
          const pan = ac.createStereoPanner();
          if (isSoftSettle) {
            pan.pan.setValueAtTime(0.28, now);
          } else {
            const startP = dir === -1 ? -0.38 : 0.38;
            pan.pan.setValueAtTime(startP, now);
            pan.pan.linearRampToValueAtTime(-startP, now + 0.45);
          }
          master.connect(pan);
          pan.connect(ac.destination);
        } else {
          master.connect(ac.destination);
        }

        // Ultra-soft corner-fold whisper for dog-ear taps / gentle cancels
        if (isSoftSettle) {
          const s = ac.createBufferSource();
          s.buffer = buf;
          s.playbackRate.setValueAtTime(v, now);
          const hp = ac.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.setValueAtTime(1650 * v, now);
          const lp = ac.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(3600 * v, now);
          const g = ac.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.045, now + 0.038);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.115);
          s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(master);
          s.start(now, Math.random() * 0.2, 0.12);
          return;
        }

        // --- STAGE 1: GENTLE PAPER LIFT (0.00s - 0.08s) ---
        const s1 = ac.createBufferSource();
        s1.buffer = buf;
        s1.playbackRate.setValueAtTime(v, now);
        const hp1 = ac.createBiquadFilter();
        hp1.type = 'highpass';
        hp1.frequency.setValueAtTime(1950 * v, now);
        const lp1 = ac.createBiquadFilter();
        lp1.type = 'lowpass';
        lp1.frequency.setValueAtTime(4100 * v, now);
        const g1 = ac.createGain();
        g1.gain.setValueAtTime(0.0001, now);
        g1.gain.linearRampToValueAtTime(0.042, now + 0.032);
        g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
        s1.connect(hp1); hp1.connect(lp1); lp1.connect(g1); g1.connect(master);
        s1.start(now, 0.0, 0.09);

        // --- STAGE 2: SOFT SILKY PAPER ARC (0.08s - 0.32s) ---
        const s2 = ac.createBufferSource();
        s2.buffer = buf;
        s2.playbackRate.setValueAtTime(v, now + 0.07);
        const bp2 = ac.createBiquadFilter();
        bp2.type = 'bandpass';
        bp2.Q.setValueAtTime(1.15, now + 0.07);
        bp2.frequency.setValueAtTime(680 * v, now + 0.075);
        bp2.frequency.exponentialRampToValueAtTime(1750 * v, now + 0.195);
        bp2.frequency.exponentialRampToValueAtTime(720 * v, now + 0.325);
        const lp2 = ac.createBiquadFilter();
        lp2.type = 'lowpass';
        lp2.frequency.setValueAtTime(3200 * v, now + 0.075);
        const g2 = ac.createGain();
        g2.gain.setValueAtTime(0.0001, now + 0.075);
        g2.gain.linearRampToValueAtTime(0.14, now + 0.178);
        g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.335);
        s2.connect(bp2); bp2.connect(lp2); lp2.connect(g2); g2.connect(master);
        s2.start(now + 0.075, 0.11, 0.27);

        // --- STAGE 3: WARM SOFT PAGE SETTLE (0.30s - 0.45s) ---
        const s3 = ac.createBufferSource();
        s3.buffer = buf;
        s3.playbackRate.setValueAtTime(v, now + 0.295);
        const hp3 = ac.createBiquadFilter();
        hp3.type = 'highpass';
        hp3.frequency.setValueAtTime(125 * v, now + 0.295);
        const lp3 = ac.createBiquadFilter();
        lp3.type = 'lowpass';
        lp3.Q.setValueAtTime(0.95, now + 0.295);
        lp3.frequency.setValueAtTime(320 * v, now + 0.295);
        lp3.frequency.exponentialRampToValueAtTime(210 * v, now + 0.45);
        const g3 = ac.createGain();
        g3.gain.setValueAtTime(0.0001, now + 0.295);
        g3.gain.linearRampToValueAtTime(0.125, now + 0.35);
        g3.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
        s3.connect(hp3); hp3.connect(lp3); lp3.connect(g3); g3.connect(master);
        s3.start(now + 0.295, 0.25, 0.17);
      } catch (_) {}
    }

    return {
      unlock: unlock,
      playTurn: playTurn,
      isMuted: isMuted,
      setMuted: setMuted,
      toggleMute: toggleMute
    };
  })();


  function parseChapterToFlowBlocks(book, showFlowToc, ch, chIdx, lang) {
    const useBnCh = (lang === 'bn')
      ? (Boolean(String(ch.content_bn || '').trim()) || !String(ch.content_en || '').trim())
      : !String(ch.content_en || '').trim();
    const rawText = useBnCh ? String(ch.content_bn || '') : String(ch.content_en || '');
    const rawTitle = (useBnCh && ch.title_bn) ? ch.title_bn : (ch.title_en || ch.title_bn || '');
    const chTitle = showFlowToc ? (rawTitle || ('Chapter ' + (chIdx + 1))) : rawTitle;
    const pCacheKey = [book.id || book.slug, ch.id || chIdx, useBnCh ? 'bn' : 'en', chTitle.length, rawText.length].join(':');
    if (BOOK_FLOW_PARSE_CACHE.has(pCacheKey)) {
      return BOOK_FLOW_PARSE_CACHE.get(pCacheKey);
    }

    const allLines = normalizeBookSpaces(rawText).split('\n');
    const footnoteMap = {};
    const keptLines = [];
    allLines.forEach(function (ln) {
      const fnM = ln.match(/^\[\^([A-Za-z0-9_-]{1,12})\]:\s*(.+)$/);
      if (fnM) footnoteMap[fnM[1]] = fnM[2].trim();
      else keptLines.push(ln);
    });

    const blocks = [];
    const rawParas = keptLines.join('\n').split(/\n{2,}/);
    const firstTrim = rawParas.length ? rawParas[0].trim() : '';
    if (chTitle && !firstTrim.startsWith('## ')) {
      blocks.push({ kind: 'heading', html: '<h2>' + formatBookInlineWithFootnotes(chTitle) + '</h2>', weight: chTitle.length + 20, fnIds: [] });
    }

    const extractFnIds = function (s) {
      const ids = [];
      String(s || '').replace(/\[\^([A-Za-z0-9_-]{1,12})\]/g, function (_, id) {
        if (footnoteMap[id] && !ids.includes(id)) ids.push(id);
        return '';
      });
      return ids;
    };

    rawParas.forEach(function (blk) {
      const t = blk.trim();
      if (!t) return;
      const imgTok = parseInlineBookImageToken(t);
      if (imgTok && isSafeBookImageUrl(imgTok.url)) {
        blocks.push({
          kind: 'image',
          url: imgTok.url,
          align: imgTok.align,
          size: imgTok.size,
          caption: imgTok.caption || '',
          weight: 180,
          fnIds: []
        });
        return;
      }
      if (t.startsWith('## ')) {
        blocks.push({ kind: 'heading', html: '<h2>' + formatBookInlineWithFootnotes(t.slice(3).trim()) + '</h2>', weight: t.length + 15, fnIds: extractFnIds(t) });
        return;
      }
      if (t.startsWith('### ')) {
        blocks.push({ kind: 'heading', html: '<h3 class="book-subhead">' + formatBookInlineWithFootnotes(t.slice(4).trim()) + '</h3>', weight: t.length + 10, fnIds: extractFnIds(t) });
        return;
      }
      if (t.startsWith('> ')) {
        const qRaw = t.split('\n').map(l => l.replace(/^>\s?/, '')).join('\n').trim();
        blocks.push({ kind: 'quote', raw: qRaw, html: '<blockquote>' + formatBookInlineWithFootnotes(qRaw).replace(/\n/g, '<br>') + '</blockquote>', weight: t.length, fnIds: extractFnIds(t) });
        return;
      }
      const rawLines = blk.replace(/^\n+|\n+$/g, '').split('\n').filter(l => l.trim().length > 0);
      if (rawLines.length >= 2 && rawLines[0].includes('|') && /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(rawLines[1].trim())) {
        blocks.push({ kind: 'table', html: renderBookTableBlock(rawLines), weight: t.length + 80, fnIds: extractFnIds(t) });
        return;
      }
      if (rawLines.length && rawLines.every(l => Boolean(parseBookListLine(l)))) {
        blocks.push({ kind: 'list', lines: rawLines, html: renderBookNestedList(rawLines), weight: t.length, fnIds: extractFnIds(t) });
        return;
      }
      if (rawLines.some(l => Boolean(parseBookListLine(l)))) {
        let listBuf = [];
        let paraBuf = [];
        const pushP = function () {
          if (paraBuf.length) {
            const pTxt = paraBuf.join('\n');
            blocks.push({ kind: 'para', raw: pTxt, html: '<p>' + formatBookInlineWithFootnotes(pTxt).replace(/\n/g, '<br>') + '</p>', weight: pTxt.length, fnIds: extractFnIds(pTxt) });
            paraBuf = [];
          }
        };
        const pushL = function () {
          if (listBuf.length) {
            blocks.push({ kind: 'list', lines: listBuf.slice(), html: renderBookNestedList(listBuf), weight: listBuf.join(' ').length, fnIds: extractFnIds(listBuf.join('\n')) });
            listBuf = [];
          }
        };
        rawLines.forEach(function (ln) {
          if (parseBookListLine(ln)) { pushP(); listBuf.push(ln); }
          else { pushL(); paraBuf.push(ln.trim()); }
        });
        pushP();
        pushL();
        return;
      }
      if (rawLines.length > 1) {
        rawLines.forEach(function (ln) {
          const pLine = ln.trim();
          if (!pLine) return;
          blocks.push({ kind: 'para', raw: pLine, html: '<p>' + formatBookInlineWithFootnotes(pLine) + '</p>', weight: pLine.length, fnIds: extractFnIds(pLine) });
        });
        return;
      }
      blocks.push({ kind: 'para', raw: t, html: '<p>' + formatBookInlineWithFootnotes(t) + '</p>', weight: t.length, fnIds: extractFnIds(t) });
    });

    const parsedOut = { chTitle: chTitle, useBn: useBnCh, blocks: blocks, footnoteMap: footnoteMap };
    if (BOOK_FLOW_PARSE_CACHE.size > 160) BOOK_FLOW_PARSE_CACHE.clear();
    BOOK_FLOW_PARSE_CACHE.set(pCacheKey, parsedOut);
    return parsedOut;
  }

  function mountBookAudioDock(ctx) {
    const readerHost = ctx.readerHost;
    const book = ctx.book;
    const isFlowChapterBook = ctx.isFlowChapterBook;
    const rawFlowChapters = ctx.rawFlowChapters;
    const syncMobileAudioDockPosition = ctx.syncMobileAudioDockPosition;
    const jumpToPhysicalPage = ctx.jumpToPhysicalPage;
    const audioHooks = {
      set cleanup(fn) { ctx.setCleanup(fn); },
      set rebuildTimeline(fn) { ctx.setRebuildTimeline(fn); },
      set syncForPosition(fn) { ctx.setSyncForPosition(fn); }
    };
    // Mount ONLY a lightweight static Listen pill on book open — NO <audio> element, NO metadata fetch, NO chapter binding!
    const bDock = document.createElement('div');
    bDock.id = 'duburi-book-float-audio';
    bDock.className = 'duburi-audio-dock duburi-audio-dock--book';
    bDock.innerHTML =
      '<div class="dfa-morph" role="region" aria-label="Chapter audio player">' +
        '<button type="button" id="bdfa-fab" class="dfa-fab" aria-expanded="false" aria-label="Listen to book chapter audio" title="Listen to Chapter Audio">' +
          '<span class="dfa-fab__ic" aria-hidden="true">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>' +
          '</span>' +
          '<span class="dfa-fab__label">Listen</span>' +
          '<span class="dfa-fab__pulse" aria-hidden="true"></span>' +
        '</button>' +
      '</div>';
    readerHost.appendChild(bDock);
    syncMobileAudioDockPosition();

    audioHooks.cleanup = function () {
      document.body.classList.remove('is-book-audio-expanded');
      bDock.remove();
    };

    let lazyAudioMounted = false;
    let openAndPlayAudioFn = null;

    function mountLazyBookAudioEngine() {
      if (lazyAudioMounted) return;
      lazyAudioMounted = true;

      const AUDIO_PROG_KEY = 'duburi_book_audio_prog_v80';
      const SPEEDS = [1, 1.25, 1.5, 1.75, 2];
      let bSpeedIdx = 0;
      let bExpanded = false;
      let activeChapterIdx = -1;
      let activeSpreadChapters = [];
      let savedChapterId = '';
      let pendingRestoreTime = 0;
      let suppressNextSync = false;
      let restoredOnce = false;
      let audioTimeline = [];

      try {
        const allProg = JSON.parse(localStorage.getItem(AUDIO_PROG_KEY) || '{}') || {};
        const saved = allProg[book.slug];
        if (saved && typeof saved === 'object') {
          const spIdx = SPEEDS.indexOf(Number(saved.speed));
          if (spIdx >= 0) bSpeedIdx = spIdx;
          savedChapterId = String(saved.chapterId || '');
          pendingRestoreTime = Math.max(0, Number(saved.time) || 0);
        }
      } catch (_) {}

      const explicitChapterAudioTracks = (Array.isArray(book.audio_chapters) ? book.audio_chapters : [])
        .filter(c => c && String(c.audio_url || '').trim())
        .map(function (c, idx) {
          return {
            id: String(c.id || ('ch-' + (idx + 1))),
            chapter_id: String(c.id || ''),
            title: String(c.title || ('Chapter ' + (idx + 1))).trim(),
            start_page: Math.max(1, parseInt(c.start_page, 10) || 1),
            audio_url: resolveBookAudioSrc(c.audio_url)
          };
        });

      function buildTimeline(tocList) {
        const tocSrc = Array.isArray(tocList) && tocList.length ? tocList : ctx.getBookTocChapters();
        const pageLevelAudioTracks = ctx.getAllPages()
          .filter(p => p && p.type === 'interior' && String(p.audio_url || '').trim())
          .map(function (p) {
            const chMatch = tocSrc.find(c => c.id === p.chapter_id);
            return {
              id: 'pg-aud-' + p.pageNumber,
              chapter_id: p.chapter_id || '',
              title: chMatch ? (chMatch.title + ' · Page ' + p.pageNumber) : ('Page ' + p.pageNumber),
              start_page: p.pageNumber,
              audio_url: resolveBookAudioSrc(p.audio_url)
            };
          });

        if (isFlowChapterBook) {
          audioTimeline = rawFlowChapters.map(function (c, idx) {
            const cid = String(c.id || ('bch-' + (idx + 1)));
            const tocHit = tocSrc.find(function (t) { return t.id === cid; }) || tocSrc[idx];
            const expHit = explicitChapterAudioTracks.find(function (e) {
              return e.id === cid || (tocHit && e.start_page === tocHit.start_page);
            });
            const rawAud = String(c.audio_url || '').trim();
            const audUrl = rawAud ? resolveBookAudioSrc(rawAud) : (expHit ? expHit.audio_url : '');
            const localizedTitle = (ctx.getActiveLang() === 'bn' && c.title_bn)
              ? c.title_bn
              : (c.title_en || c.title_bn || (tocHit ? tocHit.title : ('Chapter ' + (idx + 1))));
            return {
              id: cid,
              chapter_id: cid,
              title: String(localizedTitle).trim(),
              start_page: (tocHit && tocHit.start_page) ? tocHit.start_page : (idx + 2),
              audio_url: audUrl
            };
          }).sort(function (a, b) { return a.start_page - b.start_page; });
        } else if (tocSrc.length > 0) {
          const sortedToc = tocSrc.slice().sort(function (a, b) { return a.start_page - b.start_page; });
          audioTimeline = sortedToc.map(function (ch, idx) {
            const nextStart = sortedToc[idx + 1] ? sortedToc[idx + 1].start_page : Infinity;
            const matchExp = explicitChapterAudioTracks.find(function (e) {
              return e.start_page >= ch.start_page && e.start_page < nextStart;
            });
            const matchPg = pageLevelAudioTracks.find(function (p) {
              return p.chapter_id === ch.id || (p.start_page >= ch.start_page && p.start_page < nextStart);
            });
            return {
              id: ch.id,
              chapter_id: ch.id,
              title: ch.title,
              start_page: ch.start_page,
              audio_url: matchExp ? matchExp.audio_url : (matchPg ? matchPg.audio_url : '')
            };
          });
        } else {
          const merged = {};
          explicitChapterAudioTracks.forEach(function (t) { merged[t.start_page] = t; });
          pageLevelAudioTracks.forEach(function (t) { merged[t.start_page] = t; });
          audioTimeline = Object.values(merged).sort(function (a, b) { return a.start_page - b.start_page; });
        }
      }
      buildTimeline(ctx.getBookTocChapters());

      // Inject inline controls & <audio preload="none"> ONLY now on first Listen click!
      const morphHost = bDock.querySelector('.dfa-morph');
      const inlineFrag = document.createElement('div');
      inlineFrag.id = 'bdfa-inline';
      inlineFrag.className = 'dfa-inline';
      inlineFrag.setAttribute('aria-hidden', 'true');
      inlineFrag.innerHTML =
        '<div class="dfa-inline__row1">' +
          '<span id="bdfa-title" class="dfa-inline__title">Chapter Audio</span>' +
          '<div id="bdfa-ch-switch" class="dfa-ch-switch" role="group" aria-label="Switch chapter audio on this spread" hidden></div>' +
          '<button type="button" id="bdfa-speed" class="dfa-inline__speed" aria-label="Playback speed" title="Cycle playback speed">' + SPEEDS[bSpeedIdx] + 'x</button>' +
          '<button type="button" id="bdfa-close" class="dfa-inline__close" aria-label="Close audio player" title="Close player">&times;</button>' +
        '</div>' +
        '<div class="dfa-inline__row2">' +
          '<button type="button" id="bdfa-play" class="dfa-inline__play" aria-label="Play audio">&#9654;</button>' +
          '<input id="bdfa-range" class="dfa-inline__range" type="range" min="0" max="1000" step="1" value="0" aria-label="Chapter audio progress">' +
          '<span id="bdfa-time" class="dfa-inline__time">0:00</span>' +
        '</div>';
      const bAudEl = document.createElement('audio');
      bAudEl.id = 'bdfa-audio';
      bAudEl.setAttribute('preload', 'none');
      if (morphHost) {
        morphHost.appendChild(inlineFrag);
        morphHost.appendChild(bAudEl);
      }

      audioHooks.cleanup = function () {
        document.body.classList.remove('is-book-audio-expanded');
        try { bAudEl.pause(); bAudEl.currentTime = 0; bAudEl.removeAttribute('src'); bAudEl.load(); } catch (_) {}
        bDock.remove();
      };

      const bFab = bDock.querySelector('#bdfa-fab');
      const bPlayBtn = inlineFrag.querySelector('#bdfa-play');
      const bSpeedBtn = inlineFrag.querySelector('#bdfa-speed');
      const bCloseBtn = inlineFrag.querySelector('#bdfa-close');
      const bRange = inlineFrag.querySelector('#bdfa-range');
      const bTime = inlineFrag.querySelector('#bdfa-time');
      const bTitle = inlineFrag.querySelector('#bdfa-title');
      const bChSwitch = inlineFrag.querySelector('#bdfa-ch-switch');

      const saveBookAudioProgress = function () {
        const ch = activeChapterIdx >= 0 ? audioTimeline[activeChapterIdx] : null;
        if (!bAudEl || !ch || !ch.audio_url) return;
        try {
          const allProg = JSON.parse(localStorage.getItem(AUDIO_PROG_KEY) || '{}') || {};
          allProg[book.slug] = {
            chapterId: ch.id,
            time: Math.floor(bAudEl.currentTime || 0),
            speed: SPEEDS[bSpeedIdx],
            updatedAt: Date.now()
          };
          localStorage.setItem(AUDIO_PROG_KEY, JSON.stringify(allProg));
        } catch (_) {}
      };

      function resolveChapterIndexForPage(pageNum) {
        if (!audioTimeline.length || !pageNum || pageNum < 1) return -1;
        if (pageNum < audioTimeline[0].start_page) return -1;
        let matchIdx = -1;
        for (let i = 0; i < audioTimeline.length; i++) {
          if (audioTimeline[i].start_page <= pageNum) matchIdx = i;
        }
        return matchIdx;
      }

      function resolveChapterIndexForPageObj(pg) {
        if (!audioTimeline.length || !pg || pg.type !== 'interior') return -1;
        if (pg.chapter_id) {
          const byId = audioTimeline.findIndex(function (t) { return t && t.chapter_id === pg.chapter_id; });
          if (byId >= 0) return byId;
        }
        if (typeof pg.chapter_idx === 'number' && pg.chapter_idx >= 0 && pg.chapter_idx < audioTimeline.length) {
          return pg.chapter_idx;
        }
        return resolveChapterIndexForPage(pg.pageNumber);
      }

      function isCoverPageObj(pg) {
        return Boolean(!pg || pg.type === 'cover-front' || pg.type === 'cover-back');
      }

      function getVisibleSpreadChapterInfo(pos) {
        if (!audioTimeline.length) {
          return { isCoverOnly: true, primaryIdx: -1, spreadChapters: [] };
        }
        if (ctx.getIsMobile()) {
          const pg = ctx.getAllPages()[pos];
          if (!pg || pg.type !== 'interior') {
            return { isCoverOnly: true, primaryIdx: -1, spreadChapters: [] };
          }
          const chIdx = resolveChapterIndexForPageObj(pg);
          if (chIdx < 0) return { isCoverOnly: true, primaryIdx: -1, spreadChapters: [] };
          return { isCoverOnly: false, primaryIdx: chIdx, spreadChapters: [chIdx] };
        }
        if (pos <= 0 || pos >= ctx.getDesktopLeaves().length) {
          return { isCoverOnly: true, primaryIdx: -1, spreadChapters: [] };
        }
        const leftPg = ctx.getDesktopLeaves()[pos - 1] ? ctx.getDesktopLeaves()[pos - 1].back : null;
        const rightPg = ctx.getDesktopLeaves()[pos] ? ctx.getDesktopLeaves()[pos].front : null;
        if (isCoverPageObj(leftPg) && isCoverPageObj(rightPg)) {
          return { isCoverOnly: true, primaryIdx: -1, spreadChapters: [] };
        }
        const leftCh = resolveChapterIndexForPageObj(leftPg);
        const rightCh = resolveChapterIndexForPageObj(rightPg);
        if (leftCh < 0 && rightCh < 0) {
          return { isCoverOnly: true, primaryIdx: -1, spreadChapters: [] };
        }
        if (leftCh >= 0 && rightCh >= 0 && rightCh !== leftCh && !isCoverPageObj(leftPg) && !isCoverPageObj(rightPg)) {
          return { isCoverOnly: false, primaryIdx: rightCh, spreadChapters: [leftCh, rightCh] };
        }
        const singleCh = rightCh >= 0 ? rightCh : leftCh;
        return { isCoverOnly: false, primaryIdx: singleCh, spreadChapters: [singleCh] };
      }

      function formatCompactAudioTime(curSec, durSec) {
        const c = formatBookAudioTime(curSec || 0);
        if (Number.isFinite(durSec) && durSec > 0) return c + ' / ' + formatBookAudioTime(durSec);
        return c;
      }

      function renderDualChapterSwitchUI() {
        if (!bChSwitch) return;
        const showDual = !ctx.getIsMobile() && Array.isArray(activeSpreadChapters) && activeSpreadChapters.length === 2;
        bChSwitch.hidden = !showDual;
        bDock.classList.toggle('has-dual-ch', showDual);
        if (!showDual) {
          bChSwitch.innerHTML = '';
          return;
        }
        bChSwitch.innerHTML = activeSpreadChapters.map(function (chIdx) {
          const chObj = audioTimeline[chIdx];
          const isActive = chIdx === activeChapterIdx;
          const chTitle = (chObj && chObj.title) ? chObj.title : ('Chapter ' + (chIdx + 1));
          const hasAud = Boolean(chObj && chObj.audio_url);
          return (
            '<button type="button" class="dfa-ch-pill' + (isActive ? ' is-active' : '') + (!hasAud ? ' is-muted' : '') + '" data-switch-ch-idx="' + chIdx + '" aria-pressed="' + String(isActive) + '" title="' + escHtml(chTitle + (hasAud ? '' : ' (No audio)')) + '">' +
              'Ch ' + (chIdx + 1) +
            '</button>'
          );
        }).join('');
      }

      function syncBookAudioUI() {
        const ch = activeChapterIdx >= 0 ? audioTimeline[activeChapterIdx] : null;
        const hasTrack = Boolean(ch && ch.audio_url);
        const playing = Boolean(hasTrack && bAudEl && !bAudEl.paused && !bAudEl.ended);
        bDock.classList.toggle('is-playing', playing);
        bDock.classList.toggle('is-expanded', bExpanded);
        bDock.classList.toggle('is-no-audio', !hasTrack);
        document.body.classList.toggle('is-book-audio-expanded', bExpanded);
        if (bExpanded) {
          requestAnimationFrame(function () {
            if (bExpanded) bDock.classList.add('is-anim-in');
          });
        } else {
          bDock.classList.remove('is-anim-in');
        }
        syncMobileAudioDockPosition();
        renderDualChapterSwitchUI();
        if (bFab) bFab.setAttribute('aria-expanded', String(bExpanded));
        inlineFrag.setAttribute('aria-hidden', String(!bExpanded));
        if (bTitle) {
          if (activeChapterIdx < 0) {
            bTitle.textContent = 'Cover · Audio paused';
          } else if (!hasTrack) {
            bTitle.textContent = (ch && ch.title ? (ch.title + ' · ') : '') + 'No audio for this chapter';
          } else {
            bTitle.textContent = ch.title || ('Chapter ' + (activeChapterIdx + 1));
          }
        }
        if (bPlayBtn) {
          bPlayBtn.disabled = !hasTrack;
          bPlayBtn.innerHTML = playing ? '&#10074;&#10074;' : '&#9654;';
          bPlayBtn.setAttribute('aria-label', playing ? 'Pause audio' : 'Play audio');
        }
        if (bRange) {
          bRange.disabled = !hasTrack;
          if (!hasTrack) bRange.value = '0';
        }
        if (bTime && !hasTrack) bTime.textContent = '--:--';
        if (bSpeedBtn) bSpeedBtn.textContent = SPEEDS[bSpeedIdx] + 'x';
      }

      function stopBookAudioForCover() {
        activeSpreadChapters = [];
        activeChapterIdx = -1;
        if (bAudEl) {
          try {
            bAudEl.pause();
            bAudEl.currentTime = 0;
          } catch (_) {}
        }
        if (bRange) bRange.value = '0';
        if (bTime) bTime.textContent = '--:--';
        syncBookAudioUI();
      }

      audioHooks.rebuildTimeline = function (tocList) {
        buildTimeline(tocList);
        const info = getVisibleSpreadChapterInfo(ctx.getCurrentPos());
        activeSpreadChapters = info.spreadChapters;
        if (info.isCoverOnly) {
          stopBookAudioForCover();
          return;
        }
        syncBookAudioUI();
      };

      function loadBookChapter(idx, autoPlay, restoreSec) {
        if (!audioTimeline.length || !bAudEl) return;
        if (typeof idx !== 'number' || idx < 0 || idx >= audioTimeline.length) {
          stopBookAudioForCover();
          return;
        }
        const ch = audioTimeline[idx];
        activeChapterIdx = idx;
        if (!ch || !ch.audio_url) {
          try { bAudEl.pause(); bAudEl.currentTime = 0; bAudEl.removeAttribute('src'); bAudEl.load(); } catch (_) {}
          if (bRange) bRange.value = '0';
          if (bTime) bTime.textContent = '--:--';
          syncBookAudioUI();
          return;
        }
        const curSrc = bAudEl.getAttribute('src') || '';
        if (curSrc !== ch.audio_url) {
          bAudEl.pause();
          bAudEl.setAttribute('src', ch.audio_url);
          bAudEl.playbackRate = SPEEDS[bSpeedIdx];
          if (bRange) bRange.value = '0';
          if (bTime) bTime.textContent = '0:00';
          pendingRestoreTime = (restoreSec && restoreSec > 0) ? restoreSec : 0;
        } else if (restoreSec === 0 && !autoPlay && bAudEl.paused) {
          bAudEl.currentTime = 0;
          if (bRange) bRange.value = '0';
          if (bTime) bTime.textContent = formatCompactAudioTime(0, bAudEl.duration);
        }
        if (autoPlay) {
          bAudEl.playbackRate = SPEEDS[bSpeedIdx];
          bAudEl.play().catch(function () {});
        }
        syncBookAudioUI();
        saveBookAudioProgress();
      }

      audioHooks.syncForPosition = function (pos) {
        const info = getVisibleSpreadChapterInfo(pos);
        if (suppressNextSync) {
          suppressNextSync = false;
          activeSpreadChapters = info.spreadChapters;
          syncBookAudioUI();
          return;
        }
        // Back cover, front cover, or any non-chapter page: stop immediately & never fall back to Ch 1
        if (info.isCoverOnly || info.primaryIdx < 0) {
          stopBookAudioForCover();
          return;
        }
        activeSpreadChapters = info.spreadChapters;
        const wasPlaying = Boolean(bAudEl && !bAudEl.paused && !bAudEl.ended);
        // On a 2-page spread spanning two chapters, keep playing if one of the visible chapters is already active
        if (wasPlaying && info.spreadChapters.includes(activeChapterIdx)) {
          syncBookAudioUI();
          return;
        }
        if (info.primaryIdx === activeChapterIdx) {
          syncBookAudioUI();
          return;
        }
        loadBookChapter(info.primaryIdx, wasPlaying, 0);
      };

      let closeAnimTimer = null;

      openAndPlayAudioFn = function () {
        clearTimeout(closeAnimTimer);
        bDock.classList.remove('is-closing', 'is-fab-entering');
        const info = getVisibleSpreadChapterInfo(ctx.getCurrentPos());
        bExpanded = true;
        if (info.isCoverOnly || info.primaryIdx < 0) {
          stopBookAudioForCover();
          return;
        }
        activeSpreadChapters = info.spreadChapters;
        const targetIdx = info.primaryIdx;
        const targetCh = audioTimeline[targetIdx];
        const restore = (!restoredOnce && targetCh && targetCh.id === savedChapterId) ? pendingRestoreTime : 0;
        restoredOnce = true;
        loadBookChapter(targetIdx, true, restore);
      };

      if (bChSwitch) {
        bChSwitch.addEventListener('click', function (ev) {
          const pill = ev.target.closest('[data-switch-ch-idx]');
          if (!pill) return;
          const nextIdx = parseInt(pill.getAttribute('data-switch-ch-idx'), 10);
          if (!Number.isFinite(nextIdx) || nextIdx < 0 || nextIdx >= audioTimeline.length) return;
          if (nextIdx === activeChapterIdx && bAudEl && !bAudEl.paused) return;
          loadBookChapter(nextIdx, true, 0);
        });
      }

      if (bCloseBtn) {
        bCloseBtn.addEventListener('click', function () {
          try { bAudEl.pause(); } catch (_) {}
          saveBookAudioProgress();
          if (!bExpanded) return;
          bExpanded = false;
          clearTimeout(closeAnimTimer);
          bDock.classList.remove('is-anim-in');
          bDock.classList.add('is-closing');
          closeAnimTimer = setTimeout(function () {
            if (bExpanded) return;
            bDock.classList.remove('is-closing');
            bDock.classList.add('is-fab-entering');
            syncBookAudioUI();
            requestAnimationFrame(function () {
              bDock.classList.remove('is-fab-entering');
            });
          }, 220);
        });
      }
      if (bPlayBtn) {
        bPlayBtn.addEventListener('click', function () {
          if (activeChapterIdx < 0) return;
          const ch = audioTimeline[activeChapterIdx];
          if (!ch || !ch.audio_url) return;
          if (!bAudEl.getAttribute('src') || bAudEl.getAttribute('src') !== ch.audio_url) {
            loadBookChapter(activeChapterIdx, true, 0);
            return;
          }
          if (bAudEl.paused) {
            bAudEl.playbackRate = SPEEDS[bSpeedIdx];
            bAudEl.play().catch(function () {});
          } else {
            bAudEl.pause();
          }
        });
      }
      if (bSpeedBtn) {
        bSpeedBtn.addEventListener('click', function () {
          bSpeedIdx = (bSpeedIdx + 1) % SPEEDS.length;
          const spd = SPEEDS[bSpeedIdx];
          bAudEl.playbackRate = spd;
          bSpeedBtn.textContent = spd + 'x';
          saveBookAudioProgress();
        });
      }
      if (bRange) {
        bRange.addEventListener('input', function () {
          if (Number.isFinite(bAudEl.duration) && bAudEl.duration > 0) {
            bAudEl.currentTime = (Number(bRange.value) / 1000) * bAudEl.duration;
            if (bTime) bTime.textContent = formatCompactAudioTime(bAudEl.currentTime, bAudEl.duration);
          }
        });
      }
      let lastSaveSec = -1;
      bAudEl.addEventListener('loadedmetadata', function () {
        if (bTime) bTime.textContent = formatCompactAudioTime(bAudEl.currentTime, bAudEl.duration);
        if (pendingRestoreTime > 0 && Number.isFinite(bAudEl.duration) && pendingRestoreTime < bAudEl.duration - 2) {
          bAudEl.currentTime = pendingRestoreTime;
          pendingRestoreTime = 0;
        }
      });
      bAudEl.addEventListener('timeupdate', function () {
        if (bTime) bTime.textContent = formatCompactAudioTime(bAudEl.currentTime, bAudEl.duration);
        if (Number.isFinite(bAudEl.duration) && bAudEl.duration > 0) {
          if (bRange) bRange.value = String(Math.round((bAudEl.currentTime / bAudEl.duration) * 1000));
        }
        const sec = Math.floor(bAudEl.currentTime || 0);
        if (Math.abs(sec - lastSaveSec) >= 3) {
          lastSaveSec = sec;
          saveBookAudioProgress();
        }
      });
      bAudEl.addEventListener('play', syncBookAudioUI);
      bAudEl.addEventListener('pause', function () { syncBookAudioUI(); saveBookAudioProgress(); });
      bAudEl.addEventListener('ended', function () {
        if (activeChapterIdx < 0) {
          stopBookAudioForCover();
          return;
        }
        let nextAudIdx = -1;
        for (let j = activeChapterIdx + 1; j < audioTimeline.length; j++) {
          if (audioTimeline[j] && audioTimeline[j].audio_url) { nextAudIdx = j; break; }
        }
        if (nextAudIdx >= 0) {
          const nextCh = audioTimeline[nextAudIdx];
          loadBookChapter(nextAudIdx, true, 0);
          if (nextCh && nextCh.start_page >= 1) {
            suppressNextSync = true;
            jumpToPhysicalPage(nextCh.start_page);
          }
        } else {
          // Final chapter finished: stop cleanly and reset to 0:00 (never loop back to Chapter 1)
          try {
            bAudEl.pause();
            bAudEl.currentTime = 0;
          } catch (_) {}
          if (bRange) bRange.value = '0';
          if (bTime) bTime.textContent = formatCompactAudioTime(0, bAudEl.duration);
          syncBookAudioUI();
          saveBookAudioProgress();
        }
      });
    }

    const staticFab = bDock.querySelector('#bdfa-fab');
    if (staticFab) {
      staticFab.addEventListener('click', function () {
        mountLazyBookAudioEngine();
        if (typeof openAndPlayAudioFn === 'function') openAndPlayAudioFn();
      });
    }
  }

  window.__DuburiReaderMedia = {
    ensureBookFsOverlay,
    requestBookFullscreenSync,
    syncFullscreenToggleBtn,
    toggleBookFullscreen,
    ICON_FS_ENTER_SVG,
    ICON_FS_EXIT_SVG,
    ICON_BOOK_CLOSE_SVG,
    PaperSound,
    parseChapterToFlowBlocks,
    mountBookAudioDock
  };
})();
