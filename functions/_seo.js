// Published-only metadata for the initial HTML and RSS. Static snapshots remain a fallback.
const SITE = 'https://f3ynm4n.com';
const XML = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safePath = row => {
  if (typeof row.href !== 'string' || !row.href) return null;
  try {
    const u=new URL(row.href,SITE+'/');
    if (u.origin!==SITE || u.username || u.password || u.search || u.hash || !/^\/[a-z0-9_-]+(?:\.html)?$/i.test(u.pathname)) return null;
    return u.pathname.replace(/\.html$/i,'');
  } catch { return null; }
};
export async function latestRows(env,fetcher=fetch) {
  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) return [];
  try {
    const u=new URL('/rest/v1/articles',env.SUPABASE_URL);
    u.search=new URLSearchParams({select:'title,subtitle,tag,href,created_at,category',published:'eq.true',category:'neq.fiction',href:'not.is.null',order:'created_at.desc,id.desc',limit:'30'});
    const r=await fetcher(u,{headers:{apikey:env.SUPABASE_PUBLISHABLE_KEY},signal:AbortSignal.timeout(1800),cf:{cacheTtl:60,cacheEverything:true}});
    if (!r.ok) return [];
    const data=await r.json();
    if(!Array.isArray(data)) return [];
    return data.filter(a=>a && safePath(a) && typeof a.title==='string' && a.title.trim() && Number.isFinite(Date.parse(a.created_at)));
  } catch { return []; }
}
export function latestCards(rows) {
  return rows.slice(0,12).map(a=>{
    const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date(a.created_at));
    return '<a href="'+XML(safePath(a))+'" style="display:block;padding:32px;border:1px solid var(--border);text-decoration:none;color:inherit;"><div style="font-size:10px;letter-spacing:2px;color:var(--gold);text-transform:uppercase;margin-bottom:8px;">'+XML(a.tag)+'</div><div style="font-family:\'Noto Serif KR\',serif;font-size:18px;font-weight:700;line-height:1.35;color:var(--off-white);margin-bottom:10px;">'+XML(a.title).replace(/\\n|\n/g,'<br>')+'</div><p style="font-size:12px;line-height:1.75;color:var(--mid);">'+XML(a.subtitle)+'</p><div style="margin-top:16px;font-size:10px;letter-spacing:1px;color:var(--gold);font-family:\'Space Mono\',monospace;display:flex;justify-content:space-between;"><span>읽기 →</span><span style="color:var(--mid);">'+date+'</span></div></a>';
  }).join('');
}
export function rss(rows){
  return '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>파인만 매거진 F3YNM4N</title><link>'+SITE+'/</link><description>파인만 매거진 최신 글</description><language>ko</language><atom:link href="'+SITE+'/rss.xml" rel="self" type="application/rss+xml"/>'+rows.slice(0,20).map(a=>{const url=SITE+safePath(a);return '<item><title>'+XML(a.title)+'</title><link>'+XML(url)+'</link><guid>'+XML(url)+'</guid><description>'+XML(a.subtitle||a.title)+'</description><pubDate>'+new Date(a.created_at).toUTCString()+'</pubDate></item>'}).join('')+'</channel></rss>';
}
