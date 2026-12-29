// Shows that something is running, for everything that is not instant. How it looks is in busy.css.
const make = (tag, className, text) => { const e = document.createElement(tag); e.className = className; if (text) e.textContent = text; return e };
/** The turning ring alone, for a button or a line of text. */
export const ring = () => { const e = make('i', 'ring'); e.setAttribute('aria-hidden', 'true'); return e };
/** One line with a ring, for what takes a second or two. */
export function waiting(text){ const e = make('span', 'waiting'); e.append(ring(), text); return e }
/** A box with a ring, a moving bar and the seconds so far, for what can take longer. hint: how long it usually takes. */
export function working(text, hint){
  const box = make('div', 'working'), time = make('small', ''), track = make('div', 'track'), from = Date.now();
  time.setAttribute('aria-hidden', 'true'); // nobody wants to hear every second
  track.append(document.createElement('i'));
  box.append(ring(), make('span', '', text), time, ...hint ? [make('p', 'hint', hint)] : [], track);
  const clock = setInterval(() => { if (!box.isConnected && Date.now() - from > 2000) return clearInterval(clock); time.textContent = `${Math.round((Date.now() - from) / 1000)} s` }, 1000);
  return box;
}
/** Turns a button into "ring + text" while run() works. It is locked meanwhile and gets its old look back. */
export async function press(button, text, run){
  const before = [...button.childNodes];
  button.disabled = true;
  button.replaceChildren(ring(), text);
  try { return await run() } finally { button.replaceChildren(...before); button.disabled = false }
}
