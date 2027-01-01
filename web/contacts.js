// The page Contacts of the Insights: the people behind saved jobs and applications, who was written to, and who is due for another message. Data in, HTML out. Every name goes through esc().
import {international, isMobile} from '/apply.js';
const DAY = 864e5, plain = n => String(n || '').toLowerCase().replace(/\s+/g, ' ').trim();
const dayOf = d => { const t = new Date(d); return new Date(t.getFullYear(), t.getMonth(), t.getDate()) }, short = d => new Date(d).toLocaleDateString('en-GB', {day: 'numeric', month: 'short'});
const CHANNELS = {whatsapp: 'WhatsApp', linkedin: 'LinkedIn', xing: 'XING', sms: 'SMS', email: 'Email', other: 'message', hand: 'by hand'};
const web = url => /^https:\/\//.test(url || '') ? url : '', mail = a => /^[\w.+-]+@[\w.-]+\.\w+$/.test(a || '') ? a : '';
const BOSS = /recruit|talent|personal|human|\bhr\b|people|hiring/i;

/** rows: what public.contacts() returns. One entry per person and job: {group: 'due' | 'waiting' | 'open' | 'answered', …}. */
export function contactsOf(rows, now = new Date()){
  const today = dayOf(now), out = [];
  for (const r of rows){
    const about = {job: r.job, title: r.title || 'Job no longer available', company: r.company || '', state: r.state, track: r.track}, seen = new Set(), written = r.written || [];
    const people = [...(r.named?.name ? [{...r.named, name: r.named.name, phone: r.named.phone || r.phone, email: r.named.email || r.email, named: true}] : []), ...[...(r.people || [])].sort((a, b) => !!b.named - !!a.named || BOSS.test(b.headline) - BOSS.test(a.headline))];
    for (const p of people.filter(p => !p.tie || p.named)){ // possible referrals are only listed once they were written to
      const key = plain(p.name), last = key.split(' ').at(-1), same = [...seen].find(k => k === key || k.split(' ').at(-1) === last && (k.split(' ').length === 1 || key.split(' ').length === 1));
      if (!key) continue;
      if (same){ const known = out.find(e => e.job === r.job && plain(e.name) === same); for (const k of ['phone', 'email', 'linkedin', 'xing', 'headline', 'whatsapp']) if (known) known[k] ||= p[k]; continue }
      seen.add(key);
      const w = written.find(x => plain(x.name) === key);
      out.push({...about, name: p.name, form: p.form, headline: p.headline, phone: p.phone, email: p.email, linkedin: p.linkedin, xing: p.xing, whatsapp: p.whatsapp, named: !!p.named, ...noteOf(w, today)});
    }
    for (const w of written) if (!seen.has(plain(w.name))) out.push({...about, name: w.name, ...noteOf(w, today)});
  }
  // Of a large company only the first three are offered, everybody who was written to stays.
  const offered = {}, few = out.filter(e => e.group !== 'open' || (offered[e.job] = (offered[e.job] || 0) + 1) <= 3);
  // Who recruits for several of the jobs stands there once, also if one ad says "Muster" and the next "Muster-Gesellschaft", and not at all if there was a message already.
  const who = e => `${plain(e.name)}|${plain(e.company).split(/[^\p{L}\d]+/u).find(Boolean) || ''}`, asked = new Set(few.filter(e => e.group !== 'open').map(who)), once = new Map(), kept = few.filter(e => { if (e.group !== 'open') return true; if (asked.has(who(e))) return false; const first = once.get(who(e)); if (first){ first.more = (first.more || 0) + 1; return false } once.set(who(e), e); return true });
  const by = {due: (a, b) => a.remind < b.remind ? -1 : 1, waiting: (a, b) => a.written < b.written ? 1 : -1, answered: (a, b) => a.written < b.written ? 1 : -1, open: (a, b) => (b.state === 'applied') - (a.state === 'applied')};
  return Object.fromEntries(Object.keys(by).map(g => [g, kept.filter(e => e.group === g).sort(by[g])]));
}
function noteOf(w, today){
  if (!w) return {group: 'open'};
  const due = w.remind_on && dayOf(w.remind_on + 'T12:00:00') <= today;
  return {id: w.id, written: w.written_at, channel: w.channel, answered: w.answered_at, remind: w.remind_on, note: w.note || '', group: w.answered_at ? 'answered' : due ? 'due' : 'waiting'};
}
const ago = (at, now) => { const n = Math.round((dayOf(now) - dayOf(at)) / DAY); return n < 1 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago` };
const GROUPS = [['due', 'Follow Up', 'No answer yet, and the reminder has come', 'bell', 'amber'], ['waiting', 'Waiting for an Answer', 'Written to, the reminder comes by itself', 'send', 'blue'], ['open', 'Not Contacted Yet', 'People named in the ads of saved jobs and applications, or found at the company', 'person', 'violet'], ['answered', 'Answered', 'These people replied', 'check', 'green']];

export function contactsPage(groups, {esc, card, stats}, now = new Date()){
  const link = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${text}</a>`;
  const row = e => {
    const links = [web(e.linkedin) && link(e.linkedin, 'LinkedIn'), web(e.xing) && link(e.xing, 'XING'), mail(e.email) && `<a href="mailto:${esc(e.email)}">Email</a>`, isMobile(e.whatsapp || e.phone) && link(`https://wa.me/${international(e.whatsapp || e.phone)}`, 'WhatsApp'), international(e.phone) && `<a href="tel:+${international(e.phone)}">Call</a>`].filter(Boolean);
    const when = e.written && [`${e.answered ? 'Replied' : `Contacted ${ago(e.written, now)}`}${!e.answered && e.channel ? ` (${esc(CHANNELS[e.channel] || e.channel)})` : ''}`, !e.answered && e.remind && `reminder ${e.group === 'due' ? 'since' : 'on'} ${short(e.remind + 'T12:00:00')}`].filter(Boolean).join(' · ');
    const act = (what, text, main) => `<button type="button" class="${main ? 'main' : ''}" data-act="${what}">${text}</button>`;
    return `<li class="contact" data-job="${esc(e.job)}" data-name="${esc(e.name)}"${e.id ? ` data-id="${+e.id}"` : ''}><div><b>${esc([e.form, e.name].filter(Boolean).join(' '))}</b>${e.headline ? `<small>${esc(e.headline)}</small>` : ''}
      <small><a class="cjob" href="/job/${encodeURIComponent(e.job)}">${esc(e.title)}</a>${e.company ? ` · ${esc(e.company)}` : ''}${e.more ? ` · and ${e.more} more saved ${e.more === 1 ? 'job' : 'jobs'}` : ''}</small>${when ? `<small class="${e.group === 'due' ? 'late' : ''}">${when}</small>` : ''}${links.length ? `<p class="clinks">${links.join('')}</p>` : ''}
      ${e.id ? `<input type="text" name="note" value="${esc(e.note)}" maxlength="2000" placeholder="Note" aria-label="Note about ${esc(e.name)}" autocomplete="off">` : ''}</div>
      <div class="cacts">${e.group === 'open' ? act('wrote', 'Mark as Contacted') : e.group === 'answered' ? act('wait', 'No Reply Yet') + act('remove', 'Remove') : act('answered', 'Replied', true) + (e.group === 'due' ? act('later', 'Remind in a Week') : '') + act('remove', 'Remove')}</div></li>`;
  };
  const all = Object.values(groups).flat().length, asked = groups.due.length + groups.waiting.length + groups.answered.length;
  if (!all) return '<p class="empty"><b>No contacts yet.</b> The people named in the ads appear here once a job is saved or applied for.</p>';
  return stats([['Contacted', asked, asked ? 'people so far' : 'nobody yet'], ['Follow-ups due', groups.due.length, groups.due.length ? 'see below' : 'nothing open'], ['Replies', groups.answered.length, asked ? `${Math.round(groups.answered.length / asked * 100)} % of all` : 'none yet'], ['Not contacted', groups.open.length, 'with a name']]) +
    `<div class="grid">${GROUPS.filter(([g]) => groups[g].length).map(([g, name, sub, icon, color]) => card(color, icon, `${name} <small class="count">${groups[g].length}</small>`, sub, `<ul class="contacts">${groups[g].map(row).join('')}</ul>`, true)).join('')}</div>`;
}
/** What a button changes in the table: [what to do, the values]. */
export function changeFor(what, now = new Date()){
  const week = new Date(+now + 7 * DAY).toLocaleDateString('sv-SE');
  return {answered: {answered_at: now.toISOString(), remind_on: null}, later: {remind_on: week}, wait: {answered_at: null, remind_on: week}}[what];
}
