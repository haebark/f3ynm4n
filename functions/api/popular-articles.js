const SLUG = /^[\p{L}\p{N}][\p{L}\p{N}_-]{0,159}$/u;
function reply(data, status = 200) {
  return new Response(JSON.stringify(data), {status, headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': status === 200 ? 'public, max-age=60, s-maxage=120, stale-while-revalidate=300' : 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...(status === 405 ? {'Allow': 'GET'} : {}),
  }});
}
export async function handleRequest(request, env, fetcher = fetch) {
  if (request.method !== 'GET') return reply({error: 'method_not_allowed'}, 405);
  const limitText = new URL(request.url).searchParams.get('limit') ?? '10';
  if (!['5', '10'].includes(limitText)) return reply({error: 'invalid_limit'}, 400);
  const limit = Number(limitText);
  if (typeof env.ENGAGEMENT_TOKEN !== 'string' || env.ENGAGEMENT_TOKEN.length < 32 ||
      !env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) return reply({error: 'not_configured'}, 503);
  let database;
  try { database = new URL(env.SUPABASE_URL); } catch { return reply({error: 'not_configured'}, 503); }
  if (database.protocol !== 'https:' || !database.hostname.endsWith('.supabase.co')) return reply({error: 'not_configured'}, 503);
  try {
    const res = await fetcher(new URL('/rest/v1/rpc/f3_engagement_popular', database), {
      method: 'POST',
      headers: {apikey: env.SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json'},
      body: JSON.stringify({p_token: env.ENGAGEMENT_TOKEN, p_limit: limit}),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) throw new Error('upstream');
    const data = await res.json();
    if (!data || !Array.isArray(data.articles) || data.articles.length > limit) throw new Error('upstream');
    const articles = data.articles.map(row => {
      const views = typeof row.views === 'number' ? row.views
        : typeof row.views === 'string' && /^\d+$/.test(row.views) ? Number(row.views) : NaN;
      if (typeof row.slug !== 'string' || !SLUG.test(row.slug) || typeof row.title !== 'string' ||
          !row.title.trim() || row.title.length > 2000 || !Number.isSafeInteger(views) || views < 1) throw new Error('upstream');
      return {slug: row.slug, title: row.title, category: String(row.category || ''),
        tag: String(row.tag || ''), views};
    });
    const startedAt = typeof data.started_at === 'string' && Number.isFinite(Date.parse(data.started_at)) ? data.started_at : null;
    return reply({articles, started_at: startedAt});
  } catch {
    return reply({error: 'temporarily_unavailable'}, 503);
  }
}
export const onRequest = ({request, env}) => handleRequest(request, env);
