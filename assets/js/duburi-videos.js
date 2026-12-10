/* Duburi Studio Videos, Custom Glossy Player, Role-Controlled Comments, Homepage Featured & Admin Manager */
(function () {
  'use strict';

  const __C = window.__DuburiCommerce || null;
  const escHtml = (__C && __C.escHtml) || function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };
  const showToast = (__C && __C.showToast) || function () {};
  const authHeaders = (__C && __C.authHeaders) || function (extra) { return Object.assign({ 'Accept': 'application/json' }, extra || {}); };
  const getSession = (__C && __C.getSession) || function () { return null; };
  const ensureWorkerSession = (__C && __C.ensureWorkerSession) || (async function () {});

  function isStudioSubdomainHost() {
    return String(window.location.hostname || '').toLowerCase() === 'studio.duburi.org';
  }

  function isDuburiMainHost() {
    const h = String(window.location.hostname || '').toLowerCase();
    return h === 'beta.duburi.org' || h === 'duburi.org' || h === 'www.duburi.org';
  }

  function buildStudioVideoUrl(key) {
    const q = '?v=' + encodeURIComponent(key);
    if (isStudioSubdomainHost()) return '/' + q;
    if (isDuburiMainHost()) return 'https://studio.duburi.org/' + q;
    return 'studio.html' + q;
  }

  function getWatchKeyFromLocation() {
    try {
      const p = new URLSearchParams(window.location.search);
      const qv = (p.get('v') || p.get('video') || '').trim();
      if (qv) return qv;
      const m = window.location.pathname.match(/^\/video\/([^/]+)\/?$/i);
      if (m && m[1]) return decodeURIComponent(m[1]).trim();
    } catch (_) {}
    return '';
  }

  function isAdminOrMod() {
    const s = getSession();
    if (!s) return false;
    const r = String(s.role || '').toLowerCase();
    return r === 'admin' || r === 'moderator';
  }

  function formatRelativeUpload(iso) {
    if (!iso) return '';
    const ts = Date.parse(iso);
    if (!Number.isFinite(ts)) return '';
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return 'Just now';
    const mins = Math.floor(diffSec / 60);
    if (mins < 60) return mins + (mins === 1 ? ' min ago' : ' mins ago');
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + (hrs === 1 ? ' hour ago' : ' hours ago');
    const days = Math.floor(hrs / 24);
    if (days < 30) return days + (days === 1 ? ' day ago' : ' days ago');
    const mos = Math.floor(days / 30);
    if (mos < 12) return mos + (mos === 1 ? ' month ago' : ' months ago');
    const yrs = Math.floor(mos / 12);
    return yrs + (yrs === 1 ? ' year ago' : ' years ago');
  }

  function formatViews(cnt) {
    const n = Math.max(0, parseInt(cnt, 10) || 0);
    if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M views';
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K views';
    return n + (n === 1 ? ' view' : ' views');
  }

  function formatClock(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
    const rr = String(r).padStart(2, '0');
    return h > 0 ? (h + ':' + mm + ':' + rr) : (mm + ':' + rr);
  }

  function typeLabel(t) {
    if (t === 'series') return 'Series';
    if (t === 'short_film') return 'Short Film';
    return 'Video';
  }

  function getVisitorToken() {
    const K = 'duburi_studio_visitor_v1';
    try {
      let tok = localStorage.getItem(K) || '';
      if (!tok || tok.length < 10) {
        tok = 'dv_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
        localStorage.setItem(K, tok);
      }
      return tok;
    } catch (_) {
      return 'dv_anon_session';
    }
  }

  const PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="6,4 20,12 6,20"/></svg>';
  const PAUSE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
  const VOL_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
  const MUTE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
  const FS_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>';

  function renderVideoCardHtml(v, asAnchor) {
    const thumb = v.thumbnail_url || '';
    const mediaHtml = thumb
      ? '<img src="' + escHtml(thumb) + '" width="640" height="360" loading="lazy" decoding="async" alt="' + escHtml(v.title) + '">'
      : '<div style="width:100%;height:100%;display:grid;place-items:center;color:rgba(191,232,240,.45);font-size:.82rem;font-weight:600;">Duburi Studio</div>';

    const inner =
      '<div class="sv-card__media">' +
        mediaHtml +
        '<span class="sv-card__type">' + escHtml(typeLabel(v.video_type)) + '</span>' +
        (v.duration ? '<span class="sv-card__dur">' + escHtml(v.duration) + '</span>' : '') +
        '<div class="sv-card__play-badge"><span class="sv-card__play-orb">' + PLAY_SVG + '</span></div>' +
      '</div>' +
      '<div class="sv-card__body">' +
        '<span class="sv-card__cat">' + escHtml(v.category || 'Reflections') + '</span>' +
        '<h3 class="sv-card__title">' + escHtml(v.title) + '</h3>' +
        '<div class="sv-card__meta">' +
          (asAnchor
            ? ('<span class="sv-card__meta-info">' +
                '<span data-video-views="' + escHtml(v.slug || v.id) + '">' + escHtml(formatViews(v.view_count)) + '</span>' +
                (v.created_at ? ('<span>&middot;</span><span>' + escHtml(formatRelativeUpload(v.created_at)) + '</span>') : '') +
              '</span>' +
              '<span class="sv-card__watch">Watch <span class="sv-card__watch-arr" aria-hidden="true">&rarr;</span></span>')
            : ('<span data-video-views="' + escHtml(v.slug || v.id) + '">' + escHtml(formatViews(v.view_count)) + '</span>' +
               (v.created_at ? ('<span>&middot;</span><span>' + escHtml(formatRelativeUpload(v.created_at)) + '</span>') : ''))) +
        '</div>' +
      '</div>';

    if (asAnchor) {
      return '<a href="' + escHtml(buildStudioVideoUrl(v.slug || v.id)) + '" class="sv-card">' + inner + '</a>';
    }
    return '<button type="button" class="sv-card" data-open-video="' + escHtml(v.slug || v.id) + '">' + inner + '</button>';
  }

  // =========================================================================
  // 1. DUBURI STUDIO PAGE CONTROLLER (studio.html)
  // =========================================================================
  async function initStudioPage() {
    const root = document.getElementById('duburi-studio-app');
    if (!root) return;

    const browseView = document.getElementById('studio-browse-view');
    const watchView = document.getElementById('studio-watch-view');
    const sliderEl = document.getElementById('studio-hero-slider');
    const catStrip = document.getElementById('studio-cat-strip');
    const gridEl = document.getElementById('studio-video-grid');
    const secTitleEl = document.getElementById('studio-sec-title');
    const secCountEl = document.getElementById('studio-sec-count');
    const loadMoreWrap = document.getElementById('studio-load-more-wrap');
    const loadMoreBtn = document.getElementById('studio-load-more-btn');
    const deskSearchWrap = document.getElementById('studio-desk-search');
    const deskSearchBtn = document.getElementById('studio-desk-search-btn');
    const deskSearchIn = document.getElementById('studio-desk-search-input');

    function setDeskSearchOpen(open) {
      if (!deskSearchWrap) return;
      deskSearchWrap.classList.toggle('is-open', open);
      if (deskSearchBtn) deskSearchBtn.setAttribute('aria-expanded', String(open));
      if (open && deskSearchIn) {
        setTimeout(function () { deskSearchIn.focus(); }, 60);
      }
    }
    const mobSearchBar = document.getElementById('studio-mob-search');
    const mobSearchIn = document.getElementById('studio-mob-search-input');
    const mobSearchClose = document.getElementById('studio-mob-search-close');

    // Watch view elements
    const playerShell = document.getElementById('studio-player-shell');
    const playerStage = document.getElementById('studio-player-stage');
    const watchTitleEl = document.getElementById('studio-watch-title');
    const watchMetaEl = document.getElementById('studio-watch-meta');
    const watchDescWrap = document.getElementById('studio-watch-desc-wrap');
    const watchDescEl = document.getElementById('studio-watch-desc');
    const watchDescToggle = document.getElementById('studio-desc-toggle');
    const likeBtnEl = document.getElementById('studio-like-btn');
    const dislikeBtnEl = document.getElementById('studio-dislike-btn');
    const likeCntEl = document.getElementById('studio-like-count');
    const dislikeCntEl = document.getElementById('studio-dislike-count');
    const cmtCountEl = document.getElementById('studio-cmt-count');
    const cmtFormHost = document.getElementById('studio-cmt-form-host');
    const cmtListEl = document.getElementById('studio-cmt-list');
    const cmtMoreWrap = document.getElementById('studio-cmt-more-wrap');
    const cmtMoreBtn = document.getElementById('studio-cmt-more-btn');
    const moreGridEl = document.getElementById('studio-more-grid');
    const moreLoadWrap = document.getElementById('studio-more-load-wrap');
    const moreLoadBtn = document.getElementById('studio-more-load-btn');

    let state = {
      type: 'all',
      category: 'all',
      q: '',
      offset: 0,
      limit: 12,
      videos: [],
      hasMore: false,
      featured: [],
      slideIdx: 0,
      slideRing: [],
      ringIdx: 0,
      activeVideo: null,
      cmtOffset: 0,
      cmtTotal: 0,
      cmtExpanded: false,
      cmtDeskLimit: 10,
      cmtHasMore: false,
      comments: [],
      moreOffset: 0,
      moreHasMore: false,
      moreVideos: []
    };

    let sliderTimer = null;
    let controlsHideTimer = null;
    let activeVideoEl = null;
    let watchScrollRaf = null;
    const mqDeskWatch = window.matchMedia('(min-width: 960px)');

    function isDesktopWatch() {
      return Boolean(mqDeskWatch && mqDeskWatch.matches);
    }

    function syncWatchScrollState() {
      watchScrollRaf = null;
      if (!watchView || watchView.hidden) return;
      if (isDesktopWatch()) {
        watchView.classList.remove('is-watch-scrolled');
        return;
      }
      const y = window.scrollY || window.pageYOffset || 0;
      const isScrolled = watchView.classList.contains('is-watch-scrolled');
      if (!isScrolled && y > 24) watchView.classList.add('is-watch-scrolled');
      else if (isScrolled && y < 10) watchView.classList.remove('is-watch-scrolled');
    }

    window.addEventListener('scroll', function () {
      if (!watchView || watchView.hidden || watchScrollRaf !== null || isDesktopWatch()) return;
      watchScrollRaf = requestAnimationFrame(syncWatchScrollState);
    }, { passive: true });

    if (typeof mqDeskWatch.addEventListener === 'function') {
      mqDeskWatch.addEventListener('change', function () {
        syncWatchScrollState();
        if (state.activeVideo) renderCommentsList();
      });
    }

    function stopSliderAuto() {
      if (sliderTimer) { clearInterval(sliderTimer); sliderTimer = null; }
    }

    function startSliderAuto() {
      stopSliderAuto();
      if (state.featured.length <= 1) return;
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      sliderTimer = setInterval(function () {
        if (watchView && !watchView.hidden) return;
        stepSlider(1);
      }, 5000);
    }

    const mqDualSlider = window.matchMedia('(min-width: 860px)');
    let sliderResizeRaf = null;

    function getDualMetrics() {
      const totalW = sliderEl ? Math.round(sliderEl.clientWidth) : 0;
      const gap = 16;
      const usableW = Math.max(0, totalW - gap);
      const leftW = Math.round(usableW * 0.41);
      const rightW = Math.max(0, usableW - leftW);
      return { totalW, gap, leftW, rightW };
    }

    function setSlideInlineBox(el, xPx, wPx, op, zIdx, interactive, scaleVal) {
      el.style.width = wPx + 'px';
      el.style.transform = scaleVal && scaleVal !== 1
        ? ('translate3d(' + xPx + 'px, 0, 0) scale(' + scaleVal + ')')
        : ('translate3d(' + xPx + 'px, 0, 0)');
      el.style.opacity = String(op);
      el.style.zIndex = String(zIdx);
      el.style.pointerEvents = interactive ? 'auto' : 'none';
    }

    function clearSlideInlineBox(el) {
      el.style.width = '';
      el.style.transform = '';
      el.style.opacity = '';
      el.style.zIndex = '';
      el.style.pointerEvents = '';
    }

    let dualStepRaf = null;
    function applyDualSlideClasses(instant, dir) {
      if (!sliderEl || !state.featured.length) return;
      if (dualStepRaf !== null) { cancelAnimationFrame(dualStepRaf); dualStepRaf = null; }

      const slides = Array.from(sliderEl.querySelectorAll('.studio-slide'));
      const totalRing = slides.length;
      if (!totalRing) return;

      const isDual = Boolean(mqDualSlider.matches && state.featured.length >= 2 && totalRing >= 4);
      const leftI = ((state.ringIdx % totalRing) + totalRing) % totalRing;
      const rightI = (leftI + 1) % totalRing;
      const prevI = (leftI - 1 + totalRing) % totalRing;
      const exitingI = dir >= 0 ? prevI : ((rightI + 1) % totalRing);
      const morphingI = dir >= 0 ? leftI : rightI;
      const incomingI = dir >= 0 ? rightI : leftI;

      if (!isDual) {
        slides.forEach(function (el, i) {
          clearSlideInlineBox(el);
          el.classList.remove('is-no-anim', 'is-slot-left', 'is-slot-right', 'is-anim-exit', 'is-anim-morph', 'is-anim-enter');
          el.classList.toggle('is-active', i === leftI);
        });
        const cntM = sliderEl.querySelector('[data-slide-counter]');
        if (cntM) cntM.textContent = (state.slideIdx + 1) + ' / ' + state.featured.length;
        return;
      }

      const m = getDualMetrics();
      if (m.totalW <= 0) return;

      const placeFinal = function (el, i, withRoles) {
        el.classList.remove('is-active', 'is-slot-left', 'is-slot-right', 'is-anim-exit', 'is-anim-morph', 'is-anim-enter');
        if (withRoles) {
          if (i === exitingI) el.classList.add('is-anim-exit');
          else if (i === morphingI) el.classList.add('is-anim-morph');
          else if (i === incomingI) el.classList.add('is-anim-enter');
        }
        if (i === leftI) {
          el.classList.add('is-active', 'is-slot-left');
          setSlideInlineBox(el, 0, m.leftW, 1, i === morphingI ? 4 : 3, true, 1);
        } else if (i === rightI) {
          el.classList.add('is-slot-right');
          setSlideInlineBox(el, m.leftW + m.gap, m.rightW, 1, i === morphingI ? 4 : 3, true, 1);
        } else if (i === exitingI) {
          const exitX = dir >= 0 ? -Math.round(m.leftW * 0.24) : (m.leftW + m.gap + Math.round(m.rightW * 0.16));
          const exitW = dir >= 0 ? m.leftW : m.rightW;
          setSlideInlineBox(el, exitX, exitW, 0, 1, false, 0.94);
        } else {
          setSlideInlineBox(el, m.totalW + m.gap, m.rightW, 0, 0, false, 1);
        }
      };

      if (instant) {
        slides.forEach(function (el, i) {
          el.classList.add('is-no-anim');
          placeFinal(el, i, false);
        });
        void sliderEl.offsetWidth;
        slides.forEach(function (el) { el.classList.remove('is-no-anim'); });
      } else {
        // Stage 1: Silently position incoming card just off its target edge & park idle cards
        slides.forEach(function (el, i) {
          el.classList.remove('is-anim-exit', 'is-anim-morph', 'is-anim-enter');
          if (i === incomingI) {
            el.classList.add('is-no-anim');
            const startX = dir >= 0 ? (m.leftW + m.gap + 72) : -56;
            const startW = dir >= 0 ? m.rightW : m.leftW;
            setSlideInlineBox(el, startX, startW, 0, 2, false, 0.96);
          } else if (i !== leftI && i !== rightI && i !== exitingI) {
            el.classList.add('is-no-anim');
            setSlideInlineBox(el, m.totalW + m.gap, m.rightW, 0, 0, false, 1);
          }
        });
        void sliderEl.offsetWidth;
        slides.forEach(function (el) { el.classList.remove('is-no-anim'); });

        // Stage 2: Choreographed fluid sequence (Exit 0ms -> Bigger card glides & morphs into 41% slot +110ms -> New card enters +270ms)
        dualStepRaf = requestAnimationFrame(function () {
          dualStepRaf = null;
          slides.forEach(function (el, i) {
            if (i !== leftI && i !== rightI && i !== exitingI) {
              el.classList.add('is-no-anim');
              placeFinal(el, i, false);
              void el.offsetWidth;
              el.classList.remove('is-no-anim');
            } else {
              placeFinal(el, i, true);
            }
          });
        });
      }

      const cnt = sliderEl.querySelector('[data-slide-counter]');
      if (cnt) cnt.textContent = (state.slideIdx + 1) + ' / ' + state.featured.length;
    }

    window.addEventListener('resize', function () {
      if (!sliderEl || sliderEl.hidden || sliderResizeRaf !== null) return;
      sliderResizeRaf = requestAnimationFrame(function () {
        sliderResizeRaf = null;
        applyDualSlideClasses(true, 1);
      });
    }, { passive: true });

    function stepSlider(dir) {
      if (!sliderEl || state.featured.length <= 1) return;
      const d = dir >= 0 ? 1 : -1;
      const nFeat = state.featured.length;
      const nRing = state.slideRing.length || nFeat;
      state.slideIdx = (state.slideIdx + d + nFeat) % nFeat;
      state.ringIdx = (state.ringIdx + d + nRing) % nRing;
      applyDualSlideClasses(false, d);
    }

    function renderSlider() {
      if (!sliderEl) return;
      sliderEl.classList.remove('is-skeleton');
      if (!state.featured.length) {
        sliderEl.hidden = true;
        stopSliderAuto();
        return;
      }
      sliderEl.hidden = false;
      const isDual = state.featured.length >= 2;
      sliderEl.classList.toggle('is-dual-desktop', isDual);

      // Build ring of at least 4 nodes for seamless 1-by-1 dual-slot slide & resize (works for 2, 3, 4, or 5 videos)
      let ring = state.featured.slice();
      if (isDual) {
        while (ring.length < 4) ring = ring.concat(state.featured);
      }
      state.slideRing = ring;
      state.ringIdx = state.slideIdx % ring.length;

      const slidesHtml = ring.map(function (v, idx) {
        const bgHtml = v.thumbnail_url
          ? '<img class="studio-slide__bg" src="' + escHtml(v.thumbnail_url) + '" loading="' + (idx < 2 ? 'eager' : 'lazy') + '" decoding="async" alt="">'
          : '';
        return (
          '<div class="studio-slide">' +
            bgHtml +
            '<div class="studio-slide__left-blur" aria-hidden="true"></div>' +
            '<div class="studio-slide__content">' +
              '<span class="studio-slide__tag">' + escHtml(v.category || 'Reflections') + '</span>' +
              '<h2 class="studio-slide__title">' + escHtml(v.title) + '</h2>' +
              (v.description ? '<p class="studio-slide__desc">' + escHtml(v.description) + '</p>' : '') +
              '<div class="studio-slide__actions">' +
                '<button type="button" class="studio-play-cta" data-open-video="' + escHtml(v.slug || v.id) + '">' + PLAY_SVG + '<span>Watch Now</span></button>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }).join('');

      const navHtml = state.featured.length > 1
        ? '<div class="studio-slider-nav">' +
            '<span class="studio-slider-count" data-slide-counter>' + (state.slideIdx + 1) + ' / ' + state.featured.length + '</span>' +
            '<div class="studio-slider-arrows">' +
              '<button type="button" class="studio-slider-btn" data-slide-prev aria-label="Previous featured video"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg></button>' +
              '<button type="button" class="studio-slider-btn" data-slide-next aria-label="Next featured video"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg></button>' +
            '</div>' +
          '</div>'
        : '';

      sliderEl.innerHTML = slidesHtml + navHtml;
      applyDualSlideClasses(true, 1);
      startSliderAuto();
    }

    function syncTypeNavButtons() {
      const isWatching = document.body.classList.contains('is-studio-watching');
      document.querySelectorAll('[data-studio-type]').forEach(function (btn) {
        const on = !isWatching && (btn.getAttribute('data-studio-type') === state.type);
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', String(on));
      });
    }

    function syncCategoryButtons() {
      if (!catStrip) return;
      catStrip.querySelectorAll('[data-studio-cat]').forEach(function (btn) {
        const on = btn.getAttribute('data-studio-cat') === state.category;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', String(on));
      });
    }

    const STUDIO_CACHE_KEY = 'duburi_studio_browse_v1';
    function readStudioCache() {
      try {
        const raw = sessionStorage.getItem(STUDIO_CACHE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || (Date.now() - (Number(parsed.ts) || 0)) > 180000) return null;
        return parsed;
      } catch (_) { return null; }
    }
    function writeStudioCache(patch) {
      try {
        const cur = readStudioCache() || {};
        sessionStorage.setItem(STUDIO_CACHE_KEY, JSON.stringify(Object.assign({}, cur, patch, { ts: Date.now() })));
      } catch (_) {}
    }

    function renderCategories(cats) {
      if (!catStrip) return;
      catStrip.classList.remove('is-skeleton');
      const list = Array.isArray(cats) && cats.length ? cats : ['Reflections', 'Reminders', 'Stories', 'Documentary'];
      catStrip.innerHTML =
        '<button type="button" class="studio-cat-pill is-active" data-studio-cat="all" aria-pressed="true">All</button>' +
        list.map(function (c) {
          return '<button type="button" class="studio-cat-pill" data-studio-cat="' + escHtml(c) + '" aria-pressed="false">' + escHtml(c) + '</button>';
        }).join('');
      syncCategoryButtons();
    }

    async function loadCategories() {
      if (!catStrip) return;
      try {
        const res = await fetch('/api/video-categories', { headers: { 'Accept': 'application/json' } });
        const data = await res.json().catch(() => null);
        const cats = (data && data.ok && Array.isArray(data.categories)) ? data.categories : ['Reflections', 'Reminders', 'Stories', 'Documentary'];
        renderCategories(cats);
        writeStudioCache({ categories: cats });
      } catch (_) {
        renderCategories(['Reflections', 'Reminders', 'Stories', 'Documentary']);
      }
    }

    async function loadFeaturedSlider() {
      try {
        const res = await fetch('/api/videos?featured=1&limit=5', { headers: { 'Accept': 'application/json' } });
        const data = await res.json().catch(() => null);
        let list = (data && data.ok && Array.isArray(data.videos)) ? data.videos : [];
        if (!list.length) {
          const fbRes = await fetch('/api/videos?limit=5', { headers: { 'Accept': 'application/json' } });
          const fbData = await fbRes.json().catch(() => null);
          list = (fbData && fbData.ok && Array.isArray(fbData.videos)) ? fbData.videos : [];
        }
        state.featured = list.slice(0, 5);
        state.slideIdx = 0;
        renderSlider();
        writeStudioCache({ featured: state.featured });
      } catch (_) {
        if (sliderEl && sliderEl.classList.contains('is-skeleton')) {
          sliderEl.classList.remove('is-skeleton');
          sliderEl.hidden = true;
        }
      }
    }

    async function loadVideosGrid(append) {
      if (!gridEl) return;
      if (!append) {
        state.offset = 0;
        gridEl.classList.add('is-switching');
      }
      const qs = new URLSearchParams();
      qs.set('limit', String(state.limit));
      qs.set('offset', String(state.offset));
      if (state.type !== 'all') qs.set('type', state.type);
      if (state.category !== 'all') qs.set('category', state.category);
      if (state.q) qs.set('q', state.q);

      try {
        const res = await fetch('/api/videos?' + qs.toString(), { headers: { 'Accept': 'application/json' } });
        const data = await res.json().catch(() => null);
        const list = (data && data.ok && Array.isArray(data.videos)) ? data.videos : [];
        state.videos = append ? state.videos.concat(list) : list;
        state.hasMore = Boolean(data && data.has_more);
        state.offset = state.videos.length;

        if (secTitleEl) {
          if (state.q) secTitleEl.textContent = 'Results for "' + state.q + '"';
          else if (state.category !== 'all') secTitleEl.textContent = state.category;
          else if (state.type === 'video') secTitleEl.textContent = 'Videos';
          else if (state.type === 'short_film') secTitleEl.textContent = 'Short Films';
          else if (state.type === 'series') secTitleEl.textContent = 'Series';
          else secTitleEl.textContent = 'All Videos';
        }
        const tot = Number(data && data.total) || state.videos.length;
        if (secCountEl) {
          secCountEl.hidden = false;
          secCountEl.textContent = tot + (tot === 1 ? ' video' : ' videos');
        }

        if (!state.videos.length) {
          gridEl.innerHTML = '<div class="studio-empty"><p>No videos found here yet.</p></div>';
        } else {
          gridEl.innerHTML = state.videos.map(v => renderVideoCardHtml(v, false)).join('');
        }
        if (loadMoreWrap) loadMoreWrap.hidden = !state.hasMore;
        if (!append && state.type === 'all' && state.category === 'all' && !state.q) {
          writeStudioCache({ videos: state.videos, total: tot, hasMore: state.hasMore });
        }
      } catch (_) {
        if (!append) gridEl.innerHTML = '<div class="studio-empty"><p>Could not load videos right now.</p></div>';
      } finally {
        requestAnimationFrame(function () { gridEl.classList.remove('is-switching'); });
      }
    }

    // ---- CUSTOM GLOSSY VIDEO PLAYER (R2 / Direct HTML5 <video> OR YouTube Embed) ----
    function destroyActivePlayer() {
      clearTimeout(controlsHideTimer);
      if (activeVideoEl) {
        try { activeVideoEl.pause(); activeVideoEl.removeAttribute('src'); activeVideoEl.load(); } catch (_) {}
        activeVideoEl = null;
      }
      if (playerStage) playerStage.innerHTML = '';
      if (playerShell) playerShell.classList.remove('is-controls-hidden');
    }

    function mountVideoPlayer(v) {
      destroyActivePlayer();
      if (!playerStage || !playerShell) return;

      if (v.youtube_id) {
        playerStage.innerHTML =
          '<iframe class="studio-player-iframe" src="https://www.youtube-nocookie.com/embed/' + escHtml(v.youtube_id) + '?autoplay=1&rel=0&modestbranding=1" title="' + escHtml(v.title) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>';
        return;
      }

      const SPEEDS = [1, 1.25, 1.5, 2];
      let spdIdx = 0;

      playerStage.innerHTML =
        '<video class="studio-player-video" playsinline preload="metadata"' + (v.thumbnail_url ? (' poster="' + escHtml(v.thumbnail_url) + '"') : '') + ' src="' + escHtml(v.video_url) + '"></video>' +
        '<button type="button" class="studio-player-center-play" data-vp-center aria-label="Play video">' + PLAY_SVG + '</button>' +
        '<div class="studio-controls" data-vp-controls>' +
          '<div class="studio-scrubber">' +
            '<div class="studio-scrubber__track">' +
              '<div class="studio-scrubber__buf" data-vp-buf></div>' +
              '<div class="studio-scrubber__fill" data-vp-fill></div>' +
            '</div>' +
            '<input type="range" class="studio-scrubber__input" data-vp-seek min="0" max="1000" step="1" value="0" aria-label="Seek video">' +
          '</div>' +
          '<div class="studio-controls__row">' +
            '<div class="studio-controls__left">' +
              '<button type="button" class="studio-ctrl-btn studio-ctrl-btn--play" data-vp-play aria-label="Play or pause">' + PLAY_SVG + '</button>' +
              '<button type="button" class="studio-ctrl-btn" data-vp-back10 title="Back 10s">-10s</button>' +
              '<button type="button" class="studio-ctrl-btn" data-vp-fwd10 title="Forward 10s">+10s</button>' +
              '<span class="studio-ctrl-time" data-vp-time>0:00 / 0:00</span>' +
            '</div>' +
            '<div class="studio-controls__right">' +
              '<button type="button" class="studio-ctrl-btn" data-vp-speed title="Playback speed">1x</button>' +
              '<button type="button" class="studio-ctrl-btn" data-vp-mute aria-label="Mute or unmute">' + VOL_SVG + '</button>' +
              '<input type="range" class="studio-vol-range" data-vp-vol min="0" max="1" step="0.05" value="1" aria-label="Volume">' +
              '<button type="button" class="studio-ctrl-btn" data-vp-fs aria-label="Fullscreen">' + FS_SVG + '</button>' +
            '</div>' +
          '</div>' +
        '</div>';

      const vid = playerStage.querySelector('video');
      const centerBtn = playerStage.querySelector('[data-vp-center]');
      const playBtn = playerStage.querySelector('[data-vp-play]');
      const backBtn = playerStage.querySelector('[data-vp-back10]');
      const fwdBtn = playerStage.querySelector('[data-vp-fwd10]');
      const seekIn = playerStage.querySelector('[data-vp-seek]');
      const fillEl = playerStage.querySelector('[data-vp-fill]');
      const bufEl = playerStage.querySelector('[data-vp-buf]');
      const timeEl = playerStage.querySelector('[data-vp-time]');
      const speedBtn = playerStage.querySelector('[data-vp-speed]');
      const muteBtn = playerStage.querySelector('[data-vp-mute]');
      const volIn = playerStage.querySelector('[data-vp-vol]');
      const fsBtn = playerStage.querySelector('[data-vp-fs]');
      activeVideoEl = vid;

      function scheduleHideControls() {
        clearTimeout(controlsHideTimer);
        playerShell.classList.remove('is-controls-hidden');
        if (!vid.paused && !vid.ended) {
          controlsHideTimer = setTimeout(function () {
            if (activeVideoEl === vid && !vid.paused && !vid.ended) {
              playerShell.classList.add('is-controls-hidden');
            }
          }, 3000);
        }
      }

      function syncPlayUI() {
        const playing = !vid.paused && !vid.ended;
        playBtn.innerHTML = playing ? PAUSE_SVG : PLAY_SVG;
        centerBtn.classList.toggle('is-hidden', playing);
        scheduleHideControls();
      }

      function togglePlay() {
        if (vid.paused || vid.ended) vid.play().catch(function () {});
        else vid.pause();
      }

      centerBtn.addEventListener('click', togglePlay);
      playBtn.addEventListener('click', togglePlay);
      vid.addEventListener('click', togglePlay);
      backBtn.addEventListener('click', function () { vid.currentTime = Math.max(0, (vid.currentTime || 0) - 10); scheduleHideControls(); });
      fwdBtn.addEventListener('click', function () { vid.currentTime = Math.min(vid.duration || 0, (vid.currentTime || 0) + 10); scheduleHideControls(); });

      speedBtn.addEventListener('click', function () {
        spdIdx = (spdIdx + 1) % SPEEDS.length;
        vid.playbackRate = SPEEDS[spdIdx];
        speedBtn.textContent = SPEEDS[spdIdx] + 'x';
        scheduleHideControls();
      });

      muteBtn.addEventListener('click', function () {
        vid.muted = !vid.muted;
        muteBtn.innerHTML = (vid.muted || vid.volume === 0) ? MUTE_SVG : VOL_SVG;
        scheduleHideControls();
      });

      volIn.addEventListener('input', function () {
        vid.volume = Number(volIn.value);
        vid.muted = vid.volume === 0;
        muteBtn.innerHTML = vid.muted ? MUTE_SVG : VOL_SVG;
        scheduleHideControls();
      });

      fsBtn.addEventListener('click', function () {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(function () {});
        } else if (playerShell.requestFullscreen) {
          playerShell.requestFullscreen().catch(function () {});
        } else if (vid.webkitEnterFullscreen) {
          vid.webkitEnterFullscreen();
        }
      });

      seekIn.addEventListener('input', function () {
        if (Number.isFinite(vid.duration) && vid.duration > 0) {
          const pct = Number(seekIn.value) / 1000;
          vid.currentTime = pct * vid.duration;
          fillEl.style.width = (pct * 100).toFixed(2) + '%';
          timeEl.textContent = formatClock(vid.currentTime) + ' / ' + formatClock(vid.duration);
        }
        scheduleHideControls();
      });

      vid.addEventListener('loadedmetadata', function () {
        timeEl.textContent = formatClock(vid.currentTime) + ' / ' + formatClock(vid.duration);
      });
      vid.addEventListener('timeupdate', function () {
        if (Number.isFinite(vid.duration) && vid.duration > 0) {
          const pct = (vid.currentTime / vid.duration) * 100;
          fillEl.style.width = pct.toFixed(2) + '%';
          seekIn.value = String(Math.round(pct * 10));
        }
        timeEl.textContent = formatClock(vid.currentTime) + ' / ' + formatClock(vid.duration);
      });
      vid.addEventListener('progress', function () {
        if (vid.buffered && vid.buffered.length && Number.isFinite(vid.duration) && vid.duration > 0) {
          const end = vid.buffered.end(vid.buffered.length - 1);
          bufEl.style.width = Math.min(100, (end / vid.duration) * 100).toFixed(2) + '%';
        }
      });
      vid.addEventListener('play', syncPlayUI);
      vid.addEventListener('pause', syncPlayUI);
      vid.addEventListener('ended', syncPlayUI);

      playerShell.addEventListener('pointermove', scheduleHideControls);
      playerShell.addEventListener('touchstart', scheduleHideControls, { passive: true });
      vid.play().catch(function () { syncPlayUI(); });
    }

    // ---- ROLE-CONTROLLED COMMENTS ----
    function renderCommentForm() {
      if (!cmtFormHost) return;
      const sess = getSession();
      if (!sess) {
        const onSub = isStudioSubdomainHost();
        const ret = encodeURIComponent(onSub ? window.location.href : ('studio.html' + window.location.search));
        const accHref = (onSub ? 'https://beta.duburi.org/account.html' : 'account.html') + '?redirect=' + ret;
        cmtFormHost.innerHTML =
          '<div class="studio-cmt-signin">' +
            '<span>Sign in to share a comment on this video.</span>' +
            '<a href="' + escHtml(accHref) + '" class="btn btn--coral btn--sm">Sign In &rarr;</a>' +
          '</div>';
        return;
      }
      cmtFormHost.innerHTML =
        '<form id="studio-cmt-form" class="studio-cmt-form">' +
          '<textarea id="studio-cmt-input" rows="1" required maxlength="1500" placeholder="Add a comment..."></textarea>' +
          '<div class="studio-cmt-form__foot">' +
            '<button type="submit" class="btn btn--coral btn--sm">Post Comment</button>' +
          '</div>' +
        '</form>';

      const form = document.getElementById('studio-cmt-form');
      const cmtInp = document.getElementById('studio-cmt-input');
      cmtInp?.addEventListener('input', function () {
        if (form) form.classList.toggle('has-text', Boolean(cmtInp.value.trim()));
      });
      form?.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (!state.activeVideo) return;
        const inp = document.getElementById('studio-cmt-input');
        const body = (inp && inp.value || '').trim();
        if (!body) return;
        const btn = form.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        try {
          await ensureWorkerSession();
          const res = await fetch('/api/videos/' + encodeURIComponent(state.activeVideo.id) + '/comments', {
            method: 'POST',
            credentials: 'include',
            headers: authHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ body: body })
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || 'Could not post comment.');
          if (inp) inp.value = '';
          if (form) form.classList.remove('has-text');
          state.comments.unshift(data.comment);
          state.cmtTotal = Math.max(state.cmtTotal + 1, state.comments.length);
          renderCommentsList();
          showToast('Comment posted.');
        } catch (err) {
          showToast(err.message || 'Could not post comment.', true);
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    }

    function renderSingleCommentHtml(c, isReply) {
      const mod = isAdminOrMod();
      const sess = getSession();
      const isMine = sess && sess.id && c.author_id && String(sess.id) === String(c.author_id);
      const roleTag = (c.author_role === 'admin' || c.author_role === 'moderator')
        ? '<span class="sv-cmt__role">' + escHtml(c.author_role) + '</span>'
        : '';

      const actions = [];
      if (c.is_loved) {
        actions.push('<span class="sv-cmt__loved">&#10084; Loved by ' + escHtml(c.loved_by || 'Duburi') + '</span>');
      }
      if (mod) {
        actions.push('<button type="button" class="sv-cmt__btn' + (c.is_loved ? ' is-loved' : '') + '" data-vcmt-love="' + escHtml(c.id) + '">' + (c.is_loved ? '&#10084; Loved' : '&#9825; Love') + '</button>');
        if (!isReply) {
          actions.push('<button type="button" class="sv-cmt__btn" data-vcmt-reply-toggle="' + escHtml(c.id) + '">Reply</button>');
        }
      }
      if (mod || isMine) {
        actions.push('<button type="button" class="sv-cmt__btn sv-cmt__btn--danger" data-vcmt-del="' + escHtml(c.id) + '">Delete</button>');
      }

      const repliesHtml = (!isReply && Array.isArray(c.replies) && c.replies.length)
        ? '<div class="sv-cmt__replies">' + c.replies.map(r => renderSingleCommentHtml(r, true)).join('') + '</div>'
        : '';

      return (
        '<div class="sv-cmt' + (isReply ? ' sv-cmt--reply' : '') + '" data-vcmt-id="' + escHtml(c.id) + '">' +
          '<div class="sv-cmt__top">' +
            '<span class="sv-cmt__author">' + escHtml(c.author_name) + roleTag + '</span>' +
            '<span class="sv-cmt__time">' + escHtml(formatRelativeUpload(c.created_at)) + '</span>' +
          '</div>' +
          '<p class="sv-cmt__body">' + escHtml(c.body) + '</p>' +
          (actions.length ? '<div class="sv-cmt__actions">' + actions.join('') + '</div>' : '') +
          (!isReply && mod ? '<div class="sv-cmt__reply-slot" data-vcmt-reply-slot="' + escHtml(c.id) + '" hidden></div>' : '') +
          repliesHtml +
        '</div>'
      );
    }

    function renderCommentsList() {
      if (!cmtListEl) return;
      const totalCnt = Math.max(state.cmtTotal || 0, state.comments.length);
      if (cmtCountEl) cmtCountEl.textContent = String(totalCnt);
      if (!state.comments.length) {
        cmtListEl.innerHTML = '<div class="studio-empty" style="padding:1.25rem;"><p>No comments yet. Be the first to share a thought.</p></div>';
        if (cmtMoreWrap) cmtMoreWrap.hidden = true;
        return;
      }

      if (isDesktopWatch()) {
        const shown = state.comments.slice(0, state.cmtDeskLimit);
        const hasMoreLocal = state.comments.length > state.cmtDeskLimit;
        cmtListEl.innerHTML = shown.map(c => renderSingleCommentHtml(c, false)).join('');
        if (cmtMoreWrap) cmtMoreWrap.hidden = !(hasMoreLocal || state.cmtHasMore);
        return;
      }

      const visibleComments = state.cmtExpanded ? state.comments : state.comments.slice(0, 1);
      const hiddenCount = Math.max(0, totalCnt - 1);
      const dropdownHtml = totalCnt > 1
        ? '<button type="button" class="studio-cmt-dropdown' + (state.cmtExpanded ? ' is-open' : '') + '" data-cmt-dropdown="1" aria-expanded="' + String(state.cmtExpanded) + '">' +
            '<span>' + (state.cmtExpanded ? 'Hide comments' : ('View ' + hiddenCount + ' more ' + (hiddenCount === 1 ? 'comment' : 'comments'))) + '</span>' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>' +
          '</button>'
        : '';

      cmtListEl.innerHTML = visibleComments.map(c => renderSingleCommentHtml(c, false)).join('') + dropdownHtml;
      if (cmtMoreWrap) cmtMoreWrap.hidden = !(state.cmtExpanded && state.cmtHasMore);
    }

    async function loadVideoComments(videoId, append) {
      if (!append) {
        state.cmtOffset = 0;
        state.cmtExpanded = false;
        state.cmtDeskLimit = 10;
        state.cmtTotal = 0;
      }
      try {
        const res = await fetch('/api/videos/' + encodeURIComponent(videoId) + '/comments?limit=10&offset=' + state.cmtOffset, {
          credentials: 'include',
          headers: authHeaders()
        });
        const data = await res.json().catch(() => null);
        const list = (data && data.ok && Array.isArray(data.comments)) ? data.comments : [];
        state.comments = append ? state.comments.concat(list) : list;
        state.cmtOffset = state.comments.length;
        state.cmtHasMore = Boolean(data && data.has_more);
        state.cmtTotal = (data && typeof data.total === 'number') ? data.total : state.comments.length;
        renderCommentsList();
      } catch (_) {}
    }

    async function loadMoreUpNext(excludeId, append) {
      if (!moreGridEl) return;
      if (!append) state.moreOffset = 0;
      try {
        const res = await fetch('/api/videos?limit=12&offset=' + state.moreOffset, { headers: { 'Accept': 'application/json' } });
        const data = await res.json().catch(() => null);
        const raw = (data && data.ok && Array.isArray(data.videos)) ? data.videos : [];
        const filtered = raw.filter(v => v.id !== excludeId);
        state.moreVideos = append ? state.moreVideos.concat(filtered) : filtered;
        state.moreOffset += raw.length;
        state.moreHasMore = Boolean(data && data.has_more);
        moreGridEl.innerHTML = state.moreVideos.length
          ? state.moreVideos.map(v => renderVideoCardHtml(v, false)).join('')
          : '<div class="studio-empty"><p>No other videos yet.</p></div>';
        if (moreLoadWrap) moreLoadWrap.hidden = !state.moreHasMore;
      } catch (_) {}
    }

    function syncVideoReactionUI(v) {
      if (!v) return;
      const r = v.user_reaction || '';
      if (likeCntEl) likeCntEl.textContent = String(Number(v.like_count) || 0);
      if (dislikeCntEl) dislikeCntEl.textContent = String(Number(v.dislike_count) || 0);
      if (likeBtnEl) {
        likeBtnEl.classList.toggle('is-active', r === 'like');
        likeBtnEl.setAttribute('aria-pressed', String(r === 'like'));
      }
      if (dislikeBtnEl) {
        dislikeBtnEl.classList.toggle('is-active', r === 'dislike');
        dislikeBtnEl.setAttribute('aria-pressed', String(r === 'dislike'));
      }
    }

    async function openVideoByKey(slugOrId, pushUrl) {
      try {
        const res = await fetch('/api/videos/' + encodeURIComponent(slugOrId), {
          credentials: 'include',
          headers: authHeaders({ 'X-Duburi-Visitor': getVisitorToken() })
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok || !data.video) {
          showToast('Video not found.', true);
          return;
        }
        const v = data.video;
        state.activeVideo = v;
        stopSliderAuto();

        if (browseView) browseView.hidden = true;
        if (watchView) {
          watchView.hidden = false;
          watchView.classList.remove('is-watch-scrolled');
        }
        document.body.classList.add('is-studio-watching');
        document.body.classList.remove('is-studio-watch-init');
        syncTypeNavButtons();
        if (pushUrl) {
          try {
            const u = new URL(window.location.href);
            if (isStudioSubdomainHost()) u.pathname = '/';
            u.searchParams.delete('video');
            u.searchParams.set('v', v.slug || v.id);
            history.pushState({ studioVideo: v.slug || v.id }, '', u.toString());
          } catch (_) {}
        }
        document.title = v.title + ' — Duburi Studio';
        window.scrollTo({ top: 0, behavior: 'instant' });

        mountVideoPlayer(v);
        if (watchTitleEl) watchTitleEl.textContent = v.title;
        if (watchMetaEl) {
          const uploadedTxt = v.created_at ? formatRelativeUpload(v.created_at) : '';
          watchMetaEl.innerHTML =
            '<span id="studio-watch-views">' + escHtml(formatViews(v.view_count)) + '</span>' +
            (uploadedTxt ? ('<span>&middot;</span><span>' + escHtml(uploadedTxt) + '</span>') : '');
        }
        syncVideoReactionUI(v);

        if (watchDescWrap && watchDescEl) {
          const descStr = String(v.description || '').trim();
          watchDescWrap.hidden = !descStr;
          watchDescWrap.classList.remove('is-expanded');
          watchDescEl.textContent = descStr;
          if (watchDescToggle) {
            watchDescToggle.textContent = 'more';
            watchDescToggle.setAttribute('aria-expanded', 'false');
            watchDescToggle.hidden = true;
            if (descStr) {
              requestAnimationFrame(function () {
                const overflows = (watchDescEl.scrollWidth > watchDescEl.clientWidth + 2) || descStr.includes('\n');
                watchDescToggle.hidden = !overflows;
              });
            }
          }
        }

        renderCommentForm();
        loadVideoComments(v.id, false);
        loadMoreUpNext(v.id, false);

        // Record view in background
        fetch('/api/videos/' + encodeURIComponent(v.slug || v.id) + '/view', { method: 'POST' })
          .then(r => r.ok ? r.json() : null)
          .then(d => {
            if (d && d.ok && typeof d.view_count === 'number') {
              const wv = document.getElementById('studio-watch-views');
              if (wv) wv.textContent = formatViews(d.view_count);
            }
          }).catch(() => {});
      } catch (_) {
        showToast('Could not open video.', true);
      }
    }

    function showBrowseView(pushUrl) {
      destroyActivePlayer();
      state.activeVideo = null;
      if (watchView) {
        watchView.hidden = true;
        watchView.classList.remove('is-watch-scrolled');
      }
      if (browseView) browseView.hidden = false;
      document.body.classList.remove('is-studio-watching', 'is-studio-watch-init');
      syncTypeNavButtons();
      document.title = 'Duburi Studio — Videos, Short Films & Series';
      if (pushUrl) {
        try {
          const u = new URL(window.location.href);
          if (isStudioSubdomainHost()) u.pathname = '/';
          u.searchParams.delete('v');
          u.searchParams.delete('video');
          history.pushState({}, '', u.toString());
        } catch (_) {}
      }
      startSliderAuto();
    }

    // ---- SINGLE EVENT DELEGATION LISTENERS (Covers main app + fixed mobile navbar) ----
    document.body.addEventListener('click', function (e) {
      const brandBtn = e.target.closest('#studio-brand-home');
      if (brandBtn) {
        if (watchView && !watchView.hidden) {
          showBrowseView(true);
        } else {
          state.type = 'all';
          state.category = 'all';
          state.q = '';
          if (deskSearchIn) deskSearchIn.value = '';
          setDeskSearchOpen(false);
          if (mobSearchIn) mobSearchIn.value = '';
          syncTypeNavButtons();
          syncCategoryButtons();
          loadVideosGrid(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }
      const openBtn = e.target.closest('[data-open-video]');
      if (openBtn) {
        const key = openBtn.getAttribute('data-open-video');
        if (key) openVideoByKey(key, true);
        return;
      }
      const prevSlide = e.target.closest('[data-slide-prev]');
      if (prevSlide) { stepSlider(-1); startSliderAuto(); return; }
      const nextSlide = e.target.closest('[data-slide-next]');
      if (nextSlide) { stepSlider(1); startSliderAuto(); return; }

      const typeBtn = e.target.closest('[data-studio-type]');
      if (typeBtn) {
        const nextType = typeBtn.getAttribute('data-studio-type') || 'all';
        const wasWatching = Boolean(watchView && !watchView.hidden);
        if (wasWatching) showBrowseView(true);
        state.type = nextType;
        if (nextType === 'all') {
          state.category = 'all';
          state.q = '';
          if (deskSearchIn) deskSearchIn.value = '';
          if (mobSearchIn) mobSearchIn.value = '';
          if (mobSearchBar) mobSearchBar.hidden = true;
          syncCategoryButtons();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        syncTypeNavButtons();
        loadVideosGrid(false);
        return;
      }

      const catBtn = e.target.closest('[data-studio-cat]');
      if (catBtn) {
        state.category = catBtn.getAttribute('data-studio-cat') || 'all';
        syncCategoryButtons();
        loadVideosGrid(false);
        return;
      }

      const descTog = e.target.closest('#studio-desc-toggle');
      if (descTog && watchDescWrap) {
        const exp = !watchDescWrap.classList.contains('is-expanded');
        watchDescWrap.classList.toggle('is-expanded', exp);
        descTog.textContent = exp ? 'Show less' : 'more';
        descTog.setAttribute('aria-expanded', String(exp));
        return;
      }

      const reactBtn = e.target.closest('[data-video-react]');
      if (reactBtn && state.activeVideo) {
        const kind = reactBtn.getAttribute('data-video-react');
        reactBtn.disabled = true;
        fetch('/api/videos/' + encodeURIComponent(state.activeVideo.slug || state.activeVideo.id) + '/react', {
          method: 'POST',
          credentials: 'include',
          headers: authHeaders({ 'Content-Type': 'application/json', 'X-Duburi-Visitor': getVisitorToken() }),
          body: JSON.stringify({ reaction: kind })
        })
          .then(r => r.ok ? r.json() : null)
          .then(d => {
            if (d && d.ok && state.activeVideo) {
              state.activeVideo.like_count = d.like_count;
              state.activeVideo.dislike_count = d.dislike_count;
              state.activeVideo.user_reaction = d.user_reaction;
              syncVideoReactionUI(state.activeVideo);
            }
          })
          .catch(() => {})
          .finally(() => { reactBtn.disabled = false; });
        return;
      }

      const dSearchBtn = e.target.closest('#studio-desk-search-btn');
      if (dSearchBtn && deskSearchWrap) {
        const isOpen = deskSearchWrap.classList.contains('is-open');
        if (isOpen && deskSearchIn && deskSearchIn.value.trim()) {
          deskSearchIn.focus();
        } else {
          setDeskSearchOpen(!isOpen);
        }
        return;
      }

      if (deskSearchWrap && deskSearchWrap.classList.contains('is-open') && !e.target.closest('#studio-desk-search')) {
        if (!deskSearchIn || !deskSearchIn.value.trim()) {
          setDeskSearchOpen(false);
        }
      }

      const mobSearchBtn = e.target.closest('[data-studio-mob-search]');
      if (mobSearchBtn && mobSearchBar) {
        mobSearchBar.hidden = !mobSearchBar.hidden;
        if (!mobSearchBar.hidden && mobSearchIn) mobSearchIn.focus();
        return;
      }
    });

    if (cmtListEl) {
      cmtListEl.addEventListener('click', async function (e) {
        const dropBtn = e.target.closest('[data-cmt-dropdown]');
        if (dropBtn) {
          state.cmtExpanded = !state.cmtExpanded;
          renderCommentsList();
          return;
        }
        const loveBtn = e.target.closest('[data-vcmt-love]');
        if (loveBtn && isAdminOrMod()) {
          const cid = loveBtn.getAttribute('data-vcmt-love');
          loveBtn.disabled = true;
          try {
            await ensureWorkerSession();
            const res = await fetch('/api/video-comments/' + encodeURIComponent(cid) + '/love', {
              method: 'POST', credentials: 'include', headers: authHeaders()
            });
            const data = await res.json().catch(() => null);
            if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || 'Failed.');
            state.comments.forEach(function (c) {
              if (c.id === cid) { c.is_loved = data.is_loved; c.loved_by = data.loved_by; }
              (c.replies || []).forEach(function (r) {
                if (r.id === cid) { r.is_loved = data.is_loved; r.loved_by = data.loved_by; }
              });
            });
            renderCommentsList();
          } catch (err) {
            showToast(err.message || 'Could not update love.', true);
            loveBtn.disabled = false;
          }
          return;
        }

        const repToggle = e.target.closest('[data-vcmt-reply-toggle]');
        if (repToggle && isAdminOrMod()) {
          const pid = repToggle.getAttribute('data-vcmt-reply-toggle');
          const slot = cmtListEl.querySelector('[data-vcmt-reply-slot="' + pid + '"]');
          if (!slot) return;
          if (!slot.hidden) { slot.hidden = true; slot.innerHTML = ''; return; }
          slot.hidden = false;
          slot.innerHTML =
            '<form class="sv-cmt__reply-form" data-vcmt-reply-form="' + escHtml(pid) + '">' +
              '<input type="text" required maxlength="1500" placeholder="Write a reply as Admin / Moderator...">' +
              '<button type="submit" class="btn btn--coral btn--sm">Reply</button>' +
            '</form>';
          slot.querySelector('input')?.focus();
          return;
        }

        const delBtn = e.target.closest('[data-vcmt-del]');
        if (delBtn) {
          if (!confirm('Delete this comment?')) return;
          const cid = delBtn.getAttribute('data-vcmt-del');
          delBtn.disabled = true;
          try {
            await ensureWorkerSession();
            const res = await fetch('/api/video-comments/' + encodeURIComponent(cid), {
              method: 'DELETE', credentials: 'include', headers: authHeaders()
            });
            if (!res.ok) throw new Error('Could not delete comment.');
            const wasTop = state.comments.some(c => c.id === cid);
            state.comments = state.comments.filter(c => c.id !== cid).map(c => {
              c.replies = (c.replies || []).filter(r => r.id !== cid);
              return c;
            });
            if (wasTop) state.cmtTotal = Math.max(0, state.cmtTotal - 1);
            renderCommentsList();
          } catch (err) {
            showToast(err.message || 'Delete failed.', true);
            delBtn.disabled = false;
          }
        }
      });

      cmtListEl.addEventListener('submit', async function (e) {
        const rForm = e.target.closest('[data-vcmt-reply-form]');
        if (!rForm || !state.activeVideo || !isAdminOrMod()) return;
        e.preventDefault();
        const pid = rForm.getAttribute('data-vcmt-reply-form');
        const inp = rForm.querySelector('input');
        const body = (inp && inp.value || '').trim();
        if (!body) return;
        const btn = rForm.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        try {
          await ensureWorkerSession();
          const res = await fetch('/api/videos/' + encodeURIComponent(state.activeVideo.id) + '/comments', {
            method: 'POST',
            credentials: 'include',
            headers: authHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ body: body, parent_id: pid })
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || 'Reply failed.');
          const parent = state.comments.find(c => c.id === pid);
          if (parent) {
            if (!Array.isArray(parent.replies)) parent.replies = [];
            parent.replies.push(data.comment);
          }
          renderCommentsList();
        } catch (err) {
          showToast(err.message || 'Could not post reply.', true);
          if (btn) btn.disabled = false;
        }
      });
    }

    let searchTimer = null;
    function onSearchChange(val) {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        state.q = String(val || '').trim();
        if (watchView && !watchView.hidden) showBrowseView(true);
        loadVideosGrid(false);
      }, 240);
    }
    deskSearchIn?.addEventListener('input', function () { onSearchChange(deskSearchIn.value); });
    deskSearchIn?.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (deskSearchIn.value) { deskSearchIn.value = ''; onSearchChange(''); }
        setDeskSearchOpen(false);
        deskSearchIn.blur();
      }
    });
    mobSearchIn?.addEventListener('input', function () { onSearchChange(mobSearchIn.value); });
    mobSearchClose?.addEventListener('click', function () {
      if (mobSearchBar) mobSearchBar.hidden = true;
      if (mobSearchIn && mobSearchIn.value) { mobSearchIn.value = ''; onSearchChange(''); }
    });

    loadMoreBtn?.addEventListener('click', function () { loadVideosGrid(true); });
    cmtMoreBtn?.addEventListener('click', function () {
      if (!state.activeVideo) return;
      if (isDesktopWatch()) {
        state.cmtDeskLimit += 10;
        if (state.comments.length < state.cmtDeskLimit && state.cmtHasMore) {
          loadVideoComments(state.activeVideo.id, true);
        } else {
          renderCommentsList();
        }
      } else {
        loadVideoComments(state.activeVideo.id, true);
      }
    });
    moreLoadBtn?.addEventListener('click', function () { if (state.activeVideo) loadMoreUpNext(state.activeVideo.id, true); });
    sliderEl?.addEventListener('mouseenter', stopSliderAuto);
    sliderEl?.addEventListener('mouseleave', startSliderAuto);

    window.addEventListener('duburi:session-synced', function () {
      if (state.activeVideo) {
        renderCommentForm();
        renderCommentsList();
      }
    });

    window.addEventListener('popstate', function () {
      const vk = getWatchKeyFromLocation();
      if (vk) openVideoByKey(vk, false);
      else showBrowseView(false);
    });

    const initV = getWatchKeyFromLocation();
    if (initV) {
      openVideoByKey(initV, false);
      Promise.all([loadCategories(), loadFeaturedSlider(), loadVideosGrid(false)]);
      return;
    }

    // Instant warm hydration from sessionStorage (zero skeleton flash on repeat navigation)
    const warm = readStudioCache();
    if (warm) {
      if (Array.isArray(warm.categories)) renderCategories(warm.categories);
      if (Array.isArray(warm.featured) && warm.featured.length) {
        state.featured = warm.featured.slice(0, 5);
        state.slideIdx = 0;
        renderSlider();
      }
      if (Array.isArray(warm.videos) && warm.videos.length && gridEl) {
        state.videos = warm.videos;
        state.offset = warm.videos.length;
        state.hasMore = Boolean(warm.hasMore);
        if (secCountEl) {
          const wt = Number(warm.total) || warm.videos.length;
          secCountEl.hidden = false;
          secCountEl.textContent = wt + (wt === 1 ? ' video' : ' videos');
        }
        gridEl.innerHTML = warm.videos.map(v => renderVideoCardHtml(v, false)).join('');
        if (loadMoreWrap) loadMoreWrap.hidden = !state.hasMore;
      }
    }

    await Promise.all([loadCategories(), loadFeaturedSlider(), loadVideosGrid(false)]);
  }

  // =========================================================================
  // 2. HOMEPAGE FEATURED VIDEOS SECTION (index.html)
  // =========================================================================
  async function initHomeFeaturedVideos() {
    const sec = document.getElementById('featured-videos');
    const div = document.getElementById('featured-videos-divider');
    const grid = document.getElementById('home-featured-videos');
    if (!sec || !grid) return;

    const mqMobile = window.matchMedia('(max-width: 779px)');
    let cfg = { desktop: 3, mobile: 2 };
    let vids = [];

    function renderHomeVids() {
      const limit = mqMobile.matches ? cfg.mobile : cfg.desktop;
      const shown = limit > 0 ? vids.slice(0, limit) : [];
      const show = shown.length > 0;
      sec.hidden = !show;
      if (div) div.hidden = !show;
      grid.innerHTML = show ? shown.map(v => renderVideoCardHtml(v, true)).join('') : '';
    }

    try {
      const [sRes, vRes] = await Promise.all([
        fetch('/api/settings/home-featured-videos', { headers: { 'Accept': 'application/json' } }),
        fetch('/api/videos?featured=1&limit=12', { headers: { 'Accept': 'application/json' } })
      ]);
      if (sRes && sRes.ok) {
        const sd = await sRes.json().catch(() => null);
        if (sd && sd.ok) {
          cfg.desktop = Math.max(0, Number(sd.desktop) || 0);
          cfg.mobile = Math.max(0, Number(sd.mobile) || 0);
        }
      }
      if (vRes && vRes.ok) {
        const vd = await vRes.json().catch(() => null);
        if (vd && vd.ok && Array.isArray(vd.videos)) vids = vd.videos;
      }
      renderHomeVids();
      if (typeof mqMobile.addEventListener === 'function') mqMobile.addEventListener('change', renderHomeVids);
    } catch (_) {
      sec.hidden = true;
      if (div) div.hidden = true;
    }
  }

  // =========================================================================
  // 3. ADMIN & MODERATOR DUBURI STUDIO MANAGER (admin.html)
  // =========================================================================
  function initAdminVideosManager() {
    const viewEl = document.querySelector('[data-admin-view="videos"]');
    if (!viewEl) return;

    const listWrap = document.getElementById('admin-videos-list-wrap');
    const listEl = document.getElementById('admin-videos-list');
    const edWrap = document.getElementById('admin-video-editor-wrap');
    const form = document.getElementById('admin-video-form');
    const newBtn = document.getElementById('admin-new-video-btn');
    const cancelBtn = document.getElementById('vid-cancel-btn');
    const catSel = document.getElementById('vid-category');
    const catListEl = document.getElementById('admin-vid-cats-list');
    const catAddForm = document.getElementById('admin-vid-cat-form');
    const catNewIn = document.getElementById('admin-vid-cat-input');
    const navCntEl = document.getElementById('nav-count-videos');

    const hfvDeskVal = document.getElementById('hfv-desk-val');
    const hfvMobVal = document.getElementById('hfv-mob-val');
    const hfvSummary = document.getElementById('home-featured-videos-summary');
    let hfvCfg = { desktop: 3, mobile: 2 };
    let adminVideos = [];
    let videoCats = [];
    let vidThumbUrl = '';
    let vidUnsavedUploads = new Set();
    const DEFAULT_VID_THUMB = 'assets/img/illus-course-cover.webp';

    function cleanupUnsavedVidUploads() {
      if (!vidUnsavedUploads.size) return;
      const toDel = Array.from(vidUnsavedUploads);
      vidUnsavedUploads.clear();
      if (typeof window.duburiDeleteR2Media === 'function') window.duburiDeleteR2Media(toDel);
    }

    function updateVidThumbUI() {
      const prev = document.getElementById('vid-thumb-preview');
      const st = document.getElementById('vid-thumb-status');
      const rst = document.getElementById('vid-thumb-reset');
      const hid = document.getElementById('vid-thumb-url');
      const hasCustom = Boolean(vidThumbUrl);
      if (prev) prev.src = hasCustom ? vidThumbUrl : DEFAULT_VID_THUMB;
      if (hid) hid.value = vidThumbUrl || '';
      if (rst) rst.hidden = !hasCustom;
      if (st) {
        st.textContent = hasCustom
          ? ('Thumbnail uploaded to R2: ' + vidThumbUrl)
          : 'Upload .avif or .webp thumbnail directly to Cloudflare R2 (YouTube links auto-fetch a thumbnail if left empty).';
      }
    }

    function renderHfvUI() {
      if (hfvDeskVal) hfvDeskVal.textContent = String(hfvCfg.desktop);
      if (hfvMobVal) hfvMobVal.textContent = String(hfvCfg.mobile);
      if (hfvSummary) {
        hfvSummary.textContent = (hfvCfg.desktop === 0 && hfvCfg.mobile === 0)
          ? 'Hidden on Homepage (both set to 0).'
          : ('Showing up to ' + hfvCfg.desktop + ' on Desktop & ' + hfvCfg.mobile + ' on Mobile (set 0 to hide).');
      }
    }

    async function loadHfvSettings() {
      try {
        const res = await fetch('/api/settings/home-featured-videos', { headers: { 'Accept': 'application/json' } });
        const d = await res.json().catch(() => null);
        if (res.ok && d && d.ok) {
          hfvCfg.desktop = Math.max(0, Number(d.desktop) || 0);
          hfvCfg.mobile = Math.max(0, Number(d.mobile) || 0);
          renderHfvUI();
        }
      } catch (_) {}
    }

    async function saveHfvSettings() {
      renderHfvUI();
      try {
        await ensureWorkerSession();
        await fetch('/api/settings/home-featured-videos', {
          method: 'PUT',
          credentials: 'include',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(hfvCfg)
        });
      } catch (_) {}
    }

    viewEl.querySelectorAll('[data-hfv-step]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const target = btn.getAttribute('data-hfv-target');
        const delta = parseInt(btn.getAttribute('data-hfv-step'), 10) || 0;
        if (target === 'desktop') hfvCfg.desktop = Math.max(0, Math.min(12, hfvCfg.desktop + delta));
        if (target === 'mobile') hfvCfg.mobile = Math.max(0, Math.min(12, hfvCfg.mobile + delta));
        saveHfvSettings();
      });
    });

    function renderVideoCatControls(preferred) {
      if (catSel) {
        const cur = preferred || catSel.value || (videoCats[0] || 'Reflections');
        catSel.innerHTML = (videoCats.length ? videoCats : ['Reflections']).map(function (c) {
          return '<option value="' + escHtml(c) + '"' + (c === cur ? ' selected' : '') + '>' + escHtml(c) + '</option>';
        }).join('');
      }
      if (catListEl) {
        catListEl.innerHTML = videoCats.map(function (c) {
          return '<span class="eco-tag eco-tag--info" style="display:inline-flex;align-items:center;gap:6px;">' +
            escHtml(c) +
            '<button type="button" data-del-vid-cat="' + escHtml(c) + '" style="border:0;background:none;color:inherit;cursor:pointer;font-weight:700;padding:0 2px;" aria-label="Delete ' + escHtml(c) + '">&times;</button>' +
          '</span>';
        }).join('');
      }
    }

    async function loadAdminVideoCats(preferred) {
      try {
        const res = await fetch('/api/video-categories', { headers: { 'Accept': 'application/json' } });
        const d = await res.json().catch(() => null);
        if (res.ok && d && d.ok && Array.isArray(d.categories)) {
          videoCats = d.categories;
          renderVideoCatControls(preferred);
        }
      } catch (_) {}
    }

    async function loadAdminVideos() {
      if (!listEl) return;
      try {
        await ensureWorkerSession();
        const res = await fetch('/api/videos?includeDrafts=1&limit=100', {
          credentials: 'include',
          headers: authHeaders()
        });
        const d = await res.json().catch(() => null);
        adminVideos = (res.ok && d && d.ok && Array.isArray(d.videos)) ? d.videos : [];
        if (navCntEl) navCntEl.textContent = String(adminVideos.length);
        const feedVidCnt = document.getElementById('feed-stat-videos');
        if (feedVidCnt) feedVidCnt.textContent = String(adminVideos.length);
        window.dispatchEvent(new CustomEvent('duburi:admin-counts-updated'));
        if (!adminVideos.length) {
          listEl.innerHTML = '<div class="admin-empty"><p>No videos added yet. Click <strong>+ Add Video Link</strong> to publish your first Duburi Studio video.</p></div>';
          return;
        }
        listEl.innerHTML = adminVideos.map(function (v) {
          const isPub = v.status !== 'draft';
          return (
            '<article class="book-admin-card book-admin-card--media">' +
              '<div class="book-admin-card__banner">' +
                (v.thumbnail_url ? '<img src="' + escHtml(v.thumbnail_url) + '" loading="lazy" decoding="async" alt="">' : '<div class="book-admin-card__banner-empty">DUBURI STUDIO</div>') +
                '<div class="book-admin-card__banner-badges">' +
                  '<span class="bac-glass-pill ' + (isPub ? 'bac-glass-pill--live' : '') + '">' + (isPub ? 'Published' : 'Draft') + '</span>' +
                  (v.duration ? '<span class="bac-glass-pill">' + escHtml(v.duration) + '</span>' : '') +
                '</div>' +
              '</div>' +
              '<div class="book-admin-card__body">' +
                '<div class="book-admin-card__tags">' +
                  '<span class="eco-tag eco-tag--info">' + escHtml(typeLabel(v.video_type)) + '</span>' +
                  '<span class="eco-tag eco-tag--info">' + escHtml(v.category || 'Reflections') + '</span>' +
                '</div>' +
                '<h3 class="book-admin-card__title">' + escHtml(v.title) + '</h3>' +
                '<div class="book-admin-card__stats">' +
                  '<span>' + escHtml(formatViews(v.view_count)) + '</span>' +
                  (v.created_at ? ('<span>&middot;</span><span>' + escHtml(formatRelativeUpload(v.created_at)) + '</span>') : '') +
                '</div>' +
              '</div>' +
              '<div class="book-admin-card__actions">' +
                '<button type="button" class="bac-btn bac-btn--primary" data-edit-vid="' + escHtml(v.id) + '">Edit Video</button>' +
                '<a href="' + escHtml(buildStudioVideoUrl(v.slug || v.id)) + '" target="_blank" rel="noopener" class="bac-btn bac-btn--glass">Watch &#8599;</a>' +
                '<button type="button" class="bac-icon-btn' + (v.featured ? ' is-featured' : '') + '" data-toggle-vid-feat="' + escHtml(v.id) + '" title="' + (v.featured ? 'Featured on Slider & Homepage' : 'Feature on Slider & Homepage') + '" aria-pressed="' + String(Boolean(v.featured)) + '">' + (v.featured ? '&#9733;' : '&#9734;') + '</button>' +
                '<button type="button" class="bac-icon-btn bac-icon-btn--danger" data-del-vid="' + escHtml(v.id) + '" aria-label="Delete video" title="Delete video">' +
                  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>' +
                '</button>' +
              '</div>' +
            '</article>'
          );
        }).join('');
      } catch (_) {}
    }

    function openVideoEditor(v) {
      cleanupUnsavedVidUploads();
      if (listWrap) listWrap.hidden = true;
      if (edWrap) edWrap.hidden = false;
      document.getElementById('vid-editor-heading').textContent = v ? 'Edit Video' : 'Add New Video (Link Only)';
      document.getElementById('vid-id').value = v ? v.id : '';
      document.getElementById('vid-title').value = v ? v.title : '';
      document.getElementById('vid-type').value = (v && v.video_type === 'series') ? 'series' : ((v && v.video_type === 'short_film') ? 'short_film' : 'video');
      document.getElementById('vid-url').value = v ? (v.video_url || '') : '';
      const isAutoYtThumb = Boolean(v && v.thumbnail_url && /^https:\/\/i\.ytimg\.com\//i.test(v.thumbnail_url));
      vidThumbUrl = (v && v.thumbnail_url && !isAutoYtThumb) ? v.thumbnail_url : '';
      const fIn = document.getElementById('vid-thumb-file');
      if (fIn) fIn.value = '';
      updateVidThumbUI();
      document.getElementById('vid-duration').value = v ? (v.duration || '') : '';
      document.getElementById('vid-status').value = (v && v.status === 'draft') ? 'draft' : 'published';
      document.getElementById('vid-desc').value = v ? (v.description || '') : '';
      const fTog = document.getElementById('vid-featured-toggle');
      if (fTog) fTog.checked = v ? Boolean(v.featured) : true;
      loadAdminVideoCats(v ? v.category : '');
    }

    function showVideosList() {
      cleanupUnsavedVidUploads();
      if (edWrap) edWrap.hidden = true;
      if (listWrap) listWrap.hidden = false;
    }

    newBtn?.addEventListener('click', function () { openVideoEditor(null); });
    cancelBtn?.addEventListener('click', showVideosList);

    const vidThumbFileIn = document.getElementById('vid-thumb-file');
    const vidThumbResetBtn = document.getElementById('vid-thumb-reset');
    vidThumbFileIn?.addEventListener('change', async function () {
      const file = vidThumbFileIn.files && vidThumbFileIn.files[0];
      vidThumbFileIn.value = '';
      if (!file) return;
      const chk = (window.DuburiCore && window.DuburiCore.validateAvifWebpFile)
        ? window.DuburiCore.validateAvifWebpFile(file, 5 * 1024 * 1024)
        : { ok: /\.(avif|webp)$/i.test(file.name), error: 'Only .avif and .webp images are allowed.' };
      if (!chk.ok) { showToast(chk.error || 'Only .avif and .webp images are allowed.', true); return; }
      const lbl = document.getElementById('vid-thumb-upload-lbl');
      if (lbl) lbl.textContent = 'Uploading...';
      try {
        await ensureWorkerSession();
        const slugHint = (document.getElementById('vid-title')?.value || file.name.replace(/\.[^.]+$/, '') || 'video').trim();
        const fd = new FormData();
        fd.append('file', file);
        fd.append('folder', 'videos');
        fd.append('slug', slugHint);
        const res = await fetch('/api/media/upload', {
          method: 'POST',
          credentials: 'include',
          headers: authHeaders(),
          body: fd
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok || !data.url) throw new Error((data && data.error) || 'Upload failed.');
        const prev = vidThumbUrl;
        vidThumbUrl = data.url;
        vidUnsavedUploads.add(data.url);
        if (prev && prev !== data.url && vidUnsavedUploads.has(prev)) {
          vidUnsavedUploads.delete(prev);
          if (typeof window.duburiDeleteR2Media === 'function') window.duburiDeleteR2Media([prev]);
        }
        updateVidThumbUI();
        showToast('Thumbnail uploaded to R2!');
      } catch (err) {
        showToast(err.message || 'Thumbnail upload failed.', true);
      } finally {
        if (lbl) lbl.textContent = 'Upload Thumbnail (R2)';
      }
    });

    vidThumbResetBtn?.addEventListener('click', function () {
      const prev = vidThumbUrl;
      vidThumbUrl = '';
      updateVidThumbUI();
      if (prev && vidUnsavedUploads.has(prev)) {
        vidUnsavedUploads.delete(prev);
        if (typeof window.duburiDeleteR2Media === 'function') window.duburiDeleteR2Media([prev]);
      }
      showToast('Thumbnail removed.');
    });

    catAddForm?.addEventListener('submit', async function (e) {
      e.preventDefault();
      const name = (catNewIn && catNewIn.value || '').trim();
      if (!name) return;
      try {
        await ensureWorkerSession();
        const res = await fetch('/api/video-categories', {
          method: 'POST', credentials: 'include',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ name: name })
        });
        const d = await res.json().catch(() => null);
        if (!res.ok || !d || !d.ok) throw new Error((d && d.error) || 'Failed.');
        videoCats = d.categories || [];
        if (catNewIn) catNewIn.value = '';
        renderVideoCatControls(name);
        showToast('Video category added.');
      } catch (err) {
        showToast(err.message || 'Could not add category.', true);
      }
    });

    catListEl?.addEventListener('click', async function (e) {
      const del = e.target.closest('[data-del-vid-cat]');
      if (!del) return;
      const name = del.getAttribute('data-del-vid-cat');
      if (!confirm('Remove video category "' + name + '"?')) return;
      try {
        await ensureWorkerSession();
        const res = await fetch('/api/video-categories?name=' + encodeURIComponent(name), {
          method: 'DELETE', credentials: 'include', headers: authHeaders()
        });
        const d = await res.json().catch(() => null);
        if (res.ok && d && d.ok) {
          videoCats = d.categories || [];
          renderVideoCatControls();
          showToast('Category removed.');
        }
      } catch (_) {}
    });

    listEl?.addEventListener('click', async function (e) {
      const featBtn = e.target.closest('[data-toggle-vid-feat]');
      if (featBtn) {
        const id = featBtn.getAttribute('data-toggle-vid-feat');
        const v = adminVideos.find(x => x.id === id);
        if (!v) return;
        featBtn.disabled = true;
        try {
          await ensureWorkerSession();
          const res = await fetch('/api/videos/' + encodeURIComponent(id), {
            method: 'PUT', credentials: 'include',
            headers: authHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ featured: !v.featured })
          });
          if (res.ok) {
            showToast(!v.featured ? 'Featured on Slider & Homepage.' : 'Removed from featured.');
            await loadAdminVideos();
          }
        } finally {
          featBtn.disabled = false;
        }
        return;
      }
      const edBtn = e.target.closest('[data-edit-vid]');
      if (edBtn) {
        const v = adminVideos.find(x => x.id === edBtn.getAttribute('data-edit-vid'));
        if (v) openVideoEditor(v);
        return;
      }
      const delBtn = e.target.closest('[data-del-vid]');
      if (delBtn) {
        if (!confirm('Delete this video and its comments?')) return;
        const id = delBtn.getAttribute('data-del-vid');
        delBtn.disabled = true;
        try {
          await ensureWorkerSession();
          const res = await fetch('/api/videos/' + encodeURIComponent(id), {
            method: 'DELETE', credentials: 'include', headers: authHeaders()
          });
          if (res.ok) {
            showToast('Video deleted.');
            await loadAdminVideos();
          }
        } finally {
          delBtn.disabled = false;
        }
      }
    });

    form?.addEventListener('submit', async function (e) {
      e.preventDefault();
      const id = document.getElementById('vid-id').value.trim();
      const rawTypeVal = document.getElementById('vid-type').value;
      const payload = {
        id: id || undefined,
        title: document.getElementById('vid-title').value.trim(),
        video_type: rawTypeVal === 'series' ? 'series' : (rawTypeVal === 'short_film' ? 'short_film' : 'video'),
        category: document.getElementById('vid-category').value || 'Reflections',
        video_url: document.getElementById('vid-url').value.trim(),
        thumbnail_url: (document.getElementById('vid-thumb-url')?.value || vidThumbUrl || '').trim(),
        duration: document.getElementById('vid-duration').value.trim(),
        status: document.getElementById('vid-status').value === 'draft' ? 'draft' : 'published',
        description: document.getElementById('vid-desc').value.trim(),
        featured: Boolean(document.getElementById('vid-featured-toggle')?.checked)
      };
      const btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      try {
        await ensureWorkerSession();
        const url = id ? ('/api/videos/' + encodeURIComponent(id)) : '/api/videos';
        const res = await fetch(url, {
          method: id ? 'PUT' : 'POST',
          credentials: 'include',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(payload)
        });
        const d = await res.json().catch(() => null);
        if (!res.ok || !d || !d.ok) throw new Error((d && d.error) || 'Could not save video.');
        vidUnsavedUploads.clear();
        showToast('Video saved!');
        showVideosList();
        await loadAdminVideos();
      } catch (err) {
        showToast(err.message || 'Could not save video.', true);
      } finally {
        if (btn) btn.disabled = false;
      }
    });

    window.addEventListener('duburi:admin-view', function (ev) {
      if (ev && ev.detail && ev.detail.view === 'videos') {
        loadHfvSettings();
        loadAdminVideoCats();
        loadAdminVideos();
      }
    });

    // Initial background count load when admin dashboard loads
    setTimeout(function () {
      if (isAdminOrMod()) {
        loadHfvSettings();
        loadAdminVideoCats();
        loadAdminVideos();
      }
    }, 300);
  }

  function bootVideosModule() {
    initStudioPage();
    const homeVideosSec = document.getElementById('featured-videos');
    if (homeVideosSec && window.DuburiCore && typeof window.DuburiCore.whenNearViewport === 'function') {
      window.DuburiCore.whenNearViewport(homeVideosSec, initHomeFeaturedVideos, '500px 0px');
    } else {
      initHomeFeaturedVideos();
    }
    initAdminVideosManager();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootVideosModule);
  } else {
    bootVideosModule();
  }
})();
