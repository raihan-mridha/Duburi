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
  const showToast = window.DuburiCore.showToast;
  const getSession = window.DuburiCore.getSession;
  const escHtml = window.DuburiCore.escHtml;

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
      const mult = (it.item_kind === 'tuition' && Number(it.months) > 1) ? Number(it.months) : 1;
      if (n > 0) {
        sum += n * mult;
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

  let lastUnreadFetchAt = 0;
  let lastKnownUnreadNotifs = null;

  async function refreshUnreadAndAccess(opts) {
    const silent = Boolean(opts && opts.silent);
    const sess = getSession();
    if (!sess) {
      unlockedKeysSet = new Set();
      lastKnownUnreadNotifs = 0;
      window.duburiUnreadState = { loaded: true, unread_messages: 0, unread_notifications: 0, unread_replies: 0, total_unread: 0 };
      if (typeof window.duburiSyncAccountNav === 'function') window.duburiSyncAccountNav();
      return window.duburiUnreadState;
    }

    lastUnreadFetchAt = Date.now();
    await ensureWorkerSession();
    try {
      const res = await fetch('/api/unread-summary', {
        credentials: 'include',
        cache: 'no-store',
        headers: authHeaders()
      });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        if (data && data.ok) {
          const prevState = window.duburiUnreadState || {};
          const nextMsgs = Number(data.unread_messages) || 0;
          const nextNotifs = Number(data.unread_notifications) || 0;
          const nextReplies = Number(data.unread_replies) || 0;
          const nextTotal = Number(data.total_unread) || 0;
          const countsChanged = !prevState.loaded ||
            prevState.unread_messages !== nextMsgs ||
            prevState.unread_notifications !== nextNotifs ||
            prevState.unread_replies !== nextReplies ||
            prevState.total_unread !== nextTotal;
          const prevNotifs = lastKnownUnreadNotifs;
          lastKnownUnreadNotifs = nextNotifs;
          unlockedKeysSet = new Set(Array.isArray(data.unlocked_keys) ? data.unlocked_keys : []);
          window.duburiUnreadState = {
            loaded: true,
            unread_messages: nextMsgs,
            unread_notifications: nextNotifs,
            unread_replies: nextReplies,
            total_unread: nextTotal
          };
          if (!silent || countsChanged) {
            syncDashboardUnreadBadges();
            if (typeof window.duburiSyncAccountNav === 'function') window.duburiSyncAccountNav();
          }
          if (!silent) window.dispatchEvent(new CustomEvent('duburi:access-ready'));
          if (prevNotifs !== null && nextNotifs > prevNotifs) {
            document.querySelectorAll('[data-notif-bell]').forEach(function (b) {
              b.classList.remove('is-notif-ping');
              void b.offsetWidth;
              b.classList.add('is-notif-ping');
            });
            if (!window.location.pathname.includes('notifications')) {
              showToast('You have a new notification.');
            }
          }
          return window.duburiUnreadState;
        }
      }
    } catch (_) {}
    return null;
  }

  // Live visible-tab notification badge sync (pauses completely when tab is hidden)
  function startLiveNotificationSync() {
    if (window.__duburiNotifSyncStarted) return;
    window.__duburiNotifSyncStarted = true;
    const pollIfVisible = function (minGapMs) {
      if (document.hidden || !getSession()) return;
      if (Date.now() - lastUnreadFetchAt < minGapMs) return;
      refreshUnreadAndAccess({ silent: true });
    };
    setInterval(function () { pollIfVisible(14000); }, 15000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) pollIfVisible(4000);
    });
    window.addEventListener('focus', function () { pollIfVisible(5000); });
  }

  // Native Web Push helpers (Chrome / Edge / Firefox / iOS Home Screen PWA)
  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = window.atob(base64);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  function isWebPushSupported() {
    return (
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window &&
      window.isSecureContext
    );
  }

  let swRegPromise = null;
  function getDuburiServiceWorker() {
    if (!isWebPushSupported()) return Promise.resolve(null);
    if (!swRegPromise) {
      swRegPromise = navigator.serviceWorker.register('/sw.js', { scope: '/' })
        .then(function () { return navigator.serviceWorker.ready; })
        .catch(function () { swRegPromise = null; return null; });
    }
    return swRegPromise;
  }

  async function syncPushSubscriptionToWorker(sub) {
    if (!sub || !getSession()) return { ok: false, status: 401 };
    await ensureWorkerSession();
    const jsonSub = typeof sub.toJSON === 'function' ? sub.toJSON() : sub;
    const res = await fetch('/api/push/subscribe', {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(jsonSub)
    });
    return { ok: Boolean(res && res.ok), status: res ? res.status : 0 };
  }

  async function fetchPushPublicKeyWithRetry() {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch('/api/push/public-key', {
          cache: 'no-store',
          credentials: 'include',
          headers: { 'Accept': 'application/json' }
        });
        const ct = (res.headers.get('Content-Type') || '').toLowerCase();
        const data = ct.includes('application/json') ? await res.json().catch(() => null) : null;
        if (res.ok && data && data.publicKey) return data.publicKey;
      } catch (_) {}
      if (attempt === 0) await new Promise(function (r) { setTimeout(r, 450); });
    }
    return '';
  }

  async function ensureBrowserPushSubscribed(promptUser) {
    if (!isWebPushSupported()) {
      if (promptUser) showToast('Push alerts require HTTPS in Chrome, Edge, Firefox, or iOS Home Screen.', true);
      return { ok: false, state: 'unsupported' };
    }
    if (!getSession()) return { ok: false, state: 'unauth' };

    try {
      let perm = Notification.permission;
      if (perm === 'default' && promptUser) {
        perm = await Notification.requestPermission();
      }
      if (perm !== 'granted') {
        if (promptUser) {
          showToast(perm === 'denied' ? 'Notifications are blocked in your browser site settings.' : 'Notification permission was not granted.', true);
        }
        return { ok: false, state: perm };
      }

      const reg = await getDuburiServiceWorker();
      if (!reg || !reg.pushManager) {
        if (promptUser) showToast('Service worker could not register on this browser.', true);
        return { ok: false, state: 'unsupported' };
      }

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        const pubKey = await fetchPushPublicKeyWithRetry();
        if (!pubKey) {
          if (promptUser) showToast('Could not reach push server. Please refresh once and try again.', true);
          return { ok: false, state: 'error' };
        }
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(pubKey)
        });
      }

      const syncRes = await syncPushSubscriptionToWorker(sub);
      if (!syncRes.ok) {
        if (promptUser) {
          showToast(
            syncRes.status === 401
              ? 'Please sign out and sign in once to activate device push alerts.'
              : 'Could not save device subscription right now.',
            true
          );
        }
        return { ok: false, state: syncRes.status === 401 ? 'unauth' : 'error' };
      }

      if (promptUser) {
        fetch('/api/push/test', {
          method: 'POST',
          credentials: 'include',
          headers: authHeaders({ 'Content-Type': 'application/json' })
        }).catch(function () {});
        showToast('Device push alerts enabled!');
      }
      return { ok: true, state: 'subscribed', subscription: sub };
    } catch (err) {
      if (promptUser) showToast((err && err.message) ? err.message : 'Could not enable push notifications.', true);
      return { ok: false, state: 'error' };
    }
  }

  async function disableBrowserPush() {
    if (!isWebPushSupported()) return false;
    const reg = await getDuburiServiceWorker();
    if (!reg || !reg.pushManager) return false;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      const ep = sub.endpoint;
      await sub.unsubscribe().catch(function () {});
      await fetch('/api/push/unsubscribe', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ endpoint: ep })
      }).catch(function () {});
    }
    showToast('Device push alerts paused.');
    return true;
  }

  window.duburiEnablePush = function () { return ensureBrowserPushSubscribed(true); };
  window.duburiDisablePush = disableBrowserPush;

  // Beautiful automatic Duburi soft-prompt card for signed-in users (triggers native Chrome Allow on click & saves permanently)
  const PUSH_PROMPT_DISMISS_KEY = 'duburi_push_prompt_dismissed_at';
  function maybeShowPushSoftPrompt() {
    if (!getSession() || !isWebPushSupported()) return;
    if (Notification.permission !== 'default') return;
    if (document.getElementById('duburi-push-prompt')) return;
    try {
      const dismissedAt = Number(localStorage.getItem(PUSH_PROMPT_DISMISS_KEY) || 0);
      if (dismissedAt && (Date.now() - dismissedAt) < 1000 * 60 * 60 * 24 * 14) return;
    } catch (_) {}

    setTimeout(function () {
      if (!getSession() || Notification.permission !== 'default') return;
      if (document.getElementById('duburi-push-prompt')) return;

      const card = document.createElement('aside');
      card.id = 'duburi-push-prompt';
      card.className = 'duburi-push-prompt';
      card.setAttribute('role', 'dialog');
      card.setAttribute('aria-label', 'Enable Duburi notifications');
      card.innerHTML =
        '<button type="button" class="duburi-push-prompt__close" data-push-dismiss aria-label="Dismiss">&times;</button>' +
        '<div class="duburi-push-prompt__icon" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
            '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>' +
            '<path d="M13.73 21a2 2 0 0 1-3.46 0"/>' +
          '</svg>' +
        '</div>' +
        '<div class="duburi-push-prompt__body">' +
          '<strong class="duburi-push-prompt__title">Never miss a reply or release</strong>' +
          '<p class="duburi-push-prompt__desc">Allow instant notifications on this device for new messages, replies, and Duburi updates.</p>' +
          '<div class="duburi-push-prompt__actions">' +
            '<button type="button" class="duburi-push-prompt__allow" data-push-allow>Allow Notifications</button>' +
            '<button type="button" class="duburi-push-prompt__later" data-push-dismiss>Not now</button>' +
          '</div>' +
        '</div>';

      document.body.appendChild(card);
      requestAnimationFrame(function () { card.classList.add('is-visible'); });

      function hideCard(rememberDismiss) {
        if (rememberDismiss) {
          try { localStorage.setItem(PUSH_PROMPT_DISMISS_KEY, String(Date.now())); } catch (_) {}
        }
        card.classList.remove('is-visible');
        setTimeout(function () { if (card.parentNode) card.remove(); }, 260);
      }

      card.querySelectorAll('[data-push-dismiss]').forEach(function (el) {
        el.addEventListener('click', function () { hideCard(true); });
      });

      const allowBtn = card.querySelector('[data-push-allow]');
      if (allowBtn) {
        allowBtn.addEventListener('click', async function () {
          allowBtn.disabled = true;
          allowBtn.textContent = 'Enabling…';
          const res = await ensureBrowserPushSubscribed(true);
          if (res && res.ok) {
            hideCard(false);
          } else if (Notification.permission === 'denied') {
            hideCard(true);
          } else {
            allowBtn.disabled = false;
            allowBtn.textContent = 'Allow Notifications';
          }
        });
      }
    }, 1800);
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

    if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
      try { document.exitFullscreen().catch(function () {}); } catch (_) {}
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
    const kindAttr = btn.getAttribute('data-item-kind') || '';
    const monthsRaw = parseInt(btn.getAttribute('data-item-months') || '0', 10);
    const monthsVal = (kindAttr === 'tuition' && Number.isFinite(monthsRaw) && monthsRaw >= 1) ? Math.min(36, monthsRaw) : (kindAttr === 'tuition' ? 1 : 0);
    const item = {
      item_type: btn.getAttribute('data-item-type') === 'book' ? 'book' : 'course',
      item_kind: kindAttr === 'tuition' ? 'tuition' : (btn.getAttribute('data-item-type') === 'book' ? 'book' : 'course'),
      item_id: btn.getAttribute('data-item-id') || '',
      item_title: btn.getAttribute('data-item-title') || 'Premium Item',
      price: btn.getAttribute('data-item-price') || '',
      months: monthsVal,
      product_code: btn.getAttribute('data-item-code') || '',
      open_url: btn.getAttribute('data-open-url') || ''
    };
    if (btn.getAttribute('data-allow-renew') === '1') {
      try { sessionStorage.setItem(PENDING_ACCESS_KEY, JSON.stringify(item)); } catch (_) {}
      const s = getSession();
      if (!s) { window.location.href = 'account.html?redirect=' + encodeURIComponent('messages.html'); return; }
      window.location.href = 'messages.html';
      return;
    }
    openGetAccessFlow(item);
  });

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
    const stamp = m._failed ? 'Failed to send' : (m._pending ? 'Sending…' : fmtChatStamp(m.created_at));
    const stateCls = m._failed ? ' is-failed' : (m._pending ? ' is-sending' : '');
    const idAttr = m.id ? (' data-msg-id="' + escHtml(m.id) + '"') : '';

    // Pure text message -> faithful pill bubble with corner accent dot & timestamp below!
    if (m.message_type === 'text' || !m.message_type) {
      return (
        '<div class="mchat-row ' + (isMine ? 'is-mine' : 'is-other') + stateCls + '"' + idAttr + '>' +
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
          const mLabel = (it.item_kind === 'tuition' && Number(it.months) >= 1)
            ? (' · ' + Number(it.months) + (Number(it.months) === 1 ? ' month' : ' months'))
            : '';
          return '<span class="chat-item-tag">' +
            (it.product_code ? '<code class="chat-item-tag__code">' + escHtml(it.product_code) + '</code>' : '') +
            '<span class="chat-item-tag__title">' + escHtml(it.item_title) + escHtml(mLabel) + '</span>' +
            (it.price ? ('<strong class="chat-item-tag__price">' + escHtml(it.price) + (it.item_kind === 'tuition' ? ' / month' : '') + '</strong>') : '') +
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
      '<div class="mchat-row ' + (isMine ? 'is-mine' : 'is-other') + stateCls + '"' + idAttr + '>' +
        cardHtml +
        '<span class="mchat-time">' + escHtml(stamp) + '</span>' +
      '</div>'
    );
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

      const headEl = pop.querySelector('.header-notif-popover__head');
      let pushBar = pop.querySelector('[data-push-bar]');
      if (!pushBar && isWebPushSupported()) {
        pushBar = document.createElement('div');
        pushBar.className = 'header-notif-push-bar';
        pushBar.setAttribute('data-push-bar', '1');
        pushBar.innerHTML =
          '<span class="header-notif-push-bar__txt" data-push-status>Phone &amp; browser alerts</span>' +
          '<button type="button" class="header-notif-push-bar__btn" data-push-toggle>Enable alerts</button>';
        if (headEl && headEl.parentNode) {
          headEl.parentNode.insertBefore(pushBar, headEl.nextSibling);
        } else {
          pop.insertBefore(pushBar, listEl);
        }
      }

      async function syncPushBarUI() {
        if (!pushBar || !isWebPushSupported()) return;
        const stEl = pushBar.querySelector('[data-push-status]');
        const tgBtn = pushBar.querySelector('[data-push-toggle]');
        if (!stEl || !tgBtn) return;
        const perm = Notification.permission;
        if (perm === 'denied') {
          stEl.textContent = 'Blocked in browser settings';
          tgBtn.textContent = 'Blocked';
          tgBtn.disabled = true;
          tgBtn.classList.remove('is-on');
          return;
        }
        const reg = await getDuburiServiceWorker();
        const sub = reg && reg.pushManager ? await reg.pushManager.getSubscription().catch(() => null) : null;
        if (perm === 'granted' && sub) {
          stEl.textContent = 'Device alerts active';
          tgBtn.textContent = 'On ✓';
          tgBtn.disabled = false;
          tgBtn.classList.add('is-on');
        } else {
          stEl.textContent = 'Get instant phone alerts';
          tgBtn.textContent = 'Enable';
          tgBtn.disabled = false;
          tgBtn.classList.remove('is-on');
        }
      }

      if (pushBar) {
        const tgBtn = pushBar.querySelector('[data-push-toggle]');
        if (tgBtn) {
          tgBtn.addEventListener('click', async function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            tgBtn.disabled = true;
            if (tgBtn.classList.contains('is-on')) {
              await disableBrowserPush();
            } else {
              await ensureBrowserPushSubscribed(true);
            }
            await syncPushBarUI();
          });
        }
      }

      async function openAndLoadPopover() {
        pop.hidden = false;
        btn.setAttribute('aria-expanded', 'true');
        syncPushBarUI();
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

    const guestRenderedIds = new Set();
    let guestLastAt = '';
    let guestPollBusy = false;

    function appendGuestMessage(m) {
      if (!threadLog || !m) return null;
      if (m.id && guestRenderedIds.has(m.id)) return null;
      if (m.id) guestRenderedIds.add(m.id);
      if (m.created_at && !m._pending && (!guestLastAt || m.created_at > guestLastAt)) guestLastAt = m.created_at;
      if (threadWrap) threadWrap.hidden = false;
      const tmp = document.createElement('div');
      tmp.innerHTML = renderCleanChatMessageHtml(m, false);
      const node = tmp.firstElementChild;
      if (node) {
        threadLog.appendChild(node);
        threadLog.scrollTop = threadLog.scrollHeight;
      }
      return node;
    }

    async function loadExistingConversation(incremental) {
      const curSess = getSession();
      const gTok = !curSess ? getStoredGuestToken() : '';
      if (!curSess && !gTok) return;
      if (incremental && (guestPollBusy || document.hidden || !guestLastAt)) return;

      if (incremental) guestPollBusy = true;
      try {
        if (curSess) await ensureWorkerSession();
        const afterQs = (incremental && guestLastAt) ? ('&after=' + encodeURIComponent(guestLastAt)) : '';
        const qs = curSess
          ? ('?markRead=1' + afterQs)
          : ('?guest_token=' + encodeURIComponent(gTok) + '&markRead=1' + afterQs);
        const hdrs = curSess ? authHeaders() : { 'Accept': 'application/json', 'X-Duburi-Guest-Token': gTok };

        const res = await fetch('/api/messages' + qs, { credentials: 'include', headers: hdrs });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) return;
        const msgs = Array.isArray(data.messages) ? data.messages : [];
        if (!msgs.length) return;
        if (incremental) {
          msgs.forEach(appendGuestMessage);
        } else {
          if (threadWrap) threadWrap.hidden = false;
          guestRenderedIds.clear();
          guestLastAt = '';
          msgs.forEach(function (m) {
            if (m.id) guestRenderedIds.add(m.id);
            if (m.created_at && (!guestLastAt || m.created_at > guestLastAt)) guestLastAt = m.created_at;
          });
          if (threadLog) {
            threadLog.innerHTML = msgs.map(m => renderCleanChatMessageHtml(m, false)).join('');
            threadLog.scrollTop = threadLog.scrollHeight;
          }
        }
        if (!curSess && guestLbl) {
          let gp = {};
          try { gp = JSON.parse(localStorage.getItem(GUEST_PROFILE_KEY) || '{}') || {}; } catch (_) {}
          guestLbl.textContent = (gp.name ? (gp.name + ' · ') : '') + 'Guest User';
        }
      } catch (_) {
      } finally {
        if (incremental) guestPollBusy = false;
      }
    }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const bodyTxt = (msgIn?.value || '').trim();
      if (!bodyTxt) {
        showToast('Please write your message before sending.', true);
        return;
      }

      const curSess = getSession();
      const gTok = !curSess ? ensureGuestToken() : '';
      const gName = (nameIn?.value || '').trim();
      const gEmail = (emailIn?.value || '').trim();

      // Optimistic instant bubble + immediate input clear (zero blocking!)
      const tempId = 'tmp-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
      const optimisticMsg = {
        id: tempId,
        sender_role: 'user',
        message_type: 'text',
        body: bodyTxt,
        created_at: new Date().toISOString(),
        _pending: true
      };
      if (msgIn) msgIn.value = '';
      if (!curSess && guestLbl) guestLbl.textContent = (gName ? (gName + ' · ') : '') + 'Guest User';
      const pendingNode = appendGuestMessage(optimisticMsg);

      try {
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
        if (data.message) {
          guestRenderedIds.delete(tempId);
          if (data.message.id) guestRenderedIds.add(data.message.id);
          if (data.message.created_at && (!guestLastAt || data.message.created_at > guestLastAt)) guestLastAt = data.message.created_at;
          if (pendingNode && pendingNode.parentNode) {
            const rep = document.createElement('div');
            rep.innerHTML = renderCleanChatMessageHtml(data.message, false);
            if (rep.firstElementChild) pendingNode.replaceWith(rep.firstElementChild);
          }
        }
        if (fbEl) {
          fbEl.innerHTML = '<strong>Message received.</strong> You can keep chatting right here or open <a href="messages.html" style="text-decoration:underline;font-weight:700;">Messages</a> anytime to see Admin&rsquo;s reply.';
          fbEl.classList.add('is-visible');
        }
      } catch (err) {
        if (pendingNode) {
          pendingNode.classList.remove('is-sending');
          pendingNode.classList.add('is-failed');
          const tEl = pendingNode.querySelector('.mchat-time');
          if (tEl) tEl.textContent = 'Failed to send';
        }
        showToast(err.message || 'Could not send message.', true);
      }
    });

    await loadExistingConversation(false);
    setInterval(function () { loadExistingConversation(true); }, 4000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) loadExistingConversation(true);
    });
  }


  window.__DuburiCommerce = {
    GUEST_PROFILE_KEY,
    LEGACY_SESS_KEY,
    PENDING_ACCESS_KEY,
    SESSION_KEY,
    WORKER_SESS_KEY,
    authHeaders,
    computeAutoTotal,
    ensureWorkerSession,
    escHtml,
    fmtChatStamp,
    fmtTime,
    getSession,
    getStoredGuestToken,
    refreshUnreadAndAccess,
    renderCleanChatMessageHtml,
    renderPinnedRequestsHtml,
    showToast
  };

  document.addEventListener('DOMContentLoaded', function () {
    window.duburiEnsureAccessLoaded();
    startLiveNotificationSync();
    initHeaderNotificationBell();
    initContactGuestChat();
    if (getSession() && isWebPushSupported()) {
      if (Notification.permission === 'granted') {
        ensureBrowserPushSubscribed(false).catch(function () {});
      } else if (Notification.permission === 'default') {
        maybeShowPushSoftPrompt();
      }
    }
  });
})();
