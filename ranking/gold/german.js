// How much German a job really needs. If the ad names a level, that counts. If not, the work tells: who stands at the counter or picks up the phone has to talk.
import {quote, rx} from '../silver/text.js';
import {sections} from './sections.js';

const r = String.raw, PEOPLE = r`(?:Kund|Gäst|Gast\b|Besuch|Patient|Teilnehm|Mandant|Veranstalter)`;
const TITLE = rx(r`verk[aä]uf|kassier|\bkasse|servicekraft|servicemitarb|\bservice\s*(?:\(|$)|kellner|bedienung|empfang|rezeption|reception|kundenbe|kundenservice|call.?center|telefon|vertrieb|\bsales\b|promot|nachhilfe|barista|theke|betreu|trainer|erzieh|referier`);
const TALKS = rx(r`kassieren|kassentätigkeit\w*|an der Kasse|(?:Beratung|Betreuung|Bedienung|Begrüßung|Empfang)\b[^.\n]{0,40}${PEOPLE}\w*|${PEOPLE}\w*(?:[:*]innen)?\s+(?:\w+\s+){0,2}(?:berat|bedien|betreu|begrüß|empfang)\w*|Kund(?:en)?(?:beratung|betreuung|service|kontakt)|Gästebetreuung|Telefonvermittlung|Telefonzentrale|telefonier\w*|Telefonate\w*|Ansprechp\w+[^.\n]{0,60}${PEOPLE}\w*|Community[\s-]Management`);

const LITTLE = /\bbasic\s+(?:\w+\s+)?german|not (?:required|needed)|no german at all|english alone|would (?:likely )?suffice|may be needed/i, MUCH = /conversational|fluent|solid|\bgood\b|professional|functional|clearly needed|practically needed/i;
/** What the Reader concludes from the tasks when the ad names no level: a sentence, or null. A medium guess only counts if it names B1 or more. */
function inPractice(job){
  const found = (job.extra?.insights || []).find(i => i.kind === 'german_in_practice' && i.sure !== 'low' && !LITTLE.test(i.text) && (/\b(?:B1|B2|C1|C2)\b/.test(i.text) || (i.sure === 'high' && MUCH.test(i.text))));
  return found ? found.text.match(/\b(?:B1|B2|C1|C2)\b/)?.[0] ?? 'B1' : null;
}
/** {from: 'none' | 'ad' | 'people' | 'practice' | 'language' | null, level, why}. from: who says it. people: the work itself. practice: the Reader, from the tasks. language: only that the ad is written in German. */
export function germanOf(job){
  if (job.needs) return job.needs; // worked out before, for a list without the texts of the ads (tools/public-jobs.mjs)
  if (job.german === 'none') return {from: 'none', level: 'none'};
  if (job.german) return {from: 'ad', level: job.german};
  const practice = inPractice(job);
  if (job.language === 'en' && !practice) return {from: null, level: null};
  const title = (job.title || '').match(TITLE), parts = job.text ? sections({title: job.title, text: job.text}).filter(s => s.kind === 'tasks').flatMap(s => s.items.map(i => i[1])).join('\n') : '';
  const text = parts || job.text || '', found = text.match(TALKS); // without a section of its own, the tasks can be anywhere
  if (title || found) return {from: 'people', level: null, why: found ? quote(text, found, 120) : title[0]};
  return practice ? {from: 'practice', level: practice} : {from: 'language', level: null};
}
