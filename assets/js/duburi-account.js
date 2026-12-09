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
      if (['overview', 'notifications', 'purchases', 'saved', 'profile', 'tutor-profile', 'tutor-classes'].includes(reqTab)) {
        switchMemberView(reqTab);
      } else if (hasPendingInquiry) {
        switchMemberView('messages');
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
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

        const tuitionItems = items.filter(it => it.item_kind === 'tuition');
        const regularItems = items.filter(it => it.item_kind !== 'tuition');

        const renderTuitionSubCard = function (it) {
          const dLeft = it.days_left;
          const isExp = Boolean(it.is_expired);
          const isSoon = !isExp && dLeft !== null && dLeft <= 3;
          const stCls = isExp ? 'is-expired' : (isSoon ? 'is-expiring' : 'is-active');
          const daysTxt = isExp
            ? 'Ended — please renew'
            : (dLeft !== null ? (dLeft + (dLeft === 1 ? ' day left' : ' days left')) : 'Active');
          const expDate = (it.expires_at && window.DuburiTuition) ? window.DuburiTuition.formatExpiryDate(it.expires_at) : '';
          const sched = window.DuburiTuition ? window.DuburiTuition.formatTuitionScheduleParts(it).join(' · ') : '';
          const isExt = /^https?:\/\//i.test(it.open_url || '');
          return (
            '<div class="tuition-sub-card ' + stCls + '">' +
              '<div class="tuition-sub-card__top">' +
                '<span class="tuition-sub-badge">Monthly Tuition</span>' +
                '<span class="tsub-days-pill ' + stCls + '">' + escHtml(daysTxt) + '</span>' +
              '</div>' +
              '<h3 class="tuition-sub-card__title">' + escHtml(it.item_title) + '</h3>' +
              '<p class="tuition-sub-card__meta">' +
                (expDate ? ((isExp ? 'Ended on ' : 'Active until ') + escHtml(expDate)) : 'Monthly plan') +
                (sched ? (' · ' + escHtml(sched)) : '') +
              '</p>' +
              '<div class="tuition-sub-card__actions">' +
                (!isExp && it.open_url
                  ? '<a href="' + escHtml(it.open_url) + '"' + (isExt ? ' target="_blank" rel="noopener"' : '') + ' class="btn btn--ocean btn--sm">Open Class &rarr;</a>'
                  : '') +
                '<a href="' + escHtml(it.detail_url || ('course.html?slug=' + encodeURIComponent(it.slug || it.item_id))) + '" class="btn btn--coral btn--sm">' + (isExp ? 'Renew Now' : 'Add Months') + '</a>' +
              '</div>' +
            '</div>'
          );
        };

        const tuiOvSec = document.getElementById('member-tuition-section');
        const tuiOvList = document.getElementById('member-tuition-list');
        if (tuiOvSec && tuiOvList) {
          tuiOvSec.hidden = !tuitionItems.length;
          tuiOvList.innerHTML = tuitionItems.map(renderTuitionSubCard).join('');
        }

        const regularHtml = regularItems.map(function (it) {
          const isExternal = /^https?:\/\//i.test(it.open_url || '');
          return (
            '<a href="' + escHtml(it.open_url || '#') + '"' + (isExternal ? ' target="_blank" rel="noopener"' : '') + ' class="member-private-card">' +
              '<span class="member-private-card__type">' + (it.item_type === 'book' ? 'Unlocked Book' : 'Unlocked Course') + (it.product_code ? (' &middot; ' + escHtml(it.product_code)) : '') + '</span>' +
              '<strong class="member-private-card__title">' + escHtml(it.item_title) + '</strong>' +
              '<span class="member-private-card__cta">' + (it.item_type === 'book' ? 'Read Now &rarr;' : 'Open Course &rarr;') + '</span>' +
            '</a>'
          );
        }).join('');

        const allPurchHtml = tuitionItems.map(renderTuitionSubCard).join('') + regularHtml;
        if (purchList) {
          purchList.innerHTML = items.length
            ? allPurchHtml
            : '<div class="admin-empty" style="grid-column:1/-1;"><p>No active tuition or unlocked courses yet. Browse <a href="courses.html" style="text-decoration:underline;">Courses &amp; Tuition</a> or <a href="library.html" style="text-decoration:underline;">Books</a>.</p></div>';
        }
        if (purchOvSec && purchOvList) {
          purchOvSec.hidden = !regularItems.length;
          purchOvList.innerHTML = regularHtml;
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
    const renderedMsgIds = new Set();
    let lastMsgAt = '';
    let chatLoadSeq = 0;
    let pollInFlight = false;
    let pollTick = 0;

    function isNearChatBottom() {
      if (!chatLog) return true;
      return (chatLog.scrollHeight - chatLog.scrollTop - chatLog.clientHeight) < 120;
    }

    function appendChatMessage(m, forceScroll) {
      if (!chatLog || !m) return null;
      if (m.id && renderedMsgIds.has(m.id)) return null;
      const shouldScroll = forceScroll || isNearChatBottom();
      const emptyHint = chatLog.querySelector('.msg-empty-hint');
      if (emptyHint) emptyHint.remove();
      if (m.id) renderedMsgIds.add(m.id);
      if (m.created_at && !m._pending && (!lastMsgAt || m.created_at > lastMsgAt)) {
        lastMsgAt = m.created_at;
      }
      const wrap = document.createElement('div');
      wrap.innerHTML = renderCleanChatMessageHtml(m, isAdmin);
      const node = wrap.firstElementChild;
      if (node) {
        chatLog.appendChild(node);
        if (shouldScroll) chatLog.scrollTop = chatLog.scrollHeight;
      }
      return node;
    }

    function bumpThreadPreviewInMemory(uid, textPreview, createdAt, msgType) {
      if (!isAdmin || !uid) return;
      const t = threads.find(x => x.user_id === uid);
      if (t) {
        t.last_message = textPreview || t.last_message;
        t.last_at = createdAt || new Date().toISOString();
        if (msgType) t.last_type = msgType;
        t.unread_count = 0;
        threads.sort((a, b) => String(b.last_at || '').localeCompare(String(a.last_at || '')));
        renderPeopleLists();
      }
    }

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
      const isTuiAtt = pendingInquiryItem.item_kind === 'tuition';
      const attM = isTuiAtt ? Math.max(1, parseInt(pendingInquiryItem.months, 10) || 1) : 0;
      if (attBadge) attBadge.textContent = isTuiAtt ? ('Monthly Tuition · ' + attM + (attM === 1 ? ' Month' : ' Months')) : (pendingInquiryItem.item_type === 'book' ? 'Premium Book' : 'Premium Course');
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
      const seq = ++chatLoadSeq;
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
        if (seq !== chatLoadSeq || !res.ok || !data || !data.ok) return;
        if (data.default_payment_details) savedDefaultPay = data.default_payment_details;
        activePinned = data.pinned_requests || [];
        if (pinnedBar && pinnedChips) {
          pinnedBar.hidden = !activePinned.length;
          pinnedChips.innerHTML = renderPinnedRequestsHtml(activePinned);
        }

        const msgs = data.messages || [];
        renderedMsgIds.clear();
        lastMsgAt = '';
        msgs.forEach(function (m) {
          if (m.id) renderedMsgIds.add(m.id);
          if (m.created_at && (!lastMsgAt || m.created_at > lastMsgAt)) lastMsgAt = m.created_at;
        });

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

    async function pollIncomingMessages() {
      if (pollInFlight || document.hidden) return;
      if (isAdmin && !activeUserId) return;
      pollInFlight = true;
      const pollTarget = activeUserId;
      const pollSeq = chatLoadSeq;
      try {
        if (!isGuestSession) await ensureWorkerSession();
        const afterParam = lastMsgAt ? ('&after=' + encodeURIComponent(lastMsgAt)) : '';
        const qs = isAdmin
          ? ('?user_id=' + encodeURIComponent(pollTarget) + '&markRead=1' + afterParam)
          : (isGuestSession
              ? ('?guest_token=' + encodeURIComponent(guestTok) + '&markRead=1' + afterParam)
              : ('?markRead=1' + afterParam));
        const reqHeaders = isGuestSession ? { 'Accept': 'application/json', 'X-Duburi-Guest-Token': guestTok } : authHeaders();
        const res = await fetch('/api/messages' + qs, { credentials: 'include', headers: reqHeaders });
        const data = await res.json().catch(() => null);
        if (pollSeq !== chatLoadSeq || !res.ok || !data || !data.ok) return;
        const incoming = Array.isArray(data.messages) ? data.messages : [];
        let added = 0;
        let hasStructured = false;
        incoming.forEach(function (m) {
          if (m.id && renderedMsgIds.has(m.id)) return;
          if (m.message_type && m.message_type !== 'text') hasStructured = true;
          if (appendChatMessage(m, false)) added++;
        });
        if (added > 0) {
          const newest = incoming[incoming.length - 1];
          if (isAdmin && newest) {
            bumpThreadPreviewInMemory(pollTarget, newest.body || newest.message_type, newest.created_at, newest.message_type);
          }
          if (hasStructured) {
            loadActiveChat(pollTarget, true);
          }
        }
        pollTick++;
        if (isAdmin && pollTick % 3 === 0) {
          refreshAdminThreadsSilently();
        }
      } catch (_) {
      } finally {
        pollInFlight = false;
      }
    }

    async function refreshAdminThreadsSilently() {
      if (!isAdmin || document.hidden) return;
      try {
        const res = await fetch('/api/messages/threads', { credentials: 'include', headers: authHeaders() });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) return;
        threads = data.threads || [];
        if (activeUserId) {
          const cur = threads.find(x => x.user_id === activeUserId);
          if (cur) cur.unread_count = 0;
        }
        renderPeopleLists();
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

    // Send Message (Optimistic instant append — 0ms perceived latency, background POST!)
    composerForm?.addEventListener('submit', async function (e) {
      e.preventDefault();
      const txt = (composerInput?.value || '').trim();
      const targetUid = activeUserId;
      if (isAdmin && !targetUid) return;
      if (!txt && !pendingInquiryItem) return;

      const attachedItem = pendingInquiryItem;
      const sendText = txt || (attachedItem ? ('Assalamu Alaikum, I would like to get access to ' + attachedItem.item_title + '. Please share payment details.') : '');
      const msgType = (!isAdmin && !isGuestSession && attachedItem) ? 'access_request' : 'text';
      const nowIso = new Date().toISOString();
      const tempId = 'tmp-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);

      // 1. Immediately clear input, keep composer unlocked, and append optimistic bubble
      if (composerInput) {
        composerInput.value = '';
        composerInput.style.height = 'auto';
        composerInput.focus();
      }
      if (attachedItem) {
        pendingInquiryItem = null;
        try { sessionStorage.removeItem(PENDING_ACCESS_KEY); } catch (_) {}
        syncAttachedUI();
      }

      const optimisticMsg = {
        id: tempId,
        sender_role: isAdmin ? 'admin' : 'user',
        message_type: msgType,
        body: sendText,
        payload: attachedItem ? { items: [attachedItem] } : {},
        created_at: nowIso,
        _pending: true
      };
      const pendingNode = appendChatMessage(optimisticMsg, true);
      if (isAdmin) bumpThreadPreviewInMemory(targetUid, sendText, nowIso, msgType);

      // 2. Send in background and reconcile the single bubble in place (zero full-chat reloads!)
      try {
        if (!isGuestSession) await ensureWorkerSession();
        let bodyObj;
        if (isAdmin) {
          bodyObj = { user_id: targetUid, as_admin: true, message_type: 'text', body: sendText };
        } else if (isGuestSession) {
          let gProf = {};
          try { gProf = JSON.parse(localStorage.getItem(GUEST_PROFILE_KEY) || '{}') || {}; } catch (_) {}
          bodyObj = {
            is_guest: true,
            guest_token: guestTok,
            guest_name: gProf.name || 'Guest User',
            guest_email: gProf.email || '',
            message_type: 'text',
            body: sendText
          };
        } else if (attachedItem) {
          bodyObj = {
            as_admin: false,
            message_type: 'access_request',
            body: sendText,
            payload: { items: [attachedItem] }
          };
        } else {
          bodyObj = { as_admin: false, message_type: 'text', body: sendText };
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

        if (attachedItem) {
          showToast('Inquiry sent! Duburi Admin will reply here shortly.');
        }

        const saved = data.message || null;
        if (saved) {
          renderedMsgIds.delete(tempId);
          if (saved.id) renderedMsgIds.add(saved.id);
          if (saved.created_at && (!lastMsgAt || saved.created_at > lastMsgAt)) {
            lastMsgAt = saved.created_at;
          }
          if (pendingNode && pendingNode.parentNode) {
            const rep = document.createElement('div');
            rep.innerHTML = renderCleanChatMessageHtml(saved, isAdmin);
            if (rep.firstElementChild) pendingNode.replaceWith(rep.firstElementChild);
          }
          if (isAdmin) bumpThreadPreviewInMemory(targetUid, saved.body || sendText, saved.created_at, saved.message_type);
        } else if (pendingNode) {
          pendingNode.classList.remove('is-sending');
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

    // Live incremental sync every 3s while messages.html tab is visible (pauses automatically when hidden)
    setInterval(pollIncomingMessages, 3000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        pollIncomingMessages();
        if (isAdmin) refreshAdminThreadsSilently();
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
            const isTui = it.item_kind === 'tuition';
            const mVal = isTui ? Math.max(1, Math.min(36, parseInt(it.months, 10) || 1)) : 0;
            if (isTui) it.months = mVal;
            const monthsCtrl = isTui
              ? '<label class="pay-comp-months"><input type="number" min="1" max="36" value="' + mVal + '" data-pay-tag-months="' + idx + '" aria-label="Months"><span>month</span></label>'
              : '';
            return (
              '<div class="pay-comp-tag' + (isTui ? ' is-tuition' : '') + '">' +
                (it.product_code ? '<code class="pay-comp-tag__code">' + escHtml(it.product_code) + '</code>' : '<span class="pay-comp-tag__code">ITEM</span>') +
                '<span class="pay-comp-tag__text">' + escHtml(it.item_title) + '</span>' +
                monthsCtrl +
                (it.price ? '<strong class="pay-comp-tag__price">' + escHtml(it.price) + (isTui ? ' / month' : '') + '</strong>' : '<span class="pay-comp-tag__price"></span>') +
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
      payTagsEl?.addEventListener('input', function (e) {
        const mIn = e.target.closest('[data-pay-tag-months]');
        if (!mIn) return;
        const idx = parseInt(mIn.getAttribute('data-pay-tag-months'), 10);
        if (composerItems[idx]) {
          composerItems[idx].months = Math.max(1, Math.min(36, parseInt(mIn.value, 10) || 1));
          if (payTotalEl) payTotalEl.value = computeAutoTotal(composerItems);
        }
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
          if (data.message) {
            appendChatMessage(data.message, true);
            bumpThreadPreviewInMemory(activeUserId, 'Payment details sent', data.message.created_at, 'payment_form');
          } else {
            await loadActiveChat(activeUserId, true);
          }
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

  document.addEventListener('DOMContentLoaded', function () {
    initStandaloneMessagesApp();
    initStandaloneNotificationsPage();
    initUserDashboardCommerce();
  });
})();
