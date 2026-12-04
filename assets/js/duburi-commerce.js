/* ==========================================================================
   DUBURI COMMERCE, TEXT-ONLY MESSAGES, PAYMENT WORKFLOW & NOTIFICATIONS (v94)
   - Zero background polling: fetches unread summary on page load & view open
   - Free vs Premium Courses & Books (All Writings remain 100% Free!)
   - Duplicate Lock Protection across entire site
   - Get Access inquiry modal with login redirect preservation
   - Admin Panel: Courses CRUD, Messages Inbox, Pinned Request Bar,
     Saved Default Payment Details, Type-to-Search Payment Option Composer
     (auto-summed editable total), Grant Access (atomic D1 batch) & Decline Access
   - User Dashboard: Messages Inbox (3-field text-only payment form),
     Notifications Feed, and My Purchases / Unlocked Content
   ========================================================================== */
(function () {
  'use strict';

  const SESSION_KEY = 'duburi_session_v44';
  const LEGACY_SESS_KEY = 'duburi_admin_v36_session';
  const WORKER_SESS_KEY = 'duburi_worker_session_v81';
  const PENDING_ACCESS_KEY = 'duburi_pending_access_v94';
  const GUEST_TOKEN_KEY = 'duburi_guest_token';
  const GUEST_PROFILE_KEY = 'duburi_guest_profile_v109';

  function getStoredGuestToken() {
    try {
      const t = (localStorage.getItem(GUEST_TOKEN_KEY) || '').trim();
      return /^guest_[A-Za-z0-9_-]{12,64}$/.test(t) ? t : '';
    } catch (_) { return ''; }
  }

  function ensureGuestToken() {
    let t = getStoredGuestToken();
    if (t) return t;
    let rand = '';
    try {
      const arr = new Uint8Array(12);
      crypto.getRandomValues(arr);
      for (let i = 0; i < arr.length; i++) rand += arr[i].toString(16).padStart(2, '0');
    } catch (_) {
      rand = Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
    }
    t = 'guest_' + rand;
    try { localStorage.setItem(GUEST_TOKEN_KEY, t); } catch (_) {}
    return t;
  }

  let unlockedKeysSet = new Set();
  let accessLoadedPromise = null;
  let cachedCoursesList = [];

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY) || localStorage.getItem(LEGACY_SESS_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (s && s.expiresAt && Date.now() > s.expiresAt) return null;
      return s && s.email ? s : null;
    } catch (_) {
      return null;
    }
  }

  function authHeaders(extra) {
    if (typeof window.duburiAuthHeaders === 'function') {
      return window.duburiAuthHeaders(Object.assign({ 'Accept': 'application/json' }, extra || {}));
    }
    const h = Object.assign({ 'Accept': 'application/json' }, extra || {});
    try {
      const sess = getSession();
      const tok = (localStorage.getItem(WORKER_SESS_KEY) || '').trim();
      const admTok = (localStorage.getItem('duburi_worker_admin_token_v60') || '').trim();
      if (tok) h['X-Duburi-Session'] = tok;
      if (sess && sess.email) {
        h['X-Duburi-User-Email'] = String(sess.email).trim().toLowerCase();
        h['X-Duburi-User-Role'] = String(sess.role || 'user').trim().toLowerCase();
      }
      if (admTok) h['Authorization'] = 'Bearer ' + admTok;
      else if (tok) h['Authorization'] = 'Bearer ' + tok;
    } catch (_) {}
    return h;
  }

  async function ensureWorkerSession() {
    const sess = getSession();
    if (!sess) return false;
    if (localStorage.getItem(WORKER_SESS_KEY)) return true;
    if (typeof window.duburiSyncWorkerSession === 'function') {
      const d = await window.duburiSyncWorkerSession();
      return Boolean(d && d.sessionToken) || Boolean(localStorage.getItem(WORKER_SESS_KEY));
    }
    if (window.__duburiSessionSyncPromise) {
      const d2 = await window.__duburiSessionSyncPromise;
      return Boolean(d2 && d2.sessionToken) || Boolean(localStorage.getItem(WORKER_SESS_KEY));
    }
    const run = (async function () {
      try {
        const res = await fetch('/api/auth/session', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({
            id: sess.id || ('u-' + sess.email),
            email: sess.email,
            name: sess.name || sess.email.split('@')[0],
            gender: sess.gender || '',
            role: sess.role || 'user'
          })
        });
        const ct = (res.headers.get('Content-Type') || '').toLowerCase();
        if (res.ok && ct.includes('application/json')) {
          const data = await res.json();
          if (data && data.sessionToken) {
            localStorage.setItem(WORKER_SESS_KEY, data.sessionToken);
            return data;
          }
        }
      } catch (_) {}
      return null;
    })();
    window.__duburiSessionSyncPromise = run;
    run.finally(function () { window.__duburiSessionSyncPromise = null; });
    const out = await run;
    return Boolean(out && out.sessionToken);
  }

  function showToast(msg, isError) {
    let host = document.getElementById('duburi-toast');
    if (!host) {
      host = document.createElement('div');
      host.id = 'duburi-toast';
      host.className = 'duburi-toast';
      host.setAttribute('role', 'status');
      host.setAttribute('aria-live', 'polite');
      document.body.appendChild(host);
    }
    host.textContent = msg;
    host.classList.toggle('is-error', Boolean(isError));
    host.classList.add('is-visible');
    clearTimeout(host._timer);
    host._timer = setTimeout(function () {
      host.classList.remove('is-visible');
    }, 3600);
  }

  function fmtTime(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) +
        ' · ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    } catch (_) {
      return '';
    }
  }

  function parseNumericPrice(priceStr) {
    const m = String(priceStr || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
    return m ? parseFloat(m[1]) : 0;
  }

  function detectCurrencySuffix(items) {
    for (let i = 0; i < items.length; i++) {
      const p = String(items[i] && items[i].price || '').trim();
      const m = p.match(/[A-Za-z৳$£€]+/);
      if (m) return m[0];
    }
    return 'BDT';
  }

  function computeAutoTotal(items) {
    if (!Array.isArray(items) || !items.length) return '';
    let sum = 0;
    let foundAny = false;
    items.forEach(function (it) {
      const n = parseNumericPrice(it.price);
      if (n > 0) {
        sum += n;
        foundAny = true;
      }
    });
    if (!foundAny) return '';
    const suffix = detectCurrencySuffix(items);
    const formatted = Number.isInteger(sum) ? String(sum) : sum.toFixed(2);
    return suffix === '$' || suffix === '৳' ? (suffix + formatted) : (formatted + ' ' + suffix);
  }

  window.duburiHasAccess = function (itemType, itemId) {
    const sess = getSession();
    if (sess && String(sess.role || '').toLowerCase() === 'admin') return true;
    return unlockedKeysSet.has(String(itemType) + ':' + String(itemId));
  };

  async function refreshUnreadAndAccess() {
    const sess = getSession();
    if (!sess) {
      unlockedKeysSet = new Set();
      window.duburiUnreadState = { loaded: true, unread_messages: 0, unread_notifications: 0, unread_replies: 0, total_unread: 0 };
      if (typeof window.duburiSyncAccountNav === 'function') window.duburiSyncAccountNav();
      return window.duburiUnreadState;
    }

    await ensureWorkerSession();
    try {
      const res = await fetch('/api/unread-summary', {
        credentials: 'include',
        headers: authHeaders()
      });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        if (data && data.ok) {
          unlockedKeysSet = new Set(Array.isArray(data.unlocked_keys) ? data.unlocked_keys : []);
          window.duburiUnreadState = {
            loaded: true,
            unread_messages: Number(data.unread_messages) || 0,
            unread_notifications: Number(data.unread_notifications) || 0,
            unread_replies: Number(data.unread_replies) || 0,
            total_unread: Number(data.total_unread) || 0
          };
          syncDashboardUnreadBadges();
          if (typeof window.duburiSyncAccountNav === 'function') window.duburiSyncAccountNav();
          window.dispatchEvent(new CustomEvent('duburi:access-ready'));
          return window.duburiUnreadState;
        }
      }
    } catch (_) {}
    return null;
  }

  window.duburiEnsureAccessLoaded = function () {
    if (!accessLoadedPromise) {
      accessLoadedPromise = refreshUnreadAndAccess();
    }
    return accessLoadedPromise;
  };
  window.duburiRefreshUnread = refreshUnreadAndAccess;

  function syncDashboardUnreadBadges() {
    const st = window.duburiUnreadState || {};
    const mCnt = Number(st.unread_messages) || 0;
    const nCnt = Number(st.unread_notifications) || 0;

    const admNav = document.getElementById('nav-count-messages');
    const admMob = document.getElementById('mob-messages-dot');
    if (admNav) {
      admNav.textContent = String(mCnt);
      admNav.classList.toggle('studio-nav__count--alert', mCnt > 0);
    }
    if (admMob) {
      admMob.textContent = String(mCnt);
      admMob.hidden = mCnt <= 0;
    }

    const memMsgNav = document.getElementById('member-nav-messages-badge');
    const memMsgMob = document.getElementById('member-mob-messages-dot');
    if (memMsgNav) {
      memMsgNav.textContent = String(mCnt);
      memMsgNav.classList.toggle('studio-nav__count--alert', mCnt > 0);
    }
    if (memMsgMob) {
      memMsgMob.textContent = String(mCnt);
      memMsgMob.hidden = mCnt <= 0;
    }

    const memNtfNav = document.getElementById('member-nav-notifs-badge');
    const memNtfMob = document.getElementById('member-mob-notifs-dot');
    if (memNtfNav) {
      memNtfNav.textContent = String(nCnt);
      memNtfNav.classList.toggle('studio-nav__count--alert', nCnt > 0);
    }
    if (memNtfMob) {
      memNtfMob.textContent = String(nCnt);
      memNtfMob.hidden = nCnt <= 0;
    }

    const kpiM = document.getElementById('mkpi-messages');
    const kpiN = document.getElementById('mkpi-notifs');
    if (kpiM) kpiM.textContent = String(mCnt);
    if (kpiN) kpiN.textContent = String(nCnt);
  }

  function openGetAccessFlow(item) {
    if (!item || !item.item_id) return;
    // Duplicate Lock Protection: if already unlocked, open directly!
    if (window.duburiHasAccess(item.item_type, item.item_id)) {
      if (item.open_url) {
        window.location.href = item.open_url;
        return;
      }
    }
    // Store selected item so it opens directly inside the Messages Box!
    try { sessionStorage.setItem(PENDING_ACCESS_KEY, JSON.stringify(item)); } catch (_) {}

    const sess = getSession();
    const targetUrl = !sess
      ? ('account.html?redirect=' + encodeURIComponent('messages.html'))
      : 'messages.html';

    // If inside the fullscreen Book Reader overlay iframe, hand off cleanly to parent window!
    if (window.self !== window.top) {
      try {
        window.parent.postMessage({ type: 'duburi-book-fs-navigate', url: targetUrl, item: item }, '*');
        return;
      } catch (_) {}
    }

    if (!sess) {
      window.location.href = targetUrl;
      return;
    }

    // If already on messages.html, attach directly into the composer
    if (document.getElementById('msg-app-frame') && typeof window.duburiAttachStandaloneInquiry === 'function') {
      window.duburiAttachStandaloneInquiry(item);
      return;
    }

    // Open standalone full-screen Messages app with item pre-attached!
    window.location.href = targetUrl;
  }

  document.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-get-access]');
    if (!btn) return;
    e.preventDefault();
    openGetAccessFlow({
      item_type: btn.getAttribute('data-item-type') === 'book' ? 'book' : 'course',
      item_id: btn.getAttribute('data-item-id') || '',
      item_title: btn.getAttribute('data-item-title') || 'Premium Item',
      price: btn.getAttribute('data-item-price') || '',
      product_code: btn.getAttribute('data-item-code') || '',
      open_url: btn.getAttribute('data-open-url') || ''
    });
  });

  function extractYouTubeId(rawUrl) {
    const s = String(rawUrl || '').trim();
    if (!s) return '';
    const iframeMatch = s.match(/src=["']([^"']+)["']/i);
    const target = iframeMatch ? iframeMatch[1] : s;
    const m = target.match(/(?:youtube\.com\/watch\?.*?\bv=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube-nocookie\.com\/embed\/)([A-Za-z0-9_-]{11})/i);
    return (m && m[1]) ? m[1] : '';
  }

  function renderCourseCardHtml(c, isCompact) {
    const isPrem = c.access_type === 'premium';
    const isUnlocked = !isPrem || window.duburiHasAccess('course', c.id);
    const isUpcoming = String(c.category || '').includes('upcoming');
    const detailHref = 'course.html?slug=' + encodeURIComponent(c.slug || c.id);

    const genderBadge = c.gender_restriction === 'female'
      ? '<span class="course-card__aud">Sisters Only</span>'
      : (c.gender_restriction === 'male' ? '<span class="course-card__aud">Brothers Only</span>' : '');

    // Clean single-row header inside card body: subtle pill on left, crisp bold price on right
    const topRowHtml =
      '<div class="course-card__top-row">' +
        '<div class="course-card__top-left">' +
          (isPrem
            ? '<span class="course-card__type-pill course-card__type-pill--prem">Premium Course</span>'
            : '<span class="course-card__type-pill course-card__type-pill--free">Free Course</span>') +
          genderBadge +
        '</div>' +
        (isPrem && c.price
          ? '<span class="course-card__price-text">' + escHtml(c.price) + '</span>'
          : (!isPrem ? '<span class="course-card__price-text course-card__price-text--free">Free</span>' : '')) +
      '</div>';

    const metaStrong = c.video_count > 0
      ? (c.video_count + (c.video_count === 1 ? ' Episode' : ' Episodes'))
      : escHtml(c.episodes_label || 'Video Series');
    const metaSub = c.duration ? escHtml(c.duration) : escHtml(c.delivery_note || 'Private Telegram');
    const unlockedFootHtml = (isPrem && isUnlocked)
      ? '<span class="course-card__unlocked">&#10003; Unlocked</span>'
      : '';

    const actionHtml = '<a href="' + detailHref + '" class="btn btn--coral btn--sm course-card__cta">View Course Details &rarr;</a>';

    if (isCompact) {
      return (
        '<article class="course-card course-card--compact course-item" data-category="' + escHtml(c.category || 'ready masterclass') + '">' +
          '<a href="' + detailHref + '" class="course-card__media" aria-label="View ' + escHtml(c.title) + '">' +
            '<img src="' + escHtml(c.cover_url || 'assets/img/illus-course-cover.webp') + '" width="1280" height="680" loading="lazy" decoding="async" alt="' + escHtml(c.title) + '">' +
            '<div class="course-card__overlay">' +
              '<span class="course-pill course-pill--cat">' + escHtml(c.badge_label || 'Masterclass') + '</span>' +
              '<span class="course-pill course-pill--live"><span class="course-pill__dot" aria-hidden="true"></span>' + (isPrem ? (c.price || 'Premium') : 'Free') + '</span>' +
            '</div>' +
          '</a>' +
          '<div class="course-card__body">' +
            topRowHtml +
            '<h3 class="course-card__title"><a href="' + detailHref + '">' + escHtml(c.title) + '</a></h3>' +
            (c.bn_subtitle ? '<p class="course-card__bn">' + escHtml(c.bn_subtitle) + '</p>' : '') +
            '<p class="course-card__desc">' + escHtml(c.description || '') + '</p>' +
            '<div class="course-card__footer">' +
              '<div class="course-card__meta"><strong>' + metaStrong + '</strong><span>' + metaSub + '</span>' + unlockedFootHtml + '</div>' +
              actionHtml +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }

    return (
      '<article class="course-card' + (isUpcoming ? ' course-card--upcoming' : '') + ' course-item" data-category="' + escHtml(c.category || 'ready') + '">' +
        '<a href="' + detailHref + '" class="course-card__media" aria-label="View ' + escHtml(c.title) + '">' +
          '<img src="' + escHtml(c.cover_url || 'assets/img/illus-course-cover.webp') + '" width="1280" height="680" loading="lazy" decoding="async" alt="' + escHtml(c.title) + '">' +
          '<div class="course-card__overlay">' +
            '<span class="course-pill course-pill--cat">' + escHtml(c.badge_label || 'Course Series') + '</span>' +
            '<span class="course-pill ' + (isUpcoming ? 'course-pill--soon' : 'course-pill--live') + '">' + (isUpcoming ? 'Coming Soon' : '<span class="course-pill__dot" aria-hidden="true"></span>Ready Now') + '</span>' +
          '</div>' +
        '</a>' +
        '<div class="course-card__body">' +
          topRowHtml +
          '<h3 class="course-card__title"><a href="' + detailHref + '">' + escHtml(c.title) + '</a></h3>' +
          (c.bn_subtitle ? '<p class="course-card__bn">' + escHtml(c.bn_subtitle) + '</p>' : '') +
          '<p class="course-card__desc">' + escHtml(c.description || '') + '</p>' +
          '<div class="course-card__footer">' +
            '<div class="course-card__meta"><strong>' + metaStrong + '</strong><span>' + metaSub + '</span>' + unlockedFootHtml + '</div>' +
            actionHtml +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  async function initCourseDetailPage() {
    const root = document.getElementById('course-detail-root');
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    const slug = (params.get('slug') || params.get('id') || '').trim();
    if (!slug) {
      root.innerHTML = '<div class="container" style="padding:4rem 0;text-align:center;"><h1>Course not specified</h1><p><a href="courses.html" class="btn btn--coral">Browse All Courses &rarr;</a></p></div>';
      return;
    }

    try {
      // Consume immediate <head> prefetch if present; never block rendering on unread/session calls!
      let fetched = null;
      const pre = window.__duburiCoursePrefetch;
      if (pre && pre.slug === slug && pre.promise) {
        window.__duburiCoursePrefetch = null;
        fetched = await pre.promise;
      }
      if (!fetched) {
        const res = await fetch('/api/courses/' + encodeURIComponent(slug), {
          credentials: 'include',
          headers: authHeaders()
        });
        const ct = (res.headers.get('Content-Type') || '').toLowerCase();
        const d = ct.includes('application/json') ? await res.json() : null;
        fetched = { status: res.status, ok: res.ok, data: d };
      }

      const data = fetched.data;
      if (fetched.status === 403 && data && data.restricted) {
        const retUrl = encodeURIComponent('course.html?slug=' + encodeURIComponent(slug));
        const isLoginNeeded = data.reason === 'login_required_gender';
        root.innerHTML =
          '<div class="container" style="padding:clamp(3.5rem,7vw,5.5rem) 0;max-width:680px;text-align:center;">' +
            '<div class="studio-surface-card" style="padding:clamp(2rem,4vw,3rem);">' +
              '<span class="course-card__type-pill course-card__type-pill--prem" style="margin-bottom:0.85rem;">Restricted Course</span>' +
              '<h1 class="h2" style="margin-bottom:0.85rem;">' + (isLoginNeeded ? 'Sign In Required' : 'Audience Restricted') + '</h1>' +
              '<p class="lead" style="margin:0 auto 1.5rem;">' + escHtml(data.error || 'This course is not available for your account.') + '</p>' +
              '<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:0.75rem;">' +
                (isLoginNeeded
                  ? '<a href="account.html?redirect=' + retUrl + '" class="btn btn--coral">Sign In &rarr;</a>'
                  : '<a href="courses.html" class="btn btn--coral">&larr; Browse Courses</a>') +
                '<a href="account.html?tab=profile" class="studio-ghost-btn">Update Profile</a>' +
              '</div>' +
            '</div>' +
          '</div>';
        return;
      }

      if (!fetched.ok || !data || !data.ok || !data.course) {
        root.innerHTML = '<div class="container" style="padding:4rem 0;text-align:center;"><h1>Course not found</h1><p style="margin-top:1rem;"><a href="courses.html" class="btn btn--coral">&larr; Return to Courses</a></p></div>';
        return;
      }

      const c = data.course;
      const isPrem = c.access_type === 'premium';
      let isUnlocked = Boolean(data.unlocked) || !isPrem || window.duburiHasAccess('course', c.id);
      const ytId = extractYouTubeId(c.preview_youtube_url);
      const learnItems = Array.isArray(c.what_you_learn) ? c.what_you_learn : [];
      const currItems = Array.isArray(c.curriculum) ? c.curriculum : [];
      const totalVids = c.video_count > 0 ? c.video_count : currItems.length;
      const epLabel = totalVids > 0 ? (totalVids + (totalVids === 1 ? ' Episode' : ' Episodes')) : (c.episodes_label || 'Video Series');
      const audienceLabel = c.gender_restriction === 'female'
        ? 'Sisters Only'
        : (c.gender_restriction === 'male' ? 'Brothers Only' : 'Open to All');
      const audienceFullLabel = c.gender_restriction === 'female'
        ? 'Sisters Only (Female)'
        : (c.gender_restriction === 'male' ? 'Brothers Only (Male)' : 'Open to All (Male & Female)');

      document.title = c.title + ' — Duburi Courses';

      function buildCtaHtml(unlockedNow) {
        if (isPrem && !unlockedNow) {
          return (
            '<button type="button" class="btn btn--coral cd-cta-btn" data-get-access="1" data-item-type="course" data-item-id="' + escHtml(c.id) + '" data-item-title="' + escHtml(c.title) + '" data-item-price="' + escHtml(c.price || '') + '" data-item-code="' + escHtml(c.product_code || '') + '" data-open-url="course.html?slug=' + escHtml(encodeURIComponent(c.slug)) + '">Get Access &rarr;</button>' +
            '<p class="cd-enroll-note">Chat directly with Duburi Admin to ask questions or complete enrollment. Full video access is provided via our private Telegram channel.</p>'
          );
        }
        if (c.access_url) {
          return (
            '<a href="' + escHtml(c.access_url) + '" target="_blank" rel="noopener" class="btn btn--coral cd-cta-btn">Open Course &#8599;</a>' +
            '<p class="cd-enroll-note">' + (isPrem ? '&#10003; Unlocked &mdash; enter the private Telegram course channel anytime.' : 'Free open-access course &mdash; click above to start watching.') + '</p>'
          );
        }
        return (
          '<a href="messages.html" class="btn btn--coral cd-cta-btn">' + (isPrem ? 'Unlocked &mdash; Request Telegram Link &rarr;' : 'Enroll Free via Messages &rarr;') + '</a>' +
          '<p class="cd-enroll-note">Full course lessons are delivered privately via our Telegram channel.</p>'
        );
      }

      const mediaShowcaseHtml = ytId
        ? '<div class="cd-media-frame cd-media-frame--video">' +
            '<div class="cd-media-frame__bar">' +
              '<span class="cd-media-frame__tag">&#9654; Course Preview</span>' +
              '<span class="cd-media-frame__sub">Free to watch</span>' +
            '</div>' +
            '<div class="cd-yt-frame">' +
              '<iframe src="https://www.youtube-nocookie.com/embed/' + escHtml(ytId) + '?rel=0" title="' + escHtml(c.title) + ' — Course Preview" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe>' +
            '</div>' +
          '</div>'
        : '<div class="cd-media-frame cd-media-frame--cover">' +
            '<img src="' + escHtml(c.cover_url || 'assets/img/illus-course-cover.webp') + '" width="1280" height="720" decoding="async" alt="' + escHtml(c.title) + '">' +
          '</div>';

      const detailsParas = String(c.details || c.description || '')
        .split(/\n{2,}/)
        .map(p => p.trim())
        .filter(Boolean)
        .map(p => '<p>' + escHtml(p).replace(/\n/g, '<br>') + '</p>')
        .join('');

      root.innerHTML =
        '<section class="section--ocean cd-hero">' +
          '<div class="container cd-hero__grid">' +
            '<div class="cd-hero__copy">' +
              '<a href="courses.html" class="cd-back-link">&larr; All Courses</a>' +
              '<div class="cd-hero__badges">' +
                '<span class="cd-hero__pill">' + escHtml(c.badge_label || 'Course') + '</span>' +
                (c.product_code ? '<span class="cd-hero__code">' + escHtml(c.product_code) + '</span>' : '') +
              '</div>' +
              '<h1 class="h1 cd-hero__title">' + escHtml(c.title) + '</h1>' +
              (c.bn_subtitle ? '<p class="cd-hero__bn">' + escHtml(c.bn_subtitle) + '</p>' : '') +
              (c.description ? '<p class="lead cd-hero__lead">' + escHtml(c.description) + '</p>' : '') +
              '<div class="cd-meta-strip">' +
                '<div><span>Instructor</span><strong>' + escHtml(c.instructor || 'Duburi') + '</strong></div>' +
                '<div><span>Episodes</span><strong>' + escHtml(epLabel) + '</strong></div>' +
                (c.duration ? '<div><span>Length</span><strong>' + escHtml(c.duration) + '</strong></div>' : '') +
                '<div><span>Language</span><strong>' + escHtml(c.language || 'Bengali & English') + '</strong></div>' +
                '<div><span>Audience</span><strong>' + escHtml(audienceLabel) + '</strong></div>' +
              '</div>' +
            '</div>' +

            '<aside class="cd-hero__aside">' +
              mediaShowcaseHtml +
              '<div class="cd-enroll-box">' +
                '<div class="cd-enroll-box__head">' +
                  '<span class="cd-price-main">' + (isPrem ? escHtml(c.price || 'Premium') : 'Free') + '</span>' +
                  (isPrem
                    ? '<span class="cd-enroll-badge cd-enroll-badge--prem">Premium Course</span>'
                    : '<span class="cd-enroll-badge cd-enroll-badge--free">Open Access</span>') +
                '</div>' +
                '<div id="cd-enroll-cta-slot" class="cd-enroll-cta-slot">' + buildCtaHtml(isUnlocked) + '</div>' +
              '</div>' +
            '</aside>' +
          '</div>' +
        '</section>' +

        '<section class="section cd-body-section">' +
          '<div class="container cd-body-grid">' +
            '<div class="cd-body-main">' +
              '<div class="cd-box">' +
                '<h2 class="cd-box__title">Course Overview</h2>' +
                '<div class="cd-prose">' + (detailsParas || '<p>' + escHtml(c.description || '') + '</p>') + '</div>' +
              '</div>' +

              (learnItems.length
                ? '<div class="cd-box">' +
                    '<h2 class="cd-box__title">What You&rsquo;ll Learn</h2>' +
                    '<ul class="cd-learn-grid">' +
                      learnItems.map(item => '<li><span class="cd-check" aria-hidden="true">&#10003;</span><span>' + escHtml(item) + '</span></li>').join('') +
                    '</ul>' +
                  '</div>'
                : '') +

              '<div class="cd-box">' +
                '<div class="cd-box__head">' +
                  '<h2 class="cd-box__title" style="margin:0;">Episode Outline</h2>' +
                  '<span class="cd-box__meta-pill">' + escHtml(epLabel) + (c.duration ? (' &middot; ' + escHtml(c.duration)) : '') + '</span>' +
                '</div>' +
                '<p class="cd-curr-note">All lesson videos are delivered privately inside our dedicated Telegram channel once your enrollment is confirmed.</p>' +
                (currItems.length
                  ? '<ol class="cd-curriculum-list">' +
                      currItems.map(function (ep, idx) {
                        return (
                          '<li class="cd-curriculum-item">' +
                            '<span class="cd-curriculum-num">' + (idx + 1) + '</span>' +
                            '<span class="cd-curriculum-title">' + escHtml(ep) + '</span>' +
                            '<span class="cd-curriculum-tag">' + (isUnlocked ? 'Telegram Video' : '&#128274; Telegram') + '</span>' +
                          '</li>'
                        );
                      }).join('') +
                    '</ol>'
                  : '<p class="cd-curr-fallback">Includes <strong>' + escHtml(epLabel) + '</strong> delivered sequentially inside the private Telegram channel.</p>') +
              '</div>' +

              '<div class="cd-box">' +
                '<h2 class="cd-box__title">Delivery &amp; Support Details</h2>' +
                '<ul class="cd-delivery-list">' +
                  '<li><strong>Format &amp; Length:</strong> ' + escHtml(epLabel) + (c.duration ? (' (' + escHtml(c.duration) + ')') : '') + '</li>' +
                  '<li><strong>Access Delivery:</strong> ' + escHtml(c.delivery_note || 'Private Telegram Channel') + '</li>' +
                  '<li><strong>Audience:</strong> ' + escHtml(audienceFullLabel) + '</li>' +
                  '<li><strong>Support:</strong> Direct Q&amp;A and onboarding assistance via Duburi Messages</li>' +
                '</ul>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>';

      // If background access check resolves after initial render, smoothly sync the CTA button in place
      window.addEventListener('duburi:access-ready', function () {
        const nextUnlocked = Boolean(data.unlocked) || !isPrem || window.duburiHasAccess('course', c.id);
        if (nextUnlocked !== isUnlocked) {
          isUnlocked = nextUnlocked;
          const slot = document.getElementById('cd-enroll-cta-slot');
          if (slot) slot.innerHTML = buildCtaHtml(isUnlocked);
        }
      });
    } catch (_) {
      root.innerHTML = '<div class="container" style="padding:4rem 0;text-align:center;"><h1>Could not load course</h1><p><a href="courses.html" class="btn btn--coral">&larr; Return to Courses</a></p></div>';
    }
  }

  function showCourseAccessModal(course) {
    let modal = document.getElementById('duburi-course-open-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'duburi-course-open-modal';
      modal.className = 'admin-modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.hidden = true;
      modal.innerHTML =
        '<div class="admin-modal__box">' +
          '<span class="prem-badge" style="margin-bottom:0.5rem;">Unlocked Course</span>' +
          '<h3 id="co-modal-title" style="margin:0 0 0.5rem;"></h3>' +
          '<p id="co-modal-desc" style="margin:0 0 1rem;"></p>' +
          '<div class="admin-modal__actions">' +
            '<button type="button" id="co-modal-close" class="admin-act-btn">Close</button>' +
            '<a id="co-modal-link" href="messages.html" class="btn btn--coral btn--sm">Message Admin &rarr;</a>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modal);
      modal.addEventListener('click', function (e) { if (e.target === modal) modal.hidden = true; });
      modal.querySelector('#co-modal-close').addEventListener('click', function () { modal.hidden = true; });
    }
    modal.querySelector('#co-modal-title').textContent = course.title;
    modal.querySelector('#co-modal-desc').textContent = course.access_url
      ? 'Your course is unlocked! Click below to enter the private course channel.'
      : 'You have full unlocked access to ' + course.title + '. If you need the private playlist or Telegram channel link resent, message Duburi Admin directly.';
    const lnk = modal.querySelector('#co-modal-link');
    if (course.access_url) {
      lnk.href = course.access_url;
      lnk.target = '_blank';
      lnk.rel = 'noopener';
      lnk.innerHTML = 'Open Course Channel &#8599;';
    } else {
      lnk.href = 'messages.html';
      lnk.removeAttribute('target');
      lnk.innerHTML = 'Open Messages &rarr;';
    }
    modal.hidden = false;
  }

  async function initCoursesPage() {
    const mainGrid = document.getElementById('courses-main-grid');
    const compactGrid = document.getElementById('courses-compact-grid');
    if (!mainGrid && !compactGrid) return;

    try {
      await window.duburiEnsureAccessLoaded();
      const res = await fetch('/api/courses', { credentials: 'include', headers: authHeaders() });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (!res.ok || !ct.includes('application/json')) return;
      const data = await res.json();
      if (!data || !data.ok || !Array.isArray(data.courses) || !data.courses.length) return;
      cachedCoursesList = data.courses;

      const renderGrids = function () {
        const primary = cachedCoursesList.filter(c => !c.is_compact);
        const compact = cachedCoursesList.filter(c => c.is_compact);
        if (mainGrid && primary.length) {
          mainGrid.innerHTML = primary.map(c => renderCourseCardHtml(c, false)).join('');
        }
        if (compactGrid && compact.length) {
          compactGrid.innerHTML = compact.map(c => renderCourseCardHtml(c, true)).join('');
        }
      };

      renderGrids();
      window.addEventListener('duburi:access-ready', renderGrids);

      document.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-open-unlocked-course]');
        if (!btn) return;
        const cid = btn.getAttribute('data-open-unlocked-course');
        const c = cachedCoursesList.find(x => x.id === cid);
        if (c) showCourseAccessModal(c);
      });

      const params = new URLSearchParams(window.location.search);
      const openSlug = params.get('open');
      if (openSlug) {
        await window.duburiEnsureAccessLoaded();
        const c = cachedCoursesList.find(x => x.slug === openSlug || x.id === openSlug);
        if (c && (!c.access_type || c.access_type !== 'premium' || window.duburiHasAccess('course', c.id))) {
          showCourseAccessModal(c);
        }
      }
    } catch (_) {}
  }

  function renderPinnedRequestsHtml(pinnedList) {
    if (!Array.isArray(pinnedList) || !pinnedList.length) return '';
    return pinnedList.map(function (it) {
      const stCls = it.status === 'unlocked' ? 'is-unlocked' : (it.status === 'payment_submitted' ? 'is-submitted' : 'is-pending');
      const stLbl = it.status === 'unlocked' ? 'Unlocked' : (it.status === 'payment_submitted' ? 'Payment Sent' : (it.status === 'payment_sent' ? 'Awaiting Payment' : 'Requested'));
      return (
        '<span class="pinned-req-chip ' + stCls + '">' +
          (it.product_code ? '<code class="pinned-req-chip__code">' + escHtml(it.product_code) + '</code>' : '') +
          '<strong class="pinned-req-chip__title" title="' + escHtml(it.item_title) + '">' + escHtml(it.item_title) + '</strong>' +
          (it.price ? '<span class="pinned-req-chip__price">' + escHtml(it.price) + '</span>' : '') +
          '<em class="pinned-req-chip__st">' + stLbl + '</em>' +
        '</span>'
      );
    }).join('');
  }

  function initUserDashboardCommerce() {
    const dash = document.getElementById('member-dashboard');
    if (!dash) return;

    const notifsList = document.getElementById('member-notifications-list');
    const markNotifsBtn = document.getElementById('member-mark-notifs-read');
    const purchList = document.getElementById('member-purchases-list');
    const purchOvSec = document.getElementById('member-overview-purchases');
    const purchOvList = document.getElementById('member-overview-purchases-list');
    const purchNavCnt = document.getElementById('member-nav-purchases-count');

    async function loadUserNotifications(markRead) {
      if (!notifsList || !getSession()) return;
      await ensureWorkerSession();
      try {
        const res = await fetch('/api/notifications' + (markRead ? '?markRead=1' : ''), {
          credentials: 'include',
          headers: authHeaders()
        });
        const ct = (res.headers.get('Content-Type') || '').toLowerCase();
        if (!res.ok || !ct.includes('application/json')) return;
        const data = await res.json();
        if (!data || !data.ok) return;
        const list = data.notifications || [];
        if (!list.length) {
          notifsList.innerHTML = '<div class="admin-empty"><p>No notifications yet. Updates on your messages and unlocked content will appear here.</p></div>';
        } else {
          notifsList.innerHTML = list.map(function (n) {
            return (
              '<a href="' + escHtml(n.href || 'messages.html') + '" class="notif-feed-card' + (n.is_read ? '' : ' is-unread') + '">' +
                '<div class="notif-feed-card__top">' +
                  '<strong>' + escHtml(n.title) + '</strong>' +
                  '<span>' + escHtml(fmtTime(n.created_at)) + '</span>' +
                '</div>' +
                (n.body ? '<p>' + escHtml(n.body) + '</p>' : '') +
              '</a>'
            );
          }).join('');
        }
        if (markRead) refreshUnreadAndAccess();
      } catch (_) {}
    }

    async function loadUserPurchases() {
      if (!getSession()) return;
      await ensureWorkerSession();
      try {
        const res = await fetch('/api/my-access', {
          credentials: 'include',
          headers: authHeaders()
        });
        const ct = (res.headers.get('Content-Type') || '').toLowerCase();
        if (!res.ok || !ct.includes('application/json')) return;
        const data = await res.json();
        if (!data || !data.ok) return;
        const items = data.items || [];
        if (purchNavCnt) purchNavCnt.textContent = String(items.length);
        const kpiUnl = document.getElementById('mkpi-unlocked');
        if (kpiUnl) kpiUnl.textContent = String(items.length);

        const cardsHtml = items.map(function (it) {
          const isExternal = /^https?:\/\//i.test(it.open_url || '');
          return (
            '<a href="' + escHtml(it.open_url || '#') + '"' + (isExternal ? ' target="_blank" rel="noopener"' : '') + ' class="member-private-card">' +
              '<span class="member-private-card__type">' + (it.item_type === 'book' ? 'Unlocked Book' : 'Unlocked Course') + (it.product_code ? (' &middot; ' + escHtml(it.product_code)) : '') + '</span>' +
              '<strong class="member-private-card__title">' + escHtml(it.item_title) + '</strong>' +
              '<span class="member-private-card__cta">' + (it.item_type === 'book' ? 'Read Now &rarr;' : 'Open Course &rarr;') + '</span>' +
            '</a>'
          );
        }).join('');

        if (purchList) {
          purchList.innerHTML = items.length
            ? cardsHtml
            : '<div class="admin-empty" style="grid-column:1/-1;"><p>No unlocked premium courses or books yet. Explore <a href="courses.html" style="text-decoration:underline;">Courses</a> or <a href="library.html" style="text-decoration:underline;">Books</a> to get started.</p></div>';
        }
        if (purchOvSec && purchOvList) {
          purchOvSec.hidden = !items.length;
          purchOvList.innerHTML = cardsHtml;
        }
      } catch (_) {}
    }

    if (markNotifsBtn) {
      markNotifsBtn.addEventListener('click', async function () {
        await ensureWorkerSession();
        await fetch('/api/notifications/read', { method: 'POST', credentials: 'include', headers: authHeaders() }).catch(() => {});
        await loadUserNotifications(false);
        await refreshUnreadAndAccess();
        showToast('All notifications marked as read.');
      });
    }

    window.addEventListener('duburi:member-view', function (ev) {
      const v = ev && ev.detail ? ev.detail.view : '';
      if (v === 'notifications') loadUserNotifications(true);
      else if (v === 'purchases' || v === 'overview') loadUserPurchases();
    });

    if (getSession()) {
      const params = new URLSearchParams(window.location.search);
      const tab = (params.get('tab') || '').toLowerCase();
      try {
        if (sessionStorage.getItem(PENDING_ACCESS_KEY)) {
          window.location.href = 'messages.html';
          return;
        }
      } catch (_) {}

      loadUserPurchases();
      if (tab === 'notifications') loadUserNotifications(true);
    }
  }

  function initAdminCommerce() {
    const studio = document.getElementById('admin-studio');
    if (!studio) return;

    const paySetForm = document.getElementById('admin-payment-settings-form');
    const paySetInput = document.getElementById('admin-default-payment-input');
    let savedDefaultPayment = '';

    async function loadPaymentSettings() {
      if (!paySetInput || !getSession()) return;
      await ensureWorkerSession();
      try {
        const res = await fetch('/api/settings/payment', { credentials: 'include', headers: authHeaders() });
        const data = await res.json().catch(() => null);
        if (res.ok && data && data.ok) {
          savedDefaultPayment = data.default_payment_details || '';
          paySetInput.value = savedDefaultPayment;
        }
      } catch (_) {}
    }

    if (paySetForm && paySetInput) {
      paySetForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        try {
          await ensureWorkerSession();
          const res = await fetch('/api/settings/payment', {
            method: 'PUT',
            credentials: 'include',
            headers: authHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ default_payment_details: paySetInput.value.trim() })
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || 'Failed to save payment details.');
          savedDefaultPayment = data.default_payment_details || '';
          showToast('Default payment details saved!');
        } catch (err) {
          showToast(err.message || 'Could not save payment details.', true);
        }
      });
    }

    const crsListWrap = document.getElementById('admin-courses-list-wrap');
    const crsListEl = document.getElementById('admin-courses-list');
    const crsEdWrap = document.getElementById('admin-course-editor-wrap');
    const crsForm = document.getElementById('admin-course-form');
    const crsCountNav = document.getElementById('nav-count-courses');
    let adminCourses = [];

    function syncCoursePriceField() {
      const sel = document.getElementById('crs-access-type');
      const fld = document.getElementById('crs-price-field');
      if (sel && fld) fld.hidden = sel.value !== 'premium';
    }

    function syncCourseAudienceUI() {
      const gSel = document.getElementById('crs-gender');
      const lSel = document.getElementById('crs-access-level');
      const privWrap = document.getElementById('crs-private-users-wrap');
      const badge = document.getElementById('crs-access-badge');
      const isPriv = lSel && lSel.value === 'private';
      if (privWrap) privWrap.hidden = !isPriv;
      if (badge) {
        const gVal = gSel ? gSel.value : 'all';
        const gTxt = gVal === 'male' ? 'Brothers Only' : (gVal === 'female' ? 'Sisters Only' : 'Everyone');
        badge.textContent = isPriv ? ('Private · ' + gTxt) : gTxt;
      }
    }

    function openCourseEditor(c) {
      if (crsListWrap) crsListWrap.hidden = true;
      if (crsEdWrap) { crsEdWrap.hidden = false; if (typeof window.duburiAnimateIn === 'function') window.duburiAnimateIn(crsEdWrap); }
      const hd = document.getElementById('crs-editor-heading');
      const codePill = document.getElementById('crs-code-pill');
      if (hd) hd.textContent = c ? 'Edit Course' : 'Create New Course';
      if (codePill) codePill.textContent = (c && c.product_code) ? c.product_code : 'Auto Code';
      document.getElementById('crs-id').value = c ? c.id : '';
      document.getElementById('crs-slug').value = c ? c.slug : '';
      document.getElementById('crs-title').value = c ? c.title : '';
      document.getElementById('crs-bn').value = c ? (c.bn_subtitle || '') : '';
      document.getElementById('crs-access-type').value = (c && c.access_type === 'premium') ? 'premium' : 'free';
      document.getElementById('crs-price').value = c ? (c.price || '') : '';
      document.getElementById('crs-category').value = c ? (c.category || 'ready') : 'ready';
      document.getElementById('crs-status').value = (c && c.status === 'draft') ? 'draft' : 'published';
      document.getElementById('crs-badge').value = c ? (c.badge_label || 'Course Series') : 'Course Series';
      document.getElementById('crs-episodes').value = c ? (c.episodes_label || '6 Episodes') : '6 Episodes';
      document.getElementById('crs-video-count').value = c ? (c.video_count || 0) : 6;
      document.getElementById('crs-duration').value = c ? (c.duration || '') : '';
      document.getElementById('crs-instructor').value = c ? (c.instructor || 'Duburi') : 'Duburi';
      document.getElementById('crs-language').value = c ? (c.language || 'Bengali & English') : 'Bengali & English';
      document.getElementById('crs-delivery').value = c ? (c.delivery_note || 'Private Telegram Channel') : 'Private Telegram Channel';
      document.getElementById('crs-access-url').value = c ? (c.access_url || '') : '';
      document.getElementById('crs-youtube-url').value = c ? (c.preview_youtube_url || '') : '';
      document.getElementById('crs-desc').value = c ? (c.description || '') : '';
      document.getElementById('crs-details').value = c ? (c.details || '') : '';
      document.getElementById('crs-learn').value = (c && Array.isArray(c.what_you_learn)) ? c.what_you_learn.join('\n') : '';
      document.getElementById('crs-curriculum').value = (c && Array.isArray(c.curriculum)) ? c.curriculum.join('\n') : '';
      document.getElementById('crs-gender').value = c ? (c.gender_restriction || 'all') : 'all';
      document.getElementById('crs-access-level').value = c ? (c.access_level || 'public') : 'public';
      document.getElementById('crs-allowed-emails').value = (c && Array.isArray(c.allowed_users)) ? c.allowed_users.join(', ') : '';
      const cFeatTog = document.getElementById('crs-featured-toggle');
      if (cFeatTog) cFeatTog.checked = c ? (c.featured !== false) : true;
      syncCoursePriceField();
      syncCourseAudienceUI();
    }

    function showCoursesList() {
      if (crsEdWrap) crsEdWrap.hidden = true;
      if (crsListWrap) { crsListWrap.hidden = false; if (typeof window.duburiAnimateIn === 'function') window.duburiAnimateIn(crsListWrap); }
    }

    async function loadAdminCourses() {
      if (!crsListEl || !getSession()) return;
      await ensureWorkerSession();
      try {
        const res = await fetch('/api/courses?includeDrafts=1', { credentials: 'include', headers: authHeaders() });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) return;
        adminCourses = data.courses || [];
        if (crsCountNav) crsCountNav.textContent = String(adminCourses.length);
        updateHomeCoursesSummary();
        if (!adminCourses.length) {
          crsListEl.innerHTML = '<div class="admin-empty"><p>No courses yet. Click <strong>+ New Course</strong> to create one.</p></div>';
          return;
        }
        crsListEl.innerHTML = adminCourses.map(function (c) {
          const isPrem = c.access_type === 'premium';
          const isPub = c.status !== 'draft';
          return (
            '<article class="book-admin-card">' +
              '<div class="book-admin-card__thumb"><img src="' + escHtml(c.cover_url || 'assets/img/illus-course-cover.webp') + '" loading="lazy" decoding="async" alt=""></div>' +
              '<div class="book-admin-card__body">' +
                '<div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">' +
                  '<span class="eco-tag ' + (isPub ? 'eco-tag--live' : 'eco-tag--info') + '">' + (isPub ? 'Published' : 'Draft') + '</span>' +
                  (c.product_code ? '<span class="eco-tag eco-tag--info">' + escHtml(c.product_code) + '</span>' : '') +
                  (isPrem ? '<span class="eco-tag eco-tag--prem">Premium' + (c.price ? (' &middot; ' + escHtml(c.price)) : '') + '</span>' : '<span class="eco-tag eco-tag--free">Free</span>') +
                '</div>' +
                '<h3 class="book-admin-card__title">' + escHtml(c.title) + '</h3>' +
                (c.bn_subtitle ? '<p class="book-admin-card__sub">' + escHtml(c.bn_subtitle) + '</p>' : '') +
                '<div class="book-admin-card__actions">' +
                  '<button type="button" class="studio-wcard__feat-btn studio-wcard__feat-btn--sm' + (c.featured !== false ? ' is-featured' : '') + '" data-toggle-course-feat="' + escHtml(c.id) + '" title="' + (c.featured !== false ? 'Featured on Homepage (click to unfeature)' : 'Feature on Homepage') + '" aria-pressed="' + (c.featured !== false) + '">' + (c.featured !== false ? '&#9733;' : '&#9734;') + '</button>' +
                  '<button type="button" class="admin-act-btn admin-act-btn--primary" data-edit-course="' + escHtml(c.id) + '">Edit</button>' +
                  '<button type="button" class="admin-act-btn admin-act-btn--danger" data-del-course="' + escHtml(c.id) + '">Delete</button>' +
                '</div>' +
              '</div>' +
            '</article>'
          );
        }).join('');
      } catch (_) {}
    }

    // Homepage Featured Courses Stepper Controls (Desktop & Mobile — 0 hides whole section!)
    const HOME_CRS_CFG_KEY = 'duburi_home_featured_courses_v102';
    let homeCoursesCfg = { desktop: 3, mobile: 2 };
    try {
      const savedCfg = JSON.parse(localStorage.getItem(HOME_CRS_CFG_KEY) || 'null');
      if (savedCfg && typeof savedCfg === 'object') {
        if (Number.isFinite(Number(savedCfg.desktop))) homeCoursesCfg.desktop = Math.min(12, Math.max(0, Number(savedCfg.desktop)));
        if (Number.isFinite(Number(savedCfg.mobile))) homeCoursesCfg.mobile = Math.min(12, Math.max(0, Number(savedCfg.mobile)));
      }
    } catch (_) {}

    function updateHomeCoursesSummary() {
      const dIn = document.getElementById('home-courses-desktop');
      const mIn = document.getElementById('home-courses-mobile');
      const sumEl = document.getElementById('home-featured-courses-summary');
      if (dIn) dIn.value = String(homeCoursesCfg.desktop);
      if (mIn) mIn.value = String(homeCoursesCfg.mobile);
      if (sumEl) {
        const featCount = adminCourses.filter(c => c.status !== 'draft' && c.featured !== false).length;
        const dShow = Math.min(featCount, homeCoursesCfg.desktop);
        const mShow = Math.min(featCount, homeCoursesCfg.mobile);
        sumEl.textContent = featCount + ' featured ' + (featCount === 1 ? 'course' : 'courses') +
          ' · Showing ' + dShow + ' on Desktop & ' + mShow + ' on Mobile (0 hides).';
      }
    }

    async function loadHomeCoursesSettings() {
      try {
        const res = await fetch('/api/settings/home-featured-courses', { headers: { 'Accept': 'application/json' } });
        const data = await res.json().catch(() => null);
        if (res.ok && data && data.ok) {
          homeCoursesCfg.desktop = Math.min(12, Math.max(0, Number(data.desktop) || 0));
          homeCoursesCfg.mobile = Math.min(12, Math.max(0, Number(data.mobile) || 0));
          try { localStorage.setItem(HOME_CRS_CFG_KEY, JSON.stringify(homeCoursesCfg)); } catch (_) {}
          updateHomeCoursesSummary();
        }
      } catch (_) {}
    }

    async function saveHomeCoursesSettings(nextD, nextM) {
      homeCoursesCfg.desktop = Math.min(12, Math.max(0, parseInt(nextD, 10) || 0));
      homeCoursesCfg.mobile = Math.min(12, Math.max(0, parseInt(nextM, 10) || 0));
      try { localStorage.setItem(HOME_CRS_CFG_KEY, JSON.stringify(homeCoursesCfg)); } catch (_) {}
      updateHomeCoursesSummary();
      try {
        await ensureWorkerSession();
        await fetch('/api/settings/home-featured-courses', {
          method: 'PUT',
          credentials: 'include',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(homeCoursesCfg)
        });
        showToast('Homepage Featured Courses updated (' + homeCoursesCfg.desktop + ' Desktop / ' + homeCoursesCfg.mobile + ' Mobile).');
      } catch (_) {}
    }

    document.getElementById('home-courses-desk-dec')?.addEventListener('click', function () { saveHomeCoursesSettings(homeCoursesCfg.desktop - 1, homeCoursesCfg.mobile); });
    document.getElementById('home-courses-desk-inc')?.addEventListener('click', function () { saveHomeCoursesSettings(homeCoursesCfg.desktop + 1, homeCoursesCfg.mobile); });
    document.getElementById('home-courses-mob-dec')?.addEventListener('click', function () { saveHomeCoursesSettings(homeCoursesCfg.desktop, homeCoursesCfg.mobile - 1); });
    document.getElementById('home-courses-mob-inc')?.addEventListener('click', function () { saveHomeCoursesSettings(homeCoursesCfg.desktop, homeCoursesCfg.mobile + 1); });
    document.getElementById('home-courses-desktop')?.addEventListener('change', function (e) { saveHomeCoursesSettings(e.target.value, homeCoursesCfg.mobile); });
    document.getElementById('home-courses-mobile')?.addEventListener('change', function (e) { saveHomeCoursesSettings(homeCoursesCfg.desktop, e.target.value); });

    document.getElementById('admin-new-course-btn')?.addEventListener('click', function () { openCourseEditor(null); });
    document.getElementById('crs-cancel-btn')?.addEventListener('click', showCoursesList);
    document.getElementById('crs-access-type')?.addEventListener('change', syncCoursePriceField);
    document.getElementById('crs-gender')?.addEventListener('change', syncCourseAudienceUI);
    document.getElementById('crs-access-level')?.addEventListener('change', syncCourseAudienceUI);

    if (crsListEl) {
      crsListEl.addEventListener('click', async function (e) {
        const featBtn = e.target.closest('[data-toggle-course-feat]');
        if (featBtn) {
          const cid = featBtn.getAttribute('data-toggle-course-feat');
          const c = adminCourses.find(x => x.id === cid);
          if (!c) return;
          const nextFeat = !(c.featured !== false);
          try {
            await ensureWorkerSession();
            const res = await fetch('/api/courses/' + encodeURIComponent(cid), {
              method: 'PUT',
              credentials: 'include',
              headers: authHeaders({ 'Content-Type': 'application/json' }),
              body: JSON.stringify({ featured: nextFeat })
            });
            const d = await res.json().catch(() => null);
            if (!res.ok || !d || !d.ok) throw new Error((d && d.error) || 'Update failed.');
            showToast(nextFeat ? 'Course featured on Homepage!' : 'Removed course from Homepage featured list.');
            await loadAdminCourses();
            updateHomeCoursesSummary();
          } catch (err) {
            showToast(err.message || 'Could not update featured state.', true);
          }
          return;
        }
        const edBtn = e.target.closest('[data-edit-course]');
        if (edBtn) {
          const c = adminCourses.find(x => x.id === edBtn.getAttribute('data-edit-course'));
          if (c) openCourseEditor(c);
          return;
        }
        const delBtn = e.target.closest('[data-del-course]');
        if (delBtn) {
          const cid = delBtn.getAttribute('data-del-course');
          if (!confirm('Delete this course permanently?')) return;
          try {
            await ensureWorkerSession();
            const res = await fetch('/api/courses/' + encodeURIComponent(cid), {
              method: 'DELETE',
              credentials: 'include',
              headers: authHeaders()
            });
            const data = await res.json().catch(() => null);
            if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || 'Delete failed.');
            showToast('Course deleted.');
            await loadAdminCourses();
          } catch (err) {
            showToast(err.message || 'Could not delete course.', true);
          }
        }
      });
    }

    if (crsForm) {
      crsForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const cid = document.getElementById('crs-id').value.trim();
        const cat = document.getElementById('crs-category').value;
        const payload = {
          id: cid || undefined,
          slug: document.getElementById('crs-slug').value.trim() || undefined,
          title: document.getElementById('crs-title').value.trim(),
          bn_subtitle: document.getElementById('crs-bn').value.trim(),
          access_type: document.getElementById('crs-access-type').value === 'premium' ? 'premium' : 'free',
          price: document.getElementById('crs-access-type').value === 'premium' ? document.getElementById('crs-price').value.trim() : '',
          category: cat,
          featured: document.getElementById('crs-featured-toggle') ? Boolean(document.getElementById('crs-featured-toggle').checked) : true,
          is_compact: cat.includes('masterclass'),
          status: document.getElementById('crs-status').value,
          badge_label: document.getElementById('crs-badge').value.trim(),
          episodes_label: document.getElementById('crs-episodes').value.trim(),
          video_count: parseInt(document.getElementById('crs-video-count').value, 10) || 0,
          duration: document.getElementById('crs-duration').value.trim(),
          instructor: document.getElementById('crs-instructor').value.trim() || 'Duburi',
          language: document.getElementById('crs-language').value.trim() || 'Bengali & English',
          delivery_note: document.getElementById('crs-delivery').value.trim(),
          access_url: document.getElementById('crs-access-url').value.trim(),
          preview_youtube_url: document.getElementById('crs-youtube-url').value.trim(),
          description: document.getElementById('crs-desc').value.trim(),
          details: document.getElementById('crs-details').value.trim(),
          what_you_learn: document.getElementById('crs-learn').value.split(/\n+/).map(s => s.trim()).filter(Boolean),
          curriculum: document.getElementById('crs-curriculum').value.split(/\n+/).map(s => s.trim()).filter(Boolean),
          gender_restriction: document.getElementById('crs-gender').value || 'all',
          access_level: document.getElementById('crs-access-level').value === 'private' ? 'private' : 'public',
          allowed_users: document.getElementById('crs-allowed-emails').value.split(/[\n,;]+/).map(s => s.trim().toLowerCase()).filter(Boolean)
        };
        try {
          await ensureWorkerSession();
          const url = cid ? ('/api/courses/' + encodeURIComponent(cid)) : '/api/courses';
          const res = await fetch(url, {
            method: cid ? 'PUT' : 'POST',
            credentials: 'include',
            headers: authHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify(payload)
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || 'Could not save course.');
          showToast('Course saved (' + (data.course.product_code || 'OK') + ')!');
          showCoursesList();
          await loadAdminCourses();
        } catch (err) {
          showToast(err.message || 'Could not save course.', true);
        }
      });
    }

    const threadsListEl = document.getElementById('admin-msg-threads-list');
    const searchInputEl = document.getElementById('admin-msg-search');
    const totalPillEl = document.getElementById('admin-inbox-total-pill');
    const emptyStateEl = document.getElementById('admin-msg-empty-state');
    const activeWrapEl = document.getElementById('admin-msg-active-wrap');
    const chatAvatarEl = document.getElementById('admin-chat-user-avatar');
    const chatNameEl = document.getElementById('admin-chat-user-name');
    const chatEmailEl = document.getElementById('admin-chat-user-email');
    const pinWrapEl = document.getElementById('admin-pinned-requests');
    const pinListEl = document.getElementById('admin-pinned-requests-list');
    const chatLogEl = document.getElementById('admin-chat-messages');
    const replyFormEl = document.getElementById('admin-chat-reply-form');
    const replyInputEl = document.getElementById('admin-chat-reply-input');
    const replySendBtn = document.getElementById('admin-chat-send-btn');

    const payModalEl = document.getElementById('admin-payment-modal');
    const payTagsEl = document.getElementById('pay-comp-tags');
    const payCountPill = document.getElementById('pay-comp-count-pill');
    const paySearchEl = document.getElementById('pay-comp-search');
    const payResultsEl = document.getElementById('pay-comp-results');
    const payTotalEl = document.getElementById('pay-comp-total');
    const payNoteEl = document.getElementById('pay-comp-note');
    const payInstrEl = document.getElementById('pay-comp-instructions');

    const ADM_READ_TICKS = '<svg class="msg-read-ticks" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 6 9 17 4 12"/><polyline points="22 10 13 21 11 19"/></svg>';

    let adminThreads = [];
    let activeThreadUserId = '';
    let activePinnedRequests = [];
    let premiumCatalog = [];
    let composerItems = [];
    let adminSearchTerm = '';

    async function loadPremiumCatalog() {
      try {
        const res = await fetch('/api/catalog/premium', { headers: { 'Accept': 'application/json' } });
        const data = await res.json().catch(() => null);
        if (res.ok && data && data.ok && Array.isArray(data.items)) {
          premiumCatalog = data.items;
        }
      } catch (_) {}
    }

    function renderThreadsList() {
      if (!threadsListEl) return;
      const q = adminSearchTerm.trim().toLowerCase();
      const filtered = adminThreads.filter(function (t) {
        if (!q) return true;
        return String(t.user_name || '').toLowerCase().includes(q) || String(t.user_email || '').toLowerCase().includes(q);
      });
      if (totalPillEl) totalPillEl.textContent = String(filtered.length);
      if (!filtered.length) {
        threadsListEl.innerHTML = '<div class="msg-empty-hint">' + (adminThreads.length ? 'No matching people.' : 'No user conversations yet.') + '</div>';
        return;
      }
      threadsListEl.innerHTML = filtered.map(function (t) {
        const isAct = t.user_id === activeThreadUserId;
        const isGuestT = Boolean(t.is_guest) || String(t.user_id || '').startsWith('guest:');
        const nm = t.user_name || (isGuestT ? 'Guest User' : (t.user_email || 'Member'));
        const ini = isGuestT ? 'G' : (nm.charAt(0) || 'M').toUpperCase();
        const guestBadge = isGuestT ? ' <span class="msg-guest-tag">Guest</span>' : '';
        return (
          '<button type="button" class="msg-person-row' + (isAct ? ' is-active' : '') + (t.unread_count > 0 ? ' is-unread' : '') + '" data-open-thread="' + escHtml(t.user_id) + '">' +
            '<span class="msg-person-row__av' + (isGuestT ? ' is-guest' : '') + '" aria-hidden="true">' + escHtml(ini) + '</span>' +
            '<span class="msg-person-row__mid">' +
              '<strong class="msg-person-row__name">' + escHtml(nm) + guestBadge + '</strong>' +
              '<span class="msg-person-row__prev">' + escHtml(t.last_message || '') + '</span>' +
            '</span>' +
            '<span class="msg-person-row__right">' +
              '<span class="msg-person-row__time">' + escHtml(fmtChatStamp(t.last_at)) + '</span>' +
              (t.unread_count > 0
                ? '<span class="msg-person-row__badge">' + t.unread_count + '</span>'
                : ADM_READ_TICKS) +
            '</span>' +
          '</button>'
        );
      }).join('');
    }

    async function loadAdminThreads(autoSelectUid) {
      if (!threadsListEl || !getSession()) return;
      await ensureWorkerSession();
      try {
        const res = await fetch('/api/messages/threads', { credentials: 'include', headers: authHeaders() });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) return;
        adminThreads = data.threads || [];
        if (data.default_payment_details) savedDefaultPayment = data.default_payment_details;
        renderThreadsList();

        const pick = autoSelectUid || activeThreadUserId || (adminThreads[0] ? adminThreads[0].user_id : '');
        if (pick) {
          await openAdminThread(pick);
        } else {
          if (emptyStateEl) emptyStateEl.hidden = false;
          if (activeWrapEl) activeWrapEl.hidden = true;
        }
        refreshUnreadAndAccess();
      } catch (_) {}
    }

    async function openAdminThread(userId) {
      activeThreadUserId = userId;
      renderThreadsList();
      if (emptyStateEl) emptyStateEl.hidden = true;
      if (activeWrapEl) activeWrapEl.hidden = false;

      const t = adminThreads.find(x => x.user_id === userId);
      const isGuestT = Boolean((t && t.is_guest) || String(userId || '').startsWith('guest:'));
      const nm = (t && t.user_name) || (isGuestT ? 'Guest User' : userId);
      if (chatAvatarEl) chatAvatarEl.textContent = isGuestT ? 'G' : (nm.charAt(0) || 'M').toUpperCase();
      if (chatNameEl) chatNameEl.innerHTML = escHtml(nm) + (isGuestT ? ' <span class="msg-guest-tag">Guest</span>' : '');
      if (chatEmailEl) chatEmailEl.textContent = isGuestT ? ((t && t.user_email) ? t.user_email : 'Guest visitor via Contact Us') : ((t && t.user_email) || userId);

      await ensureWorkerSession();
      try {
        const res = await fetch('/api/messages?user_id=' + encodeURIComponent(userId) + '&markRead=1', {
          credentials: 'include',
          headers: authHeaders()
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) return;
        if (data.default_payment_details) savedDefaultPayment = data.default_payment_details;
        activePinnedRequests = data.pinned_requests || [];
        if (pinWrapEl && pinListEl) {
          pinWrapEl.hidden = !activePinnedRequests.length;
          pinListEl.innerHTML = renderPinnedRequestsHtml(activePinnedRequests);
        }
        const msgs = data.messages || [];
        if (chatLogEl) {
          chatLogEl.innerHTML = msgs.length
            ? msgs.map(m => renderCleanChatMessageHtml(m, true)).join('')
            : '<div class="msg-empty-hint">No messages in this conversation yet.</div>';
          chatLogEl.scrollTop = chatLogEl.scrollHeight;
        }
        if (t) t.unread_count = 0;
        renderThreadsList();
        refreshUnreadAndAccess();
      } catch (_) {}
    }

    window.duburiOpenAdminThread = openAdminThread;

    searchInputEl?.addEventListener('input', function (e) {
      adminSearchTerm = e.target.value || '';
      renderThreadsList();
    });

    threadsListEl?.addEventListener('click', function (e) {
      const row = e.target.closest('[data-open-thread]');
      if (!row) return;
      openAdminThread(row.getAttribute('data-open-thread'));
    });

    document.getElementById('admin-msg-refresh-btn')?.addEventListener('click', function () {
      loadAdminThreads(activeThreadUserId);
    });

    // Auto-resize & Enter-to-send on Admin text-only composer
    if (replyInputEl) {
      replyInputEl.addEventListener('input', function () {
        replyInputEl.style.height = 'auto';
        replyInputEl.style.height = Math.min(120, replyInputEl.scrollHeight) + 'px';
      });
      replyInputEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          replyFormEl?.requestSubmit();
        }
      });
    }

    if (replyFormEl && replyInputEl) {
      replyFormEl.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (!activeThreadUserId) return;
        const txt = replyInputEl.value.trim();
        if (!txt) return;
        if (replySendBtn) replySendBtn.disabled = true;
        try {
          await ensureWorkerSession();
          const res = await fetch('/api/messages', {
            method: 'POST',
            credentials: 'include',
            headers: authHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({
              user_id: activeThreadUserId,
              as_admin: true,
              message_type: 'text',
              body: txt
            })
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || 'Reply failed.');
          replyInputEl.value = '';
          replyInputEl.style.height = 'auto';
          await openAdminThread(activeThreadUserId);
          await loadAdminThreads(activeThreadUserId);
        } catch (err) {
          showToast(err.message || 'Could not send reply.', true);
        } finally {
          if (replySendBtn) replySendBtn.disabled = false;
        }
      });
    }

    chatLogEl?.addEventListener('click', async function (e) {
      const appBtn = e.target.closest('[data-admin-approve-pay]');
      if (appBtn) {
        const msgId = appBtn.getAttribute('data-admin-approve-pay');
        appBtn.disabled = true;
        appBtn.textContent = 'Granting...';
        try {
          await ensureWorkerSession();
          const res = await fetch('/api/messages/' + encodeURIComponent(msgId) + '/approve', {
            method: 'POST',
            credentials: 'include',
            headers: authHeaders({ 'Content-Type': 'application/json' })
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || 'Approval failed.');
          showToast('Access granted and unlocked in D1!');
          await openAdminThread(activeThreadUserId);
          await loadAdminThreads(activeThreadUserId);
        } catch (err) {
          showToast(err.message || 'Could not grant access.', true);
          appBtn.disabled = false;
          appBtn.textContent = 'Grant Access';
        }
        return;
      }

      const decBtn = e.target.closest('[data-admin-decline-pay]');
      if (decBtn) {
        const msgId = decBtn.getAttribute('data-admin-decline-pay');
        const reason = prompt('Optional reason / note for declining (the user\'s 3-field form will automatically re-open):', '');
        if (reason === null) return;
        decBtn.disabled = true;
        try {
          await ensureWorkerSession();
          const res = await fetch('/api/messages/' + encodeURIComponent(msgId) + '/decline', {
            method: 'POST',
            credentials: 'include',
            headers: authHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ reason: reason.trim() })
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || 'Decline failed.');
          showToast('Payment declined and user\'s form re-opened.');
          await openAdminThread(activeThreadUserId);
          await loadAdminThreads(activeThreadUserId);
        } catch (err) {
          showToast(err.message || 'Could not decline payment.', true);
          decBtn.disabled = false;
        }
      }
    });

    function renderComposerTags() {
      if (!payTagsEl) return;
      if (payCountPill) payCountPill.textContent = composerItems.length + (composerItems.length === 1 ? ' item' : ' items');
      if (!composerItems.length) {
        payTagsEl.innerHTML = '<span class="upload-note" style="margin:0;">No items attached yet. Search below by name or product code (e.g., CRS-01, BK-01).</span>';
      } else {
        payTagsEl.innerHTML = composerItems.map(function (it, idx) {
          return (
            '<div class="pay-comp-tag">' +
              (it.product_code ? '<code class="pay-comp-tag__code">' + escHtml(it.product_code) + '</code>' : '<span class="pay-comp-tag__code">ITEM</span>') +
              '<span class="pay-comp-tag__text">' + escHtml(it.item_title) + '</span>' +
              (it.price ? '<strong class="pay-comp-tag__price">' + escHtml(it.price) + '</strong>' : '<span class="pay-comp-tag__price"></span>') +
              '<button type="button" class="pay-comp-tag__rm" data-remove-comp-tag="' + idx + '" aria-label="Remove item">&times;</button>' +
            '</div>'
          );
        }).join('');
      }
      if (payTotalEl) payTotalEl.value = computeAutoTotal(composerItems);
    }

    function renderComposerSearchResults(query) {
      if (!payResultsEl) return;
      const q = String(query || '').trim().toLowerCase();
      const attachedSet = new Set(composerItems.map(i => i.item_type + ':' + i.item_id));
      const matches = premiumCatalog.filter(function (it) {
        if (attachedSet.has(it.item_type + ':' + it.item_id)) return false;
        if (!q) return true;
        return (
          String(it.item_title || '').toLowerCase().includes(q) ||
          String(it.product_code || '').toLowerCase().includes(q) ||
          String(it.item_type || '').toLowerCase().includes(q)
        );
      }).slice(0, 8);

      payResultsEl.innerHTML = matches.length
        ? matches.map(function (it) {
            return (
              '<button type="button" class="pay-comp-res-item" data-pick-comp-item="' + escHtml(it.item_type + ':' + it.item_id) + '">' +
                '<span>' +
                  (it.product_code ? '<code>' + escHtml(it.product_code) + '</code> ' : '') +
                  '<strong>' + escHtml(it.item_title) + '</strong>' +
                  ' <em>(' + (it.item_type === 'book' ? 'Book' : 'Course') + ')</em>' +
                '</span>' +
                '<span class="prem-price">' + escHtml(it.price || 'Premium') + '</span>' +
              '</button>'
            );
          }).join('')
        : '<div class="pay-comp-res-empty">No matching premium courses or books found.</div>';
      payResultsEl.hidden = false;
    }

    document.getElementById('admin-open-payment-composer')?.addEventListener('click', async function () {
      if (!activeThreadUserId || !payModalEl) return;
      await loadPremiumCatalog();
      composerItems = activePinnedRequests
        .filter(r => r.status !== 'unlocked')
        .map(r => Object.assign({}, r));
      renderComposerTags();
      if (paySearchEl) paySearchEl.value = '';
      if (payResultsEl) payResultsEl.hidden = true;
      if (payNoteEl) payNoteEl.value = '';
      if (payInstrEl) payInstrEl.value = savedDefaultPayment || '';
      if (typeof window.duburiOpenModal === 'function') window.duburiOpenModal(payModalEl);
      else payModalEl.hidden = false;
      if (paySearchEl) paySearchEl.focus();
    });

    payTagsEl?.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-remove-comp-tag]');
      if (!btn) return;
      const idx = parseInt(btn.getAttribute('data-remove-comp-tag'), 10);
      if (Number.isFinite(idx)) {
        composerItems.splice(idx, 1);
        renderComposerTags();
      }
    });

    if (paySearchEl && payResultsEl) {
      paySearchEl.addEventListener('focus', function () { renderComposerSearchResults(paySearchEl.value); });
      paySearchEl.addEventListener('input', function () { renderComposerSearchResults(paySearchEl.value); });
      payResultsEl.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-pick-comp-item]');
        if (!btn) return;
        const key = btn.getAttribute('data-pick-comp-item');
        const found = premiumCatalog.find(it => (it.item_type + ':' + it.item_id) === key);
        if (found) {
          composerItems.push(Object.assign({}, found));
          renderComposerTags();
          paySearchEl.value = '';
          payResultsEl.hidden = true;
        }
      });
      document.addEventListener('click', function (e) {
        if (!paySearchEl.contains(e.target) && !payResultsEl.contains(e.target)) {
          payResultsEl.hidden = true;
        }
      });
    }

    const closeAdminPayModal = function () {
      if (!payModalEl) return;
      if (typeof window.duburiCloseModal === 'function') window.duburiCloseModal(payModalEl);
      else payModalEl.hidden = true;
    };
    document.getElementById('pay-comp-cancel')?.addEventListener('click', closeAdminPayModal);
    document.getElementById('pay-comp-close-x')?.addEventListener('click', closeAdminPayModal);
    payModalEl?.addEventListener('click', function (e) { if (e.target === payModalEl) closeAdminPayModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && payModalEl && !payModalEl.hidden) closeAdminPayModal(); });

    document.getElementById('pay-comp-send')?.addEventListener('click', async function () {
      if (!activeThreadUserId) return;
      if (!composerItems.length) {
        showToast('Attach at least one Premium Course or Book first.', true);
        return;
      }
      const sendBtn = document.getElementById('pay-comp-send');
      if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = 'Sending...'; }
      try {
        await ensureWorkerSession();
        const res = await fetch('/api/messages', {
          method: 'POST',
          credentials: 'include',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            user_id: activeThreadUserId,
            as_admin: true,
            message_type: 'payment_form',
            body: (payNoteEl && payNoteEl.value.trim()) || 'Here are your payment details. Please submit the form below once completed.',
            payload: {
              items: composerItems,
              total_amount: (payTotalEl && payTotalEl.value.trim()) || '',
              payment_instructions: (payInstrEl && payInstrEl.value.trim()) || savedDefaultPayment || ''
            }
          })
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || 'Failed to send payment form.');
        closeAdminPayModal();
        showToast('Payment option & 3-field form sent to user!');
        await openAdminThread(activeThreadUserId);
        await loadAdminThreads(activeThreadUserId);
      } catch (err) {
        showToast(err.message || 'Could not send payment option.', true);
      } finally {
        if (sendBtn) { sendBtn.disabled = false; sendBtn.innerHTML = 'Send Payment Form &rarr;'; }
      }
    });

    window.addEventListener('duburi:admin-view', function (ev) {
      const v = ev && ev.detail ? ev.detail.view : '';
      if (v === 'courses') { loadAdminCourses(); loadHomeCoursesSettings(); }
      else if (v === 'messages') { loadAdminThreads(); loadPremiumCatalog(); }
      else if (v === 'settings') loadPaymentSettings();
    });

    if (getSession()) {
      const params = new URLSearchParams(window.location.search);
      const reqView = (params.get('view') || '').toLowerCase();
      if (reqView === 'courses') {
        loadAdminCourses();
        loadHomeCoursesSettings();
      } else if (reqView === 'settings') {
        loadPaymentSettings();
      } else if (reqView === 'messages') {
        const reqUser = (params.get('user') || '').trim().toLowerCase();
        loadAdminThreads(reqUser);
        loadPremiumCatalog();
      }
    }
  }


  // =========================================================================
  // 7. STANDALONE FULL-VIEWPORT MESSAGES APP (messages.html)
  //    Faithful to Reference UI in Duburi Deep-Ocean & Burnt-Coral Palette
  // =========================================================================
  function fmtChatStamp(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      const now = new Date();
      const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
      const yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
      const isYest = d.getFullYear() === yest.getFullYear() && d.getMonth() === yest.getMonth() && d.getDate() === yest.getDate();
      const timeStr = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }).toLowerCase().replace(/\s+/g, '');
      if (sameDay) return 'Today, ' + timeStr;
      if (isYest) return 'Yesterday, ' + timeStr;
      return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) + ', ' + timeStr;
    } catch (_) {
      return '';
    }
  }

  function renderCleanChatMessageHtml(m, isAdminView) {
    const isMine = isAdminView ? (m.sender_role === 'admin') : (m.sender_role === 'user');
    const p = (m.payload && typeof m.payload === 'object') ? m.payload : {};
    const items = Array.isArray(p.items) ? p.items : [];
    const stamp = fmtChatStamp(m.created_at);

    // Pure text message -> faithful pill bubble with corner accent dot & timestamp below!
    if (m.message_type === 'text' || !m.message_type) {
      return (
        '<div class="mchat-row ' + (isMine ? 'is-mine' : 'is-other') + '">' +
          '<div class="mchat-bubble-wrap">' +
            '<div class="mchat-pill ' + (isMine ? 'mchat-pill--mine' : 'mchat-pill--other') + '">' +
              escHtml(m.body).replace(/\n/g, '<br>') +
            '</div>' +
            '<span class="mchat-dot ' + (isMine ? 'mchat-dot--mine' : 'mchat-dot--other') + '" aria-hidden="true"></span>' +
          '</div>' +
          '<span class="mchat-time">' + escHtml(stamp) + '</span>' +
        '</div>'
      );
    }

    // Structured cards (Access Request, 3-Field Payment Form, Payment Submitted, Access Granted, Access Declined)
    const itemsTagsHtml = items.length
      ? '<div class="chat-item-tags">' + items.map(function (it) {
          return '<span class="chat-item-tag">' +
            (it.product_code ? '<code class="chat-item-tag__code">' + escHtml(it.product_code) + '</code>' : '') +
            '<span class="chat-item-tag__title">' + escHtml(it.item_title) + '</span>' +
            (it.price ? ('<strong class="chat-item-tag__price">' + escHtml(it.price) + '</strong>') : '') +
          '</span>';
        }).join('') + '</div>'
      : '';

    let cardHtml = '';
    if (m.message_type === 'access_request') {
      cardHtml =
        '<div class="mchat-card mchat-card--request">' +
          '<div class="mchat-card__title">Access request</div>' +
          itemsTagsHtml +
          (m.body ? '<p class="mchat-card__body">' + escHtml(m.body).replace(/\n/g, '<br>') + '</p>' : '') +
        '</div>';
    } else if (m.message_type === 'payment_form') {
      const fStatus = p.form_status || 'open';
      const isLocked = fStatus === 'submitted' || fStatus === 'approved';
      cardHtml =
        '<div class="mchat-card mchat-card--payment">' +
          '<div class="mchat-card__head">' +
            '<span class="mchat-card__title">Payment details</span>' +
            (p.total_amount ? '<strong class="chat-card__total">' + escHtml(p.total_amount) + '</strong>' : '') +
          '</div>' +
          itemsTagsHtml +
          (m.body ? '<p class="mchat-card__body">' + escHtml(m.body).replace(/\n/g, '<br>') + '</p>' : '') +
          (p.payment_instructions
            ? '<div class="chat-pay-instructions">' + escHtml(p.payment_instructions).replace(/\n/g, '<br>') + '</div>'
            : '') +
          (isAdminView
            ? '<div class="chat-card__status">Form status: <strong>' + escHtml(fStatus) + '</strong></div>'
            : (isLocked
                ? '<div class="chat-card__status is-locked">' + (fStatus === 'approved' ? '&#10003; Payment approved &amp; access unlocked' : '&#10003; Payment details submitted — awaiting verification') + '</div>'
                : '<form class="chat-pay-form" data-pay-form-id="' + escHtml(m.id) + '">' +
                    (p.decline_reason ? '<div class="chat-pay-reopen-note">Form re-opened: ' + escHtml(p.decline_reason) + '</div>' : '') +
                    '<div class="field">' +
                      '<label>Email <span class="studio-subpanel__opt">(Optional)</span></label>' +
                      '<input type="email" name="payer_email" value="' + escHtml(p.payer_email || '') + '" placeholder="your@email.com (optional)">' +
                    '</div>' +
                    '<div class="field">' +
                      '<label>Payment Number / Bank Account <span style="color:#CC470A;">*</span></label>' +
                      '<input type="text" name="payer_number" required value="' + escHtml(p.payer_number || '') + '" placeholder="e.g., 017XXXXXXXX or Bank Account No.">' +
                    '</div>' +
                    '<div class="field">' +
                      '<label>Transaction ID (TrxID) / Other Info <span style="color:#CC470A;">*</span></label>' +
                      '<input type="text" name="trx_id" required value="' + escHtml(p.trx_id || '') + '" placeholder="e.g., TrxID ABC123XYZ">' +
                    '</div>' +
                    '<button type="submit" class="btn btn--coral btn--sm">Submit Payment Details &rarr;</button>' +
                  '</form>')) +
        '</div>';
    } else if (m.message_type === 'payment_submitted') {
      const fStatus = p.form_status || 'submitted';
      cardHtml =
        '<div class="mchat-card mchat-card--submitted">' +
          '<div class="mchat-card__head">' +
            '<span class="mchat-card__title">Payment submitted</span>' +
            (p.total_amount ? '<strong class="chat-card__total">' + escHtml(p.total_amount) + '</strong>' : '') +
          '</div>' +
          itemsTagsHtml +
          '<div class="chat-pay-summary">' +
            (p.payer_email ? '<div><span>Email:</span> <strong>' + escHtml(p.payer_email) + '</strong></div>' : '') +
            '<div><span>Payment Number / Account:</span> <strong>' + escHtml(p.payer_number || '—') + '</strong></div>' +
            '<div><span>TrxID / Info:</span> <strong>' + escHtml(p.trx_id || '—') + '</strong></div>' +
          '</div>' +
          (fStatus === 'approved'
            ? '<div class="chat-card__status is-approved">&#10003; Approved &amp; access granted</div>'
            : (fStatus === 'declined'
                ? '<div class="chat-card__status is-declined">Declined' + (p.decline_reason ? (': ' + escHtml(p.decline_reason)) : '') + ' (Form re-opened)</div>'
                : (isAdminView
                    ? '<div class="chat-admin-decision">' +
                        '<button type="button" class="btn btn--coral btn--sm" data-admin-approve-pay="' + escHtml(m.id) + '">Grant Access</button>' +
                        '<button type="button" class="studio-btn studio-btn--subtle" data-admin-decline-pay="' + escHtml(m.id) + '">Decline Access</button>' +
                      '</div>'
                    : '<div class="chat-card__status">Waiting for Admin verification...</div>'))) +
        '</div>';
    } else if (m.message_type === 'access_granted') {
      cardHtml =
        '<div class="mchat-card mchat-card--granted">' +
          '<div class="mchat-card__title">&#10003; Access granted</div>' +
          '<p class="mchat-card__body" style="font-weight:600;">' + escHtml(m.body) + '</p>' +
          (items.length
            ? '<div class="chat-open-links">' + items.map(function (it) {
                const url = it.open_url || (it.item_type === 'book' ? 'library.html' : 'courses.html');
                return '<a href="' + escHtml(url) + '" class="btn btn--coral btn--sm">Open Now: ' + escHtml(it.item_title) + ' &rarr;</a>';
              }).join('') + '</div>'
            : '') +
        '</div>';
    } else if (m.message_type === 'access_declined') {
      cardHtml =
        '<div class="mchat-card mchat-card--declined">' +
          '<div class="mchat-card__title">Payment update needed</div>' +
          '<p class="mchat-card__body">' + escHtml(m.body) + '</p>' +
        '</div>';
    }

    return (
      '<div class="mchat-row ' + (isMine ? 'is-mine' : 'is-other') + '">' +
        cardHtml +
        '<span class="mchat-time">' + escHtml(stamp) + '</span>' +
      '</div>'
    );
  }

  function initStandaloneMessagesApp() {
    const frame = document.getElementById('msg-app-frame');
    const guestGate = document.getElementById('msg-app-guest-gate');
    if (!frame) return;

    const sess = getSession();
    const guestTok = !sess ? getStoredGuestToken() : '';
    const isGuestSession = !sess && Boolean(guestTok);
    if (!sess && !isGuestSession) {
      if (guestGate) guestGate.hidden = false;
      frame.hidden = true;
      return;
    }

    if (guestGate) guestGate.hidden = true;
    frame.hidden = false;

    const role = sess ? String(sess.role || 'user').toLowerCase() : 'guest';
    const isAdmin = role === 'admin' || role === 'moderator';
    if (isAdmin && window.innerWidth >= 1024) {
      const up = new URLSearchParams(window.location.search).get('user');
      window.location.replace('admin.html?view=messages' + (up ? ('&user=' + encodeURIComponent(up)) : ''));
      return;
    }
    frame.classList.toggle('is-admin-mode', isAdmin);
    frame.classList.toggle('is-user-mode', !isAdmin);

    // Wire Left Icon Rail (Desktop)
    const railAv = document.getElementById('msg-rail-avatar');
    const railDash = document.getElementById('msg-rail-dash');
    const railNotifs = document.getElementById('msg-rail-notifs');
    const railSettings = document.getElementById('msg-rail-settings');
    const railSignout = document.getElementById('msg-rail-signout');
    const railNotifDot = document.getElementById('msg-rail-notif-dot');

    const dispName = sess ? String(sess.name || sess.email || 'D').trim() : 'Guest';
    if (railAv) {
      if (isAdmin) {
        railAv.innerHTML = '<svg viewBox="0 0 32 32" fill="none" style="width:24px;height:24px;"><circle cx="16" cy="10.2" r="4.2" fill="#CC470A"/><path d="M5 20.4C9 17.4 12.5 17.4 16 20.4C19.5 23.4 23 23.4 27 20.4" stroke="#8CE2EC" stroke-width="2.4" stroke-linecap="round"/><path d="M8 25.4C10.8 23.4 13.4 23.4 16 25.4C18.6 27.4 21.2 27.4 24 25.4" stroke="#42B2C8" stroke-width="2" stroke-linecap="round"/></svg>';
      } else {
        railAv.textContent = (dispName.charAt(0) || 'M').toUpperCase();
      }
    }
    if (railDash) railDash.href = isAdmin ? 'admin.html' : 'account.html';
    if (railNotifs) railNotifs.href = isAdmin ? 'admin.html?view=notifications' : 'account.html?tab=notifications';
    if (railSettings) railSettings.href = isAdmin ? 'admin.html?view=settings' : 'account.html?tab=profile';

    if (railSignout) {
      railSignout.addEventListener('click', function () {
        localStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(LEGACY_SESS_KEY);
        localStorage.removeItem(WORKER_SESS_KEY);
        try { fetch('/api/auth/session', { method: 'DELETE', credentials: 'include' }).catch(function () {}); } catch (_) {}
        window.location.href = 'index.html';
      });
    }

    function syncRailNotifBadge() {
      const st = window.duburiUnreadState || {};
      const n = Number(st.unread_notifications) || 0;
      if (railNotifDot) {
        railNotifDot.textContent = n > 99 ? '99+' : String(n);
        railNotifDot.hidden = n <= 0;
      }
    }
    window.addEventListener('duburi:access-ready', syncRailNotifBadge);

    const peopleCol = document.getElementById('msg-people-col');
    const mobPeopleBar = document.getElementById('msg-mob-people-bar');
    const mobPeopleChips = document.getElementById('msg-mob-people-chips');
    const peopleSearchIn = document.getElementById('msg-people-search');
    const mobSearchIn = document.getElementById('msg-mob-search');
    const peopleListEl = document.getElementById('msg-people-list');
    const peopleCountEl = document.getElementById('msg-people-count');

    const chatPlaceholder = document.getElementById('msg-chat-placeholder');
    const chatActive = document.getElementById('msg-chat-active');
    const chatAvatar = document.getElementById('msg-chat-avatar');
    const chatName = document.getElementById('msg-chat-name');
    const chatSub = document.getElementById('msg-chat-sub');
    const openPayBtn = document.getElementById('msg-open-payment-btn');
    const refreshBtn = document.getElementById('msg-refresh-btn');
    const pinnedBar = document.getElementById('msg-pinned-bar');
    const pinnedChips = document.getElementById('msg-pinned-chips');
    const chatLog = document.getElementById('msg-chat-log');
    const composerForm = document.getElementById('msg-composer-form');
    const composerInput = document.getElementById('msg-composer-input');
    const composerSend = document.getElementById('msg-composer-send');

    const attachedBar = document.getElementById('msg-attached-inquiry');
    const attBadge = document.getElementById('msg-att-badge');
    const attTitle = document.getElementById('msg-att-title');
    const attPrice = document.getElementById('msg-att-price');
    const attDismiss = document.getElementById('msg-att-dismiss');

    const payModalEl = document.getElementById('admin-payment-modal');
    const payTagsEl = document.getElementById('pay-comp-tags');
    const payCountPill = document.getElementById('pay-comp-count-pill');
    const paySearchEl = document.getElementById('pay-comp-search');
    const payResultsEl = document.getElementById('pay-comp-results');
    const payTotalEl = document.getElementById('pay-comp-total');
    const payNoteEl = document.getElementById('pay-comp-note');
    const payInstrEl = document.getElementById('pay-comp-instructions');

    let threads = [];
    let activeUserId = '';
    let activePinned = [];
    let savedDefaultPay = '';
    let premiumCatalog = [];
    let composerItems = [];
    let pendingInquiryItem = null;
    let searchTerm = '';

    const READ_TICKS_SVG = '<svg class="msg-read-ticks" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 6 9 17 4 12"/><polyline points="22 10 13 21 11 19"/></svg>';

    // Auto-resize text input cleanly & Enter-to-send (Shift+Enter for newline)
    if (composerInput) {
      composerInput.addEventListener('input', function () {
        composerInput.style.height = 'auto';
        composerInput.style.height = Math.min(120, composerInput.scrollHeight) + 'px';
      });
      composerInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          composerForm?.requestSubmit();
        }
      });
    }

    function syncAttachedUI() {
      if (!attachedBar) return;
      if (!pendingInquiryItem || isAdmin) {
        attachedBar.hidden = true;
        if (composerInput) composerInput.placeholder = 'Type your message here...';
        return;
      }
      if (attBadge) attBadge.textContent = pendingInquiryItem.item_type === 'book' ? 'Premium Book' : 'Premium Course';
      if (attTitle) attTitle.textContent = (pendingInquiryItem.product_code ? (pendingInquiryItem.product_code + ' · ') : '') + (pendingInquiryItem.item_title || 'Item');
      if (attPrice) {
        attPrice.textContent = pendingInquiryItem.price || '';
        attPrice.hidden = !pendingInquiryItem.price;
      }
      attachedBar.hidden = false;
      if (composerInput) {
        composerInput.placeholder = 'Ask a question or request payment details for ' + (pendingInquiryItem.item_title || 'this item') + '...';
        composerInput.focus();
      }
    }

    window.duburiAttachStandaloneInquiry = function (item) {
      pendingInquiryItem = item || null;
      syncAttachedUI();
    };

    if (attDismiss) {
      attDismiss.addEventListener('click', function () {
        pendingInquiryItem = null;
        try { sessionStorage.removeItem(PENDING_ACCESS_KEY); } catch (_) {}
        syncAttachedUI();
      });
    }

    function renderPeopleLists() {
      const q = searchTerm.trim().toLowerCase();
      const filtered = threads.filter(function (t) {
        if (!q) return true;
        return String(t.user_name || '').toLowerCase().includes(q) || String(t.user_email || '').toLowerCase().includes(q);
      });

      if (peopleCountEl) peopleCountEl.textContent = String(filtered.length);

      if (peopleListEl) {
        if (!filtered.length) {
          peopleListEl.innerHTML = '<div class="msg-empty-hint">' + (threads.length ? 'No matching people.' : 'No user conversations yet.') + '</div>';
        } else {
          peopleListEl.innerHTML = filtered.map(function (t) {
            const isAct = t.user_id === activeUserId;
            const nm = t.user_name || t.user_email || 'Member';
            const ini = (nm.charAt(0) || 'M').toUpperCase();
            return (
              '<button type="button" class="msg-person-row' + (isAct ? ' is-active' : '') + (t.unread_count > 0 ? ' is-unread' : '') + '" data-msg-person="' + escHtml(t.user_id) + '">' +
                '<span class="msg-person-row__av" aria-hidden="true">' + escHtml(ini) + '</span>' +
                '<span class="msg-person-row__mid">' +
                  '<strong class="msg-person-row__name">' + escHtml(nm) + '</strong>' +
                  '<span class="msg-person-row__prev">' + escHtml(t.last_message || '') + '</span>' +
                '</span>' +
                '<span class="msg-person-row__right">' +
                  '<span class="msg-person-row__time">' + escHtml(fmtChatStamp(t.last_at)) + '</span>' +
                  (t.unread_count > 0
                    ? '<span class="msg-person-row__badge">' + t.unread_count + '</span>'
                    : READ_TICKS_SVG) +
                '</span>' +
              '</button>'
            );
          }).join('');
        }
      }

      if (mobPeopleChips) {
        if (!filtered.length) {
          mobPeopleChips.innerHTML = '<span class="msg-mob-empty">No conversations</span>';
        } else {
          mobPeopleChips.innerHTML = filtered.map(function (t) {
            const isAct = t.user_id === activeUserId;
            const isGuestT = Boolean(t.is_guest) || String(t.user_id || '').startsWith('guest:');
            const nm = t.user_name || (isGuestT ? 'Guest User' : (t.user_email || 'Member'));
            const first = isGuestT && nm === 'Guest User' ? 'Guest' : nm.split(/\s+/)[0];
            return (
              '<button type="button" class="msg-mob-chip' + (isAct ? ' is-active' : '') + '" data-msg-person="' + escHtml(t.user_id) + '">' +
                '<span class="msg-mob-chip__av">' + escHtml(isGuestT ? 'G' : (nm.charAt(0) || 'M').toUpperCase()) + '</span>' +
                '<span class="msg-mob-chip__name">' + escHtml(first) + (isGuestT && first !== 'Guest' ? ' (Guest)' : '') + '</span>' +
                (t.unread_count > 0 ? '<span class="msg-mob-chip__badge">' + t.unread_count + '</span>' : '') +
              '</button>'
            );
          }).join('');
        }
      }
    }

    async function loadActiveChat(targetUserId, markRead) {
      if (!isGuestSession) await ensureWorkerSession();
      const qs = isAdmin
        ? ('?user_id=' + encodeURIComponent(targetUserId) + (markRead ? '&markRead=1' : ''))
        : (isGuestSession
            ? ('?guest_token=' + encodeURIComponent(guestTok) + (markRead ? '&markRead=1' : ''))
            : (markRead ? '?markRead=1' : ''));
      const reqHeaders = isGuestSession ? { 'Accept': 'application/json', 'X-Duburi-Guest-Token': guestTok } : authHeaders();
      try {
        const res = await fetch('/api/messages' + qs, { credentials: 'include', headers: reqHeaders });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) return;
        if (data.default_payment_details) savedDefaultPay = data.default_payment_details;
        activePinned = data.pinned_requests || [];
        if (pinnedBar && pinnedChips) {
          pinnedBar.hidden = !activePinned.length;
          pinnedChips.innerHTML = renderPinnedRequestsHtml(activePinned);
        }

        const msgs = data.messages || [];
        if (chatLog) {
          chatLog.innerHTML = msgs.length
            ? msgs.map(m => renderCleanChatMessageHtml(m, isAdmin)).join('')
            : '<div class="msg-empty-hint">' + (isAdmin ? 'No messages in this conversation yet.' : 'Say Assalamu Alaikum below to ask any question or request course & book access.') + '</div>';
          chatLog.scrollTop = chatLog.scrollHeight;
        }

        if (isAdmin && targetUserId) {
          const t = threads.find(x => x.user_id === targetUserId);
          if (t) t.unread_count = 0;
          renderPeopleLists();
        }
        if (markRead) refreshUnreadAndAccess();
      } catch (_) {}
    }

    async function selectAdminPerson(uid) {
      activeUserId = uid;
      const t = threads.find(x => x.user_id === uid);
      const isGuestT = Boolean((t && t.is_guest) || String(uid || '').startsWith('guest:'));
      const nm = (t && t.user_name) || (isGuestT ? 'Guest User' : uid);
      if (chatPlaceholder) chatPlaceholder.hidden = true;
      if (chatActive) chatActive.hidden = false;
      if (chatAvatar) chatAvatar.textContent = isGuestT ? 'G' : (nm.charAt(0) || 'M').toUpperCase();
      if (chatName) chatName.innerHTML = escHtml(nm) + (isGuestT ? ' <span class="msg-guest-tag">Guest</span>' : '');
      if (chatSub) chatSub.textContent = isGuestT ? ((t && t.user_email) ? t.user_email : 'Guest visitor via Contact Us') : ((t && t.user_email) || uid);
      if (openPayBtn) openPayBtn.hidden = false;
      renderPeopleLists();
      await loadActiveChat(uid, true);
    }

    async function loadAdminPeople(autoSelectUid) {
      await ensureWorkerSession();
      try {
        const res = await fetch('/api/messages/threads', { credentials: 'include', headers: authHeaders() });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) return;
        threads = data.threads || [];
        if (data.default_payment_details) savedDefaultPay = data.default_payment_details;
        renderPeopleLists();

        const pick = autoSelectUid || activeUserId || (threads[0] ? threads[0].user_id : '');
        if (pick) {
          await selectAdminPerson(pick);
        } else {
          if (chatPlaceholder) chatPlaceholder.hidden = false;
          if (chatActive) chatActive.hidden = true;
        }
      } catch (_) {}
    }

    // Bind Admin People Selection & Search
    if (isAdmin) {
      if (peopleCol) peopleCol.hidden = false;
      if (mobPeopleBar) mobPeopleBar.hidden = false;
      if (openPayBtn) openPayBtn.hidden = false;

      const onPickPerson = function (e) {
        const btn = e.target.closest('[data-msg-person]');
        if (!btn) return;
        selectAdminPerson(btn.getAttribute('data-msg-person'));
      };
      peopleListEl?.addEventListener('click', onPickPerson);
      mobPeopleChips?.addEventListener('click', onPickPerson);

      const onSearch = function (e) {
        searchTerm = e.target.value || '';
        if (peopleSearchIn && e.target !== peopleSearchIn) peopleSearchIn.value = searchTerm;
        if (mobSearchIn && e.target !== mobSearchIn) mobSearchIn.value = searchTerm;
        renderPeopleLists();
      };
      peopleSearchIn?.addEventListener('input', onSearch);
      mobSearchIn?.addEventListener('input', onSearch);

      const params = new URLSearchParams(window.location.search);
      const urlUser = (params.get('user') || '').trim().toLowerCase();
      loadAdminPeople(urlUser);

      // Load premium catalog for payment composer
      fetch('/api/catalog/premium', { headers: { 'Accept': 'application/json' } })
        .then(r => r.ok ? r.json() : null)
        .then(d => { if (d && d.ok && Array.isArray(d.items)) premiumCatalog = d.items; })
        .catch(() => {});
    } else {
      // REGULAR USER MODE: ZERO People list — pure full-screen chat with Duburi Admin!
      if (peopleCol) peopleCol.hidden = true;
      if (mobPeopleBar) mobPeopleBar.hidden = true;
      if (openPayBtn) openPayBtn.hidden = true;
      if (chatPlaceholder) chatPlaceholder.hidden = true;
      if (chatActive) chatActive.hidden = false;
      if (chatAvatar) {
        chatAvatar.classList.add('is-logo');
        chatAvatar.innerHTML = '<svg viewBox="0 0 32 32" fill="none" style="width:26px;height:26px;"><circle cx="16" cy="10.2" r="4.2" fill="#CC470A"/><path d="M5 20.4C9 17.4 12.5 17.4 16 20.4C19.5 23.4 23 23.4 27 20.4" stroke="#8CE2EC" stroke-width="2.4" stroke-linecap="round"/><path d="M8 25.4C10.8 23.4 13.4 23.4 16 25.4C18.6 27.4 21.2 27.4 24 25.4" stroke="#42B2C8" stroke-width="2" stroke-linecap="round"/></svg>';
      }
      if (chatName) chatName.textContent = 'Duburi Admin';
      if (chatSub) chatSub.textContent = 'Direct inquiry & course access';

      try {
        const rawP = sessionStorage.getItem(PENDING_ACCESS_KEY);
        if (rawP) {
          const it = JSON.parse(rawP);
          if (it && it.item_id) pendingInquiryItem = it;
        }
      } catch (_) {}
      syncAttachedUI();
      loadActiveChat('', true);
    }

    refreshBtn?.addEventListener('click', function () {
      if (isAdmin) loadAdminPeople(activeUserId);
      else loadActiveChat('', true);
    });

    // Send Message (Admin text reply OR User text / attached Get Access inquiry)
    composerForm?.addEventListener('submit', async function (e) {
      e.preventDefault();
      const txt = (composerInput?.value || '').trim();
      if (isAdmin && !activeUserId) return;
      if (!txt && !pendingInquiryItem) return;

      if (composerSend) composerSend.disabled = true;
      try {
        if (!isGuestSession) await ensureWorkerSession();
        let bodyObj;
        if (isAdmin) {
          bodyObj = { user_id: activeUserId, as_admin: true, message_type: 'text', body: txt };
        } else if (isGuestSession) {
          let gProf = {};
          try { gProf = JSON.parse(localStorage.getItem(GUEST_PROFILE_KEY) || '{}') || {}; } catch (_) {}
          bodyObj = {
            is_guest: true,
            guest_token: guestTok,
            guest_name: gProf.name || 'Guest User',
            guest_email: gProf.email || '',
            message_type: 'text',
            body: txt
          };
        } else if (pendingInquiryItem) {
          bodyObj = {
            as_admin: false,
            message_type: 'access_request',
            body: txt || ('Assalamu Alaikum, I would like to get access to ' + pendingInquiryItem.item_title + '. Please share payment details.'),
            payload: { items: [pendingInquiryItem] }
          };
        } else {
          bodyObj = { as_admin: false, message_type: 'text', body: txt };
        }

        const sendHeaders = isGuestSession
          ? { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-Duburi-Guest-Token': guestTok }
          : authHeaders({ 'Content-Type': 'application/json' });
        const res = await fetch('/api/messages', {
          method: 'POST',
          credentials: 'include',
          headers: sendHeaders,
          body: JSON.stringify(bodyObj)
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || 'Could not send message.');

        if (composerInput) {
          composerInput.value = '';
          composerInput.style.height = 'auto';
        }
        if (pendingInquiryItem) {
          pendingInquiryItem = null;
          try { sessionStorage.removeItem(PENDING_ACCESS_KEY); } catch (_) {}
          syncAttachedUI();
          showToast('Inquiry sent! Duburi Admin will reply here shortly.');
        }

        if (isAdmin) {
          await loadActiveChat(activeUserId, true);
          await loadAdminPeople(activeUserId);
        } else {
          await loadActiveChat('', true);
        }
      } catch (err) {
        showToast(err.message || 'Could not send message.', true);
      } finally {
        if (composerSend) composerSend.disabled = false;
      }
    });

    // User 3-Field Payment Form Submit inside chat log
    chatLog?.addEventListener('submit', async function (e) {
      const form = e.target.closest('[data-pay-form-id]');
      if (!form) return;
      e.preventDefault();
      const msgId = form.getAttribute('data-pay-form-id');
      const payerEmail = (form.querySelector('[name="payer_email"]')?.value || '').trim();
      const payerNumber = (form.querySelector('[name="payer_number"]')?.value || '').trim();
      const trxId = (form.querySelector('[name="trx_id"]')?.value || '').trim();
      if (!payerNumber || !trxId) {
        showToast('Please enter both Payment Number / Account and Transaction ID.', true);
        return;
      }
      const btn = form.querySelector('button[type="submit"]');
      if (btn) { btn.disabled = true; btn.textContent = 'Submitting...'; }
      try {
        await ensureWorkerSession();
        const res = await fetch('/api/messages/' + encodeURIComponent(msgId) + '/submit-payment', {
          method: 'POST',
          credentials: 'include',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ payer_email: payerEmail, payer_number: payerNumber, trx_id: trxId })
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || 'Submission failed.');
        showToast('Payment details submitted for Admin verification!');
        await loadActiveChat('', true);
      } catch (err) {
        showToast(err.message || 'Could not submit payment.', true);
        if (btn) { btn.disabled = false; btn.innerHTML = 'Submit Payment Details &rarr;'; }
      }
    });

    // Admin Grant / Decline Access buttons inside chat log
    chatLog?.addEventListener('click', async function (e) {
      const appBtn = e.target.closest('[data-admin-approve-pay]');
      if (appBtn) {
        const msgId = appBtn.getAttribute('data-admin-approve-pay');
        appBtn.disabled = true;
        appBtn.textContent = 'Granting...';
        try {
          await ensureWorkerSession();
          const res = await fetch('/api/messages/' + encodeURIComponent(msgId) + '/approve', {
            method: 'POST',
            credentials: 'include',
            headers: authHeaders({ 'Content-Type': 'application/json' })
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || 'Approval failed.');
          showToast('Access granted & unlocked in D1!');
          await loadActiveChat(activeUserId, true);
          await loadAdminPeople(activeUserId);
        } catch (err) {
          showToast(err.message || 'Could not grant access.', true);
          appBtn.disabled = false;
          appBtn.textContent = 'Grant Access';
        }
        return;
      }

      const decBtn = e.target.closest('[data-admin-decline-pay]');
      if (decBtn) {
        const msgId = decBtn.getAttribute('data-admin-decline-pay');
        const reason = prompt('Optional note / reason for declining (the user\'s payment form will re-open automatically):', '');
        if (reason === null) return;
        decBtn.disabled = true;
        try {
          await ensureWorkerSession();
          const res = await fetch('/api/messages/' + encodeURIComponent(msgId) + '/decline', {
            method: 'POST',
            credentials: 'include',
            headers: authHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ reason: reason.trim() })
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || 'Decline failed.');
          showToast('Payment declined and user\'s 3-field form re-opened.');
          await loadActiveChat(activeUserId, true);
          await loadAdminPeople(activeUserId);
        } catch (err) {
          showToast(err.message || 'Could not decline payment.', true);
          decBtn.disabled = false;
        }
      }
    });

    // Admin Payment Option Composer Modal inside messages.html
    if (isAdmin && payModalEl) {
      const renderPayTags = function () {
        if (payCountPill) payCountPill.textContent = composerItems.length + (composerItems.length === 1 ? ' item' : ' items');
        if (!payTagsEl) return;
        if (!composerItems.length) {
          payTagsEl.innerHTML = '<span class="upload-note" style="margin:0;">Search below by course or book name / code (CRS-01, BK-01).</span>';
        } else {
          payTagsEl.innerHTML = composerItems.map(function (it, idx) {
            return (
              '<div class="pay-comp-tag">' +
                (it.product_code ? '<code class="pay-comp-tag__code">' + escHtml(it.product_code) + '</code>' : '<span class="pay-comp-tag__code">ITEM</span>') +
                '<span class="pay-comp-tag__text">' + escHtml(it.item_title) + '</span>' +
                (it.price ? '<strong class="pay-comp-tag__price">' + escHtml(it.price) + '</strong>' : '<span class="pay-comp-tag__price"></span>') +
                '<button type="button" class="pay-comp-tag__rm" data-rm-pay-tag="' + idx + '" aria-label="Remove">&times;</button>' +
              '</div>'
            );
          }).join('');
        }
        if (payTotalEl) payTotalEl.value = computeAutoTotal(composerItems);
      };

      const renderPaySearch = function (qStr) {
        if (!payResultsEl) return;
        const q = String(qStr || '').trim().toLowerCase();
        const used = new Set(composerItems.map(i => i.item_type + ':' + i.item_id));
        const hits = premiumCatalog.filter(function (it) {
          if (used.has(it.item_type + ':' + it.item_id)) return false;
          if (!q) return true;
          return String(it.item_title || '').toLowerCase().includes(q) || String(it.product_code || '').toLowerCase().includes(q);
        }).slice(0, 8);
        payResultsEl.innerHTML = hits.length
          ? hits.map(function (it) {
              return (
                '<button type="button" class="pay-comp-res-item" data-pick-pay-item="' + escHtml(it.item_type + ':' + it.item_id) + '">' +
                  '<span>' + (it.product_code ? '<code>' + escHtml(it.product_code) + '</code> ' : '') + '<strong>' + escHtml(it.item_title) + '</strong> <em>(' + (it.item_type === 'book' ? 'Book' : 'Course') + ')</em></span>' +
                  '<span class="prem-price">' + escHtml(it.price || 'Premium') + '</span>' +
                '</button>'
              );
            }).join('')
          : '<div class="pay-comp-res-empty">No matching premium courses or books found.</div>';
        payResultsEl.hidden = false;
      };

      const closePayModal = function () {
        if (typeof window.duburiCloseModal === 'function') window.duburiCloseModal(payModalEl);
        else payModalEl.hidden = true;
      };

      openPayBtn?.addEventListener('click', async function () {
        if (!activeUserId) return;
        if (!premiumCatalog.length) {
          try {
            const r = await fetch('/api/catalog/premium', { headers: { 'Accept': 'application/json' } });
            const d = await r.json().catch(() => null);
            if (r.ok && d && d.ok && Array.isArray(d.items)) premiumCatalog = d.items;
          } catch (_) {}
        }
        composerItems = activePinned.filter(r => r.status !== 'unlocked').map(r => Object.assign({}, r));
        renderPayTags();
        if (paySearchEl) paySearchEl.value = '';
        if (payResultsEl) payResultsEl.hidden = true;
        if (payNoteEl) payNoteEl.value = '';
        if (payInstrEl) payInstrEl.value = savedDefaultPay || '';
        if (typeof window.duburiOpenModal === 'function') window.duburiOpenModal(payModalEl);
        else payModalEl.hidden = false;
      });

      payTagsEl?.addEventListener('click', function (e) {
        const b = e.target.closest('[data-rm-pay-tag]');
        if (!b) return;
        composerItems.splice(parseInt(b.getAttribute('data-rm-pay-tag'), 10), 1);
        renderPayTags();
      });

      paySearchEl?.addEventListener('focus', function () { renderPaySearch(paySearchEl.value); });
      paySearchEl?.addEventListener('input', function () { renderPaySearch(paySearchEl.value); });
      payResultsEl?.addEventListener('click', function (e) {
        const b = e.target.closest('[data-pick-pay-item]');
        if (!b) return;
        const key = b.getAttribute('data-pick-pay-item');
        const found = premiumCatalog.find(it => (it.item_type + ':' + it.item_id) === key);
        if (found) {
          composerItems.push(Object.assign({}, found));
          renderPayTags();
          if (paySearchEl) paySearchEl.value = '';
          payResultsEl.hidden = true;
        }
      });
      document.addEventListener('click', function (e) {
        if (paySearchEl && payResultsEl && !paySearchEl.contains(e.target) && !payResultsEl.contains(e.target)) {
          payResultsEl.hidden = true;
        }
      });

      document.getElementById('pay-comp-cancel')?.addEventListener('click', closePayModal);
      document.getElementById('pay-comp-close-x')?.addEventListener('click', closePayModal);
      payModalEl.addEventListener('click', function (e) { if (e.target === payModalEl) closePayModal(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !payModalEl.hidden) closePayModal(); });

      document.getElementById('pay-comp-send')?.addEventListener('click', async function () {
        if (!activeUserId) return;
        if (!composerItems.length) { showToast('Attach at least one Premium Course or Book.', true); return; }
        const btn = document.getElementById('pay-comp-send');
        if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
        try {
          await ensureWorkerSession();
          const res = await fetch('/api/messages', {
            method: 'POST',
            credentials: 'include',
            headers: authHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({
              user_id: activeUserId,
              as_admin: true,
              message_type: 'payment_form',
              body: (payNoteEl?.value || '').trim() || 'Here are your payment details. Please submit the form below once completed.',
              payload: {
                items: composerItems,
                total_amount: (payTotalEl?.value || '').trim(),
                payment_instructions: (payInstrEl?.value || '').trim() || savedDefaultPay || ''
              }
            })
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || 'Send failed.');
          closePayModal();
          showToast('Payment option & 3-field form sent!');
          await loadActiveChat(activeUserId, true);
          await loadAdminPeople(activeUserId);
        } catch (err) {
          showToast(err.message || 'Could not send payment option.', true);
        } finally {
          if (btn) { btn.disabled = false; btn.innerHTML = 'Send Payment Form &rarr;'; }
        }
      });
    }
  }


  // =========================================================================
  // 8. USER HEADER NOTIFICATION BELL POP-UP (DESKTOP & MOBILE — NEVER /admin)
  // =========================================================================
  function initHeaderNotificationBell() {
    const wraps = document.querySelectorAll('[data-notif-wrap]');
    if (!wraps.length) return;

    wraps.forEach(function (wrap) {
      const btn = wrap.querySelector('[data-notif-bell]');
      const pop = wrap.querySelector('[data-notif-popover]');
      const listEl = wrap.querySelector('[data-notif-popover-list]');
      if (!btn || !pop || !listEl) return;

      async function openAndLoadPopover() {
        pop.hidden = false;
        btn.setAttribute('aria-expanded', 'true');
        listEl.innerHTML = '<div class="header-notif-popover__empty">Loading notifications...</div>';

        await ensureWorkerSession();
        try {
          // Fetch latest 8 notifications & immediately mark unread ones as read (without deleting!)
          const res = await fetch('/api/notifications?limit=8&markRead=1', {
            credentials: 'include',
            headers: authHeaders()
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data || !data.ok) {
            listEl.innerHTML = '<div class="header-notif-popover__empty">Could not load notifications.</div>';
            return;
          }
          const items = Array.isArray(data.notifications) ? data.notifications : [];
          if (!items.length) {
            listEl.innerHTML = '<div class="header-notif-popover__empty">You have no notifications yet.</div>';
          } else {
            listEl.innerHTML = items.map(function (n) {
              return (
                '<a href="' + escHtml(n.href || 'messages.html') + '" class="header-notif-item' + (n.is_read ? ' is-read' : ' is-was-unread') + '">' +
                  '<div class="header-notif-item__top">' +
                    '<strong>' + escHtml(n.title) + '</strong>' +
                    '<span>' + escHtml(fmtChatStamp(n.created_at)) + '</span>' +
                  '</div>' +
                  (n.body ? '<p>' + escHtml(n.body) + '</p>' : '') +
                '</a>'
              );
            }).join('');
            // Gently fade unread highlights after opening so user sees what was newly marked read
            setTimeout(function () {
              listEl.querySelectorAll('.is-was-unread').forEach(function (el) {
                el.classList.add('is-faded-read');
              });
            }, 650);
          }

          // Immediately clear the header counter badge & sync state
          if (window.duburiUnreadState) {
            window.duburiUnreadState.unread_notifications = 0;
            window.duburiUnreadState.total_unread = (Number(window.duburiUnreadState.unread_messages) || 0);
          }
          syncDashboardUnreadBadges();
          if (typeof window.duburiSyncAccountNav === 'function') window.duburiSyncAccountNav();
        } catch (_) {
          listEl.innerHTML = '<div class="header-notif-popover__empty">Could not load notifications.</div>';
        }
      }

      function closePopover() {
        if (!pop.hidden) {
          pop.hidden = true;
          btn.setAttribute('aria-expanded', 'false');
        }
      }

      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (pop.hidden) openAndLoadPopover();
        else closePopover();
      });

      wrap._closeNotifPop = closePopover;
    });
    if (!window.__duburiBellDocBound) {
      window.__duburiBellDocBound = true;
      document.addEventListener('click', function (e) {
        wraps.forEach(function (w) { if (!w.contains(e.target) && w._closeNotifPop) w._closeNotifPop(); });
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') wraps.forEach(function (w) { if (w._closeNotifPop) w._closeNotifPop(); });
      });
    }
  }

  // =========================================================================
  // 9. DISTRACTION-FREE STANDALONE NOTIFICATIONS PAGE (/notifications)
  // =========================================================================
  async function initStandaloneNotificationsPage() {
    const listEl = document.getElementById('notif-page-list');
    const guestEl = document.getElementById('notif-page-guest');
    const backBtn = document.getElementById('notif-page-back');
    const markAllBtn = document.getElementById('notif-page-mark-all');
    if (!listEl) return;

    if (backBtn) {
      backBtn.addEventListener('click', function () {
        if (window.history.length > 1 && document.referrer && document.referrer.startsWith(window.location.origin)) {
          window.history.back();
        } else {
          window.location.href = getSession() ? 'account.html' : 'index.html';
        }
      });
    }

    const sess = getSession();
    if (!sess) {
      listEl.hidden = true;
      if (guestEl) guestEl.hidden = false;
      return;
    }

    async function loadFullList(markRead) {
      await ensureWorkerSession();
      try {
        const res = await fetch('/api/notifications?limit=150' + (markRead ? '&markRead=1' : ''), {
          credentials: 'include',
          headers: authHeaders()
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) {
          listEl.innerHTML = '<div class="notif-page-empty"><p>Could not load notifications.</p></div>';
          return;
        }
        const items = Array.isArray(data.notifications) ? data.notifications : [];
        if (markAllBtn) markAllBtn.hidden = !items.some(n => !n.is_read);
        if (!items.length) {
          listEl.innerHTML =
            '<div class="notif-page-empty">' +
              '<h2>All caught up</h2>' +
              '<p>You have no notifications from the past 30 days. Message replies, unlocked courses/books, and comment replies will appear here.</p>' +
            '</div>';
          return;
        }
        listEl.innerHTML = items.map(function (n) {
          return (
            '<a href="' + escHtml(n.href || 'messages.html') + '" class="notif-page-item' + (n.is_read ? '' : ' is-unread') + '">' +
              '<div class="notif-page-item__top">' +
                '<strong>' + escHtml(n.title) + '</strong>' +
                '<span>' + escHtml(fmtChatStamp(n.created_at)) + '</span>' +
              '</div>' +
              (n.body ? '<p>' + escHtml(n.body) + '</p>' : '') +
            '</a>'
          );
        }).join('');
      } catch (_) {
        listEl.innerHTML = '<div class="notif-page-empty"><p>Could not load notifications.</p></div>';
      }
    }

    if (markAllBtn) {
      markAllBtn.addEventListener('click', async function () {
        await ensureWorkerSession();
        await fetch('/api/notifications/read', { method: 'POST', credentials: 'include', headers: authHeaders() }).catch(() => {});
        await loadFullList(false);
        showToast('All notifications marked as read.');
      });
    }

    // Load full 30-day list and mark unread alerts as read cleanly (preserving all items for 30 days!)
    await loadFullList(true);
  }

  // =========================================================================
  // 10. SEPARATE HOMEPAGE FEATURED COURSES SECTION (index.html — 0 AUTO-HIDES!)
  // =========================================================================
  async function initHomeFeaturedCoursesSection() {
    const sec = document.getElementById('featured-courses');
    const div = document.getElementById('featured-courses-divider');
    const grid = document.getElementById('home-featured-courses');
    if (!sec || !grid) return;

    const mqMobile = window.matchMedia('(max-width: 779px)');
    let cfg = { desktop: 3, mobile: 2 };
    let coursesList = [];

    try {
      const cached = JSON.parse(localStorage.getItem('duburi_home_featured_courses_v102') || 'null');
      if (cached && typeof cached === 'object') {
        if (Number.isFinite(Number(cached.desktop))) cfg.desktop = Math.max(0, Number(cached.desktop));
        if (Number.isFinite(Number(cached.mobile))) cfg.mobile = Math.max(0, Number(cached.mobile));
      }
    } catch (_) {}

    function renderHomeCourses() {
      const limit = mqMobile.matches ? cfg.mobile : cfg.desktop;
      const featured = coursesList.filter(c => c && c.status !== 'draft' && c.featured !== false);
      const shown = limit > 0 ? featured.slice(0, limit) : [];
      const showSection = shown.length > 0;
      sec.hidden = !showSection;
      if (div) div.hidden = !showSection;
      if (showSection) {
        grid.innerHTML = shown.map(c => renderCourseCardHtml(c, false)).join('');
      } else {
        grid.innerHTML = '';
      }
    }

    try {
      await window.duburiEnsureAccessLoaded();
      const [cRes, sRes] = await Promise.all([
        fetch('/api/courses', { credentials: 'include', headers: authHeaders() }),
        fetch('/api/settings/home-featured-courses', { headers: { 'Accept': 'application/json' } })
      ]);
      if (sRes && sRes.ok) {
        const sd = await sRes.json().catch(() => null);
        if (sd && sd.ok) {
          cfg.desktop = Math.max(0, Number(sd.desktop) || 0);
          cfg.mobile = Math.max(0, Number(sd.mobile) || 0);
          try { localStorage.setItem('duburi_home_featured_courses_v102', JSON.stringify(cfg)); } catch (_) {}
        }
      }
      if (cRes && cRes.ok) {
        const cd = await cRes.json().catch(() => null);
        if (cd && cd.ok && Array.isArray(cd.courses)) {
          coursesList = cd.courses;
        }
      }
      renderHomeCourses();
      window.addEventListener('duburi:access-ready', renderHomeCourses);
      if (typeof mqMobile.addEventListener === 'function') {
        mqMobile.addEventListener('change', renderHomeCourses);
      }
    } catch (_) {
      sec.hidden = true;
      if (div) div.hidden = true;
    }
  }


  // =========================================================================
  // 11. CONTACT US DIRECT-TO-ADMIN GUEST CHAT (contact.html)
  // =========================================================================
  async function initContactGuestChat() {
    const form = document.getElementById('duburi-guest-contact-form');
    if (!form) return;

    const nameIn = document.getElementById('cg-name');
    const emailIn = document.getElementById('cg-email');
    const msgIn = document.getElementById('cg-message');
    const submitBtn = document.getElementById('cg-submit-btn');
    const fbEl = document.getElementById('form-feedback');
    const threadWrap = document.getElementById('contact-guest-thread');
    const threadLog = document.getElementById('contact-guest-log');
    const guestLbl = document.getElementById('contact-guest-label');
    const idRow = document.getElementById('contact-guest-identity-row');

    const sess = getSession();
    if (sess) {
      if (nameIn && !nameIn.value) nameIn.value = sess.name || '';
      if (emailIn && !emailIn.value) emailIn.value = sess.email || '';
      if (idRow) idRow.hidden = true;
      if (guestLbl) guestLbl.textContent = sess.name || sess.email;
    } else {
      try {
        const gp = JSON.parse(localStorage.getItem(GUEST_PROFILE_KEY) || '{}') || {};
        if (nameIn && gp.name) nameIn.value = gp.name;
        if (emailIn && gp.email) emailIn.value = gp.email;
      } catch (_) {}
    }

    const prm = new URLSearchParams(window.location.search);
    const reqProg = (prm.get('program') || '').trim();
    if (reqProg && msgIn && !msgIn.value) {
      msgIn.value = 'Assalamu Alaikum, I would like to inquire about ' + reqProg + '.';
    }

    async function loadExistingConversation() {
      const curSess = getSession();
      const gTok = !curSess ? getStoredGuestToken() : '';
      if (!curSess && !gTok) return;

      if (curSess) await ensureWorkerSession();
      const qs = curSess ? '?markRead=1' : ('?guest_token=' + encodeURIComponent(gTok) + '&markRead=1');
      const hdrs = curSess ? authHeaders() : { 'Accept': 'application/json', 'X-Duburi-Guest-Token': gTok };

      try {
        const res = await fetch('/api/messages' + qs, { credentials: 'include', headers: hdrs });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) return;
        const msgs = Array.isArray(data.messages) ? data.messages : [];
        if (!msgs.length) return;
        if (threadWrap) threadWrap.hidden = false;
        if (threadLog) {
          threadLog.innerHTML = msgs.map(m => renderCleanChatMessageHtml(m, false)).join('');
          threadLog.scrollTop = threadLog.scrollHeight;
        }
        if (!curSess && guestLbl) {
          let gp = {};
          try { gp = JSON.parse(localStorage.getItem(GUEST_PROFILE_KEY) || '{}') || {}; } catch (_) {}
          guestLbl.textContent = (gp.name ? (gp.name + ' · ') : '') + 'Guest User';
        }
      } catch (_) {}
    }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const bodyTxt = (msgIn?.value || '').trim();
      if (!bodyTxt) {
        showToast('Please write your message before sending.', true);
        return;
      }
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Sending...'; }
      try {
        const curSess = getSession();
        let res;
        if (curSess) {
          await ensureWorkerSession();
          res = await fetch('/api/messages', {
            method: 'POST',
            credentials: 'include',
            headers: authHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ as_admin: false, message_type: 'text', body: bodyTxt })
          });
        } else {
          const gTok = ensureGuestToken();
          const gName = (nameIn?.value || '').trim();
          const gEmail = (emailIn?.value || '').trim();
          try {
            localStorage.setItem(GUEST_PROFILE_KEY, JSON.stringify({ name: gName, email: gEmail }));
          } catch (_) {}
          res = await fetch('/api/messages', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-Duburi-Guest-Token': gTok },
            body: JSON.stringify({
              is_guest: true,
              guest_token: gTok,
              guest_name: gName || 'Guest User',
              guest_email: gEmail,
              message_type: 'text',
              body: bodyTxt
            })
          });
        }
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) {
          throw new Error((data && data.error) || 'Could not send your message. Please try again.');
        }
        if (data.guest_token) {
          try { localStorage.setItem(GUEST_TOKEN_KEY, data.guest_token); } catch (_) {}
        }
        if (msgIn) msgIn.value = '';
        showToast('Message sent to Duburi Admin!');
        if (fbEl) {
          fbEl.innerHTML = '<strong>Message received.</strong> You can keep chatting right here or open <a href="messages.html" style="text-decoration:underline;font-weight:700;">Messages</a> anytime to see Admin&rsquo;s reply.';
          fbEl.classList.add('is-visible');
        }
        await loadExistingConversation();
      } catch (err) {
        showToast(err.message || 'Could not send message.', true);
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = 'Send Message to Admin &rarr;';
        }
      }
    });

    await loadExistingConversation();
  }

  document.addEventListener('DOMContentLoaded', function () {
    window.duburiEnsureAccessLoaded();
    initHeaderNotificationBell();
    initStandaloneNotificationsPage();
    initHomeFeaturedCoursesSection();
    initCoursesPage();
    initCourseDetailPage();
    initContactGuestChat();
    initStandaloneMessagesApp();
    initUserDashboardCommerce();
    initAdminCommerce();
  });
})();
