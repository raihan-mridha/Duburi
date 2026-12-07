/* Duburi Unified Admin Studio: Writings, Users/Roles, Books & Courses Manager (admin.html ONLY) */
(function () {
  'use strict';
  const __W = window.__DuburiWritings;
  if (!__W) return;
  const {
    BADGE_COLORS,
    BADGE_ICONS,
    BADGE_ICON_LABELS,
    CFG,
    CORE_BADGE_IDS,
    DEFAULT_COVER_SRC,
    DEFAULT_FORMATTING,
    DUBURI_MINI_LOGO,
    addCustomCategory,
    adminResetUserPassword,
    applyFormattingVars,
    attachBasicWritingToolbar,
    buildDuburiAuthHeaders,
    calcReadTime,
    canDeleteWritings,
    canManageComments,
    canManageUsers,
    canViewUsers,
    canWrite,
    clampNum,
    createCustomBadge,
    defaultBadgesForRole,
    deleteComment,
    deleteCustomBadge,
    deleteCustomRoleDef,
    deleteQuizSubmission,
    deleteR2MediaUrls,
    deleteWriting,
    escHtml,
    fetchComments,
    fetchQuizSubmissions,
    fetchUsers,
    fetchWritings,
    findRoleDef,
    formatDate,
    formatDateTime,
    getAllSeriesSummaries,
    getCoverSrc,
    getInitial,
    getRoleLabel,
    getSeriesInfo,
    getSession,
    getWorkerSessionToken,
    groupThreads,
    hasBilingualVersion,
    hasStudioAccess,
    isPrivateItem,
    isR2MediaUrl,
    isSafeImageSrc,
    loadQuizModule,
    markAdminCommentsRead,
    normalizeAllowedUsers,
    normalizeSeriesSlug,
    populateCategorySelectEl,
    postReply,
    readBadges,
    readCustomCategories,
    readLocalUsers,
    readRolesCatalog,
    readSiteSettings,
    removeCustomCategory,
    removeUser,
    renderAccessChecklistHtml,
    renderArticleBody,
    renderBadgePillHtml,
    renderCommentBubbleHtml,
    renderTakeawaysHtml,
    renderUserBadgesHtml,
    renderWordStatsHtml,
    resolveWorkerAudioSrc,
    resolveWritingAuthor,
    sanitizeFormatting,
    saveSiteSettings,
    saveWriting,
    setTxt,
    sha256Hex,
    showToast,
    signIn,
    signOut,
    syncCategoriesFromWorker,
    syncRolesFromWorker,
    syncWorkerSession,
    todayIso,
    toggleQuizSubmissionReviewed,
    toggleUserBadge,
    toggleUserBlock,
    updateOwnProfile,
    updateUserRole,
    uploadWritingAudioToR2,
    uploadWritingImageToR2,
    upsertRoleDef
  } = __W;

  /* ========================================================================
     PAGE 4: ROLE-AWARE EDITORIAL STUDIO (admin.html)
     - Supports Admin, Moderator & Writer, and Writer cleanly!
     - Comments & Replies Inbox + Users & Role Management (Admin-only actions)
     ======================================================================== */
  async function initAdminPage() {
    const gate = document.getElementById('admin-login-gate');
    const studio = document.getElementById('admin-studio');
    if (!gate || !studio) return;

    const loginForm = document.getElementById('admin-login-form');
    const loginErr = document.getElementById('admin-login-error');
    const togglePwBtn = document.getElementById('toggle-pw-btn');
    const pwInput = document.getElementById('admin-password');

    if (togglePwBtn && pwInput) {
      togglePwBtn.addEventListener('click', function () {
        const show = pwInput.type === 'password';
        pwInput.type = show ? 'text' : 'password';
        togglePwBtn.textContent = show ? 'Hide' : 'Show';
      });
    }

    if (loginForm) {
      loginForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (loginErr) { loginErr.hidden = true; loginErr.textContent = ''; }
        const btn = loginForm.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        try {
          const sess = await signIn(
            document.getElementById('admin-email').value,
            document.getElementById('admin-password').value
          );
          if (!hasStudioAccess(sess.role)) {
            window.location.href = 'account.html';
            return;
          }
          showToast('Welcome back to Duburi Studio.');
          window.duburiSwitchAdminView = switchAdminView;
    await bootStudio();
        } catch (err) {
          if (loginErr) {
            loginErr.textContent = err.message || 'Sign in failed.';
            loginErr.hidden = false;
          }
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    }

    let writings = [];
    let allComments = [];
    let allVideoComments = [];
    let allUsers = [];
    let allQuizSubs = [];
    let quizSubFilter = 'all';
    let quizSubArticle = 'all';
    let quizSubSearch = '';
    let filterStatus = 'all';
    let searchQuery = '';
    let commentFilter = 'all';
    let commentSearch = '';
    let userFilter = 'all';
    let userSearch = '';
    let editingId = null;
    let editorUnsavedUploads = new Set();

    function cleanupUnsavedWritingUploads() {
      if (!editorUnsavedUploads.size) return;
      const toDel = Array.from(editorUnsavedUploads);
      editorUnsavedUploads.clear();
      deleteR2MediaUrls(toDel);
    }
    let editorAccessLevel = 'members';
    let editorAllowedUsers = [];
    let editorAccessSearch = '';
    let editorCoverData = '';
    let editorInlineMap = {};
    let editorQuizData = [];
    let quizBuilderApi = null;
    let pendingModalAction = null;

    function openConfirmModal(heading, bodyHtml, confirmLabel, onConfirm) {
      const modal = document.getElementById('admin-delete-modal');
      const hEl = document.getElementById('del-modal-heading');
      const bEl = document.getElementById('del-modal-body');
      const cBtn = document.getElementById('del-confirm-btn');
      if (!modal) return;
      if (hEl) hEl.textContent = heading;
      if (bEl) bEl.innerHTML = bodyHtml;
      if (cBtn) cBtn.textContent = confirmLabel || 'Confirm Delete';
      pendingModalAction = onConfirm;
      modal.hidden = false;
    }

    function applyStudioPermissions(role) {
      const allowWrite = canWrite(role);
      const allowComments = canManageComments(role);
      const allowViewUsers = canViewUsers(role);
      const allowBadges = canManageUsers(role);
      const allowSettings = role === 'admin';

      studio.querySelectorAll('[data-requires-perm]').forEach(function (el) {
        const perm = el.getAttribute('data-requires-perm');
        let ok = true;
        if (perm === 'write') ok = allowWrite;
        else if (perm === 'comments') ok = allowComments;
        else if (perm === 'view-users') ok = allowViewUsers;
        else if (perm === 'badges') ok = allowBadges;
        else if (perm === 'settings') ok = allowSettings;
        el.hidden = !ok;
      });

      const commSec = studio.querySelector('[data-staff-section="community"]');
      if (commSec) commSec.hidden = !allowComments && !allowViewUsers;

      const modNotice = document.getElementById('users-mod-notice');
      if (modNotice) modNotice.hidden = !(role === 'moderator');

      const sbRole = document.getElementById('studio-sidebar-role');
      if (sbRole) sbRole.textContent = getRoleLabel(role);
    }

    function syncFilterUI() {
      studio.querySelectorAll('[data-status-filter]').forEach(function (b) {
        b.classList.toggle('is-active', (b.getAttribute('data-status-filter') || 'all') === filterStatus);
      });
    }

    function switchAdminView(view) {
      if (view === 'messages') {
        window.location.href = 'messages.html';
        return;
      }
      const sess = getSession();
      if (sess) {
        if ((view === 'writings' || view === 'editor' || view === 'books' || view === 'courses') && !canWrite(sess.role)) view = 'dashboard';
        if ((view === 'comments' || view === 'messages' || view === 'quiz-submissions') && !canManageComments(sess.role)) view = 'dashboard';
        if (view === 'users' && !canViewUsers(sess.role)) view = 'dashboard';
        if (view === 'badges' && !canManageUsers(sess.role)) view = 'dashboard';
        if ((view === 'settings' || view === 'categories') && sess.role !== 'admin') view = 'dashboard';
      }
      studio.querySelectorAll('[data-admin-nav]').forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-admin-nav') === view);
      });
      studio.querySelectorAll('[data-admin-view]').forEach(function (p) {
        const show = p.getAttribute('data-admin-view') === view;
        p.hidden = !show;
        if (show && typeof window.duburiAnimateIn === 'function') window.duburiAnimateIn(p);
      });
      const isMsgView = view === 'messages';
      studio.classList.toggle('is-messages-view', isMsgView);
      document.documentElement.classList.toggle('is-admin-messages-open', isMsgView);
      document.body.classList.toggle('is-admin-messages-open', isMsgView);
      if (view === 'books' && window.DuburiBooksAdmin && typeof window.DuburiBooksAdmin.refresh === 'function') {
        window.DuburiBooksAdmin.refresh();
      }
      window.dispatchEvent(new CustomEvent('duburi:admin-view', { detail: { view: view } }));
      if (view === 'comments') {
        const hadUnread = allComments.some(c => c && c.author_role !== 'admin' && c.author_role !== 'moderator' && c.is_read_by_admin === false);
        if (hadUnread) {
          allComments.forEach(c => {
            if (c && c.author_role !== 'admin' && c.author_role !== 'moderator') c.is_read_by_admin = true;
          });
          markAdminCommentsRead().then(function () {
            updateMetrics();
            renderAdminComments();
          });
          updateMetrics();
        }
      }
    }

    function groupVideoCommentThreads(list) {
      const roots = [];
      const repliesByParent = {};
      (list || []).forEach(function (c) {
        if (c && c.parent_id) {
          if (!repliesByParent[c.parent_id]) repliesByParent[c.parent_id] = [];
          repliesByParent[c.parent_id].push(c);
        } else if (c) {
          roots.push(c);
        }
      });
      return roots.map(function (root) {
        const reps = (repliesByParent[root.id] || []).slice().sort(function (a, b) {
          return String(a.created_at || '').localeCompare(String(b.created_at || ''));
        });
        const lastRep = reps.length ? reps[reps.length - 1] : null;
        const lastActivity = (lastRep && lastRep.created_at) || root.created_at || '';
        const hasStaffReply = reps.some(function (r) {
          return r.author_role === 'admin' || r.author_role === 'moderator';
        });
        return {
          root: root,
          replies: reps,
          lastActivity: lastActivity,
          needsAdminReply: !hasStaffReply && root.author_role !== 'admin' && root.author_role !== 'moderator'
        };
      }).sort(function (a, b) {
        return String(b.lastActivity || '').localeCompare(String(a.lastActivity || ''));
      });
    }

    function updateMetrics() {
      const total = writings.length;
      const pub = writings.filter(w => w.status === 'published').length;
      const drafts = total - pub;
      const featuredCnt = writings.filter(w => w.featured).length;
      const threads = groupThreads(allComments);
      const vidThreads = groupVideoCommentThreads(allVideoComments);
      const totalCommentThreads = threads.length + vidThreads.length;
      const unreadAdminCount = threads.filter(t => t.hasUnreadForAdmin).length;
      const membersCount = allUsers.filter(u => u.role === 'user').length;
      const staffCount = allUsers.filter(u => u.role === 'writer' || u.role === 'moderator').length;
      const blockedCount = allUsers.filter(u => u.is_blocked).length;

      setTxt('kpi-total', total);
      setTxt('kpi-published', pub);
      setTxt('kpi-drafts', drafts);
      setTxt('kpi-featured', featuredCnt);
      setTxt('kpi-users', allUsers.length);
      setTxt('kpi-comments', totalCommentThreads);
      setTxt('kpi-quizzes', allQuizSubs.length);
      setTxt('nav-count-all', total);
      setTxt('nav-count-users', allUsers.length);
      setTxt('ukpi-total', allUsers.length);
      setTxt('ukpi-members', membersCount);
      setTxt('ukpi-staff', staffCount);
      setTxt('ukpi-blocked', blockedCount);
      setTxt('nav-count-badges', readBadges().length);
      const curCats = readCustomCategories();
      setTxt('nav-count-categories', curCats.writing.length + curCats.book.length);
      const settings = readSiteSettings();
      const featPubCount = writings.filter(w => w.status === 'published' && w.featured).length;
      const deskIn = document.getElementById('home-featured-desktop');
      const mobIn = document.getElementById('home-featured-mobile');
      if (deskIn) deskIn.value = String(settings.homeFeaturedDesktop);
      if (mobIn) mobIn.value = String(settings.homeFeaturedMobile);
      const featSum = document.getElementById('home-featured-summary');
      if (featSum) {
        const shownDesk = Math.min(featPubCount, settings.homeFeaturedDesktop);
        const shownMob = Math.min(featPubCount, settings.homeFeaturedMobile);
        if (settings.homeFeaturedDesktop === 0 && settings.homeFeaturedMobile === 0) {
          featSum.textContent = 'Hidden on both Desktop & Mobile Homepage (set > 0 to display).';
        } else if (featPubCount > 0) {
          featSum.textContent = featPubCount + ' featured published · Showing ' + shownDesk + ' on Desktop & ' + shownMob + ' on Mobile (0 hides).';
        } else {
          featSum.textContent = 'Showing up to ' + settings.homeFeaturedDesktop + ' on Desktop & ' + settings.homeFeaturedMobile + ' on Mobile (set 0 to hide).';
        }
      }

      const cmtBadge = document.getElementById('nav-count-comments');
      if (cmtBadge) {
        cmtBadge.textContent = String(unreadAdminCount > 0 ? unreadAdminCount : totalCommentThreads);
        cmtBadge.classList.toggle('studio-nav__count--alert', unreadAdminCount > 0);
      }
      const mobCmtDot = document.getElementById('mob-comments-dot');
      if (mobCmtDot) {
        mobCmtDot.textContent = String(unreadAdminCount);
        mobCmtDot.hidden = unreadAdminCount === 0;
      }
      const unrevQuizCount = allQuizSubs.filter(s => !s.is_reviewed).length;
      const qSubBadge = document.getElementById('nav-count-quiz-subs');
      if (qSubBadge) {
        qSubBadge.textContent = String(unrevQuizCount > 0 ? unrevQuizCount : allQuizSubs.length);
        qSubBadge.classList.toggle('studio-nav__count--alert', unrevQuizCount > 0);
      }
      const mobQuizDot = document.getElementById('mob-quiz-dot');
      if (mobQuizDot) {
        mobQuizDot.textContent = String(unrevQuizCount);
        mobQuizDot.hidden = unrevQuizCount === 0;
      }
    }

    function syncFeedLibraryCounts() {
      const pairs = [
        ['nav-count-books', 'feed-stat-books'],
        ['nav-count-courses', 'feed-stat-courses'],
        ['nav-count-videos', 'feed-stat-videos']
      ];
      let sum = writings.length;
      pairs.forEach(function (pair) {
        const src = document.getElementById(pair[0]);
        const dst = document.getElementById(pair[1]);
        const n = src ? (parseInt(src.textContent || '0', 10) || 0) : 0;
        sum += n;
        if (src && dst) dst.textContent = String(n);
      });
      setTxt('kpi-library', sum);
    }

    function renderDashboardFeed() {
      syncFeedLibraryCounts();

      // 1. Latest Comments & Replies (Writings + Videos combined)
      const cmtHost = document.getElementById('feed-comments-list');
      if (cmtHost) {
        const wItems = groupThreads(allComments).map(function (th) {
          const latest = th.replies.length ? th.replies[th.replies.length - 1] : th.root;
          return {
            source: 'Writing',
            author: latest.author_name || 'Reader',
            target: th.root.writing_title || 'Duburi Writing',
            body: latest.body || '',
            ts: th.lastActivity || '',
            pillCls: th.hasUnreadForAdmin ? 'dash-feed-pill--new' : (th.needsAdminReply ? 'dash-feed-pill--warn' : 'dash-feed-pill--ok'),
            pillTxt: th.hasUnreadForAdmin ? 'New' : (th.needsAdminReply ? 'Needs Reply' : 'Replied')
          };
        });
        const vItems = groupVideoCommentThreads(allVideoComments).map(function (th) {
          const latest = th.replies.length ? th.replies[th.replies.length - 1] : th.root;
          return {
            source: 'Video',
            author: latest.author_name || 'Viewer',
            target: th.root.video_title || 'Duburi Studio Video',
            body: latest.body || '',
            ts: th.lastActivity || '',
            pillCls: th.needsAdminReply ? 'dash-feed-pill--warn' : 'dash-feed-pill--ok',
            pillTxt: th.needsAdminReply ? 'Needs Reply' : 'Replied'
          };
        });
        const combined = wItems.concat(vItems).sort(function (a, b) {
          return String(b.ts || '').localeCompare(String(a.ts || ''));
        }).slice(0, 5);
        if (!combined.length) {
          cmtHost.innerHTML = '<p class="dash-feed-empty">No comments or replies yet.</p>';
        } else {
          cmtHost.innerHTML = combined.map(function (it) {
            const snippet = String(it.body || '').replace(/\s+/g, ' ').trim();
            const shortTxt = snippet.length > 110 ? (snippet.slice(0, 107) + '...') : snippet;
            return (
              '<button type="button" class="dash-feed-row" data-feed-jump="comments">' +
                '<div class="dash-feed-row__top">' +
                  '<strong class="dash-feed-row__title">' + escHtml(it.author) + '</strong>' +
                  '<span class="dash-feed-pill ' + it.pillCls + '">' + escHtml(it.source + ' · ' + it.pillTxt) + '</span>' +
                '</div>' +
                '<div class="dash-feed-row__meta">' + escHtml(it.target) + ' &middot; ' + escHtml(formatDateTime(it.ts)) + '</div>' +
                '<p class="dash-feed-row__text">' + escHtml(shortTxt) + '</p>' +
              '</button>'
            );
          }).join('');
        }
      }

      // 2. Recent Quiz Answers
      const qHost = document.getElementById('feed-quiz-list');
      if (qHost) {
        const latestQ = allQuizSubs.slice(0, 4);
        if (!latestQ.length) {
          qHost.innerHTML = '<p class="dash-feed-empty">No open-ended quiz answers submitted yet.</p>';
        } else {
          qHost.innerHTML = latestQ.map(function (s) {
            const ans = String(s.answer_text || '').replace(/\s+/g, ' ').trim();
            const shortAns = ans.length > 105 ? (ans.slice(0, 102) + '...') : ans;
            const pill = s.is_reviewed
              ? '<span class="dash-feed-pill dash-feed-pill--ok">Reviewed</span>'
              : '<span class="dash-feed-pill dash-feed-pill--new">New</span>';
            return (
              '<button type="button" class="dash-feed-row" data-feed-jump="quiz-submissions">' +
                '<div class="dash-feed-row__top">' +
                  '<strong class="dash-feed-row__title">' + escHtml(s.user_name || 'Guest Reader') + '</strong>' +
                  pill +
                '</div>' +
                '<div class="dash-feed-row__meta">' + escHtml(s.writing_title || 'Duburi Writing') + ' &middot; ' + escHtml(formatDateTime(s.created_at)) + '</div>' +
                '<p class="dash-feed-row__text">' + escHtml(shortAns) + '</p>' +
              '</button>'
            );
          }).join('');
        }
      }

      // 3. Recent Writings
      const wHost = document.getElementById('feed-writings-list');
      if (wHost) {
        const recentW = writings.slice(0, 4);
        if (!recentW.length) {
          wHost.innerHTML = '<p class="dash-feed-empty">No writings published yet. Click <strong>+ New Writing</strong> to compose your first piece.</p>';
        } else {
          wHost.innerHTML = recentW.map(function (w) {
            const isPub = w.status === 'published';
            const pill = isPub
              ? '<span class="dash-feed-pill dash-feed-pill--ok">Published</span>'
              : '<span class="dash-feed-pill dash-feed-pill--warn">Draft</span>';
            return (
              '<button type="button" class="dash-feed-row dash-feed-row--writing" data-feed-edit-writing="' + escHtml(w.id) + '">' +
                '<img class="dash-feed-row__thumb" src="' + getCoverSrc(w) + '" loading="lazy" decoding="async" alt="">' +
                '<div class="dash-feed-row__col">' +
                  '<div class="dash-feed-row__top">' +
                    '<strong class="dash-feed-row__title">' + escHtml(w.title) + '</strong>' +
                    pill +
                  '</div>' +
                  '<div class="dash-feed-row__meta">' + escHtml(w.category || 'Reflections') + ' &middot; ' + escHtml(formatDate(w.published_at)) + ' &middot; ' + (Number(w.likes) || 0) + ' likes</div>' +
                '</div>' +
              '</button>'
            );
          }).join('');
        }
      }
    }

    function renderAdminList() {
      const listEl = document.getElementById('admin-writings-list');
      if (!listEl) return;
      const sess = getSession();
      const allowDel = Boolean(sess && canDeleteWritings(sess.role));

      const allowFeature = Boolean(sess && sess.role === 'admin');
      const filtered = writings.filter(function (w) {
        if (filterStatus === 'featured' && !w.featured) return false;
        else if (filterStatus !== 'all' && filterStatus !== 'featured' && w.status !== filterStatus) return false;
        if (searchQuery) {
          const hay = (w.title + ' ' + (w.alt_title || '') + ' ' + (w.series_name || '') + ' ' + w.category + ' ' + w.bn_subtitle + ' ' + w.excerpt).toLowerCase();
          if (!hay.includes(searchQuery)) return false;
        }
        return true;
      });

      if (!filtered.length) {
        listEl.innerHTML = '<div class="admin-empty"><p>No writings match your filter.</p></div>';
        return;
      }

      listEl.innerHTML = filtered.map(function (w) {
        const isPub = w.status === 'published';
        const readMins = calcReadTime(w.body).replace(/\s*read$/i, '');
        const cmtCount = allComments.filter(c => c.writing_id === w.id && !c.parent_id).length;
        const viewHref = 'writing.html?slug=' + encodeURIComponent(w.slug);
        return (
          '<article class="studio-wcard">' +
            '<div class="studio-wcard__media-wrap">' +
              '<a href="' + viewHref + '" class="studio-wcard__media" aria-label="Open ' + escHtml(w.title) + '">' +
                '<img src="' + getCoverSrc(w) + '" width="640" height="360" loading="lazy" decoding="async" alt="">' +
              '</a>' +
              '<span class="studio-wcard__badge ' + (isPub ? 'studio-wcard__badge--live' : 'studio-wcard__badge--draft') + '">' +
                '<span class="studio-wcard__badge-dot" aria-hidden="true"></span>' +
                (isPub ? 'Published' : 'Draft') +
              '</span>' +
              '<a href="' + viewHref + '" class="studio-wcard__corner-link" aria-label="View live writing" title="View live writing">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                  '<line x1="7" y1="17" x2="17" y2="7"/>' +
                  '<polyline points="7 7 17 7 17 17"/>' +
                '</svg>' +
              '</a>' +
            '</div>' +
            '<div class="studio-wcard__body">' +
              '<div class="studio-wcard__eyebrow">' +
                '<span class="studio-wcard__cat">' + escHtml(w.category) + '</span>' +
                '<span class="studio-wcard__dot" aria-hidden="true">&middot;</span>' +
                '<time datetime="' + escHtml(w.published_at) + '">' + escHtml(formatDate(w.published_at)) + '</time>' +
                (hasBilingualVersion(w) ? '<span class="writing-lang-pill">EN &middot; বাংলা</span>' : '') +
                (isPrivateItem(w) ? '<span class="eco-tag eco-tag--live">&#128274; Private (' + normalizeAllowedUsers(w.allowed_users).length + ')</span>' : '') +
              '</div>' +
              (function () {
                const si = getSeriesInfo(w, writings);
                return si
                  ? '<div class="studio-wcard__series-tag">' + escHtml(si.name) + ' &middot; ' + escHtml(si.labelEn) + '</div>'
                  : '';
              })() +
              '<h3 class="studio-wcard__title"><a href="' + viewHref + '">' + escHtml(w.title) + '</a></h3>' +
              (w.bn_subtitle ? '<p class="studio-wcard__bn">' + escHtml(w.bn_subtitle) + '</p>' : '') +
              '<p class="studio-wcard__excerpt">' + escHtml(w.excerpt) + '</p>' +
              '<div class="studio-wcard__tiles" aria-label="Writing statistics">' +
                '<div class="studio-wcard__tile">' +
                  '<span class="studio-wcard__tile-label">Read Time</span>' +
                  '<span class="studio-wcard__tile-val">' + escHtml(readMins) + '</span>' +
                '</div>' +
                '<div class="studio-wcard__tile">' +
                  '<span class="studio-wcard__tile-label">Likes</span>' +
                  '<span class="studio-wcard__tile-val">' + (Number(w.likes) || 0) + '</span>' +
                '</div>' +
                '<div class="studio-wcard__tile">' +
                  '<span class="studio-wcard__tile-label">Comments</span>' +
                  '<span class="studio-wcard__tile-val">' + cmtCount + '</span>' +
                '</div>' +
              '</div>' +
              (function () {
                const auth = resolveWritingAuthor(w);
                const bh = auth.badges.slice(0, 2).map(b => renderBadgePillHtml(b, { size: 'sm' })).join('');
                return '<div class="studio-wcard__author">By <strong>' + escHtml(auth.name) + '</strong>' + (bh ? ' <span class="duburi-badge-list">' + bh + '</span>' : '') + '</div>';
              })() +
              '<div class="studio-wcard__actions">' +
                '<button type="button" class="studio-wcard__pill studio-wcard__pill--primary" data-edit-id="' + escHtml(w.id) + '">Edit Writing</button>' +
                (allowFeature
                  ? '<button type="button" class="studio-wcard__feat-btn' + (w.featured ? ' is-featured' : '') + '" data-toggle-featured="' + escHtml(w.id) + '" aria-pressed="' + Boolean(w.featured) + '" title="' + (w.featured ? 'Remove from Homepage Featured' : 'Feature on Homepage') + '">' + (w.featured ? '&#9733;' : '&#9734;') + '</button>'
                  : '') +
                (allowFeature
                  ? '<button type="button" class="studio-wcard__feat-btn' + (isPrivateItem(w) ? ' is-featured' : '') + '" data-manage-writing-access="' + escHtml(w.id) + '" title="' + (isPrivateItem(w) ? ('Private (' + normalizeAllowedUsers(w.allowed_users).length + ' users) — Manage Access') : 'Members Only — Manage Private Access') + '" aria-label="Manage user access"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></button>'
                  : '') +
                '<button type="button" class="studio-wcard__pill studio-wcard__pill--muted" data-toggle-status="' + escHtml(w.id) + '">' + (isPub ? 'Unpublish' : 'Publish') + '</button>' +
                (allowDel
                  ? '<button type="button" class="studio-wcard__icon-del" data-delete-id="' + escHtml(w.id) + '" aria-label="Delete writing" title="Delete writing">' +
                      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                        '<polyline points="3 6 5 6 21 6"/>' +
                        '<path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>' +
                      '</svg>' +
                    '</button>'
                  : '') +
              '</div>' +
            '</div>' +
          '</article>'
        );
      }).join('');
    }

    function renderAdminComments() {
      renderAdminVideoComments();
      const host = document.getElementById('admin-comments-list');
      if (!host) return;
      const allWThreads = groupThreads(allComments);
      setTxt('admin-wcmt-count', allWThreads.length);
      const threads = allWThreads.filter(function (th) {
        if (commentFilter === 'pending' && !th.needsAdminReply) return false;
        if (commentFilter === 'replied' && th.needsAdminReply) return false;
        if (commentSearch) {
          const hay = (
            th.root.author_name + ' ' + th.root.author_email + ' ' +
            th.root.writing_title + ' ' + th.root.body + ' ' +
            th.replies.map(r => r.body).join(' ')
          ).toLowerCase();
          if (!hay.includes(commentSearch)) return false;
        }
        return true;
      });

      if (!threads.length) {
        host.innerHTML = '<div class="admin-empty"><p>No comment threads match this filter.</p></div>';
        return;
      }

      host.innerHTML = threads.map(function (th) {
        const root = th.root;
        const href = 'writing.html?slug=' + encodeURIComponent(root.writing_slug);
        return (
          '<article class="studio-thread-card' + (th.hasUnreadForAdmin ? ' is-unread' : '') + '">' +
            '<div class="studio-thread-card__top">' +
              '<div>' +
                '<a href="' + href + '" class="studio-thread-card__writing">' + escHtml(root.writing_title || 'Duburi Writing') + ' &#8599;</a>' +
                '<div class="studio-thread-card__sub">Started by <strong>' + escHtml(root.author_name) + '</strong> (' + escHtml(root.author_email) + ') &middot; ' + escHtml(formatDateTime(th.lastActivity)) + '</div>' +
              '</div>' +
              '<div class="studio-thread-card__badges">' +
                (th.hasUnreadForAdmin
                  ? '<span class="cmt-nm-icon-btn is-new" title="New comment" aria-label="New comment">' +
                      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="currentColor"/></svg>' +
                    '</span>'
                  : (th.needsAdminReply
                    ? '<span class="cmt-nm-icon-btn is-viewed" title="Viewed" aria-label="Viewed">' +
                        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>' +
                      '</span>'
                    : '<span class="cmt-nm-icon-btn is-replied" title="Replied" aria-label="Replied">' +
                        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>' +
                      '</span>')) +
                '<button type="button" class="cmt-nm-icon-btn cmt-nm-icon-btn--trash" data-admin-del-cmt="' + escHtml(root.id) + '" aria-label="Delete comment thread" title="Delete comment thread">' +
                  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                    '<polyline points="3 6 5 6 21 6"/>' +
                    '<path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>' +
                  '</svg>' +
                '</button>' +
              '</div>' +
            '</div>' +
            '<div class="studio-thread-card__msgs">' +
              renderCommentBubbleHtml(root, false) +
              th.replies.map(r => renderCommentBubbleHtml(r, true)).join('') +
            '</div>' +
            '<form class="studio-thread-reply-form" data-admin-reply-root="' + escHtml(root.id) + '">' +
              '<textarea class="cmt-textarea cmt-textarea--sm" rows="2" required maxlength="2000" placeholder="Reply to ' + escHtml(root.author_name) + ' (appears immediately in their Member Dashboard)..."></textarea>' +
              '<div class="studio-thread-reply-form__foot">' +
                '<a href="' + href + '#writing-comments-section" class="studio-text-link">View on Writing &#8599;</a>' +
                '<button type="submit" class="studio-btn studio-btn--primary">Send Reply &rarr;</button>' +
              '</div>' +
            '</form>' +
          '</article>'
        );
      }).join('');
    }

    function renderAdminRolesManager() {
      const host = document.getElementById('admin-roles-list');
      const pill = document.getElementById('admin-roles-count-pill');
      const roles = readRolesCatalog();
      if (pill) pill.textContent = '(' + roles.length + (roles.length === 1 ? ' role)' : ' roles)');
      if (!host) return;

      host.innerHTML = roles.map(function (r) {
        const isAdm = r.slug === 'admin';
        const disAttr = isAdm ? ' disabled' : '';
        return (
          '<div class="role-perm-card" data-role-slug="' + escHtml(r.slug) + '">' +
            '<div class="role-perm-card__head">' +
              '<div>' +
                '<strong class="role-perm-card__name">' + escHtml(r.name) + '</strong>' +
                '<span class="role-perm-card__slug">' + escHtml(r.slug) + (r.is_system ? ' &middot; Built-in' : ' &middot; Custom') + '</span>' +
              '</div>' +
              (!r.is_system
                ? '<button type="button" class="badge-del-btn" data-role-del="' + escHtml(r.slug) + '">Delete</button>'
                : '<span class="eco-tag">Core Role</span>') +
            '</div>' +
            '<div class="role-perm-chips">' +
              '<label class="role-perm-chip' + (r.can_upload_media ? ' is-on' : '') + '">' +
                '<input type="checkbox" data-role-perm="can_upload_media"' + (r.can_upload_media ? ' checked' : '') + disAttr + '>' +
                '<span>Can Upload Media</span>' +
              '</label>' +
              '<label class="role-perm-chip' + (r.can_write ? ' is-on' : '') + '">' +
                '<input type="checkbox" data-role-perm="can_write"' + (r.can_write ? ' checked' : '') + disAttr + '>' +
                '<span>Write Articles</span>' +
              '</label>' +
              '<label class="role-perm-chip' + (r.can_publish_books ? ' is-on' : '') + '">' +
                '<input type="checkbox" data-role-perm="can_publish_books"' + (r.can_publish_books ? ' checked' : '') + disAttr + '>' +
                '<span>Publish Books</span>' +
              '</label>' +
              '<label class="role-perm-chip' + (r.can_manage_comments ? ' is-on' : '') + '">' +
                '<input type="checkbox" data-role-perm="can_manage_comments"' + (r.can_manage_comments ? ' checked' : '') + disAttr + '>' +
                '<span>Moderate Comments</span>' +
              '</label>' +
              '<label class="role-perm-chip' + (r.can_access_dashboard ? ' is-on' : '') + '">' +
                '<input type="checkbox" data-role-perm="can_access_dashboard"' + (r.can_access_dashboard ? ' checked' : '') + disAttr + '>' +
                '<span>Dashboard Access</span>' +
              '</label>' +
            '</div>' +
          '</div>'
        );
      }).join('');
    }

        async function fetchAdminVideoComments() {
      try {
        const res = await fetch('/api/video-comments', {
          credentials: 'include',
          headers: (window.__DuburiCommerce && window.__DuburiCommerce.authHeaders)
            ? window.__DuburiCommerce.authHeaders({ 'Accept': 'application/json' })
            : { 'Accept': 'application/json' }
        });
        if (!res.ok) return [];
        const d = await res.json().catch(function () { return null; });
        return (d && d.ok && Array.isArray(d.comments)) ? d.comments : [];
      } catch (_) {
        return [];
      }
    }

    function renderAdminVideoComments() {
      const host = document.getElementById('admin-video-comments-list');
      if (!host) return;
      const allVThreads = groupVideoCommentThreads(allVideoComments);
      setTxt('admin-vcmt-count', allVThreads.length);
      const filtered = allVThreads.filter(function (th) {
        if (commentFilter === 'pending' && !th.needsAdminReply) return false;
        if (commentFilter === 'replied' && th.needsAdminReply) return false;
        if (commentSearch) {
          const hay = (
            (th.root.author_name || '') + ' ' + (th.root.author_email || '') + ' ' +
            (th.root.video_title || '') + ' ' + (th.root.body || '') + ' ' +
            th.replies.map(function (r) { return r.body || ''; }).join(' ')
          ).toLowerCase();
          if (!hay.includes(commentSearch)) return false;
        }
        return true;
      });
      if (!filtered.length) {
        host.innerHTML = '<div class="admin-empty"><p>' +
          (allVThreads.length ? 'No video comments match this filter.' : 'No Duburi Studio video comments yet.') +
          '</p></div>';
        return;
      }
      host.innerHTML = filtered.map(function (th) {
        const root = th.root;
        const vidHref = 'https://studio.duburi.org/?v=' + encodeURIComponent(root.video_slug || root.video_id);
        const statusBadge = th.needsAdminReply
          ? '<span class="thread-pill thread-pill--new">Needs Reply</span>'
          : '<span class="thread-pill thread-pill--replied">Replied</span>';
        const repliesHtml = th.replies.map(function (rep) {
          return (
            '<div class="studio-thread-msg studio-thread-msg--reply">' +
              '<div class="studio-thread-msg__head">' +
                '<strong>' + escHtml(rep.author_name || 'Duburi') + '</strong>' +
                '<span class="studio-thread-msg__time">' + escHtml(formatDateTime(rep.created_at)) + '</span>' +
                '<button type="button" class="studio-thread-msg__del" data-vcmt-del="' + escHtml(rep.id) + '">Delete</button>' +
              '</div>' +
              '<p class="studio-thread-msg__body">' + escHtml(rep.body || '') + '</p>' +
            '</div>'
          );
        }).join('');
        return (
          '<article class="studio-thread-card">' +
            '<div class="studio-thread-card__top">' +
              '<div>' +
                '<a href="' + escHtml(vidHref) + '" target="_blank" rel="noopener" class="studio-thread-card__writing">' + escHtml(root.video_title || 'Duburi Studio Video') + ' &#8599;</a>' +
                '<div class="studio-thread-card__sub">Commented by <strong>' + escHtml(root.author_name || 'Viewer') + '</strong>' +
                  (root.author_email ? (' (' + escHtml(root.author_email) + ')') : '') +
                  ' &middot; ' + escHtml(formatDateTime(th.lastActivity)) +
                '</div>' +
              '</div>' +
              '<div class="studio-thread-card__badges">' +
                statusBadge +
                '<button type="button" class="vcmt-love-btn' + (root.is_loved ? ' is-loved' : '') + '" data-vcmt-love="' + escHtml(root.id) + '" aria-pressed="' + Boolean(root.is_loved) + '" title="' + (root.is_loved ? 'Remove heart' : 'Heart comment') + '">&#9829; ' + (root.is_loved ? 'Loved' : 'Love') + '</button>' +
                '<button type="button" class="studio-thread-msg__del" data-vcmt-del="' + escHtml(root.id) + '">Delete</button>' +
              '</div>' +
            '</div>' +
            '<div class="studio-thread-msgs">' +
              '<div class="studio-thread-msg">' +
                '<p class="studio-thread-msg__body">' + escHtml(root.body || '') + '</p>' +
              '</div>' +
              repliesHtml +
            '</div>' +
            '<form class="studio-thread-reply-form" data-vcmt-reply-form="' + escHtml(root.id) + '" data-vcmt-video="' + escHtml(root.video_id) + '">' +
              '<input type="text" name="reply" required maxlength="1500" placeholder="Write a reply to this video comment...">' +
              '<button type="submit" class="studio-btn studio-btn--primary">Reply</button>' +
            '</form>' +
          '</article>'
        );
      }).join('');
    }

    function renderAdminUsers() {
      const host = document.getElementById('admin-users-list');
      if (!host) return;
      const sess = getSession();
      const isSuperAdmin = Boolean(sess && canManageUsers(sess.role));

      const filtered = allUsers.filter(function (u) {
        if (userFilter === 'user' && u.role !== 'user') return false;
        if (userFilter === 'staff' && !hasStudioAccess(u.role)) return false;
        if (userFilter === 'blocked' && !u.is_blocked) return false;
        if (userSearch) {
          const hay = (u.name + ' ' + u.email + ' ' + u.role).toLowerCase();
          if (!hay.includes(userSearch)) return false;
        }
        return true;
      });

      if (!filtered.length) {
        host.innerHTML = '<div class="admin-empty"><p>No users match this filter.</p></div>';
        return;
      }

      host.innerHTML = filtered.map(function (u) {
        const isTargetAdmin = u.role === 'admin';
        const cmtTotal = allComments.filter(c => c.user_id === u.id || (c.author_email && c.author_email.toLowerCase() === u.email.toLowerCase())).length;
        const bh = renderUserBadgesHtml(u, { size: 'sm' });

        const topRightActionsHtml =
          '<div class="user-card__top-right">' +
            '<span class="user-status-pill ' + (u.is_blocked ? 'user-status-pill--blocked' : 'user-status-pill--active') + '">' +
              (u.is_blocked ? 'Blocked' : 'Active') +
            '</span>' +
            ((isSuperAdmin && !isTargetAdmin)
              ? '<button type="button" class="user-nm-block-btn' + (u.is_blocked ? ' is-blocked' : '') + '" data-user-block="' + escHtml(u.id) + '">' + (u.is_blocked ? 'Unblock' : 'Block') + '</button>' +
                '<button type="button" class="cmt-nm-icon-btn cmt-nm-icon-btn--trash" data-user-remove="' + escHtml(u.id) + '" aria-label="Remove user permanently" title="Remove user permanently">' +
                  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                    '<polyline points="3 6 5 6 21 6"/>' +
                    '<path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>' +
                  '</svg>' +
                '</button>'
              : '') +
          '</div>';

        const controlsHtml = isSuperAdmin
          ? (function () {
              const catalog = readBadges();
              const uBadges = Array.isArray(u.badges) ? u.badges : defaultBadgesForRole(u.role);
              const badgeChips = catalog.map(function (b) {
                const active = uBadges.includes(b.id);
                const ic = BADGE_ICONS[b.icon] || BADGE_ICONS.compass;
                return (
                  '<button type="button" class="assign-badge-chip' + (active ? ' is-assigned' : '') + '" data-toggle-user-badge="' + escHtml(u.id) + '" data-badge-id="' + escHtml(b.id) + '" aria-pressed="' + active + '">' +
                    '<span class="assign-badge-chip__ic" aria-hidden="true">' + ic + '</span>' +
                    '<span>' + escHtml(b.short) + '</span>' +
                    '<span class="assign-badge-chip__chk" aria-hidden="true">' + (active ? '&#10003;' : '+') + '</span>' +
                  '</button>'
                );
              }).join('');
              const badgeBox =
                '<details class="user-badges-drawer user-badges-drawer--nm">' +
                  '<summary class="user-badges-drawer__sum">Assign Badges (' + uBadges.length + ')</summary>' +
                  '<div class="user-badges-drawer__grid">' + badgeChips + '</div>' +
                '</details>';

              if (isTargetAdmin) {
                return '<div class="user-card__controls user-card__controls--nm">' + badgeBox + '<div class="user-card__locked-note">Primary Super Administrator</div></div>';
              }
              return (
                '<div class="user-card__controls user-card__controls--nm">' +
                  '<label class="user-card__role-wrap">' +
                    '<span class="sr-only">Assign role for ' + escHtml(u.name) + '</span>' +
                    '<select class="user-role-select" data-user-role-select="' + escHtml(u.id) + '">' +
                      readRolesCatalog()
                        .filter(function (r) { return r.slug !== 'admin'; })
                        .map(function (r) {
                          return '<option value="' + escHtml(r.slug) + '"' + (u.role === r.slug ? ' selected' : '') + '>' + escHtml(r.name) + (r.can_upload_media ? '' : ' (No Upload)') + '</option>';
                        }).join('') +
                    '</select>' +
                  '</label>' +
                  badgeBox +
                  '<button type="button" class="user-nm-pw-btn" data-user-reset-pw="' + escHtml(u.id) + '">' +
                    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>' +
                    '<span>Reset Password</span>' +
                  '</button>' +
                '</div>'
              );
            })()
          : '<div class="user-card__locked-note">View-only &middot; Only Admin can manage user roles or status</div>';

        return (
          '<article class="user-card user-card--nm' + (u.is_blocked ? ' user-card--blocked' : '') + '">' +
            '<div class="user-card__top user-card__top--nm">' +
              '<div class="user-card__ident">' +
                (isTargetAdmin
                  ? '<span class="user-card__avatar user-card__avatar--circle user-card__avatar--logo" aria-hidden="true">' + DUBURI_MINI_LOGO + '</span>'
                  : '<span class="user-card__avatar user-card__avatar--circle" aria-hidden="true">' + escHtml(getInitial(u.name)) + '</span>') +
                '<div class="user-card__meta">' +
                  '<div class="user-card__name">' + escHtml(u.name || 'Unnamed User') + '</div>' +
                  '<div class="user-card__email">' + escHtml(u.email) + '</div>' +
                  (bh ? '<div class="duburi-badge-list" style="margin-top:0.35rem;">' + bh + '</div>' : '') +
                '</div>' +
              '</div>' +
              topRightActionsHtml +
            '</div>' +
            '<div class="user-card__info-strip">' +
              '<div class="user-card__info-cell">' +
                '<span class="user-card__info-lbl">Role</span>' +
                '<strong class="user-card__info-val user-card__role-val">' + escHtml(getRoleLabel(u.role)) + '</strong>' +
              '</div>' +
              '<div class="user-card__info-cell">' +
                '<span class="user-card__info-lbl">Comments</span>' +
                '<strong class="user-card__info-val">' + cmtTotal + '</strong>' +
              '</div>' +
              '<div class="user-card__info-cell">' +
                '<span class="user-card__info-lbl">Joined</span>' +
                '<strong class="user-card__info-val user-card__date-val">' + escHtml(formatDate(u.created_at) || '—') + '</strong>' +
              '</div>' +
            '</div>' +
            controlsHtml +
          '</article>'
        );
      }).join('');
    }

    function updateEditorCoverUI() {
      const prev = document.getElementById('ed-cover-preview');
      const resetBtn = document.getElementById('ed-cover-reset');
      const label = document.getElementById('ed-cover-status');
      if (prev) prev.src = editorCoverData && isSafeImageSrc(editorCoverData) ? editorCoverData : DEFAULT_COVER_SRC;
      if (resetBtn) resetBtn.hidden = !editorCoverData;
      if (label) {
        label.textContent = editorCoverData
          ? 'Custom AVIF/WebP image attached (displayed cleanly below title)'
          : 'Using default Duburi study illustration · Upload AVIF or WebP only';
      }
    }

    let previewLangMode = 'primary';

    function syncEditorBilingualLabels() {
      const pLang = document.getElementById('ed-primary-lang')?.value === 'bn' ? 'bn' : 'en';
      const altIsBn = pLang === 'en';
      const altName = altIsBn ? 'বাংলা (Bangla)' : 'English';
      const lblTxt = document.getElementById('ed-alt-lang-label-text');
      const pill = document.getElementById('ed-alt-lang-pill');
      const tLbl = document.getElementById('ed-alt-title-label');
      const eLbl = document.getElementById('ed-alt-excerpt-label');
      const bLbl = document.getElementById('ed-alt-body-label');
      if (lblTxt) lblTxt.textContent = altName;
      if (pill) pill.textContent = altName + ' Version';
      if (tLbl) tLbl.textContent = 'Second Language Title (' + altName + ')';
      if (eLbl) eLbl.textContent = 'Second Language Short Preview (' + altName + ' — Optional)';
      if (bLbl) bLbl.textContent = 'Full Writing in ' + altName;
      const primName = altIsBn ? 'English' : 'বাংলা (Bangla)';
      const pAudT = document.getElementById('ed-primary-audio-title');
      if (pAudT) pAudT.innerHTML = primName + ' Audio Narration <span class="studio-subpanel__opt">(Optional &middot; .mp3 / .m4a)</span>';
      const aAudL = document.getElementById('ed-alt-audio-label');
      if (aAudL) aAudL.textContent = altName + ' Audio Narration (Optional · .mp3 / .m4a)';
    }

    function syncWritingAudioPreviews() {
      const pUrl = (document.getElementById('ed-audio-url')?.value || '').trim();
      const pPill = document.getElementById('ed-audio-pill');
      const pRem = document.getElementById('ed-audio-remove');
      const pLbl = document.getElementById('ed-audio-upload-label');
      const pWrap = document.getElementById('ed-audio-preview-wrap');
      const pAud = document.getElementById('ed-audio-preview');
      if (pPill) pPill.textContent = pUrl ? 'Audio Attached' : 'No Audio';
      if (pRem) pRem.hidden = !pUrl;
      if (pLbl) pLbl.textContent = pUrl ? 'Replace .mp3 / .m4a Audio' : 'Upload .mp3 / .m4a Audio';
      if (pWrap) pWrap.hidden = !pUrl;
      if (pAud) {
        const resSrc = resolveWorkerAudioSrc(pUrl);
        if (resSrc && pAud.getAttribute('src') !== resSrc) pAud.src = resSrc;
        if (!resSrc) { pAud.pause(); pAud.removeAttribute('src'); }
      }

      const aUrl = (document.getElementById('ed-alt-audio-url')?.value || '').trim();
      const aPill = document.getElementById('ed-alt-audio-pill');
      const aRem = document.getElementById('ed-alt-audio-remove');
      const aLbl = document.getElementById('ed-alt-audio-upload-label');
      const aWrap = document.getElementById('ed-alt-audio-preview-wrap');
      const aAud = document.getElementById('ed-alt-audio-preview');
      if (aPill) aPill.textContent = aUrl ? 'Audio Attached' : 'No Audio';
      if (aRem) aRem.hidden = !aUrl;
      if (aLbl) aLbl.textContent = aUrl ? 'Replace .mp3 / .m4a Audio' : 'Upload .mp3 / .m4a Audio';
      if (aWrap) aWrap.hidden = !aUrl;
      if (aAud) {
        const resAlt = resolveWorkerAudioSrc(aUrl);
        if (resAlt && aAud.getAttribute('src') !== resAlt) aAud.src = resAlt;
        if (!resAlt) { aAud.pause(); aAud.removeAttribute('src'); }
      }
    }

    function syncEditorSeriesUI() {
      const dl = document.getElementById('ed-series-datalist');
      if (dl) {
        const sums = getAllSeriesSummaries(writings);
        dl.innerHTML = sums.map(s => '<option value="' + escHtml(s.name) + '"></option>').join('');
      }
      const sName = (document.getElementById('ed-series-name')?.value || '').trim();
      const sPart = parseInt(document.getElementById('ed-series-part')?.value || '', 10);
      const sTotal = parseInt(document.getElementById('ed-series-total')?.value || '', 10);
      const pill = document.getElementById('ed-series-preview-pill');
      if (!pill) return;
      if (!sName) {
        pill.hidden = true;
        return;
      }
      const slug = normalizeSeriesSlug(sName);
      const existingCount = writings.filter(w => w.id !== editingId && w.series_name && (w.series_slug || normalizeSeriesSlug(w.series_name)) === slug).length;
      const partNum = (Number.isFinite(sPart) && sPart > 0) ? sPart : (existingCount + 1);
      const totNum = Math.max(Number.isFinite(sTotal) && sTotal > 0 ? sTotal : 0, partNum, existingCount + 1);
      pill.textContent = sName + ' · Part ' + partNum + ' of ' + totNum;
      pill.hidden = false;
    }

    function renderAdminQuizSubmissions() {
      const host = document.getElementById('admin-quiz-subs-list');
      const artSel = document.getElementById('admin-quiz-subs-article');
      if (!host) return;

      // Populate Article Quiz filter dropdown dynamically from all submissions
      if (artSel) {
        const articlesMap = {};
        allQuizSubs.forEach(function (s) {
          const key = s.writing_id || s.writing_slug || s.writing_title;
          if (key && !articlesMap[key]) articlesMap[key] = s.writing_title || 'Untitled Writing';
        });
        const prevVal = quizSubArticle;
        artSel.innerHTML = '<option value="all">All Quizzes (' + allQuizSubs.length + ')</option>' +
          Object.keys(articlesMap).map(function (k) {
            return '<option value="' + escHtml(k) + '"' + (prevVal === k ? ' selected' : '') + '>' + escHtml(articlesMap[k]) + '</option>';
          }).join('');
      }

      const filtered = allQuizSubs.filter(function (s) {
        if (quizSubFilter === 'unreviewed' && s.is_reviewed) return false;
        if (quizSubFilter === 'reviewed' && !s.is_reviewed) return false;
        if (quizSubArticle !== 'all') {
          const key = s.writing_id || s.writing_slug || s.writing_title;
          if (key !== quizSubArticle) return false;
        }
        if (quizSubSearch) {
          const hay = (
            (s.user_name || '') + ' ' + (s.user_email || '') + ' ' +
            (s.writing_title || '') + ' ' + (s.question_prompt || '') + ' ' + (s.answer_text || '')
          ).toLowerCase();
          if (!hay.includes(quizSubSearch)) return false;
        }
        return true;
      });

      if (!filtered.length) {
        host.innerHTML = '<div class="admin-empty"><p>' +
          (allQuizSubs.length
            ? 'No quiz submissions match this filter.'
            : 'No open-ended quiz answers submitted yet. Add an <strong>Open-Ended</strong> question to any article quiz and reader submissions will appear here.') +
          '</p></div>';
        return;
      }

      host.innerHTML = filtered.map(function (s) {
        const href = s.writing_slug ? ('writing.html?slug=' + encodeURIComponent(s.writing_slug)) : 'writings.html';
        return (
          '<article class="studio-thread-card' + (!s.is_reviewed ? ' is-unread' : '') + '">' +
            '<div class="studio-thread-card__top">' +
              '<div>' +
                '<a href="' + href + '" class="studio-thread-card__writing">' + escHtml(s.writing_title || 'Duburi Writing') + ' &#8599;</a>' +
                '<div class="studio-thread-card__sub">Submitted by <strong>' + escHtml(s.user_name || 'Guest Reader') + '</strong>' +
                  (s.user_email ? ' (' + escHtml(s.user_email) + ')' : '') +
                  ' &middot; ' + escHtml(formatDateTime(s.created_at)) +
                '</div>' +
              '</div>' +
              '<div class="studio-thread-card__badges">' +
                (s.is_reviewed
                  ? '<span class="thread-pill thread-pill--replied">Reviewed</span>'
                  : '<span class="thread-pill thread-pill--new">New Answer</span>') +
              '</div>' +
            '</div>' +
            '<div class="qsub-body">' +
              '<div class="qsub-question"><span class="qsub-tag">Question</span> ' + escHtml(s.question_prompt) + '</div>' +
              '<div class="qsub-answer">' + escHtml(s.answer_text).replace(/\n/g, '<br>') + '</div>' +
            '</div>' +
            '<div class="studio-thread-card__foot">' +
              '<button type="button" class="studio-btn ' + (s.is_reviewed ? 'studio-btn--subtle' : 'studio-btn--primary') + '" data-qsub-review="' + escHtml(s.id) + '">' +
                (s.is_reviewed ? 'Mark Unreviewed' : '&#10003; Mark Reviewed') +
              '</button>' +
              '<button type="button" class="badge-del-btn" data-qsub-del="' + escHtml(s.id) + '">Delete</button>' +
            '</div>' +
          '</article>'
        );
      }).join('');
    }

        function renderAdminCategories() {
      const store = readCustomCategories();
      const wHost = document.getElementById('admin-writing-cats-list');
      const bHost = document.getElementById('admin-book-cats-list');

      const buildPills = function (kind, list) {
        return list.map(function (name) {
          return (
            '<span class="cat-mgr-pill">' +
              '<span>' + escHtml(name) + '</span>' +
              '<button type="button" class="cat-mgr-pill__del" data-cat-del-kind="' + kind + '" data-cat-del-name="' + escHtml(name) + '" aria-label="Remove category ' + escHtml(name) + '" title="Delete category">&times;</button>' +
            '</span>'
          );
        }).join('');
      };

      if (wHost) wHost.innerHTML = buildPills('writing', store.writing);
      if (bHost) bHost.innerHTML = buildPills('book', store.book);
      setTxt('nav-count-categories', store.writing.length + store.book.length);
    }

        function syncEditorAccessUI() {
      const isPriv = editorAccessLevel === 'private';
      const panel = document.getElementById('ed-access-panel');
      const wrap = document.getElementById('ed-access-users-wrap');
      const badge = document.getElementById('ed-access-badge');
      const list = document.getElementById('ed-access-users-list');
      if (panel) {
        panel.querySelectorAll('[data-ed-acc-opt]').forEach(function (lbl) {
          const val = lbl.getAttribute('data-ed-acc-opt');
          const active = val === editorAccessLevel;
          lbl.classList.toggle('is-active', active);
          const r = lbl.querySelector('input[type="radio"]');
          if (r) r.checked = active;
        });
      }
      if (wrap) wrap.hidden = !isPriv;
      if (badge) {
        badge.textContent = isPriv
          ? ('Private · ' + editorAllowedUsers.length + (editorAllowedUsers.length === 1 ? ' user' : ' users'))
          : 'All Members';
      }
      if (list && isPriv) {
        list.innerHTML = renderAccessChecklistHtml(allUsers.length ? allUsers : readLocalUsers(), editorAllowedUsers, editorAccessSearch);
      }
    }

    let qmState = null;
    function openQuickAccessModal(opts) {
      const modal = document.getElementById('admin-access-modal');
      if (!modal || !opts) return;
      qmState = {
        kind: opts.kind || 'Writing',
        title: opts.title || 'Untitled',
        level: opts.access_level === 'private' ? 'private' : 'members',
        allowed: normalizeAllowedUsers(opts.allowed_users),
        search: '',
        onSave: opts.onSave || async function () {}
      };
      const kicker = document.getElementById('acc-modal-kicker');
      const heading = document.getElementById('acc-modal-heading');
      const itemTitle = document.getElementById('acc-modal-item-title');
      const searchIn = document.getElementById('qm-access-user-search');
      const manIn = document.getElementById('qm-access-manual-email');
      if (kicker) kicker.textContent = qmState.kind + ' Access Control';
      if (heading) heading.textContent = 'Who Can Read This ' + qmState.kind + '?';
      if (itemTitle) itemTitle.textContent = qmState.title;
      if (searchIn) searchIn.value = '';
      if (manIn) manIn.value = '';
      syncQuickAccessModalUI();
      modal.hidden = false;
    }

    function syncQuickAccessModalUI() {
      if (!qmState) return;
      const modal = document.getElementById('admin-access-modal');
      const wrap = document.getElementById('qm-access-users-wrap');
      const pill = document.getElementById('acc-modal-pill');
      const list = document.getElementById('qm-access-users-list');
      const isPriv = qmState.level === 'private';
      if (modal) {
        modal.querySelectorAll('[data-qm-acc-opt]').forEach(function (lbl) {
          const val = lbl.getAttribute('data-qm-acc-opt');
          const active = val === qmState.level;
          lbl.classList.toggle('is-active', active);
          const r = lbl.querySelector('input[type="radio"]');
          if (r) r.checked = active;
        });
      }
      if (wrap) wrap.hidden = !isPriv;
      if (pill) {
        pill.textContent = isPriv
          ? ('Private · ' + qmState.allowed.length + (qmState.allowed.length === 1 ? ' user' : ' users'))
          : 'All Members';
      }
      if (list && isPriv) {
        list.innerHTML = renderAccessChecklistHtml(allUsers.length ? allUsers : readLocalUsers(), qmState.allowed, qmState.search);
      }
    }

    window.duburiOpenAccessModal = openQuickAccessModal;
    window.duburiReadAllUsers = function () { return allUsers.length ? allUsers.slice() : readLocalUsers(); };
    window.duburiRenderAccessChecklist = renderAccessChecklistHtml;

        function openEditor(writing) {
      cleanupUnsavedWritingUploads();
      editingId = writing ? writing.id : null;
      editorCoverData = writing && writing.cover_image && isSafeImageSrc(writing.cover_image) ? writing.cover_image : '';
      editorInlineMap = writing && writing.inline_images && typeof writing.inline_images === 'object'
        ? Object.assign({}, writing.inline_images)
        : {};

      const heading = document.getElementById('editor-heading');
      if (heading) heading.textContent = writing ? 'Edit Writing' : 'Compose New Writing';

      document.getElementById('ed-id').value = writing ? writing.id : '';
      document.getElementById('ed-slug').value = writing ? writing.slug : '';
      document.getElementById('ed-title').value = writing ? writing.title : '';
      document.getElementById('ed-bn').value = writing ? (writing.bn_subtitle || '') : '';
      populateCategorySelectEl(document.getElementById('ed-category'), readCustomCategories().writing, writing ? (writing.category || 'Reflections') : (readCustomCategories().writing[0] || 'Reflections'));
      document.getElementById('ed-status').value = writing ? (writing.status || 'published') : 'published';
      const featToggle = document.getElementById('ed-featured-toggle');
      if (featToggle) featToggle.checked = Boolean(writing && writing.featured);
      editorAccessLevel = (writing && writing.access_level === 'private') ? 'private' : 'members';
      editorAllowedUsers = writing ? normalizeAllowedUsers(writing.allowed_users) : [];
      editorAccessSearch = '';
      const edAccSearch = document.getElementById('ed-access-user-search');
      if (edAccSearch) edAccSearch.value = '';
      syncEditorAccessUI();
      document.getElementById('ed-date').value = writing ? (writing.published_at || todayIso()) : todayIso();
      document.getElementById('ed-excerpt').value = writing ? (writing.excerpt || '') : '';
      document.getElementById('ed-body').value = writing ? (writing.body || '') : '';

      const pLangEl = document.getElementById('ed-primary-lang');
      if (pLangEl) pLangEl.value = writing && writing.primary_lang === 'bn' ? 'bn' : 'en';

      const sNameEl = document.getElementById('ed-series-name');
      const sPartEl = document.getElementById('ed-series-part');
      const sTotEl = document.getElementById('ed-series-total');
      if (sNameEl) sNameEl.value = writing ? (writing.series_name || '') : '';
      if (sPartEl) sPartEl.value = (writing && writing.series_part) ? String(writing.series_part) : '';
      if (sTotEl) sTotEl.value = (writing && writing.series_total) ? String(writing.series_total) : '';

      const hasAlt = Boolean(writing && hasBilingualVersion(writing));
      const biToggle = document.getElementById('ed-bilingual-toggle');
      const biFields = document.getElementById('ed-bilingual-fields');
      if (biToggle) biToggle.checked = hasAlt;
      if (biFields) biFields.hidden = !hasAlt;
      const altT = document.getElementById('ed-alt-title');
      const altE = document.getElementById('ed-alt-excerpt');
      const altB = document.getElementById('ed-alt-body');
      if (altT) altT.value = writing ? (writing.alt_title || '') : '';
      if (altE) altE.value = writing ? (writing.alt_excerpt || '') : '';
      if (altB) altB.value = writing ? (writing.alt_body || '') : '';

      const coverFileIn = document.getElementById('ed-cover-file');
      if (coverFileIn) coverFileIn.value = '';
      if (document.getElementById('ed-audio-url')) document.getElementById('ed-audio-url').value = writing ? (writing.audio_url || '') : '';
      if (document.getElementById('ed-alt-audio-url')) document.getElementById('ed-alt-audio-url').value = writing ? (writing.alt_audio_url || '') : '';
      if (document.getElementById('ed-audio-file')) document.getElementById('ed-audio-file').value = '';
      if (document.getElementById('ed-alt-audio-file')) document.getElementById('ed-alt-audio-file').value = '';
      syncEditorBilingualLabels();
      syncWritingAudioPreviews();
      syncEditorSeriesUI();
      setEditorSpacingInputs(writing ? writing.formatting : null);
      const spPanel = document.getElementById('ed-spacing-panel');
      if (spPanel) spPanel.open = Boolean(writing && sanitizeFormatting(writing.formatting));

      editorQuizData = (writing && Array.isArray(writing.quiz)) ? writing.quiz.slice() : [];
      updateQuizCountPill(editorQuizData);
      const qPanel = document.getElementById('ed-quiz-panel');
      if (qPanel) qPanel.open = editorQuizData.length > 0;
      if (quizBuilderApi) {
        quizBuilderApi.setQuestions(editorQuizData);
      } else if (editorQuizData.length > 0) {
        ensureQuizBuilderMounted();
      }

      updateEditorCoverUI();
      updateWordStats();
      updateAltWordStats();
      previewLangMode = 'primary';
      setPreviewMode(false);
      switchAdminView('editor');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function readEditorFormatting() {
      const pEl = document.getElementById('ed-sp-para');
      const lEl = document.getElementById('ed-sp-line');
      const iEl = document.getElementById('ed-sp-indent');
      const liEl = document.getElementById('ed-sp-list');
      if (!pEl || !lEl || !iEl || !liEl) return null;
      return sanitizeFormatting({
        paragraph_spacing: pEl.value,
        line_spacing: lEl.value,
        text_indent: iEl.value,
        list_indent: liEl.value
      });
    }

    function syncSpacingLabels() {
      const pVal = clampNum(document.getElementById('ed-sp-para')?.value, 0.9, 2.8, DEFAULT_FORMATTING.paragraph_spacing);
      const lVal = clampNum(document.getElementById('ed-sp-line')?.value, 1.45, 2.35, DEFAULT_FORMATTING.line_spacing);
      const iVal = clampNum(document.getElementById('ed-sp-indent')?.value, 0, 3.0, DEFAULT_FORMATTING.text_indent);
      const liVal = clampNum(document.getElementById('ed-sp-list')?.value, 1.0, 3.2, DEFAULT_FORMATTING.list_indent);
      const s = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
      s('ed-sp-para-val', pVal + ' rem');
      s('ed-sp-line-val', String(lVal));
      s('ed-sp-indent-val', iVal + ' em');
      s('ed-sp-list-val', liVal + ' rem');
      const bdg = document.getElementById('ed-spacing-badge');
      if (bdg) bdg.textContent = readEditorFormatting() ? 'Custom' : 'Default';
    }

    function setEditorSpacingInputs(fmt) {
      const f = sanitizeFormatting(fmt) || DEFAULT_FORMATTING;
      const setV = (id, v) => { const e = document.getElementById(id); if (e) e.value = String(v); };
      setV('ed-sp-para', f.paragraph_spacing);
      setV('ed-sp-line', f.line_spacing);
      setV('ed-sp-indent', f.text_indent);
      setV('ed-sp-list', f.list_indent);
      syncSpacingLabels();
    }

    function updateQuizCountPill(list) {
      const el = document.getElementById('ed-quiz-count-pill');
      const n = Array.isArray(list) ? list.length : 0;
      if (el) el.textContent = n + (n === 1 ? ' Question' : ' Questions');
    }

    async function ensureQuizBuilderMounted() {
      const host = document.getElementById('ed-quiz-builder-host');
      if (!host) return;
      try {
        const Q = await loadQuizModule();
        if (!quizBuilderApi) {
          quizBuilderApi = Q.mountBuilder(host, editorQuizData, function (nextList) {
            editorQuizData = nextList;
            updateQuizCountPill(nextList);
          });
        } else {
          quizBuilderApi.setQuestions(editorQuizData);
        }
      } catch (err) {
        host.innerHTML = '<p class="studio-card-sub">' + escHtml(err.message || 'Could not load quiz builder.') + '</p>';
      }
    }

    function updateWordStats() {
      const bodyVal = document.getElementById('ed-body')?.value || '';
      const el = document.getElementById('ed-word-stats');
      if (el) el.innerHTML = renderWordStatsHtml(bodyVal);
    }

    function updateAltWordStats() {
      const bodyVal = document.getElementById('ed-alt-body')?.value || '';
      const el = document.getElementById('ed-alt-word-stats');
      if (el) el.innerHTML = renderWordStatsHtml(bodyVal);
    }

    function setPreviewMode(on) {
      const writePane = document.getElementById('ed-write-pane');
      const prevPane = document.getElementById('ed-preview-pane');
      const btnW = document.getElementById('ed-mode-write');
      const btnP = document.getElementById('ed-mode-preview');
      if (writePane) writePane.hidden = on;
      if (prevPane) {
        prevPane.hidden = !on;
        if (on) {
          const pLang = document.getElementById('ed-primary-lang')?.value === 'bn' ? 'bn' : 'en';
          const biOn = Boolean(document.getElementById('ed-bilingual-toggle')?.checked);
          const altBodyVal = (document.getElementById('ed-alt-body')?.value || '').trim();
          const hasAlt = biOn && altBodyVal.length > 0;
          if (!hasAlt) previewLangMode = 'primary';
          const showAlt = hasAlt && previewLangMode === 'alt';
          const isBn = showAlt ? (pLang === 'en') : (pLang === 'bn');

          const ttl = showAlt
            ? ((document.getElementById('ed-alt-title')?.value || '').trim() || document.getElementById('ed-title').value || 'Untitled')
            : (document.getElementById('ed-title').value || 'Untitled Writing');
          const bn = document.getElementById('ed-bn').value;
          const bdy = showAlt ? altBodyVal : document.getElementById('ed-body').value;
          const cov = editorCoverData && isSafeImageSrc(editorCoverData) ? editorCoverData : DEFAULT_COVER_SRC;
          const sPill = document.getElementById('ed-series-preview-pill');
          const sTxt = (sPill && !sPill.hidden) ? sPill.textContent : '';

          prevPane.innerHTML =
            (hasAlt
              ? '<div class="reader-lang-bar" style="margin-bottom:1.5rem;">' +
                  '<span class="reader-lang-bar__label">Preview Edition</span>' +
                  '<div class="reader-lang-switch">' +
                    '<button type="button" class="reader-lang-btn' + (!showAlt ? ' is-active' : '') + '" data-ed-prev-lang="primary">' + (pLang === 'bn' ? 'বাংলা' : 'English') + '</button>' +
                    '<button type="button" class="reader-lang-btn' + (showAlt ? ' is-active' : '') + '" data-ed-prev-lang="alt">' + (pLang === 'bn' ? 'English' : 'বাংলা') + '</button>' +
                  '</div>' +
                '</div>'
              : '') +
            (sTxt ? '<div class="studio-wcard__series-tag" style="margin-bottom:0.9rem;">' + escHtml(sTxt) + '</div>' : '') +
            '<div class="' + (isBn ? 'is-lang-bn' : '') + '">' +
              '<h2 class="reader-title" style="font-size:clamp(1.85rem,3vw,2.6rem);margin-bottom:0.5rem;">' + escHtml(ttl) + '</h2>' +
              (bn && !isBn ? '<p class="reader-bn" style="margin-bottom:1.25rem;">' + escHtml(bn) + '</p>' : '') +
              '<figure class="reader-cover" style="margin-bottom:1.75rem;"><img src="' + cov + '" alt=""></figure>' +
              '<div id="ed-preview-article" class="reader-article">' + renderArticleBody(bdy, editorInlineMap) + '</div>' +
              renderTakeawaysHtml(bdy, isBn) +
            '</div>';
          applyFormattingVars(document.getElementById('ed-preview-article'), readEditorFormatting());
        }
      }
      if (btnW) btnW.classList.toggle('is-active', !on);
      if (btnP) btnP.classList.toggle('is-active', on);
    }

    async function refreshData() {
      const sess = getSession();
      const [wList, cList, vcList, uList, qSubList] = await Promise.all([
        fetchWritings(true),
        fetchComments(),
        sess && canManageComments(sess.role) ? fetchAdminVideoComments() : Promise.resolve([]),
        sess && canViewUsers(sess.role) ? fetchUsers() : Promise.resolve([]),
        sess && canManageComments(sess.role) ? fetchQuizSubmissions() : Promise.resolve([])
      ]);
      writings = wList;
      allComments = cList;
      allVideoComments = vcList;
      allUsers = uList;
      allQuizSubs = qSubList;
      updateMetrics();
      renderDashboardFeed();
      renderAdminList();
      renderAdminComments();
      renderAdminRolesManager();
      renderAdminUsers();
      renderAdminBadges();
      renderAdminQuizSubmissions();
      populateCategorySelectEl(document.getElementById('ed-category'), readCustomCategories().writing);
      renderAdminCategories();
      const curS = getSession();
      const admBadgesEl = document.getElementById('studio-admin-badges');
      if (admBadgesEl && curS) admBadgesEl.innerHTML = renderUserBadgesHtml(curS, { size: 'sm' });
    }

    let selectedBadgeIcon = 'compass';
    let selectedBadgeColor = 'ocean';

    function updateBadgeLivePreview() {
      const prev = document.getElementById('badge-live-preview');
      if (!prev) return;
      const sh = (document.getElementById('badge-short')?.value || '').trim() || (document.getElementById('badge-name')?.value || '').trim() || 'Discovering';
      prev.innerHTML = renderBadgePillHtml({
        name: (document.getElementById('badge-name')?.value || '').trim() || sh,
        short: sh,
        icon: selectedBadgeIcon,
        color: selectedBadgeColor
      });
    }

    function renderBadgePickers() {
      const icHost = document.getElementById('badge-icon-picker');
      const colHost = document.getElementById('badge-color-picker');
      if (icHost) {
        icHost.innerHTML = Object.keys(BADGE_ICONS).map(function (key) {
          const active = key === selectedBadgeIcon;
          return (
            '<button type="button" class="badge-ic-opt' + (active ? ' is-selected' : '') + '" data-pick-icon="' + key + '" title="' + escHtml(BADGE_ICON_LABELS[key] || key) + '" aria-pressed="' + active + '">' +
              BADGE_ICONS[key] +
              '<span>' + escHtml((BADGE_ICON_LABELS[key] || key).split(' ')[0]) + '</span>' +
            '</button>'
          );
        }).join('');
      }
      if (colHost) {
        colHost.innerHTML = BADGE_COLORS.map(function (c) {
          const active = c.id === selectedBadgeColor;
          return (
            '<button type="button" class="badge-col-opt duburi-badge--' + c.id + (active ? ' is-selected' : '') + '" data-pick-color="' + c.id + '" aria-pressed="' + active + '">' +
              escHtml(c.label) +
            '</button>'
          );
        }).join('');
      }
      updateBadgeLivePreview();
    }

    function renderAdminBadges() {
      const host = document.getElementById('admin-badges-list');
      if (!host) return;
      const catalog = readBadges();
      host.innerHTML = catalog.map(function (b) {
        const count = allUsers.filter(u => Array.isArray(u.badges) && u.badges.includes(b.id)).length;
        const scopeTxt = b.scope === 'writer' ? 'Writers & Authors' : (b.scope === 'student' ? 'Students' : (b.scope === 'moderator' ? 'Moderators' : 'Any User'));
        const isCore = CORE_BADGE_IDS.has(b.id);
        return (
          '<div class="badge-catalog-item">' +
            '<div class="badge-catalog-item__top">' +
              renderBadgePillHtml(b) +
              (isCore ? '<span class="badge-sys-tag">Role Badge</span>' : '') +
            '</div>' +
            '<div class="badge-catalog-item__name">' + escHtml(b.name) + '</div>' +
            '<div class="badge-catalog-item__foot">' +
              '<span class="badge-catalog-item__meta">' + escHtml(scopeTxt) + ' &middot; ' + count + (count === 1 ? ' user' : ' users') + '</span>' +
              (!isCore
                ? '<button type="button" class="badge-del-btn" data-del-badge="' + escHtml(b.id) + '" aria-label="Delete badge ' + escHtml(b.name) + '">' +
                    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>' +
                    '<span>Delete</span>' +
                  '</button>'
                : '') +
            '</div>' +
          '</div>'
        );
      }).join('');
    }

    let studioBound = false;
    function bindStudioControls() {
      if (studioBound) return;
      studioBound = true;

      studio.querySelectorAll('[data-admin-nav]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const v = btn.getAttribute('data-admin-nav');
          const nf = btn.getAttribute('data-nav-filter');
          if (v === 'editor') {
            openEditor(null);
          } else {
            if (v === 'writings' && nf && !btn.classList.contains('studio-mobile-tab')) {
              filterStatus = nf;
              syncFilterUI();
              renderAdminList();
            }
            switchAdminView(v);
          }
        });
      });

      const newBtn = document.getElementById('admin-new-btn');
      if (newBtn) newBtn.addEventListener('click', function () { openEditor(null); });
      studio.querySelectorAll('.js-new-writing').forEach(function (b) {
        b.addEventListener('click', function () { openEditor(null); });
      });

      window.addEventListener('duburi:admin-counts-updated', syncFeedLibraryCounts);
      studio.addEventListener('click', function (e) {
        const jumpBtn = e.target.closest('[data-feed-jump]');
        if (jumpBtn) {
          const dest = jumpBtn.getAttribute('data-feed-jump');
          if (dest) switchAdminView(dest);
          return;
        }
        const editWBtn = e.target.closest('[data-feed-edit-writing]');
        if (editWBtn) {
          const wid = editWBtn.getAttribute('data-feed-edit-writing');
          const target = writings.find(function (x) { return x.id === wid; });
          if (target) openEditor(target);
        }
      });

      studio.querySelectorAll('.js-admin-signout').forEach(function (btn) {
        btn.addEventListener('click', function () {
          signOut();
          studio.hidden = true;
          gate.hidden = false;
          if (loginForm) loginForm.reset();
          window.scrollTo({ top: 0, behavior: 'auto' });
          showToast('Signed out cleanly.');
        });
      });

      // Writings Search & Status Filter
      const searchIn = document.getElementById('admin-search');
      if (searchIn) {
        searchIn.addEventListener('input', function () {
          searchQuery = searchIn.value.trim().toLowerCase();
          renderAdminList();
        });
      }
      studio.querySelectorAll('[data-status-filter]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          filterStatus = btn.getAttribute('data-status-filter') || 'all';
          syncFilterUI();
          switchAdminView('writings');
          renderAdminList();
        });
      });

      // Video Comments Moderation (Reply, Love, Delete)
      const vCmtHost = document.getElementById('admin-video-comments-list');
      if (vCmtHost) {
        vCmtHost.addEventListener('click', async function (e) {
          const loveBtn = e.target.closest('[data-vcmt-love]');
          if (loveBtn) {
            const cid = loveBtn.getAttribute('data-vcmt-love');
            if (!cid) return;
            try {
              const res = await fetch('/api/video-comments/' + encodeURIComponent(cid) + '/love', {
                method: 'POST',
                credentials: 'include',
                headers: (window.__DuburiCommerce && window.__DuburiCommerce.authHeaders)
                  ? window.__DuburiCommerce.authHeaders({ 'Accept': 'application/json' })
                  : { 'Accept': 'application/json' }
              });
              const d = await res.json().catch(function () { return null; });
              if (!res.ok || !d || !d.ok) throw new Error((d && d.error) || 'Could not update heart.');
              const target = allVideoComments.find(function (x) { return x.id === cid; });
              if (target) { target.is_loved = Boolean(d.is_loved); target.loved_by = d.loved_by || ''; }
              renderAdminVideoComments();
            } catch (err) {
              showToast(err.message || 'Could not update heart.', true);
            }
            return;
          }
          const delBtn = e.target.closest('[data-vcmt-del]');
          if (delBtn) {
            const cid = delBtn.getAttribute('data-vcmt-del');
            if (!cid) return;
            try {
              const res = await fetch('/api/video-comments/' + encodeURIComponent(cid), {
                method: 'DELETE',
                credentials: 'include',
                headers: (window.__DuburiCommerce && window.__DuburiCommerce.authHeaders)
                  ? window.__DuburiCommerce.authHeaders({ 'Accept': 'application/json' })
                  : { 'Accept': 'application/json' }
              });
              const d = await res.json().catch(function () { return null; });
              if (!res.ok || !d || !d.ok) throw new Error((d && d.error) || 'Could not delete video comment.');
              allVideoComments = allVideoComments.filter(function (x) { return x.id !== cid && x.parent_id !== cid; });
              updateMetrics();
              renderDashboardFeed();
              renderAdminVideoComments();
              showToast('Video comment deleted.');
            } catch (err) {
              showToast(err.message || 'Could not delete video comment.', true);
            }
          }
        });
        vCmtHost.addEventListener('submit', async function (e) {
          const form = e.target.closest('[data-vcmt-reply-form]');
          if (!form) return;
          e.preventDefault();
          const parentId = form.getAttribute('data-vcmt-reply-form');
          const videoId = form.getAttribute('data-vcmt-video');
          const input = form.querySelector('input[name="reply"]');
          const body = input ? input.value.trim() : '';
          if (!body || !parentId || !videoId) return;
          try {
            const res = await fetch('/api/videos/' + encodeURIComponent(videoId) + '/comments', {
              method: 'POST',
              credentials: 'include',
              headers: (window.__DuburiCommerce && window.__DuburiCommerce.authHeaders)
                ? window.__DuburiCommerce.authHeaders({ 'Content-Type': 'application/json', 'Accept': 'application/json' })
                : { 'Content-Type': 'application/json', 'Accept': 'application/json' },
              body: JSON.stringify({ body: body, parent_id: parentId })
            });
            const d = await res.json().catch(function () { return null; });
            if (!res.ok || !d || !d.ok) throw new Error((d && d.error) || 'Could not post reply.');
            allVideoComments = await fetchAdminVideoComments();
            updateMetrics();
            renderDashboardFeed();
            renderAdminVideoComments();
            showToast('Reply posted to video.');
          } catch (err) {
            showToast(err.message || 'Could not post reply.', true);
          }
        });
      }

      // Comments Search & Filter
      const cmtSearchIn = document.getElementById('admin-comments-search');
      if (cmtSearchIn) {
        cmtSearchIn.addEventListener('input', function () {
          commentSearch = cmtSearchIn.value.trim().toLowerCase();
          renderAdminComments();
        });
      }
      studio.querySelectorAll('[data-comment-filter]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          commentFilter = btn.getAttribute('data-comment-filter') || 'all';
          studio.querySelectorAll('[data-comment-filter]').forEach(b => b.classList.toggle('is-active', b === btn));
          renderAdminComments();
        });
      });

      // Users Search & Filter
      const usrSearchIn = document.getElementById('admin-users-search');
      if (usrSearchIn) {
        usrSearchIn.addEventListener('input', function () {
          userSearch = usrSearchIn.value.trim().toLowerCase();
          renderAdminUsers();
        });
      }
      studio.querySelectorAll('[data-user-filter]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          userFilter = btn.getAttribute('data-user-filter') || 'all';
          studio.querySelectorAll('[data-user-filter]').forEach(b => b.classList.toggle('is-active', b === btn));
          renderAdminUsers();
        });
      });

      // Modal Confirm / Cancel
      const delModal = document.getElementById('admin-delete-modal');
      const delConfirmBtn = document.getElementById('del-confirm-btn');
      const delCancelBtn = document.getElementById('del-cancel-btn');
      if (delCancelBtn && delModal) {
        delCancelBtn.addEventListener('click', function () { pendingModalAction = null; delModal.hidden = true; });
      }
      if (delConfirmBtn && delModal) {
        delConfirmBtn.addEventListener('click', async function () {
          const fn = pendingModalAction;
          pendingModalAction = null;
          delModal.hidden = true;
          if (typeof fn === 'function') await fn();
        });
      }

      // Writings Card Actions
      const listEl = document.getElementById('admin-writings-list');
      if (listEl) {
        listEl.addEventListener('click', async function (e) {
          const editBtn = e.target.closest('[data-edit-id]');
          if (editBtn) {
            const w = writings.find(x => x.id === editBtn.getAttribute('data-edit-id'));
            if (w) openEditor(w);
            return;
          }
          const featBtn = e.target.closest('[data-toggle-featured]');
          if (featBtn) {
            const w = writings.find(x => x.id === featBtn.getAttribute('data-toggle-featured'));
            if (w) {
              const nextFeat = !w.featured;
              await saveWriting(Object.assign({}, w, { featured: nextFeat }));
              await refreshData();
              showToast(nextFeat ? 'Added to Homepage Featured Writings!' : 'Removed from Homepage Featured.');
            }
            return;
          }
          const togBtn = e.target.closest('[data-toggle-status]');
          if (togBtn) {
            const w = writings.find(x => x.id === togBtn.getAttribute('data-toggle-status'));
            if (w) {
              const nextSt = w.status === 'published' ? 'draft' : 'published';
              await saveWriting(Object.assign({}, w, { status: nextSt }));
              await refreshData();
              showToast(nextSt === 'published' ? 'Writing published live!' : 'Moved to drafts.');
            }
            return;
          }
          const delBtn = e.target.closest('[data-delete-id]');
          if (delBtn) {
            const w = writings.find(x => x.id === delBtn.getAttribute('data-delete-id'));
            if (w) {
              openConfirmModal(
                'Delete this writing?',
                'Are you sure you want to permanently remove <strong>' + escHtml(w.title) + '</strong>? This cannot be undone.',
                'Delete Writing',
                async function () {
                  try {
                    await deleteWriting(w.id);
                    await refreshData();
                    showToast('Writing deleted.');
                  } catch (err) {
                    showToast(err.message || 'Delete failed.', true);
                  }
                }
              );
            }
          }
        });
      }

      // Comments Inbox Reply & Delete Actions
      const cmtHost = document.getElementById('admin-comments-list');
      if (cmtHost) {
        cmtHost.addEventListener('submit', async function (e) {
          const form = e.target.closest('[data-admin-reply-root]');
          if (!form) return;
          e.preventDefault();
          const rid = form.getAttribute('data-admin-reply-root');
          const threads = groupThreads(allComments);
          const th = threads.find(t => t.root.id === rid);
          const ta = form.querySelector('textarea');
          const btn = form.querySelector('button[type="submit"]');
          if (!th || !ta) return;
          if (btn) btn.disabled = true;
          try {
            await postReply(th.root, th.replies, ta.value);
            ta.value = '';
            showToast('Reply sent! ' + th.root.author_name + ' will see it in their dashboard.');
            await refreshData();
          } catch (err) {
            showToast(err.message || 'Could not send reply.', true);
          } finally {
            if (btn) btn.disabled = false;
          }
        });

        cmtHost.addEventListener('click', function (e) {
          const delBtn = e.target.closest('[data-admin-del-cmt]');
          if (!delBtn) return;
          const cid = delBtn.getAttribute('data-admin-del-cmt');
          const c = allComments.find(x => x.id === cid);
          openConfirmModal(
            'Delete comment thread?',
            'Permanently remove this comment by <strong>' + escHtml(c ? c.author_name : 'this reader') + '</strong> and its replies?',
            'Delete Thread',
            async function () {
              try {
                await deleteComment(cid);
                await refreshData();
                showToast('Comment thread deleted.');
              } catch (err) {
                showToast(err.message || 'Could not delete comment.', true);
              }
            }
          );
        });
      }

      // Lightweight Admin Reset Password Modal Controller
      const pwModal = document.getElementById('admin-reset-pw-modal');
      const pwForm = document.getElementById('admin-reset-pw-form');
      const pwUidIn = document.getElementById('reset-pw-uid');
      const pwMetaEl = document.getElementById('reset-pw-user-meta');
      const pwNewIn = document.getElementById('reset-pw-new');
      const pwConfIn = document.getElementById('reset-pw-confirm');
      const pwErrEl = document.getElementById('reset-pw-error');
      const pwCancelBtn = document.getElementById('reset-pw-cancel-btn');
      const pwSaveBtn = document.getElementById('reset-pw-save-btn');

      function closeResetPwModal() {
        if (!pwModal) return;
        pwModal.hidden = true;
        if (pwForm) pwForm.reset();
        if (pwErrEl) { pwErrEl.hidden = true; pwErrEl.textContent = ''; }
        if (pwNewIn) pwNewIn.type = 'password';
        if (pwConfIn) pwConfIn.type = 'password';
        pwModal.querySelectorAll('[data-pw-eye]').forEach(function (b) { b.textContent = 'Show'; });
      }

      function openResetPwModal(u) {
        if (!pwModal || !u) return;
        closeResetPwModal();
        if (pwUidIn) pwUidIn.value = u.id;
        if (pwMetaEl) {
          pwMetaEl.innerHTML = 'Set a new login password for <strong>' + escHtml(u.name || u.email) + '</strong> (' + escHtml(u.email) + '). Existing sessions will be signed out.';
        }
        pwModal.hidden = false;
        if (pwNewIn) pwNewIn.focus();
      }

      if (pwModal) {
        pwModal.addEventListener('click', function (e) {
          if (e.target === pwModal) { closeResetPwModal(); return; }
          const eyeBtn = e.target.closest('[data-pw-eye]');
          if (eyeBtn) {
            const inp = document.getElementById(eyeBtn.getAttribute('data-pw-eye'));
            if (inp) {
              const show = inp.type === 'password';
              inp.type = show ? 'text' : 'password';
              eyeBtn.textContent = show ? 'Hide' : 'Show';
              eyeBtn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
            }
          }
        });
        if (pwCancelBtn) pwCancelBtn.addEventListener('click', closeResetPwModal);
      }
      if (pwForm) {
        pwForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          const uid = pwUidIn ? pwUidIn.value : '';
          const npw = pwNewIn ? pwNewIn.value : '';
          const cpw = pwConfIn ? pwConfIn.value : '';
          if (pwErrEl) { pwErrEl.hidden = true; pwErrEl.textContent = ''; }
          if (npw.length < 6) {
            if (pwErrEl) { pwErrEl.textContent = 'Password must be at least 6 characters long.'; pwErrEl.hidden = false; }
            return;
          }
          if (npw !== cpw) {
            if (pwErrEl) { pwErrEl.textContent = 'Passwords do not match. Please re-enter.'; pwErrEl.hidden = false; }
            return;
          }
          if (pwSaveBtn) { pwSaveBtn.disabled = true; pwSaveBtn.textContent = 'Saving...'; }
          try {
            await adminResetUserPassword(uid, npw);
            const uTarget = allUsers.find(x => x.id === uid);
            closeResetPwModal();
            showToast('Password updated for ' + (uTarget ? (uTarget.name || uTarget.email) : 'user') + '.');
          } catch (err) {
            if (pwErrEl) { pwErrEl.textContent = err.message || 'Could not update password.'; pwErrEl.hidden = false; }
          } finally {
            if (pwSaveBtn) { pwSaveBtn.disabled = false; pwSaveBtn.textContent = 'Save Password'; }
          }
        });
      }

      // Users & Roles Actions (Admin Only)
      const usrHost = document.getElementById('admin-users-list');
      if (usrHost) {
        usrHost.addEventListener('change', async function (e) {
          const sel = e.target.closest('[data-user-role-select]');
          if (!sel) return;
          const uid = sel.getAttribute('data-user-role-select');
          const newRole = sel.value;
          try {
            await updateUserRole(uid, newRole);
            await refreshData();
            showToast('Role updated to ' + getRoleLabel(newRole) + '.');
          } catch (err) {
            showToast(err.message || 'Could not update role.', true);
            renderAdminUsers();
          }
        });

        usrHost.addEventListener('click', async function (e) {
          const bdgBtn = e.target.closest('[data-toggle-user-badge]');
          if (bdgBtn) {
            const uid = bdgBtn.getAttribute('data-toggle-user-badge');
            const bid = bdgBtn.getAttribute('data-badge-id');
            try {
              const added = await toggleUserBadge(uid, bid);
              await refreshData();
              showToast(added ? 'Badge assigned to user!' : 'Badge removed from user.');
            } catch (err) {
              showToast(err.message || 'Could not update badge.', true);
            }
            return;
          }
          const pwBtn = e.target.closest('[data-user-reset-pw]');
          if (pwBtn) {
            const uid = pwBtn.getAttribute('data-user-reset-pw');
            const u = allUsers.find(x => x.id === uid);
            if (u && typeof openResetPwModal === 'function') openResetPwModal(u);
            return;
          }
          const blkBtn = e.target.closest('[data-user-block]');
          if (blkBtn) {
            const uid = blkBtn.getAttribute('data-user-block');
            try {
              const nowBlocked = await toggleUserBlock(uid);
              await refreshData();
              showToast(nowBlocked ? 'User has been blocked.' : 'User has been unblocked.');
            } catch (err) {
              showToast(err.message || 'Could not update block status.', true);
            }
            return;
          }

          const remBtn = e.target.closest('[data-user-remove]');
          if (remBtn) {
            const uid = remBtn.getAttribute('data-user-remove');
            const u = allUsers.find(x => x.id === uid);
            openConfirmModal(
              'Remove user permanently?',
              'Are you sure you want to permanently remove <strong>' + escHtml(u ? (u.name + ' (' + u.email + ')') : 'this user') + '</strong> and their comments? This cannot be undone.',
              'Remove User',
              async function () {
                try {
                  await removeUser(uid);
                  await refreshData();
                  showToast('User removed permanently.');
                } catch (err) {
                  showToast(err.message || 'Could not remove user.', true);
                }
              }
            );
          }
        });
      }

      // Editor Cover Image Upload (AVIF / WebP ONLY)
      const edCoverInput = document.getElementById('ed-cover-file');
      const edCoverReset = document.getElementById('ed-cover-reset');
      if (edCoverInput) {
        edCoverInput.addEventListener('change', async function () {
          const f = edCoverInput.files && edCoverInput.files[0];
          if (!f) return;
          showToast('Uploading cover image to R2...');
          try {
            const prevCover = editorCoverData;
            const slugHint = document.getElementById('ed-slug')?.value || document.getElementById('ed-title')?.value || f.name.replace(/\.[^.]+$/, '') || 'writing';
            const up = await uploadWritingImageToR2(f, slugHint, 'writings');
            if (prevCover && prevCover !== up.url && isR2MediaUrl(prevCover)) {
              editorUnsavedUploads.delete(prevCover);
              deleteR2MediaUrls([prevCover], { excludeWritingId: editingId || '' });
            }
            if (up.source === 'r2' && isR2MediaUrl(up.url)) editorUnsavedUploads.add(up.url);
            editorCoverData = up.url;
            updateEditorCoverUI();
            showToast(up.source === 'r2' ? ('Cover uploaded to R2: ' + up.url) : ('Cover image updated (' + f.name + ').'));
          } catch (err) {
            edCoverInput.value = '';
            showToast(err.message, true);
          }
        });
      }
      if (edCoverReset) {
        edCoverReset.addEventListener('click', function () {
          const prevCover = editorCoverData;
          editorCoverData = '';
          if (edCoverInput) edCoverInput.value = '';
          updateEditorCoverUI();
          if (prevCover && isR2MediaUrl(prevCover)) {
            editorUnsavedUploads.delete(prevCover);
            deleteR2MediaUrls([prevCover], { excludeWritingId: editingId || '' });
          }
          showToast('Cover removed and reset to default.');
        });
      }

      // Basic Writing Toolbar + Live Preview
      const edBody = document.getElementById('ed-body');
      if (edBody) edBody.addEventListener('input', updateWordStats);

      attachBasicWritingToolbar({
        toolbar: document.getElementById('ed-toolbar'),
        textarea: edBody,
        inlineFileInput: document.getElementById('ed-inline-img-file'),
        getInlineMap: function () { return editorInlineMap; },
        onChanged: updateWordStats
      });

      // Second-Language Manual Bilingual Toolbar & Controls
      const edAltBody = document.getElementById('ed-alt-body');
      if (edAltBody) edAltBody.addEventListener('input', updateAltWordStats);

      attachBasicWritingToolbar({
        toolbar: document.getElementById('ed-alt-toolbar'),
        textarea: edAltBody,
        inlineFileInput: document.getElementById('ed-alt-inline-img-file'),
        getInlineMap: function () { return editorInlineMap; },
        onChanged: updateAltWordStats
      });

      const pLangSel = document.getElementById('ed-primary-lang');
      if (pLangSel) pLangSel.addEventListener('change', syncEditorBilingualLabels);

      const biToggle = document.getElementById('ed-bilingual-toggle');
      const biFields = document.getElementById('ed-bilingual-fields');
      if (biToggle && biFields) {
        biToggle.addEventListener('change', function () {
          biFields.hidden = !biToggle.checked;
          if (biToggle.checked) {
            const t = document.getElementById('ed-alt-title');
            if (t && !t.value) t.focus();
          }
        });
      }

      // Series inputs + auto-suggest next Part # when picking an existing Series
      const sNameIn = document.getElementById('ed-series-name');
      const sPartIn = document.getElementById('ed-series-part');
      const sTotIn = document.getElementById('ed-series-total');
      if (sNameIn) {
        sNameIn.addEventListener('input', function () {
          const val = sNameIn.value.trim();
          if (val && sPartIn && !sPartIn.value) {
            const slug = normalizeSeriesSlug(val);
            const matches = writings.filter(w => w.id !== editingId && w.series_name && (w.series_slug || normalizeSeriesSlug(w.series_name)) === slug);
            if (matches.length) {
              const maxP = matches.reduce((m, x) => Math.max(m, Number(x.series_part) || 0), matches.length);
              sPartIn.value = String(maxP + 1);
            }
          }
          syncEditorSeriesUI();
        });
      }
      if (sPartIn) sPartIn.addEventListener('input', syncEditorSeriesUI);
      if (sTotIn) sTotIn.addEventListener('input', syncEditorSeriesUI);

      const prevPane = document.getElementById('ed-preview-pane');
      if (prevPane) {
        prevPane.addEventListener('click', function (e) {
          const b = e.target.closest('[data-ed-prev-lang]');
          if (!b) return;
          previewLangMode = b.getAttribute('data-ed-prev-lang') || 'primary';
          setPreviewMode(true);
        });
      }

      const btnW = document.getElementById('ed-mode-write');
      const btnP = document.getElementById('ed-mode-preview');
      if (btnW) btnW.addEventListener('click', function () { setPreviewMode(false); });
      if (btnP) btnP.addEventListener('click', function () { setPreviewMode(true); });

      const edForm = document.getElementById('admin-editor-form');
      if (edForm) {
        edForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          try {
            const biEnabled = Boolean(document.getElementById('ed-bilingual-toggle')?.checked);
            const saved = await saveWriting({
              id: document.getElementById('ed-id').value || null,
              slug: document.getElementById('ed-slug').value || null,
              title: document.getElementById('ed-title').value,
              bn_subtitle: document.getElementById('ed-bn').value,
              category: document.getElementById('ed-category').value,
              primary_lang: document.getElementById('ed-primary-lang')?.value || 'en',
              alt_title: biEnabled ? (document.getElementById('ed-alt-title')?.value || '') : '',
              alt_excerpt: biEnabled ? (document.getElementById('ed-alt-excerpt')?.value || '') : '',
              alt_body: biEnabled ? (document.getElementById('ed-alt-body')?.value || '') : '',
              audio_url: (document.getElementById('ed-audio-url')?.value || '').trim(),
              alt_audio_url: biEnabled ? (document.getElementById('ed-alt-audio-url')?.value || '').trim() : '',
              series_name: document.getElementById('ed-series-name')?.value || '',
              series_part: document.getElementById('ed-series-part')?.value || '',
              series_total: document.getElementById('ed-series-total')?.value || '',
              status: document.getElementById('ed-status').value,
              featured: document.getElementById('ed-featured-toggle') ? Boolean(document.getElementById('ed-featured-toggle').checked) : undefined,
              access_level: editorAccessLevel,
              allowed_users: editorAccessLevel === 'private' ? editorAllowedUsers.slice() : [],
              published_at: document.getElementById('ed-date').value || todayIso(),
              excerpt: document.getElementById('ed-excerpt').value,
              body: document.getElementById('ed-body').value,
              cover_image: editorCoverData,
              inline_images: editorInlineMap,
              formatting: readEditorFormatting(),
              quiz: quizBuilderApi ? quizBuilderApi.getQuestions() : editorQuizData
            });
            editorUnsavedUploads.clear();
            await refreshData();
            switchAdminView('writings');
            showToast(editingId ? 'Writing updated successfully!' : (saved.status === 'draft' ? 'Draft saved!' : 'New writing published!'));
            editingId = null;
          } catch (err) {
            showToast(err.message || 'Could not save writing.', true);
          }
        });
      }

      const edCancel = document.getElementById('ed-cancel-btn');
      if (edCancel) edCancel.addEventListener('click', function () { cleanupUnsavedWritingUploads(); switchAdminView('writings'); });

      // Spacing & Indentation Sliders + Reset
      ['ed-sp-para', 'ed-sp-line', 'ed-sp-indent', 'ed-sp-list'].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', syncSpacingLabels);
      });
      const spReset = document.getElementById('ed-spacing-reset');
      if (spReset) {
        spReset.addEventListener('click', function () {
          setEditorSpacingInputs(null);
          showToast('Spacing reset to defaults.');
        });
      }

      // Lazy-Load Quiz Builder ONLY when writer opens the Quiz section
      const qPanelEl = document.getElementById('ed-quiz-panel');
      if (qPanelEl) {
        qPanelEl.addEventListener('toggle', function () {
          if (qPanelEl.open) ensureQuizBuilderMounted();
        });
      }

      // Settings: Clean Unused R2 Files Maintenance Tool
      const r2CleanBtn = document.getElementById('admin-r2-cleanup-btn');
      const r2CleanStatus = document.getElementById('admin-r2-cleanup-status');
      if (r2CleanBtn) {
        r2CleanBtn.addEventListener('click', async function () {
          r2CleanBtn.disabled = true;
          const prevTxt = r2CleanBtn.textContent;
          r2CleanBtn.textContent = 'Scanning R2 bucket...';
          if (r2CleanStatus) r2CleanStatus.textContent = 'Comparing R2 objects against D1 records...';
          try {
            if (!getWorkerSessionToken() && getSession()) {
              await syncWorkerSession();
            }
            const res = await fetch('/api/media/cleanup', {
              method: 'POST',
              credentials: 'include',
              headers: buildDuburiAuthHeaders({ 'Accept': 'application/json' })
            });
            const ct = (res.headers.get('Content-Type') || '').toLowerCase();
            if (!ct.includes('application/json')) {
              throw new Error('R2 cleanup requires the deployed Cloudflare Worker.');
            }
            const data = await res.json();
            if (!res.ok || !data.ok) {
              throw new Error((data && data.error) || 'R2 cleanup failed.');
            }
            const msg = data.deletedCount > 0
              ? ('Cleaned ' + data.deletedCount + ' unused R2 file' + (data.deletedCount === 1 ? '' : 's') + ' (' + data.freedMB + ' MB freed).')
              : ('R2 storage is already clean (' + data.scannedCount + ' files scanned, 0 unused).');
            if (r2CleanStatus) r2CleanStatus.textContent = msg;
            showToast(msg);
          } catch (err) {
            if (r2CleanStatus) r2CleanStatus.textContent = err.message || 'Cleanup failed.';
            showToast(err.message || 'Could not clean unused R2 files.', true);
          } finally {
            r2CleanBtn.disabled = false;
            r2CleanBtn.textContent = prevTxt;
          }
        });
      }

      // Settings: Export JSON, Import JSON, Password Hash Generator
      const exportBtn = document.getElementById('admin-export-btn');
      if (exportBtn) {
        exportBtn.addEventListener('click', function () {
          const blob = new Blob([JSON.stringify(writings, null, 2)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'duburi-writings-backup-' + todayIso() + '.json';
          a.click();
          URL.revokeObjectURL(a.href);
          showToast('Backup downloaded.');
        });
      }

      const importIn = document.getElementById('admin-import-input');
      if (importIn) {
        importIn.addEventListener('change', function () {
          const file = importIn.files && importIn.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = async function () {
            try {
              const arr = JSON.parse(String(reader.result || '[]'));
              if (!Array.isArray(arr)) throw new Error('Invalid JSON backup format.');
              for (const item of arr) {
                if (item && item.title && item.body) await saveWriting(item);
              }
              await refreshData();
              showToast('Imported ' + arr.length + ' writings.');
            } catch (err) {
              showToast(err.message || 'Import failed.', true);
            }
            importIn.value = '';
          };
          reader.readAsText(file);
        });
      }

      const hashBtn = document.getElementById('gen-hash-btn');
      if (hashBtn) {
        hashBtn.addEventListener('click', function () {
          const em = (document.getElementById('hash-email')?.value || '').trim().toLowerCase();
          const pw = document.getElementById('hash-pw')?.value || '';
          const out = document.getElementById('hash-output');
          if (!em || !pw) { showToast('Enter both email and new password.', true); return; }
          if (out) out.value = sha256Hex(em + '::' + pw);
          showToast('SHA-256 hash generated. Paste into assets/js/duburi-config.js.');
        });
      }

      // Homepage Featured Writings Count Steppers — Desktop & Mobile (0 = Hidden!)
      const deskLimIn = document.getElementById('home-featured-desktop');
      const deskDec = document.getElementById('home-feat-desk-dec');
      const deskInc = document.getElementById('home-feat-desk-inc');
      const applyDesktopLimit = function (val) {
        const n = parseInt(val, 10);
        const clamped = Number.isFinite(n) ? Math.max(0, Math.min(12, n)) : 3;
        saveSiteSettings({ homeFeaturedDesktop: clamped });
        updateMetrics();
        showToast(clamped === 0 ? 'Featured Writings hidden on Desktop Homepage.' : ('Desktop Homepage will show up to ' + clamped + ' featured writing' + (clamped === 1 ? '' : 's') + '.'));
      };
      if (deskLimIn) deskLimIn.addEventListener('change', function () { applyDesktopLimit(deskLimIn.value); });
      if (deskDec && deskLimIn) deskDec.addEventListener('click', function () { const cur = parseInt(deskLimIn.value, 10); applyDesktopLimit((Number.isFinite(cur) ? cur : 3) - 1); });
      if (deskInc && deskLimIn) deskInc.addEventListener('click', function () { const cur = parseInt(deskLimIn.value, 10); applyDesktopLimit((Number.isFinite(cur) ? cur : 3) + 1); });

      const mobLimIn = document.getElementById('home-featured-mobile');
      const mobDec = document.getElementById('home-feat-mob-dec');
      const mobInc = document.getElementById('home-feat-mob-inc');
      const applyMobileLimit = function (val) {
        const n = parseInt(val, 10);
        const clamped = Number.isFinite(n) ? Math.max(0, Math.min(12, n)) : 2;
        saveSiteSettings({ homeFeaturedMobile: clamped });
        updateMetrics();
        showToast(clamped === 0 ? 'Featured Writings hidden on Mobile Homepage.' : ('Mobile Homepage will show up to ' + clamped + ' featured writing' + (clamped === 1 ? '' : 's') + '.'));
      };
      if (mobLimIn) mobLimIn.addEventListener('change', function () { applyMobileLimit(mobLimIn.value); });
      if (mobDec && mobLimIn) mobDec.addEventListener('click', function () { const cur = parseInt(mobLimIn.value, 10); applyMobileLimit((Number.isFinite(cur) ? cur : 2) - 1); });
      if (mobInc && mobLimIn) mobInc.addEventListener('click', function () { const cur = parseInt(mobLimIn.value, 10); applyMobileLimit((Number.isFinite(cur) ? cur : 2) + 1); });

      // Quick "Edit Name" Button on Admin Hero Cover
      const quickEditNameBtn = document.getElementById('studio-edit-name-btn');
      if (quickEditNameBtn) {
        quickEditNameBtn.addEventListener('click', function () {
          switchAdminView('settings');
          const inp = document.getElementById('admin-profile-name');
          if (inp) {
            inp.focus();
            inp.select();
          }
        });
      }

      // Admin Display Name & Bio Form
      const admProfForm = document.getElementById('admin-profile-form');
      if (admProfForm) {
        admProfForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          try {
            const newName = document.getElementById('admin-profile-name').value;
            const newBio = document.getElementById('admin-profile-bio').value;
            const updated = await updateOwnProfile(newName, newBio);
            const nameEl = document.getElementById('studio-admin-name');
            if (nameEl) nameEl.textContent = updated.name;
            await refreshData();
            showToast('Admin name updated to "' + updated.name + '".');
          } catch (err) {
            showToast(err.message || 'Could not update Admin name.', true);
          }
        });
      }

      // Custom Badge Creator Pickers & Form
      renderBadgePickers();
      const icPicker = document.getElementById('badge-icon-picker');
      const colPicker = document.getElementById('badge-color-picker');
      const bNameIn = document.getElementById('badge-name');
      const bShortIn = document.getElementById('badge-short');
      if (icPicker) {
        icPicker.addEventListener('click', function (e) {
          const btn = e.target.closest('[data-pick-icon]');
          if (!btn) return;
          selectedBadgeIcon = btn.getAttribute('data-pick-icon') || 'compass';
          renderBadgePickers();
        });
      }
      if (colPicker) {
        colPicker.addEventListener('click', function (e) {
          const btn = e.target.closest('[data-pick-color]');
          if (!btn) return;
          selectedBadgeColor = btn.getAttribute('data-pick-color') || 'ocean';
          renderBadgePickers();
        });
      }
      if (bNameIn) bNameIn.addEventListener('input', updateBadgeLivePreview);
      if (bShortIn) bShortIn.addEventListener('input', updateBadgeLivePreview);

      const badgeForm = document.getElementById('admin-badge-form');
      if (badgeForm) {
        badgeForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          try {
            const created = createCustomBadge({
              name: bNameIn.value,
              short: bShortIn.value,
              scope: document.getElementById('badge-scope').value,
              icon: selectedBadgeIcon,
              color: selectedBadgeColor
            });
            badgeForm.reset();
            updateBadgeLivePreview();
            await refreshData();
            showToast('Custom badge "' + created.name + '" created! Assign it in Users & Roles.');
          } catch (err) {
            showToast(err.message || 'Could not create badge.', true);
          }
        });
      }

      // Writing Editor Primary & Bilingual Audio Upload Bindings (.mp3 / .m4a -> R2 /media/audio/...)
      const bindWritingAudioControl = function (fileId, urlId, removeId, isAlt) {
        const fIn = document.getElementById(fileId);
        const uIn = document.getElementById(urlId);
        const rBtn = document.getElementById(removeId);
        if (uIn) uIn.addEventListener('input', syncWritingAudioPreviews);
        if (rBtn && uIn) {
          rBtn.addEventListener('click', function () {
            const prevAud = uIn.value.trim();
            uIn.value = '';
            syncWritingAudioPreviews();
            if (prevAud && isR2MediaUrl(prevAud)) {
              editorUnsavedUploads.delete(prevAud);
              deleteR2MediaUrls([prevAud], { excludeWritingId: editingId || '' });
            }
            showToast('Audio removed from writing & R2.');
          });
        }
        if (fIn && uIn) {
          fIn.addEventListener('change', async function () {
            const f = fIn.files && fIn.files[0];
            fIn.value = '';
            if (!f) return;
            const prevAud = uIn.value.trim();
            const pLang = document.getElementById('ed-primary-lang')?.value === 'bn' ? 'bn' : 'en';
            const langCode = isAlt ? (pLang === 'bn' ? 'en' : 'bn') : pLang;
            const slugHint = document.getElementById('ed-slug')?.value || document.getElementById('ed-title')?.value || 'writing';
            showToast('Uploading audio to R2...');
            try {
              const up = await uploadWritingAudioToR2(f, slugHint, langCode);
              if (prevAud && prevAud !== up.url && isR2MediaUrl(prevAud)) {
                editorUnsavedUploads.delete(prevAud);
                deleteR2MediaUrls([prevAud], { excludeWritingId: editingId || '' });
              }
              if (up.source === 'r2' && isR2MediaUrl(up.url)) editorUnsavedUploads.add(up.url);
              uIn.value = up.url;
              syncWritingAudioPreviews();
              showToast(up.source === 'r2' ? ('Audio uploaded to R2: ' + up.url) : 'Audio attached for local preview!');
            } catch (err) {
              showToast(err.message || 'Audio upload failed.', true);
            }
          });
        }
      };
      bindWritingAudioControl('ed-audio-file', 'ed-audio-url', 'ed-audio-remove', false);
      bindWritingAudioControl('ed-alt-audio-file', 'ed-alt-audio-url', 'ed-alt-audio-remove', true);

            // Writing Editor Access & Privacy Picker Bindings
      const edAccPanel = document.getElementById('ed-access-panel');
      if (edAccPanel) {
        edAccPanel.addEventListener('change', function (e) {
          if (e.target.name === 'ed-access-level') {
            editorAccessLevel = e.target.value === 'private' ? 'private' : 'members';
            syncEditorAccessUI();
            return;
          }
          if (e.target.type === 'checkbox' && e.target.closest('#ed-access-users-list')) {
            const em = String(e.target.value || '').trim().toLowerCase();
            if (e.target.checked) {
              if (!editorAllowedUsers.includes(em)) editorAllowedUsers.push(em);
            } else {
              editorAllowedUsers = editorAllowedUsers.filter(x => x !== em);
            }
            syncEditorAccessUI();
          }
        });
        const edSearch = document.getElementById('ed-access-user-search');
        if (edSearch) {
          edSearch.addEventListener('input', function () {
            editorAccessSearch = edSearch.value;
            syncEditorAccessUI();
          });
        }
        const edManBtn = document.getElementById('ed-access-manual-add');
        const edManIn = document.getElementById('ed-access-manual-email');
        if (edManBtn && edManIn) {
          edManBtn.addEventListener('click', function () {
            const em = String(edManIn.value || '').trim().toLowerCase();
            if (!em || !em.includes('@')) { showToast('Enter a valid email address.', true); return; }
            if (!editorAllowedUsers.includes(em)) editorAllowedUsers.push(em);
            edManIn.value = '';
            syncEditorAccessUI();
            showToast('Granted access to ' + em);
          });
        }
      }

      // Quick Manage Access Modal Bindings
      const accModal = document.getElementById('admin-access-modal');
      if (accModal) {
        accModal.addEventListener('change', function (e) {
          if (!qmState) return;
          if (e.target.name === 'qm-access-level') {
            qmState.level = e.target.value === 'private' ? 'private' : 'members';
            syncQuickAccessModalUI();
            return;
          }
          if (e.target.type === 'checkbox' && e.target.closest('#qm-access-users-list')) {
            const em = String(e.target.value || '').trim().toLowerCase();
            if (e.target.checked) {
              if (!qmState.allowed.includes(em)) qmState.allowed.push(em);
            } else {
              qmState.allowed = qmState.allowed.filter(x => x !== em);
            }
            syncQuickAccessModalUI();
          }
        });
        document.getElementById('qm-access-user-search')?.addEventListener('input', function (e) {
          if (!qmState) return;
          qmState.search = e.target.value;
          syncQuickAccessModalUI();
        });
        document.getElementById('qm-access-manual-add')?.addEventListener('click', function () {
          if (!qmState) return;
          const inp = document.getElementById('qm-access-manual-email');
          const em = String(inp?.value || '').trim().toLowerCase();
          if (!em || !em.includes('@')) { showToast('Enter a valid email address.', true); return; }
          if (!qmState.allowed.includes(em)) qmState.allowed.push(em);
          if (inp) inp.value = '';
          syncQuickAccessModalUI();
        });
        document.getElementById('acc-modal-cancel')?.addEventListener('click', function () {
          accModal.hidden = true;
          qmState = null;
        });
        accModal.addEventListener('click', function (e) {
          if (e.target === accModal) { accModal.hidden = true; qmState = null; }
        });
        document.getElementById('acc-modal-save')?.addEventListener('click', async function () {
          if (!qmState) return;
          const btn = document.getElementById('acc-modal-save');
          if (btn) btn.disabled = true;
          try {
            await qmState.onSave(qmState.level, qmState.level === 'private' ? qmState.allowed.slice() : []);
            accModal.hidden = true;
            qmState = null;
          } catch (err) {
            showToast(err.message || 'Could not update access.', true);
          } finally {
            if (btn) btn.disabled = false;
          }
        });
      }

      // Quick Manage Access click on Admin Writings cards
      document.getElementById('admin-writings-list')?.addEventListener('click', function (e) {
        const accBtn = e.target.closest('[data-manage-writing-access]');
        if (!accBtn) return;
        const wid = accBtn.getAttribute('data-manage-writing-access');
        const w = writings.find(x => x.id === wid);
        if (!w) return;
        openQuickAccessModal({
          kind: 'Writing',
          title: w.title,
          access_level: w.access_level,
          allowed_users: w.allowed_users,
          onSave: async function (lvl, allowed) {
            await saveWriting(Object.assign({}, w, { access_level: lvl, allowed_users: allowed }));
            await refreshData();
            showToast(lvl === 'private'
              ? ('Saved private access (' + allowed.length + ' selected ' + (allowed.length === 1 ? 'user' : 'users') + ').')
              : 'Writing set to All Logged-In Members.');
          }
        });
      });

            // Auto-establish Cloudflare Worker session cookie for logged-in users & load D1 roles
      syncWorkerSession().then(function () {
        syncRolesFromWorker().then(function () {
          renderAdminRolesManager();
          renderAdminUsers();
        });
      });

      // Dynamic Roles & "Can Upload Media" Permissions Manager
      const newRoleWrite = document.getElementById('new-role-write');
      const newRoleBooks = document.getElementById('new-role-books');
      const newRoleUpload = document.getElementById('new-role-upload');
      const autoEnableNewRoleUpload = function () {
        if ((newRoleWrite && newRoleWrite.checked) || (newRoleBooks && newRoleBooks.checked)) {
          if (newRoleUpload) newRoleUpload.checked = true;
        }
      };
      if (newRoleWrite) newRoleWrite.addEventListener('change', autoEnableNewRoleUpload);
      if (newRoleBooks) newRoleBooks.addEventListener('change', autoEnableNewRoleUpload);

      const createRoleForm = document.getElementById('admin-create-role-form');
      if (createRoleForm) {
        createRoleForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          const nameIn = document.getElementById('new-role-name');
          const name = String(nameIn?.value || '').trim();
          if (!name) return;
          try {
            await upsertRoleDef({
              name: name,
              can_upload_media: Boolean(document.getElementById('new-role-upload')?.checked),
              can_write: Boolean(document.getElementById('new-role-write')?.checked),
              can_publish_books: Boolean(document.getElementById('new-role-books')?.checked),
              can_manage_comments: Boolean(document.getElementById('new-role-comments')?.checked),
              can_access_dashboard: Boolean(document.getElementById('new-role-dash')?.checked)
            });
            if (nameIn) nameIn.value = '';
            renderAdminRolesManager();
            renderAdminUsers();
            showToast('Role "' + name + '" created with dynamic permissions!');
          } catch (err) {
            showToast(err.message || 'Could not create role.', true);
          }
        });
      }

      const rolesListEl = document.getElementById('admin-roles-list');
      if (rolesListEl) {
        rolesListEl.addEventListener('change', async function (e) {
          const cb = e.target.closest('[data-role-perm]');
          const card = e.target.closest('[data-role-slug]');
          if (!cb || !card) return;
          const slug = card.getAttribute('data-role-slug');
          const permKey = cb.getAttribute('data-role-perm');
          const roleObj = findRoleDef(slug);
          if (!roleObj) return;
          const updated = Object.assign({}, roleObj);
          updated[permKey] = Boolean(cb.checked);
          if ((permKey === 'can_write' || permKey === 'can_publish_books') && cb.checked) {
            updated.can_upload_media = true;
            updated.can_access_dashboard = true;
          }
          try {
            await upsertRoleDef(updated);
            renderAdminRolesManager();
            renderAdminUsers();
            showToast('Updated permissions for ' + updated.name + '.');
          } catch (err) {
            showToast(err.message || 'Could not update role.', true);
          }
        });

        rolesListEl.addEventListener('click', async function (e) {
          const delBtn = e.target.closest('[data-role-del]');
          if (!delBtn) return;
          const slug = delBtn.getAttribute('data-role-del');
          try {
            await deleteCustomRoleDef(slug);
            renderAdminRolesManager();
            renderAdminUsers();
            showToast('Custom role deleted.');
          } catch (err) {
            showToast(err.message || 'Could not delete role.', true);
          }
        });
      }

            // Custom Categories Manager (Writings & Books)
      const wCatForm = document.getElementById('admin-add-wcat-form');
      const wCatIn = document.getElementById('admin-new-wcat-input');
      if (wCatForm && wCatIn) {
        wCatForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          try {
            await addCustomCategory('writing', wCatIn.value);
            wCatIn.value = '';
            renderAdminCategories();
            populateCategorySelectEl(document.getElementById('ed-category'), readCustomCategories().writing);
            showToast('Writing category added!');
          } catch (err) {
            showToast(err.message || 'Could not add category.', true);
          }
        });
      }

      const bCatForm = document.getElementById('admin-add-bcat-form');
      const bCatIn = document.getElementById('admin-new-bcat-input');
      if (bCatForm && bCatIn) {
        bCatForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          try {
            await addCustomCategory('book', bCatIn.value);
            bCatIn.value = '';
            renderAdminCategories();
            showToast('Book category added!');
          } catch (err) {
            showToast(err.message || 'Could not add category.', true);
          }
        });
      }

      const catViewEl = studio.querySelector('[data-admin-view="categories"]');
      if (catViewEl) {
        catViewEl.addEventListener('click', async function (e) {
          const delBtn = e.target.closest('[data-cat-del-kind]');
          if (!delBtn) return;
          const kind = delBtn.getAttribute('data-cat-del-kind');
          const name = delBtn.getAttribute('data-cat-del-name');
          try {
            await removeCustomCategory(kind, name);
            renderAdminCategories();
            if (kind === 'writing') {
              populateCategorySelectEl(document.getElementById('ed-category'), readCustomCategories().writing);
            }
            showToast('Category "' + name + '" removed.');
          } catch (err) {
            showToast(err.message || 'Could not remove category.', true);
          }
        });
      }

      syncCategoriesFromWorker().then(function () {
        renderAdminCategories();
        populateCategorySelectEl(document.getElementById('ed-category'), readCustomCategories().writing);
      });

            // Open-Ended Quiz Submissions Filters & Actions
      const qSubSearchIn = document.getElementById('admin-quiz-subs-search');
      if (qSubSearchIn) {
        qSubSearchIn.addEventListener('input', function () {
          quizSubSearch = qSubSearchIn.value.trim().toLowerCase();
          renderAdminQuizSubmissions();
        });
      }
      const qSubArtSel = document.getElementById('admin-quiz-subs-article');
      if (qSubArtSel) {
        qSubArtSel.addEventListener('change', function () {
          quizSubArticle = qSubArtSel.value || 'all';
          renderAdminQuizSubmissions();
        });
      }
      studio.querySelectorAll('[data-qsub-filter]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          quizSubFilter = btn.getAttribute('data-qsub-filter') || 'all';
          studio.querySelectorAll('[data-qsub-filter]').forEach(b => b.classList.toggle('is-active', b === btn));
          renderAdminQuizSubmissions();
        });
      });
      const qSubHost = document.getElementById('admin-quiz-subs-list');
      if (qSubHost) {
        qSubHost.addEventListener('click', async function (e) {
          const revBtn = e.target.closest('[data-qsub-review]');
          if (revBtn) {
            const sid = revBtn.getAttribute('data-qsub-review');
            const nowRev = await toggleQuizSubmissionReviewed(sid);
            await refreshData();
            showToast(nowRev ? 'Marked as reviewed.' : 'Marked as unreviewed.');
            return;
          }
          const delBtn = e.target.closest('[data-qsub-del]');
          if (delBtn) {
            const sid = delBtn.getAttribute('data-qsub-del');
            openConfirmModal(
              'Delete quiz submission?',
              'Permanently delete this reader\'s open-ended quiz answer?',
              'Delete Answer',
              async function () {
                await deleteQuizSubmission(sid);
                await refreshData();
                showToast('Quiz submission deleted.');
              }
            );
          }
        });
      }

            const badgesListHost = document.getElementById('admin-badges-list');
      if (badgesListHost) {
        badgesListHost.addEventListener('click', function (e) {
          const delBtn = e.target.closest('[data-del-badge]');
          if (!delBtn) return;
          const bid = delBtn.getAttribute('data-del-badge');
          const b = readBadges().find(x => x.id === bid);
          openConfirmModal(
            'Delete custom badge?',
            'Permanently delete the badge <strong>' + escHtml(b ? b.name : 'this badge') + '</strong>? It will also be removed from users who currently have it.',
            'Delete Badge',
            async function () {
              try {
                deleteCustomBadge(bid);
                await refreshData();
                showToast('Custom badge deleted.');
              } catch (err) {
                showToast(err.message || 'Could not delete badge.', true);
              }
            }
          );
        });
      }
    }

    async function bootStudio() {
      let sess = getSession();
      if (!sess) {
        gate.hidden = false;
        studio.hidden = true;
        return;
      }
      try {
      } catch (err) {
        showToast(err.message, true);
        gate.hidden = false;
        studio.hidden = true;
        return;
      }

      // Regular member attempting to access Studio -> redirect smoothly to Member Dashboard
      if (!hasStudioAccess(sess.role)) {
        window.location.href = 'account.html';
        return;
      }

      gate.hidden = true;
      studio.hidden = false;

      const nameEl = document.getElementById('studio-admin-name');
      const emailEl = document.getElementById('studio-admin-email');
      const hashEmailEl = document.getElementById('hash-email');
      if (nameEl) nameEl.textContent = sess.name || CFG.ADMIN_NAME || 'Duburi';
      if (emailEl) emailEl.textContent = sess.email;
      if (hashEmailEl && !hashEmailEl.value) hashEmailEl.value = sess.email;

      const apName = document.getElementById('admin-profile-name');
      const apBio = document.getElementById('admin-profile-bio');
      if (apName) apName.value = sess.name || CFG.ADMIN_NAME || 'Duburi';
      if (apBio) apBio.value = sess.bio || '';

      applyStudioPermissions(sess.role);
      bindStudioControls();
      await refreshData();
      switchAdminView('dashboard');
      window.scrollTo({ top: 0, behavior: 'auto' });

      const params = new URLSearchParams(window.location.search);
      const editReq = params.get('edit');
      if (editReq) {
        const target = writings.find(w => w.id === editReq);
        if (target) openEditor(target);
      } else if (params.get('new') === '1') {
        openEditor(null);
      } else if (params.get('view')) {
        const reqV = String(params.get('view') || '').toLowerCase();
        if (reqV === 'messages' && window.innerWidth < 1024) { const uq = params.get('user'); window.location.href = 'messages.html' + (uq ? ('?user=' + encodeURIComponent(uq)) : ''); return; }
        if (['dashboard', 'writings', 'books', 'courses', 'videos', 'messages', 'comments', 'users', 'badges', 'quiz-submissions', 'categories', 'settings'].includes(reqV)) {
          switchAdminView(reqV);
        }
      }
    }

    await bootStudio();
  }


  document.addEventListener('DOMContentLoaded', function () {
    initAdminPage();
  });
})();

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

(function () {
  'use strict';
  const __C = window.__DuburiCommerce;
  if (!__C) return;
  const {
    authHeaders,
    computeAutoTotal,
    ensureWorkerSession,
    escHtml,
    fmtChatStamp,
    getSession,
    refreshUnreadAndAccess,
    renderCleanChatMessageHtml,
    renderPinnedRequestsHtml,
    showToast
  } = __C;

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
    let adminCourseKindFilter = 'all';
    let registeredTutors = [];
    let selectedTutorEmails = new Set();
    let customTeachersList = [];
    let crsCoverUrl = '';
    let crsUnsavedUploads = new Set();
    const DEFAULT_CRS_COVER = 'assets/img/illus-course-cover.webp';

    function cleanupUnsavedCourseUploads() {
      if (!crsUnsavedUploads.size) return;
      const toDel = Array.from(crsUnsavedUploads);
      crsUnsavedUploads.clear();
      if (typeof window.duburiDeleteR2Media === 'function') window.duburiDeleteR2Media(toDel);
    }

    function updateCourseCoverUI() {
      const prev = document.getElementById('crs-cover-preview');
      const st = document.getElementById('crs-cover-status');
      const resetBtn = document.getElementById('crs-cover-reset');
      const urlIn = document.getElementById('crs-cover-url');
      const isCustom = Boolean(crsCoverUrl && crsCoverUrl !== DEFAULT_CRS_COVER);
      if (prev) prev.src = isCustom ? crsCoverUrl : DEFAULT_CRS_COVER;
      if (urlIn && urlIn.value.trim() !== crsCoverUrl) urlIn.value = isCustom ? crsCoverUrl : '';
      if (resetBtn) resetBtn.hidden = !isCustom;
      if (st) {
        st.textContent = isCustom
          ? ('Thumbnail ready: ' + (crsCoverUrl.startsWith('data:') ? 'Local preview image' : crsCoverUrl))
          : 'Using default Duburi cover · Upload .avif or .webp thumbnail';
      }
    }

    function syncCoursePriceField() {
      const kindSel = document.getElementById('crs-item-kind');
      const isTui = kindSel && kindSel.value === 'tuition';
      const sel = document.getElementById('crs-access-type');
      const fld = document.getElementById('crs-price-field');
      if (isTui) {
        if (sel) sel.value = 'premium';
        if (fld) fld.hidden = false;
        return;
      }
      if (sel && fld) fld.hidden = sel.value !== 'premium';
    }

    function syncCourseKindUI() {
      const kindSel = document.getElementById('crs-item-kind');
      const isTui = kindSel && kindSel.value === 'tuition';
      const tuiFields = document.getElementById('crs-tuition-fields');
      const vidRow = document.getElementById('crs-video-fields-row');
      const epRow = document.getElementById('crs-episodes-fields-row');
      const pricingTypeField = document.getElementById('crs-pricing-type-field');
      const deliveryField = document.getElementById('crs-delivery-field');
      const categoryField = document.getElementById('crs-category-field');
      const badgeField = document.getElementById('crs-badge-field');
      const accessUrlLbl = document.getElementById('crs-access-url-label');
      const accessUrlIn = document.getElementById('crs-access-url');
      const priceLbl = document.getElementById('crs-price-label');
      const titleLbl = document.getElementById('crs-title-label');
      const currLbl = document.getElementById('crs-curriculum-label');

      if (tuiFields) tuiFields.hidden = !isTui;
      if (vidRow) vidRow.hidden = isTui;
      if (epRow) epRow.hidden = isTui;
      if (pricingTypeField) pricingTypeField.hidden = isTui;
      if (deliveryField) deliveryField.hidden = isTui;
      if (categoryField) categoryField.hidden = isTui;
      if (badgeField) badgeField.hidden = isTui;
      if (accessUrlLbl) {
        accessUrlLbl.textContent = isTui
          ? 'Zoom / Live Class Link (Recurring link students click to join)'
          : 'Private Telegram / Playlist Link (For Unlocked Users)';
      }
      if (accessUrlIn) {
        accessUrlIn.placeholder = isTui
          ? 'e.g., https://zoom.us/j/... or live class link'
          : 'e.g., https://t.me/+...';
      }
      if (priceLbl) priceLbl.textContent = isTui ? 'Monthly Price (e.g., 1500 BDT)' : 'Price (e.g., 500 BDT)';
      if (titleLbl) titleLbl.textContent = isTui ? 'Tuition Subject / Program Name' : 'Course Title';
      if (currLbl) currLbl.textContent = isTui ? 'Topics Covered (One per line — Optional)' : 'Episode / Syllabus Outline (One episode per line — titles only, no videos)';
      syncCoursePriceField();
    }

    async function loadRegisteredTutors() {
      const byEmail = {};
      // Pull local users with role tutor first as fallback
      try {
        const localU = JSON.parse(localStorage.getItem('duburi_users_v44') || '[]');
        if (Array.isArray(localU)) {
          localU.forEach(function (u) {
            if (u && u.role === 'tutor' && u.email && !u.is_blocked) {
              const em = String(u.email).trim().toLowerCase();
              byEmail[em] = { email: em, name: u.name || em, gender: u.gender || 'female', qualification: '' };
            }
          });
        }
      } catch (_) {}
      try {
        await ensureWorkerSession();
        const res = await fetch('/api/tutors', { credentials: 'include', headers: authHeaders() });
        const data = await res.json().catch(() => null);
        if (res.ok && data && data.ok && Array.isArray(data.tutors)) {
          data.tutors.forEach(function (t) {
            if (t && t.email) byEmail[String(t.email).trim().toLowerCase()] = t;
          });
        }
      } catch (_) {}
      registeredTutors = Object.values(byEmail).sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
      renderRegisteredTutorsPicker();
    }

    function renderRegisteredTutorsPicker() {
      const host = document.getElementById('crs-tutors-checklist');
      if (!host) return;
      if (!registeredTutors.length) {
        host.innerHTML = '<div class="access-users-empty">No users have the Tutor role yet. Assign the <strong>Tutor</strong> role in Users &amp; Roles, or add teachers manually below.</div>';
        return;
      }
      host.innerHTML = registeredTutors.map(function (t) {
        const em = String(t.email).trim().toLowerCase();
        const checked = selectedTutorEmails.has(em);
        return (
          '<label class="access-user-row' + (checked ? ' is-selected' : '') + '">' +
            '<input type="checkbox" data-pick-tutor-email="' + escHtml(em) + '"' + (checked ? ' checked' : '') + '>' +
            '<span class="access-user-row__info">' +
              '<strong>' + escHtml(t.name || em) + '</strong>' +
              '<span>' + escHtml(em) + (t.qualification ? (' · ' + escHtml(t.qualification)) : '') + '</span>' +
            '</span>' +
            '<span class="access-user-row__role">' + (t.gender === 'male' ? 'Male' : 'Female') + '</span>' +
          '</label>'
        );
      }).join('');
    }

    function renderCustomTeachersEditor() {
      const host = document.getElementById('crs-custom-teachers-list');
      if (!host) return;
      if (!customTeachersList.length) {
        host.innerHTML = '<p class="upload-note" style="margin:0;">Leave empty if you do not want a tutor/teacher section on the page.</p>';
        return;
      }
      host.innerHTML = customTeachersList.map(function (t, idx) {
        return (
          '<div class="crs-teacher-row" data-ct-idx="' + idx + '">' +
            '<div class="form-grid form-grid--2">' +
              '<div class="field"><label>Teacher Name</label><input type="text" data-ct-field="name" value="' + escHtml(t.name || '') + '" placeholder="e.g., Ustadhah Maryam"></div>' +
              '<div class="field"><label>Gender (for profile icon)</label><select data-ct-field="gender"><option value="female"' + (t.gender !== 'male' ? ' selected' : '') + '>Female (Muslim Woman icon)</option><option value="male"' + (t.gender === 'male' ? ' selected' : '') + '>Male (Muslim Man icon)</option></select></div>' +
            '</div>' +
            '<div class="field"><label>Qualification / Short Description</label><input type="text" data-ct-field="bio" value="' + escHtml(t.bio || t.qualification || '') + '" placeholder="e.g., Hafiza with 5 years teaching Tajweed"></div>' +
            '<div style="display:flex;justify-content:flex-end;"><button type="button" class="admin-act-btn admin-act-btn--danger" data-ct-remove="' + idx + '">Remove Teacher</button></div>' +
          '</div>'
        );
      }).join('');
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
      cleanupUnsavedCourseUploads();
      if (crsListWrap) crsListWrap.hidden = true;
      if (crsEdWrap) { crsEdWrap.hidden = false; if (typeof window.duburiAnimateIn === 'function') window.duburiAnimateIn(crsEdWrap); }
      const hd = document.getElementById('crs-editor-heading');
      const codePill = document.getElementById('crs-code-pill');
      const kind = (c && c.item_kind === 'tuition') ? 'tuition' : 'course';
      if (hd) hd.textContent = c ? (kind === 'tuition' ? 'Edit Tuition Program' : 'Edit Course') : 'Create Course or Tuition';
      if (codePill) codePill.textContent = (c && c.product_code) ? c.product_code : 'Auto Code';
      document.getElementById('crs-id').value = c ? c.id : '';
      document.getElementById('crs-slug').value = c ? c.slug : '';
      const kSel = document.getElementById('crs-item-kind');
      if (kSel) kSel.value = kind;
      crsCoverUrl = (c && c.cover_url && c.cover_url !== DEFAULT_CRS_COVER) ? c.cover_url : '';
      const crsCovFile = document.getElementById('crs-cover-file');
      if (crsCovFile) crsCovFile.value = '';
      updateCourseCoverUI();
      document.getElementById('crs-title').value = c ? c.title : '';
      document.getElementById('crs-bn').value = c ? (c.bn_subtitle || '') : '';
      document.getElementById('crs-access-type').value = (c && c.access_type === 'premium') ? 'premium' : (c ? 'free' : 'premium');
      const dpwIn = document.getElementById('crs-days-per-week');
      const dpmIn = document.getElementById('crs-days-per-month');
      const hpdIn = document.getElementById('crs-hours-per-day');
      if (dpwIn) dpwIn.value = c && c.days_per_week ? String(c.days_per_week) : '';
      if (dpmIn) dpmIn.value = c && c.days_per_month ? String(c.days_per_month) : '';
      if (hpdIn) hpdIn.value = c ? (c.hours_per_day || '') : '';
      const rawT = (c && Array.isArray(c.tutors)) ? c.tutors : [];
      selectedTutorEmails = new Set(rawT.filter(t => t && t.type === 'user' && t.email).map(t => String(t.email).trim().toLowerCase()));
      customTeachersList = rawT.filter(t => t && t.type !== 'user' && t.name).map(t => ({
        type: 'custom', name: t.name || '', gender: t.gender === 'male' ? 'male' : 'female', bio: t.bio || t.qualification || ''
      }));
      loadRegisteredTutors();
      renderCustomTeachersEditor();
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
      syncCourseKindUI();
      syncCoursePriceField();
      syncCourseAudienceUI();
    }

    function showCoursesList() {
      cleanupUnsavedCourseUploads();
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
        const feedCrsCnt = document.getElementById('feed-stat-courses');
        if (feedCrsCnt) feedCrsCnt.textContent = String(adminCourses.length);
        window.dispatchEvent(new CustomEvent('duburi:admin-counts-updated'));
        updateHomeCoursesSummary();
        const visibleList = adminCourses.filter(function (c) {
          if (adminCourseKindFilter === 'tuition') return c.item_kind === 'tuition';
          if (adminCourseKindFilter === 'course') return c.item_kind !== 'tuition';
          return true;
        });
        if (!visibleList.length) {
          crsListEl.innerHTML = '<div class="admin-empty"><p>No items in this view yet. Click <strong>+ New Course / Tuition</strong> to add one.</p></div>';
          return;
        }
        crsListEl.innerHTML = visibleList.map(function (c) {
          const isPrem = c.access_type === 'premium';
          const isTui = c.item_kind === 'tuition';
          const isPub = c.status !== 'draft';
          const isFeat = c.featured !== false;
          const schedTxt = isTui && window.DuburiTuition ? window.DuburiTuition.formatTuitionScheduleParts(c).join(' · ') : '';
          const priceLabel = isPrem ? (c.price ? (escHtml(c.price) + (isTui ? ' / mo' : '')) : 'Premium') : 'Free';
          return (
            '<article class="book-admin-card book-admin-card--media">' +
              '<div class="book-admin-card__banner">' +
                '<img src="' + escHtml(c.cover_url || 'assets/img/illus-course-cover.webp') + '" loading="lazy" decoding="async" alt="">' +
                '<div class="book-admin-card__banner-badges">' +
                  '<span class="bac-glass-pill ' + (isPub ? 'bac-glass-pill--live' : '') + '">' + (isPub ? 'Published' : 'Draft') + '</span>' +
                  '<span class="bac-glass-pill">' + priceLabel + '</span>' +
                '</div>' +
              '</div>' +
              '<div class="book-admin-card__body">' +
                '<div class="book-admin-card__tags">' +
                  '<span class="eco-tag ' + (isTui ? 'eco-tag--tuition' : 'eco-tag--info') + '">' + (isTui ? 'Monthly Tuition' : 'Course') + '</span>' +
                  (c.product_code ? '<span class="eco-tag eco-tag--info">' + escHtml(c.product_code) + '</span>' : '') +
                '</div>' +
                '<h3 class="book-admin-card__title">' + escHtml(c.title) + '</h3>' +
                (schedTxt ? '<p class="book-admin-card__stats">' + escHtml(schedTxt) + '</p>' : (c.bn_subtitle ? '<p class="book-admin-card__bn">' + escHtml(c.bn_subtitle) + '</p>' : '')) +
              '</div>' +
              '<div class="book-admin-card__actions">' +
                '<button type="button" class="bac-btn bac-btn--primary" data-edit-course="' + escHtml(c.id) + '">Edit ' + (isTui ? 'Tuition' : 'Course') + '</button>' +
                (isTui ? '<button type="button" class="bac-btn bac-btn--glass" data-manage-tuition-subs="' + escHtml(c.id) + '">Students</button>' : '') +
                '<button type="button" class="bac-icon-btn' + (isFeat ? ' is-featured' : '') + '" data-toggle-course-feat="' + escHtml(c.id) + '" title="' + (isFeat ? 'Featured on Homepage (click to unfeature)' : 'Feature on Homepage') + '" aria-pressed="' + isFeat + '">' + (isFeat ? '&#9733;' : '&#9734;') + '</button>' +
                '<button type="button" class="bac-icon-btn bac-icon-btn--danger" data-del-course="' + escHtml(c.id) + '" aria-label="Delete course" title="Delete">' +
                  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>' +
                '</button>' +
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

    const crsCoverFileIn = document.getElementById('crs-cover-file');
    const crsCoverUrlIn = document.getElementById('crs-cover-url');
    const crsCoverResetBtn = document.getElementById('crs-cover-reset');
    if (crsCoverFileIn) {
      crsCoverFileIn.addEventListener('change', async function () {
        const file = crsCoverFileIn.files && crsCoverFileIn.files[0];
        crsCoverFileIn.value = '';
        if (!file) return;
        const chk = window.DuburiCore && window.DuburiCore.validateAvifWebpFile
          ? window.DuburiCore.validateAvifWebpFile(file, 5 * 1024 * 1024)
          : { ok: /\.(avif|webp)$/i.test(file.name), error: 'Only .avif and .webp images are allowed.' };
        if (!chk.ok) { showToast(chk.error || 'Only .avif and .webp images are allowed.', true); return; }
        const lbl = document.getElementById('crs-cover-upload-lbl');
        if (lbl) lbl.textContent = 'Uploading...';
        try {
          await ensureWorkerSession();
          const slugHint = (document.getElementById('crs-slug')?.value || document.getElementById('crs-title')?.value || file.name.replace(/\.[^.]+$/, '') || 'course').trim();
          const fd = new FormData();
          fd.append('file', file);
          fd.append('folder', 'courses');
          fd.append('slug', slugHint);
          const res = await fetch('/api/media/upload', {
            method: 'POST',
            credentials: 'include',
            headers: authHeaders(),
            body: fd
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data || !data.ok || !data.url) {
            throw new Error((data && data.error) || 'Could not upload thumbnail to R2.');
          }
          const prev = crsCoverUrl;
          crsCoverUrl = data.url;
          crsUnsavedUploads.add(data.url);
          if (prev && prev !== data.url && /^\/media\//i.test(prev)) {
            crsUnsavedUploads.delete(prev);
            if (typeof window.duburiDeleteR2Media === 'function') window.duburiDeleteR2Media([prev]);
          }
          updateCourseCoverUI();
          showToast('Thumbnail uploaded!');
        } catch (err) {
          showToast(err.message || 'Thumbnail upload failed.', true);
        } finally {
          if (lbl) lbl.textContent = 'Upload AVIF / WebP';
        }
      });
    }
    if (crsCoverUrlIn) {
      crsCoverUrlIn.addEventListener('input', function () {
        crsCoverUrl = crsCoverUrlIn.value.trim();
        updateCourseCoverUI();
      });
    }
    if (crsCoverResetBtn) {
      crsCoverResetBtn.addEventListener('click', function () {
        const prev = crsCoverUrl;
        crsCoverUrl = '';
        if (crsCoverUrlIn) crsCoverUrlIn.value = '';
        updateCourseCoverUI();
        if (prev && crsUnsavedUploads.has(prev)) {
          crsUnsavedUploads.delete(prev);
          if (typeof window.duburiDeleteR2Media === 'function') window.duburiDeleteR2Media([prev]);
        }
        showToast('Thumbnail reset to default.');
      });
    }
    document.getElementById('crs-item-kind')?.addEventListener('change', syncCourseKindUI);
    document.getElementById('crs-access-type')?.addEventListener('change', syncCoursePriceField);
    document.getElementById('crs-gender')?.addEventListener('change', syncCourseAudienceUI);
    document.getElementById('crs-access-level')?.addEventListener('change', syncCourseAudienceUI);

    document.getElementById('admin-courses-kind-filter')?.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-admin-crs-kind]');
      if (!btn) return;
      adminCourseKindFilter = btn.getAttribute('data-admin-crs-kind') || 'all';
      document.querySelectorAll('[data-admin-crs-kind]').forEach(b => b.classList.toggle('is-active', b === btn));
      loadAdminCourses();
    });

    document.getElementById('crs-tutors-checklist')?.addEventListener('change', function (e) {
      const cb = e.target.closest('[data-pick-tutor-email]');
      if (!cb) return;
      const em = String(cb.getAttribute('data-pick-tutor-email') || '').trim().toLowerCase();
      if (cb.checked) selectedTutorEmails.add(em);
      else selectedTutorEmails.delete(em);
      renderRegisteredTutorsPicker();
    });

    document.getElementById('crs-add-custom-teacher-btn')?.addEventListener('click', function () {
      customTeachersList.push({ type: 'custom', name: '', gender: 'female', bio: '' });
      renderCustomTeachersEditor();
    });

    const ctHost = document.getElementById('crs-custom-teachers-list');
    ctHost?.addEventListener('input', function (e) {
      const row = e.target.closest('[data-ct-idx]');
      const field = e.target.getAttribute('data-ct-field');
      if (!row || !field) return;
      const idx = parseInt(row.getAttribute('data-ct-idx'), 10);
      if (customTeachersList[idx]) customTeachersList[idx][field] = e.target.value;
    });
    ctHost?.addEventListener('change', function (e) {
      const row = e.target.closest('[data-ct-idx]');
      const field = e.target.getAttribute('data-ct-field');
      if (!row || !field) return;
      const idx = parseInt(row.getAttribute('data-ct-idx'), 10);
      if (customTeachersList[idx]) customTeachersList[idx][field] = e.target.value;
    });
    ctHost?.addEventListener('click', function (e) {
      const rm = e.target.closest('[data-ct-remove]');
      if (!rm) return;
      const idx = parseInt(rm.getAttribute('data-ct-remove'), 10);
      if (Number.isFinite(idx)) {
        customTeachersList.splice(idx, 1);
        renderCustomTeachersEditor();
      }
    });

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
        const subsBtn = e.target.closest('[data-manage-tuition-subs]');
        if (subsBtn) {
          const c = adminCourses.find(x => x.id === subsBtn.getAttribute('data-manage-tuition-subs'));
          if (c && typeof window.duburiOpenTuitionSubsModal === 'function') window.duburiOpenTuitionSubsModal(c);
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
        const itemKindVal = document.getElementById('crs-item-kind')?.value === 'tuition' ? 'tuition' : 'course';
        const taggedTutors = Array.from(selectedTutorEmails).map(function (em) {
          const found = registeredTutors.find(t => String(t.email).toLowerCase() === em);
          return {
            type: 'user',
            email: em,
            name: (found && found.name) || em,
            gender: (found && found.gender) || 'female'
          };
        });
        const manualTeachers = customTeachersList
          .filter(t => t && String(t.name || '').trim())
          .map(t => ({
            type: 'custom',
            email: '',
            name: String(t.name).trim(),
            gender: t.gender === 'male' ? 'male' : 'female',
            bio: String(t.bio || '').trim()
          }));
        const isTuiSave = itemKindVal === 'tuition';
        const isPaidSave = isTuiSave || document.getElementById('crs-access-type').value === 'premium';
        const finalCoverUrl = (document.getElementById('crs-cover-url')?.value || crsCoverUrl || '').trim() || DEFAULT_CRS_COVER;
        const payload = {
          id: cid || undefined,
          slug: document.getElementById('crs-slug').value.trim() || undefined,
          item_kind: itemKindVal,
          title: document.getElementById('crs-title').value.trim(),
          bn_subtitle: document.getElementById('crs-bn').value.trim(),
          cover_url: finalCoverUrl,
          access_type: isPaidSave ? 'premium' : 'free',
          price: isPaidSave ? document.getElementById('crs-price').value.trim() : '',
          days_per_week: parseInt(document.getElementById('crs-days-per-week')?.value, 10) || 0,
          days_per_month: parseInt(document.getElementById('crs-days-per-month')?.value, 10) || 0,
          hours_per_day: (document.getElementById('crs-hours-per-day')?.value || '').trim(),
          tutors: taggedTutors.concat(manualTeachers),
          category: isTuiSave ? 'ready' : cat,
          featured: document.getElementById('crs-featured-toggle') ? Boolean(document.getElementById('crs-featured-toggle').checked) : true,
          is_compact: !isTuiSave && cat.includes('masterclass'),
          status: document.getElementById('crs-status').value,
          badge_label: isTuiSave ? 'Monthly Tuition' : document.getElementById('crs-badge').value.trim(),
          episodes_label: isTuiSave ? 'Live Classes' : document.getElementById('crs-episodes').value.trim(),
          video_count: isTuiSave ? 0 : (parseInt(document.getElementById('crs-video-count').value, 10) || 0),
          duration: isTuiSave ? '' : document.getElementById('crs-duration').value.trim(),
          instructor: document.getElementById('crs-instructor').value.trim() || 'Duburi',
          language: document.getElementById('crs-language').value.trim() || 'Bengali & English',
          delivery_note: isTuiSave ? 'Live Online Class (Zoom / Video Call)' : document.getElementById('crs-delivery').value.trim(),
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
          if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || 'Could not save.');
          crsUnsavedUploads.clear();
          showToast((isTuiSave ? 'Tuition saved (' : 'Course saved (') + (data.course.product_code || 'OK') + ')!');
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
          const isTui = it.item_kind === 'tuition';
          const mVal = isTui ? Math.max(1, Math.min(36, parseInt(it.months, 10) || 1)) : 0;
          if (isTui) it.months = mVal;
          const monthsCtrl = isTui
            ? '<label class="pay-comp-months"><input type="number" min="1" max="36" value="' + mVal + '" data-comp-tag-months="' + idx + '" aria-label="Months"><span>month</span></label>'
            : '';
          return (
            '<div class="pay-comp-tag' + (isTui ? ' is-tuition' : '') + '">' +
              (it.product_code ? '<code class="pay-comp-tag__code">' + escHtml(it.product_code) + '</code>' : '<span class="pay-comp-tag__code">ITEM</span>') +
              '<span class="pay-comp-tag__text">' + escHtml(it.item_title) + '</span>' +
              monthsCtrl +
              (it.price ? '<strong class="pay-comp-tag__price">' + escHtml(it.price) + (isTui ? ' / month' : '') + '</strong>' : '<span class="pay-comp-tag__price"></span>') +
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
    payTagsEl?.addEventListener('input', function (e) {
      const mIn = e.target.closest('[data-comp-tag-months]');
      if (!mIn) return;
      const idx = parseInt(mIn.getAttribute('data-comp-tag-months'), 10);
      if (composerItems[idx]) {
        composerItems[idx].months = Math.max(1, Math.min(36, parseInt(mIn.value, 10) || 1));
        if (payTotalEl) payTotalEl.value = computeAutoTotal(composerItems);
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

  document.addEventListener('DOMContentLoaded', function () {
    initAdminCommerce();
  });
})();
