-- ==========================================================================
-- DUBURI (duburi.org) — Cloudflare D1 Schema & Seed for Physical Books
-- Run via: wrangler d1 execute duburi-db --remote --file=D1-BOOKS-SCHEMA.sql
-- ==========================================================================

CREATE TABLE IF NOT EXISTS books (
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
  access_level TEXT NOT NULL DEFAULT 'members',
  allowed_users TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'published',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_books_status_created ON books(status, created_at DESC);

CREATE TABLE IF NOT EXISTS book_pages (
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
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_book_pages_order ON book_pages(book_id, page_number);

-- ==========================================================================
-- Pre-Populated Dummy Test Book (Front Cover + 6 Rich Bilingual Pages + Back Cover)
-- ==========================================================================
INSERT OR IGNORE INTO books (id, slug, title_en, title_bn, author_en, author_bn, cover_url, cover_title, cover_subtitle, cover_author, category, featured, status, created_at) VALUES (
  'book-surface-to-depth',
  'from-the-surface-to-the-depth',
  'From the Surface to the Depth',
  'অগভীরতা থেকে গভীরতায়',
  'Duburi',
  'ডুবুরি এডিটোরিয়াল',
  'assets/img/illus-writing-cover.webp',
  'From the Surface to the Depth',
  'অগভীরতা থেকে গভীরতায়',
  'Duburi',
  'Reflections',
  1,
  'published',
  '2026-12-01T00:00:00.000Z'
);

INSERT OR IGNORE INTO book_pages (id, book_id, page_number, content_en, content_bn) VALUES (
  'bp-surface-1',
  'book-surface-to-depth',
  1,
  '## Chapter I · The Noise of the Surface

There is a quiet exhaustion that does not come from heavy labor. It comes from spending entire weeks skimming across the surface of our own lives—checking, reacting, hurrying from one small urgency to the next while the heart never gets a single silent minute to settle.

We recite prayers at the speed of our notifications. We carry good intentions, yet leave them no stillness in which to take root.

> The ocean is restless only where the wind meets its skin. Descend a few quiet fathoms, and the storm above loses its voice.

This short volume is an invitation to step beneath the hurry—one deliberate page, one honest pause, and one sincere breath at a time.',
  '## অধ্যায় ১ · উপরিভাগের কোলাহল

এক ধরনের নীরব ক্লান্তি আছে, যা কেবল কায়িক পরিশ্রম থেকে আসে না। এটি আসে সপ্তাহের পর সপ্তাহ নিজের জীবনের উপরিভাগ ছুঁয়ে ভেসে থাকার কারণে—এক ব্যস্ততা থেকে আরেক ব্যস্ততায় ছুটতে ছুটতে হৃদয় কখনো এক মিনিট স্থির হয়ে বসার সুযোগ পায় না।

আমরা নামাজ পড়ি নোটিফিকেশনের গতিতে। আমাদের ভেতর ভালো নিয়ত থাকে, কিন্তু সেগুলো শিকড় গাড়ার মতো নীরবতা পায় না।

> সমুদ্র অশান্ত থাকে কেবল তার উপরিভাগেই, যেখানে বাতাস আছড়ে পড়ে। কয়েক হাত গভীরে নামলেই ওপরের ঝড় তার শব্দ হারিয়ে ফেলে।

এই ছোট্ট বইটি সেই তাড়াহুড়োর নিচে নেমে আসার একটি শান্ত আহ্বান—একটি করে পৃষ্ঠা, একটি করে সৎ বিরতি, এবং একটি করে সচেতন নিঃশ্বাসের মাধ্যমে।'
);

INSERT OR IGNORE INTO book_pages (id, book_id, page_number, content_en, content_bn) VALUES (
  'bp-surface-2',
  'book-surface-to-depth',
  2,
  '## Chapter II · Learning to Pause Before Dawn

Before the street wakes and before the first screen lights up, there is a narrow window of mercy. In those quiet minutes around Fajr, the soul is still unguarded by pride or noise.

You do not need an elaborate schedule to begin. Start with **ten protected minutes** where your first spoken words belong solely to Allah.

Read a single page of the Qur’an slowly enough to notice how your chest responds. Sit with one verse until it stops feeling like text on paper and begins to sound like guidance addressed directly to your heart.',
  '## অধ্যায় ২ · ফজরের আগে থেমে দাঁড়ানো

রাস্তা জেগে ওঠার আগে এবং ফোনের পর্দা জ্বলে ওঠার আগে রহমতের এক সংক্ষিপ্ত জানালা খোলা থাকে। ফজরের সেই নীরব মুহূর্তগুলোতে অন্তর তখনো অহংকার বা কোলাহলের আবরণে ঢাকা পড়ে না।

শুরু করার জন্য জটিল কোনো রুটিনের প্রয়োজন নেই। কেবল **দশটি সুরক্ষিত মিনিট** দিয়ে শুরু করুন, যেখানে আপনার দিনের প্রথম সচেতন শব্দগুলো কেবল আল্লাহর জন্যই থাকবে।

কুরআনের একটি পৃষ্ঠা এতটা ধীরে পড়ুন যেন বুঝতে পারেন আপনার হৃদয় কীভাবে সাড়া দিচ্ছে। একটি আয়াতের সামনে থেমে থাকুন, যতক্ষণ না তা কেবল কাগজের লেখা না থেকে সরাসরি আপনার অন্তরের পথনির্দেশ হয়ে ওঠে।'
);

INSERT OR IGNORE INTO book_pages (id, book_id, page_number, content_en, content_bn) VALUES (
  'bp-surface-3',
  'book-surface-to-depth',
  3,
  '## Chapter III · The Hidden Stitching of Sincerity

An old bookbinder once pointed to the linen thread hidden deep inside a book’s spine. Once the cloth cover is pressed over it, no reader ever sees those stitches—yet if the craftsman grows careless with what is unseen, the entire volume falls apart the moment it is opened.

So it is with *ikhlas*—sincerity. Public moments may attract admiration, but it is the **unseen acts of devotion** that hold a believer’s life together when hardship arrives.

> A lamp lit before dawn does not ask who noticed its glow. It burns steadily because its oil was poured for the One who never sleeps.',
  '## অধ্যায় ৩ · ইখলাসের অদৃশ্য সেলাই

এক প্রবীণ বই বাঁধাইকার একবার একটি বইয়ের মেরুদণ্ডের ভেতর লুকানো সুতার সেলাই দেখিয়েছিলেন। ওপরে কাপড়ের মলাট বসে গেলে কোনো পাঠক আর সেই সেলাই দেখতে পায় না—অথচ কারিগর যদি সেই অদৃশ্য সেলাইয়ে অবহেলা করেন, তবে বইটি খুলতেই পুরোটা খুলে পড়ে যায়।

*ইখলাস* বা আন্তরিকতাও ঠিক তেমনই। প্রকাশ্য কাজ হয়তো মানুষের প্রশংসা আনে, কিন্তু কঠিন সময়ে মুমিনের জীবনকে শক্তভাবে ধরে রাখে সেই **অদৃশ্য ইবাদতগুলোই**।

> ভোরের আগে জ্বলা প্রদীপ কখনো জিজ্ঞেস করে না কে তার আলো দেখল। তা স্থিরভাবে জ্বলে ওঠে সেই মহান রবের জন্য, যিনি কখনো ঘুমান না।'
);

INSERT OR IGNORE INTO book_pages (id, book_id, page_number, content_en, content_bn) VALUES (
  'bp-surface-4',
  'book-surface-to-depth',
  4,
  '## Chapter IV · Gratitude Inside Ordinary Days

We often wait for dramatic relief before saying *Alhamdulillah* with our whole heart. Yet the Prophet ﷺ asked Allah for *qalban shaakirah*—a deeply grateful heart that sees mercy inside ordinary afternoons.

Notice three quiet gifts today that never asked for applause: the steady rhythm of your breathing, the unseen harms turned away from your home, and the fact that your heart still longs to return to its Lord.

Gratitude does not deny sorrow; it simply refuses to let temporary heaviness erase the memory of a Lord who has carried you through every storm thus far.',
  '## অধ্যায় ৪ · সাধারণ দিনের মাঝে কৃতজ্ঞতা

আমরা প্রায়ই পূর্ণ হৃদয়ে *আলহামদুলিল্লাহ* বলার জন্য বড় কোনো সুখবরের অপেক্ষা করি। অথচ নবী ﷺ আল্লাহর কাছে চেয়েছিলেন *ক্বলবান শাকেরা*—এমন এক কৃতজ্ঞ হৃদয়, যা সাধারণ বিকেলের ভেতরেও আল্লাহর মমতা দেখতে পায়।

আজকের দিনের এমন তিনটি নীরব নেয়ামত খেয়াল করুন যা কখনো করতালি চায়নি: আপনার শ্বাস-প্রশ্বাসের শান্ত ছন্দ, আপনার ঘর থেকে অদৃশ্যভাবে সরে যাওয়া বহু বিপদ, আর রবের দিকে ফিরে যাওয়ার জন্য আপনার হৃদয়ের ভেতরের সেই নীরব ব্যাকুলতা।

কৃতজ্ঞতা কখনো দুঃখকে অস্বীকার করে না; বরং সাময়িক ভার যেন আপনাকে সেই মহান রবকে ভুলিয়ে না দেয়, যিনি প্রতিটি ঝড়ের ভেতর দিয়ে আপনাকে এতদূর বয়ে এনেছেন।'
);

INSERT OR IGNORE INTO book_pages (id, book_id, page_number, content_en, content_bn) VALUES (
  'bp-surface-5',
  'book-surface-to-depth',
  5,
  '## Chapter V · Parenting the Nafs With Patience

Perfectionism disguises itself as high ambition, yet it quietly destroys consistency. We promise ourselves sudden transformation overnight, burn out by Thursday, and conclude that we are incapable of change.

Prophetic wisdom teaches gradualism. A compassionate parent does not abandon a child the first time they stumble, nor demand a marathon on the first morning.

Choose one **modest daily anchor** you can keep even on your hardest day—two unhurried rak’ahs, five minutes of evening *adhkar*, or one honest pause before reacting in anger. Guard that small rhythm until it becomes who you are.',
  '## অধ্যায় ৫ · ধৈর্যের সাথে নাফসের পরিচর্যা

নিখুঁত হওয়ার মোহ অনেক সময় উচ্চাকাঙ্ক্ষার ছদ্মবেশে আসে, অথচ নীরবে তা আমাদের ধারাবাহিকতাকে ভেঙে দেয়। আমরা রাতারাতি পুরো জীবন বদলে ফেলার প্রতিজ্ঞা করি, দু-তিন দিনেই ক্লান্ত হয়ে পড়ি, আর তারপর ভেবে নিই—আমাদের দ্বারা বোধহয় আর বদলানো সম্ভব নয়।

নববী প্রজ্ঞা আমাদের শেখায় ক্রমান্বয়ে এগিয়ে চলার শিল্প। একজন মমতাময় অভিভাবক সন্তান প্রথমবার হোঁচট খেলেই তাকে ছেড়ে দেন না, আবার প্রথম দিনেই তাকে দৌড় প্রতিযোগিতায় নামিয়ে দেন না।

এমন একটি **ছোট্ট দৈনন্দিন আমল** বেছে নিন, যা আপনার সবচেয়ে ব্যস্ত ও কঠিন দিনেও ধরে রাখতে পারবেন—দুই রাকাত ধীরস্থির নামাজ, সন্ধ্যার পাঁচ মিনিটের আজকার, কিংবা রাগের মুহূর্তে নিজেকে সামলে নেওয়ার একটি সৎ বিরতি।'
);

INSERT OR IGNORE INTO book_pages (id, book_id, page_number, content_en, content_bn) VALUES (
  'bp-surface-6',
  'book-surface-to-depth',
  6,
  '## Chapter VI · Letting the Seed Settle

A farmer does not dig up his field every afternoon to check whether the seed has turned into a tree. He softens the soil, waters it faithfully, shields it from harsh winds, and trusts the unseen work Allah performs beneath the earth.

Treat your own heart with that same dignified patience. Whenever you slip, decline the invitation to despair. Make fresh wudu, whisper *Astaghfirullah* with genuine hope, and take the very next calm step forward.

> You do not need to repair your entire life tonight. Only step one layer deeper than yesterday—from the surface, into the depth.',
  '## অধ্যায় ৬ · বীজটিকে শিকড় গাড়তে দিন

একজন কৃষক প্রতিদিন বিকেলে মাটি খুঁড়ে দেখেন না তাঁর রোপণ করা বীজটি গাছ হলো কি না। তিনি যত্ন করে মাটি নরম করেন, নিয়মিত পানি দেন, ঝোড়ো বাতাস থেকে আগলে রাখেন এবং মাটির নিচে আল্লাহর অদৃশ্য কাজের ওপর ভরসা রাখেন।

নিজের হৃদয়ের সঙ্গেও সেই মর্যাদাপূর্ণ ধৈর্য রাখুন। যখনই পা পিছলে যাবে, হতাশার আমন্ত্রণ ফিরিয়ে দিন। নতুন করে ওযু করুন, আশাবাদী হৃদয়ে *আস্তাগফিরুল্লাহ* বলুন এবং শান্তভাবে পরবর্তী ছোট্ট পদক্ষেপটি নিন।

> আজ রাতেই পুরো জীবন বদলে ফেলতে হবে না। গতকালের চেয়ে কেবল এক স্তর গভীরে নামুন—অগভীরতা ছেড়ে গভীরতার প্রশান্ত আলোয়।'
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(kind, name)
);

CREATE TABLE IF NOT EXISTS roles (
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
);

CREATE TABLE IF NOT EXISTS users (
  email TEXT PRIMARY KEY,
  id TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  role_slug TEXT NOT NULL DEFAULT 'user',
  is_blocked INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  role_slug TEXT NOT NULL DEFAULT 'user',
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

-- v89: Ensure writings metadata columns exist on existing D1 databases
-- (src/index.js applies all of these idempotently on first Worker request.)
-- ALTER TABLE writings ADD COLUMN formatting TEXT NOT NULL DEFAULT '';
-- ALTER TABLE writings ADD COLUMN quiz TEXT NOT NULL DEFAULT '[]';
-- ALTER TABLE writings ADD COLUMN featured INTEGER NOT NULL DEFAULT 0;
-- ALTER TABLE writings ADD COLUMN author_id TEXT NOT NULL DEFAULT '';
-- ALTER TABLE writings ADD COLUMN author_name TEXT NOT NULL DEFAULT 'Duburi';
-- ALTER TABLE writings ADD COLUMN author_email TEXT NOT NULL DEFAULT 'admin@duburi.org';
