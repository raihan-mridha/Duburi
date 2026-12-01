(function () {
  'use strict';

  const CFG = window.DUBURI_CONFIG || {
    ADMIN_EMAIL: 'admin@duburi.org',
    ADMIN_NAME: 'Duburi Editorial',
    ADMIN_ROLE: 'Founder & Author',
    ADMIN_PASSWORD_HASH: '',
    SUPABASE_URL: '',
    SUPABASE_ANON_KEY: ''
  };

  const IS_CLOUD = Boolean(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);
  const STORAGE_KEY = 'duburi_writings_v38_items';
  const LEGACY_KEYS = ['duburi_writings_v37_items', 'duburi_writings_v36_items'];
  const REACTIONS_KEY = 'duburi_writings_v36_reactions';
  const SESSION_KEY = 'duburi_admin_v36_session';
  const PROGRESS_KEY = 'duburi_reading_progress_v38';
  const READER_PREFS_KEY = 'duburi_reader_prefs_v38';

  /* v41.7 Storage Keys: Site Settings (Admin Name + Custom Categories), Members & Comments */
  const SITE_SETTINGS_KEY = 'duburi_site_settings_v41';
  const MEMBERS_KEY = 'duburi_members_v41';
  const MEMBER_SESSION_KEY = 'duburi_member_session_v41';
  const COMMENTS_KEY = 'duburi_comments_v41';

  const DEFAULT_CATEGORIES = [
    'Reflections',
    'Stories',
    'Tazkiyah',
    'Qalban Shaakirah',
    'Parenting the Nafs',
    'Ramadan',
    'Guidance'
  ];

  const DEFAULT_COVER_SRC = 'assets/img/illus-writing-cover.webp';
  const DEFAULT_OG_IMAGE_URL = 'https://duburi.org/assets/img/og-writing-cover.jpg';
  const MAX_IMG_BYTES = 2.5 * 1024 * 1024; // 2.5 MB limit for fast loading & safe storage

  const DUBURI_LOGO_SVG =
    '<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<circle cx="16" cy="10.2" r="4.2" fill="#CC470A"/>' +
      '<path d="M5 20.4C9 17.4 12.5 17.4 16 20.4C19.5 23.4 23 23.4 27 20.4" stroke="#8CE2EC" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M8 25.4C10.8 23.4 13.4 23.4 16 25.4C18.6 27.4 21.2 27.4 24 25.4" stroke="#42B2C8" stroke-width="2" stroke-linecap="round"/>' +
    '</svg>';

  const ICON_LIKE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10v11"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>';
  const ICON_DISLIKE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 14V3"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"/></svg>';
  const ICON_SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>';

  /* ========================================================================
     PRE-LOADED LONG-FORM WRITINGS
     ======================================================================== */
  const SEED_WRITINGS = [
    {
      id: 'w-surface-to-depth-01',
      slug: 'from-the-surface-to-the-depth-why-the-heart-tires',
      title: 'From the Surface to the Depth: Why the Heart Tires Before the Body',
      bn_subtitle: 'অগভীরতা থেকে গভীরতায় — হৃদয়ের ক্লান্তি ও প্রশান্তির পথ',
      category: 'Reflections',
      excerpt: 'Why modern exhaustion rarely comes from too much work alone, and how returning from hurried surface living to deliberate presence before Allah restores quiet strength.',
      body: `There is a peculiar kind of tiredness that sleep does not cure. You wake up after seven hours of rest, drink your morning cup, check your messages, and still carry an unnamed heaviness behind the ribs before the day has even properly begun. Your body is not truly broken — yet something deeper inside feels thin, scattered, and quietly worn out.

When we live entirely on the surface of our days, the heart is forced to absorb hundreds of fragments without ever digesting a single one. News, comparisons, unfinished tasks, hurried prayers, and half-heard reminders pass over the soul like wind over dry leaves. Everything moves quickly, nothing settles deeply, and by evening we wonder why we feel both overstimulated and strangely empty.

## The Quiet Cost of Hurried Worship

Even our good intentions can get pulled into surface speed. We rush through wudu while rehearsing tomorrow’s worries. We recite verses we have memorized since childhood without letting a single ayah pause our breathing. We listen to a lecture at double speed while folding laundry or scrolling through notifications, hoping that sheer volume of Islamic content will somehow substitute for stillness.

Yet the heart does not transform through volume; it transforms through depth. One ayah sat with honestly in the quiet before Fajr can soften a stone that a hundred hurried clips never touched. The early generations did not measure closeness to Allah by how many reminders passed through their ears in a week, but by how deeply a single truth took root in their conduct.

> The ocean is noisy only at the surface. Descend a few fathoms beneath the restless waves, and you enter a vast, unhurried stillness where the storm above loses its power.

That is the spiritual geometry behind Duburi’s motto: **from the surface to the depth.** It is an invitation to step beneath the constant urgency of modern life and relearn the lost art of unhurried presence with your Lord.

## Three Anchors to Reclaim Your Inner Stillness

Returning to depth does not require escaping your family, abandoning your responsibilities, or waiting for a perfect retreat. It begins by protecting small, honest sanctuaries inside ordinary days:

**1. Protect the First Ten Minutes Before Noise Enters.** Before reaching for a screen or opening a single conversation, let your first conscious words belong to Allah. Recite your morning adhkar slowly enough to hear your own heart respond to the meaning of each phrase.

**2. Slow Down One Daily Prayer.** If five fully present prayers feel overwhelming right now, begin by rescuing just one. Choose Maghrib or Isha. Put your phone in another room. Stand for five quiet seconds before saying *Allahu Akbar*, remembering who you are standing before, and refuse to rush a single ruku or sujood.

**3. Replace Self-Criticism With Honest Muhasabah.** Exhausted hearts often mistake harshness for piety. Instead of ending the night listing every failure with despair, sit gently with Allah for three minutes. Acknowledge where you slipped, ask His forgiveness with hope, thank Him for carrying you through the day, and renew a modest intention for tomorrow.

## Letting the Seed Settle

A farmer does not dig up a seed every afternoon to check whether it has grown into a tree. He prepares the soil, waters it consistently, shields it from harsh winds, and trusts the unseen work Allah performs beneath the earth.

Treat your own heart with that same dignified patience. You do not need to fix your entire life tonight. You only need to step one layer deeper than yesterday — away from hurried noise, and closer to the quiet light of Allah’s remembrance.`,
      cover_image: '',
      inline_images: {},
      status: 'published',
      likes: 38,
      dislikes: 0,
      published_at: '2026-11-30'
    },
    {
      id: 'w-lantern-keeper-story-01',
      slug: 'the-quiet-lantern-before-fajr',
      title: 'The Quiet Lantern Before Fajr',
      bn_subtitle: 'ফজরের আগে নিঃশব্দ প্রদীপ — একটি ছোটগল্প',
      category: 'Stories',
      excerpt: 'A short story about an elderly bookbinder whose unseen pre-dawn habit quietly steadied an entire neighborhood without ever asking for recognition.',
      body: `Every morning, forty minutes before the adhan of Fajr drifted across the tiled roofs of the old quarter, a single pale light appeared in the narrow window above Kareem’s bookbinding shop.

Nobody in the lane knew what he did during those forty minutes. He did not announce his night prayers at the tea stall, nor did he speak loudly about piety when neighbors argued over small debts. During the daytime, he simply stitched loose spines with steady fingers, trimmed ivory pages until their edges lay flush, and returned every borrowed coin a day earlier than promised.

## A Question Asked in Rain

One monsoon morning, young Tariq — exhausted from months of restless thoughts and failed resolutions — sheltered under the shop’s tin awning while waiting for the rain to ease. When the wooden shutter lifted just after Fajr, Tariq stepped inside with his damp notebook and asked the question that had been troubling him for weeks.

“Uncle,” Tariq said quietly, “how do you keep your heart from growing bitter when every week looks the same and nobody notices half the effort you make?”

Kareem set down his brass bone-folder and poured two small cups of warm tea. He did not rush to answer. Outside, rainwater traced slow silver lines down the glass.

> The lamp does not ask who saw its flame at four in the morning. It burns because the oil was placed inside it by the One who never sleeps.

“When I was your age,” Kareem said gently, “I wanted my devotion to feel dramatic. I wanted people to admire my discipline, and I wanted every prayer to feel like thunder. Whenever a quiet, ordinary week arrived, I thought Allah had turned away from me — so I would stop trying altogether.”

## The Hidden Stitching

He lifted a freshly bound volume of tafsir from the wooden bench and ran his thumb gently along the spine.

“Look closely at the thread inside this book,” Kareem continued. “Once the cloth cover is glued on, nobody will ever see these stitches again. Yet if I grow careless with the hidden thread because no customer can applaud it, the whole book falls apart the first time someone opens it in earnest.”

Tariq stared down at the neat, unhurried rows of linen thread holding the signatures together. Something tight inside his chest loosened for the first time in months.

“The quiet deeds done before dawn,” Kareem smiled, “are the hidden stitching of a believer’s life. Do not measure your closeness to Allah by noise, applause, or excitement. Keep one small lantern lit for Him alone — even when the lane is asleep, even when your voice is soft — and watch how gently He holds everything else together.”

The rain slowed to a mist. Tariq tucked his notebook beneath his coat, thanked the old bookbinder, and walked home through the brightening street — no longer waiting for a dramatic beginning, only eager to guard his next quiet morning.`,
      cover_image: '',
      inline_images: {},
      status: 'published',
      likes: 31,
      dislikes: 0,
      published_at: '2026-11-26'
    },
    {
      id: 'w-qalban-shaakirah-01',
      slug: 'qalban-shaakirah-awakening-the-grateful-heart',
      title: 'Qalban Shaakirah: Awakening the Grateful Heart',
      bn_subtitle: 'ক্বলবান শাকেরা — পর্ব ১',
      category: 'Reflections',
      excerpt: 'Recognizing quiet blessings inside ordinary days — moving gratitude from a polite spoken habit into an anchored posture of the heart.',
      body: `We often think of gratitude as a polite sentence spoken only after something extraordinary arrives — a long-awaited answer, a sudden relief, a visible milestone. When life feels smooth and prayers are answered on our preferred timeline, saying *Alhamdulillah* feels effortless. Yet the Qur’an speaks of *shukr* not as a seasonal reaction to good news, but as the steady breathing of an awake heart.

## Seeing What Quietly Carries Us

Pause for a single evening and count only the mercies that never asked for applause: the quiet rhythm of your breath while you sleep, the roof shielding you from the night air, the unseen protection that turned away harms you never even knew were approaching, and the fact that your heart still aches to be closer to Allah.

When the Prophet ﷺ asked Allah for *"qalban shaakirah"* — a deeply grateful heart — he was teaching us that gratitude is first an organ of sight before it is a movement of the tongue. Two people can walk through the exact same ordinary Tuesday: one sees only delays, missing comforts, and reasons to sigh; the other notices quiet provisions arranged with astonishing tenderness.

> Gratitude is not pretending that life has no heaviness. It is refusing to let heaviness blind you to the One who has carried you through every storm thus far.

A grateful heart does not wait for life to become effortless before turning toward its Lord. Instead, it anchors itself in remembrance right inside the ordinary hours — where real spiritual stability is quietly forged.

## Why Comparison Steals Shukr

Nothing drains gratitude faster than constantly measuring our unseen struggles against someone else’s carefully edited surface. When our eyes wander too long across what Allah has placed in another person’s hands, our own blessings begin to shrink in our perception — even when those very blessings are what someone else is praying for tonight in tears.

Guarding *shukr* therefore means guarding our attention. Every time you catch your heart drifting into envy or restless comparison, turn that gaze gently back toward Allah’s specific wisdom in your own story. What He withheld from you may be the very door that kept your heart safe, and what He gave you in quiet measure may contain barakah no loud display could ever match.

## From Spoken Habit to Living Presence

Begin with one small, sincere practice tonight. Before resting, name three quiet blessings from your day that no one else noticed — a moment of patience, a warm meal, a gentle word, a clear thought during salah — and thank Allah for each one slowly, without rushing. Over weeks, you will notice something luminous shift within: comparison loses its grip, restlessness settles, and even modest days begin to feel deeply, unmistakably full.`,
      cover_image: '',
      inline_images: {},
      status: 'published',
      likes: 27,
      dislikes: 0,
      published_at: '2026-11-22'
    },
    {
      id: 'w-parenting-nafs-01',
      slug: 'parenting-the-nafs-consistency-over-perfectionism',
      title: 'Parenting the Nafs: Consistency Over Perfectionism',
      bn_subtitle: 'প্যারেন্টিং দ্য নাফ্‌স — ধারাবাহিকতার শিল্প',
      category: 'Tazkiyah',
      excerpt: 'Why sudden bursts of spiritual intensity fade so quickly, and how small, unhurried daily steps inspired by the Prophet ﷺ reshape the heart.',
      body: `One of the quietest traps on the path of spiritual growth is the illusion of sudden perfection. After a moving reminder or a deeply felt night of worship, we promise ourselves that everything will change overnight — hours of extra recitation, spotless focus, zero slips, complete mastery of every desire by sunrise.

For two or three days, adrenaline carries us forward. Then ordinary fatigue arrives, a morning goes off-script, a habit breaks once — and perfectionism whispers its cruelest lie: *"You failed again. What is the point of trying if you cannot do it flawlessly?"* By the end of the week, the entire routine has collapsed, leaving behind only heaviness and quiet retreat.

## The Prophetic Wisdom of Gradualism

Our Prophet Muhammad ﷺ taught us a far gentler, wiser reality: the deeds most beloved to Allah are the most consistent ones, even when they are small. Think about how a wise, loving parent raises a child. No compassionate parent expects a toddler to run a marathon in a single afternoon, nor abandons the child the first time they stumble. They guide with warmth, steady boundaries, and patient repetition.

Your *nafs* requires that exact same wise parenting. Treat it with harsh, unrealistic bursts and it will rebel in exhaustion. Leave it completely unguided and it will drift toward comfort and heedlessness. Guide it with small, non-negotiable daily anchors, and over months it begins to love the very worship it once resisted.

> A quiet seed watered every single morning will outgrow a flood that arrives once a year and leaves the soil dry.

## Building an Unbreakable Small Rhythm

Choose one modest spiritual anchor so realistic that you can uphold it even on your hardest, busiest day — ten unhurried minutes with the Qur’an after Fajr, a protected habit of morning and evening adhkar, or two sincere rak’ahs of quiet prayer before sleep.

Guard that small anchor fiercely for forty days before adding anything else. You are not merely completing a checklist; you are teaching your *nafs* a brand-new identity: **devotion is not an occasional emergency effort — it is simply who I am becoming.**

## Returning Gently When You Slip

Consistency never meant perfection without a single stumble. True *istiqamah* means refusing to let one missed day grow into a missed month. When your rhythm breaks, decline the invitation to spiral into shame. Renew your wudu, whisper *Astaghfirullah* with genuine hope in Allah’s mercy, and take the very next small step back onto the path.`,
      cover_image: '',
      inline_images: {},
      status: 'published',
      likes: 21,
      dislikes: 0,
      published_at: '2026-11-14'
    }
  ];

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

  /* ========================================================================
     STRICT AVIF & WEBP IMAGE VALIDATOR + DATA URL READER
     ======================================================================== */
  function isSafeImageSrc(src) {
    if (!src || typeof src !== 'string') return false;
    const s = src.trim();
    if (/^data:image\/(avif|webp);base64,[a-zA-Z0-9+/=]+$/.test(s)) return true;
    if (/^(assets\/img\/[a-zA-Z0-9._-]+\.(avif|webp))$/.test(s)) return true;
    if (/^https:\/\/[^\s"'<>]+\.(avif|webp)(\?[^\s"'<>]*)?$/i.test(s)) return true;
    return false;
  }

  function getCoverSrc(writing) {
    if (writing && writing.cover_image && isSafeImageSrc(writing.cover_image)) {
      return writing.cover_image;
    }
    return DEFAULT_COVER_SRC;
  }

  function validateAvifOrWebpFile(file) {
    if (!file) return { ok: false, error: 'No image file selected.' };
    const name = String(file.name || '').toLowerCase();
    const mime = String(file.type || '').toLowerCase();
    const extOk = /\.(avif|webp)$/.test(name);
    const mimeOk = mime === 'image/avif' || mime === 'image/webp' || (mime === '' && extOk);

    if (!extOk || !mimeOk) {
      return {
        ok: false,
        error: 'Only AVIF (.avif) and WebP (.webp) images are allowed. PNG, JPG, and other formats are not accepted.'
      };
    }
    if (file.size > MAX_IMG_BYTES) {
      return {
        ok: false,
        error: 'Image is too large (max 2.5 MB). Please compress your AVIF or WebP file and try again.'
      };
    }
    return { ok: true };
  }

  function readValidatedImageFile(file) {
    return new Promise(function (resolve, reject) {
      const check = validateAvifOrWebpFile(file);
      if (!check.ok) {
        reject(new Error(check.error));
        return;
      }
      const reader = new FileReader();
      reader.onload = function () {
        let dataUrl = String(reader.result || '');
        const ext = String(file.name || '').toLowerCase().endsWith('.avif') ? 'avif' : 'webp';
        if (dataUrl.startsWith('data:application/octet-stream;base64,') || dataUrl.startsWith('data:;base64,')) {
          dataUrl = 'data:image/' + ext + ';base64,' + dataUrl.split(',')[1];
        }
        if (!/^data:image\/(avif|webp);base64,/.test(dataUrl)) {
          reject(new Error('Only AVIF (.avif) and WebP (.webp) images are allowed.'));
          return;
        }
        resolve(dataUrl);
      };
      reader.onerror = function () {
        reject(new Error('Could not read the selected image file.'));
      };
      reader.readAsDataURL(file);
    });
  }

  /* ========================================================================
     HELPERS: ESCAPING, SLUGS, DATES, READ TIME, SAFE EDITORIAL MARKUP
     ======================================================================== */
  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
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

  function calcReadTime(text) {
    const clean = String(text || '').replace(/!\[[^\]]*\]\([^)]+\)/g, ' ');
    const words = clean.trim().split(/\s+/).filter(Boolean).length;
    const mins = Math.max(1, Math.round(words / 185));
    return mins + ' min read';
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

  function formatDateTime(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return iso;
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
        ' · ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    } catch (_) {
      return iso;
    }
  }

  function todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  function formatInline(raw) {
    let out = escHtml(raw);
    out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    return out;
  }

  function renderArticleBody(bodyText, inlineImages) {
    const imgMap = (inlineImages && typeof inlineImages === 'object') ? inlineImages : {};
    const blocks = String(bodyText || '').replace(/\r\n/g, '\n').split(/\n{2,}/);
    return blocks
      .map(function (blk) {
        const trimmed = blk.trim();
        if (!trimmed) return '';

        const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
        if (imgMatch) {
          const cap = imgMatch[1].trim();
          const ref = imgMatch[2].trim();
          let resolved = '';
          if (ref.startsWith('img:')) {
            const key = ref.slice(4);
            if (imgMap[key] && isSafeImageSrc(imgMap[key])) resolved = imgMap[key];
          } else if (isSafeImageSrc(ref)) {
            resolved = ref;
          }
          if (!resolved) return '';
          return (
            '<figure class="reader-inline-figure">' +
              '<img src="' + resolved + '" loading="lazy" decoding="async" alt="' + escHtml(cap || 'Illustration') + '">' +
              (cap ? '<figcaption>' + escHtml(cap) + '</figcaption>' : '') +
            '</figure>'
          );
        }

        if (trimmed.startsWith('## ')) {
          return '<h2 class="reader-h2">' + formatInline(trimmed.slice(3).trim()) + '</h2>';
        }
        if (trimmed.startsWith('### ')) {
          return '<h3 class="reader-h3">' + formatInline(trimmed.slice(4).trim()) + '</h3>';
        }
        if (trimmed.startsWith('> ')) {
          const q = trimmed.split('\n').map(l => l.replace(/^>\s?/, '')).join('<br>');
          return '<blockquote class="reader-quote">' + formatInline(q) + '</blockquote>';
        }
        return '<p>' + formatInline(trimmed).replace(/\n/g, '<br>') + '</p>';
      })
      .filter(Boolean)
      .join('\n');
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
    el._t = setTimeout(function () { el.classList.remove('is-visible'); }, 3500);
  }

  /* ========================================================================
     SITE SETTINGS STORE: ADMIN DISPLAY NAME (USERNAME) & CUSTOM CATEGORIES
     ======================================================================== */
  function readLocalSiteSettings() {
    try {
      const raw = localStorage.getItem(SITE_SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const name = String(parsed.admin_display_name || CFG.ADMIN_NAME || 'Duburi Editorial').trim();
        const cats = Array.isArray(parsed.categories) && parsed.categories.length
          ? parsed.categories.map(c => String(c || '').trim()).filter(Boolean)
          : DEFAULT_CATEGORIES.slice();
        return { admin_display_name: name || 'Duburi Editorial', categories: Array.from(new Set(cats)) };
      }
    } catch (_) {}
    return {
      admin_display_name: String(CFG.ADMIN_NAME || 'Duburi Editorial').trim(),
      categories: DEFAULT_CATEGORIES.slice()
    };
  }

  function writeLocalSiteSettings(settings) {
    try {
      localStorage.setItem(SITE_SETTINGS_KEY, JSON.stringify({
        admin_display_name: String(settings.admin_display_name || 'Duburi Editorial').trim(),
        categories: Array.isArray(settings.categories) && settings.categories.length
          ? Array.from(new Set(settings.categories.map(c => String(c || '').trim()).filter(Boolean)))
          : DEFAULT_CATEGORIES.slice()
      }));
    } catch (_) {}
  }

  let cachedSiteSettings = readLocalSiteSettings();

  function getAdminDisplayName() {
    return cachedSiteSettings.admin_display_name || CFG.ADMIN_NAME || 'Duburi Editorial';
  }

  function getCustomCategories() {
    return (cachedSiteSettings.categories && cachedSiteSettings.categories.length)
      ? cachedSiteSettings.categories.slice()
      : DEFAULT_CATEGORIES.slice();
  }

  async function syncSiteSettingsFromCloud() {
    cachedSiteSettings = readLocalSiteSettings();
    if (!IS_CLOUD) return cachedSiteSettings;
    try {
      const url = CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/site_settings?id=eq.default&select=*';
      const res = await fetch(url, { headers: cloudHeaders(false) });
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows[0]) {
          const row = rows[0];
          const next = {
            admin_display_name: String(row.admin_display_name || cachedSiteSettings.admin_display_name).trim(),
            categories: Array.isArray(row.categories) && row.categories.length
              ? row.categories.map(c => String(c || '').trim()).filter(Boolean)
              : cachedSiteSettings.categories
          };
          cachedSiteSettings = next;
          writeLocalSiteSettings(next);
        }
      }
    } catch (_) {}
    return cachedSiteSettings;
  }

  async function saveSiteSettings(partial) {
    if (!isAdminLoggedIn()) throw new Error('Admin session expired. Please sign in again.');
    const next = Object.assign({}, readLocalSiteSettings(), partial || {});
    next.admin_display_name = String(next.admin_display_name || 'Duburi Editorial').trim().slice(0, 60);
    if (!next.admin_display_name) throw new Error('Display name cannot be empty.');
    next.categories = Array.from(new Set((next.categories || DEFAULT_CATEGORIES).map(c => String(c || '').trim()).filter(Boolean)));
    if (!next.categories.length) next.categories = DEFAULT_CATEGORIES.slice();

    cachedSiteSettings = next;
    writeLocalSiteSettings(next);

    if (IS_CLOUD) {
      const url = CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/site_settings?on_conflict=id';
      const res = await fetch(url, {
        method: 'POST',
        headers: Object.assign(cloudHeaders(true), { 'Prefer': 'resolution=merge-duplicates,return=representation' }),
        body: JSON.stringify({
          id: 'default',
          admin_display_name: next.admin_display_name,
          categories: next.categories,
          updated_at: new Date().toISOString()
        })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Could not sync settings to Supabase.');
      }
    }
    return next;
  }

  function populateCategorySelect(selectEl, selectedVal) {
    if (!selectEl) return;
    const cats = getCustomCategories();
    const sel = String(selectedVal || selectEl.value || cats[0] || 'Reflections').trim();
    if (sel && !cats.includes(sel)) cats.push(sel);
    selectEl.innerHTML = cats.map(c =>
      '<option value="' + escHtml(c) + '">' + escHtml(c) + '</option>'
    ).join('');
    selectEl.value = sel;
  }

  /* ========================================================================
     CONTINUE READING PROGRESS + READER PREFERENCES
     ======================================================================== */
  function getAllProgress() {
    try {
      return JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}') || {};
    } catch (_) {
      return {};
    }
  }

  function getWritingProgress(slug) {
    const all = getAllProgress();
    const rec = all[slug];
    if (!rec || typeof rec.percent !== 'number' || rec.percent < 6 || rec.percent >= 95) return null;
    return rec;
  }

  function saveWritingProgress(slug, scrollY, percent) {
    try {
      const all = getAllProgress();
      if (percent >= 95 || scrollY < 160) {
        if (percent >= 95 && all[slug]) {
          delete all[slug];
          localStorage.setItem(PROGRESS_KEY, JSON.stringify(all));
        }
        return;
      }
      all[slug] = {
        scrollY: Math.round(scrollY),
        percent: Math.min(94, Math.max(6, Math.round(percent))),
        updatedAt: Date.now()
      };
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(all));
    } catch (_) {}
  }

  function clearWritingProgress(slug) {
    try {
      const all = getAllProgress();
      if (all[slug]) {
        delete all[slug];
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(all));
      }
    } catch (_) {}
  }

  function getReaderPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem(READER_PREFS_KEY) || '{}') || {};
      return {
        theme: p.theme === 'dark' ? 'dark' : 'light',
        size: ['sm', 'md', 'lg', 'xl'].includes(p.size) ? p.size : 'md'
      };
    } catch (_) {
      return { theme: 'light', size: 'md' };
    }
  }

  function saveReaderPrefs(prefs) {
    try {
      localStorage.setItem(READER_PREFS_KEY, JSON.stringify(prefs));
    } catch (_) {}
  }

  /* ========================================================================
     ADMIN AUTH SESSION MANAGER (Single Authorized Admin Only)
     ======================================================================== */
  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s || !s.email) return null;
      if (s.email.toLowerCase() !== String(CFG.ADMIN_EMAIL).toLowerCase()) return null;
      if (s.expiresAt && Date.now() > s.expiresAt) {
        localStorage.removeItem(SESSION_KEY);
        return null;
      }
      return s;
    } catch (_) {
      return null;
    }
  }

  function isAdminLoggedIn() {
    return Boolean(getSession());
  }

  function signOut() {
    localStorage.removeItem(SESSION_KEY);
  }

  async function signIn(emailInput, passwordInput) {
    const email = String(emailInput || '').trim().toLowerCase();
    const pass = String(passwordInput || '');
    const allowed = String(CFG.ADMIN_EMAIL || '').trim().toLowerCase();

    if (!email || !pass) {
      throw new Error('Please enter both your admin email and password.');
    }
    if (email !== allowed) {
      throw new Error('Access denied. This portal is restricted to Duburi administrators and staff only.');
    }

    if (IS_CLOUD) {
      const res = await fetch(CFG.SUPABASE_URL.replace(/\/$/, '') + '/auth/v1/token?grant_type=password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': CFG.SUPABASE_ANON_KEY
        },
        body: JSON.stringify({ email: email, password: pass })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.access_token) {
        throw new Error(data.error_description || data.msg || 'Invalid admin email or password.');
      }
      const sess = {
        mode: 'cloud',
        email: email,
        token: data.access_token,
        expiresAt: Date.now() + (Number(data.expires_in || 3600) * 1000) - 60000
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
      return sess;
    }

    const computed = sha256Hex(email + '::' + pass);
    if (computed !== CFG.ADMIN_PASSWORD_HASH) {
      throw new Error('Incorrect admin password. Please verify and try again.');
    }
    const sess = {
      mode: 'local',
      email: email,
      token: 'local-admin-session',
      expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 7
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
    return sess;
  }

  /* ========================================================================
     READER / USER AUTH SYSTEM (Comment-Only Accounts — Strictly Separate from Admin)
     ======================================================================== */
  function readLocalMembers() {
    try {
      const arr = JSON.parse(localStorage.getItem(MEMBERS_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function writeLocalMembers(arr) {
    try {
      localStorage.setItem(MEMBERS_KEY, JSON.stringify(arr));
    } catch (_) {}
  }

  function getMemberSession() {
    try {
      const raw = localStorage.getItem(MEMBER_SESSION_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s || !s.email || !s.name) return null;
      if (s.email.toLowerCase() === String(CFG.ADMIN_EMAIL).toLowerCase()) {
        localStorage.removeItem(MEMBER_SESSION_KEY);
        return null;
      }
      if (s.expiresAt && Date.now() > s.expiresAt) {
        localStorage.removeItem(MEMBER_SESSION_KEY);
        return null;
      }
      return s;
    } catch (_) {
      return null;
    }
  }

  function memberSignOut() {
    localStorage.removeItem(MEMBER_SESSION_KEY);
  }

  async function memberSignUp(nameInput, emailInput, passwordInput) {
    const name = String(nameInput || '').trim().slice(0, 50);
    const email = String(emailInput || '').trim().toLowerCase();
    const pass = String(passwordInput || '');
    const adminEmail = String(CFG.ADMIN_EMAIL || '').trim().toLowerCase();

    if (!name || name.length < 2) throw new Error('Please enter your name (at least 2 characters).');
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Please enter a valid email address.');
    if (email === adminEmail) throw new Error('This email is reserved for Duburi Editorial.');
    if (!pass || pass.length < 6) throw new Error('Please choose a password with at least 6 characters.');

    if (IS_CLOUD) {
      const res = await fetch(CFG.SUPABASE_URL.replace(/\/$/, '') + '/auth/v1/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': CFG.SUPABASE_ANON_KEY
        },
        body: JSON.stringify({
          email: email,
          password: pass,
          data: { full_name: name }
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.msg || data.error_description || data.message || 'Could not create reader account.');
      }
      if (!data.access_token) {
        throw new Error('Account created! Please check your email to confirm, then sign in to comment.');
      }
      const sess = {
        mode: 'cloud',
        email: email,
        name: name,
        token: data.access_token,
        expiresAt: Date.now() + (Number(data.expires_in || 3600) * 1000) - 60000
      };
      localStorage.setItem(MEMBER_SESSION_KEY, JSON.stringify(sess));
      return sess;
    }

    const members = readLocalMembers();
    if (members.some(m => m.email === email)) {
      throw new Error('An account with this email already exists. Please sign in instead.');
    }
    const hash = sha256Hex('member::' + email + '::' + pass);
    members.push({ email: email, name: name, hash: hash, created_at: new Date().toISOString() });
    writeLocalMembers(members);

    const sess = {
      mode: 'local',
      email: email,
      name: name,
      token: 'local-member-session',
      expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 14
    };
    localStorage.setItem(MEMBER_SESSION_KEY, JSON.stringify(sess));
    return sess;
  }

  async function memberSignIn(emailInput, passwordInput) {
    const email = String(emailInput || '').trim().toLowerCase();
    const pass = String(passwordInput || '');
    const adminEmail = String(CFG.ADMIN_EMAIL || '').trim().toLowerCase();

    if (!email || !pass) throw new Error('Please enter your email and password.');
    if (email === adminEmail) {
      throw new Error('Admin accounts sign in through the Admin Editorial Studio.');
    }

    if (IS_CLOUD) {
      const res = await fetch(CFG.SUPABASE_URL.replace(/\/$/, '') + '/auth/v1/token?grant_type=password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': CFG.SUPABASE_ANON_KEY
        },
        body: JSON.stringify({ email: email, password: pass })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.access_token) {
        throw new Error(data.error_description || data.msg || 'Invalid email or password.');
      }
      const metaName = data.user && data.user.user_metadata && data.user.user_metadata.full_name
        ? String(data.user.user_metadata.full_name).trim()
        : email.split('@')[0];
      const sess = {
        mode: 'cloud',
        email: email,
        name: metaName,
        token: data.access_token,
        expiresAt: Date.now() + (Number(data.expires_in || 3600) * 1000) - 60000
      };
      localStorage.setItem(MEMBER_SESSION_KEY, JSON.stringify(sess));
      return sess;
    }

    const members = readLocalMembers();
    const found = members.find(m => m.email === email);
    const hash = sha256Hex('member::' + email + '::' + pass);
    if (!found || found.hash !== hash) {
      throw new Error('Invalid email or password. If you are new here, switch to Create Account.');
    }
    const sess = {
      mode: 'local',
      email: found.email,
      name: found.name,
      token: 'local-member-session',
      expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 14
    };
    localStorage.setItem(MEMBER_SESSION_KEY, JSON.stringify(sess));
    return sess;
  }

  function getActiveCommentActor() {
    const adminSess = getSession();
    if (adminSess) {
      return {
        role: 'admin',
        email: adminSess.email,
        name: getAdminDisplayName(),
        token: adminSess.token
      };
    }
    const memSess = getMemberSession();
    if (memSess) {
      return {
        role: 'user',
        email: memSess.email,
        name: memSess.name,
        token: memSess.token
      };
    }
    return null;
  }

  /* ========================================================================
     DATA STORE: WRITINGS (Local Browser Storage OR Supabase Cloud)
     ======================================================================== */
  function readLocalWritings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        let merged = SEED_WRITINGS.map(w => Object.assign({}, w, { inline_images: Object.assign({}, w.inline_images || {}) }));
        const seedIds = new Set(merged.map(s => s.id));
        for (const legKey of LEGACY_KEYS) {
          try {
            const legRaw = localStorage.getItem(legKey);
            if (!legRaw) continue;
            const legArr = JSON.parse(legRaw);
            if (Array.isArray(legArr)) {
              const customPosts = legArr.filter(item => item && item.id && !seedIds.has(item.id));
              customPosts.forEach(p => seedIds.add(p.id));
              if (customPosts.length) merged = customPosts.concat(merged);
            }
          } catch (_) {}
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        return merged;
      }
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return arr;
    } catch (_) {}
    return SEED_WRITINGS.map(w => Object.assign({}, w));
  }

  function writeLocalWritings(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (err) {
      throw new Error('Browser storage is full (try using a smaller compressed AVIF/WebP image under 500 KB, or connect Supabase Cloud).');
    }
  }

  function cloudHeaders(authTokenOrBool) {
    const h = {
      'Content-Type': 'application/json',
      'apikey': CFG.SUPABASE_ANON_KEY
    };
    let tok = CFG.SUPABASE_ANON_KEY;
    if (typeof authTokenOrBool === 'string' && authTokenOrBool && authTokenOrBool !== 'local-admin-session' && authTokenOrBool !== 'local-member-session') {
      tok = authTokenOrBool;
    } else if (authTokenOrBool === true) {
      const sess = getSession();
      if (sess && sess.token) tok = sess.token;
    }
    h['Authorization'] = 'Bearer ' + tok;
    return h;
  }

  async function fetchWritings(includeDrafts) {
    if (IS_CLOUD) {
      const base = CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/writings?select=*&order=published_at.desc,created_at.desc';
      const url = includeDrafts ? base : base + '&status=eq.published';
      const res = await fetch(url, { headers: cloudHeaders(Boolean(includeDrafts)) });
      if (!res.ok) throw new Error('Could not load writings from cloud.');
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length > 0) return rows;
      return includeDrafts ? [] : SEED_WRITINGS.slice();
    }
    const all = readLocalWritings();
    all.sort((a, b) => String(b.published_at || '').localeCompare(String(a.published_at || '')));
    return includeDrafts ? all : all.filter(w => w.status === 'published');
  }

  async function saveWriting(payload) {
    if (!isAdminLoggedIn()) throw new Error('Admin session expired. Please sign in again.');
    const isEdit = Boolean(payload.id);
    const id = payload.id || ('w-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6));
    const safeCover = (payload.cover_image && isSafeImageSrc(payload.cover_image)) ? payload.cover_image : '';
    const rawInline = (payload.inline_images && typeof payload.inline_images === 'object') ? payload.inline_images : {};
    const safeInline = {};
    Object.keys(rawInline).forEach(function (k) {
      if (isSafeImageSrc(rawInline[k])) safeInline[k] = rawInline[k];
    });

    const record = {
      id: id,
      slug: payload.slug || makeSlug(payload.title),
      title: String(payload.title || '').trim(),
      bn_subtitle: String(payload.bn_subtitle || '').trim(),
      category: String(payload.category || 'Reflections').trim(),
      excerpt: String(payload.excerpt || '').trim(),
      body: String(payload.body || '').trim(),
      cover_image: safeCover,
      inline_images: safeInline,
      status: payload.status === 'draft' ? 'draft' : 'published',
      likes: Number.isFinite(Number(payload.likes)) ? Number(payload.likes) : 0,
      dislikes: Number.isFinite(Number(payload.dislikes)) ? Number(payload.dislikes) : 0,
      published_at: payload.published_at || todayIso()
    };

    if (!record.title || !record.body) {
      throw new Error('Title and writing content are required.');
    }
    if (!record.excerpt) {
      const plain = record.body
        .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
        .replace(/^#+\s*/gm, '')
        .replace(/^>\s*/gm, '')
        .replace(/\*\*/g, '')
        .replace(/\*/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      record.excerpt = plain.length > 155 ? plain.slice(0, 152).trim() + '…' : plain;
    }

    if (IS_CLOUD) {
      const url = CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/writings' + (isEdit ? '?id=eq.' + encodeURIComponent(id) : '');
      const res = await fetch(url, {
        method: isEdit ? 'PATCH' : 'POST',
        headers: Object.assign(cloudHeaders(true), { 'Prefer': 'return=representation' }),
        body: JSON.stringify(record)
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to save writing to cloud.');
      }
      const out = await res.json();
      return Array.isArray(out) && out[0] ? out[0] : record;
    }

    const items = readLocalWritings();
    const idx = items.findIndex(w => w.id === id);
    if (idx >= 0) {
      record.likes = items[idx].likes || 0;
      record.dislikes = items[idx].dislikes || 0;
      items[idx] = record;
    } else {
      items.unshift(record);
    }
    writeLocalWritings(items);
    return record;
  }

  async function deleteWriting(id) {
    if (!isAdminLoggedIn()) throw new Error('Admin session expired. Please sign in again.');
    if (IS_CLOUD) {
      const url = CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/writings?id=eq.' + encodeURIComponent(id);
      const res = await fetch(url, { method: 'DELETE', headers: cloudHeaders(true) });
      if (!res.ok) throw new Error('Could not delete writing.');
      return true;
    }
    const items = readLocalWritings().filter(w => w.id !== id);
    writeLocalWritings(items);
    return true;
  }

  /* ========================================================================
     COMMENTS STORE & STRICT REPLY RULES
     - Logged-in Users can ONLY comment on writings and reply ONLY to Admin!
     - Users CANNOT reply to other users or comment between each other!
     - Admin can reply to any user comment or follow-up!
     ======================================================================== */
  function readLocalComments() {
    try {
      const arr = JSON.parse(localStorage.getItem(COMMENTS_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function writeLocalComments(arr) {
    try {
      localStorage.setItem(COMMENTS_KEY, JSON.stringify(arr));
    } catch (_) {}
  }

  function canActorReplyTo(parentComment, actor) {
    if (!actor || !parentComment) return false;
    // Admin can reply to anyone
    if (actor.role === 'admin') return true;
    // Users can NEVER reply to another user's comment
    if (parentComment.author_role !== 'admin') return false;
    // Users can ONLY reply to Admin:
    // - If Admin left a top-level note (no parent), any signed-in user can reply directly to Admin
    // - If Admin replied inside a reader's thread, ONLY that thread's reader can reply back to Admin
    if (!parentComment.parent_id) return true;
    return String(parentComment.thread_owner_email || '').toLowerCase() === String(actor.email || '').toLowerCase();
  }

  function canActorDeleteComment(comment, actor) {
    if (!actor || !comment) return false;
    if (actor.role === 'admin') return true;
    return String(comment.author_email || '').toLowerCase() === String(actor.email || '').toLowerCase();
  }

  async function fetchCommentsForWriting(writingId) {
    if (IS_CLOUD) {
      const url = CFG.SUPABASE_URL.replace(/\/$/, '') +
        '/rest/v1/writing_comments?select=*&writing_id=eq.' + encodeURIComponent(writingId) +
        '&order=created_at.asc';
      const res = await fetch(url, { headers: cloudHeaders(false) });
      if (!res.ok) throw new Error('Could not load comments.');
      const rows = await res.json();
      return Array.isArray(rows) ? rows : [];
    }
    return readLocalComments()
      .filter(c => c.writing_id === writingId)
      .sort((a, b) => String(a.created_at || '').localeCompare(String(b.created_at || '')));
  }

  async function fetchAllComments() {
    if (IS_CLOUD) {
      const url = CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/writing_comments?select=*&order=created_at.desc';
      const res = await fetch(url, { headers: cloudHeaders(true) });
      if (!res.ok) throw new Error('Could not load comments.');
      const rows = await res.json();
      return Array.isArray(rows) ? rows : [];
    }
    return readLocalComments().sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
  }

  async function postComment(writingId, bodyText, parentComment) {
    const actor = getActiveCommentActor();
    if (!actor) throw new Error('Please sign in first to post a comment.');

    const cleanBody = String(bodyText || '').trim();
    if (!cleanBody) throw new Error('Please write your comment before posting.');
    if (cleanBody.length > 2000) throw new Error('Comment is too long (max 2,000 characters).');

    let parentId = null;
    let threadOwnerEmail = '';

    if (parentComment) {
      if (!canActorReplyTo(parentComment, actor)) {
        throw new Error('Readers can only reply directly to Duburi Editorial — user-to-user replies are disabled.');
      }
      parentId = parentComment.id;
      threadOwnerEmail = parentComment.thread_owner_email ||
        (parentComment.author_role === 'user' ? parentComment.author_email : actor.email);
    } else {
      threadOwnerEmail = actor.role === 'user' ? actor.email : '';
    }

    const record = {
      id: 'c-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
      writing_id: writingId,
      parent_id: parentId,
      thread_owner_email: String(threadOwnerEmail || '').toLowerCase(),
      author_email: String(actor.email || '').toLowerCase(),
      author_name: actor.role === 'admin' ? getAdminDisplayName() : actor.name,
      author_role: actor.role,
      body: cleanBody,
      created_at: new Date().toISOString()
    };

    if (IS_CLOUD) {
      const url = CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/writing_comments';
      const res = await fetch(url, {
        method: 'POST',
        headers: Object.assign(cloudHeaders(actor.token), { 'Prefer': 'return=representation' }),
        body: JSON.stringify(record)
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Could not post comment.');
      }
      const out = await res.json();
      return Array.isArray(out) && out[0] ? out[0] : record;
    }

    const all = readLocalComments();
    all.push(record);
    writeLocalComments(all);
    return record;
  }

  async function deleteCommentById(commentId) {
    const actor = getActiveCommentActor();
    if (!actor) throw new Error('Please sign in first.');

    if (IS_CLOUD) {
      const url = CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/writing_comments?id=eq.' + encodeURIComponent(commentId);
      const res = await fetch(url, { method: 'DELETE', headers: cloudHeaders(actor.token) });
      if (!res.ok) throw new Error('Could not delete comment.');
      return true;
    }

    const all = readLocalComments();
    const target = all.find(c => c.id === commentId);
    if (!target) return true;
    if (!canActorDeleteComment(target, actor)) {
      throw new Error('You can only delete your own comments.');
    }
    // Cascade delete any child replies under this comment
    const toRemove = new Set([commentId]);
    let added = true;
    while (added) {
      added = false;
      all.forEach(function (c) {
        if (c.parent_id && toRemove.has(c.parent_id) && !toRemove.has(c.id)) {
          toRemove.add(c.id);
          added = true;
        }
      });
    }
    writeLocalComments(all.filter(c => !toRemove.has(c.id)));
    return true;
  }

  /* ========================================================================
     READER AUTH MODAL (Sign In / Create Comment-Only Reader Account)
     ======================================================================== */
  function openReaderAuthModal(defaultTab, onSuccess) {
    let modal = document.getElementById('duburi-reader-auth-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'duburi-reader-auth-modal';
      modal.className = 'admin-modal reader-auth-modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-labelledby', 'reader-auth-heading');
      modal.innerHTML =
        '<div class="admin-modal__box reader-auth-box">' +
          '<div class="reader-auth-head">' +
            '<span class="reader-auth-eyebrow">Duburi Reader Account</span>' +
            '<button type="button" class="reader-modal-close" data-close-auth aria-label="Close">&times;</button>' +
          '</div>' +
          '<h3 id="reader-auth-heading">Sign in to join the reflection</h3>' +
          '<p class="reader-auth-sub">Reader accounts can leave comments on writings and reply directly to ' + escHtml(getAdminDisplayName()) + '.</p>' +
          '<div class="auth-tabs" role="tablist">' +
            '<button type="button" class="auth-tab is-active" data-auth-tab="signin" role="tab" aria-selected="true">Sign In</button>' +
            '<button type="button" class="auth-tab" data-auth-tab="signup" role="tab" aria-selected="false">Create Account</button>' +
          '</div>' +
          '<form id="reader-auth-form" class="form-grid" style="gap:1rem;">' +
            '<div class="field" id="ra-name-field" hidden>' +
              '<label for="ra-name">Your Name</label>' +
              '<input id="ra-name" type="text" maxlength="50" autocomplete="name" placeholder="e.g., Ayesha Rahman">' +
            '</div>' +
            '<div class="field">' +
              '<label for="ra-email">Email Address</label>' +
              '<input id="ra-email" type="email" required autocomplete="email" placeholder="you@example.com">' +
            '</div>' +
            '<div class="field">' +
              '<label for="ra-password">Password</label>' +
              '<input id="ra-password" type="password" required minlength="6" autocomplete="current-password" placeholder="At least 6 characters">' +
            '</div>' +
            '<div id="ra-error" class="admin-login-error" role="alert" hidden></div>' +
            '<button type="submit" id="ra-submit-btn" class="btn btn--coral" style="width:100%;">Sign In &rarr;</button>' +
          '</form>' +
        '</div>';
      document.body.appendChild(modal);

      modal.addEventListener('click', function (e) {
        if (e.target === modal || e.target.closest('[data-close-auth]')) {
          modal.hidden = true;
        }
      });
      window.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !modal.hidden) modal.hidden = true;
      });
    }

    let mode = defaultTab === 'signup' ? 'signup' : 'signin';
    const nameField = modal.querySelector('#ra-name-field');
    const nameInput = modal.querySelector('#ra-name');
    const emailInput = modal.querySelector('#ra-email');
    const pwInput = modal.querySelector('#ra-password');
    const errBox = modal.querySelector('#ra-error');
    const submitBtn = modal.querySelector('#ra-submit-btn');
    const heading = modal.querySelector('#reader-auth-heading');
    const subEl = modal.querySelector('.reader-auth-sub');
    if (subEl) {
      subEl.textContent = 'Reader accounts can leave comments on writings and reply directly to ' + getAdminDisplayName() + '.';
    }

    function applyTab(tab) {
      mode = tab === 'signup' ? 'signup' : 'signin';
      modal.querySelectorAll('[data-auth-tab]').forEach(function (b) {
        const active = b.getAttribute('data-auth-tab') === mode;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      if (nameField) nameField.hidden = mode !== 'signup';
      if (nameInput) nameInput.required = mode === 'signup';
      if (pwInput) pwInput.setAttribute('autocomplete', mode === 'signup' ? 'new-password' : 'current-password');
      if (heading) heading.textContent = mode === 'signup' ? 'Create a Reader Account' : 'Sign in to join the reflection';
      if (submitBtn) submitBtn.textContent = mode === 'signup' ? 'Create Account & Comment →' : 'Sign In →';
      if (errBox) { errBox.hidden = true; errBox.textContent = ''; }
    }

    modal.querySelectorAll('[data-auth-tab]').forEach(function (b) {
      b.onclick = function () { applyTab(b.getAttribute('data-auth-tab')); };
    });

    const form = modal.querySelector('#reader-auth-form');
    if (form) {
      form.reset();
      form.onsubmit = async function (e) {
        e.preventDefault();
        if (errBox) { errBox.hidden = true; errBox.textContent = ''; }
        if (submitBtn) submitBtn.disabled = true;
        try {
          if (mode === 'signup') {
            await memberSignUp(nameInput.value, emailInput.value, pwInput.value);
            showToast('Welcome! Your reader account is ready.');
          } else {
            await memberSignIn(emailInput.value, pwInput.value);
            showToast('Signed in cleanly.');
          }
          modal.hidden = true;
          if (typeof onSuccess === 'function') onSuccess();
        } catch (err) {
          if (errBox) {
            errBox.textContent = err.message || 'Authentication failed.';
            errBox.hidden = false;
          }
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      };
    }

    applyTab(mode);
    modal.hidden = false;
    setTimeout(function () {
      if (mode === 'signup' && nameInput) nameInput.focus();
      else if (emailInput) emailInput.focus();
    }, 30);
  }

  /* ========================================================================
     SOCIAL SHARING SYSTEM + BEAUTIFUL LIVE SOCIAL PREVIEW MODAL
     ======================================================================== */
  function getWritingShareUrl(writing) {
    const slug = encodeURIComponent(writing.slug || '');
    if (window.location && /^https?:/.test(window.location.protocol)) {
      const base = window.location.origin + window.location.pathname.replace(/[^/]*$/, '');
      return base + 'writing.html?slug=' + slug;
    }
    return 'https://duburi.org/writing.html?slug=' + slug;
  }

  function updateSocialMetaTags(writing) {
    if (!writing) return;
    const url = getWritingShareUrl(writing);
    const fullTitle = writing.title + ' — Duburi Writings';
    const desc = writing.excerpt || "Read full reflections and Tazkiyah essays in Duburi's distraction-free reading sanctuary.";
    let ogImg = DEFAULT_OG_IMAGE_URL;
    if (writing.cover_image && /^https:\/\//i.test(writing.cover_image)) {
      ogImg = writing.cover_image;
    } else if (writing.cover_image && /^data:image\/(webp|avif);base64,/i.test(writing.cover_image) && /^https?:/.test(window.location.protocol)) {
      ogImg = window.location.origin + '/api/og-image?slug=' + encodeURIComponent(writing.slug);
    }

    document.title = fullTitle;
    const setMeta = function (sel, attr, val) {
      const el = document.querySelector(sel);
      if (el) el.setAttribute(attr, val);
    };
    setMeta('meta[name="description"]', 'content', desc);
    setMeta('link[rel="canonical"]', 'href', url);
    setMeta('meta[property="og:title"]', 'content', fullTitle);
    setMeta('meta[property="og:description"]', 'content', desc);
    setMeta('meta[property="og:url"]', 'content', url);
    setMeta('meta[property="og:image"]', 'content', ogImg);
    setMeta('meta[name="twitter:title"]', 'content', fullTitle);
    setMeta('meta[name="twitter:description"]', 'content', desc);
    setMeta('meta[name="twitter:image"]', 'content', ogImg);
  }

  function openShareModal(writing) {
    if (!writing) return;
    let modal = document.getElementById('duburi-share-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'duburi-share-modal';
      modal.className = 'admin-modal share-modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-labelledby', 'share-modal-heading');
      document.body.appendChild(modal);

      modal.addEventListener('click', function (e) {
        if (e.target === modal || e.target.closest('[data-close-share]')) {
          modal.hidden = true;
        }
      });
      window.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !modal.hidden) modal.hidden = true;
      });
    }

    const shareUrl = getWritingShareUrl(writing);
    const shareTitle = writing.title;
    const shareText = writing.title + ' — ' + (writing.excerpt || 'Duburi Writings');
    const coverSrc = getCoverSrc(writing);
    const encUrl = encodeURIComponent(shareUrl);
    const encText = encodeURIComponent(shareText);
    const encTitle = encodeURIComponent(shareTitle);
    const canNative = Boolean(navigator && typeof navigator.share === 'function');

    modal.innerHTML =
      '<div class="admin-modal__box share-modal__box">' +
        '<div class="reader-auth-head">' +
          '<span class="reader-auth-eyebrow">Share This Writing</span>' +
          '<button type="button" class="reader-modal-close" data-close-share aria-label="Close">&times;</button>' +
        '</div>' +
        '<h3 id="share-modal-heading" style="margin-bottom:1rem;">Share with someone who needs it</h3>' +
        '<div class="share-preview-card" aria-label="Social media link preview">' +
          '<div class="share-preview-card__img">' +
            '<img src="' + coverSrc + '" alt="' + escHtml(writing.title) + '">' +
            '<span class="share-preview-card__badge">' + escHtml(writing.category || 'Writings') + '</span>' +
          '</div>' +
          '<div class="share-preview-card__body">' +
            '<span class="share-preview-card__domain">duburi.org</span>' +
            '<div class="share-preview-card__title">' + escHtml(writing.title) + '</div>' +
            '<p class="share-preview-card__desc">' + escHtml(writing.excerpt || '') + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="share-grid">' +
          '<a class="share-platform-btn share-platform-btn--wa" href="https://wa.me/?text=' + encodeURIComponent(shareTitle + '\n' + shareUrl) + '" target="_blank" rel="noopener noreferrer">WhatsApp</a>' +
          '<a class="share-platform-btn share-platform-btn--fb" href="https://www.facebook.com/sharer/sharer.php?u=' + encUrl + '" target="_blank" rel="noopener noreferrer">Facebook</a>' +
          '<a class="share-platform-btn share-platform-btn--x" href="https://twitter.com/intent/tweet?text=' + encTitle + '&url=' + encUrl + '" target="_blank" rel="noopener noreferrer">X / Twitter</a>' +
          '<a class="share-platform-btn share-platform-btn--tg" href="https://t.me/share/url?url=' + encUrl + '&text=' + encTitle + '" target="_blank" rel="noopener noreferrer">Telegram</a>' +
          '<a class="share-platform-btn share-platform-btn--li" href="https://www.linkedin.com/sharing/share-offsite/?url=' + encUrl + '" target="_blank" rel="noopener noreferrer">LinkedIn</a>' +
          '<a class="share-platform-btn share-platform-btn--mail" href="mailto:?subject=' + encTitle + '&body=' + encText + '%0A%0A' + encUrl + '">Email</a>' +
        '</div>' +
        (canNative ? '<button type="button" id="share-native-btn" class="btn btn--ocean btn--sm" style="width:100%;margin-bottom:0.85rem;">Share via Device Apps &rarr;</button>' : '') +
        '<div class="share-copy-row">' +
          '<input id="share-url-input" type="text" readonly value="' + escHtml(shareUrl) + '" aria-label="Shareable link">' +
          '<button type="button" id="share-copy-btn" class="btn btn--coral btn--sm">Copy Link</button>' +
        '</div>' +
      '</div>';

    modal.hidden = false;

    const copyBtn = modal.querySelector('#share-copy-btn');
    const urlInput = modal.querySelector('#share-url-input');
    if (copyBtn && urlInput) {
      copyBtn.addEventListener('click', async function () {
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(shareUrl);
          } else {
            urlInput.select();
            document.execCommand('copy');
          }
          copyBtn.textContent = 'Copied ✓';
          showToast('Link copied — ready to share!');
          setTimeout(function () { copyBtn.textContent = 'Copy Link'; }, 2400);
        } catch (_) {
          urlInput.select();
          showToast('Press Ctrl+C / Cmd+C to copy the link.');
        }
      });
    }

    const nativeBtn = modal.querySelector('#share-native-btn');
    if (nativeBtn && canNative) {
      nativeBtn.addEventListener('click', async function () {
        try {
          await navigator.share({ title: shareTitle, text: writing.excerpt || shareTitle, url: shareUrl });
        } catch (_) {}
      });
    }
  }

  /* ========================================================================
     SHARED BASIC WRITING TOOLBAR HELPER
     ======================================================================== */
  function attachBasicWritingToolbar(opts) {
    const toolbar = opts.toolbar;
    const textarea = opts.textarea;
    const fileInput = opts.inlineFileInput;
    const getInlineMap = opts.getInlineMap;
    const onChanged = opts.onChanged || function () {};
    if (!toolbar || !textarea) return;

    function insertFormat(kind) {
      const s = textarea.selectionStart || 0;
      const ePos = textarea.selectionEnd || 0;
      const sel = textarea.value.slice(s, ePos);
      let ins = sel;
      if (kind === 'h2') ins = '\n\n## ' + (sel || 'Section Heading') + '\n\n';
      else if (kind === 'quote') ins = '\n\n> ' + (sel || 'A reflective thought worth pausing on.') + '\n\n';
      else if (kind === 'bold') ins = '**' + (sel || 'important phrase') + '**';
      else if (kind === 'italic') ins = '*' + (sel || 'emphasized word') + '*';
      textarea.value = textarea.value.slice(0, s) + ins + textarea.value.slice(ePos);
      textarea.focus();
      onChanged();
    }

    toolbar.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-fmt]');
      if (!btn) return;
      const kind = btn.getAttribute('data-fmt');
      if (kind === 'image') {
        if (fileInput) fileInput.click();
        return;
      }
      insertFormat(kind);
    });

    if (fileInput) {
      fileInput.addEventListener('change', async function () {
        const file = fileInput.files && fileInput.files[0];
        fileInput.value = '';
        if (!file) return;
        try {
          const dataUrl = await readValidatedImageFile(file);
          const map = getInlineMap();
          const key = 'img-' + Date.now().toString(36).slice(-5);
          map[key] = dataUrl;
          const cleanCaption = String(file.name || '').replace(/\.(avif|webp)$/i, '').replace(/[-_]+/g, ' ').trim();
          const token = '\n\n![' + (cleanCaption || 'Illustration') + '](img:' + key + ')\n\n';
          const pos = textarea.selectionStart || textarea.value.length;
          textarea.value = textarea.value.slice(0, pos) + token + textarea.value.slice(pos);
          textarea.focus();
          onChanged();
          showToast('AVIF/WebP image inserted into writing.');
        } catch (err) {
          showToast(err.message || 'Image rejected.', true);
        }
      });
    }
  }

  /* ========================================================================
     PUBLIC LIKE & DISLIKE REACTIONS
     ======================================================================== */
  function getUserReactions() {
    try {
      return JSON.parse(localStorage.getItem(REACTIONS_KEY) || '{}') || {};
    } catch (_) {
      return {};
    }
  }

  function setUserReactions(map) {
    localStorage.setItem(REACTIONS_KEY, JSON.stringify(map));
  }

  async function toggleReaction(writingId, type) {
    const reactions = getUserReactions();
    const prev = reactions[writingId] || null;
    let next = null;
    let likeDelta = 0;
    let dislikeDelta = 0;

    if (prev === type) {
      next = null;
      if (type === 'like') likeDelta = -1;
      if (type === 'dislike') dislikeDelta = -1;
    } else {
      next = type;
      if (type === 'like') {
        likeDelta = 1;
        if (prev === 'dislike') dislikeDelta = -1;
      } else {
        dislikeDelta = 1;
        if (prev === 'like') likeDelta = -1;
      }
    }

    if (next) reactions[writingId] = next;
    else delete reactions[writingId];
    setUserReactions(reactions);

    if (IS_CLOUD) {
      try {
        const res = await fetch(CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/react_to_writing', {
          method: 'POST',
          headers: cloudHeaders(false),
          body: JSON.stringify({ p_id: writingId, p_like_delta: likeDelta, p_dislike_delta: dislikeDelta })
        });
        if (res.ok) {
          const rows = await res.json();
          if (Array.isArray(rows) && rows[0]) {
            return { likes: rows[0].likes, dislikes: rows[0].dislikes, state: next };
          }
        }
      } catch (_) {}
    }

    const items = readLocalWritings();
    const item = items.find(w => w.id === writingId);
    if (item) {
      item.likes = Math.max(0, (Number(item.likes) || 0) + likeDelta);
      item.dislikes = Math.max(0, (Number(item.dislikes) || 0) + dislikeDelta);
      writeLocalWritings(items);
      return { likes: item.likes, dislikes: item.dislikes, state: next };
    }
    return { likes: 0, dislikes: 0, state: next };
  }

  function reactionButtonsHtml(w, includeShare) {
    const reactions = getUserReactions();
    const st = reactions[w.id] || null;
    return (
      '<div class="reaction-group" data-reaction-group="' + escHtml(w.id) + '">' +
        '<button type="button" class="reaction-btn reaction-btn--like' + (st === 'like' ? ' is-active' : '') + '" data-react-id="' + escHtml(w.id) + '" data-react-type="like" aria-pressed="' + (st === 'like') + '" aria-label="Like this writing">' +
          ICON_LIKE + '<span class="reaction-count" data-like-count>' + (Number(w.likes) || 0) + '</span>' +
        '</button>' +
        '<button type="button" class="reaction-btn reaction-btn--dislike' + (st === 'dislike' ? ' is-active' : '') + '" data-react-id="' + escHtml(w.id) + '" data-react-type="dislike" aria-pressed="' + (st === 'dislike') + '" aria-label="Dislike this writing">' +
          ICON_DISLIKE + '<span class="reaction-count" data-dislike-count>' + (Number(w.dislikes) || 0) + '</span>' +
        '</button>' +
        (includeShare
          ? '<button type="button" class="reaction-btn reaction-btn--share" data-share-id="' + escHtml(w.id) + '" aria-label="Share this writing">' +
              ICON_SHARE + '<span>Share</span>' +
            '</button>'
          : '') +
      '</div>'
    );
  }

  function bindReactionAndShareClicks(root, getWritingsList) {
    if (!root || root._reactBound) return;
    root._reactBound = true;
    root.addEventListener('click', async function (e) {
      const shareBtn = e.target.closest('[data-share-id]');
      if (shareBtn) {
        const sid = shareBtn.getAttribute('data-share-id');
        const list = typeof getWritingsList === 'function' ? getWritingsList() : [];
        const w = list.find(x => x.id === sid);
        if (w) openShareModal(w);
        return;
      }

      const btn = e.target.closest('[data-react-id]');
      if (!btn) return;
      const id = btn.getAttribute('data-react-id');
      const type = btn.getAttribute('data-react-type');
      btn.disabled = true;
      try {
        const res = await toggleReaction(id, type);
        document.querySelectorAll('[data-reaction-group="' + id + '"]').forEach(function (grp) {
          const lb = grp.querySelector('[data-react-type="like"]');
          const db = grp.querySelector('[data-react-type="dislike"]');
          const lc = grp.querySelector('[data-like-count]');
          const dc = grp.querySelector('[data-dislike-count]');
          if (lc) lc.textContent = String(res.likes);
          if (dc) dc.textContent = String(res.dislikes);
          if (lb) { lb.classList.toggle('is-active', res.state === 'like'); lb.setAttribute('aria-pressed', String(res.state === 'like')); }
          if (db) { db.classList.toggle('is-active', res.state === 'dislike'); db.setAttribute('aria-pressed', String(res.state === 'dislike')); }
        });
      } finally {
        btn.disabled = false;
      }
    });
  }

  /* ========================================================================
     CLEAN EDITORIAL WRITING CARD (Includes Share Button on Every Card)
     ======================================================================== */
  function writingCardHtml(w, adminMode) {
    const href = 'writing.html?slug=' + encodeURIComponent(w.slug);
    const prog = getWritingProgress(w.slug);
    const ctaText = prog ? ('Continue (' + prog.percent + '%) &rarr;') : 'Read More &rarr;';
    const coverSrc = getCoverSrc(w);
    return (
      '<article class="writing-card writing-card--editorial" data-category="' + escHtml(w.category) + '">' +
        '<div class="writing-card__head">' +
          '<div class="writing-card__meta-line">' +
            '<span class="writing-card__topic">' + escHtml(w.category) + '</span>' +
            '<span class="writing-card__dot" aria-hidden="true">&middot;</span>' +
            '<time datetime="' + escHtml(w.published_at) + '">' + escHtml(formatDate(w.published_at)) + '</time>' +
            '<span class="writing-card__dot" aria-hidden="true">&middot;</span>' +
            '<span>' + escHtml(calcReadTime(w.body)) + '</span>' +
            (adminMode ? '<a href="admin.html?edit=' + encodeURIComponent(w.id) + '" class="writing-card__admin-edit">Edit &#9998;</a>' : '') +
          '</div>' +
          '<h3 class="writing-card__title"><a href="' + href + '">' + escHtml(w.title) + '</a></h3>' +
          (w.bn_subtitle ? '<p class="writing-card__bn">' + escHtml(w.bn_subtitle) + '</p>' : '') +
        '</div>' +
        '<a href="' + href + '" class="writing-card__figure" aria-label="Read ' + escHtml(w.title) + '">' +
          '<img src="' + coverSrc + '" width="1280" height="680" loading="lazy" decoding="async" alt="' + escHtml(w.title) + '">' +
        '</a>' +
        '<div class="writing-card__foot-wrap">' +
          '<p class="writing-card__desc">' + escHtml(w.excerpt) + '</p>' +
          (prog ? '<div class="writing-card__resume-bar" aria-label="Reading progress ' + prog.percent + '%"><span style="width:' + prog.percent + '%"></span></div>' : '') +
          '<div class="writing-card__footer">' +
            reactionButtonsHtml(w, true) +
            '<a href="' + href + '" class="btn btn--coral btn--sm">' + ctaText + '</a>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  /* ========================================================================
     PAGE 1: WRITINGS FEED PAGE (writings.html)
     ======================================================================== */
  async function initWritingsPage() {
    const grid = document.getElementById('writings-grid');
    if (!grid) return;

    await syncSiteSettingsFromCloud();

    const filterHost = document.getElementById('writings-filters');
    const countEl = document.getElementById('writings-count');
    const composerSec = document.getElementById('admin-quick-composer');
    const adminLogged = isAdminLoggedIn();

    if (composerSec) {
      if (adminLogged) {
        composerSec.hidden = false;
        const nameEl = composerSec.querySelector('[data-admin-name]');
        if (nameEl) nameEl.textContent = getAdminDisplayName();

        const qcCatSelect = document.getElementById('qc-category');
        populateCategorySelect(qcCatSelect);

        const qcNewCatIn = document.getElementById('qc-new-cat-input');
        const qcNewCatBtn = document.getElementById('qc-new-cat-btn');
        if (qcNewCatBtn && qcNewCatIn) {
          qcNewCatBtn.addEventListener('click', async function () {
            const val = qcNewCatIn.value.trim();
            if (!val) return;
            try {
              const cats = getCustomCategories();
              if (!cats.some(c => c.toLowerCase() === val.toLowerCase())) {
                cats.push(val);
                await saveSiteSettings({ categories: cats });
              }
              populateCategorySelect(qcCatSelect, val);
              qcNewCatIn.value = '';
              showToast('Custom category "' + val + '" added.');
            } catch (err) {
              showToast(err.message || 'Could not add category.', true);
            }
          });
        }

        const triggerBtn = document.getElementById('qc-open-btn');
        const formWrap = document.getElementById('qc-form-wrap');
        const cancelBtn = document.getElementById('qc-cancel-btn');
        const form = document.getElementById('qc-form');
        const signOutBtn = document.getElementById('qc-signout-btn');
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
            try {
              qcCoverData = await readValidatedImageFile(f);
              if (qcCoverStatus) qcCoverStatus.textContent = 'Attached: ' + f.name;
              if (qcCoverReset) qcCoverReset.hidden = false;
              showToast('Cover image ready (' + f.name + ').');
            } catch (err) {
              qcCoverInput.value = '';
              showToast(err.message, true);
            }
          });
        }

        if (qcCoverReset) qcCoverReset.addEventListener('click', resetQcMedia);

        attachBasicWritingToolbar({
          toolbar: document.getElementById('qc-toolbar'),
          textarea: document.getElementById('qc-body'),
          inlineFileInput: document.getElementById('qc-inline-img-file'),
          getInlineMap: function () { return qcInlineMap; }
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
                excerpt: document.getElementById('qc-excerpt').value,
                body: document.getElementById('qc-body').value,
                cover_image: qcCoverData,
                inline_images: qcInlineMap,
                status: submitStatus
              });
              form.reset();
              populateCategorySelect(qcCatSelect);
              resetQcMedia();
              setOpen(false);
              showToast(saved.status === 'draft' ? 'Saved as draft in Admin Studio.' : 'Published to Writings!');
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

    let currentFilter = 'all';
    let writings = [];

    function renderGrid() {
      const list = currentFilter === 'all'
        ? writings
        : writings.filter(w => w.category === currentFilter);

      if (countEl) {
        countEl.textContent = list.length + (list.length === 1 ? ' writing' : ' writings');
      }

      if (!list.length) {
        grid.innerHTML = '<div class="empty-sanctuary"><p>No writings in this category yet.</p></div>';
        return;
      }
      grid.innerHTML = list.map(w => writingCardHtml(w, adminLogged)).join('');
    }

    function renderFilters() {
      if (!filterHost) return;
      const cats = Array.from(new Set(writings.map(w => w.category).filter(Boolean)));
      const btns = ['<button type="button" class="topic-word' + (currentFilter === 'all' ? ' is-active' : '') + '" data-wcat="all">All</button>']
        .concat(cats.map(c =>
          '<button type="button" class="topic-word' + (currentFilter === c ? ' is-active' : '') + '" data-wcat="' + escHtml(c) + '">' + escHtml(c) + '</button>'
        ));
      filterHost.innerHTML = btns.join('');
    }

    if (filterHost) {
      filterHost.addEventListener('click', function (e) {
        const pill = e.target.closest('[data-wcat]');
        if (!pill) return;
        currentFilter = pill.getAttribute('data-wcat') || 'all';
        filterHost.querySelectorAll('.topic-word').forEach(p => p.classList.toggle('is-active', p === pill));
        renderGrid();
      });
    }

    async function loadAndRender() {
      try {
        writings = await fetchWritings(false);
        renderFilters();
        renderGrid();
      } catch (err) {
        grid.innerHTML = '<div class="empty-sanctuary"><p>' + escHtml(err.message) + '</p></div>';
      }
    }

    bindReactionAndShareClicks(grid, function () { return writings; });
    await loadAndRender();
  }

  /* ========================================================================
     COMMENTS SECTION RENDERER ON writing.html
     ======================================================================== */
  function buildCommentTree(flatComments) {
    const byId = {};
    flatComments.forEach(function (c) {
      byId[c.id] = Object.assign({}, c, { replies: [] });
    });
    const roots = [];
    flatComments.forEach(function (c) {
      const node = byId[c.id];
      if (c.parent_id && byId[c.parent_id]) {
        byId[c.parent_id].replies.push(node);
      } else {
        roots.push(node);
      }
    });
    return { roots: roots, byId: byId };
  }

  function renderCommentNodeHtml(node, actor, depth) {
    const isAdmin = node.author_role === 'admin';
    const displayName = isAdmin ? getAdminDisplayName() : (node.author_name || 'Reader');
    const initial = escHtml((displayName || 'R').charAt(0).toUpperCase());
    const allowReply = canActorReplyTo(node, actor);
    const allowDelete = canActorDeleteComment(node, actor);
    const replyLabel = actor && actor.role === 'admin'
      ? 'Reply'
      : ('Reply to ' + getAdminDisplayName());

    const avatarHtml = isAdmin
      ? '<span class="comment-avatar comment-avatar--admin" aria-hidden="true">' + DUBURI_LOGO_SVG + '</span>'
      : '<span class="comment-avatar" aria-hidden="true">' + initial + '</span>';

    const childrenHtml = (node.replies && node.replies.length)
      ? '<div class="comment-replies">' +
          node.replies.map(ch => renderCommentNodeHtml(ch, actor, depth + 1)).join('') +
        '</div>'
      : '';

    return (
      '<article class="comment-card' + (isAdmin ? ' comment-card--admin' : '') + (depth > 0 ? ' comment-card--nested' : '') + '" data-comment-id="' + escHtml(node.id) + '">' +
        '<div class="comment-card__head">' +
          avatarHtml +
          '<div class="comment-card__meta">' +
            '<div class="comment-card__author-row">' +
              '<strong class="comment-card__author">' + escHtml(displayName) + '</strong>' +
              (isAdmin ? '<span class="comment-role-badge comment-role-badge--admin">Author</span>' : '<span class="comment-role-badge">Reader</span>') +
            '</div>' +
            '<time class="comment-card__time" datetime="' + escHtml(node.created_at) + '">' + escHtml(formatDateTime(node.created_at)) + '</time>' +
          '</div>' +
        '</div>' +
        '<div class="comment-card__body">' + escHtml(node.body).replace(/\n/g, '<br>') + '</div>' +
        '<div class="comment-card__actions">' +
          (allowReply ? '<button type="button" class="comment-act-link" data-reply-to="' + escHtml(node.id) + '">&#8617; ' + escHtml(replyLabel) + '</button>' : '') +
          (allowDelete ? '<button type="button" class="comment-act-link comment-act-link--danger" data-delete-comment="' + escHtml(node.id) + '">Delete</button>' : '') +
        '</div>' +
        '<div class="comment-reply-slot" data-reply-slot="' + escHtml(node.id) + '" hidden></div>' +
        childrenHtml +
      '</article>'
    );
  }

  async function mountCommentsSection(container, writing) {
    if (!container || !writing) return;
    let flatComments = [];
    let byId = {};

    async function refreshComments() {
      try {
        flatComments = await fetchCommentsForWriting(writing.id);
      } catch (err) {
        flatComments = [];
      }
      const tree = buildCommentTree(flatComments);
      byId = tree.byId;
      const actor = getActiveCommentActor();
      const adminName = getAdminDisplayName();

      let authBarHtml = '';
      if (actor && actor.role === 'admin') {
        authBarHtml =
          '<div class="comment-auth-bar comment-auth-bar--signed">' +
            '<div class="comment-auth-bar__who">' +
              '<span class="comment-avatar comment-avatar--admin" aria-hidden="true">' + DUBURI_LOGO_SVG + '</span>' +
              '<div><strong>' + escHtml(adminName) + '</strong> <span class="comment-role-badge comment-role-badge--admin">Admin</span>' +
              '<div class="comment-auth-bar__sub">You can reply to any reader comment or post an author note.</div></div>' +
            '</div>' +
            '<a href="admin.html" class="admin-act-btn">Admin Studio &#8599;</a>' +
          '</div>';
      } else if (actor && actor.role === 'user') {
        authBarHtml =
          '<div class="comment-auth-bar comment-auth-bar--signed">' +
            '<div class="comment-auth-bar__who">' +
              '<span class="comment-avatar" aria-hidden="true">' + escHtml(actor.name.charAt(0).toUpperCase()) + '</span>' +
              '<div><strong>' + escHtml(actor.name) + '</strong> <span class="comment-role-badge">Reader</span>' +
              '<div class="comment-auth-bar__sub">Signed in to comment &amp; reply to ' + escHtml(adminName) + '.</div></div>' +
            '</div>' +
            '<button type="button" id="comment-member-signout" class="admin-act-btn">Sign Out</button>' +
          '</div>';
      } else {
        authBarHtml =
          '<div class="comment-auth-bar">' +
            '<div>' +
              '<strong>Join the reflection</strong>' +
              '<div class="comment-auth-bar__sub">Sign in with a reader account to comment on this writing.</div>' +
            '</div>' +
            '<div class="comment-auth-bar__btns">' +
              '<button type="button" id="comment-open-signin" class="admin-act-btn admin-act-btn--primary">Sign In</button>' +
              '<button type="button" id="comment-open-signup" class="admin-act-btn">Create Account</button>' +
            '</div>' +
          '</div>';
      }

      const composerHtml = actor
        ? '<form id="new-comment-form" class="comment-composer">' +
            '<label for="new-comment-input" class="skip-link">Write a comment</label>' +
            '<textarea id="new-comment-input" rows="3" maxlength="2000" required placeholder="' +
              (actor.role === 'admin'
                ? 'Write an author note or reflection...'
                : 'Share your reflection on this writing...') +
            '"></textarea>' +
            '<div class="comment-composer__foot">' +
              '<span class="comment-policy-note">' +
                (actor.role === 'admin'
                  ? 'Posting as ' + escHtml(adminName) + ' (Admin)'
                  : 'Posting as ' + escHtml(actor.name) + ' · Only ' + escHtml(adminName) + ' can reply to reader comments.') +
              '</span>' +
              '<button type="submit" class="btn btn--coral btn--sm">Post Comment &rarr;</button>' +
            '</div>' +
          '</form>'
        : '';

      const listHtml = tree.roots.length
        ? '<div class="comments-list">' +
            tree.roots.map(r => renderCommentNodeHtml(r, actor, 0)).join('') +
          '</div>'
        : '<div class="comments-empty">No comments yet. Be the first reader to share a quiet reflection.</div>';

      container.innerHTML =
        '<div class="comments-head">' +
          '<h2 class="comments-title">Comments <span class="comments-count">(' + flatComments.length + ')</span></h2>' +
          '<p class="comments-rule-note">Readers can comment on this writing and reply directly to <strong>' + escHtml(adminName) + '</strong>. Reader-to-reader replies are disabled to keep discussions calm and respectful.</p>' +
        '</div>' +
        authBarHtml +
        composerHtml +
        listHtml;

      const signInBtn = container.querySelector('#comment-open-signin');
      const signUpBtn = container.querySelector('#comment-open-signup');
      const signOutBtn = container.querySelector('#comment-member-signout');

      if (signInBtn) signInBtn.addEventListener('click', function () { openReaderAuthModal('signin', refreshComments); });
      if (signUpBtn) signUpBtn.addEventListener('click', function () { openReaderAuthModal('signup', refreshComments); });
      if (signOutBtn) {
        signOutBtn.addEventListener('click', function () {
          memberSignOut();
          showToast('Signed out.');
          refreshComments();
        });
      }

      const newForm = container.querySelector('#new-comment-form');
      if (newForm) {
        newForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          const ta = newForm.querySelector('#new-comment-input');
          const btn = newForm.querySelector('button[type="submit"]');
          if (!ta || !ta.value.trim()) return;
          if (btn) btn.disabled = true;
          try {
            await postComment(writing.id, ta.value, null);
            showToast('Comment posted!');
            await refreshComments();
          } catch (err) {
            showToast(err.message || 'Could not post comment.', true);
          } finally {
            if (btn) btn.disabled = false;
          }
        });
      }
    }

    if (!container._commentEventsBound) {
      container._commentEventsBound = true;
      container.addEventListener('click', async function (e) {
        const delBtn = e.target.closest('[data-delete-comment]');
        if (delBtn) {
          const cid = delBtn.getAttribute('data-delete-comment');
          if (!confirm('Delete this comment?')) return;
          try {
            await deleteCommentById(cid);
            showToast('Comment deleted.');
            await refreshComments();
          } catch (err) {
            showToast(err.message || 'Delete failed.', true);
          }
          return;
        }

        const repBtn = e.target.closest('[data-reply-to]');
        if (repBtn) {
          const pid = repBtn.getAttribute('data-reply-to');
          const parentComment = byId[pid];
          const actor = getActiveCommentActor();
          if (!parentComment || !canActorReplyTo(parentComment, actor)) {
            showToast('Only replies to ' + getAdminDisplayName() + ' are permitted.', true);
            return;
          }
          const slot = container.querySelector('[data-reply-slot="' + pid + '"]');
          if (!slot) return;
          if (!slot.hidden) {
            slot.hidden = true;
            slot.innerHTML = '';
            return;
          }
          // Close other open reply slots
          container.querySelectorAll('.comment-reply-slot').forEach(function (s) {
            s.hidden = true;
            s.innerHTML = '';
          });
          const targetLabel = parentComment.author_role === 'admin'
            ? getAdminDisplayName()
            : (parentComment.author_name || 'Reader');
          slot.innerHTML =
            '<form class="comment-reply-form">' +
              '<textarea rows="2" maxlength="2000" required placeholder="Write a reply to ' + escHtml(targetLabel) + '..."></textarea>' +
              '<div class="comment-reply-form__actions">' +
                '<button type="button" class="admin-act-btn" data-cancel-reply>Cancel</button>' +
                '<button type="submit" class="btn btn--coral btn--sm">Send Reply &rarr;</button>' +
              '</div>' +
            '</form>';
          slot.hidden = false;
          const rta = slot.querySelector('textarea');
          if (rta) rta.focus();

          const cancelBtn = slot.querySelector('[data-cancel-reply]');
          if (cancelBtn) {
            cancelBtn.addEventListener('click', function () {
              slot.hidden = true;
              slot.innerHTML = '';
            });
          }

          const rform = slot.querySelector('form');
          if (rform) {
            rform.addEventListener('submit', async function (ev) {
              ev.preventDefault();
              const subBtn = rform.querySelector('button[type="submit"]');
              if (subBtn) subBtn.disabled = true;
              try {
                await postComment(writing.id, rta.value, parentComment);
                showToast('Reply posted!');
                await refreshComments();
              } catch (err) {
                showToast(err.message || 'Could not post reply.', true);
              } finally {
                if (subBtn) subBtn.disabled = false;
              }
            });
          }
        }
      });
    }

    await refreshComments();
  }

  /* ========================================================================
     PAGE 2: SINGLE WRITING READER PAGE (writing.html?slug=...)
     ======================================================================== */
  async function initReaderPage() {
    const shell = document.getElementById('writing-reader-shell');
    if (!shell) return;

    await syncSiteSettingsFromCloud();

    const params = new URLSearchParams(window.location.search);
    const reqSlug = params.get('slug') || '';
    const reqId = params.get('id') || '';
    const adminLogged = isAdminLoggedIn();

    const prefs = getReaderPrefs();
    const SIZE_STEPS = ['sm', 'md', 'lg', 'xl'];

    function applyReaderPrefs() {
      document.body.classList.toggle('reader-theme-dark', prefs.theme === 'dark');
      document.body.setAttribute('data-reader-size', prefs.size);
      const themeBtn = document.getElementById('reader-theme-toggle');
      if (themeBtn) {
        const isDark = prefs.theme === 'dark';
        themeBtn.setAttribute('aria-pressed', String(isDark));
        themeBtn.innerHTML = isDark
          ? '<span aria-hidden="true">&#9728;</span><span>Light</span>'
          : '<span aria-hidden="true">&#9790;</span><span>Dark</span>';
      }
      const decBtn = document.getElementById('reader-size-dec');
      const incBtn = document.getElementById('reader-size-inc');
      const idx = SIZE_STEPS.indexOf(prefs.size);
      if (decBtn) decBtn.disabled = idx <= 0;
      if (incBtn) incBtn.disabled = idx >= SIZE_STEPS.length - 1;
    }

    applyReaderPrefs();

    const all = await fetchWritings(adminLogged);
    let writing = all.find(w => (reqSlug && w.slug === reqSlug) || (reqId && w.id === reqId));
    if (!writing && all.length) writing = all[0];

    if (!writing) {
      shell.innerHTML = '<div class="empty-sanctuary"><h1>Writing not found</h1><p>This piece may have been moved or unpublished.</p><a href="writings.html" class="btn btn--coral" style="margin-top:1.25rem;">Return to Writings &rarr;</a></div>';
      return;
    }

    updateSocialMetaTags(writing);

    const savedProg = getWritingProgress(writing.slug);
    const coverSrc = getCoverSrc(writing);

    shell.innerHTML =
      '<div class="reader-topbar">' +
        '<a href="writings.html" class="reader-back">&larr; All Writings</a>' +
        '<div class="reader-controls" role="group" aria-label="Reading comfort settings">' +
          '<button type="button" id="reader-theme-toggle" class="reader-ctrl-btn" aria-pressed="false" aria-label="Switch light or dark reading theme"></button>' +
          '<span class="reader-ctrl-sep" aria-hidden="true"></span>' +
          '<button type="button" id="reader-size-dec" class="reader-ctrl-btn reader-ctrl-btn--size" aria-label="Decrease text size">A&minus;</button>' +
          '<button type="button" id="reader-size-inc" class="reader-ctrl-btn reader-ctrl-btn--size" aria-label="Increase text size">A+</button>' +
          '<span class="reader-ctrl-sep" aria-hidden="true"></span>' +
          '<button type="button" class="reader-ctrl-btn" data-share-id="' + escHtml(writing.id) + '" aria-label="Share this writing">' + ICON_SHARE + '<span>Share</span></button>' +
          (adminLogged ? '<a href="admin.html?edit=' + encodeURIComponent(writing.id) + '" class="reader-ctrl-btn reader-ctrl-btn--edit">Edit &#9998;</a>' : '') +
        '</div>' +
      '</div>' +
      (savedProg
        ? '<div id="reader-resume-bar" class="reader-resume-bar" role="region" aria-label="Continue reading">' +
            '<span>You left off at <strong>' + savedProg.percent + '%</strong> of this writing.</span>' +
            '<div class="reader-resume-bar__actions">' +
              '<button type="button" id="reader-resume-go" class="reader-resume-bar__btn">Continue reading &darr;</button>' +
              '<button type="button" id="reader-resume-dismiss" class="reader-resume-bar__close" aria-label="Start from top">&times;</button>' +
            '</div>' +
          '</div>'
        : '') +
      '<header class="reader-header">' +
        '<div class="reader-meta-row">' +
          '<span class="reader-cat">' + escHtml(writing.category) + '</span>' +
          '<span class="reader-sep" aria-hidden="true">&middot;</span>' +
          '<time datetime="' + escHtml(writing.published_at) + '">' + escHtml(formatDate(writing.published_at)) + '</time>' +
          '<span class="reader-sep" aria-hidden="true">&middot;</span>' +
          '<span>' + escHtml(calcReadTime(writing.body)) + '</span>' +
          (writing.status === 'draft' ? '<span class="eco-tag eco-tag--info">Draft Preview</span>' : '') +
        '</div>' +
        '<h1 class="reader-title">' + escHtml(writing.title) + '</h1>' +
        (writing.bn_subtitle ? '<p class="reader-bn">' + escHtml(writing.bn_subtitle) + '</p>' : '') +
        '<p class="reader-excerpt">' + escHtml(writing.excerpt) + '</p>' +
      '</header>' +
      '<figure class="reader-cover">' +
        '<img src="' + coverSrc + '" width="1280" height="680" alt="' + escHtml(writing.title) + '">' +
      '</figure>' +
      '<article id="reader-article-body" class="reader-article">' +
        renderArticleBody(writing.body, writing.inline_images) +
      '</article>' +
      '<div class="reader-reaction-box">' +
        '<div>' +
          '<p class="reader-reaction-box__title">Did this reflection benefit you?</p>' +
          '<p class="reader-reaction-box__sub">React or share this piece with someone who may find comfort in it.</p>' +
        '</div>' +
        reactionButtonsHtml(writing, true) +
      '</div>' +
      '<section id="writing-comments-section" class="comments-section" aria-label="Reader comments"></section>';

    applyReaderPrefs();
    const themeBtn = document.getElementById('reader-theme-toggle');
    const decBtn = document.getElementById('reader-size-dec');
    const incBtn = document.getElementById('reader-size-inc');

    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        prefs.theme = prefs.theme === 'dark' ? 'light' : 'dark';
        saveReaderPrefs(prefs);
        applyReaderPrefs();
      });
    }
    if (decBtn) {
      decBtn.addEventListener('click', function () {
        const i = SIZE_STEPS.indexOf(prefs.size);
        if (i > 0) {
          prefs.size = SIZE_STEPS[i - 1];
          saveReaderPrefs(prefs);
          applyReaderPrefs();
        }
      });
    }
    if (incBtn) {
      incBtn.addEventListener('click', function () {
        const i = SIZE_STEPS.indexOf(prefs.size);
        if (i < SIZE_STEPS.length - 1) {
          prefs.size = SIZE_STEPS[i + 1];
          saveReaderPrefs(prefs);
          applyReaderPrefs();
        }
      });
    }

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
    let progTimer = null;
    function recordProgress() {
      if (!articleEl) return;
      const rect = articleEl.getBoundingClientRect();
      const artTop = rect.top + window.scrollY;
      const artEnd = artTop + articleEl.offsetHeight;
      const viewBottom = window.scrollY + window.innerHeight * 0.65;
      const span = Math.max(1, artEnd - artTop);
      const pct = ((viewBottom - artTop) / span) * 100;
      if (window.scrollY > 180 && pct > 5) {
        saveWritingProgress(writing.slug, window.scrollY, pct);
      }
    }
    window.addEventListener('scroll', function () {
      clearTimeout(progTimer);
      progTimer = setTimeout(recordProgress, 260);
    }, { passive: true });
    window.addEventListener('pagehide', recordProgress);

    bindReactionAndShareClicks(shell, function () { return all; });

    // Mount Comments section on every writing
    const commentsHost = document.getElementById('writing-comments-section');
    await mountCommentsSection(commentsHost, writing);

    const moreHost = document.getElementById('reader-more-writings');
    if (moreHost) {
      const others = all.filter(w => w.id !== writing.id && w.status === 'published').slice(0, 2);
      if (others.length) {
        moreHost.innerHTML =
          '<div class="reader-more">' +
            '<span class="eyebrow eyebrow--coral">Continue Reading</span>' +
            '<h2 class="h2">More from Duburi Writings.</h2>' +
            '<div class="writings-grid writings-grid--2">' +
              others.map(w => writingCardHtml(w, adminLogged)).join('') +
            '</div>' +
          '</div>';
        bindReactionAndShareClicks(moreHost, function () { return others; });
      }
    }
  }

  /* ========================================================================
     PAGE 3: RESTRICTED ADMIN LOGIN + EDITORIAL STUDIO (admin.html)
     ======================================================================== */
  async function initAdminPage() {
    const gate = document.getElementById('admin-login-gate');
    const studio = document.getElementById('admin-studio');
    if (!gate || !studio) return;

    await syncSiteSettingsFromCloud();

    const loginForm = document.getElementById('admin-login-form');
    const loginErr = document.getElementById('admin-login-error');
    const togglePwBtn = document.getElementById('toggle-pw-btn');
    const pwInput = document.getElementById('admin-password');

    if (togglePwBtn && pwInput) {
      togglePwBtn.addEventListener('click', function () {
        const show = pwInput.type === 'password';
        pwInput.type = show ? 'text' : 'password';
        togglePwBtn.textContent = show ? 'Hide' : 'Show';
      });
    }

    if (loginForm) {
      loginForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (loginErr) { loginErr.hidden = true; loginErr.textContent = ''; }
        const btn = loginForm.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        try {
          await signIn(
            document.getElementById('admin-email').value,
            document.getElementById('admin-password').value
          );
          showToast('Welcome back to Duburi Editorial Studio.');
          await bootStudio();
        } catch (err) {
          if (loginErr) {
            loginErr.textContent = err.message || 'Sign in failed.';
            loginErr.hidden = false;
          }
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    }

    let writings = [];
    let allComments = [];
    let filterStatus = 'all';
    let commentFilter = 'all';
    let searchQuery = '';
    let editingId = null;
    let editorCoverData = '';
    let editorInlineMap = {};

    function switchAdminView(view) {
      studio.querySelectorAll('[data-admin-nav]').forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-admin-nav') === view);
      });
      studio.querySelectorAll('[data-admin-view]').forEach(function (p) {
        p.hidden = p.getAttribute('data-admin-view') !== view;
      });
    }

    function updateMetrics() {
      const total = writings.length;
      const pub = writings.filter(w => w.status === 'published').length;
      const drafts = total - pub;
      const likes = writings.reduce((s, w) => s + (Number(w.likes) || 0), 0);
      const dislikes = writings.reduce((s, w) => s + (Number(w.dislikes) || 0), 0);

      const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };
      setTxt('kpi-total', total);
      setTxt('kpi-published', pub);
      setTxt('kpi-drafts', drafts);
      setTxt('kpi-reactions', likes + ' / ' + dislikes);
      setTxt('admin-comments-badge', allComments.filter(c => c.author_role === 'user').length);
    }

    function renderAdminCategoriesUI() {
      const chipsHost = document.getElementById('admin-categories-list');
      const edCatSelect = document.getElementById('ed-category');
      const cats = getCustomCategories();
      populateCategorySelect(edCatSelect);

      if (!chipsHost) return;
      chipsHost.innerHTML = cats.map(function (c) {
        const count = writings.filter(w => w.category === c).length;
        return (
          '<span class="admin-cat-chip">' +
            '<span class="admin-cat-chip__name">' + escHtml(c) + '</span>' +
            '<span class="admin-cat-chip__count">' + count + '</span>' +
            (cats.length > 1
              ? '<button type="button" class="admin-cat-chip__del" data-remove-cat="' + escHtml(c) + '" aria-label="Remove ' + escHtml(c) + '">&times;</button>'
              : '') +
          '</span>'
        );
      }).join('');
    }

    function renderAdminCommentsList() {
      const host = document.getElementById('admin-comments-list');
      if (!host) return;

      const writingMap = {};
      writings.forEach(w => { writingMap[w.id] = w; });

      // Identify user comments that have an admin reply directly under them
      const repliedParentIds = new Set(
        allComments.filter(c => c.author_role === 'admin' && c.parent_id).map(c => c.parent_id)
      );

      let readerMsgs = allComments.filter(c => c.author_role === 'user');
      if (commentFilter === 'unreplied') {
        readerMsgs = readerMsgs.filter(c => !repliedParentIds.has(c.id));
      }

      if (!readerMsgs.length) {
        host.innerHTML = '<div class="admin-empty"><p>' +
          (commentFilter === 'unreplied' ? 'All reader comments have been replied to.' : 'No reader comments yet.') +
        '</p></div>';
        return;
      }

      host.innerHTML = readerMsgs.map(function (c) {
        const w = writingMap[c.writing_id];
        const wTitle = w ? w.title : 'Writing';
        const wHref = w ? ('writing.html?slug=' + encodeURIComponent(w.slug) + '#writing-comments-section') : 'writings.html';
        const adminReplies = allComments.filter(r => r.parent_id === c.id && r.author_role === 'admin');

        return (
          '<article class="admin-comment-item">' +
            '<div class="admin-comment-item__top">' +
              '<div>' +
                '<strong>' + escHtml(c.author_name || 'Reader') + '</strong> ' +
                '<span class="admin-comment-item__email">(' + escHtml(c.author_email) + ')</span>' +
                '<div class="admin-comment-item__where">On: <a href="' + wHref + '">' + escHtml(wTitle) + ' &#8599;</a> &middot; ' + escHtml(formatDateTime(c.created_at)) + '</div>' +
              '</div>' +
              '<span class="eco-tag ' + (adminReplies.length ? 'eco-tag--live' : 'eco-tag--info') + '">' +
                (adminReplies.length ? 'Replied' : 'Awaiting Reply') +
              '</span>' +
            '</div>' +
            '<p class="admin-comment-item__body">' + escHtml(c.body).replace(/\n/g, '<br>') + '</p>' +
            (adminReplies.length
              ? '<div class="admin-comment-item__replies">' +
                  adminReplies.map(r =>
                    '<div class="admin-comment-reply-pill"><strong>' + escHtml(getAdminDisplayName()) + ':</strong> ' + escHtml(r.body) + '</div>'
                  ).join('') +
                '</div>'
              : '') +
            '<form class="admin-comment-reply-form" data-admin-reply-id="' + escHtml(c.id) + '" data-admin-reply-wid="' + escHtml(c.writing_id) + '">' +
              '<input type="text" required maxlength="2000" placeholder="Reply as ' + escHtml(getAdminDisplayName()) + '...">' +
              '<button type="submit" class="admin-act-btn admin-act-btn--primary">Reply</button>' +
              '<button type="button" class="admin-act-btn admin-act-btn--danger" data-admin-del-comment="' + escHtml(c.id) + '">Delete</button>' +
            '</form>' +
          '</article>'
        );
      }).join('');
    }

    function renderAdminList() {
      const listEl = document.getElementById('admin-writings-list');
      if (!listEl) return;

      const filtered = writings.filter(function (w) {
        if (filterStatus !== 'all' && w.status !== filterStatus) return false;
        if (searchQuery) {
          const hay = (w.title + ' ' + w.category + ' ' + w.bn_subtitle + ' ' + w.excerpt).toLowerCase();
          if (!hay.includes(searchQuery)) return false;
        }
        return true;
      });

      if (!filtered.length) {
        listEl.innerHTML = '<div class="admin-empty"><p>No writings match your filter.</p></div>';
        return;
      }

      listEl.innerHTML = filtered.map(function (w) {
        const isPub = w.status === 'published';
        const cCount = allComments.filter(c => c.writing_id === w.id).length;
        return (
          '<article class="admin-row">' +
            '<div class="admin-row__thumb">' +
              '<img src="' + getCoverSrc(w) + '" width="240" height="128" alt="">' +
            '</div>' +
            '<div class="admin-row__info">' +
              '<div class="admin-row__meta">' +
                '<span class="eco-tag ' + (isPub ? 'eco-tag--live' : 'eco-tag--info') + '">' + (isPub ? 'Published' : 'Draft') + '</span>' +
                '<span class="admin-row__cat">' + escHtml(w.category) + '</span>' +
                '<span class="admin-row__date">' + escHtml(formatDate(w.published_at)) + '</span>' +
              '</div>' +
              '<h3 class="admin-row__title">' + escHtml(w.title) + '</h3>' +
              (w.bn_subtitle ? '<p class="admin-row__bn">' + escHtml(w.bn_subtitle) + '</p>' : '') +
              '<div class="admin-row__stats">' +
                '<span>' + escHtml(calcReadTime(w.body)) + '</span>' +
                '<span>&middot;</span>' +
                '<span>' + (Number(w.likes) || 0) + ' Likes</span>' +
                '<span>&middot;</span>' +
                '<span>' + cCount + (cCount === 1 ? ' Comment' : ' Comments') + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="admin-row__actions">' +
              '<button type="button" class="admin-act-btn admin-act-btn--primary" data-edit-id="' + escHtml(w.id) + '">Edit</button>' +
              '<a href="writing.html?slug=' + encodeURIComponent(w.slug) + '" class="admin-act-btn">View &#8599;</a>' +
              '<button type="button" class="admin-act-btn" data-toggle-status="' + escHtml(w.id) + '">' + (isPub ? 'Unpublish' : 'Publish') + '</button>' +
              '<button type="button" class="admin-act-btn admin-act-btn--danger" data-delete-id="' + escHtml(w.id) + '">Delete</button>' +
            '</div>' +
          '</article>'
        );
      }).join('');
    }

    function updateEditorCoverUI() {
      const prev = document.getElementById('ed-cover-preview');
      const resetBtn = document.getElementById('ed-cover-reset');
      const label = document.getElementById('ed-cover-status');
      if (prev) prev.src = editorCoverData && isSafeImageSrc(editorCoverData) ? editorCoverData : DEFAULT_COVER_SRC;
      if (resetBtn) resetBtn.hidden = !editorCoverData;
      if (label) {
        label.textContent = editorCoverData
          ? 'Custom AVIF/WebP image attached (displayed cleanly below title)'
          : 'Using default Duburi study illustration · Upload AVIF or WebP only';
      }
    }

    function openEditor(writing) {
      editingId = writing ? writing.id : null;
      editorCoverData = writing && writing.cover_image && isSafeImageSrc(writing.cover_image) ? writing.cover_image : '';
      editorInlineMap = writing && writing.inline_images && typeof writing.inline_images === 'object'
        ? Object.assign({}, writing.inline_images)
        : {};

      const heading = document.getElementById('editor-heading');
      if (heading) heading.textContent = writing ? 'Edit Writing' : 'Compose New Writing';

      document.getElementById('ed-id').value = writing ? writing.id : '';
      document.getElementById('ed-slug').value = writing ? writing.slug : '';
      document.getElementById('ed-title').value = writing ? writing.title : '';
      document.getElementById('ed-bn').value = writing ? (writing.bn_subtitle || '') : '';
      populateCategorySelect(document.getElementById('ed-category'), writing ? writing.category : getCustomCategories()[0]);
      document.getElementById('ed-status').value = writing ? (writing.status || 'published') : 'published';
      document.getElementById('ed-date').value = writing ? (writing.published_at || todayIso()) : todayIso();
      document.getElementById('ed-excerpt').value = writing ? (writing.excerpt || '') : '';
      document.getElementById('ed-body').value = writing ? (writing.body || '') : '';

      const coverFileIn = document.getElementById('ed-cover-file');
      if (coverFileIn) coverFileIn.value = '';
      updateEditorCoverUI();
      updateWordStats();
      setPreviewMode(false);
      switchAdminView('editor');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function updateWordStats() {
      const bodyVal = document.getElementById('ed-body')?.value || '';
      const clean = bodyVal.replace(/!\[[^\]]*\]\([^)]+\)/g, ' ');
      const words = clean.trim().split(/\s+/).filter(Boolean).length;
      const el = document.getElementById('ed-word-stats');
      if (el) el.textContent = words + ' words · ' + calcReadTime(bodyVal);
    }

    function setPreviewMode(on) {
      const writePane = document.getElementById('ed-write-pane');
      const prevPane = document.getElementById('ed-preview-pane');
      const btnW = document.getElementById('ed-mode-write');
      const btnP = document.getElementById('ed-mode-preview');
      if (writePane) writePane.hidden = on;
      if (prevPane) {
        prevPane.hidden = !on;
        if (on) {
          const ttl = document.getElementById('ed-title').value || 'Untitled Writing';
          const bn = document.getElementById('ed-bn').value;
          const bdy = document.getElementById('ed-body').value;
          const cov = editorCoverData && isSafeImageSrc(editorCoverData) ? editorCoverData : DEFAULT_COVER_SRC;
          prevPane.innerHTML =
            '<h2 class="reader-title" style="font-size:clamp(1.85rem,3vw,2.6rem);margin-bottom:0.5rem;">' + escHtml(ttl) + '</h2>' +
            (bn ? '<p class="reader-bn" style="margin-bottom:1.25rem;">' + escHtml(bn) + '</p>' : '') +
            '<figure class="reader-cover" style="margin-bottom:1.75rem;"><img src="' + cov + '" alt=""></figure>' +
            '<div class="reader-article">' + renderArticleBody(bdy, editorInlineMap) + '</div>';
        }
      }
      if (btnW) btnW.classList.toggle('is-active', !on);
      if (btnP) btnP.classList.toggle('is-active', on);
    }

    async function refreshData() {
      writings = await fetchWritings(true);
      try { allComments = await fetchAllComments(); } catch (_) { allComments = []; }
      updateMetrics();
      renderAdminList();
      renderAdminCategoriesUI();
      renderAdminCommentsList();
    }

    let studioBound = false;
    function bindStudioControls() {
      if (studioBound) return;
      studioBound = true;

      studio.querySelectorAll('[data-admin-nav]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const v = btn.getAttribute('data-admin-nav');
          if (v === 'editor') openEditor(null);
          else switchAdminView(v);
        });
      });

      // Quick "Edit Name" button on the Hero Cover -> jumps cleanly to Profile Name input
      const heroEditBtn = document.getElementById('hero-edit-name-btn');
      if (heroEditBtn) {
        heroEditBtn.addEventListener('click', function () {
          switchAdminView('settings');
          const inp = document.getElementById('profile-admin-name');
          if (inp) {
            inp.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(function () { inp.focus(); inp.select(); }, 250);
          }
        });
      }

      const newBtn = document.getElementById('admin-new-btn');
      if (newBtn) newBtn.addEventListener('click', function () { openEditor(null); });

      const signoutBtn = document.getElementById('admin-signout-btn');
      if (signoutBtn) {
        signoutBtn.addEventListener('click', function () {
          signOut();
          studio.hidden = true;
          gate.hidden = false;
          if (loginForm) loginForm.reset();
          window.scrollTo({ top: 0, behavior: 'auto' });
          showToast('Signed out cleanly.');
        });
      }

      const searchIn = document.getElementById('admin-search');
      if (searchIn) {
        searchIn.addEventListener('input', function () {
          searchQuery = searchIn.value.trim().toLowerCase();
          renderAdminList();
        });
      }

      studio.querySelectorAll('[data-status-filter]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          filterStatus = btn.getAttribute('data-status-filter') || 'all';
          studio.querySelectorAll('[data-status-filter]').forEach(b => b.classList.toggle('is-active', b === btn));
          renderAdminList();
        });
      });

      // Comments Manager filters + reply + delete
      studio.querySelectorAll('[data-comment-filter]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          commentFilter = btn.getAttribute('data-comment-filter') || 'all';
          studio.querySelectorAll('[data-comment-filter]').forEach(b => b.classList.toggle('is-active', b === btn));
          renderAdminCommentsList();
        });
      });

      const commentsListEl = document.getElementById('admin-comments-list');
      if (commentsListEl) {
        commentsListEl.addEventListener('submit', async function (e) {
          const form = e.target.closest('[data-admin-reply-id]');
          if (!form) return;
          e.preventDefault();
          const pid = form.getAttribute('data-admin-reply-id');
          const wid = form.getAttribute('data-admin-reply-wid');
          const inp = form.querySelector('input');
          const parentComment = allComments.find(c => c.id === pid);
          if (!inp || !inp.value.trim() || !parentComment) return;
          try {
            await postComment(wid, inp.value, parentComment);
            showToast('Reply sent as ' + getAdminDisplayName() + '!');
            await refreshData();
          } catch (err) {
            showToast(err.message || 'Could not send reply.', true);
          }
        });

        commentsListEl.addEventListener('click', async function (e) {
          const delBtn = e.target.closest('[data-admin-del-comment]');
          if (!delBtn) return;
          const cid = delBtn.getAttribute('data-admin-del-comment');
          if (!confirm('Delete this reader comment and its replies?')) return;
          try {
            await deleteCommentById(cid);
            showToast('Comment removed.');
            await refreshData();
          } catch (err) {
            showToast(err.message || 'Could not delete comment.', true);
          }
        });
      }

      // Admin Profile Display Name Form
      const profileForm = document.getElementById('admin-profile-form');
      if (profileForm) {
        profileForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          const inp = document.getElementById('profile-admin-name');
          const newName = (inp?.value || '').trim();
          if (!newName) { showToast('Please enter a display name.', true); return; }
          try {
            await saveSiteSettings({ admin_display_name: newName });
            const coverNameEl = document.getElementById('studio-admin-name');
            if (coverNameEl) coverNameEl.textContent = getAdminDisplayName();
            renderAdminCommentsList();
            showToast('Display name updated to "' + getAdminDisplayName() + '".');
          } catch (err) {
            showToast(err.message || 'Could not save display name.', true);
          }
        });
      }

      // Custom Categories Manager (Settings + Inline Editor Adder)
      const catForm = document.getElementById('admin-cat-form');
      if (catForm) {
        catForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          const inp = document.getElementById('cat-new-input');
          const val = (inp?.value || '').trim();
          if (!val) return;
          try {
            const cats = getCustomCategories();
            if (cats.some(c => c.toLowerCase() === val.toLowerCase())) {
              showToast('That category already exists.', true);
              return;
            }
            cats.push(val);
            await saveSiteSettings({ categories: cats });
            inp.value = '';
            renderAdminCategoriesUI();
            showToast('Added custom category "' + val + '".');
          } catch (err) {
            showToast(err.message || 'Could not add category.', true);
          }
        });
      }

      const catChipsHost = document.getElementById('admin-categories-list');
      if (catChipsHost) {
        catChipsHost.addEventListener('click', async function (e) {
          const btn = e.target.closest('[data-remove-cat]');
          if (!btn) return;
          const target = btn.getAttribute('data-remove-cat');
          const cats = getCustomCategories().filter(c => c !== target);
          if (!cats.length) { showToast('At least one category is required.', true); return; }
          try {
            await saveSiteSettings({ categories: cats });
            renderAdminCategoriesUI();
            showToast('Removed "' + target + '" from category set.');
          } catch (err) {
            showToast(err.message || 'Could not remove category.', true);
          }
        });
      }

      const catResetBtn = document.getElementById('cat-reset-btn');
      if (catResetBtn) {
        catResetBtn.addEventListener('click', async function () {
          try {
            await saveSiteSettings({ categories: DEFAULT_CATEGORIES.slice() });
            renderAdminCategoriesUI();
            showToast('Restored default Duburi categories.');
          } catch (err) {
            showToast(err.message || 'Could not restore categories.', true);
          }
        });
      }

      const edNewCatBtn = document.getElementById('ed-new-cat-btn');
      const edNewCatIn = document.getElementById('ed-new-cat-input');
      if (edNewCatBtn && edNewCatIn) {
        edNewCatBtn.addEventListener('click', async function () {
          const val = edNewCatIn.value.trim();
          if (!val) return;
          try {
            const cats = getCustomCategories();
            if (!cats.some(c => c.toLowerCase() === val.toLowerCase())) {
              cats.push(val);
              await saveSiteSettings({ categories: cats });
            }
            renderAdminCategoriesUI();
            populateCategorySelect(document.getElementById('ed-category'), val);
            edNewCatIn.value = '';
            showToast('Custom category "' + val + '" added & selected.');
          } catch (err) {
            showToast(err.message || 'Could not add category.', true);
          }
        });
      }

      // Row actions
      const listEl = document.getElementById('admin-writings-list');
      const delModal = document.getElementById('admin-delete-modal');
      const delTitleEl = document.getElementById('del-modal-title');
      const delConfirmBtn = document.getElementById('del-confirm-btn');
      const delCancelBtn = document.getElementById('del-cancel-btn');
      let pendingDeleteId = null;

      if (listEl) {
        listEl.addEventListener('click', async function (e) {
          const editBtn = e.target.closest('[data-edit-id]');
          if (editBtn) {
            const w = writings.find(x => x.id === editBtn.getAttribute('data-edit-id'));
            if (w) openEditor(w);
            return;
          }
          const togBtn = e.target.closest('[data-toggle-status]');
          if (togBtn) {
            const w = writings.find(x => x.id === togBtn.getAttribute('data-toggle-status'));
            if (w) {
              const nextSt = w.status === 'published' ? 'draft' : 'published';
              await saveWriting(Object.assign({}, w, { status: nextSt }));
              await refreshData();
              showToast(nextSt === 'published' ? 'Writing published live!' : 'Moved to drafts.');
            }
            return;
          }
          const delBtn = e.target.closest('[data-delete-id]');
          if (delBtn) {
            const w = writings.find(x => x.id === delBtn.getAttribute('data-delete-id'));
            if (w && delModal) {
              pendingDeleteId = w.id;
              if (delTitleEl) delTitleEl.textContent = w.title;
              delModal.hidden = false;
            }
          }
        });
      }

      if (delCancelBtn && delModal) {
        delCancelBtn.addEventListener('click', function () { pendingDeleteId = null; delModal.hidden = true; });
      }
      if (delConfirmBtn && delModal) {
        delConfirmBtn.addEventListener('click', async function () {
          if (!pendingDeleteId) return;
          try {
            await deleteWriting(pendingDeleteId);
            pendingDeleteId = null;
            delModal.hidden = true;
            await refreshData();
            showToast('Writing deleted.');
          } catch (err) {
            showToast(err.message || 'Delete failed.', true);
          }
        });
      }

      // Cover image upload (AVIF / WebP ONLY)
      const edCoverInput = document.getElementById('ed-cover-file');
      const edCoverReset = document.getElementById('ed-cover-reset');
      if (edCoverInput) {
        edCoverInput.addEventListener('change', async function () {
          const f = edCoverInput.files && edCoverInput.files[0];
          if (!f) return;
          try {
            editorCoverData = await readValidatedImageFile(f);
            updateEditorCoverUI();
            showToast('Cover image updated (' + f.name + ').');
          } catch (err) {
            edCoverInput.value = '';
            showToast(err.message, true);
          }
        });
      }
      if (edCoverReset) {
        edCoverReset.addEventListener('click', function () {
          editorCoverData = '';
          if (edCoverInput) edCoverInput.value = '';
          updateEditorCoverUI();
          showToast('Reset to default Duburi cover illustration.');
        });
      }

      const edBody = document.getElementById('ed-body');
      if (edBody) edBody.addEventListener('input', updateWordStats);

      attachBasicWritingToolbar({
        toolbar: document.getElementById('ed-toolbar'),
        textarea: edBody,
        inlineFileInput: document.getElementById('ed-inline-img-file'),
        getInlineMap: function () { return editorInlineMap; },
        onChanged: updateWordStats
      });

      const btnW = document.getElementById('ed-mode-write');
      const btnP = document.getElementById('ed-mode-preview');
      if (btnW) btnW.addEventListener('click', function () { setPreviewMode(false); });
      if (btnP) btnP.addEventListener('click', function () { setPreviewMode(true); });

      const edForm = document.getElementById('admin-editor-form');
      if (edForm) {
        edForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          try {
            const saved = await saveWriting({
              id: document.getElementById('ed-id').value || null,
              slug: document.getElementById('ed-slug').value || null,
              title: document.getElementById('ed-title').value,
              bn_subtitle: document.getElementById('ed-bn').value,
              category: document.getElementById('ed-category').value,
              status: document.getElementById('ed-status').value,
              published_at: document.getElementById('ed-date').value || todayIso(),
              excerpt: document.getElementById('ed-excerpt').value,
              body: document.getElementById('ed-body').value,
              cover_image: editorCoverData,
              inline_images: editorInlineMap
            });
            await refreshData();
            switchAdminView('writings');
            showToast(editingId ? 'Writing updated successfully!' : (saved.status === 'draft' ? 'Draft saved!' : 'New writing published!'));
            editingId = null;
          } catch (err) {
            showToast(err.message || 'Could not save writing.', true);
          }
        });
      }

      const edCancel = document.getElementById('ed-cancel-btn');
      if (edCancel) edCancel.addEventListener('click', function () { switchAdminView('writings'); });

      const exportBtn = document.getElementById('admin-export-btn');
      if (exportBtn) {
        exportBtn.addEventListener('click', function () {
          const blob = new Blob([JSON.stringify(writings, null, 2)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'duburi-writings-backup-' + todayIso() + '.json';
          a.click();
          URL.revokeObjectURL(a.href);
          showToast('Backup downloaded.');
        });
      }

      const importIn = document.getElementById('admin-import-input');
      if (importIn) {
        importIn.addEventListener('change', function () {
          const file = importIn.files && importIn.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = async function () {
            try {
              const arr = JSON.parse(String(reader.result || '[]'));
              if (!Array.isArray(arr)) throw new Error('Invalid JSON backup format.');
              for (const item of arr) {
                if (item && item.title && item.body) await saveWriting(item);
              }
              await refreshData();
              showToast('Imported ' + arr.length + ' writings.');
            } catch (err) {
              showToast(err.message || 'Import failed.', true);
            }
            importIn.value = '';
          };
          reader.readAsText(file);
        });
      }

      const hashBtn = document.getElementById('gen-hash-btn');
      if (hashBtn) {
        hashBtn.addEventListener('click', function () {
          const em = (document.getElementById('hash-email')?.value || '').trim().toLowerCase();
          const pw = document.getElementById('hash-pw')?.value || '';
          const out = document.getElementById('hash-output');
          if (!em || !pw) { showToast('Enter both email and new password.', true); return; }
          if (out) out.value = sha256Hex(em + '::' + pw);
          showToast('SHA-256 hash generated. Paste into assets/js/duburi-config.js.');
        });
      }
    }

    async function bootStudio() {
      const sess = getSession();
      if (!sess) {
        gate.hidden = false;
        studio.hidden = true;
        return;
      }
      gate.hidden = true;
      studio.hidden = false;

      await syncSiteSettingsFromCloud();

      const nameEl = document.getElementById('studio-admin-name');
      const profileNameInput = document.getElementById('profile-admin-name');
      const hashEmailEl = document.getElementById('hash-email');
      const modeEl = document.getElementById('studio-storage-mode');
      const curDisplayName = getAdminDisplayName();
      if (nameEl) nameEl.textContent = curDisplayName;
      if (profileNameInput) profileNameInput.value = curDisplayName;
      if (hashEmailEl && !hashEmailEl.value) hashEmailEl.value = sess.email;
      window.scrollTo({ top: 0, behavior: 'auto' });
      if (modeEl) {
        modeEl.textContent = IS_CLOUD ? 'Global Cloud Sync (Supabase)' : 'Local Preview Mode';
        modeEl.className = 'admin-hero-badge ' + (IS_CLOUD ? 'admin-hero-badge--live' : 'admin-hero-badge--local');
      }

      bindStudioControls();
      await refreshData();

      const params = new URLSearchParams(window.location.search);
      const editReq = params.get('edit');
      if (editReq) {
        const target = writings.find(w => w.id === editReq);
        if (target) openEditor(target);
      } else if (params.get('new') === '1') {
        openEditor(null);
      }
    }

    await bootStudio();
  }

  document.addEventListener('DOMContentLoaded', function () {
    initWritingsPage();
    initReaderPage();
    initAdminPage();
  });
})();
