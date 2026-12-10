(function () {
  'use strict';
  const validateAvifWebpFile = window.DuburiCore.validateAvifWebpFile;
  const showToast = window.DuburiCore.showToast;
  const clampNum = window.DuburiCore.clampNum;
  const makeSlug = window.DuburiCore.makeSlug;
  const toBnDigits = window.DuburiCore.toBnDigits;
  const escHtml = window.DuburiCore.escHtml;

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

  const DUMMY_BOOK = {"id": "book-surface-to-depth", "slug": "from-the-surface-to-the-depth", "title_en": "From the Surface to the Depths", "title_bn": "অগভীরতা থেকে গভীরতায়", "author_en": "Duburi", "author_bn": "ডুবুরি এডিটোরিয়াল", "cover_url": "assets/img/illus-writing-cover.webp", "cover_title": "From the Surface to the Depths", "cover_subtitle": "অগভীরতা থেকে গভীরতায়", "cover_author": "Duburi", "category": "Reflections", "featured": true, "status": "published", "created_at": "2026-12-01T00:00:00.000Z", "pages": [{"page_number": 1, "content_en": "## Chapter I · The Noise of the Surface\n\nThere is a quiet exhaustion that does not come from heavy labor. It comes from spending entire weeks skimming across the surface of our own lives—checking, reacting, hurrying from one small urgency to the next while the heart never gets a single silent minute to settle.\n\nWe recite prayers at the speed of our notifications. We carry good intentions, yet leave them no stillness in which to take root.\n\n> The ocean is restless only where the wind meets its skin. Descend a few quiet fathoms, and the storm above loses its voice.\n\nThis short volume is an invitation to step beneath the hurry—one deliberate page, one honest pause, and one sincere breath at a time.", "content_bn": "## অধ্যায় ১ · উপরিভাগের কোলাহল\n\nএক ধরনের নীরব ক্লান্তি আছে, যা কেবল কায়িক পরিশ্রম থেকে আসে না। এটি আসে সপ্তাহের পর সপ্তাহ নিজের জীবনের উপরিভাগ ছুঁয়ে ভেসে থাকার কারণে—এক ব্যস্ততা থেকে আরেক ব্যস্ততায় ছুটতে ছুটতে হৃদয় কখনো এক মিনিট স্থির হয়ে বসার সুযোগ পায় না।\n\nআমরা নামাজ পড়ি নোটিফিকেশনের গতিতে। আমাদের ভেতর ভালো নিয়ত থাকে, কিন্তু সেগুলো শিকড় গাড়ার মতো নীরবতা পায় না।\n\n> সমুদ্র অশান্ত থাকে কেবল তার উপরিভাগেই, যেখানে বাতাস আছড়ে পড়ে। কয়েক হাত গভীরে নামলেই ওপরের ঝড় তার শব্দ হারিয়ে ফেলে।\n\nএই ছোট্ট বইটি সেই তাড়াহুড়োর নিচে নেমে আসার একটি শান্ত আহ্বান—একটি করে পৃষ্ঠা, একটি করে সৎ বিরতি, এবং একটি করে সচেতন নিঃশ্বাসের মাধ্যমে।"}, {"page_number": 2, "content_en": "## Chapter II · Learning to Pause Before Dawn\n\nBefore the street wakes and before the first screen lights up, there is a narrow window of mercy. In those quiet minutes around Fajr, the soul is still unguarded by pride or noise.\n\nYou do not need an elaborate schedule to begin. Start with **ten protected minutes** where your first spoken words belong solely to Allah.\n\nRead a single page of the Qur’an slowly enough to notice how your chest responds. Sit with one verse until it stops feeling like text on paper and begins to sound like guidance addressed directly to your heart.", "content_bn": "## অধ্যায় ২ · ফজরের আগে থেমে দাঁড়ানো\n\nরাস্তা জেগে ওঠার আগে এবং ফোনের পর্দা জ্বলে ওঠার আগে রহমতের এক সংক্ষিপ্ত জানালা খোলা থাকে। ফজরের সেই নীরব মুহূর্তগুলোতে অন্তর তখনো অহংকার বা কোলাহলের আবরণে ঢাকা পড়ে না।\n\nশুরু করার জন্য জটিল কোনো রুটিনের প্রয়োজন নেই। কেবল **দশটি সুরক্ষিত মিনিট** দিয়ে শুরু করুন, যেখানে আপনার দিনের প্রথম সচেতন শব্দগুলো কেবল আল্লাহর জন্যই থাকবে।\n\nকুরআনের একটি পৃষ্ঠা এতটা ধীরে পড়ুন যেন বুঝতে পারেন আপনার হৃদয় কীভাবে সাড়া দিচ্ছে। একটি আয়াতের সামনে থেমে থাকুন, যতক্ষণ না তা কেবল কাগজের লেখা না থেকে সরাসরি আপনার অন্তরের পথনির্দেশ হয়ে ওঠে।"}, {"page_number": 3, "content_en": "## Chapter III · The Hidden Stitching of Sincerity\n\nAn old bookbinder once pointed to the linen thread hidden deep inside a book’s spine. Once the cloth cover is pressed over it, no reader ever sees those stitches—yet if the craftsman grows careless with what is unseen, the entire volume falls apart the moment it is opened.\n\nSo it is with *ikhlas*—sincerity. Public moments may attract admiration, but it is the **unseen acts of devotion** that hold a believer’s life together when hardship arrives.\n\n> A lamp lit before dawn does not ask who noticed its glow. It burns steadily because its oil was poured for the One who never sleeps.", "content_bn": "## অধ্যায় ৩ · ইখলাসের অদৃশ্য সেলাই\n\nএক প্রবীণ বই বাঁধাইকার একবার একটি বইয়ের মেরুদণ্ডের ভেতর লুকানো সুতার সেলাই দেখিয়েছিলেন। ওপরে কাপড়ের মলাট বসে গেলে কোনো পাঠক আর সেই সেলাই দেখতে পায় না—অথচ কারিগর যদি সেই অদৃশ্য সেলাইয়ে অবহেলা করেন, তবে বইটি খুলতেই পুরোটা খুলে পড়ে যায়।\n\n*ইখলাস* বা আন্তরিকতাও ঠিক তেমনই। প্রকাশ্য কাজ হয়তো মানুষের প্রশংসা আনে, কিন্তু কঠিন সময়ে মুমিনের জীবনকে শক্তভাবে ধরে রাখে সেই **অদৃশ্য ইবাদতগুলোই**।\n\n> ভোরের আগে জ্বলা প্রদীপ কখনো জিজ্ঞেস করে না কে তার আলো দেখল। তা স্থিরভাবে জ্বলে ওঠে সেই মহান রবের জন্য, যিনি কখনো ঘুমান না।"}, {"page_number": 4, "content_en": "## Chapter IV · Gratitude Inside Ordinary Days\n\nWe often wait for dramatic relief before saying *Alhamdulillah* with our whole heart. Yet the Prophet ﷺ asked Allah for *qalban shaakirah*—a deeply grateful heart that sees mercy inside ordinary afternoons.\n\nNotice three quiet gifts today that never asked for applause: the steady rhythm of your breathing, the unseen harms turned away from your home, and the fact that your heart still longs to return to its Lord.\n\nGratitude does not deny sorrow; it simply refuses to let temporary heaviness erase the memory of a Lord who has carried you through every storm thus far.", "content_bn": "## অধ্যায় ৪ · সাধারণ দিনের মাঝে কৃতজ্ঞতা\n\nআমরা প্রায়ই পূর্ণ হৃদয়ে *আলহামদুলিল্লাহ* বলার জন্য বড় কোনো সুখবরের অপেক্ষা করি। অথচ নবী ﷺ আল্লাহর কাছে চেয়েছিলেন *ক্বলবান শাকেরা*—এমন এক কৃতজ্ঞ হৃদয়, যা সাধারণ বিকেলের ভেতরেও আল্লাহর মমতা দেখতে পায়।\n\nআজকের দিনের এমন তিনটি নীরব নেয়ামত খেয়াল করুন যা কখনো করতালি চায়নি: আপনার শ্বাস-প্রশ্বাসের শান্ত ছন্দ, আপনার ঘর থেকে অদৃশ্যভাবে সরে যাওয়া বহু বিপদ, আর রবের দিকে ফিরে যাওয়ার জন্য আপনার হৃদয়ের ভেতরের সেই নীরব ব্যাকুলতা।\n\nকৃতজ্ঞতা কখনো দুঃখকে অস্বীকার করে না; বরং সাময়িক ভার যেন আপনাকে সেই মহান রবকে ভুলিয়ে না দেয়, যিনি প্রতিটি ঝড়ের ভেতর দিয়ে আপনাকে এতদূর বয়ে এনেছেন।"}, {"page_number": 5, "content_en": "## Chapter V · Parenting the Nafs With Patience\n\nPerfectionism disguises itself as high ambition, yet it quietly destroys consistency. We promise ourselves sudden transformation overnight, burn out by Thursday, and conclude that we are incapable of change.\n\nProphetic wisdom teaches gradualism. A compassionate parent does not abandon a child the first time they stumble, nor demand a marathon on the first morning.\n\nChoose one **modest daily anchor** you can keep even on your hardest day—two unhurried rak’ahs, five minutes of evening *adhkar*, or one honest pause before reacting in anger. Guard that small rhythm until it becomes who you are.", "content_bn": "## অধ্যায় ৫ · ধৈর্যের সাথে নাফসের পরিচর্যা\n\nনিখুঁত হওয়ার মোহ অনেক সময় উচ্চাকাঙ্ক্ষার ছদ্মবেশে আসে, অথচ নীরবে তা আমাদের ধারাবাহিকতাকে ভেঙে দেয়। আমরা রাতারাতি পুরো জীবন বদলে ফেলার প্রতিজ্ঞা করি, দু-তিন দিনেই ক্লান্ত হয়ে পড়ি, আর তারপর ভেবে নিই—আমাদের দ্বারা বোধহয় আর বদলানো সম্ভব নয়।\n\nনববী প্রজ্ঞা আমাদের শেখায় ক্রমান্বয়ে এগিয়ে চলার শিল্প। একজন মমতাময় অভিভাবক সন্তান প্রথমবার হোঁচট খেলেই তাকে ছেড়ে দেন না, আবার প্রথম দিনেই তাকে দৌড় প্রতিযোগিতায় নামিয়ে দেন না।\n\nএমন একটি **ছোট্ট দৈনন্দিন আমল** বেছে নিন, যা আপনার সবচেয়ে ব্যস্ত ও কঠিন দিনেও ধরে রাখতে পারবেন—দুই রাকাত ধীরস্থির নামাজ, সন্ধ্যার পাঁচ মিনিটের আজকার, কিংবা রাগের মুহূর্তে নিজেকে সামলে নেওয়ার একটি সৎ বিরতি।"}, {"page_number": 6, "content_en": "## Chapter VI · Letting the Seed Settle\n\nA farmer does not dig up his field every afternoon to check whether the seed has turned into a tree. He softens the soil, waters it faithfully, shields it from harsh winds, and trusts the unseen work Allah performs beneath the earth.\n\nTreat your own heart with that same dignified patience. Whenever you slip, decline the invitation to despair. Make fresh wudu, whisper *Astaghfirullah* with genuine hope, and take the very next calm step forward.\n\n> You do not need to repair your entire life tonight. Only step one layer deeper than yesterday—from the surface, into the depth.", "content_bn": "## অধ্যায় ৬ · বীজটিকে শিকড় গাড়তে দিন\n\nএকজন কৃষক প্রতিদিন বিকেলে মাটি খুঁড়ে দেখেন না তাঁর রোপণ করা বীজটি গাছ হলো কি না। তিনি যত্ন করে মাটি নরম করেন, নিয়মিত পানি দেন, ঝোড়ো বাতাস থেকে আগলে রাখেন এবং মাটির নিচে আল্লাহর অদৃশ্য কাজের ওপর ভরসা রাখেন।\n\nনিজের হৃদয়ের সঙ্গেও সেই মর্যাদাপূর্ণ ধৈর্য রাখুন। যখনই পা পিছলে যাবে, হতাশার আমন্ত্রণ ফিরিয়ে দিন। নতুন করে ওযু করুন, আশাবাদী হৃদয়ে *আস্তাগফিরুল্লাহ* বলুন এবং শান্তভাবে পরবর্তী ছোট্ট পদক্ষেপটি নিন।\n\n> আজ রাতেই পুরো জীবন বদলে ফেলতে হবে না। গতকালের চেয়ে কেবল এক স্তর গভীরে নামুন—অগভীরতা ছেড়ে গভীরতার প্রশান্ত আলোয়।"}]};

  /* ========================================================================
     SHARED HELPERS
     ======================================================================== */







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
      // v181: Mobile baseline is 14.5px at 100% (md); migrate saved mobile zoom once cleanly while keeping desktop unchanged
      const savedVer = Number(p.bookSizeVer) || 0;
      const isMobileVw = typeof window !== 'undefined' && window.innerWidth < 860;
      if (savedVer < 122 || (savedVer < 181 && isMobileVw)) {
        sz = 'md';
        try {
          p.size = 'md';
          p.bookSizeVer = 181;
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
      prev.bookSizeVer = 181;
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

        if (rawLines.length > 1) {
          return rawLines.map(function (ln) {
            return '<p>' + formatBookInlineWithFootnotes(ln.trim()) + '</p>';
          }).join('');
        }
        return '<p>' + formatBookInlineWithFootnotes(t) + '</p>';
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
  const BOOK_CACHE_TTL_MS = 180000;
  const BOOK_MEM_CACHE = new Map();
  const BOOK_INFLIGHT = new Map();

  function normalizeBookPayload(data) {
    const pages = Array.isArray(data.pages) ? data.pages : [];
    const chs = Array.isArray(data.book_chapters) ? data.book_chapters : [];
    return {
      source: 'd1',
      book: data.book,
      pages: pages,
      book_chapters: chs,
      is_preview: Boolean(data.is_preview),
      total_pages: Number(data.total_pages) || pages.length,
      total_chapters: Number(data.total_chapters) || chs.length
    };
  }

  function storeBookCache(cacheKey, payload) {
    if (!cacheKey || !payload || !payload.book) return;
    const ts = Date.now();
    BOOK_MEM_CACHE.set(cacheKey, { ts: ts, payload: payload });
    if (BOOK_MEM_CACHE.size > 12) {
      const oldestKey = BOOK_MEM_CACHE.keys().next().value;
      if (oldestKey) BOOK_MEM_CACHE.delete(oldestKey);
    }
    // Defer sessionStorage serialization so JSON.stringify never blocks opening animation frames
    setTimeout(function () {
      try {
        sessionStorage.setItem(BOOK_SESSION_CACHE_KEY + ':' + cacheKey, JSON.stringify(Object.assign({ ts: ts }, payload)));
      } catch (_) {}
    }, 700);
  }

  function readBookCacheFast(slugOrId) {
    const cacheKey = String(slugOrId || '').trim().toLowerCase();
    if (!cacheKey) return null;
    const now = Date.now();
    const mem = BOOK_MEM_CACHE.get(cacheKey);
    if (mem && mem.payload && mem.payload.book && (now - mem.ts) < BOOK_CACHE_TTL_MS) {
      return mem.payload;
    }
    try {
      const raw = sessionStorage.getItem(BOOK_SESSION_CACHE_KEY + ':' + cacheKey);
      if (raw) {
        const cached = JSON.parse(raw);
        if (cached && cached.book && (now - (cached.ts || 0)) < BOOK_CACHE_TTL_MS) {
          const payload = normalizeBookPayload(cached);
          payload.source = cached.source || 'd1';
          BOOK_MEM_CACHE.set(cacheKey, { ts: cached.ts || now, payload: payload });
          return payload;
        }
      }
    } catch (_) {}
    return null;
  }

  function clearAllBookCaches() {
    BOOK_MEM_CACHE.clear();
    try {
      Object.keys(sessionStorage).forEach(function (k) {
        if (k.startsWith(BOOK_SESSION_CACHE_KEY + ':')) sessionStorage.removeItem(k);
      });
    } catch (_) {}
  }

  function fetchBookNetworkDedup(slugOrId, allowDraft) {
    const cacheKey = String(slugOrId || '').trim().toLowerCase();
    const inflightKey = (allowDraft ? 'draft:' : 'pub:') + cacheKey;
    if (BOOK_INFLIGHT.has(inflightKey)) return BOOK_INFLIGHT.get(inflightKey);

    const p = fetch('/api/books/' + encodeURIComponent(slugOrId), {
      credentials: 'include',
      headers: workerAuthHeaders({ 'Accept': 'application/json' })
    }).then(function (res) {
      if (!res.ok) return null;
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      return ct.includes('application/json') ? res.json() : null;
    }).then(function (data) {
      if (data && data.ok && data.book) {
        const payload = normalizeBookPayload(data);
        if (!allowDraft && cacheKey) storeBookCache(cacheKey, payload);
        return payload;
      }
      return null;
    }).catch(function () { return null; }).finally(function () {
      BOOK_INFLIGHT.delete(inflightKey);
    });

    BOOK_INFLIGHT.set(inflightKey, p);
    return p;
  }

  async function apiGetBook(slugOrId, allowDraft) {
    const cacheKey = String(slugOrId || '').trim().toLowerCase();
    if (!allowDraft && cacheKey) {
      const cached = readBookCacheFast(cacheKey);
      if (cached && !cached.is_preview) {
        fetchBookNetworkDedup(slugOrId, false);
        return cached;
      }
    }

    const fetched = await fetchBookNetworkDedup(slugOrId, allowDraft);
    if (fetched) return fetched;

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
    clearAllBookCaches();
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

  function formatBookReadCount(cnt) {
    const n = Math.max(0, parseInt(cnt, 10) || 0);
    return n + (n === 1 ? ' read' : ' reads');
  }

  async function apiRecordBookRead(slugOrId) {
    const sess = getActiveBookSession();
    if (!sess || !sess.email || !slugOrId) return null;
    try {
      await ensureBookWorkerSession();
      const res = await fetch('/api/books/' + encodeURIComponent(slugOrId) + '/read', {
        method: 'POST',
        credentials: 'include',
        headers: workerAuthHeaders({ 'Accept': 'application/json' })
      });
      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      if (data && data.ok && typeof data.read_count === 'number') {
        const label = formatBookReadCount(data.read_count);
        document.querySelectorAll('[data-book-read-count]').forEach(function (el) {
          const k = el.getAttribute('data-book-read-count') || '';
          if (k === data.slug || k === data.book_id || k === String(slugOrId)) {
            el.textContent = label;
          }
        });
      }
      return data;
    } catch (_) {
      return null;
    }
  }

  async function apiDeleteBook(bookId) {
    clearAllBookCaches();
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

    const backFaceInnerHtml = backCoverSrc
      ? '<img class="book-3d__img" data-back-src="' + escHtml(backCoverSrc) + '" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAAABAAEAAAIBRAA7" decoding="async" alt="' + escHtml(ariaTitle) + ' — Back Cover">' +
        '<span class="book-3d__spine book-3d__spine--back" aria-hidden="true"></span>' +
        '<span class="book-3d__sheen" aria-hidden="true"></span>'
      : '<div class="book-3d__back-default">' +
          '<span class="book-3d__back-emblem" aria-hidden="true">' + DUBURI_EMBLEM_SVG + '</span>' +
          '<span class="book-3d__back-imprint">DUBURI EDITIONS</span>' +
          '<strong class="book-3d__back-title">' + escHtml(ariaTitle) + '</strong>' +
          '<span class="book-3d__back-author">' + escHtml(bAuthor) + '</span>' +
          '<span class="book-3d__back-motto">From the surface to the depths.</span>' +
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
        '<span class="book-3d-pages-hint">' +
          (b.category ? (escHtml(b.category) + ' &middot; ') : '') +
          ((Number(b.chapter_count) > 0 && pageCount === 0) ? (Number(b.chapter_count) + (Number(b.chapter_count) === 1 ? ' chapter' : ' chapters')) : (totalLeaves + ' pages')) +
          ' &middot; <span class="book-read-stat" title="Unique account reads">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.6"/></svg>' +
            '<span data-book-read-count="' + escHtml(b.slug || b.id) + '">' + formatBookReadCount(b.read_count) + '</span>' +
          '</span>' +
        '</span>' +
      '</div>'
    );
  }

  // Same-Page Fullscreen 3D Book Reader Overlay Controller (index.html & library.html)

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


  window.__DuburiBooks = {
    BOOK_THEMES,
    DEFAULT_BOOK_FORMATTING,
    DEFAULT_COVER,
    DUBURI_EMBLEM_SVG,
    DUMMY_BOOK,
    ICON_MOON_SVG,
    ICON_SUN_SVG,
    SIZE_LABELS,
    SIZE_STEPS,
    apiDeleteBook,
    apiGetBook,
    apiListBooks,
    apiRecordBookRead,
    apiSaveBook,
    apiUploadBookAudio,
    apiUploadBookMedia,
    applyBookFormattingVars,
    checkBookReadAccess,
    clampNum,
    computeBookPageStats,
    deleteBookR2Media,
    escHtml,
    formatBookAudioTime,
    formatBookInlineWithFootnotes,
    formatBookPriceLabel,
    formatInlineBookText,
    getActiveBookSession,
    getReaderPrefs,
    getWorkerToken,
    isBookR2MediaUrl,
    isPremiumBook,
    isPrivateBook,
    isSafeBookImageUrl,
    normalizeBookAllowedUsers,
    normalizeBookSpaces,
    parseBookListLine,
    parseInlineBookImageToken,
    populateBookCategorySelect,
    readAllUsersForBookAccess,
    readBookCategories,
    readBookHomeSettings,
    renderBookNestedList,
    renderBookPageMarkdown,
    renderBookTableBlock,
    resolveBookAudioSrc,
    resolveCoverPrint,
    sanitizeBookFormatting,
    saveBookHomeSettings,
    saveReaderPrefs,
    setWorkerToken,
    showToast,
    toBnDigits,
    validateAvifWebpFile
  };

  // Ensure book reading typography (Literata + Lora) is loaded when opening 3D reader overlay from library/homepage
  function ensureBookReaderFonts() {
    if (document.querySelector('link[href*="Literata"]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Literata:ital,opsz,wght@0,7..72,400..600;1,7..72,400..500&family=Lora:ital,wght@0,400..700;1,400..600&display=swap';
    document.head.appendChild(link);
  }

  function loadScriptOnce(src, checkLoaded) {
    return new Promise(function (resolve, reject) {
      if (typeof checkLoaded === 'function' && checkLoaded()) { resolve(); return; }
      const base = src.split('?')[0];
      const existing = document.querySelector('script[src*="' + base + '"]');
      if (existing) {
        if (typeof checkLoaded === 'function' && checkLoaded()) { resolve(); return; }
        existing.addEventListener('load', function () { resolve(); }, { once: true });
        existing.addEventListener('error', function () { reject(new Error('Failed to load ' + base)); }, { once: true });
        return;
      }
      const s = document.createElement('script');
      s.src = src;
      s.async = false;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('Failed to load ' + base)); };
      document.body.appendChild(s);
    });
  }

  // Inject full-screen 3D Book Reader overlay DOM lazily on first hover/open if not pre-rendered in HTML
  function ensureBookOverlayDom() {
    if (document.getElementById('duburi-book-fs-overlay')) return;
    if (document.body && document.body.classList.contains('page-book-reader')) return;
    const host = document.createElement('div');
    host.id = 'duburi-book-fs-overlay';
    host.className = 'duburi-book-fs-overlay';
    host.setAttribute('role', 'dialog');
    host.setAttribute('aria-modal', 'true');
    host.setAttribute('aria-label', 'Duburi 3D Book Reader');
    host.hidden = true;
    host.innerHTML =
      '<button type="button" id="book-overlay-close-btn" class="book-overlay-close-btn" aria-label="Close Book">' +
        '<span aria-hidden="true">&times;</span><span>Close Book</span>' +
      '</button>' +
      '<div id="book-page-status" class="book-page-status" aria-live="polite">Front Cover</div>' +
      '<button type="button" id="book-prev-btn" class="book-edge-nav book-edge-nav--prev" aria-label="Previous page">&larr;</button>' +
      '<button type="button" id="book-next-btn" class="book-edge-nav book-edge-nav--next" aria-label="Next page">&rarr;</button>' +
      '<div id="book-reader-viewport" class="book-viewport">' +
        '<div id="book-open-loader" class="book-open-loader" aria-hidden="true"></div>' +
        '<div id="book-physical-shell" class="book-physical-shell">' +
          '<span class="book-desk-shadow" aria-hidden="true"></span>' +
          '<div id="book-stack-left" class="book-stack book-stack--left is-empty" aria-hidden="true"></div>' +
          '<div id="book-flip-stage" class="book-flip-stage" aria-label="Interactive book pages"></div>' +
          '<div id="book-stack-right" class="book-stack book-stack--right" aria-hidden="true"></div>' +
        '</div>' +
        '<div class="book-mobile-nav" role="group" aria-label="Turn book pages">' +
          '<button type="button" id="book-mob-prev" class="book-mob-nav-btn" aria-label="Previous page">' +
            '<span class="book-mob-nav-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg></span>' +
            '<span>Prev</span>' +
          '</button>' +
          '<button type="button" id="book-mob-next" class="book-mob-nav-btn" aria-label="Next page">' +
            '<span>Next</span>' +
            '<span class="book-mob-nav-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg></span>' +
          '</button>' +
        '</div>' +
      '</div>' +
      '<div id="book-float-bar" class="reader-float-bar" role="toolbar" aria-label="Book reading controls"></div>';
    document.body.appendChild(host);
  }

  // Lazy-load 3D Book Reader + Audio/Overlay helper on demand for index.html & library.html
  let bookReaderLoadPromise = null;
  function loadBookReaderModule() {
    ensureBookOverlayDom();
    ensureBookReaderFonts();
    if (typeof window.__duburiOpenBookOverlay === 'function') return Promise.resolve();
    if (bookReaderLoadPromise) return bookReaderLoadPromise;
    bookReaderLoadPromise = loadScriptOnce(
      'assets/js/duburi-reader-audio.js?v=187',
      function () { return Boolean(window.__DuburiReaderMedia); }
    ).then(function () {
      return loadScriptOnce(
        'assets/js/duburi-reader.js?v=187',
        function () { return typeof window.__duburiOpenBookOverlay === 'function'; }
      );
    }).catch(function (err) {
      bookReaderLoadPromise = null;
      throw err;
    });
    return bookReaderLoadPromise;
  }

  // Warm-preload BOTH reader scripts AND book JSON on first hover/touch over any 3D book card
  const prefetchedBookSlugs = new Set();
  function warmBookReader(e) {
    const trigger = e.target && e.target.closest ? e.target.closest('[data-open-book-overlay="1"]') : null;
    if (!trigger) return;
    if (typeof window.__duburiOpenBookOverlay !== 'function' && !bookReaderLoadPromise) {
      loadBookReaderModule().catch(function () {});
    }
    const slug = trigger.getAttribute('data-book-slug') || '';
    if (slug && !prefetchedBookSlugs.has(slug)) {
      prefetchedBookSlugs.add(slug);
      apiGetBook(slug, false).catch(function () {});
    }
  }
  document.addEventListener('pointerenter', warmBookReader, { capture: true, passive: true });
  document.addEventListener('touchstart', warmBookReader, { capture: true, passive: true });

  // Capture-phase fallback click handler when duburi-reader.js is not loaded yet
  document.addEventListener('click', function (e) {
    if (typeof window.__duburiOpenBookOverlay === 'function') return;
    const trigger = e.target.closest('[data-open-book-overlay="1"]');
    if (!trigger) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const slug = trigger.getAttribute('data-book-slug') || '';
    if (!slug) return;
    e.preventDefault();
    e.stopPropagation();
    loadBookReaderModule().then(function () {
      if (typeof window.__duburiOpenBookOverlay === 'function') {
        window.__duburiOpenBookOverlay(slug);
      } else {
        window.location.href = 'book.html?slug=' + encodeURIComponent(slug);
      }
    }).catch(function () {
      window.location.href = 'book.html?slug=' + encodeURIComponent(slug);
    });
  }, true);

  // Lightweight delegated 3D Book Card Flip handler (hydrates deferred back-cover <img> on first flip!)
  if (!window.__duburiBookFlipBound) {
    window.__duburiBookFlipBound = true;
    document.addEventListener('click', function (e) {
      const flipBtn = e.target.closest('[data-flip-book-card]');
      if (!flipBtn) return;
      e.preventDefault();
      e.stopPropagation();
      const item = flipBtn.closest('.book-3d-item');
      if (!item) return;
      const deferredBack = item.querySelector('img[data-back-src]');
      if (deferredBack) {
        const realSrc = deferredBack.getAttribute('data-back-src');
        if (realSrc) deferredBack.src = realSrc;
        deferredBack.removeAttribute('data-back-src');
      }
      const isFlipped = item.classList.toggle('is-flipped');
      flipBtn.setAttribute('aria-pressed', String(isFlipped));
      const lbl = flipBtn.querySelector('.book-neo-flip-btn__lbl');
      if (lbl) lbl.textContent = isFlipped ? 'Front' : 'Flip';
      flipBtn.setAttribute('title', isFlipped ? 'Flip back to front cover' : 'Flip to view back cover');
    });
  }

  function bootBooksModule() {
    const homeBooksGrid = document.getElementById('home-featured-books');
    if (homeBooksGrid) {
      const anchor = document.getElementById('featured-writings') || homeBooksGrid;
      if (window.DuburiCore && typeof window.DuburiCore.whenNearViewport === 'function') {
        window.DuburiCore.whenNearViewport(anchor, initHomeFeaturedBooksSection, '500px 0px');
      } else {
        initHomeFeaturedBooksSection();
      }
    }
    initBooksLibraryPage();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootBooksModule);
  } else {
    bootBooksModule();
  }
})();
