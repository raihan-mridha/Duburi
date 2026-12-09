(function () {
  'use strict';
  const clampNum = window.DuburiCore.clampNum;
  const showToast = window.DuburiCore.showToast;
  const toBnDigits = window.DuburiCore.toBnDigits;
  const escHtml = window.DuburiCore.escHtml;

  const CFG = window.DUBURI_CONFIG || {
    ADMIN_EMAIL: 'admin@duburi.org',
    ADMIN_NAME: 'Duburi',
    ADMIN_ROLE: 'Founder & Author',
    ADMIN_PASSWORD_HASH: '',
  };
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
      title: 'From the Surface to the Depths: Why the Heart Tires Before the Body',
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

That is the spiritual geometry behind Duburi’s motto: **from the surface to the depths.** It is an invitation to step beneath the constant urgency of modern life and relearn the lost art of unhurried presence with your Lord.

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
      s.src = 'assets/js/duburi-quiz.js?v=127';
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
    const bm = readLocalBookmarks();
    return Array.isArray(bm[sess.id]) ? bm[sess.id] : [];
  }

  async function toggleBookmark(writing) {
    const sess = getSession();
    if (!sess) throw new Error('Sign in to save writings to your personal reading list.');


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
     WRITINGS DATA STORE (Cloudflare Worker D1 + LocalStorage Fallback)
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
      throw new Error('Browser storage is full (try using a smaller compressed AVIF/WebP image under 500 KB, or upload via Cloudflare R2)');
    }
  }


  async function fetchWritings(includeDrafts) {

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
      if (kind === 'h2') ins = '\n\n## ' + (sel || 'Section Title') + '\n\n';
      else if (kind === 'h3') ins = '\n\n### ' + (sel || 'Subsection Title') + '\n\n';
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
      '<div id="reader-toc-layout" class="reader-with-toc">' +
        '<aside id="reader-toc-panel" class="reader-toc" aria-label="Contents" hidden></aside>' +
        '<div class="reader-main-col">' +
          '<div id="reader-toc-resume-pill" class="reader-toc-resume" role="status" hidden></div>' +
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
      '</section>' +
      '</div>' +
      '</div>';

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
      '<button type="button" id="dfa-fab" class="dfa-fab dfa-fab--writing" aria-label="Listen to audio" title="Listen">' +
        '<span class="dfa-fab__ic" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>' +
        '</span>' +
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
        const rtEl = document.getElementById('reader-readtime');
        const bodyEl = document.getElementById('reader-article-body');

        if (wrap) wrap.classList.toggle('is-lang-bn', view.isBn);
        if (tEl) tEl.textContent = view.title;
        if (subEl) subEl.hidden = view.isBn;
        if (rtEl) rtEl.textContent = calcReadTime(view.body);
        if (bodyEl) {
          bodyEl.innerHTML = renderArticleBody(view.body, writing.inline_images);
          applyFormattingVars(bodyEl, writing.formatting);
          if (typeof rebuildArticleContentsToc === 'function') rebuildArticleContentsToc(false);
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

    // =========================================================================
    // COLLAPSIBLE LEFT-SIDE CONTENTS PANEL + SECTION/SUBSECTION BOOKMARKS + AUTO-RESUME
    // =========================================================================
    const TOC_STORE_KEY = 'duburi_writing_toc_state_v1';
    const tocPanelEl = document.getElementById('reader-toc-panel');
    const tocLayoutEl = document.getElementById('reader-toc-layout');
    const tocResumePillEl = document.getElementById('reader-toc-resume-pill');
    let tocHeadings = [];
    let tocActiveId = '';
    let tocCollapsed = window.innerWidth < 1120;
    const tocCollapsedGroups = new Set();

    function readAllTocStore() {
      try { return JSON.parse(localStorage.getItem(TOC_STORE_KEY) || '{}') || {}; } catch (_) { return {}; }
    }
    function readWritingTocState() {
      const all = readAllTocStore();
      const entry = all[writing.slug] || {};
      return {
        bookmarks: Array.isArray(entry.bookmarks) ? entry.bookmarks.filter(Boolean) : [],
        lastSectionId: typeof entry.lastSectionId === 'string' ? entry.lastSectionId : '',
        lastBookmarkedId: typeof entry.lastBookmarkedId === 'string' ? entry.lastBookmarkedId : ''
      };
    }
    function saveWritingTocState(patch) {
      try {
        const all = readAllTocStore();
        const prev = all[writing.slug] || { bookmarks: [], lastSectionId: '', lastBookmarkedId: '' };
        all[writing.slug] = Object.assign({}, prev, patch, { updatedAt: Date.now() });
        localStorage.setItem(TOC_STORE_KEY, JSON.stringify(all));
      } catch (_) {}
    }

    function scrollToHeadingId(targetId, smooth) {
      const targetEl = targetId ? document.getElementById(targetId) : null;
      if (!targetEl) return false;
      const top = Math.max(0, targetEl.getBoundingClientRect().top + window.scrollY - 96);
      window.scrollTo({ top: top, behavior: smooth ? 'smooth' : 'auto' });
      return true;
    }

    function updateTocActiveHighlight(nextId, persistLast) {
      if (!nextId || !tocPanelEl || tocPanelEl.hidden) return;
      if (tocActiveId !== nextId) {
        tocActiveId = nextId;
        tocPanelEl.querySelectorAll('[data-toc-jump]').forEach(function (btn) {
          const on = btn.getAttribute('data-toc-jump') === nextId;
          const row = btn.closest('.reader-toc__row');
          if (row) row.classList.toggle('is-active', on);
          btn.setAttribute('aria-current', on ? 'location' : 'false');
        });
      }
      if (persistLast) {
        saveWritingTocState({ lastSectionId: nextId });
      }
    }

    function syncTocActiveFromScroll() {
      if (!tocHeadings.length || !tocPanelEl || tocPanelEl.hidden) return;
      const threshold = 135;
      let chosen = tocHeadings[0].id;
      for (let i = 0; i < tocHeadings.length; i++) {
        const el = tocHeadings[i].el;
        if (!el) continue;
        if (el.getBoundingClientRect().top <= threshold) {
          chosen = tocHeadings[i].id;
        } else {
          break;
        }
      }
      updateTocActiveHighlight(chosen, false);
    }

    function renderContentsPanelHtml() {
      if (!tocPanelEl || !tocLayoutEl) return;
      if (!tocHeadings.length) {
        tocPanelEl.hidden = true;
        tocLayoutEl.classList.remove('has-toc', 'is-toc-collapsed');
        shell.classList.remove('has-reader-toc');
        return;
      }

      tocPanelEl.hidden = false;
      tocLayoutEl.classList.add('has-toc');
      tocLayoutEl.classList.toggle('is-toc-collapsed', tocCollapsed);
      shell.classList.add('has-reader-toc');

      const st = readWritingTocState();
      const bmkSet = new Set(st.bookmarks);

      // Group h2 sections with their nested h3 subsections
      const groups = [];
      let curGroup = null;
      tocHeadings.forEach(function (h) {
        if (h.level === 2 || !curGroup) {
          curGroup = { item: h, children: [] };
          groups.push(curGroup);
        } else {
          curGroup.children.push(h);
        }
      });

      const bmkIconSvg =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>' +
        '</svg>';
      const chevSvg =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<polyline points="18 15 12 9 6 15"/>' +
        '</svg>';
      const listIconSvg =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/>' +
          '<line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>' +
        '</svg>';

      const bmkItems = tocHeadings.filter(function (h) { return bmkSet.has(h.id); });
      const bmkStripHtml = bmkItems.length
        ? '<div class="reader-toc__bmk-strip" aria-label="Bookmarked sections">' +
            '<div class="reader-toc__bmk-label">Bookmarked (' + bmkItems.length + ')</div>' +
            '<div class="reader-toc__bmk-chips">' +
              bmkItems.map(function (bh) {
                return '<button type="button" class="reader-toc__bmk-chip" data-toc-jump="' + escHtml(bh.id) + '">' + escHtml(bh.title) + '</button>';
              }).join('') +
            '</div>' +
          '</div>'
        : '';

      const treeHtml = groups.map(function (g) {
        const h = g.item;
        const hasKids = g.children.length > 0;
        const isGroupClosed = hasKids && tocCollapsedGroups.has(h.id);
        const isAct = tocActiveId === h.id;
        const isBmk = bmkSet.has(h.id);
        const kidsHtml = hasKids
          ? '<ul class="reader-toc__sublist"' + (isGroupClosed ? ' hidden' : '') + '>' +
              g.children.map(function (sub) {
                const subAct = tocActiveId === sub.id;
                const subBmk = bmkSet.has(sub.id);
                return (
                  '<li class="reader-toc__subitem">' +
                    '<div class="reader-toc__row reader-toc__row--sub' + (subAct ? ' is-active' : '') + (subBmk ? ' is-bookmarked' : '') + '">' +
                      '<span class="reader-toc__diamond" aria-hidden="true"></span>' +
                      '<button type="button" class="reader-toc__link reader-toc__link--sub" data-toc-jump="' + escHtml(sub.id) + '" aria-current="' + (subAct ? 'location' : 'false') + '">' + escHtml(sub.title) + '</button>' +
                      '<button type="button" class="reader-toc__bmk' + (subBmk ? ' is-saved' : '') + '" data-toc-bmk="' + escHtml(sub.id) + '" aria-pressed="' + subBmk + '" title="' + (subBmk ? 'Remove bookmark' : 'Bookmark this subsection') + '" aria-label="' + (subBmk ? 'Remove bookmark' : 'Bookmark subsection') + '">' + bmkIconSvg + '</button>' +
                    '</div>' +
                  '</li>'
                );
              }).join('') +
            '</ul>'
          : '';

        return (
          '<li class="reader-toc__sec' + (isGroupClosed ? ' is-group-closed' : '') + '">' +
            '<div class="reader-toc__row reader-toc__row--sec' + (isAct ? ' is-active' : '') + (isBmk ? ' is-bookmarked' : '') + '">' +
              '<span class="reader-toc__diamond" aria-hidden="true"></span>' +
              '<button type="button" class="reader-toc__link" data-toc-jump="' + escHtml(h.id) + '" aria-current="' + (isAct ? 'location' : 'false') + '">' + escHtml(h.title) + '</button>' +
              '<span class="reader-toc__row-ctrls">' +
                '<button type="button" class="reader-toc__bmk' + (isBmk ? ' is-saved' : '') + '" data-toc-bmk="' + escHtml(h.id) + '" aria-pressed="' + isBmk + '" title="' + (isBmk ? 'Remove bookmark' : 'Bookmark this section') + '" aria-label="' + (isBmk ? 'Remove bookmark' : 'Bookmark section') + '">' + bmkIconSvg + '</button>' +
                (hasKids
                  ? '<button type="button" class="reader-toc__group-chev" data-toc-group-toggle="' + escHtml(h.id) + '" aria-expanded="' + (!isGroupClosed) + '" aria-label="Toggle subsections">' + chevSvg + '</button>'
                  : '') +
              '</span>' +
            '</div>' +
            kidsHtml +
          '</li>'
        );
      }).join('');

      tocPanelEl.innerHTML =
        '<div class="reader-toc__card' + (tocCollapsed ? ' is-collapsed' : '') + '">' +
          '<button type="button" class="reader-toc__head" data-toc-collapse-all aria-expanded="' + (!tocCollapsed) + '">' +
            '<span class="reader-toc__head-left">' +
              '<span class="reader-toc__head-ic" aria-hidden="true">' + listIconSvg + '</span>' +
              '<span class="reader-toc__head-title">CONTENTS</span>' +
              (bmkItems.length ? '<span class="reader-toc__head-badge" title="Bookmarked sections">' + bmkItems.length + '</span>' : '') +
            '</span>' +
            '<span class="reader-toc__head-chev" aria-hidden="true">' + chevSvg + '</span>' +
          '</button>' +
          '<div class="reader-toc__body"' + (tocCollapsed ? ' hidden' : '') + '>' +
            bmkStripHtml +
            '<ul class="reader-toc__list">' + treeHtml + '</ul>' +
          '</div>' +
        '</div>';
    }

    function rebuildArticleContentsToc(allowAutoResume) {
      const bodyNow = document.getElementById('reader-article-body');
      tocHeadings = [];
      if (bodyNow) {
        const nodes = bodyNow.querySelectorAll('h2.reader-h2, h3.reader-h3');
        nodes.forEach(function (el, idx) {
          const title = String(el.textContent || '').replace(/\s+/g, ' ').trim();
          if (!title) return;
          const level = el.tagName === 'H3' ? 3 : 2;
          const id = 'sec-' + (idx + 1);
          el.id = id;
          tocHeadings.push({ id: id, title: title, level: level, el: el });
        });
      }
      tocActiveId = tocHeadings.length ? tocHeadings[0].id : '';
      renderContentsPanelHtml();

      if (allowAutoResume && tocHeadings.length && !window.location.hash) {
        const st = readWritingTocState();
        const resumeId = (st.lastBookmarkedId && tocHeadings.some(function (h) { return h.id === st.lastBookmarkedId; }))
          ? st.lastBookmarkedId
          : ((st.lastSectionId && st.lastSectionId !== tocHeadings[0].id && tocHeadings.some(function (h) { return h.id === st.lastSectionId; }))
            ? st.lastSectionId
            : '');
        if (resumeId) {
          const hit = tocHeadings.find(function (h) { return h.id === resumeId; });
          const isBmkResume = st.bookmarks.includes(resumeId);
          // Hide generic percent bar when section auto-resume takes over
          const oldBar = document.getElementById('reader-resume-bar');
          if (oldBar) oldBar.hidden = true;
          updateTocActiveHighlight(resumeId, false);
          requestAnimationFrame(function () {
            setTimeout(function () {
              scrollToHeadingId(resumeId, false);
              if (tocResumePillEl && hit) {
                tocResumePillEl.innerHTML =
                  '<span>' + (isBmkResume ? 'Opened at bookmarked section: ' : 'Resumed at: ') + '<strong>' + escHtml(hit.title) + '</strong></span>' +
                  '<div class="reader-toc-resume__acts">' +
                    '<button type="button" data-toc-top class="reader-toc-resume__btn">Top &uarr;</button>' +
                    '<button type="button" data-toc-resume-close class="reader-toc-resume__close" aria-label="Dismiss">&times;</button>' +
                  '</div>';
                tocResumePillEl.hidden = false;
              }
            }, 90);
          });
        }
      }
    }

    if (tocPanelEl) {
      tocPanelEl.addEventListener('click', function (e) {
        const colBtn = e.target.closest('[data-toc-collapse-all]');
        if (colBtn) {
          tocCollapsed = !tocCollapsed;
          renderContentsPanelHtml();
          return;
        }
        const grpBtn = e.target.closest('[data-toc-group-toggle]');
        if (grpBtn) {
          const gid = grpBtn.getAttribute('data-toc-group-toggle');
          if (gid) {
            if (tocCollapsedGroups.has(gid)) tocCollapsedGroups.delete(gid);
            else tocCollapsedGroups.add(gid);
            renderContentsPanelHtml();
          }
          return;
        }
        const bmkBtn = e.target.closest('[data-toc-bmk]');
        if (bmkBtn) {
          e.stopPropagation();
          const bid = bmkBtn.getAttribute('data-toc-bmk');
          if (!bid) return;
          const st = readWritingTocState();
          const set = new Set(st.bookmarks);
          let nextLastBmk = st.lastBookmarkedId;
          if (set.has(bid)) {
            set.delete(bid);
            if (nextLastBmk === bid) {
              const rem = Array.from(set);
              nextLastBmk = rem.length ? rem[rem.length - 1] : '';
            }
            showToast('Bookmark removed.');
          } else {
            set.add(bid);
            nextLastBmk = bid;
            showToast('Section bookmarked — next visit will open right here.');
          }
          saveWritingTocState({ bookmarks: Array.from(set), lastBookmarkedId: nextLastBmk });
          renderContentsPanelHtml();
          return;
        }
        const jumpBtn = e.target.closest('[data-toc-jump]');
        if (jumpBtn) {
          const jid = jumpBtn.getAttribute('data-toc-jump');
          if (jid) {
            scrollToHeadingId(jid, true);
            updateTocActiveHighlight(jid, true);
            if (window.innerWidth < 1120) {
              tocCollapsed = true;
              renderContentsPanelHtml();
            }
          }
        }
      });
    }
    if (tocResumePillEl) {
      tocResumePillEl.addEventListener('click', function (e) {
        if (e.target.closest('[data-toc-top]')) {
          tocResumePillEl.hidden = true;
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (e.target.closest('[data-toc-resume-close]')) {
          tocResumePillEl.hidden = true;
        }
      });
    }

    rebuildArticleContentsToc(true);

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
      syncTocActiveFromScroll();
      if (!topProgBar) return;
      const pct = computeArticleCompletion();
      topProgBar.style.transform = 'scaleX(' + (pct / 100).toFixed(4) + ')';
      topProgBar.setAttribute('aria-valuenow', String(Math.round(pct)));
    }

    let progTimer = null;
    function recordProgress() {
      if (!articleEl) return;
      const pct = computeArticleCompletion();
      if (window.scrollY > 180 && pct > 5) {
        saveWritingProgress(writing.slug, window.scrollY, pct);
        if (tocActiveId) saveWritingTocState({ lastSectionId: tocActiveId });
      }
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


  window.__DuburiWritings = {
    BADGE_COLORS,
    BADGE_ICONS,
    BADGE_ICON_LABELS,
    CFG,
    CORE_BADGE_IDS,
    DEFAULT_COVER_SRC,
    DEFAULT_FORMATTING,
    DUBURI_MINI_LOGO,
    addCustomCategory,
    adminResetUserPassword,
    applyFormattingVars,
    attachBasicWritingToolbar,
    buildDuburiAuthHeaders,
    calcReadTime,
    canDeleteWritings,
    canManageComments,
    canManageUsers,
    canViewUsers,
    canWrite,
    clampNum,
    createCustomBadge,
    defaultBadgesForRole,
    deleteComment,
    deleteCustomBadge,
    deleteCustomRoleDef,
    deleteQuizSubmission,
    deleteR2MediaUrls,
    deleteWriting,
    escHtml,
    fetchComments,
    fetchQuizSubmissions,
    fetchSavedWritingIds,
    fetchUsers,
    fetchWritings,
    findRoleDef,
    formatDate,
    formatDateTime,
    getAllProgress,
    getAllSeriesSummaries,
    getCoverSrc,
    getInitial,
    getRoleLabel,
    getSafeRedirect,
    getSeriesInfo,
    getSession,
    getUserBadges,
    getUserReactions,
    getWorkerSessionToken,
    groupThreads,
    hasBilingualVersion,
    hasStudioAccess,
    isPrivateItem,
    isR2MediaUrl,
    isSafeImageSrc,
    loadQuizModule,
    markAdminCommentsRead,
    markUserAdminRepliesRead,
    normalizeAllowedUsers,
    normalizeSeriesSlug,
    populateCategorySelectEl,
    postReply,
    readBadges,
    readCustomCategories,
    readLocalUsers,
    readRolesCatalog,
    readSiteSettings,
    removeCustomCategory,
    removeUser,
    renderAccessChecklistHtml,
    renderArticleBody,
    renderBadgePillHtml,
    renderCommentBubbleHtml,
    renderTakeawaysHtml,
    renderUserBadgesHtml,
    renderWordStatsHtml,
    resolveWorkerAudioSrc,
    resolveWritingAuthor,
    sanitizeFormatting,
    saveSiteSettings,
    saveWriting,
    setTxt,
    sha256Hex,
    showToast,
    signIn,
    signOut,
    signUp,
    syncCategoriesFromWorker,
    syncRolesFromWorker,
    syncWorkerSession,
    todayIso,
    toggleBookmark,
    toggleQuizSubmissionReviewed,
    toggleUserBadge,
    toggleUserBlock,
    updateOwnPassword,
    updateOwnProfile,
    updateUserRole,
    uploadWritingAudioToR2,
    uploadWritingImageToR2,
    upsertRoleDef
  };

  document.addEventListener('DOMContentLoaded', function () {
    if (getSession() && !getWorkerSessionToken()) { syncWorkerSession(); }
    initHomeFeaturedSection();
    initWritingsPage();
    initReaderPage();
    notifyNavSync();
  });
})();
