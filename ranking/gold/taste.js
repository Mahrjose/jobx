// What he saved, applied for and hid says what he likes. Jobs that share something with these move a little up or down, never more than LIMIT points, and the card says why.
// One click proves nothing: a word, a skill or a company only counts once it was there twice, and mostly on the same side.
import {fieldOf} from './card.js';

const LIMIT = 8, LIKES = {saved: 1, applied: 2}, OFTEN = 2, SIDE = .7;
const GONE = ['declined', 'withdrawn']; // he turned it down himself
// Words that stand in every title and say nothing about the work.
const EMPTY = new Set('und oder für mit von der die das den dem des ein eine einen im in am an auf bei zur zum als the and for with from our your job jobs stelle werkstudent werkstudentin werkstudenten working student students studentische studentischer studentin hilfskraft aushilfe aushilfen praktikum praktikant praktikantin internship intern mitarbeiter mitarbeiterin mitarbeitende minijob teilzeit vollzeit gesucht bereich all genders gender assistant assistenz team support junior senior remote germany deutschland koblenz learning machine engineer engineering manager management entwicklung unpaid paid'.split(' '));
const EVERYWHERE = new Set(['Excel', 'Jira', 'Git', 'SAP', 'databases']); // in so many ads that they say nothing about what he likes
const wordsOf = title => [...new Set((title || '').toLowerCase().replace(/\([^)]*\)/g, ' ').match(/[\p{L}+#]{4,}|\b(?:ai|ki|it|ml|ux|ui|sql|sap)\b/gu) || [])].filter(w => !EMPTY.has(w));
/** What a job is made of, as [key, name]. */
function traits(job){
  const field = fieldOf({title: job.title || '', company: job.company}), company = (job.company || '').toLowerCase().trim();
  return [...wordsOf(job.title).map(w => ['word ' + w, w]), ...(job.skills || []).filter(s => !EVERYWHERE.has(s)).map(s => ['skill ' + s, s]), ...(company ? [['company ' + company, job.company]] : []), ...(field ? [['field ' + field, field]] : [])];
}
/** marks: the jobs with a mark. Returns what to like and to avoid, for tech jobs and for the rest: Map(key -> {name, lean}) with lean from -1 to 1. */
export function tasteOf(marks){
  const group = tech => {
    const seen = new Map();
    for (const m of marks || []){
      if ((m.track === 'tech') !== tech) continue;
      const weight = m.state === 'hidden' || GONE.includes(m.stage) ? -1 : LIKES[m.state] || 0;
      if (weight) for (const [key, name] of traits(m)){ const t = seen.get(key) || {name, up: 0, down: 0, n: 0}; if (weight > 0) t.up += weight; else t.down -= weight; t.n++; seen.set(key, t) }
    }
    return new Map([...seen].map(([key, {name, up, down, n}]) => [key, {name, n, lean: (up - down) / (up + down) * (1 - 1 / (n + 1))}]).filter(([, t]) => t.n >= OFTEN && Math.abs(t.lean) >= SIDE * (1 - 1 / (t.n + 1))));
  };
  return {tech: group(true), service: group(false)};
}
/** {points, like, avoid}: how far this job moves, and the names of what it shares. The strongest three count. */
export function leaning(job, taste){
  const known = taste?.[job.track === 'tech' ? 'tech' : 'service'];
  if (!known?.size) return {points: 0, like: [], avoid: []};
  const found = traits(job).map(([key]) => known.get(key)).filter(Boolean).sort((a, b) => Math.abs(b.lean) - Math.abs(a.lean)), top = found.slice(0, 3), names = list => [...new Map(list.map(t => [t.name.toLowerCase(), t.name])).values()].slice(0, 3);
  return {points: Math.max(-LIMIT, Math.min(LIMIT, Math.round(top.reduce((n, t) => n + t.lean * 4, 0)))), like: names(top.filter(t => t.lean > 0)), avoid: names(top.filter(t => t.lean < 0))};
}
