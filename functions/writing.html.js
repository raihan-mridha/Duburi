// Cloudflare Pages Function: Dynamic Open Graph & Twitter Social Preview for Every Writing
// Automatically injects the exact writing title, description, canonical URL, and main cover image
// for social media crawlers (Facebook, WhatsApp, X/Twitter, Telegram, LinkedIn, iMessage).

const SEED_META = {
  'from-the-surface-to-the-depth-why-the-heart-tires': {
    title: 'From the Surface to the Depth: Why the Heart Tires Before the Body',
    excerpt: 'Why modern exhaustion rarely comes from too much work alone, and how returning from hurried surface living to deliberate presence before Allah restores quiet strength.',
    category: 'Reflections'
  },
  'the-quiet-lantern-before-fajr': {
    title: 'The Quiet Lantern Before Fajr',
    excerpt: 'A short story about an elderly bookbinder whose unseen pre-dawn habit quietly steadied an entire neighborhood without ever asking for recognition.',
    category: 'Stories'
  },
  'qalban-shaakirah-awakening-the-grateful-heart': {
    title: 'Qalban Shaakirah: Awakening the Grateful Heart',
    excerpt: 'Recognizing quiet blessings inside ordinary days — moving gratitude from a polite spoken habit into an anchored posture of the heart.',
    category: 'Reflections'
  },
  'parenting-the-nafs-consistency-over-perfectionism': {
    title: 'Parenting the Nafs: Consistency Over Perfectionism',
    excerpt: 'Why sudden bursts of spiritual intensity fade so quickly, and how small, unhurried daily steps inspired by the Prophet ﷺ reshape the heart.',
    category: 'Tazkiyah'
  }
};

async function resolveWritingMeta(slug, id, env) {
  // 1. Try Supabase Cloud if configured via Cloudflare Pages Environment Variables
  if (env && env.SUPABASE_URL && env.SUPABASE_ANON_KEY && (slug || id)) {
    try {
      const base = String(env.SUPABASE_URL).replace(/\/$/, '');
      const filter = slug
        ? 'slug=eq.' + encodeURIComponent(slug)
        : 'id=eq.' + encodeURIComponent(id);
      const url = `${base}/rest/v1/writings?select=slug,title,excerpt,category,cover_image&status=eq.published&${filter}&limit=1`;
      const res = await fetch(url, {
        headers: {
          apikey: env.SUPABASE_ANON_KEY,
          Authorization: 'Bearer ' + env.SUPABASE_ANON_KEY
        }
      });
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows[0]) return rows[0];
      }
    } catch (_) {}
  }

  // 2. Fallback to built-in published writings metadata
  if (slug && SEED_META[slug]) {
    return Object.assign({ slug, cover_image: '' }, SEED_META[slug]);
  }
  return null;
}

export async function onRequestGet(context) {
  try {
    const response = await context.next();
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('text/html')) return response;

    const reqUrl = new URL(context.request.url);
    const slug = reqUrl.searchParams.get('slug') || '';
    const id = reqUrl.searchParams.get('id') || '';
    if (!slug && !id) return response;

    const meta = await resolveWritingMeta(slug, id, context.env);
    if (!meta) return response;

    const origin = reqUrl.origin || 'https://duburi.org';
    const pageUrl = `${origin}/writing.html?slug=${encodeURIComponent(meta.slug || slug)}`;
    const fullTitle = `${meta.title} — Duburi Writings`;
    const desc = meta.excerpt || "Read full reflections and Tazkiyah essays in Duburi's distraction-free reading sanctuary.";

    let ogImage = `${origin}/assets/img/og-writing-cover.jpg`;
    if (meta.cover_image && typeof meta.cover_image === 'string') {
      const cov = meta.cover_image.trim();
      if (/^https:\/\//i.test(cov)) {
        ogImage = cov;
      } else if (/^data:image\/(webp|avif|jpeg|png);base64,/i.test(cov)) {
        ogImage = `${origin}/api/og-image?slug=${encodeURIComponent(meta.slug || slug)}`;
      }
    }

    return new HTMLRewriter()
      .on('title', {
        element(el) {
          el.setInnerContent(fullTitle);
        }
      })
      .on('meta[name="description"]', {
        element(el) { el.setAttribute('content', desc); }
      })
      .on('link[rel="canonical"]', {
        element(el) { el.setAttribute('href', pageUrl); }
      })
      .on('meta[property="og:title"]', {
        element(el) { el.setAttribute('content', fullTitle); }
      })
      .on('meta[property="og:description"]', {
        element(el) { el.setAttribute('content', desc); }
      })
      .on('meta[property="og:url"]', {
        element(el) { el.setAttribute('content', pageUrl); }
      })
      .on('meta[property="og:image"]', {
        element(el) { el.setAttribute('content', ogImage); }
      })
      .on('meta[name="twitter:title"]', {
        element(el) { el.setAttribute('content', fullTitle); }
      })
      .on('meta[name="twitter:description"]', {
        element(el) { el.setAttribute('content', desc); }
      })
      .on('meta[name="twitter:image"]', {
        element(el) { el.setAttribute('content', ogImage); }
      })
      .transform(response);
  } catch (_) {
    return context.next();
  }
}
