// The page Companies of the Insights: who is behind the ads. It gets the list from the database and returns HTML. Everything a company or an ad says goes through esc().
const DAY = 864e5;
const plural = (n, one, many = one + 's') => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`;
const short = date => new Date(date).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'});
const web = url => /^https:\/\//.test(url || '') ? url : '';
const host = url => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return '' } };
const NAMES = {linkedin: 'LinkedIn', xing: 'XING', instagram: 'Instagram', facebook: 'Facebook', youtube: 'YouTube', kununu: 'Kununu', careers: 'Careers Page', news: 'News'};

/** The numbers and the remarkable things. list: what public.companies() returns. Pure, so it can be tested. */
export function overview(everybody, now = Date.now()){
  const list = everybody.filter(c => c.ads); // target employers without an ad are not part of the counts
  const open = list.filter(c => c.open), fresh = list.filter(c => now - new Date(c.since_ad) < 7 * DAY), boards = open.filter(c => c.boards.length > 1), by = (key, from = list) => [...from].filter(c => c[key]).sort((a, b) => b[key] - a[key]);
  const industries = new Map(), facts = [];
  for (const c of open) if (c.profile?.industry){ const i = industries.get(c.profile.industry) || [0, 0]; industries.set(c.profile.industry, [i[0] + 1, i[1] + c.open]) }
  const [top] = by('open', open), staff = by('staff'), old = [...list].filter(c => c.since).sort((a, b) => a.since - b.since), again = open.filter(c => c.ads >= 4 && c.ads / c.titles >= 2).sort((a, b) => b.ads / b.titles - a.ads / a.titles), careers = open.filter(c => c.links?.careers).length, both = open.filter(c => c.tech && c.service);
  if (top) facts.push(['Most open jobs', top, `${plural(top.open, 'open job')} under ${plural(top.titles, 'title')}, in ${plural(top.towns.length, 'town')}${top.towns.length === 12 ? ' or more' : ''}.`]);
  if (again[0]) facts.push(['Repeats the same ads most', again[0], `${plural(again[0].ads, 'ad')} share ${plural(again[0].titles, 'title')}. That can mean many branches, or a job that is hard to fill.`]);
  if (staff[0]) facts.push(['Largest employer', staff[0], `About ${staff[0].staff.toLocaleString('en-GB')} employees, according to its website.`]);
  if (old[0]) facts.push(['Longest in business', old[0], `Since ${old[0].since}, according to its website.`]);
  if (boards[0]) facts.push(['On the most job boards', [...boards].sort((a, b) => b.boards.length - a.boards.length)[0], '']);
  for (const f of facts) if (f[0].startsWith('On the most')) f[2] = `${f[1].boards.join(', ')}. ${plural(boards.length, 'company advertises', 'companies advertise')} on more than one board.`;
  return {all: list.length, open: open.length, since: list.reduce((min, c) => c.since_ad < min ? c.since_ad : min, new Date(now).toISOString()), fresh: fresh.length, boards: boards.length, careers, both: both.length, industries: [...industries].map(([name, [n, jobs]]) => [name, n, jobs]).sort((a, b) => b[1] - a[1]), facts};
}
const SORTS = {jobs: ['Most open jobs', (a, b) => b.open - a.open || b.ads - a.ads], fresh: ['Newest first', (a, b) => new Date(b.since_ad || 0) - new Date(a.since_ad || 0)], name: ['Name', (a, b) => a.name.localeCompare(b.name, 'de')], staff: ['Largest first', (a, b) => (b.staff || 0) - (a.staff || 0)]};
const plain = t => String(t || '').toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '');
/** want: {q, industry, sort, only} */
export function filtered(list, {q = '', industry = '', sort = 'jobs', only = ''} = {}){
  const words = plain(q).split(/\s+/).filter(Boolean);
  return list.filter(c => (!industry || c.profile?.industry === industry) && (only !== 'open' || c.open) && (only !== 'target' || c.target) && (only !== 'tech' || c.tech) && (only !== 'service' || c.service) && (only !== 'boards' || c.boards.length > 1)
    && words.every(w => plain([c.name, c.full_name, c.profile?.industry, c.profile?.what, c.address, c.profile?.offices, c.profile?.stack, c.profile?.target, ...c.towns].join(' ')).includes(w))).sort((SORTS[sort] || SORTS.jobs)[1]);
}

/** Empty here, the page fills it with logo.js. */
const tile = (c, esc) => `<span class="clogo" data-name="${esc(c.name)}" data-logo="${c.logo ? `${esc(c.id)}-${+c.logo}` : ''}"></span>`;
const link = (url, text, esc) => web(url) && `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>`;
/** What opens below a company. */
export function details(c, esc){
  const p = c.profile || {}, search = encodeURIComponent(c.name), rows = [['Website', link(c.site, host(c.site), esc)], ['Address', c.address && esc(c.address)], ['Email', c.email && /^[\w.+-]+@[\w.-]+$/.test(c.email) && `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`], ['Phone', c.phone && esc(c.phone)],
    ['Size', p.size ? esc(p.size) : c.staff && `About ${c.staff.toLocaleString('en-GB')} employees`], ['Founded', c.since], ['Group', p.target && esc(p.target)], ['Offices', p.offices && esc(p.offices)], ['Technologies', p.stack && esc(p.stack)], ['For students', p.students && esc(p.students)], ['Hiring process', p.hiring && esc(p.hiring)], ['Language', p.language && esc(p.language)], ['Registered as', c.full_name && c.full_name !== c.name && esc(c.full_name)], ['Job boards', esc(c.boards.join(', '))], ['Towns', esc(c.towns.join(', '))],
    ['Ads so far', c.ads > 0 && `${plural(c.ads, 'ad')} with ${plural(c.titles, 'title')} since ${short(c.since_ad)}${c.open ? '' : `, none open. The last one was seen on ${short(c.last_ad)}`}`],
    ['Links', Object.entries(c.links || {}).filter(([k]) => NAMES[k]).map(([k, url]) => link(url, NAMES[k], esc)).filter(Boolean).join(' · ')],
    ['Employer reviews', [link(c.links?.kununu || `https://www.kununu.com/de/search?q=${search}`, 'Kununu', esc), link(`https://www.glassdoor.de/Search/results.htm?keyword=${search}`, 'Glassdoor', esc), link(`https://www.google.com/maps/search/${encodeURIComponent([c.name, c.address].filter(Boolean).join(' '))}`, 'Google Maps', esc)].join(' · ')]].filter(r => r[1]);
  const lines = (name, list, look = '') => list?.length ? `<h4>${name}</h4><ul class="${look}">${list.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
  return `${lines('Worth Knowing', p.facts)}${lines('To Consider', p.careful, 'care')}${c.news?.length ? `<h4>Latest Headlines</h4><ul>${c.news.map(n => `<li>${link(n.url, n.title, esc) || esc(n.title)}${n.date ? ` <small>${short(n.date)}</small>` : ''}</li>`).join('')}</ul>` : ''}
    <dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    ${c.open ? `<p class="cjobs"><a href="/?q=${search}">Show Open Jobs</a></p>` : ''}<p class="legend">${c.checked_at ? `Read from the website of the company on ${short(c.checked_at)}.` : 'The website has not been read yet.'}${c.site ? '' : ' No website was found.'}</p>`;
}
const row = (c, esc) => `<details class="company" data-company="${esc(c.id)}"><summary>${tile(c, esc)}<span class="cname"><b>${esc(c.name)}</b><small>${esc(c.profile?.what || c.says || host(c.site) || c.towns.slice(0, 3).join(', '))}</small></span>
  <span class="cnums">${c.open ? `<b>${c.open}</b><small>open</small>` : `<b>–</b><small>${c.ads ? `${plural(c.ads, 'ad')} before` : 'no ads yet'}</small>`}</span></summary><div class="cbody"></div></details>`;

/** Everything on the page. how: {esc, card, stats, bars} of the Insights page. want: what is searched, and how many are shown. */
export function companiesPage({companies: list, waiting}, want, {esc, card, stats, bars}){
  const o = overview(list), found = filtered(list, want), shown = found.slice(0, want.most), described = list.filter(c => c.profile && c.ads).length;
  const option = (value, text, now) => `<option value="${esc(value)}"${value === now ? ' selected' : ''}>${esc(text)}</option>`;
  return stats([['Companies', o.all, `${o.open} with open jobs`], Date.now() - new Date(o.since) > 9 * DAY ? ['New this week', o.fresh, 'first ad in 7 days'] : ['New this week', '–', `counting since ${short(o.since)}`], ['On several boards', o.boards, 'with open jobs'], ['Own careers page', o.careers, `of ${o.open} hiring`]]) + '<div class="grid">' +
    (o.facts.length ? card('amber', 'star', 'Worth Knowing', 'From the ads and the websites of the companies', `<ul class="cfacts">${o.facts.map(([what, c, text]) => `<li>${tile(c, esc)}<div><small>${what}</small><b>${esc(c.name)}</b><span>${esc(text)}</span></div></li>`).join('')}</ul>`) : '') +
    (o.industries.length ? card('violet', 'field', 'Industries', `Companies with open jobs, by industry${described < o.all ? `. ${described} of ${o.all} are classified` : ''}`, bars(o.industries.slice(0, 12).map(([name, n]) => [name, n, name === want.industry || !want.industry]))) : '') +
    card('blue', 'search', 'All Companies', waiting ? `${plural(waiting, 'company', 'companies')} still to be read` : 'Checked automatically. New companies are added within 6 hours',
      `<form class="cfind" role="search"><label>Search<input type="search" name="q" value="${esc(want.q || '')}" autocomplete="off"></label><label>Industry<select name="industry">${option('', 'All', want.industry)}${o.industries.map(([name]) => option(name, name, want.industry)).join('')}</select></label>
        <label>Show<select name="only">${[['', 'All'], ['target', 'Target employers'], ['open', 'Hiring now'], ['tech', 'Tech jobs'], ['service', 'Service jobs'], ['boards', 'On several boards']].map(([v, t]) => option(v, t, want.only || '')).join('')}</select></label><label>Sort by<select name="sort">${Object.entries(SORTS).map(([v, [t]]) => option(v, t, want.sort || 'jobs')).join('')}</select></label></form>
      <p class="legend" role="status">${plural(found.length, 'company', 'companies')}</p><div class="clist">${shown.map(c => row(c, esc)).join('') || '<p class="empty">No company matches this search.</p>'}</div>${found.length > shown.length ? `<button type="button" id="cmore">Show ${Math.min(40, found.length - shown.length)} More</button>` : ''}`, true) + '</div>';
}

// ---- Growth Plan ----
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
/** What a better level of German, a licence or a skill would change. blocks: [reason, jobs, jobs for which it is the only one]. Only counted numbers. */
export function growthOf(m, profile = {}, has = () => false){
  const only = name => (m.blocks || []).find(b => b[0] === name)?.[2] || 0, all = name => (m.blocks || []).find(b => b[0] === name)?.[1] || 0, now = LEVELS.indexOf((profile.languages || []).find(l => /german|deutsch/i.test(l.name))?.level || ''), german = [];
  let sum = 0;
  for (const [i, level] of LEVELS.entries()) if (i > now){ const n = only(`German ${level} required`); sum += n; if (n) german.push([level, sum]) }
  return {now: now < 0 ? null : LEVELS[now], german, blocked: LEVELS.reduce((n, l) => n + all(`German ${l} required`), 0), licence: profile.licence ? 0 : only('Driving licence required'), open: m.fine, board: m.board, skills: (m.skills || []).filter(([name]) => !has(name, profile.skills)).slice(0, 5).map(([name, n]) => [name, n])};
}
/** The card on the page Applications. advice: {steps: [{title, why, first}], at} from the Career Coach, or null. */
export function growthCard(g, advice, writing, {esc, card, bars}){
  if (!g) return '';
  const last = g.german.at(-1), parts = [];
  if (last) parts.push(`<h3>Jobs Opened by German Level</h3>${bars([[`Today${g.now ? ` (${g.now})` : ''}`, g.open], ...g.german.map(([level, n]) => [level, g.open + n, true])])}<p class="legend">Jobs without a deal-breaker, if only the level of German changes.</p>`);
  if (g.skills.length) parts.push(`<h3>Requested Skills, Not in the Profile</h3>${bars(g.skills.map(([name, n]) => [name[0].toUpperCase() + name.slice(1), n]))}`);
  const steps = advice?.steps?.length ? `<ol class="growth">${advice.steps.map(s => `<li><b>${esc(s.title)}</b><span>${esc(s.why)}</span><small>First step: ${esc(s.first)}</small></li>`).join('')}</ol><p class="legend">Written by the Career Coach on ${short(advice.at)} from these numbers, the profile and the applications. Renewed every week.</p>` : writing ? '<p role="status"><span class="waiting"><i class="ring" aria-hidden="true"></i>Writing the plan</span></p>' : '';
  return card('green', 'chart', 'Growth Plan', 'What would open the most additional jobs', `<div class="gplan">${steps ? `<div>${steps}</div>` : ''}${parts.length ? `<div>${parts.join('')}</div>` : ''}</div>`, true);
}
