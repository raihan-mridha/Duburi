/* Duburi 3D Interactive Book Reader, Chapter Pagination & Morphing Audio (book.html, library.html, index.html) */
(function () {
  'use strict';
  const __B = window.__DuburiBooks;
  if (!__B) return;
  const {
    BOOK_THEMES,
    DEFAULT_COVER,
    DUBURI_EMBLEM_SVG,
    DUMMY_BOOK,
    ICON_MOON_SVG,
    ICON_SUN_SVG,
    SIZE_LABELS,
    SIZE_STEPS,
    apiGetBook,
    apiRecordBookRead,
    applyBookFormattingVars,
    checkBookReadAccess,
    escHtml,
    formatBookAudioTime,
    formatBookInlineWithFootnotes,
    formatBookPriceLabel,
    formatInlineBookText,
    getActiveBookSession,
    getReaderPrefs,
    isPremiumBook,
    isPrivateBook,
    isSafeBookImageUrl,
    normalizeBookSpaces,
    parseBookListLine,
    parseInlineBookImageToken,
    renderBookNestedList,
    renderBookPageMarkdown,
    renderBookTableBlock,
    resolveBookAudioSrc,
    resolveCoverPrint,
    saveReaderPrefs,
    showToast,
    toBnDigits
  } = __B;

  let activeReaderSessionId = 0;
  let activeReaderTeardown = null;
  let activeReaderRefreshLayout = null;
  let overlaySavedScrollY = 0;
  let overlaySavedTitle = '';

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

  function closeSamePageBookOverlay() {
    const overlayEl = document.getElementById('duburi-book-fs-overlay');
    if (!overlayEl || overlayEl.hidden) return;
    activeReaderSessionId++;

    if (typeof activeReaderTeardown === 'function') {
      try { activeReaderTeardown(); } catch (_) {}
      activeReaderTeardown = null;
    }
    activeReaderRefreshLayout = null;
    overlayEl.querySelectorAll('audio').forEach(function (aud) {
      try { aud.pause(); aud.currentTime = 0; } catch (_) {}
    });

    try {
      if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
        document.exitFullscreen().catch(function () {});
      } else if (document.webkitFullscreenElement && typeof document.webkitExitFullscreen === 'function') {
        document.webkitExitFullscreen();
      }
    } catch (_) {}

    overlayEl.hidden = true;
    document.documentElement.classList.remove(
      'is-book-fs-open', 'reader-theme-white', 'reader-theme-offwhite', 'reader-theme-paper', 'reader-theme-dark'
    );
    document.body.classList.remove(
      'is-book-fs-open', 'page-book-reader', 'is-book-overlay-mode',
      'is-book-loading', 'is-book-ready', 'is-desktop-single-mode', 'has-book-audio', 'is-book-audio-expanded',
      'reader-theme-white', 'reader-theme-offwhite', 'reader-theme-paper', 'reader-theme-dark'
    );
    document.body.removeAttribute('data-reader-size');
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    if (overlaySavedTitle) document.title = overlaySavedTitle;
    try {
      window.scrollTo({ top: overlaySavedScrollY, left: 0, behavior: 'instant' });
    } catch (_) {
      window.scrollTo(0, overlaySavedScrollY);
    }
  }

  // In-memory parsed chapter & paginated HTML caches for instant zero-reparse book re-opens
  const BOOK_FLOW_PARSE_CACHE = new Map();
  const BOOK_FLOW_PAGE_CACHE = new Map();
  let fsChangeDebounceTimer = null;
  let pendingFullscreenSettleResolve = null;

  function resolveFullscreenSettleNow() {
    if (typeof pendingFullscreenSettleResolve === 'function') {
      const fn = pendingFullscreenSettleResolve;
      pendingFullscreenSettleResolve = null;
      fn();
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

  function handleBookFullscreenChange() {
    resolveFullscreenSettleNow();
    syncFullscreenToggleBtn();
    const overlayEl = document.getElementById('duburi-book-fs-overlay');
    const isStandalone = document.body.classList.contains('page-book-reader') && !document.body.classList.contains('is-book-overlay-mode');
    if (!isStandalone && (!overlayEl || overlayEl.hidden)) return;
    clearTimeout(fsChangeDebounceTimer);
    fsChangeDebounceTimer = setTimeout(function () {
      if (typeof activeReaderRefreshLayout === 'function') activeReaderRefreshLayout();
    }, 90);
  }
  document.addEventListener('fullscreenchange', handleBookFullscreenChange);
  document.addEventListener('webkitfullscreenchange', handleBookFullscreenChange);

  function openBookOverlayBySlug(slug) {
    if (!slug) return;
    const overlayEl = ensureBookFsOverlay();
    if (overlayEl.hidden) {
      overlaySavedScrollY = window.scrollY || window.pageYOffset || 0;
      overlaySavedTitle = document.title;
    }

    if (typeof activeReaderTeardown === 'function') {
      try { activeReaderTeardown(); } catch (_) {}
      activeReaderTeardown = null;
    }

    // 1. Immediately mount & paint the active theme surface (#EFF2F6 light / saved theme) BEFORE fullscreen engages
    const initPrefs = getReaderPrefs();
    const initThemeCls = initPrefs.theme === 'dark'
      ? 'reader-theme-dark'
      : (initPrefs.theme === 'offwhite' ? 'reader-theme-offwhite' : (initPrefs.theme === 'light' ? 'reader-theme-paper' : 'reader-theme-white'));

    overlayEl.hidden = false;
    document.documentElement.classList.remove('reader-theme-white', 'reader-theme-offwhite', 'reader-theme-paper', 'reader-theme-dark');
    document.documentElement.classList.add('is-book-fs-open', initThemeCls);
    document.body.classList.remove('reader-theme-white', 'reader-theme-offwhite', 'reader-theme-paper', 'reader-theme-dark', 'is-book-ready');
    document.body.classList.add('is-book-fs-open', 'page-book-reader', 'is-book-overlay-mode', 'is-book-loading', initThemeCls);
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    // 2. Wait cleanly for fullscreen + visualViewport resize to settle (220ms ceiling) so pagination runs ONLY ONCE at final dimensions
    let fsSettled = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    const fsSettlePromise = fsSettled
      ? Promise.resolve()
      : new Promise(function (resolve) {
          let done = false;
          let settleTimer = null;
          let vvRaf = null;
          const vv = window.visualViewport || null;
          const initH = vv ? Math.round(vv.height) : window.innerHeight;
          const onVvResize = function () {
            if (done) return;
            const curH = vv ? Math.round(vv.height) : window.innerHeight;
            if (Math.abs(curH - initH) >= 16) {
              if (vvRaf !== null) cancelAnimationFrame(vvRaf);
              vvRaf = requestAnimationFrame(finish);
            }
          };
          const finish = function () {
            if (done) return;
            done = true;
            pendingFullscreenSettleResolve = null;
            clearTimeout(settleTimer);
            if (vvRaf !== null) { cancelAnimationFrame(vvRaf); vvRaf = null; }
            if (vv && typeof vv.removeEventListener === 'function') {
              vv.removeEventListener('resize', onVvResize);
            }
            requestAnimationFrame(resolve);
          };
          pendingFullscreenSettleResolve = finish;
          if (vv && typeof vv.addEventListener === 'function') {
            vv.addEventListener('resize', onVvResize, { passive: true });
          }
          settleTimer = setTimeout(finish, 220);
        });

    // 3. Request fullscreen on the VERY NEXT animation frame after the light overlay has painted!
    requestAnimationFrame(function () {
      if (overlayEl.hidden) { resolveFullscreenSettleNow(); return; }
      const fn = overlayEl.requestFullscreen || overlayEl.webkitRequestFullscreen || document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
      if (typeof fn !== 'function') {
        resolveFullscreenSettleNow();
        return;
      }
      requestBookFullscreenSync(overlayEl, resolveFullscreenSettleNow);
    });

    initBookReaderPage(slug, { overlayEl: overlayEl, fsSettlePromise: fsSettlePromise });
  }

  window.__duburiOpenBookOverlay = openBookOverlayBySlug;

  // Capture-phase click handler: paints visible light overlay 1 frame BEFORE requestFullscreen() (ZERO black flash!)
  document.addEventListener('click', function (e) {
    const closeBtn = e.target.closest('#book-overlay-close-btn, #book-mob-close-btn');
    if (closeBtn) {
      e.preventDefault();
      e.stopPropagation();
      const overlayEl = document.getElementById('duburi-book-fs-overlay');
      if (overlayEl && !overlayEl.hidden) {
        closeSamePageBookOverlay();
      } else {
        try {
          if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
            document.exitFullscreen().catch(function () {});
          } else if (document.webkitFullscreenElement && typeof document.webkitExitFullscreen === 'function') {
            document.webkitExitFullscreen();
          }
        } catch (_) {}
        window.location.href = 'library.html';
      }
      return;
    }

    const trigger = e.target.closest('[data-open-book-overlay="1"]');
    if (!trigger) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    const slug = trigger.getAttribute('data-book-slug') || '';
    if (!slug) return;

    e.preventDefault();
    e.stopPropagation();
    openBookOverlayBySlug(slug);
  }, true);

  // Global delegated handler for 3D Book Card Flip buttons (guarded if already bound by duburi-books.js)
  if (!window.__duburiBookFlipBound) {
    window.__duburiBookFlipBound = true;
    document.addEventListener('click', function (e) {
      const flipBtn = e.target.closest('[data-flip-book-card]');
      if (!flipBtn) return;
      e.preventDefault();
      e.stopPropagation();
      const item = flipBtn.closest('.book-3d-item');
      if (!item) return;
      const isFlipped = item.classList.toggle('is-flipped');
      flipBtn.setAttribute('aria-pressed', String(isFlipped));
      const lbl = flipBtn.querySelector('.book-neo-flip-btn__lbl');
      if (lbl) lbl.textContent = isFlipped ? 'Front' : 'Flip';
      flipBtn.setAttribute('title', isFlipped ? 'Flip back to front cover' : 'Flip to view back cover');
    });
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

  async function initBookReaderPage(overrideSlug, opts) {
    const viewport = document.getElementById('book-reader-viewport');
    const stageEl = document.getElementById('book-flip-stage');
    const shellEl = document.getElementById('book-physical-shell');
    if (!viewport || !stageEl || !shellEl) return;

    const overlayEl = (opts && opts.overlayEl) || null;
    const isOverlayMode = Boolean(overlayEl);
    const readerHost = overlayEl || document.body;
    const mySessionId = ++activeReaderSessionId;

    const readerDisposers = [];
    function onR(target, type, fn, evOpts) {
      if (!target) return;
      target.addEventListener(type, fn, evOpts);
      readerDisposers.push(function () { target.removeEventListener(type, fn, evOpts); });
    }

    let cleanupAudioFn = null;
    let cleanupRafsFn = null;
    activeReaderTeardown = function () {
      if (typeof cleanupRafsFn === 'function') { try { cleanupRafsFn(); } catch (_) {} }
      if (typeof cleanupAudioFn === 'function') { try { cleanupAudioFn(); } catch (_) {} }
      while (readerDisposers.length) {
        const d = readerDisposers.pop();
        try { d(); } catch (_) {}
      }
      document.getElementById('book-theme-popover')?.remove();
      document.getElementById('book-chapters-popover')?.remove();
      document.getElementById('book-dogear-popover')?.remove();
      document.getElementById('book-preview-unlock-bar')?.remove();
      document.getElementById('book-corner-actions')?.remove();
      document.getElementById('book-fs-toggle-btn')?.remove();
      document.querySelectorAll('.duburi-audio-dock--book').forEach(function (el) { el.remove(); });
      stageEl.innerHTML = '';
      stageEl.style.width = '';
      stageEl.style.height = '';
      const barReset = document.getElementById('book-float-bar');
      if (barReset) barReset.innerHTML = '';
      const stReset = document.getElementById('book-page-status');
      if (stReset) stReset.textContent = 'Front Cover';
      const lStk = document.getElementById('book-stack-left');
      const rStk = document.getElementById('book-stack-right');
      if (lStk) { lStk.style.width = '0px'; lStk.classList.add('is-empty'); }
      if (rStk) { rStk.style.width = '0px'; rStk.classList.remove('is-empty'); }
      let ldrReset = document.getElementById('book-open-loader');
      if (!ldrReset) {
        ldrReset = document.createElement('div');
        ldrReset.id = 'book-open-loader';
        ldrReset.className = 'book-open-loader';
        ldrReset.setAttribute('aria-hidden', 'true');
        viewport.insertBefore(ldrReset, shellEl);
      }
      ldrReset.classList.remove('is-fading-out');
      if (!ldrReset.firstElementChild) {
        ldrReset.innerHTML = '<span class="book-open-loader__mark">' + DUBURI_EMBLEM_SVG + '</span>';
      }
    };

    // Ensure loader badge exists on first open too (hardcoded HTML shells start empty)
    const initLoaderEl = document.getElementById('book-open-loader');
    if (initLoaderEl) {
      initLoaderEl.classList.remove('is-fading-out');
      if (!initLoaderEl.firstElementChild) {
        initLoaderEl.innerHTML = '<span class="book-open-loader__mark">' + DUBURI_EMBLEM_SVG + '</span>';
      }
    }

    function revealBookReader() {
      const ldr = document.getElementById('book-open-loader');
      document.body.classList.remove('is-book-loading');
      document.body.classList.add('is-book-ready');
      if (ldr) {
        ldr.classList.add('is-fading-out');
        setTimeout(function () {
          if (ldr.parentNode && !document.body.classList.contains('is-book-loading')) {
            ldr.classList.remove('is-fading-out');
          }
        }, 200);
      }
    }

    // Wire Back / Return to Books buttons to close overlay (on index/library) or exit fullscreen (on book.html)
    onR(document, 'click', function (e) {
      const againEl = e.target.closest('[data-book-read-again]');
      if (againEl) {
        e.preventDefault();
        jumpToPhysicalPage(0);
        return;
      }
      const backEl = e.target.closest('a.book-back-btn, a.book-back-inner__btn');
      if (!backEl) return;
      if (isOverlayMode) {
        e.preventDefault();
        closeSamePageBookOverlay();
      } else if (document.fullscreenElement) {
        try { document.exitFullscreen().catch(function () {}); } catch (_) {}
      }
    });

    // Resolve slug from overrideSlug (overlay mode) or ?slug=... / /books/:slug (book.html fallback)
    let slug = String(overrideSlug || '').trim();
    if (!slug) {
      const params = new URLSearchParams(window.location.search);
      slug = params.get('slug') || '';
      if (!slug) {
        const m = window.location.pathname.match(/\/books\/([^/]+)\/?$/);
        if (m) slug = decodeURIComponent(m[1]);
      }
    }

    const loaded = await apiGetBook(slug || DUMMY_BOOK.slug, false);
    if (mySessionId !== activeReaderSessionId) return;
    if (!loaded || !loaded.book) {
      stageEl.innerHTML = '<div style="padding:2rem;text-align:center;"><h2>Book not found</h2><p><a href="library.html" class="book-back-inner__btn">Return to Books &rarr;</a></p></div>';
      revealBookReader();
      return;
    }

    const book = loaded.book;
    const readerSess = getActiveBookSession();
    if (readerSess && isPremiumBook(book) && typeof window.duburiEnsureAccessLoaded === 'function') {
      await window.duburiEnsureAccessLoaded();
      if (mySessionId !== activeReaderSessionId) return;
    }
    const bookAccess = checkBookReadAccess(book, readerSess);

    if (!bookAccess.allowed) {
      ['book-prev-btn', 'book-next-btn', 'book-float-bar', 'book-page-status', 'book-stack-left', 'book-stack-right'].forEach(function (elId) {
        const el = document.getElementById(elId);
        if (el) el.hidden = true;
      });
      const mobNav = document.querySelector('.book-mobile-nav');
      if (mobNav) mobNav.hidden = true;

      const returnBookUrl = 'book.html?slug=' + encodeURIComponent(book.slug);
      const signInHref = 'account.html?redirect=' + encodeURIComponent(returnBookUrl);
      const signUpHref = 'account.html?tab=signup&redirect=' + encodeURIComponent(returnBookUrl);
      const coverSrcGate = book.cover_url || DEFAULT_COVER;
      const cpGate = resolveCoverPrint(book);
      const bTitleGate = book.title_en || book.title_bn || 'Duburi Book';
      document.title = bTitleGate + ' — Duburi Books';

      revealBookReader();
      if (bookAccess.reason === 'premium_locked') {
        shellEl.classList.add('book-shell--gated');
        stageEl.innerHTML =
          '<div class="book-access-gate-card book-access-gate-card--only">' +
            '<div class="prem-badge-row" style="justify-content:center;margin-bottom:0.85rem;">' +
              '<span class="prem-badge">Premium Book</span>' +
              (book.price ? '<span class="prem-price">' + escHtml(book.price) + '</span>' : '') +
            '</div>' +
            '<h1 class="reader-access-gate__title">' + escHtml(bTitleGate) + '</h1>' +
            '<p class="reader-access-gate__desc">Unlock full-screen 3D reading, bookmarks, and chapter audio for this volume. Chat with us to ask questions or get payment details.</p>' +
            '<div class="reader-access-gate__actions">' +
              '<button type="button" class="btn btn--coral" data-get-access="1" data-item-type="book" data-item-id="' + escHtml(book.id) + '" data-item-title="' + escHtml(bTitleGate) + '" data-item-price="' + escHtml(formatBookPriceLabel(book)) + '" data-item-code="' + escHtml(book.product_code || '') + '" data-open-url="' + escHtml(returnBookUrl) + '">Get Access &rarr;</button>' +
              '<a href="library.html" class="btn btn--ghost-ocean">&larr; Return to Books</a>' +
            '</div>' +
          '</div>';
        return;
      }
      if (bookAccess.reason === 'private_restricted') {
        shellEl.classList.add('book-shell--gated');
        stageEl.innerHTML =
          '<div class="book-access-gate-card book-access-gate-card--only">' +
            '<div class="reader-access-gate__icon" aria-hidden="true">&#128274;</div>' +
            '<span class="reader-access-gate__kicker">Private Edition &middot; Restricted Access</span>' +
            '<h1 class="reader-access-gate__title">This book is private.</h1>' +
            '<p class="reader-access-gate__desc">This volume has been shared privately with selected members only. Your signed-in account (<strong>' + escHtml(readerSess.email) + '</strong>) does not currently have access.</p>' +
            '<div class="reader-access-gate__actions">' +
              '<a href="library.html" class="btn btn--ocean">&larr; Return to Books</a>' +
              '<a href="account.html" class="btn btn--ghost-ocean">Open My Dashboard</a>' +
            '</div>' +
          '</div>';
        return;
      }

      if (isPrivateBook(book)) {
        shellEl.classList.add('book-shell--gated');
        stageEl.innerHTML =
          '<div class="book-access-gate-card book-access-gate-card--only">' +
            '<div class="reader-access-gate__icon" aria-hidden="true">&#128274;</div>' +
            '<span class="reader-access-gate__kicker">Private Book &middot; Sign In Required</span>' +
            '<h1 class="reader-access-gate__title">Sign in to check access.</h1>' +
            '<p class="reader-access-gate__desc">This book is shared privately with invited Duburi readers. Sign in with your authorized account to open it.</p>' +
            '<div class="reader-access-gate__actions">' +
              '<a href="' + signInHref + '" class="btn btn--coral">Sign In &rarr;</a>' +
              '<a href="' + signUpHref + '" class="btn btn--ocean">Create Free Account</a>' +
            '</div>' +
          '</div>';
        return;
      }

      const coverPrintGateHtml = cpGate.hasText
        ? '<span class="book-3d__wash" aria-hidden="true"></span>' +
          '<div class="book-3d__print">' +
            '<div class="book-3d__print-top">' +
              '<span class="book-3d__imprint">DUBURI EDITIONS</span>' +
              '<span class="book-3d__rule" aria-hidden="true"></span>' +
            '</div>' +
            '<div class="book-3d__print-bottom">' +
              (cpGate.title ? '<h3 class="book-3d__title">' + escHtml(cpGate.title) + '</h3>' : '') +
              (cpGate.subtitle ? '<p class="book-3d__title-bn">' + escHtml(cpGate.subtitle) + '</p>' : '') +
              (cpGate.author ? '<div class="book-3d__author">' + escHtml(cpGate.author) + '</div>' : '') +
            '</div>' +
          '</div>'
        : '';

      shellEl.classList.add('book-shell--gated');
      stageEl.innerHTML =
        '<div class="book-access-gate-wrap">' +
          '<div class="book-access-gate-preview">' +
            '<div class="book-3d-stage">' +
              '<span class="book-3d-shadow" aria-hidden="true"></span>' +
              '<div class="book-3d">' +
                '<div class="book-3d__back-board" aria-hidden="true"></div>' +
                '<div class="book-3d__headband" aria-hidden="true"></div>' +
                '<div class="book-3d__pages-edge" aria-hidden="true"></div>' +
                '<div class="book-3d__cover' + (cpGate.hasText ? '' : ' book-3d__cover--clean') + '">' +
                  '<img class="book-3d__img" src="' + escHtml(coverSrcGate) + '" alt="' + escHtml(bTitleGate) + '">' +
                  coverPrintGateHtml +
                  '<span class="book-3d__spine" aria-hidden="true"></span>' +
                  '<span class="book-3d__sheen" aria-hidden="true"></span>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="book-access-gate-card">' +
            '<div class="reader-access-gate__icon" aria-hidden="true">&#128274;</div>' +
            '<span class="reader-access-gate__kicker">Duburi Books Sanctuary</span>' +
            '<h1 class="reader-access-gate__title">' + escHtml(bTitleGate) + '</h1>' +
            '<p class="reader-access-gate__desc">You are viewing the book preview. Create a free account or sign in to open this full-screen interactive book, flip pages, and save bookmarks.</p>' +
            '<div class="reader-access-gate__actions">' +
              '<a href="' + signInHref + '" class="btn btn--coral">Sign In to Read &rarr;</a>' +
              '<a href="' + signUpHref + '" class="btn btn--ocean">Create Free Account</a>' +
            '</div>' +
          '</div>' +
        '</div>';
      return;
    }

    if (readerSess && typeof apiRecordBookRead === 'function') {
      apiRecordBookRead(book.slug || book.id);
    }

    const isPreviewMode = Boolean(bookAccess.preview || loaded.is_preview);
    const nativeFlowChapters = Array.isArray(loaded.book_chapters)
      ? loaded.book_chapters.filter(c => c && (String(c.content_en || '').trim() || String(c.content_bn || '').trim() || String(c.title_en || '').trim() || String(c.title_bn || '').trim()))
      : [];
    const fallbackPages = (nativeFlowChapters.length === 0)
      ? ((loaded.pages && loaded.pages.length) ? loaded.pages : DUMMY_BOOK.pages)
      : [];
    const hasFullImagePages = fallbackPages.some(p => p && p.page_type === 'image' && isSafeBookImageUrl(p.full_image_url));
    const explicitManualChapters = (Array.isArray(book.chapters) ? book.chapters : [])
      .filter(c => c && String(c.title || '').trim())
      .map(function (c, i) {
        return {
          id: String(c.id || ('chap-' + (i + 1))),
          title: String(c.title).trim(),
          start_page: Math.max(2, parseInt(c.start_page, 10) || 2)
        };
      });

    // Convert manual text-only books into auto-paginated flow chapters so text ALWAYS fits any zoom with zero scroll!
    let rawFlowChapters = nativeFlowChapters;
    let showFlowToc = nativeFlowChapters.length > 0;
    if (nativeFlowChapters.length === 0 && !hasFullImagePages && fallbackPages.length > 0) {
      if (explicitManualChapters.length > 0) {
        showFlowToc = true;
        rawFlowChapters = explicitManualChapters.map(function (ch, ci) {
          const nextStart = explicitManualChapters[ci + 1] ? explicitManualChapters[ci + 1].start_page : Infinity;
          const matching = fallbackPages.filter(function (p, pi) {
            const pNum = Number(p.page_number) || (pi + 1);
            const displayNum = pNum + 1;
            return (p.chapter_id && p.chapter_id === ch.id) || (!p.chapter_id && displayNum >= ch.start_page && displayNum < nextStart);
          });
          const audPg = matching.find(p => p && String(p.audio_url || '').trim());
          return {
            id: ch.id,
            title_en: ch.title,
            title_bn: '',
            content_en: matching.map(p => String(p.content_en || '').trim()).filter(Boolean).join('\n\n'),
            content_bn: matching.map(p => String(p.content_bn || '').trim()).filter(Boolean).join('\n\n'),
            audio_url: audPg ? audPg.audio_url : ''
          };
        }).filter(c => c.content_en || c.content_bn);
      } else {
        showFlowToc = false;
        rawFlowChapters = fallbackPages.map(function (p, pi) {
          return {
            id: String(p.id || ('mpg-' + (pi + 1))),
            title_en: '',
            title_bn: '',
            content_en: String(p.content_en || '').trim(),
            content_bn: String(p.content_bn || '').trim(),
            audio_url: String(p.audio_url || '').trim()
          };
        }).filter(c => c.content_en || c.content_bn);
      }
    }

    const isFlowChapterBook = rawFlowChapters.length > 0;
    const rawLoadedPages = isFlowChapterBook ? [] : fallbackPages;
    let fullBookTotalPages = Math.max(Number(loaded.total_pages) || 0, Number(book.page_count) || 0, rawLoadedPages.length);
    const configuredPreviewCount = Math.max(1, Math.min(500, parseInt(book.preview_pages, 10) || 2));
    let interiorPages = isFlowChapterBook
      ? []
      : (isPreviewMode ? rawLoadedPages.slice(0, Math.min(configuredPreviewCount, rawLoadedPages.length)) : rawLoadedPages);

    if (isPreviewMode) {
      let prevBanner = document.getElementById('book-preview-unlock-bar');
      if (!prevBanner) {
        prevBanner = document.createElement('div');
        prevBanner.id = 'book-preview-unlock-bar';
        prevBanner.className = 'book-preview-unlock-bar';
        readerHost.appendChild(prevBanner);
      }
      const bTitlePrev = book.title_en || book.title_bn || 'Duburi Book';
      prevBanner.innerHTML =
        '<span class="book-preview-unlock-bar__info">' +
          '<strong>Preview</strong>' +
          (isPremiumBook(book) ? (' &middot; <span class="book-preview-unlock-bar__price">' + escHtml(formatBookPriceLabel(book)) + '</span>') : '') +
        '</span>' +
        '<button type="button" class="book-preview-unlock-bar__btn" data-get-access="1" data-item-type="book" data-item-id="' + escHtml(book.id) + '" data-item-title="' + escHtml(bTitlePrev) + '" data-item-price="' + escHtml(formatBookPriceLabel(book)) + '" data-item-code="' + escHtml(book.product_code || '') + '" data-open-url="book.html?slug=' + escHtml(encodeURIComponent(book.slug)) + '">Unlock Full Book &rarr;</button>';
    }
    let bookTocChapters = (isFlowChapterBook && showFlowToc)
      ? rawFlowChapters.map(function (c, i) {
          return {
            id: String(c.id || ('bch-' + (i + 1))),
            title: String(c.title_en || c.title_bn || ('Chapter ' + (i + 1))).trim(),
            title_en: String(c.title_en || '').trim(),
            title_bn: String(c.title_bn || '').trim(),
            start_page: 2
          };
        })
      : (isFlowChapterBook ? [] : explicitManualChapters);
    let hasChapters = bookTocChapters.length > 0;
    let pageOffset = hasChapters ? 1 : 0;
    let totalNumberedPages = interiorPages.length + pageOffset;
    let hasCompletionPage = !isPreviewMode && (isFlowChapterBook ? rawFlowChapters.length > 0 : interiorPages.length > 0);
    let totalPhysicalPages = totalNumberedPages + 2 + (isPreviewMode ? 1 : 0) + (hasCompletionPage ? 1 : 0);
    const explicitMode = String(book.language_mode || '').trim().toLowerCase();
    const pagesHaveEn = isFlowChapterBook
      ? rawFlowChapters.some(c => String(c.content_en || '').trim().length > 0)
      : interiorPages.some(p => p && p.page_type !== 'image' && String(p.content_en || '').trim().length > 0);
    const pagesHaveBn = isFlowChapterBook
      ? rawFlowChapters.some(c => String(c.content_bn || '').trim().length > 0)
      : interiorPages.some(p => p && p.page_type !== 'image' && String(p.content_bn || '').trim().length > 0);
    let hasEnglish = false;
    let hasBangla = false;
    if (explicitMode === 'bn') {
      hasEnglish = false;
      hasBangla = true;
    } else if (explicitMode === 'en') {
      hasEnglish = true;
      hasBangla = false;
    } else if (explicitMode === 'bilingual') {
      hasEnglish = true;
      hasBangla = true;
    } else if (pagesHaveEn || pagesHaveBn) {
      hasEnglish = pagesHaveEn;
      hasBangla = pagesHaveBn;
    } else {
      const tEnR = String(book.title_en || '').trim();
      const tBnR = String(book.title_bn || '').trim();
      const dupBn = Boolean(tEnR && tBnR && tEnR === tBnR && /[\u0980-\u09FF]/.test(tEnR));
      hasBangla = Boolean(tBnR) || /[\u0980-\u09FF]/.test(tEnR);
      hasEnglish = (Boolean(tEnR) && !dupBn && !/[\u0980-\u09FF]/.test(tEnR)) || !hasBangla;
    }
    const isBilingual = hasEnglish && hasBangla;

    const lastPageKey = 'duburi_book_lastpage_' + book.slug;
    const dogEarKey = 'duburi_book_dogears_' + book.slug;

    const prefs = getReaderPrefs();
    let activeLang = isBilingual
      ? (prefs.lang === 'bn' ? 'bn' : 'en')
      : (hasBangla && !hasEnglish ? 'bn' : 'en');

    function readDogEars() {
      try {
        const arr = JSON.parse(localStorage.getItem(dogEarKey) || '[]');
        return Array.isArray(arr)
          ? arr.map(n => parseInt(n, 10)).filter(n => Number.isFinite(n) && n >= 1 && n <= totalNumberedPages).sort((a, b) => a - b)
          : [];
      } catch (_) {
        return [];
      }
    }

    function saveDogEars(arr) {
      const clean = Array.from(new Set(arr)).sort((a, b) => a - b);
      try { localStorage.setItem(dogEarKey, JSON.stringify(clean)); } catch (_) {}
      return clean;
    }

    let dogEars = readDogEars();

    function getSavedLastPage() {
      try {
        const n = parseInt(localStorage.getItem(lastPageKey) || '0', 10);
        if (Number.isFinite(n) && n >= 0 && n < totalPhysicalPages) return n;
      } catch (_) {}
      return 0;
    }

    function saveLastPage(physPageIdx) {
      try { localStorage.setItem(lastPageKey, String(physPageIdx)); } catch (_) {}
    }

    const stackLeftEl = document.getElementById('book-stack-left');
    const stackRightEl = document.getElementById('book-stack-right');
    const deskShadowEl = shellEl ? shellEl.querySelector('.book-desk-shadow') : null;
    const statusEl = document.getElementById('book-page-status');
    const prevBtn = document.getElementById('book-prev-btn');
    const nextBtn = document.getElementById('book-next-btn');
    const mobPrevBtn = document.getElementById('book-mob-prev');
    const mobNextBtn = document.getElementById('book-mob-next');
    const mobPagePill = document.getElementById('book-mob-page-pill');

    // Dynamic Responsive Pagination Engine + Unified Physical Page List
    let allPages = [];
    let desktopLeaves = [];
    const flowImgAspectCache = {};
    let flowRepaginateTimer = null;
    let lastFlowPaginationSig = '';

    function parseChapterToFlowBlocks(ch, chIdx, lang) {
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

    function measureFlowReadingBox(isBnMode) {
      const isDesk = !isNarrowViewport;
      const probePage = document.createElement('div');
      probePage.className = 'book-page book-page--interior';
      probePage.setAttribute('aria-hidden', 'true');
      probePage.style.cssText =
        'position:fixed;left:-99999px;top:0;visibility:hidden;pointer-events:none;z-index:-1;' +
        'width:' + singlePageW + 'px;height:' + singlePageH + 'px;';
      probePage.style.setProperty('--bp-scale', isDesk ? '1' : (singlePageW / CANON_PAGE_W).toFixed(4));
      probePage.innerHTML =
        '<div class="book-page__inner">' +
          '<div class="book-page__body' + (isBnMode ? ' is-lang-bn' : '') + '"></div>' +
          '<div class="book-page__footer"><span>1</span></div>' +
        '</div>';
      stageEl.appendChild(probePage);
      const innerProbe = probePage.querySelector('.book-page__inner');
      const bodyProbe = probePage.querySelector('.book-page__body');
      const footProbe = probePage.querySelector('.book-page__footer');
      if (bodyProbe && book.formatting) applyBookFormattingVars(bodyProbe, book.formatting);
      const innerCs = innerProbe ? window.getComputedStyle(innerProbe) : null;
      const cs = bodyProbe ? window.getComputedStyle(bodyProbe) : null;
      const footCs = footProbe ? window.getComputedStyle(footProbe) : null;
      const innerRect = innerProbe ? innerProbe.getBoundingClientRect() : null;
      const rectProbe = bodyProbe ? bodyProbe.getBoundingClientRect() : null;
      const footRect = footProbe ? footProbe.getBoundingClientRect() : null;
      const padT = innerCs ? (parseFloat(innerCs.paddingTop) || 0) : 26;
      const padB = innerCs ? (parseFloat(innerCs.paddingBottom) || 0) : 36;
      const padL = innerCs ? (parseFloat(innerCs.paddingLeft) || 0) : 26;
      const padR = innerCs ? (parseFloat(innerCs.paddingRight) || 0) : 20;
      const footInFlow = footCs && footCs.position !== 'absolute' && footCs.position !== 'fixed';
      const footH = footInFlow && footRect
        ? (footRect.height + (parseFloat(footCs.marginTop) || 0) + (parseFloat(footCs.marginBottom) || 0))
        : 0;
      const calcW = innerRect && innerRect.width > 0 ? Math.floor(innerRect.width - padL - padR) : (singlePageW - padL - padR);
      const calcH = innerRect && innerRect.height > 0 ? Math.floor(innerRect.height - padT - padB - footH) : (singlePageH - padT - padB - footH);
      const rawBodyW = rectProbe && rectProbe.width > 0 ? Math.floor(rectProbe.width) : calcW;
      const rawBodyH = rectProbe && rectProbe.height > 0 ? Math.floor(rectProbe.height) : calcH;
      const bodyW = Math.max(160, Math.min(rawBodyW, calcW));
      // Reserve clean descender/diacritic clearance (10px) so Bengali bottom marks never clip or crowd the footer
      const bodyH = Math.max(160, Math.min(rawBodyH, calcH) - 10);
      const fontSizePx = cs ? (parseFloat(cs.fontSize) || 14.5) : 14.5;
      const lineHPx = cs ? (parseFloat(cs.lineHeight) || fontSizePx * 1.72) : fontSizePx * 1.72;
      probePage.remove();
      return { bodyW: bodyW, bodyH: bodyH, fontSizePx: fontSizePx, lineHPx: lineHPx };
    }

    function paginateFlowChapters(lang) {
      const isBnMode = lang === 'bn';
      const boxMetrics = measureFlowReadingBox(isBnMode);
      const availW = boxMetrics.bodyW;
      const availH = boxMetrics.bodyH;
      const maxImgH = Math.max(120, Math.floor(availH * 0.50));
      const minSplitLinesH = Math.round(boxMetrics.lineHPx * 2.8);

      const measureHost = document.createElement('div');
      measureHost.className = 'book-page book-page--interior';
      measureHost.setAttribute('aria-hidden', 'true');
      measureHost.style.cssText =
        'position:fixed;left:-99999px;top:0;visibility:hidden;pointer-events:none;z-index:-1;' +
        'width:' + singlePageW + 'px;height:auto;';
      measureHost.style.setProperty('--bp-scale', isNarrowViewport ? (singlePageW / CANON_PAGE_W).toFixed(4) : '1');
      measureHost.innerHTML =
        '<div class="book-page__inner" style="height:auto!important;padding-top:0!important;padding-bottom:0!important;">' +
          '<div class="book-page__body' + (isBnMode ? ' is-lang-bn' : '') + '" style="width:' + availW + 'px;flex:none;overflow:visible!important;height:auto!important;"></div>' +
        '</div>';
      stageEl.appendChild(measureHost);
      const mBody = measureHost.querySelector('.book-page__body');
      if (book.formatting) applyBookFormattingVars(mBody, book.formatting);

      const renderBlockHtmlForMeasure = function (blk, isLive) {
        if (blk.kind === 'image') {
          const pctW = Math.min(100, Math.max(30, Number(blk.size) || 100));
          const targetW = Math.round(availW * (pctW / 100));
          const knownAspect = flowImgAspectCache[blk.url];
          const estH = Math.min(maxImgH, Math.max(84, Math.round(targetW * (knownAspect || 0.62))));
          if (isLive) {
            return (
              '<figure class="book-inline-figure book-inline-figure--' + escHtml(blk.align) + '" style="width:' + pctW + '%;">' +
                '<img data-lazy-src="' + escHtml(blk.url) + '" data-flow-img-url="' + escHtml(blk.url) + '" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" style="max-height:' + maxImgH + 'px;" decoding="async" draggable="false" alt="' + escHtml(blk.caption || 'Book illustration') + '">' +
                (blk.caption ? '<figcaption>' + escHtml(blk.caption) + '</figcaption>' : '') +
              '</figure>'
            );
          }
          return (
            '<figure class="book-inline-figure book-inline-figure--' + escHtml(blk.align) + '" style="width:' + pctW + '%;">' +
              '<div style="width:' + targetW + 'px;max-width:100%;height:' + estH + 'px;margin:0 auto;"></div>' +
              (blk.caption ? '<figcaption>' + escHtml(blk.caption) + '</figcaption>' : '') +
            '</figure>'
          );
        }
        return blk.html || '';
      };

      const buildFootnoteHtml = function (fnIds, fnMap) {
        if (!fnIds.length) return '';
        return (
          '<aside class="book-footnotes" aria-label="Footnotes">' +
            fnIds.map(function (id) {
              return '<div class="book-footnote-item"><span class="book-footnote-num">[' + escHtml(id) + ']</span><span>' + formatInlineBookText(fnMap[id] || '') + '</span></div>';
            }).join('') +
          '</aside>'
        );
      };

      const measureItemsHeight = function (items, fnMap) {
        const fnIds = [];
        const parts = items.map(function (it) {
          if (Array.isArray(it.fnIds)) {
            it.fnIds.forEach(function (fid) { if (!fnIds.includes(fid)) fnIds.push(fid); });
          }
          return renderBlockHtmlForMeasure(it, false);
        });
        mBody.innerHTML = parts.join('\n') + buildFootnoteHtml(fnIds, fnMap);
        return mBody.scrollHeight || 0;
      };

      const renderLiveItemsHtml = function (items, fnMap) {
        const fnIds = [];
        const parts = items.map(function (it) {
          if (Array.isArray(it.fnIds)) {
            it.fnIds.forEach(function (fid) { if (!fnIds.includes(fid)) fnIds.push(fid); });
          }
          return renderBlockHtmlForMeasure(it, true);
        });
        return parts.join('\n') + buildFootnoteHtml(fnIds, fnMap);
      };

      const wrapTextKind = function (kind, txt, isContinuation) {
        const inner = formatBookInlineWithFootnotes(txt).replace(/\n/g, '<br>');
        if (kind === 'quote') return '<blockquote>' + inner + '</blockquote>';
        return '<p' + (isContinuation ? ' class="book-para-cont"' : '') + '>' + inner + '</p>';
      };

      const splitTextBlockToFit = function (kind, rawTxt, curItems, fnMap, fnIdsAll, isContinuation) {
        const tokens = rawTxt.split(/(\s+)/);
        if (tokens.length < 3) return null;
        let lo = 1;
        let hi = tokens.length - 1;
        let best = 0;
        for (let step = 0; step < 14 && lo <= hi; step++) {
          const mid = (lo + hi) >> 1;
          const headTxt = tokens.slice(0, mid).join('').trim();
          if (!headTxt) { lo = mid + 1; continue; }
          const candBlock = { kind: kind, raw: headTxt, html: wrapTextKind(kind, headTxt, isContinuation), fnIds: fnIdsAll };
          if (measureItemsHeight(curItems.concat([candBlock]), fnMap) <= availH) {
            best = mid;
            lo = mid + 1;
          } else {
            hi = mid - 1;
          }
        }
        if (best <= 0) return null;
        let chosen = best;
        for (let k = best; k >= Math.max(2, best - 18); k--) {
          const tk = tokens[k - 1] || '';
          if (/[।.!?]["”’')\]]*$/.test(tk.trim())) {
            const headCand = tokens.slice(0, k).join('').trim();
            if (headCand.length >= rawTxt.length * 0.30) { chosen = k; break; }
          }
        }
        const headStr = tokens.slice(0, chosen).join('').trim();
        const tailStr = tokens.slice(chosen).join('').trim();
        const minHeadLen = curItems.length === 0 ? 12 : 32;
        if (!headStr || !tailStr || headStr.length < minHeadLen) return null;
        return { head: headStr, tail: tailStr };
      };

      const paginated = [];
      const computedToc = [];
      const showToc = Boolean(showFlowToc && rawFlowChapters.length > 0);
      const offsetPg = showToc ? 1 : 0;

      rawFlowChapters.forEach(function (ch, chIdx) {
        const parsed = parseChapterToFlowBlocks(ch, chIdx, lang);
        const totalWeight = Math.max(1, parsed.blocks.reduce(function (s, b) { return s + (b.weight || 40); }, 0));
        const chStartPage = paginated.length + 1 + offsetPg;
        computedToc.push({
          id: String(ch.id || ('bch-' + (chIdx + 1))),
          title: parsed.chTitle,
          title_en: String(ch.title_en || '').trim(),
          title_bn: String(ch.title_bn || '').trim(),
          start_page: chStartPage,
          audio_url: String(ch.audio_url || '').trim()
        });

        let curItems = [];
        let curStartWeight = 0;
        const queue = parsed.blocks.slice();

        const flushPage = function () {
          if (!curItems.length) return;
          const pageWgt = curItems.reduce(function (s, b) { return s + (b.weight || 30); }, 0);
          const sFrac = Math.min(1, curStartWeight / totalWeight);
          const eFrac = Math.min(1, (curStartWeight + pageWgt) / totalWeight);
          paginated.push({
            page_type: 'text',
            isFlowPage: true,
            renderedHtml: renderLiveItemsHtml(curItems, parsed.footnoteMap),
            useBn: parsed.useBn,
            chapter_id: String(ch.id || ('bch-' + (chIdx + 1))),
            chapter_idx: chIdx,
            anchor_frac: (sFrac + eFrac) * 0.5,
            start_frac: sFrac,
            end_frac: eFrac,
            audio_url: ''
          });
          curStartWeight = Math.min(totalWeight, curStartWeight + pageWgt);
          curItems = [];
        };

        let safetyGuard = 0;
        while (queue.length && safetyGuard++ < 1200) {
          const blk = queue.shift();
          const testItems = curItems.concat([blk]);
          const hAfter = measureItemsHeight(testItems, parsed.footnoteMap);

          if (hAfter <= availH) {
            if (blk.kind === 'heading' && curItems.length > 0 && queue.length > 0) {
              const nextPeek = queue[0];
              const hWithNext = measureItemsHeight(testItems.concat([nextPeek]), parsed.footnoteMap);
              if (hWithNext > availH && measureItemsHeight(curItems, parsed.footnoteMap) >= availH * 0.35) {
                flushPage();
                curItems.push(blk);
                continue;
              }
            }
            curItems.push(blk);
            continue;
          }

          if (blk.kind === 'image' && curItems.length >= 2) {
            const prevBlk = curItems[curItems.length - 1];
            if (prevBlk && prevBlk.kind === 'para' && String(prevBlk.raw || '').length <= 420) {
              const withoutPrev = curItems.slice(0, -1);
              const hWithoutPrev = measureItemsHeight(withoutPrev, parsed.footnoteMap);
              const hPairTogether = measureItemsHeight([prevBlk, blk], parsed.footnoteMap);
              if (hWithoutPrev >= availH * 0.42 && hPairTogether <= availH) {
                curItems = withoutPrev;
                flushPage();
                curItems = [prevBlk, blk];
                continue;
              }
            }
          }

          if (blk.kind === 'para' || blk.kind === 'quote') {
            const curH = curItems.length ? measureItemsHeight(curItems, parsed.footnoteMap) : 0;
            const minRoom = blk.kind === 'quote' ? Math.round(boxMetrics.lineHPx * 2.4) : minSplitLinesH;
            if (availH - curH >= minRoom || curItems.length === 0) {
              const split = splitTextBlockToFit(blk.kind, blk.raw || '', curItems, parsed.footnoteMap, blk.fnIds || [], Boolean(blk.isContinuation));
              if (split) {
                const headW = Math.max(10, Math.round((blk.weight || 40) * (split.head.length / Math.max(1, (blk.raw || '').length))));
                curItems.push({ kind: blk.kind, raw: split.head, html: wrapTextKind(blk.kind, split.head, Boolean(blk.isContinuation)), weight: headW, fnIds: [], isContinuation: Boolean(blk.isContinuation) });
                flushPage();
                queue.unshift({ kind: blk.kind, raw: split.tail, html: wrapTextKind(blk.kind, split.tail, true), weight: Math.max(10, (blk.weight || 40) - headW), fnIds: blk.fnIds || [], isContinuation: true });
                continue;
              }
            }
          }

          if (blk.kind === 'list' && Array.isArray(blk.lines) && blk.lines.length >= 3) {
            let cutIdx = 0;
            for (let li = 1; li < blk.lines.length; li++) {
              const cand = { kind: 'list', lines: blk.lines.slice(0, li), html: renderBookNestedList(blk.lines.slice(0, li)), fnIds: [] };
              if (measureItemsHeight(curItems.concat([cand]), parsed.footnoteMap) <= availH) cutIdx = li;
              else break;
            }
            if (cutIdx >= 1) {
              const headL = blk.lines.slice(0, cutIdx);
              const tailL = blk.lines.slice(cutIdx);
              curItems.push({ kind: 'list', lines: headL, html: renderBookNestedList(headL), weight: Math.round((blk.weight || 40) * (cutIdx / blk.lines.length)), fnIds: [] });
              flushPage();
              queue.unshift({ kind: 'list', lines: tailL, html: renderBookNestedList(tailL), weight: Math.max(10, Math.round((blk.weight || 40) * (tailL.length / blk.lines.length))), fnIds: blk.fnIds || [] });
              continue;
            }
          }

          if (curItems.length > 0) {
            flushPage();
            queue.unshift(blk);
          } else {
            curItems.push(blk);
            flushPage();
          }
        }
        flushPage();
      });

      measureHost.remove();
      return { pages: paginated, toc: computedToc };
    }

    function buildDesktopLeaves() {
      const padded = allPages.slice();
      if (padded.length % 2 === 1) {
        padded.splice(padded.length - 1, 0, { type: 'endpaper', physIdx: totalNumberedPages });
      }
      const leaves = [];
      for (let i = 0; i < padded.length; i += 2) {
        leaves.push({
          leafIdx: leaves.length,
          front: padded[i],
          back: padded[i + 1]
        });
      }
      return leaves;
    }

    function rebuildAllPagesAndLeaves() {
      hasChapters = bookTocChapters.length > 0;
      pageOffset = hasChapters ? 1 : 0;
      totalNumberedPages = interiorPages.length + pageOffset;
      hasCompletionPage = !isPreviewMode && interiorPages.length > 0;
      totalPhysicalPages = totalNumberedPages + 2 + (isPreviewMode ? 1 : 0) + (hasCompletionPage ? 1 : 0);

      allPages = [{ type: 'cover-front', physIdx: 0 }];
      if (hasChapters) {
        allPages.push({
          type: 'toc',
          physIdx: 1,
          pageNumber: 1,
          chapters: bookTocChapters
        });
      }
      interiorPages.forEach(function (pg, i) {
        const pNum = i + 1 + pageOffset;
        allPages.push({
          type: 'interior',
          physIdx: pNum,
          pageNumber: pNum,
          page_type: pg.page_type === 'image' ? 'image' : 'text',
          isFlowPage: Boolean(pg.isFlowPage),
          renderedHtml: pg.renderedHtml || '',
          useBn: Boolean(pg.useBn),
          chapter_idx: pg.chapter_idx,
          anchor_frac: pg.anchor_frac,
          start_frac: pg.start_frac,
          end_frac: pg.end_frac,
          content_en: pg.content_en || '',
          content_bn: pg.content_bn || '',
          full_image_url: pg.full_image_url || '',
          full_image_fit: pg.full_image_fit === 'contain' ? 'contain' : 'cover',
          full_image_scale: Number(pg.full_image_scale) || 100,
          chapter_id: pg.chapter_id || '',
          audio_url: pg.audio_url || ''
        });
      });
      if (isPreviewMode) {
        allPages.push({
          type: 'preview-lock',
          physIdx: totalNumberedPages + 1,
          pageNumber: totalNumberedPages + 1
        });
        allPages.push({ type: 'cover-back', physIdx: totalNumberedPages + 2 });
      } else if (hasCompletionPage) {
        allPages.push({
          type: 'book-complete',
          physIdx: totalNumberedPages + 1,
          pageNumber: totalNumberedPages + 1
        });
        allPages.push({ type: 'cover-back', physIdx: totalNumberedPages + 2 });
      } else {
        allPages.push({ type: 'cover-back', physIdx: totalNumberedPages + 1 });
      }
      desktopLeaves = buildDesktopLeaves();
    }

    function captureCurrentFlowAnchor() {
      const phys = positionToPhys(currentPos, isMobile);
      const pg = allPages[phys];
      if (!pg || pg.type === 'cover-front') return { kind: 'cover-front' };
      if (pg.type === 'toc') return { kind: 'toc' };
      if (pg.type === 'book-complete') return { kind: 'book-complete' };
      if (pg.type === 'preview-lock') return { kind: 'preview-lock' };
      if (pg.type === 'cover-back') return { kind: 'cover-back' };
      if (pg.isFlowPage && typeof pg.chapter_idx === 'number') {
        return { kind: 'flow', chIdx: pg.chapter_idx, frac: Number(pg.start_frac) || 0 };
      }
      return { kind: 'phys', phys: phys };
    }

    function resolvePhysForFlowAnchor(anchor) {
      if (!anchor || anchor.kind === 'cover-front') return 0;
      if (anchor.kind === 'toc') return hasChapters ? 1 : 0;
      if (anchor.kind === 'book-complete' || anchor.kind === 'preview-lock') {
        const idx = allPages.findIndex(p => p.type === anchor.kind);
        return idx >= 0 ? idx : Math.max(0, allPages.length - 2);
      }
      if (anchor.kind === 'cover-back') return Math.max(0, allPages.length - 1);
      if (anchor.kind === 'flow') {
        let bestIdx = -1;
        let bestDist = Infinity;
        allPages.forEach(function (p, i) {
          if (p.type === 'interior' && p.chapter_idx === anchor.chIdx) {
            const d = Math.abs((Number(p.start_frac) || 0) - (Number(anchor.frac) || 0));
            if (d < bestDist) { bestDist = d; bestIdx = i; }
          }
        });
        if (bestIdx >= 0) return bestIdx;
      }
      return Math.min(Math.max(0, Number(anchor.phys) || 0), Math.max(0, allPages.length - 1));
    }

    function refreshChaptersPopoverList() {
      const chListEl = document.getElementById('book-chapters-popover-list');
      if (!chListEl) return;
      chListEl.innerHTML =
        '<button type="button" class="rf-dogear-item rf-chapter-item" data-jump-chapter-page="1">' +
          '<span>' + (activeLang === 'bn' ? 'সূচিপত্র' : 'Table of Contents') + '</span><strong>' + (activeLang === 'bn' ? ('পৃষ্ঠা ' + toBnDigits(1)) : 'Page 1') + '</strong>' +
        '</button>' +
        bookTocChapters.map(function (ch, idx) {
          const pLbl = activeLang === 'bn' ? ('পৃষ্ঠা ' + toBnDigits(ch.start_page)) : ('Page ' + ch.start_page);
          return (
            '<button type="button" class="rf-dogear-item rf-chapter-item" data-jump-chapter-page="' + ch.start_page + '">' +
              '<span>' + (idx + 1) + '. ' + escHtml(ch.title) + '</span>' +
              '<strong>' + pLbl + '</strong>' +
            '</button>'
          );
        }).join('');
    }

    function runFlowRepagination(preserveAnchor, forceRun) {
      if (!isFlowChapterBook) return false;
      const isMobPhone = window.innerWidth < 768 ? 1 : 0;
      const sig = [singlePageW, singlePageH, isMobPhone, isNarrowViewport ? 1 : 0, desktopSinglePage ? 1 : 0, prefs.size, activeLang, Object.keys(flowImgAspectCache).length].join('|');
      if (!forceRun && sig === lastFlowPaginationSig) return false;
      const anchor = preserveAnchor ? captureCurrentFlowAnchor() : null;
      lastFlowPaginationSig = sig;

      const pageCacheKey = [book.id || book.slug, sig, isPreviewMode ? configuredPreviewCount : 'full', rawFlowChapters.length].join('::');
      let res = BOOK_FLOW_PAGE_CACHE.get(pageCacheKey);
      if (!res) {
        res = paginateFlowChapters(activeLang);
        if (BOOK_FLOW_PAGE_CACHE.size > 24) BOOK_FLOW_PAGE_CACHE.clear();
        BOOK_FLOW_PAGE_CACHE.set(pageCacheKey, res);
      }
      const rawPaginated = res.pages.length ? res.pages : [{ page_type: 'text', isFlowPage: true, renderedHtml: '<p></p>', useBn: activeLang === 'bn', chapter_idx: 0, start_frac: 0, end_frac: 1, anchor_frac: 0 }];
      fullBookTotalPages = Math.max(rawPaginated.length, Number(loaded.total_pages) || 0);
      interiorPages = isPreviewMode ? rawPaginated.slice(0, Math.min(configuredPreviewCount, rawPaginated.length)) : rawPaginated;
      bookTocChapters = showFlowToc
        ? res.toc.filter(function (c) {
            return !isPreviewMode || c.start_page <= (interiorPages.length + 1);
          })
        : [];

      rebuildAllPagesAndLeaves();

      if (typeof syncFlowAudioTrackPages === 'function') {
        syncFlowAudioTrackPages(bookTocChapters);
      }

      if (anchor) {
        const targetPhys = resolvePhysForFlowAnchor(anchor);
        currentPos = physToPosition(targetPhys, isMobile);
      } else {
        currentPos = physToPosition(Math.min(getSavedLastPage(), Math.max(0, totalPhysicalPages - 1)), isMobile);
      }

      refreshChaptersPopoverList();
      return true;
    }

    function scheduleFlowRepagination(delayMs) {
      if (!isFlowChapterBook) return;
      clearTimeout(flowRepaginateTimer);
      stageEl.classList.add('is-reflowing');
      flowRepaginateTimer = setTimeout(function () {
        if (mySessionId !== activeReaderSessionId) return;
        finalizePendingTurnIfNeeded();
        if (runFlowRepagination(true, true)) {
          mountPersistentDeck();
        }
        requestAnimationFrame(function () {
          stageEl.classList.remove('is-reflowing');
        });
      }, delayMs || 28);
    }

    if (!isFlowChapterBook) {
      rebuildAllPagesAndLeaves();
    }

    function maxPositionForMode(mobileMode) {
      return mobileMode ? (allPages.length - 1) : desktopLeaves.length;
    }

    function physToPosition(physIdx, mobileMode) {
      const maxPos = maxPositionForMode(mobileMode);
      if (mobileMode) return Math.min(Math.max(0, physIdx), maxPos);
      if (physIdx <= 0) return 0;
      if (physIdx >= totalPhysicalPages - 1) return maxPos;
      return Math.min(maxPos - 1, Math.floor((physIdx - 1) / 2) + 1);
    }

    function positionToPhys(pos, mobileMode) {
      if (mobileMode) {
        const p = allPages[pos];
        return p ? p.physIdx : 0;
      }
      if (pos <= 0) return 0;
      if (pos >= desktopLeaves.length) return totalPhysicalPages - 1;
      const leftPg = desktopLeaves[pos - 1].back;
      return leftPg ? leftPg.physIdx : 0;
    }

    let isNarrowViewport = window.innerWidth < 860;
    let desktopSinglePage = Boolean(prefs.singlePage);
    let isMobile = isNarrowViewport || desktopSinglePage;
    let currentPos = physToPosition(getSavedLastPage(), isMobile);
    let singlePageW = 360;
    let singlePageH = 560;

    // Persistent DOM Node Pools (NEVER Destroyed During Any Drag or Swipe!)
    let mobileDeckEl = null;
    let mobileSheetEls = [];
    let desktopLeafEls = [];
    let hoverPeelRight = null;
    let hoverPeelLeft = null;

    function getBookTitle() {
      return (activeLang === 'bn' && book.title_bn) ? book.title_bn : (book.title_en || book.title_bn);
    }

    function getBookAuthor() {
      return (activeLang === 'bn' && book.author_bn) ? book.author_bn : (book.author_en || 'Duburi');
    }

    function renderSinglePageHtml(pageObj, sideCls) {
      if (!pageObj) return '';
      const coverSrc = book.cover_url || DEFAULT_COVER;
      const bTitle = getBookTitle();
      const bAuthor = getBookAuthor();
      const isBn = activeLang === 'bn';
      const sideClass = sideCls ? (' ' + sideCls) : '';

      if (pageObj.type === 'cover-front') {
        return (
          '<div class="book-page book-page--cover book-page--cover-clean' + sideClass + '">' +
            '<div class="book-cover-inner book-cover-inner--clean">' +
              '<img class="book-cover-inner__bg" src="' + escHtml(coverSrc) + '" alt="' + escHtml(bTitle) + '" draggable="false">' +
              '<span class="book-cover-inner__spine" aria-hidden="true"></span>' +
              '<span class="book-cover-inner__sheen" aria-hidden="true"></span>' +
            '</div>' +
          '</div>'
        );
      }

      if (pageObj.type === 'cover-back') {
        const customBackSrc = (book.back_cover_url && isSafeBookImageUrl(book.back_cover_url)) ? book.back_cover_url : '';
        if (customBackSrc) {
          return (
            '<div class="book-page book-page--cover book-page--cover-clean book-page--back-3d book-page--back-img' + sideClass + '">' +
              '<div class="book-cover-inner book-cover-inner--clean">' +
                '<img class="book-cover-inner__bg" src="' + escHtml(customBackSrc) + '" alt="' + escHtml(bTitle) + ' — Back Cover" draggable="false">' +
                '<span class="book-cover-inner__spine book-cover-inner__spine--back" aria-hidden="true"></span>' +
                '<span class="book-cover-inner__sheen book-cover-inner__sheen--back" aria-hidden="true"></span>' +
                '<span class="book-cover-inner__grain" aria-hidden="true"></span>' +
              '</div>' +
            '</div>'
          );
        }
        return (
          '<div class="book-page book-page--cover book-page--back-3d' + sideClass + '">' +
            '<div class="book-back-inner">' +
              '<span class="book-cover-inner__spine book-cover-inner__spine--back" aria-hidden="true"></span>' +
              '<span class="book-cover-inner__sheen book-cover-inner__sheen--back" aria-hidden="true"></span>' +
              '<span class="book-cover-inner__grain" aria-hidden="true"></span>' +
              '<div class="book-back-inner__content">' +
                '<span class="book-back-inner__emblem" aria-hidden="true">' + DUBURI_EMBLEM_SVG + '</span>' +
                '<span class="book-back-inner__imprint">DUBURI EDITIONS</span>' +
                '<strong class="book-back-inner__title">' + escHtml(bTitle) + '</strong>' +
                '<span class="book-back-inner__author">' + escHtml(bAuthor) + '</span>' +
                '<span class="book-back-inner__rule" aria-hidden="true"></span>' +
                '<p class="book-back-inner__motto">From the surface to the depths.</p>' +
                '<p class="book-back-inner__note" data-back-note>Published by Duburi (duburi.org)</p>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }

      if (pageObj.type === 'toc') {
        const chs = Array.isArray(pageObj.chapters) ? pageObj.chapters : [];
        const tocHeading = isBn ? 'অধ্যায়সমূহ' : 'Chapters';
        const tocKicker = isBn ? 'সূচিপত্র' : 'Table of Contents';
        const numLabel = isBn ? toBnDigits(1) : '1';
        return (
          '<div class="book-page book-page--interior book-page--toc' + sideClass + '" data-interior-page="1">' +
            '<div class="book-page__inner">' +
              '<div class="book-page__body book-toc-body' + (isBn ? ' is-lang-bn' : '') + '">' +
                '<div class="book-toc-head">' +
                  '<span class="book-toc-kicker">' + escHtml(tocKicker) + '</span>' +
                  '<h2 class="book-toc-title">' + escHtml(tocHeading) + '</h2>' +
                '</div>' +
                '<nav class="book-toc-list" aria-label="Book chapters">' +
                  chs.map(function (ch, idx) {
                    const numTxt = isBn ? toBnDigits(idx + 1) : String(idx + 1);
                    const pgTxt = isBn ? ('পৃষ্ঠা ' + toBnDigits(ch.start_page)) : ('Page ' + ch.start_page);
                    return (
                      '<button type="button" class="book-toc-row" data-jump-chapter-page="' + ch.start_page + '" aria-label="Jump to ' + escHtml(ch.title) + ', Page ' + ch.start_page + '">' +
                        '<span class="book-toc-row__num">' + escHtml(numTxt) + '.</span>' +
                        '<span class="book-toc-row__title">' + escHtml(ch.title) + '</span>' +
                        '<span class="book-toc-row__dots" aria-hidden="true"></span>' +
                        '<span class="book-toc-row__page">' + escHtml(pgTxt) + '</span>' +
                      '</button>'
                    );
                  }).join('') +
                '</nav>' +
              '</div>' +
              '<div class="book-page__footer">' +
                '<span>' + escHtml(numLabel) + '</span>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }

      if (pageObj.type === 'preview-lock') {
        const bTitleL = book.title_en || book.title_bn || 'Duburi Book';
        return (
          '<div class="book-page book-page--interior book-page--unlock' + sideClass + '">' +
            '<div class="book-page__inner book-unlock-page">' +
              '<span class="prem-badge">Preview Complete</span>' +
              '<h2 class="book-unlock-page__title">' + escHtml(bTitleL) + '</h2>' +
              (isPremiumBook(book) ? '<div class="book-unlock-page__price">' + escHtml(formatBookPriceLabel(book)) + '</div>' : '') +
              '<p class="book-unlock-page__desc">You have reached the end of the free preview (' + interiorPages.length + ' of ' + fullBookTotalPages + ' pages). Unlock the full volume to read every page, jump chapters, and listen to audio.</p>' +
              '<button type="button" class="btn btn--coral book-unlock-page__cta" data-get-access="1" data-item-type="book" data-item-id="' + escHtml(book.id) + '" data-item-title="' + escHtml(bTitleL) + '" data-item-price="' + escHtml(formatBookPriceLabel(book)) + '" data-item-code="' + escHtml(book.product_code || '') + '" data-open-url="book.html?slug=' + escHtml(encodeURIComponent(book.slug)) + '">Unlock Full Book &rarr;</button>' +
              '<span class="get-access-helper" style="margin-top:0.35rem;">Chat with us to ask questions or get payment details</span>' +
            '</div>' +
          '</div>'
        );
      }

      if (pageObj.type === 'book-complete') {
        const isBnDone = activeLang === 'bn';
        const doneKicker = isBnDone ? 'সমাপ্তি' : 'Volume Completed';
        const doneTitle = isBnDone ? 'মাশাআল্লাহ — আপনি বইটি সম্পূর্ণ পড়েছেন।' : 'Well done — you have finished this book.';
        const doneDesc = isBnDone
          ? 'আশা করি এই পৃষ্ঠাগুলোর ভাবনা ও শিক্ষা আপনার হৃদয়ে স্থির হয়ে থাকবে এবং আগামীর পথচলায় আলো দেখাবে।'
          : 'May the reflections in these pages stay quietly with you and illuminate the days ahead.';
        const doneBackTxt = isBnDone ? 'বইয়ের তালিকায় ফিরুন' : 'Return to Books';
        const doneAgainTxt = isBnDone ? 'আবার পড়ুন' : 'Read Again';
        return (
          '<div class="book-page book-page--interior book-page--complete' + sideClass + '">' +
            '<div class="book-page__inner book-complete-page' + (isBnDone ? ' is-lang-bn' : '') + '">' +
              '<span class="book-complete-page__mark" aria-hidden="true">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>' +
              '</span>' +
              '<span class="book-complete-page__kicker" data-done-kicker>' + doneKicker + '</span>' +
              '<h2 class="book-complete-page__title" data-done-title>' + doneTitle + '</h2>' +
              '<p class="book-complete-page__book-name">' + escHtml(bTitle) + '</p>' +
              '<p class="book-complete-page__desc" data-done-desc>' + doneDesc + '</p>' +
              '<div class="book-complete-page__actions">' +
                '<a href="library.html" class="book-back-inner__btn book-complete-btn book-complete-btn--primary" data-done-back>&larr; ' + doneBackTxt + '</a>' +
                '<button type="button" class="book-complete-btn book-complete-btn--ghost" data-book-read-again>' + doneAgainTxt + '</button>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }

      if (pageObj.type === 'endpaper') {
        return (
          '<div class="book-page book-page--interior' + sideClass + '">' +
            '<div class="book-endpaper" aria-hidden="true">' + DUBURI_EMBLEM_SVG + '</div>' +
          '</div>'
        );
      }

      const pNum = pageObj.pageNumber;
      const folded = dogEars.includes(pNum);

      // FULL-PAGE MANGA / DIGITAL ILLUSTRATION PAGE (Image ONLY — No Text!)
      if (pageObj.page_type === 'image' && isSafeBookImageUrl(pageObj.full_image_url)) {
        const fitCls = pageObj.full_image_fit === 'contain' ? 'is-contain' : 'is-cover';
        const sc = Math.min(100, Math.max(40, Number(pageObj.full_image_scale) || 100));
        return (
          '<div class="book-page book-page--interior book-page--full-image' + sideClass + '" data-interior-page="' + pNum + '">' +
            '<button type="button" class="book-dogear-btn' + (folded ? ' is-folded' : '') + '" data-dogear-page="' + pNum + '" aria-pressed="' + folded + '" aria-label="Fold dog-ear bookmark on page ' + pNum + '" title="' + (folded ? 'Remove dog-ear' : 'Fold corner to bookmark page') + '"></button>' +
            '<div class="book-full-img-stage">' +
              '<img class="book-full-img ' + fitCls + '" data-lazy-src="' + escHtml(pageObj.full_image_url) + '" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" decoding="async" style="width:' + sc + '%;height:' + sc + '%;" draggable="false" alt="Page ' + pNum + ' illustration">' +
            '</div>' +
          '</div>'
        );
      }

      const useBn = pageObj.isFlowPage ? Boolean(pageObj.useBn) : (isBn && pageObj.content_bn && pageObj.content_bn.trim().length > 0);
      const rawContent = useBn ? pageObj.content_bn : (pageObj.content_en || pageObj.content_bn || '');
      const pageInnerHtml = pageObj.isFlowPage ? (pageObj.renderedHtml || '') : renderBookPageMarkdown(rawContent);
      const numLabel = useBn ? toBnDigits(pNum) : String(pNum);

      return (
        '<div class="book-page book-page--interior' + sideClass + '" data-interior-page="' + pNum + '">' +
          '<button type="button" class="book-dogear-btn' + (folded ? ' is-folded' : '') + '" data-dogear-page="' + pNum + '" aria-pressed="' + folded + '" aria-label="Fold dog-ear bookmark on page ' + pNum + '" title="' + (folded ? 'Remove dog-ear' : 'Fold corner to bookmark page') + '"></button>' +
          '<div class="book-page__inner">' +
            '<div class="book-page__body' + (useBn ? ' is-lang-bn' : '') + '" data-page-body="' + pNum + '">' +
              pageInnerHtml +
            '</div>' +
            '<div class="book-page__footer">' +
              '<span data-page-num-label="' + pNum + '">' + escHtml(numLabel) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    // Canonical Absolute Book Page Ratio (360 x 620 — identical line breaks on Mobile, Desktop & Admin!)
    const CANON_PAGE_W = 360;
    const CANON_PAGE_H = 620;
    const CANON_RATIO = CANON_PAGE_W / CANON_PAGE_H;

    function layoutBookDimensions() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isMobileChrome = vw < 768;
      const isDeskSingle = !isNarrowViewport && desktopSinglePage;
      document.body.classList.toggle('is-desktop-single-mode', isDeskSingle);

      if (isMobileChrome) {
        // Mobile (<= 767px): crisp 9px outer side margins & 4px extra bottom room so expanded audio player never overlaps page number
        const availW = Math.max(276, Math.min(vw - 18, 460));
        const availH = Math.max(346, vh - 190);
        singlePageW = availW;
        singlePageH = availH;
        stageEl.classList.add('is-single');
        stageEl.classList.remove('is-desktop-single');
        stageEl.style.width = singlePageW + 'px';
        stageEl.style.height = singlePageH + 'px';
      } else if (isNarrowViewport || isDeskSingle) {
        // Tablet (768-859px) & Desktop 1-Page Folded Mode: NO extra row below book, full desktop clearance!
        const availH = Math.max(460, vh - 104);
        const availW = Math.max(480, Math.min(vw - 140, 880));
        singlePageH = availH;
        singlePageW = Math.min(availW, Math.max(460, Math.round(availH * 0.82)));
        stageEl.classList.add('is-single', 'is-desktop-single');
        stageEl.style.width = singlePageW + 'px';
        stageEl.style.height = singlePageH + 'px';
      } else {
        // Desktop 2-Page Spread (>= 860px): wider desktop reading area with comfortable margins
        const availW = Math.max(780, Math.min(vw - 120, 1740));
        const availH = Math.max(460, vh - 104);
        let pH = availH;
        let pW = Math.round(pH * 0.82);
        if (pW * 2 > availW) {
          pW = Math.floor(availW / 2);
          pH = Math.min(availH, Math.round(pW / 0.66));
        }
        singlePageW = Math.max(380, pW);
        singlePageH = Math.max(460, pH);
        stageEl.classList.remove('is-single', 'is-desktop-single');
        stageEl.style.width = (singlePageW * 2) + 'px';
        stageEl.style.height = singlePageH + 'px';
      }

      stageEl.style.setProperty('--bp-scale', isMobileChrome ? (singlePageW / CANON_PAGE_W).toFixed(4) : '1');
      const mobNavRow = viewport.querySelector('.book-mobile-nav');
      if (isMobileChrome) {
        const edgeX = Math.max(9, Math.round((vw - singlePageW) / 2));
        readerHost.style.setProperty('--book-mob-edge-x', edgeX + 'px');
        readerHost.style.setProperty('--book-mob-stage-w', singlePageW + 'px');
        if (mobNavRow) mobNavRow.style.width = singlePageW + 'px';
      } else {
        readerHost.style.removeProperty('--book-mob-edge-x');
        readerHost.style.removeProperty('--book-mob-stage-w');
        if (mobNavRow) mobNavRow.style.width = '';
      }
      syncMobileAudioDockPosition();
    }

    function syncMobileAudioDockPosition() {
      const dockEl = document.getElementById('duburi-book-float-audio');
      if (!dockEl) return;
      if (window.innerWidth >= 768 || dockEl.classList.contains('is-expanded')) {
        dockEl.style.bottom = '';
        return;
      }
      const mobNavRow = viewport.querySelector('.book-mobile-nav');
      if (!mobNavRow) return;
      requestAnimationFrame(function () {
        if (window.innerWidth >= 768 || !document.body.contains(dockEl)) return;
        if (dockEl.classList.contains('is-expanded')) {
          dockEl.style.bottom = '';
          return;
        }
        const r = mobNavRow.getBoundingClientRect();
        if (r && r.height > 0 && r.bottom > 0) {
          const fromBot = Math.max(58, Math.round(window.innerHeight - r.bottom));
          dockEl.style.bottom = fromBot + 'px';
        }
      });
    }

    let foldAnimBusy = false;
    function toggleDesktopSinglePageMode() {
      if (isNarrowViewport || foldAnimBusy) return;
      finalizePendingTurnIfNeeded();
      const curPhys = positionToPhys(currentPos, isMobile);
      const nextSingle = !desktopSinglePage;
      foldAnimBusy = true;

      const commitMode = function () {
        desktopSinglePage = nextSingle;
        prefs.singlePage = nextSingle;
        saveReaderPrefs(prefs);
        isMobile = isNarrowViewport || desktopSinglePage;
        currentPos = physToPosition(curPhys, isMobile);
        layoutBookDimensions();
        if (isFlowChapterBook) runFlowRepagination(true, true);
        mountPersistentDeck();
        syncSingleModeBtn();
        shellEl.classList.remove('is-folding-to-single');
        shellEl.classList.add(nextSingle ? 'is-folded-single-enter' : 'is-unfolding-to-spread');
        setTimeout(function () {
          shellEl.classList.remove('is-folded-single-enter', 'is-unfolding-to-spread');
          foldAnimBusy = false;
        }, 380);
      };

      PaperSound.unlock();
      PaperSound.playTurn(true);
      if (nextSingle) {
        shellEl.classList.add('is-folding-to-single');
        setTimeout(commitMode, 260);
      } else {
        commitMode();
      }
    }

    function syncSingleModeBtn() {
      const btn = document.getElementById('book-single-toggle');
      if (!btn) return;
      btn.setAttribute('aria-pressed', String(desktopSinglePage));
      btn.classList.toggle('is-active', desktopSinglePage);
      btn.setAttribute('aria-label', desktopSinglePage ? '1 Page mode active. Click for 2 Pages' : '2 Pages mode active. Click for 1 Page');
      btn.setAttribute('title', desktopSinglePage ? '1 Page mode (click for 2 Pages)' : '2 Pages mode (click for 1 Page)');
      btn.innerHTML = desktopSinglePage
        ? '<svg class="rf-mode-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="9" y1="12" x2="15" y2="12"/></svg><span class="rf-btn-label">1 Page</span>'
        : '<svg class="rf-mode-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4h7a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z"/><path d="M22 4h-7a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h8z"/></svg><span class="rf-btn-label">2 Pages</span>';
    }

    // MOUNT PERSISTENT DOM DECK ONCE (NEVER REBUILT ON SWIPE/TURN!)
    function mountPersistentDeck() {
      mobileDeckEl = null;
      mobileSheetEls = [];
      desktopLeafEls = [];
      hoverPeelRight = null;
      hoverPeelLeft = null;

      if (isMobile) {
        const lastSingleIdx = allPages.length - 1;
        stageEl.innerHTML =
          '<div class="book-mobile-deck">' +
            allPages.map(function (pg, idx) {
              if (lastSingleIdx >= 1 && idx === lastSingleIdx) {
                return '<div class="book-sheet book-sheet--back-placeholder" data-sheet-idx="' + idx + '" aria-hidden="true"></div>';
              }
              const isLastFlipSheet = (lastSingleIdx >= 1 && idx === lastSingleIdx - 1);
              const isLeftBlockSheet = (lastSingleIdx >= 2 && idx === lastSingleIdx - 2);
              const backFaceHtml = isLastFlipSheet
                ? (renderSinglePageHtml(allPages[lastSingleIdx], '') + '<span class="book-turn-shade book-turn-shade--back" aria-hidden="true"></span>')
                : '<span class="book-turn-shade book-turn-shade--back" aria-hidden="true"></span>';
              const extraEdgeHtml = isLastFlipSheet
                ? '<span class="book-sheet__board-edge" aria-hidden="true"></span>'
                : (isLeftBlockSheet ? '<span class="book-sheet__left-stack" aria-hidden="true"></span>' : '');
              return (
                '<div class="book-sheet' + (isLastFlipSheet ? ' book-sheet--last-flip' : '') + '" data-sheet-idx="' + idx + '">' +
                  '<div class="book-sheet__face book-sheet__face--front">' +
                    renderSinglePageHtml(pg, '') +
                    '<span class="book-turn-shade book-turn-shade--front" aria-hidden="true"></span>' +
                    '<span class="book-sheet__shadow" aria-hidden="true"></span>' +
                  '</div>' +
                  '<div class="book-sheet__face book-sheet__face--back">' +
                    backFaceHtml +
                  '</div>' +
                  extraEdgeHtml +
                '</div>'
              );
            }).join('') +
          '</div>';
        mobileDeckEl = stageEl.querySelector('.book-mobile-deck');
        mobileSheetEls = Array.from(stageEl.querySelectorAll('.book-sheet')).map(function (el) {
          el._frontFace = el.querySelector('.book-sheet__face--front');
          el._backFace = el.querySelector('.book-sheet__face--back');
          el._shadeFront = el.querySelector('.book-turn-shade--front');
          el._shadeBack = el.querySelector('.book-turn-shade--back');
          el._shadowEl = el.querySelector('.book-sheet__shadow');
          el._boardEdge = el.querySelector('.book-sheet__board-edge');
          return el;
        });
      } else {
        stageEl.innerHTML =
          '<div class="book-desktop-deck">' +
            desktopLeaves.map(function (lf) {
              return (
                '<div class="book-leaf" data-leaf-idx="' + lf.leafIdx + '">' +
                  '<div class="book-leaf-face book-leaf-face--front">' +
                    renderSinglePageHtml(lf.front, 'book-page--right') +
                    '<span class="book-turn-shade book-turn-shade--front" aria-hidden="true"></span>' +
                    '<span class="book-leaf-cast book-leaf-cast--front" aria-hidden="true"></span>' +
                  '</div>' +
                  '<div class="book-leaf-face book-leaf-face--back">' +
                    renderSinglePageHtml(lf.back, 'book-page--left') +
                    '<span class="book-turn-shade book-turn-shade--back" aria-hidden="true"></span>' +
                    '<span class="book-leaf-cast book-leaf-cast--back" aria-hidden="true"></span>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
            '<span class="book-hover-peel book-hover-peel--left" data-peel-left aria-hidden="true"></span>' +
            '<span class="book-hover-peel book-hover-peel--right" data-peel-right aria-hidden="true"></span>' +
          '</div>';
        desktopLeafEls = Array.from(stageEl.querySelectorAll('.book-leaf')).map(function (el) {
          el._frontFace = el.querySelector('.book-leaf-face--front');
          el._backFace = el.querySelector('.book-leaf-face--back');
          el._shadeFront = el.querySelector('.book-turn-shade--front');
          el._shadeBack = el.querySelector('.book-turn-shade--back');
          el._castFront = el.querySelector('.book-leaf-cast--front');
          el._castBack = el.querySelector('.book-leaf-cast--back');
          return el;
        });
        hoverPeelLeft = stageEl.querySelector('[data-peel-left]');
        hoverPeelRight = stageEl.querySelector('[data-peel-right]');
      }

      stageEl.querySelectorAll('.book-page__body').forEach(function (el) {
        applyBookFormattingVars(el, book.formatting);
      });
      syncRestingDeck();
    }

    function getShiftForDesktopPos(pos) {
      if (isMobile) return 0;
      if (pos <= 0) return -25;
      if (pos >= desktopLeaves.length) return 25;
      return 0;
    }

    let lastChromeStatus = '';
    let lastLeftScale = -1;
    let lastRightScale = -1;
    let lastShiftStr = '';

    function updateStacksAndChrome(floatPos) {
      const maxPos = Math.max(1, maxPositionForMode(isMobile));
      const clamped = Math.min(maxPos, Math.max(0, floatPos));
      const ratio = clamped / maxPos;

      const isSingleBackCover = isMobile && clamped >= maxPos - 0.015;
      const leftScale = isMobile ? (isSingleBackCover ? 1 : 0) : (clamped <= 0.015 ? 0 : Math.min(1, Math.max(0.18, ratio)));
      const rightScale = clamped >= maxPos - 0.015 ? 0 : Math.min(1, Math.max(0.18, 1 - ratio));
      if (shellEl) shellEl.classList.toggle('is-at-back-cover', clamped >= maxPos - 0.015);
      const lRnd = Math.round(leftScale * 100) / 100;
      const rRnd = Math.round(rightScale * 100) / 100;

      if (lRnd !== lastLeftScale) {
        lastLeftScale = lRnd;
        if (stackLeftEl) {
          stackLeftEl.style.transform = 'scaleX(' + lRnd + ')';
          stackLeftEl.classList.toggle('is-empty', lRnd === 0);
        }
      }
      if (rRnd !== lastRightScale) {
        lastRightScale = rRnd;
        if (stackRightEl) {
          stackRightEl.style.transform = 'scaleX(' + rRnd + ')';
          stackRightEl.classList.toggle('is-empty', rRnd === 0);
        }
      }

      let nextShiftStr = '0%';
      if (!isMobile) {
        const lo = Math.floor(clamped);
        const hi = Math.min(maxPos, Math.ceil(clamped));
        const rawFrac = clamped - lo;
        const frac = rawFrac * rawFrac * (3 - 2 * rawFrac);
        const shift = getShiftForDesktopPos(lo) * (1 - frac) + getShiftForDesktopPos(hi) * frac;
        nextShiftStr = shift.toFixed(3) + '%';
      }
      if (nextShiftStr !== lastShiftStr) {
        lastShiftStr = nextShiftStr;
        shellEl.style.setProperty('--book-shift-x', nextShiftStr);
      }

      const dispPos = Math.round(clamped);
      let statusLabel = '';
      if (dispPos <= 0) {
        statusLabel = activeLang === 'bn' ? 'প্রচ্ছদ' : 'Front Cover';
      } else if (dispPos >= maxPos) {
        statusLabel = activeLang === 'bn' ? 'শেষ প্রচ্ছদ' : 'Back Cover';
      } else if (isMobile) {
        const pg = allPages[dispPos];
        if (pg && pg.type === 'toc') {
          statusLabel = activeLang === 'bn' ? 'সূচিপত্র' : 'Contents';
        } else if (pg && pg.type === 'preview-lock') {
          statusLabel = 'Unlock Full Book';
        } else if (pg && pg.type === 'book-complete') {
          statusLabel = activeLang === 'bn' ? 'সমাপ্তি' : 'Completed';
        } else {
          const pNum = pg && pg.pageNumber ? pg.pageNumber : dispPos;
          statusLabel = activeLang === 'bn'
            ? ('পৃষ্ঠা ' + toBnDigits(pNum) + ' / ' + toBnDigits(totalNumberedPages))
            : ('Page ' + pNum + ' of ' + totalNumberedPages);
        }
      } else {
        const leftPg = desktopLeaves[dispPos - 1] ? desktopLeaves[dispPos - 1].back : null;
        const rightPg = desktopLeaves[dispPos] ? desktopLeaves[dispPos].front : null;
        const pL = leftPg && leftPg.pageNumber ? leftPg.pageNumber : 1;
        const pR = rightPg && rightPg.pageNumber ? rightPg.pageNumber : pL;
        const rangeTxt = pR > pL ? (pL + '–' + pR) : String(pL);
        statusLabel = activeLang === 'bn'
          ? ('পৃষ্ঠা ' + toBnDigits(rangeTxt) + ' / ' + toBnDigits(totalNumberedPages))
          : ('Pages ' + rangeTxt + ' of ' + totalNumberedPages);
      }

      if (statusEl && statusLabel !== lastChromeStatus) { lastChromeStatus = statusLabel; statusEl.textContent = statusLabel; }
      if (mobPagePill) mobPagePill.textContent = statusLabel;

      const atStart = dispPos <= 0;
      const atEnd = dispPos >= maxPos;
      if (prevBtn) prevBtn.disabled = atStart;
      if (nextBtn) nextBtn.disabled = atEnd;
      if (mobPrevBtn) mobPrevBtn.disabled = atStart;
      if (mobNextBtn) mobNextBtn.disabled = atEnd;
    }

    // Pure CSS resting sync (ZERO DOM mutations!)
    function syncRestingDeck() {
      if (deskShadowEl) {
        deskShadowEl.style.transform = '';
        deskShadowEl.style.opacity = '';
      }
      if (mobileDeckEl) {
        mobileDeckEl.style.transform = '';
      }
      if (isMobile) {
        const lastIdx = mobileSheetEls.length - 1;
        const onBackCover = lastIdx >= 1 && currentPos === lastIdx;
        mobileSheetEls.forEach(function (el, idx) {
          el.classList.remove('is-turning', 'is-last-flipping', 'is-close-left-block');
          if (el._shadeFront) el._shadeFront.style.opacity = '0';
          if (el._shadeBack) el._shadeBack.style.opacity = '0';
          if (el._shadowEl) el._shadowEl.style.opacity = '0';
          if (el._boardEdge) el._boardEdge.style.opacity = '0';

          if (lastIdx >= 1 && idx === lastIdx) {
            el.classList.remove('is-visible');
            el.style.opacity = '0';
            el.style.zIndex = '1';
            el.style.pointerEvents = 'none';
            return;
          }

          if (onBackCover && idx === lastIdx - 1) {
            // Single Back Cover board resting closed at -180deg around its left spine hinge (occupies exact [0, W] at Z=0)
            el.classList.add('is-visible');
            el.style.opacity = '1';
            el.style.zIndex = '20';
            el.style.transform = 'translateX(' + singlePageW + 'px) rotateY(-180deg)';
            el.style.pointerEvents = 'auto';
            if (el._frontFace) { el._frontFace.style.pointerEvents = 'none'; el._frontFace.style.visibility = 'hidden'; }
            if (el._backFace) { el._backFace.style.pointerEvents = 'auto'; el._backFace.style.visibility = 'visible'; }
          } else if (!onBackCover && idx === currentPos) {
            // Active resting sheet uses `transform: none` (Z=0) for 100% razor-sharp native text rasterization
            el.classList.add('is-visible');
            el.style.opacity = '1';
            el.style.zIndex = '20';
            el.style.transform = 'none';
            el.style.pointerEvents = 'auto';
            if (el._frontFace) { el._frontFace.style.pointerEvents = 'auto'; el._frontFace.style.visibility = 'visible'; }
            if (el._backFace) { el._backFace.style.pointerEvents = 'none'; el._backFace.style.visibility = 'hidden'; }
          } else if (!onBackCover && idx === currentPos + 1) {
            // Keep underlying next page strictly behind currentPos in 3D space (Z = -4px) so it can NEVER pop through!
            el.classList.add('is-visible');
            el.style.opacity = '1';
            el.style.zIndex = '10';
            el.style.transform = 'translateZ(-4px) rotateY(0deg)';
            el.style.pointerEvents = 'none';
            if (el._frontFace) { el._frontFace.style.pointerEvents = 'none'; el._frontFace.style.visibility = 'visible'; }
            if (el._backFace) { el._backFace.style.pointerEvents = 'none'; el._backFace.style.visibility = 'hidden'; }
            if (el._shadowEl) el._shadowEl.style.opacity = '0.24';
          } else if (!onBackCover && idx === currentPos - 1) {
            el.classList.add('is-visible');
            el.style.opacity = '0';
            el.style.zIndex = '30';
            el.style.transform = 'translateZ(2px) rotateY(-96deg)';
            el.style.pointerEvents = 'none';
            if (el._frontFace) { el._frontFace.style.pointerEvents = 'none'; el._frontFace.style.visibility = 'visible'; }
            if (el._backFace) { el._backFace.style.pointerEvents = 'none'; el._backFace.style.visibility = 'hidden'; }
          } else {
            el.classList.remove('is-visible');
            el.style.opacity = '0';
            el.style.zIndex = '1';
            el.style.transform = 'translateZ(-8px) rotateY(0deg)';
            el.style.pointerEvents = 'none';
            if (el._frontFace) { el._frontFace.style.pointerEvents = 'none'; el._frontFace.style.visibility = 'hidden'; }
            if (el._backFace) { el._backFace.style.pointerEvents = 'none'; el._backFace.style.visibility = 'hidden'; }
          }
        });
      } else {
        const totalL = desktopLeafEls.length;
        desktopLeafEls.forEach(function (el, idx) {
          el.classList.remove('is-turning');
          const isLeft = idx < currentPos;
          const isTopLeft = idx === currentPos - 1;
          const isTopRight = idx === currentPos;
          const visible = Math.abs(idx - currentPos) <= 2;

          el.style.display = visible ? 'block' : 'none';
          el.style.transform = isLeft ? 'rotateY(-180deg)' : 'rotateY(0deg)';
          el.style.zIndex = isLeft ? String(idx + 1) : String(totalL - idx);
          el.style.pointerEvents = (isTopLeft || isTopRight) ? 'auto' : 'none';
          if (el._shadeFront) el._shadeFront.style.opacity = '0';
          if (el._shadeBack) el._shadeBack.style.opacity = '0';
          if (el._castFront) el._castFront.style.opacity = '0';
          if (el._castBack) el._castBack.style.opacity = '0';
          if (el._frontFace) el._frontFace.style.pointerEvents = isTopRight ? 'auto' : 'none';
          if (el._backFace) el._backFace.style.pointerEvents = isTopLeft ? 'auto' : 'none';
        });
      }

      updateStacksAndChrome(currentPos);
      hydrateBookImagesNear(currentPos);
      if (typeof syncBookChapterAudioForPosition === 'function') {
        syncBookChapterAudioForPosition(currentPos);
      }
    }

    // Smart Lazy-Loader: Loads ONLY current spread + preloads next 2 pages (plus 1 prev for instant back-turn)
    function getCurrentVisiblePageBounds(pos) {
      if (isMobile) {
        const pg = allPages[pos];
        if (!pg || (pg.type !== 'interior' && pg.type !== 'toc')) {
          const isFront = pos <= 0;
          return {
            minPage: isFront ? 1 : Math.max(1, totalNumberedPages - 1),
            maxPage: isFront ? Math.min(totalNumberedPages, 2) : totalNumberedPages,
            activePage: -1
          };
        }
        const pNum = pg.pageNumber;
        return { minPage: Math.max(1, pNum - 1), maxPage: Math.min(totalNumberedPages, pNum + 2), activePage: pNum };
      }
      if (pos <= 0) {
        return { minPage: 1, maxPage: Math.min(totalNumberedPages, 2), activePage: -1 };
      }
      if (pos >= desktopLeaves.length) {
        return { minPage: Math.max(1, totalNumberedPages - 1), maxPage: totalNumberedPages, activePage: -1 };
      }
      const leftPg = desktopLeaves[pos - 1] ? desktopLeaves[pos - 1].back : null;
      const rightPg = desktopLeaves[pos] ? desktopLeaves[pos].front : null;
      const hasLeftNum = Boolean(leftPg && (leftPg.type === 'interior' || leftPg.type === 'toc') && leftPg.pageNumber);
      const hasRightNum = Boolean(rightPg && (rightPg.type === 'interior' || rightPg.type === 'toc') && rightPg.pageNumber);
      if (!hasLeftNum && !hasRightNum) {
        return { minPage: Math.max(1, totalNumberedPages - 1), maxPage: totalNumberedPages, activePage: -1 };
      }
      const pL = hasLeftNum ? leftPg.pageNumber : rightPg.pageNumber;
      const pR = hasRightNum ? rightPg.pageNumber : pL;
      return {
        minPage: Math.max(1, pL - 1),
        maxPage: Math.min(totalNumberedPages, pR + 2),
        activePage: (leftPg && leftPg.type === 'toc' && hasRightNum) ? rightPg.pageNumber : pL
      };
    }

    function hydrateBookImagesNear(pos) {
      const bounds = getCurrentVisiblePageBounds(pos);
      stageEl.querySelectorAll('[data-interior-page]').forEach(function (pgEl) {
        const pNum = parseInt(pgEl.getAttribute('data-interior-page'), 10);
        if (!Number.isFinite(pNum)) return;
        if (pNum >= bounds.minPage && pNum <= bounds.maxPage) {
          pgEl.querySelectorAll('img[data-lazy-src]').forEach(function (img) {
            const realSrc = img.getAttribute('data-lazy-src');
            if (realSrc) {
              if (isFlowChapterBook && img.hasAttribute('data-flow-img-url')) {
                img.addEventListener('load', function () {
                  if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                    const ratio = img.naturalHeight / img.naturalWidth;
                    const prev = flowImgAspectCache[realSrc];
                    if (prev === undefined || Math.abs(prev - ratio) > 0.06) {
                      flowImgAspectCache[realSrc] = ratio;
                      scheduleFlowRepagination(100);
                    }
                  }
                }, { once: true });
              }
              img.setAttribute('src', realSrc);
              img.removeAttribute('data-lazy-src');
            }
          });
        }
      });
    }

    // ---- LAZY-LOADED CHAPTER-SYNCED MORPHING AUDIO PLAYER (Zero <audio> / Listeners Until Listen Is Clicked!) ----
    const hasFlowAudio = isFlowChapterBook && rawFlowChapters.some(c => c && String(c.audio_url || '').trim());
    const hasExplicitAudio = Array.isArray(book.audio_chapters) && book.audio_chapters.some(c => c && String(c.audio_url || '').trim());
    const hasPageAudio = !isFlowChapterBook && interiorPages.some(p => p && String(p.audio_url || '').trim());
    const hasAnyBookAudio = hasFlowAudio || hasExplicitAudio || hasPageAudio;

    let syncBookChapterAudioForPosition = null;
    let rebuildLazyAudioTimeline = null;
    function syncFlowAudioTrackPages(tocList) {
      if (typeof rebuildLazyAudioTimeline === 'function') rebuildLazyAudioTimeline(tocList);
    }

    const prevBookAudDock = document.getElementById('duburi-book-float-audio');
    if (prevBookAudDock) prevBookAudDock.remove();
    document.body.classList.remove('is-book-audio-expanded');
    document.body.classList.toggle('has-book-audio', hasAnyBookAudio);

    if (hasAnyBookAudio) {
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

      cleanupAudioFn = function () {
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
          const tocSrc = Array.isArray(tocList) && tocList.length ? tocList : bookTocChapters;
          const pageLevelAudioTracks = allPages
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
              const localizedTitle = (activeLang === 'bn' && c.title_bn)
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
        buildTimeline(bookTocChapters);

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

        cleanupAudioFn = function () {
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
          if (isMobile) {
            const pg = allPages[pos];
            if (!pg || pg.type !== 'interior') {
              return { isCoverOnly: true, primaryIdx: -1, spreadChapters: [] };
            }
            const chIdx = resolveChapterIndexForPageObj(pg);
            if (chIdx < 0) return { isCoverOnly: true, primaryIdx: -1, spreadChapters: [] };
            return { isCoverOnly: false, primaryIdx: chIdx, spreadChapters: [chIdx] };
          }
          if (pos <= 0 || pos >= desktopLeaves.length) {
            return { isCoverOnly: true, primaryIdx: -1, spreadChapters: [] };
          }
          const leftPg = desktopLeaves[pos - 1] ? desktopLeaves[pos - 1].back : null;
          const rightPg = desktopLeaves[pos] ? desktopLeaves[pos].front : null;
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
          const showDual = !isMobile && Array.isArray(activeSpreadChapters) && activeSpreadChapters.length === 2;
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

        rebuildLazyAudioTimeline = function (tocList) {
          buildTimeline(tocList);
          const info = getVisibleSpreadChapterInfo(currentPos);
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

        syncBookChapterAudioForPosition = function (pos) {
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
          const info = getVisibleSpreadChapterInfo(currentPos);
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

    // ======================================================================
    // INTERACTIVE TURN CONTROLLER (PURE TRANSFORM UPDATES ON PERSISTENT DOM)
    // ======================================================================
    let turn = null;
    // turn = { dir: +1|-1, fromPos, toPos, progress: 0..1, curlY: 0.5, settlingCommit: false }
    let settleRaf = null;
    let wheelRaf = null;
    let wheelTarget = 0;
    let wheelIdleTimer = null;

    function finalizePendingTurnIfNeeded() {
      if (settleRaf !== null) { cancelAnimationFrame(settleRaf); settleRaf = null; }
      if (wheelRaf !== null) { cancelAnimationFrame(wheelRaf); wheelRaf = null; }
      clearTimeout(wheelIdleTimer);
      wheelIdleTimer = null;
      wheelTarget = 0;
      if (turn) {
        if (turn.settlingCommit) {
          currentPos = turn.toPos;
          saveLastPage(positionToPhys(currentPos, isMobile));
        }
        turn = null;
        syncRestingDeck();
      }
    }

    function startTurn(dir) {
      const maxPos = maxPositionForMode(isMobile);
      const targetPos = currentPos + dir;
      if (targetPos < 0 || targetPos > maxPos) return false;

      if (hoverPeelLeft) hoverPeelLeft.style.opacity = '0';
      if (hoverPeelRight) hoverPeelRight.style.opacity = '0';

      const isLastPageFlip = Boolean(
        isMobile && maxPos >= 1 &&
        ((dir === 1 && targetPos === maxPos) || (dir === -1 && currentPos === maxPos))
      );

      turn = {
        dir: dir,
        fromPos: currentPos,
        toPos: targetPos,
        progress: 0,
        curlY: 0.5,
        settlingCommit: false,
        isLastPageFlip: isLastPageFlip
      };

      if (isMobile) {
        if (isLastPageFlip) {
          const flipSheet = mobileSheetEls[maxPos - 1];
          if (flipSheet) {
            flipSheet.classList.remove('is-close-left-block');
            flipSheet.classList.add('is-visible', 'is-turning', 'is-last-flipping');
            flipSheet.style.opacity = '1';
            flipSheet.style.zIndex = '30';
          }
          const leftBlockSheet = maxPos >= 2 ? mobileSheetEls[maxPos - 2] : null;
          if (leftBlockSheet) {
            leftBlockSheet.classList.remove('is-last-flipping');
            leftBlockSheet.classList.add('is-visible', 'is-turning', 'is-close-left-block');
            leftBlockSheet.style.zIndex = '15';
            if (leftBlockSheet._frontFace) leftBlockSheet._frontFace.style.visibility = 'visible';
            if (leftBlockSheet._backFace) leftBlockSheet._backFace.style.visibility = 'hidden';
          }
        } else {
          const activeSheet = dir === 1 ? mobileSheetEls[currentPos] : mobileSheetEls[currentPos - 1];
          const underSheet = dir === 1 ? mobileSheetEls[currentPos + 1] : mobileSheetEls[currentPos];
          if (activeSheet) {
            activeSheet.classList.remove('is-last-flipping', 'is-close-left-block');
            activeSheet.classList.add('is-turning');
          }
          if (underSheet) {
            underSheet.classList.remove('is-last-flipping', 'is-close-left-block');
            underSheet.classList.add('is-turning');
          }
        }
      } else {
        const activeLeafIdx = dir === 1 ? currentPos : (currentPos - 1);
        const activeEl = desktopLeafEls[activeLeafIdx];
        if (activeEl) {
          activeEl.style.display = 'block';
          activeEl.style.zIndex = '100';
          activeEl.classList.add('is-turning');
        }
      }

      renderTurnFrame(0, 0.5);
      return true;
    }

    function renderTurnFrame(p, yNorm) {
      if (!turn) return;
      const clamped = Math.min(1, Math.max(0, p));
      turn.progress = clamped;
      if (typeof yNorm === 'number' && Number.isFinite(yNorm)) {
        turn.curlY = Math.min(1, Math.max(0, yNorm));
      }

      const sinP = Math.sin(clamped * Math.PI);

      if (isMobile) {
        const maxPosSingle = Math.max(1, allPages.length - 1);
        if (turn.isLastPageFlip) {
          // Real physical book closing:
          // - ALL stacked pages live on the FULL-WIDTH Left Page block (mobileSheetEls[maxPosSingle - 2])
          // - The rotating Back Cover (mobileSheetEls[maxPosSingle - 1]) is ONE thin hardcover board hinged on its left spine
          // - As you rotate 0deg -> -180deg, the whole book smoothly glides RIGHT (0 -> +W) so the full left page
          //   is clearly revealed and then the single Back Cover closes right on top of the stacked pages!
          const flipEl = mobileSheetEls[maxPosSingle - 1];
          const leftBlockEl = maxPosSingle >= 2 ? mobileSheetEls[maxPosSingle - 2] : null;
          const closeFrac = turn.dir === 1 ? clamped : (1 - clamped);
          const deg = -closeFrac * 180;
          const absDeg = Math.abs(deg);
          const showBack = absDeg >= 90;
          const sinC = Math.sin(closeFrac * Math.PI);

          // Smooth rightward book glide (brings the full left page into view immediately as rotation begins)
          const shiftFrac = 0.45 * closeFrac + 0.55 * Math.sin(closeFrac * Math.PI * 0.5);
          const shiftX = singlePageW * shiftFrac;
          const leftBlockX = shiftX - singlePageW;

          // Subtle camera pull-back mid-turn so full left page + spine + closing cover stay comfortably framed
          const scaleDip = isNarrowViewport ? 0.085 : 0.03;
          const deckScale = (1 - sinC * scaleDip).toFixed(4);
          if (mobileDeckEl) {
            mobileDeckEl.style.transform = sinC > 0.001 ? ('scale(' + deckScale + ')') : '';
          }

          const curlZ = ((turn.curlY - 0.5) * -1.8 * sinC).toFixed(2);
          const shadeCurve = Math.sin((absDeg * Math.PI) / 180);
          const frontShade = !showBack ? (shadeCurve * 0.44).toFixed(3) : '0';
          const backShade = showBack ? (shadeCurve * 0.42).toFixed(3) : '0';
          const boardEdgeOp = Math.min(1, sinC * 5.0).toFixed(3);

          // Full-width left page + full left page stack sliding smoothly rightward into view
          if (leftBlockEl) {
            const leftOp = closeFrac <= 0.002 ? 0 : (closeFrac < 0.07 ? (closeFrac / 0.07) : 1);
            const closeShadow = closeFrac > 0.5 ? Math.min(0.50, ((closeFrac - 0.5) / 0.46) * 0.50) : 0;
            leftBlockEl.style.opacity = leftOp.toFixed(3);
            leftBlockEl.style.zIndex = '15';
            leftBlockEl.style.transform = 'translate3d(' + leftBlockX.toFixed(2) + 'px, 0, -6px)';
            if (leftBlockEl._frontFace) leftBlockEl._frontFace.style.visibility = 'visible';
            if (leftBlockEl._backFace) leftBlockEl._backFace.style.visibility = 'hidden';
            if (leftBlockEl._shadeFront) leftBlockEl._shadeFront.style.opacity = '0';
            if (leftBlockEl._shadowEl) leftBlockEl._shadowEl.style.opacity = closeShadow.toFixed(3);
          }

          // Single thin Back Cover board swinging around its left spine hinge (0deg <-> -180deg)
          if (flipEl) {
            flipEl.style.opacity = '1';
            flipEl.style.zIndex = '30';
            flipEl.style.transform =
              'translate3d(' + shiftX.toFixed(2) + 'px, 0, 0px) rotateY(' + deg.toFixed(2) + 'deg) rotateZ(' + curlZ + 'deg)';
            if (flipEl._frontFace) flipEl._frontFace.style.visibility = showBack ? 'hidden' : 'visible';
            if (flipEl._backFace) flipEl._backFace.style.visibility = showBack ? 'visible' : 'hidden';
            if (flipEl._shadeFront) flipEl._shadeFront.style.opacity = frontShade;
            if (flipEl._shadeBack) flipEl._shadeBack.style.opacity = backShade;
            if (flipEl._shadowEl) flipEl._shadowEl.style.opacity = '0';
            if (flipEl._boardEdge) flipEl._boardEdge.style.opacity = boardEdgeOp;
          }

          if (deskShadowEl) {
            const shX = (sinC * 12).toFixed(1);
            const shSX = (1 - sinC * 0.08).toFixed(3);
            deskShadowEl.style.transform = 'translate3d(' + shX + 'px, 0, 0) scaleX(' + shSX + ')';
            deskShadowEl.style.opacity = (1 - sinC * 0.24).toFixed(3);
          }

          // Thin right stack retreats as Back Cover lifts; static left stack stays hidden while leftBlockEl carries the moving left stack
          if (stackRightEl) {
            const rawR = Math.max(0, 1 - closeFrac * 6.5);
            const rRnd = Math.round(rawR * 18) / 100;
            if (rRnd !== lastRightScale) {
              lastRightScale = rRnd;
              stackRightEl.style.transform = 'scaleX(' + rRnd + ')';
              stackRightEl.classList.toggle('is-empty', rRnd === 0);
            }
          }
          if (stackLeftEl) {
            const lRnd = leftBlockEl ? 0 : (closeFrac >= 0.98 ? 1 : 0);
            if (lRnd !== lastLeftScale) {
              lastLeftScale = lRnd;
              stackLeftEl.style.transform = 'scaleX(' + lRnd + ')';
              stackLeftEl.classList.toggle('is-empty', lRnd === 0);
            }
          }
          return;
        }

        const curEl = mobileSheetEls[turn.fromPos];
        const nxtEl = mobileSheetEls[turn.fromPos + 1];
        const prvEl = mobileSheetEls[turn.fromPos - 1];
        const tiltDeg = (turn.curlY - 0.5) * -2.2 * sinP;
        const shadeOp = (sinP * 0.54).toFixed(3);

        if (turn.dir === 1) {
          if (prvEl) {
            prvEl.style.opacity = '0';
            prvEl.style.transform = 'translateZ(2px) rotateY(-96deg)';
          }
          if (curEl) {
            const angle = -clamped * 96;
            const edgeFade = clamped > 0.84 ? Math.max(0, 1 - (clamped - 0.84) / 0.16) : 1;
            curEl.style.opacity = edgeFade.toFixed(3);
            curEl.style.transform =
              'translateZ(2px) rotateY(' + angle.toFixed(2) + 'deg) rotateZ(' + tiltDeg.toFixed(2) + 'deg)';
            if (curEl._frontFace) curEl._frontFace.style.visibility = 'visible';
            if (curEl._backFace) curEl._backFace.style.visibility = 'hidden';
            if (curEl._shadeFront) curEl._shadeFront.style.opacity = shadeOp;
            if (curEl._shadowEl) curEl._shadowEl.style.opacity = '0';
          }
          if (nxtEl) {
            nxtEl.style.opacity = '1';
            nxtEl.style.transform = 'translateZ(-4px) rotateY(0deg)';
            if (nxtEl._frontFace) nxtEl._frontFace.style.visibility = 'visible';
            if (nxtEl._backFace) nxtEl._backFace.style.visibility = 'hidden';
            if (nxtEl._shadeFront) nxtEl._shadeFront.style.opacity = '0';
            if (nxtEl._shadowEl) nxtEl._shadowEl.style.opacity = ((1 - clamped) * 0.34).toFixed(3);
          }
        } else {
          if (nxtEl) {
            nxtEl.style.opacity = '0';
            nxtEl.style.transform = 'translateZ(-8px) rotateY(0deg)';
          }
          if (prvEl) {
            const rev = 1 - clamped;
            const angle = -rev * 96;
            const edgeFade = clamped < 0.16 ? Math.min(1, clamped / 0.16) : 1;
            prvEl.style.opacity = edgeFade.toFixed(3);
            prvEl.style.transform =
              'translateZ(2px) rotateY(' + angle.toFixed(2) + 'deg) rotateZ(' + tiltDeg.toFixed(2) + 'deg)';
            if (prvEl._frontFace) prvEl._frontFace.style.visibility = 'visible';
            if (prvEl._backFace) prvEl._backFace.style.visibility = 'hidden';
            if (prvEl._shadeFront) prvEl._shadeFront.style.opacity = shadeOp;
            if (prvEl._shadowEl) prvEl._shadowEl.style.opacity = '0';
          }
          if (curEl) {
            curEl.style.opacity = '1';
            curEl.style.transform = 'translateZ(-2px) rotateY(0deg)';
            if (curEl._frontFace) curEl._frontFace.style.visibility = 'visible';
            if (curEl._backFace) curEl._backFace.style.visibility = 'hidden';
            if (curEl._shadeFront) curEl._shadeFront.style.opacity = '0';
            if (curEl._shadowEl) curEl._shadowEl.style.opacity = (clamped * 0.34).toFixed(3);
          }
        }
        return;
      }

      // DESKTOP: Persistent 3D 2-sided leaf rotating 0deg <-> -180deg (direct opacity updates, zero CSS var thrash)
      const activeLeafIdx = turn.dir === 1 ? turn.fromPos : (turn.fromPos - 1);
      const activeEl = desktopLeafEls[activeLeafIdx];
      const underRightEl = desktopLeafEls[activeLeafIdx + 1];
      const underLeftEl = desktopLeafEls[activeLeafIdx - 1];

      const angle = turn.dir === 1 ? (-clamped * 180) : (-180 + clamped * 180);
      const tiltDeg = (turn.curlY - 0.5) * -3.6 * sinP;
      const shadeOp = (sinP * 0.68).toFixed(3);
      if (activeEl) {
        activeEl.style.transform =
          'rotateY(' + angle.toFixed(2) + 'deg) rotateZ(' + tiltDeg.toFixed(2) + 'deg)';
        if (activeEl._shadeFront) activeEl._shadeFront.style.opacity = shadeOp;
        if (activeEl._shadeBack) activeEl._shadeBack.style.opacity = shadeOp;
      }

      const normAngle = Math.abs(angle) / 180;
      if (underRightEl && underRightEl._castFront) {
        underRightEl._castFront.style.opacity = (normAngle < 0.5 ? (1 - normAngle * 2) * 0.54 : 0).toFixed(3);
      }
      if (underLeftEl && underLeftEl._castBack) {
        underLeftEl._castBack.style.opacity = (normAngle > 0.5 ? ((normAngle - 0.5) * 2) * 0.54 : 0).toFixed(3);
      }

      updateStacksAndChrome(turn.fromPos + (turn.dir * clamped));
    }

    function settleTurn(commit, playAudio, isProgrammatic) {
      if (!turn) return;
      if (settleRaf !== null) { cancelAnimationFrame(settleRaf); settleRaf = null; }
      if (wheelRaf !== null) { cancelAnimationFrame(wheelRaf); wheelRaf = null; }
      clearTimeout(wheelIdleTimer);
      wheelIdleTimer = null;

      turn.settlingCommit = Boolean(commit);
      const startP = turn.progress;
      const startY = turn.curlY;
      const endP = commit ? 1 : 0;
      const dist = Math.abs(endP - startP);
      const duration = isProgrammatic
        ? (turn.isLastPageFlip ? 740 : (isMobile ? 270 : 320))
        : (turn.isLastPageFlip
            ? Math.max(260, Math.min(520, Math.round(dist * 420 + 100)))
            : Math.max(170, Math.min(280, Math.round(dist * 215 + 65))));
      const t0 = performance.now();

      if (playAudio !== false) {
        if (commit) PaperSound.playTurn(false, turn.dir);
        else if (startP > 0.14) PaperSound.playTurn(true);
      }

      function step(now) {
        if (!turn) return;
        const t = Math.min(1, (now - t0) / duration);
        // Programmatic turns use smooth S-curve (gentle start + soft settle); finger release uses momentum ease-out
        let eased;
        if (isProgrammatic && turn.isLastPageFlip) {
          // Weighted hardcover close: smooth pickup + cushioned settle
          const cubicS = t < 0.5 ? (4 * t * t * t) : (1 - Math.pow(-2 * t + 2, 3) / 2);
          const quintS = t < 0.5 ? (16 * t * t * t * t * t) : (1 - Math.pow(-2 * t + 2, 5) / 2);
          eased = cubicS * 0.55 + quintS * 0.45;
        } else if (isProgrammatic) {
          eased = t < 0.5 ? (4 * t * t * t) : (1 - Math.pow(-2 * t + 2, 3) / 2);
        } else {
          eased = 1 - Math.pow(1 - t, 3);
        }
        renderTurnFrame(startP + (endP - startP) * eased, startY + (0.5 - startY) * eased);

        if (t < 1) {
          settleRaf = requestAnimationFrame(step);
        } else {
          settleRaf = null;
          if (commit) {
            currentPos = turn.toPos;
            saveLastPage(positionToPhys(currentPos, isMobile));
          }
          turn = null;
          syncRestingDeck();
        }
      }

      settleRaf = requestAnimationFrame(step);
    }

    function animateProgrammaticTurn(dir) {
      PaperSound.unlock();
      finalizePendingTurnIfNeeded();
      if (!startTurn(dir)) return;
      settleTurn(true, true, true);
    }

    function jumpToPhysicalPage(physPageNum) {
      finalizePendingTurnIfNeeded();
      const targetPos = physToPosition(physPageNum, isMobile);
      if (targetPos !== currentPos) {
        PaperSound.playTurn(false);
        currentPos = targetPos;
        saveLastPage(positionToPhys(currentPos, isMobile));
      }
      syncRestingDeck();
    }

    // ======================================================================
    // DESKTOP CURSOR-FOLLOWING CORNER PEEL ON HOVER
    // ======================================================================
    let hoverPeelRaf = null;
    let cachedStageRect = null;
    let lastHoverClientX = 0;
    onR(window, 'resize', function () { cachedStageRect = null; }, { passive: true });
    onR(stageEl, 'pointerenter', function () { cachedStageRect = stageEl.getBoundingClientRect(); }, { passive: true });
    onR(stageEl, 'pointermove', function (e) {
      if (isMobile || e.pointerType === 'touch' || drag || turn) return;
      lastHoverClientX = e.clientX;
      if (hoverPeelRaf !== null) return;
      hoverPeelRaf = requestAnimationFrame(function () {
        hoverPeelRaf = null;
        if (drag || turn) return;
        const rect = cachedStageRect || (cachedStageRect = stageEl.getBoundingClientRect());
        const rx = lastHoverClientX - rect.left;
        const distRight = rect.width - rx;
        const distLeft = rx;
        const zone = 120;
        const maxPos = maxPositionForMode(false);

        if (hoverPeelRight) {
          if (currentPos < maxPos && distRight >= 0 && distRight < zone) {
            const prox = 1 - (distRight / zone);
            const sz = Math.round(16 + prox * 42);
            hoverPeelRight.style.width = sz + 'px';
            hoverPeelRight.style.height = sz + 'px';
            hoverPeelRight.style.opacity = (0.35 + prox * 0.65).toFixed(2);
          } else {
            hoverPeelRight.style.opacity = '0';
          }
        }

        if (hoverPeelLeft) {
          if (currentPos > 0 && distLeft >= 0 && distLeft < zone) {
            const prox = 1 - (distLeft / zone);
            const sz = Math.round(16 + prox * 42);
            hoverPeelLeft.style.width = sz + 'px';
            hoverPeelLeft.style.height = sz + 'px';
            hoverPeelLeft.style.opacity = (0.35 + prox * 0.65).toFixed(2);
          } else {
            hoverPeelLeft.style.opacity = '0';
          }
        }
      });
    }, { passive: true });

    onR(stageEl, 'pointerleave', function () {
      if (hoverPeelRight) hoverPeelRight.style.opacity = '0';
      if (hoverPeelLeft) hoverPeelLeft.style.opacity = '0';
    });

    // ======================================================================
    // UNBREAKABLE 1:1 FINGER & CURSOR DRAG (ZERO DETACHED DOM NODES!)
    // ======================================================================
    let drag = null;

    function isInteractiveTarget(target) {
      return Boolean(target && target.closest('.book-dogear-btn, .book-back-inner__btn, .book-mobile-nav, #book-float-bar, a, button'));
    }

    function canElementScrollVertically(el) {
      return Boolean(el && el.classList.contains('book-toc-body') && (el.scrollHeight > el.clientHeight + 3));
    }

    function beginDrag(clientX, clientY, id, targetEl, isTouch) {
      PaperSound.unlock();
      finalizePendingTurnIfNeeded();
      const rect = stageEl.getBoundingClientRect();
      drag = {
        id: id,
        isTouch: isTouch,
        startX: clientX,
        startY: clientY,
        lastX: clientX,
        lastTime: performance.now(),
        velocity: 0,
        axis: isTouch ? null : 'horizontal',
        scrollBody: targetEl ? targetEl.closest('.book-page__body') : null,
        stageTop: rect.top,
        stageHeight: Math.max(1, rect.height),
        active: false
      };
    }

    function updateDrag(clientX, clientY, touchEvt) {
      if (!drag) return;
      const totalDx = clientX - drag.startX;
      const totalDy = clientY - drag.startY;

      // Mobile Axis Lock: vertical scroll inside enlarged page text vs horizontal 1:1 page turn
      if (drag.axis === null) {
        if (Math.hypot(totalDx, totalDy) < 6) return;
        const bodyScrollable = canElementScrollVertically(drag.scrollBody);
        if (bodyScrollable && Math.abs(totalDy) > Math.abs(totalDx) * 1.15) {
          drag.axis = 'vertical';
          return;
        }
        drag.axis = 'horizontal';
      }

      if (drag.axis === 'vertical') return;

      if (touchEvt && touchEvt.cancelable) {
        touchEvt.preventDefault();
      }

      const now = performance.now();
      const dt = Math.max(1, now - drag.lastTime);
      const stepDx = clientX - drag.lastX;
      drag.velocity = drag.velocity * 0.45 + (stepDx / dt) * 0.55;
      drag.lastX = clientX;
      drag.lastTime = now;

      if (!drag.active) {
        if (Math.abs(totalDx) < 4) return;
        drag.active = true;
        stageEl.classList.add('is-dragging');
      }

      const desiredDir = totalDx < 0 ? 1 : -1;
      const dragSpan = isMobile ? Math.max(200, singlePageW * 0.92) : Math.max(260, singlePageW * 1.10);

      // Seamlessly reverse direction mid-drag without lifting finger!
      if (!turn || turn.dir !== desiredDir) {
        if (turn) {
          turn = null;
          syncRestingDeck();
        }
        if (!startTurn(desiredDir)) return;
      }

      const rawP = Math.abs(totalDx) / dragSpan;
      const yNorm = (clientY - drag.stageTop) / drag.stageHeight;
      renderTurnFrame(rawP, yNorm);
    }

    function finishDrag() {
      if (!drag) return;
      const finalVel = drag.velocity;
      const wasActive = drag.active;
      drag = null;
      stageEl.classList.remove('is-dragging');

      if (!wasActive || !turn) return;

      const dirVel = turn.dir === 1 ? -finalVel : finalVel;
      const shouldCommit = turn.progress >= 0.24 || (turn.progress >= 0.08 && dirVel >= 0.28);
      settleTurn(shouldCommit, true);
    }

    // Desktop Mouse / Stylus Events
    onR(stageEl, 'pointerdown', function (e) {
      if (e.pointerType === 'touch') return;
      if (e.button !== 0 || isInteractiveTarget(e.target)) return;
      e.preventDefault();
      try { stageEl.setPointerCapture(e.pointerId); } catch (_) {}
      beginDrag(e.clientX, e.clientY, e.pointerId, e.target, false);
    });

    onR(stageEl, 'pointermove', function (e) {
      if (e.pointerType === 'touch' || !drag || drag.id !== e.pointerId) return;
      e.preventDefault();
      updateDrag(e.clientX, e.clientY, null);
    });

    onR(stageEl, 'pointerup', function (e) {
      if (e.pointerType === 'touch' || !drag || drag.id !== e.pointerId) return;
      try { stageEl.releasePointerCapture(e.pointerId); } catch (_) {}
      finishDrag();
    });

    onR(stageEl, 'pointercancel', function (e) {
      if (e.pointerType === 'touch' || !drag || drag.id !== e.pointerId) return;
      finishDrag();
    });

    // Mobile Touch Events (Persistent DOM -> touchmove & touchend NEVER drop!)
    onR(stageEl, 'touchstart', function (e) {
      if (e.touches.length !== 1) return;
      if (isInteractiveTarget(e.target)) return;
      const t = e.touches[0];
      // Block browser edge-swipe Back gesture when touching within 28px of screen left/right edge
      if ((t.clientX < 28 || t.clientX > window.innerWidth - 28) && e.cancelable) {
        e.preventDefault();
      }
      beginDrag(t.clientX, t.clientY, t.identifier, e.target, true);
    }, { passive: false });

    onR(stageEl, 'touchmove', function (e) {
      if (!drag || !drag.isTouch || e.touches.length !== 1) return;
      const t = e.touches[0];
      updateDrag(t.clientX, t.clientY, e);
    }, { passive: false });

    onR(stageEl, 'touchend', function () {
      if (!drag || !drag.isTouch) return;
      finishDrag();
    }, { passive: true });

    onR(stageEl, 'touchcancel', function () {
      if (!drag || !drag.isTouch) return;
      finishDrag();
    }, { passive: true });

    // ======================================================================
    // SMART FLUID MOUSE-WHEEL / TRACKPAD SCROLLING
    // ======================================================================
    function pumpWheelLerp() {
      if (!turn) { wheelRaf = null; return; }
      const diff = wheelTarget - turn.progress;
      const nextP = Math.abs(diff) < 0.002 ? wheelTarget : (turn.progress + diff * 0.22);
      renderTurnFrame(nextP, 0.5);

      if (nextP >= 0.995) {
        wheelRaf = null;
        clearTimeout(wheelIdleTimer);
        PaperSound.playTurn(false, turn.dir);
        currentPos = turn.toPos;
        saveLastPage(positionToPhys(currentPos, isMobile));
        turn = null;
        wheelTarget = 0;
        syncRestingDeck();
        return;
      }

      if (wheelTarget <= 0.002 && nextP <= 0.008) {
        wheelRaf = null;
        clearTimeout(wheelIdleTimer);
        turn = null;
        wheelTarget = 0;
        syncRestingDeck();
        return;
      }

      if (Math.abs(wheelTarget - nextP) > 0.002) {
        wheelRaf = requestAnimationFrame(pumpWheelLerp);
      } else {
        wheelRaf = null;
      }
    }

    onR(viewport, 'wheel', function (e) {
      if (e.target.closest('#book-dogear-popover')) return;
      if (drag && drag.active) return;

      const isVertWheel = Math.abs(e.deltaY) >= Math.abs(e.deltaX);
      const scrollBody = e.target.closest('.book-page__body');
      if (isVertWheel && !turn && canElementScrollVertically(scrollBody)) {
        const atTop = scrollBody.scrollTop <= 2;
        const atBottom = (scrollBody.scrollTop + scrollBody.clientHeight) >= (scrollBody.scrollHeight - 2);
        if ((e.deltaY > 0 && !atBottom) || (e.deltaY < 0 && !atTop)) {
          return;
        }
      }

      e.preventDefault();
      PaperSound.unlock();

      const rawDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(rawDelta) < 1) return;

      const normDelta = e.deltaMode === 1 ? rawDelta * 26 : rawDelta;
      const scrollDir = normDelta > 0 ? 1 : -1;

      if (settleRaf !== null) finalizePendingTurnIfNeeded();

      if (!turn) {
        if (!startTurn(scrollDir)) return;
        wheelTarget = 0;
      }

      const stepAmt = Math.min(0.42, Math.abs(normDelta) / 270);
      if (scrollDir === turn.dir) {
        wheelTarget = Math.min(1, wheelTarget + stepAmt);
      } else {
        wheelTarget = Math.max(0, wheelTarget - stepAmt);
      }

      if (wheelRaf === null) wheelRaf = requestAnimationFrame(pumpWheelLerp);

      clearTimeout(wheelIdleTimer);
      wheelIdleTimer = setTimeout(function () {
        if (!turn) return;
        if (wheelRaf !== null) { cancelAnimationFrame(wheelRaf); wheelRaf = null; }
        const commit = wheelTarget >= 0.30 || turn.progress >= 0.30;
        wheelTarget = 0;
        settleTurn(commit, true);
      }, 150);
    }, { passive: false });

    // ======================================================================
    // INTERACTIVE DOG-EAR CORNER FOLDING (WORKS DIRECTLY ON PERSISTENT DECK)
    // ======================================================================
    onR(stageEl, 'click', function (e) {
      const tocRow = e.target.closest('[data-jump-chapter-page]');
      if (tocRow) {
        e.preventDefault();
        e.stopPropagation();
        const targetPage = parseInt(tocRow.getAttribute('data-jump-chapter-page'), 10);
        if (Number.isFinite(targetPage) && targetPage >= 1) {
          PaperSound.unlock();
          jumpToPhysicalPage(targetPage);
        }
        return;
      }
      const btn = e.target.closest('.book-dogear-btn');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      PaperSound.unlock();

      const pNum = parseInt(btn.getAttribute('data-dogear-page'), 10);
      if (!Number.isFinite(pNum)) return;

      const exists = dogEars.includes(pNum);
      if (exists) {
        dogEars = saveDogEars(dogEars.filter(n => n !== pNum));
      } else {
        dogEars = saveDogEars(dogEars.concat([pNum]));
      }

      PaperSound.playTurn(true);
      stageEl.querySelectorAll('[data-dogear-page="' + pNum + '"]').forEach(function (el) {
        el.classList.toggle('is-folded', !exists);
        el.setAttribute('aria-pressed', String(!exists));
        el.setAttribute('title', !exists ? 'Remove dog-ear' : 'Fold corner to bookmark page');
      });
      renderDogEarPopover();
      showToast(!exists ? ('Folded corner on Page ' + pNum) : ('Unfolded Page ' + pNum));
    });

    // ======================================================================
    // FLOATING READER CONTROL BAR (3 THEMES, TEXT SIZE, EN/বাংলা, DOG-EARS)
    // ======================================================================
    function applyPrefsLive() {
      document.body.classList.toggle('reader-theme-offwhite', prefs.theme === 'offwhite');
      document.body.classList.toggle('reader-theme-paper', prefs.theme === 'light');
      document.body.classList.toggle('reader-theme-white', prefs.theme === 'white');
      document.body.classList.toggle('reader-theme-dark', prefs.theme === 'dark');
      document.documentElement.classList.toggle('reader-theme-offwhite', prefs.theme === 'offwhite');
      document.documentElement.classList.toggle('reader-theme-paper', prefs.theme === 'light');
      document.documentElement.classList.toggle('reader-theme-white', prefs.theme === 'white');
      document.documentElement.classList.toggle('reader-theme-dark', prefs.theme === 'dark');
      document.body.setAttribute('data-reader-size', prefs.size);

      const curThemeObj = BOOK_THEMES.find(t => t.id === prefs.theme) || BOOK_THEMES[0];
      const themeBtn = document.getElementById('book-theme-toggle');
      if (themeBtn) {
        const isDarkTheme = prefs.theme === 'dark';
        themeBtn.setAttribute('title', 'Reading Mode: ' + curThemeObj.label + ' (Tap for Dark Mode or Paper Themes)');
        themeBtn.innerHTML =
          '<span class="rf-mode-ic" aria-hidden="true">' + (isDarkTheme ? ICON_SUN_SVG : ICON_MOON_SVG) + '</span>' +
          '<span class="rf-btn-label">' + curThemeObj.short + '</span>';
      }
      document.querySelectorAll('[data-pick-book-theme]').forEach(function (opt) {
        const on = opt.getAttribute('data-pick-book-theme') === prefs.theme;
        opt.classList.toggle('is-active', on);
        opt.setAttribute('aria-checked', String(on));
      });

      const decBtn = document.getElementById('book-size-dec');
      const incBtn = document.getElementById('book-size-inc');
      const valBtn = document.getElementById('book-size-val');
      const idx = SIZE_STEPS.indexOf(prefs.size);
      if (decBtn) decBtn.disabled = idx <= 0;
      if (incBtn) incBtn.disabled = idx >= SIZE_STEPS.length - 1;
      if (valBtn) {
        valBtn.textContent = SIZE_LABELS[prefs.size] || '100%';
        valBtn.classList.toggle('is-custom', prefs.size !== 'md');
      }
      if (isFlowChapterBook && lastFlowPaginationSig) {
        scheduleFlowRepagination(24);
      }
    }

    function applyLanguageLive() {
      const bTitle = getBookTitle();
      const bAuthor = getBookAuthor();
      const isBn = activeLang === 'bn';
      document.title = bTitle + ' — Duburi Books';

      const cpLang = resolveCoverPrint(book);
      if (cpLang.hasText) {
        const covT = (isBn && cpLang.subtitle) ? cpLang.subtitle : (cpLang.title || cpLang.subtitle);
        const covA = (isBn && book.author_bn && cpLang.author === (book.author_en || '')) ? book.author_bn : cpLang.author;
        stageEl.querySelectorAll('[data-cover-title]').forEach(el => { el.textContent = covT; });
        stageEl.querySelectorAll('[data-cover-author]').forEach(el => { el.textContent = covA; });
      }
      stageEl.querySelectorAll('[data-running-title]').forEach(el => { el.textContent = bTitle; });
      stageEl.querySelectorAll('[data-cover-hint]').forEach(el => {
        el.innerHTML = isBn ? 'খুলতে বাম দিকে টানুন &rarr;' : 'Slide left to open &rarr;';
      });
      stageEl.querySelectorAll('[data-back-note]').forEach(el => {
        el.innerHTML = escHtml(bTitle) + ' &mdash; ' + escHtml(bAuthor) + '. Published by Duburi (duburi.org).';
      });

      if (isFlowChapterBook) {
        if (runFlowRepagination(true, true)) {
          mountPersistentDeck();
        }
        renderDogEarPopover();
        updateStacksAndChrome(currentPos);
        return;
      }

      interiorPages.forEach(function (pg, i) {
        const pNum = i + 1;
        const useBn = isBn && pg.content_bn && pg.content_bn.trim().length > 0;
        const rawContent = useBn ? pg.content_bn : (pg.content_en || pg.content_bn || '');
        stageEl.querySelectorAll('[data-page-body="' + pNum + '"]').forEach(function (bodyEl) {
          bodyEl.classList.toggle('is-lang-bn', useBn);
          bodyEl.innerHTML = renderBookPageMarkdown(rawContent);
        });
        stageEl.querySelectorAll('[data-page-num-label="' + pNum + '"]').forEach(function (numEl) {
          numEl.textContent = useBn ? toBnDigits(pNum) : String(pNum);
        });
      });

      const langSwitch = document.getElementById('book-lang-switch');
      if (langSwitch) {
        langSwitch.querySelectorAll('[data-book-lang]').forEach(function (btn) {
          const on = btn.getAttribute('data-book-lang') === activeLang;
          btn.classList.toggle('is-active', on);
          btn.setAttribute('aria-selected', String(on));
        });
      }
      updateStacksAndChrome(currentPos);
      renderDogEarPopover();
    }

    function renderDogEarPopover() {
      const countEl = document.getElementById('book-dogear-count');
      const listEl = document.getElementById('book-dogear-list');
      const btnEl = document.getElementById('book-dogear-toggle');
      if (countEl) {
        countEl.textContent = String(dogEars.length);
        countEl.hidden = dogEars.length === 0;
      }
      if (btnEl) btnEl.classList.toggle('is-saved', dogEars.length > 0);
      if (!listEl) return;

      if (!dogEars.length) {
        listEl.innerHTML = '<p class="rf-dogear-empty">Tap the top-right corner of any page to fold a dog-ear bookmark.</p>';
        return;
      }

      listEl.innerHTML = dogEars.map(function (pNum) {
        const label = activeLang === 'bn' ? ('পৃষ্ঠা ' + toBnDigits(pNum)) : ('Page ' + pNum);
        return (
          '<button type="button" class="rf-dogear-item" data-jump-page="' + pNum + '">' +
            '<span>&#9733; ' + escHtml(label) + '</span>' +
            '<span aria-hidden="true">&rarr;</span>' +
          '</button>'
        );
      }).join('');
    }

    function buildFloatingBar() {
      const bar = document.getElementById('book-float-bar');
      if (!bar) return;
      bar.innerHTML =
        (isBilingual
          ? '<div id="book-lang-switch" class="rf-lang-switch" role="tablist" aria-label="Switch book language">' +
              '<button type="button" class="rf-lang-btn' + (activeLang === 'en' ? ' is-active' : '') + '" role="tab" aria-selected="' + (activeLang === 'en') + '" data-book-lang="en">EN</button>' +
              '<button type="button" class="rf-lang-btn rf-lang-btn--bn' + (activeLang === 'bn' ? ' is-active' : '') + '" role="tab" aria-selected="' + (activeLang === 'bn') + '" data-book-lang="bn">বাংলা</button>' +
            '</div>' +
            '<span class="rf-sep" aria-hidden="true"></span>'
          : '') +
        '<div class="rf-size-group" role="group" aria-label="Text size">' +
          '<button type="button" id="book-size-dec" class="rf-btn rf-btn--size" aria-label="Decrease text size">A&minus;</button>' +
          '<button type="button" id="book-size-val" class="rf-size-val" aria-label="Reset text size">100%</button>' +
          '<button type="button" id="book-size-inc" class="rf-btn rf-btn--size" aria-label="Increase text size">A+</button>' +
        '</div>' +
        '<span class="rf-sep" aria-hidden="true"></span>' +
        '<div class="rf-theme-wrap">' +
          '<button type="button" id="book-theme-toggle" class="rf-btn" aria-expanded="false" aria-controls="book-theme-popover" aria-label="Choose page color"></button>' +
          '<div id="book-theme-popover" class="rf-theme-popover" role="radiogroup" aria-label="Book page color" hidden>' +
            '<div class="rf-dogear-popover__head">Page Color</div>' +
            BOOK_THEMES.map(function (t) {
              return (
                '<button type="button" class="rf-theme-opt" role="radio" aria-checked="false" data-pick-book-theme="' + t.id + '">' +
                  '<span class="rf-theme-swatch rf-theme-swatch--' + t.swatch + '" aria-hidden="true"></span>' +
                  '<span>' + t.label + '</span>' +
                '</button>'
              );
            }).join('') +
          '</div>' +
        '</div>' +
        '<button type="button" id="book-single-toggle" class="rf-btn rf-btn--desk-only' + (desktopSinglePage ? ' is-active' : '') + '" aria-pressed="' + String(desktopSinglePage) + '" aria-label="' + (desktopSinglePage ? '1 Page mode active. Click for 2 Pages' : '2 Pages mode active. Click for 1 Page') + '">' + (desktopSinglePage ? '<span class="rf-btn-label">1 Page</span>' : '<span class="rf-btn-label">2 Pages</span>') + '</button>' +
        '<button type="button" id="book-sound-toggle" class="rf-btn" aria-pressed="false" aria-label="Toggle page-turn sound" title="Toggle page-turn sound"></button>' +
        (hasChapters
          ? '<div class="rf-chapters-wrap">' +
              '<button type="button" id="book-chapters-toggle" class="rf-btn" aria-expanded="false" aria-controls="book-chapters-popover" aria-label="Jump to chapter" title="Chapters">' +
                '<svg class="rf-mode-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>' +
                '<span class="rf-btn-label">Chapters</span>' +
              '</button>' +
              '<div id="book-chapters-popover" class="rf-chapters-popover" hidden>' +
                '<div class="rf-dogear-popover__head">Chapters</div>' +
                '<div id="book-chapters-popover-list" class="rf-dogear-popover__list">' +
                  '<button type="button" class="rf-dogear-item rf-chapter-item" data-jump-chapter-page="1">' +
                    '<span>Table of Contents</span><strong>Page 1</strong>' +
                  '</button>' +
                  bookTocChapters.map(function (ch, idx) {
                    return (
                      '<button type="button" class="rf-dogear-item rf-chapter-item" data-jump-chapter-page="' + ch.start_page + '">' +
                        '<span>' + (idx + 1) + '. ' + escHtml(ch.title) + '</span>' +
                        '<strong>Page ' + ch.start_page + '</strong>' +
                      '</button>'
                    );
                  }).join('') +
                '</div>' +
              '</div>' +
            '</div>'
          : '') +
        '<div class="rf-dogear-wrap">' +
          '<button type="button" id="book-dogear-toggle" class="rf-btn" aria-expanded="false" aria-controls="book-dogear-popover" aria-label="Dog-eared pages" title="Dog-eared pages">' +
            '<svg class="rf-dogear-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z"/></svg>' +
            '<span class="rf-btn-label">Marks</span>' +
            '<span id="book-dogear-count" class="rf-dogear-count" hidden>0</span>' +
          '</button>' +
          '<div id="book-dogear-popover" class="rf-dogear-popover" hidden>' +
            '<div class="rf-dogear-popover__head">Folded Dog-Ears</div>' +
            '<div id="book-dogear-list"></div>' +
          '</div>' +
        '</div>';

      const langSwitch = document.getElementById('book-lang-switch');
      if (langSwitch) {
        langSwitch.addEventListener('click', function (e) {
          const btn = e.target.closest('[data-book-lang]');
          if (!btn) return;
          const next = btn.getAttribute('data-book-lang');
          if (!next || next === activeLang) return;
          activeLang = next;
          prefs.lang = activeLang;
          saveReaderPrefs(prefs);
          applyLanguageLive();
        });
      }

      document.getElementById('book-size-dec')?.addEventListener('click', function () {
        const i = SIZE_STEPS.indexOf(prefs.size);
        if (i > 0) { prefs.size = SIZE_STEPS[i - 1]; saveReaderPrefs(prefs); applyPrefsLive(); }
      });
      document.getElementById('book-size-inc')?.addEventListener('click', function () {
        const i = SIZE_STEPS.indexOf(prefs.size);
        if (i < SIZE_STEPS.length - 1) { prefs.size = SIZE_STEPS[i + 1]; saveReaderPrefs(prefs); applyPrefsLive(); }
      });
      document.getElementById('book-size-val')?.addEventListener('click', function () {
        if (prefs.size !== 'md') { prefs.size = 'md'; saveReaderPrefs(prefs); applyPrefsLive(); }
      });
      const thBtn = document.getElementById('book-theme-toggle');
      const thPop = document.getElementById('book-theme-popover');
      if (thBtn && thPop) {
        // Promote popover directly to <body> so position:fixed anchors to true viewport center (ZERO jump!)
        if (thPop.parentElement !== readerHost) {
          readerHost.appendChild(thPop);
        }
        thBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          const chPopC = document.getElementById('book-chapters-popover');
          if (chPopC && !chPopC.hidden) { chPopC.hidden = true; document.getElementById('book-chapters-toggle')?.setAttribute('aria-expanded', 'false'); }
          const dgPop = document.getElementById('book-dogear-popover');
          if (dgPop && !dgPop.hidden) {
            dgPop.hidden = true;
            document.getElementById('book-dogear-toggle')?.setAttribute('aria-expanded', 'false');
          }
          const open = thPop.hidden;
          thPop.hidden = !open;
          thBtn.setAttribute('aria-expanded', String(open));
        });
        thPop.addEventListener('click', function (e) {
          const opt = e.target.closest('[data-pick-book-theme]');
          if (!opt) return;
          prefs.theme = opt.getAttribute('data-pick-book-theme') || 'white';
          saveReaderPrefs(prefs);
          applyPrefsLive();
          thPop.hidden = true;
          thBtn.setAttribute('aria-expanded', 'false');
        });
        onR(document, 'click', function (e) {
          if (!thPop.hidden && !thPop.contains(e.target) && !thBtn.contains(e.target)) {
            thPop.hidden = true;
            thBtn.setAttribute('aria-expanded', 'false');
          }
        });
      }

      const syncSoundBtn = function () {
        const sb = document.getElementById('book-sound-toggle');
        if (!sb) return;
        const isOff = PaperSound.isMuted();
        sb.setAttribute('aria-pressed', String(!isOff));
        sb.setAttribute('title', isOff ? 'Sound muted (Tap to enable)' : 'Page sound on (Tap to mute)');
        sb.classList.toggle('is-muted', isOff);
        sb.innerHTML = isOff
          ? '<svg class="rf-mode-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg><span class="rf-btn-label">Muted</span>'
          : '<svg class="rf-mode-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg><span class="rf-btn-label">Sound</span>';
      };
      syncSingleModeBtn();
      document.getElementById('book-single-toggle')?.addEventListener('click', toggleDesktopSinglePageMode);
      syncSoundBtn();
      document.getElementById('book-sound-toggle')?.addEventListener('click', function () {
        PaperSound.unlock();
        const nowMuted = PaperSound.toggleMute();
        syncSoundBtn();
        if (!nowMuted) PaperSound.playTurn(true);
      });

      const chBtn = document.getElementById('book-chapters-toggle');
      const chPop = document.getElementById('book-chapters-popover');
      if (chBtn && chPop) {
        if (chPop.parentElement !== readerHost) {
          readerHost.appendChild(chPop);
        }
        chBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          const dgP = document.getElementById('book-dogear-popover');
          if (dgP && !dgP.hidden) {
            dgP.hidden = true;
            document.getElementById('book-dogear-toggle')?.setAttribute('aria-expanded', 'false');
          }
          const thP = document.getElementById('book-theme-popover');
          if (thP && !thP.hidden) {
            thP.hidden = true;
            document.getElementById('book-theme-toggle')?.setAttribute('aria-expanded', 'false');
          }
          const open = chPop.hidden;
          chPop.hidden = !open;
          chBtn.setAttribute('aria-expanded', String(open));
          if (open) {
            const bounds = getCurrentVisiblePageBounds(currentPos);
            const curPg = bounds.activePage;
            let activeChPage = curPg === 1 ? 1 : 0;
            bookTocChapters.forEach(function (c) {
              if (curPg >= c.start_page) activeChPage = c.start_page;
            });
            chPop.querySelectorAll('[data-jump-chapter-page]').forEach(function (btn) {
              const p = parseInt(btn.getAttribute('data-jump-chapter-page'), 10);
              btn.classList.toggle('is-active', p === activeChPage);
            });
          }
        });
        chPop.addEventListener('click', function (e) {
          const item = e.target.closest('[data-jump-chapter-page]');
          if (!item) return;
          const p = parseInt(item.getAttribute('data-jump-chapter-page'), 10);
          chPop.hidden = true;
          chBtn.setAttribute('aria-expanded', 'false');
          if (Number.isFinite(p) && p >= 1) {
            PaperSound.unlock();
            jumpToPhysicalPage(p);
          }
        });
        onR(document, 'click', function (e) {
          if (!chPop.hidden && !chPop.contains(e.target) && !chBtn.contains(e.target)) {
            chPop.hidden = true;
            chBtn.setAttribute('aria-expanded', 'false');
          }
        });
      }

      const dgBtn = document.getElementById('book-dogear-toggle');
      const dgPop = document.getElementById('book-dogear-popover');
      if (dgBtn && dgPop) {
        if (dgPop.parentElement !== readerHost) {
          readerHost.appendChild(dgPop);
        }
        dgBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          const chP2 = document.getElementById('book-chapters-popover');
          if (chP2 && !chP2.hidden) { chP2.hidden = true; document.getElementById('book-chapters-toggle')?.setAttribute('aria-expanded', 'false'); }
          const thP2 = document.getElementById('book-theme-popover');
          if (thP2 && !thP2.hidden) { thP2.hidden = true; document.getElementById('book-theme-toggle')?.setAttribute('aria-expanded', 'false'); }
          const open = dgPop.hidden;
          dgPop.hidden = !open;
          dgBtn.setAttribute('aria-expanded', String(open));
        });
        dgPop.addEventListener('click', function (e) {
          const jump = e.target.closest('[data-jump-page]');
          if (!jump) return;
          const targetPage = parseInt(jump.getAttribute('data-jump-page'), 10);
          dgPop.hidden = true;
          dgBtn.setAttribute('aria-expanded', 'false');
          if (Number.isFinite(targetPage)) jumpToPhysicalPage(targetPage);
        });
        onR(document, 'click', function (e) {
          if (!dgPop.hidden && !dgPop.contains(e.target) && !dgBtn.contains(e.target)) {
            dgPop.hidden = true;
            dgBtn.setAttribute('aria-expanded', 'false');
          }
        });
      }
    }

    if (prevBtn) onR(prevBtn, 'click', function () { animateProgrammaticTurn(-1); });
    if (nextBtn) onR(nextBtn, 'click', function () { animateProgrammaticTurn(1); });
    if (mobPrevBtn) onR(mobPrevBtn, 'click', function () { animateProgrammaticTurn(-1); });
    if (mobNextBtn) onR(mobNextBtn, 'click', function () { animateProgrammaticTurn(1); });
    onR(window, 'keydown', function (e) {
      if (e.key === 'ArrowRight') animateProgrammaticTurn(1);
      else if (e.key === 'ArrowLeft') animateProgrammaticTurn(-1);
    });

    // Responsive Resize Handler (Only remounts deck if switching Mobile <-> Desktop!)
    function handleReaderViewportChange() {
      if (mySessionId !== activeReaderSessionId) return;
      cachedStageRect = null;
      finalizePendingTurnIfNeeded();
      const flowAnchor = isFlowChapterBook ? captureCurrentFlowAnchor() : null;
      const curPhys = positionToPhys(currentPos, isMobile);
      isNarrowViewport = window.innerWidth < 860;
      const nextSingle = isNarrowViewport || desktopSinglePage;
      const modeChanged = nextSingle !== isMobile;
      isMobile = nextSingle;
      layoutBookDimensions();
      if (isFlowChapterBook) {
        const repaginated = runFlowRepagination(false, modeChanged);
        if (repaginated || modeChanged) {
          if (flowAnchor) currentPos = physToPosition(resolvePhysForFlowAnchor(flowAnchor), isMobile);
          mountPersistentDeck();
        } else {
          syncRestingDeck();
        }
      } else if (modeChanged) {
        currentPos = physToPosition(curPhys, isMobile);
        mountPersistentDeck();
      } else {
        syncRestingDeck();
      }
    }

    let resizeTimer = null;
    let orientFollowTimer = null;
    onR(window, 'resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(handleReaderViewportChange, 140);
    });
    onR(window, 'orientationchange', function () {
      clearTimeout(resizeTimer);
      clearTimeout(orientFollowTimer);
      resizeTimer = setTimeout(handleReaderViewportChange, 160);
      orientFollowTimer = setTimeout(handleReaderViewportChange, 380);
    });
    if (window.visualViewport && typeof window.visualViewport.addEventListener === 'function') {
      onR(window.visualViewport, 'resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(handleReaderViewportChange, 150);
      }, { passive: true });
    }

    cleanupRafsFn = function () {
      clearTimeout(resizeTimer);
      clearTimeout(orientFollowTimer);
      clearTimeout(flowRepaginateTimer);
      if (settleRaf !== null) { cancelAnimationFrame(settleRaf); settleRaf = null; }
      if (wheelRaf !== null) { cancelAnimationFrame(wheelRaf); wheelRaf = null; }
      if (hoverPeelRaf !== null) { cancelAnimationFrame(hoverPeelRaf); hoverPeelRaf = null; }
    };

    let initialBootComplete = false;
    activeReaderRefreshLayout = function () {
      if (!initialBootComplete) return;
      handleReaderViewportChange();
    };

    document.title = getBookTitle() + ' — Duburi Books';
    buildFloatingBar();

    // Unified corner action group: Mobile top-right single pill (Fullscreen left + Close X right); Desktop bottom-left Fullscreen pill
    let cornerWrap = document.getElementById('book-corner-actions');
    if (!cornerWrap) {
      cornerWrap = document.createElement('div');
      cornerWrap.id = 'book-corner-actions';
      cornerWrap.className = 'book-corner-actions';
      cornerWrap.setAttribute('role', 'group');
      cornerWrap.setAttribute('aria-label', 'Book view actions');
      cornerWrap.innerHTML =
        '<button type="button" id="book-fs-toggle-btn" class="book-fs-toggle-btn"></button>' +
        '<span class="book-corner-actions__sep" aria-hidden="true"></span>' +
        '<button type="button" id="book-mob-close-btn" class="book-mob-close-btn" aria-label="Close Book" title="Close Book">' +
          ICON_BOOK_CLOSE_SVG +
        '</button>';
      readerHost.appendChild(cornerWrap);
    }
    const fsBtn = document.getElementById('book-fs-toggle-btn');
    syncFullscreenToggleBtn();
    if (fsBtn) {
      onR(fsBtn, 'click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        toggleBookFullscreen(overlayEl || document.documentElement);
      });
    }

    applyPrefsLive();

    // Wait for fullscreen sizing to settle (if entering fullscreen) so pagination & deck mount run ONLY ONCE!
    if (opts && opts.fsSettlePromise && typeof opts.fsSettlePromise.then === 'function') {
      await opts.fsSettlePromise;
      if (mySessionId !== activeReaderSessionId) return;
    }

    requestAnimationFrame(function () {
      if (mySessionId !== activeReaderSessionId) return;
      isNarrowViewport = window.innerWidth < 860;
      isMobile = isNarrowViewport || desktopSinglePage;
      layoutBookDimensions();
      if (isFlowChapterBook) {
        runFlowRepagination(false, true);
      }
      renderDogEarPopover();
      mountPersistentDeck();
      initialBootComplete = true;
      revealBookReader();
    });
  }


  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      if (!document.getElementById('duburi-book-fs-overlay')) {
        initBookReaderPage();
      }
    });
  }
})();
