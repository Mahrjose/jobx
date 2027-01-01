// What another system understood of an ad (lake.extra, today filled by the Reader of jobx-agent-pipeline) fills the gaps the rules left. The rules always win.
// Which group a job belongs to, licences and degrees stay with the rules alone. Without an extra a job goes through unchanged.
import {skillsIn} from '../silver/skills.js';
import {SOFT, dateOf} from '../silver/text.js';
import {neutral} from './neutral.js';

const plain = t => (t || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), short = t => t && t.length <= 45 ? t : null, unique = list => [...new Set(list)];
const MARK = /^(?:zwingend )?(?:erforderlich|wünschenswert|von vorteil|nice to have|required)(?:\s*[:,(].{0,40})?$/i; // a sub-heading that looks like a line

const BASIC = /grund|basis|basic|ausreich|einfach|wenig|etwas deutsch|\bA[12]\b/i, COMMAND = /beherrsch|schreiben|schrift|command/i;
/** The job of silver with the facts only the extra knows, each with its sentence of the ad as proof. */
export function withExtra(job){
  let facts = job.extra?.facts;
  if (!facts) return job;
  const out = {...job, proof: {...job.proof}}, is = name => facts[name]?.value ?? null, take = (when, values, proof, name) => { if (when && is(name) != null){ Object.assign(out, values(is(name))); if (proof) out.proof[proof] = facts[name].quote } };
  if (is('german') === 'basic' && !BASIC.test(facts.german.quote || '')) facts = {...facts, german: COMMAND.test(facts.german.quote || '') ? {...facts.german, value: 'good'} : null}; // "basic" only if the ad says so
  // "Fluent English; German is beneficial" asks for no German.
  const about = String(facts.german?.quote || '').split(/,\s|;|\(|\)/).find(part => /deutsch|german/i.test(part));
  if (about && SOFT.test(about)) facts = {...facts, german: null};
  for (const name of ['german', 'english', 'workplace', 'town']) take(job[name] == null, v => ({[name]: v}), name, name);
  take(!job.company, v => ({company: v}), null, 'employer');
  take(job.hours_min == null, v => ({hours_min: v.min, hours_max: v.max}), 'hours', 'hours_per_week');
  take(job.pay_min == null && !job.tariff, v => ({pay_min: v.min, pay_max: v.max, pay_unit: 'hour'}), 'pay', 'pay_per_hour');
  const until = job.apply_until ? null : dateOf(is('apply_until'));
  if (until && until >= (job.posted_on || job.first_seen?.slice(0, 10) || until)) Object.assign(out, {apply_until: until, proof: {...out.proof, apply_until: facts.apply_until.quote}}); // a deadline before the ad was posted is a mistake
  if (!job.skills?.length) out.skills = skillsIn((job.extra.skills || []).map(s => s.name).join('\n'));
  return out;
}

const SURE = /\s*[([]?\b(?:very\s+)?(?:high|medium|medium-high|low)\s+(?:confidence|certainty)\b[^.)\]]*[)\]]?\.?|\s*confidence(?:\s+is)?:?\s*(?:high|medium|medium-high|low)\b\.?/gi, numbers = t => (t || '').match(/\d+(?:[.,]\d+)*/g) || [];
/** What to check before applying: the catches the Reader is sure of, at most two. One with a number the ad does not name is left out, the model may have made it up. */
export function checksOf(job){
  const inAd = new Set(numbers(`${job.title} ${job.text}`)), out = (job.extra?.insights || []).filter(i => i.kind === 'hidden_catch' && i.sure === 'high' && numbers(i.text).every(n => inAd.has(n))).map(i => neutral(i.text.replace(SURE, '').trim())).filter(Boolean).slice(0, 2);
  if (job.proof?.mandatory && !out.some(t => /mandatory|pflichtpraktik/i.test(t))) out.unshift('Only for a mandatory internship, so the study plan has to ask for one');
  return out;
}

/** What the detail page gets from the extra. The words of the ad stay: a requirement that is only a plus moves to "nice to have", nothing disappears. */
export function extraDetails(job, sections){
  const x = job.extra;
  if (!x) return {};
  const lines = kind => sections.filter(s => s.kind === kind).flatMap(s => s.items).filter(([k]) => k !== 'h').map(([, text]) => text), fact = name => short(x.facts?.[name]?.value);
  const wants = lines('wants'), quotes = (x.nice || []).map(n => plain(n.quote)).filter(Boolean), touches = (line, quote) => { const [a, b] = [plain(line), plain(quote)]; return !!a && !!b && (a.includes(b) || b.includes(a)) };
  // A line moves if the ad itself calls it a plus, there or in the heading above, the quotes make up most of it, and nothing in it is a must.
  const plus = [], marks = [], stays = [];
  let below = false;
  for (const [kind, text] of sections.filter(s => s.kind === 'wants').flatMap(s => s.items)){
    if (kind === 'h' || MARK.test(text)){ below = SOFT.test(text); if (kind !== 'h') marks.push(text); continue }
    const line = plain(text), covered = quotes.some(q => q.includes(line)) ? line.length : quotes.filter(q => line.includes(q)).reduce((n, q) => n + q.length, 0);
    if (covered && !below && !SOFT.test(text)) stays.push(text);
    else if (covered * 2 >= line.length && !(x.required || []).some(q => touches(text, q.quote))) plus.push(text);
  }
  const start = fact('start'), names = needed => unique((x.skills || []).filter(s => !!s.needed === needed).map(s => s.name)).join(', '), out = {
    summary: neutral(x.daily_work || ''), must: wants.length ? wants.filter(line => !plus.includes(line) && !marks.includes(line)) : (x.required || []).map(q => q.what), nice: unique([...plus, ...(x.nice || []).filter(n => ![...plus, ...stays].some(line => touches(line, n.quote))).map(n => n.what)]),
    skills: [names(true), names(false) && `A plus: ${names(false)}`].filter(Boolean), glance: {}
  };
  if (!lines('tasks').length && x.tasks?.length) out.tasks = x.tasks;
  if (!lines('offers').length && x.offers?.length) out.gets = x.offers.map(o => [o]);
  if (!job.starts_on && !job.starts_now && start) out.glance.start = [/nächstmöglich|sofort|immediate|as soon as/i.test(start) ? 'Right away' : start];
  if (fact('length')) out.glance.length = [fact('length')];
  if (!job.day_parts?.length && !job.flexible && fact('times')) out.glance.when = [fact('times')];
  return out;
}
