// Cloudflare Pages Function: Serves a writing's custom uploaded cover image for og:image crawlers
// Falls back cleanly to /assets/img/og-writing-cover.jpg if no custom cover exists.

export async function onRequestGet(context) {
  const reqUrl = new URL(context.request.url);
  const origin = reqUrl.origin || 'https://duburi.org';
  const fallback = `${origin}/assets/img/og-writing-cover.jpg`;

  try {
    const slug = reqUrl.searchParams.get('slug') || '';
    const env = context.env || {};
    if (!slug || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
      return Response.redirect(fallback, 302);
    }

    const base = String(env.SUPABASE_URL).replace(/\/$/, '');
    const apiUrl = `${base}/rest/v1/writings?select=cover_image&status=eq.published&slug=eq.${encodeURIComponent(slug)}&limit=1`;
    const res = await fetch(apiUrl, {
      headers: {
        apikey: env.SUPABASE_ANON_KEY,
        Authorization: 'Bearer ' + env.SUPABASE_ANON_KEY
      }
    });
    if (!res.ok) return Response.redirect(fallback, 302);

    const rows = await res.json();
    const cov = rows && rows[0] && typeof rows[0].cover_image === 'string' ? rows[0].cover_image.trim() : '';
    if (!cov) return Response.redirect(fallback, 302);

    if (/^https:\/\//i.test(cov)) {
      return Response.redirect(cov, 302);
    }

    const m = cov.match(/^data:(image\/(?:webp|avif|jpeg|png));base64,([A-Za-z0-9+/=]+)$/);
    if (!m) return Response.redirect(fallback, 302);

    const mime = m[1];
    const binStr = atob(m[2]);
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);

    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': mime,
        'Cache-Control': 'public, max-age=3600'
      }
    });
  } catch (_) {
    return Response.redirect(fallback, 302);
  }
}
