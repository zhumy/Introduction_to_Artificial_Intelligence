(() => {
  const pages = [...document.querySelectorAll('main section.v4-page[id]')];
  const editable = [
    'input', 'textarea', 'select', 'button', 'audio', 'video', 'canvas', 'pre',
    '[contenteditable]', '[role="slider"]', '[role="dialog"]', '[role="button"]'
  ].join(',');

  function currentIndex() {
    const line = (document.querySelector('.frontier-toolbar')?.getBoundingClientRect().bottom || 0) + 28;
    let firstBelow = -1;

    for (const [index, page] of pages.entries()) {
      if (!page.getClientRects().length) continue;
      const { top, bottom } = page.getBoundingClientRect();
      if (top <= line && bottom > line) return index;
      if (top > line && firstBelow < 0) firstBelow = index;
    }

    return firstBelow < 0 ? pages.length - 1 : firstBelow;
  }

  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const direction = { ArrowLeft: -1, ArrowRight: 1, PageUp: -1, PageDown: 1 }[event.key];
    if (!direction || event.target.closest(editable)) return;
    // Keep normal keyboard behavior for links within the learning material.
    if (event.target.closest('a:not(.course-prev, .course-next)')) return;

    let index = currentIndex() + direction;
    while (pages[index] && !pages[index].getClientRects().length) index += direction;
    const next = pages[index];
    if (!next) return;

    event.preventDefault();
    location.hash = next.id;
    // Move focus away from the old page's link without changing the anchor offset.
    next.setAttribute('tabindex', '-1');
    next.focus({ preventScroll: true });
  });
})();
