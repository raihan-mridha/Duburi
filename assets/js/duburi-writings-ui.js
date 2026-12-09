/* Duburi Writings Feed & Single Article Reader UI (writings.html, writing.html) */
(function () {
  'use strict';
  const __W = window.__DuburiWritings;
  if (!__W) return;
  const {
    CFG,
    DEFAULT_WRITING_CATEGORIES,
    DUBURI_MINI_LOGO,
    applyFormattingVars,
    attachBasicWritingToolbar,
    bindFavoriteCardClicks,
    bindReactionClicks,
    calcReadTime,
    canManageComments,
    canSeeWritingPreview,
    canWrite,
    checkWritingReadAccess,
    clearWritingProgress,
    deleteComment,
    deleteR2MediaUrls,
    escHtml,
    fetchComments,
    fetchFollowedSeries,
    fetchSavedWritingIds,
    fetchWritings,
    formatAudioTime,
    formatDate,
    getAllSeriesSummaries,
    getCoverSrc,
    getInitial,
    getPrimaryLang,
    getReaderPrefs,
    getRoleLabel,
    getSeriesInfo,
    getSession,
    getWritingInLang,
    getWritingProgress,
    groupThreads,
    hasBilingualVersion,
    isPrivateItem,
    isR2MediaUrl,
    loadQuizModule,
    normalizeSeriesSlug,
    populateCategorySelectEl,
    postComment,
    postReply,
    reactionButtonsHtml,
    readCachedFollowedSeries,
    readCustomCategories,
    renderArticleBody,
    renderBadgePillHtml,
    renderCommentBubbleHtml,
    renderFollowBtnInner,
    renderTakeawaysHtml,
    renderWordStatsHtml,
    resolveWorkerAudioSrc,
    resolveWritingAuthor,
    saveReaderPrefs,
    saveWriting,
    saveWritingProgress,
    showToast,
    signOut,
    syncCategoriesFromWorker,
    toBnDigits,
    toggleBookmark,
    toggleFollowSeries,
    uploadWritingImageToR2,
    writingCardHtml
  } = __W;

  /* ========================================================================
     PAGE 1: WRITINGS FEED PAGE (writings.html)
     ======================================================================== */
  async function initWritingsPage() {
    const grid = document.getElementById('writings-grid');
    if (!grid) return;

    const filterHost = document.getElementById('writings-filters');
    const countEl = document.getElementById('writings-count');
    const composerSec = document.getElementById('admin-quick-composer');
    const sess = getSession();
    const staffLogged = Boolean(sess && canWrite(sess.role));

    if (composerSec) {
      if (staffLogged) {
        composerSec.hidden = false;
        const nameEl = composerSec.querySelector('[data-admin-name]');
        if (nameEl) nameEl.textContent = sess.name || CFG.ADMIN_NAME || 'Duburi';
        const roleEl = composerSec.querySelector('.quick-composer__role');
        if (roleEl) roleEl.textContent = '● ' + getRoleLabel(sess.role) + ' Signed In';

        const triggerBtn = document.getElementById('qc-open-btn');
        const formWrap = document.getElementById('qc-form-wrap');
        const cancelBtn = document.getElementById('qc-cancel-btn');
        const form = document.getElementById('qc-form');
        const signOutBtn = document.getElementById('qc-signout-btn');
        const qcCatSel = document.getElementById('qc-category');
        if (qcCatSel) {
          populateCategorySelectEl(qcCatSel, readCustomCategories().writing, qcCatSel.value);
          syncCategoriesFromWorker().then(c => populateCategorySelectEl(qcCatSel, c.writing, qcCatSel.value));
          window.addEventListener('duburi:categories-updated', () => populateCategorySelectEl(qcCatSel, readCustomCategories().writing, qcCatSel.value));
        }
        const qcCoverInput = document.getElementById('qc-cover-file');
        const qcCoverStatus = document.getElementById('qc-cover-status');
        const qcCoverReset = document.getElementById('qc-cover-reset');

        let qcCoverData = '';
        let qcInlineMap = {};

        const resetQcMedia = function () {
          qcCoverData = '';
          qcInlineMap = {};
          if (qcCoverInput) qcCoverInput.value = '';
          if (qcCoverStatus) qcCoverStatus.textContent = 'Default Duburi study artwork (or upload .avif / .webp)';
          if (qcCoverReset) qcCoverReset.hidden = true;
        };

        const setOpen = function (open) {
          if (formWrap) formWrap.hidden = !open;
          if (triggerBtn) triggerBtn.setAttribute('aria-expanded', String(open));
          if (open) {
            const tIn = document.getElementById('qc-title');
            if (tIn) tIn.focus();
          }
        };

        if (triggerBtn) triggerBtn.addEventListener('click', function () { setOpen(formWrap ? formWrap.hidden : true); });
        if (cancelBtn) cancelBtn.addEventListener('click', function () { setOpen(false); });
        if (signOutBtn) {
          signOutBtn.addEventListener('click', function () {
            signOut();
            window.location.reload();
          });
        }

        if (qcCoverInput) {
          qcCoverInput.addEventListener('change', async function () {
            const f = qcCoverInput.files && qcCoverInput.files[0];
            if (!f) return;
            showToast('Uploading cover image to R2...');
            try {
              const prevQcCover = qcCoverData;
              const slugHint = document.getElementById('qc-title')?.value || f.name.replace(/\.[^.]+$/, '') || 'writing';
              const up = await uploadWritingImageToR2(f, slugHint, 'writings');
              if (prevQcCover && prevQcCover !== up.url && isR2MediaUrl(prevQcCover)) {
                deleteR2MediaUrls([prevQcCover]);
              }
              qcCoverData = up.url;
              if (qcCoverStatus) qcCoverStatus.textContent = up.source === 'r2' ? ('Uploaded to R2: ' + up.url) : ('Attached: ' + f.name);
              if (qcCoverReset) qcCoverReset.hidden = false;
              showToast(up.source === 'r2' ? ('Cover uploaded to R2: ' + up.url) : ('Cover image ready (' + f.name + ').'));
            } catch (err) {
              qcCoverInput.value = '';
              showToast(err.message, true);
            }
          });
        }

        if (qcCoverReset) qcCoverReset.addEventListener('click', resetQcMedia);

        const qcBodyEl = document.getElementById('qc-body');
        const qcStatsEl = document.getElementById('qc-word-stats');
        const updateQcStats = function () {
          if (qcStatsEl && qcBodyEl) qcStatsEl.innerHTML = renderWordStatsHtml(qcBodyEl.value);
        };
        if (qcBodyEl) qcBodyEl.addEventListener('input', updateQcStats);
        updateQcStats();

        attachBasicWritingToolbar({
          toolbar: document.getElementById('qc-toolbar'),
          textarea: qcBodyEl,
          inlineFileInput: document.getElementById('qc-inline-img-file'),
          getInlineMap: function () { return qcInlineMap; },
          onChanged: updateQcStats
        });

        if (form) {
          let submitStatus = 'published';
          form.querySelectorAll('[data-qc-status]').forEach(function (b) {
            b.addEventListener('click', function () { submitStatus = b.getAttribute('data-qc-status') || 'published'; });
          });

          form.addEventListener('submit', async function (e) {
            e.preventDefault();
            try {
              const saved = await saveWriting({
                title: document.getElementById('qc-title').value,
                bn_subtitle: document.getElementById('qc-bn').value,
                category: document.getElementById('qc-category').value,
                primary_lang: document.getElementById('qc-primary-lang')?.value || 'en',
                alt_title: document.getElementById('qc-alt-title')?.value || '',
                alt_excerpt: document.getElementById('qc-alt-excerpt')?.value || '',
                alt_body: document.getElementById('qc-alt-body')?.value || '',
                series_name: document.getElementById('qc-series-name')?.value || '',
                series_part: document.getElementById('qc-series-part')?.value || '',
                series_total: document.getElementById('qc-series-total')?.value || '',
                excerpt: document.getElementById('qc-excerpt').value,
                body: document.getElementById('qc-body').value,
                cover_image: qcCoverData,
                inline_images: qcInlineMap,
                status: submitStatus
              });
              form.reset();
              resetQcMedia();
              setOpen(false);
              showToast(saved.status === 'draft' ? 'Saved as draft.' : 'Published to Writings!');
              await loadAndRender();
            } catch (err) {
              showToast(err.message || 'Could not publish writing.', true);
            }
          });
        }
      } else {
        composerSec.hidden = true;
      }
    }

    const urlPrm = new URLSearchParams(window.location.search);
    let currentFilter = 'all';
    let currentSeries = urlPrm.get('series') || '';
    let writings = [];
    let savedWritingIds = [];
    const seriesStrip = document.getElementById('writings-series-strip');

    function populateQcSeriesList() {
      const dl = document.getElementById('qc-series-datalist');
      if (!dl) return;
      const summaries = getAllSeriesSummaries(writings);
      dl.innerHTML = summaries.map(s => '<option value="' + escHtml(s.name) + '"></option>').join('');
    }

    let seriesSearchQuery = '';
    let followedSeriesSet = new Set(getSession() ? readCachedFollowedSeries(getSession().email) : []);

    function renderSeriesPillsOnly(summaries) {
      const cardsEl = seriesStrip ? seriesStrip.querySelector('#writings-series-cards') : null;
      if (!cardsEl) return;
      const q = String(seriesSearchQuery || '').trim().toLowerCase();
      const filtered = q
        ? summaries.filter(function (s) {
            return String(s.name || '').toLowerCase().includes(q) || String(s.slug || '').toLowerCase().includes(q);
          })
        : summaries;
      if (!filtered.length) {
        cardsEl.innerHTML = '<span class="series-strip__empty">No series match &ldquo;' + escHtml(seriesSearchQuery.trim()) + '&rdquo;.</span>';
        return;
      }
      cardsEl.innerHTML = filtered.map(function (s) {
        const active = currentSeries === s.slug;
        const following = followedSeriesSet.has(s.slug);
        return (
          '<div class="series-pill-item' + (active ? ' is-active' : '') + '" role="listitem">' +
            '<button type="button" class="series-card-pill' + (active ? ' is-active' : '') + '" data-select-series="' + escHtml(s.slug) + '">' +
              '<span class="series-card-pill__title">' + escHtml(s.name) + '</span>' +
              '<span class="series-card-pill__meta">' + s.parts.length + (s.parts.length === 1 ? ' Part' : ' Parts') + '</span>' +
            '</button>' +
            '<button type="button" class="series-follow-btn series-follow-btn--compact' + (following ? ' is-following' : '') + '" data-follow-series="' + escHtml(s.slug) + '" data-series-name="' + escHtml(s.name) + '" aria-pressed="' + following + '" title="' + (following ? ('Following ' + escHtml(s.name)) : ('Follow ' + escHtml(s.name) + ' for new parts')) + '">' +
              (following ? 'Following &#10003;' : '+ Follow') +
            '</button>' +
          '</div>'
        );
      }).join('');
    }

    function renderSeriesStrip() {
      if (!seriesStrip) return;
      const summaries = getAllSeriesSummaries(writings);
      if (!summaries.length) {
        seriesStrip.hidden = true;
        return;
      }
      seriesStrip.hidden = false;
      const existingInput = seriesStrip.querySelector('#writings-series-search');
      if (!existingInput) {
        seriesStrip.innerHTML =
          '<div class="series-strip__head">' +
            '<div class="series-strip__head-left">' +
              '<span class="series-strip__label">Multi-Part Series</span>' +
              '<span id="writings-series-total" class="series-strip__count"></span>' +
              '<button type="button" id="writings-series-clear" class="series-strip__clear" data-clear-series hidden>Show All Writings &times;</button>' +
            '</div>' +
            '<div class="series-search-wrap">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
              '<input id="writings-series-search" type="search" class="series-search-input" placeholder="Search series..." autocomplete="off" aria-label="Search multi-part series">' +
            '</div>' +
          '</div>' +
          '<div id="writings-series-cards" class="series-strip__cards" role="list"></div>';
      }
      const totalEl = seriesStrip.querySelector('#writings-series-total');
      if (totalEl) totalEl.textContent = summaries.length + ' series';
      const clrBtn = seriesStrip.querySelector('#writings-series-clear');
      if (clrBtn) clrBtn.hidden = !currentSeries;
      const srchIn = seriesStrip.querySelector('#writings-series-search');
      if (srchIn && srchIn.value !== seriesSearchQuery) srchIn.value = seriesSearchQuery;
      let activeBar = seriesStrip.querySelector('#writings-active-series-bar');
      if (!activeBar) {
        activeBar = document.createElement('div');
        activeBar.id = 'writings-active-series-bar';
        activeBar.className = 'series-active-follow-bar';
        activeBar.hidden = true;
        seriesStrip.appendChild(activeBar);
      }
      const activeSum = currentSeries ? summaries.find(function (x) { return x.slug === currentSeries; }) : null;
      if (activeSum) {
        const isFol = followedSeriesSet.has(activeSum.slug);
        activeBar.hidden = false;
        activeBar.innerHTML =
          '<span class="series-active-follow-bar__text"><strong>' + escHtml(activeSum.name) + '</strong> &middot; Get notified when the next part releases.</span>' +
          '<button type="button" class="series-follow-btn' + (isFol ? ' is-following' : '') + '" data-follow-series="' + escHtml(activeSum.slug) + '" data-series-name="' + escHtml(activeSum.name) + '" aria-pressed="' + isFol + '">' +
            renderFollowBtnInner(isFol, false) +
          '</button>';
      } else {
        activeBar.hidden = true;
      }
      renderSeriesPillsOnly(summaries);
    }

    function renderGrid() {
      let list = writings.slice();
      if (currentSeries) {
        list = list
          .filter(w => w.series_name && (w.series_slug || normalizeSeriesSlug(w.series_name)) === currentSeries)
          .sort(function (a, b) {
            const pa = Number(a.series_part) || 9999;
            const pb = Number(b.series_part) || 9999;
            if (pa !== pb) return pa - pb;
            return String(a.published_at || '').localeCompare(String(b.published_at || ''));
          });
      } else if (currentFilter !== 'all') {
        list = list.filter(w => w.category === currentFilter);
      }

      if (countEl) {
        countEl.textContent = currentSeries
          ? ('Series · ' + list.length + (list.length === 1 ? ' part' : ' parts'))
          : (list.length + (list.length === 1 ? ' writing' : ' writings'));
      }

      if (!list.length) {
        grid.innerHTML = '<div class="empty-sanctuary"><p>No writings in this view yet.</p></div>';
        return;
      }
      grid.innerHTML = list.map(w => writingCardHtml(w, staffLogged, writings, savedWritingIds)).join('');
    }

    function renderFilters() {
      if (!filterHost) return;
      const customWCats = readCustomCategories().writing.filter(c => !DEFAULT_WRITING_CATEGORIES.includes(c));
      const cats = Array.from(new Set(writings.map(w => w.category).filter(Boolean).concat(customWCats)));
      const btns = ['<button type="button" class="topic-word' + (!currentSeries && currentFilter === 'all' ? ' is-active' : '') + '" data-wcat="all">All</button>']
        .concat(cats.map(c =>
          '<button type="button" class="topic-word' + (!currentSeries && currentFilter === c ? ' is-active' : '') + '" data-wcat="' + escHtml(c) + '">' + escHtml(c) + '</button>'
        ));
      filterHost.innerHTML = btns.join('');
    }

    if (filterHost) {
      filterHost.addEventListener('click', function (e) {
        const pill = e.target.closest('[data-wcat]');
        if (!pill) return;
        currentSeries = '';
        currentFilter = pill.getAttribute('data-wcat') || 'all';
        renderFilters();
        renderSeriesStrip();
        renderGrid();
      });
    }

    if (seriesStrip) {
      seriesStrip.addEventListener('input', function (e) {
        const inp = e.target.closest('#writings-series-search');
        if (!inp) return;
        seriesSearchQuery = inp.value || '';
        renderSeriesPillsOnly(getAllSeriesSummaries(writings));
      });
      seriesStrip.addEventListener('click', async function (e) {
        const folBtn = e.target.closest('[data-follow-series]');
        if (folBtn) {
          e.preventDefault();
          e.stopPropagation();
          const sSlug = folBtn.getAttribute('data-follow-series') || '';
          const sName = folBtn.getAttribute('data-series-name') || sSlug;
          folBtn.disabled = true;
          try {
            const nowFollowing = await toggleFollowSeries(sSlug, sName);
            if (nowFollowing === true) {
              followedSeriesSet.add(sSlug);
              showToast('Following "' + sName + '" — you\'ll be notified when the next part releases!');
            } else if (nowFollowing === false) {
              followedSeriesSet.delete(sSlug);
              showToast('Unfollowed "' + sName + '".');
            }
            renderSeriesStrip();
          } catch (err) {
            showToast(err.message || 'Could not update follow status.', true);
            folBtn.disabled = false;
          }
          return;
        }
        if (e.target.closest('[data-clear-series]')) {
          currentSeries = '';
          renderFilters();
          renderSeriesStrip();
          renderGrid();
          return;
        }
        const btn = e.target.closest('[data-select-series]');
        if (!btn) return;
        const slug = btn.getAttribute('data-select-series') || '';
        currentSeries = currentSeries === slug ? '' : slug;
        renderFilters();
        renderSeriesStrip();
        renderGrid();
      });
    }

    grid.addEventListener('click', function (e) {
      const sBtn = e.target.closest('[data-filter-series]');
      if (!sBtn) return;
      currentSeries = sBtn.getAttribute('data-filter-series') || '';
      renderFilters();
      renderSeriesStrip();
      renderGrid();
      if (seriesStrip) seriesStrip.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    async function loadAndRender() {
      try {
        const [wRes, sRes, fRes] = await Promise.all([
          fetchWritings(false),
          getSession() ? fetchSavedWritingIds() : Promise.resolve([]),
          getSession() ? fetchFollowedSeries() : Promise.resolve([])
        ]);
        writings = (wRes || []).filter(w => canSeeWritingPreview(w, getSession()));
        savedWritingIds = sRes;
        followedSeriesSet = new Set(fRes || []);
        populateQcSeriesList();
        renderFilters();
        renderSeriesStrip();
        renderGrid();
      } catch (err) {
        grid.innerHTML = '<div class="empty-sanctuary"><p>' + escHtml(err.message) + '</p></div>';
      }
    }

    bindFavoriteCardClicks(grid, function () { return writings; });
    await loadAndRender();
  }

  /* ========================================================================
     PAGE 2: SINGLE WRITING READER PAGE (writing.html?slug=...)
     - Warm paper + Lora/Literata + Light/Dark + A-/A+ + Continue Reading
     - Bookmark / Save button for signed-in users
     - Full Comments Section with Strict Admin-Only Reply Rules!
     ======================================================================== */
  async function initReaderPage() {
    const shell = document.getElementById('writing-reader-shell');
    if (!shell) return;

    const params = new URLSearchParams(window.location.search);
    const reqSlug = params.get('slug') || '';
    const reqId = params.get('id') || '';
    const sess = getSession();
    const staffLogged = Boolean(sess && canWrite(sess.role));

    const prefs = getReaderPrefs();
    const SIZE_STEPS = ['sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl'];
    const SIZE_LABELS = {
      'sm': '90%',
      'md': '100%',
      'lg': '110%',
      'xl': '125%',
      '2xl': '145%',
      '3xl': '170%',
      '4xl': '195%',
      '5xl': '220%',
      '6xl': '245%'
    };

    function applyReaderPrefs() {
      document.body.classList.toggle('reader-theme-offwhite', prefs.theme === 'offwhite');
      document.body.classList.toggle('reader-theme-dark', prefs.theme === 'dark');
      document.body.classList.toggle('reader-theme-white', prefs.theme === 'white');
      document.body.setAttribute('data-reader-size', prefs.size);
      const themeBtn = document.getElementById('reader-theme-toggle');
      if (themeBtn) {
        const meta = prefs.theme === 'dark'
          ? { swatch: 'dark',     label: 'Dark',      title: 'Theme: Dark (Tap for Off-White)' }
          : (prefs.theme === 'white'
            ? { swatch: 'white',    label: 'White',     title: 'Theme: Pure White (Tap for Dark)' }
            : (prefs.theme === 'offwhite'
              ? { swatch: 'offwhite', label: 'Off-White', title: 'Theme: Off-White (Tap for Warm Paper)' }
              : { swatch: 'paper',    label: 'Paper',     title: 'Theme: Warm Paper (Tap for Pure White)' }));
        themeBtn.setAttribute('aria-pressed', String(prefs.theme !== 'light'));
        themeBtn.setAttribute('title', meta.title);
        const modeSvg = prefs.theme === 'dark'
          ? '<svg class="rf-mode-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.2M12 19.8V22M4.93 4.93l1.56 1.56M17.51 17.51l1.56 1.56M2 12h2.2M19.8 12H22M4.93 19.07l1.56-1.56M17.51 6.49l1.56-1.56"/></svg>'
          : '<svg class="rf-mode-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
        themeBtn.innerHTML =
          '<span class="rf-mode-ic" aria-hidden="true">' + modeSvg + '</span>' +
          '<span class="rf-btn-label">' + meta.label + '</span>';
      }
      document.querySelectorAll('[data-pick-writing-theme]').forEach(function (opt) {
        const on = opt.getAttribute('data-pick-writing-theme') === prefs.theme;
        opt.classList.toggle('is-active', on);
        opt.setAttribute('aria-checked', String(on));
      });
      const decBtn = document.getElementById('reader-size-dec');
      const incBtn = document.getElementById('reader-size-inc');
      const valBtn = document.getElementById('reader-size-val');
      const idx = SIZE_STEPS.indexOf(prefs.size);
      if (decBtn) decBtn.disabled = idx <= 0;
      if (incBtn) incBtn.disabled = idx >= SIZE_STEPS.length - 1;
      if (valBtn) {
        valBtn.textContent = SIZE_LABELS[prefs.size] || '100%';
        valBtn.classList.toggle('is-custom', prefs.size !== 'md');
        valBtn.setAttribute('title', prefs.size === 'md' ? 'Default text size' : 'Tap to reset text size to 100%');
      }
    }

    applyReaderPrefs();

    const all = await fetchWritings(staffLogged);
    let writing = all.find(w => (reqSlug && w.slug === reqSlug) || (reqId && w.id === reqId));
    if (!writing && all.length) writing = all[0];

    if (!writing) {
      shell.innerHTML = '<div class="empty-sanctuary"><h1>Writing not found</h1><p>This piece may have been moved or unpublished.</p><a href="writings.html" class="btn btn--coral" style="margin-top:1.25rem;">Return to Writings &rarr;</a></div>';
      return;
    }

    const accessCheck = checkWritingReadAccess(writing, sess);
    if (!accessCheck.allowed) {
      const gateReturn = 'writing.html?slug=' + encodeURIComponent(writing.slug);
      const signInHref = 'account.html?redirect=' + encodeURIComponent(gateReturn);
      const signUpHref = 'account.html?tab=signup&redirect=' + encodeURIComponent(gateReturn);
      const coverSrcGate = getCoverSrc(writing);
      const authGateInfo = resolveWritingAuthor(writing);
      document.title = writing.title + ' — Duburi';

      if (accessCheck.reason === 'private_restricted') {
        shell.innerHTML =
          '<div class="reader-topbar">' +
            '<a href="writings.html" class="reader-back">&larr; Back to Writings</a>' +
          '</div>' +
          '<div class="reader-access-gate reader-access-gate--private">' +
            '<div class="reader-access-gate__icon" aria-hidden="true">&#128274;</div>' +
            '<span class="reader-access-gate__kicker">Private Edition &middot; Restricted Access</span>' +
            '<h1 class="reader-access-gate__title">This writing is private.</h1>' +
            '<p class="reader-access-gate__desc">This piece has been shared privately with selected Duburi readers only. Your signed-in account (<strong>' + escHtml(sess.email) + '</strong>) does not currently have access to view it.</p>' +
            '<div class="reader-access-gate__actions">' +
              '<a href="writings.html" class="btn btn--ocean">&larr; Browse Available Writings</a>' +
              '<a href="account.html" class="btn btn--ghost-ocean">Open My Dashboard</a>' +
            '</div>' +
          '</div>';
        return;
      }

      if (isPrivateItem(writing)) {
        shell.innerHTML =
          '<div class="reader-topbar">' +
            '<a href="writings.html" class="reader-back">&larr; Back to Writings</a>' +
          '</div>' +
          '<div class="reader-access-gate reader-access-gate--private">' +
            '<div class="reader-access-gate__icon" aria-hidden="true">&#128274;</div>' +
            '<span class="reader-access-gate__kicker">Private Writing &middot; Account Required</span>' +
            '<h1 class="reader-access-gate__title">Sign in to check access.</h1>' +
            '<p class="reader-access-gate__desc">This writing is restricted to invited members. Sign in with your authorized Duburi account to read it.</p>' +
            '<div class="reader-access-gate__actions">' +
              '<a href="' + signInHref + '" class="btn btn--coral">Sign In &rarr;</a>' +
              '<a href="' + signUpHref + '" class="btn btn--ocean">Create Free Account</a>' +
            '</div>' +
          '</div>';
        return;
      }

      shell.innerHTML =
        '<div class="reader-topbar">' +
          '<a href="writings.html" class="reader-back">&larr; Back to Writings</a>' +
        '</div>' +
        '<article class="reader-preview-locked">' +
          '<div class="reader-meta-row">' +
            '<span class="writing-card__topic">' + escHtml(writing.category) + '</span>' +
            '<span>&middot;</span>' +
            '<time datetime="' + escHtml(writing.published_at) + '">' + escHtml(formatDate(writing.published_at)) + '</time>' +
            '<span>&middot;</span>' +
            '<span>' + escHtml(calcReadTime(writing.body)) + '</span>' +
          '</div>' +
          '<h1 class="reader-title">' + escHtml(writing.title) + '</h1>' +
          (writing.bn_subtitle ? '<p class="reader-bn">' + escHtml(writing.bn_subtitle) + '</p>' : '') +
          '<div class="reader-preview-byline">By <strong>' + escHtml(authGateInfo.name) + '</strong></div>' +
          '<figure class="reader-cover reader-cover--preview">' +
            '<img src="' + escHtml(coverSrcGate) + '" alt="' + escHtml(writing.title) + '">' +
          '</figure>' +
          (writing.excerpt ? '<p class="reader-preview-excerpt">' + escHtml(writing.excerpt) + '</p>' : '') +
          '<div class="reader-access-gate">' +
            '<div class="reader-access-gate__icon" aria-hidden="true">&#128274;</div>' +
            '<span class="reader-access-gate__kicker">Sign In Required</span>' +
            '<h2 class="reader-access-gate__title">Create an account or sign in to read the full writing.</h2>' +
            '<p class="reader-access-gate__desc">You are viewing the preview. Sign in to unlock full writings, physical 3D books, saved bookmarks, and reflection quizzes &mdash; free for all Duburi readers.</p>' +
            '<div class="reader-access-gate__actions">' +
              '<a href="' + signInHref + '" class="btn btn--coral">Sign In to Read &rarr;</a>' +
              '<a href="' + signUpHref + '" class="btn btn--ocean">Create Free Account</a>' +
            '</div>' +
          '</div>' +
        '</article>';
      return;
    }

    const reqLangParam = params.get('lang') || '';
    const hasAltLang = hasBilingualVersion(writing);
    const primLang = getPrimaryLang(writing);
    let activeLang = primLang;
    if (hasAltLang) {
      if (reqLangParam === 'en' || reqLangParam === 'bn') activeLang = reqLangParam;
      else if (prefs.lang === 'en' || prefs.lang === 'bn') activeLang = prefs.lang;
    }

    const seriesInfo = getSeriesInfo(writing, all);
    const savedProg = getWritingProgress(writing.slug);
    const coverSrc = getCoverSrc(writing);
    const savedIds = sess ? await fetchSavedWritingIds() : [];
    let isSaved = savedIds.includes(writing.id);
    const returnUrl = 'writing.html?slug=' + encodeURIComponent(writing.slug);

    function partHref(targetWriting) {
      let h = 'writing.html?slug=' + encodeURIComponent(targetWriting.slug);
      if (hasBilingualVersion(targetWriting) && activeLang) h += '&lang=' + encodeURIComponent(activeLang);
      return h;
    }

    let isFollowingSeries = Boolean(
      seriesInfo && sess && sess.email && readCachedFollowedSeries(sess.email).includes(seriesInfo.slug)
    );
    function syncReaderFollowButtons() {
      const isBnNow = activeLang === 'bn';
      shell.querySelectorAll('[data-follow-series]').forEach(function (btn) {
        btn.classList.toggle('is-following', isFollowingSeries);
        btn.setAttribute('aria-pressed', String(isFollowingSeries));
        btn.innerHTML = renderFollowBtnInner(isFollowingSeries, isBnNow);
      });
    }
    if (seriesInfo && sess && sess.email) {
      fetchFollowedSeries().then(function (list) {
        isFollowingSeries = Array.isArray(list) && list.includes(seriesInfo.slug);
        syncReaderFollowButtons();
      }).catch(function () {});
    }

    function buildSeriesTopHtml() {
      if (!seriesInfo) return '';
      const isBnView = activeLang === 'bn';
      const partLabel = isBnView ? seriesInfo.labelBn : seriesInfo.labelEn;
      const pct = Math.min(100, Math.round((seriesInfo.partNumber / Math.max(1, seriesInfo.totalParts)) * 100));
      return (
        '<div class="reader-series-banner" role="region" aria-label="Writing series">' +
          '<div class="reader-series-banner__top">' +
            '<div class="reader-series-banner__info">' +
              '<a href="writings.html?series=' + encodeURIComponent(seriesInfo.slug) + '" class="reader-series-banner__kicker">' +
                '<span class="reader-series-banner__dot" aria-hidden="true"></span>' +
                '<span>' + escHtml(seriesInfo.name) + '</span>' +
              '</a>' +
              '<span class="reader-series-banner__badge">' + escHtml(partLabel) + '</span>' +
            '</div>' +
            '<div class="reader-series-banner__actions">' +
              '<button type="button" class="series-follow-btn' + (isFollowingSeries ? ' is-following' : '') + '" data-follow-series="' + escHtml(seriesInfo.slug) + '" data-series-name="' + escHtml(seriesInfo.name) + '" aria-pressed="' + isFollowingSeries + '">' +
                renderFollowBtnInner(isFollowingSeries, isBnView) +
              '</button>' +
              '<button type="button" id="reader-series-toc-btn" class="reader-series-toc-btn" aria-expanded="false">' +
                '<span>' + (isBnView ? 'সব পর্ব দেখুন' : 'All ' + seriesInfo.parts.length + ' parts') + '</span>' +
                '<span class="reader-series-toc-btn__chev" aria-hidden="true">&#9662;</span>' +
              '</button>' +
            '</div>' +
          '</div>' +
          '<div class="reader-series-progress" aria-hidden="true"><span style="width:' + pct + '%"></span></div>' +
          '<ol id="reader-series-toc-list" class="reader-series-toc" hidden>' +
            seriesInfo.parts.map(function (pt, i) {
              const pNum = Number(pt.series_part) || (i + 1);
              const isCur = pt.id === writing.id;
              const ptView = getWritingInLang(pt, activeLang);
              const numTxt = isBnView ? ('পর্ব ' + toBnDigits(pNum)) : ('Part ' + pNum);
              return (
                '<li class="reader-series-toc__item' + (isCur ? ' is-current' : '') + '">' +
                  (isCur
                    ? '<div class="reader-series-toc__link">' +
                        '<span class="reader-series-toc__num">' + escHtml(numTxt) + '</span>' +
                        '<span class="reader-series-toc__title">' + escHtml(ptView.title) + '</span>' +
                        '<span class="reader-series-toc__now">' + (isBnView ? 'পড়ছেন' : 'Reading') + '</span>' +
                      '</div>'
                    : '<a href="' + partHref(pt) + '" class="reader-series-toc__link">' +
                        '<span class="reader-series-toc__num">' + escHtml(numTxt) + '</span>' +
                        '<span class="reader-series-toc__title">' + escHtml(ptView.title) + '</span>' +
                        '<span class="reader-series-toc__arrow" aria-hidden="true">&rarr;</span>' +
                      '</a>') +
                '</li>'
              );
            }).join('') +
          '</ol>' +
        '</div>'
      );
    }

    function buildSeriesBottomHtml() {
      if (!seriesInfo || (!seriesInfo.prevPart && !seriesInfo.nextPart)) return '';
      const isBnView = activeLang === 'bn';
      const prevV = seriesInfo.prevPart ? getWritingInLang(seriesInfo.prevPart, activeLang) : null;
      const nextV = seriesInfo.nextPart ? getWritingInLang(seriesInfo.nextPart, activeLang) : null;
      const prevNum = seriesInfo.prevPart ? (Number(seriesInfo.prevPart.series_part) || (seriesInfo.partNumber - 1)) : 0;
      const nextNum = seriesInfo.nextPart ? (Number(seriesInfo.nextPart.series_part) || (seriesInfo.partNumber + 1)) : 0;
      return (
        '<nav class="reader-series-nav" aria-label="Series navigation">' +
          '<div class="reader-series-nav__head">' +
            '<span class="reader-series-nav__series">' + escHtml(seriesInfo.name) + '</span>' +
            '<div class="reader-series-nav__head-right">' +
              '<span class="reader-series-nav__count">' + escHtml(isBnView ? seriesInfo.labelBn : seriesInfo.labelEn) + '</span>' +
              '<button type="button" class="series-follow-btn' + (isFollowingSeries ? ' is-following' : '') + '" data-follow-series="' + escHtml(seriesInfo.slug) + '" data-series-name="' + escHtml(seriesInfo.name) + '" aria-pressed="' + isFollowingSeries + '">' +
                renderFollowBtnInner(isFollowingSeries, isBnView) +
              '</button>' +
            '</div>' +
          '</div>' +
          '<div class="reader-series-nav__grid">' +
            (seriesInfo.prevPart
              ? '<a href="' + partHref(seriesInfo.prevPart) + '" class="series-nav-card series-nav-card--prev">' +
                  '<span class="series-nav-card__dir">&larr; ' + (isBnView ? ('পূর্ববর্তী · পর্ব ' + toBnDigits(prevNum)) : ('Previous · Part ' + prevNum)) + '</span>' +
                  '<span class="series-nav-card__title">' + escHtml(prevV.title) + '</span>' +
                '</a>'
              : '<div class="series-nav-card series-nav-card--empty">' +
                  '<span class="series-nav-card__dir">' + (isBnView ? 'সিরিজের সূচনা' : 'Start of Series') + '</span>' +
                  '<span class="series-nav-card__sub">' + (isBnView ? 'আপনি প্রথম পর্ব পড়ছেন।' : 'You are reading the opening part.') + '</span>' +
                '</div>') +
            (seriesInfo.nextPart
              ? '<a href="' + partHref(seriesInfo.nextPart) + '" class="series-nav-card series-nav-card--next">' +
                  '<span class="series-nav-card__dir">' + (isBnView ? ('পরবর্তী · পর্ব ' + toBnDigits(nextNum)) : ('Next · Part ' + nextNum)) + ' &rarr;</span>' +
                  '<span class="series-nav-card__title">' + escHtml(nextV.title) + '</span>' +
                '</a>'
              : '<div class="series-nav-card series-nav-card--empty series-nav-card--next">' +
                  '<span class="series-nav-card__dir">' + (isBnView ? 'সর্বশেষ প্রকাশিত পর্ব' : 'Latest Published Part') + '</span>' +
                  '<span class="series-nav-card__sub">' + (isBnView ? 'আরও পর্ব শিগগিরই আসছে, ইন শা আল্লাহ।' : 'More parts will be added soon, in shaa Allah.') + '</span>' +
                '</div>') +
          '</div>' +
        '</nav>'
      );
    }

    const initialView = getWritingInLang(writing, activeLang);
    document.title = initialView.title + ' — Duburi Writings';

    shell.innerHTML =
      '<div id="reader-toc-layout" class="reader-with-toc">' +
        '<aside id="reader-toc-panel" class="reader-toc" aria-label="Contents" hidden></aside>' +
        '<div class="reader-main-col">' +
          '<div id="reader-toc-resume-pill" class="reader-toc-resume" role="status" hidden></div>' +
          (savedProg
            ? '<div id="reader-resume-bar" class="reader-resume-bar" role="region" aria-label="Continue reading">' +
                '<span>You left off at <strong>' + savedProg.percent + '%</strong> of this writing.</span>' +
                '<div class="reader-resume-bar__actions">' +
                  '<button type="button" id="reader-resume-go" class="reader-resume-bar__btn">Continue reading &darr;</button>' +
                  '<button type="button" id="reader-resume-dismiss" class="reader-resume-bar__close" aria-label="Start from top">&times;</button>' +
                '</div>' +
              '</div>'
            : '') +
          '<div id="reader-series-top-host">' + buildSeriesTopHtml() + '</div>' +
          '<div id="reader-lang-content" class="' + (initialView.isBn ? 'is-lang-bn' : '') + '">' +
            '<header class="reader-header">' +
              '<div class="reader-meta-row">' +
                '<span class="reader-cat">' + escHtml(writing.category) + '</span>' +
                '<span class="reader-sep" aria-hidden="true">&middot;</span>' +
                '<time datetime="' + escHtml(writing.published_at) + '">' + escHtml(formatDate(writing.published_at)) + '</time>' +
                '<span class="reader-sep" aria-hidden="true">&middot;</span>' +
                '<span id="reader-readtime">' + escHtml(calcReadTime(initialView.body)) + '</span>' +
                (writing.status === 'draft' ? '<span class="eco-tag eco-tag--info">Draft Preview</span>' : '') +
              '</div>' +
              '<h1 id="reader-title" class="reader-title">' + escHtml(initialView.title) + '</h1>' +
              (writing.bn_subtitle ? '<p id="reader-bn-sub" class="reader-bn"' + (initialView.isBn ? ' hidden' : '') + '>' + escHtml(writing.bn_subtitle) + '</p>' : '') +
              (function () {
                const auth = resolveWritingAuthor(writing);
                const avHtml = auth.isAdmin
                  ? '<span class="reader-author-avatar reader-author-avatar--logo" aria-hidden="true">' + DUBURI_MINI_LOGO + '</span>'
                  : '<span class="reader-author-avatar" aria-hidden="true">' + escHtml(getInitial(auth.name)) + '</span>';
                const badgesHtml = auth.badges.map(b => renderBadgePillHtml(b)).join('');
                return (
                  '<div class="reader-author-byline">' +
                    avHtml +
                    '<div class="reader-author-info">' +
                      '<span class="reader-author-label">Written by</span>' +
                      '<div class="reader-author-name-row">' +
                        '<strong class="reader-author-name">' + escHtml(auth.name) + '</strong>' +
                        (badgesHtml ? '<span class="duburi-badge-list">' + badgesHtml + '</span>' : '') +
                      '</div>' +
                    '</div>' +
                  '</div>'
                );
              })() +
            '</header>' +
            '<figure class="reader-cover">' +
              '<img src="' + coverSrc + '" width="1280" height="680" alt="' + escHtml(initialView.title) + '">' +
            '</figure>' +
            '<article id="reader-article-body" class="reader-article">' +
              renderArticleBody(initialView.body, writing.inline_images) +
            '</article>' +
            '<div id="reader-takeaways-host">' + renderTakeawaysHtml(initialView.body, initialView.isBn) + '</div>' +
          '</div>' +
      '<div id="reader-series-bottom-host">' + buildSeriesBottomHtml() + '</div>' +
      '<section id="reader-quiz-host" class="reader-quiz" aria-label="Article Quiz" hidden></section>' +
      '<div class="reader-reaction-box">' +
        '<div>' +
          '<p class="reader-reaction-box__title">Did this reflection benefit you?</p>' +
          '<p class="reader-reaction-box__sub">Share a quiet reaction &mdash; or leave a reflection below.</p>' +
        '</div>' +
        reactionButtonsHtml(writing) +
      '</div>' +
      '<section id="writing-comments-section" class="reader-comments" aria-label="Comments">' +
        '<div class="reader-comments__head">' +
          '<div>' +
            '<span class="studio-kicker" style="margin-bottom:0.35rem;">Reader Reflections</span>' +
            '<h2 class="reader-comments__title">Comments <span id="reader-comments-count" class="reader-comments__count">0</span></h2>' +
          '</div>' +
        '</div>' +
        '<div id="reader-comment-composer"></div>' +
        '<div id="reader-comments-list" class="reader-comments__list"></div>' +
      '</section>' +
      '</div>' +
      '</div>';

    // Sticky Fixed Floating Bottom Menu (Mobile & Desktop — Always Accessible While Scrolling)
    const prevBar = document.getElementById('reader-float-bar');
    if (prevBar) prevBar.remove();
    const floatBar = document.createElement('div');
    floatBar.id = 'reader-float-bar';
    floatBar.className = 'reader-float-bar';
    floatBar.setAttribute('role', 'toolbar');
    floatBar.setAttribute('aria-label', 'Reading controls');
    floatBar.innerHTML =
      (hasAltLang
        ? '<div id="reader-lang-bar" class="rf-lang-switch" role="tablist" aria-label="Switch writing language">' +
            '<button type="button" class="rf-lang-btn' + (activeLang === 'en' ? ' is-active' : '') + '" role="tab" aria-selected="' + (activeLang === 'en') + '" data-switch-lang="en">EN</button>' +
            '<button type="button" class="rf-lang-btn rf-lang-btn--bn' + (activeLang === 'bn' ? ' is-active' : '') + '" role="tab" aria-selected="' + (activeLang === 'bn') + '" data-switch-lang="bn">বাংলা</button>' +
          '</div>' +
          '<span class="rf-sep" aria-hidden="true"></span>'
        : '') +
      '<div class="rf-size-group" role="group" aria-label="Text size">' +
        '<button type="button" id="reader-size-dec" class="rf-btn rf-btn--size" aria-label="Decrease text size" title="Decrease text size">A&minus;</button>' +
        '<button type="button" id="reader-size-val" class="rf-size-val" aria-label="Reset text size to default">100%</button>' +
        '<button type="button" id="reader-size-inc" class="rf-btn rf-btn--size" aria-label="Increase text size" title="Increase text size">A+</button>' +
      '</div>' +
      '<span class="rf-sep" aria-hidden="true"></span>' +
      '<div class="rf-theme-wrap">' +
        '<button type="button" id="reader-theme-toggle" class="rf-btn" aria-expanded="false" aria-controls="reader-theme-popover" aria-label="Choose reading page color"></button>' +
        '<div id="reader-theme-popover" class="rf-theme-popover" role="radiogroup" aria-label="Writing page color" hidden>' +
          '<div class="rf-dogear-popover__head">Page Color</div>' +
          '<button type="button" class="rf-theme-opt" role="radio" aria-checked="false" data-pick-writing-theme="white"><span class="rf-theme-swatch rf-theme-swatch--white" aria-hidden="true"></span><span>Pure White</span></button>' +
          '<button type="button" class="rf-theme-opt" role="radio" aria-checked="false" data-pick-writing-theme="offwhite"><span class="rf-theme-swatch rf-theme-swatch--offwhite" aria-hidden="true"></span><span>Off-White</span></button>' +
          '<button type="button" class="rf-theme-opt" role="radio" aria-checked="false" data-pick-writing-theme="light"><span class="rf-theme-swatch rf-theme-swatch--paper" aria-hidden="true"></span><span>Warm Paper</span></button>' +
          '<button type="button" class="rf-theme-opt" role="radio" aria-checked="false" data-pick-writing-theme="dark"><span class="rf-theme-swatch rf-theme-swatch--dark" aria-hidden="true"></span><span>Dark Mode</span></button>' +
        '</div>' +
      '</div>' +
      '<button type="button" id="reader-bookmark-btn" class="rf-btn' + (isSaved ? ' is-saved' : '') + '" aria-pressed="' + isSaved + '" aria-label="Save this writing" title="' + (isSaved ? 'Saved' : 'Save writing') + '">' +
        '<span aria-hidden="true">' + (isSaved ? '&#9733;' : '&#9734;') + '</span><span class="rf-btn-label">' + (isSaved ? 'Saved' : 'Save') + '</span>' +
      '</button>' +
      (staffLogged
        ? '<span class="rf-sep" aria-hidden="true"></span>' +
          '<a href="admin.html?edit=' + encodeURIComponent(writing.id) + '" class="rf-btn rf-btn--edit" title="Edit this writing"><span aria-hidden="true">&#9998;</span><span class="rf-btn-label">Edit</span></a>'
        : '');
    document.body.appendChild(floatBar);

    // ---- WRITING FLOATING AUDIO PLAYER (TOP TRIGGER + BOTTOM-RIGHT EXPANDABLE CONTROLLER) ----
    const prevAudDock = document.getElementById('duburi-float-audio');
    if (prevAudDock) prevAudDock.remove();

    const audDock = document.createElement('div');
    audDock.id = 'duburi-float-audio';
    audDock.className = 'duburi-audio-dock';
    audDock.hidden = true;
    audDock.innerHTML =
      '<button type="button" id="dfa-fab" class="dfa-fab dfa-fab--writing" aria-label="Listen to audio" title="Listen">' +
        '<span class="dfa-fab__ic" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>' +
        '</span>' +
        '<span class="dfa-fab__pulse" aria-hidden="true"></span>' +
      '</button>' +
      '<div id="dfa-panel" class="dfa-panel" hidden>' +
        '<div class="dfa-panel__top">' +
          '<div class="dfa-panel__meta">' +
            '<span class="dfa-panel__kicker">Now Playing</span>' +
            '<span id="dfa-title" class="dfa-panel__title"></span>' +
          '</div>' +
          '<button type="button" id="dfa-min" class="dfa-icon-btn" aria-label="Minimize audio player" title="Minimize">&minus;</button>' +
        '</div>' +
        '<div class="dfa-panel__seek">' +
          '<input id="dfa-range" class="dfa-range" type="range" min="0" max="1000" step="1" value="0" aria-label="Audio seek position">' +
          '<div class="dfa-times">' +
            '<span id="dfa-cur">0:00</span>' +
            '<span id="dfa-dur">0:00</span>' +
          '</div>' +
        '</div>' +
        '<div class="dfa-panel__ctrls">' +
          '<button type="button" id="dfa-play" class="dfa-play-btn" aria-label="Play or pause">&#9654;</button>' +
          '<button type="button" id="dfa-speed" class="dfa-speed-btn" aria-label="Playback speed">1x</button>' +
        '</div>' +
        '<audio id="dfa-audio" preload="metadata"></audio>' +
      '</div>';
    document.body.appendChild(audDock);

    const SPEEDS = [1, 1.25, 1.5, 2];
    let audSpeedIdx = 0;
    let audExpanded = false;
    let audCurrentSrc = '';
    const audEl = audDock.querySelector('#dfa-audio');
    const fabBtn = audDock.querySelector('#dfa-fab');
    const panelEl = audDock.querySelector('#dfa-panel');
    const playBtn = audDock.querySelector('#dfa-play');
    const speedBtn = audDock.querySelector('#dfa-speed');
    const minBtn = audDock.querySelector('#dfa-min');
    const rangeEl = audDock.querySelector('#dfa-range');
    const curEl = audDock.querySelector('#dfa-cur');
    const durEl = audDock.querySelector('#dfa-dur');
    const titleEl = audDock.querySelector('#dfa-title');

    function getActiveWritingAudioUrl() {
      const primIsBn = getPrimaryLang(writing) === 'bn';
      const raw = (activeLang === 'bn')
        ? (primIsBn ? writing.audio_url : writing.alt_audio_url)
        : (primIsBn ? writing.alt_audio_url : writing.audio_url);
      return resolveWorkerAudioSrc(raw);
    }

    function syncWritingAudioState() {
      const playing = Boolean(audEl && !audEl.paused && !audEl.ended);
      audDock.classList.toggle('is-playing', playing);
      audDock.classList.toggle('is-expanded', audExpanded);
      if (fabBtn) fabBtn.hidden = audExpanded;
      if (panelEl) panelEl.hidden = !audExpanded;
      if (playBtn) {
        playBtn.innerHTML = playing ? '&#10074;&#10074;' : '&#9654;';
        playBtn.setAttribute('aria-label', playing ? 'Pause audio' : 'Play audio');
      }
    }

    function refreshWritingAudioForLang() {
      const src = getActiveWritingAudioUrl();
      const hasAud = Boolean(src);
      audDock.hidden = !hasAud;
      if (!hasAud) {
        if (audEl) { audEl.pause(); audEl.removeAttribute('src'); audEl.load(); }
        audCurrentSrc = '';
        audExpanded = false;
        syncWritingAudioState();
        return;
      }
      const view = getWritingInLang(writing, activeLang);
      if (titleEl) titleEl.textContent = view.title || writing.title;
      if (audCurrentSrc !== src && audEl) {
        audEl.pause();
        audCurrentSrc = src;
        audEl.src = src;
        audEl.playbackRate = SPEEDS[audSpeedIdx];
        if (rangeEl) rangeEl.value = '0';
        if (curEl) curEl.textContent = '0:00';
        if (durEl) durEl.textContent = '0:00';
      }
      syncWritingAudioState();
    }

    function oneTapPlayAndExpand() {
      const src = getActiveWritingAudioUrl();
      if (!src || !audEl) return;
      if (audCurrentSrc !== src) {
        audCurrentSrc = src;
        audEl.src = src;
      }
      audEl.playbackRate = SPEEDS[audSpeedIdx];
      audExpanded = true;
      audEl.play().catch(function () {});
      syncWritingAudioState();
    }

    if (fabBtn) fabBtn.addEventListener('click', oneTapPlayAndExpand);
    if (minBtn) {
      minBtn.addEventListener('click', function () {
        audExpanded = false;
        syncWritingAudioState();
      });
    }
    // Tap/click anywhere outside the audio bar -> smoothly collapse it back to corner pill
    document.addEventListener('pointerdown', function (e) {
      if (audExpanded && !audDock.contains(e.target)) {
        audExpanded = false;
        syncWritingAudioState();
      }
    }, true);
    if (playBtn && audEl) {
      playBtn.addEventListener('click', function () {
        if (audEl.paused) audEl.play().catch(function () {});
        else audEl.pause();
      });
    }
    if (speedBtn && audEl) {
      speedBtn.addEventListener('click', function () {
        audSpeedIdx = (audSpeedIdx + 1) % SPEEDS.length;
        const spd = SPEEDS[audSpeedIdx];
        audEl.playbackRate = spd;
        speedBtn.textContent = spd + 'x';
      });
    }
    if (rangeEl && audEl) {
      rangeEl.addEventListener('input', function () {
        if (Number.isFinite(audEl.duration) && audEl.duration > 0) {
          audEl.currentTime = (Number(rangeEl.value) / 1000) * audEl.duration;
        }
      });
    }
    if (audEl) {
      audEl.addEventListener('loadedmetadata', function () {
        if (durEl) durEl.textContent = formatAudioTime(audEl.duration);
      });
      audEl.addEventListener('timeupdate', function () {
        if (curEl) curEl.textContent = formatAudioTime(audEl.currentTime);
        if (Number.isFinite(audEl.duration) && audEl.duration > 0) {
          if (durEl) durEl.textContent = formatAudioTime(audEl.duration);
          if (rangeEl) rangeEl.value = String(Math.round((audEl.currentTime / audEl.duration) * 1000));
        }
      });
      audEl.addEventListener('play', syncWritingAudioState);
      audEl.addEventListener('pause', syncWritingAudioState);
      audEl.addEventListener('ended', syncWritingAudioState);
    }

    refreshWritingAudioForLang();

    // Bind Bookmark toggle inside Floating Bottom Bar
    const bmBtn = document.getElementById('reader-bookmark-btn');
    if (bmBtn) {
      bmBtn.addEventListener('click', async function () {
        if (!getSession()) {
          showToast('Sign in to save writings to your personal dashboard.');
          window.location.href = 'account.html?redirect=' + encodeURIComponent(returnUrl);
          return;
        }
        try {
          isSaved = await toggleBookmark(writing);
          bmBtn.classList.toggle('is-saved', isSaved);
          bmBtn.setAttribute('aria-pressed', String(isSaved));
          bmBtn.setAttribute('title', isSaved ? 'Saved' : 'Save writing');
          bmBtn.innerHTML = '<span aria-hidden="true">' + (isSaved ? '&#9733;' : '&#9734;') + '</span><span class="rf-btn-label">' + (isSaved ? 'Saved' : 'Save') + '</span>';
          showToast(isSaved ? 'Saved to your account.' : 'Removed from Saved Writings.');
        } catch (err) {
          showToast(err.message || 'Could not update bookmark.', true);
        }
      });
    }

    // Bind Series Table-of-Contents toggle
    function bindSeriesToc() {
      const tocBtn = document.getElementById('reader-series-toc-btn');
      const tocList = document.getElementById('reader-series-toc-list');
      if (tocBtn && tocList) {
        tocBtn.addEventListener('click', function () {
          const open = tocList.hidden;
          tocList.hidden = !open;
          tocBtn.setAttribute('aria-expanded', String(open));
          tocBtn.classList.toggle('is-open', open);
        });
      }
    }
    bindSeriesToc();

    if (seriesInfo) {
      shell.addEventListener('click', async function (e) {
        const folBtn = e.target.closest('[data-follow-series]');
        if (!folBtn) return;
        e.preventDefault();
        folBtn.disabled = true;
        try {
          const resState = await toggleFollowSeries(seriesInfo.slug, seriesInfo.name);
          if (resState === true) {
            isFollowingSeries = true;
            showToast('Following "' + seriesInfo.name + '" — we\'ll notify you when the next part releases!');
          } else if (resState === false) {
            isFollowingSeries = false;
            showToast('Unfollowed "' + seriesInfo.name + '".');
          }
          syncReaderFollowButtons();
        } catch (err) {
          showToast(err.message || 'Could not update follow status.', true);
        } finally {
          folBtn.disabled = false;
        }
      });
    }

    // Bind Manual Bilingual Language Switcher (English <-> বাংলা) inside Floating Bottom Bar
    const langBar = document.getElementById('reader-lang-bar');
    if (langBar && hasAltLang) {
      langBar.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-switch-lang]');
        if (!btn) return;
        const nextLang = btn.getAttribute('data-switch-lang');
        if (!nextLang || nextLang === activeLang) return;
        activeLang = nextLang;
        prefs.lang = activeLang;
        saveReaderPrefs(prefs);

        try {
          const u = new URL(window.location.href);
          u.searchParams.set('lang', activeLang);
          window.history.replaceState({}, '', u.toString());
        } catch (_) {}

        const view = getWritingInLang(writing, activeLang);
        document.title = view.title + ' — Duburi Writings';
        refreshWritingAudioForLang();

        langBar.querySelectorAll('[data-switch-lang]').forEach(function (b) {
          const on = b.getAttribute('data-switch-lang') === activeLang;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', String(on));
        });

        const wrap = document.getElementById('reader-lang-content');
        const tEl = document.getElementById('reader-title');
        const subEl = document.getElementById('reader-bn-sub');
        const rtEl = document.getElementById('reader-readtime');
        const bodyEl = document.getElementById('reader-article-body');

        if (wrap) wrap.classList.toggle('is-lang-bn', view.isBn);
        if (tEl) tEl.textContent = view.title;
        if (subEl) subEl.hidden = view.isBn;
        if (rtEl) rtEl.textContent = calcReadTime(view.body);
        if (bodyEl) {
          bodyEl.innerHTML = renderArticleBody(view.body, writing.inline_images);
          applyFormattingVars(bodyEl, writing.formatting);
          if (typeof rebuildArticleContentsToc === 'function') rebuildArticleContentsToc(false);
        }
        const tkHost = document.getElementById('reader-takeaways-host');
        if (tkHost) tkHost.innerHTML = renderTakeawaysHtml(view.body, view.isBn);

        const sTop = document.getElementById('reader-series-top-host');
        const sBot = document.getElementById('reader-series-bottom-host');
        if (sTop) { sTop.innerHTML = buildSeriesTopHtml(); bindSeriesToc(); }
        if (sBot) { sBot.innerHTML = buildSeriesBottomHtml(); }

        showToast(view.isBn ? 'বাংলা সংস্করণ চালু হয়েছে।' : 'Switched to English edition.');
      });
    }

    // Bind Light/Dark & Expanded Text Size controls inside Floating Bottom Bar
    applyReaderPrefs();
    const themeBtn = document.getElementById('reader-theme-toggle');
    const decBtn = document.getElementById('reader-size-dec');
    const incBtn = document.getElementById('reader-size-inc');
    const valSizeBtn = document.getElementById('reader-size-val');
    const themePop = document.getElementById('reader-theme-popover');
    if (themeBtn && themePop) {
      if (themePop.parentElement !== document.body) document.body.appendChild(themePop);
      themeBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        const open = themePop.hidden;
        themePop.hidden = !open;
        themeBtn.setAttribute('aria-expanded', String(open));
      });
      themePop.addEventListener('click', function (e) {
        const opt = e.target.closest('[data-pick-writing-theme]');
        if (!opt) return;
        prefs.theme = opt.getAttribute('data-pick-writing-theme') || 'white';
        saveReaderPrefs(prefs);
        applyReaderPrefs();
        themePop.hidden = true;
        themeBtn.setAttribute('aria-expanded', 'false');
      });
      document.addEventListener('pointerdown', function (e) {
        if (!themePop.hidden && !themePop.contains(e.target) && !themeBtn.contains(e.target)) {
          themePop.hidden = true;
          themeBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }
    if (decBtn) {
      decBtn.addEventListener('click', function () {
        const i = SIZE_STEPS.indexOf(prefs.size);
        if (i > 0) { prefs.size = SIZE_STEPS[i - 1]; saveReaderPrefs(prefs); applyReaderPrefs(); }
      });
    }
    if (incBtn) {
      incBtn.addEventListener('click', function () {
        const i = SIZE_STEPS.indexOf(prefs.size);
        if (i < SIZE_STEPS.length - 1) { prefs.size = SIZE_STEPS[i + 1]; saveReaderPrefs(prefs); applyReaderPrefs(); }
      });
    }
    if (valSizeBtn) {
      valSizeBtn.addEventListener('click', function () {
        if (prefs.size !== 'md') {
          prefs.size = 'md';
          saveReaderPrefs(prefs);
          applyReaderPrefs();
        }
      });
    }

    // Continue Reading banner & progress tracking
    const resumeBar = document.getElementById('reader-resume-bar');
    const resumeGo = document.getElementById('reader-resume-go');
    const resumeDismiss = document.getElementById('reader-resume-dismiss');
    if (resumeGo && savedProg) {
      resumeGo.addEventListener('click', function () {
        if (resumeBar) resumeBar.hidden = true;
        window.scrollTo({ top: savedProg.scrollY, behavior: 'smooth' });
      });
    }
    if (resumeDismiss) {
      resumeDismiss.addEventListener('click', function () {
        if (resumeBar) resumeBar.hidden = true;
        clearWritingProgress(writing.slug);
      });
    }

    const articleEl = document.getElementById('reader-article-body');
    applyFormattingVars(articleEl, writing.formatting);

    // =========================================================================
    // COLLAPSIBLE LEFT-SIDE CONTENTS PANEL + SECTION/SUBSECTION BOOKMARKS + AUTO-RESUME
    // =========================================================================
    const TOC_STORE_KEY = 'duburi_writing_toc_state_v1';
    const tocPanelEl = document.getElementById('reader-toc-panel');
    const tocLayoutEl = document.getElementById('reader-toc-layout');
    const tocResumePillEl = document.getElementById('reader-toc-resume-pill');
    let tocHeadings = [];
    let tocActiveId = '';
    let tocCollapsed = window.innerWidth < 1120;
    const tocCollapsedGroups = new Set();

    function readAllTocStore() {
      try { return JSON.parse(localStorage.getItem(TOC_STORE_KEY) || '{}') || {}; } catch (_) { return {}; }
    }
    function readWritingTocState() {
      const all = readAllTocStore();
      const entry = all[writing.slug] || {};
      return {
        bookmarks: Array.isArray(entry.bookmarks) ? entry.bookmarks.filter(Boolean) : [],
        lastSectionId: typeof entry.lastSectionId === 'string' ? entry.lastSectionId : '',
        lastBookmarkedId: typeof entry.lastBookmarkedId === 'string' ? entry.lastBookmarkedId : ''
      };
    }
    function saveWritingTocState(patch) {
      try {
        const all = readAllTocStore();
        const prev = all[writing.slug] || { bookmarks: [], lastSectionId: '', lastBookmarkedId: '' };
        all[writing.slug] = Object.assign({}, prev, patch, { updatedAt: Date.now() });
        localStorage.setItem(TOC_STORE_KEY, JSON.stringify(all));
      } catch (_) {}
    }

    function scrollToHeadingId(targetId, smooth) {
      const targetEl = targetId ? document.getElementById(targetId) : null;
      if (!targetEl) return false;
      const top = Math.max(0, targetEl.getBoundingClientRect().top + window.scrollY - 96);
      window.scrollTo({ top: top, behavior: smooth ? 'smooth' : 'auto' });
      return true;
    }

    function updateTocActiveHighlight(nextId, persistLast) {
      if (!nextId || !tocPanelEl || tocPanelEl.hidden) return;
      if (tocActiveId !== nextId) {
        tocActiveId = nextId;
        tocPanelEl.querySelectorAll('[data-toc-jump]').forEach(function (btn) {
          const on = btn.getAttribute('data-toc-jump') === nextId;
          const row = btn.closest('.reader-toc__row');
          if (row) row.classList.toggle('is-active', on);
          btn.setAttribute('aria-current', on ? 'location' : 'false');
        });
      }
      if (persistLast) {
        saveWritingTocState({ lastSectionId: nextId });
      }
    }

    function syncTocActiveFromScroll() {
      if (!tocHeadings.length || !tocPanelEl || tocPanelEl.hidden) return;
      const threshold = 135;
      let chosen = tocHeadings[0].id;
      for (let i = 0; i < tocHeadings.length; i++) {
        const el = tocHeadings[i].el;
        if (!el) continue;
        if (el.getBoundingClientRect().top <= threshold) {
          chosen = tocHeadings[i].id;
        } else {
          break;
        }
      }
      updateTocActiveHighlight(chosen, false);
    }

    function renderContentsPanelHtml() {
      if (!tocPanelEl || !tocLayoutEl) return;
      if (!tocHeadings.length) {
        tocPanelEl.hidden = true;
        tocLayoutEl.classList.remove('has-toc', 'is-toc-collapsed');
        shell.classList.remove('has-reader-toc');
        return;
      }

      tocPanelEl.hidden = false;
      tocLayoutEl.classList.add('has-toc');
      tocLayoutEl.classList.toggle('is-toc-collapsed', tocCollapsed);
      shell.classList.add('has-reader-toc');

      const st = readWritingTocState();
      const bmkSet = new Set(st.bookmarks);

      // Group h2 sections with their nested h3 subsections
      const groups = [];
      let curGroup = null;
      tocHeadings.forEach(function (h) {
        if (h.level === 2 || !curGroup) {
          curGroup = { item: h, children: [] };
          groups.push(curGroup);
        } else {
          curGroup.children.push(h);
        }
      });

      const bmkIconSvg =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>' +
        '</svg>';
      const chevSvg =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<polyline points="18 15 12 9 6 15"/>' +
        '</svg>';
      const listIconSvg =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/>' +
          '<line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>' +
        '</svg>';

      const bmkItems = tocHeadings.filter(function (h) { return bmkSet.has(h.id); });
      const bmkStripHtml = bmkItems.length
        ? '<div class="reader-toc__bmk-strip" aria-label="Bookmarked sections">' +
            '<div class="reader-toc__bmk-label">Bookmarked (' + bmkItems.length + ')</div>' +
            '<div class="reader-toc__bmk-chips">' +
              bmkItems.map(function (bh) {
                return '<button type="button" class="reader-toc__bmk-chip" data-toc-jump="' + escHtml(bh.id) + '">' + escHtml(bh.title) + '</button>';
              }).join('') +
            '</div>' +
          '</div>'
        : '';

      const treeHtml = groups.map(function (g) {
        const h = g.item;
        const hasKids = g.children.length > 0;
        const isGroupClosed = hasKids && tocCollapsedGroups.has(h.id);
        const isAct = tocActiveId === h.id;
        const isBmk = bmkSet.has(h.id);
        const kidsHtml = hasKids
          ? '<ul class="reader-toc__sublist"' + (isGroupClosed ? ' hidden' : '') + '>' +
              g.children.map(function (sub) {
                const subAct = tocActiveId === sub.id;
                const subBmk = bmkSet.has(sub.id);
                return (
                  '<li class="reader-toc__subitem">' +
                    '<div class="reader-toc__row reader-toc__row--sub' + (subAct ? ' is-active' : '') + (subBmk ? ' is-bookmarked' : '') + '">' +
                      '<span class="reader-toc__diamond" aria-hidden="true"></span>' +
                      '<button type="button" class="reader-toc__link reader-toc__link--sub" data-toc-jump="' + escHtml(sub.id) + '" aria-current="' + (subAct ? 'location' : 'false') + '">' + escHtml(sub.title) + '</button>' +
                      '<button type="button" class="reader-toc__bmk' + (subBmk ? ' is-saved' : '') + '" data-toc-bmk="' + escHtml(sub.id) + '" aria-pressed="' + subBmk + '" title="' + (subBmk ? 'Remove bookmark' : 'Bookmark this subsection') + '" aria-label="' + (subBmk ? 'Remove bookmark' : 'Bookmark subsection') + '">' + bmkIconSvg + '</button>' +
                    '</div>' +
                  '</li>'
                );
              }).join('') +
            '</ul>'
          : '';

        return (
          '<li class="reader-toc__sec' + (isGroupClosed ? ' is-group-closed' : '') + '">' +
            '<div class="reader-toc__row reader-toc__row--sec' + (isAct ? ' is-active' : '') + (isBmk ? ' is-bookmarked' : '') + '">' +
              '<span class="reader-toc__diamond" aria-hidden="true"></span>' +
              '<button type="button" class="reader-toc__link" data-toc-jump="' + escHtml(h.id) + '" aria-current="' + (isAct ? 'location' : 'false') + '">' + escHtml(h.title) + '</button>' +
              '<span class="reader-toc__row-ctrls">' +
                '<button type="button" class="reader-toc__bmk' + (isBmk ? ' is-saved' : '') + '" data-toc-bmk="' + escHtml(h.id) + '" aria-pressed="' + isBmk + '" title="' + (isBmk ? 'Remove bookmark' : 'Bookmark this section') + '" aria-label="' + (isBmk ? 'Remove bookmark' : 'Bookmark section') + '">' + bmkIconSvg + '</button>' +
                (hasKids
                  ? '<button type="button" class="reader-toc__group-chev" data-toc-group-toggle="' + escHtml(h.id) + '" aria-expanded="' + (!isGroupClosed) + '" aria-label="Toggle subsections">' + chevSvg + '</button>'
                  : '') +
              '</span>' +
            '</div>' +
            kidsHtml +
          '</li>'
        );
      }).join('');

      tocPanelEl.innerHTML =
        '<div class="reader-toc__card' + (tocCollapsed ? ' is-collapsed' : '') + '">' +
          '<button type="button" class="reader-toc__head" data-toc-collapse-all aria-expanded="' + (!tocCollapsed) + '">' +
            '<span class="reader-toc__head-left">' +
              '<span class="reader-toc__head-ic" aria-hidden="true">' + listIconSvg + '</span>' +
              '<span class="reader-toc__head-title">CONTENTS</span>' +
              (bmkItems.length ? '<span class="reader-toc__head-badge" title="Bookmarked sections">' + bmkItems.length + '</span>' : '') +
            '</span>' +
            '<span class="reader-toc__head-chev" aria-hidden="true">' + chevSvg + '</span>' +
          '</button>' +
          '<div class="reader-toc__body"' + (tocCollapsed ? ' hidden' : '') + '>' +
            bmkStripHtml +
            '<ul class="reader-toc__list">' + treeHtml + '</ul>' +
          '</div>' +
        '</div>';
    }

    function rebuildArticleContentsToc(allowAutoResume) {
      const bodyNow = document.getElementById('reader-article-body');
      tocHeadings = [];
      if (bodyNow) {
        const nodes = bodyNow.querySelectorAll('h2.reader-h2, h3.reader-h3');
        nodes.forEach(function (el, idx) {
          const title = String(el.textContent || '').replace(/\s+/g, ' ').trim();
          if (!title) return;
          const level = el.tagName === 'H3' ? 3 : 2;
          const id = 'sec-' + (idx + 1);
          el.id = id;
          tocHeadings.push({ id: id, title: title, level: level, el: el });
        });
      }
      tocActiveId = tocHeadings.length ? tocHeadings[0].id : '';
      renderContentsPanelHtml();

      if (allowAutoResume && tocHeadings.length && !window.location.hash) {
        const st = readWritingTocState();
        const resumeId = (st.lastBookmarkedId && tocHeadings.some(function (h) { return h.id === st.lastBookmarkedId; }))
          ? st.lastBookmarkedId
          : ((st.lastSectionId && st.lastSectionId !== tocHeadings[0].id && tocHeadings.some(function (h) { return h.id === st.lastSectionId; }))
            ? st.lastSectionId
            : '');
        if (resumeId) {
          const hit = tocHeadings.find(function (h) { return h.id === resumeId; });
          const isBmkResume = st.bookmarks.includes(resumeId);
          // Hide generic percent bar when section auto-resume takes over
          const oldBar = document.getElementById('reader-resume-bar');
          if (oldBar) oldBar.hidden = true;
          updateTocActiveHighlight(resumeId, false);
          requestAnimationFrame(function () {
            setTimeout(function () {
              scrollToHeadingId(resumeId, false);
              if (tocResumePillEl && hit) {
                tocResumePillEl.innerHTML =
                  '<span>' + (isBmkResume ? 'Opened at bookmarked section: ' : 'Resumed at: ') + '<strong>' + escHtml(hit.title) + '</strong></span>' +
                  '<div class="reader-toc-resume__acts">' +
                    '<button type="button" data-toc-top class="reader-toc-resume__btn">Top &uarr;</button>' +
                    '<button type="button" data-toc-resume-close class="reader-toc-resume__close" aria-label="Dismiss">&times;</button>' +
                  '</div>';
                tocResumePillEl.hidden = false;
              }
            }, 90);
          });
        }
      }
    }

    if (tocPanelEl) {
      tocPanelEl.addEventListener('click', function (e) {
        const colBtn = e.target.closest('[data-toc-collapse-all]');
        if (colBtn) {
          tocCollapsed = !tocCollapsed;
          renderContentsPanelHtml();
          return;
        }
        const grpBtn = e.target.closest('[data-toc-group-toggle]');
        if (grpBtn) {
          const gid = grpBtn.getAttribute('data-toc-group-toggle');
          if (gid) {
            if (tocCollapsedGroups.has(gid)) tocCollapsedGroups.delete(gid);
            else tocCollapsedGroups.add(gid);
            renderContentsPanelHtml();
          }
          return;
        }
        const bmkBtn = e.target.closest('[data-toc-bmk]');
        if (bmkBtn) {
          e.stopPropagation();
          const bid = bmkBtn.getAttribute('data-toc-bmk');
          if (!bid) return;
          const st = readWritingTocState();
          const set = new Set(st.bookmarks);
          let nextLastBmk = st.lastBookmarkedId;
          if (set.has(bid)) {
            set.delete(bid);
            if (nextLastBmk === bid) {
              const rem = Array.from(set);
              nextLastBmk = rem.length ? rem[rem.length - 1] : '';
            }
            showToast('Bookmark removed.');
          } else {
            set.add(bid);
            nextLastBmk = bid;
            showToast('Section bookmarked — next visit will open right here.');
          }
          saveWritingTocState({ bookmarks: Array.from(set), lastBookmarkedId: nextLastBmk });
          renderContentsPanelHtml();
          return;
        }
        const jumpBtn = e.target.closest('[data-toc-jump]');
        if (jumpBtn) {
          const jid = jumpBtn.getAttribute('data-toc-jump');
          if (jid) {
            scrollToHeadingId(jid, true);
            updateTocActiveHighlight(jid, true);
            if (window.innerWidth < 1120) {
              tocCollapsed = true;
              renderContentsPanelHtml();
            }
          }
        }
      });
    }
    if (tocResumePillEl) {
      tocResumePillEl.addEventListener('click', function (e) {
        if (e.target.closest('[data-toc-top]')) {
          tocResumePillEl.hidden = true;
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (e.target.closest('[data-toc-resume-close]')) {
          tocResumePillEl.hidden = true;
        }
      });
    }

    rebuildArticleContentsToc(true);

    // Smooth Top Article Reading Progress Bar (tracks exact article completion)
    const topProgBar = document.querySelector('.scroll-progress');
    if (topProgBar) {
      topProgBar.setAttribute('role', 'progressbar');
      topProgBar.setAttribute('aria-label', 'Article reading progress');
      topProgBar.setAttribute('aria-valuemin', '0');
      topProgBar.setAttribute('aria-valuemax', '100');
      topProgBar.setAttribute('aria-valuenow', '0');
      topProgBar.removeAttribute('aria-hidden');
      topProgBar.style.width = '100%';
    }

    function computeArticleCompletion() {
      if (!articleEl) return 0;
      const rect = articleEl.getBoundingClientRect();
      const artTop = rect.top + window.scrollY;
      const artHeight = Math.max(1, articleEl.offsetHeight);
      const startY = Math.max(0, artTop - 120);
      const endY = Math.max(startY + 1, artTop + artHeight - window.innerHeight * 0.65);
      const rawPct = ((window.scrollY - startY) / (endY - startY)) * 100;
      return Math.min(100, Math.max(0, rawPct));
    }

    let barRaf = null;
    function paintReadingBar() {
      barRaf = null;
      syncTocActiveFromScroll();
      if (!topProgBar) return;
      const pct = computeArticleCompletion();
      topProgBar.style.transform = 'scaleX(' + (pct / 100).toFixed(4) + ')';
      topProgBar.setAttribute('aria-valuenow', String(Math.round(pct)));
    }

    let progTimer = null;
    function recordProgress() {
      if (!articleEl) return;
      const pct = computeArticleCompletion();
      if (window.scrollY > 180 && pct > 5) {
        saveWritingProgress(writing.slug, window.scrollY, pct);
        if (tocActiveId) saveWritingTocState({ lastSectionId: tocActiveId });
      }
    }
    window.addEventListener('scroll', function () {
      if (barRaf === null) barRaf = requestAnimationFrame(paintReadingBar);
      clearTimeout(progTimer);
      progTimer = setTimeout(recordProgress, 260);
    }, { passive: true });
    window.addEventListener('resize', function () {
      if (barRaf === null) barRaf = requestAnimationFrame(paintReadingBar);
    }, { passive: true });
    window.addEventListener('pagehide', recordProgress);
    paintReadingBar();

    // Lazy-Load Interactive Quiz Module ONLY when this article actually has quiz questions
    const quizHost = document.getElementById('reader-quiz-host');
    if (quizHost && Array.isArray(writing.quiz) && writing.quiz.length > 0) {
      loadQuizModule()
        .then(function (Q) {
          Q.mountReader(quizHost, writing.quiz, {
            writingId: writing.id,
            writingSlug: writing.slug,
            writingTitle: writing.title,
            session: getSession()
          });
        })
        .catch(function () { quizHost.hidden = true; });
    }

    // ---- RENDER & BIND COMMENTS SECTION ON THIS WRITING ----
    const composerHost = document.getElementById('reader-comment-composer');
    const commentsListHost = document.getElementById('reader-comments-list');
    const commentsCountEl = document.getElementById('reader-comments-count');

    let writingComments = [];
    let writingThreads = [];

    function renderCommentComposer() {
      const curSess = getSession();
      if (!composerHost) return;
      if (!curSess) {
        composerHost.innerHTML =
          '<div class="cmt-auth-prompt">' +
            '<div>' +
              '<p class="cmt-auth-prompt__title">Join the quiet conversation</p>' +
              '<p class="cmt-auth-prompt__sub">Sign in or create a free member account to leave a reflection on this writing. Replies from Duburi will appear directly in your dashboard.</p>' +
            '</div>' +
            '<div class="cmt-auth-prompt__actions">' +
              '<a href="account.html?redirect=' + encodeURIComponent(returnUrl) + '" class="studio-btn studio-btn--primary">Sign In</a>' +
              '<a href="account.html?mode=signup&redirect=' + encodeURIComponent(returnUrl) + '" class="studio-btn studio-btn--subtle">Create Account</a>' +
            '</div>' +
          '</div>';
        return;
      }
      composerHost.innerHTML =
        '<form id="reader-new-comment-form" class="cmt-composer">' +
          '<div class="cmt-composer__top">' +
            '<span class="cmt-avatar" aria-hidden="true">' + escHtml(getInitial(curSess.name)) + '</span>' +
            '<div>' +
              '<div class="cmt-composer__name">' + escHtml(curSess.name) + '</div>' +
              '<div class="cmt-composer__hint">Commenting as ' + escHtml(getRoleLabel(curSess.role)) + '</div>' +
            '</div>' +
          '</div>' +
          '<textarea id="reader-comment-input" class="cmt-textarea" rows="3" required maxlength="2000" placeholder="Share a thoughtful reflection or question on this writing..."></textarea>' +
          '<div class="cmt-composer__foot">' +
            '<span class="cmt-composer__rule">Replies from Duburi Admin will appear in your dashboard.</span>' +
            '<button type="submit" class="btn btn--coral btn--sm">Post Comment &rarr;</button>' +
          '</div>' +
        '</form>';

      const form = document.getElementById('reader-new-comment-form');
      if (form) {
        form.addEventListener('submit', async function (e) {
          e.preventDefault();
          const input = document.getElementById('reader-comment-input');
          const btn = form.querySelector('button[type="submit"]');
          if (!input) return;
          if (btn) btn.disabled = true;
          try {
            await postComment(writing, input.value);
            input.value = '';
            showToast('Your reflection has been posted.');
            await loadWritingComments();
          } catch (err) {
            showToast(err.message || 'Could not post comment.', true);
          } finally {
            if (btn) btn.disabled = false;
          }
        });
      }
    }

    function renderWritingComments() {
      if (!commentsListHost) return;
      const curSess = getSession();
      const isStaffMod = Boolean(curSess && canManageComments(curSess.role));
      writingThreads = groupThreads(writingComments);

      if (commentsCountEl) commentsCountEl.textContent = String(writingThreads.length);

      if (!writingThreads.length) {
        commentsListHost.innerHTML = '<div class="cmt-empty"><p>No reflections yet. Be the first to share a quiet thought on this writing.</p></div>';
        return;
      }

      commentsListHost.innerHTML = writingThreads.map(function (th) {
        const root = th.root;
        const isOwner = Boolean(curSess && (root.user_id === curSess.id || (root.author_email && root.author_email.toLowerCase() === curSess.email.toLowerCase())));
        // Strict reply visibility: ONLY Admin/Moderator OR (thread owner AFTER Admin has replied!)
        const canReplyHere = Boolean(curSess && (isStaffMod || (isOwner && th.hasAdminReply)));
        const canDeleteRoot = Boolean(curSess && (isOwner || isStaffMod));

        return (
          '<article class="cmt-thread" data-thread-root="' + escHtml(root.id) + '">' +
            renderCommentBubbleHtml(root, false) +
            (th.replies.length
              ? '<div class="cmt-replies">' + th.replies.map(r => renderCommentBubbleHtml(r, true)).join('') + '</div>'
              : '') +
            '<div class="cmt-thread__foot">' +
              (canReplyHere
                ? '<button type="button" class="cmt-action-btn" data-open-reply="' + escHtml(root.id) + '">' + (isStaffMod ? 'Reply as Editorial' : 'Reply to Admin') + '</button>'
                : '') +
              (canDeleteRoot
                ? '<button type="button" class="cmt-action-btn cmt-action-btn--danger" data-del-cmt="' + escHtml(root.id) + '">Delete</button>'
                : '') +
            '</div>' +
            (canReplyHere
              ? '<form class="cmt-inline-reply" data-reply-form="' + escHtml(root.id) + '" hidden>' +
                  '<textarea class="cmt-textarea cmt-textarea--sm" rows="2" required maxlength="2000" placeholder="' + (isStaffMod ? 'Write an official reply to ' + escHtml(root.author_name) + '...' : 'Reply back to Duburi Admin...') + '"></textarea>' +
                  '<div class="cmt-inline-reply__btns">' +
                    '<button type="button" class="studio-btn studio-btn--subtle" data-cancel-reply="' + escHtml(root.id) + '">Cancel</button>' +
                    '<button type="submit" class="cmt-nm-send-btn">Send Reply</button>' +
                  '</div>' +
                '</form>'
              : '') +
          '</article>'
        );
      }).join('');
    }

    async function loadWritingComments() {
      writingComments = await fetchComments(writing.id);
      renderWritingComments();
    }

    if (commentsListHost) {
      commentsListHost.addEventListener('click', async function (e) {
        const openBtn = e.target.closest('[data-open-reply]');
        if (openBtn) {
          const rid = openBtn.getAttribute('data-open-reply');
          const form = commentsListHost.querySelector('[data-reply-form="' + rid + '"]');
          if (form) {
            form.hidden = !form.hidden;
            if (!form.hidden) {
              const ta = form.querySelector('textarea');
              if (ta) ta.focus();
            }
          }
          return;
        }
        const cancelBtn = e.target.closest('[data-cancel-reply]');
        if (cancelBtn) {
          const rid = cancelBtn.getAttribute('data-cancel-reply');
          const form = commentsListHost.querySelector('[data-reply-form="' + rid + '"]');
          if (form) form.hidden = true;
          return;
        }
        const delBtn = e.target.closest('[data-del-cmt]');
        if (delBtn) {
          const cid = delBtn.getAttribute('data-del-cmt');
          if (!window.confirm('Delete this comment thread permanently?')) return;
          try {
            await deleteComment(cid);
            showToast('Comment removed.');
            await loadWritingComments();
          } catch (err) {
            showToast(err.message || 'Could not delete comment.', true);
          }
        }
      });

      commentsListHost.addEventListener('submit', async function (e) {
        const form = e.target.closest('[data-reply-form]');
        if (!form) return;
        e.preventDefault();
        const rid = form.getAttribute('data-reply-form');
        const th = writingThreads.find(t => t.root.id === rid);
        const ta = form.querySelector('textarea');
        const btn = form.querySelector('button[type="submit"]');
        if (!th || !ta) return;
        if (btn) btn.disabled = true;
        try {
          await postReply(th.root, th.replies, ta.value);
          ta.value = '';
          form.hidden = true;
          showToast('Reply sent.');
          await loadWritingComments();
        } catch (err) {
          showToast(err.message || 'Could not send reply.', true);
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    }

    renderCommentComposer();
    await loadWritingComments();

    bindReactionClicks(shell);

    const moreHost = document.getElementById('reader-more-writings');
    if (moreHost) {
      const others = all.filter(w => w.id !== writing.id && w.status === 'published' && canSeeWritingPreview(w, sess)).slice(0, 2);
      if (others.length) {
        moreHost.innerHTML =
          '<div class="reader-more">' +
            '<span class="eyebrow eyebrow--coral">Continue Reading</span>' +
            '<h2 class="h2">More from Duburi Writings.</h2>' +
            '<div class="writings-grid writings-grid--2">' +
              others.map(w => writingCardHtml(w, staffLogged, all, savedIds)).join('') +
            '</div>' +
          '</div>';
        bindFavoriteCardClicks(moreHost, function () { return all; });
      }
    }
  }


  document.addEventListener('DOMContentLoaded', function () {
    initWritingsPage();
    initReaderPage();
  });
})();
