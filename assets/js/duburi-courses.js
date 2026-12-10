/* Duburi Courses & Tuition Catalog, Enrollment & Detail Page (courses.html, course.html, index.html) */
(function () {
  'use strict';
  const __C = window.__DuburiCommerce;
  if (!__C) return;
  const { authHeaders, escHtml } = __C;

  let cachedCoursesList = [];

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

    const actionHtml = '<a href="' + detailHref + '" class="btn btn--coral btn--sm course-card__cta">View Details &rarr;</a>';

    return (
      '<article class="course-card' + (isCompact ? ' course-card--compact' : '') + (isUpcoming ? ' course-card--upcoming' : '') + ' course-item" data-category="' + escHtml(c.category || 'ready') + '">' +
        '<a href="' + detailHref + '" class="course-card__media" aria-label="View ' + escHtml(c.title) + '">' +
          '<img src="' + escHtml(c.cover_url || 'assets/img/illus-course-cover.webp') + '" width="1280" height="680" loading="lazy" decoding="async" alt="' + escHtml(c.title) + '">' +
          '<div class="course-card__overlay">' +
            '<span class="course-pill course-pill--cat">' + escHtml(c.badge_label || (isCompact ? 'Masterclass' : 'Course Series')) + '</span>' +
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

  function fmtHoursSafe(raw, withPerDay) {
    if (window.DuburiTuition) {
      return withPerDay
        ? window.DuburiTuition.formatHoursPerDayChip(raw)
        : window.DuburiTuition.formatHoursPerDay(raw);
    }
    const s = String(raw || '').trim();
    if (!s) return '';
    const base = /^\d+(?:\.\d+)?$/.test(s) ? (s + (parseFloat(s) === 1 ? ' hour' : ' hours')) : s;
    return withPerDay ? (/\/\s*day\b|per\s+day\b/i.test(base) ? base : (base + ' / day')) : base;
  }

  function renderTuitionCardHtml(c) {
    const isPrem = c.access_type === 'premium';
    const isActive = !isPrem || window.duburiHasAccess('course', c.id);
    const detailHref = 'course.html?slug=' + encodeURIComponent(c.slug || c.id);
    const dpw = Number(c.days_per_week) || 0;
    const dpm = Number(c.days_per_month) || 0;
    const hpdChip = fmtHoursSafe(c.hours_per_day, true);
    const genderBadge = c.gender_restriction === 'female'
      ? '<span class="tuition-card__aud">Sisters Only</span>'
      : (c.gender_restriction === 'male' ? '<span class="tuition-card__aud">Brothers Only</span>' : '');

    const IC_CAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';
    const IC_CLK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>';
    const IC_LNG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>';

    const facts = [];
    if (dpw > 0) facts.push('<span class="tuition-fact-chip">' + IC_CAL + '<span>' + dpw + (dpw === 1 ? ' day / week' : ' days / week') + '</span></span>');
    if (dpm > 0) facts.push('<span class="tuition-fact-chip">' + IC_CAL + '<span>' + dpm + (dpm === 1 ? ' day / month' : ' days / month') + '</span></span>');
    if (hpdChip) facts.push('<span class="tuition-fact-chip">' + IC_CLK + '<span>' + escHtml(hpdChip) + '</span></span>');
    if (c.language) facts.push('<span class="tuition-fact-chip">' + IC_LNG + '<span>' + escHtml(c.language) + '</span></span>');

    const coverSrc = c.cover_url || 'assets/img/illus-course-cover.webp';
    return (
      '<article class="tuition-card">' +
        '<a href="' + detailHref + '" class="tuition-card__media" aria-label="View ' + escHtml(c.title) + '">' +
          '<img src="' + escHtml(coverSrc) + '" width="1280" height="680" loading="lazy" decoding="async" alt="' + escHtml(c.title) + '">' +
          '<div class="tuition-card__media-overlay">' +
            '<span class="tuition-card__live-pill"><span class="tuition-card__live-dot" aria-hidden="true"></span>Live Online Class</span>' +
            '<span class="tuition-card__plan-pill">Monthly Plan</span>' +
          '</div>' +
        '</a>' +
        '<div class="tuition-card__body">' +
          '<div class="tuition-card__head">' +
            '<div class="tuition-card__title-col">' +
              (genderBadge ? '<div class="tuition-card__badges">' + genderBadge + '</div>' : '') +
              '<h3 class="tuition-card__title"><a href="' + detailHref + '">' + escHtml(c.title) + '</a></h3>' +
              (c.bn_subtitle ? '<p class="tuition-card__bn">' + escHtml(c.bn_subtitle) + '</p>' : '') +
            '</div>' +
            '<div class="tuition-card__price-box">' +
              '<span class="tuition-card__price-val">' + (c.price ? escHtml(c.price) : 'Monthly') + '</span>' +
              (c.price ? '<span class="tuition-card__price-unit">per month</span>' : '') +
            '</div>' +
          '</div>' +
          (c.description ? '<p class="tuition-card__desc">' + escHtml(c.description) + '</p>' : '') +
          (facts.length ? '<div class="tuition-card__facts">' + facts.join('') + '</div>' : '') +
          '<div class="tuition-card__footer">' +
            '<div class="tuition-card__status">' +
              (isPrem && isActive ? '<span class="course-card__unlocked">&#10003; Active Subscription</span>' : '<span>Renew monthly anytime</span>') +
            '</div>' +
            '<a href="' + detailHref + '" class="btn btn--ocean btn--sm">View Details &rarr;</a>' +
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
      root.innerHTML = '<div class="container" style="padding:4rem 0;text-align:center;"><h1>Program not found</h1><p><a href="courses.html" class="btn btn--coral">Back to Courses &amp; Tuition &rarr;</a></p></div>';
      return;
    }

    try {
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
              '<span class="course-card__type-pill course-card__type-pill--prem" style="margin-bottom:0.85rem;">Restricted Access</span>' +
              '<h1 class="h2" style="margin-bottom:0.85rem;">' + (isLoginNeeded ? 'Sign In Required' : 'Not Available for Your Account') + '</h1>' +
              '<p class="lead" style="margin:0 auto 1.5rem;">' + escHtml(data.error || 'This program is not open to your account.') + '</p>' +
              '<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:0.75rem;">' +
                (isLoginNeeded
                  ? '<a href="account.html?redirect=' + retUrl + '" class="btn btn--coral">Sign In &rarr;</a>'
                  : '<a href="courses.html" class="btn btn--coral">&larr; Back to Courses &amp; Tuition</a>') +
                '<a href="account.html?tab=profile" class="studio-ghost-btn">Update Profile</a>' +
              '</div>' +
            '</div>' +
          '</div>';
        return;
      }

      if (!fetched.ok || !data || !data.ok || !data.course) {
        root.innerHTML = '<div class="container" style="padding:4rem 0;text-align:center;"><h1>Program not found</h1><p style="margin-top:1rem;"><a href="courses.html" class="btn btn--coral">&larr; Back to Courses &amp; Tuition</a></p></div>';
        return;
      }

      const c = data.course;
      const isTuition = c.item_kind === 'tuition';
      const isPrem = c.access_type === 'premium';
      const sub = data.subscription || null;
      let isUnlocked = Boolean(data.unlocked) || !isPrem || window.duburiHasAccess('course', c.id);
      const ytId = extractYouTubeId(c.preview_youtube_url);
      const learnItems = Array.isArray(c.what_you_learn) ? c.what_you_learn : [];
      const currItems = Array.isArray(c.curriculum) ? c.curriculum : [];
      const tutors = Array.isArray(c.tutors) ? c.tutors : [];
      const totalVids = c.video_count > 0 ? c.video_count : currItems.length;
      const epLabel = totalVids > 0 ? (totalVids + (totalVids === 1 ? ' Episode' : ' Episodes')) : (c.episodes_label || 'Video Series');
      const audienceLabel = c.gender_restriction === 'female'
        ? 'Sisters Only'
        : (c.gender_restriction === 'male' ? 'Brothers Only' : 'Everyone');
      const audienceFullLabel = c.gender_restriction === 'female'
        ? 'Sisters Only (Female)'
        : (c.gender_restriction === 'male' ? 'Brothers Only (Male)' : 'Everyone (Male & Female)');

      document.title = c.title + ' — Duburi ' + (isTuition ? 'Tuition' : 'Courses');
      let selectedMonths = 1;

      function buildCtaHtml(unlockedNow) {
        if (isTuition && isPrem) {
          const calcTotal = (window.DuburiTuition && window.DuburiTuition.computeMonthsPrice)
            ? window.DuburiTuition.computeMonthsPrice(c.price || '', selectedMonths)
            : (c.price || '');
          const subBanner = (sub && sub.active && sub.days_left !== null)
            ? '<div class="cd-sub-status' + (sub.days_left <= 3 ? ' is-expiring' : '') + '">' +
                '<strong>' + sub.days_left + (sub.days_left === 1 ? ' day left' : ' days left') + '</strong>' +
                (sub.expires_at && window.DuburiTuition ? (' <span>(ends ' + escHtml(window.DuburiTuition.formatExpiryDate(sub.expires_at)) + ')</span>') : '') +
              '</div>'
            : ((sub && sub.expired) ? '<div class="cd-sub-status is-expired"><strong>Subscription ended</strong> <span>Renew below to continue.</span></div>' : '');

          const openClassBtn = (unlockedNow && c.access_url)
            ? '<a href="' + escHtml(c.access_url) + '" target="_blank" rel="noopener" class="btn btn--ocean cd-cta-btn">Join Live Class &#8599;</a>'
            : '';

          const pickerHtml =
            '<div class="cd-months-picker">' +
              '<label class="cd-months-picker__label" for="cd-months-input">How many months?</label>' +
              '<div class="cd-months-picker__row">' +
                [1, 2, 3, 6].map(function (m) {
                  return '<button type="button" class="cd-month-chip' + (selectedMonths === m ? ' is-active' : '') + '" data-pick-months="' + m + '">' + m + (m === 1 ? ' Month' : ' Months') + '</button>';
                }).join('') +
                '<input id="cd-months-input" type="number" min="1" max="36" value="' + selectedMonths + '" class="cd-month-num" aria-label="Number of months">' +
              '</div>' +
              (calcTotal ? '<div class="cd-months-total">Total for ' + selectedMonths + (selectedMonths === 1 ? ' month' : ' months') + ': <strong>' + escHtml(calcTotal) + '</strong></div>' : '') +
            '</div>';

          const btnLabel = unlockedNow
            ? ('Add ' + selectedMonths + (selectedMonths === 1 ? ' More Month' : ' More Months') + ' &rarr;')
            : ('Join Tuition (' + selectedMonths + (selectedMonths === 1 ? ' Month' : ' Months') + ') &rarr;');

          return (
            subBanner +
            openClassBtn +
            pickerHtml +
            '<button type="button" class="btn btn--coral cd-cta-btn" data-get-access="1" data-allow-renew="1" data-item-type="course" data-item-kind="tuition" data-item-months="' + selectedMonths + '" data-item-id="' + escHtml(c.id) + '" data-item-title="' + escHtml(c.title) + '" data-item-price="' + escHtml(c.price || '') + '" data-item-code="' + escHtml(c.product_code || '') + '" data-open-url="course.html?slug=' + escHtml(encodeURIComponent(c.slug)) + '">' + btnLabel + '</button>' +
            '<p class="cd-enroll-note">' + (unlockedNow ? 'Extra months are added directly onto your current days left.' : 'Message Admin to confirm payment and start your classes.') + '</p>'
          );
        }

        if (isPrem && !unlockedNow) {
          return (
            '<button type="button" class="btn btn--coral cd-cta-btn" data-get-access="1" data-item-type="course" data-item-kind="course" data-item-id="' + escHtml(c.id) + '" data-item-title="' + escHtml(c.title) + '" data-item-price="' + escHtml(c.price || '') + '" data-item-code="' + escHtml(c.product_code || '') + '" data-open-url="course.html?slug=' + escHtml(encodeURIComponent(c.slug)) + '">Get Access &rarr;</button>' +
            '<p class="cd-enroll-note">Message Duburi Admin to ask questions or complete one-time enrollment.</p>'
          );
        }
        if (c.access_url) {
          return (
            '<a href="' + escHtml(c.access_url) + '" target="_blank" rel="noopener" class="btn btn--coral cd-cta-btn">' + (isTuition ? 'Open Class Link &#8599;' : 'Open Course &#8599;') + '</a>' +
            '<p class="cd-enroll-note">' + (isPrem ? '&#10003; Unlocked &mdash; open your private class link anytime.' : 'Free to join &mdash; click above to start.') + '</p>'
          );
        }
        return (
          '<a href="messages.html" class="btn btn--coral cd-cta-btn">' + (isPrem ? 'Unlocked &mdash; Ask for Link &rarr;' : 'Join Free via Messages &rarr;') + '</a>' +
          '<p class="cd-enroll-note">Classes and links are shared directly through Duburi.</p>'
        );
      }

      const mediaShowcaseHtml = ytId
        ? '<div class="cd-media-frame cd-media-frame--video">' +
            '<div class="cd-media-frame__bar">' +
              '<span class="cd-media-frame__tag">&#9654; Preview</span>' +
              '<span class="cd-media-frame__sub">Free to watch</span>' +
            '</div>' +
            '<div class="cd-yt-frame">' +
              '<iframe src="https://www.youtube-nocookie.com/embed/' + escHtml(ytId) + '?rel=0" title="' + escHtml(c.title) + ' Preview" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe>' +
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

      const heroMetaHtml = isTuition
        ? (
            (c.days_per_week > 0 ? '<div><span>Days / Week</span><strong>' + c.days_per_week + (c.days_per_week === 1 ? ' day' : ' days') + '</strong></div>' : '') +
            (c.days_per_month > 0 ? '<div><span>Days / Month</span><strong>' + c.days_per_month + (c.days_per_month === 1 ? ' day' : ' days') + '</strong></div>' : '') +
            (c.hours_per_day ? '<div><span>Time / Day</span><strong>' + escHtml(fmtHoursSafe(c.hours_per_day, false)) + '</strong></div>' : '') +
            '<div><span>Language</span><strong>' + escHtml(c.language || 'Bengali & English') + '</strong></div>' +
            '<div><span>For</span><strong>' + escHtml(audienceLabel) + '</strong></div>'
          )
        : (
            '<div><span>Instructor</span><strong>' + escHtml(c.instructor || 'Duburi') + '</strong></div>' +
            '<div><span>Episodes</span><strong>' + escHtml(epLabel) + '</strong></div>' +
            (c.duration ? '<div><span>Length</span><strong>' + escHtml(c.duration) + '</strong></div>' : '') +
            '<div><span>Language</span><strong>' + escHtml(c.language || 'Bengali & English') + '</strong></div>' +
            '<div><span>For</span><strong>' + escHtml(audienceLabel) + '</strong></div>'
          );

      const tutorsBoxHtml = (tutors.length > 0 && window.DuburiTuition)
        ? '<div class="cd-box">' +
            '<h2 class="cd-box__title">' + (tutors.length === 1 ? 'Your Tutor' : 'Your Tutors') + '</h2>' +
            '<div class="tutor-cards-grid">' + window.DuburiTuition.renderTutorCardsHtml(tutors) + '</div>' +
          '</div>'
        : '';

      const outlineBoxHtml = isTuition
        ? (currItems.length
            ? '<div class="cd-box">' +
                '<h2 class="cd-box__title">Topics Covered</h2>' +
                '<ol class="cd-curriculum-list">' +
                  currItems.map(function (ep, idx) {
                    return '<li class="cd-curriculum-item"><span class="cd-curriculum-num">' + (idx + 1) + '</span><span class="cd-curriculum-title">' + escHtml(ep) + '</span></li>';
                  }).join('') +
                '</ol>' +
              '</div>'
            : '')
        : (
            '<div class="cd-box">' +
              '<div class="cd-box__head">' +
                '<h2 class="cd-box__title" style="margin:0;">Episode Outline</h2>' +
                '<span class="cd-box__meta-pill">' + escHtml(epLabel) + (c.duration ? (' &middot; ' + escHtml(c.duration)) : '') + '</span>' +
              '</div>' +
              '<p class="cd-curr-note">All lesson videos are shared privately once your enrollment is confirmed.</p>' +
              (currItems.length
                ? '<ol class="cd-curriculum-list">' +
                    currItems.map(function (ep, idx) {
                      return '<li class="cd-curriculum-item"><span class="cd-curriculum-num">' + (idx + 1) + '</span><span class="cd-curriculum-title">' + escHtml(ep) + '</span><span class="cd-curriculum-tag">' + (isUnlocked ? 'Video' : '&#128274; Private') + '</span></li>';
                    }).join('') +
                  '</ol>'
                : '<p class="cd-curr-fallback">Includes <strong>' + escHtml(epLabel) + '</strong> shared inside the private channel.</p>') +
            '</div>'
          );

      root.innerHTML =
        '<section class="section--ocean cd-hero">' +
          '<div class="container cd-hero__grid">' +
            '<div class="cd-hero__copy">' +
              '<a href="courses.html' + (isTuition ? '?tab=tuition' : '') + '" class="cd-back-link">&larr; All Courses &amp; Tuition</a>' +
              '<div class="cd-hero__badges">' +
                '<span class="cd-hero__pill">' + escHtml(isTuition ? 'Monthly Tuition' : (c.badge_label || 'Course')) + '</span>' +
                (c.product_code ? '<span class="cd-hero__code">' + escHtml(c.product_code) + '</span>' : '') +
              '</div>' +
              '<h1 class="h1 cd-hero__title">' + escHtml(c.title) + '</h1>' +
              (c.bn_subtitle ? '<p class="cd-hero__bn">' + escHtml(c.bn_subtitle) + '</p>' : '') +
              (c.description ? '<p class="lead cd-hero__lead">' + escHtml(c.description) + '</p>' : '') +
              '<div class="cd-meta-strip">' + heroMetaHtml + '</div>' +
            '</div>' +

            '<aside class="cd-hero__aside">' +
              mediaShowcaseHtml +
              '<div class="cd-enroll-box">' +
                '<div class="cd-enroll-box__head">' +
                  '<span class="cd-price-main">' + (isPrem ? (escHtml(c.price || 'Paid') + (isTuition ? '<small class="cd-price-unit"> / month</small>' : '')) : 'Free') + '</span>' +
                  (isTuition
                    ? '<span class="cd-enroll-badge cd-enroll-badge--tuition">Monthly Plan</span>'
                    : (isPrem
                        ? '<span class="cd-enroll-badge cd-enroll-badge--prem">One-Time Course</span>'
                        : '<span class="cd-enroll-badge cd-enroll-badge--free">Free Course</span>')) +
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
                '<h2 class="cd-box__title">' + (isTuition ? 'About This Tuition' : 'Course Overview') + '</h2>' +
                '<div class="cd-prose">' + (detailsParas || '<p>' + escHtml(c.description || '') + '</p>') + '</div>' +
              '</div>' +
              tutorsBoxHtml +
              (learnItems.length
                ? '<div class="cd-box">' +
                    '<h2 class="cd-box__title">What You Will Learn</h2>' +
                    '<ul class="cd-learn-grid">' +
                      learnItems.map(item => '<li><span class="cd-check" aria-hidden="true">&#10003;</span><span>' + escHtml(item) + '</span></li>').join('') +
                    '</ul>' +
                  '</div>'
                : '') +
              outlineBoxHtml +
              '<div class="cd-box">' +
                '<h2 class="cd-box__title">' + (isTuition ? 'Schedule & Class Details' : 'Delivery & Support') + '</h2>' +
                '<ul class="cd-delivery-list">' +
                  (isTuition
                    ? (
                        (c.days_per_week > 0 ? '<li><strong>Weekly schedule:</strong> ' + c.days_per_week + (c.days_per_week === 1 ? ' day per week' : ' days per week') + '</li>' : '') +
                        (c.days_per_month > 0 ? '<li><strong>Monthly total:</strong> ' + c.days_per_month + (c.days_per_month === 1 ? ' class per month' : ' classes per month') + '</li>' : '') +
                        (c.hours_per_day ? '<li><strong>Each class:</strong> ' + escHtml(fmtHoursSafe(c.hours_per_day, false)) + '</li>' : '') +
                        '<li><strong>Billing:</strong> Monthly (you can pay for 1 or more months at a time)</li>'
                      )
                    : ('<li><strong>Format:</strong> ' + escHtml(epLabel) + (c.duration ? (' (' + escHtml(c.duration) + ')') : '') + '</li>')) +
                  '<li><strong>Class method:</strong> ' + escHtml(isTuition ? 'Live Online Class (Zoom / Video Call)' : (c.delivery_note || 'Private Telegram Channel')) + '</li>' +
                  '<li><strong>Language:</strong> ' + escHtml(c.language || 'Bengali & English') + '</li>' +
                  '<li><strong>Who can join:</strong> ' + escHtml(audienceFullLabel) + '</li>' +
                '</ul>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>';

      const slot = document.getElementById('cd-enroll-cta-slot');
      if (slot && isTuition && isPrem) {
        slot.addEventListener('click', function (e) {
          const chip = e.target.closest('[data-pick-months]');
          if (!chip) return;
          selectedMonths = Math.max(1, Math.min(36, parseInt(chip.getAttribute('data-pick-months'), 10) || 1));
          slot.innerHTML = buildCtaHtml(isUnlocked);
        });
        slot.addEventListener('change', function (e) {
          if (e.target && e.target.id === 'cd-months-input') {
            selectedMonths = Math.max(1, Math.min(36, parseInt(e.target.value, 10) || 1));
            slot.innerHTML = buildCtaHtml(isUnlocked);
          }
        });
      }

      window.addEventListener('duburi:access-ready', function () {
        const nextUnlocked = Boolean(data.unlocked) || !isPrem || window.duburiHasAccess('course', c.id);
        if (nextUnlocked !== isUnlocked) {
          isUnlocked = nextUnlocked;
          const s = document.getElementById('cd-enroll-cta-slot');
          if (s) s.innerHTML = buildCtaHtml(isUnlocked);
        }
      });
    } catch (_) {
      root.innerHTML = '<div class="container" style="padding:4rem 0;text-align:center;"><h1>Could not load details</h1><p><a href="courses.html" class="btn btn--coral">&larr; Back to Courses &amp; Tuition</a></p></div>';
    }
  }

  async function initCoursesPage() {
    const coursesSec = document.getElementById('catalog-courses-section');
    const mainGrid = document.getElementById('courses-main-grid');
    const coursesMoreWrap = document.getElementById('courses-see-more-wrap');
    const coursesMoreBtn = document.getElementById('courses-see-more-btn');
    const tuitionSec = document.getElementById('catalog-tuition-section');
    const tuitionGrid = document.getElementById('tuition-cards-grid');
    const tuitionMoreWrap = document.getElementById('tuition-see-more-wrap');
    const tuitionMoreBtn = document.getElementById('tuition-see-more-btn');
    const topTabs = document.getElementById('catalog-kind-tabs');
    const filterHost = document.getElementById('courses-format-filters');

    if (!mainGrid && !tuitionGrid) return;

    const mqMobile = window.matchMedia('(max-width: 779px)');
    const params = new URLSearchParams(window.location.search);
    let activeTab = params.get('tab') === 'tuition' ? 'tuition' : 'courses';
    let activeFormat = 'all';
    let coursesExpanded = false;
    let tuitionExpanded = false;

    function getPageLimit() {
      return mqMobile.matches ? 4 : 6;
    }

    function syncTabButtons() {
      if (!topTabs) return;
      topTabs.querySelectorAll('[data-catalog-tab]').forEach(function (btn) {
        const on = btn.getAttribute('data-catalog-tab') === activeTab;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-selected', String(on));
      });
    }

    function renderCatalog() {
      syncTabButtons();
      const limit = getPageLimit();

      const allCourses = cachedCoursesList.filter(c => c && c.item_kind !== 'tuition');
      const allTuition = cachedCoursesList.filter(c => c && c.item_kind === 'tuition');

      // Tab behavior:
      // - 'courses': Courses section first (capped at 6 desktop / 4 mobile + See More), then Tuition section below
      // - 'tuition': Tuition section right at the top (Courses section hidden)
      const showCourses = activeTab === 'courses';
      if (coursesSec) coursesSec.hidden = !showCourses;

      if (showCourses && mainGrid) {
        const filtered = activeFormat === 'all'
          ? allCourses
          : allCourses.filter(c => String(c.category || '').split(/\s+/).includes(activeFormat));

        const shown = coursesExpanded ? filtered : filtered.slice(0, limit);
        if (!shown.length) {
          mainGrid.innerHTML = '<div class="empty-sanctuary" style="grid-column:1/-1;"><p>No courses match this filter yet.</p></div>';
        } else {
          mainGrid.innerHTML = shown.map(c => renderCourseCardHtml(c, Boolean(c.is_compact))).join('');
        }

        if (coursesMoreWrap && coursesMoreBtn) {
          const remaining = filtered.length - shown.length;
          coursesMoreWrap.hidden = remaining <= 0;
          if (remaining > 0) {
            coursesMoreBtn.textContent = 'See More Courses (' + remaining + ' more)';
          }
        }
      }

      if (tuitionSec && tuitionGrid) {
        if (!allTuition.length && activeTab === 'courses') {
          tuitionSec.hidden = true;
        } else {
          tuitionSec.hidden = false;
          const shownT = tuitionExpanded ? allTuition : allTuition.slice(0, limit);
          if (!shownT.length) {
            tuitionGrid.innerHTML = '<div class="empty-sanctuary" style="grid-column:1/-1;"><p>No monthly tuition programs listed yet. Check back soon.</p></div>';
          } else {
            tuitionGrid.innerHTML = shownT.map(renderTuitionCardHtml).join('');
          }
          if (tuitionMoreWrap && tuitionMoreBtn) {
            const remT = allTuition.length - shownT.length;
            tuitionMoreWrap.hidden = remT <= 0;
            if (remT > 0) {
              tuitionMoreBtn.textContent = 'See More Tuition (' + remT + ' more)';
            }
          }
        }
      }
    }

    if (topTabs) {
      topTabs.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-catalog-tab]');
        if (!btn) return;
        const next = btn.getAttribute('data-catalog-tab') || 'courses';
        if (next === activeTab) return;
        activeTab = next;
        renderCatalog();
        if (typeof window.duburiAnimateIn === 'function') {
          const tgt = activeTab === 'tuition' ? tuitionSec : coursesSec;
          if (tgt) window.duburiAnimateIn(tgt);
        }
      });
    }

    if (filterHost) {
      filterHost.addEventListener('click', function (e) {
        const pill = e.target.closest('[data-course-filter]');
        if (!pill) return;
        activeFormat = pill.getAttribute('data-course-filter') || 'all';
        coursesExpanded = false;
        filterHost.querySelectorAll('[data-course-filter]').forEach(function (p) {
          const on = p === pill;
          p.classList.toggle('is-active', on);
          p.setAttribute('aria-pressed', String(on));
        });
        renderCatalog();
      });
    }

    if (coursesMoreBtn) {
      coursesMoreBtn.addEventListener('click', function () {
        coursesExpanded = true;
        renderCatalog();
      });
    }
    if (tuitionMoreBtn) {
      tuitionMoreBtn.addEventListener('click', function () {
        tuitionExpanded = true;
        renderCatalog();
      });
    }
    if (typeof mqMobile.addEventListener === 'function') {
      mqMobile.addEventListener('change', renderCatalog);
    }

    try {
      await window.duburiEnsureAccessLoaded();
      const res = await fetch('/api/courses', { credentials: 'include', headers: authHeaders() });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (!res.ok || !ct.includes('application/json')) return;
      const data = await res.json();
      if (!data || !data.ok || !Array.isArray(data.courses)) return;
      cachedCoursesList = data.courses;
      renderCatalog();
      window.addEventListener('duburi:access-ready', renderCatalog);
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
        grid.innerHTML = shown.map(c => c.item_kind === 'tuition' ? renderTuitionCardHtml(c) : renderCourseCardHtml(c, false)).join('');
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

  function bootCoursesModule() {
    const homeCoursesSec = document.getElementById('featured-courses');
    if (homeCoursesSec && window.DuburiCore && typeof window.DuburiCore.whenNearViewport === 'function') {
      window.DuburiCore.whenNearViewport(homeCoursesSec, initHomeFeaturedCoursesSection, '500px 0px');
    } else {
      initHomeFeaturedCoursesSection();
    }
    initCoursesPage();
    initCourseDetailPage();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootCoursesModule);
  } else {
    bootCoursesModule();
  }
})();
