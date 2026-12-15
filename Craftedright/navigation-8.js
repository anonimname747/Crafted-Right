const topBar = document.querySelector('.site-header');
const menuButton = topBar.querySelector('[aria-haspopup="dialog"]');
const mobileMenu = document.querySelector('.menu');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
menuButton.setAttribute('aria-expanded', 'false');
new MutationObserver(() => menuButton.setAttribute('aria-expanded', String(mobileMenu.open)))
  .observe(mobileMenu, { attributes: true, attributeFilter: ['open'] });
function trackHeader(bar, scroller, locked, topLimit) {
  const page = scroller === window;
  function position() {
    const container = page ? document.scrollingElement : scroller;
    return Math.max(0, Math.min(container.scrollTop, container.scrollHeight - container.clientHeight));
  }
  let anchor = position();
  function show() {
    bar.removeAttribute('data-scroll-hidden');
    anchor = position();
  }
  scroller.addEventListener('scroll', () => {
    const y = position();
    if (locked()) {
      anchor = y;
      return;
    }
    if (y <= topLimit() || (!page && bar.matches(':has(:focus-visible)'))) return show();
    const hidden = bar.hasAttribute('data-scroll-hidden');
    anchor = hidden ? Math.max(anchor,y) : Math.min(anchor,y);
    if (hidden && anchor - y >= 8) show();
    if (!hidden && y - anchor >= 16) {
      bar.setAttribute('data-scroll-hidden', '');
      anchor = y;
    }
  }, { passive: true });
  if (!page) bar.addEventListener('focusin', show);
  return show;
}
const showTopBar = trackHeader(topBar, window, () => !!document.querySelector('dialog[open]'), () => topBar.offsetHeight);
for (const panel of document.querySelectorAll('.collection-dialog__page')) {
  trackHeader(panel.querySelector('.collection-dialog__header'), panel, () => false, () => 0);
}
document.addEventListener('click', event => {
  if (!event.isTrusted || !topBar.hasAttribute('data-scroll-hidden') || event.button !== 0 || !event.detail || getSelection()?.toString()) return;
  const target = event.target;
  const top = parseFloat(getComputedStyle(topBar).top) || 0;
  if (event.clientY < top || event.clientY > top + topBar.offsetHeight || target.closest('a,button,input,select,textarea,summary,img,picture,svg,video,dialog,[role="button"],.font-trial')) return;
  const lines = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = lines.nextNode(); node; node = lines.nextNode()) {
    if (!node.textContent.trim()) continue;
    range.selectNodeContents(node);
    if ([...range.getClientRects()].some(rect => event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom)) return;
  }
  showTopBar();
});

const navLinks = [...document.querySelectorAll('.site-nav__link[href^="#"],.menu__nav a[href^="#"]:not([data-detail-dialog])')];
const sectionLinks = navLinks.map(link => [link, document.getElementById(link.hash.slice(1))]).filter(([, section]) => section);
function updateActiveSection() {
  const activeSection = [...new Set(sectionLinks.map(([, section]) => section))].reverse()
    .find(section => { const rect = section.getBoundingClientRect(); return rect.top <= 140 && rect.bottom > 140; });
  for (const [link, section] of sectionLinks) {
    if (section === activeSection) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', updateActiveSection, { passive: true });
updateActiveSection();

if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const blocks = document.querySelectorAll('.section__title,.hero__lead,.collections .category,.philosophy__text,.projects .media,.materials .category,.cta h2,.footer__top,.footer__row,.footer__legal');
  for (const block of blocks) {
    block.dataset.reveal = block.getBoundingClientRect().top > innerHeight + 16 ? 'below' : 'shown';
  }
  let previousY = scrollY;
  let previousTime = performance.now();
  let velocity = 0;
  let fastUntil = 0;
  window.addEventListener('scroll', () => {
    const now = performance.now();
    const elapsed = now - previousTime;
    const delta = Math.abs(scrollY - previousY);
    velocity = (elapsed > 90 ? 0 : velocity * .55) + .45 * delta / Math.max(8, elapsed);
    if (velocity > 2.5 || delta > 160) fastUntil = now + 90;
    previousY = scrollY;
    previousTime = now;
  }, { passive: true });
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting && ['above','below'].includes(entry.target.dataset.reveal)) {
        entry.target.dataset.reveal = performance.now() < fastUntil ? 'instant' : 'shown';
      }
    }
  }, { rootMargin: '16px 0px' });
  const prepare = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const block = entry.target;
      if (!entry.isIntersecting) block.dataset.reveal = entry.boundingClientRect.top < 0 ? 'above' : 'below';
      else if (['above','below'].includes(block.dataset.reveal) && performance.now() < fastUntil) block.dataset.reveal = 'instant';
      if (entry.isIntersecting) {
        for (const img of block.querySelectorAll('img')) img.decode()?.catch(() => {});
      }
    }
  }, { rootMargin: '96px 0px' });
  for (const block of blocks) { reveal.observe(block); prepare.observe(block); }
  reducedMotion.addEventListener('change', event => {
    if (!event.matches) return;
    reveal.disconnect();
    prepare.disconnect();
    for (const block of blocks) block.removeAttribute('data-reveal');
  });
}
