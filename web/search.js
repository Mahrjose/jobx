// The search of the board. It takes texts and gives back what was found, and knows nothing about the page.
// Small and big letters, ä/ae/a and hyphens make no difference, English finds German and the other way round, and a small typo is forgiven.

/** "Küche", "Kueche" and "kuche" become the same. */
export const fold = text => String(text ?? '').toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/\p{M}/gu, '').replace(/([aou])e/g, '$1');
/** The words of a text with a space around each. "Mini-Job" is found as mini, job and minijob. */
function wordsOf(text){
  const plain = fold(text), joined = (plain.match(/[\p{L}\p{N}]+(?:[-–*:/][\p{L}\p{N}]+)+/gu) || []).map(w => w.replace(/[^\p{L}\p{N}]/gu, ''));
  return ` ${plain.replace(/[^\p{L}\p{N}+#]+/gu, ' ')} ${joined.join(' ')} `;
}
/** One job, ready to be searched. main: what it is (title, company, kind of work, place, site, your note). rest: the text of the ad. */
export const entry = (main, rest) => ({main: wordsOf(main), rest: wordsOf(rest), raw: rest || '', spelled: main});

// Words for the same thing, as the beginning of a word. Only the title, the tags and so on are searched for these, because almost every ad mentions cleaning somewhere.
const SAME = ['clean reinigung putz', 'warehouse lager', 'kitchen küche', 'cook koch köch chef', 'waiter waitress kellner servicekraft restaurant gastro', 'shop store retail verkauf einzelhandel verkäuf', 'cashier checkout kasse kassier', 'sales vertrieb',
  'delivery courier driver fahrer kurier liefer zustell ausfahr', 'weekend wochenende', 'night nacht', 'parttime teilzeit', 'fulltime vollzeit', 'internship trainee praktik', 'werkstud workingstudent', 'student studier studentisch', 'temporary aushilf helfer helper',
  'packing packer verpack kommission picking picker', 'sorting sorter sortier', 'shelf shelves stocking regal warenverräum auffüll', 'security sicherheit wachdienst', 'care nursing nurse caregiver pflege', 'childcare babysit kinderbetreu erzieh kita nanny', 'tutor teaching teacher nachhilfe lehrer',
  'garden gardening garten gärtner', 'housekeeping zimmermädchen roomservice hauswirtschaft haushalt', 'caretaker janitor handyman hausmeister', 'office büro', 'reception empfang rezeption', 'accounting bookkeeping buchhalt', 'bakery baker bäck backwaren', 'construction baustelle bauhelfer',
  'factory production manufacturing produktion fertigung', 'event veranstaltung', 'developer entwickler softwareentwick', 'research forschung', 'homeoffice remote', 'mechanic mechaniker', 'logistics logistik', 'fitness gym sport', 'moving umzug umzüg', 'post mail brief paket parcel', 'dishwash spülkraft spülhilfe']
  .map(group => group.split(' ').map(fold));
// Said in two words, meant as one. And words that find nothing on their own.
const PAIRS = [[/\bmini[ -]?jobs?\b/g, 'minijob'], [/\bpart[ -]time\b/g, 'parttime'], [/\bfull[ -]time\b/g, 'fulltime'], [/\bhome[ -]office\b/g, 'homeoffice'], [/\bworking students?\b/g, 'werkstudent'], [/\broom service\b/g, 'roomservice']];
const EMPTY = new Set(['in', 'im', 'am', 'an', 'at', 'as', 'als', 'and', 'und', 'or', 'oder', 'the', 'a', 'for', 'fur', 'near', 'bei', 'with', 'mit', 'of', 'to', 'job', 'jobs', 'm', 'w', 'd']);

/** What was typed -> the words to look for. While the last word is still being typed, it can be the start of one. */
export function terms(typed){
  let text = String(typed).toLowerCase();
  for (const [pair, one] of PAIRS) text = text.replace(pair, one);
  const all = text.split(/[\s,;]+/).map(w => fold(w).replace(/[^\p{L}\p{N}+#]/gu, '')).filter(Boolean), kept = all.filter(w => !EMPTY.has(w) && w.length > 1);
  return kept.length ? kept : all.filter(w => w.length > 1);
}
/** Short words only as they are ("it" is not in "mit"), longer ones also inside another word ("lager" in "Zentrallager"). */
const has = (words, w) => w.length < 3 ? words.includes(` ${w} `) : w.length === 3 ? words.includes(` ${w}`) : w.length === 4 ? words.includes(` ${w}`) || words.includes(`${w} `) : words.includes(w);
const likes = w => w.length < 4 ? [] : SAME.filter(group => group.some(s => w.startsWith(s) || s.startsWith(w))).flat();
/** 2: it is that kind of job. 1: the ad only mentions it. 0: nothing. */
function hit(e, w, like){
  if (has(e.main, w) || like.some(s => e.main.includes(` ${s}`) || (s.length > 4 && e.main.includes(s)))) return 2;
  if (w.length < 3) return e.main.includes(` ${w}`) || new RegExp(`(?<![\\p{L}\\p{N}])${w.toUpperCase().replace(/[+#]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u').test(e.raw) ? 1 : 0; // IT, KI, UX: only in big letters
  return has(e.rest, w) ? 1 : 0;
}
/** How many letters are wrong, missing, too many or swapped, up to most. */
function away(a, b, most){
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let before = [], row = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++){
    const next = [i];
    for (let j = 1; j <= b.length; j++){
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
    }
    if (Math.min(...next) > most) return most + 1;
    before = row; row = next;
  }
  return row[b.length];
}
/** The word that was most likely meant, from the words of the jobs. */
function meant(w, entries){
  const most = w.length > 7 ? 2 : 1, count = new Map();
  for (const e of entries) for (const known of new Set(e.main.split(' '))) if (known.length > 3) count.set(known, (count.get(known) || 0) + 1);
  for (const s of SAME.flat()) if (!count.has(s)) count.set(s, 0);
  let best = null;
  for (const [known, n] of count){ const d = away(w, known, most); if (d <= most && (!best || d < best.d || (d === best.d && n > best.n))) best = {known, d, n} }
  return best?.known;
}
/** The word as the jobs write it, with its umlauts. */
function spelling(w, entries){
  for (const e of entries) if (e.main.includes(` ${w} `)) for (const written of e.spelled.split(/[^\p{L}\p{N}]+/u)) if (fold(written) === w) return written;
  return w;
}
/** Looks for all words in every entry. Returns {found: index -> 2 or 1, instead: what was searched for if there was a typo}. */
export function search(typed, entries){
  const list = terms(typed);
  let instead = null;
  const look = words => { const like = words.map(likes), found = new Map(); entries.forEach((e, i) => { let worst = 2; for (let k = 0; k < words.length && worst; k++) worst = Math.min(worst, hit(e, words[k], like[k])); if (worst) found.set(i, worst) }); return found };
  let found = look(list);
  if (!found.size && list.length){
    const better = list.map(w => w.length < 5 || look([w]).size ? w : meant(w, entries) ?? w);
    if (better.some((w, i) => w !== list[i])){ const again = look(better); if (again.size){ found = again; instead = better.map((w, i) => w === list[i] ? w : spelling(w, entries)).join(' ') } }
  }
  return {found, instead};
}
