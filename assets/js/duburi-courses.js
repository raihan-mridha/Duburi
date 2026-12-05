/* Duburi Courses Catalog, Enrollment & Course Detail (courses.html, course.html, index.html) */
(function () {
  'use strict';
  const __C = window.__DuburiCommerce;
  if (!__C) return;
  const {
    authHeaders,
    escHtml
  } = __C;

  let cachedCoursesList = [];
  let cachedPublicTutors = null;
  let publicTutorsPromise = null;

  function loadPublicTutorsOnce() {
    if (Array.isArray(cachedPublicTutors)) return Promise.resolve(cachedPublicTutors);
    if (publicTutorsPromise) return publicTutorsPromise;
    publicTutorsPromise = fetch('/api/tutors', { headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        cachedPublicTutors = (d && d.ok && Array.isArray(d.tutors)) ? d.tutors : [];
        return cachedPublicTutors;
      })
      .catch(function () {
        cachedPublicTutors = [];
        return cachedPublicTutors;
      });
    return publicTutorsPromise;
  }

  function resolveCourseTutors(c, tutorsList) {
    if (!c || !Array.isArray(tutorsList) || !tutorsList.length) return [];
    const assignedIds = Array.isArray(c.assigned_tutor_ids)
      ? c.assigned_tutor_ids.map(function (x) { return String(x || '').trim().toLowerCase(); }).filter(Boolean)
      : [];
    const instLow = String(c.instructor || '').trim().toLowerCase();
    const out = [];
    const seen = new Set();
    tutorsList.forEach(function (t) {
      if (!t || !t.slug || seen.has(t.slug)) return;
      const tid = String(t.id || '').trim().toLowerCase();
      const tslug = String(t.slug || '').trim().toLowerCase();
      const tname = String(t.display_name || '').trim().toLowerCase();
      if (assignedIds.includes(tid) || assignedIds.includes(tslug) || (instLow && tname && instLow === tname)) {
        seen.add(t.slug);
        out.push(t);
      }
    });
    return out;
  }

  function renderCourseInstructorLinksHtml(c, tutorsList, isCard) {
    const matched = resolveCourseTutors(c, tutorsList);
    if (matched.length) {
      return matched.map(function (t) {
        return '<a href="tutors.html?tutor=' + encodeURIComponent(t.slug) + '" class="' + (isCard ? 'course-card__tutor-link' : 'cd-tutor-link') + '" style="color:inherit;text-decoration:underline;text-underline-offset:3px;">' + escHtml(t.display_name) + '</a>';
      }).join(', ');
    }
    return escHtml((c && c.instructor) || 'Duburi');
  }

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
    const matchedCardTutors = resolveCourseTutors(c, cachedPublicTutors);
    const metaSub = matchedCardTutors.length
      ? ('By ' + renderCourseInstructorLinksHtml(c, cachedPublicTutors, true))
      : (c.duration ? escHtml(c.duration) : escHtml(c.delivery_note || 'Private Telegram'));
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
      loadPublicTutorsOnce().then(function (tList) {
        const slot = document.getElementById('cd-instructor-slot');
        if (slot) slot.innerHTML = renderCourseInstructorLinksHtml(c, tList, false);
      });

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
                '<div><span>Instructor</span><strong id="cd-instructor-slot">' + renderCourseInstructorLinksHtml(c, cachedPublicTutors, false) + '</strong></div>' +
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
      await loadPublicTutorsOnce();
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

  document.addEventListener('DOMContentLoaded', function () {
    initHomeFeaturedCoursesSection();
    initCoursesPage();
    initCourseDetailPage();
  });
})();
