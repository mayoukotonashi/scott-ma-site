'use strict';
// Keep focus in the field while comparing hits, including across result batches.
function cycleResults(input, list, selector, moreSelector) {
  input.addEventListener('keydown', e => {
    if (e.isComposing || e.keyCode === 229) return;
    // Escape closes the dialog without first erasing the search field.
    if (e.key === 'Escape' && input.closest('dialog')) {
      e.preventDefault();
      e.stopPropagation();
      input.closest('dialog').close();
      return;
    }
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (e.repeat) return;
    const current = list.querySelector('[aria-current="true"]');
    if (e.ctrlKey || e.metaKey) {
      (current || list.querySelector(selector))?.click();
      return;
    }
    let items = [...list.querySelectorAll(selector)];
    if (!items.length) return;
    const i = items.indexOf(current);
    if (!e.shiftKey && i === items.length - 1 && moreSelector) {
      list.querySelector(moreSelector)?.click();
      items = [...list.querySelectorAll(selector)];
    }
    const next = e.shiftKey ? items[i > 0 ? i-1 : items.length-1] : items[(i+1) % items.length];
    current?.removeAttribute('aria-current');
    next.setAttribute('aria-current', 'true');
    (next.closest('.entry,.profile') || next).scrollIntoView({block:'nearest'});
  });
}
