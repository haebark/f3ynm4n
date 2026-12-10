const stylesheet = '<link rel="stylesheet" href="/assets/f3-reading.css?v=2">';
const reader = '<script defer src="/assets/f3-reading.js"></script>';
const home = '<script defer src="/assets/f3-home-editions.js"></script>';
const reserved = /^(?:admin|login|auth|og|misik_index|misik-extras|sanguo-index|ai-special|misik-cover|sanguo-cover|all-articles)(?:\.html)?$/i;

export async function onRequest(context) {
  const {request, next} = context;
  const path = new URL(request.url).pathname;
  const response = await next();
  if (request.method !== 'GET' || !response.ok ||
      !response.headers.get('Content-Type')?.startsWith('text/html')) return response;
  const isHome = /^\/(?:index(?:\.html)?|f3ynm4n(?:\.html)?)?$/i.test(path);
  if (!isHome && (!/^\/[^/]+\/?$/.test(path) || reserved.test(path.slice(1).replace(/\/$/, '')))) return response;
  return new HTMLRewriter().on('head', {
    element(head) { head.append(stylesheet + (isHome ? home : reader), {html:true}); },
  }).transform(response);
}
