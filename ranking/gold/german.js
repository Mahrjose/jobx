// How much German a job really needs. If the ad names a level, that counts. If not, the work tells: who stands at the counter or picks up the phone has to talk.
import {quote, rx} from '../silver/text.js';
import {sections} from './sections.js';

const r = String.raw, PEOPLE = r`(?:Kund|Gäst|Gast\b|Besuch|Patient|Teilnehm|Mandant|Veranstalter)`;
const TITLE = rx(r`verk[aä]uf|kassier|\bkasse|servicekraft|servicemitarb|\bservice\s*(?:\(|$)|kellner|bedienung|empfang|rezeption|reception|kundenbe|kundenservice|call.?center|telefon|vertrieb|\bsales\b|promot|nachhilfe|barista|theke|betreu|trainer|erzieh|referier`);
const TALKS = rx(r`kassieren|kassentätigkeit\w*|an der Kasse|(?:Beratung|Betreuung|Bedienung|Begrüßung|Empfang)\b[^.\n]{0,40}${PEOPLE}\w*|${PEOPLE}\w*(?:[:*]innen)?\s+(?:\w+\s+){0,2}(?:berat|bedien|betreu|begrüß|empfang)\w*|Kund(?:en)?(?:beratung|betreuung|service|kontakt)|Gästebetreuung|Telefonvermittlung|Telefonzentrale|telefonier\w*|Telefonate\w*|Ansprechp\w+[^.\n]{0,60}${PEOPLE}\w*|Community[\s-]Management`);

/** {from: 'none' | 'ad' | 'people' | 'language' | null, level, why}. from: who says it. people: the work itself. language: only that the ad is written in German. */
export function germanOf(job){
  if (job.german === 'none') return {from: 'none', level: 'none'};
  if (job.german) return {from: 'ad', level: job.german};
  if (job.language === 'en') return {from: null, level: null};
  const title = (job.title || '').match(TITLE), parts = job.text ? sections({title: job.title, text: job.text}).filter(s => s.kind === 'tasks').flatMap(s => s.items.map(i => i[1])).join('\n') : '';
  const text = parts || job.text || '', found = text.match(TALKS); // without a section of its own, the tasks can be anywhere
  if (title || found) return {from: 'people', level: null, why: found ? quote(text, found, 120) : title[0]};
  return {from: 'language', level: null};
}
