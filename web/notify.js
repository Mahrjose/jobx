// The notifications: which there are, their start values, and how each email looks.
// The page and the Worker that sends use the same file, so a preview is exactly what arrives.
export const SENDER = 'jobx', FROM = 'notify@jobs.meherabhosen.com', SITE = 'https://jobs.meherabhosen.com';

const LIMITS = [1, 2, 3, 5, 8].map(n => [n, `${n} Message${n > 1 ? 's' : ''} / Day`]).concat([[0, 'Unlimited']]);
const EVERY = [['now', 'Immediately'], ...[8, 12, 19].map(h => [String(h), `Daily at ${h}:00`]), ['mon', 'Mondays at 8:00']];
const JOB_PARTS = [['label', 'Recommendation'], ['facts', 'Location, Hours and Pay'], ['why', 'Why It Fits'], ['careful', 'Points to Check'], ['ad', 'Link to the Ad']];
const board = ['Open jobx', ''];

const days = n => n === 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`;
export const named = title => String(title).replace(/\*{2,}/g, ' ').replace(/\s*[([]?\s*\b(?:[mwdfxi]\s*[/|]\s*){2}(?:[mwdfxi*]\b|div\b\.?)(?:\s*[/|]\s*(?:-|[a-z]{1,3}\b\.?))*\s*[)\]]?/gi, ' ').replace(/\s+/g, ' ').trim() || title;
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
const LABELS = {first: 'Best Match', good: 'Good Match'};
const link = j => j.id ? `/job/${encodeURIComponent(j.id)}` : '';
const jobValues = j => ({title: named(j.title), company: j.company || 'Company N/A', city: j.remote ? 'Remote' : j.city || j.place || 'Place N/A', source: j.source || ''});
/** One job as a box. show: which parts. */
const job = (j, show) => ({box: {tag: show.label && LABELS[j.verdict], title: named(j.title), lines: [j.company || 'Company N/A', show.facts && facts(j)].filter(Boolean), notes: [show.why && j.why && ['Why it fits', j.why], show.careful && j.careful && ['Points to check', j.careful]].filter(Boolean)}});
const web = url => /^https?:\/\//.test(url || '') ? url : null;
const jobButtons = (j, show) => ({buttons: [['View on jobx', link(j)], show.ad && web(j.url) && ['View Original Ad', j.url]].filter(Boolean)});

const ONE = {id: 'sample', title: 'Werkstudent Data Engineering (m/w/d)', company: 'Muster Data GmbH', place: 'Koblenz', city: 'Koblenz', km: 3, hours_min: 20, hours_max: 20, pay_min: 16.5, pay_unit: 'hour', days: 0, verdict: 'first', source: 'Stellenwerk', url: 'https://example.com', why: 'Python, SQL and data pipelines are the core of the job.', careful: 'The contract is limited to one year.'};
const TWO = {id: 'sample-2', title: 'Aushilfe Lager am Wochenende', company: 'Beispiel Logistik', place: 'Mülheim-Kärlich', city: 'Koblenz', km: 9, pay_min: 15.2, pay_unit: 'hour', days: 1, verdict: 'good', source: 'Arbeitsagentur', url: 'https://example.com', why: 'Weekend shifts, no experience needed.'};

/** The watcher names its alarms for GitHub. In an email they read like this. */
const spoken = title => title.replace(/^AI costs passed (\S+) this week$/, 'AI spending has reached $1 this week').replace(/^The automatic AI is off for this week$/, 'Automatic AI features are paused until Monday').replace(/^All AI is off for this week$/, 'All AI features are paused until Monday').replace(/ can not be (?:read|collected)$/, ' can no longer be scanned').replace(/\bcan not\b/g, 'cannot');
/** Texts that were the start values once. Whoever still has them saved gets the new ones. */
const WAS = new Set(['New job: {title}, {company}', 'A new job that fits', '{date}', 'What changed on the board.', 'Interview on {time}: {company}', 'Interview on {time}', '{title} at {company}.', 'Time to follow up: {company}', 'No answer for {days} days', 'A short, friendly question can bring an application back to the top.', 'This saved job is waiting for a decision.', 'All other sources are scanned as usual.', 'All other sources are unaffected.', 'Summary for {date}', 'Board activity and application status at a glance.']);

/** Every kind of message. start: what counts until it is changed. sample: made-up data for the preview. body: the parts of the email. */
export const MAILS = {
  job: {name: 'Job Recommendations', about: 'New jobs that closely match the profile', start: {on: true, when: 'now', limit: 3, jobs: 'good', group: 'all', together: true},
    fields: [['when', 'Delivery', EVERY], ['limit', 'Daily Limit', LIMITS], ['jobs', 'Selection', [['good', 'Best and Good Matches'], ['first', 'Best Matches Only'], ['every', 'All New Jobs']]], ['group', 'Job Group', [['all', 'All Groups'], ['tech', 'Tech'], ['service', 'Service']]], ['together', 'Multiple Jobs', [[true, 'Combined in One Email'], [false, 'Separate Emails']]]],
    subject: 'New job match: {title} at {company}', heading: 'New Job Match', text: 'Posted {posted} on {source}.', values: {title: 'Title', company: 'Company', city: 'City', source: 'Source', posted: 'Posting Date', count: 'Number of Jobs'}, parts: JOB_PARTS,
    fill: d => ({...jobValues(d.jobs[0]), posted: days(d.jobs[0].days ?? 0), count: d.jobs.length}), more: d => d.jobs.length - 1,
    body: (d, show) => d.jobs.flatMap(j => [job(j, show), jobButtons(j, show)]), sample: {jobs: [ONE]}},
  summary: {name: 'Daily Digest', about: 'New jobs, deadlines, interviews and application status in one email', start: {on: true, when: '19', limit: 1},
    fields: [['when', 'Delivery', [7, 8, 12, 18, 19, 20, 21].map(h => [String(h), `Daily at ${h}:00`]).concat([['mon', 'Mondays at 8:00']])]],
    subject: '{new} new jobs, {recommended} recommended', heading: 'Daily Digest, {date}', text: 'New jobs, upcoming dates and application status.', values: {new: 'New', recommended: 'Recommended', gone: 'Expired', waiting: 'Awaiting Response', date: 'Date'}, parts: [['numbers', 'Numbers'], ['best', 'Recommended New Jobs'], ['more', 'Other New Jobs'], ['dates', 'Deadlines and Interviews'], ['open', 'Application Status']],
    fill: d => ({new: d.new, recommended: d.recommended, gone: d.gone, waiting: d.waiting, date: when(d.date)}),
    body: (d, show) => [show.numbers && {table: [['New jobs', d.new], ['Recommended', d.recommended], ['Expired', d.gone]]}, ...show.best && d.best.length ? [{title: 'Recommended New Jobs'}, ...d.best.map(j => job(j, {label: true, facts: true, why: true}))] : [],
      ...show.more && d.more?.length ? [{title: 'Other New Jobs'}, {list: d.more.map(j => [named(j.title), [j.company || 'Company N/A', facts({...j, days: null})].filter(Boolean).join(' · '), link(j)])}] : [],
      ...show.dates && (d.saved?.length || d.meets?.length) ? [{title: 'Deadlines and Interviews'}, {list: [...(d.meets || []).map(m => [`Interview: ${m.job.company || named(m.job.title)}`, when(m.at, 'time'), link(m.job)]), ...(d.saved || []).map(s => [named(s.job.title), s.gone ? 'Saved job, the ad has expired' : `Saved job, apply by ${when(s.job.until)}`, link(s.job)])]}] : [],
      ...show.open && d.contacts?.length ? [{title: 'Contacts to Follow Up'}, {list: d.contacts.map(c => [c.name, [c.company || 'Company N/A', `reminder for ${when(c.on)}`].join(' · '), '/insights/contacts'])}] : [],
      ...show.open ? [{title: 'Applications'}, {table: [['Awaiting a response', d.waiting], ['Upcoming interviews', d.interviews]]}, d.follow?.length && {list: d.follow.map(f => [named(f.job.title), `${f.job.company || 'Company N/A'} · no response for ${f.days} days`, link(f.job)])}] : [], {buttons: [board]}],
    sample: {new: 13, recommended: 2, gone: 2, waiting: 1, interviews: 1, date: '2026-12-30', best: [ONE], more: [{...TWO, verdict: null}], saved: [{job: {...ONE, until: '2027-01-02'}}], meets: [{at: '2027-01-02T10:30', job: TWO}], follow: [{job: TWO, days: 10}], contacts: [{name: 'Erika Muster', company: 'Muster GmbH', on: '2026-12-30'}]}},
  interview: {name: 'Interview Reminder', about: 'Time, location and notes ahead of each interview', start: {on: true, when: '1-18', limit: 0},
    fields: [['when', 'Delivery', [['2-18', '2 Days Before at 18:00'], ['1-18', '1 Day Before at 18:00'], ['0-8', 'Same Day at 8:00']]]],
    subject: 'Interview reminder: {company}, {time}', heading: 'Upcoming Interview', text: '{title} at {company}', values: {time: 'Time', title: 'Title', company: 'Company', city: 'City'}, parts: [['place', 'Time and Location'], ['notes', 'Notes'], ['asks', 'Job Requirements']],
    fill: d => ({...jobValues(d.job), time: when(d.at, 'time')}),
    body: (d, show) => [show.place && {table: [['Time', when(d.at, 'time')], ['Location', d.address || place(d.job) || 'N/A']]}, show.notes && d.notes && {note: ['Notes', d.notes]}, show.asks && d.asks?.length && {note: ['Job requirements', d.asks.join(', ')]}, {buttons: [['View Application', link(d.job)]]}],
    sample: {at: '2027-01-08T10:30', job: ONE, address: 'Musterstraße 1, Koblenz', notes: 'Ask about the hours in the exam weeks.', asks: ['Python', 'SQL', 'First project with data']}},
  follow: {name: 'Follow-Up Reminder', about: 'Applications without a response', start: {on: true, when: '10', limit: 1},
    fields: [['when', 'Delivery', [7, 10, 14, 21].map(n => [String(n), `After ${n} Days at 9:00`])], ['limit', 'Daily Limit', LIMITS]],
    subject: 'Follow-up due: {company}', heading: 'No Response for {days} Days', text: 'A brief follow-up shows continued interest and can move an application forward.', values: {title: 'Title', company: 'Company', days: 'Days'}, parts: [['job', 'Job Details']],
    fill: d => ({...jobValues(d.job), days: d.days}), body: (d, show) => [show.job && {box: {title: named(d.job.title), lines: [d.job.company || 'Company N/A', `Applied on ${when(d.applied)}`], notes: []}}, {buttons: [['View Application', link(d.job)]]}],
    sample: {job: ONE, applied: '2026-12-20', days: 10}},
  later: {name: 'Application Reminder', about: 'Jobs marked with Apply Later, until they are applied to or hidden', start: {on: true, when: '12', limit: 0},
    fields: [['when', 'Delivery', [6, 12, 24].map(n => [String(n), `Every ${n} Hours`])]],
    subject: 'Application pending: {title} at {company}', heading: 'Pending Applications', text: 'Marked with Apply Later. The reminders end once a job is marked as applied or hidden.', values: {title: 'Title', company: 'Company', count: 'Number of Jobs'}, parts: JOB_PARTS,
    fill: d => ({...jobValues(d.jobs[0].job), count: d.jobs.length}), more: d => d.jobs.length - 1,
    body: (d, show) => [...d.jobs.slice(0, 5).flatMap(({job: j, at}) => { const {box} = job(j, show); return [{box: {...box, lines: [...box.lines, [j.until && `Apply by ${when(j.until)}`, `Marked on ${when(at)}`].filter(Boolean).join(' · ')]}}, jobButtons(j, show)] }),
      ...d.jobs.length > 5 ? [{title: 'More Pending Applications'}, {list: d.jobs.slice(5).map(({job: j}) => [named(j.title), [j.company || 'Company N/A', j.until && `apply by ${when(j.until)}`].filter(Boolean).join(' · '), link(j)])}] : []],
    sample: {jobs: [{job: {...ONE, until: '2027-01-08', days: 3}, at: '2027-01-01T09:00:00Z'}]}},
  saved: {name: 'Saved Job Alert', about: 'Approaching deadlines and expired ads', start: {on: true, when: '3', limit: 2},
    fields: [['when', 'Delivery', [1, 3, 5, 7].map(n => [String(n), `${n} Day${n > 1 ? 's' : ''} Before the Deadline`])], ['limit', 'Daily Limit', LIMITS]],
    subject: '{status}: {title}', heading: '{status}', text: 'No application has been recorded for this saved job.', values: {status: 'Status', title: 'Title', company: 'Company', city: 'City'}, parts: JOB_PARTS,
    fill: d => ({...jobValues(d.job), status: d.gone ? 'Ad expired' : `Apply by ${when(d.job.until)}`}), body: (d, show) => [job(d.job, show), jobButtons(d.job, {ad: show.ad && !d.gone})],
    sample: {job: {...ONE, until: '2027-01-02', days: 6}}},
  budget: {name: 'AI Budget Alert', about: 'Weekly AI spending limits', start: {on: true, when: 'now', limit: 0}, fields: [],
    subject: '{limit}', heading: '{limit}', text: '{detail}', values: {limit: 'Limit', detail: 'Details'}, parts: [],
    fill: d => ({limit: spoken(d.title), detail: `Spending this week: ${d.detail.match(/\$\d+(?:\.\d+)?/)?.[0] || 'unknown'}. All limits reset on Monday.`}), body: () => [{buttons: [['Manage Budget', '/manage/llm']]}], sample: {title: 'AI costs passed $2.00 this week', detail: 'Spent on AI this week: $2.10.'}},
  source: {name: 'System Alert', about: 'Repeated failures of sources, AI models and other services', start: {on: true, when: 'now', limit: 3},
    fields: [['when', 'Delivery', EVERY], ['limit', 'Daily Limit', LIMITS]],
    subject: '{problem}', heading: '{problem}', text: 'This failure was detected repeatedly.', values: {problem: 'Problem', source: 'Source'}, parts: [['detail', 'Details']],
    fill: d => ({problem: spoken(d.problems[0].title), source: d.problems[0].source || ''}), more: d => d.problems.length - 1, body: (d, show) => [...show.detail ? d.problems.map(p => ({note: [spoken(p.title), spoken(p.detail)]})) : [], {buttons: [['View Status', '/manage/scanning']]}],
    sample: {problems: [{title: 'Beispiel Jobs can not be read', detail: 'The last two scans failed: the page did not respond.', source: 'Beispiel Jobs'}]}}
};

const known = (list, value) => list.some(([v]) => v === value), line = (v, max) => String(v).replace(/\s+/g, ' ').trim().slice(0, max);
/** The saved settings, with the start values for everything that is missing or not allowed. */
export function notifyOf(saved){
  const s = saved || {}, hour = (v, start) => Number.isInteger(v) && v >= 0 && v < 24 ? v : start;
  return {on: s.on !== false, until: isNaN(Date.parse(s.until)) ? null : s.until, to: Array.isArray(s.to) ? s.to.filter(a => /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(a)).slice(0, 5) : [],
    quiet: {on: s.quiet?.on !== false, from: hour(s.quiet?.from, 22), to: hour(s.quiet?.to, 7)},
    messages: Object.fromEntries(Object.entries(MAILS).map(([key, m]) => { const own = s.messages?.[key] || {}; return [key, {...m.start, on: typeof own.on === 'boolean' ? own.on : m.start.on, ...Object.fromEntries(m.fields.filter(([f, , list]) => known(list, own[f])).map(([f]) => [f, own[f]]))}] })),
    mails: Object.fromEntries(Object.entries(MAILS).map(([key, m]) => { const own = s.mails?.[key] || {}; return [key, {...Object.fromEntries(['subject', 'heading', 'text'].map(f => [f, typeof own[f] === 'string' && !WAS.has(own[f]) ? own[f].slice(0, 1000) : m[f]])), hide: Array.isArray(own.hide) ? own.hide.filter(p => known(m.parts, p)) : []}] }))};
}

const esc = text => String(text).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const S = {p: 'margin:0 0 12px', soft: 'color:#5a6473;font-size:14px', box: 'border:1px solid #dde2ea;border-radius:10px;padding:14px 16px;margin:0 0 12px', tag: 'display:inline-block;background:#d9f3e1;color:#0a5a30;border-radius:5px;padding:2px 8px;font-size:13px;margin:0 0 6px',
  main: 'display:inline-block;background:#1c5bd9;color:#ffffff;border:1px solid #1c5bd9;border-radius:8px;padding:10px 18px;font-weight:bold;text-decoration:none;margin:0 8px 8px 0', second: 'display:inline-block;background:#ffffff;color:#1c5bd9;border:1px solid #b9c8e6;border-radius:8px;padding:10px 18px;font-weight:bold;text-decoration:none;margin:0 8px 8px 0'};
const full = url => /^https?:/.test(url) ? url : SITE + url, para = text => esc(text).replace(/\n/g, '<br>');
const html = {
  box: b => `<div style="${S.box}">${b.tag ? `<span style="${S.tag}">${esc(b.tag)}</span>` : ''}<div style="font-weight:bold;font-size:17px">${esc(b.title)}</div>${b.lines.map(l => `<div style="${S.soft}">${esc(l)}</div>`).join('')}${b.notes.map(([k, v]) => `<p style="margin:8px 0 0"><b>${esc(k)}:</b> ${para(v)}</p>`).join('')}</div>`,
  table: rows => `<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 0 14px">${rows.map(([k, v]) => `<tr><td style="padding:8px 0;border-top:1px solid #e6eaf0">${esc(k)}</td><td align="right" style="padding:8px 0;border-top:1px solid #e6eaf0;font-weight:bold">${esc(v)}</td></tr>`).join('')}</table>`,
  title: text => `<h2 style="font-size:16px;margin:18px 0 8px">${esc(text)}</h2>`,
  list: rows => `<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 0 14px">${rows.map(([name, about, url]) => `<tr><td style="padding:8px 0;border-top:1px solid #e6eaf0">${url ? `<a href="${esc(full(url))}" target="_blank" rel="noopener" style="color:#1c5bd9;font-weight:bold;text-decoration:none">${esc(name)}</a>` : `<b>${esc(name)}</b>`}<div style="${S.soft}">${esc(about)}</div></td></tr>`).join('')}</table>`,
  note: ([k, v]) => `<p style="${S.p}"><b>${esc(k)}:</b> ${para(v)}</p>`,
  buttons: list => `<div style="margin:0 0 6px">${list.map(([text, url], i) => `<a href="${esc(full(url))}" target="_blank" rel="noopener" style="${i ? S.second : S.main}">${esc(text)}</a>`).join('')}</div>`
};
const plain = {title: text => text.toUpperCase(), list: rows => rows.map(([name, about, url]) => `- ${name}, ${about}${url ? `: ${full(url)}` : ''}`).join('\n'), box: b => [b.tag, b.title, ...b.lines, ...b.notes.map(([k, v]) => `${k}: ${v}`)].filter(Boolean).join('\n'), table: rows => rows.map(([k, v]) => `${k}: ${v}`).join('\n'), note: ([k, v]) => `${k}: ${v}`, buttons: list => list.map(([text, url]) => `${text}: ${full(url)}`).join('\n')};
/** One finished email: {subject, html, text}. mail: its subject, heading, text and hidden parts, from notifyOf(). */
export function render(kind, data, mail){
  const m = MAILS[kind], values = m.fill(data), put = text => text.replace(/\{(\w+)\}/g, (all, key) => values[key] ?? all), show = Object.fromEntries(m.parts.map(([p]) => [p, !mail.hide.includes(p)]));
  const more = m.more?.(data) || 0, subject = line(put(mail.subject), 180) + (more ? ` and ${more} more` : ''), heading = put(mail.heading), intro = put(mail.text), blocks = m.body(data, show).filter(Boolean), each = how => blocks.map(b => { const [k] = Object.keys(b); return how[k](b[k]) });
  return {subject: subject || m.name,
    html: `<div style="background:#eef1f6;padding:22px 14px"><div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #dde2ea;border-radius:12px;padding:22px;font:15px/1.55 Arial,Helvetica,sans-serif;color:#141a24">${heading.trim() ? `<h1 style="font-size:20px;line-height:1.3;margin:0 0 6px">${esc(heading)}</h1>` : ''}${intro.trim() ? `<p style="${S.p}">${para(intro)}</p>` : ''}${each(html).join('')}</div><p style="font:12px/1.5 Arial,Helvetica,sans-serif;color:#5f6876;text-align:center;margin:0;padding:14px 0 0">Sent by jobx · <a href="${SITE}/manage/notifications" target="_blank" rel="noopener" style="color:#5f6876">Manage notifications</a></p></div>`,
    text: [heading, intro, ...each(plain), `Manage notifications: ${SITE}/manage/notifications`].filter(t => t.trim()).join('\n\n')};
}
