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
