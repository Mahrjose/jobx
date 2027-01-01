// The public version of sync.js. It offers the pages the same functions as the private one, but reads one file with jobs, ranks them in this browser and stores everything here.
// What needs the private server opens the login window instead.
(() => {
const {board, linkedin, email} = window.JOBX_PUBLIC, root = document.documentElement, KOBLENZ = {lat: 50.3569, lon: 7.589};
root.classList.add('online', 'public');
const read = key => { try { return JSON.parse(localStorage.getItem(key)) } catch { return null } }, write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(Boolean)); return e };
const sign = d => { const box = document.createElement('span'); box.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`; return box.firstChild };
const LOCK = 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3';

document.head.append(make('style', {textContent: `
#gate{width:min(460px,calc(100vw - 32px));max-height:calc(100dvh - 32px);margin:auto;padding:26px;overflow:auto;border:0;border-radius:14px;background:light-dark(#fff,#1c1f26);color:light-dark(#0c0f14,#f0f2f6);font:inherit;box-shadow:0 24px 80px #0007}
#gate::backdrop{background:light-dark(#10182a59,#000000a6);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px)}
#gate>svg{width:44px;height:44px;padding:11px;border-radius:12px;background:light-dark(#dfe9ff,#1d3157);color:light-dark(#12439f,#b3ccff);fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#gate h2{margin:14px 0 4px;font-size:22px;line-height:1.2}#gate p{margin:0;color:light-dark(#525a66,#a9b1be)}
#gate .go{display:grid;gap:8px;margin-top:20px}#gate .ask{margin-top:18px;padding-top:16px;border-top:1px solid light-dark(#cdd2da,#363c47)}#gate .ask .go{margin-top:12px}
#gate a,#gate button{display:flex;align-items:center;justify-content:center;min-height:46px;padding:0 14px;border:1px solid light-dark(#cdd2da,#363c47);border-radius:8px;background:none;color:inherit;font:inherit;text-decoration:none;cursor:pointer}
#gate a:hover,#gate button:hover{border-color:light-dark(#1c5bd9,#6d9eff)}#gate .main{border-color:transparent;background:light-dark(#1c5bd9,#6d9eff);color:light-dark(#fff,#0c1220);font-weight:700}
.locknote{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;margin:0 0 16px;padding:13px 16px;border:1px solid light-dark(#b9cdf7,#2c477c);border-radius:10px;background:light-dark(#edf3ff,#18243d);color:inherit}
.locknote>span{flex:1 1 260px}#invite{margin:14px 0 0}.locknote b{display:block}.locknote :is(button,a){display:inline-flex;align-items:center;min-height:40px;padding:0 16px;border:0;text-decoration:none;border-radius:8px;background:light-dark(#1c5bd9,#6d9eff);color:light-dark(#fff,#0c1220);font:inherit;font-weight:700;cursor:pointer}
.lockmark{flex:none;width:14px;height:14px;margin-left:6px;vertical-align:-2px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;opacity:.7}
.locked input,.locked select,.locked textarea{cursor:pointer}
#logout{display:inline-flex!important}.public .offline-only{display:inline!important}.public :is(p,label) .online-only,.public p.online-only{display:none!important}`}));

// ---------- The login window ----------
const TEXT = {
  login: ['Log In', 'The private version adds AI-powered matches, applications written for each job, contacts, notifications and the full configuration.'],
  intelligence: ['AI-Powered Top Matches', 'Every new ad is read by a model, and the best jobs are compared with the profile and the CV. Top Matches on this page are calculated without AI.'],
  kit: ['Application Documents', 'A CV, a cover letter and messages are written for the selected job, based on the own CV.'],
  contacts: ['Contacts and Referrals', 'Contact persons named by the employer, and possible referrals at the company.'],
  ask: ['Assistant', 'Answers questions about the jobs on the board and drafts messages.'],
  translate: ['Translation', 'The complete card of a job in English.'],
  clip: ['Add Job', 'Adds a job from any website by its link, its text or a screenshot.'],
  route: ['Connections', 'The route to the interview by train and bus.'],
  parse: ['Automatic Import', 'Reads a CV or a file and fills in the fields.'],
  source: ['Add Source', 'Job boards and career pages are added by the operator. Suggestions are welcome.'],
  settings: ['Private Setting', 'This part controls the private version and can only be changed after login.'],
  extension: ['Access Key', 'A key connects the extension to the private version.']
};
const SAME = {screenshot: 'clip', growth: 'intelligence', market: 'intelligence', connect: 'source', careers: 'source', 'by-claude': 'kit'};
let gateBox;
function gate(what = 'login'){
  const [title, text] = TEXT[what] || TEXT[SAME[what]] || TEXT.settings;
  gateBox ||= document.body.appendChild(make('dialog', {id: 'gate'}));
  gateBox.setAttribute('aria-label', title);
  const close = make('button', {type: 'button'}, 'Close'), out = (href, name, className = '') => make('a', {href, className, ...(!href.startsWith('mailto') && {target: '_blank', rel: 'noopener'})}, name);
  close.addEventListener('click', () => gateBox.close());
  gateBox.replaceChildren(sign(LOCK), make('h2', {}, title), make('p', {}, text), make('div', {className: 'go'}, out(board, 'Log In', 'main')),
    make('div', {className: 'ask'}, make('p', {}, 'Access is private. Questions and requests are welcome.'), make('div', {className: 'go'}, out(linkedin, 'LinkedIn'), out(`mailto:${email}`, email), close)));
  if (!gateBox.open) gateBox.showModal();
}
document.addEventListener('click', event => { if (event.target === gateBox) gateBox.close() });

// ---------- Jobs: one file, ranked here ----------
let feed = null, ranked = null;
const load = async name => { const a = await fetch(`/board-data/${name}.json`, {cache: 'no-cache'}); if (!a.ok) throw new Error(`${name} ${a.status}`); return a.json() };
const rad = Math.PI / 180, half = (x, y) => Math.sin((y - x) * rad / 2) ** 2, km = (a, b) => 12742 * Math.asin(Math.sqrt(half(a.lat, b.lat) + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * half(a.lon, b.lon)));
const berlin = () => new Date().toLocaleDateString('sv-SE', {timeZone: 'Europe/Berlin'});
const jobsFile = () => (feed ||= load('jobs').catch(error => { feed = null; throw error }));
async function rankedJobs(){
  const [{jobs}, {person, rank}] = await Promise.all([jobsFile(), import('/rank.js')]), set = read('jobx-settings') || {}, home = read('jobx-home') || KOBLENZ, near = km(home, KOBLENZ) < 15;
  const marks = Object.values(read('jobx-mine')?.marks || {}).filter(m => m.job).map(m => ({state: m.state, stage: m.stage, track: m.job.track, title: m.job.title, company: m.job.company, skills: m.job.facts?.skills}));
  // Without skills in the profile they can't count, and a wider circle shows what is there. What the visitor sets wins.
  const own = set.match?.tech || {}, match = set.profile?.skills?.length ? set.match : {...set.match, tech: {...own, km: own.km && own.km !== '50' ? own.km : '100', weights: {...own.weights, skills: 0}}};
  const me = person({profile: set.profile, match, marks}, berlin());
  return jobs.map(job => {
    const at = job.lat != null ? job : job.near && {lat: job.near[0], lon: job.near[1]}, far = job.remote || !at ? null : km(home, at), {facts} = job;
    // The train times in the ranking start in Koblenz. From another home the distance decides.
    const r = rank({...facts, title: job.title, company: job.company, source_id: job.source, ad_key: job.id, first_seen: job.first_seen, km: far, near: job.exact ? null : 'town', ...(near && {town: job.place, city: job.city})}, me);
    return {...job, gone: null, twins: [], judge: null, passed: false, company_id: null, sections: null, km: far == null ? null : Math.round(far), fits: r.shown, match: {score: r.score, verdict: r.verdict, good: r.good, bad: r.bad, sunk: r.sunk, unknown: r.unknown}};
  }).sort((a, b) => b.match.score - a.match.score);
}
const all = () => (ranked ||= rankedJobs().catch(error => { ranked = null; throw error }));
addEventListener('storage', event => { if (['jobx-settings', 'jobx-home'].includes(event.key)) ranked = null });

// ---------- Insights: counted from the same jobs ----------
const count = (list, of) => { const n = new Map(); for (const j of list) for (const key of [of(j)].flat()) if (key != null && key !== '') n.set(key, (n.get(key) || 0) + 1); return [...n].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))) };
const fine = j => !j.match.sunk.length, both = (list, of, most) => { const good = new Map(count(list.filter(fine), of)); return count(list, of).slice(0, most).map(([name, n]) => [name, n, good.get(name) || 0]) };
const REASONS = [[/^Needs German (.+)/, 'German $1 required'], [/km away/, 'Too far away'], [/driving licence/, 'Driving licence required'], [/Ausbildung|finished training/, 'Completed training or degree required'], [/^Job type not selected|^Remote jobs/, 'Job type not selected'], [/^Contains the excluded/, 'Excluded word'], [/^The deadline/, 'Deadline passed'], [/^Wants /, 'Requires ']];
const reason = text => { for (const [pattern, name] of REASONS) if (pattern.test(text)) return name === 'Requires ' ? text.replace(pattern, name) : text.replace(new RegExp(`^.*?${pattern.source.replace('^', '')}.*$`), name); return text };
async function market(group){
  const list = (await all()).filter(j => !group || j.track === group), {updated} = await jobsFile(), f = j => j.facts, level = (...names) => list.filter(j => names.includes(f(j).german)).length, unnamed = list.filter(j => !f(j).german), today = berlin();
  const why = new Map(); for (const j of list){ const mine = [...new Set(j.match.sunk.map(reason))]; for (const w of mine){ const [n, alone] = why.get(w) || [0, 0]; why.set(w, [n + 1, alone + (mine.length === 1 ? 1 : 0)]) } }
  const back = n => { const d = new Date(`${today}T12:00:00`); d.setDate(d.getDate() - n); return d.toLocaleDateString('sv-SE') }, posted = new Map(count(list, j => j.posted)), week = Array(7).fill(0);
  for (const j of list) if (j.posted) week[(new Date(`${j.posted}T12:00:00`).getDay() + 6) % 7]++;
  return {ads: list.length, online: list.length, board: list.length, fine: list.filter(fine).length, fresh: list.filter(j => new Date(j.first_seen).toLocaleDateString('sv-SE', {timeZone: 'Europe/Berlin'}) === today).length, since: list.reduce((min, j) => j.first_seen < min ? j.first_seen : min, updated).slice(0, 10), sources: new Set(list.map(j => j.source)).size, scanned: updated, counted: updated,
    hybrid: list.filter(j => f(j).workplace === 'hybrid').length, remote: list.filter(j => f(j).workplace === 'remote').length,
    german: {none: level('none') + unnamed.filter(j => f(j).language !== 'de').length, little: level('basic', 'A1', 'A2'), some: unnamed.filter(j => f(j).language === 'de').length, b1: level('B1'), b2: level('good', 'B2'), c1: level('very good', 'C1', 'C2')},
    with_skills: list.filter(j => f(j).skills?.length).length, skills: count(list, j => f(j).skills || []).slice(0, 12), pay: list.filter(j => f(j).pay_unit === 'hour' && f(j).pay_min >= 5 && f(j).pay_min <= 80).map(j => +f(j).pay_min).sort((a, b) => a - b), days: week,
    companies: count(list, j => j.company).slice(0, 60).map(([name, n]) => [name, n, n]), blocks: [...why].map(([name, [n, alone]]) => [name, n, alone]).sort((a, b) => b[1] - a[1]).slice(0, 8), daily: [...Array(14)].map((_, i) => [back(13 - i), posted.get(back(13 - i)) || 0]),
    kinds: both(list, j => f(j).kinds || [], 8), towns: both(list.filter(j => !j.remote), j => j.place, 8), by_source: both(list, j => j.source, 8).sort((a, b) => b[2] - a[2] || b[1] - a[1])};
}
async function companies(){
  const list = await all(), known = new Map((await jobsFile()).companies.map(c => [c.key, c]));
  return {waiting: 0, companies: [...Map.groupBy(list.filter(j => j.company), j => j.company)].map(([name, ads], i) => {
    const {key, ...about} = known.get(name.toLowerCase()) || {}, seen = ads.map(j => j.first_seen).sort();
    return {id: `c${i}`, name, ...about, ...(ads.some(j => j.source === 'Company Career Page') && about.site && {links: {careers: about.site}}), ads: ads.length, open: ads.length, boards: [...new Set(ads.map(j => j.source))], since_ad: seen[0], last_ad: seen.at(-1), titles: new Set(ads.map(j => j.title)).size, towns: [...new Set(ads.map(j => j.place).filter(Boolean))].slice(0, 12), tech: ads.filter(j => j.track === 'tech').length, service: ads.filter(j => j.track === 'service').length};
  }).sort((a, b) => b.open - a.open || a.name.localeCompare(b.name))};
}
async function file(name, group){
  if (name === 'meta'){ const {updated} = await jobsFile(); return {updated, version: updated, parts: 1, jobs: (await jobsFile()).jobs.length, match_note: 'Calculated without AI'} }
  if (name === 'market') return market(group);
  if (name === 'companies') return companies();
  if (name === 'contacts') return {contacts: [], people: []};
  if (name === 'settings') return {searches: []};
  throw new Error(`Unknown file ${name}`);
}

// ---------- What the pages ask the server for ----------
/** What a page may ask by itself gets a quiet answer. Everything else was a click, and opens the login window. */
const QUIET = {intelligence: {step: null}, scan: {can: true, busy: false, runs: []}, llm: {ok: false, error: 'Available after login'}, models: [], notify: {addresses: [], sent: []}, growth: {steps: []}, market: {points: []}, 'by-claude': {free: null}};
async function api(path, body){
  if (path === 'careers' && !body){
    const own = (await all()).filter(j => j.id.startsWith('careers-') && j.company), known = new Map((await jobsFile()).companies.map(c => [c.key, c]));
    return {board: own.length, companies: count(own, j => j.company).map(([name, jobs]) => ({key: name.toLowerCase(), name, jobs, online: jobs, state: 'read', listed: jobs, system: 'website', site: known.get(name.toLowerCase())?.site || '', towns: []}))};
  }
  if (path === 'sources' && !body){ const jobs = await all(), of = id => jobs.filter(j => j.id.startsWith(id + '-')).length; return Object.fromEntries(Object.keys(SOURCES).map(id => [id, {board: of(id), online: of(id), left: [], unread: 0}])) }
  if (!body && Object.hasOwn(QUIET, path)) return structuredClone(QUIET[path]);
  if (path === 'contacts' && !body?.referrals) return {people: [], searched: true, company: null};
  gate(path);
  throw new Error('Available after login.');
}
const DRAFTS = 'jobx-drafts', drafts = {of: async job => { const kept = read(DRAFTS) || {}; return {...kept[''], ...kept[job]} }, keep: async (job, kind, content) => { const kept = read(DRAFTS) || {}; write(DRAFTS, {...kept, [job]: {...kept[job], [kind]: content}}) }};
const locked = what => async () => { gate(what); throw new Error('Available after login.') };
const none = {get: async () => null};

// ---------- What is shown but can't be changed ----------
/** The Sources page lists what the private version reads. */
const source = (name, url, about) => ({name, url, about, type: 'page', connected: true});
const SOURCES = {test: {...source('Test', '', ''), removed: true}, careers: source('Company Career Pages', '', 'The own career pages of more than 900 employers.'), arbeitsagentur: source('Arbeitsagentur', 'https://www.arbeitsagentur.de/jobsuche/', 'Student jobs and internships.'), sidejobs: source('Side Jobs Koblenz', 'https://www.arbeitsagentur.de/jobsuche/', 'Mini-jobs, warehouses, shops and hotels within 20 km. Read from the Arbeitsagentur.'),
  arbeitnow: source('Arbeitnow', 'https://www.arbeitnow.com/', 'Jobs in Germany, many of them remote.')};
if (location.pathname.startsWith('/manage')){ const set = read('jobx-settings') || {}; write('jobx-settings', {...set, active: true, searches: [{on: true, words: 'Werkstudent', kind: 'any', remote: false, place: 'Koblenz', radius: 25}, {on: true, words: 'Praktikum', kind: 'any', remote: false, place: 'Koblenz', radius: 25}], details: SOURCES, sources: Object.fromEntries(Object.keys(SOURCES).map(id => [id, id !== 'test']))}) }
const LOCKED = {scanning: ['Scanning', 'settings'], sources: ['Sources', 'source'], llm: ['Models', 'settings'], notifications: ['Notifications', 'settings']};
function lockPage(){
  document.getElementById('logout')?.replaceWith(Object.assign(make('button', {type: 'button', className: 'quiet'}, 'Log In'), {onclick: () => gate()}));
  for (const [id, [name, what]] of Object.entries(LOCKED)){
    const part = document.getElementById(id);
    if (!part || part.tagName !== 'SECTION' || !document.getElementById('matching')) continue;
    part.classList.add('locked');
    const note = make('div', {className: 'locknote'}, make('span', {}, make('b', {}, `${name}: View Only`), 'These are example settings. Changes require access to the private version.'), make('button', {type: 'button'}, 'Log In'));
    part.prepend(note);
    // Opening and closing things stays possible, changing them does not.
    for (const type of ['click', 'keydown', 'pointerdown', 'mousedown', 'beforeinput', 'dragstart']) part.addEventListener(type, event => {
      const field = event.target.closest('input,select,textarea,button,[contenteditable],[role=switch],[role=radio],[draggable=true]');
      if (!field || (type === 'keydown' && !['Enter', ' ', 'ArrowDown', 'ArrowUp', 'Delete', 'Backspace'].includes(event.key)) || field.closest('summary')) return;
      event.preventDefault(); event.stopImmediatePropagation();
      if (type === 'click' || type === 'keydown') gate(what);
    }, true);
  }
}
/** Shown on the board until there is a profile. */
function invite(){
  const place = document.getElementById('matches'), {profile} = read('jobx-settings') || {};
  if (!place || read('jobx-home') || profile?.skills?.length || profile?.languages?.length) return;
  place.before(make('div', {className: 'locknote', id: 'invite'}, make('span', {}, make('b', {}, 'Personal Matches'), 'Top Matches follow the home, languages and skills in the profile. Until then, they start from Koblenz with basic German. Everything stays in this browser.'), make('a', {href: '/manage'}, 'Open Profile')));
}
/** A small lock beside what needs the login. */
const mark = e => { if (e && !e.querySelector('.lockmark')){ const s = sign(LOCK); s.setAttribute('class', 'lockmark'); e.append(s) } };
document.addEventListener('DOMContentLoaded', () => { lockPage(); invite(); });
window.jobx = {public: true, gate, mark, api, drafts, file, ready: Promise.resolve(), cached: async () => null, list: all, texts: async () => {}, text: async () => ({sections: null}), one: async id => (await all()).find(j => j.id === id) || null,
  recall: none.get, remember: () => {}, outreach: {wrote: async () => {}, change: locked('contacts'), remove: locked('contacts')}, extension: {state: async () => ({keys: [], files: []}), create: locked('extension'), remove: locked('extension'), files: async () => {}}};
})();
