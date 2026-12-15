const menu = document.querySelector('.menu');
const opener = document.querySelector('.site-header button[aria-haspopup="dialog"]');
const notice = document.querySelector('#release-note');
const detailDialogs = document.querySelectorAll('.collection-dialog, .measurement-dialog');
const menuHeader = opener.closest('header');
function positionMenu() {
  menu.style.setProperty('--menu-width', window.innerWidth + 'px');
  menu.style.setProperty('--menu-top', Math.floor(menuHeader.getBoundingClientRect().bottom) + 'px');
}
const compactMenu = matchMedia('(max-width: 719px)');
let closeTimer;
function openMenu() {
  clearTimeout(closeTimer);
  delete menu.dataset.closing;
  menu.querySelector('nav').inert = false;
  opener.setAttribute('aria-expanded', 'true');
  positionMenu();
  if (!menu.open) menu.showModal();
}
function closeMenu() {
  if (!menu.open || menu.dataset.closing) return;
  opener.setAttribute('aria-expanded', 'false');
  if (!compactMenu.matches || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    menu.close();
    return;
  }
  menu.dataset.closing = 'true';
  menu.querySelector('nav').inert = true;
  closeTimer = setTimeout(() => menu.close(), 620);
}
opener.addEventListener('click', openMenu);
menu.addEventListener('cancel', event => {
  event.preventDefault();
  closeMenu();
});
menu.addEventListener('transitionend', event => {
  if (event.target === menu && event.propertyName === 'clip-path' && menu.dataset.closing) menu.close();
});
window.addEventListener('resize', () => {
  if (menu.open) positionMenu();
});
menu.querySelector('button').addEventListener('click', () => menu.close());
menu.addEventListener('close', () => {
  clearTimeout(closeTimer);
  delete menu.dataset.closing;
  menu.querySelector('nav').inert = false;
  if (!document.querySelector('dialog[open]')) opener.focus({ preventScroll: true });
});
for (const dialog of [menu, notice, ...detailDialogs]) {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX >= rect.left && event.clientX <= rect.right &&
        event.clientY >= rect.top && event.clientY <= rect.bottom) return;
    if (dialog !== menu) return dialog.close();
    const toggle = opener.getBoundingClientRect();
    if (menu.dataset.closing && event.clientX >= toggle.left && event.clientX <= toggle.right &&
        event.clientY >= toggle.top && event.clientY <= toggle.bottom) openMenu();
    else closeMenu();
  });
}

document.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link) return;
  if (link.dataset.detailDialog) {
    const dialog = document.getElementById(link.dataset.detailDialog);
    if (dialog instanceof HTMLDialogElement) {
      event.preventDefault();
      const returnFocus = menu.contains(link) ? opener : link;
      if (returnFocus === opener) closeMenu();
      dialog.showModal();
      dialog.querySelector('.collection-dialog__page')?.scrollTo(0, 0);
      dialog.addEventListener('close', () => returnFocus.focus({ preventScroll: true }), { once: true });
    }
    return;
  }
  if (link.hreflang) {
    try { localStorage.setItem('madero.locale', link.hreflang); } catch {}
  }
  if (menu.contains(link)) closeMenu();
  if (link.hasAttribute('data-release-link')) {
    event.preventDefault();
    notice.querySelector('h2').textContent = link.getAttribute('aria-label') || link.textContent.trim();
    notice.showModal();
  }
});
