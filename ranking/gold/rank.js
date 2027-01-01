// Silver -> gold: how well a job fits a profile. Plain arithmetic, no model. It takes one job and the settings and returns the ranking, and knows no source and no database.
// Every question ("factor") gets a value from 0 to 1, or null if the ad doesn't say. The weights of the Matching tab decide how much each one counts.
// Nothing is ever left out: what breaks a rule of "Never Suggest" or "Looking For" sinks to the bottom, with the reason.
import {doubtOf} from './doubt.js';
import {germanOf} from './german.js';
import {leaning, tasteOf} from './taste.js';
import {reach} from './reach.js';
import {filled} from './same.js';
import {skillsIn} from '../silver/skills.js';
import {LEVELS, cefr} from '../silver/levels.js';
import {wordIn} from '../take.js';

/** Raise this after changing a rule here: every job is then ranked again. */
export const RANKING = 37;
const TALK = .7, OPEN = .85, ASK = .75; // what is left of the fit if the work needs far more German than the profile shows, if a side job names neither its type nor its hours, and if a far job doesn't say how often the office is needed
const TOP = 50, SUNK = .2, UNKNOWN = .4, PRIORITY = [0, 10, 20]; // the fit of a top match, what is left of a sunk one, what an unknown answer counts, and what a job from a board with a high or the highest priority gets on top in the order
/** What is left of a job in the order after so many days. Two days are free, in between it is a straight line. Early applications have the best chances. */
const AGE = [[2, 1], [7, .75], [14, .5], [30, .25], [90, .15]];
export function freshness(age){
  const next = AGE.findIndex(([day]) => age <= day);
  if (next < 1) return next ? AGE.at(-1)[1] : 1;
  const [[a, from], [b, to]] = [AGE[next - 1], AGE[next]];
  return from + (to - from) * (age - a) / (b - a);
}
const START = {
  service: {german: 'A1', km: '10', notraining: true, nolicence: true, weights: {near: 3, hours: 3, language: 3, easy: 3, pay: 2}},
  tech: {german: 'A1', km: '50', nolicence: true, weights: {skills: 3, level: 2, language: 2, hours: 2, pay: 2, near: 1}}
};
const berlin = new Intl.DateTimeFormat('sv-SE', {timeZone: 'Europe/Berlin'}); // a day as 2026-12-29
const between = (v, low = 0, high = 1) => Math.max(low, Math.min(high, v)), mean = list => list.reduce((a, b) => a + b, 0) / list.length, euro = n => `${n % 1 ? n.toFixed(2) : n} €`;
const level = l => LEVELS.indexOf(l), days = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);

/** What the ranking needs to know about the applicant, worked out once per run. */
export function person({profile = {}, match = {}, marks = []}, today){
  const month = s => { const [y, m = 1] = String(s).split('-').map(Number); return y * 12 + m }, spans = (profile.experience || []).filter(e => e.from && (e.now || e.to)).map(e => [month(e.from), e.now ? month(today) : month(e.to) + 1]).sort((a, b) => a[0] - b[0]);
  let worked = 0, until = 0;
  for (const [from, to] of spans){ worked += Math.max(0, to - Math.max(from, until)); until = Math.max(until, to) }
  const degrees = (profile.education || []).filter(e => !e.now).map(e => e.degree);
  return {
    rules: Object.fromEntries(['service', 'tech'].map(k => [k, {...START[k], ...match[k], weights: {...START[k].weights, ...match[k]?.weights}}])),
    taste: tasteOf(marks), kinds: profile.kinds || [], remote: profile.remote !== false, times: {free: profile.free || {}, uni: profile.uni || {}, busy: profile.busy || {}},
    german: profile.languages?.find(l => /german|deutsch/i.test(l.name))?.level || null, years: worked / 12, bachelor: degrees.some(d => ['bachelor', 'master', 'phd', 'diploma'].includes(d)), master: degrees.some(d => ['master', 'phd', 'diploma'].includes(d)),
    skills: skillsIn([...(profile.skills || []), ...(profile.experience || []).map(e => e.skills), ...(profile.projects || []).map(e => e.skills)].join('\n')), today
  };
}

// ---- The factors: [value, what to say about it, false if that is nothing good even with a high value] ----
const PART = {mornings: [360, 720], afternoons: [720, 1080], evenings: [1080, 1320], nights: [1320, 1440]};
/** Availability in a part of the day: 1 available, .6 not marked (possible, but not preferred), 0 class or busy. The best three days count, or the best day of a weekend. */
function freeIn(part, {free, uni, busy}){
  const [from, to] = PART[part] || [600, 1200], day = d => { const minutes = days => (days[d] || []).reduce((sum, [a, b]) => sum + Math.max(0, Math.min(b, to) - Math.max(a, from)), 0) / (to - from), taken = between(minutes(uni) + minutes(busy)), liked = between(minutes(free), 0, 1 - taken); return liked + .6 * (1 - taken - liked) };
  const all = (part === 'weekends' ? [5, 6] : [0, 1, 2, 3, 4]).map(day).sort((a, b) => b - a);
  return mean(all.slice(0, part === 'weekends' ? 1 : 3));
}
/** Also read by the agent pipeline, which then never calls such a job a safe bet. */
export const PEOPLE = 'Customer contact requires solid German';
const UNPAID = 'Unpaid';
const FACTORS = {
  near(job, me, rules){
    if (reach(job, rules.km).few) return [.5, null]; // told below, whatever the weight
    if (reach(job, rules.km).ask) return [.3, null];
    if (job.workplace === 'remote' && !job.proof?.office) return [1, 'Fully remote'];
    if (job.km == null) return [null, 'the location'];
    const v = between(1 - .7 * Math.max(0, job.km - 1) / (+rules.km || 50));
    return [v, `${job.near === 'town' ? 'About ' : ''}${job.km < 10 && job.near !== 'town' ? job.km.toFixed(1) : Math.round(job.km)} km from home`]; // "about": only the town is known
  },
  hours(job, me){
    if (![me.times.free, me.times.uni, me.times.busy].some(d => Object.keys(d).length)) return [null, null];
    const parts = job.day_parts || [];
    if (parts.length){ const v = mean(parts.map(p => freeIn(p, me.times))), fits = v >= .7, said = parts.join(' and ').replace(/^./, c => c.toUpperCase()); return !fits && job.flexible ? [.75, 'Flexible hours'] : [v, fits ? `${said} match the timetable` : `${said} are outside the preferred times`, fits] }
    return job.flexible ? [.8, 'Flexible hours'] : [null, 'the working times'];
  },
  language(job, me){
    const need = germanOf(job), mine = level(me.german || 'none');
    if (need.from === 'none') return [1, 'No German needed'];
    if (!need.from) return [.9, 'The ad is in English'];
    if (need.from === 'people') return mine >= level('B1') ? [.7, 'Customer contact in German, the level should be sufficient'] : [.1, PEOPLE];
    if (need.from === 'practice') return level(need.level) > Math.max(mine, 0) + 1 ? [.1, `The tasks likely require German ${need.level}`] : [.6, 'The ad names no level, the current level should be sufficient'];
    if (need.from === 'language') return mine >= level('B1') ? [.75, 'The ad names no level, the current level should be sufficient'] : mine >= level('A2') ? [.5, 'The ad is in German, A2 may be sufficient'] : [.3, 'The ad is in German, at least A2 is likely expected'];
    const gap = level(job.german) - Math.max(level(me.german || 'none'), 0);
    return gap <= 0 ? [between(1 - .1 * level(job.german), .7), job.german === 'basic' ? 'Basic German is sufficient' : `German ${cefr(job.german)} is sufficient`] : [between(.4 - .1 * gap), `Requires German ${cefr(job.german)}`];
  },
  easy(job){
    const asks = [[!!job.licence || job.own_car, .3, 'a licence'], [(job.degree || []).length, .6, 'a degree or training'], [job.experience === 'much', .5, 'extensive experience'], [job.experience === 'some', .25, 'experience'], [level(job.german) > level('B1'), .3, 'good German'], [(job.papers || []).length, .15 * (job.papers || []).length, (job.papers || []).join(', ')]].filter(a => a[0]);
    const v = between(1 - asks.reduce((s, a) => s + a[1], 0));
    return [job.experience === 'none' ? Math.max(v, .5) : asks.length ? v : .85, job.experience === 'none' ? 'No experience needed' : asks.length ? `Requires ${asks.map(a => a[2]).join(' and ')}` : 'Few requirements', job.experience === 'none' || !asks.length];
  },
  pay(job, me, rules, tech){
    if (job.proof?.unpaid) return [0, UNPAID];
    const hourly = perHour(job), [low, high] = tech ? [14, 22] : [13.5, 18];
    if (hourly == null) return job.tariff ? [.6, `Paid by tariff (${job.tariff})`] : [null, 'the pay'];
    return [between((hourly - low) / (high - low), .1), job.pay_unit === 'hour' ? `${euro(job.pay_max)} an hour` : `About ${euro(Math.round(hourly))} an hour`];
  },
  skills(job, me){
    const asked = job.skills || [], mine = asked.filter(s => me.skills.includes(s));
    if (!asked.length) return [null, 'the required skills'];
    return [between(mine.length / asked.length + .1 * Math.min(3, mine.length - 1)), mine.length ? `Matching skills: ${mine.slice(0, 5).join(', ')}${asked.length > mine.length ? ` (${mine.length} of ${asked.length} skills)` : ''}` : `Requires ${asked.slice(0, 4).join(', ')}`];
  },
  level(job, me){
    if (/\b(?:senior|lead|principal|head of|leiter\w*)\b/i.test(job.title || '')) return [0, 'A senior position'];
    if (job.degree?.includes('master') && !me.master) return [.1, 'Requires a completed Master’s degree'];
    if (job.experience_years) return [between(1 - .3 * Math.max(0, job.experience_years - me.years)), `Requires ${job.experience_years} years of experience`];
    if (job.kinds.some(k => ['werkstudent', 'internship'].includes(k))) return [1, 'Student position'];
    return job.experience ? [{none: .9, some: .8, much: .4}[job.experience], job.experience === 'much' ? 'Requires extensive experience' : 'The required experience is covered'] : [null, 'the required experience'];
  }
};
const perHour = job => { const pay = job.pay_max && (job.pay_min + job.pay_max) / 2, week = job.hours_max && (job.hours_min + job.hours_max) / 2; return !pay ? null : job.pay_unit === 'hour' ? pay : job.pay_unit === 'day' ? pay / 8 : job.pay_unit === 'month' ? (week || job.load === 'full' ? pay / 4.35 / (week || 40) : null) : pay / 52 / (week || 40) };

// ---- What makes a job sink ----
const KIND = {werkstudent: ['werkstudent', 'Werkstudent'], internship: ['internship', 'internship'], mini: ['mini', 'mini-job'], part: ['part', 'part-time'], full: ['full', 'full-time'], shifts: ['shifts', 'single shifts'], short: ['holiday', 'semester break job'], phd: ['phd', 'PhD position']};
export function sinks(job, me, rules){
  const word = wordIn(`${job.title}\n${job.company || ''}`, rules.avoid), out = [], add = (when, why) => { if (when) out.push(why) }, names = (job.kinds || []).map(k => KIND[k]).filter(Boolean);
  add(job.track === 'other', job.track_why?.replace(/^it wants/, 'Wants').replace(/^./, c => c.toUpperCase()) || 'Another field');
  add(me.kinds.length && names.length && (job.kinds.includes('phd') || !names.some(([id]) => me.kinds.includes(id))), `Job type not selected: ${names.map(n => n[1]).join(', ')}`);
  add(job.workplace === 'remote' && !me.remote, 'Remote jobs are not selected');
  add(rules.german && level(job.german) > level(rules.german), `Needs German ${cefr(job.german)}`);
  add(reach(job, rules.km).far, reach(job, rules.km).why);
  add(+rules.pay && job.pay_unit === 'hour' && job.pay_max < +rules.pay, `Pays less than ${rules.pay} €`);
  add(job.proof?.unpaid, UNPAID);
  add(rules.notraining && job.degree?.length, 'Needs an Ausbildung or a degree');
  add(rules.nolicence && (job.licence || job.own_car), 'Needs a driving licence');
  add(rules.nonight && job.day_parts?.includes('nights'), 'Has night shifts');
  add(rules.noweekend && job.day_parts?.includes('weekends'), 'Has weekend work');
  add(word, `Contains the excluded word “${word}”`);
  add(job.apply_until && job.apply_until < me.today, 'The deadline is over');
  add(job.problem, 'The ad could not be read');
  return [...new Set(out)];
}

/** Not every broken rule is equally bad: 12 km instead of 10 is little, 84 km is not. The same for German. 1: only just broken. */
const TOO_MUCH = {A2: .9, B1: .75, good: .5, B2: .5, 'very good': .35, C1: .35, C2: .3};
const badness = (job, rules) => (reach(job, rules.km).far ? Math.max(.15, rules.km / job.km) : 1) * (rules.german && level(job.german) > level(rules.german) ? TOO_MUCH[job.german] ?? 1 : 1);

const SIDE = /aushilf|student|mini-?job|neben(?:job|tätigkeit)|ferienjob|teilzeit|part.?time|wochenend/i; // a title that already says it is no full-time job
/** One job of silver, ranked. fit: how well it matches (0–100), however old it is. shown: the same, but low if it breaks a rule, this is the number on the page. score: only the order. There the fit counts less with every day, and preferred boards a little more. */
export function rank(job, me){
  job = filled(job, job.others);
  job = {...job, ...Object.fromEntries(['km', 'pay_min', 'pay_max', 'hours_min', 'hours_max', 'experience_years'].map(k => [k, job[k] == null ? null : +job[k]])), kinds: job.kinds || []};
  const tech = job.track === 'tech', rules = me.rules[tech ? 'tech' : 'service'], parts = {}, good = [], bad = [], unknown = [];
  let sum = 0, weights = 0, known = 0;
  for (const [name, weight] of Object.entries(rules.weights)){
    if (!FACTORS[name] || !weight) continue;
    const [value, text, positive = true] = FACTORS[name](job, me, rules, tech);
    parts[name] = value == null ? null : +value.toFixed(2);
    weights += weight; sum += weight * (value ?? UNKNOWN);
    if (value == null){ if (text) unknown.push(text); continue }
    known += weight;
    if (value >= .6 && positive) good.push([value * weight, text]); else if (value < .4) bad.push([(1 - value) * weight, text]);
  }
  const {few, ask} = reach(job, rules.km);
  if (ask) bad.push([3, ask]);
  if (few) good.push([1, few]);
  // Bad news is told even if this question has no weight. It costs points only by its weight.
  const free = !!job.proof?.unpaid, length = job.proof?.length || job.extra?.facts?.length;
  if (free && !rules.weights.pay) bad.push([2, UNPAID]);
  if ((free || job.kinds.includes('internship')) && job.hours_min == null && !job.load && !length) bad.push([1, 'The time commitment is unclear: neither the hours nor the length are in the ad']);
  const talk = ['people', 'practice'].includes(germanOf(job).from) && FACTORS.language(job, me)[0] <= .1, vague = !tech && !job.kinds.length && job.hours_max == null && !job.load && !SIDE.test(job.title || '');
  if (vague) bad.push([1, 'Neither the job type nor the hours are stated, the position may be full-time']);
  const doubt = doubtOf(job), taste = rules.learn === false ? null : leaning(job, me.taste);
  if (doubt) bad.push([9, doubt.level === 'high' ? 'Signs of a fake job' : 'The employer should be checked first']);
  if (taste?.points >= 2) good.push([1.5, `Similar to jobs that were saved: ${taste.like.join(', ')}`]);
  if (taste?.points <= -2) bad.push([1.5, `Similar to jobs that were hidden: ${taste.avoid.join(', ')}`]);
  const fit = between((weights ? 100 * sum / weights : 50) * (talk ? TALK : 1) * (vague ? OPEN : 1) * (ask ? ASK : 1) + (taste?.points || 0), 0, 100) * (doubt ? doubt.level === 'high' ? .3 : .7 : 1), age = Math.max(0, days(me.today, [job.posted_on, job.first_seen && berlin.format(new Date(job.first_seen))].filter(Boolean).sort()[0] /* some sites give an old ad a new date */ || me.today)), sunk = sinks(job, me, rules);
  // Of two similar jobs the one from the better board comes first, also at the bottom, where the scores are so close that they need a step of their own.
  const board = between(job.priority || 0, 0, 2), left = sunk.length ? SUNK * badness(job, rules) / Math.sqrt(sunk.length) : 1, shown = Math.round(fit * left);
  const score = Math.round(between(fit + PRIORITY[board], 0, 100) * freshness(age) * left + (sunk.length ? board : 0)), order = list => list.sort((a, b) => b[0] - a[0]).map(x => x[1]);
  return {ad_key: job.ad_key, source_id: job.source_id, track: job.track, score, shown, fit: Math.round(fit), verdict: sunk.length ? 'sunk' : fit >= TOP && !ask && !doubt && !bad.some(b => b[1] === PEOPLE) ? 'top' : 'normal', sure: Math.round(100 * (weights ? known / weights : 0)), km: job.km, near: job.near ?? null, sunk, good: order(good), bad: order(bad), unknown, parts};
}
