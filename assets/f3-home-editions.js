(() => {
  'use strict';
  const editions = [
    ['misik', '미식의 나라', '음식으로 읽는 사회와 문명', '/misik-cover.html', '#71371c'],
    ['sanguo', '삼국지 인물론', '사람을 통해 읽는 조직과 권력', '/sanguo-cover.html', '#3c4d2a'],
    ['ai', 'AI 특집', '모델에서 산업과 사람의 판단까지', '/ai-special.html', '#293e48'],
  ];

  function element(tag,text,className) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (className) el.className = className;
    return el;
  }

  function art(key) {
    const frame = element('span',undefined,'f3-art');
    frame.dataset.art = key;
    frame.setAttribute('aria-hidden','true');
    const img = element('img');
    img.src = '/assets/f3-edition-art.jpg';
    img.width = 1100;
    img.height = 619;
    img.alt = '';
    frame.append(img);
    return frame;
  }

  const hero = document.querySelector('.hero');
  const featured = document.getElementById('featured');
  if (!hero || !featured || document.getElementById('representative')) return;
  const nav = document.querySelector('body > header nav');
  const oldFeatured = nav?.querySelector('a[href="#featured"]');
  if (oldFeatured) {
    oldFeatured.href = '/ai-special.html';
    oldFeatured.textContent = '이번 호';
  }
  const search = nav?.querySelector('a[href="#recent"]');
  if (search) {
    const archive = element('a','전체 글');
    archive.href = '/all-articles.html';
    search.after(archive);
  }

  const heroLink = element('a',undefined,'f3-hero-issue');
  heroLink.href = '/ai-special.html';
  const headline = element('strong','AI가 바꾼 것, 우리가 정할 것','f3-feature-name');
  heroLink.append(element('span','이번 호 · AI 특집','f3-feature-kicker'), headline, art('ai'),
    element('span','특집 표지 →','f3-feature-link'));
  const bottom = hero.querySelector('.cover-bottom');
  if (bottom) {
    bottom.before(heroLink);
    const cta = bottom.querySelector('.cover-bottom-cta');
    if (cta) {
      cta.href = '/ai-special.html';
      cta.textContent = '이번 호 읽기 →';
    }
  } else {
    hero.append(heroLink);
  }
  hero.classList.add('f3-issue-hero');

  const representative = element('section',undefined,'f3-representative');
  representative.id = 'representative';
  representative.setAttribute('aria-label','대표 기획');
  const cards = element('div',undefined,'series-banners');
  for (const [key,title,summary,href,color] of editions) {
    const link = element('a',undefined,'series-banner-item');
    link.href = href;
    link.style.setProperty('--issue-color',color);
    link.append(element('div',title,'series-banner-title'), element('div',summary,'series-banner-desc'),art(key));
    cards.append(link);
  }
  representative.append(element('div','대표 기획','section-label'),cards);
  featured.before(representative);
  featured.querySelector('.now-running')?.remove();
  const featureLabel = featured.querySelector('.section-label');
  if (featureLabel) featureLabel.textContent = '편집장 추천';
})();
