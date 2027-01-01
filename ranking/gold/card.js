// Gold -> board: what the board shows about a job, ready to draw. Nothing personal is in here, that is the ranking.
// A tag is {icon, text, color}, plus "why" with the sentence of the ad it comes from.
import {howToApply} from '../../../web/apply.js';
import {rx, timeOf} from '../silver/text.js';
import {cefr} from '../silver/levels.js';
import {companyOf} from './company.js';
import {estimate} from './estimate.js';
import {doubtOf} from './doubt.js';
import {checksOf, extraDetails} from './extra.js';
import {germanOf} from './german.js';
import {sections} from './sections.js';
import {whereIs} from './where.js';

const r = String.raw, TEXT_LIMIT = 7000;
// Which field of work a job belongs to. The first match wins, so special fields come before general ones.
const FIELDS = [
  ['IT', r`software|informatik|\bIT\b|entwickler|webdesign|datenbank|\bdata\b|master data|chatbot|e-learning`],
  ['Accounting', r`steuer|buchhalt|bibu|fibu|bilanz|accounting|lohn|controlling|finanz|\btax\b`],
  ['Research', r`\(hochschule\)|wissenschaftliche hilfskraft|studentische hilfskraft`],
  ['Automotive', r`fahrzeugaufbereit|fahrzeugpfleg|kfz|kraftfahrzeugmech|mechatron`],
  ['Restaurant', r`burger|spül|pizza|küche`],
  ['Housekeeping', r`housekeep|zimmerm[äa]d|zimmerreinig|roomboy|hauswirtschaft|haushaltshilfe|haushälter|hausdame`],
  ['Cleaning', r`reinig|cleaning|putz|gebäuderein|limpiador`],
  ['Delivery', r`kurier|zustell|auslief|bote\b|boten\b|paket`],
  ['Warehouse', r`lager|kommission|versand|logistik|warenannahm|stapler|entladung`],
  ['Driving', r`fahrer|chauffeur`],
  ['Production', r`produktion|montage|verpack|maschinen|fertigung|druck`],
  ['Hotel', r`hotel|rezeption|night audit|empfang|reception|page\b`],
  ['Restaurant', r`restaurant|gastro|küche|koch\b|köch|kellner|theke|\bbar\b|barista|barkeeper|imbiss|catering|frühstück|speisen|mensa|café|cafe\b|bewirt`],
  ['Retail', r`verk[aä]uf|kassier|\bkasse|warenverräum|auffüll|einzelhandel|tankstelle|markt\b|filial|backwaren|shop\b|regal|\brewe\b`],
  ['Education', r`nachhilfe|lehr|dozent|ausbilder|trainer|erzieh|pädagog|kita|schul|betreuer.*kind|übungsleit`],
  ['Health', r`arzt|ärzt|medizin|therap|logop|praxis|kranken|apothek|pflegefach|rettung`],
  ['Office', r`behörde`],
  ['Care', r`pflege|betreu|alltagsbegleit|senioren|assistenz.*behinder|sozialarbeit|familien`],
  ['Security', r`sicherheit|detektiv|doorman|wach|brandschutz`],
  ['Caretaking', r`hausmeister|hauswart|haustechnik|objektbetreu`],
  ['Gardening', r`gärtn|garten|landschaft|winterdienst|forst|landwirt`],
  ['Construction', r`bau\b|bauhelf|gerüst|bauleit|hochbau|elektr|maler|schweiß|metall|handwerk|bohr|trocknung|dach`],
  ['Beauty', r`friseur|kosmet|nagel|wellness`],
  ['Marketing', r`marketing|social media|grafik|redakt|content|medien`],
  ['Customer Service', r`kundenbe|kundenservice|kundendienst|call.?center|telefon|interview|umfrage|support|terminverein|vermiet`],
  ['Sales', r`vertrieb|sales|akquis|außendienst|promot`],
  ['Events', r`event|veranstalt|messe|museum|tourist|kino`],
  ['Office', r`büro|sekret|verwalt|sachbearb|assist|kaufm|kauff|einkauf|personal|office|recht|research`]].map(([name, pattern]) => [name, rx(pattern)]);
const SERVICE = rx(r`servicekraft|servicemitarb|\bservice\b`);

const TRAINED = rx(r`\w*(?:logop|physio|ergotherap|therapeut|steuerfach|steuerberat|bilanzbuch|fachangestellte|pflegefach|erzieher|friseur|kosmetiker|mechatronik|elektroniker|architekt|bauleit|apotheke|\bärzt|\barzt\b)[\w\/]*`);

/** The field of work, by the title. null if it is not clear. */
export function fieldOf(job){
  if (/mcfit|john reed|fitness/i.test(`${job.title} ${job.company || ''}`)) return 'Fitness';
  return FIELDS.find(([, pattern]) => pattern.test(job.title))?.[0] ?? (SERVICE.test(job.title) ? 'Service' : null); // "Servicekraft" alone can mean a restaurant, a gym or a shop
}
const tag = (icon, text, color = 'grey', why) => ({icon, text, color, ...(why && {why})});
const number = v => v % 1 ? v.toFixed(2).replace('.', ',') : String(v), span = (a, b) => a === b ? number(a) : `${number(a)}–${number(b)}`, names = {mornings: 'Mornings', afternoons: 'Afternoons', evenings: 'Evenings', nights: 'Nights', weekends: 'Weekends'};
const says = (job, name, otherwise) => job.proof?.[name] ? `The ad says: “${job.proof[name]}”` : otherwise;

/** What the words on the tags mean, for the bubble. */
const FIELD_IS = {'IT': 'Software, data, tech support', 'Accounting': 'Bookkeeping, taxes, payroll, controlling', 'Research': 'Helping out at a university or institute', 'Automotive': 'Cleaning, repairing or preparing cars', 'Restaurant': 'Kitchen, serving, bar, canteen, café', 'Housekeeping': 'Hotel rooms or private homes: cleaning, laundry', 'Cleaning': 'Offices, stairwells, buildings', 'Delivery': 'Bringing parcels, post, papers or food', 'Warehouse': 'Picking, packing, unloading, shipping', 'Driving': 'Driving people or goods', 'Production': 'Factory work: packing, assembling, running machines', 'Hotel': 'Reception, night audit, looking after guests', 'Retail': 'Shop work: shelves, checkout, helping customers', 'Education': 'Teaching, tutoring, childcare, training', 'Health': 'Doctor’s practice, hospital, pharmacy, therapy', 'Care': 'Helping old, sick or disabled people in daily life', 'Security': 'Watching a building, shop or event', 'Caretaking': 'Small repairs and looking after a building', 'Gardening': 'Plants, green areas, winter service, farm work', 'Construction': 'Building sites and trades like electrics or painting', 'Beauty': 'Hair, nails, cosmetics, wellness', 'Marketing': 'Social media, content, design, campaigns', 'Customer Service': 'Answering customers by phone, chat or email', 'Sales': 'Winning customers and selling, often on commission', 'Events': 'Trade fairs, concerts, museums, setting up and helping', 'Office': 'Desk work: files, emails, scheduling, assisting', 'Fitness': 'Gym: front desk, training floor, courses', 'Service': 'Serving or helping people, the ad does not say where'};
const TYPE_IS = {'Werkstudent': 'For enrolled students, usually up to 20 hours a week during the semester. More in the breaks.', 'Internship': 'For a fixed time, to learn the job. Can be a mandatory part of the studies or voluntary.', 'Freelance': 'Self-employed work, paid by invoice. No employment contract. Residence permits often restrict self-employment.', 'PhD Position': 'A research position leading to a doctorate. Requires a completed Master’s degree.', 'Student Mini-Job': 'A mini-job aimed at students: a few hours a week, almost no deductions.', 'Mini-Job': 'A few hours a week up to a monthly limit, almost no deductions.', 'Full or Part-Time': 'The number of hours can be chosen.', 'Part-Time': 'A regular job with fewer hours. For students only up to 20 hours a week in the semester.', 'Full-Time': '35 to 40 hours a week. Hard to combine with a degree.', 'Semester Break Job': 'A short-term job, usually during the semester break.', 'Single Shifts': 'Single days or shifts are booked instead of fixed hours.'};

function type(job){
  const k = job.kinds || [], student = /studentenjob|student\W|student$|studierende|studentische/i.test(job.title), say = (text, name) => tag('type', text, 'blue', [TYPE_IS[text], says(job, name)].filter(Boolean).join('\n')); // the most special name wins
  if (k.includes('free')) return say('Freelance', 'kind_free');
  if (k.includes('werkstudent')) return say('Werkstudent', 'kind_werkstudent');
  if (k.includes('internship')) return say('Internship', 'kind_internship');
  if (k.includes('phd')) return say('PhD Position', 'kind_phd');
  if (k.includes('mini')) return say(student ? 'Student Mini-Job' : 'Mini-Job', 'kind_mini');
  if (student) return tag('type', 'Student Job', 'blue', 'The title is aimed at students. It does not say if it is a Werkstudent contract.');
  if (k.includes('full') || k.includes('part')) return say(k.includes('full') && k.includes('part') ? 'Full or Part-Time' : k.includes('part') ? 'Part-Time' : 'Full-Time', k.includes('part') ? 'kind_part' : 'kind_full');
  if (k.includes('short')) return say('Semester Break Job', 'kind_short');
  if (k.includes('shifts')) return say('Single Shifts', 'kind_shifts');
  if (/aushilf/i.test(job.title)) return tag('type', 'Temporary Help', 'blue', 'The title says “Aushilfe”. The ad does not say if it is a mini-job or part-time.');
  return tag('type', 'Job Type Not Stated', 'empty', 'The ad does not state the job type.');
}
const HOW = {A1: 'green', 'A1–A2': 'green', A2: 'amber', B1: 'red', B2: 'red', C1: 'red', C2: 'red'};
/** One tag per language. The level is always on the usual scale, what the ad really says is in the bubble. */
function languages(job){
  const need = germanOf(job), about = level => cefr(level) === level ? '' : `\nThat is about ${cefr(level)}.`, out = [];
  if (need.from === 'none') out.push(tag('language', 'No German Needed', 'green', says(job, 'german')));
  else if (need.from === 'ad') out.push(tag('language', `German ${cefr(job.german)}`, HOW[cefr(job.german)], (says(job, 'german') || '') + about(job.german)));
  else if (need.from === 'people') out.push(tag('language', 'German Likely Needed', 'red', `The ad names no level, but the work involves customer contact: “${need.why}”`));
  else if (need.from === 'language') out.push(tag('language', 'Some German Likely', 'amber', 'The ad is in German but names no level. At least A2 is likely expected.'));
  else out.push(tag('language', 'German Not Mentioned', 'blue', 'The ad is in English and does not mention German.'));
  if (job.english && job.english !== 'none') out.push(tag('language', `English ${cefr(job.english)}`, 'grey', (says(job, 'english') || '') + about(job.english)));
  return out;
}
function alerts(job){
  const out = [], trained = job.title.match(TRAINED), need = job.degree || [], doubt = doubtOf(job);
  if (doubt) out.push(tag('alert', doubt.level === 'high' ? 'Possible Fake Job' : 'Check the Employer', 'alert', `${doubt.why.join('\n')}\nNo money, bank details or ID copies should be sent before a contract is signed.`));
  if (job.licence || job.own_car) out.push(tag('alert', job.own_car ? 'Own Car Required' : 'Driving Licence Required', 'alert', says(job, job.licence ? 'licence' : 'own_car')));
  if (need.length) out.push(tag('alert', need.includes('master') ? 'Master Required' : need.every(d => d === 'training') ? 'Ausbildung Required' : 'Degree Required', 'alert', says(job, 'degree')));
  else if (job.track === 'other') out.push(job.study_fields?.length && !/^the title/.test(job.track_why || '') ? tag('alert', 'Other Field of Study', 'alert', `For students of ${job.study_fields.join(', ')}`) : tag('alert', 'Other Field', 'alert', job.track_why?.replace(/^./, c => c.toUpperCase()) + '.'));
  else if (trained) out.push(tag('alert', 'Trained Profession', 'alert', `“${trained[0]}” is a trained profession in Germany, even if the ad does not mention it.`));
  return out;
}

/** The card of a job in silver (with its text and proof). others: the other ads about the same job. */
export function toCard(job, others, year = new Date().getUTCFullYear()){
  job = {...job, title: job.title || job.company || 'No title'};
  const n = v => v == null ? null : +v, pay = job.pay_min == null ? null : {min: n(job.pay_min), max: n(job.pay_max), unit: job.pay_unit}, hours = job.hours_min == null ? null : {min: n(job.hours_min), max: n(job.hours_max)}, parts = job.day_parts || [];
  const night = parts.includes('nights'), weekend = parts.includes('weekends'), remote = job.workplace === 'remote', field = fieldOf(job), warn = alerts(job), text = [...job.text || ''].slice(0, TEXT_LIMIT).join('');
  const tags = [type(job), field && tag('field', field, 'violet', FIELD_IS[field]), ...languages(job), hours && tag('hours', `${span(hours.min, hours.max)} h/Week`, 'grey', says(job, 'hours')),
    job.proof?.unpaid && tag('pay', 'Unpaid', 'red', says(job, 'unpaid')),
    pay && pay.unit !== 'month' && pay.unit !== 'year' && tag('pay', `${span(pay.min, pay.max)} €/${pay.unit === 'day' ? 'Day' : 'Hour'}`, 'green', says(job, 'pay')), // monthly pay is shown with the estimate
    remote ? tag('home', 'Remote', 'grey', says(job, 'workplace')) : job.workplace === 'hybrid' && tag('home', 'Partly Home Office', 'grey', says(job, 'workplace')),
    night && tag('night', 'Night Shifts', 'amber', says(job, 'time_nights')), weekend && tag('weekend', 'Weekends', 'grey', says(job, 'time_weekends'))].filter(Boolean);
  const monthly = pay && ['month', 'year'].includes(pay.unit) ? {min: Math.round(pay.min / (pay.unit === 'year' ? 12 : 1)), max: Math.round(pay.max / (pay.unit === 'year' ? 12 : 1)), unit: 'month'} : pay;
  const {place, city} = whereIs(job.town, job.city), company = companyOf(job.company, job.town);
  const parted = sections({title: job.title, text}), {glance: more, ...extra} = extraDetails(job, parted);
  return {
    title: job.title, company, url: job.url || '', place, city, exact: !!job.street && job.near === 'street', address: job.street ? [job.street, [job.postcode, job.town].filter(Boolean).join(' ')].filter(Boolean).join(', ') : null, remote, home_office: job.workplace === 'hybrid',
    pay: monthly, hours, german: job.german, licence: !!(job.licence || job.own_car), night, weekend, specialized: warn.some(a => !/Licence|Car|Fake|Check the/.test(a.text)), posted: job.posted_on, posted_at: timeOf(job.posted_raw), ...(job.crowd && {crowd: {n: +job.crowd.applicants, at: job.crowd.at, on: job.crowd.on}}), ends: job.apply_until, start: job.starts_on, contract: null,
    tags, alerts: warn, estimate: estimate({pay: monthly, hours, mini: (job.kinds || []).includes('mini')}, year), sections: parted,
    details: {
      ...extra, checks: checksOf(job), way: howToApply([job.text, job.url].filter(Boolean).join('\n')), // from the whole ad: the sections leave out headings like "Ansprechpartner"
      glance: {when: [parts.map(p => names[p]).join(', ') || (job.flexible ? 'Flexible' : ''), parts.length && job.flexible ? 'Flexible hours' : ''], ...(job.starts_now && !job.starts_on && {start: ['Right away']}), ...(job.proof?.unpaid && {pay: ['Unpaid']}), ...(!pay && job.tariff && {pay: ['By tariff', job.tariff]}),
        papers: [[(job.licence || job.own_car) && 'Driving licence', ...(job.papers || [])].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase())], ...more},
      papers: [job.licence && 'Driving licence', job.own_car && 'Own car', ...(job.papers || []).map(p => p.replace(/^./, c => c.toUpperCase()))].filter(Boolean),
      ...(company !== (job.company || '') && {company: {name: job.company}}),
      ad: {also_on: (others || []).map(o => [o.source_name, o.company, o.url].filter(Boolean).join(', ')).join(' · ')}
    }
  };
}
