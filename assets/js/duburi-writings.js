(function () {
  'use strict';
  const clampNum = window.DuburiCore.clampNum;
  const showToast = window.DuburiCore.showToast;
  const toBnDigits = window.DuburiCore.toBnDigits;
  const escHtml = window.DuburiCore.escHtml;

  const __A = window.__DuburiAuth;
  if (!__A) return;
  const {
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
  } = __A;

  const STORAGE_KEY = 'duburi_writings_v38_items';
  const LEGACY_KEYS = ['duburi_writings_v37_items', 'duburi_writings_v36_items'];
  const REACTIONS_KEY = 'duburi_writings_v36_reactions';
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

  function calcReadTime(text) {
    const clean = String(text || '').replace(/!\[[^\]]*\]\([^)]+\)/g, ' ');
    const words = clean.trim().split(/\s+/).filter(Boolean).length;
    const mins = Math.max(1, Math.round(words / 185));
    return mins + ' min read';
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
    DEFAULT_WRITING_CATEGORIES,
    DUBURI_MINI_LOGO,
    addCustomCategory,
    adminResetUserPassword,
    applyFormattingVars,
    attachBasicWritingToolbar,
    bindFavoriteCardClicks,
    bindReactionClicks,
    buildDuburiAuthHeaders,
    calcReadTime,
    canDeleteWritings,
    canManageComments,
    canManageUsers,
    canSeeWritingPreview,
    canViewUsers,
    canWrite,
    checkWritingReadAccess,
    clampNum,
    clearWritingProgress,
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
    fetchFollowedSeries,
    fetchQuizSubmissions,
    fetchSavedWritingIds,
    fetchUsers,
    fetchWritings,
    findRoleDef,
    formatAudioTime,
    formatDate,
    formatDateTime,
    getAllProgress,
    getAllSeriesSummaries,
    getCoverSrc,
    getInitial,
    getPrimaryLang,
    getReaderPrefs,
    getRoleLabel,
    getSafeRedirect,
    getSeriesInfo,
    getSession,
    getUserBadges,
    getUserReactions,
    getWorkerSessionToken,
    getWritingInLang,
    getWritingProgress,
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
    postComment,
    postReply,
    reactionButtonsHtml,
    readBadges,
    readCachedFollowedSeries,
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
    renderFollowBtnInner,
    renderTakeawaysHtml,
    renderUserBadgesHtml,
    renderWordStatsHtml,
    resolveWorkerAudioSrc,
    resolveWritingAuthor,
    sanitizeFormatting,
    saveReaderPrefs,
    saveSiteSettings,
    saveWriting,
    saveWritingProgress,
    setTxt,
    sha256Hex,
    showToast,
    signIn,
    signOut,
    signUp,
    syncCategoriesFromWorker,
    syncRolesFromWorker,
    syncWorkerSession,
    toBnDigits,
    todayIso,
    toggleBookmark,
    toggleFollowSeries,
    toggleQuizSubmissionReviewed,
    toggleUserBadge,
    toggleUserBlock,
    updateOwnPassword,
    updateOwnProfile,
    updateUserRole,
    uploadWritingAudioToR2,
    uploadWritingImageToR2,
    upsertRoleDef,
    writingCardHtml
  };

  function bootWritingsModule() {
    if (getSession() && !getWorkerSessionToken()) { syncWorkerSession(); }
    const homeWritingsSec = document.getElementById('featured-writings');
    if (homeWritingsSec && window.DuburiCore && typeof window.DuburiCore.whenNearViewport === 'function') {
      window.DuburiCore.whenNearViewport(homeWritingsSec, initHomeFeaturedSection, '500px 0px');
    } else {
      initHomeFeaturedSection();
    }
    notifyNavSync();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootWritingsModule);
  } else {
    bootWritingsModule();
  }
})();
