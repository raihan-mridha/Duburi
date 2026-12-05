/* Duburi Public Personal Tutors Directory, Monthly Tuition Cards & Full Public Profile View (tutors.html) */
(function () {
  'use strict';

  const core = window.DuburiCore || {};
  const escHtml = core.escHtml || function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };
  const showToast = core.showToast || function () {};
  const getSession = core.getSession || function () { return null; };

  const PENDING_ENROLL_KEY = 'duburi_pending_tuition_enroll_v131';
  const WEEKDAYS = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  const PLAY_ICON_SVG =
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11.1-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z"/></svg>';
  const BOOK_ICON_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M2 4h7a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z"/>' +
      '<path d="M22 4h-7a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h8z"/>' +
    '</svg>';
  const PEN_ICON_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 20h9"/>' +
      '<path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>' +
    '</svg>';
  const CAP_ICON_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/>' +
      '<path d="M6 12v5c3 3 9 3 12 0v-5"/>' +
    '</svg>';
  const CAL_ICON_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="3" y="4" width="18" height="18" rx="2"/>' +
      '<line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>' +
    '</svg>';

  /* Crisp Islamic Attire Inline SVG Avatars in Duburi's Oceanic Palette (#015255, #29B493, #00D797) */
  function getIslamicAvatarSvg(gender) {
    const isMale = String(gender || '').trim().toLowerCase() === 'male';
    if (isMale) {
      return (
        '<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Male Islamic scholar icon">' +
          '<rect width="80" height="80" fill="#E8F6F5"/>' +
          '<circle cx="40" cy="40" r="34" fill="#D6EFEA" opacity="0.55"/>' +
          /* Thobe / Jubbah Shoulders & Torso */
          '<path d="M14 78C15.5 61.5 25.5 53 40 53C54.5 53 64.5 61.5 66 78H14Z" fill="#015255"/>' +
          /* Thobe Mandarin Collar & Placket Trim */
          '<path d="M33.5 53.2L40 58.6L46.5 53.2V58.4C44.8 60.2 42.5 61.2 40 61.2C37.5 61.2 35.2 60.2 33.5 58.4V53.2Z" fill="#29B493"/>' +
          '<path d="M40 58.6V73.5" stroke="#00D797" stroke-width="2.2" stroke-linecap="round"/>' +
          '<circle cx="40" cy="63.5" r="1.25" fill="#E8FAF6"/>' +
          '<circle cx="40" cy="68.2" r="1.25" fill="#E8FAF6"/>' +
          /* Neck */
          '<rect x="35.5" y="45.5" width="9" height="9" rx="4" fill="#A9DAD3"/>' +
          /* Modest Faceless Head + Clean Beard Contour */
          '<path d="M27.5 32.5C27.5 25.5 33.1 20.5 40 20.5C46.9 20.5 52.5 25.5 52.5 32.5V36.2C52.5 43.3 46.9 48.8 40 48.8C33.1 48.8 27.5 43.3 27.5 36.2V32.5Z" fill="#CBEBE7"/>' +
          '<path d="M28.2 36.5C29.4 43.4 34.1 48.8 40 48.8C45.9 48.8 50.6 43.4 51.8 36.5C49.6 39.2 45.6 40.6 40 40.6C34.4 40.6 30.4 39.2 28.2 36.5Z" fill="#015255"/>' +
          /* Kufi Cap */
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
        /* Outer Modest Hijab & Khimar Silhouette */
        '<path d="M16 78C17.2 57.5 22.5 44 25.4 33.8C27.4 20.6 32.8 14.2 40 14.2C47.2 14.2 52.6 20.6 54.6 33.8C57.5 44 62.8 57.5 64 78H16Z" fill="#015255"/>' +
        /* Flowing Hijab Shoulder Drape */
        '<path d="M22.5 57.5C28.2 63 34 65.5 40 65.5C46 65.5 51.8 63 57.5 57.5C59.8 64 61.5 71 62.2 78H17.8C18.5 71 20.2 64 22.5 57.5Z" fill="#29B493"/>' +
        /* Inner Hijab Frame */
        '<path d="M29.2 32.5C29.2 25.2 33.9 20.8 40 20.8C46.1 20.8 50.8 25.2 50.8 32.5V39.5C50.8 45.2 46 49.4 40 49.4C34 49.4 29.2 45.2 29.2 39.5V32.5Z" fill="#CBEBE7"/>' +
        /* Upper Hijab Forehead Band */
        '<path d="M28.6 30.8C31.6 27.6 35.6 26.2 40 26.2C44.4 26.2 48.4 27.6 51.4 30.8C51.2 23.2 46.5 18.8 40 18.8C33.5 18.8 28.8 23.2 28.6 30.8Z" fill="#033F46"/>' +
        /* Modest Niqab Veil Drape */
        '<path d="M27.6 35.6C31.6 33.4 35.8 32.5 40 32.5C44.2 32.5 48.4 33.4 52.4 35.6L54.2 52.2C49.6 56.4 45 58.6 40 58.6C35 58.6 30.4 56.4 25.8 52.2L27.6 35.6Z" fill="#023A40"/>' +
        /* Subtle Oceanic Mint Trim */
        '<path d="M28.4 36.2C32.2 34.4 36 33.6 40 33.6C44 33.6 47.8 34.4 51.6 36.2" stroke="#00D797" stroke-width="1.8" stroke-linecap="round"/>' +
        '<path d="M29.5 55.2C33 57.4 36.4 58.6 40 58.6C43.6 58.6 47 57.4 50.5 55.2" stroke="#00D797" stroke-width="1.5" stroke-linecap="round" opacity="0.72"/>' +
      '</svg>'
    );
  }

  /* Local preview seed mirror matching D1 schema.js dummy tutors & monthly tuition programs */
  const SEED_PREVIEW_PROGRAMS = [
    {
      id: 'tp-sisters-tajweed-hifz',
      slug: 'sisters-tajweed-hifz-circle',
      title: 'Sisters Tajweed & Hifz Mentorship',
      description: 'A calm, structured monthly tuition circle for sisters focusing on Makharij mastery, fluent tilawah, and sustainable weekly Hifz revision with direct teacher feedback.',
      monthly_price: 1500,
      currency: 'BDT',
      preview_video_url: '',
      preview_video_type: 'youtube',
      schedule_type: 'fixed',
      fixed_days: ['Saturday', 'Monday', 'Wednesday'],
      hours_per_day: 1,
      total_weekly_hours: 3,
      seat_limit: 8,
      enrolled_count: 0,
      remaining_seats: 8,
      is_full: false,
      audience: 'sisters',
      assigned_tutor_ids: ['tutor-dummy-female'],
      assigned_tutors: [
        { id: 'tutor-dummy-female', slug: 'ustadha-amina-rahman', display_name: 'Ustadha Amina Rahman', gender: 'female' }
      ],
      is_active: true
    },
    {
      id: 'tp-brothers-quran-arabic',
      slug: 'brothers-quran-arabic-mentorship',
      title: 'Brothers Qur’an & Arabic Tuition',
      description: 'Personalized monthly tuition for brothers combining live Tajweed correction with practical Qur’anic Arabic foundations on a flexible weekly schedule.',
      monthly_price: 1800,
      currency: 'BDT',
      preview_video_url: '',
      preview_video_type: 'youtube',
      schedule_type: 'flexible',
      fixed_days: [],
      hours_per_day: 1,
      total_weekly_hours: 3,
      seat_limit: 6,
      enrolled_count: 0,
      remaining_seats: 6,
      is_full: false,
      audience: 'brothers',
      assigned_tutor_ids: ['tutor-dummy-male'],
      assigned_tutors: [
        { id: 'tutor-dummy-male', slug: 'ustadh-tariq-hasan', display_name: 'Ustadh Tariq Hasan', gender: 'male' }
      ],
      is_active: true
    }
  ];

  const SEED_PREVIEW_TUTORS = [
    {
      id: 'tutor-dummy-male',
      slug: 'ustadh-tariq-hasan',
      display_name: 'Ustadh Tariq Hasan',
      gender: 'male',
      is_dummy: true,
      headline: 'Qur’an Tajweed, Classical Arabic & Prophetic Foundations',
      bio: 'Teaching brothers structured Qur’an recitation, Makharij accuracy, and foundational Qur’anic Arabic with calm weekly accountability.\n\nEvery session balances classical precision with realistic daily revision habits.',
      qualifications: 'Ijazah in Hafs ‘an ‘Asim\nB.A. in Arabic & Islamic Studies\n7+ years mentoring adult and youth learners online',
      subjects: ['Quran & Tajweed', 'Quranic Arabic', 'Fiqh Basics'],
      languages: ['Bengali', 'English'],
      class_notice: 'New brothers cohort seats are open this month. Live revision checks run Saturday and Wednesday evenings.',
      notice_updated_at: '2026-12-01T08:00:00.000Z',
      tuition_programs: [SEED_PREVIEW_PROGRAMS[1]],
      courses: [],
      writings: [],
      books: [],
      tuition_programs_count: 1,
      courses_count: 0,
      writings_count: 0,
      books_count: 0
    },
    {
      id: 'tutor-dummy-female',
      slug: 'ustadha-amina-rahman',
      display_name: 'Ustadha Amina Rahman',
      gender: 'female',
      is_dummy: true,
      headline: 'Sisters Qur’an Tajweed, Hifz Rhythm & Tazkiyah',
      bio: 'Guiding sincere sisters through unhurried Qur’an recitation, steady Hifz memorization, and spiritual consistency rooted in the Qur’an and Sunnah.\n\nDesigned for busy students and homemakers seeking sustainable daily connection with Allah’s Book.',
      qualifications: 'Ijazah in Hafs ‘an ‘Asim\n8+ years teaching sisters Tajweed and Hifz accountability\nDuburi Editorial Mentor & Curriculum Advisor',
      subjects: ['Quran & Tajweed', 'Hifz Mentorship', 'Tazkiyah'],
      languages: ['Bengali', 'English'],
      class_notice: 'Weekend Tajweed assessment slots are open. Enrolled sisters can access the live classroom once approved.',
      notice_updated_at: '2026-12-01T08:00:00.000Z',
      tuition_programs: [SEED_PREVIEW_PROGRAMS[0]],
      courses: [],
      writings: [],
      books: [],
      tuition_programs_count: 1,
      courses_count: 0,
      writings_count: 0,
      books_count: 0
    }
  ];

  function extractYouTubeId(rawUrl) {
    const s = String(rawUrl || '').trim();
    if (!s) return '';
    const iframeMatch = s.match(/src=["']([^"']+)["']/i);
    const target = iframeMatch ? iframeMatch[1] : s;
    const m = target.match(/(?:youtube\.com\/watch\?.*?\bv=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube-nocookie\.com\/embed\/)([A-Za-z0-9_-]{11})/i);
    return (m && m[1]) ? m[1] : '';
  }

  function formatShortDate(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso.length === 10 ? (iso + 'T12:00:00') : iso);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (_) {
      return '';
    }
  }

  function splitLines(text) {
    return String(text || '')
      .replace(/\r\n/g, '\n')
      .split(/\n+/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
  }

  function formatMoney(amount, currency) {
    const n = Number(amount) || 0;
    const cur = String(currency || 'BDT').trim().toUpperCase() || 'BDT';
    const numStr = Number.isInteger(n) ? n.toLocaleString('en-US') : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (cur === 'USD') return '$' + numStr;
    return numStr + ' ' + cur;
  }

  function formatHours(num) {
    const n = Number(num) || 0;
    const clean = Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)));
    return clean + (n === 1 ? ' hr' : ' hrs');
  }

  function formatAudienceBadge(aud) {
    const a = String(aud || 'all').toLowerCase();
    if (a === 'sisters' || a === 'female') return { cls: 'tuition-aud-badge--sisters', label: 'Sisters Only' };
    if (a === 'brothers' || a === 'male') return { cls: 'tuition-aud-badge--brothers', label: 'Brothers Only' };
    return { cls: 'tuition-aud-badge--all', label: 'All' };
  }

  function authHeaders(extra) {
    if (typeof window.duburiAuthHeaders === 'function') {
      return window.duburiAuthHeaders(Object.assign({ 'Accept': 'application/json' }, extra || {}));
    }
    const h = Object.assign({ 'Accept': 'application/json' }, extra || {});
    try {
      const sess = getSession();
      const tok = (localStorage.getItem('duburi_worker_session_v81') || '').trim();
      if (tok) {
        h['X-Duburi-Session'] = tok;
        h['Authorization'] = 'Bearer ' + tok;
      }
      if (sess && sess.email) {
        h['X-Duburi-User-Email'] = String(sess.email).trim().toLowerCase();
        h['X-Duburi-User-Role'] = String(sess.role || 'user').trim().toLowerCase();
      }
    } catch (_) {}
    return h;
  }

  async function fetchDirectoryData() {
    let tutors = null;
    let programs = null;
    try {
      const [tRes, pRes] = await Promise.all([
        fetch('/api/tutors', { headers: { 'Accept': 'application/json' } }),
        fetch('/api/tuition-programs', { headers: { 'Accept': 'application/json' } })
      ]);
      if (tRes.ok && (tRes.headers.get('Content-Type') || '').includes('application/json')) {
        const td = await tRes.json();
        if (td && td.ok && Array.isArray(td.tutors)) tutors = td.tutors;
      }
      if (pRes.ok && (pRes.headers.get('Content-Type') || '').includes('application/json')) {
        const pd = await pRes.json();
        if (pd && pd.ok && Array.isArray(pd.tuition_programs)) programs = pd.tuition_programs;
      }
    } catch (_) {}

    if (!Array.isArray(tutors) || !tutors.length) tutors = SEED_PREVIEW_TUTORS.slice();
    if (!Array.isArray(programs)) programs = SEED_PREVIEW_PROGRAMS.slice();
    return { tutors, programs };
  }

  async function fetchSingleTutor(slug) {
    try {
      const res = await fetch('/api/tutors/' + encodeURIComponent(slug), { headers: { 'Accept': 'application/json' } });
      if (res.ok && (res.headers.get('Content-Type') || '').includes('application/json')) {
        const d = await res.json();
        if (d && d.ok && d.tutor) return d.tutor;
      }
    } catch (_) {}
    return null;
  }

  async function initTutorsPage() {
    const dirView = document.getElementById('tutors-directory-view');
    const fpView = document.getElementById('tutor-full-profile-view');
    const tuitionGridEl = document.getElementById('tuition-programs-grid');
    const tuitionCountEl = document.getElementById('tuition-count');
    const tuitionAudHost = document.getElementById('tuition-audience-pills');
    const gridEl = document.getElementById('tutors-grid');
    const countEl = document.getElementById('tutors-count');
    const searchEl = document.getElementById('tutors-search-input');
    const subjHost = document.getElementById('tutors-subject-pills');
    const langHost = document.getElementById('tutors-lang-pills');

    const previewModal = document.getElementById('tutor-preview-modal');
    const videoModal = document.getElementById('tuition-video-modal');
    const enrollModal = document.getElementById('tuition-enroll-modal');

    if (!dirView || !fpView || !gridEl) return;

    [previewModal, videoModal, enrollModal].forEach(function (m) {
      if (m && m.parentElement !== document.body) document.body.appendChild(m);
    });

    let tutors = [];
    let programs = [];
    let activeAud = 'all';
    let activeSubject = 'all';
    let activeLang = 'all';
    let searchQuery = '';
    let previewTutor = null;
    let fullProfileTutor = null;
    let activeFpTab = 'feed';
    let activeEnrollProgram = null;

    function syncModalBodyLock() {
      const anyOpen = [previewModal, videoModal, enrollModal].some(function (m) { return m && !m.hidden; });
      document.documentElement.classList.toggle('has-open-modal', anyOpen);
    }

    /* ---------- MONTHLY TUITION PROGRAM CARD RENDERER ---------- */
    function renderTuitionCardHtml(tp) {
      const aud = formatAudienceBadge(tp.audience);
      const isFlex = tp.schedule_type === 'flexible';
      const fixedDays = Array.isArray(tp.fixed_days) ? tp.fixed_days : [];
      const daysText = isFlex
        ? 'Flexible (Student Chooses)'
        : (fixedDays.length
            ? fixedDays.map(function (d) { return d.slice(0, 3); }).join(', ') + ' (' + fixedDays.length + (fixedDays.length === 1 ? ' day/wk' : ' days/wk') + ')'
            : 'Fixed Weekly Schedule');
      const hrsDay = formatHours(tp.hours_per_day || 1) + ' / day';
      const totalWk = formatHours(tp.total_weekly_hours || 3) + ' / week';

      const seatLimit = Math.max(1, Number(tp.seat_limit) || 10);
      const enrolled = Math.max(0, Number(tp.enrolled_count) || 0);
      const remaining = tp.remaining_seats != null ? Math.max(0, Number(tp.remaining_seats)) : Math.max(0, seatLimit - enrolled);
      const isFull = Boolean(tp.is_full) || remaining <= 0;
      const pct = Math.min(100, Math.round((enrolled / seatLimit) * 100));
      const seatLabel = isFull
        ? (enrolled + ' / ' + seatLimit + ' Seats Filled — Batch Full')
        : (enrolled + ' / ' + seatLimit + ' Seats Filled — ' + remaining + (remaining === 1 ? ' Spot Open' : ' Spots Open'));

      const assigned = Array.isArray(tp.assigned_tutors) ? tp.assigned_tutors : [];
      const hasVideo = Boolean(String(tp.preview_video_url || '').trim());
      const videoKind = (tp.preview_video_type === 'upload' || !extractYouTubeId(tp.preview_video_url))
        ? 'Direct Video'
        : 'YouTube Preview';

      return (
        '<article class="tuition-card' + (isFull ? ' tuition-card--full' : '') + '" data-program-id="' + escHtml(tp.id) + '">' +
          '<div class="tuition-card__top">' +
            '<div class="tuition-card__badges">' +
              '<span class="tuition-aud-badge ' + aud.cls + '">' + escHtml(aud.label) + '</span>' +
              '<span class="tuition-sched-badge">' + (isFlex ? 'Flexible Schedule' : 'Fixed Schedule') + '</span>' +
            '</div>' +
            '<div class="tuition-price-box">' +
              '<span class="tuition-price-box__amt">' + escHtml(formatMoney(tp.monthly_price, tp.currency)) + '</span>' +
              '<span class="tuition-price-box__per">per month</span>' +
            '</div>' +
          '</div>' +

          '<h3 class="tuition-card__title">' + escHtml(tp.title) + '</h3>' +
          (tp.description ? '<p class="tuition-card__desc">' + escHtml(tp.description) + '</p>' : '') +

          (hasVideo
            ? '<button type="button" class="tuition-video-trigger" data-play-tuition-video="' + escHtml(tp.id) + '">' +
                '<span class="tuition-video-trigger__left">' +
                  '<span class="tuition-video-trigger__play">' + PLAY_ICON_SVG + '</span>' +
                  '<span>Watch Preview Video</span>' +
                '</span>' +
                '<span class="tuition-video-trigger__tag">' + escHtml(videoKind) + '</span>' +
              '</button>'
            : '') +

          '<div class="tuition-specs">' +
            '<div class="tuition-spec tuition-spec--wide">' +
              '<span class="tuition-spec__lbl">Weekly Days</span>' +
              '<span class="tuition-spec__val">' + escHtml(daysText) + '</span>' +
            '</div>' +
            '<div class="tuition-spec">' +
              '<span class="tuition-spec__lbl">Hours / Day</span>' +
              '<span class="tuition-spec__val">' + escHtml(hrsDay) + '</span>' +
            '</div>' +
            '<div class="tuition-spec">' +
              '<span class="tuition-spec__lbl">Total Weekly Hours</span>' +
              '<span class="tuition-spec__val">' + escHtml(totalWk) + '</span>' +
            '</div>' +
          '</div>' +

          '<div class="tuition-seats">' +
            '<div class="tuition-seats__row">' +
              '<span>Seat Capacity</span>' +
              '<span class="tuition-seats__status' + (isFull ? ' is-full' : '') + '">' + escHtml(seatLabel) + '</span>' +
            '</div>' +
            '<div class="tuition-seats-bar" aria-hidden="true">' +
              '<div class="tuition-seats-bar__fill' + (isFull ? ' is-full' : '') + '" style="width:' + pct + '%;"></div>' +
            '</div>' +
          '</div>' +

          (assigned.length
            ? '<div class="tuition-teachers">' +
                '<span class="tuition-teachers__lbl">Assigned Teacher' + (assigned.length > 1 ? 's' : '') + '</span>' +
                '<div class="tuition-teachers__list">' +
                  assigned.map(function (tr) {
                    return (
                      '<a href="tutors.html?tutor=' + encodeURIComponent(tr.slug) + '" class="tuition-teacher-chip" data-open-full-tutor="' + escHtml(tr.slug) + '">' +
                        '<span class="tutor-avatar tutor-avatar--xs" aria-hidden="true">' + getIslamicAvatarSvg(tr.gender) + '</span>' +
                        '<span>' + escHtml(tr.display_name) + '</span>' +
                      '</a>'
                    );
                  }).join('') +
                '</div>' +
              '</div>'
            : '') +

          '<div class="tuition-card__foot">' +
            '<button type="button" class="btn btn--coral btn--sm tuition-enroll-btn" data-enroll-tuition="' + escHtml(tp.id) + '"' + (isFull ? ' disabled aria-disabled="true"' : '') + '>' +
              (isFull ? 'Batch Full' : 'Enroll / Join Tuition &rarr;') +
            '</button>' +
          '</div>' +
        '</article>'
      );
    }

    function renderTuitionGrid() {
      if (!tuitionGridEl) return;
      const filtered = programs.filter(function (tp) {
        if (activeAud === 'all') return true;
        return String(tp.audience || 'all').toLowerCase() === activeAud;
      });

      if (tuitionCountEl) {
        tuitionCountEl.textContent = filtered.length + (filtered.length === 1 ? ' Monthly Program' : ' Monthly Programs');
      }

      if (!filtered.length) {
        tuitionGridEl.innerHTML =
          '<div class="tutors-empty">' +
            '<h3>No monthly tuition circles in this audience filter yet</h3>' +
            '<p>Try switching to All Audiences or message Duburi Admin to ask about upcoming cohorts.</p>' +
            '<button type="button" class="tutor-btn-primary" data-reset-tuition-aud="all">Show All Programs</button>' +
          '</div>';
        return;
      }

      tuitionGridEl.innerHTML = filtered.map(renderTuitionCardHtml).join('');
    }

    /* ---------- PERSONAL TUTOR CARDS & FILTERS ---------- */
    function renderFilterPills() {
      const subjectSet = new Set();
      const langSet = new Set();
      tutors.forEach(function (t) {
        (Array.isArray(t.subjects) ? t.subjects : []).forEach(function (s) { if (s) subjectSet.add(s); });
        (Array.isArray(t.languages) ? t.languages : []).forEach(function (l) { if (l) langSet.add(l); });
      });

      if (subjHost) {
        const subjects = ['all'].concat(Array.from(subjectSet));
        subjHost.innerHTML = subjects.map(function (s) {
          const isAct = activeSubject === s;
          return '<button type="button" class="tutor-filter-pill' + (isAct ? ' is-active' : '') + '" data-tutor-subj="' + escHtml(s) + '" aria-pressed="' + isAct + '">' +
            (s === 'all' ? 'All Subjects' : escHtml(s)) +
          '</button>';
        }).join('');
      }

      if (langHost) {
        const langs = Array.from(langSet);
        if (langs.length > 1) {
          langHost.hidden = false;
          langHost.innerHTML = ['all'].concat(langs).map(function (l) {
            const isAct = activeLang === l;
            return '<button type="button" class="tutor-filter-pill' + (isAct ? ' is-active' : '') + '" data-tutor-lang="' + escHtml(l) + '" aria-pressed="' + isAct + '">' +
              (l === 'all' ? 'All Languages' : escHtml(l)) +
            '</button>';
          }).join('');
        } else {
          langHost.hidden = true;
          langHost.innerHTML = '';
        }
      }
    }

    function getTutorCounts(t) {
      const tpCnt = Number(t.tuition_programs_count != null ? t.tuition_programs_count : (t.tuition_programs ? t.tuition_programs.length : 0));
      const cCnt = Number(t.courses_count != null ? t.courses_count : (t.courses ? t.courses.length : 0));
      const wCnt = Number(t.writings_count != null ? t.writings_count : (t.writings ? t.writings.length : 0));
      const bCnt = Number(t.books_count != null ? t.books_count : (t.books ? t.books.length : 0));
      return { tpCnt: tpCnt, cCnt: cCnt, wCnt: wCnt, bCnt: bCnt };
    }

    function renderTutorCardHtml(t) {
      const subjects = Array.isArray(t.subjects) ? t.subjects : [];
      const langs = Array.isArray(t.languages) ? t.languages : [];
      const cnt = getTutorCounts(t);
      const credPreview = splitLines(t.qualifications).join(' · ') || 'Vetted Duburi Teacher & Mentor';
      const genderLabel = String(t.gender || '').toLowerCase() === 'male' ? 'Brothers Mentor' : 'Sisters Mentor';

      return (
        '<article class="tutor-card" data-preview-tutor="' + escHtml(t.slug) + '" tabindex="0" role="button" aria-label="Preview profile of ' + escHtml(t.display_name) + '">' +
          '<div class="tutor-card__top">' +
            '<div class="tutor-avatar tutor-avatar--md" aria-hidden="true">' + getIslamicAvatarSvg(t.gender) + '</div>' +
            '<div class="tutor-card__status-col">' +
              '<span class="tutor-status-pill"><span class="tutor-status-pill__dot" aria-hidden="true"></span>' + escHtml(genderLabel) + '</span>' +
              (langs.length ? '<span class="tutor-lang-mini">' + escHtml(langs.join(' · ')) + '</span>' : '') +
            '</div>' +
          '</div>' +

          '<div class="tutor-card__ident">' +
            '<h3 class="tutor-card__name">' + escHtml(t.display_name) + '</h3>' +
            (t.headline ? '<p class="tutor-card__headline">' + escHtml(t.headline) + '</p>' : '') +
          '</div>' +

          '<div class="tutor-card__cred">' + escHtml(credPreview) + '</div>' +

          (subjects.length
            ? '<div class="tutor-card__subjects">' +
                subjects.slice(0, 4).map(function (s) {
                  return '<span class="tutor-subj-chip">' + escHtml(s) + '</span>';
                }).join('') +
              '</div>'
            : '') +

          '<div class="tutor-card__counts">' +
            '<span class="tutor-work-pill' + (cnt.tpCnt ? '' : ' tutor-work-pill--muted') + '">' + CAL_ICON_SVG + '<span>' + cnt.tpCnt + (cnt.tpCnt === 1 ? ' Tuition' : ' Tuitions') + '</span></span>' +
            '<span class="tutor-work-pill' + (cnt.cCnt ? '' : ' tutor-work-pill--muted') + '">' + CAP_ICON_SVG + '<span>' + cnt.cCnt + (cnt.cCnt === 1 ? ' Course' : ' Courses') + '</span></span>' +
            '<span class="tutor-work-pill' + (cnt.wCnt ? '' : ' tutor-work-pill--muted') + '">' + PEN_ICON_SVG + '<span>' + cnt.wCnt + (cnt.wCnt === 1 ? ' Writing' : ' Writings') + '</span></span>' +
          '</div>' +

          '<div class="tutor-card__foot">' +
            '<button type="button" class="tutor-btn-secondary" data-preview-tutor-btn="' + escHtml(t.slug) + '">Quick Preview</button>' +
            '<a href="tutors.html?tutor=' + encodeURIComponent(t.slug) + '" class="tutor-btn-primary" data-open-full-tutor="' + escHtml(t.slug) + '">View Full Profile &rarr;</a>' +
          '</div>' +
        '</article>'
      );
    }

    function renderTutorsGrid() {
      const q = searchQuery.trim().toLowerCase();
      const filtered = tutors.filter(function (t) {
        if (activeSubject !== 'all') {
          const subs = Array.isArray(t.subjects) ? t.subjects : [];
          if (!subs.some(function (s) { return s.toLowerCase() === activeSubject.toLowerCase(); })) return false;
        }
        if (activeLang !== 'all') {
          const ls = Array.isArray(t.languages) ? t.languages : [];
          if (!ls.some(function (l) { return l.toLowerCase() === activeLang.toLowerCase(); })) return false;
        }
        if (q) {
          const hay = [
            t.display_name, t.headline, t.qualifications, t.bio,
            (t.subjects || []).join(' '), (t.languages || []).join(' ')
          ].join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      if (countEl) {
        countEl.textContent = filtered.length + (filtered.length === 1 ? ' Personal Tutor' : ' Personal Tutors');
      }

      if (!filtered.length) {
        gridEl.innerHTML =
          '<div class="tutors-empty">' +
            '<h3>' + (tutors.length ? 'No matching tutors found' : 'Personal Tutors directory is opening soon') + '</h3>' +
            '<p>' + (tutors.length
              ? 'Try clearing your search or selecting All Subjects to view every available Duburi teacher.'
              : 'Our scholars are finalizing their mentorship profiles. Reach out to Duburi Admin for guidance.') + '</p>' +
            (tutors.length
              ? '<button type="button" class="tutor-btn-primary" id="tutors-reset-filters">Reset Filters</button>'
              : '<a href="messages.html" class="btn btn--coral btn--sm">Open Admin Message Box &rarr;</a>') +
          '</div>';
        return;
      }

      gridEl.innerHTML = filtered.map(renderTutorCardHtml).join('');
    }

    /* ---------- SHORT PREVIEW MODAL ON /tutors ---------- */
    function openPreviewModal(slug) {
      if (!previewModal) return;
      const found = tutors.find(function (t) { return t.slug === slug || t.id === slug; });
      if (!found) return;
      previewTutor = found;

      const avEl = document.getElementById('tp-avatar');
      const nameEl = document.getElementById('tp-name');
      const headEl = document.getElementById('tp-headline');
      const langsEl = document.getElementById('tp-langs-badge');
      const countsEl = document.getElementById('tp-counts-strip');
      const bioEl = document.getElementById('tp-bio');
      const credWrap = document.getElementById('tp-cred-wrap');
      const credList = document.getElementById('tp-cred-list');
      const subjWrap = document.getElementById('tp-subjects-wrap');
      const subjEl = document.getElementById('tp-subjects');

      const cnt = getTutorCounts(found);
      const langs = Array.isArray(found.languages) ? found.languages : [];
      const subjects = Array.isArray(found.subjects) ? found.subjects : [];
      const creds = splitLines(found.qualifications);

      if (avEl) avEl.innerHTML = getIslamicAvatarSvg(found.gender);
      if (nameEl) nameEl.textContent = found.display_name || 'Duburi Tutor';
      if (headEl) headEl.textContent = found.headline || '';
      if (langsEl) {
        langsEl.textContent = langs.join(' · ');
        langsEl.hidden = !langs.length;
      }
      if (countsEl) {
        countsEl.innerHTML =
          '<div class="tp-count-box"><span class="tp-count-box__num">' + cnt.tpCnt + '</span><span class="tp-count-box__lbl">Monthly Tuition</span></div>' +
          '<div class="tp-count-box"><span class="tp-count-box__num">' + cnt.cCnt + '</span><span class="tp-count-box__lbl">Courses</span></div>' +
          '<div class="tp-count-box"><span class="tp-count-box__num">' + (cnt.wCnt + cnt.bCnt) + '</span><span class="tp-count-box__lbl">Writings &amp; Books</span></div>';
      }
      if (bioEl) {
        const rawBio = String(found.bio || '').trim();
        const snap = rawBio.length > 300 ? (rawBio.slice(0, 297).trim() + '...') : rawBio;
        bioEl.innerHTML = snap
          ? '<p>' + escHtml(snap).replace(/\n+/g, '<br><br>') + '</p>'
          : '<p>Dedicated Duburi scholar guiding structured, unhurried Islamic study.</p>';
      }
      if (credWrap && credList) {
        credWrap.hidden = !creds.length;
        credList.innerHTML = creds.slice(0, 4).map(function (c) { return '<li>' + escHtml(c) + '</li>'; }).join('');
      }
      if (subjWrap && subjEl) {
        subjWrap.hidden = !subjects.length;
        subjEl.innerHTML = subjects.map(function (s) { return '<span class="tutor-subj-chip">' + escHtml(s) + '</span>'; }).join('');
      }

      previewModal.classList.remove('is-closing');
      previewModal.hidden = false;
      syncModalBodyLock();
      const closeBtn = document.getElementById('tp-close-btn');
      if (closeBtn) closeBtn.focus();
    }

    function closePreviewModal() {
      if (!previewModal || previewModal.hidden) return;
      previewModal.classList.add('is-closing');
      setTimeout(function () {
        previewModal.hidden = true;
        previewModal.classList.remove('is-closing');
        syncModalBodyLock();
      }, 170);
      previewTutor = null;
    }

    /* ---------- FULL PUBLIC TUTOR PROFILE VIEW (?tutor=<slug>) ---------- */
    function switchFullProfileTab(tabKey) {
      activeFpTab = tabKey === 'about' ? 'about' : 'feed';
      fpView.querySelectorAll('[data-fp-tab]').forEach(function (btn) {
        const on = btn.getAttribute('data-fp-tab') === activeFpTab;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-selected', String(on));
      });
      const feedPanel = document.getElementById('fp-panel-feed');
      const aboutPanel = document.getElementById('fp-panel-about');
      if (feedPanel) feedPanel.hidden = (activeFpTab !== 'feed');
      if (aboutPanel) aboutPanel.hidden = (activeFpTab !== 'about');
    }

    function renderFullProfile(t) {
      fullProfileTutor = t;
      const avEl = document.getElementById('fp-avatar');
      const nameEl = document.getElementById('fp-name');
      const headEl = document.getElementById('fp-headline');
      const genderBadge = document.getElementById('fp-gender-badge');
      const langsBadge = document.getElementById('fp-langs-badge');
      const subjEl = document.getElementById('fp-subjects');
      const statsEl = document.getElementById('fp-stats-row');
      const noticeSlot = document.getElementById('fp-notice-slot');
      const feedCountEl = document.getElementById('fp-feed-count');
      const feedPanel = document.getElementById('fp-panel-feed');
      const aboutPanel = document.getElementById('fp-panel-about');

      const subjects = Array.isArray(t.subjects) ? t.subjects : [];
      const langs = Array.isArray(t.languages) ? t.languages : [];
      const tPrograms = Array.isArray(t.tuition_programs) && t.tuition_programs.length
        ? t.tuition_programs
        : programs.filter(function (tp) {
            return (tp.assigned_tutors || []).some(function (at) { return at.id === t.id || at.slug === t.slug; }) ||
              (tp.assigned_tutor_ids || []).includes(t.id) || (tp.assigned_tutor_ids || []).includes(t.slug);
          });
      const tCourses = Array.isArray(t.courses) ? t.courses : [];
      const tWritings = Array.isArray(t.writings) ? t.writings : [];
      const tBooks = Array.isArray(t.books) ? t.books : [];
      const totalFeed = tPrograms.length + tCourses.length + tWritings.length + tBooks.length;

      document.title = (t.display_name || 'Personal Tutor') + ' — Duburi Mentorship';

      if (avEl) avEl.innerHTML = getIslamicAvatarSvg(t.gender);
      if (nameEl) nameEl.textContent = t.display_name || 'Duburi Tutor';
      if (headEl) headEl.textContent = t.headline || '';
      if (genderBadge) {
        genderBadge.textContent = String(t.gender || '').toLowerCase() === 'male' ? 'Brothers Scholar' : 'Sisters Scholar';
      }
      if (langsBadge) {
        langsBadge.textContent = langs.join(' · ');
        langsBadge.hidden = !langs.length;
      }
      if (subjEl) {
        subjEl.innerHTML = subjects.map(function (s) { return '<span class="tutor-subj-chip">' + escHtml(s) + '</span>'; }).join('');
      }
      if (statsEl) {
        statsEl.innerHTML =
          '<span class="tutor-work-pill">' + CAL_ICON_SVG + '<span>' + tPrograms.length + (tPrograms.length === 1 ? ' Monthly Tuition' : ' Monthly Tuitions') + '</span></span>' +
          '<span class="tutor-work-pill">' + CAP_ICON_SVG + '<span>' + tCourses.length + (tCourses.length === 1 ? ' Course' : ' Courses') + '</span></span>' +
          '<span class="tutor-work-pill">' + PEN_ICON_SVG + '<span>' + tWritings.length + (tWritings.length === 1 ? ' Writing' : ' Writings') + '</span></span>' +
          (tBooks.length ? '<span class="tutor-work-pill">' + BOOK_ICON_SVG + '<span>' + tBooks.length + (tBooks.length === 1 ? ' Book' : ' Books') + '</span></span>' : '');
      }
      if (noticeSlot) {
        if (t.class_notice) {
          noticeSlot.hidden = false;
          noticeSlot.innerHTML =
            '<div class="tm-notice-box">' +
              '<div class="tm-notice-box__head">' +
                '<span class="tm-notice-box__title"><span class="tutor-glass-badge__dot" aria-hidden="true"></span>Class Announcement</span>' +
                (t.notice_updated_at ? '<span class="tm-notice-box__time">Updated ' + escHtml(formatShortDate(t.notice_updated_at)) + '</span>' : '') +
              '</div>' +
              '<p class="tm-notice-box__text">' + escHtml(t.class_notice).replace(/\n/g, '<br>') + '</p>' +
            '</div>';
        } else {
          noticeSlot.hidden = true;
          noticeSlot.innerHTML = '';
        }
      }
      if (feedCountEl) feedCountEl.textContent = String(totalFeed);

      /* Tab 1: Feed (All Together — Monthly Tuition Programs, Courses, Published Writings & Books) */
      if (feedPanel) {
        const blocks = [];

        if (tPrograms.length) {
          blocks.push(
            '<div class="tutor-fp-group">' +
              '<div class="tutor-fp-group__head">' +
                '<h2 class="tutor-fp-group__title">Monthly Tuition Programs</h2>' +
                '<span class="tutor-fp-group__count">' + tPrograms.length + '</span>' +
              '</div>' +
              '<div class="tuition-grid">' + tPrograms.map(renderTuitionCardHtml).join('') + '</div>' +
            '</div>'
          );
        }

        if (tCourses.length) {
          blocks.push(
            '<div class="tutor-fp-group">' +
              '<div class="tutor-fp-group__head">' +
                '<h2 class="tutor-fp-group__title">Assigned Courses</h2>' +
                '<span class="tutor-fp-group__count">' + tCourses.length + '</span>' +
              '</div>' +
              '<div class="tm-works-grid">' +
                tCourses.map(function (c) {
                  return (
                    '<a href="course.html?slug=' + encodeURIComponent(c.slug) + '" class="tm-work-card">' +
                      '<div class="tm-work-card__top">' +
                        '<span class="tm-work-card__tag">' + escHtml(c.badge_label || 'Course') + '</span>' +
                        '<span class="tm-work-card__meta">' + (c.access_type === 'premium' ? escHtml(c.price || 'Premium') : 'Free') + '</span>' +
                      '</div>' +
                      '<h3 class="tm-work-card__title">' + escHtml(c.title) + '</h3>' +
                      (c.episodes_label ? '<p class="tm-work-card__sub">' + escHtml(c.episodes_label) + (c.duration ? (' · ' + escHtml(c.duration)) : '') + '</p>' : '') +
                      '<span class="tm-work-card__cta">View Course &rarr;</span>' +
                    '</a>'
                  );
                }).join('') +
              '</div>' +
            '</div>'
          );
        }

        if (tWritings.length) {
          blocks.push(
            '<div class="tutor-fp-group">' +
              '<div class="tutor-fp-group__head">' +
                '<h2 class="tutor-fp-group__title">Published Writings</h2>' +
                '<span class="tutor-fp-group__count">' + tWritings.length + '</span>' +
              '</div>' +
              '<div class="tm-works-grid">' +
                tWritings.map(function (w) {
                  return (
                    '<a href="writing.html?slug=' + encodeURIComponent(w.slug) + '" class="tm-work-card">' +
                      '<div class="tm-work-card__top">' +
                        '<span class="tm-work-card__tag">' + escHtml(w.category || 'Writing') + '</span>' +
                        (w.published_at ? '<span class="tm-work-card__meta">' + escHtml(formatShortDate(w.published_at)) + '</span>' : '') +
                      '</div>' +
                      '<h3 class="tm-work-card__title">' + escHtml(w.title) + '</h3>' +
                      (w.bn_subtitle ? '<p class="tm-work-card__sub">' + escHtml(w.bn_subtitle) + '</p>' : (w.excerpt ? '<p class="tm-work-card__sub">' + escHtml(w.excerpt.slice(0, 120)) + '</p>' : '')) +
                      '<span class="tm-work-card__cta">Read Writing &rarr;</span>' +
                    '</a>'
                  );
                }).join('') +
              '</div>' +
            '</div>'
          );
        }

        if (tBooks.length) {
          blocks.push(
            '<div class="tutor-fp-group">' +
              '<div class="tutor-fp-group__head">' +
                '<h2 class="tutor-fp-group__title">Published Books</h2>' +
                '<span class="tutor-fp-group__count">' + tBooks.length + '</span>' +
              '</div>' +
              '<div class="tm-works-grid">' +
                tBooks.map(function (b) {
                  const title = b.title_en || b.title_bn || 'Duburi Book';
                  return (
                    '<a href="book.html?slug=' + encodeURIComponent(b.slug) + '" class="tm-work-card">' +
                      '<div class="tm-work-card__top">' +
                        '<span class="tm-work-card__tag">' + escHtml(b.category || 'Book') + '</span>' +
                        '<span class="tm-work-card__meta">' + (b.access_type === 'premium' ? escHtml(b.price || 'Premium') : 'Free') + '</span>' +
                      '</div>' +
                      '<h3 class="tm-work-card__title">' + escHtml(title) + '</h3>' +
                      (b.title_en && b.title_bn && b.title_bn !== b.title_en ? '<p class="tm-work-card__sub">' + escHtml(b.title_bn) + '</p>' : '') +
                      '<span class="tm-work-card__cta">Open Book &rarr;</span>' +
                    '</a>'
                  );
                }).join('') +
              '</div>' +
            '</div>'
          );
        }

        feedPanel.innerHTML = blocks.length
          ? '<div class="tutor-fp-feed-stack">' + blocks.join('') + '</div>'
          : '<div class="tm-empty-note">No monthly tuition programs, courses, or published writings are linked to this tutor yet.</div>';
      }

      /* Tab 2: About & Qualifications */
      if (aboutPanel) {
        const bioParas = String(t.bio || '').trim()
          ? String(t.bio).replace(/\r\n/g, '\n').split(/\n{2,}/).map(function (p) {
              return '<p>' + escHtml(p.trim()).replace(/\n/g, '<br>') + '</p>';
            }).join('')
          : '<p>Dedicated Duburi mentor supporting calm, consistent Islamic study.</p>';
        const credLines = splitLines(t.qualifications);
        aboutPanel.innerHTML =
          '<div class="tutor-fp-about-card">' +
            '<div class="tm-section">' +
              '<span class="tm-section__kicker">Full Biography</span>' +
              '<div class="tm-prose">' + bioParas + '</div>' +
            '</div>' +
            (credLines.length
              ? '<div class="tm-section">' +
                  '<span class="tm-section__kicker">Academic &amp; Teaching Credentials</span>' +
                  '<ul class="tm-cred-list">' +
                    credLines.map(function (ln) { return '<li>' + escHtml(ln) + '</li>'; }).join('') +
                  '</ul>' +
                '</div>'
              : '') +
            '<div class="tm-meta-grid">' +
              '<div class="tm-section">' +
                '<span class="tm-section__kicker">Subjects Taught</span>' +
                (subjects.length
                  ? '<div class="tutor-card__subjects">' + subjects.map(function (s) { return '<span class="tutor-subj-chip">' + escHtml(s) + '</span>'; }).join('') + '</div>'
                  : '<p style="margin:0;color:var(--tutor-muted);font-size:.9rem;">Personal Islamic Mentorship</p>') +
              '</div>' +
              '<div class="tm-section">' +
                '<span class="tm-section__kicker">Languages</span>' +
                (langs.length
                  ? '<div class="tutor-card__subjects">' + langs.map(function (l) { return '<span class="tutor-subj-chip">' + escHtml(l) + '</span>'; }).join('') + '</div>'
                  : '<p style="margin:0;color:var(--tutor-muted);font-size:.9rem;">Bengali &amp; English</p>') +
              '</div>' +
            '</div>' +
          '</div>';
      }
    }

    async function openFullTutorProfile(slug, pushHistory) {
      closePreviewModal();
      let found = tutors.find(function (t) { return t.slug === slug || t.id === slug; });
      if (!found) {
        found = await fetchSingleTutor(slug);
      }
      if (!found) {
        showToast('Tutor profile not found or unavailable.', true);
        showDirectoryView(false);
        return;
      }

      dirView.hidden = true;
      fpView.hidden = false;
      renderFullProfile(found);
      switchFullProfileTab('feed');

      if (pushHistory !== false) {
        try {
          const u = new URL(window.location.href);
          u.searchParams.set('tutor', found.slug);
          u.searchParams.delete('enroll');
          window.history.pushState({ tutor: found.slug }, '', u.toString());
        } catch (_) {}
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });

      // Refresh full catalog counts from /api/tutors/:slug in background for live accuracy
      const fresh = await fetchSingleTutor(found.slug);
      if (fresh && fullProfileTutor && fullProfileTutor.slug === fresh.slug) {
        renderFullProfile(fresh);
        switchFullProfileTab(activeFpTab);
      }
    }

    function showDirectoryView(pushHistory) {
      fpView.hidden = true;
      dirView.hidden = false;
      fullProfileTutor = null;
      document.title = 'Personal Tutors & Monthly Tuition — Duburi Mentorship';
      if (pushHistory !== false) {
        try {
          const u = new URL(window.location.href);
          u.searchParams.delete('tutor');
          window.history.pushState({}, '', u.toString());
        } catch (_) {}
      }
    }

    /* ---------- PREVIEW VIDEO MODAL (YouTube + Direct Uploaded <video>) ---------- */
    function openVideoModal(programId) {
      if (!videoModal) return;
      const tp = findProgram(programId);
      if (!tp || !tp.preview_video_url) return;

      const titleEl = document.getElementById('tv-title');
      const slotEl = document.getElementById('tv-player-slot');
      if (titleEl) titleEl.textContent = tp.title + ' — Preview';

      const ytId = extractYouTubeId(tp.preview_video_url);
      if (slotEl) {
        if (tp.preview_video_type !== 'upload' && ytId) {
          slotEl.innerHTML =
            '<iframe src="https://www.youtube-nocookie.com/embed/' + escHtml(ytId) + '?rel=0&autoplay=1" title="' + escHtml(tp.title) + ' preview video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>';
        } else {
          slotEl.innerHTML =
            '<video controls playsinline autoplay preload="metadata" src="' + escHtml(tp.preview_video_url) + '">Your browser does not support video playback.</video>';
        }
      }

      videoModal.classList.remove('is-closing');
      videoModal.hidden = false;
      syncModalBodyLock();
      const closeBtn = document.getElementById('tv-close-btn');
      if (closeBtn) closeBtn.focus();
    }

    function closeVideoModal() {
      if (!videoModal || videoModal.hidden) return;
      const slotEl = document.getElementById('tv-player-slot');
      if (slotEl) slotEl.innerHTML = '';
      videoModal.classList.add('is-closing');
      setTimeout(function () {
        videoModal.hidden = true;
        videoModal.classList.remove('is-closing');
        syncModalBodyLock();
      }, 170);
    }

    /* ---------- MONTHLY TUITION ENROLLMENT MODAL -> ADMIN MESSAGE BOX ---------- */
    function findProgram(idOrSlug) {
      let found = programs.find(function (p) { return p.id === idOrSlug || p.slug === idOrSlug; });
      if (!found && fullProfileTutor && Array.isArray(fullProfileTutor.tuition_programs)) {
        found = fullProfileTutor.tuition_programs.find(function (p) { return p.id === idOrSlug || p.slug === idOrSlug; });
      }
      return found || null;
    }

    function updateEnrollTotal() {
      if (!activeEnrollProgram) return;
      const monthsEl = document.getElementById('te-months');
      const totalEl = document.getElementById('te-total-display');
      const months = Math.max(1, parseInt(monthsEl ? monthsEl.value : '1', 10) || 1);
      const total = (Number(activeEnrollProgram.monthly_price) || 0) * months;
      if (totalEl) totalEl.textContent = formatMoney(total, activeEnrollProgram.currency);
    }

    function openEnrollModal(idOrSlug, savedDraft) {
      if (!enrollModal) return;
      const tp = findProgram(idOrSlug);
      if (!tp) return;
      const remaining = tp.remaining_seats != null ? Number(tp.remaining_seats) : Math.max(0, (Number(tp.seat_limit) || 10) - (Number(tp.enrolled_count) || 0));
      if (tp.is_full || remaining <= 0) {
        showToast('This monthly tuition batch is currently full.', true);
        return;
      }

      activeEnrollProgram = tp;
      const titleEl = document.getElementById('te-title');
      const subEl = document.getElementById('te-subtitle');
      const sumEl = document.getElementById('te-summary-box');
      const schedEl = document.getElementById('te-schedule-section');
      const monthsEl = document.getElementById('te-months');
      const noteEl = document.getElementById('te-note');
      const authNotice = document.getElementById('te-auth-notice');
      const submitBtn = document.getElementById('te-submit-btn');

      const aud = formatAudienceBadge(tp.audience);
      const isFlex = tp.schedule_type === 'flexible';
      const fixedDays = Array.isArray(tp.fixed_days) ? tp.fixed_days : [];
      const sess = getSession();

      if (titleEl) titleEl.textContent = tp.title;
      if (subEl) subEl.textContent = aud.label + ' · ' + formatHours(tp.hours_per_day || 1) + '/day · ' + formatHours(tp.total_weekly_hours || 3) + '/week';

      if (sumEl) {
        const teachers = (tp.assigned_tutors || []).map(function (tr) { return tr.display_name; }).join(', ') || 'Duburi Personal Tutor';
        sumEl.innerHTML =
          '<div class="te-summary-box__row"><span>Monthly Tuition Fee</span><strong class="te-summary-box__price">' + escHtml(formatMoney(tp.monthly_price, tp.currency)) + ' / mo</strong></div>' +
          '<div class="te-summary-box__row"><span>Assigned Teacher(s)</span><strong>' + escHtml(teachers) + '</strong></div>' +
          '<div class="te-summary-box__row"><span>Open Seats</span><strong>' + remaining + ' of ' + (Number(tp.seat_limit) || 10) + ' open</strong></div>';
      }

      if (schedEl) {
        if (isFlex) {
          const preDays = (savedDraft && Array.isArray(savedDraft.days)) ? savedDraft.days : ['Saturday', 'Monday', 'Wednesday'];
          const preSlot = (savedDraft && savedDraft.preferred_time) ? savedDraft.preferred_time : 'Evening (BDT)';
          schedEl.innerHTML =
            '<span class="tm-section__kicker">Pick Your Preferred Weekly Days (Flexible)</span>' +
            '<div class="te-weekday-grid" id="te-weekday-grid">' +
              WEEKDAYS.map(function (day) {
                const picked = preDays.includes(day);
                return '<label class="te-day-chip' + (picked ? ' is-picked' : '') + '">' +
                  '<input type="checkbox" name="flex_days" value="' + escHtml(day) + '"' + (picked ? ' checked' : '') + '>' +
                  '<span>' + escHtml(day.slice(0, 3)) + '</span>' +
                '</label>';
              }).join('') +
            '</div>' +
            '<div class="field te-time-select">' +
              '<label for="te-pref-time">Preferred Class Time</label>' +
              '<select id="te-pref-time" name="preferred_time">' +
                ['Morning (BDT)', 'Afternoon (BDT)', 'Evening (BDT)', 'Night (BDT)', 'Flexible / Discuss with Admin'].map(function (slot) {
                  return '<option value="' + escHtml(slot) + '"' + (preSlot === slot ? ' selected' : '') + '>' + escHtml(slot) + '</option>';
                }).join('') +
              '</select>' +
            '</div>';
        } else {
          schedEl.innerHTML =
            '<span class="tm-section__kicker">Fixed Weekly Schedule</span>' +
            '<div class="te-summary-box" style="margin-top:.15rem;">' +
              '<div class="te-summary-box__row"><span>Days</span><strong>' + escHtml(fixedDays.length ? fixedDays.join(', ') : 'Fixed Weekly Cohort') + '</strong></div>' +
              '<div class="te-summary-box__row"><span>Weekly Commitment</span><strong>' + escHtml(formatHours(tp.hours_per_day || 1)) + '/day · ' + escHtml(formatHours(tp.total_weekly_hours || 3)) + '/week</strong></div>' +
            '</div>';
        }
      }

      if (monthsEl) monthsEl.value = String((savedDraft && savedDraft.months) || 1);
      if (noteEl) noteEl.value = (savedDraft && savedDraft.payment_note) ? savedDraft.payment_note : '';
      updateEnrollTotal();

      if (authNotice) authNotice.hidden = Boolean(sess);
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = sess ? 'Submit & Open Admin Message Box →' : 'Sign In to Enroll →';
      }

      enrollModal.classList.remove('is-closing');
      enrollModal.hidden = false;
      syncModalBodyLock();
    }

    function closeEnrollModal() {
      if (!enrollModal || enrollModal.hidden) return;
      enrollModal.classList.add('is-closing');
      setTimeout(function () {
        enrollModal.hidden = true;
        enrollModal.classList.remove('is-closing');
        syncModalBodyLock();
      }, 170);
      activeEnrollProgram = null;
    }

    async function handleEnrollSubmit(e) {
      e.preventDefault();
      if (!activeEnrollProgram) return;

      const tp = activeEnrollProgram;
      const isFlex = tp.schedule_type === 'flexible';
      const months = Math.min(12, Math.max(1, parseInt(document.getElementById('te-months')?.value || '1', 10) || 1));
      const paymentNote = String(document.getElementById('te-note')?.value || '').trim();

      let selectedSchedule = { type: tp.schedule_type };
      if (isFlex) {
        const pickedDays = Array.from(enrollModal.querySelectorAll('input[name="flex_days"]:checked')).map(function (cb) { return cb.value; });
        if (!pickedDays.length) {
          showToast('Please pick at least one preferred day of the week.', true);
          return;
        }
        selectedSchedule = {
          type: 'flexible',
          days: pickedDays,
          preferred_time: String(document.getElementById('te-pref-time')?.value || 'Evening (BDT)')
        };
      } else {
        selectedSchedule = {
          type: 'fixed',
          days: Array.isArray(tp.fixed_days) ? tp.fixed_days : [],
          hours_per_day: tp.hours_per_day,
          total_weekly_hours: tp.total_weekly_hours
        };
      }

      const sess = getSession();
      if (!sess) {
        try {
          sessionStorage.setItem(PENDING_ENROLL_KEY, JSON.stringify({
            program_slug: tp.slug,
            months: months,
            days: selectedSchedule.days || [],
            preferred_time: selectedSchedule.preferred_time || '',
            payment_note: paymentNote
          }));
        } catch (_) {}
        window.location.href = 'account.html?redirect=' + encodeURIComponent('tutors.html?enroll=' + tp.slug);
        return;
      }

      const submitBtn = document.getElementById('te-submit-btn');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending to Admin Message Box...';
      }

      try {
        if (typeof window.duburiSyncWorkerSession === 'function') {
          await window.duburiSyncWorkerSession();
        }
        const res = await fetch('/api/student/tuition/request', {
          method: 'POST',
          credentials: 'include',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            program_id: tp.id,
            program_slug: tp.slug,
            action: 'enroll',
            months: months,
            selected_schedule: selectedSchedule,
            payment_note: paymentNote
          })
        });
        const data = await res.json().catch(function () { return null; });
        if (!res.ok || !data || !data.ok) {
          throw new Error((data && data.error) || 'Could not submit tuition enrollment request.');
        }

        try { sessionStorage.removeItem(PENDING_ENROLL_KEY); } catch (_) {}
        showToast('Tuition enrollment sent! Opening Admin Message Box...');
        window.location.href = 'messages.html?tuition_sent=1';
      } catch (err) {
        showToast(err.message || 'Could not submit enrollment request.', true);
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Submit & Open Admin Message Box →';
        }
      }
    }

    /* ---------- EVENT LISTENERS ---------- */
    if (tuitionAudHost) {
      tuitionAudHost.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-tuition-aud]');
        if (!btn) return;
        activeAud = btn.getAttribute('data-tuition-aud') || 'all';
        tuitionAudHost.querySelectorAll('[data-tuition-aud]').forEach(function (b) {
          const on = b.getAttribute('data-tuition-aud') === activeAud;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        renderTuitionGrid();
      });
    }

    if (searchEl) {
      searchEl.addEventListener('input', function () {
        searchQuery = searchEl.value || '';
        renderTutorsGrid();
      });
    }

    if (subjHost) {
      subjHost.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-tutor-subj]');
        if (!btn) return;
        activeSubject = btn.getAttribute('data-tutor-subj') || 'all';
        renderFilterPills();
        renderTutorsGrid();
      });
    }

    if (langHost) {
      langHost.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-tutor-lang]');
        if (!btn) return;
        activeLang = btn.getAttribute('data-tutor-lang') || 'all';
        renderFilterPills();
        renderTutorsGrid();
      });
    }

    document.addEventListener('click', function (e) {
      const resetAudBtn = e.target.closest('[data-reset-tuition-aud]');
      if (resetAudBtn) {
        activeAud = 'all';
        if (tuitionAudHost) {
          tuitionAudHost.querySelectorAll('[data-tuition-aud]').forEach(function (b) {
            const on = b.getAttribute('data-tuition-aud') === 'all';
            b.classList.toggle('is-active', on);
            b.setAttribute('aria-pressed', String(on));
          });
        }
        renderTuitionGrid();
        return;
      }

      if (e.target.closest('#tutors-reset-filters')) {
        activeSubject = 'all';
        activeLang = 'all';
        searchQuery = '';
        if (searchEl) searchEl.value = '';
        renderFilterPills();
        renderTutorsGrid();
        return;
      }

      const fullLink = e.target.closest('[data-open-full-tutor]');
      if (fullLink) {
        e.preventDefault();
        e.stopPropagation();
        openFullTutorProfile(fullLink.getAttribute('data-open-full-tutor'), true);
        return;
      }

      const videoBtn = e.target.closest('[data-play-tuition-video]');
      if (videoBtn) {
        e.preventDefault();
        openVideoModal(videoBtn.getAttribute('data-play-tuition-video'));
        return;
      }

      const enrollBtn = e.target.closest('[data-enroll-tuition]');
      if (enrollBtn && !enrollBtn.disabled) {
        e.preventDefault();
        openEnrollModal(enrollBtn.getAttribute('data-enroll-tuition'), null);
        return;
      }

      const prevBtn = e.target.closest('[data-preview-tutor-btn]');
      if (prevBtn) {
        e.preventDefault();
        e.stopPropagation();
        openPreviewModal(prevBtn.getAttribute('data-preview-tutor-btn'));
        return;
      }

      const cardEl = e.target.closest('[data-preview-tutor]');
      if (cardEl && !e.target.closest('a,button')) {
        openPreviewModal(cardEl.getAttribute('data-preview-tutor'));
      }
    });

    gridEl.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const cardEl = e.target.closest('[data-preview-tutor]');
      if (!cardEl || e.target.closest('a,button')) return;
      e.preventDefault();
      openPreviewModal(cardEl.getAttribute('data-preview-tutor'));
    });

    /* Full Profile Controls */
    document.getElementById('fp-back-btn')?.addEventListener('click', function () {
      showDirectoryView(true);
    });

    document.getElementById('fp-copy-link-btn')?.addEventListener('click', function () {
      if (!fullProfileTutor) return;
      const shareUrl = window.location.origin + window.location.pathname + '?tutor=' + encodeURIComponent(fullProfileTutor.slug);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareUrl).then(function () { showToast('Tutor profile link copied!'); }).catch(function () {});
      }
    });

    fpView.addEventListener('click', function (e) {
      const tabBtn = e.target.closest('[data-fp-tab]');
      if (tabBtn) switchFullProfileTab(tabBtn.getAttribute('data-fp-tab'));
    });

    /* Preview Modal Controls */
    if (previewModal) {
      previewModal.addEventListener('click', function (e) {
        if (e.target === previewModal || e.target.closest('#tp-close-btn')) {
          closePreviewModal();
          return;
        }
        if (e.target.closest('#tp-full-profile-btn') && previewTutor) {
          openFullTutorProfile(previewTutor.slug, true);
          return;
        }
        if (e.target.closest('#tp-copy-link-btn') && previewTutor) {
          const shareUrl = window.location.origin + window.location.pathname + '?tutor=' + encodeURIComponent(previewTutor.slug);
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(shareUrl).then(function () { showToast('Tutor profile link copied!'); }).catch(function () {});
          }
        }
      });
    }

    /* Video Modal Controls */
    if (videoModal) {
      videoModal.addEventListener('click', function (e) {
        if (e.target === videoModal || e.target.closest('#tv-close-btn')) closeVideoModal();
      });
    }

    /* Enroll Modal Controls */
    if (enrollModal) {
      enrollModal.addEventListener('click', function (e) {
        if (e.target === enrollModal || e.target.closest('#te-close-btn') || e.target.closest('#te-cancel-btn')) {
          closeEnrollModal();
        }
      });
      enrollModal.addEventListener('change', function (e) {
        if (e.target && e.target.name === 'flex_days') {
          const lbl = e.target.closest('.te-day-chip');
          if (lbl) lbl.classList.toggle('is-picked', e.target.checked);
        }
        if (e.target && e.target.id === 'te-months') {
          updateEnrollTotal();
        }
      });
      document.getElementById('te-enroll-form')?.addEventListener('submit', handleEnrollSubmit);
    }

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (videoModal && !videoModal.hidden) { closeVideoModal(); return; }
      if (enrollModal && !enrollModal.hidden) { closeEnrollModal(); return; }
      if (previewModal && !previewModal.hidden) { closePreviewModal(); }
    });

    window.addEventListener('popstate', function () {
      const slug = (new URLSearchParams(window.location.search).get('tutor') || '').trim();
      if (slug) openFullTutorProfile(slug, false);
      else showDirectoryView(false);
    });

    /* ---------- INITIAL LOAD ---------- */
    const data = await fetchDirectoryData();
    tutors = data.tutors || [];
    programs = data.programs || [];

    renderTuitionGrid();
    renderFilterPills();
    renderTutorsGrid();

    const params = new URLSearchParams(window.location.search);
    const reqTutor = (params.get('tutor') || '').trim();
    const reqEnroll = (params.get('enroll') || '').trim();

    if (reqTutor) {
      await openFullTutorProfile(reqTutor, false);
    }

    if (reqEnroll) {
      let draft = null;
      try {
        const raw = sessionStorage.getItem(PENDING_ENROLL_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.program_slug === reqEnroll) draft = parsed;
        }
      } catch (_) {}
      openEnrollModal(reqEnroll, draft);
    }
  }

  document.addEventListener('DOMContentLoaded', initTutorsPage);
})();
