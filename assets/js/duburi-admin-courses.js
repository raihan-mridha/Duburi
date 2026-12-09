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
