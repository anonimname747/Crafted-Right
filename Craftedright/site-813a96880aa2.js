const menu = document.querySelector('.menu');
const opener = document.querySelector('.site-header button[aria-haspopup="dialog"]');
const notice = document.querySelector('#release-note');
const detailDialogs = document.querySelectorAll('.collection-dialog, .measurement-dialog');
opener.addEventListener('click', () => menu.showModal());
menu.querySelector('button').addEventListener('click', () => menu.close());
menu.addEventListener('close', () => {
  if (!document.querySelector('dialog[open]')) opener.focus({ preventScroll: true });
});
for (const dialog of [menu, notice, ...detailDialogs]) {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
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
      if (returnFocus === opener) menu.close();
      dialog.showModal();
      dialog.querySelector('.collection-dialog__page')?.scrollTo(0, 0);
      dialog.addEventListener('close', () => returnFocus.focus({ preventScroll: true }), { once: true });
    }
    return;
  }
  if (link.hreflang) {
    try { localStorage.setItem('madero.locale', link.hreflang); } catch {}
  }
  if (menu.contains(link)) menu.close();
  if (link.hasAttribute('data-release-link')) {
    event.preventDefault();
    notice.querySelector('h2').textContent = link.getAttribute('aria-label') || link.textContent.trim();
    notice.showModal();
  }
});

{
  const header = document.querySelector('.site-header');
  let lastScrollY = Math.max(0, window.scrollY);
  const movementThreshold = 8;

  window.addEventListener('scroll', () => {
    const currentScrollY = Math.max(0, window.scrollY);
    const movement = currentScrollY - lastScrollY;
    if (currentScrollY <= header.offsetHeight) {
      header.removeAttribute('data-scroll-hidden');
    } else if (Math.abs(movement) >= movementThreshold) {
      header.toggleAttribute('data-scroll-hidden', movement > 0);
    } else {
      return;
    }
    lastScrollY = currentScrollY;
  }, { passive: true });
}
