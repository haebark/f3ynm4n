(() => {
  'use strict';

  const editionOrder = {
    ai: ['not-my-novel', 'three-clocks', 'build-vs-serve', 'investing-in-ai-power', 'orbital-data-centers', 'end-of-exams', 'power-of-the-sun'],
    misik: ['misik-1', 'misik-2', 'misik-3', 'misik-4', 'misik-5', 'misik-epilogue', 'misik-6', 'misik-artisan', 'fine-dining', 'tofu-at-the-market'],
    sanguo: ['guo-jia', 'zhou-yu', 'jia-xu', 'sima-yi', 'cao-cao-xunyu', 'zhuge-liang', 'guan-yu-jingzhou', 'cao-cao-destiny'],
  };
  const coverPaths = {ai: '/ai-special', misik: '/misik-cover', sanguo: '/sanguo-cover'};
  const slugPattern = /^[\p{L}\p{N}][\p{L}\p{N}_-]{0,159}$/u;
  const current = new URL(location.href);
  const edition = current.searchParams.get('edition');
  const body = document.body;
  const pageReady = document.readyState === 'complete' ? Promise.resolve() :
    new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, {once:true}));

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function articleURL(row) {
  const fallbackPath = ({"폴백-":"/fallback-1-1","우리동네-슈퍼스타-폴백-12":"/fallback-1-2","우리동네-슈퍼스타-폴백-13":"/fallback-1-3","우리동네-슈퍼스타-폴백-14":"/fallback-1-4"})[row.slug];
  if (typeof fallbackPath === "string" && !row.href) return new URL(fallbackPath, location.origin);
    if (row.href) {
      try {
        const target = new URL(row.href, location.origin + '/');
        if (target.origin === location.origin && target.protocol === 'https:' && !target.username && !target.password) {
          target.pathname = target.pathname.replace(/\.html$/i, '');
          return target;
        }
      } catch { /* The article shell is the fallback for rows without a usable path. */ }
    }
    const target = new URL('/article', location.origin);
    target.searchParams.set('slug', row.slug);
    return target;
  }

  function bylineDate(iso) {
    const date = new Date(iso);
    return Number.isNaN(+date) ? '' : new Intl.DateTimeFormat('ko-KR', {timeZone:'Asia/Seoul'}).format(date);
  }

  function articleLink(row, context) {
    const url = articleURL(row);
    url.searchParams.delete('edition');
    if (context) url.searchParams.set('edition', context);
    return url.pathname + url.search + url.hash;
  }

  function locationKey(url) {
    try {
      return decodeURIComponent(url.pathname).replace(/\/$/, '').replace(/\.html$/i, '');
    } catch { return ''; }
  }

  function currentArticle(articles) {
    const parameter = current.searchParams.get('slug');
    const shell = /^\/article(?:\.html)?\/?$/.test(current.pathname);
    if (shell) return articles.find(row => row.slug === parameter);
    const path = locationKey(current);
    return articles.find(row => {
      const url = articleURL(row);
      return locationKey(url) === path && !url.searchParams.has('slug');
    }) || articles.find(row => path === '/' + row.slug);
  }

  async function fetchOrder() {
    const response = await fetch('/api/article-order', {credentials:'omit', signal:AbortSignal.timeout(8500)});
    if (!response.ok) throw new Error('article_order_unavailable');
    const payload = await response.json();
    if (!Array.isArray(payload.articles)) throw new Error('article_order_unavailable');
    const seen = new Set();
    return payload.articles.filter(row => {
      if (!row || typeof row.slug !== 'string' || !slugPattern.test(row.slug) ||
          typeof row.title !== 'string' || !row.title.trim() || seen.has(row.slug)) return false;
      seen.add(row.slug);
      return true;
    });
  }

  function renderEdition(articles) {
    const published = new Map(articles.map(row => [row.slug, row]));
    for (const item of document.querySelectorAll('[data-edition-slug]')) {
      const row = published.get(item.dataset.editionSlug);
      if (!row) continue;
      const title = item.querySelector('[data-edition-title]');
      const link = element('a', title.textContent, title.className);
      link.href = articleLink(row, body.dataset.f3Edition);
      title.replaceWith(link);
      item.querySelector('[data-edition-pending]')?.remove();
    }
  }

  function renderArchive(articles) {
    const list = document.getElementById('f3-all-articles');
    const status = document.getElementById('f3-archive-status');
    const rows = document.createDocumentFragment();
    const archive = articles.some(row => row.slug === 'medici') ? articles : [...articles, {slug:'medici',title:'속력보다 방향',href:'/medici',created_at:'2026-11-17T00:00:00+09:00'}].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
    for (const row of archive) {
      const li = element('li');
      li.id = 'entry-' + row.slug;
      const a = element('a');
      a.href = articleLink(row);
      a.append(element('time', bylineDate(row.created_at)), element('span', row.title.trim()));
      li.append(a);
      rows.append(li);
    }
    list.replaceChildren(rows);
    status.textContent = archive.length ? '공개 글 ' + archive.length + '편 · 최신순' : '공개된 글이 없습니다.';
    let target = '';
    try { target = decodeURIComponent(location.hash.slice(1)); } catch { /* No entry to restore. */ }
    if (target.startsWith('entry-')) {
      const entry = document.getElementById(target);
      if (entry) entry.scrollIntoView({block:'center'});
    }
  }

  function turnLink(direction, row, context) {
    if (!row) return element('span', undefined, 'f3-turn-empty');
    const a = element('a', undefined, 'f3-turn-' + direction);
    a.rel = direction;
    a.href = row.link || articleLink(row, context);
    a.append(element('span', direction === 'prev' ? '← 이전 글' : '다음 글 →'), element('strong', row.title.trim()));
    return a;
  }

  function mountTurns(articles) {
    const row = currentArticle(articles);
    if (!row || document.querySelector('.f3-page-turn')) return;
    const inEdition = Boolean(Object.hasOwn(editionOrder, edition) && editionOrder[edition].includes(row.slug));
    const context = inEdition ? edition : null;
    const editionRows = context ? editionOrder[context] : [];
    const bySlug = new Map(articles.map(item => [item.slug,item]));
    const collection = context ? editionRows.map(slug => bySlug.get(slug)).filter(Boolean) : articles;
    const index = collection.indexOf(row);
    if (index < 0) return;

    const back = context ? coverPaths[context] + '#contents' : '/all-articles#entry-' + encodeURIComponent(row.slug);
    const previous = collection[index-1] || (context ? {title:'특집 목차', link:back} : null);
    const next = collection[index+1] || (context ? {title:'뒤표지 · 매니페스토', link:coverPaths[context]+'#back-cover'} : null);
    // Article styles sometimes fix every <nav> to the top of the screen.
    const nav = element('div', undefined, 'f3-page-turn');
    nav.setAttribute('role', 'navigation');
    nav.setAttribute('aria-label', context ? '특집 읽는 순서' : '최신순 글 이동');
    const middle = element('a', context ? '특집 목차' : '전체 글', 'f3-turn-list');
    middle.href = back;
    nav.append(turnLink('prev',previous,context), middle, turnLink('next',next,context));

    // The engagement script has mounted by DOMContentLoaded. Use the first
    // end-of-page landmark, even when the article has several body blocks.
    const boundary = document.querySelector('[data-f3-engagement], footer:not(article footer), .bottom-nav:not(article .bottom-nav)');
    if (boundary) boundary.before(nav);
    else body.append(nav);

    const legacy = document.getElementById('article-nav');
    if (legacy) legacy.hidden = true;

    if (context) {
      const heading = document.querySelector('h1');
      if (heading) {
        const spot = editionRows.indexOf(row.slug)+1;
        const title = {ai:'AI 특집',misik:'미식의 나라',sanguo:'삼국지 인물론'}[context];
        const number = context === 'ai' && row.slug === 'power-of-the-sun' ? '맺음말' : context === 'ai' ? spot+'/6' : spot+'/'+editionRows.length;
        const badge = element('a', title+' · '+number, 'f3-reading-position');
        badge.href = back;
        heading.before(badge);
      }
    }
  }

  async function start() {
    try {
      const articles = await fetchOrder();
      if (body.dataset.f3Edition) renderEdition(articles);
      else if (body.hasAttribute('data-f3-archive')) renderArchive(articles);
      else {
        await pageReady;
        mountTurns(articles);
      }
    } catch {
      const status = document.getElementById('f3-archive-status') || document.getElementById('f3-edition-status');
      if (status) status.textContent = document.querySelector('#f3-all-articles li') ? '최신 목록을 불러오지 못했습니다. 저장된 목록을 표시합니다.' : '목록을 불러오지 못했습니다. 잠시 후 새로고침해 주세요.';
    }
  }

  start();
})();
