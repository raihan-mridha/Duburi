(function () {
  'use strict';

  const CFG = window.DUBURI_CONFIG || {
    ADMIN_EMAIL: 'admin@duburi.org',
    ADMIN_NAME: 'Duburi',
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

  const DEFAULT_COVER_SRC = 'assets/img/illus-writing-cover.webp';
  const DEFAULT_COVER_ALT = 'Editorial risograph study illustration of stacked hardcover books, an open illuminated manuscript, a brass-nibbed scholar pen, and a ceramic inkwell';
  const MAX_IMG_BYTES = 2.5 * 1024 * 1024; // 2.5 MB limit for fast loading & safe storage

  /* ========================================================================
     PRE-LOADED LONG-FORM WRITINGS (Reflections, Stories, Tazkiyah, Qalban Shaakirah)
     ======================================================================== */
  const SEED_WRITINGS = [
    {
      id: 'w-surface-to-depth-01',
      featured: true,
      author_id: 'u-admin-primary',
      slug: 'from-the-surface-to-the-depth-why-the-heart-tires',
      title: 'From the Surface to the Depth: Why the Heart Tires Before the Body',
      bn_subtitle: 'অগভীরতা থেকে গভীরতায় — হৃদয়ের ক্লান্তি ও প্রশান্তির পথ',
      category: 'Reflections',
      primary_lang: 'en',
      alt_lang: 'bn',
      alt_title: 'অগভীরতা থেকে গভীরতায়: শরীরের আগেই কেন হৃদয় ক্লান্ত হয়ে পড়ে',
      alt_excerpt: 'কেন আধুনিক ক্লান্তি কেবল কাজের চাপে আসে না, এবং ব্যস্ত উপরিভাগের জীবন ছেড়ে আল্লাহর সামনে স্থির উপস্থিতিতে ফিরে এলে কীভাবে হৃদয় নীরব শক্তি ফিরে পায়।',
      alt_body: `এক অদ্ভুত ধরনের ক্লান্তি আছে, যা ঘুমেও দূর হয় না। সাত ঘণ্টা বিশ্রাম নিয়ে সকালে ঘুম থেকে ওঠার পর, এক কাপ চা খেয়ে, ফোনের বার্তাগুলো দেখার আগেই বুকের ভেতর এক অচেনা ভারী ভাব জমে থাকে। শরীর তখনো ভেঙে পড়েনি—কিন্তু ভেতরের কোথাও যেন এক নীরব শূন্যতা ও বিক্ষিপ্ততা কাজ করে।

আমরা যখন আমাদের পুরো দিনটা কেবল উপরিভাগে কাটিয়ে দিই, তখন হৃদয়কে শত শত টুকরো তথ্য ও ব্যস্ততা হজম না করেই বয়ে বেড়াতে হয়। খবর, তুলনা, অসমাপ্ত কাজ, তাড়াহুড়োর নামাজ আর আধশোনা নসিহত শুকনো পাতার ওপর বয়ে যাওয়া বাতাসের মতো মনের ওপর দিয়ে চলে যায়। সবকিছু দ্রুত চলে, কিন্তু কিছুই গভীরে থিতু হয় না।

## তাড়াহুড়োর ইবাদতের নীরব মূল্য

অনেক সময় আমাদের ভালো নিয়তগুলোও উপরিভাগের গতির স্রোতে ভেসে যায়। আমরা ওযু করি আগামীকালের দুশ্চিন্তা মাথায় নিয়ে। ছোটবেলা থেকে মুখস্থ সূরা তিলাওয়াত করি একটি আয়াতের সামনেও দম না ফেলে। কাজের ফাঁকে দ্বিগুণ গতিতে লেকচার শুনি—এই আশায় যে দ্বীনি কনটেন্টের পরিমাণই হয়তো অন্তরের স্থিরতার বিকল্প হবে।

কিন্তু হৃদয় পরিমাণে বদলায় না; হৃদয় বদলায় গভীরতায়। ফজরের আগে নীরবতায় একটি আয়াতের সামনে সত্যিকার অর্থে বসে থাকা সেই পাথরকেও নরম করে দিতে পারে, যা শত শত তাড়াহুড়োর ক্লিপ ছুঁতে পারেনি।

> সমুদ্রের কোলাহল কেবল তার উপরিভাগেই। অস্থির ঢেউয়ের কয়েক হাত নিচে নামলেই শুরু হয় এক বিশাল, ধীরস্থির নীরবতা—যেখানে ওপরের ঝড় তার ক্ষমতা হারিয়ে ফেলে।

ডুবুরির মূলমন্ত্রের আধ্যাত্মিক অর্থ এখানেই: **অগভীরতা থেকে গভীরতায়।** এটি আধুনিক জীবনের অবিরাম তাড়াহুড়ো ছেড়ে রবের সামনে ধীরস্থির উপস্থিতিতে ফিরে আসার এক শান্ত আহ্বান।

## অন্তরের প্রশান্তি ফিরে পাওয়ার তিনটি নোঙর

গভীরতায় ফিরে আসতে হলে আপনাকে পরিবার বা দায়িত্ব ছেড়ে নির্জন গুহায় চলে যেতে হবে না। সাধারণ দিনের ভেতরেই ছোট ছোট পবিত্র আশ্রয় গড়ে তোলা যায়:

**১. কোলাহল ঢোকার আগে প্রথম দশ মিনিট রক্ষা করুন।** সকালে স্ক্রিন বা কোনো কথাবার্তায় ঢোকার আগেই আপনার প্রথম সচেতন শব্দগুলো আল্লাহর জন্য রাখুন। সকালের আজকারগুলো ধীরে ধীরে পড়ুন, যেন প্রতিটি বাক্যের অর্থ হৃদয়ে পৌঁছায়।

**২. প্রতিদিনের অন্তত একটি নামাজকে ধীর করুন।** পাঁচ ওয়াক্তে পূর্ণ খুশু আনা কঠিন মনে হলে আজ একটি নামাজ দিয়েই শুরু করুন—হয়তো মাগরিব বা এশা। ফোন অন্য ঘরে রাখুন। *আল্লাহু আকবার* বলার আগে পাঁচ সেকেন্ড স্থির হয়ে দাঁড়ান এবং রুকু-সিজদায় তাড়াহুড়ো করবেন না।

**৩. আত্ম-নিন্দার বদলে কোমল মুহাসাবা করুন।** ক্লান্ত হৃদয় অনেক সময় কঠোরতাকেই তাকওয়া মনে করে। রাতে নিজেকে ধিক্কার না দিয়ে তিন মিনিট আল্লাহর সামনে বিনীতভাবে বসুন—ভুল স্বীকার করুন, ক্ষমা চান, সারাদিনের নেয়ামতের শোকর আদায় করুন এবং আগামীকালের জন্য ছোট্ট একটি নিয়ত করুন।

## বীজটিকে শিকড় গাড়তে দিন

একজন কৃষক প্রতিদিন বিকেলে মাটি খুঁড়ে দেখেন না বীজটি গাছ হলো কি না। তিনি যত্ন করে মাটি তৈরি করেন, নিয়মিত পানি দেন এবং মাটির নিচে আল্লাহর অদৃশ্য কাজের ওপর ভরসা রাখেন। আপনার হৃদয়ের সঙ্গেও সেই ধৈর্য ও মমতা রাখুন। আজ রাতেই পুরো জীবন বদলে ফেলতে হবে না—গতকালের চেয়ে কেবল এক স্তর গভীরে নামুন।`,
      series_name: '',
      series_slug: '',
      series_part: null,
      series_total: null,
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
      featured: true,
      author_id: 'u-admin-primary',
      slug: 'the-quiet-lantern-before-fajr',
      title: 'The Quiet Lantern Before Fajr',
      bn_subtitle: 'ফজরের আগে নিঃশব্দ প্রদীপ — একটি ছোটগল্প',
      category: 'Stories',
      primary_lang: 'en',
      alt_lang: '',
      alt_title: '',
      alt_excerpt: '',
      alt_body: '',
      series_name: '',
      series_slug: '',
      series_part: null,
      series_total: null,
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
      id: 'w-qalban-shaakirah-02',
      featured: false,
      author_id: 'u-admin-primary',
      slug: 'qalban-shaakirah-shukr-amidst-trial',
      title: 'Qalban Shaakirah: Shukr Amidst Trial',
      bn_subtitle: 'ক্বলবান শাকেরা — পর্ব ২',
      category: 'Qalban Shaakirah',
      primary_lang: 'en',
      alt_lang: 'bn',
      alt_title: 'ক্বলবান শাকেরা: পরীক্ষার মাঝে কৃতজ্ঞ হৃদয়',
      alt_excerpt: 'জীবনের গতি যখন থমকে দাঁড়ায়, তখন বাস্তব দুঃখকে অস্বীকার না করেও কীভাবে শোকর মুমিনের হৃদয়কে তিক্ততা থেকে রক্ষা করে।',
      alt_body: `সুখের দিনে কৃতজ্ঞ থাকা সহজ; কিন্তু আসল শোকরের পরীক্ষা শুরু হয় সেই মৌসুমে, যখন দোয়ার উত্তর দেরি হয়, পরিকল্পনাগুলো ভেঙে পড়ে, আর দিনগুলো ভারী মনে হয়।

অনেকে মনে করেন, কষ্টের সময় শোকর করার মানে হলো নিজের ব্যথাকে অস্বীকার করা বা জোর করে হাসা। ইসলাম কখনো আমাদের মানবিক অশ্রু লুকাতে বলে না। আমাদের প্রিয় নবী ﷺ-এর চোখও বেদনায় অশ্রুসিক্ত হয়েছে। তবু তাঁর হৃদয় কখনো আল্লাহর প্রজ্ঞা ও দয়ার প্রতি অভিযোগে তিক্ত হয়ে ওঠেনি।

## দুঃখের মাঝেও দয়ার জানালা খোলা রাখা

পরীক্ষার সময় শয়তানের সবচেয়ে বড় চক্রান্ত হলো আমাদের দৃষ্টিকে কেবল যা হারিয়েছে তার দিকেই আটকে রাখা। যখন একটি দরজা বন্ধ হয়, তখন মন চিৎকার করে বলে—সব শেষ হয়ে গেল। অথচ শান্ত হয়ে তাকালে দেখা যায়, সেই কঠিন দিনের ভেতরেও আল্লাহ বহু অদৃশ্য মমতা রেখে দিয়েছেন: ভেঙে পড়ার পরও যে ঈমান টিকে আছে, যে সিজদায় অশ্রু ফেলার তাওফিক মিলছে, যে বিপদ আরও বড় হতে পারত কিন্তু হয়নি।

> পরীক্ষার মাঝে শোকর মানে কষ্টকে অস্বীকার করা নয়; বরং কষ্টের ঘন মেঘের ওপারে যিনি আছেন, তাঁর রহমতের ওপর আস্থা হারানো থেকে হৃদয়কে রক্ষা করা।

## তিক্ততার বদলে প্রশান্ত সবর

যে হৃদয় কষ্টের মাঝেও *আলহামদুলিল্লাহি আলা কুল্লি হাল* বলতে শেখে, তার ভেতরে এক অদম্য স্থিরতা জন্মায়। পরিস্থিতি তাৎক্ষণিকভাবে না বদলালেও, পরিস্থিতির সামনে দাঁড়িয়ে থাকার শক্তি বদলে যায়।

আজ যদি কোনো ভারী মৌসুমের ভেতর দিয়ে যান, তবে নিজেকে জোর করবেন না—শুধু আল্লাহর সামনে বসে সত্য কথাটি বলুন: *হে আল্লাহ, এটি আমার জন্য কঠিন; তবু আপনি আমাকে একা ছাড়েননি, এর জন্য আপনারই প্রশংসা।* এই একটি সৎ বাক্যই হৃদয়কে তিক্ততা থেকে বাঁচিয়ে প্রশান্তির দিকে ফিরিয়ে আনতে যথেষ্ট।`,
      series_name: 'Qalban Shaakirah',
      series_slug: 'qalban-shaakirah',
      series_part: 2,
      series_total: 2,
      excerpt: 'How gratitude guards the believer from bitterness when life slows down, without denying real human grief or forcing artificial positivity.',
      body: `Gratitude comes easily in seasons of visible ease. The deeper test of *shukr* begins when prayers seem delayed, carefully laid plans unravel, and ordinary days feel heavier than we expected.

Many sincere believers hesitate to speak of gratitude during hardship because they assume it means pretending pain does not hurt. Islam never asks us to deny real human sorrow. The eyes of the Prophet ﷺ wept in grief — yet his heart never soured into bitterness toward Allah’s wisdom and mercy.

## Keeping a Window Open Inside the Storm

In difficult seasons, the quietest whisper of despair is to shrink our entire vision down to the single door that closed. When grief fills the room, it convinces the heart that nothing good remains. Yet if we pause and breathe slowly before Allah, we notice mercies woven directly into the trial itself: the iman still beating beneath the ache, the ability to fall into sujood and be heard, the heavier harms quietly turned away without our knowledge.

> Shukr amidst trial is not pretending the weight is light. It is refusing to let temporary heaviness make you forget the One who has never abandoned you.

## From Bitterness to Anchored Steadiness

When a servant whispers *Alhamdulillahi ‘ala kulli haal* — all praise belongs to Allah in every condition — something profound shifts inside the chest. Even before outer circumstances change, the inner posture transforms from fragile panic to dignified reliance.

If you are walking through a heavy season today, do not force artificial cheerfulness. Simply speak honestly to your Lord: *“Ya Allah, this is hard for me — yet You have carried me to this breath, and for Your unseen mercy I praise You.”* One honest sentence of gratitude inside a storm anchors the heart deeper than a hundred effortless praises in sunshine.`,
      cover_image: '',
      inline_images: {},
      status: 'published',
      likes: 24,
      dislikes: 0,
      published_at: '2026-11-24'
    },
    {
      id: 'w-qalban-shaakirah-01',
      featured: true,
      author_id: 'u-admin-primary',
      slug: 'qalban-shaakirah-awakening-the-grateful-heart',
      title: 'Qalban Shaakirah: Awakening the Grateful Heart',
      bn_subtitle: 'ক্বলবান শাকেরা — পর্ব ১',
      category: 'Qalban Shaakirah',
      primary_lang: 'en',
      alt_lang: 'bn',
      alt_title: 'ক্বলবান শাকেরা: কৃতজ্ঞ হৃদয়ের জাগরণ',
      alt_excerpt: 'সাধারণ দিনের নীরব নেয়ামতগুলো চিনতে শেখা—কৃতজ্ঞতাকে কেবল মুখের অভ্যাস থেকে হৃদয়ের স্থির অবস্থানে নিয়ে যাওয়ার সূচনা।',
      alt_body: `আমরা প্রায়ই কৃতজ্ঞতাকে এমন একটি ভদ্র বাক্য মনে করি, যা কেবল অসাধারণ কিছু ঘটলেই উচ্চারণ করতে হয়—দীর্ঘ প্রতীক্ষার পর কোনো সুখবর, হঠাৎ কোনো স্বস্তি কিংবা দৃশ্যমান কোনো সাফল্য। জীবন যখন মসৃণ চলে, তখন *আলহামদুলিল্লাহ* বলা খুব সহজ। কিন্তু কুরআন *শোকর*-কে কেবল ভালো খবরের প্রতিক্রিয়া হিসেবে নয়, বরং জাগ্রত হৃদয়ের স্বাভাবিক শ্বাস-প্রশ্বাস হিসেবে বর্ণনা করে।

## যে নীরব নেয়ামতগুলো আমাদের বয়ে নিয়ে চলছে

একটি সন্ধ্যা একটু থেমে কেবল সেই নেয়ামতগুলোর কথা ভাবুন, যেগুলো কখনো করতালি চায় না: ঘুমের ভেতর আপনার শ্বাস-প্রশ্বাসের শান্ত ছন্দ, রাতের বাতাস থেকে রক্ষা করা মাথার ওপরের ছাদ, অজানা বহু বিপদ থেকে অদৃশ্য সুরক্ষা—এবং সবচেয়ে বড় কথা, আল্লাহর আরও কাছে যাওয়ার জন্য আপনার হৃদয়ের ভেতরের সেই নীরব ব্যাকুলতা।

নবী ﷺ যখন আল্লাহর কাছে *"ক্বলবান শাকেরা"*—একটি গভীরভাবে কৃতজ্ঞ হৃদয়—চেয়েছিলেন, তখন তিনি আমাদের শিখিয়েছিলেন যে কৃতজ্ঞতা আগে দৃষ্টির একটি গুণ, তারপর জিহ্বার উচ্চারণ।

> কৃতজ্ঞতা মানে এই অভিনয় করা নয় যে জীবনে কোনো ভার নেই। বরং জীবনের ভার যেন আপনাকে সেই মহান রবকে ভুলে যেতে বাধ্য না করে, যিনি প্রতিটি ঝড়ের ভেতর দিয়ে আপনাকে এতদূর নিয়ে এসেছেন।

## তুলনা কেন শোকরকে চুরি করে নেয়

নিজের অদৃশ্য সংগ্রামকে অন্যের সাজানো উপরিভাগের সঙ্গে তুলনা করার চেয়ে দ্রুত আর কিছুই কৃতজ্ঞতাকে নিঃশেষ করে না। আমাদের চোখ যখন বারবার অন্যের হাতে আল্লাহ কী দিয়েছেন তার দিকে ঘুরে যায়, তখন নিজের ঘরের শান্ত নেয়ামতগুলো অকারণেই ছোট মনে হতে শুরু করে।

তাই *শোকর* রক্ষা করার অর্থ হলো নিজের মনোযোগকে রক্ষা করা। যখনই মনে অস্থির তুলনা জাগবে, দৃষ্টিকে কোমলভাবে নিজের গল্পে আল্লাহর বিশেষ প্রজ্ঞার দিকে ফিরিয়ে আনুন।

## মুখের অভ্যাস থেকে জীবন্ত উপস্থিতিতে

আজ রাতেই ছোট্ট একটি আমল শুরু করুন। ঘুমানোর আগে সারাদিনের এমন তিনটি নীরব নেয়ামতের নাম মনে করুন যা আর কেউ খেয়াল করেনি—একটি ধৈর্যের মুহূর্ত, এক বেলা তৃপ্তিদায়ক খাবার, নামাজের একটি শান্ত রাকাত—এবং ধীরে ধীরে প্রতিটি নেয়ামতের জন্য আল্লাহর শোকর আদায় করুন।`,
      series_name: 'Qalban Shaakirah',
      series_slug: 'qalban-shaakirah',
      series_part: 1,
      series_total: 2,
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
      featured: false,
      author_id: 'u-admin-primary',
      slug: 'parenting-the-nafs-consistency-over-perfectionism',
      title: 'Parenting the Nafs: Consistency Over Perfectionism',
      bn_subtitle: 'প্যারেন্টিং দ্য নাফ্‌স — ধারাবাহিকতার শিল্প',
      category: 'Tazkiyah',
      primary_lang: 'en',
      alt_lang: '',
      alt_title: '',
      alt_excerpt: '',
      alt_body: '',
      series_name: '',
      series_slug: '',
      series_part: null,
      series_total: null,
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
     (Strictly blocks PNG, JPG, JPEG, GIF, SVG, BMP — ONLY .avif & .webp!)
     ======================================================================== */
  function isSafeImageSrc(src) {
    if (!src || typeof src !== 'string') return false;
    const s = src.trim();
    if (/^\/media\/[^\s"'<>]+$/i.test(s)) return true;
    if (/^data:image\/(avif|webp|png|jpeg|jpg);base64,[a-zA-Z0-9+/=]+$/i.test(s)) return true;
    if (/^(assets\/img\/[a-zA-Z0-9._-]+\.(avif|webp|png|jpe?g|svg))$/i.test(s)) return true;
    if (/^https?:\/\/[^\s"'<>]+\.(avif|webp|png|jpe?g)(\?[^\s"'<>]*)?$/i.test(s)) return true;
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
    const mimeOk =
      mime === 'image/avif' || mime === 'image/webp' ||
      ((mime === '' || mime === 'application/octet-stream') && extOk);

    if (!extOk || !mimeOk) {
      return {
        ok: false,
        error: 'Only AVIF (.avif) and WebP (.webp) images are allowed. PNG, JPG, and other formats are blocked.'
      };
    }
    if (file.size > 5 * 1024 * 1024) {
      return {
        ok: false,
        error: 'Image is too large (max 5 MB). Please compress your AVIF or WebP file and try again.'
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
        if (!/^data:image\/(avif|webp);base64,/i.test(dataUrl)) {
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

  function isR2MediaUrl(url) {
    const s = String(url || '').trim();
    return /^\/media\/(audio|writings|covers|books|courses|avatars)\//i.test(s);
  }

  async function deleteR2MediaUrls(urls, opts) {
    const list = (Array.isArray(urls) ? urls : [urls])
      .map(u => String(u || '').trim())
      .filter(isR2MediaUrl);
    if (!list.length) return { ok: true, deleted: [] };
    try {
      if (!getWorkerSessionToken() && getSession()) {
        await syncWorkerSession();
      }
      const o = opts && typeof opts === 'object' ? opts : {};
      const res = await fetch('/api/media/delete', {
        method: 'POST',
        credentials: 'include',
        headers: buildDuburiAuthHeaders({ 'Content-Type': 'application/json', 'Accept': 'application/json' }),
        body: JSON.stringify({
          urls: list,
          excludeWritingId: o.excludeWritingId || '',
          excludeBookId: o.excludeBookId || ''
        })
      });
      if (res.ok) {
        const ct = (res.headers.get('Content-Type') || '').toLowerCase();
        if (ct.includes('application/json')) return await res.json();
      }
    } catch (_) {}
    return { ok: false, deleted: [] };
  }

  window.duburiDeleteR2Media = deleteR2MediaUrls;

  async function uploadWritingImageToR2(file, slugHint, folder) {
    const check = validateAvifOrWebpFile(file);
    if (!check.ok) throw new Error(check.error);
    if (!getWorkerSessionToken() && getSession()) {
      await syncWorkerSession();
    }
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', folder || 'writings');
      fd.append('slug', makeSlug(slugHint || file.name.replace(/\.[^.]+$/, '') || 'writing'));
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
          throw new Error(data.error || 'You do not have permission to upload images to R2.');
        }
        if (!res.ok) throw new Error(data.error || 'R2 image upload failed.');
      }
    } catch (err) {
      if (err && /permission|sign in|R2|Unsupported|limit|blocked/i.test(err.message)) throw err;
    }
    const isLocalHost = location.protocol === 'file:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!isLocalHost) {
      throw new Error('Could not upload image to Cloudflare R2. Please check your connection and try again.');
    }
    const fallbackUrl = await readValidatedImageFile(file);
    return { source: 'local', url: fallbackUrl };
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

  function todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  const DEFAULT_FORMATTING = {
    paragraph_spacing: 1.75,
    line_spacing: 1.92,
    text_indent: 0,
    list_indent: 1.6
  };

  function clampNum(val, min, max, fallback) {
    const n = parseFloat(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.round(Math.min(max, Math.max(min, n)) * 100) / 100;
  }

  function sanitizeFormatting(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const f = {
      paragraph_spacing: clampNum(raw.paragraph_spacing, 0.9, 2.8, DEFAULT_FORMATTING.paragraph_spacing),
      line_spacing: clampNum(raw.line_spacing, 1.45, 2.35, DEFAULT_FORMATTING.line_spacing),
      text_indent: clampNum(raw.text_indent, 0, 3.0, DEFAULT_FORMATTING.text_indent),
      list_indent: clampNum(raw.list_indent, 1.0, 3.2, DEFAULT_FORMATTING.list_indent)
    };
    const isDefault =
      Math.abs(f.paragraph_spacing - DEFAULT_FORMATTING.paragraph_spacing) < 0.01 &&
      Math.abs(f.line_spacing - DEFAULT_FORMATTING.line_spacing) < 0.01 &&
      Math.abs(f.text_indent - DEFAULT_FORMATTING.text_indent) < 0.01 &&
      Math.abs(f.list_indent - DEFAULT_FORMATTING.list_indent) < 0.01;
    return isDefault ? null : f;
  }

  function applyFormattingVars(el, formatting) {
    if (!el) return;
    const f = sanitizeFormatting(formatting);
    if (!f) {
      el.style.removeProperty('--art-para-space');
      el.style.removeProperty('--art-line-height');
      el.style.removeProperty('--art-text-indent');
      el.style.removeProperty('--art-list-indent');
      el.classList.remove('has-custom-formatting');
      return;
    }
    el.style.setProperty('--art-para-space', f.paragraph_spacing + 'rem');
    el.style.setProperty('--art-line-height', String(f.line_spacing));
    el.style.setProperty('--art-text-indent', f.text_indent + 'em');
    el.style.setProperty('--art-list-indent', f.list_indent + 'rem');
    el.classList.add('has-custom-formatting');
  }

  function extractTakeaways(bodyText) {
    const raw = String(bodyText || '').replace(/\r\n/g, '\n');
    const items = [];
    const seen = new Set();
    const pushItem = function (txt) {
      const cleaned = String(txt || '')
        .replace(/==/g, '')
        .replace(/^::\s*/gm, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (cleaned && !seen.has(cleaned)) {
        seen.add(cleaned);
        items.push(cleaned);
      }
    };

    // Match ==...== even if writer selected across line breaks
    const inlineRe = /==([\s\S]+?)==/g;
    let m;
    while ((m = inlineRe.exec(raw)) !== null) {
      pushItem(m[1]);
    }

    // Also support :: block takeaways
    const blocks = raw.split(/\n{2,}/);
    blocks.forEach(function (blk) {
      const t = blk.trim();
      if (/^::\s+/.test(t)) {
        const blockTxt = t.split('\n').map(l => l.replace(/^::\s?/, '').trim()).join(' ');
        pushItem(blockTxt);
      }
    });
    return items;
  }

  function renderTakeawaysHtml(bodyText, isBn) {
    const items = extractTakeaways(bodyText);
    if (!items.length) return '';
    const kicker = isBn ? 'মূল বার্তা' : 'Key Takeaways';
    const heading = isBn ? 'এক নজরে মূল কথাগুলো' : 'Reading Cards';
    return (
      '<section class="reader-takeaways' + (isBn ? ' is-lang-bn' : '') + '" aria-label="Key Takeaways">' +
        '<div class="reader-takeaways__head">' +
          '<div>' +
            '<span class="reader-takeaways__kicker">' + escHtml(kicker) + '</span>' +
            '<h2 class="reader-takeaways__title">' + escHtml(heading) + '</h2>' +
          '</div>' +
          '<span class="reader-takeaways__count">' + (isBn ? toBnDigits(items.length) : items.length) + '</span>' +
        '</div>' +
        '<div class="reader-takeaways__grid">' +
          items.map(function (txt, idx) {
            const num = isBn ? toBnDigits(String(idx + 1).padStart(2, '0')) : String(idx + 1).padStart(2, '0');
            return (
              '<article class="takeaway-card">' +
                '<span class="takeaway-card__num" aria-hidden="true">' + escHtml(num) + '</span>' +
                '<p class="takeaway-card__text">' + formatInline(txt) + '</p>' +
              '</article>'
            );
          }).join('') +
        '</div>' +
      '</section>'
    );
  }

  function computeWritingStats(bodyText) {
    const raw = String(bodyText || '').replace(/\r\n/g, '\n');
    const clean = raw
      .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
      .replace(/\[color:[^\]]+\]|\[\/color\]/g, '')
      .replace(/==/g, '')
      .replace(/^(#{1,3}|>|::)\s*/gm, '')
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
    const takeaways = extractTakeaways(raw).length;
    const mins = Math.max(1, Math.round(words / 185));
    return { words, chars, paragraphs, takeaways, mins };
  }

  function renderWordStatsHtml(bodyText) {
    const st = computeWritingStats(bodyText);
    return (
      '<span><strong>' + st.words + '</strong> ' + (st.words === 1 ? 'word' : 'words') + '</span>' +
      '<span class="ews-dot" aria-hidden="true">&middot;</span>' +
      '<span><strong>' + st.chars + '</strong> ' + (st.chars === 1 ? 'character' : 'characters') + '</span>' +
      '<span class="ews-dot" aria-hidden="true">&middot;</span>' +
      '<span><strong>' + st.paragraphs + '</strong> ' + (st.paragraphs === 1 ? 'paragraph' : 'paragraphs') + '</span>' +
      '<span class="ews-dot" aria-hidden="true">&middot;</span>' +
      '<span>' + st.mins + ' min read</span>' +
      (st.takeaways > 0
        ? '<span class="ews-dot" aria-hidden="true">&middot;</span><span class="ews-takeaway">&#9733; ' + st.takeaways + (st.takeaways === 1 ? ' takeaway' : ' takeaways') + '</span>'
        : '')
    );
  }

  let quizModulePromise = null;
  function loadQuizModule() {
    if (window.DuburiQuiz) return Promise.resolve(window.DuburiQuiz);
    if (quizModulePromise) return quizModulePromise;
    quizModulePromise = new Promise(function (resolve, reject) {
      const s = document.createElement('script');
      s.src = 'assets/js/duburi-quiz.js?v=63';
      s.async = true;
      s.onload = function () {
        if (window.DuburiQuiz) resolve(window.DuburiQuiz);
        else reject(new Error('Quiz module failed to initialize.'));
      };
      s.onerror = function () {
        quizModulePromise = null;
        reject(new Error('Could not load quiz module.'));
      };
      document.head.appendChild(s);
    });
    return quizModulePromise;
  }

  const SAFE_TEXT_COLORS = new Set(['coral', 'ocean', 'emerald', 'gold', 'indigo', 'crimson', 'plum', 'slate']);

  function formatInline(raw) {
    let out = escHtml(raw);
    out = out.replace(/==([\s\S]+?)==/g, '<strong>$1</strong>');
    out = out.replace(/==/g, '');
    out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    out = out.replace(/\[color:([a-z]+|#[0-9a-fA-F]{3,6})\]([\s\S]+?)\[\/color\]/g, function (_, col, inner) {
      const c = String(col || '').toLowerCase();
      if (SAFE_TEXT_COLORS.has(c)) {
        return '<span class="rt-color rt-color--' + c + '">' + inner + '</span>';
      }
      if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/.test(c)) {
        return '<span class="rt-color" style="color:' + c + ';">' + inner + '</span>';
      }
      return inner;
    });
    return out;
  }

  function parseListLine(line) {
    const expanded = String(line || '').replace(/\t/g, '  ');
    const ulMatch = expanded.match(/^(\s*)(?:[-*•])\s+(.+)$/);
    if (ulMatch) {
      return {
        tag: 'ul',
        level: Math.min(3, Math.floor(ulMatch[1].length / 2)),
        text: ulMatch[2].trim()
      };
    }
    const olMatch = expanded.match(/^(\s*)\d+[.)]\s+(.+)$/);
    if (olMatch) {
      return {
        tag: 'ol',
        level: Math.min(3, Math.floor(olMatch[1].length / 2)),
        text: olMatch[2].trim()
      };
    }
    return null;
  }

  function renderNestedListBlock(lines) {
    const items = lines.map(parseListLine).filter(Boolean);
    if (!items.length) return '';

    let html = '';
    const stack = []; // [{ tag, level }]

    items.forEach(function (item) {
      if (!stack.length) {
        html += '<' + item.tag + ' class="reader-list reader-' + item.tag + '">';
        stack.push({ tag: item.tag, level: item.level });
        html += '<li>' + formatInline(item.text);
        return;
      }

      let top = stack[stack.length - 1];

      if (item.level > top.level) {
        // Nest inside current <li>
        html += '<' + item.tag + ' class="reader-list reader-list--nested reader-' + item.tag + '">';
        stack.push({ tag: item.tag, level: item.level });
        html += '<li>' + formatInline(item.text);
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
        const nestedCls = stack.length ? ' reader-list--nested' : '';
        html += '<' + item.tag + ' class="reader-list' + nestedCls + ' reader-' + item.tag + '">';
        stack.push({ tag: item.tag, level: item.level });
        html += '<li>' + formatInline(item.text);
      } else {
        html += '</li><li>' + formatInline(item.text);
      }
    });

    while (stack.length) {
      const closed = stack.pop();
      html += '</li></' + closed.tag + '>';
    }

    return html;
  }

  function renderArticleBody(bodyText, inlineImages) {
    const imgMap = (inlineImages && typeof inlineImages === 'object') ? inlineImages : {};
    // If a writer wrapped ==...== across multiple lines/paragraphs, split cleanly per line so bold renders cleanly with zero stray ==
    const normalizedText = String(bodyText || '')
      .replace(/\r\n/g, '\n')
      .replace(/==([\s\S]+?)==/g, function (_, inner) {
        return inner
          .split('\n')
          .map(function (ln) {
            const tr = ln.trim();
            if (!tr) return '';
            const lead = (ln.match(/^(\s*)/) || ['', ''])[1];
            return lead + '==' + tr + '==';
          })
          .join('\n');
      });
    const blocks = normalizedText.split(/\n{2,}/);
    return blocks
      .map(function (blk) {
        const trimmed = blk.trim();
        if (!trimmed) return '';

        // Inline image token: ![Optional caption](img:img-1) or ![Caption](https://...webp)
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

        // Dedicated block takeaway: render purely as bold text in the article (collected in Reading Cards below)
        if (/^::\s+/.test(trimmed)) {
          const tk = trimmed.split('\n').map(l => l.replace(/^::\s?/, '').trim()).join('<br>');
          return '<p><strong>' + formatInline(tk) + '</strong></p>';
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

        // Bulleted & Numbered Lists (including nested lists!)
        const rawLines = blk.replace(/^\n+|\n+$/g, '').split('\n').filter(l => l.trim().length > 0);
        if (rawLines.length && rawLines.every(l => Boolean(parseListLine(l)))) {
          return renderNestedListBlock(rawLines);
        }

        // Mixed block (e.g., intro line immediately followed by list lines without blank line)
        if (rawLines.some(l => Boolean(parseListLine(l)))) {
          let out = '';
          let listBuf = [];
          let paraBuf = [];
          const flushPara = function () {
            if (paraBuf.length) {
              out += '<p>' + formatInline(paraBuf.join('\n')).replace(/\n/g, '<br>') + '</p>';
              paraBuf = [];
            }
          };
          const flushList = function () {
            if (listBuf.length) {
              out += renderNestedListBlock(listBuf);
              listBuf = [];
            }
          };
          rawLines.forEach(function (ln) {
            if (parseListLine(ln)) {
              flushPara();
              listBuf.push(ln);
            } else {
              flushList();
              paraBuf.push(ln.trim());
            }
          });
          flushPara();
          flushList();
          return out;
        }

        return '<p>' + formatInline(trimmed).replace(/\n/g, '<br>') + '</p>';
      })
      .filter(Boolean)
      .join('\n');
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
    el._t = setTimeout(function () { el.classList.remove('is-visible'); }, 3500);
  }

  /* ========================================================================
     CONTINUE READING PROGRESS + READER PREFERENCES (Light/Dark + Text Size)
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
        theme: ['offwhite', 'light', 'white', 'dark'].includes(p.theme) ? p.theme : 'light',
        size: ['sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl'].includes(p.size) ? p.size : 'md',
        lang: (p.lang === 'bn' || p.lang === 'en') ? p.lang : ''
      };
    } catch (_) {
      return { theme: 'light', size: 'md', lang: '' };
    }
  }

  /* ========================================================================
     v45 MANUAL BILINGUAL (EN / বাংলা) & SERIES / MULTI-PART HELPERS
     ======================================================================== */
  function toBnDigits(val) {
    const map = ['০','১','২','৩','৪','৫','৬','৭','৮','৯'];
    return String(val == null ? '' : val).replace(/[0-9]/g, function (d) { return map[Number(d)]; });
  }

  function normalizeSeriesSlug(name) {
    const raw = String(name || '').trim().toLowerCase();
    if (!raw) return '';
    const ascii = raw.replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').replace(/-+/g, '-').slice(0, 64);
    if (ascii) return ascii;
    // Support pure Bangla / Unicode series titles cleanly
    return 'series-' + sha256Hex(raw).slice(0, 10);
  }

  function getPrimaryLang(w) {
    return (w && w.primary_lang === 'bn') ? 'bn' : 'en';
  }

  function getOppositeLang(lang) {
    return lang === 'bn' ? 'en' : 'bn';
  }

  function hasBilingualVersion(w) {
    return Boolean(w && w.alt_body && String(w.alt_body).trim().length > 0);
  }

  function getWritingInLang(w, requestedLang) {
    const prim = getPrimaryLang(w);
    const hasAlt = hasBilingualVersion(w);
    const alt = hasAlt ? ((w.alt_lang === 'en' || w.alt_lang === 'bn') ? w.alt_lang : getOppositeLang(prim)) : '';
    const useAlt = Boolean(hasAlt && requestedLang && requestedLang === alt);
    const activeLang = useAlt ? alt : prim;
    return {
      lang: activeLang,
      primaryLang: prim,
      altLang: alt,
      hasAlt: hasAlt,
      isBn: activeLang === 'bn',
      title: (useAlt && w.alt_title && w.alt_title.trim()) ? w.alt_title.trim() : (w.title || ''),
      excerpt: (useAlt && w.alt_excerpt && w.alt_excerpt.trim()) ? w.alt_excerpt.trim() : (w.excerpt || ''),
      body: useAlt ? String(w.alt_body || '') : String(w.body || '')
    };
  }

  function getSeriesInfo(writing, allWritings) {
    if (!writing || !writing.series_name || !String(writing.series_name).trim()) return null;
    const sName = String(writing.series_name).trim();
    const sSlug = String(writing.series_slug || normalizeSeriesSlug(sName)).trim();
    if (!sSlug) return null;

    const pool = Array.isArray(allWritings) && allWritings.length ? allWritings : [writing];
    const parts = pool
      .filter(function (item) {
        if (!item || !item.series_name) return false;
        const itemSlug = String(item.series_slug || normalizeSeriesSlug(item.series_name)).trim();
        return itemSlug === sSlug;
      })
      .slice()
      .sort(function (a, b) {
        const pa = Number(a.series_part) || 9999;
        const pb = Number(b.series_part) || 9999;
        if (pa !== pb) return pa - pb;
        return String(a.published_at || '').localeCompare(String(b.published_at || ''));
      });

    const idx = parts.findIndex(function (p) { return p.id === writing.id; });
    const partNumber = Number(writing.series_part) > 0 ? Number(writing.series_part) : (idx >= 0 ? idx + 1 : 1);
    const maxDeclared = parts.reduce(function (m, p) {
      return Math.max(m, Number(p.series_total) || 0, Number(p.series_part) || 0);
    }, Math.max(Number(writing.series_total) || 0, partNumber));
    const totalParts = Math.max(maxDeclared, parts.length);

    return {
      name: sName,
      slug: sSlug,
      partNumber: partNumber,
      totalParts: totalParts,
      parts: parts,
      currentIndex: idx,
      prevPart: idx > 0 ? parts[idx - 1] : null,
      nextPart: (idx >= 0 && idx < parts.length - 1) ? parts[idx + 1] : null,
      labelEn: 'Part ' + partNumber + ' of ' + totalParts,
      labelBn: 'পর্ব ' + toBnDigits(partNumber) + ' / ' + toBnDigits(totalParts)
    };
  }

    const FOLLOWED_SERIES_CACHE_PREFIX = 'duburi_followed_series_v126_';

  function readCachedFollowedSeries(email) {
    if (!email) return [];
    try {
      const raw = localStorage.getItem(FOLLOWED_SERIES_CACHE_PREFIX + String(email).toLowerCase());
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.filter(Boolean) : [];
    } catch (_) {
      return [];
    }
  }

  function writeCachedFollowedSeries(email, slugs) {
    if (!email) return;
    try {
      localStorage.setItem(FOLLOWED_SERIES_CACHE_PREFIX + String(email).toLowerCase(), JSON.stringify(Array.from(new Set(slugs))));
    } catch (_) {}
  }

  async function fetchFollowedSeries() {
    const sess = getSession();
    if (!sess || !sess.email) return [];
    const cached = readCachedFollowedSeries(sess.email);
    try {
      await syncWorkerSession(sess);
      const res = await fetch('/api/series/following', {
        credentials: 'include',
        headers: buildDuburiAuthHeaders({ 'Accept': 'application/json' })
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data && data.ok && Array.isArray(data.series)) {
        writeCachedFollowedSeries(sess.email, data.series);
        return data.series;
      }
    } catch (_) {}
    return cached;
  }

  async function toggleFollowSeries(seriesSlug, seriesName) {
    const slug = normalizeSeriesSlug(seriesSlug || seriesName || '');
    if (!slug) throw new Error('Invalid series.');
    const sess = getSession();
    if (!sess || !sess.email) {
      showToast('Sign in to follow this series and get notified when new parts release.');
      const curRel = (window.location.pathname.split('/').pop() || 'writings.html') + (window.location.search || '');
      setTimeout(function () {
        window.location.href = 'account.html?redirect=' + encodeURIComponent(curRel);
      }, 650);
      return null;
    }
    await syncWorkerSession(sess);
    const res = await fetch('/api/series/follow', {
      method: 'POST',
      credentials: 'include',
      headers: buildDuburiAuthHeaders({ 'Content-Type': 'application/json', 'Accept': 'application/json' }),
      body: JSON.stringify({ series_slug: slug, series_name: seriesName || slug })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.ok) {
      throw new Error((data && data.error) || 'Could not update series follow status.');
    }
    const isNow = Boolean(data.following);
    const curSet = new Set(readCachedFollowedSeries(sess.email));
    if (isNow) curSet.add(slug);
    else curSet.delete(slug);
    writeCachedFollowedSeries(sess.email, Array.from(curSet));
    return isNow;
  }

  function renderFollowBtnInner(isFollowing, isBn) {
    const bellSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';
    if (isFollowing) {
      return '<span>' + (isBn ? 'ফলো করা হচ্ছে &#10003;' : 'Following &#10003;') + '</span>';
    }
    return bellSvg + '<span>' + (isBn ? 'ফলো করুন' : 'Follow Series') + '</span>';
  }

function getAllSeriesSummaries(writings) {
    const map = {};
    (writings || []).forEach(function (w) {
      if (!w || !w.series_name || !String(w.series_name).trim()) return;
      const name = String(w.series_name).trim();
      const slug = String(w.series_slug || normalizeSeriesSlug(name)).trim();
      if (!slug) return;
      if (!map[slug]) {
        map[slug] = { name: name, slug: slug, parts: [], declaredTotal: 0 };
      }
      map[slug].parts.push(w);
      map[slug].declaredTotal = Math.max(map[slug].declaredTotal, Number(w.series_total) || 0, Number(w.series_part) || 0);
    });
    return Object.keys(map).map(function (slug) {
      const entry = map[slug];
      entry.parts.sort(function (a, b) {
        const pa = Number(a.series_part) || 9999;
        const pb = Number(b.series_part) || 9999;
        if (pa !== pb) return pa - pb;
        return String(a.published_at || '').localeCompare(String(b.published_at || ''));
      });
      entry.totalParts = Math.max(entry.declaredTotal, entry.parts.length);
      return entry;
    }).sort(function (a, b) { return a.name.localeCompare(b.name); });
  }

  function saveReaderPrefs(prefs) {
    try {
      localStorage.setItem(READER_PREFS_KEY, JSON.stringify(prefs));
    } catch (_) {}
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

  function canUploadMedia(role) {
    const def = findRoleDef(role);
    if (!def) return true;
    return Boolean(def.can_upload_media || def.can_write || def.can_publish_books || def.can_access_dashboard || def.can_manage_users);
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
        writing_title: 'From the Surface to the Depth: Why the Heart Tires Before the Body',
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
        writing_title: 'From the Surface to the Depth: Why the Heart Tires Before the Body',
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
        // Safe one-time v45 hydration: never overwrites user edits or custom posts
        if (!localStorage.getItem('duburi_v45_hydrated')) {
          let changed = false;
          const byId = {};
          arr.forEach(function (item) { if (item && item.id) byId[item.id] = item; });
          SEED_WRITINGS.forEach(function (seed) {
            const existing = byId[seed.id];
            if (!existing) {
              if (seed.id === 'w-qalban-shaakirah-02') {
                arr.push(Object.assign({}, seed, { inline_images: Object.assign({}, seed.inline_images || {}) }));
                changed = true;
              }
            } else {
              if (!existing.primary_lang) { existing.primary_lang = seed.primary_lang || 'en'; changed = true; }
              if (!existing.alt_body && seed.alt_body) {
                existing.alt_lang = seed.alt_lang;
                existing.alt_title = seed.alt_title;
                existing.alt_excerpt = seed.alt_excerpt;
                existing.alt_body = seed.alt_body;
                changed = true;
              }
              if (!existing.series_name && seed.series_name) {
                existing.series_name = seed.series_name;
                existing.series_slug = seed.series_slug;
                existing.series_part = seed.series_part;
                existing.series_total = seed.series_total;
                changed = true;
              }
            }
          });
          if (changed) localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
          localStorage.setItem('duburi_v45_hydrated', '1');
        }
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
                mode: ls.mode || (IS_CLOUD ? 'cloud' : 'local'),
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
      // In local mode, always refresh role & enforce block/removal live
      if (s.mode !== 'cloud') {
        const users = readLocalUsers();
        const u = users.find(x => x.email.toLowerCase() === s.email.toLowerCase());
        if (!u || u.is_blocked) {
          signOut();
          return null;
        }
        s.id = u.id;
        s.name = u.name;
        s.bio = u.bio || '';
        s.role = u.role;
        s.created_at = u.created_at;
      }
      return s;
    } catch (_) {
      return null;
    }
  }

  function isLoggedIn() {
    return Boolean(getSession());
  }

  function isAdminLoggedIn() {
    const s = getSession();
    return Boolean(s && hasStudioAccess(s.role));
  }

  async function refreshCloudSessionProfile(sess) {
    if (!IS_CLOUD || !sess || !sess.token) return sess;
    try {
      const res = await fetch(
        CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/profiles?id=eq.' + encodeURIComponent(sess.id) + '&select=*',
        {
          headers: {
            'apikey': CFG.SUPABASE_ANON_KEY,
            'Authorization': 'Bearer ' + sess.token
          }
        }
      );
      if (!res.ok) return sess;
      const rows = await res.json();
      const prof = Array.isArray(rows) && rows[0] ? rows[0] : null;
      if (prof) {
        if (prof.is_blocked) {
          signOut();
          throw new Error('Your account has been suspended by an administrator.');
        }
        sess.name = prof.name || sess.name;
        sess.bio = prof.bio || '';
        sess.role = prof.role || 'user';
        sess.created_at = prof.created_at || sess.created_at;
        saveSession(sess);
      }
    } catch (err) {
      if (err && /suspended/i.test(err.message)) throw err;
    }
    return sess;
  }

  async function signIn(emailInput, passwordInput) {
    const email = String(emailInput || '').trim().toLowerCase();
    const pass = String(passwordInput || '');

    if (!email || !pass) {
      throw new Error('Please enter both your email address and password.');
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
      if (!res.ok || !data.access_token || !data.user) {
        throw new Error(data.error_description || data.msg || 'Invalid email or password.');
      }
      const isPrimaryAdmin = email === String(CFG.ADMIN_EMAIL || '').trim().toLowerCase();
      let sess = {
        mode: 'cloud',
        id: data.user.id,
        email: email,
        name: (data.user.user_metadata && data.user.user_metadata.name) || (isPrimaryAdmin ? (CFG.ADMIN_NAME || 'Duburi') : email.split('@')[0]),
        bio: '',
        role: isPrimaryAdmin ? 'admin' : 'user',
        token: data.access_token,
        created_at: data.user.created_at || new Date().toISOString(),
        expiresAt: Date.now() + (Number(data.expires_in || 3600) * 1000) - 60000
      };
      saveSession(sess);
      sess = await refreshCloudSessionProfile(sess);
      return sess;
    }

    // Verify against Cloudflare D1 first (supports cross-device Admin password resets!)
    let d1User = null;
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
      mode: 'local',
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
          data: { name: name, gender: gender }
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.msg || data.error_description || 'Could not create account.');
      }
      if (!data.access_token) {
        return { pendingConfirmation: true, email: email };
      }
      const sess = {
        mode: 'cloud',
        id: data.user.id,
        email: email,
        name: name,
        gender: gender,
        bio: '',
        role: 'user',
        token: data.access_token,
        created_at: new Date().toISOString(),
        expiresAt: Date.now() + (Number(data.expires_in || 3600) * 1000) - 60000
      };
      saveSession(sess);
      return sess;
    }

    const users = readLocalUsers();
    if (users.some(u => u.email.toLowerCase() === email)) {
      throw new Error('An account with this email already exists. Please sign in instead.');
    }
    const newUser = {
      id: 'u-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
      email: email,
      name: name,
      gender: gender,
      bio: '',
      role: 'user',
      badges: ['b-student'],
      is_blocked: false,
      password_hash: sha256Hex(email + '::' + pass),
      created_at: new Date().toISOString()
    };
    users.push(newUser);
    writeLocalUsers(users);

    const sess = {
      mode: 'local',
      id: newUser.id,
      email: newUser.email,
      name: newUser.name,
      gender: gender,
      bio: '',
      role: 'user',
      password_hash: newUser.password_hash,
      created_at: newUser.created_at,
      token: 'local-session-' + newUser.id,
      expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 14
    };
    saveSession(sess);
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

    if (IS_CLOUD) {
      const res = await fetch(
        CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/profiles?id=eq.' + encodeURIComponent(sess.id),
        {
          method: 'PATCH',
          headers: Object.assign(cloudHeaders(true), { 'Prefer': 'return=representation' }),
          body: JSON.stringify({ name: name, bio: bio })
        }
      );
      if (!res.ok) throw new Error('Could not update profile.');
      sess.name = name;
      sess.bio = bio;
      saveSession(sess);
      return sess;
    }

    const users = readLocalUsers();
    const u = users.find(x => x.id === sess.id);
    if (!u) throw new Error('Account not found.');
    u.name = name;
    u.bio = bio;
    u.gender = gender;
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
    saveSession(sess);
    return sess;
  }

  async function updateOwnPassword(curPw, newPw) {
    const sess = getSession();
    if (!sess) throw new Error('Please sign in first.');
    if (!newPw || newPw.length < 6) throw new Error('New password must be at least 6 characters.');

    if (IS_CLOUD) {
      const res = await fetch(CFG.SUPABASE_URL.replace(/\/$/, '') + '/auth/v1/user', {
        method: 'PUT',
        headers: cloudHeaders(true),
        body: JSON.stringify({ password: newPw })
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.msg || d.error_description || 'Could not update password.');
      }
      return true;
    }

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

  /* ---- USER MANAGEMENT (ADMIN FULL CONTROL / MODERATOR VIEW-ONLY) ---- */
  async function fetchUsers() {
    const sess = getSession();
    if (!sess || !canViewUsers(sess.role)) return [];
    if (IS_CLOUD) {
      const res = await fetch(
        CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/profiles?select=*&order=created_at.desc',
        { headers: cloudHeaders(true) }
      );
      if (!res.ok) throw new Error('Could not load users.');
      return await res.json();
    }
    return readLocalUsers().slice().sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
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

    if (IS_CLOUD) {
      const res = await fetch(
        CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/profiles?id=eq.' + encodeURIComponent(targetId),
        {
          method: 'PATCH',
          headers: Object.assign(cloudHeaders(true), { 'Prefer': 'return=representation' }),
          body: JSON.stringify({ role: newRole })
        }
      );
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.message || 'Could not update user role.');
      }
      return true;
    }

    const users = readLocalUsers();
    const u = users.find(x => x.id === targetId);
    if (!u) throw new Error('User not found.');
    if (u.role === 'admin') throw new Error('The primary Admin role cannot be modified.');
    u.role = newRole;
    u.badges = syncRoleBadgesOnList(u.badges, newRole);
    writeLocalUsers(users);
    try {
      await fetch('/api/users/' + encodeURIComponent(u.email) + '/role', {
        method: 'PATCH',
        credentials: 'include',
        headers: buildDuburiAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ id: u.id, name: u.name, role: newRole, is_blocked: Boolean(u.is_blocked) })
      }).catch(() => {});
    } catch (_) {}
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

    if (IS_CLOUD) {
      const all = await fetchUsers();
      const target = all.find(x => x.id === targetId);
      if (!target) throw new Error('User not found.');
      if (target.role === 'admin') throw new Error('Cannot block the primary Admin.');
      const nextBlocked = !target.is_blocked;
      const res = await fetch(
        CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/profiles?id=eq.' + encodeURIComponent(targetId),
        {
          method: 'PATCH',
          headers: Object.assign(cloudHeaders(true), { 'Prefer': 'return=representation' }),
          body: JSON.stringify({ is_blocked: nextBlocked })
        }
      );
      if (!res.ok) throw new Error('Could not update block status.');
      return nextBlocked;
    }

    const users = readLocalUsers();
    const u = users.find(x => x.id === targetId);
    if (!u) throw new Error('User not found.');
    if (u.role === 'admin') throw new Error('Cannot block the primary Admin.');
    u.is_blocked = !u.is_blocked;
    writeLocalUsers(users);
    return u.is_blocked;
  }

  async function removeUser(targetId) {
    const sess = getSession();
    if (!sess || !canManageUsers(sess.role)) {
      throw new Error('Only the primary Admin can remove users.');
    }

    if (IS_CLOUD) {
      const res = await fetch(CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/admin_delete_user', {
        method: 'POST',
        headers: cloudHeaders(true),
        body: JSON.stringify({ p_target_id: targetId })
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.message || 'Could not remove user.');
      }
      return true;
    }

    const users = readLocalUsers();
    const target = users.find(x => x.id === targetId);
    if (!target) throw new Error('User not found.');
    if (target.role === 'admin') throw new Error('Cannot remove the primary Admin account.');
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
    if (IS_CLOUD) {
      let url = CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/comments?select=*&order=created_at.asc';
      if (writingId) url += '&writing_id=eq.' + encodeURIComponent(writingId);
      const res = await fetch(url, { headers: cloudHeaders(Boolean(getSession())) });
      if (!res.ok) return [];
      return await res.json();
    }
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

    if (IS_CLOUD) {
      const res = await fetch(CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/comments', {
        method: 'POST',
        headers: Object.assign(cloudHeaders(true), { 'Prefer': 'return=representation' }),
        body: JSON.stringify(rec)
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.message || 'Could not post comment.');
      }
      const rows = await res.json();
      notifyNavSync();
      return Array.isArray(rows) && rows[0] ? rows[0] : rec;
    }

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

    if (IS_CLOUD) {
      const res = await fetch(CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/comments', {
        method: 'POST',
        headers: Object.assign(cloudHeaders(true), { 'Prefer': 'return=representation' }),
        body: JSON.stringify(rec)
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.message || 'Could not send reply.');
      }
      const rows = await res.json();
      notifyNavSync();
      return Array.isArray(rows) && rows[0] ? rows[0] : rec;
    }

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
    if (IS_CLOUD) {
      const all = await fetchComments();
      const myRootIds = new Set(
        all.filter(c => !c.parent_id && c.user_id === userId).map(c => c.id)
      );
      const unreadIds = all
        .filter(c => c.parent_id && myRootIds.has(c.root_id) && (c.author_role === 'admin' || c.author_role === 'moderator') && c.is_read_by_user === false)
        .map(c => c.id);
      for (const cid of unreadIds) {
        await fetch(CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/comments?id=eq.' + encodeURIComponent(cid), {
          method: 'PATCH',
          headers: cloudHeaders(true),
          body: JSON.stringify({ is_read_by_user: true })
        }).catch(() => {});
      }
      notifyNavSync();
      return;
    }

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
    if (IS_CLOUD) {
      const all = await fetchComments();
      const unreadIds = all
        .filter(c => c.author_role !== 'admin' && c.author_role !== 'moderator' && c.is_read_by_admin === false)
        .map(c => c.id);
      for (const cid of unreadIds) {
        await fetch(CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/comments?id=eq.' + encodeURIComponent(cid), {
          method: 'PATCH',
          headers: cloudHeaders(true),
          body: JSON.stringify({ is_read_by_admin: true })
        }).catch(() => {});
      }
      notifyNavSync();
      return unreadIds.length > 0;
    }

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

    if (IS_CLOUD) {
      const res = await fetch(
        CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/comments?id=eq.' + encodeURIComponent(commentId),
        { method: 'DELETE', headers: cloudHeaders(true) }
      );
      if (!res.ok) throw new Error('Could not delete comment.');
      notifyNavSync();
      return true;
    }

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
     CUSTOM CATEGORIES STORE (WRITINGS & BOOKS — LocalStorage + Cloudflare D1)
     ======================================================================== */
  const CUSTOM_CATS_KEY = 'duburi_categories_v73';
  const DEFAULT_WRITING_CATEGORIES = ['Reflections', 'Stories', 'Tazkiyah', 'Qalban Shaakirah', 'Parenting the Nafs', 'Ramadan', 'Guidance'];
  const DEFAULT_BOOK_CATEGORIES = ['Reflections', 'Tazkiyah', 'Short Stories', 'Study Guides', 'Islamic History', 'Manga & Art'];

  function readCustomCategories() {
    try {
      const raw = localStorage.getItem(CUSTOM_CATS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) || {};
        const w = Array.isArray(parsed.writing) && parsed.writing.length
          ? Array.from(new Set(parsed.writing.map(s => String(s || '').trim()).filter(Boolean)))
          : DEFAULT_WRITING_CATEGORIES.slice();
        const b = Array.isArray(parsed.book) && parsed.book.length
          ? Array.from(new Set(parsed.book.map(s => String(s || '').trim()).filter(Boolean)))
          : DEFAULT_BOOK_CATEGORIES.slice();
        return { writing: w, book: b };
      }
    } catch (_) {}
    const seeded = {
      writing: DEFAULT_WRITING_CATEGORIES.slice(),
      book: DEFAULT_BOOK_CATEGORIES.slice()
    };
    try { localStorage.setItem(CUSTOM_CATS_KEY, JSON.stringify(seeded)); } catch (_) {}
    return seeded;
  }

  function writeCustomCategories(store) {
    try { localStorage.setItem(CUSTOM_CATS_KEY, JSON.stringify(store)); } catch (_) {}
    window.dispatchEvent(new CustomEvent('duburi:categories-updated', { detail: store }));
  }

  async function syncCategoriesFromWorker() {
    try {
      const res = await fetch('/api/categories', { headers: { 'Accept': 'application/json' } });
      if (res.ok && (res.headers.get('Content-Type') || '').toLowerCase().includes('application/json')) {
        const data = await res.json();
        if (data && data.ok && Array.isArray(data.writing) && Array.isArray(data.book)) {
          const merged = {
            writing: data.writing.length ? data.writing : DEFAULT_WRITING_CATEGORIES.slice(),
            book: data.book.length ? data.book : DEFAULT_BOOK_CATEGORIES.slice()
          };
          writeCustomCategories(merged);
          return merged;
        }
      }
    } catch (_) {}
    return readCustomCategories();
  }

  async function addCustomCategory(kind, name) {
    const clean = String(name || '').trim().slice(0, 48);
    if (!clean) throw new Error('Please enter a category name.');
    const k = kind === 'book' ? 'book' : 'writing';
    const cur = readCustomCategories();
    if (cur[k].some(x => x.toLowerCase() === clean.toLowerCase())) {
      throw new Error('"' + clean + '" already exists.');
    }
    cur[k].push(clean);
    writeCustomCategories(cur);

    const tok = getWorkerApiTokenSafe();
    try {
      await fetch('/api/categories', {
        method: 'POST',
        credentials: 'include',
        headers: buildDuburiAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ kind: k, name: clean })
      }).catch(() => {});
    } catch (_) {}
    return cur;
  }

  async function removeCustomCategory(kind, name) {
    const k = kind === 'book' ? 'book' : 'writing';
    const cur = readCustomCategories();
    if (cur[k].length <= 1) {
      throw new Error('At least one category must remain.');
    }
    cur[k] = cur[k].filter(x => x !== name);
    writeCustomCategories(cur);

    const tok = getWorkerApiTokenSafe();
    try {
      await fetch('/api/categories?kind=' + encodeURIComponent(k) + '&name=' + encodeURIComponent(name), {
        method: 'DELETE',
        credentials: 'include',
        headers: buildDuburiAuthHeaders()
      }).catch(() => {});
    } catch (_) {}
    return cur;
  }

  function populateCategorySelectEl(selectEl, list, preferredValue) {
    if (!selectEl) return;
    const prev = preferredValue != null ? String(preferredValue) : selectEl.value;
    const items = Array.isArray(list) && list.length ? list.slice() : ['Reflections'];
    if (prev && !items.includes(prev)) items.push(prev);
    selectEl.innerHTML = items.map(c =>
      '<option value="' + escHtml(c) + '">' + escHtml(c) + '</option>'
    ).join('');
    if (prev && items.includes(prev)) selectEl.value = prev;
  }

  /* ========================================================================
     OPEN-ENDED QUIZ SUBMISSIONS STORE (LocalStorage + Cloudflare Worker D1)
     ======================================================================== */
  const QUIZ_SUBS_KEY = 'duburi_quiz_submissions_v63';

  function getWorkerApiTokenSafe() {
    try { return (localStorage.getItem('duburi_worker_admin_token') || '').trim(); } catch (_) { return ''; }
  }

  function readLocalQuizSubmissions() {
    try {
      const raw = localStorage.getItem(QUIZ_SUBS_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function writeLocalQuizSubmissions(list) {
    try { localStorage.setItem(QUIZ_SUBS_KEY, JSON.stringify(list)); } catch (_) {}
  }

  async function fetchQuizSubmissions() {
    const local = readLocalQuizSubmissions();
    const tok = getWorkerApiTokenSafe();
    try {
      const res = await fetch('/api/quiz-submissions', { credentials: 'include', headers: buildDuburiAuthHeaders({ 'Accept': 'application/json' }) });
      if (res.ok && (res.headers.get('Content-Type') || '').toLowerCase().includes('application/json')) {
        const data = await res.json();
        if (data && data.ok && Array.isArray(data.submissions)) {
          // Merge D1 + local cleanly by id so neither is ever lost
          const byId = {};
          data.submissions.forEach(s => { if (s && s.id) byId[s.id] = s; });
          local.forEach(s => { if (s && s.id && !byId[s.id]) byId[s.id] = s; });
          return Object.values(byId).sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
        }
      }
    } catch (_) {}
    return local.slice().sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
  }

  async function toggleQuizSubmissionReviewed(subId) {
    const list = readLocalQuizSubmissions();
    let nextVal = true;
    const item = list.find(x => x.id === subId);
    if (item) {
      item.is_reviewed = !item.is_reviewed;
      nextVal = item.is_reviewed;
      writeLocalQuizSubmissions(list);
    }
    const tok = getWorkerApiTokenSafe();
    try {
      await fetch('/api/quiz-submissions/' + encodeURIComponent(subId), {
        method: 'PATCH',
        credentials: 'include',
        headers: buildDuburiAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ is_reviewed: nextVal })
      }).catch(() => {});
    } catch (_) {}
    return nextVal;
  }

  async function deleteQuizSubmission(subId) {
    const list = readLocalQuizSubmissions().filter(x => x.id !== subId);
    writeLocalQuizSubmissions(list);
    const tok = getWorkerApiTokenSafe();
    try {
      await fetch('/api/quiz-submissions/' + encodeURIComponent(subId), {
        method: 'DELETE',
        credentials: 'include',
        headers: buildDuburiAuthHeaders()
      }).catch(() => {});
    } catch (_) {}
    return true;
  }

  /* ========================================================================
     BOOKMARKS / SAVED WRITINGS
     ======================================================================== */
  async function fetchSavedWritingIds() {
    const sess = getSession();
    if (!sess) return [];
    if (IS_CLOUD) {
      const res = await fetch(
        CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/bookmarks?user_id=eq.' + encodeURIComponent(sess.id) + '&select=writing_id',
        { headers: cloudHeaders(true) }
      );
      if (!res.ok) return [];
      const rows = await res.json();
      return Array.isArray(rows) ? rows.map(r => r.writing_id) : [];
    }
    const bm = readLocalBookmarks();
    return Array.isArray(bm[sess.id]) ? bm[sess.id] : [];
  }

  async function toggleBookmark(writing) {
    const sess = getSession();
    if (!sess) throw new Error('Sign in to save writings to your personal reading list.');

    if (IS_CLOUD) {
      const current = await fetchSavedWritingIds();
      const exists = current.includes(writing.id);
      if (exists) {
        await fetch(
          CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/bookmarks?user_id=eq.' + encodeURIComponent(sess.id) + '&writing_id=eq.' + encodeURIComponent(writing.id),
          { method: 'DELETE', headers: cloudHeaders(true) }
        );
        return false;
      }
      await fetch(CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/bookmarks', {
        method: 'POST',
        headers: cloudHeaders(true),
        body: JSON.stringify({
          id: 'bm-' + Date.now().toString(36),
          user_id: sess.id,
          writing_id: writing.id,
          writing_slug: writing.slug
        })
      });
      return true;
    }

    const bm = readLocalBookmarks();
    const arr = Array.isArray(bm[sess.id]) ? bm[sess.id] : [];
    const idx = arr.indexOf(writing.id);
    let saved = false;
    if (idx >= 0) {
      arr.splice(idx, 1);
      saved = false;
    } else {
      arr.unshift(writing.id);
      saved = true;
    }
    bm[sess.id] = arr;
    writeLocalBookmarks(bm);
    return saved;
  }

  /* ========================================================================
     WRITINGS DATA STORE (Local Storage OR Supabase Global Cloud)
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
      if (Array.isArray(arr)) {
        if (!localStorage.getItem('duburi_v49_hydrated')) {
          const defaultFeatIds = new Set(['w-surface-to-depth-01', 'w-lantern-keeper-story-01', 'w-qalban-shaakirah-01']);
          const hasAnyFeat = arr.some(x => x && typeof x.featured === 'boolean');
          let changed = false;
          arr.forEach(function (item) {
            if (!item) return;
            if (!hasAnyFeat && defaultFeatIds.has(item.id)) {
              item.featured = true;
              changed = true;
            }
            if (!item.author_id) {
              item.author_id = 'u-admin-primary';
              changed = true;
            }
          });
          if (changed) localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
          localStorage.setItem('duburi_v49_hydrated', '1');
        }
        return arr;
      }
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

  function cloudHeaders(withAuth) {
    const h = {
      'Content-Type': 'application/json',
      'apikey': CFG.SUPABASE_ANON_KEY
    };
    const sess = getSession();
    h['Authorization'] = 'Bearer ' + (withAuth && sess && sess.token ? sess.token : CFG.SUPABASE_ANON_KEY);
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

    // Cloudflare Worker D1 API first (shared globally across all visitors & devices!)
    try {
      const qs = includeDrafts ? '?includeDrafts=1' : '';
      const res = await fetch('/api/writings' + qs, {
        credentials: 'include',
        headers: buildDuburiAuthHeaders({ 'Accept': 'application/json' })
      });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        if (data && data.ok && Array.isArray(data.writings)) {
          if (includeDrafts && data.writings.length > 0) writeLocalWritings(data.writings);
          return data.writings;
        }
      }
    } catch (_) {}

    const all = readLocalWritings();
    all.sort((a, b) => String(b.published_at || '').localeCompare(String(a.published_at || '')));
    return includeDrafts ? all : all.filter(w => w.status === 'published');
  }

  async function saveWriting(payload) {
    const sess = getSession();
    if (!sess || !canWrite(sess.role)) throw new Error('Writer or Admin permission required to publish writings.');
    const isEdit = Boolean(payload.id);
    const id = payload.id || ('w-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6));
    const safeCover = (payload.cover_image && isSafeImageSrc(payload.cover_image)) ? payload.cover_image : '';
    const rawInline = (payload.inline_images && typeof payload.inline_images === 'object') ? payload.inline_images : {};
    const safeInline = {};
    Object.keys(rawInline).forEach(function (k) {
      if (isSafeImageSrc(rawInline[k])) safeInline[k] = rawInline[k];
    });

    const primaryLang = payload.primary_lang === 'bn' ? 'bn' : 'en';
    const altBodyRaw = String(payload.alt_body || '').trim();
    const hasAlt = altBodyRaw.length > 0;
    const altLang = hasAlt ? getOppositeLang(primaryLang) : '';
    const altTitleRaw = hasAlt ? String(payload.alt_title || '').trim() : '';
    let altExcerptRaw = hasAlt ? String(payload.alt_excerpt || '').trim() : '';

    const seriesNameRaw = String(payload.series_name || '').trim();
    const seriesSlugRaw = seriesNameRaw ? normalizeSeriesSlug(seriesNameRaw) : '';
    const rawPart = parseInt(payload.series_part, 10);
    const rawTotal = parseInt(payload.series_total, 10);
    const seriesPart = (seriesNameRaw && Number.isFinite(rawPart) && rawPart > 0) ? rawPart : null;
    const seriesTotal = (seriesNameRaw && Number.isFinite(rawTotal) && rawTotal > 0) ? rawTotal : null;

    const makeAutoExcerpt = function (txt) {
      const plain = String(txt || '')
        .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
        .replace(/\[color:[^\]]+\]|\[\/color\]/g, '')
        .replace(/==/g, '')
        .replace(/^(?:#+|\s*(?:[-*•]|\d+[.)])|>|::)\s*/gm, '')
        .replace(/\*\*/g, '')
        .replace(/\*/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      return plain.length > 155 ? plain.slice(0, 152).trim() + '…' : plain;
    };

    if (hasAlt && !altExcerptRaw) {
      altExcerptRaw = makeAutoExcerpt(altBodyRaw);
    }

    const record = {
      id: id,
      slug: payload.slug || makeSlug(payload.title),
      title: String(payload.title || '').trim(),
      bn_subtitle: String(payload.bn_subtitle || '').trim(),
      category: String(payload.category || 'Reflections').trim(),
      primary_lang: primaryLang,
      alt_lang: altLang,
      alt_title: altTitleRaw,
      alt_excerpt: altExcerptRaw,
      alt_body: altBodyRaw,
      series_name: seriesNameRaw,
      series_slug: seriesSlugRaw,
      series_part: seriesPart,
      series_total: seriesTotal,
      excerpt: String(payload.excerpt || '').trim(),
      body: String(payload.body || '').trim(),
      cover_image: safeCover,
      inline_images: safeInline,
      audio_url: payload.audio_url != null ? String(payload.audio_url).trim() : '',
      alt_audio_url: payload.alt_audio_url != null ? String(payload.alt_audio_url).trim() : '',
      formatting: sanitizeFormatting(payload.formatting),
      quiz: Array.isArray(payload.quiz) ? payload.quiz : [],
      featured: Boolean(payload.featured),
      access_level: payload.access_level === 'private' ? 'private' : 'members',
      allowed_users: normalizeAllowedUsers(payload.allowed_users),
      author_id: payload.author_id || sess.id || 'u-admin-primary',
      author_name: payload.author_name || sess.name || CFG.ADMIN_NAME || 'Duburi',
      author_email: payload.author_email || sess.email || CFG.ADMIN_EMAIL || 'admin@duburi.org',
      status: payload.status === 'draft' ? 'draft' : 'published',
      likes: Number.isFinite(Number(payload.likes)) ? Number(payload.likes) : 0,
      dislikes: Number.isFinite(Number(payload.dislikes)) ? Number(payload.dislikes) : 0,
      published_at: payload.published_at || todayIso()
    };

    if (!record.title || !record.body) {
      throw new Error('Title and writing content are required.');
    }
    if (!record.excerpt) {
      record.excerpt = makeAutoExcerpt(record.body);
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

    if (!getWorkerSessionToken() && sess) {
      await syncWorkerSession(sess);
    }
    let savedRecord = record;
    try {
      const endpoint = isEdit ? ('/api/writings/' + encodeURIComponent(id)) : '/api/writings';
      const res = await fetch(endpoint, {
        method: isEdit ? 'PUT' : 'POST',
        credentials: 'include',
        headers: buildDuburiAuthHeaders({ 'Content-Type': 'application/json', 'Accept': 'application/json' }),
        body: JSON.stringify(record)
      });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (ct.includes('application/json')) {
        const data = await res.json();
        if (res.ok && data && data.ok && data.writing) {
          savedRecord = data.writing;
        } else if (res.status === 401 || res.status === 403 || res.status === 503) {
          throw new Error((data && data.error) || 'You do not have permission to save writings.');
        } else if (!res.ok) {
          throw new Error((data && data.error) || 'Failed to save writing to D1.');
        }
      }
    } catch (err) {
      if (err && /permission|sign in|D1|blocked|required/i.test(err.message)) throw err;
    }

    const items = readLocalWritings();
    const idx = items.findIndex(w => w.id === savedRecord.id);
    if (idx >= 0) {
      items[idx] = savedRecord;
    } else {
      items.unshift(savedRecord);
    }
    writeLocalWritings(items);
    return savedRecord;
  }

  async function deleteWriting(id) {
    const sess = getSession();
    if (!sess || !canDeleteWritings(sess.role)) {
      throw new Error('Only Admin or Moderator can delete writings.');
    }
    if (IS_CLOUD) {
      const url = CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/writings?id=eq.' + encodeURIComponent(id);
      const res = await fetch(url, { method: 'DELETE', headers: cloudHeaders(true) });
      if (!res.ok) throw new Error('Could not delete writing.');
      return true;
    }
    if (!getWorkerSessionToken() && sess) {
      await syncWorkerSession(sess);
    }
    try {
      const res = await fetch('/api/writings/' + encodeURIComponent(id), {
        method: 'DELETE',
        credentials: 'include',
        headers: buildDuburiAuthHeaders({ 'Accept': 'application/json' })
      });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (ct.includes('application/json')) {
        const data = await res.json();
        if (!res.ok && (res.status === 401 || res.status === 403 || res.status === 503)) {
          throw new Error((data && data.error) || 'You do not have permission to delete this writing.');
        }
      }
    } catch (err) {
      if (err && /permission|sign in|blocked/i.test(err.message)) throw err;
    }
    const items = readLocalWritings().filter(w => w.id !== id);
    writeLocalWritings(items);
    return true;
  }

  /* ========================================================================
     SHARED BASIC WRITING TOOLBAR HELPER (Heading, Bold, Italic, Quote, Image)
     ======================================================================== */
  function attachBasicWritingToolbar(opts) {
    const toolbar = opts.toolbar;
    const textarea = opts.textarea;
    const fileInput = opts.inlineFileInput;
    const getInlineMap = opts.getInlineMap;
    const onChanged = opts.onChanged || function () {};
    if (!toolbar || !textarea) return;

    function transformSelectedLines(fn) {
      const val = textarea.value;
      const s = textarea.selectionStart || 0;
      const ePos = textarea.selectionEnd || 0;
      const lineStart = val.lastIndexOf('\n', s - 1) + 1;
      const nextNl = val.indexOf('\n', ePos);
      const lineEnd = nextNl === -1 ? val.length : nextNl;
      const block = val.slice(lineStart, lineEnd);
      const lines = block.split('\n');
      const updated = fn(lines).join('\n');
      textarea.value = val.slice(0, lineStart) + updated + val.slice(lineEnd);
      textarea.focus();
      textarea.setSelectionRange(lineStart, lineStart + updated.length);
      onChanged();
    }

    function insertFormat(kind) {
      const s = textarea.selectionStart || 0;
      const ePos = textarea.selectionEnd || 0;
      const sel = textarea.value.slice(s, ePos);

      if (kind === 'ul') {
        transformSelectedLines(function (lines) {
          const hasText = lines.some(l => l.trim().length > 0);
          if (!hasText) return ['- List item'];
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
        transformSelectedLines(function (lines) {
          const hasText = lines.some(l => l.trim().length > 0);
          if (!hasText) return ['1. First item'];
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
        transformSelectedLines(function (lines) {
          return lines.map(function (l) {
            if (!l.trim()) return l;
            const lead = (l.match(/^(\s*)/) || ['', ''])[1].replace(/\t/g, '  ');
            if (lead.length >= 6) return l;
            return '  ' + l;
          });
        });
        return;
      }

      if (kind === 'outdent') {
        transformSelectedLines(function (lines) {
          return lines.map(function (l) {
            if (l.startsWith('  ')) return l.slice(2);
            if (l.startsWith('\t')) return l.slice(1);
            if (l.startsWith(' ')) return l.slice(1);
            return l;
          });
        });
        return;
      }

      if (kind === 'takeaway') {
        if (!sel || !sel.trim()) {
          const wrapped = '==Important key takeaway sentence==';
          textarea.value = textarea.value.slice(0, s) + wrapped + textarea.value.slice(ePos);
          textarea.focus();
          textarea.setSelectionRange(s + 2, s + wrapped.length - 2);
          onChanged();
          return;
        }
        const leadWs = (sel.match(/^(\s*)/) || ['', ''])[1];
        const trailWs = (sel.match(/(\s*)$/) || ['', ''])[1];
        const core = sel.slice(leadWs.length, sel.length - trailWs.length);
        // Toggle off if already wrapped in ==...==
        if (core.startsWith('==') && core.endsWith('==') && core.length > 4) {
          const unwrapped = leadWs + core.slice(2, -2) + trailWs;
          textarea.value = textarea.value.slice(0, s) + unwrapped + textarea.value.slice(ePos);
        } else if (core.includes('\n')) {
          const wrappedMulti = core
            .split('\n')
            .map(function (ln) {
              const t = ln.trim();
              if (!t) return ln;
              const lws = (ln.match(/^(\s*)/) || ['', ''])[1];
              return lws + '==' + t.replace(/==/g, '') + '==';
            })
            .join('\n');
          textarea.value = textarea.value.slice(0, s) + leadWs + wrappedMulti + trailWs + textarea.value.slice(ePos);
        } else {
          const wrapped = leadWs + '==' + core.replace(/==/g, '') + '==' + trailWs;
          textarea.value = textarea.value.slice(0, s) + wrapped + textarea.value.slice(ePos);
        }
        textarea.focus();
        onChanged();
        return;
      }

      let ins = sel;
      if (kind === 'h2') ins = '\n\n## ' + (sel || 'Section Heading') + '\n\n';
      else if (kind === 'quote') ins = '\n\n> ' + (sel || 'A reflective thought worth pausing on.') + '\n\n';
      else if (kind === 'bold') ins = '**' + (sel || 'important phrase') + '**';
      else if (kind === 'italic') ins = '*' + (sel || 'emphasized word') + '*';
      textarea.value = textarea.value.slice(0, s) + ins + textarea.value.slice(ePos);
      textarea.focus();
      onChanged();
    }

    // Native Tab / Shift+Tab indentation when editing list lines
    textarea.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      const val = textarea.value;
      const s = textarea.selectionStart || 0;
      const lineStart = val.lastIndexOf('\n', s - 1) + 1;
      const nextNl = val.indexOf('\n', s);
      const curLine = val.slice(lineStart, nextNl === -1 ? val.length : nextNl);
      if (parseListLine(curLine)) {
        e.preventDefault();
        insertFormat(e.shiftKey ? 'outdent' : 'indent');
      }
    });

    function applyTextColor(colorVal) {
      const s = textarea.selectionStart || 0;
      const ePos = textarea.selectionEnd || 0;
      const sel = textarea.value.slice(s, ePos);
      if (!colorVal) {
        // Clear color tags from selection
        if (sel) {
          const stripped = sel.replace(/\[color:[^\]]+\]|\[\/color\]/g, '');
          textarea.value = textarea.value.slice(0, s) + stripped + textarea.value.slice(ePos);
          textarea.focus();
          textarea.setSelectionRange(s, s + stripped.length);
          onChanged();
        }
        return;
      }
      const cleanSel = sel ? sel.replace(/\[color:[^\]]+\]|\[\/color\]/g, '') : 'colored text';
      const wrapped = '[color:' + colorVal + ']' + cleanSel + '[/color]';
      textarea.value = textarea.value.slice(0, s) + wrapped + textarea.value.slice(ePos);
      textarea.focus();
      const innerStart = s + ('[color:' + colorVal + ']').length;
      textarea.setSelectionRange(innerStart, innerStart + cleanSel.length);
      onChanged();
    }

    const colorWrap = toolbar.querySelector('[data-color-wrap]');
    const colorToggleBtn = toolbar.querySelector('[data-color-toggle]');
    const colorPopover = toolbar.querySelector('[data-color-popover]');
    const closeColorPopover = function () {
      if (colorPopover) colorPopover.hidden = true;
      if (colorToggleBtn) colorToggleBtn.setAttribute('aria-expanded', 'false');
    };

    if (colorWrap && colorPopover) {
      document.addEventListener('click', function (ev) {
        if (!colorPopover.hidden && !colorWrap.contains(ev.target)) {
          closeColorPopover();
        }
      });
    }

    toolbar.addEventListener('click', function (e) {
      if (e.target.closest('[data-color-toggle]')) {
        e.stopPropagation();
        if (colorPopover) {
          const open = colorPopover.hidden;
          colorPopover.hidden = !open;
          if (colorToggleBtn) colorToggleBtn.setAttribute('aria-expanded', String(open));
        }
        return;
      }
      const swBtn = e.target.closest('[data-apply-color]');
      if (swBtn) {
        const col = swBtn.getAttribute('data-apply-color');
        if (colorToggleBtn) {
          const swStyle = swBtn.style.getPropertyValue('--sw');
          if (swStyle) colorToggleBtn.style.setProperty('--active-col', swStyle);
        }
        closeColorPopover();
        applyTextColor(col);
        return;
      }
      if (e.target.closest('[data-apply-custom-color]')) {
        const nativeIn = toolbar.querySelector('[data-custom-color]');
        const hex = nativeIn ? nativeIn.value : '#0D80A3';
        if (colorToggleBtn) colorToggleBtn.style.setProperty('--active-col', hex);
        closeColorPopover();
        applyTextColor(hex);
        return;
      }
      if (e.target.closest('[data-clear-color]')) {
        closeColorPopover();
        applyTextColor(null);
        return;
      }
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
        showToast('Uploading image to R2...');
        try {
          const slugHint =
            (document.getElementById('ed-slug')?.value) ||
            (document.getElementById('ed-title')?.value) ||
            (document.getElementById('qc-title')?.value) ||
            file.name.replace(/\.[^.]+$/, '') ||
            'writing';
          const up = await uploadWritingImageToR2(file, slugHint, 'writings');
          if (up.source === 'r2' && typeof opts.onUploaded === 'function') opts.onUploaded(up.url);
          const map = getInlineMap();
          const key = 'img-' + Date.now().toString(36).slice(-5);
          map[key] = up.url;
          const cleanCaption = String(file.name || '').replace(/\.(avif|webp|png|jpe?g)$/i, '').replace(/[-_]+/g, ' ').trim();
          const token = '\n\n![' + (cleanCaption || 'Illustration') + '](img:' + key + ')\n\n';
          const pos = textarea.selectionStart || textarea.value.length;
          textarea.value = textarea.value.slice(0, pos) + token + textarea.value.slice(pos);
          textarea.focus();
          onChanged();
          showToast(up.source === 'r2' ? ('Image uploaded to R2: ' + up.url) : 'Image inserted into writing.');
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

    try {
      const res = await fetch('/api/writings/' + encodeURIComponent(writingId) + '/react', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ likeDelta: likeDelta, dislikeDelta: dislikeDelta })
      });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        if (data && data.ok) {
          return { likes: Number(data.likes) || 0, dislikes: Number(data.dislikes) || 0, state: next };
        }
      }
    } catch (_) {}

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

  const ICON_LIKE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10v11"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>';
  const ICON_DISLIKE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 14V3"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"/></svg>';

  function reactionButtonsHtml(w) {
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
      '</div>'
    );
  }

  function bindReactionClicks(root) {
    if (!root || root._reactBound) return;
    root._reactBound = true;
    root.addEventListener('click', async function (e) {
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
     SHARED EDITORIAL WRITING CARD (Title First -> Clean Image Below)
     ======================================================================== */
  const ICON_CAL_META = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';
  const ICON_CLK_META = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>';
  const ICON_HEART_FAV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19.5 12.57 12 20l-7.5-7.43A5.25 5.25 0 0 1 12 5.3a5.25 5.25 0 0 1 7.5 7.27Z"/></svg>';

  function bindFavoriteCardClicks(root, getWritingsList) {
    if (!root || root._favCardBound) return;
    root._favCardBound = true;
    root.addEventListener('click', async function (e) {
      const btn = e.target.closest('[data-fav-id]');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      const wid = btn.getAttribute('data-fav-id');
      if (!getSession()) {
        showToast('Sign in to add writings to your Favorites dashboard.');
        const curPage = (window.location.pathname.split('/').pop() || 'writings.html') + (window.location.search || '');
        window.location.href = 'account.html?redirect=' + encodeURIComponent(curPage);
        return;
      }
      const list = typeof getWritingsList === 'function' ? (getWritingsList() || []) : [];
      const writing = list.find(x => x && x.id === wid);
      if (!writing) return;
      btn.disabled = true;
      try {
        const nowSaved = await toggleBookmark(writing);
        document.querySelectorAll('[data-fav-id="' + wid + '"]').forEach(function (el) {
          el.classList.toggle('is-favorited', nowSaved);
          el.setAttribute('aria-pressed', String(nowSaved));
          el.setAttribute('aria-label', nowSaved ? 'Remove from favorites' : 'Add to favorites');
          el.setAttribute('title', nowSaved ? 'Saved in Favorites' : 'Add to Favorites');
        });
        showToast(nowSaved ? 'Added to Favorites in your Dashboard.' : 'Removed from Favorites.');
      } catch (err) {
        showToast(err.message || 'Could not update Favorites.', true);
      } finally {
        btn.disabled = false;
      }
    });
  }

  function formatShortDate(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso);
      if (isNaN(d.getTime())) return iso;
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch (_) {
      return iso;
    }
  }

  function writingCardHtml(w, staffMode, allWritings, savedIds) {
    const href = 'writing.html?slug=' + encodeURIComponent(w.slug);
    const prog = getWritingProgress(w.slug);
    const cardSess = getSession();
    const isPriv = isPrivateItem(w);
    const readLinkText = (isPriv && !cardSess)
      ? 'Sign In &rarr;'
      : (prog ? ('Continue (' + prog.percent + '%) &rarr;') : 'Read &rarr;');
    const coverSrc = getCoverSrc(w);
    const sInfo = getSeriesInfo(w, allWritings || [w]);
    const isBi = hasBilingualVersion(w);
    const isPrimaryBn = getPrimaryLang(w) === 'bn';
    const isFav = Array.isArray(savedIds) && savedIds.includes(w.id);
    const auth = resolveWritingAuthor(w);

    const EDIT_ICON_SVG =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M12 20h9"/>' +
        '<path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>' +
      '</svg>';

    // Top-left: ONLY one subtle frosted-glass badge (EN • বাংলা, or Private lock)
    const leftGlassBadgeHtml = isBi
      ? '<span class="wc-nm-lang-badge" title="Available in both English and বাংলা">EN &bull; বাংলা</span>'
      : (isPriv ? '<span class="wc-nm-lang-badge" title="Private writing">&#128274; Private</span>' : '');

    // Top-right: small frosted-glass Edit icon button when Admin/Staff is logged in
    const rightEditBtnHtml = staffMode
      ? '<a href="admin.html?edit=' + encodeURIComponent(w.id) + '" class="wc-nm-edit-btn" aria-label="Edit ' + escHtml(w.title) + '" title="Edit writing">' + EDIT_ICON_SVG + '</a>'
      : '';

    // Muted slate uppercase series/category eyebrow below the artwork
    const eyebrowHtml = sInfo
      ? '<button type="button" class="wc-nm-eyebrow wc-nm-eyebrow--btn" data-filter-series="' + escHtml(sInfo.slug) + '" title="Filter series: ' + escHtml(sInfo.name) + '">' +
          escHtml(sInfo.name) + ' &middot; ' + escHtml(sInfo.labelEn) +
        '</button>'
      : '<span class="wc-nm-eyebrow">' + escHtml(w.category || 'Writing') + '</span>';

    return (
      '<article class="writing-card writing-card--editorial writing-card--nm' + (isPrimaryBn ? ' is-lang-bn' : '') + '" data-category="' + escHtml(w.category) + '">' +
        '<div class="wc-nm-media">' +
          '<a href="' + href + '" class="wc-nm-media__link" aria-label="Read ' + escHtml(w.title) + '">' +
            '<img src="' + coverSrc + '" width="1280" height="800" loading="lazy" decoding="async" alt="' + escHtml(w.title) + '">' +
          '</a>' +
          leftGlassBadgeHtml +
          rightEditBtnHtml +
        '</div>' +
        '<div class="wc-nm-body">' +
          eyebrowHtml +
          '<a href="' + href + '" class="wc-nm-title-link">' +
            '<h3 class="writing-card__title wc-nm-title">' + escHtml(w.title) + '</h3>' +
            (w.bn_subtitle ? '<p class="writing-card__bn wc-nm-bn">' + escHtml(w.bn_subtitle) + '</p>' : '') +
          '</a>' +
          '<p class="writing-card__desc wc-nm-excerpt">' + escHtml(w.excerpt) + '</p>' +
          (prog ? '<div class="writing-card__resume-bar wc-nm-prog" aria-label="Reading progress ' + prog.percent + '%"><span style="width:' + prog.percent + '%"></span></div>' : '') +
          '<div class="wc-nm-footer">' +
            '<div class="wc-nm-meta">' +
              '<span>' + escHtml(auth.name) + '</span>' +
              '<span class="wc-nm-dot" aria-hidden="true">&middot;</span>' +
              '<time datetime="' + escHtml(w.published_at) + '">' + escHtml(formatShortDate(w.published_at)) + '</time>' +
              '<span class="wc-nm-dot" aria-hidden="true">&middot;</span>' +
              '<span>' + escHtml(calcReadTime(w.body)) + '</span>' +
            '</div>' +
            '<div class="wc-nm-actions">' +
              '<a href="' + href + '" class="wc-nm-read-link">' + readLinkText + '</a>' +
              '<button type="button" class="wc-fav-btn wc-nm-heart' + (isFav ? ' is-favorited' : '') + '" data-fav-id="' + escHtml(w.id) + '" aria-pressed="' + isFav + '" aria-label="' + (isFav ? 'Remove from favorites' : 'Save writing') + '" title="' + (isFav ? 'Saved' : 'Save writing') + '">' +
                ICON_HEART_FAV +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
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

  /* ========================================================================
     PAGE 1: WRITINGS FEED PAGE (writings.html)
     ======================================================================== */
  async function initWritingsPage() {
    const grid = document.getElementById('writings-grid');
    if (!grid) return;

    const filterHost = document.getElementById('writings-filters');
    const countEl = document.getElementById('writings-count');
    const composerSec = document.getElementById('admin-quick-composer');
    const sess = getSession();
    const staffLogged = Boolean(sess && canWrite(sess.role));

    if (composerSec) {
      if (staffLogged) {
        composerSec.hidden = false;
        const nameEl = composerSec.querySelector('[data-admin-name]');
        if (nameEl) nameEl.textContent = sess.name || CFG.ADMIN_NAME || 'Duburi';
        const roleEl = composerSec.querySelector('.quick-composer__role');
        if (roleEl) roleEl.textContent = '● ' + getRoleLabel(sess.role) + ' Signed In';

        const triggerBtn = document.getElementById('qc-open-btn');
        const formWrap = document.getElementById('qc-form-wrap');
        const cancelBtn = document.getElementById('qc-cancel-btn');
        const form = document.getElementById('qc-form');
        const signOutBtn = document.getElementById('qc-signout-btn');
        const qcCatSel = document.getElementById('qc-category');
        if (qcCatSel) {
          populateCategorySelectEl(qcCatSel, readCustomCategories().writing, qcCatSel.value);
          syncCategoriesFromWorker().then(c => populateCategorySelectEl(qcCatSel, c.writing, qcCatSel.value));
          window.addEventListener('duburi:categories-updated', () => populateCategorySelectEl(qcCatSel, readCustomCategories().writing, qcCatSel.value));
        }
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
            showToast('Uploading cover image to R2...');
            try {
              const prevQcCover = qcCoverData;
              const slugHint = document.getElementById('qc-title')?.value || f.name.replace(/\.[^.]+$/, '') || 'writing';
              const up = await uploadWritingImageToR2(f, slugHint, 'writings');
              if (prevQcCover && prevQcCover !== up.url && isR2MediaUrl(prevQcCover)) {
                deleteR2MediaUrls([prevQcCover]);
              }
              qcCoverData = up.url;
              if (qcCoverStatus) qcCoverStatus.textContent = up.source === 'r2' ? ('Uploaded to R2: ' + up.url) : ('Attached: ' + f.name);
              if (qcCoverReset) qcCoverReset.hidden = false;
              showToast(up.source === 'r2' ? ('Cover uploaded to R2: ' + up.url) : ('Cover image ready (' + f.name + ').'));
            } catch (err) {
              qcCoverInput.value = '';
              showToast(err.message, true);
            }
          });
        }

        if (qcCoverReset) qcCoverReset.addEventListener('click', resetQcMedia);

        const qcBodyEl = document.getElementById('qc-body');
        const qcStatsEl = document.getElementById('qc-word-stats');
        const updateQcStats = function () {
          if (qcStatsEl && qcBodyEl) qcStatsEl.innerHTML = renderWordStatsHtml(qcBodyEl.value);
        };
        if (qcBodyEl) qcBodyEl.addEventListener('input', updateQcStats);
        updateQcStats();

        attachBasicWritingToolbar({
          toolbar: document.getElementById('qc-toolbar'),
          textarea: qcBodyEl,
          inlineFileInput: document.getElementById('qc-inline-img-file'),
          getInlineMap: function () { return qcInlineMap; },
          onChanged: updateQcStats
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
                primary_lang: document.getElementById('qc-primary-lang')?.value || 'en',
                alt_title: document.getElementById('qc-alt-title')?.value || '',
                alt_excerpt: document.getElementById('qc-alt-excerpt')?.value || '',
                alt_body: document.getElementById('qc-alt-body')?.value || '',
                series_name: document.getElementById('qc-series-name')?.value || '',
                series_part: document.getElementById('qc-series-part')?.value || '',
                series_total: document.getElementById('qc-series-total')?.value || '',
                excerpt: document.getElementById('qc-excerpt').value,
                body: document.getElementById('qc-body').value,
                cover_image: qcCoverData,
                inline_images: qcInlineMap,
                status: submitStatus
              });
              form.reset();
              resetQcMedia();
              setOpen(false);
              showToast(saved.status === 'draft' ? 'Saved as draft.' : 'Published to Writings!');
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

    const urlPrm = new URLSearchParams(window.location.search);
    let currentFilter = 'all';
    let currentSeries = urlPrm.get('series') || '';
    let writings = [];
    let savedWritingIds = [];
    const seriesStrip = document.getElementById('writings-series-strip');

    function populateQcSeriesList() {
      const dl = document.getElementById('qc-series-datalist');
      if (!dl) return;
      const summaries = getAllSeriesSummaries(writings);
      dl.innerHTML = summaries.map(s => '<option value="' + escHtml(s.name) + '"></option>').join('');
    }

    let seriesSearchQuery = '';
    let followedSeriesSet = new Set(getSession() ? readCachedFollowedSeries(getSession().email) : []);

    function renderSeriesPillsOnly(summaries) {
      const cardsEl = seriesStrip ? seriesStrip.querySelector('#writings-series-cards') : null;
      if (!cardsEl) return;
      const q = String(seriesSearchQuery || '').trim().toLowerCase();
      const filtered = q
        ? summaries.filter(function (s) {
            return String(s.name || '').toLowerCase().includes(q) || String(s.slug || '').toLowerCase().includes(q);
          })
        : summaries;
      if (!filtered.length) {
        cardsEl.innerHTML = '<span class="series-strip__empty">No series match &ldquo;' + escHtml(seriesSearchQuery.trim()) + '&rdquo;.</span>';
        return;
      }
      cardsEl.innerHTML = filtered.map(function (s) {
        const active = currentSeries === s.slug;
        const following = followedSeriesSet.has(s.slug);
        return (
          '<div class="series-pill-item' + (active ? ' is-active' : '') + '" role="listitem">' +
            '<button type="button" class="series-card-pill' + (active ? ' is-active' : '') + '" data-select-series="' + escHtml(s.slug) + '">' +
              '<span class="series-card-pill__title">' + escHtml(s.name) + '</span>' +
              '<span class="series-card-pill__meta">' + s.parts.length + (s.parts.length === 1 ? ' Part' : ' Parts') + '</span>' +
            '</button>' +
            '<button type="button" class="series-follow-btn series-follow-btn--compact' + (following ? ' is-following' : '') + '" data-follow-series="' + escHtml(s.slug) + '" data-series-name="' + escHtml(s.name) + '" aria-pressed="' + following + '" title="' + (following ? ('Following ' + escHtml(s.name)) : ('Follow ' + escHtml(s.name) + ' for new parts')) + '">' +
              (following ? 'Following &#10003;' : '+ Follow') +
            '</button>' +
          '</div>'
        );
      }).join('');
    }

    function renderSeriesStrip() {
      if (!seriesStrip) return;
      const summaries = getAllSeriesSummaries(writings);
      if (!summaries.length) {
        seriesStrip.hidden = true;
        return;
      }
      seriesStrip.hidden = false;
      const existingInput = seriesStrip.querySelector('#writings-series-search');
      if (!existingInput) {
        seriesStrip.innerHTML =
          '<div class="series-strip__head">' +
            '<div class="series-strip__head-left">' +
              '<span class="series-strip__label">Multi-Part Series</span>' +
              '<span id="writings-series-total" class="series-strip__count"></span>' +
              '<button type="button" id="writings-series-clear" class="series-strip__clear" data-clear-series hidden>Show All Writings &times;</button>' +
            '</div>' +
            '<div class="series-search-wrap">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
              '<input id="writings-series-search" type="search" class="series-search-input" placeholder="Search series..." autocomplete="off" aria-label="Search multi-part series">' +
            '</div>' +
          '</div>' +
          '<div id="writings-series-cards" class="series-strip__cards" role="list"></div>';
      }
      const totalEl = seriesStrip.querySelector('#writings-series-total');
      if (totalEl) totalEl.textContent = summaries.length + ' series';
      const clrBtn = seriesStrip.querySelector('#writings-series-clear');
      if (clrBtn) clrBtn.hidden = !currentSeries;
      const srchIn = seriesStrip.querySelector('#writings-series-search');
      if (srchIn && srchIn.value !== seriesSearchQuery) srchIn.value = seriesSearchQuery;
      let activeBar = seriesStrip.querySelector('#writings-active-series-bar');
      if (!activeBar) {
        activeBar = document.createElement('div');
        activeBar.id = 'writings-active-series-bar';
        activeBar.className = 'series-active-follow-bar';
        activeBar.hidden = true;
        seriesStrip.appendChild(activeBar);
      }
      const activeSum = currentSeries ? summaries.find(function (x) { return x.slug === currentSeries; }) : null;
      if (activeSum) {
        const isFol = followedSeriesSet.has(activeSum.slug);
        activeBar.hidden = false;
        activeBar.innerHTML =
          '<span class="series-active-follow-bar__text"><strong>' + escHtml(activeSum.name) + '</strong> &middot; Get notified when the next part releases.</span>' +
          '<button type="button" class="series-follow-btn' + (isFol ? ' is-following' : '') + '" data-follow-series="' + escHtml(activeSum.slug) + '" data-series-name="' + escHtml(activeSum.name) + '" aria-pressed="' + isFol + '">' +
            renderFollowBtnInner(isFol, false) +
          '</button>';
      } else {
        activeBar.hidden = true;
      }
      renderSeriesPillsOnly(summaries);
    }

    function renderGrid() {
      let list = writings.slice();
      if (currentSeries) {
        list = list
          .filter(w => w.series_name && (w.series_slug || normalizeSeriesSlug(w.series_name)) === currentSeries)
          .sort(function (a, b) {
            const pa = Number(a.series_part) || 9999;
            const pb = Number(b.series_part) || 9999;
            if (pa !== pb) return pa - pb;
            return String(a.published_at || '').localeCompare(String(b.published_at || ''));
          });
      } else if (currentFilter !== 'all') {
        list = list.filter(w => w.category === currentFilter);
      }

      if (countEl) {
        countEl.textContent = currentSeries
          ? ('Series · ' + list.length + (list.length === 1 ? ' part' : ' parts'))
          : (list.length + (list.length === 1 ? ' writing' : ' writings'));
      }

      if (!list.length) {
        grid.innerHTML = '<div class="empty-sanctuary"><p>No writings in this view yet.</p></div>';
        return;
      }
      grid.innerHTML = list.map(w => writingCardHtml(w, staffLogged, writings, savedWritingIds)).join('');
    }

    function renderFilters() {
      if (!filterHost) return;
      const customWCats = readCustomCategories().writing.filter(c => !DEFAULT_WRITING_CATEGORIES.includes(c));
      const cats = Array.from(new Set(writings.map(w => w.category).filter(Boolean).concat(customWCats)));
      const btns = ['<button type="button" class="topic-word' + (!currentSeries && currentFilter === 'all' ? ' is-active' : '') + '" data-wcat="all">All</button>']
        .concat(cats.map(c =>
          '<button type="button" class="topic-word' + (!currentSeries && currentFilter === c ? ' is-active' : '') + '" data-wcat="' + escHtml(c) + '">' + escHtml(c) + '</button>'
        ));
      filterHost.innerHTML = btns.join('');
    }

    if (filterHost) {
      filterHost.addEventListener('click', function (e) {
        const pill = e.target.closest('[data-wcat]');
        if (!pill) return;
        currentSeries = '';
        currentFilter = pill.getAttribute('data-wcat') || 'all';
        renderFilters();
        renderSeriesStrip();
        renderGrid();
      });
    }

    if (seriesStrip) {
      seriesStrip.addEventListener('input', function (e) {
        const inp = e.target.closest('#writings-series-search');
        if (!inp) return;
        seriesSearchQuery = inp.value || '';
        renderSeriesPillsOnly(getAllSeriesSummaries(writings));
      });
      seriesStrip.addEventListener('click', async function (e) {
        const folBtn = e.target.closest('[data-follow-series]');
        if (folBtn) {
          e.preventDefault();
          e.stopPropagation();
          const sSlug = folBtn.getAttribute('data-follow-series') || '';
          const sName = folBtn.getAttribute('data-series-name') || sSlug;
          folBtn.disabled = true;
          try {
            const nowFollowing = await toggleFollowSeries(sSlug, sName);
            if (nowFollowing === true) {
              followedSeriesSet.add(sSlug);
              showToast('Following "' + sName + '" — you\'ll be notified when the next part releases!');
            } else if (nowFollowing === false) {
              followedSeriesSet.delete(sSlug);
              showToast('Unfollowed "' + sName + '".');
            }
            renderSeriesStrip();
          } catch (err) {
            showToast(err.message || 'Could not update follow status.', true);
            folBtn.disabled = false;
          }
          return;
        }
        if (e.target.closest('[data-clear-series]')) {
          currentSeries = '';
          renderFilters();
          renderSeriesStrip();
          renderGrid();
          return;
        }
        const btn = e.target.closest('[data-select-series]');
        if (!btn) return;
        const slug = btn.getAttribute('data-select-series') || '';
        currentSeries = currentSeries === slug ? '' : slug;
        renderFilters();
        renderSeriesStrip();
        renderGrid();
      });
    }

    grid.addEventListener('click', function (e) {
      const sBtn = e.target.closest('[data-filter-series]');
      if (!sBtn) return;
      currentSeries = sBtn.getAttribute('data-filter-series') || '';
      renderFilters();
      renderSeriesStrip();
      renderGrid();
      if (seriesStrip) seriesStrip.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    async function loadAndRender() {
      try {
        const [wRes, sRes, fRes] = await Promise.all([
          fetchWritings(false),
          getSession() ? fetchSavedWritingIds() : Promise.resolve([]),
          getSession() ? fetchFollowedSeries() : Promise.resolve([])
        ]);
        writings = (wRes || []).filter(w => canSeeWritingPreview(w, getSession()));
        savedWritingIds = sRes;
        followedSeriesSet = new Set(fRes || []);
        populateQcSeriesList();
        renderFilters();
        renderSeriesStrip();
        renderGrid();
      } catch (err) {
        grid.innerHTML = '<div class="empty-sanctuary"><p>' + escHtml(err.message) + '</p></div>';
      }
    }

    bindFavoriteCardClicks(grid, function () { return writings; });
    await loadAndRender();
  }

  /* ========================================================================
     PAGE 2: SINGLE WRITING READER PAGE (writing.html?slug=...)
     - Warm paper + Lora/Literata + Light/Dark + A-/A+ + Continue Reading
     - Bookmark / Save button for signed-in users
     - Full Comments Section with Strict Admin-Only Reply Rules!
     ======================================================================== */
  async function initReaderPage() {
    const shell = document.getElementById('writing-reader-shell');
    if (!shell) return;

    const params = new URLSearchParams(window.location.search);
    const reqSlug = params.get('slug') || '';
    const reqId = params.get('id') || '';
    const sess = getSession();
    const staffLogged = Boolean(sess && canWrite(sess.role));

    const prefs = getReaderPrefs();
    const SIZE_STEPS = ['sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl'];
    const SIZE_LABELS = {
      'sm': '90%',
      'md': '100%',
      'lg': '110%',
      'xl': '125%',
      '2xl': '145%',
      '3xl': '170%',
      '4xl': '195%',
      '5xl': '220%',
      '6xl': '245%'
    };

    function applyReaderPrefs() {
      document.body.classList.toggle('reader-theme-offwhite', prefs.theme === 'offwhite');
      document.body.classList.toggle('reader-theme-dark', prefs.theme === 'dark');
      document.body.classList.toggle('reader-theme-white', prefs.theme === 'white');
      document.body.setAttribute('data-reader-size', prefs.size);
      const themeBtn = document.getElementById('reader-theme-toggle');
      if (themeBtn) {
        const meta = prefs.theme === 'dark'
          ? { swatch: 'dark',     label: 'Dark',      title: 'Theme: Dark (Tap for Off-White)' }
          : (prefs.theme === 'white'
            ? { swatch: 'white',    label: 'White',     title: 'Theme: Pure White (Tap for Dark)' }
            : (prefs.theme === 'offwhite'
              ? { swatch: 'offwhite', label: 'Off-White', title: 'Theme: Off-White (Tap for Warm Paper)' }
              : { swatch: 'paper',    label: 'Paper',     title: 'Theme: Warm Paper (Tap for Pure White)' }));
        themeBtn.setAttribute('aria-pressed', String(prefs.theme !== 'light'));
        themeBtn.setAttribute('title', meta.title);
        const modeSvg = prefs.theme === 'dark'
          ? '<svg class="rf-mode-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.2M12 19.8V22M4.93 4.93l1.56 1.56M17.51 17.51l1.56 1.56M2 12h2.2M19.8 12H22M4.93 19.07l1.56-1.56M17.51 6.49l1.56-1.56"/></svg>'
          : '<svg class="rf-mode-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
        themeBtn.innerHTML =
          '<span class="rf-mode-ic" aria-hidden="true">' + modeSvg + '</span>' +
          '<span class="rf-btn-label">' + meta.label + '</span>';
      }
      document.querySelectorAll('[data-pick-writing-theme]').forEach(function (opt) {
        const on = opt.getAttribute('data-pick-writing-theme') === prefs.theme;
        opt.classList.toggle('is-active', on);
        opt.setAttribute('aria-checked', String(on));
      });
      const decBtn = document.getElementById('reader-size-dec');
      const incBtn = document.getElementById('reader-size-inc');
      const valBtn = document.getElementById('reader-size-val');
      const idx = SIZE_STEPS.indexOf(prefs.size);
      if (decBtn) decBtn.disabled = idx <= 0;
      if (incBtn) incBtn.disabled = idx >= SIZE_STEPS.length - 1;
      if (valBtn) {
        valBtn.textContent = SIZE_LABELS[prefs.size] || '100%';
        valBtn.classList.toggle('is-custom', prefs.size !== 'md');
        valBtn.setAttribute('title', prefs.size === 'md' ? 'Default text size' : 'Tap to reset text size to 100%');
      }
    }

    applyReaderPrefs();

    const all = await fetchWritings(staffLogged);
    let writing = all.find(w => (reqSlug && w.slug === reqSlug) || (reqId && w.id === reqId));
    if (!writing && all.length) writing = all[0];

    if (!writing) {
      shell.innerHTML = '<div class="empty-sanctuary"><h1>Writing not found</h1><p>This piece may have been moved or unpublished.</p><a href="writings.html" class="btn btn--coral" style="margin-top:1.25rem;">Return to Writings &rarr;</a></div>';
      return;
    }

    const accessCheck = checkWritingReadAccess(writing, sess);
    if (!accessCheck.allowed) {
      const gateReturn = 'writing.html?slug=' + encodeURIComponent(writing.slug);
      const signInHref = 'account.html?redirect=' + encodeURIComponent(gateReturn);
      const signUpHref = 'account.html?tab=signup&redirect=' + encodeURIComponent(gateReturn);
      const coverSrcGate = getCoverSrc(writing);
      const authGateInfo = resolveWritingAuthor(writing);
      document.title = writing.title + ' — Duburi';

      if (accessCheck.reason === 'private_restricted') {
        shell.innerHTML =
          '<div class="reader-topbar">' +
            '<a href="writings.html" class="reader-back">&larr; Back to Writings</a>' +
          '</div>' +
          '<div class="reader-access-gate reader-access-gate--private">' +
            '<div class="reader-access-gate__icon" aria-hidden="true">&#128274;</div>' +
            '<span class="reader-access-gate__kicker">Private Edition &middot; Restricted Access</span>' +
            '<h1 class="reader-access-gate__title">This writing is private.</h1>' +
            '<p class="reader-access-gate__desc">This piece has been shared privately with selected Duburi readers only. Your signed-in account (<strong>' + escHtml(sess.email) + '</strong>) does not currently have access to view it.</p>' +
            '<div class="reader-access-gate__actions">' +
              '<a href="writings.html" class="btn btn--ocean">&larr; Browse Available Writings</a>' +
              '<a href="account.html" class="btn btn--ghost-ocean">Open My Dashboard</a>' +
            '</div>' +
          '</div>';
        return;
      }

      if (isPrivateItem(writing)) {
        shell.innerHTML =
          '<div class="reader-topbar">' +
            '<a href="writings.html" class="reader-back">&larr; Back to Writings</a>' +
          '</div>' +
          '<div class="reader-access-gate reader-access-gate--private">' +
            '<div class="reader-access-gate__icon" aria-hidden="true">&#128274;</div>' +
            '<span class="reader-access-gate__kicker">Private Writing &middot; Account Required</span>' +
            '<h1 class="reader-access-gate__title">Sign in to check access.</h1>' +
            '<p class="reader-access-gate__desc">This writing is restricted to invited members. Sign in with your authorized Duburi account to read it.</p>' +
            '<div class="reader-access-gate__actions">' +
              '<a href="' + signInHref + '" class="btn btn--coral">Sign In &rarr;</a>' +
              '<a href="' + signUpHref + '" class="btn btn--ocean">Create Free Account</a>' +
            '</div>' +
          '</div>';
        return;
      }

      shell.innerHTML =
        '<div class="reader-topbar">' +
          '<a href="writings.html" class="reader-back">&larr; Back to Writings</a>' +
        '</div>' +
        '<article class="reader-preview-locked">' +
          '<div class="reader-meta-row">' +
            '<span class="writing-card__topic">' + escHtml(writing.category) + '</span>' +
            '<span>&middot;</span>' +
            '<time datetime="' + escHtml(writing.published_at) + '">' + escHtml(formatDate(writing.published_at)) + '</time>' +
            '<span>&middot;</span>' +
            '<span>' + escHtml(calcReadTime(writing.body)) + '</span>' +
          '</div>' +
          '<h1 class="reader-title">' + escHtml(writing.title) + '</h1>' +
          (writing.bn_subtitle ? '<p class="reader-bn">' + escHtml(writing.bn_subtitle) + '</p>' : '') +
          '<div class="reader-preview-byline">By <strong>' + escHtml(authGateInfo.name) + '</strong></div>' +
          '<figure class="reader-cover reader-cover--preview">' +
            '<img src="' + escHtml(coverSrcGate) + '" alt="' + escHtml(writing.title) + '">' +
          '</figure>' +
          (writing.excerpt ? '<p class="reader-preview-excerpt">' + escHtml(writing.excerpt) + '</p>' : '') +
          '<div class="reader-access-gate">' +
            '<div class="reader-access-gate__icon" aria-hidden="true">&#128274;</div>' +
            '<span class="reader-access-gate__kicker">Sign In Required</span>' +
            '<h2 class="reader-access-gate__title">Create an account or sign in to read the full writing.</h2>' +
            '<p class="reader-access-gate__desc">You are viewing the preview. Sign in to unlock full writings, physical 3D books, saved bookmarks, and reflection quizzes &mdash; free for all Duburi readers.</p>' +
            '<div class="reader-access-gate__actions">' +
              '<a href="' + signInHref + '" class="btn btn--coral">Sign In to Read &rarr;</a>' +
              '<a href="' + signUpHref + '" class="btn btn--ocean">Create Free Account</a>' +
            '</div>' +
          '</div>' +
        '</article>';
      return;
    }

    const reqLangParam = params.get('lang') || '';
    const hasAltLang = hasBilingualVersion(writing);
    const primLang = getPrimaryLang(writing);
    let activeLang = primLang;
    if (hasAltLang) {
      if (reqLangParam === 'en' || reqLangParam === 'bn') activeLang = reqLangParam;
      else if (prefs.lang === 'en' || prefs.lang === 'bn') activeLang = prefs.lang;
    }

    const seriesInfo = getSeriesInfo(writing, all);
    const savedProg = getWritingProgress(writing.slug);
    const coverSrc = getCoverSrc(writing);
    const savedIds = sess ? await fetchSavedWritingIds() : [];
    let isSaved = savedIds.includes(writing.id);
    const returnUrl = 'writing.html?slug=' + encodeURIComponent(writing.slug);

    function partHref(targetWriting) {
      let h = 'writing.html?slug=' + encodeURIComponent(targetWriting.slug);
      if (hasBilingualVersion(targetWriting) && activeLang) h += '&lang=' + encodeURIComponent(activeLang);
      return h;
    }

    let isFollowingSeries = Boolean(
      seriesInfo && sess && sess.email && readCachedFollowedSeries(sess.email).includes(seriesInfo.slug)
    );
    function syncReaderFollowButtons() {
      const isBnNow = activeLang === 'bn';
      shell.querySelectorAll('[data-follow-series]').forEach(function (btn) {
        btn.classList.toggle('is-following', isFollowingSeries);
        btn.setAttribute('aria-pressed', String(isFollowingSeries));
        btn.innerHTML = renderFollowBtnInner(isFollowingSeries, isBnNow);
      });
    }
    if (seriesInfo && sess && sess.email) {
      fetchFollowedSeries().then(function (list) {
        isFollowingSeries = Array.isArray(list) && list.includes(seriesInfo.slug);
        syncReaderFollowButtons();
      }).catch(function () {});
    }

    function buildSeriesTopHtml() {
      if (!seriesInfo) return '';
      const isBnView = activeLang === 'bn';
      const partLabel = isBnView ? seriesInfo.labelBn : seriesInfo.labelEn;
      const pct = Math.min(100, Math.round((seriesInfo.partNumber / Math.max(1, seriesInfo.totalParts)) * 100));
      return (
        '<div class="reader-series-banner" role="region" aria-label="Writing series">' +
          '<div class="reader-series-banner__top">' +
            '<div class="reader-series-banner__info">' +
              '<a href="writings.html?series=' + encodeURIComponent(seriesInfo.slug) + '" class="reader-series-banner__kicker">' +
                '<span class="reader-series-banner__dot" aria-hidden="true"></span>' +
                '<span>' + escHtml(seriesInfo.name) + '</span>' +
              '</a>' +
              '<span class="reader-series-banner__badge">' + escHtml(partLabel) + '</span>' +
            '</div>' +
            '<div class="reader-series-banner__actions">' +
              '<button type="button" class="series-follow-btn' + (isFollowingSeries ? ' is-following' : '') + '" data-follow-series="' + escHtml(seriesInfo.slug) + '" data-series-name="' + escHtml(seriesInfo.name) + '" aria-pressed="' + isFollowingSeries + '">' +
                renderFollowBtnInner(isFollowingSeries, isBnView) +
              '</button>' +
              '<button type="button" id="reader-series-toc-btn" class="reader-series-toc-btn" aria-expanded="false">' +
                '<span>' + (isBnView ? 'সব পর্ব দেখুন' : 'All ' + seriesInfo.parts.length + ' parts') + '</span>' +
                '<span class="reader-series-toc-btn__chev" aria-hidden="true">&#9662;</span>' +
              '</button>' +
            '</div>' +
          '</div>' +
          '<div class="reader-series-progress" aria-hidden="true"><span style="width:' + pct + '%"></span></div>' +
          '<ol id="reader-series-toc-list" class="reader-series-toc" hidden>' +
            seriesInfo.parts.map(function (pt, i) {
              const pNum = Number(pt.series_part) || (i + 1);
              const isCur = pt.id === writing.id;
              const ptView = getWritingInLang(pt, activeLang);
              const numTxt = isBnView ? ('পর্ব ' + toBnDigits(pNum)) : ('Part ' + pNum);
              return (
                '<li class="reader-series-toc__item' + (isCur ? ' is-current' : '') + '">' +
                  (isCur
                    ? '<div class="reader-series-toc__link">' +
                        '<span class="reader-series-toc__num">' + escHtml(numTxt) + '</span>' +
                        '<span class="reader-series-toc__title">' + escHtml(ptView.title) + '</span>' +
                        '<span class="reader-series-toc__now">' + (isBnView ? 'পড়ছেন' : 'Reading') + '</span>' +
                      '</div>'
                    : '<a href="' + partHref(pt) + '" class="reader-series-toc__link">' +
                        '<span class="reader-series-toc__num">' + escHtml(numTxt) + '</span>' +
                        '<span class="reader-series-toc__title">' + escHtml(ptView.title) + '</span>' +
                        '<span class="reader-series-toc__arrow" aria-hidden="true">&rarr;</span>' +
                      '</a>') +
                '</li>'
              );
            }).join('') +
          '</ol>' +
        '</div>'
      );
    }

    function buildSeriesBottomHtml() {
      if (!seriesInfo || (!seriesInfo.prevPart && !seriesInfo.nextPart)) return '';
      const isBnView = activeLang === 'bn';
      const prevV = seriesInfo.prevPart ? getWritingInLang(seriesInfo.prevPart, activeLang) : null;
      const nextV = seriesInfo.nextPart ? getWritingInLang(seriesInfo.nextPart, activeLang) : null;
      const prevNum = seriesInfo.prevPart ? (Number(seriesInfo.prevPart.series_part) || (seriesInfo.partNumber - 1)) : 0;
      const nextNum = seriesInfo.nextPart ? (Number(seriesInfo.nextPart.series_part) || (seriesInfo.partNumber + 1)) : 0;
      return (
        '<nav class="reader-series-nav" aria-label="Series navigation">' +
          '<div class="reader-series-nav__head">' +
            '<span class="reader-series-nav__series">' + escHtml(seriesInfo.name) + '</span>' +
            '<div class="reader-series-nav__head-right">' +
              '<span class="reader-series-nav__count">' + escHtml(isBnView ? seriesInfo.labelBn : seriesInfo.labelEn) + '</span>' +
              '<button type="button" class="series-follow-btn' + (isFollowingSeries ? ' is-following' : '') + '" data-follow-series="' + escHtml(seriesInfo.slug) + '" data-series-name="' + escHtml(seriesInfo.name) + '" aria-pressed="' + isFollowingSeries + '">' +
                renderFollowBtnInner(isFollowingSeries, isBnView) +
              '</button>' +
            '</div>' +
          '</div>' +
          '<div class="reader-series-nav__grid">' +
            (seriesInfo.prevPart
              ? '<a href="' + partHref(seriesInfo.prevPart) + '" class="series-nav-card series-nav-card--prev">' +
                  '<span class="series-nav-card__dir">&larr; ' + (isBnView ? ('পূর্ববর্তী · পর্ব ' + toBnDigits(prevNum)) : ('Previous · Part ' + prevNum)) + '</span>' +
                  '<span class="series-nav-card__title">' + escHtml(prevV.title) + '</span>' +
                '</a>'
              : '<div class="series-nav-card series-nav-card--empty">' +
                  '<span class="series-nav-card__dir">' + (isBnView ? 'সিরিজের সূচনা' : 'Start of Series') + '</span>' +
                  '<span class="series-nav-card__sub">' + (isBnView ? 'আপনি প্রথম পর্ব পড়ছেন।' : 'You are reading the opening part.') + '</span>' +
                '</div>') +
            (seriesInfo.nextPart
              ? '<a href="' + partHref(seriesInfo.nextPart) + '" class="series-nav-card series-nav-card--next">' +
                  '<span class="series-nav-card__dir">' + (isBnView ? ('পরবর্তী · পর্ব ' + toBnDigits(nextNum)) : ('Next · Part ' + nextNum)) + ' &rarr;</span>' +
                  '<span class="series-nav-card__title">' + escHtml(nextV.title) + '</span>' +
                '</a>'
              : '<div class="series-nav-card series-nav-card--empty series-nav-card--next">' +
                  '<span class="series-nav-card__dir">' + (isBnView ? 'সর্বশেষ প্রকাশিত পর্ব' : 'Latest Published Part') + '</span>' +
                  '<span class="series-nav-card__sub">' + (isBnView ? 'আরও পর্ব শিগগিরই আসছে, ইন শা আল্লাহ।' : 'More parts will be added soon, in shaa Allah.') + '</span>' +
                '</div>') +
          '</div>' +
        '</nav>'
      );
    }

    const initialView = getWritingInLang(writing, activeLang);
    document.title = initialView.title + ' — Duburi Writings';

    shell.innerHTML =
      '<div class="reader-topbar">' +
        '<a href="writings.html" class="reader-back">&larr; All Writings</a>' +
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
      '<div id="reader-series-top-host">' + buildSeriesTopHtml() + '</div>' +
      '<div id="reader-lang-content" class="' + (initialView.isBn ? 'is-lang-bn' : '') + '">' +
        '<header class="reader-header">' +
          '<div class="reader-meta-row">' +
            '<span class="reader-cat">' + escHtml(writing.category) + '</span>' +
            '<span class="reader-sep" aria-hidden="true">&middot;</span>' +
            '<time datetime="' + escHtml(writing.published_at) + '">' + escHtml(formatDate(writing.published_at)) + '</time>' +
            '<span class="reader-sep" aria-hidden="true">&middot;</span>' +
            '<span id="reader-readtime">' + escHtml(calcReadTime(initialView.body)) + '</span>' +
            (writing.status === 'draft' ? '<span class="eco-tag eco-tag--info">Draft Preview</span>' : '') +
          '</div>' +
          '<h1 id="reader-title" class="reader-title">' + escHtml(initialView.title) + '</h1>' +
          (writing.bn_subtitle ? '<p id="reader-bn-sub" class="reader-bn"' + (initialView.isBn ? ' hidden' : '') + '>' + escHtml(writing.bn_subtitle) + '</p>' : '') +
          (function () {
            const auth = resolveWritingAuthor(writing);
            const avHtml = auth.isAdmin
              ? '<span class="reader-author-avatar reader-author-avatar--logo" aria-hidden="true">' + DUBURI_MINI_LOGO + '</span>'
              : '<span class="reader-author-avatar" aria-hidden="true">' + escHtml(getInitial(auth.name)) + '</span>';
            const badgesHtml = auth.badges.map(b => renderBadgePillHtml(b)).join('');
            return (
              '<div class="reader-author-byline">' +
                avHtml +
                '<div class="reader-author-info">' +
                  '<span class="reader-author-label">Written by</span>' +
                  '<div class="reader-author-name-row">' +
                    '<strong class="reader-author-name">' + escHtml(auth.name) + '</strong>' +
                    (badgesHtml ? '<span class="duburi-badge-list">' + badgesHtml + '</span>' : '') +
                  '</div>' +
                '</div>' +
              '</div>'
            );
          })() +
          '<p id="reader-excerpt" class="reader-excerpt">' + escHtml(initialView.excerpt) + '</p>' +
        '</header>' +
        '<figure class="reader-cover">' +
          '<img src="' + coverSrc + '" width="1280" height="680" alt="' + escHtml(initialView.title) + '">' +
        '</figure>' +
        '<article id="reader-article-body" class="reader-article">' +
          renderArticleBody(initialView.body, writing.inline_images) +
        '</article>' +
        '<div id="reader-takeaways-host">' + renderTakeawaysHtml(initialView.body, initialView.isBn) + '</div>' +
      '</div>' +
      '<div id="reader-series-bottom-host">' + buildSeriesBottomHtml() + '</div>' +
      '<section id="reader-quiz-host" class="reader-quiz" aria-label="Article Quiz" hidden></section>' +
      '<div class="reader-reaction-box">' +
        '<div>' +
          '<p class="reader-reaction-box__title">Did this reflection benefit you?</p>' +
          '<p class="reader-reaction-box__sub">Share a quiet reaction &mdash; or leave a reflection below.</p>' +
        '</div>' +
        reactionButtonsHtml(writing) +
      '</div>' +
      '<section id="writing-comments-section" class="reader-comments" aria-label="Comments">' +
        '<div class="reader-comments__head">' +
          '<div>' +
            '<span class="studio-kicker" style="margin-bottom:0.35rem;">Reader Reflections</span>' +
            '<h2 class="reader-comments__title">Comments <span id="reader-comments-count" class="reader-comments__count">0</span></h2>' +
          '</div>' +
        '</div>' +
        '<div id="reader-comment-composer"></div>' +
        '<div id="reader-comments-list" class="reader-comments__list"></div>' +
      '</section>';

    // Sticky Fixed Floating Bottom Menu (Mobile & Desktop — Always Accessible While Scrolling)
    const prevBar = document.getElementById('reader-float-bar');
    if (prevBar) prevBar.remove();
    const floatBar = document.createElement('div');
    floatBar.id = 'reader-float-bar';
    floatBar.className = 'reader-float-bar';
    floatBar.setAttribute('role', 'toolbar');
    floatBar.setAttribute('aria-label', 'Reading controls');
    floatBar.innerHTML =
      (hasAltLang
        ? '<div id="reader-lang-bar" class="rf-lang-switch" role="tablist" aria-label="Switch writing language">' +
            '<button type="button" class="rf-lang-btn' + (activeLang === 'en' ? ' is-active' : '') + '" role="tab" aria-selected="' + (activeLang === 'en') + '" data-switch-lang="en">EN</button>' +
            '<button type="button" class="rf-lang-btn rf-lang-btn--bn' + (activeLang === 'bn' ? ' is-active' : '') + '" role="tab" aria-selected="' + (activeLang === 'bn') + '" data-switch-lang="bn">বাংলা</button>' +
          '</div>' +
          '<span class="rf-sep" aria-hidden="true"></span>'
        : '') +
      '<div class="rf-size-group" role="group" aria-label="Text size">' +
        '<button type="button" id="reader-size-dec" class="rf-btn rf-btn--size" aria-label="Decrease text size" title="Decrease text size">A&minus;</button>' +
        '<button type="button" id="reader-size-val" class="rf-size-val" aria-label="Reset text size to default">100%</button>' +
        '<button type="button" id="reader-size-inc" class="rf-btn rf-btn--size" aria-label="Increase text size" title="Increase text size">A+</button>' +
      '</div>' +
      '<span class="rf-sep" aria-hidden="true"></span>' +
      '<div class="rf-theme-wrap">' +
        '<button type="button" id="reader-theme-toggle" class="rf-btn" aria-expanded="false" aria-controls="reader-theme-popover" aria-label="Choose reading page color"></button>' +
        '<div id="reader-theme-popover" class="rf-theme-popover" role="radiogroup" aria-label="Writing page color" hidden>' +
          '<div class="rf-dogear-popover__head">Page Color</div>' +
          '<button type="button" class="rf-theme-opt" role="radio" aria-checked="false" data-pick-writing-theme="white"><span class="rf-theme-swatch rf-theme-swatch--white" aria-hidden="true"></span><span>Pure White</span></button>' +
          '<button type="button" class="rf-theme-opt" role="radio" aria-checked="false" data-pick-writing-theme="offwhite"><span class="rf-theme-swatch rf-theme-swatch--offwhite" aria-hidden="true"></span><span>Off-White</span></button>' +
          '<button type="button" class="rf-theme-opt" role="radio" aria-checked="false" data-pick-writing-theme="light"><span class="rf-theme-swatch rf-theme-swatch--paper" aria-hidden="true"></span><span>Warm Paper</span></button>' +
          '<button type="button" class="rf-theme-opt" role="radio" aria-checked="false" data-pick-writing-theme="dark"><span class="rf-theme-swatch rf-theme-swatch--dark" aria-hidden="true"></span><span>Dark Mode</span></button>' +
        '</div>' +
      '</div>' +
      '<button type="button" id="reader-bookmark-btn" class="rf-btn' + (isSaved ? ' is-saved' : '') + '" aria-pressed="' + isSaved + '" aria-label="Save this writing" title="' + (isSaved ? 'Saved' : 'Save writing') + '">' +
        '<span aria-hidden="true">' + (isSaved ? '&#9733;' : '&#9734;') + '</span><span class="rf-btn-label">' + (isSaved ? 'Saved' : 'Save') + '</span>' +
      '</button>' +
      (staffLogged
        ? '<span class="rf-sep" aria-hidden="true"></span>' +
          '<a href="admin.html?edit=' + encodeURIComponent(writing.id) + '" class="rf-btn rf-btn--edit" title="Edit this writing"><span aria-hidden="true">&#9998;</span><span class="rf-btn-label">Edit</span></a>'
        : '');
    document.body.appendChild(floatBar);

    // ---- WRITING FLOATING AUDIO PLAYER (TOP TRIGGER + BOTTOM-RIGHT EXPANDABLE CONTROLLER) ----
    const prevAudDock = document.getElementById('duburi-float-audio');
    if (prevAudDock) prevAudDock.remove();

    const audDock = document.createElement('div');
    audDock.id = 'duburi-float-audio';
    audDock.className = 'duburi-audio-dock';
    audDock.hidden = true;
    audDock.innerHTML =
      '<button type="button" id="dfa-fab" class="dfa-fab" aria-label="Listen to audio" title="Listen">' +
        '<span class="dfa-fab__ic" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>' +
        '</span>' +
        '<span class="dfa-fab__label">Listen</span>' +
        '<span class="dfa-fab__pulse" aria-hidden="true"></span>' +
      '</button>' +
      '<div id="dfa-panel" class="dfa-panel" hidden>' +
        '<div class="dfa-panel__top">' +
          '<div class="dfa-panel__meta">' +
            '<span class="dfa-panel__kicker">Now Playing</span>' +
            '<span id="dfa-title" class="dfa-panel__title"></span>' +
          '</div>' +
          '<button type="button" id="dfa-min" class="dfa-icon-btn" aria-label="Minimize audio player" title="Minimize">&minus;</button>' +
        '</div>' +
        '<div class="dfa-panel__seek">' +
          '<input id="dfa-range" class="dfa-range" type="range" min="0" max="1000" step="1" value="0" aria-label="Audio seek position">' +
          '<div class="dfa-times">' +
            '<span id="dfa-cur">0:00</span>' +
            '<span id="dfa-dur">0:00</span>' +
          '</div>' +
        '</div>' +
        '<div class="dfa-panel__ctrls">' +
          '<button type="button" id="dfa-play" class="dfa-play-btn" aria-label="Play or pause">&#9654;</button>' +
          '<button type="button" id="dfa-speed" class="dfa-speed-btn" aria-label="Playback speed">1x</button>' +
        '</div>' +
        '<audio id="dfa-audio" preload="metadata"></audio>' +
      '</div>';
    document.body.appendChild(audDock);

    const SPEEDS = [1, 1.25, 1.5, 2];
    let audSpeedIdx = 0;
    let audExpanded = false;
    let audCurrentSrc = '';
    const audEl = audDock.querySelector('#dfa-audio');
    const fabBtn = audDock.querySelector('#dfa-fab');
    const panelEl = audDock.querySelector('#dfa-panel');
    const playBtn = audDock.querySelector('#dfa-play');
    const speedBtn = audDock.querySelector('#dfa-speed');
    const minBtn = audDock.querySelector('#dfa-min');
    const rangeEl = audDock.querySelector('#dfa-range');
    const curEl = audDock.querySelector('#dfa-cur');
    const durEl = audDock.querySelector('#dfa-dur');
    const titleEl = audDock.querySelector('#dfa-title');

    function getActiveWritingAudioUrl() {
      const primIsBn = getPrimaryLang(writing) === 'bn';
      const raw = (activeLang === 'bn')
        ? (primIsBn ? writing.audio_url : writing.alt_audio_url)
        : (primIsBn ? writing.alt_audio_url : writing.audio_url);
      return resolveWorkerAudioSrc(raw);
    }

    function syncWritingAudioState() {
      const playing = Boolean(audEl && !audEl.paused && !audEl.ended);
      audDock.classList.toggle('is-playing', playing);
      audDock.classList.toggle('is-expanded', audExpanded);
      if (fabBtn) fabBtn.hidden = audExpanded;
      if (panelEl) panelEl.hidden = !audExpanded;
      if (playBtn) {
        playBtn.innerHTML = playing ? '&#10074;&#10074;' : '&#9654;';
        playBtn.setAttribute('aria-label', playing ? 'Pause audio' : 'Play audio');
      }
    }

    function refreshWritingAudioForLang() {
      const src = getActiveWritingAudioUrl();
      const hasAud = Boolean(src);
      audDock.hidden = !hasAud;
      if (!hasAud) {
        if (audEl) { audEl.pause(); audEl.removeAttribute('src'); audEl.load(); }
        audCurrentSrc = '';
        audExpanded = false;
        syncWritingAudioState();
        return;
      }
      const view = getWritingInLang(writing, activeLang);
      if (titleEl) titleEl.textContent = view.title || writing.title;
      if (audCurrentSrc !== src && audEl) {
        audEl.pause();
        audCurrentSrc = src;
        audEl.src = src;
        audEl.playbackRate = SPEEDS[audSpeedIdx];
        if (rangeEl) rangeEl.value = '0';
        if (curEl) curEl.textContent = '0:00';
        if (durEl) durEl.textContent = '0:00';
      }
      syncWritingAudioState();
    }

    function oneTapPlayAndExpand() {
      const src = getActiveWritingAudioUrl();
      if (!src || !audEl) return;
      if (audCurrentSrc !== src) {
        audCurrentSrc = src;
        audEl.src = src;
      }
      audEl.playbackRate = SPEEDS[audSpeedIdx];
      audExpanded = true;
      audEl.play().catch(function () {});
      syncWritingAudioState();
    }

    if (fabBtn) fabBtn.addEventListener('click', oneTapPlayAndExpand);
    if (minBtn) {
      minBtn.addEventListener('click', function () {
        audExpanded = false;
        syncWritingAudioState();
      });
    }
    // Tap/click anywhere outside the audio bar -> smoothly collapse it back to corner pill
    document.addEventListener('pointerdown', function (e) {
      if (audExpanded && !audDock.contains(e.target)) {
        audExpanded = false;
        syncWritingAudioState();
      }
    }, true);
    if (playBtn && audEl) {
      playBtn.addEventListener('click', function () {
        if (audEl.paused) audEl.play().catch(function () {});
        else audEl.pause();
      });
    }
    if (speedBtn && audEl) {
      speedBtn.addEventListener('click', function () {
        audSpeedIdx = (audSpeedIdx + 1) % SPEEDS.length;
        const spd = SPEEDS[audSpeedIdx];
        audEl.playbackRate = spd;
        speedBtn.textContent = spd + 'x';
      });
    }
    if (rangeEl && audEl) {
      rangeEl.addEventListener('input', function () {
        if (Number.isFinite(audEl.duration) && audEl.duration > 0) {
          audEl.currentTime = (Number(rangeEl.value) / 1000) * audEl.duration;
        }
      });
    }
    if (audEl) {
      audEl.addEventListener('loadedmetadata', function () {
        if (durEl) durEl.textContent = formatAudioTime(audEl.duration);
      });
      audEl.addEventListener('timeupdate', function () {
        if (curEl) curEl.textContent = formatAudioTime(audEl.currentTime);
        if (Number.isFinite(audEl.duration) && audEl.duration > 0) {
          if (durEl) durEl.textContent = formatAudioTime(audEl.duration);
          if (rangeEl) rangeEl.value = String(Math.round((audEl.currentTime / audEl.duration) * 1000));
        }
      });
      audEl.addEventListener('play', syncWritingAudioState);
      audEl.addEventListener('pause', syncWritingAudioState);
      audEl.addEventListener('ended', syncWritingAudioState);
    }

    refreshWritingAudioForLang();

    // Bind Bookmark toggle inside Floating Bottom Bar
    const bmBtn = document.getElementById('reader-bookmark-btn');
    if (bmBtn) {
      bmBtn.addEventListener('click', async function () {
        if (!getSession()) {
          showToast('Sign in to save writings to your personal dashboard.');
          window.location.href = 'account.html?redirect=' + encodeURIComponent(returnUrl);
          return;
        }
        try {
          isSaved = await toggleBookmark(writing);
          bmBtn.classList.toggle('is-saved', isSaved);
          bmBtn.setAttribute('aria-pressed', String(isSaved));
          bmBtn.setAttribute('title', isSaved ? 'Saved' : 'Save writing');
          bmBtn.innerHTML = '<span aria-hidden="true">' + (isSaved ? '&#9733;' : '&#9734;') + '</span><span class="rf-btn-label">' + (isSaved ? 'Saved' : 'Save') + '</span>';
          showToast(isSaved ? 'Saved to your account.' : 'Removed from Saved Writings.');
        } catch (err) {
          showToast(err.message || 'Could not update bookmark.', true);
        }
      });
    }

    // Bind Series Table-of-Contents toggle
    function bindSeriesToc() {
      const tocBtn = document.getElementById('reader-series-toc-btn');
      const tocList = document.getElementById('reader-series-toc-list');
      if (tocBtn && tocList) {
        tocBtn.addEventListener('click', function () {
          const open = tocList.hidden;
          tocList.hidden = !open;
          tocBtn.setAttribute('aria-expanded', String(open));
          tocBtn.classList.toggle('is-open', open);
        });
      }
    }
    bindSeriesToc();

    if (seriesInfo) {
      shell.addEventListener('click', async function (e) {
        const folBtn = e.target.closest('[data-follow-series]');
        if (!folBtn) return;
        e.preventDefault();
        folBtn.disabled = true;
        try {
          const resState = await toggleFollowSeries(seriesInfo.slug, seriesInfo.name);
          if (resState === true) {
            isFollowingSeries = true;
            showToast('Following "' + seriesInfo.name + '" — we\'ll notify you when the next part releases!');
          } else if (resState === false) {
            isFollowingSeries = false;
            showToast('Unfollowed "' + seriesInfo.name + '".');
          }
          syncReaderFollowButtons();
        } catch (err) {
          showToast(err.message || 'Could not update follow status.', true);
        } finally {
          folBtn.disabled = false;
        }
      });
    }

    // Bind Manual Bilingual Language Switcher (English <-> বাংলা) inside Floating Bottom Bar
    const langBar = document.getElementById('reader-lang-bar');
    if (langBar && hasAltLang) {
      langBar.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-switch-lang]');
        if (!btn) return;
        const nextLang = btn.getAttribute('data-switch-lang');
        if (!nextLang || nextLang === activeLang) return;
        activeLang = nextLang;
        prefs.lang = activeLang;
        saveReaderPrefs(prefs);

        try {
          const u = new URL(window.location.href);
          u.searchParams.set('lang', activeLang);
          window.history.replaceState({}, '', u.toString());
        } catch (_) {}

        const view = getWritingInLang(writing, activeLang);
        document.title = view.title + ' — Duburi Writings';
        refreshWritingAudioForLang();

        langBar.querySelectorAll('[data-switch-lang]').forEach(function (b) {
          const on = b.getAttribute('data-switch-lang') === activeLang;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', String(on));
        });

        const wrap = document.getElementById('reader-lang-content');
        const tEl = document.getElementById('reader-title');
        const subEl = document.getElementById('reader-bn-sub');
        const exEl = document.getElementById('reader-excerpt');
        const rtEl = document.getElementById('reader-readtime');
        const bodyEl = document.getElementById('reader-article-body');

        if (wrap) wrap.classList.toggle('is-lang-bn', view.isBn);
        if (tEl) tEl.textContent = view.title;
        if (subEl) subEl.hidden = view.isBn;
        if (exEl) exEl.textContent = view.excerpt;
        if (rtEl) rtEl.textContent = calcReadTime(view.body);
        if (bodyEl) {
          bodyEl.innerHTML = renderArticleBody(view.body, writing.inline_images);
          applyFormattingVars(bodyEl, writing.formatting);
        }
        const tkHost = document.getElementById('reader-takeaways-host');
        if (tkHost) tkHost.innerHTML = renderTakeawaysHtml(view.body, view.isBn);

        const sTop = document.getElementById('reader-series-top-host');
        const sBot = document.getElementById('reader-series-bottom-host');
        if (sTop) { sTop.innerHTML = buildSeriesTopHtml(); bindSeriesToc(); }
        if (sBot) { sBot.innerHTML = buildSeriesBottomHtml(); }

        showToast(view.isBn ? 'বাংলা সংস্করণ চালু হয়েছে।' : 'Switched to English edition.');
      });
    }

    // Bind Light/Dark & Expanded Text Size controls inside Floating Bottom Bar
    applyReaderPrefs();
    const themeBtn = document.getElementById('reader-theme-toggle');
    const decBtn = document.getElementById('reader-size-dec');
    const incBtn = document.getElementById('reader-size-inc');
    const valSizeBtn = document.getElementById('reader-size-val');
    const themePop = document.getElementById('reader-theme-popover');
    if (themeBtn && themePop) {
      if (themePop.parentElement !== document.body) document.body.appendChild(themePop);
      themeBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        const open = themePop.hidden;
        themePop.hidden = !open;
        themeBtn.setAttribute('aria-expanded', String(open));
      });
      themePop.addEventListener('click', function (e) {
        const opt = e.target.closest('[data-pick-writing-theme]');
        if (!opt) return;
        prefs.theme = opt.getAttribute('data-pick-writing-theme') || 'white';
        saveReaderPrefs(prefs);
        applyReaderPrefs();
        themePop.hidden = true;
        themeBtn.setAttribute('aria-expanded', 'false');
      });
      document.addEventListener('pointerdown', function (e) {
        if (!themePop.hidden && !themePop.contains(e.target) && !themeBtn.contains(e.target)) {
          themePop.hidden = true;
          themeBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }
    if (decBtn) {
      decBtn.addEventListener('click', function () {
        const i = SIZE_STEPS.indexOf(prefs.size);
        if (i > 0) { prefs.size = SIZE_STEPS[i - 1]; saveReaderPrefs(prefs); applyReaderPrefs(); }
      });
    }
    if (incBtn) {
      incBtn.addEventListener('click', function () {
        const i = SIZE_STEPS.indexOf(prefs.size);
        if (i < SIZE_STEPS.length - 1) { prefs.size = SIZE_STEPS[i + 1]; saveReaderPrefs(prefs); applyReaderPrefs(); }
      });
    }
    if (valSizeBtn) {
      valSizeBtn.addEventListener('click', function () {
        if (prefs.size !== 'md') {
          prefs.size = 'md';
          saveReaderPrefs(prefs);
          applyReaderPrefs();
        }
      });
    }

    // Continue Reading banner & progress tracking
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
    applyFormattingVars(articleEl, writing.formatting);

    // Smooth Top Article Reading Progress Bar (tracks exact article completion)
    const topProgBar = document.querySelector('.scroll-progress');
    if (topProgBar) {
      topProgBar.setAttribute('role', 'progressbar');
      topProgBar.setAttribute('aria-label', 'Article reading progress');
      topProgBar.setAttribute('aria-valuemin', '0');
      topProgBar.setAttribute('aria-valuemax', '100');
      topProgBar.setAttribute('aria-valuenow', '0');
      topProgBar.removeAttribute('aria-hidden');
      topProgBar.style.width = '100%';
    }

    function computeArticleCompletion() {
      if (!articleEl) return 0;
      const rect = articleEl.getBoundingClientRect();
      const artTop = rect.top + window.scrollY;
      const artHeight = Math.max(1, articleEl.offsetHeight);
      const startY = Math.max(0, artTop - 120);
      const endY = Math.max(startY + 1, artTop + artHeight - window.innerHeight * 0.65);
      const rawPct = ((window.scrollY - startY) / (endY - startY)) * 100;
      return Math.min(100, Math.max(0, rawPct));
    }

    let barRaf = null;
    function paintReadingBar() {
      barRaf = null;
      if (!topProgBar) return;
      const pct = computeArticleCompletion();
      topProgBar.style.transform = 'scaleX(' + (pct / 100).toFixed(4) + ')';
      topProgBar.setAttribute('aria-valuenow', String(Math.round(pct)));
    }

    let progTimer = null;
    function recordProgress() {
      if (!articleEl) return;
      const pct = computeArticleCompletion();
      if (window.scrollY > 180 && pct > 5) saveWritingProgress(writing.slug, window.scrollY, pct);
    }
    window.addEventListener('scroll', function () {
      if (barRaf === null) barRaf = requestAnimationFrame(paintReadingBar);
      clearTimeout(progTimer);
      progTimer = setTimeout(recordProgress, 260);
    }, { passive: true });
    window.addEventListener('resize', function () {
      if (barRaf === null) barRaf = requestAnimationFrame(paintReadingBar);
    }, { passive: true });
    window.addEventListener('pagehide', recordProgress);
    paintReadingBar();

    // Lazy-Load Interactive Quiz Module ONLY when this article actually has quiz questions
    const quizHost = document.getElementById('reader-quiz-host');
    if (quizHost && Array.isArray(writing.quiz) && writing.quiz.length > 0) {
      loadQuizModule()
        .then(function (Q) {
          Q.mountReader(quizHost, writing.quiz, {
            writingId: writing.id,
            writingSlug: writing.slug,
            writingTitle: writing.title,
            session: getSession()
          });
        })
        .catch(function () { quizHost.hidden = true; });
    }

    // ---- RENDER & BIND COMMENTS SECTION ON THIS WRITING ----
    const composerHost = document.getElementById('reader-comment-composer');
    const commentsListHost = document.getElementById('reader-comments-list');
    const commentsCountEl = document.getElementById('reader-comments-count');

    let writingComments = [];
    let writingThreads = [];

    function renderCommentComposer() {
      const curSess = getSession();
      if (!composerHost) return;
      if (!curSess) {
        composerHost.innerHTML =
          '<div class="cmt-auth-prompt">' +
            '<div>' +
              '<p class="cmt-auth-prompt__title">Join the quiet conversation</p>' +
              '<p class="cmt-auth-prompt__sub">Sign in or create a free member account to leave a reflection on this writing. Replies from Duburi will appear directly in your dashboard.</p>' +
            '</div>' +
            '<div class="cmt-auth-prompt__actions">' +
              '<a href="account.html?redirect=' + encodeURIComponent(returnUrl) + '" class="studio-btn studio-btn--primary">Sign In</a>' +
              '<a href="account.html?mode=signup&redirect=' + encodeURIComponent(returnUrl) + '" class="studio-btn studio-btn--subtle">Create Account</a>' +
            '</div>' +
          '</div>';
        return;
      }
      composerHost.innerHTML =
        '<form id="reader-new-comment-form" class="cmt-composer">' +
          '<div class="cmt-composer__top">' +
            '<span class="cmt-avatar" aria-hidden="true">' + escHtml(getInitial(curSess.name)) + '</span>' +
            '<div>' +
              '<div class="cmt-composer__name">' + escHtml(curSess.name) + '</div>' +
              '<div class="cmt-composer__hint">Commenting as ' + escHtml(getRoleLabel(curSess.role)) + '</div>' +
            '</div>' +
          '</div>' +
          '<textarea id="reader-comment-input" class="cmt-textarea" rows="3" required maxlength="2000" placeholder="Share a thoughtful reflection or question on this writing..."></textarea>' +
          '<div class="cmt-composer__foot">' +
            '<span class="cmt-composer__rule">Replies from Duburi Admin will appear in your dashboard.</span>' +
            '<button type="submit" class="btn btn--coral btn--sm">Post Comment &rarr;</button>' +
          '</div>' +
        '</form>';

      const form = document.getElementById('reader-new-comment-form');
      if (form) {
        form.addEventListener('submit', async function (e) {
          e.preventDefault();
          const input = document.getElementById('reader-comment-input');
          const btn = form.querySelector('button[type="submit"]');
          if (!input) return;
          if (btn) btn.disabled = true;
          try {
            await postComment(writing, input.value);
            input.value = '';
            showToast('Your reflection has been posted.');
            await loadWritingComments();
          } catch (err) {
            showToast(err.message || 'Could not post comment.', true);
          } finally {
            if (btn) btn.disabled = false;
          }
        });
      }
    }

    function renderWritingComments() {
      if (!commentsListHost) return;
      const curSess = getSession();
      const isStaffMod = Boolean(curSess && canManageComments(curSess.role));
      writingThreads = groupThreads(writingComments);

      if (commentsCountEl) commentsCountEl.textContent = String(writingThreads.length);

      if (!writingThreads.length) {
        commentsListHost.innerHTML = '<div class="cmt-empty"><p>No reflections yet. Be the first to share a quiet thought on this writing.</p></div>';
        return;
      }

      commentsListHost.innerHTML = writingThreads.map(function (th) {
        const root = th.root;
        const isOwner = Boolean(curSess && (root.user_id === curSess.id || (root.author_email && root.author_email.toLowerCase() === curSess.email.toLowerCase())));
        // Strict reply visibility: ONLY Admin/Moderator OR (thread owner AFTER Admin has replied!)
        const canReplyHere = Boolean(curSess && (isStaffMod || (isOwner && th.hasAdminReply)));
        const canDeleteRoot = Boolean(curSess && (isOwner || isStaffMod));

        return (
          '<article class="cmt-thread" data-thread-root="' + escHtml(root.id) + '">' +
            renderCommentBubbleHtml(root, false) +
            (th.replies.length
              ? '<div class="cmt-replies">' + th.replies.map(r => renderCommentBubbleHtml(r, true)).join('') + '</div>'
              : '') +
            '<div class="cmt-thread__foot">' +
              (canReplyHere
                ? '<button type="button" class="cmt-action-btn" data-open-reply="' + escHtml(root.id) + '">' + (isStaffMod ? 'Reply as Editorial' : 'Reply to Admin') + '</button>'
                : '') +
              (canDeleteRoot
                ? '<button type="button" class="cmt-action-btn cmt-action-btn--danger" data-del-cmt="' + escHtml(root.id) + '">Delete</button>'
                : '') +
            '</div>' +
            (canReplyHere
              ? '<form class="cmt-inline-reply" data-reply-form="' + escHtml(root.id) + '" hidden>' +
                  '<textarea class="cmt-textarea cmt-textarea--sm" rows="2" required maxlength="2000" placeholder="' + (isStaffMod ? 'Write an official reply to ' + escHtml(root.author_name) + '...' : 'Reply back to Duburi Admin...') + '"></textarea>' +
                  '<div class="cmt-inline-reply__btns">' +
                    '<button type="button" class="studio-btn studio-btn--subtle" data-cancel-reply="' + escHtml(root.id) + '">Cancel</button>' +
                    '<button type="submit" class="cmt-nm-send-btn">Send Reply</button>' +
                  '</div>' +
                '</form>'
              : '') +
          '</article>'
        );
      }).join('');
    }

    async function loadWritingComments() {
      writingComments = await fetchComments(writing.id);
      renderWritingComments();
    }

    if (commentsListHost) {
      commentsListHost.addEventListener('click', async function (e) {
        const openBtn = e.target.closest('[data-open-reply]');
        if (openBtn) {
          const rid = openBtn.getAttribute('data-open-reply');
          const form = commentsListHost.querySelector('[data-reply-form="' + rid + '"]');
          if (form) {
            form.hidden = !form.hidden;
            if (!form.hidden) {
              const ta = form.querySelector('textarea');
              if (ta) ta.focus();
            }
          }
          return;
        }
        const cancelBtn = e.target.closest('[data-cancel-reply]');
        if (cancelBtn) {
          const rid = cancelBtn.getAttribute('data-cancel-reply');
          const form = commentsListHost.querySelector('[data-reply-form="' + rid + '"]');
          if (form) form.hidden = true;
          return;
        }
        const delBtn = e.target.closest('[data-del-cmt]');
        if (delBtn) {
          const cid = delBtn.getAttribute('data-del-cmt');
          if (!window.confirm('Delete this comment thread permanently?')) return;
          try {
            await deleteComment(cid);
            showToast('Comment removed.');
            await loadWritingComments();
          } catch (err) {
            showToast(err.message || 'Could not delete comment.', true);
          }
        }
      });

      commentsListHost.addEventListener('submit', async function (e) {
        const form = e.target.closest('[data-reply-form]');
        if (!form) return;
        e.preventDefault();
        const rid = form.getAttribute('data-reply-form');
        const th = writingThreads.find(t => t.root.id === rid);
        const ta = form.querySelector('textarea');
        const btn = form.querySelector('button[type="submit"]');
        if (!th || !ta) return;
        if (btn) btn.disabled = true;
        try {
          await postReply(th.root, th.replies, ta.value);
          ta.value = '';
          form.hidden = true;
          showToast('Reply sent.');
          await loadWritingComments();
        } catch (err) {
          showToast(err.message || 'Could not send reply.', true);
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    }

    renderCommentComposer();
    await loadWritingComments();

    bindReactionClicks(shell);

    const moreHost = document.getElementById('reader-more-writings');
    if (moreHost) {
      const others = all.filter(w => w.id !== writing.id && w.status === 'published' && canSeeWritingPreview(w, sess)).slice(0, 2);
      if (others.length) {
        moreHost.innerHTML =
          '<div class="reader-more">' +
            '<span class="eyebrow eyebrow--coral">Continue Reading</span>' +
            '<h2 class="h2">More from Duburi Writings.</h2>' +
            '<div class="writings-grid writings-grid--2">' +
              others.map(w => writingCardHtml(w, staffLogged, all, savedIds)).join('') +
            '</div>' +
          '</div>';
        bindFavoriteCardClicks(moreHost, function () { return all; });
      }
    }
  }

  /* ========================================================================
     PAGE 3: UNIFIED ACCOUNT PORTAL & MODERN MEMBER DASHBOARD (account.html)
     ======================================================================== */
  async function initAccountPage() {
    const authGate = document.getElementById('account-auth-gate');
    const memberDash = document.getElementById('member-dashboard');
    if (!authGate || !memberDash) return;

    const signinForm = document.getElementById('unified-signin-form');
    const signupForm = document.getElementById('unified-signup-form');
    const inErr = document.getElementById('auth-in-error');
    const upErr = document.getElementById('auth-up-error');
    const portalTitle = document.getElementById('auth-portal-title');
    const portalSub = document.getElementById('auth-portal-sub');

    function switchAuthTab(mode) {
      const isUp = mode === 'signup';
      authGate.querySelectorAll('[data-auth-tab]').forEach(function (b) {
        const active = b.getAttribute('data-auth-tab') === mode;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      if (signinForm) { signinForm.hidden = isUp; if (!isUp && typeof window.duburiAnimateIn === 'function') window.duburiAnimateIn(signinForm); }
      if (signupForm) { signupForm.hidden = !isUp; if (isUp && typeof window.duburiAnimateIn === 'function') window.duburiAnimateIn(signupForm); }
      if (inErr) inErr.hidden = true;
      if (upErr) upErr.hidden = true;
      if (portalTitle) portalTitle.textContent = isUp ? 'Create Account' : 'Sign In';
      if (portalSub) {
        portalSub.textContent = isUp
          ? 'Create a free account to get started.'
          : 'Sign in to your account to continue.';
      }
    }

    authGate.querySelectorAll('[data-auth-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        switchAuthTab(b.getAttribute('data-auth-tab') || 'signin');
      });
    });

    authGate.querySelectorAll('.js-pw-toggle').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const inp = document.getElementById(btn.getAttribute('data-target') || '');
        if (!inp) return;
        const show = inp.type === 'password';
        inp.type = show ? 'text' : 'password';
        btn.textContent = show ? 'Hide' : 'Show';
      });
    });

    const urlParams = new URLSearchParams(window.location.search);
    if (window.location.hash === '#signup' || urlParams.get('mode') === 'signup') {
      switchAuthTab('signup');
    }

    if (signinForm) {
      signinForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (inErr) { inErr.hidden = true; inErr.textContent = ''; }
        const btn = signinForm.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        try {
          const sess = await signIn(
            document.getElementById('auth-in-email').value,
            document.getElementById('auth-in-password').value
          );
          const redir = getSafeRedirect();
          if (redir) {
            window.location.href = redir;
            return;
          }
          try {
            if (sessionStorage.getItem('duburi_pending_access_v94')) {
              window.location.href = 'messages.html';
              return;
            }
          } catch (_) {}
          if (hasStudioAccess(sess.role)) {
            window.location.href = 'admin.html';
            return;
          }
          showToast('Welcome back, ' + sess.name + '.');
          window.duburiSwitchMemberView = switchMemberView;
    await bootMemberDashboard();
        } catch (err) {
          if (inErr) {
            inErr.textContent = err.message || 'Sign in failed.';
            inErr.hidden = false;
          }
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    }

    if (signupForm) {
      signupForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (upErr) { upErr.hidden = true; upErr.textContent = ''; }
        const pw = document.getElementById('auth-up-password').value;
        const conf = document.getElementById('auth-up-confirm').value;
        if (pw !== conf) {
          if (upErr) { upErr.textContent = 'Passwords do not match. Please re-enter carefully.'; upErr.hidden = false; }
          return;
        }
        const btn = signupForm.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        try {
          const res = await signUp(
            document.getElementById('auth-up-name').value,
            document.getElementById('auth-up-email').value,
            pw,
            document.getElementById('auth-up-gender')?.value || ''
          );
          if (res && res.pendingConfirmation) {
            showToast('Account created! Please check your email to confirm, then sign in.');
            switchAuthTab('signin');
            return;
          }
          const redir = getSafeRedirect();
          if (redir) {
            window.location.href = redir;
            return;
          }
          try {
            if (sessionStorage.getItem('duburi_pending_access_v94')) {
              window.location.href = 'messages.html';
              return;
            }
          } catch (_) {}
          showToast('Welcome to Duburi! Your account is ready.');
          await bootMemberDashboard();
        } catch (err) {
          if (upErr) {
            upErr.textContent = err.message || 'Could not create account.';
            upErr.hidden = false;
          }
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    }

    let memberWritings = [];
    let memberComments = [];
    let memberSavedIds = [];
    let memberBooks = [];
    let memberBound = false;

    function switchMemberView(view) {
      memberDash.querySelectorAll('[data-member-nav]').forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-member-nav') === view);
      });
      memberDash.querySelectorAll('[data-member-view]').forEach(function (p) {
        const show = p.getAttribute('data-member-view') === view;
        p.hidden = !show;
        if (show && typeof window.duburiAnimateIn === 'function') window.duburiAnimateIn(p);
      });
      if (view === 'replies') {
        const s = getSession();
        if (s) {
          markUserAdminRepliesRead(s.id, s.email).then(function () {
            const b1 = document.getElementById('member-nav-replies-badge');
            const b2 = document.getElementById('member-mob-replies-dot');
            if (b1) b1.classList.remove('studio-nav__count--alert');
            if (b2) b2.hidden = true;
          });
        }
      }
      window.dispatchEvent(new CustomEvent('duburi:member-view', { detail: { view: view } }));
    }

    function renderMemberData() {
      const sess = getSession();
      if (!sess) return;

      const allThreads = groupThreads(memberComments);
      const myThreads = allThreads.filter(th =>
        th.root.user_id === sess.id || (th.root.author_email && th.root.author_email.toLowerCase() === sess.email.toLowerCase())
      );
      // STRICT REQUIREMENT: Only threads where Admin/Moderator has replied to this user!
      const adminRepliedThreads = myThreads.filter(th => th.hasAdminReply);
      const unreadCount = adminRepliedThreads.filter(th => th.hasUnreadAdminReply).length;
      const reactions = getUserReactions();
      const likedCount = Object.values(reactions).filter(v => v === 'like').length;

      setTxt('mkpi-replies', adminRepliedThreads.length);
      setTxt('mkpi-comments', myThreads.length);
      setTxt('mkpi-saved', memberSavedIds.length);
      setTxt('mkpi-liked', likedCount);
      setTxt('member-nav-comments-count', myThreads.length);
      setTxt('member-nav-saved-count', memberSavedIds.length);

      const repBadge = document.getElementById('member-nav-replies-badge');
      if (repBadge) {
        repBadge.textContent = String(unreadCount > 0 ? unreadCount : adminRepliedThreads.length);
        repBadge.classList.toggle('studio-nav__count--alert', unreadCount > 0);
      }
      const mobDot = document.getElementById('member-mob-replies-dot');
      if (mobDot) {
        mobDot.textContent = String(unreadCount);
        mobDot.hidden = unreadCount === 0;
      }

      // Continue Reading Section
      const contSec = document.getElementById('member-continue-section');
      const contList = document.getElementById('member-continue-list');
      const progMap = getAllProgress();
      const inProgress = memberWritings
        .filter(w => progMap[w.slug] && progMap[w.slug].percent >= 6 && progMap[w.slug].percent < 95)
        .slice(0, 2);
      if (contSec && contList) {
        if (inProgress.length) {
          contSec.hidden = false;
          contList.innerHTML = inProgress.map(w => {
            const pct = progMap[w.slug].percent;
            const href = 'writing.html?slug=' + encodeURIComponent(w.slug);
            return (
              '<article class="studio-wcard">' +
                '<div class="studio-wcard__media-wrap">' +
                  '<a href="' + href + '" class="studio-wcard__media"><img src="' + getCoverSrc(w) + '" width="640" height="360" loading="lazy" decoding="async" alt=""></a>' +
                  '<span class="studio-wcard__badge studio-wcard__badge--live"><span class="studio-wcard__badge-dot" aria-hidden="true"></span>' + pct + '% Read</span>' +
                '</div>' +
                '<div class="studio-wcard__body">' +
                  '<div class="studio-wcard__eyebrow"><span class="studio-wcard__cat">' + escHtml(w.category) + '</span><span class="studio-wcard__dot">&middot;</span><span>' + escHtml(calcReadTime(w.body)) + '</span></div>' +
                  '<h3 class="studio-wcard__title"><a href="' + href + '">' + escHtml(w.title) + '</a></h3>' +
                  '<div class="writing-card__resume-bar" style="margin-bottom:1.15rem;"><span style="width:' + pct + '%"></span></div>' +
                  '<div class="studio-wcard__actions">' +
                    '<a href="' + href + '" class="studio-wcard__pill studio-wcard__pill--primary" style="text-decoration:none;">Continue Reading &rarr;</a>' +
                  '</div>' +
                '</div>' +
              '</article>'
            );
          }).join('');
        } else {
          contSec.hidden = true;
        }
      }

      // Private Writings & Private Books Explicitly Shared With This Member
      const privSec = document.getElementById('member-private-section');
      const privList = document.getElementById('member-private-list');
      if (privSec && privList && sess && sess.email) {
        const myEmail = String(sess.email).trim().toLowerCase();
        const myPrivWritings = memberWritings.filter(w =>
          isPrivateItem(w) && (sess.role === 'admin' || normalizeAllowedUsers(w.allowed_users).includes(myEmail))
        );
        let myPrivBooks = [];
        try {
          const bArr = Array.isArray(memberBooks) && memberBooks.length
            ? memberBooks
            : JSON.parse(localStorage.getItem('duburi_books_v57_store') || '[]');
          if (Array.isArray(bArr)) {
            myPrivBooks = bArr.filter(b =>
              b && b.status !== 'draft' && isPrivateItem(b) &&
              (sess.role === 'admin' || normalizeAllowedUsers(b.allowed_users).includes(myEmail))
            );
          }
        } catch (_) {}

        const cards = []
          .concat(myPrivWritings.map(w =>
            '<a href="writing.html?slug=' + encodeURIComponent(w.slug) + '" class="member-private-card">' +
              '<span class="eco-tag eco-tag--live">&#128274; Private Writing</span>' +
              '<strong>' + escHtml(w.title) + '</strong>' +
              '<span>' + escHtml(w.category) + ' &middot; Open &rarr;</span>' +
            '</a>'
          ))
          .concat(myPrivBooks.map(b =>
            '<a href="book.html?slug=' + encodeURIComponent(b.slug) + '" class="member-private-card">' +
              '<span class="eco-tag eco-tag--live">&#128274; Private Book</span>' +
              '<strong>' + escHtml(b.title_en || b.title_bn) + '</strong>' +
              '<span>' + escHtml(b.category || 'Book') + ' &middot; Read Book &rarr;</span>' +
            '</a>'
          ));

        if (cards.length) {
          privSec.hidden = false;
          privList.innerHTML = cards.join('');
        } else {
          privSec.hidden = true;
        }
      }

      // Saved Writings List
      const savedHost = document.getElementById('member-saved-list');
      if (savedHost) {
        const savedWritings = memberWritings.filter(w => memberSavedIds.includes(w.id));
        if (!savedWritings.length) {
          savedHost.innerHTML =
            '<div class="admin-empty">' +
              '<p>No saved writings yet. Click <strong>Save</strong> on any writing to build your quiet reading collection.</p>' +
              '<a href="writings.html" class="btn btn--coral btn--sm" style="margin-top:1.25rem;">Explore Writings &rarr;</a>' +
            '</div>';
        } else {
          savedHost.innerHTML = savedWritings.map(w => {
            const href = 'writing.html?slug=' + encodeURIComponent(w.slug);
            return (
              '<article class="studio-wcard">' +
                '<div class="studio-wcard__media-wrap">' +
                  '<a href="' + href + '" class="studio-wcard__media"><img src="' + getCoverSrc(w) + '" width="640" height="360" loading="lazy" decoding="async" alt=""></a>' +
                  '<span class="studio-wcard__badge studio-wcard__badge--live"><span class="studio-wcard__badge-dot" aria-hidden="true"></span>Saved</span>' +
                '</div>' +
                '<div class="studio-wcard__body">' +
                  '<div class="studio-wcard__eyebrow"><span class="studio-wcard__cat">' + escHtml(w.category) + '</span><span class="studio-wcard__dot">&middot;</span><time>' + escHtml(formatDate(w.published_at)) + '</time></div>' +
                  '<h3 class="studio-wcard__title"><a href="' + href + '">' + escHtml(w.title) + '</a></h3>' +
                  (w.bn_subtitle ? '<p class="studio-wcard__bn">' + escHtml(w.bn_subtitle) + '</p>' : '') +
                  '<p class="studio-wcard__excerpt">' + escHtml(w.excerpt) + '</p>' +
                  '<div class="studio-wcard__actions">' +
                    '<a href="' + href + '" class="studio-wcard__pill studio-wcard__pill--primary" style="text-decoration:none;">Read Writing &rarr;</a>' +
                    '<button type="button" class="studio-wcard__pill studio-wcard__pill--muted" data-unsave-id="' + escHtml(w.id) + '">Remove</button>' +
                  '</div>' +
                '</div>' +
              '</article>'
            );
          }).join('');
        }
      }
    }

    async function fetchMemberBooksSafe() {
      try {
        const res = await fetch('/api/books', {
          credentials: 'include',
          headers: buildDuburiAuthHeaders({ 'Accept': 'application/json' })
        });
        const ct = (res.headers.get('Content-Type') || '').toLowerCase();
        if (res.ok && ct.includes('application/json')) {
          const data = await res.json();
          if (data && data.ok && Array.isArray(data.books)) return data.books;
        }
      } catch (_) {}
      try {
        const raw = localStorage.getItem('duburi_books_v57_store');
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
      } catch (_) {
        return [];
      }
    }

    async function refreshMemberData() {
      const [wList, cList, sIds, bList] = await Promise.all([
        fetchWritings(false),
        fetchComments(),
        fetchSavedWritingIds(),
        fetchMemberBooksSafe()
      ]);
      memberWritings = wList;
      memberComments = cList;
      memberSavedIds = sIds;
      memberBooks = bList;
      renderMemberData();
    }

    function bindMemberControls() {
      if (memberBound) return;
      memberBound = true;

      memberDash.addEventListener('click', async function (e) {
        const navBtn = e.target.closest('[data-member-nav]');
        if (navBtn) {
          switchMemberView(navBtn.getAttribute('data-member-nav') || 'overview');
          return;
        }
        const delBtn = e.target.closest('[data-member-del-cmt]');
        if (delBtn) {
          const cid = delBtn.getAttribute('data-member-del-cmt');
          if (!window.confirm('Delete this comment permanently?')) return;
          try {
            await deleteComment(cid);
            showToast('Comment deleted.');
            await refreshMemberData();
          } catch (err) {
            showToast(err.message || 'Delete failed.', true);
          }
          return;
        }
        const unsaveBtn = e.target.closest('[data-unsave-id]');
        if (unsaveBtn) {
          const wid = unsaveBtn.getAttribute('data-unsave-id');
          const w = memberWritings.find(x => x.id === wid);
          if (w) {
            await toggleBookmark(w);
            showToast('Removed from Saved Writings.');
            await refreshMemberData();
          }
        }
      });

      memberDash.addEventListener('submit', async function (e) {
        const repForm = e.target.closest('[data-member-reply-root]');
        if (repForm) {
          e.preventDefault();
          const rid = repForm.getAttribute('data-member-reply-root');
          const threads = groupThreads(memberComments);
          const th = threads.find(t => t.root.id === rid);
          const ta = repForm.querySelector('textarea');
          const btn = repForm.querySelector('button[type="submit"]');
          if (!th || !ta) return;
          if (btn) btn.disabled = true;
          try {
            await postReply(th.root, th.replies, ta.value);
            ta.value = '';
            showToast('Reply sent to Duburi Admin.');
            await refreshMemberData();
          } catch (err) {
            showToast(err.message || 'Could not send reply.', true);
          } finally {
            if (btn) btn.disabled = false;
          }
        }
      });

      memberDash.querySelectorAll('.js-member-signout').forEach(function (b) {
        b.addEventListener('click', function () {
          signOut();
          memberDash.hidden = true;
          authGate.hidden = false;
          if (signinForm) signinForm.reset();
          if (signupForm) signupForm.reset();
          window.scrollTo({ top: 0, behavior: 'auto' });
          showToast('Signed out cleanly.');
        });
      });

      const profForm = document.getElementById('member-profile-form');
      if (profForm) {
        profForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          try {
            const updated = await updateOwnProfile(
              document.getElementById('mp-name').value,
              document.getElementById('mp-bio').value,
              document.getElementById('mp-gender')?.value || ''
            );
            const hName = document.getElementById('member-hero-name');
            const hAv = document.getElementById('member-hero-avatar');
            if (hName) hName.textContent = updated.name;
            if (hAv) hAv.textContent = getInitial(updated.name);
            showToast('Profile updated.');
            await refreshMemberData();
          } catch (err) {
            showToast(err.message || 'Could not update profile.', true);
          }
        });
      }

      const pwForm = document.getElementById('member-password-form');
      if (pwForm) {
        pwForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          const cur = document.getElementById('mp-cur-pw').value;
          const nw = document.getElementById('mp-new-pw').value;
          const cf = document.getElementById('mp-conf-pw').value;
          if (nw !== cf) { showToast('New passwords do not match.', true); return; }
          try {
            await updateOwnPassword(cur, nw);
            pwForm.reset();
            showToast('Password updated successfully.');
          } catch (err) {
            showToast(err.message || 'Could not update password.', true);
          }
        });
      }
    }

    async function bootMemberDashboard() {
      let sess = getSession();
      if (!sess) {
        authGate.hidden = false;
        memberDash.hidden = true;
        const reqAuthTab = (new URLSearchParams(window.location.search).get('tab') || '').toLowerCase();
        if (reqAuthTab === 'signup') switchAuthTab('signup');
        return;
      }
      try {
        sess = await refreshCloudSessionProfile(sess);
      } catch (err) {
        showToast(err.message, true);
        authGate.hidden = false;
        memberDash.hidden = true;
        return;
      }

      if (hasStudioAccess(sess.role) && urlParams.get('view') !== 'member') {
        const reqT = (urlParams.get('tab') || '').toLowerCase();
        if (reqT === 'messages') { window.location.href = 'messages.html'; return; }
        const destV = reqT === 'notifications' ? '?view=notifications'
          : (reqT === 'profile' ? '?view=settings' : '');
        window.location.href = 'admin.html' + destV;
        return;
      }

      authGate.hidden = true;
      memberDash.hidden = false;

      setTxt('member-hero-avatar', getInitial(sess.name));
      setTxt('member-hero-name', sess.name || 'Duburi Member');
      setTxt('member-hero-email', sess.email);
      setTxt('member-role-pill', getRoleLabel(sess.role));
      setTxt('member-since-text', sess.created_at ? ('Joined ' + formatDateTime(sess.created_at)) : '');
      const myBadges = getUserBadges(sess);
      const heroBadgesEl = document.getElementById('member-hero-badges');
      if (heroBadgesEl) heroBadgesEl.innerHTML = myBadges.map(b => renderBadgePillHtml(b, { size: 'sm' })).join('');
      const bSec = document.getElementById('member-badges-section');
      const bGrid = document.getElementById('member-badges-grid');
      if (bSec && bGrid) {
        if (myBadges.length) {
          bSec.hidden = false;
          bGrid.innerHTML = myBadges.map(function (b) {
            const ic = BADGE_ICONS[b.icon] || BADGE_ICONS.compass;
            return (
              '<div class="member-badge-tile">' +
                '<span class="member-badge-tile__ic duburi-badge--' + escHtml(b.color || 'ocean') + '" aria-hidden="true">' + ic + '</span>' +
                '<div class="member-badge-tile__meta">' +
                  '<div class="member-badge-tile__name">' + escHtml(b.name) + '</div>' +
                  '<div class="member-badge-tile__short">' + escHtml(b.short) + '</div>' +
                '</div>' +
              '</div>'
            );
          }).join('');
        } else {
          bSec.hidden = true;
        }
      }

      const mpName = document.getElementById('mp-name');
      const mpEmail = document.getElementById('mp-email');
      const mpBio = document.getElementById('mp-bio');
      if (mpName) mpName.value = sess.name || '';
      if (mpEmail) mpEmail.value = sess.email || '';
      if (mpBio) mpBio.value = sess.bio || '';
      const mpGen = document.getElementById('mp-gender');
      if (mpGen) mpGen.value = sess.gender || '';

      const studioShortcut = document.getElementById('member-studio-shortcut');
      const studioHeroBtn = document.getElementById('member-hero-studio-btn');
      const staff = hasStudioAccess(sess.role);
      if (studioShortcut) studioShortcut.hidden = !staff;
      if (studioHeroBtn) studioHeroBtn.hidden = !staff;

      bindMemberControls();
      let hasPendingInquiry = false;
      try { hasPendingInquiry = Boolean(sessionStorage.getItem('duburi_pending_access_v94')); } catch (_) {}
      const reqTab = (urlParams.get('tab') || (window.location.hash ? window.location.hash.slice(1) : '')).toLowerCase();
      if (reqTab === 'messages') { window.location.href = 'messages.html'; return; }
      if (['overview', 'notifications', 'purchases', 'saved', 'profile'].includes(reqTab)) {
        switchMemberView(reqTab);
      } else if (hasPendingInquiry) {
        switchMemberView('messages');
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
      try {
        await refreshMemberData();
      } catch (_) {}
    }

    await bootMemberDashboard();
  }

  /* ========================================================================
     PAGE 4: ROLE-AWARE EDITORIAL STUDIO (admin.html)
     - Supports Admin, Moderator & Writer, and Writer cleanly!
     - Comments & Replies Inbox + Users & Role Management (Admin-only actions)
     ======================================================================== */
  async function initAdminPage() {
    const gate = document.getElementById('admin-login-gate');
    const studio = document.getElementById('admin-studio');
    if (!gate || !studio) return;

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
          const sess = await signIn(
            document.getElementById('admin-email').value,
            document.getElementById('admin-password').value
          );
          if (!hasStudioAccess(sess.role)) {
            window.location.href = 'account.html';
            return;
          }
          showToast('Welcome back to Duburi Studio.');
          window.duburiSwitchAdminView = switchAdminView;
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
    let allUsers = [];
    let allQuizSubs = [];
    let quizSubFilter = 'all';
    let quizSubArticle = 'all';
    let quizSubSearch = '';
    let filterStatus = 'all';
    let searchQuery = '';
    let commentFilter = 'all';
    let commentSearch = '';
    let userFilter = 'all';
    let userSearch = '';
    let editingId = null;
    let editorUnsavedUploads = new Set();

    function cleanupUnsavedWritingUploads() {
      if (!editorUnsavedUploads.size) return;
      const toDel = Array.from(editorUnsavedUploads);
      editorUnsavedUploads.clear();
      deleteR2MediaUrls(toDel);
    }
    let editorAccessLevel = 'members';
    let editorAllowedUsers = [];
    let editorAccessSearch = '';
    let editorCoverData = '';
    let editorInlineMap = {};
    let editorQuizData = [];
    let quizBuilderApi = null;
    let pendingModalAction = null;

    function openConfirmModal(heading, bodyHtml, confirmLabel, onConfirm) {
      const modal = document.getElementById('admin-delete-modal');
      const hEl = document.getElementById('del-modal-heading');
      const bEl = document.getElementById('del-modal-body');
      const cBtn = document.getElementById('del-confirm-btn');
      if (!modal) return;
      if (hEl) hEl.textContent = heading;
      if (bEl) bEl.innerHTML = bodyHtml;
      if (cBtn) cBtn.textContent = confirmLabel || 'Confirm Delete';
      pendingModalAction = onConfirm;
      modal.hidden = false;
    }

    function applyStudioPermissions(role) {
      const allowWrite = canWrite(role);
      const allowComments = canManageComments(role);
      const allowViewUsers = canViewUsers(role);
      const allowBadges = canManageUsers(role);
      const allowSettings = role === 'admin';

      studio.querySelectorAll('[data-requires-perm]').forEach(function (el) {
        const perm = el.getAttribute('data-requires-perm');
        let ok = true;
        if (perm === 'write') ok = allowWrite;
        else if (perm === 'comments') ok = allowComments;
        else if (perm === 'view-users') ok = allowViewUsers;
        else if (perm === 'badges') ok = allowBadges;
        else if (perm === 'settings') ok = allowSettings;
        el.hidden = !ok;
      });

      const commSec = studio.querySelector('[data-staff-section="community"]');
      if (commSec) commSec.hidden = !allowComments && !allowViewUsers;

      const modNotice = document.getElementById('users-mod-notice');
      if (modNotice) modNotice.hidden = !(role === 'moderator');

      const sbRole = document.getElementById('studio-sidebar-role');
      if (sbRole) sbRole.textContent = getRoleLabel(role);
    }

    function syncFilterUI() {
      studio.querySelectorAll('[data-status-filter]').forEach(function (b) {
        b.classList.toggle('is-active', (b.getAttribute('data-status-filter') || 'all') === filterStatus);
      });
    }

    function switchAdminView(view) {
      if (view === 'messages') {
        window.location.href = 'messages.html';
        return;
      }
      const sess = getSession();
      if (sess) {
        if ((view === 'writings' || view === 'editor' || view === 'books' || view === 'courses') && !canWrite(sess.role)) view = 'comments';
        if ((view === 'comments' || view === 'messages' || view === 'quiz-submissions') && !canManageComments(sess.role)) view = 'writings';
        if (view === 'users' && !canViewUsers(sess.role)) view = canWrite(sess.role) ? 'writings' : 'comments';
        if (view === 'badges' && !canManageUsers(sess.role)) view = canWrite(sess.role) ? 'writings' : 'comments';
        if ((view === 'settings' || view === 'categories') && sess.role !== 'admin') view = canWrite(sess.role) ? 'writings' : 'comments';
      }
      studio.querySelectorAll('[data-admin-nav]').forEach(function (b) {
        const navView = b.getAttribute('data-admin-nav');
        const navFilter = b.getAttribute('data-nav-filter');
        if (view === 'writings' && navView === 'writings' && navFilter) {
          const isMobileTab = b.classList.contains('studio-mobile-tab');
          b.classList.toggle('is-active', isMobileTab ? true : navFilter === filterStatus);
        } else {
          b.classList.toggle('is-active', navView === view);
        }
      });
      studio.querySelectorAll('[data-admin-view]').forEach(function (p) {
        const show = p.getAttribute('data-admin-view') === view;
        p.hidden = !show;
        if (show && typeof window.duburiAnimateIn === 'function') window.duburiAnimateIn(p);
      });
      const isMsgView = view === 'messages';
      studio.classList.toggle('is-messages-view', isMsgView);
      document.documentElement.classList.toggle('is-admin-messages-open', isMsgView);
      document.body.classList.toggle('is-admin-messages-open', isMsgView);
      if (view === 'books' && window.DuburiBooksAdmin && typeof window.DuburiBooksAdmin.refresh === 'function') {
        window.DuburiBooksAdmin.refresh();
      }
      window.dispatchEvent(new CustomEvent('duburi:admin-view', { detail: { view: view } }));
      if (view === 'comments') {
        const hadUnread = allComments.some(c => c && c.author_role !== 'admin' && c.author_role !== 'moderator' && c.is_read_by_admin === false);
        if (hadUnread) {
          allComments.forEach(c => {
            if (c && c.author_role !== 'admin' && c.author_role !== 'moderator') c.is_read_by_admin = true;
          });
          markAdminCommentsRead().then(function () {
            updateMetrics();
            renderAdminComments();
          });
          updateMetrics();
        }
      }
    }

    function updateMetrics() {
      const total = writings.length;
      const pub = writings.filter(w => w.status === 'published').length;
      const drafts = total - pub;
      const threads = groupThreads(allComments);
      const unreadAdminCount = threads.filter(t => t.hasUnreadForAdmin).length;
      const membersCount = allUsers.filter(u => u.role === 'user').length;
      const staffCount = allUsers.filter(u => u.role === 'writer' || u.role === 'moderator').length;
      const blockedCount = allUsers.filter(u => u.is_blocked).length;

      setTxt('kpi-total', total);
      setTxt('kpi-published', pub);
      setTxt('kpi-comments', threads.length);
      setTxt('kpi-users', allUsers.length);
      setTxt('nav-count-all', total);
      setTxt('nav-count-pub', pub);
      setTxt('nav-count-draft', drafts);
      setTxt('nav-count-users', allUsers.length);
      setTxt('ukpi-total', allUsers.length);
      setTxt('ukpi-members', membersCount);
      setTxt('ukpi-staff', staffCount);
      setTxt('ukpi-blocked', blockedCount);
      setTxt('nav-count-badges', readBadges().length);
      const curCats = readCustomCategories();
      setTxt('nav-count-categories', curCats.writing.length + curCats.book.length);
      const settings = readSiteSettings();
      const featPubCount = writings.filter(w => w.status === 'published' && w.featured).length;
      const deskIn = document.getElementById('home-featured-desktop');
      const mobIn = document.getElementById('home-featured-mobile');
      if (deskIn) deskIn.value = String(settings.homeFeaturedDesktop);
      if (mobIn) mobIn.value = String(settings.homeFeaturedMobile);
      const featSum = document.getElementById('home-featured-summary');
      if (featSum) {
        const shownDesk = Math.min(featPubCount, settings.homeFeaturedDesktop);
        const shownMob = Math.min(featPubCount, settings.homeFeaturedMobile);
        if (settings.homeFeaturedDesktop === 0 && settings.homeFeaturedMobile === 0) {
          featSum.textContent = 'Hidden on both Desktop & Mobile Homepage (set > 0 to display).';
        } else if (featPubCount > 0) {
          featSum.textContent = featPubCount + ' featured published · Showing ' + shownDesk + ' on Desktop & ' + shownMob + ' on Mobile (0 hides).';
        } else {
          featSum.textContent = 'Showing up to ' + settings.homeFeaturedDesktop + ' on Desktop & ' + settings.homeFeaturedMobile + ' on Mobile (set 0 to hide).';
        }
      }

      const cmtBadge = document.getElementById('nav-count-comments');
      if (cmtBadge) {
        cmtBadge.textContent = String(unreadAdminCount > 0 ? unreadAdminCount : threads.length);
        cmtBadge.classList.toggle('studio-nav__count--alert', unreadAdminCount > 0);
      }
      const mobCmtDot = document.getElementById('mob-comments-dot');
      if (mobCmtDot) {
        mobCmtDot.textContent = String(unreadAdminCount);
        mobCmtDot.hidden = unreadAdminCount === 0;
      }
      const unrevQuizCount = allQuizSubs.filter(s => !s.is_reviewed).length;
      const qSubBadge = document.getElementById('nav-count-quiz-subs');
      if (qSubBadge) {
        qSubBadge.textContent = String(unrevQuizCount > 0 ? unrevQuizCount : allQuizSubs.length);
        qSubBadge.classList.toggle('studio-nav__count--alert', unrevQuizCount > 0);
      }
      const mobQuizDot = document.getElementById('mob-quiz-dot');
      if (mobQuizDot) {
        mobQuizDot.textContent = String(unrevQuizCount);
        mobQuizDot.hidden = unrevQuizCount === 0;
      }
    }

    function renderAdminList() {
      const listEl = document.getElementById('admin-writings-list');
      if (!listEl) return;
      const sess = getSession();
      const allowDel = Boolean(sess && canDeleteWritings(sess.role));

      const allowFeature = Boolean(sess && sess.role === 'admin');
      const filtered = writings.filter(function (w) {
        if (filterStatus === 'featured' && !w.featured) return false;
        else if (filterStatus !== 'all' && filterStatus !== 'featured' && w.status !== filterStatus) return false;
        if (searchQuery) {
          const hay = (w.title + ' ' + (w.alt_title || '') + ' ' + (w.series_name || '') + ' ' + w.category + ' ' + w.bn_subtitle + ' ' + w.excerpt).toLowerCase();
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
        const readMins = calcReadTime(w.body).replace(/\s*read$/i, '');
        const cmtCount = allComments.filter(c => c.writing_id === w.id && !c.parent_id).length;
        const viewHref = 'writing.html?slug=' + encodeURIComponent(w.slug);
        return (
          '<article class="studio-wcard">' +
            '<div class="studio-wcard__media-wrap">' +
              '<a href="' + viewHref + '" class="studio-wcard__media" aria-label="Open ' + escHtml(w.title) + '">' +
                '<img src="' + getCoverSrc(w) + '" width="640" height="360" loading="lazy" decoding="async" alt="">' +
              '</a>' +
              '<span class="studio-wcard__badge ' + (isPub ? 'studio-wcard__badge--live' : 'studio-wcard__badge--draft') + '">' +
                '<span class="studio-wcard__badge-dot" aria-hidden="true"></span>' +
                (isPub ? 'Published' : 'Draft') +
              '</span>' +
              '<a href="' + viewHref + '" class="studio-wcard__corner-link" aria-label="View live writing" title="View live writing">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                  '<line x1="7" y1="17" x2="17" y2="7"/>' +
                  '<polyline points="7 7 17 7 17 17"/>' +
                '</svg>' +
              '</a>' +
            '</div>' +
            '<div class="studio-wcard__body">' +
              '<div class="studio-wcard__eyebrow">' +
                '<span class="studio-wcard__cat">' + escHtml(w.category) + '</span>' +
                '<span class="studio-wcard__dot" aria-hidden="true">&middot;</span>' +
                '<time datetime="' + escHtml(w.published_at) + '">' + escHtml(formatDate(w.published_at)) + '</time>' +
                (hasBilingualVersion(w) ? '<span class="writing-lang-pill">EN &middot; বাংলা</span>' : '') +
                (isPrivateItem(w) ? '<span class="eco-tag eco-tag--live">&#128274; Private (' + normalizeAllowedUsers(w.allowed_users).length + ')</span>' : '') +
              '</div>' +
              (function () {
                const si = getSeriesInfo(w, writings);
                return si
                  ? '<div class="studio-wcard__series-tag">' + escHtml(si.name) + ' &middot; ' + escHtml(si.labelEn) + '</div>'
                  : '';
              })() +
              '<h3 class="studio-wcard__title"><a href="' + viewHref + '">' + escHtml(w.title) + '</a></h3>' +
              (w.bn_subtitle ? '<p class="studio-wcard__bn">' + escHtml(w.bn_subtitle) + '</p>' : '') +
              '<p class="studio-wcard__excerpt">' + escHtml(w.excerpt) + '</p>' +
              '<div class="studio-wcard__tiles" aria-label="Writing statistics">' +
                '<div class="studio-wcard__tile">' +
                  '<span class="studio-wcard__tile-label">Read Time</span>' +
                  '<span class="studio-wcard__tile-val">' + escHtml(readMins) + '</span>' +
                '</div>' +
                '<div class="studio-wcard__tile">' +
                  '<span class="studio-wcard__tile-label">Likes</span>' +
                  '<span class="studio-wcard__tile-val">' + (Number(w.likes) || 0) + '</span>' +
                '</div>' +
                '<div class="studio-wcard__tile">' +
                  '<span class="studio-wcard__tile-label">Comments</span>' +
                  '<span class="studio-wcard__tile-val">' + cmtCount + '</span>' +
                '</div>' +
              '</div>' +
              (function () {
                const auth = resolveWritingAuthor(w);
                const bh = auth.badges.slice(0, 2).map(b => renderBadgePillHtml(b, { size: 'sm' })).join('');
                return '<div class="studio-wcard__author">By <strong>' + escHtml(auth.name) + '</strong>' + (bh ? ' <span class="duburi-badge-list">' + bh + '</span>' : '') + '</div>';
              })() +
              '<div class="studio-wcard__actions">' +
                '<button type="button" class="studio-wcard__pill studio-wcard__pill--primary" data-edit-id="' + escHtml(w.id) + '">Edit Writing</button>' +
                (allowFeature
                  ? '<button type="button" class="studio-wcard__feat-btn' + (w.featured ? ' is-featured' : '') + '" data-toggle-featured="' + escHtml(w.id) + '" aria-pressed="' + Boolean(w.featured) + '" title="' + (w.featured ? 'Remove from Homepage Featured' : 'Feature on Homepage') + '">' + (w.featured ? '&#9733;' : '&#9734;') + '</button>'
                  : '') +
                (allowFeature
                  ? '<button type="button" class="studio-wcard__feat-btn' + (isPrivateItem(w) ? ' is-featured' : '') + '" data-manage-writing-access="' + escHtml(w.id) + '" title="' + (isPrivateItem(w) ? ('Private (' + normalizeAllowedUsers(w.allowed_users).length + ' users) — Manage Access') : 'Members Only — Manage Private Access') + '" aria-label="Manage user access"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></button>'
                  : '') +
                '<button type="button" class="studio-wcard__pill studio-wcard__pill--muted" data-toggle-status="' + escHtml(w.id) + '">' + (isPub ? 'Unpublish' : 'Publish') + '</button>' +
                (allowDel
                  ? '<button type="button" class="studio-wcard__icon-del" data-delete-id="' + escHtml(w.id) + '" aria-label="Delete writing" title="Delete writing">' +
                      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                        '<polyline points="3 6 5 6 21 6"/>' +
                        '<path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>' +
                      '</svg>' +
                    '</button>'
                  : '') +
              '</div>' +
            '</div>' +
          '</article>'
        );
      }).join('');
    }

    function renderAdminComments() {
      const host = document.getElementById('admin-comments-list');
      if (!host) return;
      const threads = groupThreads(allComments).filter(function (th) {
        if (commentFilter === 'pending' && !th.needsAdminReply) return false;
        if (commentFilter === 'replied' && th.needsAdminReply) return false;
        if (commentSearch) {
          const hay = (
            th.root.author_name + ' ' + th.root.author_email + ' ' +
            th.root.writing_title + ' ' + th.root.body + ' ' +
            th.replies.map(r => r.body).join(' ')
          ).toLowerCase();
          if (!hay.includes(commentSearch)) return false;
        }
        return true;
      });

      if (!threads.length) {
        host.innerHTML = '<div class="admin-empty"><p>No comment threads match this filter.</p></div>';
        return;
      }

      host.innerHTML = threads.map(function (th) {
        const root = th.root;
        const href = 'writing.html?slug=' + encodeURIComponent(root.writing_slug);
        return (
          '<article class="studio-thread-card' + (th.hasUnreadForAdmin ? ' is-unread' : '') + '">' +
            '<div class="studio-thread-card__top">' +
              '<div>' +
                '<a href="' + href + '" class="studio-thread-card__writing">' + escHtml(root.writing_title || 'Duburi Writing') + ' &#8599;</a>' +
                '<div class="studio-thread-card__sub">Started by <strong>' + escHtml(root.author_name) + '</strong> (' + escHtml(root.author_email) + ') &middot; ' + escHtml(formatDateTime(th.lastActivity)) + '</div>' +
              '</div>' +
              '<div class="studio-thread-card__badges">' +
                (th.hasUnreadForAdmin
                  ? '<span class="cmt-nm-icon-btn is-new" title="New comment" aria-label="New comment">' +
                      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="currentColor"/></svg>' +
                    '</span>'
                  : (th.needsAdminReply
                    ? '<span class="cmt-nm-icon-btn is-viewed" title="Viewed" aria-label="Viewed">' +
                        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>' +
                      '</span>'
                    : '<span class="cmt-nm-icon-btn is-replied" title="Replied" aria-label="Replied">' +
                        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>' +
                      '</span>')) +
                '<button type="button" class="cmt-nm-icon-btn cmt-nm-icon-btn--trash" data-admin-del-cmt="' + escHtml(root.id) + '" aria-label="Delete comment thread" title="Delete comment thread">' +
                  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                    '<polyline points="3 6 5 6 21 6"/>' +
                    '<path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>' +
                  '</svg>' +
                '</button>' +
              '</div>' +
            '</div>' +
            '<div class="studio-thread-card__msgs">' +
              renderCommentBubbleHtml(root, false) +
              th.replies.map(r => renderCommentBubbleHtml(r, true)).join('') +
            '</div>' +
            '<form class="studio-thread-reply-form" data-admin-reply-root="' + escHtml(root.id) + '">' +
              '<textarea class="cmt-textarea cmt-textarea--sm" rows="2" required maxlength="2000" placeholder="Reply to ' + escHtml(root.author_name) + ' (appears immediately in their Member Dashboard)..."></textarea>' +
              '<div class="studio-thread-reply-form__foot">' +
                '<a href="' + href + '#writing-comments-section" class="studio-text-link">View on Writing &#8599;</a>' +
                '<button type="submit" class="studio-btn studio-btn--primary">Send Reply &rarr;</button>' +
              '</div>' +
            '</form>' +
          '</article>'
        );
      }).join('');
    }

    function renderAdminRolesManager() {
      const host = document.getElementById('admin-roles-list');
      const pill = document.getElementById('admin-roles-count-pill');
      const roles = readRolesCatalog();
      if (pill) pill.textContent = '(' + roles.length + (roles.length === 1 ? ' role)' : ' roles)');
      if (!host) return;

      host.innerHTML = roles.map(function (r) {
        const isAdm = r.slug === 'admin';
        const disAttr = isAdm ? ' disabled' : '';
        return (
          '<div class="role-perm-card" data-role-slug="' + escHtml(r.slug) + '">' +
            '<div class="role-perm-card__head">' +
              '<div>' +
                '<strong class="role-perm-card__name">' + escHtml(r.name) + '</strong>' +
                '<span class="role-perm-card__slug">' + escHtml(r.slug) + (r.is_system ? ' &middot; Built-in' : ' &middot; Custom') + '</span>' +
              '</div>' +
              (!r.is_system
                ? '<button type="button" class="badge-del-btn" data-role-del="' + escHtml(r.slug) + '">Delete</button>'
                : '<span class="eco-tag">Core Role</span>') +
            '</div>' +
            '<div class="role-perm-chips">' +
              '<label class="role-perm-chip' + (r.can_upload_media ? ' is-on' : '') + '">' +
                '<input type="checkbox" data-role-perm="can_upload_media"' + (r.can_upload_media ? ' checked' : '') + disAttr + '>' +
                '<span>Can Upload Media</span>' +
              '</label>' +
              '<label class="role-perm-chip' + (r.can_write ? ' is-on' : '') + '">' +
                '<input type="checkbox" data-role-perm="can_write"' + (r.can_write ? ' checked' : '') + disAttr + '>' +
                '<span>Write Articles</span>' +
              '</label>' +
              '<label class="role-perm-chip' + (r.can_publish_books ? ' is-on' : '') + '">' +
                '<input type="checkbox" data-role-perm="can_publish_books"' + (r.can_publish_books ? ' checked' : '') + disAttr + '>' +
                '<span>Publish Books</span>' +
              '</label>' +
              '<label class="role-perm-chip' + (r.can_manage_comments ? ' is-on' : '') + '">' +
                '<input type="checkbox" data-role-perm="can_manage_comments"' + (r.can_manage_comments ? ' checked' : '') + disAttr + '>' +
                '<span>Moderate Comments</span>' +
              '</label>' +
              '<label class="role-perm-chip' + (r.can_access_dashboard ? ' is-on' : '') + '">' +
                '<input type="checkbox" data-role-perm="can_access_dashboard"' + (r.can_access_dashboard ? ' checked' : '') + disAttr + '>' +
                '<span>Dashboard Access</span>' +
              '</label>' +
            '</div>' +
          '</div>'
        );
      }).join('');
    }

        function renderAdminUsers() {
      const host = document.getElementById('admin-users-list');
      if (!host) return;
      const sess = getSession();
      const isSuperAdmin = Boolean(sess && canManageUsers(sess.role));

      const filtered = allUsers.filter(function (u) {
        if (userFilter === 'user' && u.role !== 'user') return false;
        if (userFilter === 'staff' && !hasStudioAccess(u.role)) return false;
        if (userFilter === 'blocked' && !u.is_blocked) return false;
        if (userSearch) {
          const hay = (u.name + ' ' + u.email + ' ' + u.role).toLowerCase();
          if (!hay.includes(userSearch)) return false;
        }
        return true;
      });

      if (!filtered.length) {
        host.innerHTML = '<div class="admin-empty"><p>No users match this filter.</p></div>';
        return;
      }

      host.innerHTML = filtered.map(function (u) {
        const isTargetAdmin = u.role === 'admin';
        const cmtTotal = allComments.filter(c => c.user_id === u.id || (c.author_email && c.author_email.toLowerCase() === u.email.toLowerCase())).length;
        const bh = renderUserBadgesHtml(u, { size: 'sm' });

        const topRightActionsHtml =
          '<div class="user-card__top-right">' +
            '<span class="user-status-pill ' + (u.is_blocked ? 'user-status-pill--blocked' : 'user-status-pill--active') + '">' +
              (u.is_blocked ? 'Blocked' : 'Active') +
            '</span>' +
            ((isSuperAdmin && !isTargetAdmin)
              ? '<button type="button" class="user-nm-block-btn' + (u.is_blocked ? ' is-blocked' : '') + '" data-user-block="' + escHtml(u.id) + '">' + (u.is_blocked ? 'Unblock' : 'Block') + '</button>' +
                '<button type="button" class="cmt-nm-icon-btn cmt-nm-icon-btn--trash" data-user-remove="' + escHtml(u.id) + '" aria-label="Remove user permanently" title="Remove user permanently">' +
                  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                    '<polyline points="3 6 5 6 21 6"/>' +
                    '<path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>' +
                  '</svg>' +
                '</button>'
              : '') +
          '</div>';

        const controlsHtml = isSuperAdmin
          ? (function () {
              const catalog = readBadges();
              const uBadges = Array.isArray(u.badges) ? u.badges : defaultBadgesForRole(u.role);
              const badgeChips = catalog.map(function (b) {
                const active = uBadges.includes(b.id);
                const ic = BADGE_ICONS[b.icon] || BADGE_ICONS.compass;
                return (
                  '<button type="button" class="assign-badge-chip' + (active ? ' is-assigned' : '') + '" data-toggle-user-badge="' + escHtml(u.id) + '" data-badge-id="' + escHtml(b.id) + '" aria-pressed="' + active + '">' +
                    '<span class="assign-badge-chip__ic" aria-hidden="true">' + ic + '</span>' +
                    '<span>' + escHtml(b.short) + '</span>' +
                    '<span class="assign-badge-chip__chk" aria-hidden="true">' + (active ? '&#10003;' : '+') + '</span>' +
                  '</button>'
                );
              }).join('');
              const badgeBox =
                '<details class="user-badges-drawer user-badges-drawer--nm">' +
                  '<summary class="user-badges-drawer__sum">Assign Badges (' + uBadges.length + ')</summary>' +
                  '<div class="user-badges-drawer__grid">' + badgeChips + '</div>' +
                '</details>';

              if (isTargetAdmin) {
                return '<div class="user-card__controls user-card__controls--nm">' + badgeBox + '<div class="user-card__locked-note">Primary Super Administrator</div></div>';
              }
              return (
                '<div class="user-card__controls user-card__controls--nm">' +
                  '<label class="user-card__role-wrap">' +
                    '<span class="sr-only">Assign role for ' + escHtml(u.name) + '</span>' +
                    '<select class="user-role-select" data-user-role-select="' + escHtml(u.id) + '">' +
                      readRolesCatalog()
                        .filter(function (r) { return r.slug !== 'admin'; })
                        .map(function (r) {
                          return '<option value="' + escHtml(r.slug) + '"' + (u.role === r.slug ? ' selected' : '') + '>' + escHtml(r.name) + (r.can_upload_media ? '' : ' (No Upload)') + '</option>';
                        }).join('') +
                    '</select>' +
                  '</label>' +
                  badgeBox +
                  '<button type="button" class="user-nm-pw-btn" data-user-reset-pw="' + escHtml(u.id) + '">' +
                    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>' +
                    '<span>Reset Password</span>' +
                  '</button>' +
                '</div>'
              );
            })()
          : '<div class="user-card__locked-note">View-only &middot; Only Admin can manage user roles or status</div>';

        return (
          '<article class="user-card user-card--nm' + (u.is_blocked ? ' user-card--blocked' : '') + '">' +
            '<div class="user-card__top user-card__top--nm">' +
              '<div class="user-card__ident">' +
                (isTargetAdmin
                  ? '<span class="user-card__avatar user-card__avatar--circle user-card__avatar--logo" aria-hidden="true">' + DUBURI_MINI_LOGO + '</span>'
                  : '<span class="user-card__avatar user-card__avatar--circle" aria-hidden="true">' + escHtml(getInitial(u.name)) + '</span>') +
                '<div class="user-card__meta">' +
                  '<div class="user-card__name">' + escHtml(u.name || 'Unnamed User') + '</div>' +
                  '<div class="user-card__email">' + escHtml(u.email) + '</div>' +
                  (bh ? '<div class="duburi-badge-list" style="margin-top:0.35rem;">' + bh + '</div>' : '') +
                '</div>' +
              '</div>' +
              topRightActionsHtml +
            '</div>' +
            '<div class="user-card__info-strip">' +
              '<div class="user-card__info-cell">' +
                '<span class="user-card__info-lbl">Role</span>' +
                '<strong class="user-card__info-val user-card__role-val">' + escHtml(getRoleLabel(u.role)) + '</strong>' +
              '</div>' +
              '<div class="user-card__info-cell">' +
                '<span class="user-card__info-lbl">Comments</span>' +
                '<strong class="user-card__info-val">' + cmtTotal + '</strong>' +
              '</div>' +
              '<div class="user-card__info-cell">' +
                '<span class="user-card__info-lbl">Joined</span>' +
                '<strong class="user-card__info-val user-card__date-val">' + escHtml(formatDate(u.created_at) || '—') + '</strong>' +
              '</div>' +
            '</div>' +
            controlsHtml +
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

    let previewLangMode = 'primary';

    function syncEditorBilingualLabels() {
      const pLang = document.getElementById('ed-primary-lang')?.value === 'bn' ? 'bn' : 'en';
      const altIsBn = pLang === 'en';
      const altName = altIsBn ? 'বাংলা (Bangla)' : 'English';
      const lblTxt = document.getElementById('ed-alt-lang-label-text');
      const pill = document.getElementById('ed-alt-lang-pill');
      const tLbl = document.getElementById('ed-alt-title-label');
      const eLbl = document.getElementById('ed-alt-excerpt-label');
      const bLbl = document.getElementById('ed-alt-body-label');
      if (lblTxt) lblTxt.textContent = altName;
      if (pill) pill.textContent = altName + ' Version';
      if (tLbl) tLbl.textContent = 'Second Language Title (' + altName + ')';
      if (eLbl) eLbl.textContent = 'Second Language Short Preview (' + altName + ' — Optional)';
      if (bLbl) bLbl.textContent = 'Full Writing in ' + altName;
      const primName = altIsBn ? 'English' : 'বাংলা (Bangla)';
      const pAudT = document.getElementById('ed-primary-audio-title');
      if (pAudT) pAudT.innerHTML = primName + ' Audio Narration <span class="studio-subpanel__opt">(Optional &middot; .mp3 / .m4a)</span>';
      const aAudL = document.getElementById('ed-alt-audio-label');
      if (aAudL) aAudL.textContent = altName + ' Audio Narration (Optional · .mp3 / .m4a)';
    }

    function syncWritingAudioPreviews() {
      const pUrl = (document.getElementById('ed-audio-url')?.value || '').trim();
      const pPill = document.getElementById('ed-audio-pill');
      const pRem = document.getElementById('ed-audio-remove');
      const pLbl = document.getElementById('ed-audio-upload-label');
      const pWrap = document.getElementById('ed-audio-preview-wrap');
      const pAud = document.getElementById('ed-audio-preview');
      if (pPill) pPill.textContent = pUrl ? 'Audio Attached' : 'No Audio';
      if (pRem) pRem.hidden = !pUrl;
      if (pLbl) pLbl.textContent = pUrl ? 'Replace .mp3 / .m4a Audio' : 'Upload .mp3 / .m4a Audio';
      if (pWrap) pWrap.hidden = !pUrl;
      if (pAud) {
        const resSrc = resolveWorkerAudioSrc(pUrl);
        if (resSrc && pAud.getAttribute('src') !== resSrc) pAud.src = resSrc;
        if (!resSrc) { pAud.pause(); pAud.removeAttribute('src'); }
      }

      const aUrl = (document.getElementById('ed-alt-audio-url')?.value || '').trim();
      const aPill = document.getElementById('ed-alt-audio-pill');
      const aRem = document.getElementById('ed-alt-audio-remove');
      const aLbl = document.getElementById('ed-alt-audio-upload-label');
      const aWrap = document.getElementById('ed-alt-audio-preview-wrap');
      const aAud = document.getElementById('ed-alt-audio-preview');
      if (aPill) aPill.textContent = aUrl ? 'Audio Attached' : 'No Audio';
      if (aRem) aRem.hidden = !aUrl;
      if (aLbl) aLbl.textContent = aUrl ? 'Replace .mp3 / .m4a Audio' : 'Upload .mp3 / .m4a Audio';
      if (aWrap) aWrap.hidden = !aUrl;
      if (aAud) {
        const resAlt = resolveWorkerAudioSrc(aUrl);
        if (resAlt && aAud.getAttribute('src') !== resAlt) aAud.src = resAlt;
        if (!resAlt) { aAud.pause(); aAud.removeAttribute('src'); }
      }
    }

    function syncEditorSeriesUI() {
      const dl = document.getElementById('ed-series-datalist');
      if (dl) {
        const sums = getAllSeriesSummaries(writings);
        dl.innerHTML = sums.map(s => '<option value="' + escHtml(s.name) + '"></option>').join('');
      }
      const sName = (document.getElementById('ed-series-name')?.value || '').trim();
      const sPart = parseInt(document.getElementById('ed-series-part')?.value || '', 10);
      const sTotal = parseInt(document.getElementById('ed-series-total')?.value || '', 10);
      const pill = document.getElementById('ed-series-preview-pill');
      if (!pill) return;
      if (!sName) {
        pill.hidden = true;
        return;
      }
      const slug = normalizeSeriesSlug(sName);
      const existingCount = writings.filter(w => w.id !== editingId && w.series_name && (w.series_slug || normalizeSeriesSlug(w.series_name)) === slug).length;
      const partNum = (Number.isFinite(sPart) && sPart > 0) ? sPart : (existingCount + 1);
      const totNum = Math.max(Number.isFinite(sTotal) && sTotal > 0 ? sTotal : 0, partNum, existingCount + 1);
      pill.textContent = sName + ' · Part ' + partNum + ' of ' + totNum;
      pill.hidden = false;
    }

    function renderAdminQuizSubmissions() {
      const host = document.getElementById('admin-quiz-subs-list');
      const artSel = document.getElementById('admin-quiz-subs-article');
      if (!host) return;

      // Populate Article Quiz filter dropdown dynamically from all submissions
      if (artSel) {
        const articlesMap = {};
        allQuizSubs.forEach(function (s) {
          const key = s.writing_id || s.writing_slug || s.writing_title;
          if (key && !articlesMap[key]) articlesMap[key] = s.writing_title || 'Untitled Writing';
        });
        const prevVal = quizSubArticle;
        artSel.innerHTML = '<option value="all">All Quizzes (' + allQuizSubs.length + ')</option>' +
          Object.keys(articlesMap).map(function (k) {
            return '<option value="' + escHtml(k) + '"' + (prevVal === k ? ' selected' : '') + '>' + escHtml(articlesMap[k]) + '</option>';
          }).join('');
      }

      const filtered = allQuizSubs.filter(function (s) {
        if (quizSubFilter === 'unreviewed' && s.is_reviewed) return false;
        if (quizSubFilter === 'reviewed' && !s.is_reviewed) return false;
        if (quizSubArticle !== 'all') {
          const key = s.writing_id || s.writing_slug || s.writing_title;
          if (key !== quizSubArticle) return false;
        }
        if (quizSubSearch) {
          const hay = (
            (s.user_name || '') + ' ' + (s.user_email || '') + ' ' +
            (s.writing_title || '') + ' ' + (s.question_prompt || '') + ' ' + (s.answer_text || '')
          ).toLowerCase();
          if (!hay.includes(quizSubSearch)) return false;
        }
        return true;
      });

      if (!filtered.length) {
        host.innerHTML = '<div class="admin-empty"><p>' +
          (allQuizSubs.length
            ? 'No quiz submissions match this filter.'
            : 'No open-ended quiz answers submitted yet. Add an <strong>Open-Ended</strong> question to any article quiz and reader submissions will appear here.') +
          '</p></div>';
        return;
      }

      host.innerHTML = filtered.map(function (s) {
        const href = s.writing_slug ? ('writing.html?slug=' + encodeURIComponent(s.writing_slug)) : 'writings.html';
        return (
          '<article class="studio-thread-card' + (!s.is_reviewed ? ' is-unread' : '') + '">' +
            '<div class="studio-thread-card__top">' +
              '<div>' +
                '<a href="' + href + '" class="studio-thread-card__writing">' + escHtml(s.writing_title || 'Duburi Writing') + ' &#8599;</a>' +
                '<div class="studio-thread-card__sub">Submitted by <strong>' + escHtml(s.user_name || 'Guest Reader') + '</strong>' +
                  (s.user_email ? ' (' + escHtml(s.user_email) + ')' : '') +
                  ' &middot; ' + escHtml(formatDateTime(s.created_at)) +
                '</div>' +
              '</div>' +
              '<div class="studio-thread-card__badges">' +
                (s.is_reviewed
                  ? '<span class="thread-pill thread-pill--replied">Reviewed</span>'
                  : '<span class="thread-pill thread-pill--new">New Answer</span>') +
              '</div>' +
            '</div>' +
            '<div class="qsub-body">' +
              '<div class="qsub-question"><span class="qsub-tag">Question</span> ' + escHtml(s.question_prompt) + '</div>' +
              '<div class="qsub-answer">' + escHtml(s.answer_text).replace(/\n/g, '<br>') + '</div>' +
            '</div>' +
            '<div class="studio-thread-card__foot">' +
              '<button type="button" class="studio-btn ' + (s.is_reviewed ? 'studio-btn--subtle' : 'studio-btn--primary') + '" data-qsub-review="' + escHtml(s.id) + '">' +
                (s.is_reviewed ? 'Mark Unreviewed' : '&#10003; Mark Reviewed') +
              '</button>' +
              '<button type="button" class="badge-del-btn" data-qsub-del="' + escHtml(s.id) + '">Delete</button>' +
            '</div>' +
          '</article>'
        );
      }).join('');
    }

        function renderAdminCategories() {
      const store = readCustomCategories();
      const wHost = document.getElementById('admin-writing-cats-list');
      const bHost = document.getElementById('admin-book-cats-list');

      const buildPills = function (kind, list) {
        return list.map(function (name) {
          return (
            '<span class="cat-mgr-pill">' +
              '<span>' + escHtml(name) + '</span>' +
              '<button type="button" class="cat-mgr-pill__del" data-cat-del-kind="' + kind + '" data-cat-del-name="' + escHtml(name) + '" aria-label="Remove category ' + escHtml(name) + '" title="Delete category">&times;</button>' +
            '</span>'
          );
        }).join('');
      };

      if (wHost) wHost.innerHTML = buildPills('writing', store.writing);
      if (bHost) bHost.innerHTML = buildPills('book', store.book);
      setTxt('nav-count-categories', store.writing.length + store.book.length);
    }

        function syncEditorAccessUI() {
      const isPriv = editorAccessLevel === 'private';
      const panel = document.getElementById('ed-access-panel');
      const wrap = document.getElementById('ed-access-users-wrap');
      const badge = document.getElementById('ed-access-badge');
      const list = document.getElementById('ed-access-users-list');
      if (panel) {
        panel.querySelectorAll('[data-ed-acc-opt]').forEach(function (lbl) {
          const val = lbl.getAttribute('data-ed-acc-opt');
          const active = val === editorAccessLevel;
          lbl.classList.toggle('is-active', active);
          const r = lbl.querySelector('input[type="radio"]');
          if (r) r.checked = active;
        });
      }
      if (wrap) wrap.hidden = !isPriv;
      if (badge) {
        badge.textContent = isPriv
          ? ('Private · ' + editorAllowedUsers.length + (editorAllowedUsers.length === 1 ? ' user' : ' users'))
          : 'All Members';
      }
      if (list && isPriv) {
        list.innerHTML = renderAccessChecklistHtml(allUsers.length ? allUsers : readLocalUsers(), editorAllowedUsers, editorAccessSearch);
      }
    }

    let qmState = null;
    function openQuickAccessModal(opts) {
      const modal = document.getElementById('admin-access-modal');
      if (!modal || !opts) return;
      qmState = {
        kind: opts.kind || 'Writing',
        title: opts.title || 'Untitled',
        level: opts.access_level === 'private' ? 'private' : 'members',
        allowed: normalizeAllowedUsers(opts.allowed_users),
        search: '',
        onSave: opts.onSave || async function () {}
      };
      const kicker = document.getElementById('acc-modal-kicker');
      const heading = document.getElementById('acc-modal-heading');
      const itemTitle = document.getElementById('acc-modal-item-title');
      const searchIn = document.getElementById('qm-access-user-search');
      const manIn = document.getElementById('qm-access-manual-email');
      if (kicker) kicker.textContent = qmState.kind + ' Access Control';
      if (heading) heading.textContent = 'Who Can Read This ' + qmState.kind + '?';
      if (itemTitle) itemTitle.textContent = qmState.title;
      if (searchIn) searchIn.value = '';
      if (manIn) manIn.value = '';
      syncQuickAccessModalUI();
      modal.hidden = false;
    }

    function syncQuickAccessModalUI() {
      if (!qmState) return;
      const modal = document.getElementById('admin-access-modal');
      const wrap = document.getElementById('qm-access-users-wrap');
      const pill = document.getElementById('acc-modal-pill');
      const list = document.getElementById('qm-access-users-list');
      const isPriv = qmState.level === 'private';
      if (modal) {
        modal.querySelectorAll('[data-qm-acc-opt]').forEach(function (lbl) {
          const val = lbl.getAttribute('data-qm-acc-opt');
          const active = val === qmState.level;
          lbl.classList.toggle('is-active', active);
          const r = lbl.querySelector('input[type="radio"]');
          if (r) r.checked = active;
        });
      }
      if (wrap) wrap.hidden = !isPriv;
      if (pill) {
        pill.textContent = isPriv
          ? ('Private · ' + qmState.allowed.length + (qmState.allowed.length === 1 ? ' user' : ' users'))
          : 'All Members';
      }
      if (list && isPriv) {
        list.innerHTML = renderAccessChecklistHtml(allUsers.length ? allUsers : readLocalUsers(), qmState.allowed, qmState.search);
      }
    }

    window.duburiOpenAccessModal = openQuickAccessModal;
    window.duburiReadAllUsers = function () { return allUsers.length ? allUsers.slice() : readLocalUsers(); };
    window.duburiRenderAccessChecklist = renderAccessChecklistHtml;

        function openEditor(writing) {
      cleanupUnsavedWritingUploads();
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
      populateCategorySelectEl(document.getElementById('ed-category'), readCustomCategories().writing, writing ? (writing.category || 'Reflections') : (readCustomCategories().writing[0] || 'Reflections'));
      document.getElementById('ed-status').value = writing ? (writing.status || 'published') : 'published';
      const featToggle = document.getElementById('ed-featured-toggle');
      if (featToggle) featToggle.checked = Boolean(writing && writing.featured);
      editorAccessLevel = (writing && writing.access_level === 'private') ? 'private' : 'members';
      editorAllowedUsers = writing ? normalizeAllowedUsers(writing.allowed_users) : [];
      editorAccessSearch = '';
      const edAccSearch = document.getElementById('ed-access-user-search');
      if (edAccSearch) edAccSearch.value = '';
      syncEditorAccessUI();
      document.getElementById('ed-date').value = writing ? (writing.published_at || todayIso()) : todayIso();
      document.getElementById('ed-excerpt').value = writing ? (writing.excerpt || '') : '';
      document.getElementById('ed-body').value = writing ? (writing.body || '') : '';

      const pLangEl = document.getElementById('ed-primary-lang');
      if (pLangEl) pLangEl.value = writing && writing.primary_lang === 'bn' ? 'bn' : 'en';

      const sNameEl = document.getElementById('ed-series-name');
      const sPartEl = document.getElementById('ed-series-part');
      const sTotEl = document.getElementById('ed-series-total');
      if (sNameEl) sNameEl.value = writing ? (writing.series_name || '') : '';
      if (sPartEl) sPartEl.value = (writing && writing.series_part) ? String(writing.series_part) : '';
      if (sTotEl) sTotEl.value = (writing && writing.series_total) ? String(writing.series_total) : '';

      const hasAlt = Boolean(writing && hasBilingualVersion(writing));
      const biToggle = document.getElementById('ed-bilingual-toggle');
      const biFields = document.getElementById('ed-bilingual-fields');
      if (biToggle) biToggle.checked = hasAlt;
      if (biFields) biFields.hidden = !hasAlt;
      const altT = document.getElementById('ed-alt-title');
      const altE = document.getElementById('ed-alt-excerpt');
      const altB = document.getElementById('ed-alt-body');
      if (altT) altT.value = writing ? (writing.alt_title || '') : '';
      if (altE) altE.value = writing ? (writing.alt_excerpt || '') : '';
      if (altB) altB.value = writing ? (writing.alt_body || '') : '';

      const coverFileIn = document.getElementById('ed-cover-file');
      if (coverFileIn) coverFileIn.value = '';
      if (document.getElementById('ed-audio-url')) document.getElementById('ed-audio-url').value = writing ? (writing.audio_url || '') : '';
      if (document.getElementById('ed-alt-audio-url')) document.getElementById('ed-alt-audio-url').value = writing ? (writing.alt_audio_url || '') : '';
      if (document.getElementById('ed-audio-file')) document.getElementById('ed-audio-file').value = '';
      if (document.getElementById('ed-alt-audio-file')) document.getElementById('ed-alt-audio-file').value = '';
      syncEditorBilingualLabels();
      syncWritingAudioPreviews();
      syncEditorSeriesUI();
      setEditorSpacingInputs(writing ? writing.formatting : null);
      const spPanel = document.getElementById('ed-spacing-panel');
      if (spPanel) spPanel.open = Boolean(writing && sanitizeFormatting(writing.formatting));

      editorQuizData = (writing && Array.isArray(writing.quiz)) ? writing.quiz.slice() : [];
      updateQuizCountPill(editorQuizData);
      const qPanel = document.getElementById('ed-quiz-panel');
      if (qPanel) qPanel.open = editorQuizData.length > 0;
      if (quizBuilderApi) {
        quizBuilderApi.setQuestions(editorQuizData);
      } else if (editorQuizData.length > 0) {
        ensureQuizBuilderMounted();
      }

      updateEditorCoverUI();
      updateWordStats();
      updateAltWordStats();
      previewLangMode = 'primary';
      setPreviewMode(false);
      switchAdminView('editor');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function readEditorFormatting() {
      const pEl = document.getElementById('ed-sp-para');
      const lEl = document.getElementById('ed-sp-line');
      const iEl = document.getElementById('ed-sp-indent');
      const liEl = document.getElementById('ed-sp-list');
      if (!pEl || !lEl || !iEl || !liEl) return null;
      return sanitizeFormatting({
        paragraph_spacing: pEl.value,
        line_spacing: lEl.value,
        text_indent: iEl.value,
        list_indent: liEl.value
      });
    }

    function syncSpacingLabels() {
      const pVal = clampNum(document.getElementById('ed-sp-para')?.value, 0.9, 2.8, DEFAULT_FORMATTING.paragraph_spacing);
      const lVal = clampNum(document.getElementById('ed-sp-line')?.value, 1.45, 2.35, DEFAULT_FORMATTING.line_spacing);
      const iVal = clampNum(document.getElementById('ed-sp-indent')?.value, 0, 3.0, DEFAULT_FORMATTING.text_indent);
      const liVal = clampNum(document.getElementById('ed-sp-list')?.value, 1.0, 3.2, DEFAULT_FORMATTING.list_indent);
      const s = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
      s('ed-sp-para-val', pVal + ' rem');
      s('ed-sp-line-val', String(lVal));
      s('ed-sp-indent-val', iVal + ' em');
      s('ed-sp-list-val', liVal + ' rem');
      const bdg = document.getElementById('ed-spacing-badge');
      if (bdg) bdg.textContent = readEditorFormatting() ? 'Custom' : 'Default';
    }

    function setEditorSpacingInputs(fmt) {
      const f = sanitizeFormatting(fmt) || DEFAULT_FORMATTING;
      const setV = (id, v) => { const e = document.getElementById(id); if (e) e.value = String(v); };
      setV('ed-sp-para', f.paragraph_spacing);
      setV('ed-sp-line', f.line_spacing);
      setV('ed-sp-indent', f.text_indent);
      setV('ed-sp-list', f.list_indent);
      syncSpacingLabels();
    }

    function updateQuizCountPill(list) {
      const el = document.getElementById('ed-quiz-count-pill');
      const n = Array.isArray(list) ? list.length : 0;
      if (el) el.textContent = n + (n === 1 ? ' Question' : ' Questions');
    }

    async function ensureQuizBuilderMounted() {
      const host = document.getElementById('ed-quiz-builder-host');
      if (!host) return;
      try {
        const Q = await loadQuizModule();
        if (!quizBuilderApi) {
          quizBuilderApi = Q.mountBuilder(host, editorQuizData, function (nextList) {
            editorQuizData = nextList;
            updateQuizCountPill(nextList);
          });
        } else {
          quizBuilderApi.setQuestions(editorQuizData);
        }
      } catch (err) {
        host.innerHTML = '<p class="studio-card-sub">' + escHtml(err.message || 'Could not load quiz builder.') + '</p>';
      }
    }

    function updateWordStats() {
      const bodyVal = document.getElementById('ed-body')?.value || '';
      const el = document.getElementById('ed-word-stats');
      if (el) el.innerHTML = renderWordStatsHtml(bodyVal);
    }

    function updateAltWordStats() {
      const bodyVal = document.getElementById('ed-alt-body')?.value || '';
      const el = document.getElementById('ed-alt-word-stats');
      if (el) el.innerHTML = renderWordStatsHtml(bodyVal);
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
          const pLang = document.getElementById('ed-primary-lang')?.value === 'bn' ? 'bn' : 'en';
          const biOn = Boolean(document.getElementById('ed-bilingual-toggle')?.checked);
          const altBodyVal = (document.getElementById('ed-alt-body')?.value || '').trim();
          const hasAlt = biOn && altBodyVal.length > 0;
          if (!hasAlt) previewLangMode = 'primary';
          const showAlt = hasAlt && previewLangMode === 'alt';
          const isBn = showAlt ? (pLang === 'en') : (pLang === 'bn');

          const ttl = showAlt
            ? ((document.getElementById('ed-alt-title')?.value || '').trim() || document.getElementById('ed-title').value || 'Untitled')
            : (document.getElementById('ed-title').value || 'Untitled Writing');
          const bn = document.getElementById('ed-bn').value;
          const bdy = showAlt ? altBodyVal : document.getElementById('ed-body').value;
          const cov = editorCoverData && isSafeImageSrc(editorCoverData) ? editorCoverData : DEFAULT_COVER_SRC;
          const sPill = document.getElementById('ed-series-preview-pill');
          const sTxt = (sPill && !sPill.hidden) ? sPill.textContent : '';

          prevPane.innerHTML =
            (hasAlt
              ? '<div class="reader-lang-bar" style="margin-bottom:1.5rem;">' +
                  '<span class="reader-lang-bar__label">Preview Edition</span>' +
                  '<div class="reader-lang-switch">' +
                    '<button type="button" class="reader-lang-btn' + (!showAlt ? ' is-active' : '') + '" data-ed-prev-lang="primary">' + (pLang === 'bn' ? 'বাংলা' : 'English') + '</button>' +
                    '<button type="button" class="reader-lang-btn' + (showAlt ? ' is-active' : '') + '" data-ed-prev-lang="alt">' + (pLang === 'bn' ? 'English' : 'বাংলা') + '</button>' +
                  '</div>' +
                '</div>'
              : '') +
            (sTxt ? '<div class="studio-wcard__series-tag" style="margin-bottom:0.9rem;">' + escHtml(sTxt) + '</div>' : '') +
            '<div class="' + (isBn ? 'is-lang-bn' : '') + '">' +
              '<h2 class="reader-title" style="font-size:clamp(1.85rem,3vw,2.6rem);margin-bottom:0.5rem;">' + escHtml(ttl) + '</h2>' +
              (bn && !isBn ? '<p class="reader-bn" style="margin-bottom:1.25rem;">' + escHtml(bn) + '</p>' : '') +
              '<figure class="reader-cover" style="margin-bottom:1.75rem;"><img src="' + cov + '" alt=""></figure>' +
              '<div id="ed-preview-article" class="reader-article">' + renderArticleBody(bdy, editorInlineMap) + '</div>' +
              renderTakeawaysHtml(bdy, isBn) +
            '</div>';
          applyFormattingVars(document.getElementById('ed-preview-article'), readEditorFormatting());
        }
      }
      if (btnW) btnW.classList.toggle('is-active', !on);
      if (btnP) btnP.classList.toggle('is-active', on);
    }

    async function refreshData() {
      const sess = getSession();
      const [wList, cList, uList, qSubList] = await Promise.all([
        fetchWritings(true),
        fetchComments(),
        sess && canViewUsers(sess.role) ? fetchUsers() : Promise.resolve([]),
        sess && canManageComments(sess.role) ? fetchQuizSubmissions() : Promise.resolve([])
      ]);
      writings = wList;
      allComments = cList;
      allUsers = uList;
      allQuizSubs = qSubList;
      updateMetrics();
      renderAdminList();
      renderAdminComments();
      renderAdminRolesManager();
      renderAdminUsers();
      renderAdminBadges();
      renderAdminQuizSubmissions();
      populateCategorySelectEl(document.getElementById('ed-category'), readCustomCategories().writing);
      renderAdminCategories();
      const curS = getSession();
      const admBadgesEl = document.getElementById('studio-admin-badges');
      if (admBadgesEl && curS) admBadgesEl.innerHTML = renderUserBadgesHtml(curS, { size: 'sm' });
    }

    let selectedBadgeIcon = 'compass';
    let selectedBadgeColor = 'ocean';

    function updateBadgeLivePreview() {
      const prev = document.getElementById('badge-live-preview');
      if (!prev) return;
      const sh = (document.getElementById('badge-short')?.value || '').trim() || (document.getElementById('badge-name')?.value || '').trim() || 'Discovering';
      prev.innerHTML = renderBadgePillHtml({
        name: (document.getElementById('badge-name')?.value || '').trim() || sh,
        short: sh,
        icon: selectedBadgeIcon,
        color: selectedBadgeColor
      });
    }

    function renderBadgePickers() {
      const icHost = document.getElementById('badge-icon-picker');
      const colHost = document.getElementById('badge-color-picker');
      if (icHost) {
        icHost.innerHTML = Object.keys(BADGE_ICONS).map(function (key) {
          const active = key === selectedBadgeIcon;
          return (
            '<button type="button" class="badge-ic-opt' + (active ? ' is-selected' : '') + '" data-pick-icon="' + key + '" title="' + escHtml(BADGE_ICON_LABELS[key] || key) + '" aria-pressed="' + active + '">' +
              BADGE_ICONS[key] +
              '<span>' + escHtml((BADGE_ICON_LABELS[key] || key).split(' ')[0]) + '</span>' +
            '</button>'
          );
        }).join('');
      }
      if (colHost) {
        colHost.innerHTML = BADGE_COLORS.map(function (c) {
          const active = c.id === selectedBadgeColor;
          return (
            '<button type="button" class="badge-col-opt duburi-badge--' + c.id + (active ? ' is-selected' : '') + '" data-pick-color="' + c.id + '" aria-pressed="' + active + '">' +
              escHtml(c.label) +
            '</button>'
          );
        }).join('');
      }
      updateBadgeLivePreview();
    }

    function renderAdminBadges() {
      const host = document.getElementById('admin-badges-list');
      if (!host) return;
      const catalog = readBadges();
      host.innerHTML = catalog.map(function (b) {
        const count = allUsers.filter(u => Array.isArray(u.badges) && u.badges.includes(b.id)).length;
        const scopeTxt = b.scope === 'writer' ? 'Writers & Authors' : (b.scope === 'student' ? 'Students' : (b.scope === 'moderator' ? 'Moderators' : 'Any User'));
        const isCore = CORE_BADGE_IDS.has(b.id);
        return (
          '<div class="badge-catalog-item">' +
            '<div class="badge-catalog-item__top">' +
              renderBadgePillHtml(b) +
              (isCore ? '<span class="badge-sys-tag">Role Badge</span>' : '') +
            '</div>' +
            '<div class="badge-catalog-item__name">' + escHtml(b.name) + '</div>' +
            '<div class="badge-catalog-item__foot">' +
              '<span class="badge-catalog-item__meta">' + escHtml(scopeTxt) + ' &middot; ' + count + (count === 1 ? ' user' : ' users') + '</span>' +
              (!isCore
                ? '<button type="button" class="badge-del-btn" data-del-badge="' + escHtml(b.id) + '" aria-label="Delete badge ' + escHtml(b.name) + '">' +
                    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>' +
                    '<span>Delete</span>' +
                  '</button>'
                : '') +
            '</div>' +
          '</div>'
        );
      }).join('');
    }

    let studioBound = false;
    function bindStudioControls() {
      if (studioBound) return;
      studioBound = true;

      studio.querySelectorAll('[data-admin-nav]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const v = btn.getAttribute('data-admin-nav');
          const nf = btn.getAttribute('data-nav-filter');
          if (v === 'editor') {
            openEditor(null);
          } else {
            if (v === 'writings' && nf && !btn.classList.contains('studio-mobile-tab')) {
              filterStatus = nf;
              syncFilterUI();
              renderAdminList();
            }
            switchAdminView(v);
          }
        });
      });

      const newBtn = document.getElementById('admin-new-btn');
      if (newBtn) newBtn.addEventListener('click', function () { openEditor(null); });
      studio.querySelectorAll('.js-new-writing').forEach(function (b) {
        b.addEventListener('click', function () { openEditor(null); });
      });

      studio.querySelectorAll('.js-admin-signout').forEach(function (btn) {
        btn.addEventListener('click', function () {
          signOut();
          studio.hidden = true;
          gate.hidden = false;
          if (loginForm) loginForm.reset();
          window.scrollTo({ top: 0, behavior: 'auto' });
          showToast('Signed out cleanly.');
        });
      });

      // Writings Search & Status Filter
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
          syncFilterUI();
          switchAdminView('writings');
          renderAdminList();
        });
      });

      // Comments Search & Filter
      const cmtSearchIn = document.getElementById('admin-comments-search');
      if (cmtSearchIn) {
        cmtSearchIn.addEventListener('input', function () {
          commentSearch = cmtSearchIn.value.trim().toLowerCase();
          renderAdminComments();
        });
      }
      studio.querySelectorAll('[data-comment-filter]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          commentFilter = btn.getAttribute('data-comment-filter') || 'all';
          studio.querySelectorAll('[data-comment-filter]').forEach(b => b.classList.toggle('is-active', b === btn));
          renderAdminComments();
        });
      });

      // Users Search & Filter
      const usrSearchIn = document.getElementById('admin-users-search');
      if (usrSearchIn) {
        usrSearchIn.addEventListener('input', function () {
          userSearch = usrSearchIn.value.trim().toLowerCase();
          renderAdminUsers();
        });
      }
      studio.querySelectorAll('[data-user-filter]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          userFilter = btn.getAttribute('data-user-filter') || 'all';
          studio.querySelectorAll('[data-user-filter]').forEach(b => b.classList.toggle('is-active', b === btn));
          renderAdminUsers();
        });
      });

      // Modal Confirm / Cancel
      const delModal = document.getElementById('admin-delete-modal');
      const delConfirmBtn = document.getElementById('del-confirm-btn');
      const delCancelBtn = document.getElementById('del-cancel-btn');
      if (delCancelBtn && delModal) {
        delCancelBtn.addEventListener('click', function () { pendingModalAction = null; delModal.hidden = true; });
      }
      if (delConfirmBtn && delModal) {
        delConfirmBtn.addEventListener('click', async function () {
          const fn = pendingModalAction;
          pendingModalAction = null;
          delModal.hidden = true;
          if (typeof fn === 'function') await fn();
        });
      }

      // Writings Card Actions
      const listEl = document.getElementById('admin-writings-list');
      if (listEl) {
        listEl.addEventListener('click', async function (e) {
          const editBtn = e.target.closest('[data-edit-id]');
          if (editBtn) {
            const w = writings.find(x => x.id === editBtn.getAttribute('data-edit-id'));
            if (w) openEditor(w);
            return;
          }
          const featBtn = e.target.closest('[data-toggle-featured]');
          if (featBtn) {
            const w = writings.find(x => x.id === featBtn.getAttribute('data-toggle-featured'));
            if (w) {
              const nextFeat = !w.featured;
              await saveWriting(Object.assign({}, w, { featured: nextFeat }));
              await refreshData();
              showToast(nextFeat ? 'Added to Homepage Featured Writings!' : 'Removed from Homepage Featured.');
            }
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
            if (w) {
              openConfirmModal(
                'Delete this writing?',
                'Are you sure you want to permanently remove <strong>' + escHtml(w.title) + '</strong>? This cannot be undone.',
                'Delete Writing',
                async function () {
                  try {
                    await deleteWriting(w.id);
                    await refreshData();
                    showToast('Writing deleted.');
                  } catch (err) {
                    showToast(err.message || 'Delete failed.', true);
                  }
                }
              );
            }
          }
        });
      }

      // Comments Inbox Reply & Delete Actions
      const cmtHost = document.getElementById('admin-comments-list');
      if (cmtHost) {
        cmtHost.addEventListener('submit', async function (e) {
          const form = e.target.closest('[data-admin-reply-root]');
          if (!form) return;
          e.preventDefault();
          const rid = form.getAttribute('data-admin-reply-root');
          const threads = groupThreads(allComments);
          const th = threads.find(t => t.root.id === rid);
          const ta = form.querySelector('textarea');
          const btn = form.querySelector('button[type="submit"]');
          if (!th || !ta) return;
          if (btn) btn.disabled = true;
          try {
            await postReply(th.root, th.replies, ta.value);
            ta.value = '';
            showToast('Reply sent! ' + th.root.author_name + ' will see it in their dashboard.');
            await refreshData();
          } catch (err) {
            showToast(err.message || 'Could not send reply.', true);
          } finally {
            if (btn) btn.disabled = false;
          }
        });

        cmtHost.addEventListener('click', function (e) {
          const delBtn = e.target.closest('[data-admin-del-cmt]');
          if (!delBtn) return;
          const cid = delBtn.getAttribute('data-admin-del-cmt');
          const c = allComments.find(x => x.id === cid);
          openConfirmModal(
            'Delete comment thread?',
            'Permanently remove this comment by <strong>' + escHtml(c ? c.author_name : 'this reader') + '</strong> and its replies?',
            'Delete Thread',
            async function () {
              try {
                await deleteComment(cid);
                await refreshData();
                showToast('Comment thread deleted.');
              } catch (err) {
                showToast(err.message || 'Could not delete comment.', true);
              }
            }
          );
        });
      }

      // Lightweight Admin Reset Password Modal Controller
      const pwModal = document.getElementById('admin-reset-pw-modal');
      const pwForm = document.getElementById('admin-reset-pw-form');
      const pwUidIn = document.getElementById('reset-pw-uid');
      const pwMetaEl = document.getElementById('reset-pw-user-meta');
      const pwNewIn = document.getElementById('reset-pw-new');
      const pwConfIn = document.getElementById('reset-pw-confirm');
      const pwErrEl = document.getElementById('reset-pw-error');
      const pwCancelBtn = document.getElementById('reset-pw-cancel-btn');
      const pwSaveBtn = document.getElementById('reset-pw-save-btn');

      function closeResetPwModal() {
        if (!pwModal) return;
        pwModal.hidden = true;
        if (pwForm) pwForm.reset();
        if (pwErrEl) { pwErrEl.hidden = true; pwErrEl.textContent = ''; }
        if (pwNewIn) pwNewIn.type = 'password';
        if (pwConfIn) pwConfIn.type = 'password';
        pwModal.querySelectorAll('[data-pw-eye]').forEach(function (b) { b.textContent = 'Show'; });
      }

      function openResetPwModal(u) {
        if (!pwModal || !u) return;
        closeResetPwModal();
        if (pwUidIn) pwUidIn.value = u.id;
        if (pwMetaEl) {
          pwMetaEl.innerHTML = 'Set a new login password for <strong>' + escHtml(u.name || u.email) + '</strong> (' + escHtml(u.email) + '). Existing sessions will be signed out.';
        }
        pwModal.hidden = false;
        if (pwNewIn) pwNewIn.focus();
      }

      if (pwModal) {
        pwModal.addEventListener('click', function (e) {
          if (e.target === pwModal) { closeResetPwModal(); return; }
          const eyeBtn = e.target.closest('[data-pw-eye]');
          if (eyeBtn) {
            const inp = document.getElementById(eyeBtn.getAttribute('data-pw-eye'));
            if (inp) {
              const show = inp.type === 'password';
              inp.type = show ? 'text' : 'password';
              eyeBtn.textContent = show ? 'Hide' : 'Show';
              eyeBtn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
            }
          }
        });
        if (pwCancelBtn) pwCancelBtn.addEventListener('click', closeResetPwModal);
      }
      if (pwForm) {
        pwForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          const uid = pwUidIn ? pwUidIn.value : '';
          const npw = pwNewIn ? pwNewIn.value : '';
          const cpw = pwConfIn ? pwConfIn.value : '';
          if (pwErrEl) { pwErrEl.hidden = true; pwErrEl.textContent = ''; }
          if (npw.length < 6) {
            if (pwErrEl) { pwErrEl.textContent = 'Password must be at least 6 characters long.'; pwErrEl.hidden = false; }
            return;
          }
          if (npw !== cpw) {
            if (pwErrEl) { pwErrEl.textContent = 'Passwords do not match. Please re-enter.'; pwErrEl.hidden = false; }
            return;
          }
          if (pwSaveBtn) { pwSaveBtn.disabled = true; pwSaveBtn.textContent = 'Saving...'; }
          try {
            await adminResetUserPassword(uid, npw);
            const uTarget = allUsers.find(x => x.id === uid);
            closeResetPwModal();
            showToast('Password updated for ' + (uTarget ? (uTarget.name || uTarget.email) : 'user') + '.');
          } catch (err) {
            if (pwErrEl) { pwErrEl.textContent = err.message || 'Could not update password.'; pwErrEl.hidden = false; }
          } finally {
            if (pwSaveBtn) { pwSaveBtn.disabled = false; pwSaveBtn.textContent = 'Save Password'; }
          }
        });
      }

      // Users & Roles Actions (Admin Only)
      const usrHost = document.getElementById('admin-users-list');
      if (usrHost) {
        usrHost.addEventListener('change', async function (e) {
          const sel = e.target.closest('[data-user-role-select]');
          if (!sel) return;
          const uid = sel.getAttribute('data-user-role-select');
          const newRole = sel.value;
          try {
            await updateUserRole(uid, newRole);
            await refreshData();
            showToast('Role updated to ' + getRoleLabel(newRole) + '.');
          } catch (err) {
            showToast(err.message || 'Could not update role.', true);
            renderAdminUsers();
          }
        });

        usrHost.addEventListener('click', async function (e) {
          const bdgBtn = e.target.closest('[data-toggle-user-badge]');
          if (bdgBtn) {
            const uid = bdgBtn.getAttribute('data-toggle-user-badge');
            const bid = bdgBtn.getAttribute('data-badge-id');
            try {
              const added = await toggleUserBadge(uid, bid);
              await refreshData();
              showToast(added ? 'Badge assigned to user!' : 'Badge removed from user.');
            } catch (err) {
              showToast(err.message || 'Could not update badge.', true);
            }
            return;
          }
          const pwBtn = e.target.closest('[data-user-reset-pw]');
          if (pwBtn) {
            const uid = pwBtn.getAttribute('data-user-reset-pw');
            const u = allUsers.find(x => x.id === uid);
            if (u && typeof openResetPwModal === 'function') openResetPwModal(u);
            return;
          }
          const blkBtn = e.target.closest('[data-user-block]');
          if (blkBtn) {
            const uid = blkBtn.getAttribute('data-user-block');
            try {
              const nowBlocked = await toggleUserBlock(uid);
              await refreshData();
              showToast(nowBlocked ? 'User has been blocked.' : 'User has been unblocked.');
            } catch (err) {
              showToast(err.message || 'Could not update block status.', true);
            }
            return;
          }

          const remBtn = e.target.closest('[data-user-remove]');
          if (remBtn) {
            const uid = remBtn.getAttribute('data-user-remove');
            const u = allUsers.find(x => x.id === uid);
            openConfirmModal(
              'Remove user permanently?',
              'Are you sure you want to permanently remove <strong>' + escHtml(u ? (u.name + ' (' + u.email + ')') : 'this user') + '</strong> and their comments? This cannot be undone.',
              'Remove User',
              async function () {
                try {
                  await removeUser(uid);
                  await refreshData();
                  showToast('User removed permanently.');
                } catch (err) {
                  showToast(err.message || 'Could not remove user.', true);
                }
              }
            );
          }
        });
      }

      // Editor Cover Image Upload (AVIF / WebP ONLY)
      const edCoverInput = document.getElementById('ed-cover-file');
      const edCoverReset = document.getElementById('ed-cover-reset');
      if (edCoverInput) {
        edCoverInput.addEventListener('change', async function () {
          const f = edCoverInput.files && edCoverInput.files[0];
          if (!f) return;
          showToast('Uploading cover image to R2...');
          try {
            const prevCover = editorCoverData;
            const slugHint = document.getElementById('ed-slug')?.value || document.getElementById('ed-title')?.value || f.name.replace(/\.[^.]+$/, '') || 'writing';
            const up = await uploadWritingImageToR2(f, slugHint, 'writings');
            if (prevCover && prevCover !== up.url && isR2MediaUrl(prevCover)) {
              editorUnsavedUploads.delete(prevCover);
              deleteR2MediaUrls([prevCover], { excludeWritingId: editingId || '' });
            }
            if (up.source === 'r2' && isR2MediaUrl(up.url)) editorUnsavedUploads.add(up.url);
            editorCoverData = up.url;
            updateEditorCoverUI();
            showToast(up.source === 'r2' ? ('Cover uploaded to R2: ' + up.url) : ('Cover image updated (' + f.name + ').'));
          } catch (err) {
            edCoverInput.value = '';
            showToast(err.message, true);
          }
        });
      }
      if (edCoverReset) {
        edCoverReset.addEventListener('click', function () {
          const prevCover = editorCoverData;
          editorCoverData = '';
          if (edCoverInput) edCoverInput.value = '';
          updateEditorCoverUI();
          if (prevCover && isR2MediaUrl(prevCover)) {
            editorUnsavedUploads.delete(prevCover);
            deleteR2MediaUrls([prevCover], { excludeWritingId: editingId || '' });
          }
          showToast('Cover removed and reset to default.');
        });
      }

      // Basic Writing Toolbar + Live Preview
      const edBody = document.getElementById('ed-body');
      if (edBody) edBody.addEventListener('input', updateWordStats);

      attachBasicWritingToolbar({
        toolbar: document.getElementById('ed-toolbar'),
        textarea: edBody,
        inlineFileInput: document.getElementById('ed-inline-img-file'),
        getInlineMap: function () { return editorInlineMap; },
        onChanged: updateWordStats
      });

      // Second-Language Manual Bilingual Toolbar & Controls
      const edAltBody = document.getElementById('ed-alt-body');
      if (edAltBody) edAltBody.addEventListener('input', updateAltWordStats);

      attachBasicWritingToolbar({
        toolbar: document.getElementById('ed-alt-toolbar'),
        textarea: edAltBody,
        inlineFileInput: document.getElementById('ed-alt-inline-img-file'),
        getInlineMap: function () { return editorInlineMap; },
        onChanged: updateAltWordStats
      });

      const pLangSel = document.getElementById('ed-primary-lang');
      if (pLangSel) pLangSel.addEventListener('change', syncEditorBilingualLabels);

      const biToggle = document.getElementById('ed-bilingual-toggle');
      const biFields = document.getElementById('ed-bilingual-fields');
      if (biToggle && biFields) {
        biToggle.addEventListener('change', function () {
          biFields.hidden = !biToggle.checked;
          if (biToggle.checked) {
            const t = document.getElementById('ed-alt-title');
            if (t && !t.value) t.focus();
          }
        });
      }

      // Series inputs + auto-suggest next Part # when picking an existing Series
      const sNameIn = document.getElementById('ed-series-name');
      const sPartIn = document.getElementById('ed-series-part');
      const sTotIn = document.getElementById('ed-series-total');
      if (sNameIn) {
        sNameIn.addEventListener('input', function () {
          const val = sNameIn.value.trim();
          if (val && sPartIn && !sPartIn.value) {
            const slug = normalizeSeriesSlug(val);
            const matches = writings.filter(w => w.id !== editingId && w.series_name && (w.series_slug || normalizeSeriesSlug(w.series_name)) === slug);
            if (matches.length) {
              const maxP = matches.reduce((m, x) => Math.max(m, Number(x.series_part) || 0), matches.length);
              sPartIn.value = String(maxP + 1);
            }
          }
          syncEditorSeriesUI();
        });
      }
      if (sPartIn) sPartIn.addEventListener('input', syncEditorSeriesUI);
      if (sTotIn) sTotIn.addEventListener('input', syncEditorSeriesUI);

      const prevPane = document.getElementById('ed-preview-pane');
      if (prevPane) {
        prevPane.addEventListener('click', function (e) {
          const b = e.target.closest('[data-ed-prev-lang]');
          if (!b) return;
          previewLangMode = b.getAttribute('data-ed-prev-lang') || 'primary';
          setPreviewMode(true);
        });
      }

      const btnW = document.getElementById('ed-mode-write');
      const btnP = document.getElementById('ed-mode-preview');
      if (btnW) btnW.addEventListener('click', function () { setPreviewMode(false); });
      if (btnP) btnP.addEventListener('click', function () { setPreviewMode(true); });

      const edForm = document.getElementById('admin-editor-form');
      if (edForm) {
        edForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          try {
            const biEnabled = Boolean(document.getElementById('ed-bilingual-toggle')?.checked);
            const saved = await saveWriting({
              id: document.getElementById('ed-id').value || null,
              slug: document.getElementById('ed-slug').value || null,
              title: document.getElementById('ed-title').value,
              bn_subtitle: document.getElementById('ed-bn').value,
              category: document.getElementById('ed-category').value,
              primary_lang: document.getElementById('ed-primary-lang')?.value || 'en',
              alt_title: biEnabled ? (document.getElementById('ed-alt-title')?.value || '') : '',
              alt_excerpt: biEnabled ? (document.getElementById('ed-alt-excerpt')?.value || '') : '',
              alt_body: biEnabled ? (document.getElementById('ed-alt-body')?.value || '') : '',
              audio_url: (document.getElementById('ed-audio-url')?.value || '').trim(),
              alt_audio_url: biEnabled ? (document.getElementById('ed-alt-audio-url')?.value || '').trim() : '',
              series_name: document.getElementById('ed-series-name')?.value || '',
              series_part: document.getElementById('ed-series-part')?.value || '',
              series_total: document.getElementById('ed-series-total')?.value || '',
              status: document.getElementById('ed-status').value,
              featured: document.getElementById('ed-featured-toggle') ? Boolean(document.getElementById('ed-featured-toggle').checked) : undefined,
              access_level: editorAccessLevel,
              allowed_users: editorAccessLevel === 'private' ? editorAllowedUsers.slice() : [],
              published_at: document.getElementById('ed-date').value || todayIso(),
              excerpt: document.getElementById('ed-excerpt').value,
              body: document.getElementById('ed-body').value,
              cover_image: editorCoverData,
              inline_images: editorInlineMap,
              formatting: readEditorFormatting(),
              quiz: quizBuilderApi ? quizBuilderApi.getQuestions() : editorQuizData
            });
            editorUnsavedUploads.clear();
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
      if (edCancel) edCancel.addEventListener('click', function () { cleanupUnsavedWritingUploads(); switchAdminView('writings'); });

      // Spacing & Indentation Sliders + Reset
      ['ed-sp-para', 'ed-sp-line', 'ed-sp-indent', 'ed-sp-list'].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', syncSpacingLabels);
      });
      const spReset = document.getElementById('ed-spacing-reset');
      if (spReset) {
        spReset.addEventListener('click', function () {
          setEditorSpacingInputs(null);
          showToast('Spacing reset to defaults.');
        });
      }

      // Lazy-Load Quiz Builder ONLY when writer opens the Quiz section
      const qPanelEl = document.getElementById('ed-quiz-panel');
      if (qPanelEl) {
        qPanelEl.addEventListener('toggle', function () {
          if (qPanelEl.open) ensureQuizBuilderMounted();
        });
      }

      // Settings: Clean Unused R2 Files Maintenance Tool
      const r2CleanBtn = document.getElementById('admin-r2-cleanup-btn');
      const r2CleanStatus = document.getElementById('admin-r2-cleanup-status');
      if (r2CleanBtn) {
        r2CleanBtn.addEventListener('click', async function () {
          r2CleanBtn.disabled = true;
          const prevTxt = r2CleanBtn.textContent;
          r2CleanBtn.textContent = 'Scanning R2 bucket...';
          if (r2CleanStatus) r2CleanStatus.textContent = 'Comparing R2 objects against D1 records...';
          try {
            if (!getWorkerSessionToken() && getSession()) {
              await syncWorkerSession();
            }
            const res = await fetch('/api/media/cleanup', {
              method: 'POST',
              credentials: 'include',
              headers: buildDuburiAuthHeaders({ 'Accept': 'application/json' })
            });
            const ct = (res.headers.get('Content-Type') || '').toLowerCase();
            if (!ct.includes('application/json')) {
              throw new Error('R2 cleanup requires the deployed Cloudflare Worker.');
            }
            const data = await res.json();
            if (!res.ok || !data.ok) {
              throw new Error((data && data.error) || 'R2 cleanup failed.');
            }
            const msg = data.deletedCount > 0
              ? ('Cleaned ' + data.deletedCount + ' unused R2 file' + (data.deletedCount === 1 ? '' : 's') + ' (' + data.freedMB + ' MB freed).')
              : ('R2 storage is already clean (' + data.scannedCount + ' files scanned, 0 unused).');
            if (r2CleanStatus) r2CleanStatus.textContent = msg;
            showToast(msg);
          } catch (err) {
            if (r2CleanStatus) r2CleanStatus.textContent = err.message || 'Cleanup failed.';
            showToast(err.message || 'Could not clean unused R2 files.', true);
          } finally {
            r2CleanBtn.disabled = false;
            r2CleanBtn.textContent = prevTxt;
          }
        });
      }

      // Settings: Export JSON, Import JSON, Password Hash Generator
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

      // Homepage Featured Writings Count Steppers — Desktop & Mobile (0 = Hidden!)
      const deskLimIn = document.getElementById('home-featured-desktop');
      const deskDec = document.getElementById('home-feat-desk-dec');
      const deskInc = document.getElementById('home-feat-desk-inc');
      const applyDesktopLimit = function (val) {
        const n = parseInt(val, 10);
        const clamped = Number.isFinite(n) ? Math.max(0, Math.min(12, n)) : 3;
        saveSiteSettings({ homeFeaturedDesktop: clamped });
        updateMetrics();
        showToast(clamped === 0 ? 'Featured Writings hidden on Desktop Homepage.' : ('Desktop Homepage will show up to ' + clamped + ' featured writing' + (clamped === 1 ? '' : 's') + '.'));
      };
      if (deskLimIn) deskLimIn.addEventListener('change', function () { applyDesktopLimit(deskLimIn.value); });
      if (deskDec && deskLimIn) deskDec.addEventListener('click', function () { const cur = parseInt(deskLimIn.value, 10); applyDesktopLimit((Number.isFinite(cur) ? cur : 3) - 1); });
      if (deskInc && deskLimIn) deskInc.addEventListener('click', function () { const cur = parseInt(deskLimIn.value, 10); applyDesktopLimit((Number.isFinite(cur) ? cur : 3) + 1); });

      const mobLimIn = document.getElementById('home-featured-mobile');
      const mobDec = document.getElementById('home-feat-mob-dec');
      const mobInc = document.getElementById('home-feat-mob-inc');
      const applyMobileLimit = function (val) {
        const n = parseInt(val, 10);
        const clamped = Number.isFinite(n) ? Math.max(0, Math.min(12, n)) : 2;
        saveSiteSettings({ homeFeaturedMobile: clamped });
        updateMetrics();
        showToast(clamped === 0 ? 'Featured Writings hidden on Mobile Homepage.' : ('Mobile Homepage will show up to ' + clamped + ' featured writing' + (clamped === 1 ? '' : 's') + '.'));
      };
      if (mobLimIn) mobLimIn.addEventListener('change', function () { applyMobileLimit(mobLimIn.value); });
      if (mobDec && mobLimIn) mobDec.addEventListener('click', function () { const cur = parseInt(mobLimIn.value, 10); applyMobileLimit((Number.isFinite(cur) ? cur : 2) - 1); });
      if (mobInc && mobLimIn) mobInc.addEventListener('click', function () { const cur = parseInt(mobLimIn.value, 10); applyMobileLimit((Number.isFinite(cur) ? cur : 2) + 1); });

      // Quick "Edit Name" Button on Admin Hero Cover
      const quickEditNameBtn = document.getElementById('studio-edit-name-btn');
      if (quickEditNameBtn) {
        quickEditNameBtn.addEventListener('click', function () {
          switchAdminView('settings');
          const inp = document.getElementById('admin-profile-name');
          if (inp) {
            inp.focus();
            inp.select();
          }
        });
      }

      // Admin Display Name & Bio Form
      const admProfForm = document.getElementById('admin-profile-form');
      if (admProfForm) {
        admProfForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          try {
            const newName = document.getElementById('admin-profile-name').value;
            const newBio = document.getElementById('admin-profile-bio').value;
            const updated = await updateOwnProfile(newName, newBio);
            const nameEl = document.getElementById('studio-admin-name');
            if (nameEl) nameEl.textContent = updated.name;
            await refreshData();
            showToast('Admin name updated to "' + updated.name + '".');
          } catch (err) {
            showToast(err.message || 'Could not update Admin name.', true);
          }
        });
      }

      // Custom Badge Creator Pickers & Form
      renderBadgePickers();
      const icPicker = document.getElementById('badge-icon-picker');
      const colPicker = document.getElementById('badge-color-picker');
      const bNameIn = document.getElementById('badge-name');
      const bShortIn = document.getElementById('badge-short');
      if (icPicker) {
        icPicker.addEventListener('click', function (e) {
          const btn = e.target.closest('[data-pick-icon]');
          if (!btn) return;
          selectedBadgeIcon = btn.getAttribute('data-pick-icon') || 'compass';
          renderBadgePickers();
        });
      }
      if (colPicker) {
        colPicker.addEventListener('click', function (e) {
          const btn = e.target.closest('[data-pick-color]');
          if (!btn) return;
          selectedBadgeColor = btn.getAttribute('data-pick-color') || 'ocean';
          renderBadgePickers();
        });
      }
      if (bNameIn) bNameIn.addEventListener('input', updateBadgeLivePreview);
      if (bShortIn) bShortIn.addEventListener('input', updateBadgeLivePreview);

      const badgeForm = document.getElementById('admin-badge-form');
      if (badgeForm) {
        badgeForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          try {
            const created = createCustomBadge({
              name: bNameIn.value,
              short: bShortIn.value,
              scope: document.getElementById('badge-scope').value,
              icon: selectedBadgeIcon,
              color: selectedBadgeColor
            });
            badgeForm.reset();
            updateBadgeLivePreview();
            await refreshData();
            showToast('Custom badge "' + created.name + '" created! Assign it in Users & Roles.');
          } catch (err) {
            showToast(err.message || 'Could not create badge.', true);
          }
        });
      }

      // Writing Editor Primary & Bilingual Audio Upload Bindings (.mp3 / .m4a -> R2 /media/audio/...)
      const bindWritingAudioControl = function (fileId, urlId, removeId, isAlt) {
        const fIn = document.getElementById(fileId);
        const uIn = document.getElementById(urlId);
        const rBtn = document.getElementById(removeId);
        if (uIn) uIn.addEventListener('input', syncWritingAudioPreviews);
        if (rBtn && uIn) {
          rBtn.addEventListener('click', function () {
            const prevAud = uIn.value.trim();
            uIn.value = '';
            syncWritingAudioPreviews();
            if (prevAud && isR2MediaUrl(prevAud)) {
              editorUnsavedUploads.delete(prevAud);
              deleteR2MediaUrls([prevAud], { excludeWritingId: editingId || '' });
            }
            showToast('Audio removed from writing & R2.');
          });
        }
        if (fIn && uIn) {
          fIn.addEventListener('change', async function () {
            const f = fIn.files && fIn.files[0];
            fIn.value = '';
            if (!f) return;
            const prevAud = uIn.value.trim();
            const pLang = document.getElementById('ed-primary-lang')?.value === 'bn' ? 'bn' : 'en';
            const langCode = isAlt ? (pLang === 'bn' ? 'en' : 'bn') : pLang;
            const slugHint = document.getElementById('ed-slug')?.value || document.getElementById('ed-title')?.value || 'writing';
            showToast('Uploading audio to R2...');
            try {
              const up = await uploadWritingAudioToR2(f, slugHint, langCode);
              if (prevAud && prevAud !== up.url && isR2MediaUrl(prevAud)) {
                editorUnsavedUploads.delete(prevAud);
                deleteR2MediaUrls([prevAud], { excludeWritingId: editingId || '' });
              }
              if (up.source === 'r2' && isR2MediaUrl(up.url)) editorUnsavedUploads.add(up.url);
              uIn.value = up.url;
              syncWritingAudioPreviews();
              showToast(up.source === 'r2' ? ('Audio uploaded to R2: ' + up.url) : 'Audio attached for local preview!');
            } catch (err) {
              showToast(err.message || 'Audio upload failed.', true);
            }
          });
        }
      };
      bindWritingAudioControl('ed-audio-file', 'ed-audio-url', 'ed-audio-remove', false);
      bindWritingAudioControl('ed-alt-audio-file', 'ed-alt-audio-url', 'ed-alt-audio-remove', true);

            // Writing Editor Access & Privacy Picker Bindings
      const edAccPanel = document.getElementById('ed-access-panel');
      if (edAccPanel) {
        edAccPanel.addEventListener('change', function (e) {
          if (e.target.name === 'ed-access-level') {
            editorAccessLevel = e.target.value === 'private' ? 'private' : 'members';
            syncEditorAccessUI();
            return;
          }
          if (e.target.type === 'checkbox' && e.target.closest('#ed-access-users-list')) {
            const em = String(e.target.value || '').trim().toLowerCase();
            if (e.target.checked) {
              if (!editorAllowedUsers.includes(em)) editorAllowedUsers.push(em);
            } else {
              editorAllowedUsers = editorAllowedUsers.filter(x => x !== em);
            }
            syncEditorAccessUI();
          }
        });
        const edSearch = document.getElementById('ed-access-user-search');
        if (edSearch) {
          edSearch.addEventListener('input', function () {
            editorAccessSearch = edSearch.value;
            syncEditorAccessUI();
          });
        }
        const edManBtn = document.getElementById('ed-access-manual-add');
        const edManIn = document.getElementById('ed-access-manual-email');
        if (edManBtn && edManIn) {
          edManBtn.addEventListener('click', function () {
            const em = String(edManIn.value || '').trim().toLowerCase();
            if (!em || !em.includes('@')) { showToast('Enter a valid email address.', true); return; }
            if (!editorAllowedUsers.includes(em)) editorAllowedUsers.push(em);
            edManIn.value = '';
            syncEditorAccessUI();
            showToast('Granted access to ' + em);
          });
        }
      }

      // Quick Manage Access Modal Bindings
      const accModal = document.getElementById('admin-access-modal');
      if (accModal) {
        accModal.addEventListener('change', function (e) {
          if (!qmState) return;
          if (e.target.name === 'qm-access-level') {
            qmState.level = e.target.value === 'private' ? 'private' : 'members';
            syncQuickAccessModalUI();
            return;
          }
          if (e.target.type === 'checkbox' && e.target.closest('#qm-access-users-list')) {
            const em = String(e.target.value || '').trim().toLowerCase();
            if (e.target.checked) {
              if (!qmState.allowed.includes(em)) qmState.allowed.push(em);
            } else {
              qmState.allowed = qmState.allowed.filter(x => x !== em);
            }
            syncQuickAccessModalUI();
          }
        });
        document.getElementById('qm-access-user-search')?.addEventListener('input', function (e) {
          if (!qmState) return;
          qmState.search = e.target.value;
          syncQuickAccessModalUI();
        });
        document.getElementById('qm-access-manual-add')?.addEventListener('click', function () {
          if (!qmState) return;
          const inp = document.getElementById('qm-access-manual-email');
          const em = String(inp?.value || '').trim().toLowerCase();
          if (!em || !em.includes('@')) { showToast('Enter a valid email address.', true); return; }
          if (!qmState.allowed.includes(em)) qmState.allowed.push(em);
          if (inp) inp.value = '';
          syncQuickAccessModalUI();
        });
        document.getElementById('acc-modal-cancel')?.addEventListener('click', function () {
          accModal.hidden = true;
          qmState = null;
        });
        accModal.addEventListener('click', function (e) {
          if (e.target === accModal) { accModal.hidden = true; qmState = null; }
        });
        document.getElementById('acc-modal-save')?.addEventListener('click', async function () {
          if (!qmState) return;
          const btn = document.getElementById('acc-modal-save');
          if (btn) btn.disabled = true;
          try {
            await qmState.onSave(qmState.level, qmState.level === 'private' ? qmState.allowed.slice() : []);
            accModal.hidden = true;
            qmState = null;
          } catch (err) {
            showToast(err.message || 'Could not update access.', true);
          } finally {
            if (btn) btn.disabled = false;
          }
        });
      }

      // Quick Manage Access click on Admin Writings cards
      document.getElementById('admin-writings-list')?.addEventListener('click', function (e) {
        const accBtn = e.target.closest('[data-manage-writing-access]');
        if (!accBtn) return;
        const wid = accBtn.getAttribute('data-manage-writing-access');
        const w = writings.find(x => x.id === wid);
        if (!w) return;
        openQuickAccessModal({
          kind: 'Writing',
          title: w.title,
          access_level: w.access_level,
          allowed_users: w.allowed_users,
          onSave: async function (lvl, allowed) {
            await saveWriting(Object.assign({}, w, { access_level: lvl, allowed_users: allowed }));
            await refreshData();
            showToast(lvl === 'private'
              ? ('Saved private access (' + allowed.length + ' selected ' + (allowed.length === 1 ? 'user' : 'users') + ').')
              : 'Writing set to All Logged-In Members.');
          }
        });
      });

            // Auto-establish Cloudflare Worker session cookie for logged-in users & load D1 roles
      syncWorkerSession().then(function () {
        syncRolesFromWorker().then(function () {
          renderAdminRolesManager();
          renderAdminUsers();
        });
      });

      // Dynamic Roles & "Can Upload Media" Permissions Manager
      const newRoleWrite = document.getElementById('new-role-write');
      const newRoleBooks = document.getElementById('new-role-books');
      const newRoleUpload = document.getElementById('new-role-upload');
      const autoEnableNewRoleUpload = function () {
        if ((newRoleWrite && newRoleWrite.checked) || (newRoleBooks && newRoleBooks.checked)) {
          if (newRoleUpload) newRoleUpload.checked = true;
        }
      };
      if (newRoleWrite) newRoleWrite.addEventListener('change', autoEnableNewRoleUpload);
      if (newRoleBooks) newRoleBooks.addEventListener('change', autoEnableNewRoleUpload);

      const createRoleForm = document.getElementById('admin-create-role-form');
      if (createRoleForm) {
        createRoleForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          const nameIn = document.getElementById('new-role-name');
          const name = String(nameIn?.value || '').trim();
          if (!name) return;
          try {
            await upsertRoleDef({
              name: name,
              can_upload_media: Boolean(document.getElementById('new-role-upload')?.checked),
              can_write: Boolean(document.getElementById('new-role-write')?.checked),
              can_publish_books: Boolean(document.getElementById('new-role-books')?.checked),
              can_manage_comments: Boolean(document.getElementById('new-role-comments')?.checked),
              can_access_dashboard: Boolean(document.getElementById('new-role-dash')?.checked)
            });
            if (nameIn) nameIn.value = '';
            renderAdminRolesManager();
            renderAdminUsers();
            showToast('Role "' + name + '" created with dynamic permissions!');
          } catch (err) {
            showToast(err.message || 'Could not create role.', true);
          }
        });
      }

      const rolesListEl = document.getElementById('admin-roles-list');
      if (rolesListEl) {
        rolesListEl.addEventListener('change', async function (e) {
          const cb = e.target.closest('[data-role-perm]');
          const card = e.target.closest('[data-role-slug]');
          if (!cb || !card) return;
          const slug = card.getAttribute('data-role-slug');
          const permKey = cb.getAttribute('data-role-perm');
          const roleObj = findRoleDef(slug);
          if (!roleObj) return;
          const updated = Object.assign({}, roleObj);
          updated[permKey] = Boolean(cb.checked);
          if ((permKey === 'can_write' || permKey === 'can_publish_books') && cb.checked) {
            updated.can_upload_media = true;
            updated.can_access_dashboard = true;
          }
          try {
            await upsertRoleDef(updated);
            renderAdminRolesManager();
            renderAdminUsers();
            showToast('Updated permissions for ' + updated.name + '.');
          } catch (err) {
            showToast(err.message || 'Could not update role.', true);
          }
        });

        rolesListEl.addEventListener('click', async function (e) {
          const delBtn = e.target.closest('[data-role-del]');
          if (!delBtn) return;
          const slug = delBtn.getAttribute('data-role-del');
          try {
            await deleteCustomRoleDef(slug);
            renderAdminRolesManager();
            renderAdminUsers();
            showToast('Custom role deleted.');
          } catch (err) {
            showToast(err.message || 'Could not delete role.', true);
          }
        });
      }

            // Custom Categories Manager (Writings & Books)
      const wCatForm = document.getElementById('admin-add-wcat-form');
      const wCatIn = document.getElementById('admin-new-wcat-input');
      if (wCatForm && wCatIn) {
        wCatForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          try {
            await addCustomCategory('writing', wCatIn.value);
            wCatIn.value = '';
            renderAdminCategories();
            populateCategorySelectEl(document.getElementById('ed-category'), readCustomCategories().writing);
            showToast('Writing category added!');
          } catch (err) {
            showToast(err.message || 'Could not add category.', true);
          }
        });
      }

      const bCatForm = document.getElementById('admin-add-bcat-form');
      const bCatIn = document.getElementById('admin-new-bcat-input');
      if (bCatForm && bCatIn) {
        bCatForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          try {
            await addCustomCategory('book', bCatIn.value);
            bCatIn.value = '';
            renderAdminCategories();
            showToast('Book category added!');
          } catch (err) {
            showToast(err.message || 'Could not add category.', true);
          }
        });
      }

      const catViewEl = studio.querySelector('[data-admin-view="categories"]');
      if (catViewEl) {
        catViewEl.addEventListener('click', async function (e) {
          const delBtn = e.target.closest('[data-cat-del-kind]');
          if (!delBtn) return;
          const kind = delBtn.getAttribute('data-cat-del-kind');
          const name = delBtn.getAttribute('data-cat-del-name');
          try {
            await removeCustomCategory(kind, name);
            renderAdminCategories();
            if (kind === 'writing') {
              populateCategorySelectEl(document.getElementById('ed-category'), readCustomCategories().writing);
            }
            showToast('Category "' + name + '" removed.');
          } catch (err) {
            showToast(err.message || 'Could not remove category.', true);
          }
        });
      }

      syncCategoriesFromWorker().then(function () {
        renderAdminCategories();
        populateCategorySelectEl(document.getElementById('ed-category'), readCustomCategories().writing);
      });

            // Open-Ended Quiz Submissions Filters & Actions
      const qSubSearchIn = document.getElementById('admin-quiz-subs-search');
      if (qSubSearchIn) {
        qSubSearchIn.addEventListener('input', function () {
          quizSubSearch = qSubSearchIn.value.trim().toLowerCase();
          renderAdminQuizSubmissions();
        });
      }
      const qSubArtSel = document.getElementById('admin-quiz-subs-article');
      if (qSubArtSel) {
        qSubArtSel.addEventListener('change', function () {
          quizSubArticle = qSubArtSel.value || 'all';
          renderAdminQuizSubmissions();
        });
      }
      studio.querySelectorAll('[data-qsub-filter]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          quizSubFilter = btn.getAttribute('data-qsub-filter') || 'all';
          studio.querySelectorAll('[data-qsub-filter]').forEach(b => b.classList.toggle('is-active', b === btn));
          renderAdminQuizSubmissions();
        });
      });
      const qSubHost = document.getElementById('admin-quiz-subs-list');
      if (qSubHost) {
        qSubHost.addEventListener('click', async function (e) {
          const revBtn = e.target.closest('[data-qsub-review]');
          if (revBtn) {
            const sid = revBtn.getAttribute('data-qsub-review');
            const nowRev = await toggleQuizSubmissionReviewed(sid);
            await refreshData();
            showToast(nowRev ? 'Marked as reviewed.' : 'Marked as unreviewed.');
            return;
          }
          const delBtn = e.target.closest('[data-qsub-del]');
          if (delBtn) {
            const sid = delBtn.getAttribute('data-qsub-del');
            openConfirmModal(
              'Delete quiz submission?',
              'Permanently delete this reader\'s open-ended quiz answer?',
              'Delete Answer',
              async function () {
                await deleteQuizSubmission(sid);
                await refreshData();
                showToast('Quiz submission deleted.');
              }
            );
          }
        });
      }

            const badgesListHost = document.getElementById('admin-badges-list');
      if (badgesListHost) {
        badgesListHost.addEventListener('click', function (e) {
          const delBtn = e.target.closest('[data-del-badge]');
          if (!delBtn) return;
          const bid = delBtn.getAttribute('data-del-badge');
          const b = readBadges().find(x => x.id === bid);
          openConfirmModal(
            'Delete custom badge?',
            'Permanently delete the badge <strong>' + escHtml(b ? b.name : 'this badge') + '</strong>? It will also be removed from users who currently have it.',
            'Delete Badge',
            async function () {
              try {
                deleteCustomBadge(bid);
                await refreshData();
                showToast('Custom badge deleted.');
              } catch (err) {
                showToast(err.message || 'Could not delete badge.', true);
              }
            }
          );
        });
      }
    }

    async function bootStudio() {
      let sess = getSession();
      if (!sess) {
        gate.hidden = false;
        studio.hidden = true;
        return;
      }
      try {
        sess = await refreshCloudSessionProfile(sess);
      } catch (err) {
        showToast(err.message, true);
        gate.hidden = false;
        studio.hidden = true;
        return;
      }

      // Regular member attempting to access Studio -> redirect smoothly to Member Dashboard
      if (!hasStudioAccess(sess.role)) {
        window.location.href = 'account.html';
        return;
      }

      gate.hidden = true;
      studio.hidden = false;

      const nameEl = document.getElementById('studio-admin-name');
      const emailEl = document.getElementById('studio-admin-email');
      const hashEmailEl = document.getElementById('hash-email');
      if (nameEl) nameEl.textContent = sess.name || CFG.ADMIN_NAME || 'Duburi';
      if (emailEl) emailEl.textContent = sess.email;
      if (hashEmailEl && !hashEmailEl.value) hashEmailEl.value = sess.email;

      const apName = document.getElementById('admin-profile-name');
      const apBio = document.getElementById('admin-profile-bio');
      if (apName) apName.value = sess.name || CFG.ADMIN_NAME || 'Duburi';
      if (apBio) apBio.value = sess.bio || '';

      applyStudioPermissions(sess.role);
      bindStudioControls();
      await refreshData();
      if (!canWrite(sess.role)) {
        switchAdminView('comments');
      }
      window.scrollTo({ top: 0, behavior: 'auto' });

      const params = new URLSearchParams(window.location.search);
      const editReq = params.get('edit');
      if (editReq) {
        const target = writings.find(w => w.id === editReq);
        if (target) openEditor(target);
      } else if (params.get('new') === '1') {
        openEditor(null);
      } else if (params.get('view')) {
        const reqV = String(params.get('view') || '').toLowerCase();
        if (reqV === 'messages' && window.innerWidth < 1024) { const uq = params.get('user'); window.location.href = 'messages.html' + (uq ? ('?user=' + encodeURIComponent(uq)) : ''); return; }
        if (['writings', 'books', 'courses', 'messages', 'comments', 'users', 'badges', 'quiz-submissions', 'categories', 'settings'].includes(reqV)) {
          switchAdminView(reqV);
        }
      }
    }

    await bootStudio();
  }

  /* ========================================================================
     PAGE 5: HOMEPAGE FEATURED WRITINGS SECTION (index.html)
     Displays Admin-selected Featured Writings up to Admin's configured count!
     ======================================================================== */
  window.duburiHomeFeaturedState = window.duburiHomeFeaturedState || {
    hasWritings: null,
    hasBooks: null,
    activeTab: 'writings',
    bound: false
  };

  window.duburiSyncHomeFeatured = function () {
    const st = window.duburiHomeFeaturedState;
    const section = document.getElementById('featured-writings');
    const divider = document.getElementById('featured-section-divider');
    const tabsWrap = document.getElementById('home-feat-tabs');
    const tabW = document.getElementById('home-tab-writings');
    const tabB = document.getElementById('home-tab-books');
    const panW = document.getElementById('home-panel-writings');
    const panB = document.getElementById('home-panel-books');
    const cta = document.getElementById('home-feat-cta');
    const kicker = document.getElementById('home-feat-kicker');
    if (!section) return;

    if (!st.bound && tabsWrap) {
      st.bound = true;
      tabsWrap.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-home-feat-tab]');
        if (!btn || btn.hidden) return;
        st.activeTab = btn.getAttribute('data-home-feat-tab') || 'writings';
        window.duburiSyncHomeFeatured();
      });
    }

    const wOn = Boolean(st.hasWritings);
    const bOn = Boolean(st.hasBooks);

    if (st.hasWritings !== null && st.hasBooks !== null && !wOn && !bOn) {
      section.hidden = true;
      if (divider) divider.hidden = true;
      return;
    }

    if (wOn || bOn) {
      section.hidden = false;
      if (divider) divider.hidden = false;
    }

    if (st.activeTab === 'writings' && !wOn && bOn) st.activeTab = 'books';
    if (st.activeTab === 'books' && !bOn && wOn) st.activeTab = 'writings';

    if (tabW) tabW.hidden = !wOn;
    if (tabB) tabB.hidden = !bOn;
    if (tabsWrap) tabsWrap.hidden = !(wOn && bOn);

    const showW = wOn && st.activeTab === 'writings';
    const showB = bOn && st.activeTab === 'books';

    if (tabW) {
      tabW.classList.toggle('is-active', showW);
      tabW.setAttribute('aria-selected', String(showW));
    }
    if (tabB) {
      tabB.classList.toggle('is-active', showB);
      tabB.setAttribute('aria-selected', String(showB));
    }
    if (panW) panW.hidden = !showW;
    if (panB) panB.hidden = !showB;

    if (cta) {
      if (showB) {
        cta.href = 'library.html';
        cta.innerHTML = 'Explore All Books &#8599;';
      } else {
        cta.href = 'writings.html';
        cta.innerHTML = 'Explore All Writings &#8599;';
      }
    }
    if (kicker) {
      kicker.textContent = (wOn && bOn) ? 'Featured Collection' : (showB ? 'Featured Books' : 'Featured Writings');
    }
  };

  async function initHomeFeaturedSection() {
    const grid = document.getElementById('home-featured-writings');
    if (!grid) return;

    const sess = getSession();
    const staffLogged = Boolean(sess && canWrite(sess.role));
    const mqMobile = window.matchMedia('(max-width: 779px)');

    try {
      const [published, homeSavedIds] = await Promise.all([
        fetchWritings(false),
        sess ? fetchSavedWritingIds() : Promise.resolve([])
      ]);
      const visiblePub = published.filter(w => canSeeWritingPreview(w, sess));
      let featured = visiblePub.filter(w => Boolean(w.featured));
      if (!featured.length) featured = visiblePub.slice();

      let lastCount = -1;
      const renderByViewport = function () {
        const settings = readSiteSettings();
        const limit = mqMobile.matches ? settings.homeFeaturedMobile : settings.homeFeaturedDesktop;
        const shown = limit > 0 ? featured.slice(0, limit) : [];
        window.duburiHomeFeaturedState.hasWritings = shown.length > 0;

        if (shown.length !== lastCount) {
          lastCount = shown.length;
          grid.classList.toggle('home-featured-grid--3', shown.length === 3 || shown.length === 6);
          grid.innerHTML = shown.map(w => writingCardHtml(w, staffLogged, published, homeSavedIds)).join('');
        }
        window.duburiSyncHomeFeatured();
      };

      renderByViewport();
      if (typeof mqMobile.addEventListener === 'function') {
        mqMobile.addEventListener('change', renderByViewport);
      }
      bindFavoriteCardClicks(grid, function () { return published; });
    } catch (_) {
      window.duburiHomeFeaturedState.hasWritings = false;
      window.duburiSyncHomeFeatured();
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (getSession() && !getWorkerSessionToken()) { syncWorkerSession(); }
    initHomeFeaturedSection();
    initWritingsPage();
    initReaderPage();
    initAccountPage();
    initAdminPage();
    notifyNavSync();
  });
})();
