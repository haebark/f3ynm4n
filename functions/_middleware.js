import {latestRows, latestCards, rss} from './_seo.js';
const stylesheet = '<link rel="stylesheet" href="/assets/f3-reading.css?v=2">';
const reader = '<script defer src="/assets/f3-reading.js?v=2"></script>';
const home = '<script defer src="/assets/f3-home-editions.js"></script>';
const reserved = /^(?:admin|login|auth|og|misik_index|misik-extras|sanguo-index|ai-special|misik-cover|sanguo-cover|all-articles)(?:\.html)?$/i;

async function route(context) {
  const {request, next} = context;
  const url = new URL(request.url);
  const path = url.pathname;
  const legacy = {"폴백-":"/fallback-1-1","우리동네-슈퍼스타-폴백-12":"/fallback-1-2","우리동네-슈퍼스타-폴백-13":"/fallback-1-3","우리동네-슈퍼스타-폴백-14":"/fallback-1-4"};
  if ((request.method === 'GET' || request.method === 'HEAD') && /^\/article(?:\.html)?\/?$/.test(path) && !url.searchParams.has('cat')) {
    const slug = url.searchParams.get('slug');
    const dest = Object.hasOwn(legacy,slug) ? legacy[slug] : null;
    if (typeof dest === 'string') {
      url.pathname = dest; url.searchParams.delete('slug');
      return Response.redirect(url.href, 301);
    }
  }
  if (request.method === 'GET' && path === '/rss.xml') {
    const rows = await latestRows(context.env);
    if (rows.length >= 20) return new Response(rss(rows),{headers:{'Content-Type':'application/rss+xml; charset=utf-8','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'}});
  }
  const response = await next();
  if (request.method !== 'GET' || !response.ok ||
      !response.headers.get('Content-Type')?.startsWith('text/html')) return response;
  const isHome = /^\/(?:index(?:\.html)?|f3ynm4n(?:\.html)?)?$/i.test(path);
  if (!isHome && (!/^\/[^/]+\/?$/.test(path) || reserved.test(path.slice(1).replace(/\/$/, '')))) return response;
  const rewriter = new HTMLRewriter().on('head', {
    element(head) { head.append(stylesheet + (isHome ? home : reader), {html:true}); },
  });
  if (!isHome) rewriter.on('script[src="/assets/f3-reading.js"]', {element(script) { script.remove(); }});
  if (isHome) {
    const rows = await latestRows(context.env);
    if (rows.length >= 12) rewriter.on('#recent-grid',{element(el){el.setInnerContent(latestCards(rows),{html:true});}});
  }
  return rewriter.transform(response);
}

export async function onRequest(context) {
  const result = await route(context);
  const response = new Response(result.body,result);
  const headers = response.headers;
  headers.set('Strict-Transport-Security','max-age=86400');
  headers.set('X-Frame-Options','SAMEORIGIN');
  headers.set('X-Content-Type-Options','nosniff');
  headers.set('Permissions-Policy','camera=(), microphone=(), geolocation=()');
  const policy = "object-src 'none'; base-uri 'self'; frame-ancestors 'self'";
  if (!headers.get('Content-Security-Policy')?.includes("frame-ancestors 'self'")) headers.append('Content-Security-Policy',policy);
  return response;
}
