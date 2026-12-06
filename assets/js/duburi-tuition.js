/* Duburi Tuition & Tutor Module (Loaded on courses.html, course.html, account.html, admin.html) */
(function () {
  'use strict';

  const escHtml = (window.DuburiCore && window.DuburiCore.escHtml)
    ? window.DuburiCore.escHtml
    : function (s) {
        return String(s == null ? '' : s)
          .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      };

  const showToast = (window.DuburiCore && window.DuburiCore.showToast)
    ? window.DuburiCore.showToast
    : function () {};

  // Minimal clean SVG icons for Muslim Woman (hijab) and Muslim Man (kufi + beard)
  const MUSLIM_WOMAN_SVG =
    '<svg class="tutor-gender-svg tutor-gender-svg--female" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<circle cx="32" cy="32" r="30" fill="currentColor" fill-opacity="0.10"/>' +
      '<path d="M18 32C18 21.5 24 14 32 14C40 14 46 21.5 46 32C46 39 48.5 45.5 51 50.5C46 54.5 39.3 57 32 57C24.7 57 18 54.5 13 50.5C15.5 45.5 18 39 18 32Z" fill="currentColor"/>' +
      '<path d="M23.5 29.5C23.5 24.4 27.3 20.5 32 20.5C36.7 20.5 40.5 24.4 40.5 29.5C40.5 34.4 36.8 38.5 32 38.5C27.2 38.5 23.5 34.4 23.5 29.5Z" fill="#F4F8FA"/>' +
      '<path d="M21 44.5C24.5 41.2 28.2 39.8 32 39.8C35.8 39.8 39.5 41.2 43 44.5" stroke="#F4F8FA" stroke-opacity="0.45" stroke-width="2" stroke-linecap="round"/>' +
    '</svg>';

  const MUSLIM_MAN_SVG =
    '<svg class="tutor-gender-svg tutor-gender-svg--male" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<circle cx="32" cy="32" r="30" fill="currentColor" fill-opacity="0.10"/>' +
      '<path d="M14 51.5C16.5 43.2 23.3 39 32 39C40.7 39 47.5 43.2 50 51.5C45.3 55 39 57 32 57C25 57 18.7 55 14 51.5Z" fill="currentColor"/>' +
      '<path d="M22.5 22C22.5 17.5 26.6 15 32 15C37.4 15 41.5 17.5 41.5 22H22.5Z" fill="currentColor"/>' +
      '<rect x="21.5" y="21.2" width="21" height="2.4" rx="1.2" fill="currentColor" fill-opacity="0.82"/>' +
      '<path d="M23.5 24H40.5V29.8C40.5 34.8 36.7 38.6 32 38.6C27.3 38.6 23.5 34.8 23.5 29.8V24Z" fill="#F4F8FA" stroke="currentColor" stroke-width="1.6"/>' +
      '<path d="M23.8 30.8C24.5 35.8 27.9 39.2 32 39.2C36.1 39.2 39.5 35.8 40.2 30.8C38.1 33.4 35.3 34.5 32 34.5C28.7 34.5 25.9 33.4 23.8 30.8Z" fill="currentColor"/>' +
      '<path d="M29 40.5L32 45L35 40.5" stroke="#F4F8FA" stroke-opacity="0.65" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';

  function getGenderAvatarSvg(gender) {
    return String(gender || '').trim().toLowerCase() === 'male' ? MUSLIM_MAN_SVG : MUSLIM_WOMAN_SVG;
  }

  function computeDaysLeft(expiresAt) {
    const raw = String(expiresAt || '').trim();
    if (!raw) return null;
    const ts = Date.parse(raw);
    if (!Number.isFinite(ts)) return null;
    const diff = ts - Date.now();
    if (diff <= 0) return 0;
    return Math.ceil(diff / 86400000);
  }

  function formatExpiryDate(expiresAt) {
    if (!expiresAt) return '';
    try {
      const d = new Date(expiresAt);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (_) {
      return '';
    }
  }

  function computeMonthsPrice(priceStr, months) {
    const m = Math.max(1, Math.min(36, parseInt(months, 10) || 1));
    const clean = String(priceStr || '').trim();
    const numMatch = clean.replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
    if (!numMatch) return clean;
    const base = parseFloat(numMatch[1]);
    if (!Number.isFinite(base) || base <= 0) return clean;
    const total = base * m;
    const fmtNum = Number.isInteger(total) ? String(total) : total.toFixed(2);
    const curMatch = clean.match(/[A-Za-z৳$£€]+/);
    const cur = curMatch ? curMatch[0] : 'BDT';
    return (cur === '$' || cur === '৳') ? (cur + fmtNum) : (fmtNum + ' ' + cur);
  }

  function formatHoursPerDay(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (/^\d+(?:\.\d+)?$/.test(s)) {
      const n = parseFloat(s);
      return s + (n === 1 ? ' hour' : ' hours');
    }
    return s;
  }

  function formatHoursPerDayChip(raw) {
    const base = formatHoursPerDay(raw);
    if (!base) return '';
    return /\/\s*day\b|per\s+day\b/i.test(base) ? base : (base + ' / day');
  }

  function formatTuitionScheduleParts(c) {
    const parts = [];
    const dpw = Number(c && c.days_per_week) || 0;
    const dpm = Number(c && c.days_per_month) || 0;
    const hpdChip = formatHoursPerDayChip(c && c.hours_per_day);
    if (dpw > 0) parts.push(dpw + (dpw === 1 ? ' day / week' : ' days / week'));
    if (dpm > 0) parts.push(dpm + (dpm === 1 ? ' day / month' : ' days / month'));
    if (hpdChip) parts.push(hpdChip);
    return parts;
  }

  function renderTutorCardsHtml(tutors) {
    if (!Array.isArray(tutors) || !tutors.length) return '';
    return tutors.map(function (t) {
      const gender = String(t.gender || 'female').toLowerCase() === 'male' ? 'male' : 'female';
      const qual = String(t.qualification || '').trim();
      const subj = String(t.subjects || '').trim();
      const exp = String(t.experience || '').trim();
      const bio = String(t.bio || '').trim();
      return (
        '<article class="tutor-profile-card tutor-profile-card--' + gender + '">' +
          '<div class="tutor-profile-card__avatar" aria-hidden="true">' + getGenderAvatarSvg(gender) + '</div>' +
          '<div class="tutor-profile-card__body">' +
            '<div class="tutor-profile-card__head">' +
              '<h3 class="tutor-profile-card__name">' + escHtml(t.name || 'Tutor') + '</h3>' +
              '<span class="tutor-profile-card__tag">' + (gender === 'male' ? 'Male Tutor' : 'Female Tutor') + '</span>' +
            '</div>' +
            (qual ? '<p class="tutor-profile-card__qual">' + escHtml(qual) + '</p>' : '') +
            (subj || exp
              ? '<div class="tutor-profile-card__meta">' +
                  (subj ? '<span><strong>Teaches:</strong> ' + escHtml(subj) + '</span>' : '') +
                  (exp ? '<span><strong>Experience:</strong> ' + escHtml(exp) + '</span>' : '') +
                '</div>'
              : '') +
            (bio ? '<p class="tutor-profile-card__bio">' + escHtml(bio) + '</p>' : '') +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  // ---- TUTOR DASHBOARD CONTROLLER (account.html) ----
  async function initTutorDashboard() {
    const dash = document.getElementById('member-dashboard');
    if (!dash) return;
    const __C = window.__DuburiCommerce;
    if (!__C) return;
    const sess = __C.getSession();
    if (!sess) return;

    const isTutor = String(sess.role || '').toLowerCase() === 'tutor';
    dash.classList.toggle('is-tutor-dashboard', isTutor);

    // Show/hide Tutor-only tabs and overview blocks
    dash.querySelectorAll('[data-tutor-only]').forEach(function (el) {
      el.hidden = !isTutor;
    });
    if (!isTutor) return;

    const applyTutorHeroIcon = function (gender) {
      const avEl = document.getElementById('member-hero-avatar');
      if (!avEl) return;
      avEl.classList.add('member-avatar-squircle--tutor');
      avEl.innerHTML = getGenderAvatarSvg(gender || sess.gender || 'female');
    };
    applyTutorHeroIcon(sess.gender || 'female');

    const form = document.getElementById('tutor-profile-form');
    const nameIn = document.getElementById('tp-name');
    const genderSel = document.getElementById('tp-gender');
    const qualIn = document.getElementById('tp-qualification');
    const subjIn = document.getElementById('tp-subjects');
    const expIn = document.getElementById('tp-experience');
    const bioIn = document.getElementById('tp-bio');
    const previewBox = document.getElementById('tutor-profile-preview');
    const assignedList = document.getElementById('tutor-assigned-list');
    const overviewAssignedSec = document.getElementById('tutor-overview-classes');
    const overviewAssignedList = document.getElementById('tutor-overview-classes-list');
    const navAssignedCnt = document.getElementById('tutor-nav-classes-count');

    function renderTutorPreview() {
      if (!previewBox) return;
      previewBox.innerHTML = renderTutorCardsHtml([{
        name: (nameIn && nameIn.value.trim()) || sess.name || 'Tutor',
        gender: (genderSel && genderSel.value) || sess.gender || 'female',
        qualification: (qualIn && qualIn.value.trim()) || '',
        subjects: (subjIn && subjIn.value.trim()) || '',
        experience: (expIn && expIn.value.trim()) || '',
        bio: (bioIn && bioIn.value.trim()) || ''
      }]);
    }

    async function loadTutorProfile() {
      await __C.ensureWorkerSession();
      try {
        const res = await fetch('/api/tutor/profile', { credentials: 'include', headers: __C.authHeaders() });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok || !data.profile) return;
        const pr = data.profile;
        if (nameIn) nameIn.value = pr.name || sess.name || '';
        if (genderSel) genderSel.value = pr.gender || sess.gender || 'female';
        if (qualIn) qualIn.value = pr.qualification || '';
        if (subjIn) subjIn.value = pr.subjects || '';
        if (expIn) expIn.value = pr.experience || '';
        if (bioIn) bioIn.value = pr.tutor_bio || '';
        applyTutorHeroIcon(pr.gender || sess.gender || 'female');
        renderTutorPreview();
      } catch (_) {
        renderTutorPreview();
      }
    }

    async function loadTutorAssigned() {
      await __C.ensureWorkerSession();
      try {
        const res = await fetch('/api/tutor/assigned', { credentials: 'include', headers: __C.authHeaders() });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) return;
        const items = Array.isArray(data.items) ? data.items : [];
        if (navAssignedCnt) navAssignedCnt.textContent = String(items.length);

        const cardsHtml = items.map(function (it) {
          const sched = formatTuitionScheduleParts(it).join(' · ');
          const isExternal = /^https?:\/\//i.test(it.access_url || '');
          return (
            '<div class="tuition-sub-card tuition-sub-card--tutor">' +
              '<div class="tuition-sub-card__top">' +
                '<span class="tuition-sub-badge tuition-sub-badge--tutor">' + (it.item_kind === 'tuition' ? 'Monthly Tuition' : 'Course') + (it.product_code ? (' · ' + escHtml(it.product_code)) : '') + '</span>' +
                (it.price ? '<span class="tuition-sub-price">' + escHtml(it.price) + (it.item_kind === 'tuition' ? ' / month' : '') + '</span>' : '') +
              '</div>' +
              '<h3 class="tuition-sub-card__title">' + escHtml(it.title) + '</h3>' +
              (sched ? '<p class="tuition-sub-card__meta">' + escHtml(sched) + (it.language ? (' · ' + escHtml(it.language)) : '') + '</p>' : '') +
              '<div class="tuition-sub-card__actions">' +
                '<a href="' + escHtml(it.open_url) + '" class="studio-btn studio-btn--subtle">View Page &rarr;</a>' +
                (it.access_url ? '<a href="' + escHtml(it.access_url) + '"' + (isExternal ? ' target="_blank" rel="noopener"' : '') + ' class="btn btn--coral btn--sm">Open Class &#8599;</a>' : '') +
              '</div>' +
            '</div>'
          );
        }).join('');

        if (assignedList) {
          assignedList.innerHTML = items.length
            ? cardsHtml
            : '<div class="admin-empty" style="grid-column:1/-1;"><p>You have not been added to any courses or tuition programs yet. Once Admin adds you, they will show up right here.</p></div>';
        }
        if (overviewAssignedSec && overviewAssignedList) {
          overviewAssignedSec.hidden = !items.length;
          overviewAssignedList.innerHTML = cardsHtml;
        }
      } catch (_) {}
    }

    [nameIn, genderSel, qualIn, subjIn, expIn, bioIn].forEach(function (inp) {
      if (!inp) return;
      inp.addEventListener('input', function () {
        if (inp === genderSel) applyTutorHeroIcon(genderSel.value);
        renderTutorPreview();
      });
      inp.addEventListener('change', function () {
        if (inp === genderSel) applyTutorHeroIcon(genderSel.value);
        renderTutorPreview();
      });
    });

    if (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        const btn = form.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        try {
          await __C.ensureWorkerSession();
          const res = await fetch('/api/tutor/profile', {
            method: 'PUT',
            credentials: 'include',
            headers: __C.authHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({
              name: nameIn ? nameIn.value.trim() : sess.name,
              gender: genderSel ? genderSel.value : '',
              qualification: qualIn ? qualIn.value.trim() : '',
              subjects: subjIn ? subjIn.value.trim() : '',
              experience: expIn ? expIn.value.trim() : '',
              tutor_bio: bioIn ? bioIn.value.trim() : ''
            })
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || 'Could not save tutor profile.');
          applyTutorHeroIcon(data.profile.gender);
          const heroNm = document.getElementById('member-hero-name');
          if (heroNm && data.profile.name) heroNm.textContent = data.profile.name;
          renderTutorPreview();
          showToast('Tutor profile saved!');
        } catch (err) {
          showToast(err.message || 'Could not save tutor profile.', true);
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    }

    await Promise.all([loadTutorProfile(), loadTutorAssigned()]);
  }

  // ---- ADMIN TUITION SUBSCRIBERS MODAL CONTROLLER (admin.html) ----
  function initAdminTuitionSubsModal() {
    const modal = document.getElementById('admin-tuition-subs-modal');
    if (!modal) return;
    const __C = window.__DuburiCommerce;
    if (!__C) return;

    const titleEl = document.getElementById('tsub-modal-title');
    const subEl = document.getElementById('tsub-modal-sub');
    const listEl = document.getElementById('tsub-list');
    const addForm = document.getElementById('tsub-add-form');
    const emailIn = document.getElementById('tsub-email');
    const monthsIn = document.getElementById('tsub-months');
    let activeCourse = null;

    const closeModal = function () {
      if (typeof window.duburiCloseModal === 'function') window.duburiCloseModal(modal);
      else modal.hidden = true;
    };

    document.getElementById('tsub-close-x')?.addEventListener('click', closeModal);
    document.getElementById('tsub-close-btn')?.addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    async function loadSubscribers() {
      if (!activeCourse || !listEl) return;
      listEl.innerHTML = '<div class="msg-empty-hint">Loading students...</div>';
      await __C.ensureWorkerSession();
      try {
        const res = await fetch('/api/admin/tuition-access?course_id=' + encodeURIComponent(activeCourse.id), {
          credentials: 'include',
          headers: __C.authHeaders()
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || 'Could not load students.');
        const subs = data.subscribers || [];
        if (!subs.length) {
          listEl.innerHTML = '<div class="msg-empty-hint">No students subscribed to this tuition yet. Add a student below.</div>';
          return;
        }
        listEl.innerHTML = subs.map(function (s) {
          const dLeft = s.days_left;
          const badgeCls = !s.is_active ? 'is-expired' : (dLeft !== null && dLeft <= 3 ? 'is-expiring' : 'is-active');
          const badgeTxt = !s.is_active
            ? 'Expired'
            : (dLeft !== null ? (dLeft + (dLeft === 1 ? ' day left' : ' days left')) : 'Active');
          const expDate = formatExpiryDate(s.expires_at);
          return (
            '<div class="tsub-row">' +
              '<div class="tsub-row__info">' +
                '<strong>' + escHtml(s.user_email) + '</strong>' +
                '<span>' + (expDate ? ('Ends ' + escHtml(expDate)) : 'Active') + (s.months_total ? (' · ' + s.months_total + (s.months_total === 1 ? ' month total' : ' months total')) : '') + '</span>' +
              '</div>' +
              '<div class="tsub-row__actions">' +
                '<span class="tsub-days-pill ' + badgeCls + '">' + escHtml(badgeTxt) + '</span>' +
                '<button type="button" class="admin-act-btn admin-act-btn--primary" data-tsub-plus1="' + escHtml(s.user_email) + '">+1 Month</button>' +
                '<button type="button" class="admin-act-btn admin-act-btn--danger" data-tsub-revoke="' + escHtml(s.id) + '">Remove</button>' +
              '</div>' +
            '</div>'
          );
        }).join('');
      } catch (err) {
        listEl.innerHTML = '<div class="msg-empty-hint">' + escHtml(err.message || 'Could not load students.') + '</div>';
      }
    }

    async function grantMonths(email, months) {
      if (!activeCourse) return;
      await __C.ensureWorkerSession();
      const res = await fetch('/api/admin/tuition-access', {
        method: 'POST',
        credentials: 'include',
        headers: __C.authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          course_id: activeCourse.id,
          user_email: email,
          months: Math.max(1, Math.min(36, parseInt(months, 10) || 1))
        })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || 'Failed to update subscription.');
      return data.subscription;
    }

    addForm?.addEventListener('submit', async function (e) {
      e.preventDefault();
      const em = (emailIn?.value || '').trim().toLowerCase();
      const m = Math.max(1, Math.min(36, parseInt(monthsIn?.value, 10) || 1));
      if (!em || !em.includes('@')) { showToast('Enter a valid student email.', true); return; }
      const btn = addForm.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      try {
        const sub = await grantMonths(em, m);
        if (emailIn) emailIn.value = '';
        showToast((sub && sub.extended ? 'Added ' : 'Granted ') + m + (m === 1 ? ' month' : ' months') + ' (' + sub.days_left + ' days left).');
        await loadSubscribers();
      } catch (err) {
        showToast(err.message || 'Could not add months.', true);
      } finally {
        if (btn) btn.disabled = false;
      }
    });

    listEl?.addEventListener('click', async function (e) {
      const plusBtn = e.target.closest('[data-tsub-plus1]');
      if (plusBtn) {
        const em = plusBtn.getAttribute('data-tsub-plus1');
        plusBtn.disabled = true;
        try {
          const sub = await grantMonths(em, 1);
          showToast('Added 1 month to ' + em + ' (' + sub.days_left + ' days left).');
          await loadSubscribers();
        } catch (err) {
          showToast(err.message || 'Could not extend.', true);
          plusBtn.disabled = false;
        }
        return;
      }
      const revBtn = e.target.closest('[data-tsub-revoke]');
      if (revBtn) {
        if (!confirm('Remove this student from this tuition?')) return;
        const aid = revBtn.getAttribute('data-tsub-revoke');
        revBtn.disabled = true;
        try {
          await __C.ensureWorkerSession();
          const res = await fetch('/api/admin/tuition-access/' + encodeURIComponent(aid), {
            method: 'DELETE',
            credentials: 'include',
            headers: __C.authHeaders()
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || 'Failed to remove.');
          showToast('Subscription removed.');
          await loadSubscribers();
        } catch (err) {
          showToast(err.message || 'Could not remove.', true);
          revBtn.disabled = false;
        }
      }
    });

    window.duburiOpenTuitionSubsModal = function (course) {
      activeCourse = course;
      if (titleEl) titleEl.textContent = (course.title || 'Tuition') + ' — Students';
      if (subEl) subEl.textContent = 'Add new students or add extra months onto an active subscription before it ends.';
      if (monthsIn) monthsIn.value = '1';
      if (typeof window.duburiOpenModal === 'function') window.duburiOpenModal(modal);
      else modal.hidden = false;
      loadSubscribers();
    };
  }

  window.DuburiTuition = {
    getGenderAvatarSvg: getGenderAvatarSvg,
    computeDaysLeft: computeDaysLeft,
    formatExpiryDate: formatExpiryDate,
    computeMonthsPrice: computeMonthsPrice,
    formatHoursPerDay: formatHoursPerDay,
    formatHoursPerDayChip: formatHoursPerDayChip,
    formatTuitionScheduleParts: formatTuitionScheduleParts,
    renderTutorCardsHtml: renderTutorCardsHtml
  };

  document.addEventListener('DOMContentLoaded', function () {
    initTutorDashboard();
    initAdminTuitionSubsModal();
  });
})();
