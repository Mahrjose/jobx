// Is this a real job? What fraud looks like in ads, as rules. One strong sign is enough, weak ones only count together, because honest ads have them too.
import {quote, rx, tame} from '../silver/text.js';

const r = String.raw;
/** [what it means for him, pattern]. Each of them alone is reason enough to be careful. */
const STRONG = [
  ['Money is asked for before the job starts', rx(r`(?:bearbeitungs|registrierungs|anmelde|vermittlungs|schulungs|aufnahme)gebühr\w*[^.\n]{0,60}(?:\d|bezahl|zahl|überweis|fällig)|(?:registration|processing|application|training) fee[^.\n]{0,60}(?:\d|pay|required|due)|vorkasse|(?:startpaket|starter ?kit|erstausstattung)[^.\n]{0,40}(?:kaufen|erwerben|bezahlen|selbst zahlen|purchase|buy)|eigenkapital (?:erforderlich|nötig|notwendig)`)],
  ['The own bank account is to be used for payments of others', rx(r`(?:über|auf) (?:ihr|dein|das eigene|ein eigenes)\w* (?:privat\w* )?(?:bank)?konto[^.\n]{0,60}(?:weiterleit|weiterüberweis|empfang|transfer)|finanzagent\w*|(?:zahlungen|gelder|geld)\s+(?:\w+\s+){0,3}(?:weiterleiten|weiterüberweisen)|(?:receive|forward)\w* (?:payments|funds|money) (?:\w+ ){0,4}(?:your|own|personal) (?:bank )?account|bitcoin[^.\n]{0,40}(?:kaufen|überweisen|weiterleiten|buy|send)|(?:bank)?konto (?:zur verfügung stellen|eröffnen[^.\n]{0,40}(?:test|prüf))`)],
  ['Parcels are to be received and sent on from home', rx(r`(?:pakete?|sendungen|waren)\s+(?:\w+\s+){0,6}(?:zu hause|daheim|an (?:ihre|deine) (?:privat)?adresse)[^.\n]{0,60}(?:weiter|versend|umpack|neu verpack)|warenagent\w*|paketagent\w*|reship\w*|(?:receive|repack)\w* (?:packages|parcels) (?:at|from) home`)],
  ['A copy of the ID is asked for before any conversation', rx(r`(?:ausweis|personalausweis|reisepass)-?\s?(?:kopie|foto|scan)?[^.\n]{0,40}(?:vorab|per (?:whatsapp|telegram|e-?mail)|mit der bewerbung)|(?:copy|photo|scan) of (?:your )?(?:id|passport)[^.\n]{0,40}(?:application|whatsapp|telegram|upfront)|video-?ident[^.\n]{0,60}(?:test|bewerb|konto|bank)`)]
];
const WEAK = [
  ['The contact runs only over Telegram', rx(r`telegram[^.\n]{0,30}(?:@|t\.me|schreib|kontakt|melde|contact|message|\+?\d{6})|(?:via|über|per|on|auf) telegram|t\.me\/`)],
  ['Quick or easy money is promised', rx(r`schnelles? geld|leicht(?:es)? geld|easy money|passives? einkommen|passive income|finanzielle freiheit|financial freedom|werde(?:n sie)? reich|unbegrenzte\w* verdienst\w*|unlimited earnings?|(?:\d{3,}|\d\.\d{3}) ?(?:€|euro) (?:pro|am|in der) (?:tag|woche)[^.\n]{0,40}(?:möglich|garantiert|leicht)`)],
  ['It looks like network marketing', rx(r`network[\s-]?marketing|multi[\s-]?level|strukturvertrieb|dein eigenes team aufbau\w*|recruit your own team|downline`)],
  ['The pay depends on commission alone', rx(r`(?:reine|ausschließlich|nur|rein)\w*\s+(?:auf\s+)?provision\w*|(?:auf|nur) provisionsbasis|commission[\s-]only|100 ?% (?:provision|commission)|(?:pro|je) (?:verkauf|vermittelt)\w*(?: \w+){0,2} eine? (?:\w+ )?(?:prämie|provision)|verdienst je nach absatz`)]
], ALONE = WEAK.at(-1)[0]; // no honest employer writes this by accident, and a student should know it before applying
const FREE_MAIL = /[\w.+-]+@(?:gmail|googlemail|outlook|hotmail|yahoo|gmx|web|proton(?:mail)?|icloud|aol)\.[a-z]{2,3}\b/i, NOT_THEM = /nicht|kein|niemals|never|no fee|not ask|ohne gebühr|warn|vorsicht|betrug|scam/i;
const hourly = job => job.pay_unit === 'hour' ? +job.pay_max : job.pay_unit === 'day' ? job.pay_max / 8 : 0;
/** {level: 'high' | 'some', why: [reasons]} or null. job: a job of silver. Text of the ad is only searched, never believed. */
export function doubtOf(job){
  if (job.doubt !== undefined) return job.doubt; // worked out before, like in german.js
  const text = `${job.title || ''}\n${tame(job.text || '')}`, hits = list => list.flatMap(([why, pattern]) => { const all = [...text.matchAll(new RegExp(pattern, pattern.flags.includes('g') ? pattern.flags : pattern.flags + 'g'))].map(m => quote(text, m, 160)).filter(q => !NOT_THEM.test(q)); return all.length ? [{why, quote: all[0]}] : [] });
  const strong = hits(STRONG), weak = hits(WEAK);
  if (!job.company) weak.push({why: 'No employer is named'});
  else if (FREE_MAIL.test(job.text || '') && /\b(?:gmbh|ag|se|ug|ltd|inc|kg)\b/i.test(job.company)) weak.push({why: 'The contact address is a private mailbox'});
  if (job.track === 'service' && hourly(job) >= 35) weak.push({why: 'The pay is unusually high for this kind of work'});
  const level = strong.length ? 'high' : weak.length >= 2 || weak.some(w => w.why === ALONE) ? 'some' : null;
  return level && {level, why: [...strong, ...weak].map(w => w.quote ? `${w.why}: “${w.quote}”` : w.why)};
}
