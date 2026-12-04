(function () {
  'use strict';

  const BOOKS_LOCAL_KEY = 'duburi_books_v57_store';
  const READER_PREFS_KEY = 'duburi_reader_prefs_v38';
  const WORKER_TOKEN_KEY = 'duburi_worker_admin_token';
  const DEFAULT_COVER = 'assets/img/illus-writing-cover.webp';

  const SIZE_STEPS = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl'];
  const SIZE_LABELS = {
    'xs': '80%', 'sm': '90%', 'md': '100%', 'lg': '110%', 'xl': '125%',
    '2xl': '145%', '3xl': '170%', '4xl': '195%', '5xl': '220%', '6xl': '245%'
  };

  const DUBURI_EMBLEM_SVG =
    '<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<circle cx="16" cy="10.2" r="4.2" fill="#CC470A"/>' +
      '<path d="M5 20.4C9 17.4 12.5 17.4 16 20.4C19.5 23.4 23 23.4 27 20.4" stroke="#8CE2EC" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M8 25.4C10.8 23.4 13.4 23.4 16 25.4C18.6 27.4 21.2 27.4 24 25.4" stroke="#42B2C8" stroke-width="2" stroke-linecap="round"/>' +
    '</svg>';

  const DUMMY_BOOK = {"id": "book-surface-to-depth", "slug": "from-the-surface-to-the-depth", "title_en": "From the Surface to the Depth", "title_bn": "অগভীরতা থেকে গভীরতায়", "author_en": "Duburi", "author_bn": "ডুবুরি এডিটোরিয়াল", "cover_url": "assets/img/illus-writing-cover.webp", "cover_title": "From the Surface to the Depth", "cover_subtitle": "অগভীরতা থেকে গভীরতায়", "cover_author": "Duburi", "category": "Reflections", "featured": true, "status": "published", "created_at": "2026-12-01T00:00:00.000Z", "pages": [{"page_number": 1, "content_en": "## Chapter I · The Noise of the Surface\n\nThere is a quiet exhaustion that does not come from heavy labor. It comes from spending entire weeks skimming across the surface of our own lives—checking, reacting, hurrying from one small urgency to the next while the heart never gets a single silent minute to settle.\n\nWe recite prayers at the speed of our notifications. We carry good intentions, yet leave them no stillness in which to take root.\n\n> The ocean is restless only where the wind meets its skin. Descend a few quiet fathoms, and the storm above loses its voice.\n\nThis short volume is an invitation to step beneath the hurry—one deliberate page, one honest pause, and one sincere breath at a time.", "content_bn": "## অধ্যায় ১ · উপরিভাগের কোলাহল\n\nএক ধরনের নীরব ক্লান্তি আছে, যা কেবল কায়িক পরিশ্রম থেকে আসে না। এটি আসে সপ্তাহের পর সপ্তাহ নিজের জীবনের উপরিভাগ ছুঁয়ে ভেসে থাকার কারণে—এক ব্যস্ততা থেকে আরেক ব্যস্ততায় ছুটতে ছুটতে হৃদয় কখনো এক মিনিট স্থির হয়ে বসার সুযোগ পায় না।\n\nআমরা নামাজ পড়ি নোটিফিকেশনের গতিতে। আমাদের ভেতর ভালো নিয়ত থাকে, কিন্তু সেগুলো শিকড় গাড়ার মতো নীরবতা পায় না।\n\n> সমুদ্র অশান্ত থাকে কেবল তার উপরিভাগেই, যেখানে বাতাস আছড়ে পড়ে। কয়েক হাত গভীরে নামলেই ওপরের ঝড় তার শব্দ হারিয়ে ফেলে।\n\nএই ছোট্ট বইটি সেই তাড়াহুড়োর নিচে নেমে আসার একটি শান্ত আহ্বান—একটি করে পৃষ্ঠা, একটি করে সৎ বিরতি, এবং একটি করে সচেতন নিঃশ্বাসের মাধ্যমে।"}, {"page_number": 2, "content_en": "## Chapter II · Learning to Pause Before Dawn\n\nBefore the street wakes and before the first screen lights up, there is a narrow window of mercy. In those quiet minutes around Fajr, the soul is still unguarded by pride or noise.\n\nYou do not need an elaborate schedule to begin. Start with **ten protected minutes** where your first spoken words belong solely to Allah.\n\nRead a single page of the Qur’an slowly enough to notice how your chest responds. Sit with one verse until it stops feeling like text on paper and begins to sound like guidance addressed directly to your heart.", "content_bn": "## অধ্যায় ২ · ফজরের আগে থেমে দাঁড়ানো\n\nরাস্তা জেগে ওঠার আগে এবং ফোনের পর্দা জ্বলে ওঠার আগে রহমতের এক সংক্ষিপ্ত জানালা খোলা থাকে। ফজরের সেই নীরব মুহূর্তগুলোতে অন্তর তখনো অহংকার বা কোলাহলের আবরণে ঢাকা পড়ে না।\n\nশুরু করার জন্য জটিল কোনো রুটিনের প্রয়োজন নেই। কেবল **দশটি সুরক্ষিত মিনিট** দিয়ে শুরু করুন, যেখানে আপনার দিনের প্রথম সচেতন শব্দগুলো কেবল আল্লাহর জন্যই থাকবে।\n\nকুরআনের একটি পৃষ্ঠা এতটা ধীরে পড়ুন যেন বুঝতে পারেন আপনার হৃদয় কীভাবে সাড়া দিচ্ছে। একটি আয়াতের সামনে থেমে থাকুন, যতক্ষণ না তা কেবল কাগজের লেখা না থেকে সরাসরি আপনার অন্তরের পথনির্দেশ হয়ে ওঠে।"}, {"page_number": 3, "content_en": "## Chapter III · The Hidden Stitching of Sincerity\n\nAn old bookbinder once pointed to the linen thread hidden deep inside a book’s spine. Once the cloth cover is pressed over it, no reader ever sees those stitches—yet if the craftsman grows careless with what is unseen, the entire volume falls apart the moment it is opened.\n\nSo it is with *ikhlas*—sincerity. Public moments may attract admiration, but it is the **unseen acts of devotion** that hold a believer’s life together when hardship arrives.\n\n> A lamp lit before dawn does not ask who noticed its glow. It burns steadily because its oil was poured for the One who never sleeps.", "content_bn": "## অধ্যায় ৩ · ইখলাসের অদৃশ্য সেলাই\n\nএক প্রবীণ বই বাঁধাইকার একবার একটি বইয়ের মেরুদণ্ডের ভেতর লুকানো সুতার সেলাই দেখিয়েছিলেন। ওপরে কাপড়ের মলাট বসে গেলে কোনো পাঠক আর সেই সেলাই দেখতে পায় না—অথচ কারিগর যদি সেই অদৃশ্য সেলাইয়ে অবহেলা করেন, তবে বইটি খুলতেই পুরোটা খুলে পড়ে যায়।\n\n*ইখলাস* বা আন্তরিকতাও ঠিক তেমনই। প্রকাশ্য কাজ হয়তো মানুষের প্রশংসা আনে, কিন্তু কঠিন সময়ে মুমিনের জীবনকে শক্তভাবে ধরে রাখে সেই **অদৃশ্য ইবাদতগুলোই**।\n\n> ভোরের আগে জ্বলা প্রদীপ কখনো জিজ্ঞেস করে না কে তার আলো দেখল। তা স্থিরভাবে জ্বলে ওঠে সেই মহান রবের জন্য, যিনি কখনো ঘুমান না।"}, {"page_number": 4, "content_en": "## Chapter IV · Gratitude Inside Ordinary Days\n\nWe often wait for dramatic relief before saying *Alhamdulillah* with our whole heart. Yet the Prophet ﷺ asked Allah for *qalban shaakirah*—a deeply grateful heart that sees mercy inside ordinary afternoons.\n\nNotice three quiet gifts today that never asked for applause: the steady rhythm of your breathing, the unseen harms turned away from your home, and the fact that your heart still longs to return to its Lord.\n\nGratitude does not deny sorrow; it simply refuses to let temporary heaviness erase the memory of a Lord who has carried you through every storm thus far.", "content_bn": "## অধ্যায় ৪ · সাধারণ দিনের মাঝে কৃতজ্ঞতা\n\nআমরা প্রায়ই পূর্ণ হৃদয়ে *আলহামদুলিল্লাহ* বলার জন্য বড় কোনো সুখবরের অপেক্ষা করি। অথচ নবী ﷺ আল্লাহর কাছে চেয়েছিলেন *ক্বলবান শাকেরা*—এমন এক কৃতজ্ঞ হৃদয়, যা সাধারণ বিকেলের ভেতরেও আল্লাহর মমতা দেখতে পায়।\n\nআজকের দিনের এমন তিনটি নীরব নেয়ামত খেয়াল করুন যা কখনো করতালি চায়নি: আপনার শ্বাস-প্রশ্বাসের শান্ত ছন্দ, আপনার ঘর থেকে অদৃশ্যভাবে সরে যাওয়া বহু বিপদ, আর রবের দিকে ফিরে যাওয়ার জন্য আপনার হৃদয়ের ভেতরের সেই নীরব ব্যাকুলতা।\n\nকৃতজ্ঞতা কখনো দুঃখকে অস্বীকার করে না; বরং সাময়িক ভার যেন আপনাকে সেই মহান রবকে ভুলিয়ে না দেয়, যিনি প্রতিটি ঝড়ের ভেতর দিয়ে আপনাকে এতদূর বয়ে এনেছেন।"}, {"page_number": 5, "content_en": "## Chapter V · Parenting the Nafs With Patience\n\nPerfectionism disguises itself as high ambition, yet it quietly destroys consistency. We promise ourselves sudden transformation overnight, burn out by Thursday, and conclude that we are incapable of change.\n\nProphetic wisdom teaches gradualism. A compassionate parent does not abandon a child the first time they stumble, nor demand a marathon on the first morning.\n\nChoose one **modest daily anchor** you can keep even on your hardest day—two unhurried rak’ahs, five minutes of evening *adhkar*, or one honest pause before reacting in anger. Guard that small rhythm until it becomes who you are.", "content_bn": "## অধ্যায় ৫ · ধৈর্যের সাথে নাফসের পরিচর্যা\n\nনিখুঁত হওয়ার মোহ অনেক সময় উচ্চাকাঙ্ক্ষার ছদ্মবেশে আসে, অথচ নীরবে তা আমাদের ধারাবাহিকতাকে ভেঙে দেয়। আমরা রাতারাতি পুরো জীবন বদলে ফেলার প্রতিজ্ঞা করি, দু-তিন দিনেই ক্লান্ত হয়ে পড়ি, আর তারপর ভেবে নিই—আমাদের দ্বারা বোধহয় আর বদলানো সম্ভব নয়।\n\nনববী প্রজ্ঞা আমাদের শেখায় ক্রমান্বয়ে এগিয়ে চলার শিল্প। একজন মমতাময় অভিভাবক সন্তান প্রথমবার হোঁচট খেলেই তাকে ছেড়ে দেন না, আবার প্রথম দিনেই তাকে দৌড় প্রতিযোগিতায় নামিয়ে দেন না।\n\nএমন একটি **ছোট্ট দৈনন্দিন আমল** বেছে নিন, যা আপনার সবচেয়ে ব্যস্ত ও কঠিন দিনেও ধরে রাখতে পারবেন—দুই রাকাত ধীরস্থির নামাজ, সন্ধ্যার পাঁচ মিনিটের আজকার, কিংবা রাগের মুহূর্তে নিজেকে সামলে নেওয়ার একটি সৎ বিরতি।"}, {"page_number": 6, "content_en": "## Chapter VI · Letting the Seed Settle\n\nA farmer does not dig up his field every afternoon to check whether the seed has turned into a tree. He softens the soil, waters it faithfully, shields it from harsh winds, and trusts the unseen work Allah performs beneath the earth.\n\nTreat your own heart with that same dignified patience. Whenever you slip, decline the invitation to despair. Make fresh wudu, whisper *Astaghfirullah* with genuine hope, and take the very next calm step forward.\n\n> You do not need to repair your entire life tonight. Only step one layer deeper than yesterday—from the surface, into the depth.", "content_bn": "## অধ্যায় ৬ · বীজটিকে শিকড় গাড়তে দিন\n\nএকজন কৃষক প্রতিদিন বিকেলে মাটি খুঁড়ে দেখেন না তাঁর রোপণ করা বীজটি গাছ হলো কি না। তিনি যত্ন করে মাটি নরম করেন, নিয়মিত পানি দেন, ঝোড়ো বাতাস থেকে আগলে রাখেন এবং মাটির নিচে আল্লাহর অদৃশ্য কাজের ওপর ভরসা রাখেন।\n\nনিজের হৃদয়ের সঙ্গেও সেই মর্যাদাপূর্ণ ধৈর্য রাখুন। যখনই পা পিছলে যাবে, হতাশার আমন্ত্রণ ফিরিয়ে দিন। নতুন করে ওযু করুন, আশাবাদী হৃদয়ে *আস্তাগফিরুল্লাহ* বলুন এবং শান্তভাবে পরবর্তী ছোট্ট পদক্ষেপটি নিন।\n\n> আজ রাতেই পুরো জীবন বদলে ফেলতে হবে না। গতকালের চেয়ে কেবল এক স্তর গভীরে নামুন—অগভীরতা ছেড়ে গভীরতার প্রশান্ত আলোয়।"}]};

  /* ========================================================================
     SHARED HELPERS
     ======================================================================== */
  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toBnDigits(val) {
    const map = ['০','১','২','৩','৪','৫','৬','৭','৮','৯'];
    return String(val == null ? '' : val).replace(/[0-9]/g, d => map[Number(d)]);
  }

  function makeSlug(text) {
    const base = String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 64);
    return base || ('book-' + Date.now().toString(36).slice(-5));
  }

  function setTxt(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = String(text == null ? '' : text);
  }

  function setVal(id, val) {
    const el = document.getElementById(id);
    if (el) el.value = String(val == null ? '' : val);
  }

  function setHtml(id, html) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = String(html == null ? '' : html);
  }

  function showToast(msg, isError) {
    let el = document.getElementById('duburi-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'duburi-toast';
      el.className = 'duburi-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.toggle('is-error', Boolean(isError));
    el.classList.add('is-visible');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('is-visible'); }, 3400);
  }

  const BOOK_THEME_KEY = 'duburi_book_theme_v83';
  const BOOK_THEMES = [
    { id: 'white',    swatch: 'white',    label: 'Pure White', short: 'White' },
    { id: 'offwhite', swatch: 'offwhite', label: 'Off-White',  short: 'Off-White' },
    { id: 'light',    swatch: 'paper',    label: 'Warm Paper', short: 'Warm' },
    { id: 'dark',     swatch: 'dark',     label: 'Dark Mode',  short: 'Dark' }
  ];

  const ICON_MOON_SVG =
    '<svg class="rf-mode-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>' +
    '</svg>';
  const ICON_SUN_SVG =
    '<svg class="rf-mode-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="4.5"/>' +
      '<path d="M12 2v2.2M12 19.8V22M4.93 4.93l1.56 1.56M17.51 17.51l1.56 1.56M2 12h2.2M19.8 12H22M4.93 19.07l1.56-1.56M17.51 6.49l1.56-1.56"/>' +
    '</svg>';

  function getReaderPrefs() {
    let bookTheme = 'white';
    try {
      const bt = localStorage.getItem(BOOK_THEME_KEY);
      if (['offwhite', 'light', 'white', 'dark'].includes(bt)) bookTheme = bt;
    } catch (_) {}
    try {
      const p = JSON.parse(localStorage.getItem(READER_PREFS_KEY) || '{}') || {};
      let sz = SIZE_STEPS.includes(p.size) ? p.size : 'md';
      // v122: Old 110% (lg) is now the new 100% (md) base font scale — migrate saved zoom prefs to md once cleanly!
      if (Number(p.bookSizeVer) < 122) {
        sz = 'md';
        try {
          p.size = 'md';
          p.bookSizeVer = 122;
          localStorage.setItem(READER_PREFS_KEY, JSON.stringify(p));
        } catch (_) {}
      }
      return {
        theme: bookTheme,
        size: sz,
        lang: (p.lang === 'bn' || p.lang === 'en') ? p.lang : 'en',
        singlePage: Boolean(p.singlePage)
      };
    } catch (_) {
      return { theme: bookTheme, size: 'md', lang: 'en', singlePage: false };
    }
  }

  function saveReaderPrefs(prefs) {
    try {
      if (['offwhite', 'light', 'white', 'dark'].includes(prefs.theme)) {
        localStorage.setItem(BOOK_THEME_KEY, prefs.theme);
      }
      const prev = JSON.parse(localStorage.getItem(READER_PREFS_KEY) || '{}') || {};
      prev.size = prefs.size;
      prev.lang = prefs.lang;
      prev.singlePage = Boolean(prefs.singlePage);
      prev.bookSizeVer = 122;
      localStorage.setItem(READER_PREFS_KEY, JSON.stringify(prev));
    } catch (_) {}
  }

  // Resolve cover overlay text: if cover fields are explicitly empty, returns hasText:false -> ZERO writing on cover!
  function resolveCoverPrint(b) {
    if (!b || typeof b !== 'object') return { hasText: false, title: '', subtitle: '', author: '' };
    const hasExplicitKeys =
      Object.prototype.hasOwnProperty.call(b, 'cover_title') ||
      Object.prototype.hasOwnProperty.call(b, 'cover_subtitle') ||
      Object.prototype.hasOwnProperty.call(b, 'cover_author');

    let title = '';
    let subtitle = '';
    let author = '';
    if (hasExplicitKeys) {
      title = String(b.cover_title || '').trim();
      subtitle = String(b.cover_subtitle || '').trim();
      author = String(b.cover_author || '').trim();
    } else {
      // Backward compatibility for very old local records created before v67
      title = String(b.title_en || b.title_bn || '').trim();
      subtitle = b.title_en && b.title_bn ? String(b.title_bn).trim() : '';
      author = String(b.author_en || '').trim();
    }
    return {
      hasText: Boolean(title || subtitle || author),
      title: title,
      subtitle: subtitle,
      author: author
    };
  }

  function getWorkerToken() {
    try { return (localStorage.getItem(WORKER_TOKEN_KEY) || '').trim(); } catch (_) { return ''; }
  }

  function setWorkerToken(tok) {
    try {
      const clean = String(tok || '').trim();
      if (clean) localStorage.setItem(WORKER_TOKEN_KEY, clean);
      else localStorage.removeItem(WORKER_TOKEN_KEY);
    } catch (_) {}
  }

  const SESSION_V44_KEY = 'duburi_session_v44';
  const USERS_V44_KEY = 'duburi_users_v44';

  function getActiveBookSession() {
    try {
      const raw = localStorage.getItem(SESSION_V44_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s || !s.email) return null;
      if (s.expiresAt && Date.now() > s.expiresAt) return null;
      return s;
    } catch (_) {
      return null;
    }
  }

  function readAllUsersForBookAccess() {
    if (typeof window.duburiReadAllUsers === 'function') {
      return window.duburiReadAllUsers();
    }
    try {
      const raw = localStorage.getItem(USERS_V44_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function normalizeBookAllowedUsers(raw) {
    let arr = raw;
    if (typeof raw === 'string') {
      try { arr = JSON.parse(raw); } catch (_) { arr = raw.split(','); }
    }
    if (!Array.isArray(arr)) return [];
    return Array.from(new Set(arr.map(x => String(x || '').trim().toLowerCase()).filter(Boolean)));
  }

  function isPrivateBook(b) {
    return Boolean(b && b.access_level === 'private');
  }

  function canSeeBookPreview() {
    // Books are open & visible to everyone by default
    return true;
  }

  function isPremiumBook(b) {
    return Boolean(b && b.access_type === 'premium');
  }

  function formatBookPriceLabel(b) {
    if (!b || !isPremiumBook(b)) return 'Free';
    const bdt = String(b.price || '').trim();
    const rawUsd = String(b.price_usd || '').trim();
    const usd = rawUsd ? (/^[$€£]/.test(rawUsd) || /usd/i.test(rawUsd) ? rawUsd : ('$' + rawUsd)) : '';
    if (bdt && usd) return bdt + ' · ' + usd;
    if (bdt) return bdt;
    if (usd) return usd;
    return 'Paid';
  }

  function hasUnlockedBook(b, sess) {
    if (!b) return false;
    if (sess && String(sess.role || '').toLowerCase() === 'admin') return true;
    if (typeof window.duburiHasAccess === 'function' && window.duburiHasAccess('book', b.id)) return true;
    return false;
  }

  function checkBookReadAccess(b, sess) {
    if (sess && String(sess.role || '').toLowerCase() === 'admin') {
      return { allowed: true, preview: false, reason: 'admin' };
    }
    if (isPremiumBook(b)) {
      if (hasUnlockedBook(b, sess)) return { allowed: true, preview: false, reason: 'purchased' };
      return { allowed: true, preview: true, reason: 'premium_preview' };
    }
    return { allowed: true, preview: false, reason: 'free' };
  }

  const SAFE_BOOK_COLORS = new Set(['coral', 'ocean', 'emerald', 'gold', 'indigo', 'crimson', 'plum', 'slate']);
  const DEFAULT_BOOK_FORMATTING = {
    paragraph_spacing: 0.92,
    line_spacing: 1.72,
    text_indent: 0,
    list_indent: 1.4
  };

  function clampNum(val, min, max, fallback) {
    const n = parseFloat(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.round(Math.min(max, Math.max(min, n)) * 100) / 100;
  }

  function sanitizeBookFormatting(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const f = {
      paragraph_spacing: clampNum(raw.paragraph_spacing, 0.5, 2.2, DEFAULT_BOOK_FORMATTING.paragraph_spacing),
      line_spacing: clampNum(raw.line_spacing, 1.35, 2.25, DEFAULT_BOOK_FORMATTING.line_spacing),
      text_indent: clampNum(raw.text_indent, 0, 2.5, DEFAULT_BOOK_FORMATTING.text_indent),
      list_indent: clampNum(raw.list_indent, 0.9, 2.8, DEFAULT_BOOK_FORMATTING.list_indent)
    };
    const isDef =
      Math.abs(f.paragraph_spacing - DEFAULT_BOOK_FORMATTING.paragraph_spacing) < 0.01 &&
      Math.abs(f.line_spacing - DEFAULT_BOOK_FORMATTING.line_spacing) < 0.01 &&
      Math.abs(f.text_indent - DEFAULT_BOOK_FORMATTING.text_indent) < 0.01 &&
      Math.abs(f.list_indent - DEFAULT_BOOK_FORMATTING.list_indent) < 0.01;
    return isDef ? null : f;
  }

  function applyBookFormattingVars(el, formatting) {
    if (!el) return;
    const f = sanitizeBookFormatting(formatting);
    if (!f) {
      el.style.removeProperty('--bk-para-space');
      el.style.removeProperty('--bk-line-height');
      el.style.removeProperty('--bk-text-indent');
      el.style.removeProperty('--bk-list-indent');
      el.classList.remove('has-custom-formatting');
      return;
    }
    el.style.setProperty('--bk-para-space', f.paragraph_spacing + 'rem');
    el.style.setProperty('--bk-line-height', String(f.line_spacing));
    el.style.setProperty('--bk-text-indent', f.text_indent + 'em');
    el.style.setProperty('--bk-list-indent', f.list_indent + 'rem');
    el.classList.add('has-custom-formatting');
  }

  function isSafeBookImageUrl(src) {
    const s = String(src || '').trim();
    if (!s) return false;
    if (/^data:image\/(avif|webp|png|jpeg|jpg);/i.test(s)) return true;
    if (/^(?:https?:\/\/|\/|assets\/)/i.test(s) && !/^javascript:/i.test(s)) return true;
    return false;
  }

  function validateAvifWebpFile(file) {
    if (!file) throw new Error('No file selected.');
    const mime = String(file.type || '').toLowerCase();
    const name = String(file.name || '').toLowerCase();
    const extOk = /\.(avif|webp)$/.test(name);
    const mimeOk =
      mime === 'image/avif' || mime === 'image/webp' ||
      ((mime === '' || mime === 'application/octet-stream') && extOk);
    if (!extOk || !mimeOk) {
      throw new Error('Only AVIF (.avif) and WebP (.webp) images are allowed. PNG, JPG, and other formats are blocked.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Image exceeds 5 MB limit.');
    }
  }

  function isBookR2MediaUrl(url) {
    return /^\/media\/(audio|writings|covers|books|courses|avatars)\//i.test(String(url || '').trim());
  }

  function extractBookTextMediaUrls(txt) {
    const out = [];
    const s = String(txt || '');
    const re = /\/media\/[^\s"'()<>`]+/g;
    let m;
    while ((m = re.exec(s)) !== null) {
      if (isBookR2MediaUrl(m[0])) out.push(m[0]);
    }
    return out;
  }

  async function deleteBookR2Media(urls, excludeBookId) {
    const list = (Array.isArray(urls) ? urls : [urls]).map(u => String(u || '').trim()).filter(isBookR2MediaUrl);
    if (!list.length) return;
    if (typeof window.duburiDeleteR2Media === 'function') {
      await window.duburiDeleteR2Media(list, { excludeBookId: excludeBookId || '' });
      return;
    }
    try {
      await ensureBookWorkerSession();
      await fetch('/api/media/delete', {
        method: 'POST',
        credentials: 'include',
        headers: workerAuthHeaders({ 'Content-Type': 'application/json', 'Accept': 'application/json' }),
        body: JSON.stringify({ urls: list, excludeBookId: excludeBookId || '' })
      });
    } catch (_) {}
  }

  function formatInlineBookText(raw) {
    let out = escHtml(raw);
    out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    out = out.replace(/\[color:([a-z]+|#[0-9a-fA-F]{3,6})\]([\s\S]+?)\[\/color\]/g, function (_, col, inner) {
      const c = String(col || '').toLowerCase();
      if (SAFE_BOOK_COLORS.has(c)) {
        return '<span class="rt-color rt-color--' + c + '">' + inner + '</span>';
      }
      if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/.test(c)) {
        return '<span class="rt-color" style="color:' + c + ';">' + inner + '</span>';
      }
      return inner;
    });
    return out;
  }

  function parseBookListLine(line) {
    const expanded = String(line || '').replace(/\t/g, '  ');
    const ulMatch = expanded.match(/^(\s*)(?:[-*•])\s+(.+)$/);
    if (ulMatch) {
      return { tag: 'ul', level: Math.min(3, Math.floor(ulMatch[1].length / 2)), text: ulMatch[2].trim() };
    }
    const olMatch = expanded.match(/^(\s*)\d+[.)]\s+(.+)$/);
    if (olMatch) {
      return { tag: 'ol', level: Math.min(3, Math.floor(olMatch[1].length / 2)), text: olMatch[2].trim() };
    }
    return null;
  }

  function renderBookNestedList(lines) {
    const items = lines.map(parseBookListLine).filter(Boolean);
    if (!items.length) return '';
    let html = '';
    const stack = [];
    items.forEach(function (item) {
      if (!stack.length) {
        html += '<' + item.tag + ' class="book-list book-' + item.tag + '">';
        stack.push({ tag: item.tag, level: item.level });
        html += '<li>' + formatInlineBookText(item.text);
        return;
      }
      let top = stack[stack.length - 1];
      if (item.level > top.level) {
        html += '<' + item.tag + ' class="book-list book-list--nested book-' + item.tag + '">';
        stack.push({ tag: item.tag, level: item.level });
        html += '<li>' + formatInlineBookText(item.text);
        return;
      }
      while (stack.length > 1 && item.level < stack[stack.length - 1].level) {
        const closed = stack.pop();
        html += '</li></' + closed.tag + '>';
      }
      top = stack[stack.length - 1];
      if (item.tag !== top.tag) {
        html += '</li></' + top.tag + '>';
        stack.pop();
        const nestedCls = stack.length ? ' book-list--nested' : '';
        html += '<' + item.tag + ' class="book-list' + nestedCls + ' book-' + item.tag + '">';
        stack.push({ tag: item.tag, level: item.level });
        html += '<li>' + formatInlineBookText(item.text);
      } else {
        html += '</li><li>' + formatInlineBookText(item.text);
      }
    });
    while (stack.length) {
      const closed = stack.pop();
      html += '</li></' + closed.tag + '>';
    }
    return html;
  }

  function parseInlineBookImageToken(line) {
    const m = String(line || '').trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (!m) return null;
    let rawCap = m[1].trim();
    const url = m[2].trim();
    let size = 100;
    let align = 'center';
    const szMatch = rawCap.match(/\|size=(\d{2,3})/);
    if (szMatch) {
      size = Math.min(100, Math.max(30, parseInt(szMatch[1], 10) || 100));
      rawCap = rawCap.replace(/\|size=\d{2,3}/, '');
    }
    const alMatch = rawCap.match(/\|align=(left|center|right)/i);
    if (alMatch) {
      align = alMatch[1].toLowerCase();
      rawCap = rawCap.replace(/\|align=(?:left|center|right)/i, '');
    }
    return { caption: rawCap.trim(), url: url, size: size, align: align };
  }

  function renderBookTableBlock(lines) {
    if (!Array.isArray(lines) || lines.length < 2) return '';
    const splitRow = function (ln) {
      return ln.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim(); });
    };
    const headCells = splitRow(lines[0]);
    const bodyRows = lines.slice(2).map(splitRow);
    return (
      '<div class="book-table-wrap">' +
        '<table class="book-table">' +
          '<thead><tr>' + headCells.map(function (c) { return '<th>' + formatInlineBookText(c) + '</th>'; }).join('') + '</tr></thead>' +
          '<tbody>' +
            bodyRows.map(function (r) {
              return '<tr>' + headCells.map(function (_, ci) { return '<td>' + formatInlineBookText(r[ci] || '') + '</td>'; }).join('') + '</tr>';
            }).join('') +
          '</tbody>' +
        '</table>' +
      '</div>'
    );
  }

  function formatBookInlineWithFootnotes(s) {
    return formatInlineBookText(s).replace(/\[\^([A-Za-z0-9_-]{1,12})\]/g, function (_, id) {
      return '<sup class="book-fn-ref">[' + escHtml(id) + ']</sup>';
    });
  }

  function normalizeBookSpaces(text) {
    return String(text || '')
      .replace(/\r\n/g, '\n')
      .replace(/&nbsp;|&#0*160;|&#x0*a0;/gi, ' ')
      .replace(/[\u00A0\u202F\u2007]/g, ' ')
      .replace(/([^\n\s])[ \t]{2,}(?=[^\n\s])/g, '$1 ');
  }

  function renderBookPageMarkdown(text) {
    const rawLinesAll = normalizeBookSpaces(text).split('\n');
    const footnotes = [];
    const keptLines = [];
    rawLinesAll.forEach(function (ln) {
      const fnM = ln.match(/^\[\^([A-Za-z0-9_-]{1,12})\]:\s*(.+)$/);
      if (fnM) {
        footnotes.push({ id: fnM[1], text: fnM[2].trim() });
      } else {
        keptLines.push(ln);
      }
    });

    const blocks = keptLines.join('\n').split(/\n{2,}/);
    const bodyHtml = blocks
      .map(function (blk) {
        const t = blk.trim();
        if (!t) return '';

        const imgTok = parseInlineBookImageToken(t);
        if (imgTok && isSafeBookImageUrl(imgTok.url)) {
          return (
            '<figure class="book-inline-figure book-inline-figure--' + escHtml(imgTok.align) + '" style="width:' + imgTok.size + '%;">' +
              '<img data-lazy-src="' + escHtml(imgTok.url) + '" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" decoding="async" draggable="false" alt="' + escHtml(imgTok.caption || 'Book illustration') + '">' +
              (imgTok.caption ? '<figcaption>' + escHtml(imgTok.caption) + '</figcaption>' : '') +
            '</figure>'
          );
        }

        if (t.startsWith('## ')) return '<h2>' + formatBookInlineWithFootnotes(t.slice(3).trim()) + '</h2>';
        if (t.startsWith('### ')) return '<h3 class="book-subhead">' + formatBookInlineWithFootnotes(t.slice(4).trim()) + '</h3>';
        if (t.startsWith('> ')) {
          const q = t.split('\n').map(l => l.replace(/^>\s?/, '')).join('<br>');
          return '<blockquote>' + formatBookInlineWithFootnotes(q) + '</blockquote>';
        }

        const rawLines = blk.replace(/^\n+|\n+$/g, '').split('\n').filter(l => l.trim().length > 0);
        if (rawLines.length >= 2 && rawLines[0].includes('|') && /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(rawLines[1].trim())) {
          return renderBookTableBlock(rawLines);
        }

        if (rawLines.length && rawLines.every(l => Boolean(parseBookListLine(l)))) {
          return renderBookNestedList(rawLines);
        }
        if (rawLines.some(l => Boolean(parseBookListLine(l)))) {
          let out = '';
          let listBuf = [];
          let paraBuf = [];
          const flushP = function () {
            if (paraBuf.length) {
              out += '<p>' + formatBookInlineWithFootnotes(paraBuf.join('\n')).replace(/\n/g, '<br>') + '</p>';
              paraBuf = [];
            }
          };
          const flushL = function () {
            if (listBuf.length) {
              out += renderBookNestedList(listBuf);
              listBuf = [];
            }
          };
          rawLines.forEach(function (ln) {
            if (parseBookListLine(ln)) { flushP(); listBuf.push(ln); }
            else { flushL(); paraBuf.push(ln.trim()); }
          });
          flushP();
          flushL();
          return out;
        }

        return '<p>' + formatBookInlineWithFootnotes(t).replace(/\n/g, '<br>') + '</p>';
      })
      .filter(Boolean)
      .join('\n');

    if (!footnotes.length) return bodyHtml;
    const fnHtml =
      '<aside class="book-footnotes" aria-label="Footnotes">' +
        footnotes.map(function (f) {
          return '<div class="book-footnote-item"><span class="book-footnote-num">[' + escHtml(f.id) + ']</span><span>' + formatInlineBookText(f.text) + '</span></div>';
        }).join('') +
      '</aside>';
    return bodyHtml + '\n' + fnHtml;
  }
  function computeBookPageStats(text) {
    const raw = String(text || '').replace(/\r\n/g, '\n');
    const clean = raw
      .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
      .replace(/\[color:[^\]]+\]|\[\/color\]/g, '')
      .replace(/^(#{1,3}|>)\s*/gm, '')
      .replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, '')
      .replace(/\*\*/g, '')
      .replace(/\*/g, '');
    const trimmed = clean.trim();
    const words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
    const chars = trimmed.length;
    const paragraphs = raw
      .split(/\n{2,}/)
      .map(b => b.trim())
      .filter(b => b && !/^!\[[^\]]*\]\([^)]+\)$/.test(b)).length;
    return { words, chars, paragraphs };
  }

  /* ========================================================================
     DATA LAYER: CLOUDFLARE WORKER D1 + R2 FIRST, LOCALSTORAGE FALLBACK SECOND
     ======================================================================== */
  function readLocalBooks() {
    try {
      const raw = localStorage.getItem(BOOKS_LOCAL_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length) return arr;
      }
    } catch (_) {}
    const seeded = [JSON.parse(JSON.stringify(DUMMY_BOOK))];
    try { localStorage.setItem(BOOKS_LOCAL_KEY, JSON.stringify(seeded)); } catch (_) {}
    return seeded;
  }

  function writeLocalBooks(list) {
    localStorage.setItem(BOOKS_LOCAL_KEY, JSON.stringify(list));
  }

  function workerAuthHeaders(extra) {
    if (typeof window.duburiAuthHeaders === 'function') {
      return window.duburiAuthHeaders(extra);
    }
    const h = Object.assign({}, extra || {});
    let wSessTok = '';
    try { wSessTok = (localStorage.getItem('duburi_worker_session_v81') || '').trim(); } catch (_) {}
    const sess = getActiveBookSession();
    const extTok = getWorkerToken();
    if (wSessTok) h['X-Duburi-Session'] = wSessTok;
    if (sess && sess.email) {
      h['X-Duburi-User-Email'] = String(sess.email).trim().toLowerCase();
      h['X-Duburi-User-Role'] = String(sess.role || 'user').trim().toLowerCase();
    }
    if (extTok) h['Authorization'] = 'Bearer ' + extTok;
    else if (wSessTok) h['Authorization'] = 'Bearer ' + wSessTok;
    return h;
  }

  async function ensureBookWorkerSession() {
    if (typeof window.duburiSyncWorkerSession === 'function') {
      let hasTok = false;
      try { hasTok = Boolean((localStorage.getItem('duburi_worker_session_v81') || '').trim()); } catch (_) {}
      if (!hasTok && getActiveBookSession()) {
        await window.duburiSyncWorkerSession();
      }
    }
  }

  async function apiListBooks(includeDrafts) {
    const qs = includeDrafts ? '?includeDrafts=1' : '';
    try {
      const res = await fetch('/api/books' + qs, {
        credentials: 'include',
        headers: workerAuthHeaders({ 'Accept': 'application/json' })
      });
      if (res.ok) {
        const ct = (res.headers.get('Content-Type') || '').toLowerCase();
        if (ct.includes('application/json')) {
          const data = await res.json();
          if (data && data.ok && Array.isArray(data.books)) {
            if (data.books.length > 0 || includeDrafts) {
              return { source: 'd1', books: data.books };
            }
          }
        }
      }
    } catch (_) {}
    const local = readLocalBooks();
    const list = includeDrafts ? local : local.filter(b => b.status !== 'draft');
    return {
      source: 'local',
      books: list.map(b => Object.assign({}, b, { page_count: Array.isArray(b.pages) ? b.pages.length : (b.page_count || 0) }))
    };
  }

  const BOOK_SESSION_CACHE_KEY = 'duburi_book_cache_v84';

  async function apiGetBook(slugOrId, allowDraft) {
    const cacheKey = String(slugOrId || '').trim().toLowerCase();
    // Instant cached load for repeat opens (non-admin reader view) while refreshing silently in background
    if (!allowDraft && cacheKey) {
      try {
        const raw = sessionStorage.getItem(BOOK_SESSION_CACHE_KEY + ':' + cacheKey);
        if (raw) {
          const cached = JSON.parse(raw);
          if (cached && cached.book && (Date.now() - (cached.ts || 0)) < 180000) {
            // Refresh silently in background so any admin edits show on next load
            fetch('/api/books/' + encodeURIComponent(slugOrId), {
              credentials: 'include',
              headers: workerAuthHeaders({ 'Accept': 'application/json' })
            }).then(r => r.ok ? r.json() : null).then(d => {
              if (d && d.ok && d.book) {
                try {
                  sessionStorage.setItem(
                    BOOK_SESSION_CACHE_KEY + ':' + cacheKey,
                    JSON.stringify({ ts: Date.now(), source: 'd1', book: d.book, pages: Array.isArray(d.pages) ? d.pages : [], book_chapters: Array.isArray(d.book_chapters) ? d.book_chapters : [], is_preview: Boolean(d.is_preview), total_pages: Number(d.total_pages) || 0, total_chapters: Number(d.total_chapters) || 0 })
                  );
                } catch (_) {}
              }
            }).catch(() => {});
            if (!cached.is_preview) return { source: cached.source || 'd1', book: cached.book, pages: Array.isArray(cached.pages) ? cached.pages : [], book_chapters: Array.isArray(cached.book_chapters) ? cached.book_chapters : [], is_preview: false, total_pages: Number(cached.total_pages) || (Array.isArray(cached.pages) ? cached.pages.length : 0), total_chapters: Number(cached.total_chapters) || (Array.isArray(cached.book_chapters) ? cached.book_chapters.length : 0) };
          }
        }
      } catch (_) {}
    }

    try {
      const res = await fetch('/api/books/' + encodeURIComponent(slugOrId), {
        credentials: 'include',
        headers: workerAuthHeaders({ 'Accept': 'application/json' })
      });
      if (res.ok) {
        const ct = (res.headers.get('Content-Type') || '').toLowerCase();
        if (ct.includes('application/json')) {
          const data = await res.json();
          if (data && data.ok && data.book) {
            const payload = { source: 'd1', book: data.book, pages: Array.isArray(data.pages) ? data.pages : [], book_chapters: Array.isArray(data.book_chapters) ? data.book_chapters : [], is_preview: Boolean(data.is_preview), total_pages: Number(data.total_pages) || (Array.isArray(data.pages) ? data.pages.length : 0), total_chapters: Number(data.total_chapters) || (Array.isArray(data.book_chapters) ? data.book_chapters.length : 0) };
            if (!allowDraft && cacheKey) {
              try { sessionStorage.setItem(BOOK_SESSION_CACHE_KEY + ':' + cacheKey, JSON.stringify(Object.assign({ ts: Date.now() }, payload))); } catch (_) {}
            }
            return payload;
          }
        }
      }
    } catch (_) {}

    const local = readLocalBooks();
    let found = local.find(b => b.slug === slugOrId || b.id === slugOrId);
    if (!found && !allowDraft) found = local.find(b => b.status !== 'draft') || DUMMY_BOOK;
    if (!found) return null;
    return {
      source: 'local',
      book: found,
      pages: Array.isArray(found.pages) ? found.pages.slice().sort((a, b) => (a.page_number || 0) - (b.page_number || 0)) : []
    };
  }

  async function apiSaveBook(bookPayload) {
    try {
      Object.keys(sessionStorage).forEach(function (k) {
        if (k.startsWith(BOOK_SESSION_CACHE_KEY + ':')) sessionStorage.removeItem(k);
      });
    } catch (_) {}
    const isEdit = Boolean(bookPayload.id);
    const endpoint = isEdit ? ('/api/books/' + encodeURIComponent(bookPayload.id)) : '/api/books';
    const method = isEdit ? 'PUT' : 'POST';

    // Try Cloudflare Worker D1 first using active user session
    try {
      await ensureBookWorkerSession();
      const res = await fetch(endpoint, {
        method: method,
        credentials: 'include',
        headers: workerAuthHeaders({ 'Content-Type': 'application/json', 'Accept': 'application/json' }),
        body: JSON.stringify(bookPayload)
      });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (ct.includes('application/json')) {
        const data = await res.json();
        if (res.ok && data && data.ok) {
          return { source: 'd1', book: data.book, pages: data.pages || [] };
        }
        if (res.status === 401 || res.status === 403 || res.status === 503) {
          throw new Error(data.error || 'Please sign in with an authorized account to save books to D1.');
        }
        if (!res.ok) {
          throw new Error(data.error || 'Could not save book to D1.');
        }
      }
    } catch (err) {
      if (err && /permission|sign in|D1|required|blocked|Unauthorized/i.test(err.message)) {
        throw err;
      }
    }

    // Fallback: Local Preview Storage
    const list = readLocalBooks();
    const id = bookPayload.id || ('book-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5));
    const idx = list.findIndex(b => b.id === id);
    const slug = (bookPayload.slug && bookPayload.slug.trim()) || (idx >= 0 ? list[idx].slug : makeSlug(bookPayload.title_en || bookPayload.title_bn));
    const pages = (Array.isArray(bookPayload.pages) ? bookPayload.pages : []).map(function (p, i) {
      const sc = parseInt(p.full_image_scale, 10);
      return {
        id: p.id || ('bp-' + id + '-' + (i + 1)),
        book_id: id,
        page_number: i + 1,
        page_type: p.page_type === 'image' ? 'image' : 'text',
        content_en: String(p.content_en || '').trim(),
        content_bn: String(p.content_bn || '').trim(),
        full_image_url: String(p.full_image_url || '').trim(),
        full_image_fit: p.full_image_fit === 'contain' ? 'contain' : 'cover',
        full_image_scale: (Number.isFinite(sc) && sc >= 40 && sc <= 100) ? sc : 100,
        chapter_id: String(p.chapter_id || '').trim(),
        audio_url: String(p.audio_url || '').trim()
      };
    });
    const rec = {
      id: id,
      slug: slug,
      title_en: String(bookPayload.title_en || '').trim(),
      title_bn: String(bookPayload.title_bn || '').trim(),
      author_en: String(bookPayload.author_en || 'Duburi').trim() || 'Duburi',
      author_bn: String(bookPayload.author_bn || '').trim(),
      cover_url: String(bookPayload.cover_url || '').trim(),
      back_cover_url: String(bookPayload.back_cover_url || '').trim(),
      cover_title: String(bookPayload.cover_title || '').trim(),
      cover_subtitle: String(bookPayload.cover_subtitle || '').trim(),
      cover_author: String(bookPayload.cover_author || '').trim(),
      category: String(bookPayload.category || 'Reflections').trim() || 'Reflections',
      formatting: sanitizeBookFormatting(bookPayload.formatting),
      chapters: Array.isArray(bookPayload.chapters)
        ? bookPayload.chapters
            .filter(c => c && String(c.title || '').trim())
            .map((c, i) => ({
              id: c.id || ('chap-' + (i + 1)),
              title: String(c.title || ('Chapter ' + (i + 1))).trim(),
              start_page: Math.max(2, parseInt(c.start_page, 10) || 2)
            }))
        : (bookPayload.chapters !== undefined ? [] : (idx >= 0 && Array.isArray(list[idx].chapters) ? list[idx].chapters : [])),
      audio_chapters: Array.isArray(bookPayload.audio_chapters)
        ? bookPayload.audio_chapters
            .filter(c => c && String(c.audio_url || '').trim())
            .map((c, i) => ({
              id: c.id || ('ch-' + (i + 1)),
              title: String(c.title || ('Chapter ' + (i + 1))).trim(),
              start_page: Math.max(1, parseInt(c.start_page, 10) || 1),
              audio_url: String(c.audio_url || '').trim()
            }))
            .sort((a, b) => a.start_page - b.start_page)
        : (idx >= 0 && Array.isArray(list[idx].audio_chapters) ? list[idx].audio_chapters : []),
      featured: bookPayload.featured !== undefined ? Boolean(bookPayload.featured) : (idx >= 0 ? Boolean(list[idx].featured) : true),
      access_type: bookPayload.access_type === 'premium' ? 'premium' : 'free',
      price: bookPayload.access_type === 'premium' ? String(bookPayload.price || '').trim() : '',
      product_code: String(bookPayload.product_code || '').trim(),
      access_level: bookPayload.access_level === 'private' ? 'private' : (bookPayload.access_level === 'members' ? 'members' : (idx >= 0 && list[idx].access_level === 'private' ? 'private' : 'members')),
      allowed_users: bookPayload.allowed_users !== undefined ? normalizeBookAllowedUsers(bookPayload.allowed_users) : (idx >= 0 ? normalizeBookAllowedUsers(list[idx].allowed_users) : []),
      status: bookPayload.status === 'draft' ? 'draft' : 'published',
      created_at: idx >= 0 ? list[idx].created_at : new Date().toISOString(),
      pages: pages,
      page_count: pages.length
    };
    if (idx >= 0) list[idx] = rec;
    else list.unshift(rec);
    writeLocalBooks(list);
    return { source: 'local', book: rec, pages: pages };
  }

  async function apiDeleteBook(bookId) {
    try {
      await ensureBookWorkerSession();
      const res = await fetch('/api/books/' + encodeURIComponent(bookId), {
        method: 'DELETE',
        credentials: 'include',
        headers: workerAuthHeaders({ 'Accept': 'application/json' })
      });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (ct.includes('application/json')) {
        const data = await res.json();
        if (res.ok && data && data.ok) return { source: 'd1' };
        if (res.status === 401 || res.status === 403 || res.status === 503) {
          throw new Error(data.error || 'Please sign in with an authorized account to delete books.');
        }
      }
    } catch (err) {
      if (err && /permission|sign in|D1|blocked|Unauthorized/i.test(err.message)) throw err;
    }

    const list = readLocalBooks().filter(b => b.id !== bookId);
    writeLocalBooks(list);
    return { source: 'local' };
  }

  async function apiUploadBookMedia(file, opts) {
    validateAvifWebpFile(file);
    const o = opts && typeof opts === 'object' ? opts : {};
    const folder = o.folder || 'covers';
    const slug = makeSlug(o.slug || 'duburi-book');

    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', folder);
      fd.append('slug', slug);
      if (o.pageNumber) fd.append('page_number', String(o.pageNumber));
      await ensureBookWorkerSession();
      const res = await fetch('/api/media/upload', {
        method: 'POST',
        credentials: 'include',
        headers: workerAuthHeaders(),
        body: fd
      });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (ct.includes('application/json')) {
        const data = await res.json();
        if (res.ok && data && data.ok && data.url) {
          return { source: 'r2', url: data.url };
        }
        if (res.status === 401 || res.status === 403 || res.status === 503) {
          throw new Error(data.error || 'Please sign in with an authorized account to upload media to R2.');
        }
        if (!res.ok) throw new Error(data.error || 'R2 upload failed.');
      }
    } catch (err) {
      if (err && /permission|sign in|R2|Unsupported|limit|blocked|Unauthorized/i.test(err.message)) throw err;
    }

    const isLocalHost = location.protocol === 'file:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!isLocalHost) {
      throw new Error('Could not upload book image to Cloudflare R2. Please try again.');
    }
    return await new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function () { resolve({ source: 'local', url: String(reader.result || '') }); };
      reader.onerror = function () { reject(new Error('Could not read cover image file.')); };
      reader.readAsDataURL(file);
    });
  }

  async function apiUploadBookCover(file, opts) {
    return apiUploadBookMedia(file, Object.assign({ folder: 'covers' }, opts || {}));
  }

  async function apiUploadBookAudio(file, slugHint, chNum) {
    if (!file) throw new Error('No audio file selected.');
    const mime = String(file.type || '').toLowerCase();
    const name = String(file.name || '').toLowerCase();
    const ok =
      mime === 'audio/mpeg' || mime === 'audio/mp3' || mime === 'audio/mp4' || mime === 'audio/x-m4a' || mime === 'audio/m4a' ||
      name.endsWith('.mp3') || name.endsWith('.m4a');
    if (!ok) throw new Error('Only .mp3 or .m4a audio files are allowed.');
    if (file.size > 50 * 1024 * 1024) throw new Error('Audio file exceeds 50 MB limit.');

    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'audio');
      fd.append('slug', makeSlug(slugHint || 'book'));
      fd.append('lang', typeof chNum === 'string' && chNum.startsWith('p') ? chNum : ('ch' + (parseInt(chNum, 10) || 1)));
      await ensureBookWorkerSession();
      const res = await fetch('/api/media/upload', {
        method: 'POST',
        credentials: 'include',
        headers: workerAuthHeaders(),
        body: fd
      });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (ct.includes('application/json')) {
        const data = await res.json();
        if (res.ok && data && data.ok && data.url) {
          return { source: 'r2', url: data.url };
        }
        if (res.status === 401 || res.status === 403 || res.status === 503) {
          throw new Error(data.error || 'Please sign in with an authorized account to upload audio to R2.');
        }
        if (!res.ok) throw new Error(data.error || 'R2 audio upload failed.');
      }
    } catch (err) {
      if (err && /permission|sign in|R2|Unsupported|limit|blocked|Unauthorized/i.test(err.message)) throw err;
    }

    const isLocalHost = location.protocol === 'file:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!isLocalHost) {
      throw new Error('Could not upload book audio to Cloudflare R2. Please try again.');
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

  function resolveBookAudioSrc(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (/^(?:https?:\/\/|blob:|data:audio\/)/i.test(s)) return s;
    if (s.startsWith('/media/')) return s;
    let clean = s.replace(/^\/+/, '');
    if (clean.startsWith('api/audio/')) clean = clean.slice('api/audio/'.length);
    else if (clean.startsWith('media/')) clean = clean.slice('media/'.length);
    return '/media/' + clean.split('/').filter(Boolean).map(encodeURIComponent).join('/');
  }

  function formatBookAudioTime(sec) {
    const s = Number(sec);
    if (!Number.isFinite(s) || s < 0) return '0:00';
    const m = Math.floor(s / 60);
    const r = Math.floor(s % 60);
    return m + ':' + (r < 10 ? '0' : '') + r;
  }

  /* ========================================================================
     1. BOOKS PREVIEW PAGE: REALISTIC 3D PHYSICAL BOOKS (library.html)
     ======================================================================== */
  const CUSTOM_CATS_KEY = 'duburi_categories_v73';
  const DEFAULT_BOOK_CATEGORIES = ['Reflections', 'Tazkiyah', 'Short Stories', 'Study Guides', 'Islamic History', 'Manga & Art'];

  function readBookCategories() {
    try {
      const raw = localStorage.getItem(CUSTOM_CATS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) || {};
        if (Array.isArray(parsed.book) && parsed.book.length) {
          return Array.from(new Set(parsed.book.map(s => String(s || '').trim()).filter(Boolean)));
        }
      }
    } catch (_) {}
    return DEFAULT_BOOK_CATEGORIES.slice();
  }

  async function fetchBookCategoriesLive() {
    try {
      const res = await fetch('/api/categories', { headers: { 'Accept': 'application/json' } });
      if (res.ok && (res.headers.get('Content-Type') || '').toLowerCase().includes('application/json')) {
        const data = await res.json();
        if (data && data.ok && Array.isArray(data.book) && data.book.length) {
          try {
            const prev = JSON.parse(localStorage.getItem(CUSTOM_CATS_KEY) || '{}') || {};
            prev.book = data.book;
            if (Array.isArray(data.writing) && data.writing.length) prev.writing = data.writing;
            localStorage.setItem(CUSTOM_CATS_KEY, JSON.stringify(prev));
          } catch (_) {}
          return data.book;
        }
      }
    } catch (_) {}
    return readBookCategories();
  }

  function populateBookCategorySelect(preferredValue) {
    const sel = document.getElementById('bk-category');
    if (!sel) return;
    const prev = preferredValue != null ? String(preferredValue) : sel.value;
    const items = readBookCategories();
    if (prev && !items.includes(prev)) items.push(prev);
    sel.innerHTML = items.map(c =>
      '<option value="' + escHtml(c) + '">' + escHtml(c) + '</option>'
    ).join('');
    if (prev && items.includes(prev)) sel.value = prev;
  }

  const BOOK_SITE_SETTINGS_KEY = 'duburi_site_settings_v49';

  function readBookHomeSettings() {
    try {
      const raw = localStorage.getItem(BOOK_SITE_SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) || {};
        const clamp0 = (v, fb) => {
          const n = parseInt(v, 10);
          return (Number.isFinite(n) && n >= 0 && n <= 12) ? n : fb;
        };
        return {
          homeFeaturedBooksDesktop: clamp0(parsed.homeFeaturedBooksDesktop, 3),
          homeFeaturedBooksMobile: clamp0(parsed.homeFeaturedBooksMobile, 2)
        };
      }
    } catch (_) {}
    return { homeFeaturedBooksDesktop: 3, homeFeaturedBooksMobile: 2 };
  }

  function saveBookHomeSettings(next) {
    let existing = {};
    try { existing = JSON.parse(localStorage.getItem(BOOK_SITE_SETTINGS_KEY) || '{}') || {}; } catch (_) {}
    const clamp0 = (v, fb) => {
      const n = parseInt(v, 10);
      return (Number.isFinite(n) && n >= 0 && n <= 12) ? n : fb;
    };
    const merged = Object.assign({}, existing, next || {});
    merged.homeFeaturedBooksDesktop = clamp0(merged.homeFeaturedBooksDesktop, 3);
    merged.homeFeaturedBooksMobile = clamp0(merged.homeFeaturedBooksMobile, 2);
    try { localStorage.setItem(BOOK_SITE_SETTINGS_KEY, JSON.stringify(merged)); } catch (_) {}
    return merged;
  }

  function render3DBookCardHtml(b) {
    const BOOK_ICON_SVG =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M2 4h7a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z"/>' +
        '<path d="M22 4h-7a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h8z"/>' +
      '</svg>';
    const FLIP_ICON_SVG =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/>' +
        '<path d="M3 3v5h5"/>' +
      '</svg>';

    const href = 'book.html?slug=' + encodeURIComponent(b.slug);
    const coverSrc = b.cover_url || DEFAULT_COVER;
    const backCoverSrc = (b.back_cover_url && isSafeBookImageUrl(b.back_cover_url)) ? b.back_cover_url : '';
    const pageCount = Number(b.page_count || (Array.isArray(b.pages) ? b.pages.length : 0));
    const totalLeaves = pageCount + 2;
    const ariaTitle = b.title_en || b.title_bn || 'Duburi Book';
    const bAuthor = b.author_en || b.author_bn || 'Duburi';
    const cp = resolveCoverPrint(b);

    const coverOverlayHtml = ''; // Clean artwork-only cover (title shown below the book)

    const backFaceInnerHtml = backCoverSrc
      ? '<img class="book-3d__img" src="' + escHtml(backCoverSrc) + '" loading="lazy" decoding="async" alt="' + escHtml(ariaTitle) + ' — Back Cover">' +
        '<span class="book-3d__spine book-3d__spine--back" aria-hidden="true"></span>' +
        '<span class="book-3d__sheen" aria-hidden="true"></span>'
      : '<div class="book-3d__back-default">' +
          '<span class="book-3d__back-emblem" aria-hidden="true">' + DUBURI_EMBLEM_SVG + '</span>' +
          '<span class="book-3d__back-imprint">DUBURI EDITIONS</span>' +
          '<strong class="book-3d__back-title">' + escHtml(ariaTitle) + '</strong>' +
          '<span class="book-3d__back-author">' + escHtml(bAuthor) + '</span>' +
          '<span class="book-3d__back-motto">From the surface to the depth.</span>' +
        '</div>' +
        '<span class="book-3d__spine book-3d__spine--back" aria-hidden="true"></span>';

    const isLockedPrem = isPremiumBook(b) && !hasUnlockedBook(b, getActiveBookSession());
    const displayPrice = formatBookPriceLabel(b);
    const openAttrs = isLockedPrem
      ? (' data-get-access="1" data-item-type="book" data-item-id="' + escHtml(b.id) + '" data-item-title="' + escHtml(ariaTitle) + '" data-item-price="' + escHtml(displayPrice) + '" data-item-code="' + escHtml(b.product_code || '') + '" data-open-url="' + escHtml(href) + '"')
      : (' data-open-book-overlay="1" data-book-slug="' + escHtml(b.slug) + '"');

    return (
      '<div class="book-3d-item">' +
        '<button type="button" class="book-3d-link"' + openAttrs + ' aria-label="' + (isLockedPrem ? 'Get access to ' : 'Open book: ') + escHtml(ariaTitle) + '">' +
          '<div class="book-3d-stage">' +
            '<span class="book-3d-shadow" aria-hidden="true"></span>' +
            '<div class="book-3d">' +
              '<div class="book-3d__back-board" aria-hidden="true"></div>' +
              '<div class="book-3d__headband" aria-hidden="true"></div>' +
              '<div class="book-3d__pages-edge" aria-hidden="true"></div>' +
              '<div class="book-3d__cover book-3d__cover--clean">' +
                '<img class="book-3d__img" src="' + escHtml(coverSrc) + '" loading="lazy" decoding="async" alt="' + escHtml(ariaTitle) + '">' +
                coverOverlayHtml +
                '<span class="book-3d__spine" aria-hidden="true"></span>' +
                '<span class="book-3d__sheen" aria-hidden="true"></span>' +
                '<span class="book-3d__grain" aria-hidden="true"></span>' +
              '</div>' +
              '<div class="book-3d__back-face' + (backCoverSrc ? ' book-3d__back-face--img' : '') + '">' +
                backFaceInnerHtml +
              '</div>' +
            '</div>' +
          '</div>' +
        '</button>' +
        (function () {
          const lmCard = String(b.language_mode || '').toLowerCase();
          const tEnC = String(b.title_en || '').trim();
          const tBnC = String(b.title_bn || '').trim();
          const hasEnCard = lmCard === 'bn' ? false : (lmCard === 'en' || lmCard === 'bilingual' ? true : (b.has_en !== undefined ? Boolean(b.has_en) : Boolean(tEnC && tEnC !== tBnC)));
          const hasBnCard = lmCard === 'en' ? false : (lmCard === 'bn' || lmCard === 'bilingual' ? true : (b.has_bn !== undefined ? Boolean(b.has_bn) : Boolean(tBnC)));
          const isBiCard = hasEnCard && hasBnCard;
          const cardMainTitle = (hasBnCard && !hasEnCard) ? (tBnC || tEnC || 'Duburi Book') : (tEnC || tBnC || 'Duburi Book');
          const showSubBn = isBiCard && tBnC && tEnC && tBnC !== tEnC;
          const langLabel = isBiCard ? 'EN &middot; বাংলা' : (hasBnCard ? 'বাংলা' : 'English');
          const langPill = '<span class="book-lang-pill">' + langLabel + '</span>';
          return (
            '<div class="book-3d-caption">' +
              '<button type="button" class="book-3d-caption__title' + ((hasBnCard && !hasEnCard) ? ' is-lang-bn' : '') + '"' + openAttrs + '>' + escHtml(cardMainTitle) + '</button>' +
              (showSubBn ? '<span class="book-3d-caption__bn">' + escHtml(tBnC) + '</span>' : '') +
              (isPremiumBook(b)
                ? '<div class="prem-badge-row prem-badge-row--book">' +
                    '<span class="prem-price">' + escHtml(displayPrice) + '</span>' +
                    langPill +
                  '</div>'
                : '<div class="prem-badge-row prem-badge-row--book"><span class="eco-tag eco-tag--free" style="font-size:0.72rem;padding:0.18rem 0.6rem;">Free</span>' + langPill + '</div>') +
            '</div>'
          );
        })() +
        '<div class="book-3d-actions">' +
          '<button type="button" class="book-neo-read-btn"' + openAttrs + ' aria-label="' + (isLockedPrem ? 'Get Access: ' : 'Read ') + escHtml(ariaTitle) + '">' +
            '<span class="book-neo-read-btn__ic" aria-hidden="true">' + BOOK_ICON_SVG + '</span>' +
            '<span class="book-neo-read-btn__label">' + (isLockedPrem ? 'Get Access' : 'Read') + '</span>' +
            '<span class="book-neo-read-btn__pill" aria-hidden="true">&rarr;</span>' +
          '</button>' +
          '<button type="button" class="book-neo-flip-btn" data-flip-book-card aria-pressed="false" aria-label="Flip ' + escHtml(ariaTitle) + ' to view back cover" title="Flip to view back cover">' +
            '<span class="book-neo-flip-btn__ic" aria-hidden="true">' + FLIP_ICON_SVG + '</span>' +
            '<span class="book-neo-flip-btn__lbl">Flip</span>' +
          '</button>' +
        '</div>' +
        (isLockedPrem
          ? '<button type="button" class="book-card-unlock-link" data-open-book-overlay="1" data-book-slug="' + escHtml(b.slug) + '">Preview Pages &rarr;</button>'
          : '') +
        '<span class="book-3d-pages-hint">' + (b.category ? (escHtml(b.category) + ' &middot; ') : '') + ((Number(b.chapter_count) > 0 && pageCount === 0) ? (Number(b.chapter_count) + (Number(b.chapter_count) === 1 ? ' chapter' : ' chapters')) : (totalLeaves + ' pages')) + '</span>' +
      '</div>'
    );
  }

  // Same-Page Fullscreen 3D Book Reader Overlay Controller (index.html & library.html)
  let activeReaderSessionId = 0;
  let activeReaderTeardown = null;
  let activeReaderRefreshLayout = null;
  let overlaySavedScrollY = 0;
  let overlaySavedTitle = '';

  function ensureBookFsOverlay() {
    let el = document.getElementById('duburi-book-fs-overlay');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'duburi-book-fs-overlay';
    el.className = 'duburi-book-fs-overlay';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Duburi 3D Book Reader');
    el.hidden = true;
    el.innerHTML =
      '<button type="button" id="book-overlay-close-btn" class="book-overlay-close-btn" aria-label="Close Book">' +
        '<span aria-hidden="true">&times;</span><span>Close Book</span>' +
      '</button>' +
      '<div id="book-page-status" class="book-page-status" aria-live="polite">Front Cover</div>' +
      '<button type="button" id="book-prev-btn" class="book-edge-nav book-edge-nav--prev" aria-label="Previous page">&larr;</button>' +
      '<button type="button" id="book-next-btn" class="book-edge-nav book-edge-nav--next" aria-label="Next page">&rarr;</button>' +
      '<div id="book-reader-viewport" class="book-viewport">' +
        '<div id="book-loading-skeleton" class="book-loading-skeleton" aria-hidden="true">' + '<span class="book-skel-line book-skel-line--title"></span><span class="book-skel-line"></span><span class="book-skel-line book-skel-line--med"></span><span class="book-skel-line"></span><span class="book-skel-line book-skel-line--short"></span><span class="book-skel-line"></span><span class="book-skel-line book-skel-line--med"></span><span class="book-skel-line book-skel-line--short"></span><span class="book-skel-line book-skel-line--foot"></span>' + '</div>' +
        '<div id="book-physical-shell" class="book-physical-shell">' +
          '<span class="book-desk-shadow" aria-hidden="true"></span>' +
          '<div id="book-stack-left" class="book-stack book-stack--left is-empty" aria-hidden="true"></div>' +
          '<div id="book-flip-stage" class="book-flip-stage" aria-label="Interactive book pages"></div>' +
          '<div id="book-stack-right" class="book-stack book-stack--right" aria-hidden="true"></div>' +
        '</div>' +
        '<div class="book-mobile-nav" role="group" aria-label="Turn book pages">' +
          '<button type="button" id="book-mob-prev" class="book-mob-nav-btn" aria-label="Previous page"><span aria-hidden="true">&larr;</span><span>Prev</span></button>' +
          '<button type="button" id="book-mob-next" class="book-mob-nav-btn" aria-label="Next page"><span>Next</span><span aria-hidden="true">&rarr;</span></button>' +
        '</div>' +
      '</div>' +
      '<div id="book-float-bar" class="reader-float-bar" role="toolbar" aria-label="Book reading controls"></div>';
    document.body.appendChild(el);
    return el;
  }

  function requestBookFullscreenSync(overlayEl) {
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    const callFs = function (target) {
      if (!target) return null;
      const fn = target.requestFullscreen || target.webkitRequestFullscreen || target.msRequestFullscreen;
      if (typeof fn !== 'function') return null;
      try {
        try { return fn.call(target, { navigationUI: 'hide' }); }
        catch (_) { return fn.call(target); }
      } catch (_) { return null; }
    };
    const p1 = callFs(overlayEl);
    if (p1 && typeof p1.catch === 'function') {
      p1.catch(function () {
        const p2 = callFs(document.documentElement);
        if (p2 && typeof p2.catch === 'function') p2.catch(function () {});
      });
    } else if (!p1) {
      const p2 = callFs(document.documentElement);
      if (p2 && typeof p2.catch === 'function') p2.catch(function () {});
    }
  }

  function closeSamePageBookOverlay() {
    const overlayEl = document.getElementById('duburi-book-fs-overlay');
    if (!overlayEl || overlayEl.hidden) return;
    activeReaderSessionId++;

    if (typeof activeReaderTeardown === 'function') {
      try { activeReaderTeardown(); } catch (_) {}
      activeReaderTeardown = null;
    }
    activeReaderRefreshLayout = null;
    overlayEl.querySelectorAll('audio').forEach(function (aud) {
      try { aud.pause(); aud.currentTime = 0; } catch (_) {}
    });

    try {
      if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
        document.exitFullscreen().catch(function () {});
      } else if (document.webkitFullscreenElement && typeof document.webkitExitFullscreen === 'function') {
        document.webkitExitFullscreen();
      }
    } catch (_) {}

    overlayEl.hidden = true;
    document.documentElement.classList.remove('is-book-fs-open');
    document.body.classList.remove(
      'is-book-fs-open', 'page-book-reader', 'is-book-overlay-mode',
      'is-book-loading', 'is-book-ready', 'is-desktop-single-mode', 'has-book-audio', 'is-book-audio-expanded',
      'reader-theme-white', 'reader-theme-offwhite', 'reader-theme-paper', 'reader-theme-dark'
    );
    document.body.removeAttribute('data-reader-size');
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    if (overlaySavedTitle) document.title = overlaySavedTitle;
    try {
      window.scrollTo({ top: overlaySavedScrollY, left: 0, behavior: 'instant' });
    } catch (_) {
      window.scrollTo(0, overlaySavedScrollY);
    }
  }

  // In-memory parsed chapter & paginated HTML caches for instant zero-reparse book re-opens
  const BOOK_FLOW_PARSE_CACHE = new Map();
  const BOOK_FLOW_PAGE_CACHE = new Map();
  let fsChangeDebounceTimer = null;
  let pendingFullscreenSettleResolve = null;

  function resolveFullscreenSettleNow() {
    if (typeof pendingFullscreenSettleResolve === 'function') {
      const fn = pendingFullscreenSettleResolve;
      pendingFullscreenSettleResolve = null;
      fn();
    }
  }

  function handleBookFullscreenChange() {
    resolveFullscreenSettleNow();
    const overlayEl = document.getElementById('duburi-book-fs-overlay');
    if (!overlayEl || overlayEl.hidden) return;
    clearTimeout(fsChangeDebounceTimer);
    fsChangeDebounceTimer = setTimeout(function () {
      if (typeof activeReaderRefreshLayout === 'function') activeReaderRefreshLayout();
    }, 90);
  }
  document.addEventListener('fullscreenchange', handleBookFullscreenChange);
  document.addEventListener('webkitfullscreenchange', handleBookFullscreenChange);

  // Capture-phase click handler: paints visible light overlay 1 frame BEFORE requestFullscreen() (ZERO black flash!)
  document.addEventListener('click', function (e) {
    const closeBtn = e.target.closest('#book-overlay-close-btn');
    if (closeBtn) {
      e.preventDefault();
      e.stopPropagation();
      closeSamePageBookOverlay();
      return;
    }

    const trigger = e.target.closest('[data-open-book-overlay="1"]');
    if (!trigger) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    const slug = trigger.getAttribute('data-book-slug') || '';
    if (!slug) return;

    e.preventDefault();
    e.stopPropagation();

    const overlayEl = ensureBookFsOverlay();
    if (overlayEl.hidden) {
      overlaySavedScrollY = window.scrollY || window.pageYOffset || 0;
      overlaySavedTitle = document.title;
    }

    if (typeof activeReaderTeardown === 'function') {
      try { activeReaderTeardown(); } catch (_) {}
      activeReaderTeardown = null;
    }

    // 1. Immediately mount & paint the active theme surface (#EFF2F6 light / saved theme) BEFORE fullscreen engages
    const initPrefs = getReaderPrefs();
    const initThemeCls = initPrefs.theme === 'dark'
      ? 'reader-theme-dark'
      : (initPrefs.theme === 'offwhite' ? 'reader-theme-offwhite' : (initPrefs.theme === 'light' ? 'reader-theme-paper' : 'reader-theme-white'));

    overlayEl.hidden = false;
    document.documentElement.classList.add('is-book-fs-open');
    document.body.classList.remove('reader-theme-white', 'reader-theme-offwhite', 'reader-theme-paper', 'reader-theme-dark', 'is-book-ready');
    document.body.classList.add('is-book-fs-open', 'page-book-reader', 'is-book-overlay-mode', 'is-book-loading', initThemeCls);
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    // 2. Create a single settle promise so pagination waits cleanly for fullscreen dimensions and runs ONLY ONCE
    let fsSettled = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    const fsSettlePromise = fsSettled
      ? Promise.resolve()
      : new Promise(function (resolve) {
          let done = false;
          const finish = function () {
            if (done) return;
            done = true;
            pendingFullscreenSettleResolve = null;
            requestAnimationFrame(resolve);
          };
          pendingFullscreenSettleResolve = finish;
          setTimeout(finish, 180);
        });

    // 3. Request fullscreen on the VERY NEXT animation frame after the light overlay has painted!
    requestAnimationFrame(function () {
      if (overlayEl.hidden) { resolveFullscreenSettleNow(); return; }
      const fn = overlayEl.requestFullscreen || overlayEl.webkitRequestFullscreen || document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
      if (typeof fn !== 'function') {
        resolveFullscreenSettleNow();
        return;
      }
      requestBookFullscreenSync(overlayEl);
    });

    initBookReaderPage(slug, { overlayEl: overlayEl, fsSettlePromise: fsSettlePromise });
  }, true);

  // Global delegated handler for 3D Book Card Flip buttons (Books Library & Homepage Featured Books)
  document.addEventListener('click', function (e) {
    const flipBtn = e.target.closest('[data-flip-book-card]');
    if (!flipBtn) return;
    e.preventDefault();
    e.stopPropagation();
    const item = flipBtn.closest('.book-3d-item');
    if (!item) return;
    const isFlipped = item.classList.toggle('is-flipped');
    flipBtn.setAttribute('aria-pressed', String(isFlipped));
    const lbl = flipBtn.querySelector('.book-neo-flip-btn__lbl');
    if (lbl) lbl.textContent = isFlipped ? 'Front' : 'Flip';
    flipBtn.setAttribute('title', isFlipped ? 'Flip back to front cover' : 'Flip to view back cover');
  });

  async function initHomeFeaturedBooksSection() {
    const grid = document.getElementById('home-featured-books');
    if (!grid) return;

    const mqMobile = window.matchMedia('(max-width: 779px)');
    window.duburiHomeFeaturedState = window.duburiHomeFeaturedState || {
      hasWritings: null, hasBooks: null, activeTab: 'writings', bound: false
    };

    try {
      const res = await apiListBooks(false);
      const sess = getActiveBookSession();
      const rawPub = (res.books && res.books.length) ? res.books : [DUMMY_BOOK];
      const published = rawPub.filter(b => canSeeBookPreview(b, sess));
      let featured = published.filter(b => b.featured !== false);
      if (!featured.length) featured = published.slice();

      let lastCount = -1;
      const renderByViewport = function () {
        const st = readBookHomeSettings();
        const limit = mqMobile.matches ? st.homeFeaturedBooksMobile : st.homeFeaturedBooksDesktop;
        const shown = limit > 0 ? featured.slice(0, limit) : [];
        window.duburiHomeFeaturedState.hasBooks = shown.length > 0;

        if (shown.length !== lastCount) {
          lastCount = shown.length;
          grid.innerHTML = shown.map(render3DBookCardHtml).join('');
        }
        if (typeof window.duburiSyncHomeFeatured === 'function') {
          window.duburiSyncHomeFeatured();
        }
      };

      renderByViewport();
      window.addEventListener('duburi:access-ready', function () {
        lastCount = -1;
        renderByViewport();
      });
      if (typeof mqMobile.addEventListener === 'function') {
        mqMobile.addEventListener('change', renderByViewport);
      }
    } catch (_) {
      window.duburiHomeFeaturedState.hasBooks = false;
      if (typeof window.duburiSyncHomeFeatured === 'function') window.duburiSyncHomeFeatured();
    }
  }

  async function initBooksLibraryPage() {
    const shelf = document.getElementById('books-3d-shelf');
    if (!shelf) return;

    const filterHost = document.getElementById('books-filters');
    const countEl = document.getElementById('books-count');
    const [res, customCats] = await Promise.all([
      apiListBooks(false),
      fetchBookCategoriesLive()
    ]);
    const libSess = getActiveBookSession();
    const rawBooks = res.books && res.books.length ? res.books : [DUMMY_BOOK];
    const books = rawBooks.filter(b => canSeeBookPreview(b, libSess));
    let activeCat = 'all';

    function getFilterCategories() {
      const fromBooks = books.map(b => String(b.category || 'Reflections').trim()).filter(Boolean);
      return Array.from(new Set(fromBooks.concat(customCats || readBookCategories())));
    }

    let catMenuOpen = false;

    function renderBooksFilters() {
      if (!filterHost) return;
      const cats = getFilterCategories();
      const currentLbl = activeCat === 'all' ? 'All' : activeCat;
      const optsHtml = ['all'].concat(cats).map(function (c) {
        const isAct = activeCat === c;
        const lbl = c === 'all' ? 'All Categories' : c;
        return (
          '<button type="button" class="books-cat-dd__opt' + (isAct ? ' is-active' : '') + '" role="option" aria-selected="' + isAct + '" data-bcat="' + escHtml(c) + '">' +
            '<span>' + escHtml(lbl) + '</span>' +
            (isAct ? '<span class="books-cat-dd__chk" aria-hidden="true">&#10003;</span>' : '') +
          '</button>'
        );
      }).join('');

      filterHost.innerHTML =
        '<div class="books-cat-dd' + (catMenuOpen ? ' is-open' : '') + '">' +
          '<button type="button" class="books-cat-dd__trigger" data-bcat-toggle aria-haspopup="listbox" aria-expanded="' + catMenuOpen + '">' +
            '<span class="books-cat-dd__prefix">Category:</span>' +
            '<strong class="books-cat-dd__val">' + escHtml(currentLbl) + '</strong>' +
            '<svg class="books-cat-dd__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>' +
          '</button>' +
          '<div class="books-cat-dd__menu" role="listbox" aria-label="Book categories"' + (catMenuOpen ? '' : ' hidden') + '>' +
            optsHtml +
          '</div>' +
        '</div>';
    }

    function renderShelf() {
      const filtered = activeCat === 'all'
        ? books
        : books.filter(b => String(b.category || 'Reflections').trim().toLowerCase() === activeCat.toLowerCase());

      if (countEl) {
        countEl.textContent = filtered.length + (filtered.length === 1 ? ' book' : ' books');
      }
      if (!filtered.length) {
        shelf.innerHTML = '<div class="empty-sanctuary" style="grid-column:1/-1;"><p>No books in <strong>' + escHtml(activeCat) + '</strong> yet.</p></div>';
        return;
      }
      shelf.innerHTML = filtered.map(render3DBookCardHtml).join('');
    }

    if (filterHost) {
      filterHost.addEventListener('click', function (e) {
        const tog = e.target.closest('[data-bcat-toggle]');
        if (tog) {
          e.stopPropagation();
          catMenuOpen = !catMenuOpen;
          renderBooksFilters();
          return;
        }
        const btn = e.target.closest('[data-bcat]');
        if (!btn) return;
        activeCat = btn.getAttribute('data-bcat') || 'all';
        catMenuOpen = false;
        renderBooksFilters();
        renderShelf();
      });
      document.addEventListener('click', function (e) {
        if (catMenuOpen && !filterHost.contains(e.target)) {
          catMenuOpen = false;
          renderBooksFilters();
        }
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && catMenuOpen) {
          catMenuOpen = false;
          renderBooksFilters();
        }
      });
    }

    renderBooksFilters();
    renderShelf();
    window.addEventListener('duburi:access-ready', function () {
      renderShelf();
    });
  }

  /* ========================================================================
     0 KB WEB AUDIO API 3-STAGE PAPER PAGE-TURN SYNTHESIZER (0.45s)
     1. Initial Lift  (0.00s - 0.08s): quiet high-passed noise (finger lifting edge)
     2. Paper Arc     (0.08s - 0.32s): pink/white noise bandpass sweep 800->2400->900Hz
     3. Page Settle   (0.30s - 0.45s): gentle low-passed soft flap around 250-400Hz
     - Random ±8% pitch/filter variation per flip
     - Single reused AudioContext resumed on first tap/click
     - Persistent Mute / Sound toggle
     ======================================================================== */
  const PaperSound = (function () {
    const MUTE_KEY = 'duburi_book_sound_muted';
    let ctx = null;
    let noiseBuffer = null;
    let muted = false;

    try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (_) { muted = false; }

    function isMuted() {
      return muted;
    }

    function setMuted(val) {
      muted = Boolean(val);
      try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (_) {}
      return muted;
    }

    function toggleMute() {
      return setMuted(!muted);
    }

    function getCtx() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) {
        try { ctx = new AC(); } catch (_) { return null; }
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
      return ctx;
    }

    // Build a single 0.6s blended pink/white noise buffer once on the reused AudioContext
    function getNoiseBuffer(ac) {
      if (noiseBuffer && noiseBuffer.sampleRate === ac.sampleRate) return noiseBuffer;
      const sr = ac.sampleRate;
      const len = Math.floor(sr * 0.6);
      const buf = ac.createBuffer(1, len, sr);
      const ch = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.16;
        b6 = w * 0.115926;
        // Smooth organic blend of warm pink + subtle white crispness
        ch[i] = pink * 0.86 + w * 0.14;
      }
      noiseBuffer = buf;
      return buf;
    }

    function unlock() {
      const ac = getCtx();
      if (ac) getNoiseBuffer(ac);
    }

    function playTurn(isSoftSettle, dir) {
      if (muted) return;
      const ac = getCtx();
      if (!ac) return;
      try {
        const buf = getNoiseBuffer(ac);
        const now = ac.currentTime;
        // Organic ±8% pitch & filter variation per flip (0.92 .. 1.08)
        const v = 0.92 + Math.random() * 0.16;

        // Shared master gain + gentle directional stereo pan
        const master = ac.createGain();
        master.gain.setValueAtTime(0.56, now);

        if (typeof ac.createStereoPanner === 'function') {
          const pan = ac.createStereoPanner();
          if (isSoftSettle) {
            pan.pan.setValueAtTime(0.28, now);
          } else {
            const startP = dir === -1 ? -0.38 : 0.38;
            pan.pan.setValueAtTime(startP, now);
            pan.pan.linearRampToValueAtTime(-startP, now + 0.45);
          }
          master.connect(pan);
          pan.connect(ac.destination);
        } else {
          master.connect(ac.destination);
        }

        // Ultra-soft corner-fold whisper for dog-ear taps / gentle cancels
        if (isSoftSettle) {
          const s = ac.createBufferSource();
          s.buffer = buf;
          s.playbackRate.setValueAtTime(v, now);
          const hp = ac.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.setValueAtTime(1650 * v, now);
          const lp = ac.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(3600 * v, now);
          const g = ac.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.045, now + 0.038);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.115);
          s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(master);
          s.start(now, Math.random() * 0.2, 0.12);
          return;
        }

        // --- STAGE 1: GENTLE PAPER LIFT (0.00s - 0.08s) ---
        const s1 = ac.createBufferSource();
        s1.buffer = buf;
        s1.playbackRate.setValueAtTime(v, now);
        const hp1 = ac.createBiquadFilter();
        hp1.type = 'highpass';
        hp1.frequency.setValueAtTime(1950 * v, now);
        const lp1 = ac.createBiquadFilter();
        lp1.type = 'lowpass';
        lp1.frequency.setValueAtTime(4100 * v, now);
        const g1 = ac.createGain();
        g1.gain.setValueAtTime(0.0001, now);
        g1.gain.linearRampToValueAtTime(0.042, now + 0.032);
        g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
        s1.connect(hp1); hp1.connect(lp1); lp1.connect(g1); g1.connect(master);
        s1.start(now, 0.0, 0.09);

        // --- STAGE 2: SOFT SILKY PAPER ARC (0.08s - 0.32s) ---
        const s2 = ac.createBufferSource();
        s2.buffer = buf;
        s2.playbackRate.setValueAtTime(v, now + 0.07);
        const bp2 = ac.createBiquadFilter();
        bp2.type = 'bandpass';
        bp2.Q.setValueAtTime(1.15, now + 0.07);
        bp2.frequency.setValueAtTime(680 * v, now + 0.075);
        bp2.frequency.exponentialRampToValueAtTime(1750 * v, now + 0.195);
        bp2.frequency.exponentialRampToValueAtTime(720 * v, now + 0.325);
        const lp2 = ac.createBiquadFilter();
        lp2.type = 'lowpass';
        lp2.frequency.setValueAtTime(3200 * v, now + 0.075);
        const g2 = ac.createGain();
        g2.gain.setValueAtTime(0.0001, now + 0.075);
        g2.gain.linearRampToValueAtTime(0.14, now + 0.178);
        g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.335);
        s2.connect(bp2); bp2.connect(lp2); lp2.connect(g2); g2.connect(master);
        s2.start(now + 0.075, 0.11, 0.27);

        // --- STAGE 3: WARM SOFT PAGE SETTLE (0.30s - 0.45s) ---
        const s3 = ac.createBufferSource();
        s3.buffer = buf;
        s3.playbackRate.setValueAtTime(v, now + 0.295);
        const hp3 = ac.createBiquadFilter();
        hp3.type = 'highpass';
        hp3.frequency.setValueAtTime(125 * v, now + 0.295);
        const lp3 = ac.createBiquadFilter();
        lp3.type = 'lowpass';
        lp3.Q.setValueAtTime(0.95, now + 0.295);
        lp3.frequency.setValueAtTime(320 * v, now + 0.295);
        lp3.frequency.exponentialRampToValueAtTime(210 * v, now + 0.45);
        const g3 = ac.createGain();
        g3.gain.setValueAtTime(0.0001, now + 0.295);
        g3.gain.linearRampToValueAtTime(0.125, now + 0.35);
        g3.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
        s3.connect(hp3); hp3.connect(lp3); lp3.connect(g3); g3.connect(master);
        s3.start(now + 0.295, 0.25, 0.17);
      } catch (_) {}
    }

    return {
      unlock: unlock,
      playTurn: playTurn,
      isMuted: isMuted,
      setMuted: setMuted,
      toggleMute: toggleMute
    };
  })();

  async function initBookReaderPage(overrideSlug, opts) {
    const viewport = document.getElementById('book-reader-viewport');
    const stageEl = document.getElementById('book-flip-stage');
    const shellEl = document.getElementById('book-physical-shell');
    if (!viewport || !stageEl || !shellEl) return;

    const overlayEl = (opts && opts.overlayEl) || null;
    const isOverlayMode = Boolean(overlayEl);
    const readerHost = overlayEl || document.body;
    const mySessionId = ++activeReaderSessionId;

    const readerDisposers = [];
    function onR(target, type, fn, evOpts) {
      if (!target) return;
      target.addEventListener(type, fn, evOpts);
      readerDisposers.push(function () { target.removeEventListener(type, fn, evOpts); });
    }

    let cleanupAudioFn = null;
    let cleanupRafsFn = null;
    activeReaderTeardown = function () {
      if (typeof cleanupRafsFn === 'function') { try { cleanupRafsFn(); } catch (_) {} }
      if (typeof cleanupAudioFn === 'function') { try { cleanupAudioFn(); } catch (_) {} }
      while (readerDisposers.length) {
        const d = readerDisposers.pop();
        try { d(); } catch (_) {}
      }
      document.getElementById('book-theme-popover')?.remove();
      document.getElementById('book-chapters-popover')?.remove();
      document.getElementById('book-dogear-popover')?.remove();
      document.getElementById('book-preview-unlock-bar')?.remove();
      document.querySelectorAll('.duburi-audio-dock--book').forEach(function (el) { el.remove(); });
      stageEl.innerHTML = '';
      stageEl.style.width = '';
      stageEl.style.height = '';
      const barReset = document.getElementById('book-float-bar');
      if (barReset) barReset.innerHTML = '';
      const stReset = document.getElementById('book-page-status');
      if (stReset) stReset.textContent = 'Front Cover';
      const lStk = document.getElementById('book-stack-left');
      const rStk = document.getElementById('book-stack-right');
      if (lStk) { lStk.style.width = '0px'; lStk.classList.add('is-empty'); }
      if (rStk) { rStk.style.width = '0px'; rStk.classList.remove('is-empty'); }
      if (!document.getElementById('book-loading-skeleton')) {
        const skNew = document.createElement('div');
        skNew.id = 'book-loading-skeleton';
        skNew.className = 'book-loading-skeleton';
        skNew.setAttribute('aria-hidden', 'true');
        skNew.innerHTML = '<span class="book-skel-line book-skel-line--title"></span><span class="book-skel-line"></span><span class="book-skel-line book-skel-line--med"></span><span class="book-skel-line"></span><span class="book-skel-line book-skel-line--short"></span><span class="book-skel-line"></span><span class="book-skel-line book-skel-line--med"></span><span class="book-skel-line book-skel-line--short"></span><span class="book-skel-line book-skel-line--foot"></span>';
        viewport.insertBefore(skNew, shellEl);
      }
    };

    function revealBookReader() {
      const sk = document.getElementById('book-loading-skeleton');
      document.body.classList.remove('is-book-loading');
      document.body.classList.add('is-book-ready');
      if (sk) {
        sk.classList.add('is-fading-out');
        setTimeout(function () {
          if (sk.parentNode) sk.remove();
        }, 210);
      }
    }

    // Wire Back / Return to Books buttons to close overlay (on index/library) or exit fullscreen (on book.html)
    onR(document, 'click', function (e) {
      const againEl = e.target.closest('[data-book-read-again]');
      if (againEl) {
        e.preventDefault();
        jumpToPhysicalPage(0);
        return;
      }
      const backEl = e.target.closest('a.book-back-btn, a.book-back-inner__btn');
      if (!backEl) return;
      if (isOverlayMode) {
        e.preventDefault();
        closeSamePageBookOverlay();
      } else if (document.fullscreenElement) {
        try { document.exitFullscreen().catch(function () {}); } catch (_) {}
      }
    });

    // Resolve slug from overrideSlug (overlay mode) or ?slug=... / /books/:slug (book.html fallback)
    let slug = String(overrideSlug || '').trim();
    if (!slug) {
      const params = new URLSearchParams(window.location.search);
      slug = params.get('slug') || '';
      if (!slug) {
        const m = window.location.pathname.match(/\/books\/([^/]+)\/?$/);
        if (m) slug = decodeURIComponent(m[1]);
      }
    }

    const loaded = await apiGetBook(slug || DUMMY_BOOK.slug, false);
    if (mySessionId !== activeReaderSessionId) return;
    if (!loaded || !loaded.book) {
      stageEl.innerHTML = '<div style="padding:2rem;text-align:center;"><h2>Book not found</h2><p><a href="library.html" class="book-back-inner__btn">Return to Books &rarr;</a></p></div>';
      revealBookReader();
      return;
    }

    const book = loaded.book;
    const readerSess = getActiveBookSession();
    if (readerSess && isPremiumBook(book) && typeof window.duburiEnsureAccessLoaded === 'function') {
      await window.duburiEnsureAccessLoaded();
      if (mySessionId !== activeReaderSessionId) return;
    }
    const bookAccess = checkBookReadAccess(book, readerSess);

    if (!bookAccess.allowed) {
      ['book-prev-btn', 'book-next-btn', 'book-float-bar', 'book-page-status', 'book-stack-left', 'book-stack-right'].forEach(function (elId) {
        const el = document.getElementById(elId);
        if (el) el.hidden = true;
      });
      const mobNav = document.querySelector('.book-mobile-nav');
      if (mobNav) mobNav.hidden = true;

      const returnBookUrl = 'book.html?slug=' + encodeURIComponent(book.slug);
      const signInHref = 'account.html?redirect=' + encodeURIComponent(returnBookUrl);
      const signUpHref = 'account.html?tab=signup&redirect=' + encodeURIComponent(returnBookUrl);
      const coverSrcGate = book.cover_url || DEFAULT_COVER;
      const cpGate = resolveCoverPrint(book);
      const bTitleGate = book.title_en || book.title_bn || 'Duburi Book';
      document.title = bTitleGate + ' — Duburi Books';

      revealBookReader();
      if (bookAccess.reason === 'premium_locked') {
        shellEl.classList.add('book-shell--gated');
        stageEl.innerHTML =
          '<div class="book-access-gate-card book-access-gate-card--only">' +
            '<div class="prem-badge-row" style="justify-content:center;margin-bottom:0.85rem;">' +
              '<span class="prem-badge">Premium Book</span>' +
              (book.price ? '<span class="prem-price">' + escHtml(book.price) + '</span>' : '') +
            '</div>' +
            '<h1 class="reader-access-gate__title">' + escHtml(bTitleGate) + '</h1>' +
            '<p class="reader-access-gate__desc">Unlock full-screen 3D reading, bookmarks, and chapter audio for this volume. Chat with us to ask questions or get payment details.</p>' +
            '<div class="reader-access-gate__actions">' +
              '<button type="button" class="btn btn--coral" data-get-access="1" data-item-type="book" data-item-id="' + escHtml(book.id) + '" data-item-title="' + escHtml(bTitleGate) + '" data-item-price="' + escHtml(formatBookPriceLabel(book)) + '" data-item-code="' + escHtml(book.product_code || '') + '" data-open-url="' + escHtml(returnBookUrl) + '">Get Access &rarr;</button>' +
              '<a href="library.html" class="btn btn--ghost-ocean">&larr; Return to Books</a>' +
            '</div>' +
          '</div>';
        return;
      }
      if (bookAccess.reason === 'private_restricted') {
        shellEl.classList.add('book-shell--gated');
        stageEl.innerHTML =
          '<div class="book-access-gate-card book-access-gate-card--only">' +
            '<div class="reader-access-gate__icon" aria-hidden="true">&#128274;</div>' +
            '<span class="reader-access-gate__kicker">Private Edition &middot; Restricted Access</span>' +
            '<h1 class="reader-access-gate__title">This book is private.</h1>' +
            '<p class="reader-access-gate__desc">This volume has been shared privately with selected members only. Your signed-in account (<strong>' + escHtml(readerSess.email) + '</strong>) does not currently have access.</p>' +
            '<div class="reader-access-gate__actions">' +
              '<a href="library.html" class="btn btn--ocean">&larr; Return to Books</a>' +
              '<a href="account.html" class="btn btn--ghost-ocean">Open My Dashboard</a>' +
            '</div>' +
          '</div>';
        return;
      }

      if (isPrivateBook(book)) {
        shellEl.classList.add('book-shell--gated');
        stageEl.innerHTML =
          '<div class="book-access-gate-card book-access-gate-card--only">' +
            '<div class="reader-access-gate__icon" aria-hidden="true">&#128274;</div>' +
            '<span class="reader-access-gate__kicker">Private Book &middot; Sign In Required</span>' +
            '<h1 class="reader-access-gate__title">Sign in to check access.</h1>' +
            '<p class="reader-access-gate__desc">This book is shared privately with invited Duburi readers. Sign in with your authorized account to open it.</p>' +
            '<div class="reader-access-gate__actions">' +
              '<a href="' + signInHref + '" class="btn btn--coral">Sign In &rarr;</a>' +
              '<a href="' + signUpHref + '" class="btn btn--ocean">Create Free Account</a>' +
            '</div>' +
          '</div>';
        return;
      }

      const coverPrintGateHtml = cpGate.hasText
        ? '<span class="book-3d__wash" aria-hidden="true"></span>' +
          '<div class="book-3d__print">' +
            '<div class="book-3d__print-top">' +
              '<span class="book-3d__imprint">DUBURI EDITIONS</span>' +
              '<span class="book-3d__rule" aria-hidden="true"></span>' +
            '</div>' +
            '<div class="book-3d__print-bottom">' +
              (cpGate.title ? '<h3 class="book-3d__title">' + escHtml(cpGate.title) + '</h3>' : '') +
              (cpGate.subtitle ? '<p class="book-3d__title-bn">' + escHtml(cpGate.subtitle) + '</p>' : '') +
              (cpGate.author ? '<div class="book-3d__author">' + escHtml(cpGate.author) + '</div>' : '') +
            '</div>' +
          '</div>'
        : '';

      shellEl.classList.add('book-shell--gated');
      stageEl.innerHTML =
        '<div class="book-access-gate-wrap">' +
          '<div class="book-access-gate-preview">' +
            '<div class="book-3d-stage">' +
              '<span class="book-3d-shadow" aria-hidden="true"></span>' +
              '<div class="book-3d">' +
                '<div class="book-3d__back-board" aria-hidden="true"></div>' +
                '<div class="book-3d__headband" aria-hidden="true"></div>' +
                '<div class="book-3d__pages-edge" aria-hidden="true"></div>' +
                '<div class="book-3d__cover' + (cpGate.hasText ? '' : ' book-3d__cover--clean') + '">' +
                  '<img class="book-3d__img" src="' + escHtml(coverSrcGate) + '" alt="' + escHtml(bTitleGate) + '">' +
                  coverPrintGateHtml +
                  '<span class="book-3d__spine" aria-hidden="true"></span>' +
                  '<span class="book-3d__sheen" aria-hidden="true"></span>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="book-access-gate-card">' +
            '<div class="reader-access-gate__icon" aria-hidden="true">&#128274;</div>' +
            '<span class="reader-access-gate__kicker">Duburi Books Sanctuary</span>' +
            '<h1 class="reader-access-gate__title">' + escHtml(bTitleGate) + '</h1>' +
            '<p class="reader-access-gate__desc">You are viewing the book preview. Create a free account or sign in to open this full-screen interactive book, flip pages, and save bookmarks.</p>' +
            '<div class="reader-access-gate__actions">' +
              '<a href="' + signInHref + '" class="btn btn--coral">Sign In to Read &rarr;</a>' +
              '<a href="' + signUpHref + '" class="btn btn--ocean">Create Free Account</a>' +
            '</div>' +
          '</div>' +
        '</div>';
      return;
    }

    const isPreviewMode = Boolean(bookAccess.preview || loaded.is_preview);
    const rawFlowChapters = Array.isArray(loaded.book_chapters)
      ? loaded.book_chapters.filter(c => c && (String(c.content_en || '').trim() || String(c.content_bn || '').trim() || String(c.title_en || '').trim() || String(c.title_bn || '').trim()))
      : [];
    const isFlowChapterBook = rawFlowChapters.length > 0;
    const rawLoadedPages = (!isFlowChapterBook && loaded.pages && loaded.pages.length) ? loaded.pages : (isFlowChapterBook ? [] : DUMMY_BOOK.pages);
    let fullBookTotalPages = Math.max(Number(loaded.total_pages) || 0, Number(book.page_count) || 0, rawLoadedPages.length);
    const configuredPreviewCount = Math.max(1, Math.min(500, parseInt(book.preview_pages, 10) || 2));
    let interiorPages = isFlowChapterBook
      ? []
      : (isPreviewMode ? rawLoadedPages.slice(0, Math.min(configuredPreviewCount, rawLoadedPages.length)) : rawLoadedPages);

    if (isPreviewMode) {
      let prevBanner = document.getElementById('book-preview-unlock-bar');
      if (!prevBanner) {
        prevBanner = document.createElement('div');
        prevBanner.id = 'book-preview-unlock-bar';
        prevBanner.className = 'book-preview-unlock-bar';
        readerHost.appendChild(prevBanner);
      }
      const bTitlePrev = book.title_en || book.title_bn || 'Duburi Book';
      prevBanner.innerHTML =
        '<span class="book-preview-unlock-bar__info">' +
          '<strong>Preview</strong>' +
          (isPremiumBook(book) ? (' &middot; <span class="book-preview-unlock-bar__price">' + escHtml(formatBookPriceLabel(book)) + '</span>') : '') +
        '</span>' +
        '<button type="button" class="book-preview-unlock-bar__btn" data-get-access="1" data-item-type="book" data-item-id="' + escHtml(book.id) + '" data-item-title="' + escHtml(bTitlePrev) + '" data-item-price="' + escHtml(formatBookPriceLabel(book)) + '" data-item-code="' + escHtml(book.product_code || '') + '" data-open-url="book.html?slug=' + escHtml(encodeURIComponent(book.slug)) + '">Unlock Full Book &rarr;</button>';
    }
    let bookTocChapters = isFlowChapterBook
      ? rawFlowChapters.map(function (c, i) {
          return {
            id: String(c.id || ('bch-' + (i + 1))),
            title: String(c.title_en || c.title_bn || ('Chapter ' + (i + 1))).trim(),
            title_en: String(c.title_en || '').trim(),
            title_bn: String(c.title_bn || '').trim(),
            start_page: 2
          };
        })
      : (Array.isArray(book.chapters) ? book.chapters : [])
          .filter(c => c && String(c.title || '').trim())
          .map(function (c, i) {
            return {
              id: String(c.id || ('chap-' + (i + 1))),
              title: String(c.title).trim(),
              start_page: Math.max(2, parseInt(c.start_page, 10) || 2)
            };
          });
    let hasChapters = bookTocChapters.length > 0;
    let pageOffset = hasChapters ? 1 : 0;
    let totalNumberedPages = interiorPages.length + pageOffset;
    let hasCompletionPage = !isPreviewMode && (isFlowChapterBook ? rawFlowChapters.length > 0 : interiorPages.length > 0);
    let totalPhysicalPages = totalNumberedPages + 2 + (isPreviewMode ? 1 : 0) + (hasCompletionPage ? 1 : 0);
    const explicitMode = String(book.language_mode || '').trim().toLowerCase();
    const pagesHaveEn = isFlowChapterBook
      ? rawFlowChapters.some(c => String(c.content_en || '').trim().length > 0)
      : interiorPages.some(p => p && p.page_type !== 'image' && String(p.content_en || '').trim().length > 0);
    const pagesHaveBn = isFlowChapterBook
      ? rawFlowChapters.some(c => String(c.content_bn || '').trim().length > 0)
      : interiorPages.some(p => p && p.page_type !== 'image' && String(p.content_bn || '').trim().length > 0);
    let hasEnglish = false;
    let hasBangla = false;
    if (explicitMode === 'bn') {
      hasEnglish = false;
      hasBangla = true;
    } else if (explicitMode === 'en') {
      hasEnglish = true;
      hasBangla = false;
    } else if (explicitMode === 'bilingual') {
      hasEnglish = true;
      hasBangla = true;
    } else if (pagesHaveEn || pagesHaveBn) {
      hasEnglish = pagesHaveEn;
      hasBangla = pagesHaveBn;
    } else {
      const tEnR = String(book.title_en || '').trim();
      const tBnR = String(book.title_bn || '').trim();
      const dupBn = Boolean(tEnR && tBnR && tEnR === tBnR && /[\u0980-\u09FF]/.test(tEnR));
      hasBangla = Boolean(tBnR) || /[\u0980-\u09FF]/.test(tEnR);
      hasEnglish = (Boolean(tEnR) && !dupBn && !/[\u0980-\u09FF]/.test(tEnR)) || !hasBangla;
    }
    const isBilingual = hasEnglish && hasBangla;

    const lastPageKey = 'duburi_book_lastpage_' + book.slug;
    const dogEarKey = 'duburi_book_dogears_' + book.slug;

    const prefs = getReaderPrefs();
    let activeLang = isBilingual
      ? (prefs.lang === 'bn' ? 'bn' : 'en')
      : (hasBangla && !hasEnglish ? 'bn' : 'en');

    function readDogEars() {
      try {
        const arr = JSON.parse(localStorage.getItem(dogEarKey) || '[]');
        return Array.isArray(arr)
          ? arr.map(n => parseInt(n, 10)).filter(n => Number.isFinite(n) && n >= 1 && n <= totalNumberedPages).sort((a, b) => a - b)
          : [];
      } catch (_) {
        return [];
      }
    }

    function saveDogEars(arr) {
      const clean = Array.from(new Set(arr)).sort((a, b) => a - b);
      try { localStorage.setItem(dogEarKey, JSON.stringify(clean)); } catch (_) {}
      return clean;
    }

    let dogEars = readDogEars();

    function getSavedLastPage() {
      try {
        const n = parseInt(localStorage.getItem(lastPageKey) || '0', 10);
        if (Number.isFinite(n) && n >= 0 && n < totalPhysicalPages) return n;
      } catch (_) {}
      return 0;
    }

    function saveLastPage(physPageIdx) {
      try { localStorage.setItem(lastPageKey, String(physPageIdx)); } catch (_) {}
    }

    const stackLeftEl = document.getElementById('book-stack-left');
    const stackRightEl = document.getElementById('book-stack-right');
    const statusEl = document.getElementById('book-page-status');
    const prevBtn = document.getElementById('book-prev-btn');
    const nextBtn = document.getElementById('book-next-btn');
    const mobPrevBtn = document.getElementById('book-mob-prev');
    const mobNextBtn = document.getElementById('book-mob-next');
    const mobPagePill = document.getElementById('book-mob-page-pill');

    // Dynamic Responsive Pagination Engine + Unified Physical Page List
    let allPages = [];
    let desktopLeaves = [];
    const flowImgAspectCache = {};
    let flowRepaginateTimer = null;
    let lastFlowPaginationSig = '';

    function parseChapterToFlowBlocks(ch, chIdx, lang) {
      const useBnCh = (lang === 'bn')
        ? (Boolean(String(ch.content_bn || '').trim()) || !String(ch.content_en || '').trim())
        : !String(ch.content_en || '').trim();
      const rawText = useBnCh ? String(ch.content_bn || '') : String(ch.content_en || '');
      const chTitle = (useBnCh && ch.title_bn) ? ch.title_bn : (ch.title_en || ch.title_bn || ('Chapter ' + (chIdx + 1)));
      const pCacheKey = [book.id || book.slug, ch.id || chIdx, useBnCh ? 'bn' : 'en', chTitle.length, rawText.length].join(':');
      if (BOOK_FLOW_PARSE_CACHE.has(pCacheKey)) {
        return BOOK_FLOW_PARSE_CACHE.get(pCacheKey);
      }

      const allLines = normalizeBookSpaces(rawText).split('\n');
      const footnoteMap = {};
      const keptLines = [];
      allLines.forEach(function (ln) {
        const fnM = ln.match(/^\[\^([A-Za-z0-9_-]{1,12})\]:\s*(.+)$/);
        if (fnM) footnoteMap[fnM[1]] = fnM[2].trim();
        else keptLines.push(ln);
      });

      const blocks = [];
      const rawParas = keptLines.join('\n').split(/\n{2,}/);
      const firstTrim = rawParas.length ? rawParas[0].trim() : '';
      if (chTitle && !firstTrim.startsWith('## ')) {
        blocks.push({ kind: 'heading', html: '<h2>' + formatBookInlineWithFootnotes(chTitle) + '</h2>', weight: chTitle.length + 20, fnIds: [] });
      }

      const extractFnIds = function (s) {
        const ids = [];
        String(s || '').replace(/\[\^([A-Za-z0-9_-]{1,12})\]/g, function (_, id) {
          if (footnoteMap[id] && !ids.includes(id)) ids.push(id);
          return '';
        });
        return ids;
      };

      rawParas.forEach(function (blk) {
        const t = blk.trim();
        if (!t) return;
        const imgTok = parseInlineBookImageToken(t);
        if (imgTok && isSafeBookImageUrl(imgTok.url)) {
          blocks.push({
            kind: 'image',
            url: imgTok.url,
            align: imgTok.align,
            size: imgTok.size,
            caption: imgTok.caption || '',
            weight: 180,
            fnIds: []
          });
          return;
        }
        if (t.startsWith('## ')) {
          blocks.push({ kind: 'heading', html: '<h2>' + formatBookInlineWithFootnotes(t.slice(3).trim()) + '</h2>', weight: t.length + 15, fnIds: extractFnIds(t) });
          return;
        }
        if (t.startsWith('### ')) {
          blocks.push({ kind: 'heading', html: '<h3 class="book-subhead">' + formatBookInlineWithFootnotes(t.slice(4).trim()) + '</h3>', weight: t.length + 10, fnIds: extractFnIds(t) });
          return;
        }
        if (t.startsWith('> ')) {
          const q = t.split('\n').map(l => l.replace(/^>\s?/, '')).join('<br>');
          blocks.push({ kind: 'quote', html: '<blockquote>' + formatBookInlineWithFootnotes(q) + '</blockquote>', weight: t.length, fnIds: extractFnIds(t) });
          return;
        }
        const rawLines = blk.replace(/^\n+|\n+$/g, '').split('\n').filter(l => l.trim().length > 0);
        if (rawLines.length >= 2 && rawLines[0].includes('|') && /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(rawLines[1].trim())) {
          blocks.push({ kind: 'table', html: renderBookTableBlock(rawLines), weight: t.length + 80, fnIds: extractFnIds(t) });
          return;
        }
        if (rawLines.length && rawLines.every(l => Boolean(parseBookListLine(l)))) {
          blocks.push({ kind: 'list', lines: rawLines, html: renderBookNestedList(rawLines), weight: t.length, fnIds: extractFnIds(t) });
          return;
        }
        if (rawLines.some(l => Boolean(parseBookListLine(l)))) {
          let listBuf = [];
          let paraBuf = [];
          const pushP = function () {
            if (paraBuf.length) {
              const pTxt = paraBuf.join('\n');
              blocks.push({ kind: 'para', raw: pTxt, html: '<p>' + formatBookInlineWithFootnotes(pTxt).replace(/\n/g, '<br>') + '</p>', weight: pTxt.length, fnIds: extractFnIds(pTxt) });
              paraBuf = [];
            }
          };
          const pushL = function () {
            if (listBuf.length) {
              blocks.push({ kind: 'list', lines: listBuf.slice(), html: renderBookNestedList(listBuf), weight: listBuf.join(' ').length, fnIds: extractFnIds(listBuf.join('\n')) });
              listBuf = [];
            }
          };
          rawLines.forEach(function (ln) {
            if (parseBookListLine(ln)) { pushP(); listBuf.push(ln); }
            else { pushL(); paraBuf.push(ln.trim()); }
          });
          pushP();
          pushL();
          return;
        }
        blocks.push({ kind: 'para', raw: t, html: '<p>' + formatBookInlineWithFootnotes(t).replace(/\n/g, '<br>') + '</p>', weight: t.length, fnIds: extractFnIds(t) });
      });

      const parsedOut = { chTitle: chTitle, useBn: useBnCh, blocks: blocks, footnoteMap: footnoteMap };
      if (BOOK_FLOW_PARSE_CACHE.size > 160) BOOK_FLOW_PARSE_CACHE.clear();
      BOOK_FLOW_PARSE_CACHE.set(pCacheKey, parsedOut);
      return parsedOut;
    }

    function measureFlowReadingBox(isBnMode) {
      const isDesk = !isNarrowViewport;
      const probePage = document.createElement('div');
      probePage.className = 'book-page book-page--interior';
      probePage.setAttribute('aria-hidden', 'true');
      probePage.style.cssText =
        'position:fixed;left:-99999px;top:0;visibility:hidden;pointer-events:none;z-index:-1;' +
        'width:' + singlePageW + 'px;height:' + singlePageH + 'px;';
      probePage.style.setProperty('--bp-scale', isDesk ? '1' : (singlePageW / CANON_PAGE_W).toFixed(4));
      probePage.innerHTML =
        '<div class="book-page__inner">' +
          '<div class="book-page__body' + (isBnMode ? ' is-lang-bn' : '') + '"></div>' +
          '<div class="book-page__footer"><span>1</span></div>' +
        '</div>';
      stageEl.appendChild(probePage);
      const bodyProbe = probePage.querySelector('.book-page__body');
      if (bodyProbe && book.formatting) applyBookFormattingVars(bodyProbe, book.formatting);
      const cs = bodyProbe ? window.getComputedStyle(bodyProbe) : null;
      const bodyW = Math.max(180, bodyProbe ? bodyProbe.clientWidth : (singlePageW - 44));
      const bodyH = Math.max(200, (bodyProbe ? bodyProbe.clientHeight : (singlePageH - 80)) - 6);
      const fontSizePx = cs ? (parseFloat(cs.fontSize) || 17) : 17;
      const lineHPx = cs ? (parseFloat(cs.lineHeight) || fontSizePx * 1.72) : fontSizePx * 1.72;
      probePage.remove();
      return { bodyW: bodyW, bodyH: bodyH, fontSizePx: fontSizePx, lineHPx: lineHPx };
    }

    function paginateFlowChapters(lang) {
      const isBnMode = lang === 'bn';
      const boxMetrics = measureFlowReadingBox(isBnMode);
      const availW = boxMetrics.bodyW;
      const availH = boxMetrics.bodyH;
      const maxImgH = Math.max(120, Math.floor(availH * 0.50));
      const minSplitLinesH = Math.round(boxMetrics.lineHPx * 2.8);

      const measureHost = document.createElement('div');
      measureHost.className = 'book-page book-page--interior';
      measureHost.setAttribute('aria-hidden', 'true');
      measureHost.style.cssText =
        'position:fixed;left:-99999px;top:0;visibility:hidden;pointer-events:none;z-index:-1;' +
        'width:' + singlePageW + 'px;height:auto;';
      measureHost.style.setProperty('--bp-scale', isNarrowViewport ? (singlePageW / CANON_PAGE_W).toFixed(4) : '1');
      measureHost.innerHTML =
        '<div class="book-page__inner" style="height:auto!important;padding-top:0!important;padding-bottom:0!important;">' +
          '<div class="book-page__body' + (isBnMode ? ' is-lang-bn' : '') + '" style="width:' + availW + 'px;flex:none;overflow:visible!important;height:auto!important;"></div>' +
        '</div>';
      stageEl.appendChild(measureHost);
      const mBody = measureHost.querySelector('.book-page__body');
      if (book.formatting) applyBookFormattingVars(mBody, book.formatting);

      const renderBlockHtmlForMeasure = function (blk, isLive) {
        if (blk.kind === 'image') {
          const pctW = Math.min(100, Math.max(30, Number(blk.size) || 100));
          const targetW = Math.round(availW * (pctW / 100));
          const knownAspect = flowImgAspectCache[blk.url];
          const estH = Math.min(maxImgH, Math.max(84, Math.round(targetW * (knownAspect || 0.62))));
          if (isLive) {
            return (
              '<figure class="book-inline-figure book-inline-figure--' + escHtml(blk.align) + '" style="width:' + pctW + '%;">' +
                '<img data-lazy-src="' + escHtml(blk.url) + '" data-flow-img-url="' + escHtml(blk.url) + '" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" style="max-height:' + maxImgH + 'px;" decoding="async" draggable="false" alt="' + escHtml(blk.caption || 'Book illustration') + '">' +
                (blk.caption ? '<figcaption>' + escHtml(blk.caption) + '</figcaption>' : '') +
              '</figure>'
            );
          }
          return (
            '<figure class="book-inline-figure book-inline-figure--' + escHtml(blk.align) + '" style="width:' + pctW + '%;">' +
              '<div style="width:' + targetW + 'px;max-width:100%;height:' + estH + 'px;margin:0 auto;"></div>' +
              (blk.caption ? '<figcaption>' + escHtml(blk.caption) + '</figcaption>' : '') +
            '</figure>'
          );
        }
        return blk.html || '';
      };

      const buildFootnoteHtml = function (fnIds, fnMap) {
        if (!fnIds.length) return '';
        return (
          '<aside class="book-footnotes" aria-label="Footnotes">' +
            fnIds.map(function (id) {
              return '<div class="book-footnote-item"><span class="book-footnote-num">[' + escHtml(id) + ']</span><span>' + formatInlineBookText(fnMap[id] || '') + '</span></div>';
            }).join('') +
          '</aside>'
        );
      };

      const measureItemsHeight = function (items, fnMap) {
        const fnIds = [];
        const parts = items.map(function (it) {
          if (Array.isArray(it.fnIds)) {
            it.fnIds.forEach(function (fid) { if (!fnIds.includes(fid)) fnIds.push(fid); });
          }
          return renderBlockHtmlForMeasure(it, false);
        });
        mBody.innerHTML = parts.join('\n') + buildFootnoteHtml(fnIds, fnMap);
        return mBody.scrollHeight || 0;
      };

      const renderLiveItemsHtml = function (items, fnMap) {
        const fnIds = [];
        const parts = items.map(function (it) {
          if (Array.isArray(it.fnIds)) {
            it.fnIds.forEach(function (fid) { if (!fnIds.includes(fid)) fnIds.push(fid); });
          }
          return renderBlockHtmlForMeasure(it, true);
        });
        return parts.join('\n') + buildFootnoteHtml(fnIds, fnMap);
      };

      const splitParaToFit = function (rawPara, curItems, fnMap, fnIdsAll) {
        const tokens = rawPara.split(/(\s+)/);
        if (tokens.length < 4) return null;
        let lo = 1;
        let hi = tokens.length - 1;
        let best = 0;
        for (let step = 0; step < 12 && lo <= hi; step++) {
          const mid = (lo + hi) >> 1;
          const headTxt = tokens.slice(0, mid).join('').trim();
          if (!headTxt) { lo = mid + 1; continue; }
          const candBlock = { kind: 'para', raw: headTxt, html: '<p>' + formatBookInlineWithFootnotes(headTxt).replace(/\n/g, '<br>') + '</p>', fnIds: fnIdsAll };
          if (measureItemsHeight(curItems.concat([candBlock]), fnMap) <= availH) {
            best = mid;
            lo = mid + 1;
          } else {
            hi = mid - 1;
          }
        }
        if (best <= 0) return null;
        let chosen = best;
        for (let k = best; k >= Math.max(2, best - 18); k--) {
          const tk = tokens[k - 1] || '';
          if (/[।.!?]["”’')\]]*$/.test(tk.trim())) {
            const headCand = tokens.slice(0, k).join('').trim();
            if (headCand.length >= rawPara.length * 0.30) { chosen = k; break; }
          }
        }
        const headStr = tokens.slice(0, chosen).join('').trim();
        const tailStr = tokens.slice(chosen).join('').trim();
        if (!headStr || !tailStr || headStr.length < 40) return null;
        return { head: headStr, tail: tailStr };
      };

      const paginated = [];
      const computedToc = [];
      const showToc = rawFlowChapters.length > 0;
      const offsetPg = showToc ? 1 : 0;

      rawFlowChapters.forEach(function (ch, chIdx) {
        const parsed = parseChapterToFlowBlocks(ch, chIdx, lang);
        const totalWeight = Math.max(1, parsed.blocks.reduce(function (s, b) { return s + (b.weight || 40); }, 0));
        const chStartPage = paginated.length + 1 + offsetPg;
        computedToc.push({
          id: String(ch.id || ('bch-' + (chIdx + 1))),
          title: parsed.chTitle,
          title_en: String(ch.title_en || '').trim(),
          title_bn: String(ch.title_bn || '').trim(),
          start_page: chStartPage,
          audio_url: String(ch.audio_url || '').trim()
        });

        let curItems = [];
        let curStartWeight = 0;
        const queue = parsed.blocks.slice();

        const flushPage = function () {
          if (!curItems.length) return;
          const pageWgt = curItems.reduce(function (s, b) { return s + (b.weight || 30); }, 0);
          const sFrac = Math.min(1, curStartWeight / totalWeight);
          const eFrac = Math.min(1, (curStartWeight + pageWgt) / totalWeight);
          paginated.push({
            page_type: 'text',
            isFlowPage: true,
            renderedHtml: renderLiveItemsHtml(curItems, parsed.footnoteMap),
            useBn: parsed.useBn,
            chapter_id: String(ch.id || ('bch-' + (chIdx + 1))),
            chapter_idx: chIdx,
            anchor_frac: (sFrac + eFrac) * 0.5,
            start_frac: sFrac,
            end_frac: eFrac,
            audio_url: ''
          });
          curStartWeight = Math.min(totalWeight, curStartWeight + pageWgt);
          curItems = [];
        };

        let safetyGuard = 0;
        while (queue.length && safetyGuard++ < 1200) {
          const blk = queue.shift();
          const testItems = curItems.concat([blk]);
          const hAfter = measureItemsHeight(testItems, parsed.footnoteMap);

          if (hAfter <= availH) {
            if (blk.kind === 'heading' && curItems.length > 0 && queue.length > 0) {
              const nextPeek = queue[0];
              const hWithNext = measureItemsHeight(testItems.concat([nextPeek]), parsed.footnoteMap);
              if (hWithNext > availH && measureItemsHeight(curItems, parsed.footnoteMap) >= availH * 0.35) {
                flushPage();
                curItems.push(blk);
                continue;
              }
            }
            curItems.push(blk);
            continue;
          }

          if (blk.kind === 'image' && curItems.length >= 2) {
            const prevBlk = curItems[curItems.length - 1];
            if (prevBlk && prevBlk.kind === 'para' && String(prevBlk.raw || '').length <= 420) {
              const withoutPrev = curItems.slice(0, -1);
              const hWithoutPrev = measureItemsHeight(withoutPrev, parsed.footnoteMap);
              const hPairTogether = measureItemsHeight([prevBlk, blk], parsed.footnoteMap);
              if (hWithoutPrev >= availH * 0.42 && hPairTogether <= availH) {
                curItems = withoutPrev;
                flushPage();
                curItems = [prevBlk, blk];
                continue;
              }
            }
          }

          if (blk.kind === 'para') {
            const curH = curItems.length ? measureItemsHeight(curItems, parsed.footnoteMap) : 0;
            if (availH - curH >= minSplitLinesH || curItems.length === 0) {
              const split = splitParaToFit(blk.raw || '', curItems, parsed.footnoteMap, blk.fnIds || []);
              if (split) {
                const headW = Math.max(10, Math.round((blk.weight || 40) * (split.head.length / Math.max(1, (blk.raw || '').length))));
                curItems.push({ kind: 'para', raw: split.head, html: '<p>' + formatBookInlineWithFootnotes(split.head).replace(/\n/g, '<br>') + '</p>', weight: headW, fnIds: [] });
                flushPage();
                queue.unshift({ kind: 'para', raw: split.tail, html: '<p>' + formatBookInlineWithFootnotes(split.tail).replace(/\n/g, '<br>') + '</p>', weight: Math.max(10, (blk.weight || 40) - headW), fnIds: blk.fnIds || [] });
                continue;
              }
            }
          }

          if (blk.kind === 'list' && Array.isArray(blk.lines) && blk.lines.length >= 3) {
            let cutIdx = 0;
            for (let li = 1; li < blk.lines.length; li++) {
              const cand = { kind: 'list', lines: blk.lines.slice(0, li), html: renderBookNestedList(blk.lines.slice(0, li)), fnIds: [] };
              if (measureItemsHeight(curItems.concat([cand]), parsed.footnoteMap) <= availH) cutIdx = li;
              else break;
            }
            if (cutIdx >= 1) {
              const headL = blk.lines.slice(0, cutIdx);
              const tailL = blk.lines.slice(cutIdx);
              curItems.push({ kind: 'list', lines: headL, html: renderBookNestedList(headL), weight: Math.round((blk.weight || 40) * (cutIdx / blk.lines.length)), fnIds: [] });
              flushPage();
              queue.unshift({ kind: 'list', lines: tailL, html: renderBookNestedList(tailL), weight: Math.max(10, Math.round((blk.weight || 40) * (tailL.length / blk.lines.length))), fnIds: blk.fnIds || [] });
              continue;
            }
          }

          if (curItems.length > 0) {
            flushPage();
            queue.unshift(blk);
          } else {
            curItems.push(blk);
            flushPage();
          }
        }
        flushPage();
      });

      measureHost.remove();
      return { pages: paginated, toc: computedToc };
    }

    function buildDesktopLeaves() {
      const padded = allPages.slice();
      if (padded.length % 2 === 1) {
        padded.splice(padded.length - 1, 0, { type: 'endpaper', physIdx: totalNumberedPages });
      }
      const leaves = [];
      for (let i = 0; i < padded.length; i += 2) {
        leaves.push({
          leafIdx: leaves.length,
          front: padded[i],
          back: padded[i + 1]
        });
      }
      return leaves;
    }

    function rebuildAllPagesAndLeaves() {
      hasChapters = bookTocChapters.length > 0;
      pageOffset = hasChapters ? 1 : 0;
      totalNumberedPages = interiorPages.length + pageOffset;
      hasCompletionPage = !isPreviewMode && interiorPages.length > 0;
      totalPhysicalPages = totalNumberedPages + 2 + (isPreviewMode ? 1 : 0) + (hasCompletionPage ? 1 : 0);

      allPages = [{ type: 'cover-front', physIdx: 0 }];
      if (hasChapters) {
        allPages.push({
          type: 'toc',
          physIdx: 1,
          pageNumber: 1,
          chapters: bookTocChapters
        });
      }
      interiorPages.forEach(function (pg, i) {
        const pNum = i + 1 + pageOffset;
        allPages.push({
          type: 'interior',
          physIdx: pNum,
          pageNumber: pNum,
          page_type: pg.page_type === 'image' ? 'image' : 'text',
          isFlowPage: Boolean(pg.isFlowPage),
          renderedHtml: pg.renderedHtml || '',
          useBn: Boolean(pg.useBn),
          chapter_idx: pg.chapter_idx,
          anchor_frac: pg.anchor_frac,
          start_frac: pg.start_frac,
          end_frac: pg.end_frac,
          content_en: pg.content_en || '',
          content_bn: pg.content_bn || '',
          full_image_url: pg.full_image_url || '',
          full_image_fit: pg.full_image_fit === 'contain' ? 'contain' : 'cover',
          full_image_scale: Number(pg.full_image_scale) || 100,
          chapter_id: pg.chapter_id || '',
          audio_url: pg.audio_url || ''
        });
      });
      if (isPreviewMode) {
        allPages.push({
          type: 'preview-lock',
          physIdx: totalNumberedPages + 1,
          pageNumber: totalNumberedPages + 1
        });
        allPages.push({ type: 'cover-back', physIdx: totalNumberedPages + 2 });
      } else if (hasCompletionPage) {
        allPages.push({
          type: 'book-complete',
          physIdx: totalNumberedPages + 1,
          pageNumber: totalNumberedPages + 1
        });
        allPages.push({ type: 'cover-back', physIdx: totalNumberedPages + 2 });
      } else {
        allPages.push({ type: 'cover-back', physIdx: totalNumberedPages + 1 });
      }
      desktopLeaves = buildDesktopLeaves();
    }

    function captureCurrentFlowAnchor() {
      const phys = positionToPhys(currentPos, isMobile);
      const pg = allPages[phys];
      if (!pg || pg.type === 'cover-front') return { kind: 'cover-front' };
      if (pg.type === 'toc') return { kind: 'toc' };
      if (pg.type === 'book-complete') return { kind: 'book-complete' };
      if (pg.type === 'preview-lock') return { kind: 'preview-lock' };
      if (pg.type === 'cover-back') return { kind: 'cover-back' };
      if (pg.isFlowPage && typeof pg.chapter_idx === 'number') {
        return { kind: 'flow', chIdx: pg.chapter_idx, frac: Number(pg.start_frac) || 0 };
      }
      return { kind: 'phys', phys: phys };
    }

    function resolvePhysForFlowAnchor(anchor) {
      if (!anchor || anchor.kind === 'cover-front') return 0;
      if (anchor.kind === 'toc') return hasChapters ? 1 : 0;
      if (anchor.kind === 'book-complete' || anchor.kind === 'preview-lock') {
        const idx = allPages.findIndex(p => p.type === anchor.kind);
        return idx >= 0 ? idx : Math.max(0, allPages.length - 2);
      }
      if (anchor.kind === 'cover-back') return Math.max(0, allPages.length - 1);
      if (anchor.kind === 'flow') {
        let bestIdx = -1;
        let bestDist = Infinity;
        allPages.forEach(function (p, i) {
          if (p.type === 'interior' && p.chapter_idx === anchor.chIdx) {
            const d = Math.abs((Number(p.start_frac) || 0) - (Number(anchor.frac) || 0));
            if (d < bestDist) { bestDist = d; bestIdx = i; }
          }
        });
        if (bestIdx >= 0) return bestIdx;
      }
      return Math.min(Math.max(0, Number(anchor.phys) || 0), Math.max(0, allPages.length - 1));
    }

    function refreshChaptersPopoverList() {
      const chListEl = document.getElementById('book-chapters-popover-list');
      if (!chListEl) return;
      chListEl.innerHTML =
        '<button type="button" class="rf-dogear-item rf-chapter-item" data-jump-chapter-page="1">' +
          '<span>' + (activeLang === 'bn' ? 'সূচিপত্র' : 'Table of Contents') + '</span><strong>' + (activeLang === 'bn' ? ('পৃষ্ঠা ' + toBnDigits(1)) : 'Page 1') + '</strong>' +
        '</button>' +
        bookTocChapters.map(function (ch, idx) {
          const pLbl = activeLang === 'bn' ? ('পৃষ্ঠা ' + toBnDigits(ch.start_page)) : ('Page ' + ch.start_page);
          return (
            '<button type="button" class="rf-dogear-item rf-chapter-item" data-jump-chapter-page="' + ch.start_page + '">' +
              '<span>' + (idx + 1) + '. ' + escHtml(ch.title) + '</span>' +
              '<strong>' + pLbl + '</strong>' +
            '</button>'
          );
        }).join('');
    }

    function runFlowRepagination(preserveAnchor, forceRun) {
      if (!isFlowChapterBook) return false;
      const sig = [singlePageW, singlePageH, isNarrowViewport ? 1 : 0, desktopSinglePage ? 1 : 0, prefs.size, activeLang, Object.keys(flowImgAspectCache).length].join('|');
      if (!forceRun && sig === lastFlowPaginationSig) return false;
      const anchor = preserveAnchor ? captureCurrentFlowAnchor() : null;
      lastFlowPaginationSig = sig;

      const pageCacheKey = [book.id || book.slug, sig, isPreviewMode ? configuredPreviewCount : 'full', rawFlowChapters.length].join('::');
      let res = BOOK_FLOW_PAGE_CACHE.get(pageCacheKey);
      if (!res) {
        res = paginateFlowChapters(activeLang);
        if (BOOK_FLOW_PAGE_CACHE.size > 24) BOOK_FLOW_PAGE_CACHE.clear();
        BOOK_FLOW_PAGE_CACHE.set(pageCacheKey, res);
      }
      const rawPaginated = res.pages.length ? res.pages : [{ page_type: 'text', isFlowPage: true, renderedHtml: '<p></p>', useBn: activeLang === 'bn', chapter_idx: 0, start_frac: 0, end_frac: 1, anchor_frac: 0 }];
      fullBookTotalPages = Math.max(rawPaginated.length, Number(loaded.total_pages) || 0);
      interiorPages = isPreviewMode ? rawPaginated.slice(0, Math.min(configuredPreviewCount, rawPaginated.length)) : rawPaginated;
      bookTocChapters = res.toc.filter(function (c) {
        return !isPreviewMode || c.start_page <= (interiorPages.length + 1);
      });

      rebuildAllPagesAndLeaves();

      if (typeof syncFlowAudioTrackPages === 'function') {
        syncFlowAudioTrackPages(bookTocChapters);
      }

      if (anchor) {
        const targetPhys = resolvePhysForFlowAnchor(anchor);
        currentPos = physToPosition(targetPhys, isMobile);
      } else {
        currentPos = physToPosition(Math.min(getSavedLastPage(), Math.max(0, totalPhysicalPages - 1)), isMobile);
      }

      refreshChaptersPopoverList();
      return true;
    }

    function scheduleFlowRepagination(delayMs) {
      if (!isFlowChapterBook) return;
      clearTimeout(flowRepaginateTimer);
      flowRepaginateTimer = setTimeout(function () {
        if (mySessionId !== activeReaderSessionId) return;
        finalizePendingTurnIfNeeded();
        if (runFlowRepagination(true, true)) {
          mountPersistentDeck();
        }
      }, delayMs || 90);
    }

    if (!isFlowChapterBook) {
      rebuildAllPagesAndLeaves();
    }

    function maxPositionForMode(mobileMode) {
      return mobileMode ? (allPages.length - 1) : desktopLeaves.length;
    }

    function physToPosition(physIdx, mobileMode) {
      const maxPos = maxPositionForMode(mobileMode);
      if (mobileMode) return Math.min(Math.max(0, physIdx), maxPos);
      if (physIdx <= 0) return 0;
      if (physIdx >= totalPhysicalPages - 1) return maxPos;
      return Math.min(maxPos - 1, Math.floor((physIdx - 1) / 2) + 1);
    }

    function positionToPhys(pos, mobileMode) {
      if (mobileMode) {
        const p = allPages[pos];
        return p ? p.physIdx : 0;
      }
      if (pos <= 0) return 0;
      if (pos >= desktopLeaves.length) return totalPhysicalPages - 1;
      const leftPg = desktopLeaves[pos - 1].back;
      return leftPg ? leftPg.physIdx : 0;
    }

    let isNarrowViewport = window.innerWidth < 860;
    let desktopSinglePage = Boolean(prefs.singlePage);
    let isMobile = isNarrowViewport || desktopSinglePage;
    let currentPos = physToPosition(getSavedLastPage(), isMobile);
    let singlePageW = 360;
    let singlePageH = 560;

    // Persistent DOM Node Pools (NEVER Destroyed During Any Drag or Swipe!)
    let mobileSheetEls = [];
    let desktopLeafEls = [];
    let hoverPeelRight = null;
    let hoverPeelLeft = null;

    function getBookTitle() {
      return (activeLang === 'bn' && book.title_bn) ? book.title_bn : (book.title_en || book.title_bn);
    }

    function getBookAuthor() {
      return (activeLang === 'bn' && book.author_bn) ? book.author_bn : (book.author_en || 'Duburi');
    }

    function renderSinglePageHtml(pageObj, sideCls) {
      if (!pageObj) return '';
      const coverSrc = book.cover_url || DEFAULT_COVER;
      const bTitle = getBookTitle();
      const bAuthor = getBookAuthor();
      const isBn = activeLang === 'bn';
      const sideClass = sideCls ? (' ' + sideCls) : '';

      if (pageObj.type === 'cover-front') {
        if (true) {
          // Clean Image-Only Book Cover (Zero Writing / Zero Imprint / Zero Dark Wash!)
          return (
            '<div class="book-page book-page--cover book-page--cover-clean' + sideClass + '">' +
              '<div class="book-cover-inner book-cover-inner--clean">' +
                '<img class="book-cover-inner__bg" src="' + escHtml(coverSrc) + '" alt="' + escHtml(bTitle) + '" draggable="false">' +
                '<span class="book-cover-inner__spine" aria-hidden="true"></span>' +
                '<span class="book-cover-inner__sheen" aria-hidden="true"></span>' +
              '</div>' +
            '</div>'
          );
        }
        const coverTitleShow = (isBn && cp.subtitle) ? cp.subtitle : (cp.title || cp.subtitle);
        const coverAuthorShow = (isBn && book.author_bn && cp.author === (book.author_en || '')) ? book.author_bn : cp.author;
        return (
          '<div class="book-page book-page--cover' + sideClass + '">' +
            '<div class="book-cover-inner">' +
              '<img class="book-cover-inner__bg" src="' + escHtml(coverSrc) + '" alt="" draggable="false">' +
              '<span class="book-cover-inner__wash" aria-hidden="true"></span>' +
              '<span class="book-cover-inner__spine" aria-hidden="true"></span>' +
              '<div class="book-cover-inner__top">' +
                '<span class="book-cover-inner__kicker">DUBURI EDITIONS</span>' +
                '<span class="book-3d__rule" style="display:block;" aria-hidden="true"></span>' +
              '</div>' +
              '<div class="book-cover-inner__bottom">' +
                (coverTitleShow ? '<h1 class="book-cover-inner__title" data-cover-title>' + escHtml(coverTitleShow) + '</h1>' : '') +
                (coverAuthorShow ? '<div class="book-cover-inner__author" data-cover-author>' + escHtml(coverAuthorShow) + '</div>' : '') +
                '<div class="book-cover-inner__hint" data-cover-hint>' + (isBn ? 'খুলতে বাম দিকে টানুন &rarr;' : 'Slide left to open &rarr;') + '</div>' +
              '</div>' +
              '<span class="book-cover-inner__sheen" aria-hidden="true"></span>' +
            '</div>' +
          '</div>'
        );
      }

      if (pageObj.type === 'cover-back') {
        const customBackSrc = (book.back_cover_url && isSafeBookImageUrl(book.back_cover_url)) ? book.back_cover_url : '';
        if (customBackSrc) {
          return (
            '<div class="book-page book-page--cover book-page--cover-clean book-page--back-img' + sideClass + '">' +
              '<div class="book-cover-inner book-cover-inner--clean">' +
                '<img class="book-cover-inner__bg" src="' + escHtml(customBackSrc) + '" alt="' + escHtml(bTitle) + ' — Back Cover" draggable="false">' +
                '<span class="book-cover-inner__sheen" aria-hidden="true"></span>' +
                '<a href="library.html" class="book-back-inner__btn book-back-inner__btn--float">&larr; Return to Books</a>' +
              '</div>' +
            '</div>'
          );
        }
        return (
          '<div class="book-page book-page--cover' + sideClass + '">' +
            '<div class="book-back-inner">' +
              '<span class="book-back-inner__emblem" aria-hidden="true">' + DUBURI_EMBLEM_SVG + '</span>' +
              '<p class="book-back-inner__motto">From the surface to the depth.</p>' +
              '<p class="book-back-inner__note" data-back-note>' + escHtml(bTitle) + ' &mdash; ' + escHtml(bAuthor) + '. Published by Duburi (duburi.org).</p>' +
              '<a href="library.html" class="book-back-inner__btn">&larr; Return to Books</a>' +
            '</div>' +
          '</div>'
        );
      }

      if (pageObj.type === 'toc') {
        const chs = Array.isArray(pageObj.chapters) ? pageObj.chapters : [];
        const tocHeading = isBn ? 'অধ্যায়সমূহ' : 'Chapters';
        const tocKicker = isBn ? 'সূচিপত্র' : 'Table of Contents';
        const numLabel = isBn ? toBnDigits(1) : '1';
        return (
          '<div class="book-page book-page--interior book-page--toc' + sideClass + '" data-interior-page="1">' +
            '<div class="book-page__inner">' +
              '<div class="book-page__body book-toc-body' + (isBn ? ' is-lang-bn' : '') + '">' +
                '<div class="book-toc-head">' +
                  '<span class="book-toc-kicker">' + escHtml(tocKicker) + '</span>' +
                  '<h2 class="book-toc-title">' + escHtml(tocHeading) + '</h2>' +
                '</div>' +
                '<nav class="book-toc-list" aria-label="Book chapters">' +
                  chs.map(function (ch, idx) {
                    const numTxt = isBn ? toBnDigits(idx + 1) : String(idx + 1);
                    const pgTxt = isBn ? ('পৃষ্ঠা ' + toBnDigits(ch.start_page)) : ('Page ' + ch.start_page);
                    return (
                      '<button type="button" class="book-toc-row" data-jump-chapter-page="' + ch.start_page + '" aria-label="Jump to ' + escHtml(ch.title) + ', Page ' + ch.start_page + '">' +
                        '<span class="book-toc-row__num">' + escHtml(numTxt) + '.</span>' +
                        '<span class="book-toc-row__title">' + escHtml(ch.title) + '</span>' +
                        '<span class="book-toc-row__dots" aria-hidden="true"></span>' +
                        '<span class="book-toc-row__page">' + escHtml(pgTxt) + '</span>' +
                      '</button>'
                    );
                  }).join('') +
                '</nav>' +
              '</div>' +
              '<div class="book-page__footer">' +
                '<span>' + escHtml(numLabel) + '</span>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }

      if (pageObj.type === 'preview-lock') {
        const bTitleL = book.title_en || book.title_bn || 'Duburi Book';
        return (
          '<div class="book-page book-page--interior book-page--unlock' + sideClass + '">' +
            '<div class="book-page__inner book-unlock-page">' +
              '<span class="prem-badge">Preview Complete</span>' +
              '<h2 class="book-unlock-page__title">' + escHtml(bTitleL) + '</h2>' +
              (isPremiumBook(book) ? '<div class="book-unlock-page__price">' + escHtml(formatBookPriceLabel(book)) + '</div>' : '') +
              '<p class="book-unlock-page__desc">You have reached the end of the free preview (' + interiorPages.length + ' of ' + fullBookTotalPages + ' pages). Unlock the full volume to read every page, jump chapters, and listen to audio.</p>' +
              '<button type="button" class="btn btn--coral book-unlock-page__cta" data-get-access="1" data-item-type="book" data-item-id="' + escHtml(book.id) + '" data-item-title="' + escHtml(bTitleL) + '" data-item-price="' + escHtml(formatBookPriceLabel(book)) + '" data-item-code="' + escHtml(book.product_code || '') + '" data-open-url="book.html?slug=' + escHtml(encodeURIComponent(book.slug)) + '">Unlock Full Book &rarr;</button>' +
              '<span class="get-access-helper" style="margin-top:0.35rem;">Chat with us to ask questions or get payment details</span>' +
            '</div>' +
          '</div>'
        );
      }

      if (pageObj.type === 'book-complete') {
        const isBnDone = activeLang === 'bn';
        const doneKicker = isBnDone ? 'সমাপ্তি' : 'Volume Completed';
        const doneTitle = isBnDone ? 'মাশাআল্লাহ — আপনি বইটি সম্পূর্ণ পড়েছেন।' : 'Well done — you have finished this book.';
        const doneDesc = isBnDone
          ? 'আশা করি এই পৃষ্ঠাগুলোর ভাবনা ও শিক্ষা আপনার হৃদয়ে স্থির হয়ে থাকবে এবং আগামীর পথচলায় আলো দেখাবে।'
          : 'May the reflections in these pages stay quietly with you and illuminate the days ahead.';
        const doneBackTxt = isBnDone ? 'বইয়ের তালিকায় ফিরুন' : 'Return to Books';
        const doneAgainTxt = isBnDone ? 'আবার পড়ুন' : 'Read Again';
        return (
          '<div class="book-page book-page--interior book-page--complete' + sideClass + '">' +
            '<div class="book-page__inner book-complete-page' + (isBnDone ? ' is-lang-bn' : '') + '">' +
              '<span class="book-complete-page__mark" aria-hidden="true">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>' +
              '</span>' +
              '<span class="book-complete-page__kicker" data-done-kicker>' + doneKicker + '</span>' +
              '<h2 class="book-complete-page__title" data-done-title>' + doneTitle + '</h2>' +
              '<p class="book-complete-page__book-name">' + escHtml(bTitle) + '</p>' +
              '<p class="book-complete-page__desc" data-done-desc>' + doneDesc + '</p>' +
              '<div class="book-complete-page__actions">' +
                '<a href="library.html" class="book-back-inner__btn book-complete-btn book-complete-btn--primary" data-done-back>&larr; ' + doneBackTxt + '</a>' +
                '<button type="button" class="book-complete-btn book-complete-btn--ghost" data-book-read-again>' + doneAgainTxt + '</button>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }

      if (pageObj.type === 'endpaper') {
        return (
          '<div class="book-page book-page--interior' + sideClass + '">' +
            '<div class="book-endpaper" aria-hidden="true">' + DUBURI_EMBLEM_SVG + '</div>' +
          '</div>'
        );
      }

      const pNum = pageObj.pageNumber;
      const folded = dogEars.includes(pNum);

      // FULL-PAGE MANGA / DIGITAL ILLUSTRATION PAGE (Image ONLY — No Text!)
      if (pageObj.page_type === 'image' && isSafeBookImageUrl(pageObj.full_image_url)) {
        const fitCls = pageObj.full_image_fit === 'contain' ? 'is-contain' : 'is-cover';
        const sc = Math.min(100, Math.max(40, Number(pageObj.full_image_scale) || 100));
        return (
          '<div class="book-page book-page--interior book-page--full-image' + sideClass + '" data-interior-page="' + pNum + '">' +
            '<button type="button" class="book-dogear-btn' + (folded ? ' is-folded' : '') + '" data-dogear-page="' + pNum + '" aria-pressed="' + folded + '" aria-label="Fold dog-ear bookmark on page ' + pNum + '" title="' + (folded ? 'Remove dog-ear' : 'Fold corner to bookmark page') + '"></button>' +
            '<div class="book-full-img-stage">' +
              '<img class="book-full-img ' + fitCls + '" data-lazy-src="' + escHtml(pageObj.full_image_url) + '" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" decoding="async" style="width:' + sc + '%;height:' + sc + '%;" draggable="false" alt="Page ' + pNum + ' illustration">' +
            '</div>' +
          '</div>'
        );
      }

      const useBn = pageObj.isFlowPage ? Boolean(pageObj.useBn) : (isBn && pageObj.content_bn && pageObj.content_bn.trim().length > 0);
      const rawContent = useBn ? pageObj.content_bn : (pageObj.content_en || pageObj.content_bn || '');
      const pageInnerHtml = pageObj.isFlowPage ? (pageObj.renderedHtml || '') : renderBookPageMarkdown(rawContent);
      const numLabel = useBn ? toBnDigits(pNum) : String(pNum);

      return (
        '<div class="book-page book-page--interior' + sideClass + '" data-interior-page="' + pNum + '">' +
          '<button type="button" class="book-dogear-btn' + (folded ? ' is-folded' : '') + '" data-dogear-page="' + pNum + '" aria-pressed="' + folded + '" aria-label="Fold dog-ear bookmark on page ' + pNum + '" title="' + (folded ? 'Remove dog-ear' : 'Fold corner to bookmark page') + '"></button>' +
          '<div class="book-page__inner">' +
            '<div class="book-page__body' + (useBn ? ' is-lang-bn' : '') + '" data-page-body="' + pNum + '">' +
              pageInnerHtml +
            '</div>' +
            '<div class="book-page__footer">' +
              '<span data-page-num-label="' + pNum + '">' + escHtml(numLabel) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    // Canonical Absolute Book Page Ratio (360 x 620 — identical line breaks on Mobile, Desktop & Admin!)
    const CANON_PAGE_W = 360;
    const CANON_PAGE_H = 620;
    const CANON_RATIO = CANON_PAGE_W / CANON_PAGE_H;

    function layoutBookDimensions() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isMobileChrome = vw < 768;
      const isDeskSingle = !isNarrowViewport && desktopSinglePage;
      document.body.classList.toggle('is-desktop-single-mode', isDeskSingle);

      if (isMobileChrome) {
        // Mobile (<= 767px): crisp 9px outer side margins & 4px extra bottom room so expanded audio player never overlaps page number
        const availW = Math.max(276, Math.min(vw - 18, 460));
        const availH = Math.max(346, vh - 190);
        singlePageW = availW;
        singlePageH = availH;
        stageEl.classList.add('is-single');
        stageEl.classList.remove('is-desktop-single');
        stageEl.style.width = singlePageW + 'px';
        stageEl.style.height = singlePageH + 'px';
      } else if (isNarrowViewport || isDeskSingle) {
        // Tablet (768-859px) & Desktop 1-Page Folded Mode: NO extra row below book, full desktop clearance!
        const availH = Math.max(460, vh - 104);
        const availW = Math.max(480, Math.min(vw - 140, 880));
        singlePageH = availH;
        singlePageW = Math.min(availW, Math.max(460, Math.round(availH * 0.82)));
        stageEl.classList.add('is-single', 'is-desktop-single');
        stageEl.style.width = singlePageW + 'px';
        stageEl.style.height = singlePageH + 'px';
      } else {
        // Desktop 2-Page Spread (>= 860px): wider desktop reading area with comfortable margins
        const availW = Math.max(780, Math.min(vw - 120, 1740));
        const availH = Math.max(460, vh - 104);
        let pH = availH;
        let pW = Math.round(pH * 0.82);
        if (pW * 2 > availW) {
          pW = Math.floor(availW / 2);
          pH = Math.min(availH, Math.round(pW / 0.66));
        }
        singlePageW = Math.max(380, pW);
        singlePageH = Math.max(460, pH);
        stageEl.classList.remove('is-single', 'is-desktop-single');
        stageEl.style.width = (singlePageW * 2) + 'px';
        stageEl.style.height = singlePageH + 'px';
      }

      stageEl.style.setProperty('--bp-scale', isMobileChrome ? (singlePageW / CANON_PAGE_W).toFixed(4) : '1');
      const mobNavRow = viewport.querySelector('.book-mobile-nav');
      if (isMobileChrome) {
        const edgeX = Math.max(9, Math.round((vw - singlePageW) / 2));
        readerHost.style.setProperty('--book-mob-edge-x', edgeX + 'px');
        readerHost.style.setProperty('--book-mob-stage-w', singlePageW + 'px');
        if (mobNavRow) mobNavRow.style.width = singlePageW + 'px';
      } else {
        readerHost.style.removeProperty('--book-mob-edge-x');
        readerHost.style.removeProperty('--book-mob-stage-w');
        if (mobNavRow) mobNavRow.style.width = '';
      }
      syncMobileAudioDockPosition();
    }

    function syncMobileAudioDockPosition() {
      const dockEl = document.getElementById('duburi-book-float-audio');
      if (!dockEl) return;
      if (window.innerWidth >= 768 || dockEl.classList.contains('is-expanded')) {
        dockEl.style.bottom = '';
        return;
      }
      const mobNavRow = viewport.querySelector('.book-mobile-nav');
      if (!mobNavRow) return;
      requestAnimationFrame(function () {
        if (window.innerWidth >= 768 || !document.body.contains(dockEl)) return;
        if (dockEl.classList.contains('is-expanded')) {
          dockEl.style.bottom = '';
          return;
        }
        const r = mobNavRow.getBoundingClientRect();
        if (r && r.height > 0 && r.bottom > 0) {
          const fromBot = Math.max(58, Math.round(window.innerHeight - r.bottom));
          dockEl.style.bottom = fromBot + 'px';
        }
      });
    }

    let foldAnimBusy = false;
    function toggleDesktopSinglePageMode() {
      if (isNarrowViewport || foldAnimBusy) return;
      finalizePendingTurnIfNeeded();
      const curPhys = positionToPhys(currentPos, isMobile);
      const nextSingle = !desktopSinglePage;
      foldAnimBusy = true;

      const commitMode = function () {
        desktopSinglePage = nextSingle;
        prefs.singlePage = nextSingle;
        saveReaderPrefs(prefs);
        isMobile = isNarrowViewport || desktopSinglePage;
        currentPos = physToPosition(curPhys, isMobile);
        layoutBookDimensions();
        if (isFlowChapterBook) runFlowRepagination(true, true);
        mountPersistentDeck();
        syncSingleModeBtn();
        shellEl.classList.remove('is-folding-to-single');
        shellEl.classList.add(nextSingle ? 'is-folded-single-enter' : 'is-unfolding-to-spread');
        setTimeout(function () {
          shellEl.classList.remove('is-folded-single-enter', 'is-unfolding-to-spread');
          foldAnimBusy = false;
        }, 380);
      };

      PaperSound.unlock();
      PaperSound.playTurn(true);
      if (nextSingle) {
        shellEl.classList.add('is-folding-to-single');
        setTimeout(commitMode, 340);
      } else {
        commitMode();
      }
    }

    function syncSingleModeBtn() {
      const btn = document.getElementById('book-single-toggle');
      if (!btn) return;
      btn.setAttribute('aria-pressed', String(desktopSinglePage));
      btn.classList.toggle('is-active', desktopSinglePage);
      btn.setAttribute('title', desktopSinglePage ? 'Switch back to 2-Page Spread' : 'Fold into Single Page View');
      btn.innerHTML = desktopSinglePage
        ? '<svg class="rf-mode-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4h7a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z"/><path d="M22 4h-7a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h8z"/></svg><span class="rf-btn-label">2 Pages</span>'
        : '<svg class="rf-mode-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="9" y1="12" x2="15" y2="12"/></svg><span class="rf-btn-label">1 Page</span>';
    }

    // MOUNT PERSISTENT DOM DECK ONCE (NEVER REBUILT ON SWIPE/TURN!)
    function mountPersistentDeck() {
      mobileSheetEls = [];
      desktopLeafEls = [];
      hoverPeelRight = null;
      hoverPeelLeft = null;

      if (isMobile) {
        stageEl.innerHTML =
          '<div class="book-mobile-deck">' +
            allPages.map(function (pg, idx) {
              return (
                '<div class="book-sheet" data-sheet-idx="' + idx + '">' +
                  '<div class="book-sheet__face book-sheet__face--front">' +
                    renderSinglePageHtml(pg, '') +
                    '<span class="book-turn-shade book-turn-shade--front" aria-hidden="true"></span>' +
                    '<span class="book-sheet__shadow" aria-hidden="true"></span>' +
                  '</div>' +
                  '<div class="book-sheet__face book-sheet__face--back">' +
                    '<span class="book-turn-shade book-turn-shade--back" aria-hidden="true"></span>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>';
        mobileSheetEls = Array.from(stageEl.querySelectorAll('.book-sheet')).map(function (el) {
          el._shadeFront = el.querySelector('.book-turn-shade--front');
          el._shadowEl = el.querySelector('.book-sheet__shadow');
          return el;
        });
      } else {
        stageEl.innerHTML =
          '<div class="book-desktop-deck">' +
            desktopLeaves.map(function (lf) {
              return (
                '<div class="book-leaf" data-leaf-idx="' + lf.leafIdx + '">' +
                  '<div class="book-leaf-face book-leaf-face--front">' +
                    renderSinglePageHtml(lf.front, 'book-page--right') +
                    '<span class="book-turn-shade book-turn-shade--front" aria-hidden="true"></span>' +
                    '<span class="book-leaf-cast book-leaf-cast--front" aria-hidden="true"></span>' +
                  '</div>' +
                  '<div class="book-leaf-face book-leaf-face--back">' +
                    renderSinglePageHtml(lf.back, 'book-page--left') +
                    '<span class="book-turn-shade book-turn-shade--back" aria-hidden="true"></span>' +
                    '<span class="book-leaf-cast book-leaf-cast--back" aria-hidden="true"></span>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
            '<span class="book-hover-peel book-hover-peel--left" data-peel-left aria-hidden="true"></span>' +
            '<span class="book-hover-peel book-hover-peel--right" data-peel-right aria-hidden="true"></span>' +
          '</div>';
        desktopLeafEls = Array.from(stageEl.querySelectorAll('.book-leaf'));
        hoverPeelLeft = stageEl.querySelector('[data-peel-left]');
        hoverPeelRight = stageEl.querySelector('[data-peel-right]');
      }

      stageEl.querySelectorAll('.book-page__body').forEach(function (el) {
        applyBookFormattingVars(el, book.formatting);
      });
      syncRestingDeck();
    }

    function getShiftForDesktopPos(pos) {
      if (isMobile) return 0;
      if (pos <= 0) return -25;
      if (pos >= desktopLeaves.length) return 25;
      return 0;
    }

    let lastChromeStatus = '';
    let lastLeftScale = -1;
    let lastRightScale = -1;
    let lastShiftStr = '';

    function updateStacksAndChrome(floatPos) {
      const maxPos = Math.max(1, maxPositionForMode(isMobile));
      const clamped = Math.min(maxPos, Math.max(0, floatPos));
      const ratio = clamped / maxPos;

      const leftScale = clamped <= 0.015 ? 0 : Math.min(1, Math.max(0.18, ratio));
      const rightScale = clamped >= maxPos - 0.015 ? 0 : Math.min(1, Math.max(0.18, 1 - ratio));
      const lRnd = Math.round(leftScale * 100) / 100;
      const rRnd = Math.round(rightScale * 100) / 100;

      if (lRnd !== lastLeftScale) {
        lastLeftScale = lRnd;
        if (stackLeftEl) {
          stackLeftEl.style.transform = 'scaleX(' + lRnd + ')';
          stackLeftEl.classList.toggle('is-empty', lRnd === 0);
        }
      }
      if (rRnd !== lastRightScale) {
        lastRightScale = rRnd;
        if (stackRightEl) {
          stackRightEl.style.transform = 'scaleX(' + rRnd + ')';
          stackRightEl.classList.toggle('is-empty', rRnd === 0);
        }
      }

      let nextShiftStr = '0%';
      if (!isMobile) {
        const lo = Math.floor(clamped);
        const hi = Math.min(maxPos, Math.ceil(clamped));
        const rawFrac = clamped - lo;
        const frac = rawFrac * rawFrac * (3 - 2 * rawFrac);
        const shift = getShiftForDesktopPos(lo) * (1 - frac) + getShiftForDesktopPos(hi) * frac;
        nextShiftStr = shift.toFixed(3) + '%';
      }
      if (nextShiftStr !== lastShiftStr) {
        lastShiftStr = nextShiftStr;
        shellEl.style.setProperty('--book-shift-x', nextShiftStr);
      }

      const dispPos = Math.round(clamped);
      let statusLabel = '';
      if (dispPos <= 0) {
        statusLabel = activeLang === 'bn' ? 'প্রচ্ছদ' : 'Front Cover';
      } else if (dispPos >= maxPos) {
        statusLabel = activeLang === 'bn' ? 'শেষ প্রচ্ছদ' : 'Back Cover';
      } else if (isMobile) {
        const pg = allPages[dispPos];
        if (pg && pg.type === 'toc') {
          statusLabel = activeLang === 'bn' ? 'সূচিপত্র' : 'Contents';
        } else if (pg && pg.type === 'preview-lock') {
          statusLabel = 'Unlock Full Book';
        } else if (pg && pg.type === 'book-complete') {
          statusLabel = activeLang === 'bn' ? 'সমাপ্তি' : 'Completed';
        } else {
          const pNum = pg && pg.pageNumber ? pg.pageNumber : dispPos;
          statusLabel = activeLang === 'bn'
            ? ('পৃষ্ঠা ' + toBnDigits(pNum) + ' / ' + toBnDigits(totalNumberedPages))
            : ('Page ' + pNum + ' of ' + totalNumberedPages);
        }
      } else {
        const leftPg = desktopLeaves[dispPos - 1] ? desktopLeaves[dispPos - 1].back : null;
        const rightPg = desktopLeaves[dispPos] ? desktopLeaves[dispPos].front : null;
        const pL = leftPg && leftPg.pageNumber ? leftPg.pageNumber : 1;
        const pR = rightPg && rightPg.pageNumber ? rightPg.pageNumber : pL;
        const rangeTxt = pR > pL ? (pL + '–' + pR) : String(pL);
        statusLabel = activeLang === 'bn'
          ? ('পৃষ্ঠা ' + toBnDigits(rangeTxt) + ' / ' + toBnDigits(totalNumberedPages))
          : ('Pages ' + rangeTxt + ' of ' + totalNumberedPages);
      }

      if (statusEl && statusLabel !== lastChromeStatus) { lastChromeStatus = statusLabel; statusEl.textContent = statusLabel; }
      if (mobPagePill) mobPagePill.textContent = statusLabel;

      const atStart = dispPos <= 0;
      const atEnd = dispPos >= maxPos;
      if (prevBtn) prevBtn.disabled = atStart;
      if (nextBtn) nextBtn.disabled = atEnd;
      if (mobPrevBtn) mobPrevBtn.disabled = atStart;
      if (mobNextBtn) mobNextBtn.disabled = atEnd;
    }

    // Pure CSS resting sync (ZERO DOM mutations!)
    function syncRestingDeck() {
      if (isMobile) {
        mobileSheetEls.forEach(function (el, idx) {
          if (el._shadeFront) el._shadeFront.style.opacity = '0';
          if (idx === currentPos) {
            el.classList.add('is-visible');
            el.style.opacity = '1';
            el.style.zIndex = '20';
            el.style.transform = 'translateZ(2px) rotateY(0deg)';
            el.style.pointerEvents = 'auto';
            if (el._shadowEl) el._shadowEl.style.opacity = '0';
          } else if (idx === currentPos + 1) {
            el.classList.add('is-visible');
            el.style.opacity = '1';
            el.style.zIndex = '10';
            el.style.transform = 'translateZ(0px) rotateY(0deg)';
            el.style.pointerEvents = 'none';
            if (el._shadowEl) el._shadowEl.style.opacity = '0.36';
          } else if (idx === currentPos - 1) {
            el.classList.add('is-visible');
            el.style.opacity = '0';
            el.style.zIndex = '30';
            el.style.transform = 'translateZ(4px) rotateY(-96deg)';
            el.style.pointerEvents = 'none';
            if (el._shadowEl) el._shadowEl.style.opacity = '0';
          } else {
            el.classList.remove('is-visible');
            el.style.opacity = '0';
            el.style.zIndex = '1';
            el.style.pointerEvents = 'none';
            if (el._shadowEl) el._shadowEl.style.opacity = '0';
          }
        });
      } else {
        const totalL = desktopLeafEls.length;
        desktopLeafEls.forEach(function (el, idx) {
          const isLeft = idx < currentPos;
          const isTopLeft = idx === currentPos - 1;
          const isTopRight = idx === currentPos;
          const visible = Math.abs(idx - currentPos) <= 2;

          el.style.display = visible ? 'block' : 'none';
          el.style.transform = isLeft ? 'rotateY(-180deg)' : 'rotateY(0deg)';
          el.style.zIndex = isLeft ? String(idx + 1) : String(totalL - idx);
          el.style.pointerEvents = (isTopLeft || isTopRight) ? 'auto' : 'none';
          el.style.setProperty('--turn-sin', '0');
          el.style.setProperty('--curl-y', '50%');
          el.style.setProperty('--cast-front', '0');
          el.style.setProperty('--cast-back', '0');

          const fFace = el.querySelector('.book-leaf-face--front');
          const bFace = el.querySelector('.book-leaf-face--back');
          if (fFace) fFace.style.pointerEvents = isTopRight ? 'auto' : 'none';
          if (bFace) bFace.style.pointerEvents = isTopLeft ? 'auto' : 'none';
        });
      }

      updateStacksAndChrome(currentPos);
      hydrateBookImagesNear(currentPos);
      if (typeof syncBookChapterAudioForPosition === 'function') {
        syncBookChapterAudioForPosition(currentPos);
      }
      autoFitVisibleBookPages();
    }

    // Preserves exact mobile & desktop typography without ever shrinking font size
    function autoFitVisibleBookPages() {
      stageEl.querySelectorAll('.book-page--interior .book-page__body:not(.book-toc-body)').forEach(function (bodyEl) {
        bodyEl.style.fontSize = '';
        bodyEl.style.lineHeight = '';
        bodyEl.classList.remove('is-auto-fitted');
      });
    }

    // Smart Lazy-Loader: Loads ONLY current spread + preloads next 2 pages (plus 1 prev for instant back-turn)
    function getCurrentVisiblePageBounds(pos) {
      if (isMobile) {
        const pg = allPages[pos];
        const pNum = (pg && (pg.type === 'interior' || pg.type === 'toc')) ? pg.pageNumber : (pos === 0 ? 0 : totalNumberedPages + 1);
        return { minPage: Math.max(1, pNum - 1), maxPage: Math.min(totalNumberedPages, pNum + 2), activePage: pNum };
      }
      if (pos <= 0) {
        return { minPage: 1, maxPage: Math.min(totalNumberedPages, 2), activePage: 0 };
      }
      const leftPg = desktopLeaves[pos - 1] ? desktopLeaves[pos - 1].back : null;
      const rightPg = desktopLeaves[pos] ? desktopLeaves[pos].front : null;
      const pL = leftPg && leftPg.pageNumber ? leftPg.pageNumber : 1;
      const pR = rightPg && rightPg.pageNumber ? rightPg.pageNumber : pL;
      return {
        minPage: Math.max(1, pL - 1),
        maxPage: Math.min(totalNumberedPages, pR + 2),
        activePage: (leftPg && leftPg.type === 'toc' && rightPg && rightPg.pageNumber) ? rightPg.pageNumber : pL
      };
    }

    function hydrateBookImagesNear(pos) {
      const bounds = getCurrentVisiblePageBounds(pos);
      stageEl.querySelectorAll('[data-interior-page]').forEach(function (pgEl) {
        const pNum = parseInt(pgEl.getAttribute('data-interior-page'), 10);
        if (!Number.isFinite(pNum)) return;
        if (pNum >= bounds.minPage && pNum <= bounds.maxPage) {
          pgEl.querySelectorAll('img[data-lazy-src]').forEach(function (img) {
            const realSrc = img.getAttribute('data-lazy-src');
            if (realSrc) {
              if (isFlowChapterBook && img.hasAttribute('data-flow-img-url')) {
                img.addEventListener('load', function () {
                  if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                    const ratio = img.naturalHeight / img.naturalWidth;
                    const prev = flowImgAspectCache[realSrc];
                    if (prev === undefined || Math.abs(prev - ratio) > 0.06) {
                      flowImgAspectCache[realSrc] = ratio;
                      scheduleFlowRepagination(100);
                    }
                  }
                }, { once: true });
              }
              img.setAttribute('src', realSrc);
              img.removeAttribute('data-lazy-src');
            }
          });
        }
      });
    }

    // ---- LAZY-LOADED CHAPTER-SYNCED MORPHING AUDIO PLAYER (Zero <audio> / Listeners Until Listen Is Clicked!) ----
    const hasFlowAudio = isFlowChapterBook && rawFlowChapters.some(c => c && String(c.audio_url || '').trim());
    const hasExplicitAudio = Array.isArray(book.audio_chapters) && book.audio_chapters.some(c => c && String(c.audio_url || '').trim());
    const hasPageAudio = !isFlowChapterBook && interiorPages.some(p => p && String(p.audio_url || '').trim());
    const hasAnyBookAudio = hasFlowAudio || hasExplicitAudio || hasPageAudio;

    let syncBookChapterAudioForPosition = null;
    let rebuildLazyAudioTimeline = null;
    function syncFlowAudioTrackPages(tocList) {
      if (typeof rebuildLazyAudioTimeline === 'function') rebuildLazyAudioTimeline(tocList);
    }

    const prevBookAudDock = document.getElementById('duburi-book-float-audio');
    if (prevBookAudDock) prevBookAudDock.remove();
    document.body.classList.remove('is-book-audio-expanded');
    document.body.classList.toggle('has-book-audio', hasAnyBookAudio);

    if (hasAnyBookAudio) {
      // Mount ONLY a lightweight static Listen pill on book open — NO <audio> element, NO metadata fetch, NO chapter binding!
      const bDock = document.createElement('div');
      bDock.id = 'duburi-book-float-audio';
      bDock.className = 'duburi-audio-dock duburi-audio-dock--book';
      bDock.innerHTML =
        '<div class="dfa-morph" role="region" aria-label="Chapter audio player">' +
          '<button type="button" id="bdfa-fab" class="dfa-fab" aria-expanded="false" aria-label="Listen to book chapter audio" title="Listen to Chapter Audio">' +
            '<span class="dfa-fab__ic" aria-hidden="true">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>' +
            '</span>' +
            '<span class="dfa-fab__label">Listen</span>' +
            '<span class="dfa-fab__pulse" aria-hidden="true"></span>' +
          '</button>' +
        '</div>';
      readerHost.appendChild(bDock);
      syncMobileAudioDockPosition();

      cleanupAudioFn = function () {
        document.body.classList.remove('is-book-audio-expanded');
        bDock.remove();
      };

      let lazyAudioMounted = false;
      let openAndPlayAudioFn = null;

      function mountLazyBookAudioEngine() {
        if (lazyAudioMounted) return;
        lazyAudioMounted = true;

        const AUDIO_PROG_KEY = 'duburi_book_audio_prog_v80';
        const SPEEDS = [1, 1.25, 1.5, 1.75, 2];
        let bSpeedIdx = 0;
        let bExpanded = false;
        let activeChapterIdx = 0;
        let savedChapterId = '';
        let pendingRestoreTime = 0;
        let suppressNextSync = false;
        let restoredOnce = false;
        let audioTimeline = [];

        try {
          const allProg = JSON.parse(localStorage.getItem(AUDIO_PROG_KEY) || '{}') || {};
          const saved = allProg[book.slug];
          if (saved && typeof saved === 'object') {
            const spIdx = SPEEDS.indexOf(Number(saved.speed));
            if (spIdx >= 0) bSpeedIdx = spIdx;
            savedChapterId = String(saved.chapterId || '');
            pendingRestoreTime = Math.max(0, Number(saved.time) || 0);
          }
        } catch (_) {}

        const explicitChapterAudioTracks = (Array.isArray(book.audio_chapters) ? book.audio_chapters : [])
          .filter(c => c && String(c.audio_url || '').trim())
          .map(function (c, idx) {
            return {
              id: String(c.id || ('ch-' + (idx + 1))),
              chapter_id: String(c.id || ''),
              title: String(c.title || ('Chapter ' + (idx + 1))).trim(),
              start_page: Math.max(1, parseInt(c.start_page, 10) || 1),
              audio_url: resolveBookAudioSrc(c.audio_url)
            };
          });

        function buildTimeline(tocList) {
          const tocSrc = Array.isArray(tocList) && tocList.length ? tocList : bookTocChapters;
          const pageLevelAudioTracks = allPages
            .filter(p => p && p.type === 'interior' && String(p.audio_url || '').trim())
            .map(function (p) {
              const chMatch = tocSrc.find(c => c.id === p.chapter_id);
              return {
                id: 'pg-aud-' + p.pageNumber,
                chapter_id: p.chapter_id || '',
                title: chMatch ? (chMatch.title + ' · Page ' + p.pageNumber) : ('Page ' + p.pageNumber),
                start_page: p.pageNumber,
                audio_url: resolveBookAudioSrc(p.audio_url)
              };
            });

          if (isFlowChapterBook) {
            audioTimeline = rawFlowChapters.map(function (c, idx) {
              const cid = String(c.id || ('bch-' + (idx + 1)));
              const tocHit = tocSrc.find(function (t) { return t.id === cid; }) || tocSrc[idx];
              const expHit = explicitChapterAudioTracks.find(function (e) {
                return e.id === cid || (tocHit && e.start_page === tocHit.start_page);
              });
              const rawAud = String(c.audio_url || '').trim();
              const audUrl = rawAud ? resolveBookAudioSrc(rawAud) : (expHit ? expHit.audio_url : '');
              const localizedTitle = (activeLang === 'bn' && c.title_bn)
                ? c.title_bn
                : (c.title_en || c.title_bn || (tocHit ? tocHit.title : ('Chapter ' + (idx + 1))));
              return {
                id: cid,
                chapter_id: cid,
                title: String(localizedTitle).trim(),
                start_page: (tocHit && tocHit.start_page) ? tocHit.start_page : (idx + 2),
                audio_url: audUrl
              };
            }).sort(function (a, b) { return a.start_page - b.start_page; });
          } else if (tocSrc.length > 0) {
            const sortedToc = tocSrc.slice().sort(function (a, b) { return a.start_page - b.start_page; });
            audioTimeline = sortedToc.map(function (ch, idx) {
              const nextStart = sortedToc[idx + 1] ? sortedToc[idx + 1].start_page : Infinity;
              const matchExp = explicitChapterAudioTracks.find(function (e) {
                return e.start_page >= ch.start_page && e.start_page < nextStart;
              });
              const matchPg = pageLevelAudioTracks.find(function (p) {
                return p.chapter_id === ch.id || (p.start_page >= ch.start_page && p.start_page < nextStart);
              });
              return {
                id: ch.id,
                chapter_id: ch.id,
                title: ch.title,
                start_page: ch.start_page,
                audio_url: matchExp ? matchExp.audio_url : (matchPg ? matchPg.audio_url : '')
              };
            });
          } else {
            const merged = {};
            explicitChapterAudioTracks.forEach(function (t) { merged[t.start_page] = t; });
            pageLevelAudioTracks.forEach(function (t) { merged[t.start_page] = t; });
            audioTimeline = Object.values(merged).sort(function (a, b) { return a.start_page - b.start_page; });
          }
        }
        buildTimeline(bookTocChapters);

        // Inject inline controls & <audio preload="none"> ONLY now on first Listen click!
        const morphHost = bDock.querySelector('.dfa-morph');
        const inlineFrag = document.createElement('div');
        inlineFrag.id = 'bdfa-inline';
        inlineFrag.className = 'dfa-inline';
        inlineFrag.setAttribute('aria-hidden', 'true');
        inlineFrag.innerHTML =
          '<div class="dfa-inline__row1">' +
            '<span id="bdfa-title" class="dfa-inline__title">Chapter Audio</span>' +
            '<button type="button" id="bdfa-speed" class="dfa-inline__speed" aria-label="Playback speed" title="Cycle playback speed">' + SPEEDS[bSpeedIdx] + 'x</button>' +
            '<button type="button" id="bdfa-close" class="dfa-inline__close" aria-label="Close audio player" title="Close player">&times;</button>' +
          '</div>' +
          '<div class="dfa-inline__row2">' +
            '<button type="button" id="bdfa-play" class="dfa-inline__play" aria-label="Play audio">&#9654;</button>' +
            '<input id="bdfa-range" class="dfa-inline__range" type="range" min="0" max="1000" step="1" value="0" aria-label="Chapter audio progress">' +
            '<span id="bdfa-time" class="dfa-inline__time">0:00</span>' +
          '</div>';
        const bAudEl = document.createElement('audio');
        bAudEl.id = 'bdfa-audio';
        bAudEl.setAttribute('preload', 'none');
        if (morphHost) {
          morphHost.appendChild(inlineFrag);
          morphHost.appendChild(bAudEl);
        }

        cleanupAudioFn = function () {
          document.body.classList.remove('is-book-audio-expanded');
          try { bAudEl.pause(); bAudEl.currentTime = 0; bAudEl.removeAttribute('src'); bAudEl.load(); } catch (_) {}
          bDock.remove();
        };

        const bFab = bDock.querySelector('#bdfa-fab');
        const bPlayBtn = inlineFrag.querySelector('#bdfa-play');
        const bSpeedBtn = inlineFrag.querySelector('#bdfa-speed');
        const bCloseBtn = inlineFrag.querySelector('#bdfa-close');
        const bRange = inlineFrag.querySelector('#bdfa-range');
        const bTime = inlineFrag.querySelector('#bdfa-time');
        const bTitle = inlineFrag.querySelector('#bdfa-title');

        const saveBookAudioProgress = function () {
          const ch = audioTimeline[activeChapterIdx];
          if (!bAudEl || !ch || !ch.audio_url) return;
          try {
            const allProg = JSON.parse(localStorage.getItem(AUDIO_PROG_KEY) || '{}') || {};
            allProg[book.slug] = {
              chapterId: ch.id,
              time: Math.floor(bAudEl.currentTime || 0),
              speed: SPEEDS[bSpeedIdx],
              updatedAt: Date.now()
            };
            localStorage.setItem(AUDIO_PROG_KEY, JSON.stringify(allProg));
          } catch (_) {}
        };

        function resolveChapterIndexForPage(pageNum) {
          if (!audioTimeline.length) return 0;
          if (!pageNum || pageNum < audioTimeline[0].start_page) return 0;
          let matchIdx = 0;
          for (let i = 0; i < audioTimeline.length; i++) {
            if (audioTimeline[i].start_page <= pageNum) matchIdx = i;
          }
          return matchIdx;
        }

        function formatCompactAudioTime(curSec, durSec) {
          const c = formatBookAudioTime(curSec || 0);
          if (Number.isFinite(durSec) && durSec > 0) return c + ' / ' + formatBookAudioTime(durSec);
          return c;
        }

        function syncBookAudioUI() {
          const ch = audioTimeline[activeChapterIdx] || audioTimeline[0];
          const hasTrack = Boolean(ch && ch.audio_url);
          const playing = Boolean(hasTrack && bAudEl && !bAudEl.paused && !bAudEl.ended);
          bDock.classList.toggle('is-playing', playing);
          bDock.classList.toggle('is-expanded', bExpanded);
          bDock.classList.toggle('is-no-audio', !hasTrack);
          document.body.classList.toggle('is-book-audio-expanded', bExpanded);
          if (bExpanded) {
            requestAnimationFrame(function () {
              if (bExpanded) bDock.classList.add('is-anim-in');
            });
          } else {
            bDock.classList.remove('is-anim-in');
          }
          syncMobileAudioDockPosition();
          if (bFab) bFab.setAttribute('aria-expanded', String(bExpanded));
          inlineFrag.setAttribute('aria-hidden', String(!bExpanded));
          if (bTitle) {
            bTitle.textContent = !hasTrack
              ? ((ch && ch.title ? (ch.title + ' · ') : '') + 'No audio for this chapter')
              : (ch.title || ('Chapter ' + (activeChapterIdx + 1)));
          }
          if (bPlayBtn) {
            bPlayBtn.disabled = !hasTrack;
            bPlayBtn.innerHTML = playing ? '&#10074;&#10074;' : '&#9654;';
            bPlayBtn.setAttribute('aria-label', playing ? 'Pause audio' : 'Play audio');
          }
          if (bRange) {
            bRange.disabled = !hasTrack;
            if (!hasTrack) bRange.value = '0';
          }
          if (bTime && !hasTrack) bTime.textContent = '--:--';
          if (bSpeedBtn) bSpeedBtn.textContent = SPEEDS[bSpeedIdx] + 'x';
        }

        rebuildLazyAudioTimeline = function (tocList) {
          buildTimeline(tocList);
          syncBookAudioUI();
        };

        function loadBookChapter(idx, autoPlay, restoreSec) {
          if (!audioTimeline.length || !bAudEl) return;
          const clamped = Math.max(0, Math.min(audioTimeline.length - 1, idx));
          const ch = audioTimeline[clamped];
          activeChapterIdx = clamped;
          if (!ch || !ch.audio_url) {
            try { bAudEl.pause(); bAudEl.currentTime = 0; bAudEl.removeAttribute('src'); bAudEl.load(); } catch (_) {}
            if (bRange) bRange.value = '0';
            if (bTime) bTime.textContent = '--:--';
            syncBookAudioUI();
            return;
          }
          const curSrc = bAudEl.getAttribute('src') || '';
          if (curSrc !== ch.audio_url) {
            bAudEl.pause();
            bAudEl.setAttribute('src', ch.audio_url);
            bAudEl.playbackRate = SPEEDS[bSpeedIdx];
            if (bRange) bRange.value = '0';
            if (bTime) bTime.textContent = '0:00';
            pendingRestoreTime = (restoreSec && restoreSec > 0) ? restoreSec : 0;
          } else if (restoreSec === 0 && !autoPlay && bAudEl.paused) {
            bAudEl.currentTime = 0;
            if (bRange) bRange.value = '0';
            if (bTime) bTime.textContent = formatCompactAudioTime(0, bAudEl.duration);
          }
          if (autoPlay) {
            bAudEl.playbackRate = SPEEDS[bSpeedIdx];
            bAudEl.play().catch(function () {});
          }
          syncBookAudioUI();
          saveBookAudioProgress();
        }

        syncBookChapterAudioForPosition = function (pos) {
          if (suppressNextSync) { suppressNextSync = false; return; }
          const bounds = getCurrentVisiblePageBounds(pos);
          const pageNum = bounds.activePage;
          if (pageNum < 1) return;
          const nextIdx = resolveChapterIndexForPage(pageNum);
          if (nextIdx === activeChapterIdx) return;
          const wasPlaying = Boolean(bAudEl && !bAudEl.paused && !bAudEl.ended);
          loadBookChapter(nextIdx, wasPlaying, 0);
        };

        let closeAnimTimer = null;

        openAndPlayAudioFn = function () {
          clearTimeout(closeAnimTimer);
          bDock.classList.remove('is-closing', 'is-fab-entering');
          const bounds = getCurrentVisiblePageBounds(currentPos);
          const targetIdx = bounds.activePage >= 1 ? resolveChapterIndexForPage(bounds.activePage) : 0;
          const targetCh = audioTimeline[targetIdx];
          const restore = (!restoredOnce && targetCh && targetCh.id === savedChapterId) ? pendingRestoreTime : 0;
          restoredOnce = true;
          bExpanded = true;
          loadBookChapter(targetIdx, true, restore);
        };

        if (bCloseBtn) {
          bCloseBtn.addEventListener('click', function () {
            try { bAudEl.pause(); } catch (_) {}
            saveBookAudioProgress();
            if (!bExpanded) return;
            bExpanded = false;
            clearTimeout(closeAnimTimer);
            bDock.classList.remove('is-anim-in');
            bDock.classList.add('is-closing');
            closeAnimTimer = setTimeout(function () {
              if (bExpanded) return;
              bDock.classList.remove('is-closing');
              bDock.classList.add('is-fab-entering');
              syncBookAudioUI();
              requestAnimationFrame(function () {
                bDock.classList.remove('is-fab-entering');
              });
            }, 220);
          });
        }
        if (bPlayBtn) {
          bPlayBtn.addEventListener('click', function () {
            const ch = audioTimeline[activeChapterIdx];
            if (!ch || !ch.audio_url) return;
            if (!bAudEl.getAttribute('src') || bAudEl.getAttribute('src') !== ch.audio_url) {
              loadBookChapter(activeChapterIdx, true, 0);
              return;
            }
            if (bAudEl.paused) {
              bAudEl.playbackRate = SPEEDS[bSpeedIdx];
              bAudEl.play().catch(function () {});
            } else {
              bAudEl.pause();
            }
          });
        }
        if (bSpeedBtn) {
          bSpeedBtn.addEventListener('click', function () {
            bSpeedIdx = (bSpeedIdx + 1) % SPEEDS.length;
            const spd = SPEEDS[bSpeedIdx];
            bAudEl.playbackRate = spd;
            bSpeedBtn.textContent = spd + 'x';
            saveBookAudioProgress();
          });
        }
        if (bRange) {
          bRange.addEventListener('input', function () {
            if (Number.isFinite(bAudEl.duration) && bAudEl.duration > 0) {
              bAudEl.currentTime = (Number(bRange.value) / 1000) * bAudEl.duration;
              if (bTime) bTime.textContent = formatCompactAudioTime(bAudEl.currentTime, bAudEl.duration);
            }
          });
        }
        let lastSaveSec = -1;
        bAudEl.addEventListener('loadedmetadata', function () {
          if (bTime) bTime.textContent = formatCompactAudioTime(bAudEl.currentTime, bAudEl.duration);
          if (pendingRestoreTime > 0 && Number.isFinite(bAudEl.duration) && pendingRestoreTime < bAudEl.duration - 2) {
            bAudEl.currentTime = pendingRestoreTime;
            pendingRestoreTime = 0;
          }
        });
        bAudEl.addEventListener('timeupdate', function () {
          if (bTime) bTime.textContent = formatCompactAudioTime(bAudEl.currentTime, bAudEl.duration);
          if (Number.isFinite(bAudEl.duration) && bAudEl.duration > 0) {
            if (bRange) bRange.value = String(Math.round((bAudEl.currentTime / bAudEl.duration) * 1000));
          }
          const sec = Math.floor(bAudEl.currentTime || 0);
          if (Math.abs(sec - lastSaveSec) >= 3) {
            lastSaveSec = sec;
            saveBookAudioProgress();
          }
        });
        bAudEl.addEventListener('play', syncBookAudioUI);
        bAudEl.addEventListener('pause', function () { syncBookAudioUI(); saveBookAudioProgress(); });
        bAudEl.addEventListener('ended', function () {
          let nextAudIdx = -1;
          for (let j = activeChapterIdx + 1; j < audioTimeline.length; j++) {
            if (audioTimeline[j] && audioTimeline[j].audio_url) { nextAudIdx = j; break; }
          }
          if (nextAudIdx >= 0) {
            const nextCh = audioTimeline[nextAudIdx];
            loadBookChapter(nextAudIdx, true, 0);
            if (nextCh && nextCh.start_page >= 1) {
              suppressNextSync = true;
              jumpToPhysicalPage(nextCh.start_page);
            }
          } else {
            syncBookAudioUI();
            saveBookAudioProgress();
          }
        });
      }

      const staticFab = bDock.querySelector('#bdfa-fab');
      if (staticFab) {
        staticFab.addEventListener('click', function () {
          mountLazyBookAudioEngine();
          if (typeof openAndPlayAudioFn === 'function') openAndPlayAudioFn();
        });
      }
    }

    // ======================================================================
    // INTERACTIVE TURN CONTROLLER (PURE TRANSFORM UPDATES ON PERSISTENT DOM)
    // ======================================================================
    let turn = null;
    // turn = { dir: +1|-1, fromPos, toPos, progress: 0..1, curlY: 0.5, settlingCommit: false }
    let settleRaf = null;
    let wheelRaf = null;
    let wheelTarget = 0;
    let wheelIdleTimer = null;

    function finalizePendingTurnIfNeeded() {
      if (settleRaf !== null) { cancelAnimationFrame(settleRaf); settleRaf = null; }
      if (wheelRaf !== null) { cancelAnimationFrame(wheelRaf); wheelRaf = null; }
      clearTimeout(wheelIdleTimer);
      wheelIdleTimer = null;
      wheelTarget = 0;
      if (turn) {
        if (turn.settlingCommit) {
          currentPos = turn.toPos;
          saveLastPage(positionToPhys(currentPos, isMobile));
        }
        turn = null;
        syncRestingDeck();
      }
    }

    function startTurn(dir) {
      const maxPos = maxPositionForMode(isMobile);
      const targetPos = currentPos + dir;
      if (targetPos < 0 || targetPos > maxPos) return false;

      if (hoverPeelLeft) hoverPeelLeft.style.opacity = '0';
      if (hoverPeelRight) hoverPeelRight.style.opacity = '0';

      turn = {
        dir: dir,
        fromPos: currentPos,
        toPos: targetPos,
        progress: 0,
        curlY: 0.5,
        settlingCommit: false
      };

      if (!isMobile) {
        const activeLeafIdx = dir === 1 ? currentPos : (currentPos - 1);
        const activeEl = desktopLeafEls[activeLeafIdx];
        if (activeEl) {
          activeEl.style.display = 'block';
          activeEl.style.zIndex = '100';
        }
      }

      renderTurnFrame(0, 0.5);
      return true;
    }

    function renderTurnFrame(p, yNorm) {
      if (!turn) return;
      const clamped = Math.min(1, Math.max(0, p));
      turn.progress = clamped;
      if (typeof yNorm === 'number' && Number.isFinite(yNorm)) {
        turn.curlY = Math.min(1, Math.max(0, yNorm));
      }

      const sinP = Math.sin(clamped * Math.PI);

      if (isMobile) {
        const curEl = mobileSheetEls[turn.fromPos];
        const nxtEl = mobileSheetEls[turn.fromPos + 1];
        const prvEl = mobileSheetEls[turn.fromPos - 1];
        const tiltDeg = (turn.curlY - 0.5) * -2.6 * sinP;
        const shadeOp = (sinP * 0.66).toFixed(3);

        if (turn.dir === 1) {
          if (prvEl) {
            prvEl.style.opacity = '0';
            prvEl.style.transform = 'translateZ(4px) rotateY(-96deg)';
          }
          if (curEl) {
            const angle = -Math.pow(clamped, 0.76) * 96;
            const edgeFade = clamped > 0.86 ? Math.max(0, 1 - (clamped - 0.86) / 0.14) : 1;
            curEl.style.opacity = edgeFade.toFixed(3);
            curEl.style.transform =
              'translateZ(2px) rotateY(' + angle.toFixed(2) + 'deg) rotateZ(' + tiltDeg.toFixed(2) + 'deg)';
            if (curEl._shadeFront) curEl._shadeFront.style.opacity = shadeOp;
            if (curEl._shadowEl) curEl._shadowEl.style.opacity = '0';
          }
          if (nxtEl) {
            nxtEl.style.opacity = '1';
            nxtEl.style.transform = 'translateZ(0px) rotateY(0deg)';
            if (nxtEl._shadeFront) nxtEl._shadeFront.style.opacity = '0';
            if (nxtEl._shadowEl) nxtEl._shadowEl.style.opacity = ((1 - clamped) * 0.42).toFixed(3);
          }
        } else {
          if (prvEl) {
            const rev = 1 - clamped;
            const angle = -Math.pow(rev, 0.76) * 96;
            const edgeFade = clamped < 0.14 ? Math.min(1, clamped / 0.14) : 1;
            prvEl.style.opacity = edgeFade.toFixed(3);
            prvEl.style.transform =
              'translateZ(4px) rotateY(' + angle.toFixed(2) + 'deg) rotateZ(' + tiltDeg.toFixed(2) + 'deg)';
            if (prvEl._shadeFront) prvEl._shadeFront.style.opacity = shadeOp;
            if (prvEl._shadowEl) prvEl._shadowEl.style.opacity = '0';
          }
          if (curEl) {
            curEl.style.opacity = '1';
            curEl.style.transform = 'translateZ(2px) rotateY(0deg)';
            if (curEl._shadeFront) curEl._shadeFront.style.opacity = '0';
            if (curEl._shadowEl) curEl._shadowEl.style.opacity = (clamped * 0.42).toFixed(3);
          }
        }
      } else {
        // DESKTOP: Persistent 3D 2-sided leaf rotating 0deg <-> -180deg following cursor X & Y!
        const activeLeafIdx = turn.dir === 1 ? turn.fromPos : (turn.fromPos - 1);
        const activeEl = desktopLeafEls[activeLeafIdx];
        const underRightEl = desktopLeafEls[activeLeafIdx + 1];
        const underLeftEl = desktopLeafEls[activeLeafIdx - 1];

        const angle = turn.dir === 1 ? (-clamped * 180) : (-180 + clamped * 180);
        const tiltDeg = (turn.curlY - 0.5) * -4.2 * sinP;
        if (activeEl) {
          activeEl.style.transform =
            'rotateY(' + angle.toFixed(3) + 'deg) rotateZ(' + tiltDeg.toFixed(3) + 'deg)';
          activeEl.style.setProperty('--turn-sin', sinP.toFixed(4));
          activeEl.style.setProperty('--curl-y', Math.round(turn.curlY * 100) + '%');
        }

        const normAngle = Math.abs(angle) / 180;
        if (underRightEl) {
          const rSh = normAngle < 0.5 ? (1 - normAngle * 2) * 0.62 : 0;
          underRightEl.style.setProperty('--cast-front', rSh.toFixed(3));
        }
        if (underLeftEl) {
          const lSh = normAngle > 0.5 ? ((normAngle - 0.5) * 2) * 0.62 : 0;
          underLeftEl.style.setProperty('--cast-back', lSh.toFixed(3));
        }
      }

      updateStacksAndChrome(turn.fromPos + (turn.dir * clamped));
    }

    function settleTurn(commit, playAudio) {
      if (!turn) return;
      if (settleRaf !== null) { cancelAnimationFrame(settleRaf); settleRaf = null; }
      if (wheelRaf !== null) { cancelAnimationFrame(wheelRaf); wheelRaf = null; }
      clearTimeout(wheelIdleTimer);
      wheelIdleTimer = null;

      turn.settlingCommit = Boolean(commit);
      const startP = turn.progress;
      const startY = turn.curlY;
      const endP = commit ? 1 : 0;
      const dist = Math.abs(endP - startP);
      const duration = Math.max(195, Math.min(320, Math.round(dist * 245 + 75)));
      const t0 = performance.now();

      if (playAudio !== false) {
        if (commit) PaperSound.playTurn(false, turn.dir);
        else if (startP > 0.14) PaperSound.playTurn(true);
      }

      function step(now) {
        if (!turn) return;
        const t = Math.min(1, (now - t0) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        renderTurnFrame(startP + (endP - startP) * eased, startY + (0.5 - startY) * eased);

        if (t < 1) {
          settleRaf = requestAnimationFrame(step);
        } else {
          settleRaf = null;
          if (commit) {
            currentPos = turn.toPos;
            saveLastPage(positionToPhys(currentPos, isMobile));
          }
          turn = null;
          syncRestingDeck();
        }
      }

      settleRaf = requestAnimationFrame(step);
    }

    function animateProgrammaticTurn(dir) {
      PaperSound.unlock();
      finalizePendingTurnIfNeeded();
      if (!startTurn(dir)) return;
      settleTurn(true, true);
    }

    function jumpToPhysicalPage(physPageNum) {
      finalizePendingTurnIfNeeded();
      const targetPos = physToPosition(physPageNum, isMobile);
      if (targetPos !== currentPos) {
        PaperSound.playTurn(false);
        currentPos = targetPos;
        saveLastPage(positionToPhys(currentPos, isMobile));
      }
      syncRestingDeck();
    }

    // ======================================================================
    // DESKTOP CURSOR-FOLLOWING CORNER PEEL ON HOVER
    // ======================================================================
    let hoverPeelRaf = null;
    let cachedStageRect = null;
    let lastHoverClientX = 0;
    onR(window, 'resize', function () { cachedStageRect = null; }, { passive: true });
    onR(stageEl, 'pointerenter', function () { cachedStageRect = stageEl.getBoundingClientRect(); }, { passive: true });
    onR(stageEl, 'pointermove', function (e) {
      if (isMobile || e.pointerType === 'touch' || drag || turn) return;
      lastHoverClientX = e.clientX;
      if (hoverPeelRaf !== null) return;
      hoverPeelRaf = requestAnimationFrame(function () {
        hoverPeelRaf = null;
        if (drag || turn) return;
        const rect = cachedStageRect || (cachedStageRect = stageEl.getBoundingClientRect());
        const rx = lastHoverClientX - rect.left;
        const distRight = rect.width - rx;
        const distLeft = rx;
        const zone = 120;
        const maxPos = maxPositionForMode(false);

        if (hoverPeelRight) {
          if (currentPos < maxPos && distRight >= 0 && distRight < zone) {
            const prox = 1 - (distRight / zone);
            const sz = Math.round(16 + prox * 42);
            hoverPeelRight.style.width = sz + 'px';
            hoverPeelRight.style.height = sz + 'px';
            hoverPeelRight.style.opacity = (0.35 + prox * 0.65).toFixed(2);
          } else {
            hoverPeelRight.style.opacity = '0';
          }
        }

        if (hoverPeelLeft) {
          if (currentPos > 0 && distLeft >= 0 && distLeft < zone) {
            const prox = 1 - (distLeft / zone);
            const sz = Math.round(16 + prox * 42);
            hoverPeelLeft.style.width = sz + 'px';
            hoverPeelLeft.style.height = sz + 'px';
            hoverPeelLeft.style.opacity = (0.35 + prox * 0.65).toFixed(2);
          } else {
            hoverPeelLeft.style.opacity = '0';
          }
        }
      });
    }, { passive: true });

    onR(stageEl, 'pointerleave', function () {
      if (hoverPeelRight) hoverPeelRight.style.opacity = '0';
      if (hoverPeelLeft) hoverPeelLeft.style.opacity = '0';
    });

    // ======================================================================
    // UNBREAKABLE 1:1 FINGER & CURSOR DRAG (ZERO DETACHED DOM NODES!)
    // ======================================================================
    let drag = null;

    function isInteractiveTarget(target) {
      return Boolean(target && target.closest('.book-dogear-btn, .book-back-inner__btn, .book-mobile-nav, #book-float-bar, a, button'));
    }

    function canElementScrollVertically(el) {
      return Boolean(el && (el.scrollHeight > el.clientHeight + 3));
    }

    function beginDrag(clientX, clientY, id, targetEl, isTouch) {
      PaperSound.unlock();
      finalizePendingTurnIfNeeded();
      const rect = stageEl.getBoundingClientRect();
      drag = {
        id: id,
        isTouch: isTouch,
        startX: clientX,
        startY: clientY,
        lastX: clientX,
        lastTime: performance.now(),
        velocity: 0,
        axis: isTouch ? null : 'horizontal',
        scrollBody: targetEl ? targetEl.closest('.book-page__body') : null,
        stageTop: rect.top,
        stageHeight: Math.max(1, rect.height),
        active: false
      };
    }

    function updateDrag(clientX, clientY, touchEvt) {
      if (!drag) return;
      const totalDx = clientX - drag.startX;
      const totalDy = clientY - drag.startY;

      // Mobile Axis Lock: vertical scroll inside enlarged page text vs horizontal 1:1 page turn
      if (drag.axis === null) {
        if (Math.hypot(totalDx, totalDy) < 6) return;
        const bodyScrollable = canElementScrollVertically(drag.scrollBody);
        if (bodyScrollable && Math.abs(totalDy) > Math.abs(totalDx) * 1.15) {
          drag.axis = 'vertical';
          return;
        }
        drag.axis = 'horizontal';
      }

      if (drag.axis === 'vertical') return;

      if (touchEvt && touchEvt.cancelable) {
        touchEvt.preventDefault();
      }

      const now = performance.now();
      const dt = Math.max(1, now - drag.lastTime);
      const stepDx = clientX - drag.lastX;
      drag.velocity = drag.velocity * 0.45 + (stepDx / dt) * 0.55;
      drag.lastX = clientX;
      drag.lastTime = now;

      if (!drag.active) {
        if (Math.abs(totalDx) < 4) return;
        drag.active = true;
        stageEl.classList.add('is-dragging');
      }

      const desiredDir = totalDx < 0 ? 1 : -1;
      const dragSpan = isMobile ? Math.max(200, singlePageW * 0.92) : Math.max(260, singlePageW * 1.10);

      // Seamlessly reverse direction mid-drag without lifting finger!
      if (!turn || turn.dir !== desiredDir) {
        if (turn) {
          turn = null;
          syncRestingDeck();
        }
        if (!startTurn(desiredDir)) return;
      }

      const rawP = Math.abs(totalDx) / dragSpan;
      const yNorm = (clientY - drag.stageTop) / drag.stageHeight;
      renderTurnFrame(rawP, yNorm);
    }

    function finishDrag() {
      if (!drag) return;
      const finalVel = drag.velocity;
      const wasActive = drag.active;
      drag = null;
      stageEl.classList.remove('is-dragging');

      if (!wasActive || !turn) return;

      const dirVel = turn.dir === 1 ? -finalVel : finalVel;
      const shouldCommit = turn.progress >= 0.24 || (turn.progress >= 0.08 && dirVel >= 0.28);
      settleTurn(shouldCommit, true);
    }

    // Desktop Mouse / Stylus Events
    onR(stageEl, 'pointerdown', function (e) {
      if (e.pointerType === 'touch') return;
      if (e.button !== 0 || isInteractiveTarget(e.target)) return;
      e.preventDefault();
      try { stageEl.setPointerCapture(e.pointerId); } catch (_) {}
      beginDrag(e.clientX, e.clientY, e.pointerId, e.target, false);
    });

    onR(stageEl, 'pointermove', function (e) {
      if (e.pointerType === 'touch' || !drag || drag.id !== e.pointerId) return;
      e.preventDefault();
      updateDrag(e.clientX, e.clientY, null);
    });

    onR(stageEl, 'pointerup', function (e) {
      if (e.pointerType === 'touch' || !drag || drag.id !== e.pointerId) return;
      try { stageEl.releasePointerCapture(e.pointerId); } catch (_) {}
      finishDrag();
    });

    onR(stageEl, 'pointercancel', function (e) {
      if (e.pointerType === 'touch' || !drag || drag.id !== e.pointerId) return;
      finishDrag();
    });

    // Mobile Touch Events (Persistent DOM -> touchmove & touchend NEVER drop!)
    onR(stageEl, 'touchstart', function (e) {
      if (e.touches.length !== 1) return;
      if (isInteractiveTarget(e.target)) return;
      const t = e.touches[0];
      // Block browser edge-swipe Back gesture when touching within 28px of screen left/right edge
      if ((t.clientX < 28 || t.clientX > window.innerWidth - 28) && e.cancelable) {
        e.preventDefault();
      }
      beginDrag(t.clientX, t.clientY, t.identifier, e.target, true);
    }, { passive: false });

    onR(stageEl, 'touchmove', function (e) {
      if (!drag || !drag.isTouch || e.touches.length !== 1) return;
      const t = e.touches[0];
      updateDrag(t.clientX, t.clientY, e);
    }, { passive: false });

    onR(stageEl, 'touchend', function () {
      if (!drag || !drag.isTouch) return;
      finishDrag();
    }, { passive: true });

    onR(stageEl, 'touchcancel', function () {
      if (!drag || !drag.isTouch) return;
      finishDrag();
    }, { passive: true });

    // ======================================================================
    // SMART FLUID MOUSE-WHEEL / TRACKPAD SCROLLING
    // ======================================================================
    function pumpWheelLerp() {
      if (!turn) { wheelRaf = null; return; }
      const diff = wheelTarget - turn.progress;
      const nextP = Math.abs(diff) < 0.002 ? wheelTarget : (turn.progress + diff * 0.22);
      renderTurnFrame(nextP, 0.5);

      if (nextP >= 0.995) {
        wheelRaf = null;
        clearTimeout(wheelIdleTimer);
        PaperSound.playTurn(false, turn.dir);
        currentPos = turn.toPos;
        saveLastPage(positionToPhys(currentPos, isMobile));
        turn = null;
        wheelTarget = 0;
        syncRestingDeck();
        return;
      }

      if (wheelTarget <= 0.002 && nextP <= 0.008) {
        wheelRaf = null;
        clearTimeout(wheelIdleTimer);
        turn = null;
        wheelTarget = 0;
        syncRestingDeck();
        return;
      }

      if (Math.abs(wheelTarget - nextP) > 0.002) {
        wheelRaf = requestAnimationFrame(pumpWheelLerp);
      } else {
        wheelRaf = null;
      }
    }

    onR(viewport, 'wheel', function (e) {
      if (e.target.closest('#book-dogear-popover')) return;
      if (drag && drag.active) return;

      const isVertWheel = Math.abs(e.deltaY) >= Math.abs(e.deltaX);
      const scrollBody = e.target.closest('.book-page__body');
      if (isVertWheel && !turn && canElementScrollVertically(scrollBody)) {
        const atTop = scrollBody.scrollTop <= 2;
        const atBottom = (scrollBody.scrollTop + scrollBody.clientHeight) >= (scrollBody.scrollHeight - 2);
        if ((e.deltaY > 0 && !atBottom) || (e.deltaY < 0 && !atTop)) {
          return;
        }
      }

      e.preventDefault();
      PaperSound.unlock();

      const rawDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(rawDelta) < 1) return;

      const normDelta = e.deltaMode === 1 ? rawDelta * 26 : rawDelta;
      const scrollDir = normDelta > 0 ? 1 : -1;

      if (settleRaf !== null) finalizePendingTurnIfNeeded();

      if (!turn) {
        if (!startTurn(scrollDir)) return;
        wheelTarget = 0;
      }

      const stepAmt = Math.min(0.42, Math.abs(normDelta) / 270);
      if (scrollDir === turn.dir) {
        wheelTarget = Math.min(1, wheelTarget + stepAmt);
      } else {
        wheelTarget = Math.max(0, wheelTarget - stepAmt);
      }

      if (wheelRaf === null) wheelRaf = requestAnimationFrame(pumpWheelLerp);

      clearTimeout(wheelIdleTimer);
      wheelIdleTimer = setTimeout(function () {
        if (!turn) return;
        if (wheelRaf !== null) { cancelAnimationFrame(wheelRaf); wheelRaf = null; }
        const commit = wheelTarget >= 0.30 || turn.progress >= 0.30;
        wheelTarget = 0;
        settleTurn(commit, true);
      }, 150);
    }, { passive: false });

    // ======================================================================
    // INTERACTIVE DOG-EAR CORNER FOLDING (WORKS DIRECTLY ON PERSISTENT DECK)
    // ======================================================================
    onR(stageEl, 'click', function (e) {
      const tocRow = e.target.closest('[data-jump-chapter-page]');
      if (tocRow) {
        e.preventDefault();
        e.stopPropagation();
        const targetPage = parseInt(tocRow.getAttribute('data-jump-chapter-page'), 10);
        if (Number.isFinite(targetPage) && targetPage >= 1) {
          PaperSound.unlock();
          jumpToPhysicalPage(targetPage);
        }
        return;
      }
      const btn = e.target.closest('.book-dogear-btn');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      PaperSound.unlock();

      const pNum = parseInt(btn.getAttribute('data-dogear-page'), 10);
      if (!Number.isFinite(pNum)) return;

      const exists = dogEars.includes(pNum);
      if (exists) {
        dogEars = saveDogEars(dogEars.filter(n => n !== pNum));
      } else {
        dogEars = saveDogEars(dogEars.concat([pNum]));
      }

      PaperSound.playTurn(true);
      stageEl.querySelectorAll('[data-dogear-page="' + pNum + '"]').forEach(function (el) {
        el.classList.toggle('is-folded', !exists);
        el.setAttribute('aria-pressed', String(!exists));
        el.setAttribute('title', !exists ? 'Remove dog-ear' : 'Fold corner to bookmark page');
      });
      renderDogEarPopover();
      showToast(!exists ? ('Folded corner on Page ' + pNum) : ('Unfolded Page ' + pNum));
    });

    // ======================================================================
    // FLOATING READER CONTROL BAR (3 THEMES, TEXT SIZE, EN/বাংলা, DOG-EARS)
    // ======================================================================
    function applyPrefsLive() {
      document.body.classList.toggle('reader-theme-offwhite', prefs.theme === 'offwhite');
      document.body.classList.toggle('reader-theme-paper', prefs.theme === 'light');
      document.body.classList.toggle('reader-theme-white', prefs.theme === 'white');
      document.body.classList.toggle('reader-theme-dark', prefs.theme === 'dark');
      document.body.setAttribute('data-reader-size', prefs.size);

      const curThemeObj = BOOK_THEMES.find(t => t.id === prefs.theme) || BOOK_THEMES[0];
      const themeBtn = document.getElementById('book-theme-toggle');
      if (themeBtn) {
        const isDarkTheme = prefs.theme === 'dark';
        themeBtn.setAttribute('title', 'Reading Mode: ' + curThemeObj.label + ' (Tap for Dark Mode or Paper Themes)');
        themeBtn.innerHTML =
          '<span class="rf-mode-ic" aria-hidden="true">' + (isDarkTheme ? ICON_SUN_SVG : ICON_MOON_SVG) + '</span>' +
          '<span class="rf-btn-label">' + curThemeObj.short + '</span>';
      }
      document.querySelectorAll('[data-pick-book-theme]').forEach(function (opt) {
        const on = opt.getAttribute('data-pick-book-theme') === prefs.theme;
        opt.classList.toggle('is-active', on);
        opt.setAttribute('aria-checked', String(on));
      });

      const decBtn = document.getElementById('book-size-dec');
      const incBtn = document.getElementById('book-size-inc');
      const valBtn = document.getElementById('book-size-val');
      const idx = SIZE_STEPS.indexOf(prefs.size);
      if (decBtn) decBtn.disabled = idx <= 0;
      if (incBtn) incBtn.disabled = idx >= SIZE_STEPS.length - 1;
      if (valBtn) {
        valBtn.textContent = SIZE_LABELS[prefs.size] || '100%';
        valBtn.classList.toggle('is-custom', prefs.size !== 'md');
      }
      if (isFlowChapterBook && lastFlowPaginationSig) {
        scheduleFlowRepagination(40);
      } else {
        requestAnimationFrame(autoFitVisibleBookPages);
      }
    }

    function applyLanguageLive() {
      const bTitle = getBookTitle();
      const bAuthor = getBookAuthor();
      const isBn = activeLang === 'bn';
      document.title = bTitle + ' — Duburi Books';

      const cpLang = resolveCoverPrint(book);
      if (cpLang.hasText) {
        const covT = (isBn && cpLang.subtitle) ? cpLang.subtitle : (cpLang.title || cpLang.subtitle);
        const covA = (isBn && book.author_bn && cpLang.author === (book.author_en || '')) ? book.author_bn : cpLang.author;
        stageEl.querySelectorAll('[data-cover-title]').forEach(el => { el.textContent = covT; });
        stageEl.querySelectorAll('[data-cover-author]').forEach(el => { el.textContent = covA; });
      }
      stageEl.querySelectorAll('[data-running-title]').forEach(el => { el.textContent = bTitle; });
      stageEl.querySelectorAll('[data-cover-hint]').forEach(el => {
        el.innerHTML = isBn ? 'খুলতে বাম দিকে টানুন &rarr;' : 'Slide left to open &rarr;';
      });
      stageEl.querySelectorAll('[data-back-note]').forEach(el => {
        el.innerHTML = escHtml(bTitle) + ' &mdash; ' + escHtml(bAuthor) + '. Published by Duburi (duburi.org).';
      });

      if (isFlowChapterBook) {
        if (runFlowRepagination(true, true)) {
          mountPersistentDeck();
        }
        renderDogEarPopover();
        updateStacksAndChrome(currentPos);
        return;
      }

      interiorPages.forEach(function (pg, i) {
        const pNum = i + 1;
        const useBn = isBn && pg.content_bn && pg.content_bn.trim().length > 0;
        const rawContent = useBn ? pg.content_bn : (pg.content_en || pg.content_bn || '');
        stageEl.querySelectorAll('[data-page-body="' + pNum + '"]').forEach(function (bodyEl) {
          bodyEl.classList.toggle('is-lang-bn', useBn);
          bodyEl.innerHTML = renderBookPageMarkdown(rawContent);
        });
        stageEl.querySelectorAll('[data-page-num-label="' + pNum + '"]').forEach(function (numEl) {
          numEl.textContent = useBn ? toBnDigits(pNum) : String(pNum);
        });
      });

      const langSwitch = document.getElementById('book-lang-switch');
      if (langSwitch) {
        langSwitch.querySelectorAll('[data-book-lang]').forEach(function (btn) {
          const on = btn.getAttribute('data-book-lang') === activeLang;
          btn.classList.toggle('is-active', on);
          btn.setAttribute('aria-selected', String(on));
        });
      }
      updateStacksAndChrome(currentPos);
      renderDogEarPopover();
    }

    function renderDogEarPopover() {
      const countEl = document.getElementById('book-dogear-count');
      const listEl = document.getElementById('book-dogear-list');
      const btnEl = document.getElementById('book-dogear-toggle');
      if (countEl) {
        countEl.textContent = String(dogEars.length);
        countEl.hidden = dogEars.length === 0;
      }
      if (btnEl) btnEl.classList.toggle('is-saved', dogEars.length > 0);
      if (!listEl) return;

      if (!dogEars.length) {
        listEl.innerHTML = '<p class="rf-dogear-empty">Tap the top-right corner of any page to fold a dog-ear bookmark.</p>';
        return;
      }

      listEl.innerHTML = dogEars.map(function (pNum) {
        const label = activeLang === 'bn' ? ('পৃষ্ঠা ' + toBnDigits(pNum)) : ('Page ' + pNum);
        return (
          '<button type="button" class="rf-dogear-item" data-jump-page="' + pNum + '">' +
            '<span>&#9733; ' + escHtml(label) + '</span>' +
            '<span aria-hidden="true">&rarr;</span>' +
          '</button>'
        );
      }).join('');
    }

    function buildFloatingBar() {
      const bar = document.getElementById('book-float-bar');
      if (!bar) return;
      bar.innerHTML =
        (isBilingual
          ? '<div id="book-lang-switch" class="rf-lang-switch" role="tablist" aria-label="Switch book language">' +
              '<button type="button" class="rf-lang-btn' + (activeLang === 'en' ? ' is-active' : '') + '" role="tab" aria-selected="' + (activeLang === 'en') + '" data-book-lang="en">EN</button>' +
              '<button type="button" class="rf-lang-btn rf-lang-btn--bn' + (activeLang === 'bn' ? ' is-active' : '') + '" role="tab" aria-selected="' + (activeLang === 'bn') + '" data-book-lang="bn">বাংলা</button>' +
            '</div>' +
            '<span class="rf-sep" aria-hidden="true"></span>'
          : '') +
        '<div class="rf-size-group" role="group" aria-label="Text size">' +
          '<button type="button" id="book-size-dec" class="rf-btn rf-btn--size" aria-label="Decrease text size">A&minus;</button>' +
          '<button type="button" id="book-size-val" class="rf-size-val" aria-label="Reset text size">100%</button>' +
          '<button type="button" id="book-size-inc" class="rf-btn rf-btn--size" aria-label="Increase text size">A+</button>' +
        '</div>' +
        '<span class="rf-sep" aria-hidden="true"></span>' +
        '<div class="rf-theme-wrap">' +
          '<button type="button" id="book-theme-toggle" class="rf-btn" aria-expanded="false" aria-controls="book-theme-popover" aria-label="Choose page color"></button>' +
          '<div id="book-theme-popover" class="rf-theme-popover" role="radiogroup" aria-label="Book page color" hidden>' +
            '<div class="rf-dogear-popover__head">Page Color</div>' +
            BOOK_THEMES.map(function (t) {
              return (
                '<button type="button" class="rf-theme-opt" role="radio" aria-checked="false" data-pick-book-theme="' + t.id + '">' +
                  '<span class="rf-theme-swatch rf-theme-swatch--' + t.swatch + '" aria-hidden="true"></span>' +
                  '<span>' + t.label + '</span>' +
                '</button>'
              );
            }).join('') +
          '</div>' +
        '</div>' +
        '<button type="button" id="book-single-toggle" class="rf-btn rf-btn--desk-only" aria-pressed="false" aria-label="Toggle single page reading mode"></button>' +
        '<button type="button" id="book-sound-toggle" class="rf-btn" aria-pressed="false" aria-label="Toggle page-turn sound" title="Toggle page-turn sound"></button>' +
        (hasChapters
          ? '<div class="rf-chapters-wrap">' +
              '<button type="button" id="book-chapters-toggle" class="rf-btn" aria-expanded="false" aria-controls="book-chapters-popover" aria-label="Jump to chapter" title="Chapters">' +
                '<svg class="rf-mode-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>' +
                '<span class="rf-btn-label">Chapters</span>' +
              '</button>' +
              '<div id="book-chapters-popover" class="rf-chapters-popover" hidden>' +
                '<div class="rf-dogear-popover__head">Chapters</div>' +
                '<div id="book-chapters-popover-list" class="rf-dogear-popover__list">' +
                  '<button type="button" class="rf-dogear-item rf-chapter-item" data-jump-chapter-page="1">' +
                    '<span>Table of Contents</span><strong>Page 1</strong>' +
                  '</button>' +
                  bookTocChapters.map(function (ch, idx) {
                    return (
                      '<button type="button" class="rf-dogear-item rf-chapter-item" data-jump-chapter-page="' + ch.start_page + '">' +
                        '<span>' + (idx + 1) + '. ' + escHtml(ch.title) + '</span>' +
                        '<strong>Page ' + ch.start_page + '</strong>' +
                      '</button>'
                    );
                  }).join('') +
                '</div>' +
              '</div>' +
            '</div>'
          : '') +
        '<div class="rf-dogear-wrap">' +
          '<button type="button" id="book-dogear-toggle" class="rf-btn" aria-expanded="false" aria-controls="book-dogear-popover" aria-label="Dog-eared pages" title="Dog-eared pages">' +
            '<svg class="rf-dogear-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z"/></svg>' +
            '<span class="rf-btn-label">Marks</span>' +
            '<span id="book-dogear-count" class="rf-dogear-count" hidden>0</span>' +
          '</button>' +
          '<div id="book-dogear-popover" class="rf-dogear-popover" hidden>' +
            '<div class="rf-dogear-popover__head">Folded Dog-Ears</div>' +
            '<div id="book-dogear-list"></div>' +
          '</div>' +
        '</div>';

      const langSwitch = document.getElementById('book-lang-switch');
      if (langSwitch) {
        langSwitch.addEventListener('click', function (e) {
          const btn = e.target.closest('[data-book-lang]');
          if (!btn) return;
          const next = btn.getAttribute('data-book-lang');
          if (!next || next === activeLang) return;
          activeLang = next;
          prefs.lang = activeLang;
          saveReaderPrefs(prefs);
          applyLanguageLive();
        });
      }

      document.getElementById('book-size-dec')?.addEventListener('click', function () {
        const i = SIZE_STEPS.indexOf(prefs.size);
        if (i > 0) { prefs.size = SIZE_STEPS[i - 1]; saveReaderPrefs(prefs); applyPrefsLive(); }
      });
      document.getElementById('book-size-inc')?.addEventListener('click', function () {
        const i = SIZE_STEPS.indexOf(prefs.size);
        if (i < SIZE_STEPS.length - 1) { prefs.size = SIZE_STEPS[i + 1]; saveReaderPrefs(prefs); applyPrefsLive(); }
      });
      document.getElementById('book-size-val')?.addEventListener('click', function () {
        if (prefs.size !== 'md') { prefs.size = 'md'; saveReaderPrefs(prefs); applyPrefsLive(); }
      });
      const thBtn = document.getElementById('book-theme-toggle');
      const thPop = document.getElementById('book-theme-popover');
      if (thBtn && thPop) {
        // Promote popover directly to <body> so position:fixed anchors to true viewport center (ZERO jump!)
        if (thPop.parentElement !== readerHost) {
          readerHost.appendChild(thPop);
        }
        thBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          const chPopC = document.getElementById('book-chapters-popover');
          if (chPopC && !chPopC.hidden) { chPopC.hidden = true; document.getElementById('book-chapters-toggle')?.setAttribute('aria-expanded', 'false'); }
          const dgPop = document.getElementById('book-dogear-popover');
          if (dgPop && !dgPop.hidden) {
            dgPop.hidden = true;
            document.getElementById('book-dogear-toggle')?.setAttribute('aria-expanded', 'false');
          }
          const open = thPop.hidden;
          thPop.hidden = !open;
          thBtn.setAttribute('aria-expanded', String(open));
        });
        thPop.addEventListener('click', function (e) {
          const opt = e.target.closest('[data-pick-book-theme]');
          if (!opt) return;
          prefs.theme = opt.getAttribute('data-pick-book-theme') || 'white';
          saveReaderPrefs(prefs);
          applyPrefsLive();
          thPop.hidden = true;
          thBtn.setAttribute('aria-expanded', 'false');
        });
        onR(document, 'click', function (e) {
          if (!thPop.hidden && !thPop.contains(e.target) && !thBtn.contains(e.target)) {
            thPop.hidden = true;
            thBtn.setAttribute('aria-expanded', 'false');
          }
        });
      }

      const syncSoundBtn = function () {
        const sb = document.getElementById('book-sound-toggle');
        if (!sb) return;
        const isOff = PaperSound.isMuted();
        sb.setAttribute('aria-pressed', String(!isOff));
        sb.setAttribute('title', isOff ? 'Sound muted (Tap to enable)' : 'Page sound on (Tap to mute)');
        sb.classList.toggle('is-muted', isOff);
        sb.innerHTML = isOff
          ? '<svg class="rf-mode-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg><span class="rf-btn-label">Muted</span>'
          : '<svg class="rf-mode-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg><span class="rf-btn-label">Sound</span>';
      };
      syncSingleModeBtn();
      document.getElementById('book-single-toggle')?.addEventListener('click', toggleDesktopSinglePageMode);
      syncSoundBtn();
      document.getElementById('book-sound-toggle')?.addEventListener('click', function () {
        PaperSound.unlock();
        const nowMuted = PaperSound.toggleMute();
        syncSoundBtn();
        if (!nowMuted) PaperSound.playTurn(true);
      });

      const chBtn = document.getElementById('book-chapters-toggle');
      const chPop = document.getElementById('book-chapters-popover');
      if (chBtn && chPop) {
        if (chPop.parentElement !== readerHost) {
          readerHost.appendChild(chPop);
        }
        chBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          const dgP = document.getElementById('book-dogear-popover');
          if (dgP && !dgP.hidden) {
            dgP.hidden = true;
            document.getElementById('book-dogear-toggle')?.setAttribute('aria-expanded', 'false');
          }
          const thP = document.getElementById('book-theme-popover');
          if (thP && !thP.hidden) {
            thP.hidden = true;
            document.getElementById('book-theme-toggle')?.setAttribute('aria-expanded', 'false');
          }
          const open = chPop.hidden;
          chPop.hidden = !open;
          chBtn.setAttribute('aria-expanded', String(open));
          if (open) {
            const bounds = getCurrentVisiblePageBounds(currentPos);
            const curPg = bounds.activePage;
            let activeChPage = curPg === 1 ? 1 : 0;
            bookTocChapters.forEach(function (c) {
              if (curPg >= c.start_page) activeChPage = c.start_page;
            });
            chPop.querySelectorAll('[data-jump-chapter-page]').forEach(function (btn) {
              const p = parseInt(btn.getAttribute('data-jump-chapter-page'), 10);
              btn.classList.toggle('is-active', p === activeChPage);
            });
          }
        });
        chPop.addEventListener('click', function (e) {
          const item = e.target.closest('[data-jump-chapter-page]');
          if (!item) return;
          const p = parseInt(item.getAttribute('data-jump-chapter-page'), 10);
          chPop.hidden = true;
          chBtn.setAttribute('aria-expanded', 'false');
          if (Number.isFinite(p) && p >= 1) {
            PaperSound.unlock();
            jumpToPhysicalPage(p);
          }
        });
        onR(document, 'click', function (e) {
          if (!chPop.hidden && !chPop.contains(e.target) && !chBtn.contains(e.target)) {
            chPop.hidden = true;
            chBtn.setAttribute('aria-expanded', 'false');
          }
        });
      }

      const dgBtn = document.getElementById('book-dogear-toggle');
      const dgPop = document.getElementById('book-dogear-popover');
      if (dgBtn && dgPop) {
        if (dgPop.parentElement !== readerHost) {
          readerHost.appendChild(dgPop);
        }
        dgBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          const chP2 = document.getElementById('book-chapters-popover');
          if (chP2 && !chP2.hidden) { chP2.hidden = true; document.getElementById('book-chapters-toggle')?.setAttribute('aria-expanded', 'false'); }
          const thP2 = document.getElementById('book-theme-popover');
          if (thP2 && !thP2.hidden) { thP2.hidden = true; document.getElementById('book-theme-toggle')?.setAttribute('aria-expanded', 'false'); }
          const open = dgPop.hidden;
          dgPop.hidden = !open;
          dgBtn.setAttribute('aria-expanded', String(open));
        });
        dgPop.addEventListener('click', function (e) {
          const jump = e.target.closest('[data-jump-page]');
          if (!jump) return;
          const targetPage = parseInt(jump.getAttribute('data-jump-page'), 10);
          dgPop.hidden = true;
          dgBtn.setAttribute('aria-expanded', 'false');
          if (Number.isFinite(targetPage)) jumpToPhysicalPage(targetPage);
        });
        onR(document, 'click', function (e) {
          if (!dgPop.hidden && !dgPop.contains(e.target) && !dgBtn.contains(e.target)) {
            dgPop.hidden = true;
            dgBtn.setAttribute('aria-expanded', 'false');
          }
        });
      }
    }

    if (prevBtn) onR(prevBtn, 'click', function () { animateProgrammaticTurn(-1); });
    if (nextBtn) onR(nextBtn, 'click', function () { animateProgrammaticTurn(1); });
    if (mobPrevBtn) onR(mobPrevBtn, 'click', function () { animateProgrammaticTurn(-1); });
    if (mobNextBtn) onR(mobNextBtn, 'click', function () { animateProgrammaticTurn(1); });
    onR(window, 'keydown', function (e) {
      if (e.key === 'ArrowRight') animateProgrammaticTurn(1);
      else if (e.key === 'ArrowLeft') animateProgrammaticTurn(-1);
    });

    // Responsive Resize Handler (Only remounts deck if switching Mobile <-> Desktop!)
    function handleReaderViewportChange() {
      if (mySessionId !== activeReaderSessionId) return;
      cachedStageRect = null;
      finalizePendingTurnIfNeeded();
      const flowAnchor = isFlowChapterBook ? captureCurrentFlowAnchor() : null;
      const curPhys = positionToPhys(currentPos, isMobile);
      isNarrowViewport = window.innerWidth < 860;
      const nextSingle = isNarrowViewport || desktopSinglePage;
      const modeChanged = nextSingle !== isMobile;
      isMobile = nextSingle;
      layoutBookDimensions();
      if (isFlowChapterBook) {
        const repaginated = runFlowRepagination(false, modeChanged);
        if (repaginated || modeChanged) {
          if (flowAnchor) currentPos = physToPosition(resolvePhysForFlowAnchor(flowAnchor), isMobile);
          mountPersistentDeck();
        } else {
          syncRestingDeck();
        }
      } else if (modeChanged) {
        currentPos = physToPosition(curPhys, isMobile);
        mountPersistentDeck();
      } else {
        syncRestingDeck();
      }
    }

    let resizeTimer = null;
    onR(window, 'resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(handleReaderViewportChange, 140);
    });
    onR(window, 'orientationchange', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(handleReaderViewportChange, 180);
    });

    cleanupRafsFn = function () {
      clearTimeout(resizeTimer);
      clearTimeout(flowRepaginateTimer);
      if (settleRaf !== null) { cancelAnimationFrame(settleRaf); settleRaf = null; }
      if (wheelRaf !== null) { cancelAnimationFrame(wheelRaf); wheelRaf = null; }
      if (hoverPeelRaf !== null) { cancelAnimationFrame(hoverPeelRaf); hoverPeelRaf = null; }
    };

    let initialBootComplete = false;
    activeReaderRefreshLayout = function () {
      if (!initialBootComplete) return;
      handleReaderViewportChange();
    };

    document.title = getBookTitle() + ' — Duburi Books';
    buildFloatingBar();
    applyPrefsLive();

    // Wait for fullscreen sizing to settle (if entering fullscreen) so pagination & deck mount run ONLY ONCE!
    if (opts && opts.fsSettlePromise && typeof opts.fsSettlePromise.then === 'function') {
      await opts.fsSettlePromise;
      if (mySessionId !== activeReaderSessionId) return;
    }

    requestAnimationFrame(function () {
      if (mySessionId !== activeReaderSessionId) return;
      isNarrowViewport = window.innerWidth < 860;
      isMobile = isNarrowViewport || desktopSinglePage;
      layoutBookDimensions();
      if (isFlowChapterBook) {
        runFlowRepagination(false, true);
      }
      renderDogEarPopover();
      mountPersistentDeck();
      initialBootComplete = true;
      revealBookReader();
    });
  }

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
        return (
          '<article class="book-admin-card">' +
            '<div class="book-admin-card__thumb"><img src="' + escHtml(cover) + '" loading="lazy" decoding="async" alt=""></div>' +
            '<div class="book-admin-card__body">' +
              '<div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;">' +
                '<span class="eco-tag ' + (isPub ? 'eco-tag--live' : 'eco-tag--info') + '">' + (isPub ? 'Published' : 'Draft') + '</span>' +
                '<span class="eco-tag eco-tag--info">' + escHtml(b.category || 'Reflections') + '</span>' +
                (b.product_code ? '<span class="eco-tag eco-tag--info">' + escHtml(b.product_code) + '</span>' : '') +
                (b.access_type === 'premium' ? '<span class="eco-tag eco-tag--prem">Premium' + (b.price ? (' &middot; ' + escHtml(b.price)) : '') + '</span>' : '<span class="eco-tag eco-tag--free">Free</span>') +
                (isPrivateBook(b) ? '<span class="eco-tag eco-tag--live">&#128274; Private (' + normalizeBookAllowedUsers(b.allowed_users).length + ')</span>' : '') +
                '<span class="book-admin-card__meta">' + ((Number(b.chapter_count) > 0 && pCount === 0) ? (Number(b.chapter_count) + (Number(b.chapter_count) === 1 ? ' chapter (auto-paginated)' : ' chapters (auto-paginated)')) : (pCount + (pCount === 1 ? ' interior page' : ' interior pages'))) + '</span>' +
              '</div>' +
              '<h3 class="book-admin-card__title">' + escHtml(b.title_en || b.title_bn) + '</h3>' +
              (b.title_bn ? '<p class="book-admin-card__bn">' + escHtml(b.title_bn) + '</p>' : '') +
              '<div class="book-admin-card__meta">By ' + escHtml(b.author_en || 'Duburi') + '</div>' +
              '<div class="book-admin-card__actions">' +
                '<button type="button" class="studio-btn studio-btn--primary" data-bk-edit="' + escHtml(b.id) + '">Edit Pages</button>' +
                '<button type="button" class="studio-wcard__feat-btn studio-wcard__feat-btn--sm' + (isFeat ? ' is-featured' : '') + '" data-bk-feat="' + escHtml(b.id) + '" aria-pressed="' + isFeat + '" title="' + (isFeat ? 'Remove from Homepage Featured Books' : 'Feature on Homepage') + '">' + (isFeat ? '&#9733;' : '&#9734;') + '</button>' +
                '<button type="button" class="studio-wcard__feat-btn studio-wcard__feat-btn--sm' + (isPrivateBook(b) ? ' is-featured' : '') + '" data-bk-access="' + escHtml(b.id) + '" title="' + (isPrivateBook(b) ? ('Private (' + normalizeBookAllowedUsers(b.allowed_users).length + ' users) — Manage Access') : 'Members Only — Manage Private Access') + '" aria-label="Manage book user access"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></button>' +
                '<a href="book.html?slug=' + encodeURIComponent(b.slug) + '" class="studio-btn studio-btn--subtle" style="text-decoration:none;">Open Reader &#8599;</a>' +
                '<button type="button" class="studio-wcard__icon-del studio-wcard__icon-del--sm" data-bk-del="' + escHtml(b.id) + '" aria-label="Delete book" title="Delete book">' +
                  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>' +
                '</button>' +
              '</div>' +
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
    initHomeFeaturedBooksSection();
    initBooksLibraryPage();
    if (!document.getElementById('duburi-book-fs-overlay')) {
      initBookReaderPage();
    }
    initBooksAdminPanel();
  });
})();
