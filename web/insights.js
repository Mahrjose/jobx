// The numbers behind the Insights page. Takes data and returns data, nothing here draws or loads.
const DAY = 864e5, median = list => { const s = [...list].sort((a, b) => a - b), n = s.length; return !n ? null : n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2 };
const midnight = date => { const d = new Date(date); return new Date(d.getFullYear(), d.getMonth(), d.getDate()) };
const dayKey = date => { const d = new Date(date); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}` };
const monday = date => { const d = midnight(date); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d };

/** Which skills of the ads you have. Ads use broader words than a profile does. */
const COVERS = {databases: /sql|postgres|mongo|oracle|database/i, 'data pipelines': /etl|airflow|kafka|spark|pipeline/i, 'machine learning': /tensorflow|pytorch|scikit|keras|machine learning/i, LLMs: /langchain|llm|openai/i, cloud: /aws|azure|gcp/i, AWS: /^aws/i, Linux: /linux|bash/i, 'data analysis': /pandas|numpy/i};
export const has = (name, skills) => (skills || []).some(s => s.toLowerCase() === name.toLowerCase() || COVERS[name]?.test(s) || s.toLowerCase().split('/').includes(name.toLowerCase()));

const FORM = /\s*(?:[-–,|(]?\s*(?:Niederlassung|Zweigniederlassung|Standort|NL|Zentrale|Hauptverwaltung)\b.*|\b(?:g?GmbH|gemGmbH|mbH|AG|SE|UG|KG|oHG|e\.\s?V\.|Dienstleistungs-|Inh\.).*)$/;
const ALSO = [[/^Tempton/i, 'Tempton'], [/^ALDI S/i, 'ALDI SÜD'], [/^Universität Koblenz/i, 'Uni Koblenz'], [/^Randstad/i, 'Randstad'], [/^REWE/i, 'REWE'], [/^STUDENTpartout/i, 'STUDENTpartout'], [/^timepartner/i, 'TimePartner'], [/^Penny/i, 'Penny'], [/^NKD/i, 'NKD']];
export const shortName = name => ALSO.find(([p]) => p.test(name))?.[1] || name.replace(FORM, '').replace(/[\s,|&-]+$/, '') || name;

/** The market page from what the database counted. */
export function marketOf(m, profile = {}){
  const firms = new Map();
  for (const [name, n, near] of m.companies){ const key = shortName(name), was = firms.get(key) || [0, 0]; firms.set(key, [was[0] + n, was[1] + near]) }
  const pays = new Map();
  for (const p of m.pay){ const step = Math.min(24, Math.max(12, Math.floor(p))); pays.set(step, (pays.get(step) || 0) + 1) }
  return {...m, median: median(m.pay), pays: [...Array(13)].map((_, i) => [12 + i, pays.get(12 + i) || 0]), skills: m.skills.slice(0, 8).map(([name, n]) => [name, n, has(name, profile.skills)]),
    companies: [...firms].map(([name, [n, near]]) => [name, n, near]).sort((a, b) => b[1] - a[1]).slice(0, 8)};
}

const FOLLOW = 7; // days without an answer, like on the board
const SPEED = [['Same day', 0, 0], ['1–3 days', 1, 3], ['4–7 days', 4, 7], ['8–14 days', 8, 14], ['15 days or more', 15, 1e6]];
const ANSWER = /interview|rejected|offer/i;
/** The marks of one group: 'tech', or 'service' for service and everything else. A mark whose ad is gone from the board has no group. */
export const ofGroup = (marks, group) => group ? Object.fromEntries(Object.entries(marks || {}).filter(([, m]) => m.job?.track && (m.job.track === 'tech') === (group === 'tech'))) : marks;
/** Your own page, from your marks: {jobId: {state, at, stage, log, followed, job}}. */
export function youOf(marks, now = new Date()){
  const apps = Object.values(marks || {}).filter(m => m.state === 'applied').map(m => {
    const log = m.log || [{text: 'Applied', at: m.at}], stage = m.stage || 'waiting', first = log.find(e => ANSWER.test(e.text));
    const interview = ['interview', 'offer', 'accepted'].includes(stage) || !!m.interview || log.some(e => /interview|offer/i.test(e.text));
    return {at: m.at, stage, interview, followed: m.followed || [], log, job: m.job, answered: interview || stage === 'rejected' || !!first, wait: first && Math.max(0, Math.round((midnight(first.at) - midnight(m.at)) / DAY))};
  });
  const n = apps.length, count = test => apps.filter(test).length, answered = count(a => a.answered), interviews = count(a => a.interview), one = (...stages) => a => stages.includes(a.stage);
  const start = monday(apps.reduce((min, a) => a.at < min ? a.at : min, now.toISOString())), weeks = [];
  for (let d = start; d <= now; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7)) weeks.push([d, count(a => +monday(a.at) === +d)]);
  const days = {};
  for (const a of apps) for (const e of a.log) days[dayKey(e.at)] = (days[dayKey(e.at)] || 0) + 1;
  const german = a => a.job?.tags?.find(t => /german/i.test(t.text))?.text || '', groups = [
    ['Little or no German', a => a.job && !/B1|B2|C1|C2/.test(german(a))], ['B1 German or more', a => /B1|B2|C1|C2/.test(german(a))], ['Tech jobs', a => a.job?.track === 'tech'], ['Service jobs', a => a.job?.track === 'service'],
    ['Followed up', a => a.followed.length], ['Not followed up', a => !a.followed.length]];
  // From the first day on: what to do next, how fast applications went out, and where they went.
  const all = Object.entries(marks || {}).map(([id, m]) => ({id, ...m})), today = midnight(now), until = date => Math.round((midnight(date) - today) / DAY), steps = [];
  for (const m of all){
    const about = {id: m.id, title: m.job?.title || 'Untitled job', company: m.job?.company || 'Company N/A'}, last = m.followed?.at(-1) || m.at, waited = -until(last), ends = m.job?.ends && until(m.job.ends + 'T12:00:00');
    if (m.state === 'applied' && m.interview && new Date(m.interview) > now) steps.push({...about, what: 'Interview', left: until(m.interview), when: m.interview});
    else if (m.state === 'applied' && (m.stage || 'waiting') === 'waiting' && waited >= FOLLOW) steps.push({...about, what: 'Follow up', left: FOLLOW - waited, waited});
    else if (m.state === 'saved' && !(ends < 0)) steps.push({...about, what: 'Apply', left: ends ?? 60 - Math.min(waited, 50), ends: ends ?? null, waited});
  }
  const ages = apps.filter(a => a.job?.posted).map(a => Math.max(0, Math.round((midnight(a.at) - midnight(a.job.posted + 'T12:00:00')) / DAY))), where = new Map(), types = new Map();
  for (const a of apps) if (a.job?.source){ const w = where.get(a.job.source) || [0, 0]; where.set(a.job.source, [w[0] + 1, w[1] + (a.answered ? 1 : 0)]) }
  for (const a of apps){ const name = a.job?.tags?.find(t => t.icon === 'type')?.text, w = types.get(name) || [0, 0]; if (name) types.set(name, [w[0] + 1, w[1] + (a.answered ? 1 : 0)]) }
  return {steps: steps.sort((a, b) => a.left - b.left), saved: all.filter(m => m.state === 'saved').length, tracks: Object.fromEntries(['tech', 'service', 'other'].map(t => [t, count(a => a.job?.track === t)])),
    ages: SPEED.map(([name, from, to]) => [name, ages.filter(d => d >= from && d <= to).length]), age: median(ages), where: [...where].map(([name, [k, ok]]) => [name, k, ok]).sort((a, b) => b[1] - a[1]).slice(0, 8), types: [...types].map(([name, [k, ok]]) => [name, k, ok]).sort((a, b) => b[1] - a[1]).slice(0, 8), offers: count(one('offer', 'accepted')),
    n, thisWeek: weeks.at(-1)?.[1] || 0, answered, interviews, wait: median(apps.map(a => a.wait).filter(w => w != null)), weeks: weeks.slice(-12), days,
    flow: {interview: interviews, offer: count(one('offer', 'accepted')), after_no: count(a => a.interview && one('rejected')(a)), after_open: count(a => a.interview && one('interview', 'waiting')(a)), after_out: count(a => a.interview && one('declined', 'silent')(a)),
      no: count(a => !a.interview && one('rejected')(a)), waiting: count(a => !a.interview && one('waiting')(a)), out: count(a => !a.interview && one('declined', 'silent')(a))},
    // A group of one or two says nothing.
    answers: groups.map(([name, test]) => [name, apps.filter(test)]).filter(([, list]) => list.length >= 3).map(([name, list]) => [name, Math.round(list.filter(a => a.answered).length / list.length * 10), list.length])};
}
/** What the model gets to read. Names of companies are left out, they are not needed for it. */
export const forModel = (m, profile = {}) => JSON.stringify({ruled_out: (m.blocks || []).slice(0, 6).map(([reason, jobs, only]) => ({reason, jobs, only_reason: only})), new_in_24_hours: m.fresh, ads_read: m.ads, on_his_board: m.board, break_none_of_his_rules: m.fine, partly_from_home: m.hybrid, fully_remote: m.remote,
  german: {not_asked: m.german.none, up_to_A2: m.german.little, german_ad_without_a_level: m.german.some, B1: m.german.b1, B2: m.german.b2, C1_or_more: m.german.c1},
  ads_that_name_skills: m.with_skills, skills: m.skills.slice(0, 10).map(([name, n]) => ({name, ads: n, he_has_it: has(name, profile.skills)})), hourly_pay: {ads: m.pay.length, middle: median(m.pay), lowest_quarter_below: m.pay[Math.floor(m.pay.length / 4)] ?? null, highest_quarter_from: m.pay[Math.floor(m.pay.length * 3 / 4)] ?? null}, new_ads_monday_to_sunday: m.days});
