/**
 * Duburi D1 Database Schema, Seeders & Version-Gated Migrations
 */

let schemaInitialized = false;

export const DEFAULT_ROLE_DEFINITIONS = [
  { slug: 'admin',     name: 'Admin',            can_write: 1, can_publish_books: 1, can_upload_media: 1, can_manage_comments: 1, can_manage_users: 1, can_access_dashboard: 1, is_system: 1 },
  { slug: 'writer',    name: 'Writer',           can_write: 1, can_publish_books: 1, can_upload_media: 1, can_manage_comments: 0, can_manage_users: 0, can_access_dashboard: 1, is_system: 1 },
  { slug: 'author',    name: 'Author',           can_write: 1, can_publish_books: 1, can_upload_media: 1, can_manage_comments: 0, can_manage_users: 0, can_access_dashboard: 1, is_system: 0 },
  { slug: 'moderator', name: 'Moderator',        can_write: 0, can_publish_books: 0, can_upload_media: 1, can_manage_comments: 1, can_manage_users: 0, can_access_dashboard: 1, is_system: 1 },
  { slug: 'tutor',     name: 'Tutor',            can_write: 0, can_publish_books: 0, can_upload_media: 0, can_manage_comments: 0, can_manage_users: 0, can_access_dashboard: 1, is_system: 1 },
  { slug: 'student',   name: 'Student',          can_write: 0, can_publish_books: 0, can_upload_media: 1, can_manage_comments: 0, can_manage_users: 0, can_access_dashboard: 1, is_system: 0 },
  { slug: 'user',      name: 'Member / Student', can_write: 0, can_publish_books: 0, can_upload_media: 1, can_manage_comments: 0, can_manage_users: 0, can_access_dashboard: 1, is_system: 1 }
];

const DUMMY_BOOK_SEED = {"id": "book-surface-to-depth", "slug": "from-the-surface-to-the-depth", "title_en": "From the Surface to the Depths", "title_bn": "অগভীরতা থেকে গভীরতায়", "author_en": "Duburi", "author_bn": "ডুবুরি এডিটোরিয়াল", "cover_url": "assets/img/illus-writing-cover.webp", "cover_title": "From the Surface to the Depths", "cover_subtitle": "অগভীরতা থেকে গভীরতায়", "cover_author": "Duburi", "category": "Reflections", "featured": true, "status": "published", "created_at": "2026-12-01T00:00:00.000Z", "pages": [{"page_number": 1, "content_en": "## Chapter I · The Noise of the Surface\n\nThere is a quiet exhaustion that does not come from heavy labor. It comes from spending entire weeks skimming across the surface of our own lives—checking, reacting, hurrying from one small urgency to the next while the heart never gets a single silent minute to settle.\n\nWe recite prayers at the speed of our notifications. We carry good intentions, yet leave them no stillness in which to take root.\n\n> The ocean is restless only where the wind meets its skin. Descend a few quiet fathoms, and the storm above loses its voice.\n\nThis short volume is an invitation to step beneath the hurry—one deliberate page, one honest pause, and one sincere breath at a time.", "content_bn": "## অধ্যায় ১ · উপরিভাগের কোলাহল\n\nএক ধরনের নীরব ক্লান্তি আছে, যা কেবল কায়িক পরিশ্রম থেকে আসে না। এটি আসে সপ্তাহের পর সপ্তাহ নিজের জীবনের উপরিভাগ ছুঁয়ে ভেসে থাকার কারণে—এক ব্যস্ততা থেকে আরেক ব্যস্ততায় ছুটতে ছুটতে হৃদয় কখনো এক মিনিট স্থির হয়ে বসার সুযোগ পায় না।\n\nআমরা নামাজ পড়ি নোটিফিকেশনের গতিতে। আমাদের ভেতর ভালো নিয়ত থাকে, কিন্তু সেগুলো শিকড় গাড়ার মতো নীরবতা পায় না।\n\n> সমুদ্র অশান্ত থাকে কেবল তার উপরিভাগেই, যেখানে বাতাস আছড়ে পড়ে। কয়েক হাত গভীরে নামলেই ওপরের ঝড় তার শব্দ হারিয়ে ফেলে।\n\nএই ছোট্ট বইটি সেই তাড়াহুড়োর নিচে নেমে আসার একটি শান্ত আহ্বান—একটি করে পৃষ্ঠা, একটি করে সৎ বিরতি, এবং একটি করে সচেতন নিঃশ্বাসের মাধ্যমে।"}, {"page_number": 2, "content_en": "## Chapter II · Learning to Pause Before Dawn\n\nBefore the street wakes and before the first screen lights up, there is a narrow window of mercy. In those quiet minutes around Fajr, the soul is still unguarded by pride or noise.\n\nYou do not need an elaborate schedule to begin. Start with **ten protected minutes** where your first spoken words belong solely to Allah.\n\nRead a single page of the Qur’an slowly enough to notice how your chest responds. Sit with one verse until it stops feeling like text on paper and begins to sound like guidance addressed directly to your heart.", "content_bn": "## অধ্যায় ২ · ফজরের আগে থেমে দাঁড়ানো\n\nরাস্তা জেগে ওঠার আগে এবং ফোনের পর্দা জ্বলে ওঠার আগে রহমতের এক সংক্ষিপ্ত জানালা খোলা থাকে। ফজরের সেই নীরব মুহূর্তগুলোতে অন্তর তখনো অহংকার বা কোলাহলের আবরণে ঢাকা পড়ে না।\n\nশুরু করার জন্য জটিল কোনো রুটিনের প্রয়োজন নেই। কেবল **দশটি সুরক্ষিত মিনিট** দিয়ে শুরু করুন, যেখানে আপনার দিনের প্রথম সচেতন শব্দগুলো কেবল আল্লাহর জন্যই থাকবে।\n\nকুরআনের একটি পৃষ্ঠা এতটা ধীরে পড়ুন যেন বুঝতে পারেন আপনার হৃদয় কীভাবে সাড়া দিচ্ছে। একটি আয়াতের সামনে থেমে থাকুন, যতক্ষণ না তা কেবল কাগজের লেখা না থেকে সরাসরি আপনার অন্তরের পথনির্দেশ হয়ে ওঠে।"}, {"page_number": 3, "content_en": "## Chapter III · The Hidden Stitching of Sincerity\n\nAn old bookbinder once pointed to the linen thread hidden deep inside a book’s spine. Once the cloth cover is pressed over it, no reader ever sees those stitches—yet if the craftsman grows careless with what is unseen, the entire volume falls apart the moment it is opened.\n\nSo it is with *ikhlas*—sincerity. Public moments may attract admiration, but it is the **unseen acts of devotion** that hold a believer’s life together when hardship arrives.\n\n> A lamp lit before dawn does not ask who noticed its glow. It burns steadily because its oil was poured for the One who never sleeps.", "content_bn": "## অধ্যায় ৩ · ইখলাসের অদৃশ্য সেলাই\n\nএক প্রবীণ বই বাঁধাইকার একবার একটি বইয়ের মেরুদণ্ডের ভেতর লুকানো সুতার সেলাই দেখিয়েছিলেন। ওপরে কাপড়ের মলাট বসে গেলে কোনো পাঠক আর সেই সেলাই দেখতে পায় না—অথচ কারিগর যদি সেই অদৃশ্য সেলাইয়ে অবহেলা করেন, তবে বইটি খুলতেই পুরোটা খুলে পড়ে যায়।\n\n*ইখলাস* বা আন্তরিকতাও ঠিক তেমনই। প্রকাশ্য কাজ হয়তো মানুষের প্রশংসা আনে, কিন্তু কঠিন সময়ে মুমিনের জীবনকে শক্তভাবে ধরে রাখে সেই **অদৃশ্য ইবাদতগুলোই**।\n\n> ভোরের আগে জ্বলা প্রদীপ কখনো জিজ্ঞেস করে না কে তার আলো দেখল। তা স্থিরভাবে জ্বলে ওঠে সেই মহান রবের জন্য, যিনি কখনো ঘুমান না।"}, {"page_number": 4, "content_en": "## Chapter IV · Gratitude Inside Ordinary Days\n\nWe often wait for dramatic relief before saying *Alhamdulillah* with our whole heart. Yet the Prophet ﷺ asked Allah for *qalban shaakirah*—a deeply grateful heart that sees mercy inside ordinary afternoons.\n\nNotice three quiet gifts today that never asked for applause: the steady rhythm of your breathing, the unseen harms turned away from your home, and the fact that your heart still longs to return to its Lord.\n\nGratitude does not deny sorrow; it simply refuses to let temporary heaviness erase the memory of a Lord who has carried you through every storm thus far.", "content_bn": "## অধ্যায় ৪ · সাধারণ দিনের মাঝে কৃতজ্ঞতা\n\nআমরা প্রায়ই পূর্ণ হৃদয়ে *আলহামদুলিল্লাহ* বলার জন্য বড় কোনো সুখবরের অপেক্ষা করি। অথচ নবী ﷺ আল্লাহর কাছে চেয়েছিলেন *ক্বলবান শাকেরা*—এমন এক কৃতজ্ঞ হৃদয়, যা সাধারণ বিকেলের ভেতরেও আল্লাহর মমতা দেখতে পায়।\n\nআজকের দিনের এমন তিনটি নীরব নেয়ামত খেয়াল করুন যা কখনো করতালি চায়নি: আপনার শ্বাস-প্রশ্বাসের শান্ত ছন্দ, আপনার ঘর থেকে অদৃশ্যভাবে সরে যাওয়া বহু বিপদ, আর রবের দিকে ফিরে যাওয়ার জন্য আপনার হৃদয়ের ভেতরের সেই নীরব ব্যাকুলতা।\n\nকৃতজ্ঞতা কখনো দুঃখকে অস্বীকার করে না; বরং সাময়িক ভার যেন আপনাকে সেই মহান রবকে ভুলিয়ে না দেয়, যিনি প্রতিটি ঝড়ের ভেতর দিয়ে আপনাকে এতদূর বয়ে এনেছেন।"}, {"page_number": 5, "content_en": "## Chapter V · Parenting the Nafs With Patience\n\nPerfectionism disguises itself as high ambition, yet it quietly destroys consistency. We promise ourselves sudden transformation overnight, burn out by Thursday, and conclude that we are incapable of change.\n\nProphetic wisdom teaches gradualism. A compassionate parent does not abandon a child the first time they stumble, nor demand a marathon on the first morning.\n\nChoose one **modest daily anchor** you can keep even on your hardest day—two unhurried rak’ahs, five minutes of evening *adhkar*, or one honest pause before reacting in anger. Guard that small rhythm until it becomes who you are.", "content_bn": "## অধ্যায় ৫ · ধৈর্যের সাথে নাফসের পরিচর্যা\n\nনিখুঁত হওয়ার মোহ অনেক সময় উচ্চাকাঙ্ক্ষার ছদ্মবেশে আসে, অথচ নীরবে তা আমাদের ধারাবাহিকতাকে ভেঙে দেয়। আমরা রাতারাতি পুরো জীবন বদলে ফেলার প্রতিজ্ঞা করি, দু-তিন দিনেই ক্লান্ত হয়ে পড়ি, আর তারপর ভেবে নিই—আমাদের দ্বারা বোধহয় আর বদলানো সম্ভব নয়।\n\nনববী প্রজ্ঞা আমাদের শেখায় ক্রমান্বয়ে এগিয়ে চলার শিল্প। একজন মমতাময় অভিভাবক সন্তান প্রথমবার হোঁচট খেলেই তাকে ছেড়ে দেন না, আবার প্রথম দিনেই তাকে দৌড় প্রতিযোগিতায় নামিয়ে দেন না।\n\nএমন একটি **ছোট্ট দৈনন্দিন আমল** বেছে নিন, যা আপনার সবচেয়ে ব্যস্ত ও কঠিন দিনেও ধরে রাখতে পারবেন—দুই রাকাত ধীরস্থির নামাজ, সন্ধ্যার পাঁচ মিনিটের আজকার, কিংবা রাগের মুহূর্তে নিজেকে সামলে নেওয়ার একটি সৎ বিরতি।"}, {"page_number": 6, "content_en": "## Chapter VI · Letting the Seed Settle\n\nA farmer does not dig up his field every afternoon to check whether the seed has turned into a tree. He softens the soil, waters it faithfully, shields it from harsh winds, and trusts the unseen work Allah performs beneath the earth.\n\nTreat your own heart with that same dignified patience. Whenever you slip, decline the invitation to despair. Make fresh wudu, whisper *Astaghfirullah* with genuine hope, and take the very next calm step forward.\n\n> You do not need to repair your entire life tonight. Only step one layer deeper than yesterday—from the surface, into the depth.", "content_bn": "## অধ্যায় ৬ · বীজটিকে শিকড় গাড়তে দিন\n\nএকজন কৃষক প্রতিদিন বিকেলে মাটি খুঁড়ে দেখেন না তাঁর রোপণ করা বীজটি গাছ হলো কি না। তিনি যত্ন করে মাটি নরম করেন, নিয়মিত পানি দেন, ঝোড়ো বাতাস থেকে আগলে রাখেন এবং মাটির নিচে আল্লাহর অদৃশ্য কাজের ওপর ভরসা রাখেন।\n\nনিজের হৃদয়ের সঙ্গেও সেই মর্যাদাপূর্ণ ধৈর্য রাখুন। যখনই পা পিছলে যাবে, হতাশার আমন্ত্রণ ফিরিয়ে দিন। নতুন করে ওযু করুন, আশাবাদী হৃদয়ে *আস্তাগফিরুল্লাহ* বলুন এবং শান্তভাবে পরবর্তী ছোট্ট পদক্ষেপটি নিন।\n\n> আজ রাতেই পুরো জীবন বদলে ফেলতে হবে না। গতকালের চেয়ে কেবল এক স্তর গভীরে নামুন—অগভীরতা ছেড়ে গভীরতার প্রশান্ত আলোয়।"}]};

const DEFAULT_COURSES_SEED = [
  {
    id: 'course-law-of-change',
    slug: 'law-of-change',
    product_code: 'CRS-01',
    title: 'Law of Change',
    bn_subtitle: '৬ পর্বের ভিডিও সিরিজ',
    description: 'Six foundational episodes on inner transformation and lasting spiritual growth through an Islamic lens.',
    category: 'ready',
    badge_label: 'Flagship Series',
    episodes_label: '6 Episodes',
    delivery_note: 'Immediate access',
    access_type: 'premium',
    price: '500 BDT',
    access_url: '',
    cover_url: 'assets/img/illus-course-cover.webp',
    is_compact: 0,
    status: 'published',
    sort_order: 1
  },
  {
    id: 'course-ramadan-prep',
    slug: 'ramadan-preparation',
    product_code: 'CRS-02',
    title: 'Ramadan Preparation',
    bn_subtitle: '৬ পর্বের সিরিজ',
    description: 'A calm six-part spiritual and psychological roadmap to enter Ramadan awake, softened, and intentional.',
    category: 'ready',
    badge_label: 'Universal Reset',
    episodes_label: '6 Episodes',
    delivery_note: 'Immediate access',
    access_type: 'premium',
    price: '500 BDT',
    access_url: '',
    cover_url: 'assets/img/illus-course-cover.webp',
    is_compact: 0,
    status: 'published',
    sort_order: 2
  },
  {
    id: 'course-dua-series',
    slug: 'dua-series',
    product_code: 'CRS-03',
    title: 'Dua Series',
    bn_subtitle: 'দুআ সিরিজ',
    description: 'Learning to converse with Allah with presence, adab, and quiet conviction — Part 1 ready now, Part 2 in preparation.',
    category: 'ready ongoing',
    badge_label: 'Ongoing Series',
    episodes_label: 'Part 1 Ready',
    delivery_note: 'Part 2 upcoming',
    access_type: 'free',
    price: '',
    access_url: '',
    cover_url: 'assets/img/illus-course-cover.webp',
    is_compact: 0,
    status: 'published',
    sort_order: 3
  },
  {
    id: 'course-qaanitah',
    slug: 'qaanitah-series',
    product_code: 'CRS-04',
    title: 'Qaanitah Series',
    bn_subtitle: 'ক্বানিতা সিরিজ',
    description: 'Devoted stillness, humility, and steady obedience in everyday Muslim life — currently in careful production.',
    category: 'upcoming',
    badge_label: 'In Production',
    episodes_label: 'Upcoming Series',
    delivery_note: 'Waitlist open',
    access_type: 'premium',
    price: '600 BDT',
    access_url: '',
    cover_url: 'assets/img/illus-course-cover.webp',
    is_compact: 0,
    status: 'published',
    sort_order: 4
  },
  {
    id: 'course-consistency-dhikr',
    slug: 'consistency-in-dhikr',
    product_code: 'CRS-05',
    title: 'Consistency in Dhikr',
    bn_subtitle: 'দৈনন্দিন জিকিরে ধারাবাহিকতার প্রয়োজনীয়তা',
    description: 'Why small, guarded remembrances anchor the restless heart far more deeply than occasional bursts of emotion.',
    category: 'ready masterclass',
    badge_label: 'Masterclass',
    episodes_label: 'Single Session',
    delivery_note: 'Private access',
    access_type: 'free',
    price: '',
    access_url: '',
    cover_url: 'assets/img/illus-course-cover.webp',
    is_compact: 1,
    status: 'published',
    sort_order: 5
  },
  {
    id: 'course-istiqamah',
    slug: 'istiqamah',
    product_code: 'CRS-06',
    title: 'Istiqamah',
    bn_subtitle: 'সার্বিক জীবনে অবিচলতা ও ধারাবাহিকতার মূলনীতি',
    description: 'Practical prophetic principles for holding steady on the straight path through seasons of both ease and weariness.',
    category: 'ready masterclass',
    badge_label: 'Masterclass',
    episodes_label: 'Single Session',
    delivery_note: 'Private access',
    access_type: 'premium',
    price: '300 BDT',
    access_url: '',
    cover_url: 'assets/img/illus-course-cover.webp',
    is_compact: 1,
    status: 'published',
    sort_order: 6
  },
  {
    id: 'course-virtues-durood',
    slug: 'virtues-of-durood',
    product_code: 'CRS-07',
    title: 'Virtues of Durood',
    bn_subtitle: 'দুরুদের আত্মিক ও বাস্তবিক বারাকাহ',
    description: 'Exploring the mercy, inner calm, and lived barakah of sending abundant blessings upon the Prophet ﷺ.',
    category: 'ready masterclass',
    badge_label: 'Masterclass',
    episodes_label: 'Single Session',
    delivery_note: 'Private access',
    access_type: 'free',
    price: '',
    access_url: '',
    cover_url: 'assets/img/illus-course-cover.webp',
    is_compact: 1,
    status: 'published',
    sort_order: 7
  }
];

async function seedDefaultRolesIfEmpty(db) {
  if (!db) return;
  try {
    const now = new Date().toISOString();
    const stmts = DEFAULT_ROLE_DEFINITIONS.map((r) =>
      db.prepare(`
        INSERT OR IGNORE INTO roles (
          slug, name, can_write, can_publish_books, can_upload_media,
          can_manage_comments, can_manage_users, can_access_dashboard, is_system, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        r.slug, r.name, r.can_write, r.can_publish_books, r.can_upload_media,
        r.can_manage_comments, r.can_manage_users, r.can_access_dashboard, r.is_system, now
      )
    );
    await db.batch(stmts);
  } catch (_) {}
}

async function seedDummyBookIfEmpty(db) {
  try {
    const cntRow = await db.prepare('SELECT COUNT(*) AS cnt FROM books').first();
    if (cntRow && Number(cntRow.cnt) > 0) return;
    const b = DUMMY_BOOK_SEED;
    const stmts = [
      db.prepare(
        'INSERT OR IGNORE INTO books (id, slug, title_en, title_bn, author_en, author_bn, cover_url, cover_title, cover_subtitle, cover_author, featured, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).bind(b.id, b.slug, b.title_en, b.title_bn, b.author_en, b.author_bn, b.cover_url, b.cover_title || '', b.cover_subtitle || '', b.cover_author || '', b.featured ? 1 : 0, b.status, b.created_at)
    ];
    for (const p of b.pages) {
      stmts.push(
        db.prepare(
          'INSERT OR IGNORE INTO book_pages (id, book_id, page_number, content_en, content_bn) VALUES (?, ?, ?, ?, ?)'
        ).bind('bp-surface-' + p.page_number, b.id, p.page_number, p.content_en, p.content_bn)
      );
    }
    await db.batch(stmts);
  } catch (_) {}
}

async function seedDefaultCoursesIfEmpty(db) {
  try {
    const cntRow = await db.prepare('SELECT COUNT(*) AS cnt FROM courses').first();
    if (cntRow && Number(cntRow.cnt) > 0) return;
    const now = new Date().toISOString();
    const stmts = DEFAULT_COURSES_SEED.map((c) =>
      db.prepare(`
        INSERT OR IGNORE INTO courses (
          id, slug, product_code, title, bn_subtitle, description, category,
          badge_label, episodes_label, delivery_note, access_type, price,
          access_url, cover_url, is_compact, status, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        c.id, c.slug, c.product_code, c.title, c.bn_subtitle, c.description, c.category,
        c.badge_label, c.episodes_label, c.delivery_note, c.access_type, c.price,
        c.access_url, c.cover_url, c.is_compact, c.status, c.sort_order, now, now
      )
    );
    await db.batch(stmts);
  } catch (_) {}
}

async function backfillTableCodes(db, tableName, prefix, orderSql) {
  const res = await db.prepare(`SELECT id, product_code FROM ${tableName} ORDER BY ${orderSql}`).all();
  const rows = res.results || [];
  const re = new RegExp('^' + prefix + '-(\\d+)$', 'i');
  let maxNum = 0;
  const missing = [];
  for (const r of rows) {
    const m = String(r.product_code || '').trim().match(re);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
    } else {
      missing.push(r.id);
    }
  }
  if (!missing.length) return;
  const stmts = missing.map((rowId) => {
    maxNum++;
    const code = prefix + '-' + (maxNum < 10 ? '0' + maxNum : String(maxNum));
    return db.prepare(`UPDATE ${tableName} SET product_code = ? WHERE id = ?`).bind(code, rowId);
  });
  await db.batch(stmts);
}

async function backfillMissingProductCodes(db) {
  try {
    await backfillTableCodes(db, 'books', 'BK', 'created_at ASC');
    await backfillTableCodes(db, 'courses', 'CRS', 'sort_order ASC, created_at ASC');
  } catch (_) {}
}

async function seedAdditionalAdmins(db) {
  try {
    const now = new Date().toISOString();
    const admins = [
      {
        email: 'raihanmridha.official@gmail.com',
        id: 'u-admin-raihan',
        name: 'Raihan Mridha',
        password_hash: '1e04ac10db2d0e12e2dcd7dfbf7e5b2482cc01794a71cd504b1615f380e8e74b'
      }
    ];
    const stmts = admins.map((a) =>
      db.prepare(`
        INSERT INTO users (email, id, name, gender, role_slug, is_blocked, password_hash, updated_at)
        VALUES (?, ?, ?, '', 'admin', 0, ?, ?)
        ON CONFLICT(email) DO UPDATE SET
          role_slug = 'admin',
          is_blocked = 0,
          password_hash = excluded.password_hash,
          updated_at = excluded.updated_at
      `).bind(a.email, a.id, a.name, a.password_hash, now)
    );
    if (stmts.length) await db.batch(stmts);
  } catch (_) {}
}

export async function ensureSchema(db) {
  if (!db || schemaInitialized) return;

  const SCHEMA_VER = 'v144';
  // Fast path: 1 indexed read on cold start when DB is already at current SCHEMA_VER
  // Note: never cache an in-flight Promise across requests in Cloudflare Workers (I/O isolation rule).
  try {
    const vRow = await db.prepare("SELECT value FROM site_settings WHERE key = 'schema_version' LIMIT 1").first();
    if (vRow && String(vRow.value || '') === SCHEMA_VER) {
      schemaInitialized = true;
      return;
    }
  } catch (_) {}

  const statements = [
    `CREATE TABLE IF NOT EXISTS writings (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      bn_subtitle TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Reflections',
      primary_lang TEXT NOT NULL DEFAULT 'en',
      alt_lang TEXT NOT NULL DEFAULT '',
      alt_title TEXT NOT NULL DEFAULT '',
      alt_excerpt TEXT NOT NULL DEFAULT '',
      alt_body TEXT NOT NULL DEFAULT '',
      series_name TEXT NOT NULL DEFAULT '',
      series_slug TEXT NOT NULL DEFAULT '',
      series_part INTEGER,
      series_total INTEGER,
      excerpt TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL,
      cover_image TEXT NOT NULL DEFAULT '',
      inline_images TEXT NOT NULL DEFAULT '{}',
      formatting TEXT NOT NULL DEFAULT '',
      quiz TEXT NOT NULL DEFAULT '[]',
      audio_url TEXT NOT NULL DEFAULT '',
      alt_audio_url TEXT NOT NULL DEFAULT '',
      featured INTEGER NOT NULL DEFAULT 0,
      access_level TEXT NOT NULL DEFAULT 'members',
      allowed_users TEXT NOT NULL DEFAULT '[]',
      author_id TEXT NOT NULL DEFAULT '',
      author_name TEXT NOT NULL DEFAULT 'Duburi',
      author_email TEXT NOT NULL DEFAULT 'admin@duburi.org',
      status TEXT NOT NULL DEFAULT 'published',
      likes INTEGER NOT NULL DEFAULT 0,
      dislikes INTEGER NOT NULL DEFAULT 0,
      published_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_writings_status_date ON writings(status, published_at DESC)`,
    `CREATE INDEX IF NOT EXISTS idx_writings_series ON writings(series_slug, series_part)`,
    `CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      writing_id TEXT NOT NULL,
      writing_slug TEXT NOT NULL,
      writing_title TEXT NOT NULL DEFAULT '',
      parent_id TEXT,
      root_id TEXT NOT NULL,
      user_id TEXT NOT NULL DEFAULT '',
      author_name TEXT NOT NULL,
      author_email TEXT NOT NULL DEFAULT '',
      author_role TEXT NOT NULL DEFAULT 'user',
      body TEXT NOT NULL,
      is_guest INTEGER NOT NULL DEFAULT 0,
      guest_token TEXT NOT NULL DEFAULT '',
      is_read_by_user INTEGER NOT NULL DEFAULT 1,
      is_read_by_admin INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_comments_writing ON comments(writing_id, created_at ASC)`,
    `CREATE INDEX IF NOT EXISTS idx_comments_root ON comments(root_id, created_at ASC)`,
    `CREATE TABLE IF NOT EXISTS books (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title_en TEXT NOT NULL,
      title_bn TEXT NOT NULL DEFAULT '',
      author_en TEXT NOT NULL DEFAULT 'Duburi',
      author_bn TEXT NOT NULL DEFAULT '',
      cover_url TEXT NOT NULL DEFAULT '',
      back_cover_url TEXT NOT NULL DEFAULT '',
      cover_title TEXT NOT NULL DEFAULT '',
      cover_subtitle TEXT NOT NULL DEFAULT '',
      cover_author TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Reflections',
      formatting TEXT NOT NULL DEFAULT '',
      chapters TEXT NOT NULL DEFAULT '[]',
      audio_chapters TEXT NOT NULL DEFAULT '[]',
      featured INTEGER NOT NULL DEFAULT 0,
      access_type TEXT NOT NULL DEFAULT 'free',
      price TEXT NOT NULL DEFAULT '',
      price_usd TEXT NOT NULL DEFAULT '',
      product_code TEXT NOT NULL DEFAULT '',
      preview_pages INTEGER NOT NULL DEFAULT 2,
      language_mode TEXT NOT NULL DEFAULT '',
      access_level TEXT NOT NULL DEFAULT 'members',
      allowed_users TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'published',
      created_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_books_status_created ON books(status, created_at DESC)`,
    `CREATE TABLE IF NOT EXISTS book_pages (
      id TEXT PRIMARY KEY,
      book_id TEXT NOT NULL,
      page_number INTEGER NOT NULL,
      page_type TEXT NOT NULL DEFAULT 'text',
      content_en TEXT NOT NULL DEFAULT '',
      content_bn TEXT NOT NULL DEFAULT '',
      full_image_url TEXT NOT NULL DEFAULT '',
      full_image_fit TEXT NOT NULL DEFAULT 'cover',
      full_image_scale INTEGER NOT NULL DEFAULT 100,
      chapter_id TEXT NOT NULL DEFAULT '',
      audio_url TEXT NOT NULL DEFAULT '',
      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
    )`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_book_pages_order ON book_pages(book_id, page_number)`,
    `CREATE TABLE IF NOT EXISTS book_chapters (
      id TEXT PRIMARY KEY,
      book_id TEXT NOT NULL,
      chapter_number INTEGER NOT NULL,
      title_en TEXT NOT NULL DEFAULT '',
      title_bn TEXT NOT NULL DEFAULT '',
      content_en TEXT NOT NULL DEFAULT '',
      content_bn TEXT NOT NULL DEFAULT '',
      audio_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
    )`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_book_chapters_order ON book_chapters(book_id, chapter_number)`,
    `CREATE TABLE IF NOT EXISTS quiz_submissions (
      id TEXT PRIMARY KEY,
      writing_id TEXT NOT NULL DEFAULT '',
      writing_slug TEXT NOT NULL DEFAULT '',
      writing_title TEXT NOT NULL DEFAULT '',
      question_id TEXT NOT NULL DEFAULT '',
      question_prompt TEXT NOT NULL,
      answer_text TEXT NOT NULL,
      user_name TEXT NOT NULL DEFAULT 'Guest Reader',
      user_email TEXT NOT NULL DEFAULT '',
      is_reviewed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_quiz_subs_created ON quiz_submissions(created_at DESC)`,
    `CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(kind, name)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_categories_kind ON categories(kind, created_at ASC)`,
    `CREATE TABLE IF NOT EXISTS roles (
      slug TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      can_write INTEGER NOT NULL DEFAULT 0,
      can_publish_books INTEGER NOT NULL DEFAULT 0,
      can_upload_media INTEGER NOT NULL DEFAULT 1,
      can_manage_comments INTEGER NOT NULL DEFAULT 0,
      can_manage_users INTEGER NOT NULL DEFAULT 0,
      can_access_dashboard INTEGER NOT NULL DEFAULT 1,
      is_system INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS users (
      email TEXT PRIMARY KEY,
      id TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT '',
      gender TEXT NOT NULL DEFAULT '',
      role_slug TEXT NOT NULL DEFAULT 'user',
      is_blocked INTEGER NOT NULL DEFAULT 0,
      password_hash TEXT NOT NULL DEFAULT '',
      qualification TEXT NOT NULL DEFAULT '',
      subjects TEXT NOT NULL DEFAULT '',
      tutor_bio TEXT NOT NULL DEFAULT '',
      experience TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS user_sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      email TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT '',
      gender TEXT NOT NULL DEFAULT '',
      role_slug TEXT NOT NULL DEFAULT 'user',
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_user_sessions_email ON user_sessions(email)`,
    `CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      product_code TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      bn_subtitle TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'ready',
      badge_label TEXT NOT NULL DEFAULT 'Course Series',
      episodes_label TEXT NOT NULL DEFAULT 'Video Series',
      video_count INTEGER NOT NULL DEFAULT 0,
      duration TEXT NOT NULL DEFAULT '',
      language TEXT NOT NULL DEFAULT 'Bengali & English',
      instructor TEXT NOT NULL DEFAULT 'Duburi',
      details TEXT NOT NULL DEFAULT '',
      what_you_learn TEXT NOT NULL DEFAULT '[]',
      curriculum TEXT NOT NULL DEFAULT '[]',
      preview_youtube_url TEXT NOT NULL DEFAULT '',
      delivery_note TEXT NOT NULL DEFAULT 'Private Telegram Channel',
      access_type TEXT NOT NULL DEFAULT 'free',
      price TEXT NOT NULL DEFAULT '',
      access_url TEXT NOT NULL DEFAULT '',
      cover_url TEXT NOT NULL DEFAULT 'assets/img/illus-course-cover.webp',
      gender_restriction TEXT NOT NULL DEFAULT 'all',
      access_level TEXT NOT NULL DEFAULT 'public',
      allowed_users TEXT NOT NULL DEFAULT '[]',
      featured INTEGER NOT NULL DEFAULT 1,
      is_compact INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'published',
      item_kind TEXT NOT NULL DEFAULT 'course',
      days_per_week INTEGER NOT NULL DEFAULT 0,
      days_per_month INTEGER NOT NULL DEFAULT 0,
      hours_per_day TEXT NOT NULL DEFAULT '',
      tutors_json TEXT NOT NULL DEFAULT '[]',
      sort_order INTEGER NOT NULL DEFAULT 10,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_courses_status_order ON courses(status, sort_order ASC, created_at DESC)`,
    `CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_email TEXT NOT NULL DEFAULT '',
      user_name TEXT NOT NULL DEFAULT '',
      sender_role TEXT NOT NULL DEFAULT 'user',
      sender_name TEXT NOT NULL DEFAULT '',
      message_type TEXT NOT NULL DEFAULT 'text',
      body TEXT NOT NULL DEFAULT '',
      payload TEXT NOT NULL DEFAULT '{}',
      is_read_by_user INTEGER NOT NULL DEFAULT 1,
      is_read_by_admin INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_messages_user_id ON messages(user_id, created_at ASC)`,
    `CREATE INDEX IF NOT EXISTS idx_messages_unread_admin ON messages(is_read_by_admin, created_at DESC)`,
    `CREATE INDEX IF NOT EXISTS idx_messages_user_unread ON messages(user_id, is_read_by_user)`,
    `CREATE TABLE IF NOT EXISTS user_access (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_email TEXT NOT NULL,
      item_type TEXT NOT NULL,
      item_id TEXT NOT NULL,
      item_title TEXT NOT NULL DEFAULT '',
      product_code TEXT NOT NULL DEFAULT '',
      granted_by TEXT NOT NULL DEFAULT '',
      granted_at TEXT NOT NULL,
      expires_at TEXT NOT NULL DEFAULT '',
      months_total INTEGER NOT NULL DEFAULT 0,
      expiry_notified_at TEXT NOT NULL DEFAULT '',
      UNIQUE(user_email, item_type, item_id)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_user_access_email ON user_access(user_email, item_type)`,
    `CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_email TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'general',
      title TEXT NOT NULL,
      body TEXT NOT NULL DEFAULT '',
      href TEXT NOT NULL DEFAULT 'messages.html',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_email, is_read, created_at DESC)`,
    `CREATE TABLE IF NOT EXISTS series_follows (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_email TEXT NOT NULL DEFAULT '',
      series_slug TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(user_id, series_slug)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_series_follows_slug ON series_follows(series_slug)`,
    `CREATE INDEX IF NOT EXISTS idx_series_follows_user ON series_follows(user_id)`,
    `CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS book_reads (
      book_id TEXT NOT NULL,
      user_email TEXT NOT NULL,
      read_at TEXT NOT NULL,
      PRIMARY KEY (book_id, user_email)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_book_reads_book ON book_reads(book_id)`,
    `CREATE TABLE IF NOT EXISTS videos (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      video_url TEXT NOT NULL,
      thumbnail_url TEXT NOT NULL DEFAULT '',
      video_type TEXT NOT NULL DEFAULT 'short_film',
      category TEXT NOT NULL DEFAULT 'Reflections',
      duration TEXT NOT NULL DEFAULT '',
      featured INTEGER NOT NULL DEFAULT 0,
      view_count INTEGER NOT NULL DEFAULT 0,
      like_count INTEGER NOT NULL DEFAULT 0,
      dislike_count INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'published',
      sort_order INTEGER NOT NULL DEFAULT 10,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_videos_status_order ON videos(status, sort_order ASC, created_at DESC)`,
    `CREATE INDEX IF NOT EXISTS idx_videos_type_cat ON videos(video_type, category)`,
    `CREATE TABLE IF NOT EXISTS video_categories (
      name TEXT PRIMARY KEY,
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS video_comments (
      id TEXT PRIMARY KEY,
      video_id TEXT NOT NULL,
      parent_id TEXT,
      author_id TEXT NOT NULL DEFAULT '',
      author_name TEXT NOT NULL,
      author_email TEXT NOT NULL DEFAULT '',
      author_role TEXT NOT NULL DEFAULT 'user',
      body TEXT NOT NULL,
      is_loved INTEGER NOT NULL DEFAULT 0,
      loved_by TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_video_comments_vid ON video_comments(video_id, created_at DESC)`,
    `CREATE TABLE IF NOT EXISTS video_reactions (
      video_id TEXT NOT NULL,
      actor_key TEXT NOT NULL,
      reaction TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (video_id, actor_key)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_video_reactions_vid ON video_reactions(video_id, reaction)`,
    `CREATE TABLE IF NOT EXISTS push_subscriptions (
      endpoint TEXT PRIMARY KEY,
      user_email TEXT NOT NULL,
      is_admin INTEGER NOT NULL DEFAULT 0,
      p256dh TEXT NOT NULL,
      auth TEXT NOT NULL,
      user_agent TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_push_subs_email ON push_subscriptions(user_email)`,
    `CREATE INDEX IF NOT EXISTS idx_push_subs_admin ON push_subscriptions(is_admin)`
  ];

  await db.batch(statements.map((sql) => db.prepare(sql)));
  const migrations = [
    `ALTER TABLE books ADD COLUMN back_cover_url TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN cover_title TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN cover_subtitle TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN cover_author TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN category TEXT NOT NULL DEFAULT 'Reflections'`,
    `ALTER TABLE books ADD COLUMN formatting TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN chapters TEXT NOT NULL DEFAULT '[]'`,
    `ALTER TABLE books ADD COLUMN audio_chapters TEXT NOT NULL DEFAULT '[]'`,
    `ALTER TABLE book_pages ADD COLUMN chapter_id TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE book_pages ADD COLUMN audio_url TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN featured INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE books ADD COLUMN access_type TEXT NOT NULL DEFAULT 'free'`,
    `ALTER TABLE books ADD COLUMN price TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN product_code TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN access_level TEXT NOT NULL DEFAULT 'members'`,
    `ALTER TABLE books ADD COLUMN allowed_users TEXT NOT NULL DEFAULT '[]'`,
    `ALTER TABLE writings ADD COLUMN formatting TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE writings ADD COLUMN quiz TEXT NOT NULL DEFAULT '[]'`,
    `ALTER TABLE writings ADD COLUMN audio_url TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE writings ADD COLUMN alt_audio_url TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE writings ADD COLUMN featured INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE writings ADD COLUMN access_level TEXT NOT NULL DEFAULT 'members'`,
    `ALTER TABLE writings ADD COLUMN allowed_users TEXT NOT NULL DEFAULT '[]'`,
    `ALTER TABLE writings ADD COLUMN author_id TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE writings ADD COLUMN author_name TEXT NOT NULL DEFAULT 'Duburi'`,
    `ALTER TABLE writings ADD COLUMN author_email TEXT NOT NULL DEFAULT 'admin@duburi.org'`,
    `ALTER TABLE book_pages ADD COLUMN page_type TEXT NOT NULL DEFAULT 'text'`,
    `ALTER TABLE book_pages ADD COLUMN full_image_url TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE book_pages ADD COLUMN full_image_fit TEXT NOT NULL DEFAULT 'cover'`,
    `ALTER TABLE book_pages ADD COLUMN full_image_scale INTEGER NOT NULL DEFAULT 100`,
    `ALTER TABLE users ADD COLUMN gender TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE user_sessions ADD COLUMN gender TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE courses ADD COLUMN video_count INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE courses ADD COLUMN duration TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE courses ADD COLUMN language TEXT NOT NULL DEFAULT 'Bengali & English'`,
    `ALTER TABLE courses ADD COLUMN instructor TEXT NOT NULL DEFAULT 'Duburi'`,
    `ALTER TABLE courses ADD COLUMN details TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE courses ADD COLUMN what_you_learn TEXT NOT NULL DEFAULT '[]'`,
    `ALTER TABLE courses ADD COLUMN curriculum TEXT NOT NULL DEFAULT '[]'`,
    `ALTER TABLE courses ADD COLUMN preview_youtube_url TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE courses ADD COLUMN gender_restriction TEXT NOT NULL DEFAULT 'all'`,
    `ALTER TABLE courses ADD COLUMN access_level TEXT NOT NULL DEFAULT 'public'`,
    `ALTER TABLE courses ADD COLUMN allowed_users TEXT NOT NULL DEFAULT '[]'`,
    `ALTER TABLE courses ADD COLUMN featured INTEGER NOT NULL DEFAULT 1`,
    `ALTER TABLE messages ADD COLUMN is_guest INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE messages ADD COLUMN guest_token TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN preview_pages INTEGER NOT NULL DEFAULT 2`,
    `ALTER TABLE books ADD COLUMN language_mode TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN price_usd TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE users ADD COLUMN password_hash TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE users ADD COLUMN qualification TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE users ADD COLUMN subjects TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE users ADD COLUMN tutor_bio TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE users ADD COLUMN experience TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE courses ADD COLUMN item_kind TEXT NOT NULL DEFAULT 'course'`,
    `ALTER TABLE courses ADD COLUMN days_per_week INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE courses ADD COLUMN days_per_month INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE courses ADD COLUMN hours_per_day TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE courses ADD COLUMN tutors_json TEXT NOT NULL DEFAULT '[]'`,
    `ALTER TABLE user_access ADD COLUMN expires_at TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE user_access ADD COLUMN months_total INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE user_access ADD COLUMN expiry_notified_at TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE videos ADD COLUMN like_count INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE videos ADD COLUMN dislike_count INTEGER NOT NULL DEFAULT 0`
  ];
  for (const mSql of migrations) {
    try { await db.prepare(mSql).run(); } catch (_) {}
  }
  await seedDefaultRolesIfEmpty(db);
  await seedAdditionalAdmins(db);
  await seedDummyBookIfEmpty(db);
  await seedDefaultCoursesIfEmpty(db);
  await backfillMissingProductCodes(db);
  try {
    await db.prepare(
      "INSERT INTO site_settings (key, value, updated_at) VALUES ('schema_version', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"
    ).bind(SCHEMA_VER, new Date().toISOString()).run();
  } catch (_) {}
  schemaInitialized = true;
}
