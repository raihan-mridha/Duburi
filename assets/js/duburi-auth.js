/* Duburi Unified Auth, Roles (RBAC), Users, Badges, Access Control & Comments Engine */
(function () {
  'use strict';
  const escHtml = window.DuburiCore.escHtml;

  const CFG = window.DUBURI_CONFIG || {
    ADMIN_EMAIL: 'admin@duburi.org',
    ADMIN_NAME: 'Duburi',
    ADMIN_ROLE: 'Founder & Author',
    ADMIN_PASSWORD_HASH: '',
  };
  const SESSION_KEY = 'duburi_admin_v36_session';

  /* ========================================================================
     PURE-JS SHA-256 (Works over HTTPS, HTTP, localhost, AND file://)
     ======================================================================== */
  function sha256Hex(str) {
    const bytes = new TextEncoder().encode(str);
    const bitLen = bytes.length * 8;
    const padLen = ((56 - ((bytes.length + 1) % 64)) + 64) % 64;
    const total = bytes.length + 1 + padLen + 8;
    const buf = new Uint8Array(total);
    buf.set(bytes);
    buf[bytes.length] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(total - 8, Math.floor(bitLen / 0x100000000), false);
    dv.setUint32(total - 4, bitLen >>> 0, false);

    const K = [
      0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
    ];
    let h0=0x6a09e667,h1=0xbb67ae85,h2=0x3c6ef372,h3=0xa54ff53a,h4=0x510e527f,h5=0x9b05688c,h6=0x1f83d9ab,h7=0x5be0cd19;
    const w = new Uint32Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));

    for (let i = 0; i < total; i += 64) {
      for (let j = 0; j < 16; j++) w[j] = dv.getUint32(i + j * 4, false);
      for (let j = 16; j < 64; j++) {
        const s0 = rotr(w[j-15], 7) ^ rotr(w[j-15], 18) ^ (w[j-15] >>> 3);
        const s1 = rotr(w[j-2], 17) ^ rotr(w[j-2], 19) ^ (w[j-2] >>> 10);
        w[j] = (w[j-16] + s0 + w[j-7] + s1) >>> 0;
      }
      let a=h0,b=h1,c=h2,d=h3,e=h4,f=h5,g=h6,h=h7;
      for (let j = 0; j < 64; j++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[j] + w[j]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h=g; g=f; f=e; e=(d + t1) >>> 0; d=c; c=b; b=a; a=(t1 + t2) >>> 0;
      }
      h0=(h0+a)>>>0; h1=(h1+b)>>>0; h2=(h2+c)>>>0; h3=(h3+d)>>>0;
      h4=(h4+e)>>>0; h5=(h5+f)>>>0; h6=(h6+g)>>>0; h7=(h7+h)>>>0;
    }
    return [h0,h1,h2,h3,h4,h5,h6,h7].map(v => v.toString(16).padStart(8, '0')).join('');
  }


  function makeSlug(title) {
    const base = String(title || 'writing')
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 64);
    return (base || 'writing') + '-' + Date.now().toString(36).slice(-4);
  }

  function formatDate(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso);
      if (isNaN(d.getTime())) return iso;
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (_) {
      return iso;
    }
  }

  function getWorkerApiTokenSafe() {
    try { return (localStorage.getItem('duburi_worker_admin_token') || '').trim(); } catch (_) { return ''; }
  }

  /* ========================================================================
     v44 UNIFIED AUTH, ROLES (RBAC), USERS, COMMENTS & BOOKMARKS ENGINE
     - Roles: 'admin' | 'moderator' (Moderator & Writer) | 'writer' | 'user'
     - Strict Permissions:
       * writer    -> Compose, edit, publish/unpublish writings
       * moderator -> Everything admin does on writings & comments, view users
                      (CANNOT change roles, CANNOT block, CANNOT remove users)
       * admin     -> Full authority including roles, block/unblock, remove users
       * user      -> Comment on writings, see Admin replies in Dashboard, reply
                      back to Admin, save writings, manage own profile/password
     ======================================================================== */
  const USERS_KEY = 'duburi_users_v44';
  const COMMENTS_KEY = 'duburi_comments_v44';
  const BOOKMARKS_KEY = 'duburi_bookmarks_v44';
  const SESSION_V44_KEY = 'duburi_session_v44';

  const DUBURI_MINI_LOGO =
    '<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<circle cx="16" cy="10.2" r="4.2" fill="#CC470A"/>' +
      '<path d="M5 20.4C9 17.4 12.5 17.4 16 20.4C19.5 23.4 23 23.4 27 20.4" stroke="#8CE2EC" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M8 25.4C10.8 23.4 13.4 23.4 16 25.4C18.6 27.4 21.2 27.4 24 25.4" stroke="#42B2C8" stroke-width="2" stroke-linecap="round"/>' +
    '</svg>';

  const BADGES_KEY = 'duburi_badges_v49';
  const SITE_SETTINGS_KEY = 'duburi_site_settings_v49';

  const BADGE_ICONS = {
    quill:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><line x1="16" y1="8" x2="2" y2="22"/><line x1="17.5" y1="15" x2="9" y2="15"/></svg>',
    feather:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    shield:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
    compass:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    sprout:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/></svg>',
    wave:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 10c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-2 5 0"/><path d="M2 16c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-2 5 0"/></svg>',
    pearl:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="7"/><path d="M9.5 9.5a3.5 3.5 0 0 1 4-1"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/></svg>',
    lantern:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6h6l2 5-2 7H9l-2-7 2-5z"/><path d="M10 3h4"/><path d="M9 21h6"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
    book:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4h7a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z"/><path d="M22 4h-7a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h8z"/></svg>',
    star:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    crown:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 18 2-10 4.5 4L12 5l2.5 7L19 8l2 10z"/><line x1="3" y1="21" x2="21" y2="21"/></svg>',
    spark:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/></svg>',
    award:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8.5" r="5.5"/><path d="M8.5 13.5 7 22l5-2.6L17 22l-1.5-8.5"/></svg>',
    heart:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>'
  };

  const BADGE_ICON_LABELS = {
    quill: 'Author Quill',
    feather: 'Writer Pen',
    shield: 'Moderator Shield',
    compass: 'Discovering Compass',
    sprout: 'Growing Sprout',
    wave: 'Ocean Depth',
    pearl: 'Wisdom Pearl',
    lantern: 'Lantern Guide',
    book: 'Student Book',
    star: 'Star Honor',
    crown: 'Crown',
    spark: 'Milestone Spark',
    award: 'Award Ribbon',
    heart: 'Sincere Heart'
  };

  const BADGE_COLORS = [
    { id: 'ocean',   label: 'Deep Ocean' },
    { id: 'coral',   label: 'Burnt Coral' },
    { id: 'emerald', label: 'Emerald' },
    { id: 'gold',    label: 'Warm Gold' },
    { id: 'indigo',  label: 'Indigo' },
    { id: 'plum',    label: 'Royal Plum' },
    { id: 'slate',   label: 'Calm Slate' }
  ];

  const CORE_BADGE_IDS = new Set(['b-author', 'b-writer', 'b-moderator', 'b-student']);
  const DEFAULT_BADGES = [
    { id: 'b-author',      name: 'Author',             short: 'Author',       icon: 'quill',   color: 'ocean',   scope: 'writer',    is_system: true },
    { id: 'b-writer',      name: 'Writer',             short: 'Writer',       icon: 'feather', color: 'coral',   scope: 'writer',    is_system: true },
    { id: 'b-moderator',   name: 'Moderator',          short: 'Moderator',    icon: 'shield',  color: 'indigo',  scope: 'moderator', is_system: true },
    { id: 'b-student',     name: 'Student',            short: 'Student',      icon: 'book',    color: 'emerald', scope: 'student',   is_system: true },
    { id: 'b-discovering', name: 'Discovering Level',  short: 'Discovering',  icon: 'compass', color: 'ocean',   scope: 'student',   is_system: false },
    { id: 'b-seeker',      name: 'Depth Seeker',       short: 'Depth Seeker', icon: 'pearl',   color: 'gold',    scope: 'student',   is_system: false },
    { id: 'b-lantern',     name: 'Lantern Bearer',     short: 'Lantern',      icon: 'lantern', color: 'plum',    scope: 'all',       is_system: false }
  ];

  function readBadges() {
    try {
      const raw = localStorage.getItem(BADGES_KEY);
      if (!raw) {
        const seeded = DEFAULT_BADGES.map(b => Object.assign({}, b));
        localStorage.setItem(BADGES_KEY, JSON.stringify(seeded));
        return seeded;
      }
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length) {
        let changed = false;
        // Only ensure the 4 core role badges stay present; allow Admin to permanently delete all other badges!
        arr.forEach(function (b) {
          if (b && !CORE_BADGE_IDS.has(b.id) && b.is_system) {
            b.is_system = false;
            changed = true;
          }
        });
        DEFAULT_BADGES.filter(d => CORE_BADGE_IDS.has(d.id)).forEach(function (def) {
          if (!arr.some(x => x && x.id === def.id)) {
            arr.push(Object.assign({}, def));
            changed = true;
          }
        });
        if (changed) localStorage.setItem(BADGES_KEY, JSON.stringify(arr));
        return arr;
      }
    } catch (_) {}
    const fb = DEFAULT_BADGES.map(b => Object.assign({}, b));
    localStorage.setItem(BADGES_KEY, JSON.stringify(fb));
    return fb;
  }

  function writeBadges(list) {
    localStorage.setItem(BADGES_KEY, JSON.stringify(list));
  }

  function createCustomBadge(data) {
    const sess = getSession();
    if (!sess || !canManageUsers(sess.role)) {
      throw new Error('Only Admin can create custom badges.');
    }
    const name = String(data.name || '').trim();
    const shortLabel = String(data.short || name).trim().slice(0, 22);
    if (name.length < 2) throw new Error('Please enter a badge name (at least 2 characters).');
    const icon = BADGE_ICONS[data.icon] ? data.icon : 'compass';
    const color = BADGE_COLORS.some(c => c.id === data.color) ? data.color : 'ocean';
    const scope = ['all', 'student', 'writer', 'moderator'].includes(data.scope) ? data.scope : 'all';

    const list = readBadges();
    const badge = {
      id: 'b-custom-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5),
      name: name,
      short: shortLabel || name.slice(0, 18),
      icon: icon,
      color: color,
      scope: scope,
      is_system: false
    };
    list.push(badge);
    writeBadges(list);
    return badge;
  }

  function deleteCustomBadge(badgeId) {
    const sess = getSession();
    if (!sess || !canManageUsers(sess.role)) {
      throw new Error('Only Admin can delete custom badges.');
    }
    const list = readBadges();
    const target = list.find(b => b.id === badgeId);
    if (!target) return true;
    if (CORE_BADGE_IDS.has(target.id)) throw new Error('Core role badges (Author, Writer, Moderator, Student) cannot be deleted.');
    writeBadges(list.filter(b => b.id !== badgeId));
    // Clean up deleted badge ID from all users
    const users = readLocalUsers();
    let changed = false;
    users.forEach(function (u) {
      if (Array.isArray(u.badges) && u.badges.includes(badgeId)) {
        u.badges = u.badges.filter(id => id !== badgeId);
        changed = true;
      }
    });
    if (changed) writeLocalUsers(users);
    notifyNavSync();
    return true;
  }

  function defaultBadgesForRole(role) {
    if (role === 'admin') return ['b-author'];
    if (role === 'writer') return ['b-writer', 'b-author'];
    if (role === 'moderator') return ['b-moderator'];
    return ['b-student'];
  }

  function syncRoleBadgesOnList(existingBadges, newRole) {
    const base = Array.isArray(existingBadges) ? existingBadges.slice() : [];
    const cleaned = base.filter(id => id !== 'b-writer' && id !== 'b-author' && id !== 'b-moderator');
    if (newRole === 'admin') {
      if (!cleaned.includes('b-author')) cleaned.unshift('b-author');
    } else if (newRole === 'writer') {
      if (!cleaned.includes('b-author')) cleaned.unshift('b-author');
      if (!cleaned.includes('b-writer')) cleaned.unshift('b-writer');
    } else if (newRole === 'moderator') {
      if (!cleaned.includes('b-moderator')) cleaned.unshift('b-moderator');
    } else {
      if (!cleaned.includes('b-student')) cleaned.unshift('b-student');
    }
    return Array.from(new Set(cleaned));
  }

  function getUserBadges(userOrId) {
    const catalog = readBadges();
    let badgeIds = [];
    if (userOrId && typeof userOrId === 'object') {
      if (Array.isArray(userOrId.badges)) {
        badgeIds = userOrId.badges;
      } else {
        const users = readLocalUsers();
        const found = users.find(x => (userOrId.id && x.id === userOrId.id) || (userOrId.email && x.email.toLowerCase() === String(userOrId.email).toLowerCase()));
        badgeIds = found && Array.isArray(found.badges) ? found.badges : defaultBadgesForRole(userOrId.role);
      }
    } else if (typeof userOrId === 'string') {
      const users = readLocalUsers();
      const found = users.find(x => x.id === userOrId || x.email.toLowerCase() === userOrId.toLowerCase());
      badgeIds = found && Array.isArray(found.badges) ? found.badges : [];
    }
    return badgeIds
      .map(id => catalog.find(b => b.id === id))
      .filter(Boolean);
  }

  function renderBadgePillHtml(badge, opts) {
    if (!badge) return '';
    const size = opts && opts.size === 'sm' ? ' duburi-badge--sm' : '';
    const useFull = Boolean(opts && opts.full);
    const ic = BADGE_ICONS[badge.icon] || BADGE_ICONS.compass;
    const label = useFull ? (badge.name || badge.short) : (badge.short || badge.name);
    return (
      '<span class="duburi-badge duburi-badge--' + escHtml(badge.color || 'ocean') + size + '" title="' + escHtml(badge.name) + '">' +
        '<span class="duburi-badge__ic" aria-hidden="true">' + ic + '</span>' +
        '<span class="duburi-badge__txt">' + escHtml(label) + '</span>' +
      '</span>'
    );
  }

  function renderUserBadgesHtml(userOrId, opts) {
    const badges = getUserBadges(userOrId);
    if (!badges.length) return '';
    const limit = (opts && opts.max) ? opts.max : badges.length;
    return badges.slice(0, limit).map(b => renderBadgePillHtml(b, opts)).join('');
  }

  async function toggleUserBadge(targetId, badgeId) {
    const sess = getSession();
    if (!sess || !canManageUsers(sess.role)) {
      throw new Error('Only Admin can assign or remove badges.');
    }
    const users = readLocalUsers();
    const u = users.find(x => x.id === targetId);
    if (!u) throw new Error('User not found.');
    if (!Array.isArray(u.badges)) u.badges = defaultBadgesForRole(u.role);
    const has = u.badges.includes(badgeId);
    if (has) {
      u.badges = u.badges.filter(id => id !== badgeId);
    } else {
      u.badges.push(badgeId);
    }
    writeLocalUsers(users);
    notifyNavSync();
    return !has;
  }

  function resolveWritingAuthor(w) {
    const users = readLocalUsers();
    let user = null;
    if (w && w.author_id) {
      user = users.find(u => u.id === w.author_id) || null;
    }
    if (!user && w && w.author_email) {
      user = users.find(u => u.email.toLowerCase() === String(w.author_email).toLowerCase()) || null;
    }
    if (!user) {
      const adminEmail = String(CFG.ADMIN_EMAIL || 'admin@duburi.org').trim().toLowerCase();
      user = users.find(u => u.role === 'admin' || u.email.toLowerCase() === adminEmail) || users[0] || null;
    }
    const name = (user && user.name) || (w && w.author_name) || CFG.ADMIN_NAME || 'Duburi';
    const role = (user && user.role) || 'admin';
    const badges = user ? getUserBadges(user) : getUserBadges({ role: 'admin', badges: ['b-author'] });
    return {
      id: user ? user.id : 'u-admin-primary',
      name: name,
      role: role,
      isAdmin: role === 'admin',
      badges: badges
    };
  }

  function readSiteSettings() {
    try {
      const raw = localStorage.getItem(SITE_SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) || {};
        const clamp0 = (v, fb) => {
          const n = parseInt(v, 10);
          return (Number.isFinite(n) && n >= 0 && n <= 12) ? n : fb;
        };
        const legacy = parseInt(parsed.homeFeaturedLimit, 10);
        const legOk = Number.isFinite(legacy) && legacy >= 0 && legacy <= 12;
        return {
          homeFeaturedDesktop: clamp0(parsed.homeFeaturedDesktop, legOk ? legacy : 3),
          homeFeaturedMobile: clamp0(parsed.homeFeaturedMobile, legOk ? Math.min(legacy, 2) : 2),
          homeFeaturedBooksDesktop: clamp0(parsed.homeFeaturedBooksDesktop, 3),
          homeFeaturedBooksMobile: clamp0(parsed.homeFeaturedBooksMobile, 2)
        };
      }
    } catch (_) {}
    return { homeFeaturedDesktop: 3, homeFeaturedMobile: 2, homeFeaturedBooksDesktop: 3, homeFeaturedBooksMobile: 2 };
  }

  function saveSiteSettings(next) {
    const current = readSiteSettings();
    const merged = Object.assign({}, current, next || {});
    const clamp0 = (v, fb) => {
      const n = parseInt(v, 10);
      return (Number.isFinite(n) && n >= 0 && n <= 12) ? n : fb;
    };
    merged.homeFeaturedDesktop = clamp0(merged.homeFeaturedDesktop, 3);
    merged.homeFeaturedMobile = clamp0(merged.homeFeaturedMobile, 2);
    merged.homeFeaturedBooksDesktop = clamp0(merged.homeFeaturedBooksDesktop, 3);
    merged.homeFeaturedBooksMobile = clamp0(merged.homeFeaturedBooksMobile, 2);
    localStorage.setItem(SITE_SETTINGS_KEY, JSON.stringify(merged));
    return merged;
  }

  const ROLES_STORE_KEY = 'duburi_roles_v81';
  const WORKER_SESSION_KEY = 'duburi_worker_session_v81';
  const DEFAULT_ROLES_CATALOG = [
    { slug: 'admin',     name: 'Admin',            can_write: true,  can_publish_books: true,  can_upload_media: true,  can_manage_comments: true,  can_manage_users: true,  can_access_dashboard: true,  is_system: true },
    { slug: 'writer',    name: 'Writer',           can_write: true,  can_publish_books: true,  can_upload_media: true,  can_manage_comments: false, can_manage_users: false, can_access_dashboard: true,  is_system: true },
    { slug: 'author',    name: 'Author',           can_write: true,  can_publish_books: true,  can_upload_media: true,  can_manage_comments: false, can_manage_users: false, can_access_dashboard: true,  is_system: false },
    { slug: 'moderator', name: 'Moderator',        can_write: false, can_publish_books: false, can_upload_media: true,  can_manage_comments: true,  can_manage_users: false, can_access_dashboard: true,  is_system: true },
    { slug: 'tutor',     name: 'Tutor',            can_write: false, can_publish_books: false, can_upload_media: false, can_manage_comments: false, can_manage_users: false, can_access_dashboard: true,  is_system: true },
    { slug: 'student',   name: 'Student',          can_write: false, can_publish_books: false, can_upload_media: true,  can_manage_comments: false, can_manage_users: false, can_access_dashboard: true,  is_system: false },
    { slug: 'user',      name: 'Member / Student', can_write: false, can_publish_books: false, can_upload_media: true,  can_manage_comments: false, can_manage_users: false, can_access_dashboard: true,  is_system: true }
  ];

  function readRolesCatalog() {
    try {
      const raw = localStorage.getItem(ROLES_STORE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length) return arr;
      }
    } catch (_) {}
    return DEFAULT_ROLES_CATALOG.map(r => Object.assign({}, r));
  }

  function writeRolesCatalog(list) {
    try { localStorage.setItem(ROLES_STORE_KEY, JSON.stringify(list)); } catch (_) {}
  }

  function findRoleDef(roleSlug) {
    const slug = String(roleSlug || 'user').trim().toLowerCase();
    const list = readRolesCatalog();
    return list.find(r => r && r.slug === slug) || DEFAULT_ROLES_CATALOG.find(r => r.slug === slug) || null;
  }

  function getRoleLabel(role) {
    const def = findRoleDef(role);
    if (def && def.name) return def.name;
    const s = String(role || 'Student').trim();
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function hasStudioAccess(role) {
    const def = findRoleDef(role);
    if (!def) return false;
    return Boolean(def.can_manage_users || def.can_write || def.can_publish_books || def.can_manage_comments);
  }

  function canWrite(role) {
    const def = findRoleDef(role);
    return Boolean(def && (def.can_manage_users || def.can_write || def.can_publish_books));
  }


  function canManageComments(role) {
    const def = findRoleDef(role);
    return Boolean(def && (def.can_manage_users || def.can_manage_comments));
  }

  function canDeleteWritings(role) {
    const def = findRoleDef(role);
    return Boolean(def && def.can_manage_users);
  }

  function canViewUsers(role) {
    const def = findRoleDef(role);
    return Boolean(def && (def.can_manage_users || def.can_manage_comments));
  }

  function canManageUsers(role) {
    const def = findRoleDef(role);
    return Boolean(def && def.can_manage_users);
  }

  function getWorkerSessionToken() {
    try { return (localStorage.getItem(WORKER_SESSION_KEY) || '').trim(); } catch (_) { return ''; }
  }

  function setWorkerSessionToken(tok) {
    try {
      const c = String(tok || '').trim();
      if (c) localStorage.setItem(WORKER_SESSION_KEY, c);
      else localStorage.removeItem(WORKER_SESSION_KEY);
    } catch (_) {}
  }

  function buildDuburiAuthHeaders(extra) {
    const h = Object.assign({}, extra || {});
    const sess = getSession();
    const wSessTok = getWorkerSessionToken();
    const extTok = getWorkerApiTokenSafe();
    if (wSessTok) h['X-Duburi-Session'] = wSessTok;
    if (sess && sess.email) {
      h['X-Duburi-User-Email'] = String(sess.email).trim().toLowerCase();
      h['X-Duburi-User-Role'] = String(sess.role || 'user').trim().toLowerCase();
    }
    if (extTok) {
      h['Authorization'] = 'Bearer ' + extTok;
    } else if (wSessTok) {
      h['Authorization'] = 'Bearer ' + wSessTok;
    }
    return h;
  }

  async function syncWorkerSession(sessInput) {
    const sess = sessInput || getSession();
    if (!sess || !sess.email) return null;
    if (!sessInput && window.__duburiSessionSyncPromise) {
      return await window.__duburiSessionSyncPromise;
    }
    const run = (async function () {
    try {
      const res = await fetch('/api/auth/session', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          id: sess.id || '',
          email: sess.email,
          name: sess.name || '',
          gender: sess.gender || '',
          role: sess.role || 'user',
          password_hash: sess.password_hash || ''
        })
      });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        if (data && data.ok && data.sessionToken) {
          setWorkerSessionToken(data.sessionToken);
          return data;
        }
      }
    } catch (_) {}
    return null;
    })();
    if (!sessInput) {
      window.__duburiSessionSyncPromise = run;
      run.finally(function () { window.__duburiSessionSyncPromise = null; });
    }
    return await run;
  }

  async function clearWorkerSession() {
    setWorkerSessionToken('');
    try {
      await fetch('/api/auth/session', { method: 'DELETE', credentials: 'include' }).catch(() => {});
    } catch (_) {}
  }

  async function syncRolesFromWorker() {
    try {
      const res = await fetch('/api/roles', {
        credentials: 'include',
        headers: buildDuburiAuthHeaders({ 'Accept': 'application/json' })
      });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        if (data && data.ok && Array.isArray(data.roles) && data.roles.length) {
          writeRolesCatalog(data.roles);
          return data.roles;
        }
      }
    } catch (_) {}
    return readRolesCatalog();
  }

  async function upsertRoleDef(rolePayload) {
    const name = String(rolePayload && rolePayload.name || '').trim().slice(0, 40);
    const slug = makeSlug(rolePayload.slug || name);
    if (!name || !slug) throw new Error('Role name is required.');
    const canWriteFlag = Boolean(rolePayload.can_write);
    const canBooksFlag = Boolean(rolePayload.can_publish_books);
    const canCommentsFlag = Boolean(rolePayload.can_manage_comments);
    const canDashFlag = Boolean(rolePayload.can_access_dashboard || canWriteFlag || canBooksFlag || canCommentsFlag);
    const canUploadFlag = rolePayload.can_upload_media !== undefined
      ? Boolean(rolePayload.can_upload_media)
      : (canWriteFlag || canBooksFlag || canDashFlag);

    const list = readRolesCatalog();
    const idx = list.findIndex(r => r.slug === slug);
    const rec = {
      slug: slug,
      name: name,
      can_write: canWriteFlag,
      can_publish_books: canBooksFlag,
      can_upload_media: canUploadFlag,
      can_manage_comments: canCommentsFlag,
      can_manage_users: idx >= 0 ? Boolean(list[idx].can_manage_users) : false,
      can_access_dashboard: canDashFlag,
      is_system: idx >= 0 ? Boolean(list[idx].is_system) : false
    };
    if (idx >= 0) list[idx] = rec;
    else list.push(rec);
    writeRolesCatalog(list);

    try {
      const res = await fetch('/api/roles/' + encodeURIComponent(slug), {
        method: 'PUT',
        credentials: 'include',
        headers: buildDuburiAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(rec)
      });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        if (data && data.ok && Array.isArray(data.roles)) {
          writeRolesCatalog(data.roles);
          return data.roles;
        }
      }
    } catch (_) {}
    return list;
  }

  async function deleteCustomRoleDef(slug) {
    const clean = String(slug || '').trim().toLowerCase();
    const list = readRolesCatalog();
    const target = list.find(r => r.slug === clean);
    if (target && target.is_system) throw new Error('Core system roles cannot be deleted.');
    const next = list.filter(r => r.slug !== clean);
    writeRolesCatalog(next);

    const users = readLocalUsers();
    let changed = false;
    users.forEach(function (u) {
      if (u && u.role === clean) { u.role = 'user'; changed = true; }
    });
    if (changed) writeLocalUsers(users);

    try {
      await fetch('/api/roles/' + encodeURIComponent(clean), {
        method: 'DELETE',
        credentials: 'include',
        headers: buildDuburiAuthHeaders()
      }).catch(() => {});
    } catch (_) {}
    return next;
  }

  window.duburiAuthHeaders = buildDuburiAuthHeaders;
  window.duburiSyncWorkerSession = syncWorkerSession;

  function formatDateTime(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return formatDate(iso);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (_) {
      return iso;
    }
  }

  function getInitial(name) {
    const s = String(name || 'D').trim();
    return (s.charAt(0) || 'D').toUpperCase();
  }

  function notifyNavSync() {
    if (typeof window.duburiSyncAccountNav === 'function') {
      window.duburiSyncAccountNav();
    }
  }

  function resolveWorkerAudioSrc(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (/^(?:https?:\/\/|blob:|data:audio\/)/i.test(s)) return s;
    if (s.startsWith('/media/')) return s;
    let clean = s.replace(/^\/+/, '');
    if (clean.startsWith('api/audio/')) clean = clean.slice('api/audio/'.length);
    else if (clean.startsWith('media/')) clean = clean.slice('media/'.length);
    return '/media/' + clean.split('/').filter(Boolean).map(encodeURIComponent).join('/');
  }

  function validateAudioUploadFile(file) {
    if (!file) throw new Error('No audio file selected.');
    const mime = String(file.type || '').toLowerCase();
    const name = String(file.name || '').toLowerCase();
    const ok =
      mime === 'audio/mpeg' || mime === 'audio/mp3' || mime === 'audio/mp4' || mime === 'audio/x-m4a' || mime === 'audio/m4a' ||
      name.endsWith('.mp3') || name.endsWith('.m4a');
    if (!ok) throw new Error('Please upload an .mp3 or .m4a audio file.');
    if (file.size > 50 * 1024 * 1024) throw new Error('Audio file exceeds 50 MB limit.');
  }

  async function uploadWritingAudioToR2(file, slugHint, langCode) {
    validateAudioUploadFile(file);
    if (!getWorkerSessionToken() && getSession()) {
      await syncWorkerSession();
    }

    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'audio');
      fd.append('slug', makeSlug(slugHint || 'writing'));
      fd.append('lang', langCode === 'bn' ? 'bn' : 'en');
      const res = await fetch('/api/media/upload', {
        method: 'POST',
        credentials: 'include',
        headers: buildDuburiAuthHeaders(),
        body: fd
      });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (ct.includes('application/json')) {
        const data = await res.json();
        if (res.ok && data && data.ok && data.url) {
          return { source: 'r2', url: data.url };
        }
        if (res.status === 401 || res.status === 403 || res.status === 503) {
          throw new Error(data.error || 'You do not have permission to upload audio to R2.');
        }
        if (!res.ok) throw new Error(data.error || 'R2 audio upload failed.');
      }
    } catch (err) {
      if (err && /permission|sign in|R2|Unsupported|limit|blocked/i.test(err.message)) throw err;
    }

    const isLocalHost = location.protocol === 'file:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!isLocalHost) {
      throw new Error('Could not upload audio to Cloudflare R2. Please check your connection and try again.');
    }
    if (file.size <= 3.5 * 1024 * 1024) {
      const dataUrl = await new Promise(function (resolve, reject) {
        const reader = new FileReader();
        reader.onload = function () { resolve(String(reader.result || '')); };
        reader.onerror = function () { reject(new Error('Could not read audio file.')); };
        reader.readAsDataURL(file);
      });
      return { source: 'local', url: dataUrl };
    }
    return { source: 'local', url: URL.createObjectURL(file) };
  }

  function formatAudioTime(sec) {
    const s = Number(sec);
    if (!Number.isFinite(s) || s < 0) return '0:00';
    const mins = Math.floor(s / 60);
    const rem = Math.floor(s % 60);
    return mins + ':' + (rem < 10 ? '0' : '') + rem;
  }

  function getSafeRedirect() {
    const params = new URLSearchParams(window.location.search);
    const r = params.get('redirect') || '';
    if (!r) return '';
    // Strictly allow relative internal .html pages only (blocks open redirects)
    if (/^[a-z0-9_-]+\.html(\?[a-zA-Z0-9_=&%+-]*)?(#[a-zA-Z0-9_-]+)?$/.test(r)) {
      return r;
    }
    return '';
  }


  /* ========================================================================
     CONTENT ACCESS CONTROL: LOGIN-REQUIRED FULL VIEW & PRIVATE USER ACCESS
     ======================================================================== */
  function normalizeAllowedUsers(raw) {
    let arr = raw;
    if (typeof raw === 'string') {
      try { arr = JSON.parse(raw); } catch (_) { arr = raw.split(','); }
    }
    if (!Array.isArray(arr)) return [];
    return Array.from(new Set(
      arr.map(x => String(x || '').trim().toLowerCase()).filter(Boolean)
    ));
  }

  function isPrivateItem(item) {
    return Boolean(item && item.access_level === 'private');
  }

  function canSeeWritingPreview(w, sess) {
    if (!w) return false;
    if (!isPrivateItem(w)) return true;
    if (!sess || !sess.email) return false;
    const role = String(sess.role || '').toLowerCase();
    if (role === 'admin') return true;
    const email = String(sess.email).trim().toLowerCase();
    if (w.author_email && String(w.author_email).trim().toLowerCase() === email) return true;
    return normalizeAllowedUsers(w.allowed_users).includes(email);
  }

  function checkWritingReadAccess(w, sess) {
    // All non-private Writings are 100% free to read and listen to
    if (!isPrivateItem(w)) {
      return { allowed: true, reason: 'free' };
    }
    if (!sess || !sess.email) {
      return { allowed: false, reason: 'login_required' };
    }
    const role = String(sess.role || '').toLowerCase();
    if (role === 'admin') return { allowed: true, reason: 'admin' };
    const email = String(sess.email).trim().toLowerCase();
    if (w && w.author_email && String(w.author_email).trim().toLowerCase() === email) {
      return { allowed: true, reason: 'author' };
    }
    const allowedList = normalizeAllowedUsers(w.allowed_users);
    if (allowedList.includes(email)) return { allowed: true, reason: 'granted' };
    return { allowed: false, reason: 'private_restricted' };
  }

  function renderAccessChecklistHtml(usersList, selectedEmails, searchTerm) {
    const selSet = new Set(normalizeAllowedUsers(selectedEmails));
    const q = String(searchTerm || '').trim().toLowerCase();

    const byEmail = {};
    (Array.isArray(usersList) ? usersList : []).forEach(function (u) {
      if (!u || !u.email) return;
      const em = String(u.email).trim().toLowerCase();
      if (u.role === 'admin') return;
      byEmail[em] = { email: em, name: u.name || em, role: u.role || 'user', registered: true };
    });
    selSet.forEach(function (em) {
      if (!byEmail[em]) {
        byEmail[em] = { email: em, name: em, role: 'invited', registered: false };
      }
    });

    const items = Object.values(byEmail)
      .filter(function (u) {
        if (!q) return true;
        return (u.name.toLowerCase().includes(q) || u.email.includes(q));
      })
      .sort(function (a, b) {
        const aOn = selSet.has(a.email) ? 0 : 1;
        const bOn = selSet.has(b.email) ? 0 : 1;
        if (aOn !== bOn) return aOn - bOn;
        return a.name.localeCompare(b.name);
      });

    if (!items.length) {
      return '<div class="access-users-empty">No matching users found. You can also grant access to any email above.</div>';
    }

    return items.map(function (u) {
      const checked = selSet.has(u.email);
      const roleLabel = u.registered ? getRoleLabel(u.role) : 'Invited Email';
      return (
        '<label class="access-user-row' + (checked ? ' is-selected' : '') + '">' +
          '<input type="checkbox" value="' + escHtml(u.email) + '"' + (checked ? ' checked' : '') + '>' +
          '<span class="access-user-row__info">' +
            '<strong>' + escHtml(u.name) + '</strong>' +
            '<span>' + escHtml(u.email) + '</span>' +
          '</span>' +
          '<span class="access-user-row__role">' + escHtml(roleLabel) + '</span>' +
        '</label>'
      );
    }).join('');
  }

  /* ---- LOCAL USERS STORE (with clean sample members for instant preview) ---- */
  function seedLocalUsers() {
    const adminEmail = String(CFG.ADMIN_EMAIL || 'admin@duburi.org').trim().toLowerCase();
    return [
      {
        id: 'u-admin-primary',
        email: adminEmail,
        name: CFG.ADMIN_NAME || 'Duburi',
        bio: 'Founder & Author at Duburi.',
        role: 'admin',
        badges: ['b-author'],
        is_blocked: false,
        password_hash: CFG.ADMIN_PASSWORD_HASH,
        created_at: '2026-10-01T08:00:00.000Z'
      },
      {
        id: 'u-member-tariq',
        email: 'tariq@duburi-demo.org',
        name: 'Tariq Hasan',
        bio: 'Student of Tazkiyah and daily reflections.',
        role: 'user',
        badges: ['b-student', 'b-discovering'],
        is_blocked: false,
        password_hash: sha256Hex('tariq@duburi-demo.org::member123'),
        created_at: '2026-11-18T11:30:00.000Z'
      },
      {
        id: 'u-member-amina',
        email: 'amina@duburi-demo.org',
        name: 'Amina Rahman',
        bio: 'Reader from Dhaka.',
        role: 'user',
        badges: ['b-student'],
        is_blocked: false,
        password_hash: sha256Hex('amina@duburi-demo.org::member123'),
        created_at: '2026-11-24T14:15:00.000Z'
      }
    ];
  }

  function readLocalUsers() {
    try {
      const raw = localStorage.getItem(USERS_KEY);
      if (!raw) {
        const seeded = seedLocalUsers();
        localStorage.setItem(USERS_KEY, JSON.stringify(seeded));
        return seeded;
      }
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length) {
        // Ensure primary admin record stays synced with CFG.ADMIN_EMAIL & repairs empty hash
        const adminEmail = String(CFG.ADMIN_EMAIL || 'admin@duburi.org').trim().toLowerCase();
        const adminRec = arr.find(u => u && u.email && u.email.toLowerCase() === adminEmail);
        if (!adminRec) {
          arr.unshift(seedLocalUsers()[0]);
          localStorage.setItem(USERS_KEY, JSON.stringify(arr));
        } else if (!adminRec.password_hash && CFG.ADMIN_PASSWORD_HASH) {
          adminRec.password_hash = CFG.ADMIN_PASSWORD_HASH;
          localStorage.setItem(USERS_KEY, JSON.stringify(arr));
        }
        let bChanged = false;
        arr.forEach(function (u) {
          if (u && !Array.isArray(u.badges)) {
            u.badges = defaultBadgesForRole(u.role);
            bChanged = true;
          }
        });
        if (!localStorage.getItem('duburi_v63_name_migrated')) {
          arr.forEach(function (u) {
            if (u && u.role === 'admin' && u.name === 'Duburi Editorial') {
              u.name = 'Duburi';
              bChanged = true;
            }
          });
          try {
            const sRaw = localStorage.getItem(SESSION_V44_KEY);
            if (sRaw) {
              const sObj = JSON.parse(sRaw);
              if (sObj && sObj.role === 'admin' && sObj.name === 'Duburi Editorial') {
                sObj.name = 'Duburi';
                localStorage.setItem(SESSION_V44_KEY, JSON.stringify(sObj));
              }
            }
          } catch (_) {}
          localStorage.setItem('duburi_v63_name_migrated', '1');
        }
        if (bChanged) localStorage.setItem(USERS_KEY, JSON.stringify(arr));
        return arr;
      }
    } catch (_) {}
    const fallback = seedLocalUsers();
    localStorage.setItem(USERS_KEY, JSON.stringify(fallback));
    return fallback;
  }

  function writeLocalUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  /* ---- LOCAL COMMENTS STORE (with realistic sample thread + pending comment) ---- */
  function seedLocalComments() {
    const adminEmail = String(CFG.ADMIN_EMAIL || 'admin@duburi.org').trim().toLowerCase();
    return [
      {
        id: 'c-seed-root-1',
        writing_id: 'w-surface-to-depth-01',
        writing_slug: 'from-the-surface-to-the-depth-why-the-heart-tires',
        writing_title: 'From the Surface to the Depths: Why the Heart Tires Before the Body',
        parent_id: null,
        root_id: 'c-seed-root-1',
        user_id: 'u-member-tariq',
        author_name: 'Tariq Hasan',
        author_email: 'tariq@duburi-demo.org',
        author_role: 'user',
        body: 'SubhanAllah, the point about slowing down just one daily prayer really resonated with me. I have been rushing through Maghrib for months without noticing how scattered my heart became.',
        is_read_by_user: true,
        is_read_by_admin: true,
        created_at: '2026-11-30T09:15:00.000Z'
      },
      {
        id: 'c-seed-rep-1',
        writing_id: 'w-surface-to-depth-01',
        writing_slug: 'from-the-surface-to-the-depth-why-the-heart-tires',
        writing_title: 'From the Surface to the Depths: Why the Heart Tires Before the Body',
        parent_id: 'c-seed-root-1',
        root_id: 'c-seed-root-1',
        user_id: 'u-admin-primary',
        author_name: CFG.ADMIN_NAME || 'Duburi',
        author_email: adminEmail,
        author_role: 'admin',
        body: 'Wa iyyakum, Tariq. Guarding even one unhurried prayer each evening quietly anchors the rest of the day. May Allah place deep sakinah in your Maghrib and beyond.',
        is_read_by_user: false,
        is_read_by_admin: true,
        created_at: '2026-11-30T11:40:00.000Z'
      },
      {
        id: 'c-seed-root-2',
        writing_id: 'w-lantern-keeper-story-01',
        writing_slug: 'the-quiet-lantern-before-fajr',
        writing_title: 'The Quiet Lantern Before Fajr',
        parent_id: null,
        root_id: 'c-seed-root-2',
        user_id: 'u-member-amina',
        author_name: 'Amina Rahman',
        author_email: 'amina@duburi-demo.org',
        author_role: 'user',
        body: 'The metaphor of hidden stitching inside the book spine stayed with me all afternoon. JazakAllahu khayran for writing stories that heal instead of rushing.',
        is_read_by_user: true,
        is_read_by_admin: false,
        created_at: '2026-11-30T15:20:00.000Z'
      }
    ];
  }

  function readLocalComments() {
    try {
      const raw = localStorage.getItem(COMMENTS_KEY);
      if (!raw) {
        const seeded = seedLocalComments();
        localStorage.setItem(COMMENTS_KEY, JSON.stringify(seeded));
        return seeded;
      }
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        return arr;
      }
    } catch (_) {}
    return [];
  }

  function writeLocalComments(list) {
    localStorage.setItem(COMMENTS_KEY, JSON.stringify(list));
  }

  /* ---- LOCAL BOOKMARKS STORE ---- */
  function readLocalBookmarks() {
    try {
      const raw = localStorage.getItem(BOOKMARKS_KEY);
      if (!raw) return {};
      return JSON.parse(raw) || {};
    } catch (_) {
      return {};
    }
  }

  function writeLocalBookmarks(map) {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(map));
  }

  /* ---- UNIFIED SESSION MANAGER ---- */
  function saveSession(sess) {
    localStorage.setItem(SESSION_V44_KEY, JSON.stringify(sess));
    if (hasStudioAccess(sess.role)) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
    notifyNavSync();
  }

  function signOut() {
    localStorage.removeItem(SESSION_V44_KEY);
    localStorage.removeItem(SESSION_KEY);
    clearWorkerSession();
    notifyNavSync();
  }

  function getSession() {
    try {
      let raw = localStorage.getItem(SESSION_V44_KEY);
      if (!raw) {
        // Seamless migration from v43 admin session
        const leg = localStorage.getItem(SESSION_KEY);
        if (leg) {
          const ls = JSON.parse(leg);
          if (ls && ls.email && (!ls.expiresAt || Date.now() <= ls.expiresAt)) {
            const adminEmail = String(CFG.ADMIN_EMAIL || 'admin@duburi.org').trim().toLowerCase();
            if (ls.email.toLowerCase() === adminEmail) {
              const migrated = {
                mode: ls.mode || 'local',
                id: 'u-admin-primary',
                email: ls.email.toLowerCase(),
                name: CFG.ADMIN_NAME || 'Duburi',
                role: 'admin',
                token: ls.token || 'local-admin-session',
                expiresAt: ls.expiresAt || (Date.now() + 1000 * 60 * 60 * 24 * 7)
              };
              localStorage.setItem(SESSION_V44_KEY, JSON.stringify(migrated));
              raw = JSON.stringify(migrated);
            }
          }
        }
      }
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s || !s.email) return null;
      if (s.expiresAt && Date.now() > s.expiresAt) {
        signOut();
        return null;
      }
      // Refresh local role/block state when present in local cache without wiping valid D1 sessions
      if (s.mode !== 'cloud') {
        const users = readLocalUsers();
        const u = users.find(x => x.email.toLowerCase() === s.email.toLowerCase());
        if (u) {
          if (u.is_blocked) {
            signOut();
            return null;
          }
          s.id = u.id;
          s.name = u.name;
          s.bio = u.bio || '';
          s.role = u.role;
          s.created_at = u.created_at;
        }
      }
      return s;
    } catch (_) {
      return null;
    }
  }




  async function signIn(emailInput, passwordInput) {
    const email = String(emailInput || '').trim().toLowerCase();
    const pass = String(passwordInput || '');

    if (!email || !pass) {
      throw new Error('Please enter both your email address and password.');
    }


    // Verify against Cloudflare D1 first (supports cross-device Admin password resets!)
    let d1User = null;
    let d1SessionToken = '';
    try {
      const d1Res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ email: email, password: pass })
      });
      const d1Data = await d1Res.json().catch(() => null);
      if (d1Res.status === 401 || d1Res.status === 403) {
        throw new Error((d1Data && d1Data.error) || 'Incorrect password. Please verify and try again.');
      }
      if (d1Res.ok && d1Data && d1Data.ok && d1Data.matched && d1Data.user) {
        d1User = d1Data.user;
        if (d1Data.sessionToken) {
          d1SessionToken = String(d1Data.sessionToken);
          setWorkerSessionToken(d1SessionToken);
        }
      }
    } catch (netErr) {
      if (netErr && /Incorrect password|blocked/i.test(String(netErr.message || ''))) {
        throw netErr;
      }
    }

    const users = readLocalUsers();
    let user = users.find(u => u.email.toLowerCase() === email);
    if (d1User) {
      if (!user) {
        user = {
          id: d1User.id || ('u-' + email),
          email: email,
          name: d1User.name || email.split('@')[0],
          gender: d1User.gender || '',
          bio: '',
          role: d1User.role || 'user',
          badges: defaultBadgesForRole(d1User.role || 'user'),
          is_blocked: Boolean(d1User.is_blocked),
          password_hash: d1User.password_hash || sha256Hex(email + '::' + pass),
          created_at: new Date().toISOString()
        };
        users.push(user);
      } else {
        user.password_hash = d1User.password_hash || sha256Hex(email + '::' + pass);
        if (d1User.role) user.role = d1User.role;
        if (d1User.name) user.name = d1User.name;
        user.is_blocked = Boolean(d1User.is_blocked);
      }
      writeLocalUsers(users);
    } else {
      if (!user) {
        throw new Error('No account found for this email. Please check your email or create an account.');
      }
      if (user.is_blocked) {
        throw new Error('This account has been blocked by an administrator and cannot sign in.');
      }
      const computed = sha256Hex(email + '::' + pass);
      if (computed !== user.password_hash) {
        throw new Error('Incorrect password. Please verify and try again.');
      }
    }
    const sess = {
      mode: d1User ? 'cloud' : 'local',
      id: user.id,
      email: user.email.toLowerCase(),
      name: user.name,
      gender: user.gender || '',
      bio: user.bio || '',
      role: user.role,
      password_hash: user.password_hash || '',
      created_at: user.created_at,
      token: 'local-session-' + user.id,
      expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 14
    };
    saveSession(sess);
    if (!d1SessionToken) {
      try {
        const synced = await syncWorkerSession(sess);
        if (synced && synced.ok && synced.user) {
          sess.mode = 'cloud';
          if (synced.user.role) sess.role = synced.user.role;
          if (synced.user.name) sess.name = synced.user.name;
          if (synced.user.gender) sess.gender = synced.user.gender;
          saveSession(sess);
        }
      } catch (_) {}
    }
    return sess;
  }

  async function signUp(nameInput, emailInput, passwordInput, genderInput) {
    const rawG = String(genderInput || '').trim().toLowerCase();
    const gender = (rawG === 'male' || rawG === 'female') ? rawG : '';
    const name = String(nameInput || '').trim();
    const email = String(emailInput || '').trim().toLowerCase();
    const pass = String(passwordInput || '');

    if (name.length < 2) throw new Error('Please enter your full name (at least 2 characters).');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Please enter a valid email address.');
    if (pass.length < 6) throw new Error('Password must be at least 6 characters long.');

    const adminEmail = String(CFG.ADMIN_EMAIL || 'admin@duburi.org').trim().toLowerCase();
    if (email === adminEmail) {
      throw new Error('This email is reserved for the Duburi administrator. Please sign in instead.');
    }

    // Persist new user directly in Cloudflare D1 first so accounts survive deploys & work cross-device
    let d1Reg = null;
    try {
      const regRes = await fetch('/api/auth/register', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ name: name, email: email, password: pass, gender: gender })
      });
      const ct = (regRes.headers.get('Content-Type') || '').toLowerCase();
      const regData = ct.includes('application/json') ? await regRes.json().catch(() => null) : null;
      if (regRes.status === 400 || regRes.status === 403 || regRes.status === 409) {
        throw new Error((regData && regData.error) || 'Could not create account.');
      }
      if (regRes.ok && regData && regData.ok && regData.user) {
        d1Reg = regData;
        if (regData.sessionToken) setWorkerSessionToken(regData.sessionToken);
      }
    } catch (netErr) {
      if (netErr && /already exists|reserved|at least|valid email|too long|Could not create account/i.test(String(netErr.message || ''))) {
        throw netErr;
      }
    }

    const users = readLocalUsers();
    if (!d1Reg && users.some(u => u.email.toLowerCase() === email)) {
      throw new Error('An account with this email already exists. Please sign in instead.');
    }
    const uSrc = d1Reg && d1Reg.user ? d1Reg.user : null;
    const newUser = {
      id: (uSrc && uSrc.id) || ('u-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6)),
      email: email,
      name: (uSrc && uSrc.name) || name,
      gender: (uSrc && uSrc.gender) || gender,
      bio: '',
      role: (uSrc && uSrc.role) || 'user',
      badges: ['b-student'],
      is_blocked: false,
      password_hash: (uSrc && uSrc.password_hash) || sha256Hex(email + '::' + pass),
      created_at: (uSrc && uSrc.created_at) || new Date().toISOString()
    };
    const existIdx = users.findIndex(u => u.email.toLowerCase() === email);
    if (existIdx >= 0) users[existIdx] = Object.assign({}, users[existIdx], newUser);
    else users.push(newUser);
    writeLocalUsers(users);

    const sess = {
      mode: d1Reg ? 'cloud' : 'local',
      id: newUser.id,
      email: newUser.email,
      name: newUser.name,
      gender: newUser.gender,
      bio: '',
      role: newUser.role,
      password_hash: newUser.password_hash,
      created_at: newUser.created_at,
      token: (d1Reg && d1Reg.sessionToken) || ('local-session-' + newUser.id),
      expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 14
    };
    saveSession(sess);
    if (!d1Reg) {
      try { await syncWorkerSession(sess); } catch (_) {}
    }
    return sess;
  }

  async function updateOwnProfile(newName, newBio, newGender) {
    const rawG = String(newGender || '').trim().toLowerCase();
    const gender = (rawG === 'male' || rawG === 'female') ? rawG : '';
    const sess = getSession();
    if (!sess) throw new Error('Please sign in first.');
    const name = String(newName || '').trim();
    const bio = String(newBio || '').trim().slice(0, 160);
    if (name.length < 2) throw new Error('Display name must be at least 2 characters.');

    const users = readLocalUsers();
    let u = users.find(x => x.id === sess.id || x.email.toLowerCase() === String(sess.email || '').toLowerCase());
    if (!u) {
      u = {
        id: sess.id,
        email: String(sess.email || '').toLowerCase(),
        name: name,
        gender: gender,
        bio: bio,
        role: sess.role || 'user',
        badges: defaultBadgesForRole(sess.role || 'user'),
        is_blocked: false,
        password_hash: sess.password_hash || '',
        created_at: sess.created_at || new Date().toISOString()
      };
      users.push(u);
    } else {
      u.name = name;
      u.bio = bio;
      u.gender = gender;
    }
    writeLocalUsers(users);

    // Sync updated display name to local comments by this user
    const comments = readLocalComments();
    let changed = false;
    comments.forEach(c => {
      if (c.user_id === sess.id) { c.author_name = name; changed = true; }
    });
    if (changed) writeLocalComments(comments);

    sess.name = name;
    sess.bio = bio;
    sess.gender = gender;
    saveSession(sess);
    try { await syncWorkerSession(sess); } catch (_) {}
    return sess;
  }

  async function updateOwnPassword(curPw, newPw) {
    const sess = getSession();
    if (!sess) throw new Error('Please sign in first.');
    if (!newPw || newPw.length < 6) throw new Error('New password must be at least 6 characters.');


    const users = readLocalUsers();
    const u = users.find(x => x.id === sess.id);
    if (!u) throw new Error('Account not found.');
    if (sha256Hex(u.email.toLowerCase() + '::' + curPw) !== u.password_hash) {
      throw new Error('Current password is incorrect.');
    }
    u.password_hash = sha256Hex(u.email.toLowerCase() + '::' + newPw);
    writeLocalUsers(users);
    sess.password_hash = u.password_hash;
    saveSession(sess);
    try { await syncWorkerSession(sess, true); } catch (_) {}
    return true;
  }

  /* ---- USER MANAGEMENT (D1 SOURCE OF TRUTH — ADMIN FULL CONTROL / MODERATOR VIEW-ONLY) ---- */
  async function fetchUsers() {
    const sess = getSession();
    if (!sess || !canViewUsers(sess.role)) return [];
    const localList = readLocalUsers();
    try {
      if (!getWorkerSessionToken()) await syncWorkerSession(sess);
      const res = await fetch('/api/users', {
        credentials: 'include',
        headers: buildDuburiAuthHeaders({ 'Accept': 'application/json' })
      });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json().catch(() => null);
        if (data && data.ok && Array.isArray(data.users)) {
          const localByEmail = new Map();
          localList.forEach((lu) => {
            if (lu && lu.email) localByEmail.set(String(lu.email).trim().toLowerCase(), lu);
          });
          const adminEmail = String(CFG.ADMIN_EMAIL || 'admin@duburi.org').trim().toLowerCase();
          const merged = data.users.map((du) => {
            const em = String(du.email || '').trim().toLowerCase();
            const prev = localByEmail.get(em);
            const role = du.role || 'user';
            return {
              id: du.id || (prev && prev.id) || ('u-' + em),
              email: em,
              name: du.name || (prev && prev.name) || em.split('@')[0],
              gender: du.gender || (prev && prev.gender) || '',
              bio: (prev && prev.bio) || '',
              role: role,
              badges: (prev && Array.isArray(prev.badges)) ? syncRoleBadgesOnList(prev.badges, role) : defaultBadgesForRole(role),
              is_blocked: Boolean(du.is_blocked),
              password_hash: (prev && prev.password_hash) || '',
              qualification: du.qualification || '',
              subjects: du.subjects || '',
              tutor_bio: du.tutor_bio || '',
              experience: du.experience || '',
              created_at: du.created_at || du.updated_at || (prev && prev.created_at) || ''
            };
          });
          // Ensure primary admin always stays present in the list
          if (!merged.some(u => u.email === adminEmail)) {
            const seedAdmin = localByEmail.get(adminEmail) || seedLocalUsers()[0];
            if (seedAdmin) merged.unshift(seedAdmin);
          }
          merged.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
          writeLocalUsers(merged);
          return merged;
        }
      }
    } catch (_) {}
    return localList.slice().sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
  }

  async function updateUserRole(targetId, newRole) {
    const sess = getSession();
    if (!sess || !canManageUsers(sess.role)) {
      throw new Error('Only the primary Admin can change user roles.');
    }
    const validSlugs = readRolesCatalog().map(r => r.slug).filter(s => s !== 'admin');
    if (!validSlugs.includes(newRole)) {
      throw new Error('Invalid role selected.');
    }

    const users = readLocalUsers();
    const u = users.find(x => x.id === targetId);
    if (!u) throw new Error('User not found.');
    if (u.role === 'admin') throw new Error('The primary Admin role cannot be modified.');

    const res = await fetch('/api/users/' + encodeURIComponent(u.email) + '/role', {
      method: 'PATCH',
      credentials: 'include',
      headers: buildDuburiAuthHeaders({ 'Content-Type': 'application/json', 'Accept': 'application/json' }),
      body: JSON.stringify({ id: u.id, name: u.name, gender: u.gender || '', role: newRole, is_blocked: Boolean(u.is_blocked) })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.ok) {
      throw new Error((data && data.error) || 'Could not save role change to database.');
    }

    u.role = newRole;
    u.badges = syncRoleBadgesOnList(u.badges, newRole);
    writeLocalUsers(users);
    notifyNavSync();
    return u;
  }

  async function adminResetUserPassword(targetId, newPassword) {
    const sess = getSession();
    if (!sess || !canManageUsers(sess.role)) {
      throw new Error('Only the primary Admin can reset user passwords.');
    }
    const pw = String(newPassword || '');
    if (pw.length < 6) {
      throw new Error('Password must be at least 6 characters long.');
    }
    const users = readLocalUsers();
    const u = users.find(x => x.id === targetId) || null;
    if (u && u.role === 'admin') {
      throw new Error('Primary Admin password cannot be reset from this user card.');
    }
    const targetEmail = u ? String(u.email || '').trim().toLowerCase() : '';
    const res = await fetch('/api/admin/users/' + encodeURIComponent(targetId) + '/password', {
      method: 'POST',
      credentials: 'include',
      headers: buildDuburiAuthHeaders({ 'Content-Type': 'application/json', 'Accept': 'application/json' }),
      body: JSON.stringify({
        password: pw,
        email: targetEmail,
        name: u ? (u.name || '') : '',
        role: u ? (u.role || 'user') : 'user',
        is_blocked: u ? Boolean(u.is_blocked) : false
      })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.ok) {
      throw new Error((data && data.error) || 'Could not reset password. Please ensure you are signed in as Admin.');
    }
    if (u) {
      u.password_hash = data.password_hash || sha256Hex(targetEmail + '::' + pw);
      writeLocalUsers(users);
    }
    return data;
  }

  async function toggleUserBlock(targetId) {
    const sess = getSession();
    if (!sess || !canManageUsers(sess.role)) {
      throw new Error('Only the primary Admin can block or unblock users.');
    }

    const users = readLocalUsers();
    const u = users.find(x => x.id === targetId);
    if (!u) throw new Error('User not found.');
    if (u.role === 'admin') throw new Error('Cannot block the primary Admin.');
    const nextBlocked = !u.is_blocked;

    const res = await fetch('/api/users/' + encodeURIComponent(u.email) + '/role', {
      method: 'PATCH',
      credentials: 'include',
      headers: buildDuburiAuthHeaders({ 'Content-Type': 'application/json', 'Accept': 'application/json' }),
      body: JSON.stringify({ id: u.id, name: u.name, gender: u.gender || '', role: u.role || 'user', is_blocked: nextBlocked })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.ok) {
      throw new Error((data && data.error) || 'Could not update block status in database.');
    }

    u.is_blocked = nextBlocked;
    writeLocalUsers(users);
    return u.is_blocked;
  }

  async function removeUser(targetId) {
    const sess = getSession();
    if (!sess || !canManageUsers(sess.role)) {
      throw new Error('Only the primary Admin can remove users.');
    }

    const users = readLocalUsers();
    const target = users.find(x => x.id === targetId);
    if (!target) throw new Error('User not found.');
    if (target.role === 'admin') throw new Error('Cannot remove the primary Admin account.');

    const res = await fetch('/api/users/' + encodeURIComponent(target.email), {
      method: 'DELETE',
      credentials: 'include',
      headers: buildDuburiAuthHeaders({ 'Accept': 'application/json' })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.ok) {
      throw new Error((data && data.error) || 'Could not remove user from database.');
    }

    writeLocalUsers(users.filter(x => x.id !== targetId));
    // Clean up removed user's comments & bookmarks
    const comments = readLocalComments().filter(c => c.user_id !== targetId);
    writeLocalComments(comments);
    const bm = readLocalBookmarks();
    if (bm[targetId]) {
      delete bm[targetId];
      writeLocalBookmarks(bm);
    }
    return true;
  }

  /* ========================================================================
     COMMENTS & STRICT ADMIN-ONLY REPLY ENGINE
     ======================================================================== */
  async function fetchComments(writingId) {
    try {
      const qs = writingId ? ('?writing_id=' + encodeURIComponent(writingId)) : '';
      const res = await fetch('/api/comments' + qs, {
        credentials: 'include',
        headers: buildDuburiAuthHeaders({ 'Accept': 'application/json' })
      });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        if (data && data.ok && Array.isArray(data.comments)) {
          if (!writingId) writeLocalComments(data.comments);
          return data.comments;
        }
      }
    } catch (_) {}

    const all = readLocalComments();
    const list = writingId ? all.filter(c => c.writing_id === writingId) : all.slice();
    list.sort((a, b) => String(a.created_at || '').localeCompare(String(b.created_at || '')));
    return list;
  }

  function groupThreads(comments) {
    const roots = comments
      .filter(c => !c.parent_id)
      .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
    const byRoot = {};
    comments.forEach(c => {
      if (c.parent_id) {
        const rk = c.root_id || c.parent_id;
        if (!byRoot[rk]) byRoot[rk] = [];
        byRoot[rk].push(c);
      }
    });
    return roots.map(root => {
      const replies = (byRoot[root.id] || []).slice().sort((a, b) => String(a.created_at || '').localeCompare(String(b.created_at || '')));
      const hasAdminReply = replies.some(r => r.author_role === 'admin' || r.author_role === 'moderator');
      const lastMsg = replies.length ? replies[replies.length - 1] : root;
      const needsAdminReply = lastMsg.author_role !== 'admin' && lastMsg.author_role !== 'moderator';
      const hasUnreadAdminReply = replies.some(r => (r.author_role === 'admin' || r.author_role === 'moderator') && r.is_read_by_user === false);
      const hasUnreadForAdmin = [root].concat(replies).some(m => m.author_role !== 'admin' && m.author_role !== 'moderator' && m.is_read_by_admin === false);
      return {
        root: root,
        replies: replies,
        hasAdminReply: hasAdminReply,
        needsAdminReply: needsAdminReply,
        hasUnreadAdminReply: hasUnreadAdminReply,
        hasUnreadForAdmin: hasUnreadForAdmin,
        lastActivity: lastMsg.created_at || root.created_at
      };
    });
  }

  async function postComment(writing, bodyText) {
    const sess = getSession();
    if (!sess) throw new Error('Please sign in to comment on writings.');
    const body = String(bodyText || '').trim();
    if (!body) throw new Error('Please write a comment before posting.');
    if (body.length > 2000) throw new Error('Comment is too long (maximum 2,000 characters).');

    const id = 'c-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    const isStaff = canManageComments(sess.role);
    const rec = {
      id: id,
      writing_id: writing.id,
      writing_slug: writing.slug,
      writing_title: writing.title,
      parent_id: null,
      root_id: id,
      user_id: sess.id,
      author_name: sess.name || sess.email.split('@')[0],
      author_email: sess.email,
      author_role: sess.role || 'user',
      body: body,
      is_read_by_user: true,
      is_read_by_admin: isStaff,
      created_at: new Date().toISOString()
    };


    if (!getWorkerSessionToken() && sess) {
      await syncWorkerSession(sess);
    }
    let savedCmt = rec;
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        credentials: 'include',
        headers: buildDuburiAuthHeaders({ 'Content-Type': 'application/json', 'Accept': 'application/json' }),
        body: JSON.stringify(rec)
      });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (ct.includes('application/json')) {
        const data = await res.json();
        if (res.ok && data && data.ok && data.comment) {
          savedCmt = data.comment;
        } else if (!res.ok) {
          throw new Error((data && data.error) || 'Could not post comment.');
        }
      }
    } catch (err) {
      if (err && /reply|permission|limit|required/i.test(err.message)) throw err;
    }

    const list = readLocalComments();
    list.push(savedCmt);
    writeLocalComments(list);
    notifyNavSync();
    return savedCmt;
  }

  async function postReply(rootComment, allThreadReplies, bodyText) {
    const sess = getSession();
    if (!sess) throw new Error('Please sign in first.');
    const body = String(bodyText || '').trim();
    if (!body) throw new Error('Please write a reply before sending.');
    if (body.length > 2000) throw new Error('Reply is too long (maximum 2,000 characters).');

    const isStaffReplying = canManageComments(sess.role);
    const isOwner = rootComment.user_id === sess.id || (rootComment.author_email && rootComment.author_email.toLowerCase() === sess.email.toLowerCase());
    const hasAdminAlreadyReplied = (allThreadReplies || []).some(r => r.author_role === 'admin' || r.author_role === 'moderator');

    // STRICT REPLY RULE:
    // - Admin & Moderator can reply to any thread.
    // - Thread owner can reply back ONLY after Admin/Moderator has replied.
    // - Other users CANNOT reply to each other.
    if (!isStaffReplying && !(isOwner && hasAdminAlreadyReplied)) {
      throw new Error('Only Duburi Admin can reply to reader comments.');
    }

    const id = 'c-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    const rec = {
      id: id,
      writing_id: rootComment.writing_id,
      writing_slug: rootComment.writing_slug,
      writing_title: rootComment.writing_title || '',
      parent_id: rootComment.id,
      root_id: rootComment.id,
      user_id: sess.id,
      author_name: sess.name || (isStaffReplying ? (CFG.ADMIN_NAME || 'Duburi') : sess.email.split('@')[0]),
      author_email: sess.email,
      author_role: sess.role || 'user',
      body: body,
      is_read_by_user: !isStaffReplying,
      is_read_by_admin: isStaffReplying,
      created_at: new Date().toISOString()
    };


    if (!getWorkerSessionToken() && sess) {
      await syncWorkerSession(sess);
    }
    let savedCmt = rec;
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        credentials: 'include',
        headers: buildDuburiAuthHeaders({ 'Content-Type': 'application/json', 'Accept': 'application/json' }),
        body: JSON.stringify(rec)
      });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (ct.includes('application/json')) {
        const data = await res.json();
        if (res.ok && data && data.ok && data.comment) {
          savedCmt = data.comment;
        } else if (!res.ok) {
          throw new Error((data && data.error) || 'Could not post comment.');
        }
      }
    } catch (err) {
      if (err && /reply|permission|limit|required/i.test(err.message)) throw err;
    }

    const list = readLocalComments();
    list.push(savedCmt);
    writeLocalComments(list);
    notifyNavSync();
    return savedCmt;
  }

  async function markUserAdminRepliesRead(userId, userEmail) {

    const list = readLocalComments();
    const myRoots = new Set(
      list.filter(c => !c.parent_id && (c.user_id === userId || (c.author_email && userEmail && c.author_email.toLowerCase() === userEmail.toLowerCase()))).map(c => c.id)
    );
    let changed = false;
    list.forEach(c => {
      if (c.parent_id && myRoots.has(c.root_id) && (c.author_role === 'admin' || c.author_role === 'moderator') && c.is_read_by_user === false) {
        c.is_read_by_user = true;
        changed = true;
      }
    });
    if (changed) {
      writeLocalComments(list);
      notifyNavSync();
    }
  }

  async function markAdminCommentsRead() {

    const list = readLocalComments();
    let changed = false;
    list.forEach(c => {
      if (c && c.author_role !== 'admin' && c.author_role !== 'moderator' && c.is_read_by_admin === false) {
        c.is_read_by_admin = true;
        changed = true;
      }
    });
    if (changed) {
      writeLocalComments(list);
      notifyNavSync();
    }
    return changed;
  }

  async function deleteComment(commentId) {
    const sess = getSession();
    if (!sess) throw new Error('Please sign in first.');


    if (!getWorkerSessionToken() && sess) {
      await syncWorkerSession(sess);
    }
    try {
      const res = await fetch('/api/comments/' + encodeURIComponent(commentId), {
        method: 'DELETE',
        credentials: 'include',
        headers: buildDuburiAuthHeaders({ 'Accept': 'application/json' })
      });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (ct.includes('application/json')) {
        const data = await res.json();
        if (!res.ok && (res.status === 401 || res.status === 403)) {
          throw new Error((data && data.error) || 'You do not have permission to delete this comment.');
        }
      }
    } catch (err) {
      if (err && /permission|sign in/i.test(err.message)) throw err;
    }

    const list = readLocalComments();
    const next = list.filter(c => c.id !== commentId && c.parent_id !== commentId && c.root_id !== commentId);
    writeLocalComments(next);
    notifyNavSync();
    return true;
  }




  /* ========================================================================
     SHARED COMMENT BUBBLE HTML (Used on writing.html, account.html & admin.html)
     ======================================================================== */
  function renderCommentBubbleHtml(msg, isReply) {
    const isStaffMsg = msg.author_role === 'admin' || msg.author_role === 'moderator';
    const badgeLabel = msg.author_role === 'admin'
      ? 'Duburi Admin'
      : (msg.author_role === 'moderator' ? 'Moderator' : '');
    const customBadgesHtml = renderUserBadgesHtml({ id: msg.user_id, email: msg.author_email, role: msg.author_role }, { size: 'sm', max: 3 });
    return (
      '<div class="cmt-item' + (isReply ? ' cmt-item--reply' : '') + (isStaffMsg ? ' cmt-item--staff' : '') + '">' +
        '<div class="cmt-item__head">' +
          '<div class="cmt-item__author">' +
            (isStaffMsg
              ? '<span class="cmt-avatar cmt-avatar--logo" aria-hidden="true">' + DUBURI_MINI_LOGO + '</span>'
              : '<span class="cmt-avatar" aria-hidden="true">' + escHtml(getInitial(msg.author_name)) + '</span>') +
            '<div class="cmt-item__meta">' +
              '<span class="cmt-item__name">' + escHtml(msg.author_name) + '</span>' +
              (badgeLabel ? '<span class="cmt-role-pill cmt-role-pill--' + escHtml(msg.author_role) + '">' + escHtml(badgeLabel) + '</span>' : '') +
              (customBadgesHtml ? '<span class="duburi-badge-list">' + customBadgesHtml + '</span>' : '') +
            '</div>' +
          '</div>' +
          '<time class="cmt-item__date" datetime="' + escHtml(msg.created_at) + '">' + escHtml(formatDateTime(msg.created_at)) + '</time>' +
        '</div>' +
        '<p class="cmt-item__body">' + escHtml(msg.body).replace(/\n/g, '<br>') + '</p>' +
      '</div>'
    );
  }


  window.__DuburiAuth = {
    BADGE_COLORS,
    BADGE_ICONS,
    BADGE_ICON_LABELS,
    CFG,
    CORE_BADGE_IDS,
    DUBURI_MINI_LOGO,
    adminResetUserPassword,
    buildDuburiAuthHeaders,
    canDeleteWritings,
    canManageComments,
    canManageUsers,
    canSeeWritingPreview,
    canViewUsers,
    canWrite,
    checkWritingReadAccess,
    createCustomBadge,
    defaultBadgesForRole,
    deleteComment,
    deleteCustomBadge,
    deleteCustomRoleDef,
    fetchComments,
    fetchUsers,
    findRoleDef,
    formatAudioTime,
    formatDate,
    formatDateTime,
    getInitial,
    getRoleLabel,
    getSafeRedirect,
    getSession,
    getUserBadges,
    getWorkerApiTokenSafe,
    getWorkerSessionToken,
    groupThreads,
    hasStudioAccess,
    isPrivateItem,
    makeSlug,
    markAdminCommentsRead,
    markUserAdminRepliesRead,
    normalizeAllowedUsers,
    notifyNavSync,
    postComment,
    postReply,
    readBadges,
    readLocalBookmarks,
    readLocalUsers,
    readRolesCatalog,
    readSiteSettings,
    removeUser,
    renderAccessChecklistHtml,
    renderBadgePillHtml,
    renderCommentBubbleHtml,
    renderUserBadgesHtml,
    resolveWorkerAudioSrc,
    resolveWritingAuthor,
    saveSiteSettings,
    sha256Hex,
    signIn,
    signOut,
    signUp,
    syncRolesFromWorker,
    syncWorkerSession,
    toggleUserBadge,
    toggleUserBlock,
    updateOwnPassword,
    updateOwnProfile,
    updateUserRole,
    uploadWritingAudioToR2,
    upsertRoleDef,
    writeLocalBookmarks
  };
})();
