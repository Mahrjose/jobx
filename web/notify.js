// The notifications: which there are, their start values, and how each email looks.
// The page and the Worker that sends use the same file, so a preview is exactly what arrives.
export const FROM = 'notify@jobs.meherabhosen.com', SITE = 'https://jobs.meherabhosen.com';

const LIMITS = [1, 2, 3, 5, 8].map(n => [n, `${n} Message${n > 1 ? 's' : ''} / Day`]).concat([[0, 'No Limit']]);
const EVERY = [['now', 'Right Away'], ...[8, 12, 19].map(h => [String(h), `Daily, ${h}:00`]), ['mon', 'Weekly, Monday 8:00']];
const JOB_PARTS = [['label', 'Label'], ['facts', 'Place, Hours and Pay'], ['why', 'Why It Fits'], ['careful', 'Check First'], ['ad', 'Link to the Ad']];
const board = ['Open on jobx', ''];

const days = n => n === 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`;
export const named = title => String(title).replace(/\s*[([]?\s*\b(?:[mwdfxi]\s*[/|]\s*){2}[mwdfxi*]\b\s*[)\]]?/gi, ' ').replace(/\s+/g, ' ').trim() || title;
/** "2 January" from "2027-01-02", or "Friday, 10:30" from "2027-01-02T10:30" with form "time". */
function when(text, form){
  const [day, clock] = String(text || '').split('T'), date = new Date(day + 'T12:00:00Z');
  if (isNaN(date)) return '';
  const say = o => date.toLocaleDateString('en-GB', {timeZone: 'UTC', ...o});
  return form === 'time' ? `${say({weekday: 'long', day: 'numeric', month: 'long'})}, ${clock}` : say({day: 'numeric', month: 'long'});
}
const range = (min, max) => min == null ? max : max == null || +max === +min ? min : `${+min}–${+max}`;
const euro = n => String(Math.round(n * 100) / 100).replace(/(\.\d)$/, '$10');
const pay = j => j.pay_min == null ? '' : `${euro(j.pay_min)}${j.pay_max > j.pay_min ? '–' + euro(j.pay_max) : ''} €${j.pay_unit ? ' / ' + j.pay_unit : ''}`;
const place = j => j.remote ? 'Remote' : [[j.place, j.city && j.city !== j.place && `near ${j.city}`].filter(Boolean).join(', '), j.km != null && `${Math.round(j.km)} km`].filter(Boolean).join(' · ');
const facts = j => [place(j), range(j.hours_min, j.hours_max) && `${range(j.hours_min, j.hours_max)} h / week`, pay(j), j.days != null && `Posted ${days(j.days)}`].filter(Boolean).join(' · ');
const LABELS = {first: 'Apply First', good: 'Worth Applying'};
const link = j => j.id ? `/job/${encodeURIComponent(j.id)}` : '';
const jobValues = j => ({title: named(j.title), company: j.company || 'Company N/A', city: j.remote ? 'Remote' : j.city || j.place || 'Place N/A', source: j.source || ''});
/** One job as a box. show: which parts. */
const job = (j, show) => ({box: {tag: show.label && LABELS[j.verdict], title: named(j.title), lines: [j.company || 'Company N/A', show.facts && facts(j)].filter(Boolean), notes: [show.why && j.why && ['Why it fits', j.why], show.careful && j.careful && ['Check first', j.careful]].filter(Boolean)}});
const web = url => /^https?:\/\//.test(url || '') ? url : null;
const jobButtons = (j, show) => ({buttons: [['Open on jobx', link(j)], show.ad && web(j.url) && ['Open the Ad', j.url]].filter(Boolean)});

const ONE = {id: 'sample', title: 'Werkstudent Data Engineering (m/w/d)', company: 'Muster Data GmbH', place: 'Koblenz', city: 'Koblenz', km: 3, hours_min: 20, hours_max: 20, pay_min: 16.5, pay_unit: 'hour', days: 0, verdict: 'first', source: 'Stellenwerk', url: 'https://example.com', why: 'Python, SQL and data pipelines are the core of the job.', careful: 'The contract is limited to one year.'};
const TWO = {id: 'sample-2', title: 'Aushilfe Lager am Wochenende', company: 'Beispiel Logistik', place: 'Mülheim-Kärlich', city: 'Koblenz', km: 9, pay_min: 15.2, pay_unit: 'hour', days: 1, verdict: 'good', source: 'Arbeitsagentur', url: 'https://example.com', why: 'Weekend shifts, no experience needed.'};

/** Every kind of message. start: what counts until it is changed. sample: made-up data for the preview. body: the parts of the email. */
export const MAILS = {
  job: {name: 'New Recommended Job', about: 'A new ad that is recommended', start: {on: true, when: 'now', limit: 3, jobs: 'good', group: 'all', together: true},
    fields: [['when', 'When', EVERY], ['limit', 'Limit', LIMITS], ['jobs', 'Jobs', [['good', 'Apply First and Worth Applying'], ['first', 'Apply First Only'], ['every', 'Every New Job']]], ['group', 'Group', [['all', 'All Groups'], ['tech', 'Tech'], ['service', 'Service']]], ['together', 'Several Jobs at Once', [[true, 'One Email Together'], [false, 'One Email Each']]]],
    subject: 'New job: {title}, {company}', heading: 'A new job that fits', text: 'Posted {posted} on {source}.', values: {title: 'Title', company: 'Company', city: 'City', source: 'Source', posted: 'Posted', count: 'Number of Jobs'}, parts: JOB_PARTS,
    fill: d => ({...jobValues(d.jobs[0]), posted: days(d.jobs[0].days ?? 0), count: d.jobs.length}), more: d => d.jobs.length - 1,
    body: (d, show) => d.jobs.flatMap(j => [job(j, show), jobButtons(j, show)]), sample: {jobs: [ONE]}},
  summary: {name: 'Daily Summary', about: 'New jobs, removed ads and open applications', start: {on: true, when: '19', limit: 1},
    fields: [['when', 'When', [7, 8, 12, 18, 19, 20, 21].map(h => [String(h), `Daily, ${h}:00`]).concat([['mon', 'Weekly, Monday 8:00']])]],
    subject: '{new} new jobs, {recommended} recommended', heading: '{date}', text: 'What changed on the board.', values: {new: 'New', recommended: 'Recommended', gone: 'Went Offline', waiting: 'Waiting', date: 'Date'}, parts: [['numbers', 'Numbers'], ['best', 'Best New Jobs'], ['open', 'Open Applications']],
    fill: d => ({new: d.new, recommended: d.recommended, gone: d.gone, waiting: d.waiting, date: when(d.date)}),
    body: (d, show) => [show.numbers && {table: [['New jobs', d.new], ['Recommended', d.recommended], ['Went offline', d.gone]]}, ...show.best ? d.best.map(j => job(j, {label: true, facts: true})) : [], show.open && {table: [['Applications waiting for an answer', d.waiting], ['Interviews ahead', d.interviews]]}, {buttons: [board]}],
    sample: {new: 13, recommended: 2, gone: 2, waiting: 1, interviews: 1, date: '2026-12-30', best: [ONE, TWO]}},
  interview: {name: 'Interview Reminder', about: 'Time, place and notes before an interview', start: {on: true, when: '1-18', limit: 0},
    fields: [['when', 'When', [['2-18', '2 Days Before, 18:00'], ['1-18', '1 Day Before, 18:00'], ['0-8', 'Same Day, 8:00']]]],
    subject: 'Interview on {time}: {company}', heading: 'Interview on {time}', text: '{title} at {company}.', values: {time: 'Time', title: 'Title', company: 'Company', city: 'City'}, parts: [['place', 'Time and Place'], ['notes', 'Notes'], ['asks', 'What the Ad Asks For']],
    fill: d => ({...jobValues(d.job), time: when(d.at, 'time')}),
    body: (d, show) => [show.place && {table: [['Time', when(d.at, 'time')], ['Place', d.address || place(d.job) || 'N/A']]}, show.notes && d.notes && {note: ['Notes', d.notes]}, show.asks && d.asks?.length && {note: ['The ad asks for', d.asks.join(', ')]}, {buttons: [['Open the Application', link(d.job)]]}],
    sample: {at: '2027-01-08T10:30', job: ONE, address: 'Musterstraße 1, Koblenz', notes: 'Ask about the hours in the exam weeks.', asks: ['Python', 'SQL', 'First project with data']}},
  follow: {name: 'Follow-Up Reminder', about: 'No answer for a while after applying', start: {on: true, when: '10', limit: 1},
    fields: [['when', 'When', [7, 10, 14, 21].map(n => [String(n), `After ${n} Days, 9:00`])], ['limit', 'Limit', LIMITS]],
    subject: 'Time to follow up: {company}', heading: 'No answer for {days} days', text: 'A short, friendly question can bring an application back to the top.', values: {title: 'Title', company: 'Company', days: 'Days'}, parts: [['job', 'Job']],
    fill: d => ({...jobValues(d.job), days: d.days}), body: (d, show) => [show.job && {box: {title: named(d.job.title), lines: [d.job.company || 'Company N/A', `Applied on ${when(d.applied)}`], notes: []}}, {buttons: [['Open the Application', link(d.job)]]}],
    sample: {job: ONE, applied: '2026-12-20', days: 10}},
  saved: {name: 'Saved Job Alert', about: 'The deadline is close, or the ad went offline', start: {on: true, when: '3', limit: 2},
    fields: [['when', 'When', [1, 3, 5, 7].map(n => [String(n), `${n} Day${n > 1 ? 's' : ''} Before the Deadline`])], ['limit', 'Limit', LIMITS]],
    subject: '{status}: {title}', heading: '{status}', text: 'This saved job is waiting for a decision.', values: {status: 'Status', title: 'Title', company: 'Company', city: 'City'}, parts: JOB_PARTS,
    fill: d => ({...jobValues(d.job), status: d.gone ? 'The ad went offline' : `Closes on ${when(d.job.until)}`}), body: (d, show) => [job(d.job, show), jobButtons(d.job, {ad: show.ad && !d.gone})],
    sample: {job: {...ONE, until: '2027-01-02', days: 6}}},
  budget: {name: 'AI Budget', about: 'A weekly spending limit is reached', start: {on: true, when: 'now', limit: 0}, fields: [],
    subject: '{limit}', heading: '{limit}', text: '{detail}', values: {limit: 'Limit', detail: 'Details'}, parts: [],
    fill: d => ({limit: d.title, detail: d.detail}), body: () => [{buttons: [['Open Budget', '/manage/llm']]}], sample: {title: 'AI costs passed $2.00 this week', detail: '$2.10 of $3.00 are used. The automatic AI stops at $3.00.'}},
  source: {name: 'Source Problem', about: 'A source can not be read', start: {on: false, when: '8', limit: 1},
    fields: [['when', 'When', EVERY], ['limit', 'Limit', LIMITS]],
    subject: '{problem}', heading: '{problem}', text: 'All other sources are scanned as usual.', values: {problem: 'Problem', source: 'Source'}, parts: [['detail', 'Details']],
    fill: d => ({problem: d.problems[0].title, source: d.problems[0].source || ''}), more: d => d.problems.length - 1, body: (d, show) => [...show.detail ? d.problems.map(p => ({note: [p.title, p.detail]})) : [], {buttons: [['Open Sources', '/manage/sources']]}],
    sample: {problems: [{title: 'Beispiel Jobs can not be read', detail: 'The last two scans failed: the page did not answer.', source: 'Beispiel Jobs'}]}}
};

const known = (list, value) => list.some(([v]) => v === value), line = (v, max) => String(v).replace(/\s+/g, ' ').trim().slice(0, max);
/** The saved settings, with the start values for everything that is missing or not allowed. */
export function notifyOf(saved){
  const s = saved || {}, hour = (v, start) => Number.isInteger(v) && v >= 0 && v < 24 ? v : start;
  return {on: s.on !== false, until: isNaN(Date.parse(s.until)) ? null : s.until, name: line(s.name || 'jobx', 60) || 'jobx', to: Array.isArray(s.to) ? s.to.filter(a => /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(a)).slice(0, 5) : null,
    quiet: {on: s.quiet?.on !== false, from: hour(s.quiet?.from, 22), to: hour(s.quiet?.to, 7)},
    messages: Object.fromEntries(Object.entries(MAILS).map(([key, m]) => { const own = s.messages?.[key] || {}; return [key, {...m.start, on: typeof own.on === 'boolean' ? own.on : m.start.on, ...Object.fromEntries(m.fields.filter(([f, , list]) => known(list, own[f])).map(([f]) => [f, own[f]]))}] })),
    mails: Object.fromEntries(Object.entries(MAILS).map(([key, m]) => { const own = s.mails?.[key] || {}; return [key, {...Object.fromEntries(['subject', 'heading', 'text'].map(f => [f, typeof own[f] === 'string' ? own[f].slice(0, 1000) : m[f]])), hide: Array.isArray(own.hide) ? own.hide.filter(p => known(m.parts, p)) : []}] }))};
}

const esc = text => String(text).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const S = {p: 'margin:0 0 12px', soft: 'color:#5a6473;font-size:14px', box: 'border:1px solid #dde2ea;border-radius:10px;padding:14px 16px;margin:0 0 12px', tag: 'display:inline-block;background:#d9f3e1;color:#0a5a30;border-radius:5px;padding:2px 8px;font-size:13px;margin:0 0 6px',
  main: 'display:inline-block;background:#1c5bd9;color:#ffffff;border:1px solid #1c5bd9;border-radius:8px;padding:10px 18px;font-weight:bold;text-decoration:none;margin:0 8px 8px 0', second: 'display:inline-block;background:#ffffff;color:#1c5bd9;border:1px solid #b9c8e6;border-radius:8px;padding:10px 18px;font-weight:bold;text-decoration:none;margin:0 8px 8px 0'};
const full = url => /^https?:/.test(url) ? url : SITE + url, para = text => esc(text).replace(/\n/g, '<br>');
const html = {
  box: b => `<div style="${S.box}">${b.tag ? `<span style="${S.tag}">${esc(b.tag)}</span>` : ''}<div style="font-weight:bold;font-size:17px">${esc(b.title)}</div>${b.lines.map(l => `<div style="${S.soft}">${esc(l)}</div>`).join('')}${b.notes.map(([k, v]) => `<p style="margin:8px 0 0"><b>${esc(k)}:</b> ${para(v)}</p>`).join('')}</div>`,
  table: rows => `<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 0 14px">${rows.map(([k, v]) => `<tr><td style="padding:8px 0;border-top:1px solid #e6eaf0">${esc(k)}</td><td align="right" style="padding:8px 0;border-top:1px solid #e6eaf0;font-weight:bold">${esc(v)}</td></tr>`).join('')}</table>`,
  note: ([k, v]) => `<p style="${S.p}"><b>${esc(k)}:</b> ${para(v)}</p>`,
  buttons: list => `<div style="margin:0 0 6px">${list.map(([text, url], i) => `<a href="${esc(full(url))}" target="_blank" rel="noopener" style="${i ? S.second : S.main}">${esc(text)}</a>`).join('')}</div>`
};
const plain = {box: b => [b.tag, b.title, ...b.lines, ...b.notes.map(([k, v]) => `${k}: ${v}`)].filter(Boolean).join('\n'), table: rows => rows.map(([k, v]) => `${k}: ${v}`).join('\n'), note: ([k, v]) => `${k}: ${v}`, buttons: list => list.map(([text, url]) => `${text}: ${full(url)}`).join('\n')};
/** One finished email: {subject, html, text}. mail: its subject, heading, text and hidden parts, from notifyOf(). */
export function render(kind, data, mail){
  const m = MAILS[kind], values = m.fill(data), put = text => text.replace(/\{(\w+)\}/g, (all, key) => values[key] ?? all), show = Object.fromEntries(m.parts.map(([p]) => [p, !mail.hide.includes(p)]));
  const more = m.more?.(data) || 0, subject = line(put(mail.subject), 180) + (more ? ` and ${more} more` : ''), heading = put(mail.heading), intro = put(mail.text), blocks = m.body(data, show).filter(Boolean), each = how => blocks.map(b => { const [k] = Object.keys(b); return how[k](b[k]) });
  return {subject: subject || m.name,
    html: `<div style="background:#eef1f6;padding:22px 14px"><div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #dde2ea;border-radius:12px;padding:22px;font:15px/1.55 Arial,Helvetica,sans-serif;color:#141a24">${heading.trim() ? `<h1 style="font-size:20px;line-height:1.3;margin:0 0 6px">${esc(heading)}</h1>` : ''}${intro.trim() ? `<p style="${S.p}">${para(intro)}</p>` : ''}${each(html).join('')}</div><p style="font:12px/1.5 Arial,Helvetica,sans-serif;color:#6b7482;text-align:center;margin:0;padding:14px 0 0">Sent by jobx · <a href="${SITE}/manage/notifications" target="_blank" rel="noopener" style="color:#6b7482">Notification settings</a></p></div>`,
    text: [heading, intro, ...each(plain), `Notification settings: ${SITE}/manage/notifications`].filter(t => t.trim()).join('\n\n')};
}
