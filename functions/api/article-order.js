const pageSize = 200;

function reply(articles, status = 200) {
  return Response.json({articles}, {status, headers: {
    'Cache-Control': status === 200 ? 'public, max-age=30, s-maxage=60' : 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...(status === 405 ? {Allow:'GET'} : {}),
  }});
}

export async function handleRequest(request, env, fetcher = fetch) {
  if (request.method !== 'GET') return reply([], 405);
  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) return reply([], 503);
  try {
    const url = new URL('/rest/v1/articles', env.SUPABASE_URL);
    url.search = new URLSearchParams({
      select: 'slug,title,href,created_at', published: 'eq.true',
      order: 'created_at.desc,id.desc', limit: String(pageSize),
    });
    const articles = [];
    const signal = AbortSignal.timeout(6500);
    for (let offset = 0; ; offset += pageSize) {
      url.searchParams.set('offset', String(offset));
      const response = await fetcher(url, {headers: {apikey: env.SUPABASE_PUBLISHABLE_KEY}, signal});
      if (!response.ok) return reply([], 503);
      const page = await response.json();
      if (!Array.isArray(page) || page.length > pageSize) return reply([], 503);
      articles.push(...page);
      if (page.length < pageSize) return reply(articles);
    }
  } catch {
    return reply([], 503);
  }
}

export const onRequest = ({request, env}) => handleRequest(request, env);
