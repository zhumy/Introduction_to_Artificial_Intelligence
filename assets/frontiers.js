if (document.body.classList.contains('frontiers-only')) {
  const toolbar = document.querySelector('.frontier-toolbar');
  const fullscreenButton = toolbar.querySelector('[data-fp-full]');
  const deck = document.documentElement;
  let pendingPage = null;
  let presentingPage = null;
  let presentingHash = "";
  let restoreFrame = 0;

  function visiblePage() {
    const y = Math.min(toolbar.getBoundingClientRect().bottom + 24, innerHeight - 1);
    const hit = document.elementFromPoint(innerWidth / 2, y)?.closest('.frontier-lesson');
    if (hit) return hit;
    return [...document.querySelectorAll('.frontier-lesson')].find(page => {
      const bounds = page.getBoundingClientRect();
      return bounds.bottom > y && bounds.top < innerHeight;
    });
  }

  // Capture the reading position before invoking the browser's fullscreen change.
  fullscreenButton.addEventListener('click', async () => {
    pendingPage = visiblePage();
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await deck.requestFullscreen();
    } catch (error) {
      pendingPage = null;
      console.warn('全屏不可用', error);
    }
  });

  window.addEventListener('scroll', () => {
    if (document.fullscreenElement === deck && !restoreFrame && !pendingPage) {
      presentingPage = visiblePage() ?? presentingPage;
      if (location.hash === '#' + presentingPage?.id) presentingHash = location.hash;
    }
  }, { passive: true });

  document.addEventListener('fullscreenchange', () => {
    // A keyboard turn can update the address before the scroll event is delivered.
    const unsyncedAnchor = presentingPage && location.hash !== presentingHash
      ? document.getElementById(location.hash.slice(1))?.closest('.frontier-lesson')
      : null;
    const page = pendingPage ?? unsyncedAnchor ?? presentingPage;
    pendingPage = null;
    cancelAnimationFrame(restoreFrame);
    // Wait for the fullscreen viewport and the toolbar rules to take effect.
    restoreFrame = requestAnimationFrame(() => {
      restoreFrame = requestAnimationFrame(() => {
        restoreFrame = 0;
        if (!page) return;
        page.scrollIntoView({ block: 'start', behavior: 'instant' });
        page.setAttribute('tabindex', '-1');
        page.focus({ preventScroll: true });
        presentingPage = document.fullscreenElement === deck ? page : null;
        presentingHash = presentingPage ? location.hash : '';
      });
    });
  });
}

document.addEventListener('click', event => {
  const trigger = event.target.closest('[data-fr-zoom]');
  if (!trigger) return;
  const panel = trigger.closest('.fr-panel');
  const dialog = document.createElement('dialog');
  const close = document.createElement('button');
  const caption = panel.querySelector('figcaption').cloneNode(true);
  const art = panel.querySelector('template')?.content.cloneNode(true)
    ?? panel.querySelector('.fr-art').cloneNode(true);
  dialog.className = 'fr-zoom-dialog';
  dialog.setAttribute('aria-label', trigger.textContent.trim());
  close.type = 'button';
  close.textContent = '关闭';
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    dialog.remove();
    trigger.focus({ preventScroll: true });
  }, { once: true });
  const enlarged = document.createElement('figure');
  enlarged.append(art, caption);
  dialog.append(close, enlarged);
  document.body.append(dialog);
  dialog.showModal();
});

// Keep bookmarks to electives made before they were moved out of the main deck.
const electiveDirectory = document.querySelector('[data-elective-ids]');
if (electiveDirectory) {
  const electiveIds = new Set(electiveDirectory.dataset.electiveIds.split(' '));
  function followElectiveBookmark() {
    if (!electiveIds.has(location.hash.slice(1))) return;
    const target = new URL(electiveDirectory.href);
    target.hash = location.hash;
    location.replace(target);
  }
  window.addEventListener('hashchange', followElectiveBookmark);
  followElectiveBookmark();
}
if (new URLSearchParams(location.search).get('from') === 'full') {
  document.querySelectorAll('a[href^="frontiers.html#"]').forEach(link => {
    link.href = 'index.html' + link.hash;
  });
}
