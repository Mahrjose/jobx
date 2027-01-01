// Helpers for finding things in German and English ads.
const LETTER = '\\p{L}\\p{N}_';
/** A pattern where \w, \W and \b also know letters like ä and ß. Needs String.raw. */
const built = new Map(); // building a pattern takes longer than using it, and every ad asks for the same ones
export function rx(source, flags = 'i'){
  const known = built.get(`${flags}:${source}`);
  if (known) return known;
  let out = '', inside = false;
  for (let i = 0; i < source.length; i++){
    const c = source[i];
    if (c === '\\'){
      const next = source[++i];
      out += next === 'w' ? (inside ? LETTER : `[${LETTER}]`) : next === 'W' ? `[^${LETTER}]` : next === 'b' ? `(?:(?<=[${LETTER}])(?![${LETTER}])|(?<![${LETTER}])(?=[${LETTER}]))` : c + next;
      continue;
    }
    if (c === '[') inside = true;
    if (c === ']') inside = false;
    out += c;
  }
  const pattern = new RegExp(out, [...new Set(flags + 'u')].join(''));
  if (!pattern.global) built.set(`${flags}:${source}`, pattern); // a global one remembers where it stopped
  return pattern;
}
/** A text that no pattern can choke on. An ad may hold a picture as one endless word, or thousands of blanks, and a pattern would try every part of them: seconds instead of a thousandth. */
export const tame = text => text.slice(0, 500000).replace(/[^\S\n]{3,}/g, '  ').replace(/\n{4,}/g, '\n\n\n').replace(/\S{400,}/g, word => word.slice(0, 200)).slice(0, 50000);
// Lengths count letters, so an emoji is one and is never cut in half.
export const length = text => /[\ud800-\udfff]/.test(text) ? [...text].length : text.length;
export const part = (text, from, to) => /[\ud800-\udfff]/.test(text) ? [...text].slice(from, to).join('') : text.slice(from, to);
/** The sentence around a match: the proof for a fact. */
const END = /\n|(?<!\b(?:ca|mind|min|max|bzw|inkl|evtl|ggf|Std|Nr|z\.\s?B|v\.\s?a|u\.\s?a|d\.\s?h|\d))[.!?](?:\s|$)/i;
export function quote(text, match, limit = 180){
  const before = text.slice(0, match.index).split(END).at(-1), after = text.slice(match.index + match[0].length).split(END)[0];
  const all = [...(before + match[0] + after)], start = all.length > limit ? Math.max(0, [...before].length - Math.floor((limit - [...match[0]].length) / 2)) : 0;
  return ((start ? '…' : '') + all.slice(start, start + limit).join('') + (start + limit < all.length ? '…' : '')).replace(/^[\s\-–*,;:]+|[\s\-–*,;:]+$/g, '');
}
/** Every match of a pattern with its sentence. */
const everywhere = new WeakMap(), all = pattern => everywhere.get(pattern) ?? (everywhere.set(pattern, new RegExp(pattern, [...new Set(pattern.flags + 'g')].join(''))), everywhere.get(pattern));
export const matches = (text, pattern) => [...text.matchAll(all(pattern))].map(m => ({m, quote: quote(text, m, 500)}));
export const SOFT = rx(String.raw`von Vorteil|wünschenswert|idealerweise|gerne?\b|optional|kein Muss|keine Voraussetzung|nicht (?:erforderlich|nötig|notwendig)|ein Plus|bevorzugt|nice to have|a plus|a bonus|beneficial|(?:an? )?(?:clear |real )?(?:advantage|asset)\b|desirable|preferabl|ist aber nicht`);

const MONTHS = ['januar', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'];
const iso = (y, m, d) => { const date = new Date(Date.UTC(y, m - 1, d)); return date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date.toISOString().slice(0, 10) : null };
/** Any usual way to write a day (2026-12-01T…, 01.12.2026, 1.12.26, 1. Dezember 2026, Tue, 01 Dec 2026 10:00 GMT, December 1, 2026, 1796083200), as 2026-12-01. year: for dates that don't say it. */
/** The exact time, as ISO text, if the site names one. Midnight only stands for a day. */
export function timeOf(text){
  const v = String(text ?? '').trim();
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v) && !/T00:00(?::00(?:\.0+)?)?(?!:)/.test(v) && Date.parse(v) > 0 ? new Date(v).toISOString() : null;
}
export function dateOf(text, year){
  let m = String(text ?? '').match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) return iso(+m[1], +m[2], +m[3]);
  m = String(text ?? '').match(/(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4})/);
  if (m) return iso(+m[3], +m[2], +m[1]);
  m = String(text ?? '').match(/^\s*(\d{1,2})\.(\d{1,2})\.(\d{2})\b/);
  if (m) return iso(2000 + +m[3], +m[2], +m[1]);
  m = String(text ?? '').match(rx(String.raw`(\d{1,2})\.\s?(${MONTHS.join('|')})\s?(\d{4})?`));
  if (m) return m[3] || year ? iso(+(m[3] || year), MONTHS.indexOf(m[2].toLowerCase()) + 1, +m[1]) : null;
  const v = String(text ?? '').trim(), time = /^\d{10}$/.test(v) ? v * 1000 : /^\d{13}$/.test(v) ? +v : /^[a-z]{3}[a-z]*,? .*\d{4}|^\d{1,2} [a-z]{3}[a-z]* \d{4}/i.test(v) && v.length < 40 ? Date.parse(v.includes(':') ? v : v + ' UTC') : NaN;
  return time > 0 ? new Date(time).toISOString().slice(0, 10) : null;
}
