/* Duburi Account Portal, Member Dashboard, Messages App & Notifications (account.html, messages.html, notifications.html) */
(function () {
  'use strict';
  const __W = window.__DuburiWritings;
  if (!__W) return;
  const {
    BADGE_ICONS,
    buildDuburiAuthHeaders,
    calcReadTime,
    deleteComment,
    escHtml,
    fetchComments,
    fetchSavedWritingIds,
    fetchWritings,
    formatDate,
    formatDateTime,
    getAllProgress,
    getCoverSrc,
    getInitial,
    getRoleLabel,
    getSafeRedirect,
    getSession,
    getUserBadges,
    getUserReactions,
    groupThreads,
    hasStudioAccess,
    isPrivateItem,
    markUserAdminRepliesRead,
    normalizeAllowedUsers,
    postReply,
    renderBadgePillHtml,
    setTxt,
    showToast,
    signIn,
    signOut,
    signUp,
    toggleBookmark,
    updateOwnPassword,
    updateOwnProfile
  } = __W;

  /* ========================================================================
     PAGE 3: UNIFIED ACCOUNT PORTAL & MODERN MEMBER DASHBOARD (account.html)
     ======================================================================== */
  async function initAccountPage() {
    const authGate = document.getElementById('account-auth-gate');
    const memberDash = document.getElementById('member-dashboard');
    if (!authGate || !memberDash) return;

    const signinForm = document.getElementById('unified-signin-form');
    const signupForm = document.getElementById('unified-signup-form');
    const inErr = document.getElementById('auth-in-error');
    const upErr = document.getElementById('auth-up-error');
    const portalTitle = document.getElementById('auth-portal-title');
    const portalSub = document.getElementById('auth-portal-sub');

    function switchAuthTab(mode) {
      const isUp = mode === 'signup';
      authGate.querySelectorAll('[data-auth-tab]').forEach(function (b) {
        const active = b.getAttribute('data-auth-tab') === mode;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      if (signinForm) { signinForm.hidden = isUp; if (!isUp && typeof window.duburiAnimateIn === 'function') window.duburiAnimateIn(signinForm); }
      if (signupForm) { signupForm.hidden = !isUp; if (isUp && typeof window.duburiAnimateIn === 'function') window.duburiAnimateIn(signupForm); }
      if (inErr) inErr.hidden = true;
      if (upErr) upErr.hidden = true;
      if (portalTitle) portalTitle.textContent = isUp ? 'Create Account' : 'Sign In';
      if (portalSub) {
        portalSub.textContent = isUp
          ? 'Create a free account to get started.'
          : 'Sign in to your account to continue.';
      }
    }

    authGate.querySelectorAll('[data-auth-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        switchAuthTab(b.getAttribute('data-auth-tab') || 'signin');
      });
    });

    authGate.querySelectorAll('.js-pw-toggle').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const inp = document.getElementById(btn.getAttribute('data-target') || '');
        if (!inp) return;
        const show = inp.type === 'password';
        inp.type = show ? 'text' : 'password';
        btn.textContent = show ? 'Hide' : 'Show';
      });
    });

    const urlParams = new URLSearchParams(window.location.search);
    if (window.location.hash === '#signup' || urlParams.get('mode') === 'signup') {
      switchAuthTab('signup');
    }

    if (signinForm) {
      signinForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (inErr) { inErr.hidden = true; inErr.textContent = ''; }
        const btn = signinForm.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        try {
          const sess = await signIn(
            document.getElementById('auth-in-email').value,
            document.getElementById('auth-in-password').value
          );
          const redir = getSafeRedirect();
          if (redir) {
            window.location.href = redir;
            return;
          }
          try {
            if (sessionStorage.getItem('duburi_pending_access_v94')) {
              window.location.href = 'messages.html';
              return;
            }
          } catch (_) {}
          if (hasStudioAccess(sess.role)) {
            window.location.href = 'admin.html';
            return;
          }
          showToast('Welcome back, ' + sess.name + '.');
          window.duburiSwitchMemberView = switchMemberView;
    await bootMemberDashboard();
        } catch (err) {
          if (inErr) {
            inErr.textContent = err.message || 'Sign in failed.';
            inErr.hidden = false;
          }
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    }

    if (signupForm) {
      signupForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (upErr) { upErr.hidden = true; upErr.textContent = ''; }
        const pw = document.getElementById('auth-up-password').value;
        const conf = document.getElementById('auth-up-confirm').value;
        if (pw !== conf) {
          if (upErr) { upErr.textContent = 'Passwords do not match. Please re-enter carefully.'; upErr.hidden = false; }
          return;
        }
        const btn = signupForm.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        try {
          const res = await signUp(
            document.getElementById('auth-up-name').value,
            document.getElementById('auth-up-email').value,
            pw,
            document.getElementById('auth-up-gender')?.value || ''
          );
          if (res && res.pendingConfirmation) {
            showToast('Account created! Please check your email to confirm, then sign in.');
            switchAuthTab('signin');
            return;
          }
          const redir = getSafeRedirect();
          if (redir) {
            window.location.href = redir;
            return;
          }
          try {
            if (sessionStorage.getItem('duburi_pending_access_v94')) {
              window.location.href = 'messages.html';
              return;
            }
          } catch (_) {}
          showToast('Welcome to Duburi! Your account is ready.');
          await bootMemberDashboard();
        } catch (err) {
          if (upErr) {
            upErr.textContent = err.message || 'Could not create account.';
            upErr.hidden = false;
          }
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    }

    let memberWritings = [];
    let memberComments = [];
    let memberSavedIds = [];
    let memberBooks = [];
    let memberBound = false;

    function switchMemberView(view) {
      memberDash.querySelectorAll('[data-member-nav]').forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-member-nav') === view);
      });
      memberDash.querySelectorAll('[data-member-view]').forEach(function (p) {
        const show = p.getAttribute('data-member-view') === view;
        p.hidden = !show;
        if (show && typeof window.duburiAnimateIn === 'function') window.duburiAnimateIn(p);
      });
      if (view === 'replies') {
        const s = getSession();
        if (s) {
          markUserAdminRepliesRead(s.id, s.email).then(function () {
            const b1 = document.getElementById('member-nav-replies-badge');
            const b2 = document.getElementById('member-mob-replies-dot');
            if (b1) b1.classList.remove('studio-nav__count--alert');
            if (b2) b2.hidden = true;
          });
        }
      }
      window.dispatchEvent(new CustomEvent('duburi:member-view', { detail: { view: view } }));
    }

    function renderMemberData() {
      const sess = getSession();
      if (!sess) return;

      const allThreads = groupThreads(memberComments);
      const myThreads = allThreads.filter(th =>
        th.root.user_id === sess.id || (th.root.author_email && th.root.author_email.toLowerCase() === sess.email.toLowerCase())
      );
      // STRICT REQUIREMENT: Only threads where Admin/Moderator has replied to this user!
      const adminRepliedThreads = myThreads.filter(th => th.hasAdminReply);
      const unreadCount = adminRepliedThreads.filter(th => th.hasUnreadAdminReply).length;
      const reactions = getUserReactions();
      const likedCount = Object.values(reactions).filter(v => v === 'like').length;

      setTxt('mkpi-replies', adminRepliedThreads.length);
      setTxt('mkpi-comments', myThreads.length);
      setTxt('mkpi-saved', memberSavedIds.length);
      setTxt('mkpi-liked', likedCount);
      setTxt('member-nav-comments-count', myThreads.length);
      setTxt('member-nav-saved-count', memberSavedIds.length);

      const repBadge = document.getElementById('member-nav-replies-badge');
      if (repBadge) {
        repBadge.textContent = String(unreadCount > 0 ? unreadCount : adminRepliedThreads.length);
        repBadge.classList.toggle('studio-nav__count--alert', unreadCount > 0);
      }
      const mobDot = document.getElementById('member-mob-replies-dot');
      if (mobDot) {
        mobDot.textContent = String(unreadCount);
        mobDot.hidden = unreadCount === 0;
      }

      // Continue Reading Section
      const contSec = document.getElementById('member-continue-section');
      const contList = document.getElementById('member-continue-list');
      const progMap = getAllProgress();
      const inProgress = memberWritings
        .filter(w => progMap[w.slug] && progMap[w.slug].percent >= 6 && progMap[w.slug].percent < 95)
        .slice(0, 2);
      if (contSec && contList) {
        if (inProgress.length) {
          contSec.hidden = false;
          contList.innerHTML = inProgress.map(w => {
            const pct = progMap[w.slug].percent;
            const href = 'writing.html?slug=' + encodeURIComponent(w.slug);
            return (
              '<article class="studio-wcard">' +
                '<div class="studio-wcard__media-wrap">' +
                  '<a href="' + href + '" class="studio-wcard__media"><img src="' + getCoverSrc(w) + '" width="640" height="360" loading="lazy" decoding="async" alt=""></a>' +
                  '<span class="studio-wcard__badge studio-wcard__badge--live"><span class="studio-wcard__badge-dot" aria-hidden="true"></span>' + pct + '% Read</span>' +
                '</div>' +
                '<div class="studio-wcard__body">' +
                  '<div class="studio-wcard__eyebrow"><span class="studio-wcard__cat">' + escHtml(w.category) + '</span><span class="studio-wcard__dot">&middot;</span><span>' + escHtml(calcReadTime(w.body)) + '</span></div>' +
                  '<h3 class="studio-wcard__title"><a href="' + href + '">' + escHtml(w.title) + '</a></h3>' +
                  '<div class="writing-card__resume-bar" style="margin-bottom:1.15rem;"><span style="width:' + pct + '%"></span></div>' +
                  '<div class="studio-wcard__actions">' +
                    '<a href="' + href + '" class="studio-wcard__pill studio-wcard__pill--primary" style="text-decoration:none;">Continue Reading &rarr;</a>' +
                  '</div>' +
                '</div>' +
              '</article>'
            );
          }).join('');
        } else {
          contSec.hidden = true;
        }
      }

      // Private Writings & Private Books Explicitly Shared With This Member
      const privSec = document.getElementById('member-private-section');
      const privList = document.getElementById('member-private-list');
      if (privSec && privList && sess && sess.email) {
        const myEmail = String(sess.email).trim().toLowerCase();
        const myPrivWritings = memberWritings.filter(w =>
          isPrivateItem(w) && (sess.role === 'admin' || normalizeAllowedUsers(w.allowed_users).includes(myEmail))
        );
        let myPrivBooks = [];
        try {
          const bArr = Array.isArray(memberBooks) && memberBooks.length
            ? memberBooks
            : JSON.parse(localStorage.getItem('duburi_books_v57_store') || '[]');
          if (Array.isArray(bArr)) {
            myPrivBooks = bArr.filter(b =>
              b && b.status !== 'draft' && isPrivateItem(b) &&
              (sess.role === 'admin' || normalizeAllowedUsers(b.allowed_users).includes(myEmail))
            );
          }
        } catch (_) {}

        const cards = []
          .concat(myPrivWritings.map(w =>
            '<a href="writing.html?slug=' + encodeURIComponent(w.slug) + '" class="member-private-card">' +
              '<span class="eco-tag eco-tag--live">&#128274; Private Writing</span>' +
              '<strong>' + escHtml(w.title) + '</strong>' +
              '<span>' + escHtml(w.category) + ' &middot; Open &rarr;</span>' +
            '</a>'
          ))
          .concat(myPrivBooks.map(b =>
            '<a href="book.html?slug=' + encodeURIComponent(b.slug) + '" class="member-private-card">' +
              '<span class="eco-tag eco-tag--live">&#128274; Private Book</span>' +
              '<strong>' + escHtml(b.title_en || b.title_bn) + '</strong>' +
              '<span>' + escHtml(b.category || 'Book') + ' &middot; Read Book &rarr;</span>' +
            '</a>'
          ));

        if (cards.length) {
          privSec.hidden = false;
          privList.innerHTML = cards.join('');
        } else {
          privSec.hidden = true;
        }
      }

      // Saved Writings List
      const savedHost = document.getElementById('member-saved-list');
      if (savedHost) {
        const savedWritings = memberWritings.filter(w => memberSavedIds.includes(w.id));
        if (!savedWritings.length) {
          savedHost.innerHTML =
            '<div class="admin-empty">' +
              '<p>No saved writings yet. Click <strong>Save</strong> on any writing to build your quiet reading collection.</p>' +
              '<a href="writings.html" class="btn btn--coral btn--sm" style="margin-top:1.25rem;">Explore Writings &rarr;</a>' +
            '</div>';
        } else {
          savedHost.innerHTML = savedWritings.map(w => {
            const href = 'writing.html?slug=' + encodeURIComponent(w.slug);
            return (
              '<article class="studio-wcard">' +
                '<div class="studio-wcard__media-wrap">' +
                  '<a href="' + href + '" class="studio-wcard__media"><img src="' + getCoverSrc(w) + '" width="640" height="360" loading="lazy" decoding="async" alt=""></a>' +
                  '<span class="studio-wcard__badge studio-wcard__badge--live"><span class="studio-wcard__badge-dot" aria-hidden="true"></span>Saved</span>' +
                '</div>' +
                '<div class="studio-wcard__body">' +
                  '<div class="studio-wcard__eyebrow"><span class="studio-wcard__cat">' + escHtml(w.category) + '</span><span class="studio-wcard__dot">&middot;</span><time>' + escHtml(formatDate(w.published_at)) + '</time></div>' +
                  '<h3 class="studio-wcard__title"><a href="' + href + '">' + escHtml(w.title) + '</a></h3>' +
                  (w.bn_subtitle ? '<p class="studio-wcard__bn">' + escHtml(w.bn_subtitle) + '</p>' : '') +
                  '<p class="studio-wcard__excerpt">' + escHtml(w.excerpt) + '</p>' +
                  '<div class="studio-wcard__actions">' +
                    '<a href="' + href + '" class="studio-wcard__pill studio-wcard__pill--primary" style="text-decoration:none;">Read Writing &rarr;</a>' +
                    '<button type="button" class="studio-wcard__pill studio-wcard__pill--muted" data-unsave-id="' + escHtml(w.id) + '">Remove</button>' +
                  '</div>' +
                '</div>' +
              '</article>'
            );
          }).join('');
        }
      }
    }

    async function fetchMemberBooksSafe() {
      try {
        const res = await fetch('/api/books', {
          credentials: 'include',
          headers: buildDuburiAuthHeaders({ 'Accept': 'application/json' })
        });
        const ct = (res.headers.get('Content-Type') || '').toLowerCase();
        if (res.ok && ct.includes('application/json')) {
          const data = await res.json();
          if (data && data.ok && Array.isArray(data.books)) return data.books;
        }
      } catch (_) {}
      try {
        const raw = localStorage.getItem('duburi_books_v57_store');
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
      } catch (_) {
        return [];
      }
    }

    async function refreshMemberData() {
      const [wList, cList, sIds, bList] = await Promise.all([
        fetchWritings(false),
        fetchComments(),
        fetchSavedWritingIds(),
        fetchMemberBooksSafe()
      ]);
      memberWritings = wList;
      memberComments = cList;
      memberSavedIds = sIds;
      memberBooks = bList;
      renderMemberData();
    }

    function bindMemberControls() {
      if (memberBound) return;
      memberBound = true;

      memberDash.addEventListener('click', async function (e) {
        const navBtn = e.target.closest('[data-member-nav]');
        if (navBtn) {
          switchMemberView(navBtn.getAttribute('data-member-nav') || 'overview');
          return;
        }
        const delBtn = e.target.closest('[data-member-del-cmt]');
        if (delBtn) {
          const cid = delBtn.getAttribute('data-member-del-cmt');
          if (!window.confirm('Delete this comment permanently?')) return;
          try {
            await deleteComment(cid);
            showToast('Comment deleted.');
            await refreshMemberData();
          } catch (err) {
            showToast(err.message || 'Delete failed.', true);
          }
          return;
        }
        const unsaveBtn = e.target.closest('[data-unsave-id]');
        if (unsaveBtn) {
          const wid = unsaveBtn.getAttribute('data-unsave-id');
          const w = memberWritings.find(x => x.id === wid);
          if (w) {
            await toggleBookmark(w);
            showToast('Removed from Saved Writings.');
            await refreshMemberData();
          }
        }
      });

      memberDash.addEventListener('submit', async function (e) {
        const repForm = e.target.closest('[data-member-reply-root]');
        if (repForm) {
          e.preventDefault();
          const rid = repForm.getAttribute('data-member-reply-root');
          const threads = groupThreads(memberComments);
          const th = threads.find(t => t.root.id === rid);
          const ta = repForm.querySelector('textarea');
          const btn = repForm.querySelector('button[type="submit"]');
          if (!th || !ta) return;
          if (btn) btn.disabled = true;
          try {
            await postReply(th.root, th.replies, ta.value);
            ta.value = '';
            showToast('Reply sent to Duburi Admin.');
            await refreshMemberData();
          } catch (err) {
            showToast(err.message || 'Could not send reply.', true);
          } finally {
            if (btn) btn.disabled = false;
          }
        }
      });

      memberDash.querySelectorAll('.js-member-signout').forEach(function (b) {
        b.addEventListener('click', function () {
          signOut();
          memberDash.hidden = true;
          authGate.hidden = false;
          if (signinForm) signinForm.reset();
          if (signupForm) signupForm.reset();
          window.scrollTo({ top: 0, behavior: 'auto' });
          showToast('Signed out cleanly.');
        });
      });

      const profForm = document.getElementById('member-profile-form');
      if (profForm) {
        profForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          try {
            const updated = await updateOwnProfile(
              document.getElementById('mp-name').value,
              document.getElementById('mp-bio').value,
              document.getElementById('mp-gender')?.value || ''
            );
            const hName = document.getElementById('member-hero-name');
            const hAv = document.getElementById('member-hero-avatar');
            if (hName) hName.textContent = updated.name;
            if (hAv) hAv.textContent = getInitial(updated.name);
            showToast('Profile updated.');
            await refreshMemberData();
          } catch (err) {
            showToast(err.message || 'Could not update profile.', true);
          }
        });
      }

      const pwForm = document.getElementById('member-password-form');
      if (pwForm) {
        pwForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          const cur = document.getElementById('mp-cur-pw').value;
          const nw = document.getElementById('mp-new-pw').value;
          const cf = document.getElementById('mp-conf-pw').value;
          if (nw !== cf) { showToast('New passwords do not match.', true); return; }
          try {
            await updateOwnPassword(cur, nw);
            pwForm.reset();
            showToast('Password updated successfully.');
          } catch (err) {
            showToast(err.message || 'Could not update password.', true);
          }
        });
      }
    }

    async function bootMemberDashboard() {
      let sess = getSession();
      if (!sess) {
        authGate.hidden = false;
        memberDash.hidden = true;
        const reqAuthTab = (new URLSearchParams(window.location.search).get('tab') || '').toLowerCase();
        if (reqAuthTab === 'signup') switchAuthTab('signup');
        return;
      }
      try {
      } catch (err) {
        showToast(err.message, true);
        authGate.hidden = false;
        memberDash.hidden = true;
        return;
      }

      if (hasStudioAccess(sess.role) && urlParams.get('view') !== 'member') {
        const reqT = (urlParams.get('tab') || '').toLowerCase();
        if (reqT === 'messages') { window.location.href = 'messages.html'; return; }
        const destV = reqT === 'notifications' ? '?view=notifications'
          : (reqT === 'profile' ? '?view=settings' : '');
        window.location.href = 'admin.html' + destV;
        return;
      }

      authGate.hidden = true;
      memberDash.hidden = false;

      setTxt('member-hero-avatar', getInitial(sess.name));
      setTxt('member-hero-name', sess.name || 'Duburi Member');
      setTxt('member-hero-email', sess.email);
      setTxt('member-role-pill', getRoleLabel(sess.role));
      setTxt('member-since-text', sess.created_at ? ('Joined ' + formatDateTime(sess.created_at)) : '');
      const myBadges = getUserBadges(sess);
      const heroBadgesEl = document.getElementById('member-hero-badges');
      if (heroBadgesEl) heroBadgesEl.innerHTML = myBadges.map(b => renderBadgePillHtml(b, { size: 'sm' })).join('');
      const bSec = document.getElementById('member-badges-section');
      const bGrid = document.getElementById('member-badges-grid');
      if (bSec && bGrid) {
        if (myBadges.length) {
          bSec.hidden = false;
          bGrid.innerHTML = myBadges.map(function (b) {
            const ic = BADGE_ICONS[b.icon] || BADGE_ICONS.compass;
            return (
              '<div class="member-badge-tile">' +
                '<span class="member-badge-tile__ic duburi-badge--' + escHtml(b.color || 'ocean') + '" aria-hidden="true">' + ic + '</span>' +
                '<div class="member-badge-tile__meta">' +
                  '<div class="member-badge-tile__name">' + escHtml(b.name) + '</div>' +
                  '<div class="member-badge-tile__short">' + escHtml(b.short) + '</div>' +
                '</div>' +
              '</div>'
            );
          }).join('');
        } else {
          bSec.hidden = true;
        }
      }

      const mpName = document.getElementById('mp-name');
      const mpEmail = document.getElementById('mp-email');
      const mpBio = document.getElementById('mp-bio');
      if (mpName) mpName.value = sess.name || '';
      if (mpEmail) mpEmail.value = sess.email || '';
      if (mpBio) mpBio.value = sess.bio || '';
      const mpGen = document.getElementById('mp-gender');
      if (mpGen) mpGen.value = sess.gender || '';

      const studioShortcut = document.getElementById('member-studio-shortcut');
      const studioHeroBtn = document.getElementById('member-hero-studio-btn');
      const staff = hasStudioAccess(sess.role);
      if (studioShortcut) studioShortcut.hidden = !staff;
      if (studioHeroBtn) studioHeroBtn.hidden = !staff;

      bindMemberControls();
      let hasPendingInquiry = false;
      try { hasPendingInquiry = Boolean(sessionStorage.getItem('duburi_pending_access_v94')); } catch (_) {}
      const reqTab = (urlParams.get('tab') || (window.location.hash ? window.location.hash.slice(1) : '')).toLowerCase();
      if (reqTab === 'messages') { window.location.href = 'messages.html'; return; }
      if (['overview', 'tuition', 'notifications', 'purchases', 'saved', 'profile'].includes(reqTab)) {
        switchMemberView(reqTab);
      } else if (hasPendingInquiry) {
        switchMemberView('messages');
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
      try {
        window.dispatchEvent(new CustomEvent('duburi:member-booted', { detail: { email: sess.email } }));
      } catch (_) {}
      try {
        await refreshMemberData();
      } catch (_) {}
    }

    await bootMemberDashboard();
  }


  document.addEventListener('DOMContentLoaded', function () {
    initAccountPage();
  });
})();

(function () {
  'use strict';
  const __C = window.__DuburiCommerce;
  if (!__C) return;
  const {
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
  } = __C;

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
    if (railNotifs) railNotifs.href = 'notifications.html';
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
      try {
        const mParams = new URLSearchParams(window.location.search);
        if (mParams.get('tuition_sent') === '1') {
          showToast('Monthly tuition request sent! Duburi Admin will reply here with payment details.');
          mParams.delete('tuition_sent');
          const cleanQs = mParams.toString();
          window.history.replaceState({}, '', window.location.pathname + (cleanQs ? ('?' + cleanQs) : ''));
        }
      } catch (_) {}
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
          const sB = getSession();
          const rB = sB ? String(sB.role || '').toLowerCase() : '';
          const isStB = rB === 'admin' || rB === 'moderator' || rB === 'writer';
          window.location.href = sB ? (isStB ? 'admin.html' : 'account.html') : 'index.html';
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


  function getIslamicAvatarSvg(gender) {
    const isMale = String(gender || '').trim().toLowerCase() === 'male';
    if (isMale) {
      return (
        '<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Male Islamic scholar icon">' +
          '<rect width="80" height="80" fill="#E8F6F5"/>' +
          '<circle cx="40" cy="40" r="34" fill="#D6EFEA" opacity="0.55"/>' +
          '<path d="M14 78C15.5 61.5 25.5 53 40 53C54.5 53 64.5 61.5 66 78H14Z" fill="#015255"/>' +
          '<path d="M33.5 53.2L40 58.6L46.5 53.2V58.4C44.8 60.2 42.5 61.2 40 61.2C37.5 61.2 35.2 60.2 33.5 58.4V53.2Z" fill="#29B493"/>' +
          '<path d="M40 58.6V73.5" stroke="#00D797" stroke-width="2.2" stroke-linecap="round"/>' +
          '<circle cx="40" cy="63.5" r="1.25" fill="#E8FAF6"/>' +
          '<circle cx="40" cy="68.2" r="1.25" fill="#E8FAF6"/>' +
          '<rect x="35.5" y="45.5" width="9" height="9" rx="4" fill="#A9DAD3"/>' +
          '<path d="M27.5 32.5C27.5 25.5 33.1 20.5 40 20.5C46.9 20.5 52.5 25.5 52.5 32.5V36.2C52.5 43.3 46.9 48.8 40 48.8C33.1 48.8 27.5 43.3 27.5 36.2V32.5Z" fill="#CBEBE7"/>' +
          '<path d="M28.2 36.5C29.4 43.4 34.1 48.8 40 48.8C45.9 48.8 50.6 43.4 51.8 36.5C49.6 39.2 45.6 40.6 40 40.6C34.4 40.6 30.4 39.2 28.2 36.5Z" fill="#015255"/>' +
          '<path d="M26.5 29.2C26.5 20.2 31.8 14.5 40 14.5C48.2 14.5 53.5 20.2 53.5 29.2H26.5Z" fill="#015255"/>' +
          '<path d="M26.8 26.6H53.2" stroke="#00D797" stroke-width="2.4" stroke-linecap="round"/>' +
          '<path d="M31 22.8H49" stroke="#29B493" stroke-width="1.3" stroke-dasharray="2.5 2.5" stroke-linecap="round"/>' +
        '</svg>'
      );
    }
    return (
      '<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Female Islamic scholar icon">' +
        '<rect width="80" height="80" fill="#E8F6F5"/>' +
        '<circle cx="40" cy="40" r="34" fill="#D6EFEA" opacity="0.55"/>' +
        '<path d="M16 78C17.2 57.5 22.5 44 25.4 33.8C27.4 20.6 32.8 14.2 40 14.2C47.2 14.2 52.6 20.6 54.6 33.8C57.5 44 62.8 57.5 64 78H16Z" fill="#015255"/>' +
        '<path d="M22.5 57.5C28.2 63 34 65.5 40 65.5C46 65.5 51.8 63 57.5 57.5C59.8 64 61.5 71 62.2 78H17.8C18.5 71 20.2 64 22.5 57.5Z" fill="#29B493"/>' +
        '<path d="M29.2 32.5C29.2 25.2 33.9 20.8 40 20.8C46.1 20.8 50.8 25.2 50.8 32.5V39.5C50.8 45.2 46 49.4 40 49.4C34 49.4 29.2 45.2 29.2 39.5V32.5Z" fill="#CBEBE7"/>' +
        '<path d="M28.6 30.8C31.6 27.6 35.6 26.2 40 26.2C44.4 26.2 48.4 27.6 51.4 30.8C51.2 23.2 46.5 18.8 40 18.8C33.5 18.8 28.8 23.2 28.6 30.8Z" fill="#033F46"/>' +
        '<path d="M27.6 35.6C31.6 33.4 35.8 32.5 40 32.5C44.2 32.5 48.4 33.4 52.4 35.6L54.2 52.2C49.6 56.4 45 58.6 40 58.6C35 58.6 30.4 56.4 25.8 52.2L27.6 35.6Z" fill="#023A40"/>' +
        '<path d="M28.4 36.2C32.2 34.4 36 33.6 40 33.6C44 33.6 47.8 34.4 51.6 36.2" stroke="#00D797" stroke-width="1.8" stroke-linecap="round"/>' +
        '<path d="M29.5 55.2C33 57.4 36.4 58.6 40 58.6C43.6 58.6 47 57.4 50.5 55.2" stroke="#00D797" stroke-width="1.5" stroke-linecap="round" opacity="0.72"/>' +
      '</svg>'
    );
  }

  function initStudentLiveTuition() {
    const listEl = document.getElementById('member-tuition-list');
    if (!listEl) return;

    const refreshBtn = document.getElementById('member-tuition-refresh');
    const navBadge = document.getElementById('member-nav-tuition-badge');
    const mobDot = document.getElementById('member-mob-tuition-dot');

    let cachedSubs = [];
    let isLoading = false;

    function fmtShortDay(iso) {
      if (!iso) return '—';
      try {
        const d = new Date(iso);
        if (isNaN(d.getTime())) return '—';
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      } catch (_) {
        return '—';
      }
    }

    function fmtMoney(amount, currency) {
      const n = Number(amount) || 0;
      const cur = String(currency || 'BDT').trim().toUpperCase() || 'BDT';
      const s = Number.isInteger(n) ? n.toLocaleString('en-US') : n.toFixed(2);
      return cur === 'USD' ? ('$' + s) : (s + ' ' + cur);
    }

    function fmtAudience(aud) {
      const a = String(aud || 'all').toLowerCase();
      if (a === 'sisters' || a === 'female') return 'Sisters Only';
      if (a === 'brothers' || a === 'male') return 'Brothers Only';
      return 'All';
    }

    function summarizeSchedule(sub) {
      const prog = sub.program || {};
      const sel = (sub.selected_schedule && typeof sub.selected_schedule === 'object') ? sub.selected_schedule : {};
      const days = Array.isArray(sel.days) && sel.days.length
        ? sel.days
        : (Array.isArray(prog.fixed_days) ? prog.fixed_days : []);
      const dayStr = days.length
        ? days.map(function (d) { return String(d).slice(0, 3); }).join(', ')
        : (prog.schedule_type === 'flexible' ? 'Flexible schedule' : 'Weekly cohort');
      const timeStr = sel.preferred_time ? (' · ' + sel.preferred_time) : '';
      const hrs = Number(prog.total_weekly_hours) || 0;
      const hrsDay = Number(prog.hours_per_day) || 0;
      const hrsText = hrs
        ? ((hrsDay ? (hrsDay + ' hr/day · ') : '') + hrs + ' hrs/wk')
        : '';
      return { primary: dayStr + timeStr, secondary: hrsText };
    }

    function renderTeachersHtml(sub) {
      const list = Array.isArray(sub.assigned_tutors) && sub.assigned_tutors.length
        ? sub.assigned_tutors
        : (sub.program && Array.isArray(sub.program.assigned_tutors) ? sub.program.assigned_tutors : []);
      if (!list.length) return '';
      return (
        '<div class="lt-teachers">' +
          '<span class="lt-teachers__lbl">Assigned Teacher' + (list.length > 1 ? 's' : '') + '</span>' +
          list.map(function (tr) {
            return (
              '<a href="tutors.html?tutor=' + encodeURIComponent(tr.slug || tr.id) + '" class="lt-teacher-chip">' +
                '<span class="lt-avatar-xs" aria-hidden="true">' + getIslamicAvatarSvg(tr.gender) + '</span>' +
                '<span>' + escHtml(tr.display_name || 'Duburi Tutor') + '</span>' +
              '</a>'
            );
          }).join('') +
        '</div>'
      );
    }

    function updateTuitionBadges(visibleSubs) {
      const activeCount = visibleSubs.filter(function (s) { return s.status === 'active' && !s.is_expired; }).length;
      const alertNeeded = visibleSubs.some(function (s) {
        return (s.status === 'active' && (s.expiring_soon || Number(s.days_left) <= 3)) || s.status === 'expired' || s.is_expired;
      });
      const shownCount = activeCount || visibleSubs.length;

      if (navBadge) {
        navBadge.textContent = String(shownCount);
        navBadge.classList.toggle('studio-nav__count--alert', alertNeeded);
      }
      if (mobDot) {
        mobDot.textContent = String(shownCount);
        mobDot.hidden = shownCount <= 0;
      }
    }

    function renderSubCard(sub) {
      const prog = sub.program || {};
      const title = prog.title || 'Monthly Tuition Program';
      const audLabel = fmtAudience(prog.audience);
      const sched = summarizeSchedule(sub);
      const priceLabel = prog.monthly_price ? (fmtMoney(prog.monthly_price, prog.currency) + ' / mo') : 'Monthly Tuition';
      const teachersHtml = renderTeachersHtml(sub);

      const isPending = sub.status === 'pending';
      const isActive = sub.status === 'active' && !sub.is_expired && !sub.is_locked;
      const isExpired = !isPending && !isActive;
      const daysElapsed = Math.max(0, Number(sub.days_elapsed) || 0);
      const daysLeft = Math.max(0, Number(sub.days_left) || 0);
      const isExpiringSoon = isActive && (Boolean(sub.expiring_soon) || daysLeft <= 3);

      const cardMod = isExpiringSoon
        ? ' lt-card--expiring'
        : (isExpired ? ' lt-card--expired' : (isPending ? ' lt-card--pending' : ''));

      const statusPill = isPending
        ? '<span class="lt-status-pill lt-status-pill--pending"><span class="lt-status-pill__dot" aria-hidden="true"></span>Pending Admin Verification</span>'
        : (isExpiringSoon
            ? '<span class="lt-status-pill lt-status-pill--expiring"><span class="lt-status-pill__dot" aria-hidden="true"></span>Expiring Soon &middot; ' + daysLeft + (daysLeft === 1 ? ' Day Left' : ' Days Left') + '</span>'
            : (isActive
                ? '<span class="lt-status-pill lt-status-pill--active"><span class="lt-status-pill__dot" aria-hidden="true"></span>Active Tuition</span>'
                : '<span class="lt-status-pill lt-status-pill--expired"><span class="lt-status-pill__dot" aria-hidden="true"></span>Access Locked &middot; Ended</span>'));

      let middleHtml = '';
      let actionsHtml = '';

      if (isActive) {
        const totalDays = Math.max(1, daysElapsed + daysLeft);
        const pct = Math.min(100, Math.max(4, Math.round((daysElapsed / totalDays) * 100)));

        const warnHtml = isExpiringSoon
          ? '<div class="lt-expiring-banner" role="alert">' +
              '<span class="lt-expiring-banner__ic" aria-hidden="true">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>' +
              '</span>' +
              '<div class="lt-expiring-banner__body">' +
                '<strong>Expiring Soon &mdash; ' + daysLeft + (daysLeft === 1 ? ' day remaining' : ' days remaining') + '</strong>' +
                '<span>Pay next month early so your Zoom class link and live class notices stay unlocked without interruption.</span>' +
              '</div>' +
            '</div>'
          : '';

        const zoomUrl = String(sub.zoom_link || '').trim();
        const noticeTxt = String(sub.class_notice || '').trim();
        const noticeStamp = sub.notice_updated_at ? ('Updated ' + fmtShortDay(sub.notice_updated_at)) : '';

        const classroomHtml =
          '<div class="lt-classroom-box">' +
            '<div class="lt-classroom-box__head">' +
              '<span class="lt-classroom-box__kicker"><span class="tutor-ws-pill__dot" aria-hidden="true"></span>Unlocked Live Classroom Access</span>' +
              '<span class="lt-notice-box__time">Synced live from your tutor</span>' +
            '</div>' +
            (zoomUrl
              ? '<div class="lt-zoom-row">' +
                  '<div class="lt-zoom-url" title="' + escHtml(zoomUrl) + '">' + escHtml(zoomUrl) + '</div>' +
                  '<div class="lt-zoom-btns">' +
                    '<button type="button" class="tutor-ws-btn tutor-ws-btn--nm" data-lt-copy-zoom="' + escHtml(zoomUrl) + '">Copy Zoom Link</button>' +
                    '<a href="' + escHtml(zoomUrl) + '" target="_blank" rel="noopener noreferrer" class="tutor-ws-btn tutor-ws-btn--save">Join Zoom Class &#8599;</a>' +
                  '</div>' +
                '</div>'
              : '<p class="lt-muted-note">Your assigned tutor has not posted a Zoom class link yet. It will appear here automatically once saved.</p>') +
            (noticeTxt
              ? '<div class="lt-notice-box">' +
                  '<div class="lt-notice-box__top">' +
                    '<span class="lt-notice-box__lbl">Latest Class Notice</span>' +
                    (noticeStamp ? '<span class="lt-notice-box__time">' + escHtml(noticeStamp) + '</span>' : '') +
                  '</div>' +
                  '<p class="lt-notice-box__text">' + escHtml(noticeTxt).replace(/\n/g, '<br>') + '</p>' +
                '</div>'
              : '<p class="lt-muted-note">No class notice posted yet.</p>') +
          '</div>';

        middleHtml =
          warnHtml +
          '<div class="lt-metrics">' +
            '<div class="lt-metric">' +
              '<span class="lt-metric__lbl">Days Elapsed</span>' +
              '<span class="lt-metric__val">' + daysElapsed + (daysElapsed === 1 ? ' day' : ' days') + '</span>' +
              '<span class="lt-metric__sub">Started ' + escHtml(fmtShortDay(sub.start_date)) + '</span>' +
            '</div>' +
            '<div class="lt-metric">' +
              '<span class="lt-metric__lbl">Days Left</span>' +
              '<span class="lt-metric__val ' + (isExpiringSoon ? 'lt-metric__val--warn' : 'lt-metric__val--accent') + '">' + daysLeft + (daysLeft === 1 ? ' day' : ' days') + '</span>' +
              '<span class="lt-metric__sub">Ends ' + escHtml(fmtShortDay(sub.end_date)) + '</span>' +
            '</div>' +
            '<div class="lt-metric">' +
              '<span class="lt-metric__lbl">Class Schedule</span>' +
              '<span class="lt-metric__val" style="font-size:.9rem;">' + escHtml(sched.primary) + '</span>' +
              (sched.secondary ? '<span class="lt-metric__sub">' + escHtml(sched.secondary) + '</span>' : '') +
            '</div>' +
          '</div>' +
          '<div class="lt-progress-wrap">' +
            '<div class="lt-progress-dates"><span>' + escHtml(fmtShortDay(sub.start_date)) + '</span><span>' + pct + '% of current term</span><span>' + escHtml(fmtShortDay(sub.end_date)) + '</span></div>' +
            '<div class="lt-progress-bar" aria-hidden="true"><div class="lt-progress-bar__fill' + (isExpiringSoon ? ' is-warn' : '') + '" style="width:' + pct + '%;"></div></div>' +
          '</div>' +
          teachersHtml +
          classroomHtml;

        actionsHtml =
          '<div class="lt-actions">' +
            '<div class="lt-actions__group">' +
              '<button type="button" class="btn btn--coral btn--sm" data-lt-action="pay_early" data-lt-sub-id="' + escHtml(sub.id) + '">Pay Next Month Early &rarr;</button>' +
              '<a href="messages.html" class="tutor-ws-btn tutor-ws-btn--ghost" style="height:40px;border-radius:9999px;">Admin Message Box</a>' +
            '</div>' +
            '<button type="button" class="lt-btn-danger" data-lt-cancel="' + escHtml(sub.id) + '">Cancel Tuition</button>' +
          '</div>';
      } else if (isPending) {
        const months = Math.max(1, Number(sub.months_granted) || 1);
        middleHtml =
          '<div class="lt-pending-box">' +
            '<span class="lt-pending-box__ic" aria-hidden="true">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>' +
            '</span>' +
            '<div class="lt-pending-box__body">' +
              '<h4 class="lt-pending-box__title">Pending Admin Verification</h4>' +
              '<p class="lt-pending-box__desc">Your request for <strong>' + months + (months === 1 ? ' month' : ' months') + '</strong> has been sent to Duburi Admin. Complete payment inside the Admin Message Box; your Zoom class link and live notices will unlock here immediately after approval.</p>' +
            '</div>' +
          '</div>' +
          '<div class="lt-metrics">' +
            '<div class="lt-metric"><span class="lt-metric__lbl">Requested Duration</span><span class="lt-metric__val">' + months + (months === 1 ? ' Month' : ' Months') + '</span></div>' +
            '<div class="lt-metric"><span class="lt-metric__lbl">Schedule</span><span class="lt-metric__val" style="font-size:.9rem;">' + escHtml(sched.primary) + '</span>' + (sched.secondary ? '<span class="lt-metric__sub">' + escHtml(sched.secondary) + '</span>' : '') + '</div>' +
            '<div class="lt-metric"><span class="lt-metric__lbl">Requested On</span><span class="lt-metric__val" style="font-size:.9rem;">' + escHtml(fmtShortDay(sub.created_at)) + '</span></div>' +
          '</div>' +
          teachersHtml;

        actionsHtml =
          '<div class="lt-actions">' +
            '<div class="lt-actions__group">' +
              '<a href="messages.html" class="btn btn--coral btn--sm">Open Admin Message Box &rarr;</a>' +
            '</div>' +
            '<button type="button" class="lt-btn-danger" data-lt-cancel="' + escHtml(sub.id) + '">Cancel Request</button>' +
          '</div>';
      } else {
        /* EXPIRED / LOCKED ACCESS STATE — NEVER RENDER ZOOM LINK OR CLASS NOTICE */
        middleHtml =
          '<div class="lt-locked-box" role="alert">' +
            '<span class="lt-locked-box__ic" aria-hidden="true">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>' +
            '</span>' +
            '<div class="lt-locked-box__body">' +
              '<h4 class="lt-locked-box__title">Access Locked &mdash; Subscription Ended</h4>' +
              '<p class="lt-locked-box__desc">Your monthly tuition period ended on <strong>' + escHtml(fmtShortDay(sub.end_date)) + '</strong>. The Zoom classroom link and live class notices are locked and hidden until you renew.</p>' +
            '</div>' +
          '</div>' +
          teachersHtml;

        actionsHtml =
          '<div class="lt-actions">' +
            '<div class="lt-actions__group">' +
              '<button type="button" class="btn btn--coral btn--sm" data-lt-action="renew" data-lt-sub-id="' + escHtml(sub.id) + '">Renew / Pay Again &rarr;</button>' +
            '</div>' +
            '<button type="button" class="lt-btn-danger" data-lt-cancel="' + escHtml(sub.id) + '">Cancel</button>' +
          '</div>';
      }

      return (
        '<article class="lt-card' + cardMod + '" data-lt-card-id="' + escHtml(sub.id) + '">' +
          '<header class="lt-head">' +
            '<div class="lt-head__left">' +
              '<div class="lt-badges">' + statusPill + '<span class="lt-aud-pill">' + escHtml(audLabel) + '</span></div>' +
              '<h3 class="lt-title">' + escHtml(title) + '</h3>' +
            '</div>' +
            '<div class="lt-price-col">' +
              '<span class="lt-price-col__amt">' + escHtml(priceLabel) + '</span>' +
              (sub.program && sub.program.schedule_type ? '<span class="lt-price-col__sub">' + (sub.program.schedule_type === 'flexible' ? 'Flexible Schedule' : 'Fixed Weekly') + '</span>' : '') +
            '</div>' +
          '</header>' +
          middleHtml +
          actionsHtml +
        '</article>'
      );
    }

    function renderList() {
      const visible = cachedSubs.filter(function (s) { return s && s.status !== 'cancelled'; });
      updateTuitionBadges(visible);

      if (!visible.length) {
        listEl.innerHTML =
          '<div class="lt-empty">' +
            '<div class="lt-empty__ic" aria-hidden="true">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c0 2 2.7 3 6 3s6-1 6-3v-5"/></svg>' +
            '</div>' +
            '<h3>No active monthly tuition yet</h3>' +
            '<p>Explore our vetted Duburi personal tutors and structured monthly tuition circles to choose a fixed or flexible live schedule.</p>' +
            '<a href="tutors.html" class="btn btn--coral btn--sm">Explore Monthly Tuition &amp; Tutors &rarr;</a>' +
          '</div>';
        return;
      }

      listEl.innerHTML = visible.map(renderSubCard).join('');
    }

    async function loadStudentTuition() {
      if (!getSession() || isLoading) return;
      isLoading = true;
      try {
        await ensureWorkerSession();
        const res = await fetch('/api/student/tuition', {
          credentials: 'include',
          headers: authHeaders()
        });
        const ct = (res.headers.get('Content-Type') || '').toLowerCase();
        if (!res.ok || !ct.includes('application/json')) return;
        const data = await res.json();
        if (data && data.ok && Array.isArray(data.subscriptions)) {
          cachedSubs = data.subscriptions;
          renderList();
        }
      } catch (_) {
        listEl.innerHTML = '<div class="lt-empty"><p>Could not load your Live Tuition status right now. Please click Refresh.</p></div>';
      } finally {
        isLoading = false;
      }
    }

    listEl.addEventListener('click', async function (e) {
      const copyBtn = e.target.closest('[data-lt-copy-zoom]');
      if (copyBtn) {
        const url = copyBtn.getAttribute('data-lt-copy-zoom') || '';
        if (!url) return;
        const done = function () {
          const orig = copyBtn.textContent;
          copyBtn.textContent = 'Copied!';
          showToast('Zoom class link copied.');
          setTimeout(function () { copyBtn.textContent = orig; }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(done).catch(function () {});
        }
        return;
      }

      const actBtn = e.target.closest('[data-lt-action]');
      if (actBtn) {
        const action = actBtn.getAttribute('data-lt-action');
        const subId = actBtn.getAttribute('data-lt-sub-id');
        const sub = cachedSubs.find(function (x) { return x.id === subId; });
        if (!sub) return;

        const origLabel = actBtn.textContent;
        actBtn.disabled = true;
        actBtn.textContent = 'Routing to Admin Message Box...';
        try {
          await ensureWorkerSession();
          const res = await fetch('/api/student/tuition/request', {
            method: 'POST',
            credentials: 'include',
            headers: Object.assign({ 'Content-Type': 'application/json' }, authHeaders()),
            body: JSON.stringify({
              program_id: sub.program_id,
              action: action === 'pay_early' ? 'pay_early' : 'renew',
              months: 1,
              selected_schedule: sub.selected_schedule || {},
              payment_note: action === 'pay_early'
                ? 'Paying next month early to keep live tuition active without interruption.'
                : 'Renewing monthly tuition subscription to unlock live classroom access.'
            })
          });
          const data = await res.json().catch(function () { return null; });
          if (!res.ok || !data || !data.ok) {
            throw new Error((data && data.error) || 'Could not submit payment request.');
          }
          showToast('Payment request sent! Opening Admin Message Box...');
          window.location.href = 'messages.html?tuition_sent=1';
        } catch (err) {
          showToast(err.message || 'Could not submit payment request.', true);
          actBtn.disabled = false;
          actBtn.textContent = origLabel;
        }
        return;
      }

      const cancelBtn = e.target.closest('[data-lt-cancel]');
      if (cancelBtn) {
        const subId = cancelBtn.getAttribute('data-lt-cancel');
        if (!subId) return;
        if (!window.confirm('Cancel this monthly tuition subscription and remove it from your Live Tuition tab?')) return;
        cancelBtn.disabled = true;
        cancelBtn.textContent = 'Cancelling...';
        try {
          await ensureWorkerSession();
          const res = await fetch('/api/student/tuition/' + encodeURIComponent(subId) + '/cancel', {
            method: 'POST',
            credentials: 'include',
            headers: authHeaders()
          });
          const data = await res.json().catch(function () { return null; });
          if (!res.ok || !data || !data.ok) {
            throw new Error((data && data.error) || 'Could not cancel tuition.');
          }
          showToast('Tuition subscription cancelled.');
          await loadStudentTuition();
        } catch (err) {
          showToast(err.message || 'Could not cancel tuition.', true);
          cancelBtn.disabled = false;
          cancelBtn.textContent = 'Cancel Tuition';
        }
      }
    });

    if (refreshBtn) {
      refreshBtn.addEventListener('click', loadStudentTuition);
    }

    window.addEventListener('duburi:member-view', function (ev) {
      if (ev && ev.detail && ev.detail.view === 'tuition') loadStudentTuition();
    });
    window.addEventListener('duburi:member-booted', loadStudentTuition);
    if (getSession()) loadStudentTuition();
  }

  function initTutorWorkspace() {
    const section = document.getElementById('member-tutor-workspace');
    const form = document.getElementById('tutor-ws-form');
    if (!section || !form) return;

    const navBtn = document.getElementById('member-tutor-nav-btn');
    const mobBtn = document.getElementById('member-tutor-mob-btn');
    const avatarEl = document.getElementById('tutor-ws-monogram');
    const titleEl = document.getElementById('tutor-ws-title');
    const subEl = document.getElementById('tutor-ws-sub');
    const worksMeta = document.getElementById('tutor-ws-works-meta');
    const previewLink = document.getElementById('tutor-ws-preview-link');
    const inlineLink = document.getElementById('tutor-ws-inline-link');
    const zoomInput = document.getElementById('tutor-ws-zoom');
    const copyBtn = document.getElementById('tutor-ws-copy-zoom');
    const copyLabel = document.getElementById('tutor-ws-copy-label');
    const noticeInput = document.getElementById('tutor-ws-notice');
    const noticeTime = document.getElementById('tutor-ws-notice-time');
    const publishChk = document.getElementById('tutor-ws-notice-publish');
    const toggleText = document.getElementById('tutor-ws-toggle-text');
    const clearBtn = document.getElementById('tutor-ws-notice-clear');
    const saveBtn = document.getElementById('tutor-ws-save-btn');
    const errBox = document.getElementById('tutor-ws-error');
    const savedBanner = document.getElementById('tutor-ws-saved-banner');
    const savedTitle = document.getElementById('tutor-ws-saved-title');
    const savedMsg = document.getElementById('tutor-ws-saved-msg');
    const savedClose = document.getElementById('tutor-ws-saved-close');

    let controlsBound = false;

    function formatStamp(iso) {
      if (!iso) return '';
      try {
        const d = new Date(iso);
        if (isNaN(d.getTime())) return '';
        return d.toLocaleString('en-US', {
          month: 'short', day: 'numeric', year: 'numeric',
          hour: 'numeric', minute: '2-digit'
        });
      } catch (_) {
        return fmtTime ? fmtTime(iso) : '';
      }
    }

    function syncPublishUi() {
      const pubOn = Boolean(publishChk && publishChk.checked);
      if (noticeInput) noticeInput.classList.toggle('is-unpublished', !pubOn);
      if (toggleText) {
        toggleText.textContent = pubOn
          ? 'Sync notice to Live Tuition & /tutors'
          : 'Notice hidden (will clear on save)';
      }
    }

    function renderTutorState(t) {
      const slug = t.slug || '';
      const liveHref = slug ? ('tutors.html?tutor=' + encodeURIComponent(slug)) : 'tutors.html';

      if (avatarEl) avatarEl.innerHTML = getIslamicAvatarSvg(t.gender);
      if (titleEl) titleEl.textContent = (t.display_name || 'Personal Tutor') + ' — Quick-Update Box';
      if (subEl && t.headline) {
        subEl.textContent = t.headline + ' · Updates sync automatically to active students’ Live Tuition tabs.';
      }
      if (worksMeta) {
        const tpCnt = Number(t.tuition_programs_count || 0);
        const cCnt = Number(t.courses_count || 0);
        const wCnt = Number(t.writings_count || 0);
        const parts = [];
        if (tpCnt) parts.push(tpCnt + (tpCnt === 1 ? ' Tuition' : ' Tuitions'));
        if (cCnt) parts.push(cCnt + (cCnt === 1 ? ' Course' : ' Courses'));
        if (wCnt) parts.push(wCnt + (wCnt === 1 ? ' Writing' : ' Writings'));
        worksMeta.textContent = parts.join(' · ');
      }
      if (previewLink) previewLink.href = liveHref;
      if (inlineLink) inlineLink.href = liveHref;
      if (zoomInput) zoomInput.value = t.zoom_link || '';
      if (noticeInput) noticeInput.value = t.class_notice || '';

      const hasNotice = Boolean(String(t.class_notice || '').trim());
      if (publishChk) publishChk.checked = hasNotice || !t.notice_updated_at;
      if (noticeTime) {
        if (hasNotice && t.notice_updated_at) {
          noticeTime.textContent = 'Last updated ' + formatStamp(t.notice_updated_at);
          noticeTime.classList.add('is-live');
        } else if (hasNotice) {
          noticeTime.textContent = 'Active notice live';
          noticeTime.classList.add('is-live');
        } else {
          noticeTime.textContent = 'No active notice published';
          noticeTime.classList.remove('is-live');
        }
      }
      syncPublishUi();
    }

    function bindWorkspaceEvents() {
      if (controlsBound) return;
      controlsBound = true;

      document.querySelectorAll('[data-tutor-jump]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (typeof window.duburiSwitchMemberView === 'function') {
            window.duburiSwitchMemberView('overview');
          } else {
            const ovBtn = document.querySelector('[data-member-nav="overview"]');
            if (ovBtn) ovBtn.click();
          }
          setTimeout(function () {
            section.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 40);
        });
      });

      if (copyBtn && zoomInput) {
        copyBtn.addEventListener('click', function () {
          const val = String(zoomInput.value || '').trim();
          if (!val) {
            showToast('Enter a Zoom link first to copy.', true);
            zoomInput.focus();
            return;
          }
          const done = function () {
            if (copyLabel) copyLabel.textContent = 'Copied!';
            showToast('Zoom link copied to clipboard.');
            setTimeout(function () {
              if (copyLabel) copyLabel.textContent = 'Copy Link';
            }, 1800);
          };
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(val).then(done).catch(function () {
              zoomInput.select();
              try { document.execCommand('copy'); done(); } catch (_) {}
            });
          } else {
            zoomInput.select();
            try { document.execCommand('copy'); done(); } catch (_) {}
          }
        });
      }

      if (publishChk) publishChk.addEventListener('change', syncPublishUi);

      if (noticeInput && publishChk) {
        noticeInput.addEventListener('input', function () {
          if (noticeInput.value.trim() && !publishChk.checked) {
            publishChk.checked = true;
            syncPublishUi();
          }
        });
      }

      if (clearBtn && noticeInput) {
        clearBtn.addEventListener('click', function () {
          noticeInput.value = '';
          if (publishChk) publishChk.checked = false;
          syncPublishUi();
          noticeInput.focus();
        });
      }

      if (savedClose && savedBanner) {
        savedClose.addEventListener('click', function () { savedBanner.hidden = true; });
      }

      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (errBox) { errBox.hidden = true; errBox.textContent = ''; }
        if (savedBanner) savedBanner.hidden = true;

        const rawZoom = zoomInput ? String(zoomInput.value || '').trim() : '';
        if (rawZoom && !/^https?:\/\/[^\s"'<>]+$/i.test(rawZoom)) {
          if (errBox) {
            errBox.textContent = 'Meeting link must start with https:// or http://.';
            errBox.hidden = false;
          }
          if (zoomInput) zoomInput.focus();
          return;
        }

        const shouldPublish = Boolean(!publishChk || publishChk.checked);
        const noticeVal = shouldPublish && noticeInput ? String(noticeInput.value || '').trim() : '';

        if (saveBtn) saveBtn.disabled = true;
        try {
          await ensureWorkerSession();
          const res = await fetch('/api/tutor/quick-update', {
            method: 'POST',
            credentials: 'include',
            headers: Object.assign({ 'Content-Type': 'application/json' }, authHeaders()),
            body: JSON.stringify({
              zoom_link: rawZoom,
              class_notice: noticeVal
            })
          });
          const data = await res.json().catch(function () { return null; });
          if (!res.ok || !data || !data.ok || !data.tutor) {
            throw new Error((data && data.error) || 'Could not save tutor updates.');
          }
          renderTutorState(data.tutor);
          if (savedBanner) {
            if (savedTitle) savedTitle.textContent = 'Quick updates synced live';
            if (savedMsg) {
              const parts = [];
              parts.push(data.tutor.zoom_link ? 'Zoom link synced to active students' : 'Zoom link cleared');
              parts.push(data.tutor.class_notice
                ? ('Class notice live (' + formatStamp(data.tutor.notice_updated_at || new Date().toISOString()) + ')')
                : 'Class notice cleared');
              savedMsg.textContent = parts.join(' · ');
            }
            savedBanner.hidden = false;
          }
          showToast('Tutor workspace updated & synced.');
        } catch (err) {
          if (errBox) {
            errBox.textContent = err.message || 'Unable to save tutor updates.';
            errBox.hidden = false;
          }
        } finally {
          if (saveBtn) saveBtn.disabled = false;
        }
      });
    }

    async function loadTutorWorkspace() {
      if (!getSession()) {
        section.hidden = true;
        if (navBtn) navBtn.hidden = true;
        if (mobBtn) mobBtn.hidden = true;
        return;
      }
      await ensureWorkerSession();
      try {
        const res = await fetch('/api/tutor/me', {
          credentials: 'include',
          headers: authHeaders()
        });
        const ct = (res.headers.get('Content-Type') || '').toLowerCase();
        if (!res.ok || !ct.includes('application/json')) return;
        const data = await res.json();
        if (data && data.ok && data.is_tutor && data.tutor) {
          bindWorkspaceEvents();
          renderTutorState(data.tutor);
          section.hidden = false;
          if (navBtn) navBtn.hidden = false;
          if (mobBtn) mobBtn.hidden = false;
        } else {
          section.hidden = true;
          if (navBtn) navBtn.hidden = true;
          if (mobBtn) mobBtn.hidden = true;
        }
      } catch (_) {}
    }

    window.addEventListener('duburi:member-booted', loadTutorWorkspace);
    if (getSession()) loadTutorWorkspace();
  }

  document.addEventListener('DOMContentLoaded', function () {
    initStandaloneMessagesApp();
    initStandaloneNotificationsPage();
    initUserDashboardCommerce();
    initStudentLiveTuition();
    initTutorWorkspace();
  });
})();
