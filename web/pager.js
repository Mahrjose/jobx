// Page numbers under a long list, for the board and the Data tab.
export const PAGE = 40; // rows of one page

/** Which numbers to show: the first, the last, and the ones around the current page. null is a gap. Pages count from 0. */
export function numbers(page, last){
  const shown = [...new Set([0, page - 1, page, page + 1, last])].filter(n => n >= 0 && n <= last), out = [];
  for (const n of shown){
    if (out.length && n - out.at(-1) === 2) out.push(n - 1); // a gap of one is just that number
    else if (out.length && n - out.at(-1) > 2) out.push(null);
    out.push(n);
  }
  return out;
}
/** The page that is really there, if the list got shorter. */
export const onPage = (page, count) => Math.max(0, Math.min(page, Math.ceil(count / PAGE) - 1));

/** Draws the numbers into box. go(page) is called for a click. */
export function drawPages(box, page, count, go){
  const last = Math.ceil(count / PAGE) - 1;
  box.hidden = last < 1;
  if (last < 1) return box.replaceChildren();
  const button = (text, name, to, off) => { const b = Object.assign(document.createElement('button'), {type: 'button', textContent: text, disabled: !!off}); b.setAttribute('aria-label', name); if (to === page) b.setAttribute('aria-current', 'page'); b.addEventListener('click', () => go(to)); return b };
  const text = (tag, content) => Object.assign(document.createElement(tag), {textContent: content});
  box.replaceChildren(button('‹', 'Previous page', page - 1, !page), ...numbers(page, last).map(n => n == null ? text('span', '…') : button(String(n + 1), `Page ${n + 1}`, n)), button('›', 'Next page', page + 1, page === last),
    text('small', `${(page * PAGE + 1).toLocaleString('en')}–${Math.min(count, (page + 1) * PAGE).toLocaleString('en')} of ${count.toLocaleString('en')}`));
}
