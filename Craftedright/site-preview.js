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
const dialogTimers = new WeakMap();
function openDialog(dialog) {
  clearTimeout(dialogTimers.get(dialog));
  if (!dialog.open) {
    dialog.showModal();
    const page = dialog.querySelector('.collection-dialog__page');
    if (page) page.scrollTop = 0;
    // Establish the transparent starting state before starting both transitions.
    getComputedStyle(dialog).opacity;
    getComputedStyle(dialog, '::backdrop').opacity;
  }
  dialog.setAttribute('data-visible', '');
}
function closeDialog(dialog) {
  if (!dialog.hasAttribute('data-visible')) return;
  dialog.removeAttribute('data-visible');
  const duration = parseFloat(getComputedStyle(dialog).transitionDuration) * 1000;
  if (!duration) return dialog.close();
  dialogTimers.set(dialog, setTimeout(() => dialog.close(), duration + 50));
}
for (const card of [notice, ...detailDialogs]) {
  function dismiss(event) {
    event.preventDefault();
    closeDialog(card);
  }
  card.addEventListener('cancel', dismiss);
  card.addEventListener('submit', dismiss);
  card.addEventListener('transitionend', event => {
    if (event.target !== card || event.propertyName !== 'opacity' || event.pseudoElement) return;
    if (card.hasAttribute('data-visible')) return;
    clearTimeout(dialogTimers.get(card));
    card.close();
  });
}
for (const dialog of [menu, notice, ...detailDialogs]) {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX >= rect.left && event.clientX <= rect.right &&
        event.clientY >= rect.top && event.clientY <= rect.bottom) return;
    if (dialog !== menu) return closeDialog(dialog);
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
      openDialog(dialog);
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
    openDialog(notice);
  }
});
