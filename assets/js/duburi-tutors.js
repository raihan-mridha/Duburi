/* Duburi Public Personal Tutors Directory & 3-Tab Profile Modal (tutors.html) */
(function () {
  'use strict';

  const core = window.DuburiCore || {};
  const escHtml = core.escHtml || function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };
  const showToast = core.showToast || function () {};

  const TG_ICON_SVG =
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
      '<path d="M21.93 3.24a1 1 0 0 0-1.08-.14L2.6 10.65a1 1 0 0 0 .06 1.88l4.53 1.56 1.72 5.34a1 1 0 0 0 1.66.41l2.58-2.5 4.46 3.27a1 1 0 0 0 1.56-.59l3.08-15.65a1 1 0 0 0-.32-1.13ZM9.45 14.37l-.72 2.86-.96-2.98 9.25-6.66-7.57 6.78Z"/>' +
    '</svg>';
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

  const LOCAL_PREVIEW_TUTORS = [
    {
      id: 'tutor-preview-1',
      slug: 'ustadha-duburi',
      display_name: 'Duburi Editorial Scholar',
      monogram: 'DE',
      headline: 'Qur’an Tajweed, Hifz Mentorship & Prophetic Tazkiyah',
      bio: 'Guiding sincere sisters through unhurried Qur’an recitation, Hifz consistency, and spiritual steadiness grounded in the Qur’an and Sunnah.\n\nSessions focus on calm daily rhythm rather than burnout checklists.',
      qualifications: 'Ijazah in Hafs ‘an ‘Asim\n8+ years teaching Tajweed and spiritual mentorship\nAuthor of Duburi Reflections & Study Guides',
      subjects: ['Quran & Tajweed', 'Hifz Mentorship', 'Tazkiyah'],
      languages: ['Bengali', 'English'],
      telegram_username: 'duburiorg',
      tuition_services: [
        {
          title: 'One-on-One Tajweed & Tilawah',
          mode: 'One-on-One · Sisters Only',
          schedule: '2 sessions / week · 40 mins',
          fee: 'Contact on Telegram',
          description: 'Makharij refinement, rhythmic recitation, and practical daily revision plans tailored to your pace.'
        },
        {
          title: 'Personal Hifz Accountability',
          mode: 'One-on-One · Sisters Only',
          schedule: '3 sessions / week · 30 mins',
          fee: 'Contact on Telegram',
          description: 'Gentle, steady memorization with weekly muraja’ah milestones designed for busy schedules.'
        }
      ],
      class_notice: 'New weekend Tajweed slots open for the upcoming month. Message on Telegram to request an assessment.',
      notice_updated_at: '2026-12-01T08:00:00.000Z',
      books: [],
      writings: [],
      courses: [],
      books_count: 0,
      writings_count: 0,
      courses_count: 0
    }
  ];

  function buildTelegramUrl(username) {
    const clean = String(username || '').replace(/^@+/, '').replace(/[^A-Za-z0-9_]/g, '');
    if (!clean) return '';
    return 'https://t.me/' + encodeURIComponent(clean);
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

  async function fetchActiveTutors() {
    try {
      const res = await fetch('/api/tutors', { headers: { 'Accept': 'application/json' } });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        if (data && data.ok && Array.isArray(data.tutors)) {
          return { source: 'd1', tutors: data.tutors };
        }
      }
    } catch (_) {}

    const isLocal = location.protocol === 'file:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    return { source: 'local', tutors: isLocal ? LOCAL_PREVIEW_TUTORS : [] };
  }

  async function initTutorsDirectory() {
    const gridEl = document.getElementById('tutors-grid');
    const countEl = document.getElementById('tutors-count');
    const searchEl = document.getElementById('tutors-search-input');
    const subjHost = document.getElementById('tutors-subject-pills');
    const langHost = document.getElementById('tutors-lang-pills');
    const modalEl = document.getElementById('tutor-profile-modal');
    if (!gridEl || !modalEl) return;

    if (modalEl.parentElement !== document.body) {
      document.body.appendChild(modalEl);
    }

    let tutors = [];
    let activeSubject = 'all';
    let activeLang = 'all';
    let searchQuery = '';
    let activeTutor = null;
    let activeModalTab = 'bio';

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
            return '<button type="button" class="tutor-filter-pill tutor-filter-pill--lang' + (isAct ? ' is-active' : '') + '" data-tutor-lang="' + escHtml(l) + '" aria-pressed="' + isAct + '">' +
              (l === 'all' ? 'All Languages' : escHtml(l)) +
            '</button>';
          }).join('');
        } else {
          langHost.hidden = true;
          langHost.innerHTML = '';
        }
      }
    }

    function renderTutorCardHtml(t) {
      const subjects = Array.isArray(t.subjects) ? t.subjects : [];
      const langs = Array.isArray(t.languages) ? t.languages : [];
      const writingsCnt = Number(t.writings_count != null ? t.writings_count : (t.writings ? t.writings.length : 0));
      const booksCnt = Number(t.books_count != null ? t.books_count : (t.books ? t.books.length : 0));
      const tgUrl = buildTelegramUrl(t.telegram_username);
      const credPreview = splitLines(t.qualifications).join(' · ') || 'Vetted Duburi Teacher & Mentor';
      const mono = escHtml(t.monogram || (t.display_name || 'DT').slice(0, 2).toUpperCase());

      return (
        '<article class="tutor-card" data-tutor-slug="' + escHtml(t.slug) + '">' +
          '<div class="tutor-card__top">' +
            '<div class="tutor-monogram" aria-hidden="true">' + mono + '</div>' +
            '<div class="tutor-card__status-col">' +
              '<span class="tutor-status-pill"><span class="tutor-status-pill__dot" aria-hidden="true"></span>Personal Tutor</span>' +
              (langs.length ? '<span class="tutor-lang-mini">' + escHtml(langs.join(' · ')) + '</span>' : '') +
            '</div>' +
          '</div>' +

          '<button type="button" class="tutor-card__open-btn" data-open-tutor="' + escHtml(t.slug) + '" data-open-tab="bio">' +
            '<h3 class="tutor-card__name">' + escHtml(t.display_name) + '</h3>' +
            (t.headline ? '<p class="tutor-card__headline">' + escHtml(t.headline) + '</p>' : '') +
          '</button>' +

          '<div class="tutor-card__cred">' + escHtml(credPreview) + '</div>' +

          (subjects.length
            ? '<div class="tutor-card__subjects">' +
                subjects.slice(0, 5).map(function (s) {
                  return '<span class="tutor-subj-chip">' + escHtml(s) + '</span>';
                }).join('') +
              '</div>'
            : '') +

          '<div class="tutor-card__works">' +
            '<button type="button" class="tutor-work-pill' + (writingsCnt ? '' : ' tutor-work-pill--muted') + '" data-open-tutor="' + escHtml(t.slug) + '" data-open-tab="works">' +
              PEN_ICON_SVG + '<span>' + writingsCnt + (writingsCnt === 1 ? ' Writing' : ' Writings') + '</span>' +
            '</button>' +
            '<button type="button" class="tutor-work-pill' + (booksCnt ? '' : ' tutor-work-pill--muted') + '" data-open-tutor="' + escHtml(t.slug) + '" data-open-tab="works">' +
              BOOK_ICON_SVG + '<span>' + booksCnt + (booksCnt === 1 ? ' Book' : ' Books') + '</span>' +
            '</button>' +
            (t.class_notice
              ? '<button type="button" class="tutor-card__notice-tag" data-open-tutor="' + escHtml(t.slug) + '" data-open-tab="services">Notice &rarr;</button>'
              : '') +
          '</div>' +

          '<div class="tutor-card__foot">' +
            '<button type="button" class="tutor-btn-profile" data-open-tutor="' + escHtml(t.slug) + '" data-open-tab="bio">View Profile</button>' +
            (tgUrl
              ? '<a href="' + escHtml(tgUrl) + '" target="_blank" rel="noopener noreferrer" class="tutor-tg-cta">' + TG_ICON_SVG + '<span>Message on Telegram</span></a>'
              : '<a href="contact.html?program=' + encodeURIComponent('Personal Tutor: ' + t.display_name) + '" class="tutor-tg-cta tutor-tg-cta--fallback"><span>Inquire via Duburi</span></a>') +
          '</div>' +
        '</article>'
      );
    }

    function renderGrid() {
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
              : 'Our scholars are finalizing their mentorship profiles. Reach out directly if you would like personal Qur’an or Tajweed guidance.') + '</p>' +
            (tutors.length
              ? '<button type="button" class="btn btn--ocean btn--sm" id="tutors-reset-filters">Reset Filters</button>'
              : '<a href="contact.html?program=Personal+Tutor+Guidance" class="btn btn--coral btn--sm">Inquire for Tuition &rarr;</a>') +
          '</div>';
        return;
      }

      gridEl.innerHTML = filtered.map(renderTutorCardHtml).join('');
    }

    function switchModalTab(tabKey) {
      activeModalTab = ['bio', 'works', 'services'].includes(tabKey) ? tabKey : 'bio';
      modalEl.querySelectorAll('[data-tm-tab]').forEach(function (btn) {
        const on = btn.getAttribute('data-tm-tab') === activeModalTab;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-selected', String(on));
      });
      ['bio', 'works', 'services'].forEach(function (k) {
        const pan = document.getElementById('tm-panel-' + k);
        if (pan) pan.hidden = (k !== activeModalTab);
      });
    }

    function renderModalContent(t) {
      const monoEl = document.getElementById('tm-monogram');
      const nameEl = document.getElementById('tm-name');
      const headEl = document.getElementById('tm-headline');
      const langsBadge = document.getElementById('tm-langs-badge');
      const worksCount = document.getElementById('tm-works-count');
      const tgCta = document.getElementById('tm-telegram-cta');
      const footNote = document.getElementById('tm-foot-note');

      const subjects = Array.isArray(t.subjects) ? t.subjects : [];
      const langs = Array.isArray(t.languages) ? t.languages : [];
      const books = Array.isArray(t.books) ? t.books : [];
      const writings = Array.isArray(t.writings) ? t.writings : [];
      const courses = Array.isArray(t.courses) ? t.courses : [];
      const services = Array.isArray(t.tuition_services) ? t.tuition_services : [];

      if (monoEl) monoEl.textContent = t.monogram || (t.display_name || 'DT').slice(0, 2).toUpperCase();
      if (nameEl) nameEl.textContent = t.display_name || 'Duburi Tutor';
      if (headEl) headEl.textContent = t.headline || '';
      if (langsBadge) langsBadge.textContent = langs.join(' · ');
      if (worksCount) worksCount.textContent = String(books.length + writings.length);

      const tgUrl = buildTelegramUrl(t.telegram_username);
      if (tgCta) {
        if (tgUrl) {
          tgCta.href = tgUrl;
          tgCta.target = '_blank';
          tgCta.rel = 'noopener noreferrer';
          tgCta.classList.remove('tutor-tg-cta--fallback');
          tgCta.innerHTML = TG_ICON_SVG + '<span>Message on Telegram</span>';
          if (footNote) footNote.textContent = 'Direct Telegram: @' + t.telegram_username;
        } else {
          tgCta.href = 'contact.html?program=' + encodeURIComponent('Personal Tutor: ' + t.display_name);
          tgCta.removeAttribute('target');
          tgCta.classList.add('tutor-tg-cta--fallback');
          tgCta.innerHTML = '<span>Inquire via Duburi &rarr;</span>';
          if (footNote) footNote.textContent = 'Coordinate via Duburi Contact.';
        }
      }

      const bioPanel = document.getElementById('tm-panel-bio');
      if (bioPanel) {
        const bioParas = String(t.bio || '').trim()
          ? String(t.bio).replace(/\r\n/g, '\n').split(/\n{2,}/).map(function (p) {
              return '<p>' + escHtml(p.trim()).replace(/\n/g, '<br>') + '</p>';
            }).join('')
          : '<p>Dedicated Duburi mentor supporting calm, consistent Islamic study.</p>';
        const credLines = splitLines(t.qualifications);
        bioPanel.innerHTML =
          '<div class="tm-section">' +
            '<span class="tm-section__kicker">Biography</span>' +
            '<div class="tm-prose">' + bioParas + '</div>' +
          '</div>' +
          (credLines.length
            ? '<div class="tm-section">' +
                '<span class="tm-section__kicker">Credentials &amp; Qualifications</span>' +
                '<ul class="tm-cred-list">' +
                  credLines.map(function (ln) { return '<li>' + escHtml(ln) + '</li>'; }).join('') +
                '</ul>' +
              '</div>'
            : '') +
          '<div class="tm-meta-grid">' +
            '<div class="tm-section">' +
              '<span class="tm-section__kicker">Subjects Taught</span>' +
              (subjects.length
                ? '<div class="tutor-card__subjects" style="margin:0;">' +
                    subjects.map(function (s) { return '<span class="tutor-subj-chip">' + escHtml(s) + '</span>'; }).join('') +
                  '</div>'
                : '<p style="margin:0;color:#526D78;font-size:.9rem;">Personal Islamic Mentorship</p>') +
            '</div>' +
            '<div class="tm-section">' +
              '<span class="tm-section__kicker">Languages</span>' +
              (langs.length
                ? '<div class="tutor-card__subjects" style="margin:0;">' +
                    langs.map(function (l) { return '<span class="tutor-subj-chip">' + escHtml(l) + '</span>'; }).join('') +
                  '</div>'
                : '<p style="margin:0;color:#526D78;font-size:.9rem;">Bengali &amp; English</p>') +
            '</div>' +
          '</div>';
      }

      const worksPanel = document.getElementById('tm-panel-works');
      if (worksPanel) {
        const booksHtml = books.length
          ? '<div class="tm-section">' +
              '<span class="tm-section__kicker">Published Duburi Books (' + books.length + ')</span>' +
              '<div class="tm-works-grid">' +
                books.map(function (b) {
                  const title = b.title_en || b.title_bn || 'Duburi Book';
                  return (
                    '<a href="book.html?slug=' + encodeURIComponent(b.slug) + '" class="tm-work-card">' +
                      '<div class="tm-work-card__top">' +
                        '<span class="tm-work-card__tag">' + escHtml(b.category || 'Book') + '</span>' +
                        '<span class="tm-work-card__meta">' + (b.access_type === 'premium' ? escHtml(b.price || 'Premium') : 'Free') + '</span>' +
                      '</div>' +
                      '<h4 class="tm-work-card__title">' + escHtml(title) + '</h4>' +
                      (b.title_en && b.title_bn && b.title_bn !== b.title_en ? '<p class="tm-work-card__sub">' + escHtml(b.title_bn) + '</p>' : '') +
                      '<span class="tm-work-card__cta">Open Book &rarr;</span>' +
                    '</a>'
                  );
                }).join('') +
              '</div>' +
            '</div>'
          : '';

        const writingsHtml = writings.length
          ? '<div class="tm-section">' +
              '<span class="tm-section__kicker">Published Writings &amp; Essays (' + writings.length + ')</span>' +
              '<div class="tm-works-grid">' +
                writings.map(function (w) {
                  return (
                    '<a href="writing.html?slug=' + encodeURIComponent(w.slug) + '" class="tm-work-card">' +
                      '<div class="tm-work-card__top">' +
                        '<span class="tm-work-card__tag">' + escHtml(w.category || 'Writing') + '</span>' +
                        (w.published_at ? '<span class="tm-work-card__meta">' + escHtml(formatShortDate(w.published_at)) + '</span>' : '') +
                      '</div>' +
                      '<h4 class="tm-work-card__title">' + escHtml(w.title) + '</h4>' +
                      (w.bn_subtitle ? '<p class="tm-work-card__sub">' + escHtml(w.bn_subtitle) + '</p>' : '') +
                      '<span class="tm-work-card__cta">Read Essay &rarr;</span>' +
                    '</a>'
                  );
                }).join('') +
              '</div>' +
            '</div>'
          : '';

        worksPanel.innerHTML = (booksHtml || writingsHtml)
          ? (booksHtml + writingsHtml)
          : '<div class="tm-empty-note">No published Duburi books or writings are linked to this tutor yet.</div>';
      }

      const servicesPanel = document.getElementById('tm-panel-services');
      if (servicesPanel) {
        const noticeHtml = t.class_notice
          ? '<div class="tm-notice-box">' +
              '<div class="tm-notice-box__head">' +
                '<span class="tm-notice-box__title"><span class="tutor-glass-badge__dot" aria-hidden="true"></span>Active Class Notice</span>' +
                (t.notice_updated_at ? '<span class="tm-notice-box__time">Updated ' + escHtml(formatShortDate(t.notice_updated_at)) + '</span>' : '') +
              '</div>' +
              '<p class="tm-notice-box__text">' + escHtml(t.class_notice).replace(/\n/g, '<br>') + '</p>' +
            '</div>'
          : '';

        const servicesHtml = services.length
          ? '<div class="tm-section">' +
              '<span class="tm-section__kicker">Personal Tuition Services</span>' +
              '<div class="tm-services-list">' +
                services.map(function (sv) {
                  return (
                    '<div class="tm-service-card">' +
                      '<div class="tm-service-card__top">' +
                        '<h4 class="tm-service-card__title">' + escHtml(sv.title) + '</h4>' +
                        (sv.fee ? '<span class="tm-service-card__fee">' + escHtml(sv.fee) + '</span>' : '') +
                      '</div>' +
                      ((sv.mode || sv.schedule)
                        ? '<div class="tm-service-card__meta">' +
                            (sv.mode ? '<span>' + escHtml(sv.mode) + '</span>' : '') +
                            (sv.mode && sv.schedule ? '<span>&middot;</span>' : '') +
                            (sv.schedule ? '<span>' + escHtml(sv.schedule) + '</span>' : '') +
                          '</div>'
                        : '') +
                      (sv.description ? '<p class="tm-service-card__desc">' + escHtml(sv.description) + '</p>' : '') +
                    '</div>'
                  );
                }).join('') +
              '</div>' +
            '</div>'
          : '';

        const coursesHtml = courses.length
          ? '<div class="tm-section">' +
              '<span class="tm-section__kicker">Associated Duburi Courses (' + courses.length + ')</span>' +
              '<div class="tm-works-grid">' +
                courses.map(function (c) {
                  return (
                    '<a href="course.html?slug=' + encodeURIComponent(c.slug) + '" class="tm-work-card">' +
                      '<div class="tm-work-card__top">' +
                        '<span class="tm-work-card__tag">' + escHtml(c.badge_label || 'Course') + '</span>' +
                        '<span class="tm-work-card__meta">' + (c.access_type === 'premium' ? escHtml(c.price || 'Premium') : 'Free') + '</span>' +
                      '</div>' +
                      '<h4 class="tm-work-card__title">' + escHtml(c.title) + '</h4>' +
                      (c.episodes_label ? '<p class="tm-work-card__sub">' + escHtml(c.episodes_label) + (c.duration ? (' · ' + escHtml(c.duration)) : '') + '</p>' : '') +
                      '<span class="tm-work-card__cta">View Course &rarr;</span>' +
                    '</a>'
                  );
                }).join('') +
              '</div>' +
            '</div>'
          : '';

        servicesPanel.innerHTML = (noticeHtml || servicesHtml || coursesHtml)
          ? (noticeHtml + servicesHtml + coursesHtml)
          : '<div class="tm-empty-note">Message this tutor on Telegram to discuss one-on-one schedules and availability.</div>';
      }
    }

    function openTutorModal(slug, startTab) {
      const found = tutors.find(function (t) { return t.slug === slug || t.id === slug; });
      if (!found) return;
      activeTutor = found;
      renderModalContent(found);
      switchModalTab(startTab || 'bio');
      modalEl.classList.remove('is-closing');
      modalEl.hidden = false;
      document.documentElement.classList.add('has-open-modal');
      try {
        const u = new URL(window.location.href);
        u.searchParams.set('tutor', found.slug);
        window.history.replaceState({}, '', u.toString());
      } catch (_) {}
      const closeBtn = document.getElementById('tm-close-btn');
      if (closeBtn) closeBtn.focus();
    }

    function closeTutorModal() {
      if (modalEl.hidden) return;
      modalEl.classList.add('is-closing');
      setTimeout(function () {
        modalEl.hidden = true;
        modalEl.classList.remove('is-closing');
        document.documentElement.classList.remove('has-open-modal');
      }, 185);
      activeTutor = null;
      try {
        const u = new URL(window.location.href);
        u.searchParams.delete('tutor');
        window.history.replaceState({}, '', u.toString());
      } catch (_) {}
    }

    if (searchEl) {
      searchEl.addEventListener('input', function () {
        searchQuery = searchEl.value || '';
        renderGrid();
      });
    }

    if (subjHost) {
      subjHost.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-tutor-subj]');
        if (!btn) return;
        activeSubject = btn.getAttribute('data-tutor-subj') || 'all';
        renderFilterPills();
        renderGrid();
      });
    }

    if (langHost) {
      langHost.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-tutor-lang]');
        if (!btn) return;
        activeLang = btn.getAttribute('data-tutor-lang') || 'all';
        renderFilterPills();
        renderGrid();
      });
    }

    gridEl.addEventListener('click', function (e) {
      if (e.target.closest('#tutors-reset-filters')) {
        activeSubject = 'all';
        activeLang = 'all';
        searchQuery = '';
        if (searchEl) searchEl.value = '';
        renderFilterPills();
        renderGrid();
        return;
      }
      const trigger = e.target.closest('[data-open-tutor]');
      if (!trigger) return;
      e.preventDefault();
      openTutorModal(trigger.getAttribute('data-open-tutor'), trigger.getAttribute('data-open-tab') || 'bio');
    });

    modalEl.addEventListener('click', function (e) {
      if (e.target === modalEl) {
        closeTutorModal();
        return;
      }
      if (e.target.closest('#tm-close-btn')) {
        closeTutorModal();
        return;
      }
      const tabBtn = e.target.closest('[data-tm-tab]');
      if (tabBtn) {
        switchModalTab(tabBtn.getAttribute('data-tm-tab'));
        return;
      }
      if (e.target.closest('#tm-copy-link-btn') && activeTutor) {
        const shareUrl = window.location.origin + window.location.pathname + '?tutor=' + encodeURIComponent(activeTutor.slug);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(shareUrl).then(function () {
            showToast('Tutor profile link copied!');
          }).catch(function () {});
        }
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modalEl.hidden) {
        closeTutorModal();
      }
    });

    const res = await fetchActiveTutors();
    tutors = res.tutors || [];
    renderFilterPills();
    renderGrid();

    const reqTutor = (new URLSearchParams(window.location.search).get('tutor') || '').trim();
    if (reqTutor) {
      openTutorModal(reqTutor, 'bio');
    }
  }

  document.addEventListener('DOMContentLoaded', initTutorsDirectory);
})();
