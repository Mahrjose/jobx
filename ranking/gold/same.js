// The same job, posted twice or on several sites, belongs together. Ads are never merged in bronze or silver: here we only note which ad stands for which.
import {rx} from '../silver/text.js';
const r = String.raw;
const NOISE = rx(r`\((?:[mwfdxi]|gn|all genders?)(?:\s*[\/|,*]\s*(?:[mwfdxi]|gn))*\)|\b[mwfdx](?:\s*[\/|]\s*[mwfdx]){1,2}\b|[:*_\/](?:in|innen|r|n)\b|\b(?:mini-?\s?job\w*|teilzeit|vollzeit|part-?time|full-?time|gesucht|ab sofort|auf|basis|in|im|als|für|und|oder|the|for|and|der|die|das|den|am|an|bei|mit|zur|zum|altstadt|innenstadt|stadtmitte|raum|umgebung|nähe|\d+\s*%?)\b`, 'gi');
const LEGAL = rx(r`\b(?:g?gmbh|mbh|co|kg|ag|se|ug|ohg|e\.?\s?v|ltd|inc|haftungsbeschränkt|deutschland|germany|gruppe|group|holding|konzern)\b\.?`, 'gi');
const words = t => (t || '').toLowerCase().match(/[\p{L}\d+#]+/gu) || [];
const WERK = rx(r`\bworking[\s-]?students?\b|\bwerkstudent(?:[:*_\/]?in(?:nen)?|en)?\b`, 'gi'); // the same word in both languages
const titleOf = job => { const town = new Set(words(job.town)); return new Set(words((job.title || '').replace(WERK, ' werkstudent ').replace(NOISE, ' ')).filter(w => w.length > 1 && !town.has(w))) }, companyOf = job => words((job.company || '').replace(LEGAL, ' ')).join(' ');
/** "Muster" and "Muster Care GmbH": sites shorten names. Only counts next to the same title. */
const shorter = (a, b) => { const [x, y] = [companyOf(a), companyOf(b)].sort((p, q) => p.length - q.length); return x.length >= 4 && y.startsWith(x + ' ') };
const common = (a, b) => [...a].filter(x => b.has(x)).length;

/** How much of two texts is the same, from 0 to 1, by their fingerprints (see printOf). null if one has no text. */
export const alike = (a, b) => a?.length && b?.length ? a.filter((n, i) => n === b[i]).length / a.length : null;
const PRINT = 32;
/** The fingerprint of a text: 32 numbers. Texts that share many phrases share many of the numbers, so gold never needs the texts themselves. */
export function printOf(text){
  const list = words(text), print = Array(PRINT).fill(0xffffffff);
  if (list.length < 8) return [];
  for (let i = 0; i + 3 <= list.length; i++){
    let h = 2166136261;
    for (const c of list.slice(i, i + 3).join(' ')) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    for (let k = 0; k < PRINT; k++){ let x = Math.imul(h ^ Math.imul(k + 1, 0x9e3779b1), 0x85ebca6b); x = (x ^ x >>> 15) >>> 0; if (x < print[k]) print[k] = x }
  }
  return print.map(n => n | 0);
}
const differ = (a, b) => a != null && b != null && a !== b, apart = (a, b, name) => a[name + '_min'] != null && b[name + '_min'] != null && (+a[name + '_max'] < +b[name + '_min'] || +b[name + '_max'] < +a[name + '_min']);
const COPIES = new Set(['linkedin', 'indeed', 'xing', 'adzuna']); // they mostly repeat what is on the page of the employer or on another board
const street = job => (job.places || []).find(p => !p.startsWith('|'))?.split('|')[0] ?? null;
/** Are two ads about the same job? Returns the reason, or null. Rather two cards for one job than one card for two jobs. */
export function sameJob(a, b){
  if (a.test !== b.test) return null;
  const [s, t] = [titleOf(a), titleOf(b)], both = common(s, t);
  const title = both / (s.size + t.size - both || 1);
  if (title < .5) return null;
  if (differ(a.town?.toLowerCase(), b.town?.toLowerCase()) || differ(a.postcode, b.postcode) || differ(street(a), street(b))) return null;
  if ((a.pay_unit === b.pay_unit && apart(a, b, 'pay')) || apart(a, b, 'hours') || differ(a.workplace === 'remote', b.workplace === 'remote') && a.town !== b.town) return null;
  if (a.kinds?.length && b.kinds?.length && !a.kinds.some(k => b.kinds.includes(k))) return null; // the same work as a mini-job and as a full-time job are two jobs
  const text = alike(a.print, b.print), company = companyOf(a) && companyOf(a) === companyOf(b) || title >= .8 && shorter(a, b), translated = a.language && b.language && a.language !== b.language;
  if (title >= .6 && text >= .7) return 'nearly the same text';
  if (title === 1 && company && a.town && a.town === b.town && a.source_id === b.source_id && COPIES.has(a.source_id) && text >= .25) return 'same company, title and town'; // posted again there, sometimes with half of it translated
  if (title >= .6 && company && a.town && a.town === b.town && (a.source_id !== b.source_id || text >= .4 || translated && title >= .8)) return 'same company, title and town'; // two ads on one site are more likely two jobs
  if (street(a) && street(a) === street(b) && a.pay_min != null && +a.pay_min === +b.pay_min && a.hours_min != null && +a.hours_min === +b.hours_min) return 'same title, address, pay and hours'; // an agency writes its own text
  return null;
}
const FACTS = ['company', 'town', 'street', 'pay_min', 'hours_min', 'german', 'workplace', 'posted_on', 'apply_until'];
const id = j => `${j.source_id}/${j.ad_key}`;
/** Who stands for the group: an ad that is online, not from an agency, not from one of the three large sites, that says the most, and was there first. */
const order = (a, b) => b.online - a.online || a.agency - b.agency || COPIES.has(a.source_id) - COPIES.has(b.source_id) || FACTS.filter(f => b[f] != null).length - FACTS.filter(f => a[f] != null).length || String(a.first_seen).localeCompare(String(b.first_seen)) || id(a).localeCompare(id(b));
/** [{source_id, ad_key, same_source, same_ad, why}] for every ad that another one stands for. */
export function twins(jobs){
  const byWord = new Map(), out = [], taken = new Set(), sorted = jobs.map(j => ({...j, agency: /personal(?:dienst|vermittlung|service|management|leasing)|zeitarbeit|staffing|randstad|adecco|manpower/i.test(j.company || '')})).sort(order);
  for (const j of sorted) for (const w of titleOf(j)) (byWord.get(w) || byWord.set(w, []).get(w)).push(j);
  for (const first of sorted){ // every ad of a group is compared with the one that stands for it, so no chain can link two different jobs
    if (taken.has(id(first))) continue;
    taken.add(id(first));
    for (const other of new Set([...titleOf(first)].flatMap(w => byWord.get(w)))){
      const why = !taken.has(id(other)) && sameJob(first, other);
      if (why){ taken.add(id(other)); out.push({source_id: other.source_id, ad_key: other.ad_key, same_source: first.source_id, same_ad: first.ad_key, why}) }
    }
  }
  return out;
}
const FILL = [['pay_min', 'pay_max', 'pay_unit'], ['hours_min', 'hours_max'], ['german'], ['english'], ['workplace'], ['tariff'], ['apply_until'], ['experience', 'experience_years'], ['town', 'city']], NEAR = ['street', 'postcode', 'town'];
/** The job with what only its other ads say. Translation itself stays. */
export function filled(job, others){
  const out = {...job};
  for (const other of others || []){
    for (const names of FILL) if (out[names[0]] == null && other[names[0]] != null) for (const n of names) out[n] = other[n];
    if (!out.day_parts?.length && other.day_parts?.length) out.day_parts = other.day_parts;
    if (other.km != null && (out.km == null || NEAR.indexOf(other.near) < NEAR.indexOf(out.near))) Object.assign(out, {km: other.km, near: other.near});
  }
  return out;
}
