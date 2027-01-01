// The public version of sync.js. It offers the pages the same functions as the private one, but reads one file with jobs, ranks them in this browser and stores everything here.
// What needs the private server opens the login window instead.
(() => {
const {board, github, linkedin, email} = window.JOBX_PUBLIC, root = document.documentElement, KOBLENZ = {lat: 50.3569, lon: 7.589};
root.classList.add('online', 'public');
const read = key => { try { return JSON.parse(localStorage.getItem(key)) } catch { return null } }, write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* full or blocked: the page still works */ } };
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(Boolean)); return e };
const sign = d => { const box = document.createElement('span'); box.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`; return box.firstChild };
const LOCK = 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3';

document.head.append(make('style', {textContent: `
.public footer .me{padding-right:72px}.legal{display:flex;gap:20px;padding-top:24px;padding-bottom:36px;font-size:14px}.legal a{color:light-dark(#525a66,#a9b1be);text-decoration:none}.legal a:hover{text-decoration:underline}
.locking .foot .auto{visibility:hidden}
#gate{position:fixed;outline:0;width:min(400px,calc(100vw - 32px));max-height:calc(100dvh - 32px);margin:auto;overflow:auto;border:0}
#gate::backdrop{background:light-dark(#10182a59,#000000a6);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px)}
.gate{box-sizing:border-box;padding:28px 26px 22px;border-radius:16px;background:light-dark(#fff,#1c1f26);color:light-dark(#0c0f14,#f0f2f6);font:inherit;text-align:center;box-shadow:0 24px 80px #0007}
.gate svg{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.gate>svg{width:48px;height:48px;padding:12px;border-radius:14px;background:light-dark(#dfe9ff,#1d3157);color:light-dark(#12439f,#b3ccff)}
.gate h2{display:block;margin:14px 0 4px;font-size:22px;line-height:1.2}.gate p{margin:0;color:light-dark(#525a66,#a9b1be);text-wrap:balance}
.gate .main{display:flex;align-items:center;justify-content:center;min-height:46px;margin-top:20px;border-radius:9px;background:light-dark(#1c5bd9,#6d9eff);color:light-dark(#fff,#0c1220);font-weight:700;text-decoration:none}.gate .main:hover{background:light-dark(#0f49bb,#8fb5ff)}
.gate .ask{margin-top:20px;padding-top:14px;border-top:1px solid light-dark(#cdd2da,#363c47)}.gate .ask p{font-size:14px}
.gate .ways{display:flex;justify-content:center;gap:10px;margin-top:10px}.gate .ways a{display:grid;justify-items:center;gap:5px;min-width:76px;padding:10px 6px 8px;border-radius:10px;color:inherit;font-size:13px;text-decoration:none}.gate .ways svg{width:22px;height:22px}.gate .ways a:hover{background:light-dark(#eef2fa,#272c36);color:light-dark(#1c5bd9,#6d9eff)}
.gate .shut{position:absolute;right:12px;top:12px;display:grid;place-items:center;width:40px;min-height:40px;padding:0;border:0;border-radius:50%;background:none;color:light-dark(#525a66,#a9b1be);cursor:pointer}.gate .shut svg{width:20px;height:20px}.gate .shut:hover{background:light-dark(#e9ecf1,#2a2f39);color:inherit}
.locknote{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;margin:0 0 16px;padding:13px 16px;border:1px solid light-dark(#cdd2da,#363c47);border-radius:12px;background:light-dark(#fff,#1c1f26);color:inherit}
.locknote>svg{flex:none;width:38px;height:38px;padding:9px;border-radius:10px;background:light-dark(#dfe9ff,#1d3157);color:light-dark(#12439f,#b3ccff);fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#invite{margin:14px 0 0}.locknote>span{flex:1 1 200px;color:light-dark(#525a66,#a9b1be)}.locknote b{display:block;color:light-dark(#0c0f14,#f0f2f6)}.locknote :is(button,a){display:inline-flex;align-items:center;min-height:42px;padding:0 18px;border:0;text-decoration:none;border-radius:9px;background:light-dark(#1c5bd9,#6d9eff);color:light-dark(#fff,#0c1220);font:inherit;font-weight:700;cursor:pointer}
@media(max-width:520px){.locknote :is(button,a){flex:1 1 100%;justify-content:center}}
.veiled{position:relative}.veiled>:not(.veil){filter:blur(2.2px);opacity:.85;user-select:none;-webkit-user-select:none}.veil{position:sticky;top:110px;z-index:3;height:0;display:flex;justify-content:center;align-items:flex-start}.veil .gate{width:min(380px,calc(100% - 20px));margin-top:70px;box-shadow:0 18px 60px light-dark(#1b2a4a40,#000a)}
.lockmark{flex:none;width:14px;height:14px;margin-left:6px;vertical-align:-2px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;opacity:.7}
#logout{display:inline-flex!important}.public .offline-only{display:inline!important}.public :is(p,label) .online-only,.public p.online-only{display:none!important}`}));

// ---------- The login window ----------
const TEXT = {
  login: ['Log In', 'Full access to AI matching, application documents and notifications.'],
  intelligence: ['AI-Powered Top Matches', 'Job ads analysed by AI and compared with the profile and CV.'],
  kit: ['Application Documents', 'Tailored CVs, cover letters and messages for each job.'],
  contacts: ['Contacts', 'Recruiters, referrals and follow-up reminders.'],
  ask: ['Assistant', 'Answers to questions about jobs and applications.'],
  translate: ['Translation', 'Job details in English.'],
  clip: ['Add Job', 'Import of jobs by link, text or screenshot.'],
  route: ['Travel Connections', 'Bus and train connections to the interview.'],
  parse: ['CV Import', 'Profile data extracted from a CV.'],
  source: ['Manage Sources', 'Log in to add or edit sources.'],
  settings: ['Save Changes', 'Log in to save changes.'],
  llm: ['AI Models', 'Log in to view and configure the models.'],
  extension: ['Access Key', 'Log in to create an access key.']
};
const SAME = {screenshot: 'clip', growth: 'intelligence', market: 'intelligence', connect: 'source', careers: 'source', 'by-claude': 'kit'};
const CONTACT = [['GitHub', github, 'M8 7l-5 5 5 5M16 7l5 5-5 5M13.500 5l-3 14'], ['Email', `mailto:${email}`, 'M3 6h18v13H3zM3 7l9 7 9-7'], ['LinkedIn', linkedin, 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.500 3.500-7 8-7s8 2.500 8 7']];
/** What the login window and a locked page have in common. */
function inside(what){
  const [title, text] = TEXT[what] || TEXT[SAME[what]] || TEXT.settings;
  return [sign(LOCK), make('h2', {}, title), make('p', {}, text), make('a', {href: `${board}/login?to=${encodeURIComponent(location.pathname)}`, className: 'main'}, 'Log In'),
    make('div', {className: 'ask'}, make('p', {}, 'Request access'), make('div', {className: 'ways'}, ...CONTACT.map(([name, href, path]) => make('a', {href, title: name, ...(!href.startsWith('mailto') && {target: '_blank', rel: 'noopener'})}, sign(path), make('span', {}, name)))))];
}
let gateBox;
function gate(what = 'login'){
  gateBox ||= document.body.appendChild(make('dialog', {id: 'gate', className: 'gate'}));
  const close = make('button', {type: 'button', className: 'shut', ariaLabel: 'Close'}, sign('M6 6l12 12M18 6L6 18'));
  close.addEventListener('click', () => gateBox.close());
  gateBox.replaceChildren(close, ...inside(what));
  gateBox.setAttribute('aria-label', gateBox.querySelector('h2').textContent);
  gateBox.tabIndex = -1;
  if (!gateBox.open) gateBox.showModal();
  gateBox.focus();
}
/** A line with a lock and the way to the login. */
function note(what, title, text){
  const enter = make('button', {type: 'button'}, 'Log In');
  enter.addEventListener('click', () => gate(what));
  return make('div', {className: 'locknote'}, sign(LOCK), make('span', {}, make('b', {}, title), text), enter);
}
document.addEventListener('click', event => { if (event.target === gateBox) gateBox.close() });

// ---------- Jobs: one file, ranked here ----------
let feed = null, ranked = null, rankedFor = '';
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
  const off = new Set(read(OFF) || []), from = job => SOURCES.find(id => job.id.startsWith(id + '-'));
  return jobs.filter(job => set.sources?.[from(job)] !== false && !off.has((job.company || '').toLowerCase())).map(job => {
    const at = job.lat != null ? job : job.near && {lat: job.near[0], lon: job.near[1]}, far = job.remote || !at ? null : km(home, at), {facts} = job;
    // The train times in the ranking start in Koblenz. From another home the distance decides.
    const r = rank({...facts, title: job.title, company: job.company, source_id: job.source, ad_key: job.id, first_seen: job.first_seen, km: far, near: job.exact ? null : 'town', ...(near && {town: job.place, city: job.city})}, me);
    return {...job, gone: null, twins: [], judge: null, passed: false, company_id: null, sections: null, km: far == null ? null : Math.round(far), fits: r.shown, match: {score: r.score, verdict: r.verdict, good: r.good, bad: r.bad, sunk: r.sunk, unknown: r.unknown}};
  }).sort((a, b) => b.match.score - a.match.score);
}
const OFF = 'jobx-companies-off'; // companies that were switched off on the Sources page
const all = () => {
  const now = ['jobx-settings', 'jobx-home', OFF].map(key => localStorage.getItem(key)).join();
  if (!ranked || rankedFor !== now){ rankedFor = now; ranked = rankedJobs().catch(error => { ranked = null; throw error }) }
  return ranked;
};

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
  if (name === 'meta'){ const {updated} = await jobsFile(); return {updated, version: updated, parts: 1, jobs: (await jobsFile()).jobs.length, match_note: 'Ranked without AI'} }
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
    const {jobs: every} = await jobsFile(), off = new Set(read(OFF) || []), own = every.filter(j => j.id.startsWith('careers-') && j.company), known = new Map((await jobsFile()).companies.map(c => [c.key, c]));
    return {board: own.length, companies: count(own, j => j.company).map(([name, jobs]) => ({key: name.toLowerCase(), name, jobs, online: jobs, state: off.has(name.toLowerCase()) ? 'off' : 'read', listed: jobs, system: 'website', site: known.get(name.toLowerCase())?.site || '', towns: []}))};
  }
  if (path === 'sources' && !body){ const {jobs} = await jobsFile(), of = id => jobs.filter(j => j.id.startsWith(id + '-')).length; return Object.fromEntries(SOURCES.map(id => [id, {board: of(id), online: of(id), left: [], unread: 0}])) }
  if (!body && Object.hasOwn(QUIET, path)) return structuredClone(QUIET[path]);
  if (path === 'careers' && body.key && Object.keys(body).join() === 'key,read'){ const off = new Set(read(OFF) || []); if (body.read) off.delete(body.key); else off.add(body.key); write(OFF, [...off]); return {} }
  if (path === 'contacts' && !body?.referrals) return {people: [], searched: true, company: null};
  gate(path);
  throw new Error('Available after login.');
}
const DRAFTS = 'jobx-drafts', drafts = {of: async job => { const kept = read(DRAFTS) || {}; return {...kept[''], ...kept[job]} }, keep: async (job, kind, content) => { const kept = read(DRAFTS) || {}; write(DRAFTS, {...kept, [job]: {...kept[job], [kind]: content}}) }};
const locked = what => async () => { gate(what); throw new Error('Available after login.') };
const none = {get: async () => null};

// ---------- What is shown but can't be changed ----------
/** The ids of sources.js. A job's own id starts with that of its source. */
const SOURCES = ['careers', 'arbeitsagentur', 'sidejobs', 'arbeitnow'];
if (location.pathname.startsWith('/manage')){ const set = read('jobx-settings') || {}; write('jobx-settings', {...set, active: true, searches: [{on: true, words: 'Werkstudent', kind: 'any', remote: false, place: 'Koblenz', radius: 25}, {on: true, words: 'Praktikum', kind: 'any', remote: false, place: 'Koblenz', radius: 25}], details: {}, sources: Object.fromEntries(SOURCES.map(id => [id, set.sources?.[id] !== false]))}) }
const LOCKED = {scanning: 'settings', sources: 'source', notifications: 'settings'};
const OPENS = /^(?:Edit|Done|Close|Cancel|Preview|Editing)\b/, SWITCHES = '#connected .switch,#firms .switch,#firmsoff .switch';
/** Everything can be opened and tried. Saving leads to the login. Sources can be switched off, which hides their jobs in this browser. */
function lockSaving(part, what){
  const before = new WeakMap(), stop = event => { event.preventDefault(); event.stopImmediatePropagation() }, free = e => e.type === 'search' || e.matches(SWITCHES);
  const on = (type, run) => part.addEventListener(type, run, true);
  for (const type of ['pointerover', 'pointerdown', 'focusin']) on(type, ({target: e}) => { if (e.matches('input,select,textarea') && !before.has(e)) before.set(e, e.value) });
  part.classList.add('locking');
  on('input', event => { if (!free(event.target)) event.stopImmediatePropagation() });
  on('change', event => { const e = event.target; if (free(e)) return; stop(event); if (before.has(e)) e.value = before.get(e); gate(what) });
  on('submit', event => { stop(event); gate(what) });
  on('click', event => {
    const e = event.target.closest('button,input[type=checkbox],input[type=radio],[role=radio]');
    if (!e || free(e) || e.type === 'submit' || e.closest('.locknote') || OPENS.test(e.textContent.trim())) return;
    stop(event); gate(what);
  });
}
function lockPage(){
  document.getElementById('logout')?.replaceWith(Object.assign(make('button', {type: 'button', className: 'quiet'}, 'Log In'), {onclick: () => gate()}));
  if (!document.getElementById('matching')) return; // the rest is on the Manage page
  for (const [id, what] of Object.entries(LOCKED)) lockSaving(document.getElementById(id), what);
  document.getElementById('sources').prepend(note('source', 'Please log in to add new sources.'));
  const models = document.getElementById('llm');
  models.classList.add('veiled');
  for (const e of models.children) e.inert = true;
  models.prepend(make('div', {className: 'veil'}, make('div', {className: 'gate'}, ...inside('llm'))));
}
/** Shown on the board until there is a profile. */
function invite(){
  const place = document.getElementById('matches'), {profile} = read('jobx-settings') || {};
  if (!place || read('jobx-home') || profile?.skills?.length || profile?.languages?.length) return;
  place.before(make('div', {className: 'locknote', id: 'invite'}, sign('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.500 3.500-7 8-7s8 2.500 8 7'), make('span', {}, make('b', {}, 'Complete the Profile'), 'Add location, languages and skills to refine the results.'), make('a', {href: '/manage'}, 'Open Profile')));
}
/** A small lock beside what needs the login. */
const mark = e => { if (e && !e.querySelector('.lockmark')){ const s = sign(LOCK); s.setAttribute('class', 'lockmark'); e.append(s) } };
/** The legal notice has to be one click away on every page. */
function legal(){
  const links = ['Legal Notice', 'Privacy'].map((name, i) => make('a', {href: i ? '/legal#privacy' : '/legal'}, name)), row = document.querySelector('footer .me');
  if (row) row.append(...links); else document.querySelector('main').after(make('footer', {className: 'wrap legal'}, ...links));
}
document.addEventListener('DOMContentLoaded', () => { lockPage(); invite(); legal(); });
window.jobx = {public: true, without: ['data', 'backup'], gate, note, mark, api, drafts, file, ready: Promise.resolve(), cached: async () => null, list: all, texts: async () => {}, text: async () => ({sections: null}), one: async id => (await all()).find(j => j.id === id) || null,
  recall: none.get, remember: () => {}, outreach: {wrote: async () => {}, change: locked('contacts'), remove: locked('contacts')}, extension: {state: async () => ({keys: [], files: []}), create: locked('extension'), remove: locked('extension'), files: async () => {}}};
})();
