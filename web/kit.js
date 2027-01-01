// The Application Kit: how to apply for one job, a CV, a cover letter, an email and a message for it, and the preparation in three steps (prep.js). The backend writes them (server/kit.js), here they are shown, changed, saved and downloaded.
// It never sends anything. The buttons only open Gmail, the mail app or the messenger with the text in it.
import {CHANNELS, howToApply, international, isMobile, nearby, networkSearch, nextSteps, peopleSearch, sharedSearch, shortCompany} from '/apply.js';
import {ring, working} from '/busy.js';
import {pdfText} from '/parse.js';
import {LLM_START, WRITERS, jobValue} from '/llm-defaults.js';
import {STEPS, preparation} from '/prep.js';
import {TITLES, cvPdf, headOf, letterPdf, span, whole} from '/write-pdf.js';

const TABS = [['apply', 'How to Apply', 'M4 11l17-7-7 17-3-7zM11 14L21 4'], ['cv', 'CV', 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5'], ['letter', 'Cover Letter', 'M4 4h16v16H4zM8 9h8M8 13h8M8 17h4'], ['email', 'Email', 'M3 6h18v13H3zM3 7l9 7 9-7'], ['whatsapp', 'Message', 'M4 5h16v11H9l-5 4z']];
/** What stands in the list on the left, in two groups. */
const GROUPS = [['Application', TABS], ['Preparation', STEPS]], isPrep = id => STEPS.some(s => s[0] === id);
const PATHS = {check: 'M5 13l4 4L19 7', down: 'M6 9l6 6 6-6', lock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3', tune: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M6 15v4', close: 'M6 6l12 12M18 6L6 18', make: 'M12 3l2.200 6.300L20.500 11l-6.300 2.200L12 19.500l-2.200-6.300L3.500 11l6.300-1.700z', again: 'M5 12a7 7 0 1 0 2-5M4 4v5h5', load: 'M12 4v11M7 10l5 5 5-5M5 20h14', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', call: 'M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1z', person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.500-6 8-6s8 2 8 6', post: 'M3 6h18v13H3zM3 7l9 7 9-7', open: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', whatsapp: 'M4 5h16v11H9l-5 4z', firm: 'M4 21V4h10v17M14 9h6v12M2 21h20M8 8h2M8 12h2M8 16h2'};
const WHAT = {cv: ['CV for This Job', 'Create CV'], letter: ['Cover Letter', 'Create Cover Letter'], email: ['Application Email', 'Create Email'], whatsapp: ['Message', 'Create Message'], prep: ['Personal Guide', 'Create Guide']};
const ABOUT = {cv: 'Reorders and rewords the selected CV for this ad. Nothing is invented.', letter: 'Written from the CV, the profile and the ad. No input is required.', email: 'A short email that accompanies the CV.', whatsapp: 'A brief message to the employer or the recruiter.'};
const read = key => { try { return JSON.parse(localStorage.getItem(key)) } catch { return null } };
const ROLE = kind => ({cv: 'tailor', prep: 'prep'})[kind] || 'write';
const EMPTY = {name: '', email: '', phone: '', town: '', links: []};

/** Name, email, phone, town and links from the text of a CV. They never go to a model. */
export function contactOf(text, more = ''){
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean), name = lines.slice(0, 6).find(l => /^[\p{L}][\p{L}.'’ -]{3,50}$/u.test(l) && l.split(/\s+/).length >= 2 && l.split(/\s+/).length <= 6 && !/curriculum|lebenslauf|resume|engineer|developer|student/i.test(l)) || '';
  const links = [...new Set(`${text}\n${more}`.match(/(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com\/in|github\.com)\/[\w%.-]+/gi)?.map(l => l.replace(/^(?:https?:\/\/)?(?:www\.)?/i, '').replace(/[.,]$/, '')) || [])];
  return {name, email: text.match(/[\w.+-]+@[\w-]+\.[\w.-]*\w/)?.[0] || '', phone: text.match(/\+\d[\d\s()/-]{7,}\d|\b0\d{2,5}[\s/-]?\d[\d\s-]{4,}\d/)?.[0].trim() || '', town: text.match(/\b(?:\d{5}\s+)?(Koblenz)\b/)?.[1] || '', links: links.filter((l, i) => links.findIndex(x => x.toLowerCase() === l.toLowerCase()) === i).slice(0, 3)};
}
/** An address that opens a new email with everything filled in: the mail app on a phone, Gmail in the browser elsewhere. */
export function mailLink({to = '', subject = '', body = ''}, phone){
  const e = encodeURIComponent;
  return phone ? `mailto:${e(to).replace(/%40/g, '@')}?subject=${e(subject)}&body=${e(body.replace(/\r?\n/g, '\r\n'))}` : `https://mail.google.com/mail/?view=cm&fs=1&to=${e(to)}&su=${e(subject)}&body=${e(body)}`;
}
/** Opens the chat with the text typed in. Without a number, WhatsApp asks for the recipient. */
export const chatLink = (channel, to, text) => channel === 'sms' ? `sms:${international(to) && '+' + international(to)}?&body=${encodeURIComponent(text)}` : `https://wa.me/${international(to)}?text=${encodeURIComponent(text)}`;
/** What one text costs about, from what a CV and a letter usually need. */
const about = (kind, a, b) => { const cost = kind === 'cv' || kind === 'prep' ? (5500 * a + 4500 * b) / 1e6 : (7000 * a + 2200 * b) / 1e6; return cost < 0.01 ? '< $0.01' : `$${cost.toFixed(2)}` };

/** tools: {make, dialog, stage(job): new, saved, applied or interview, applied(job): marks it, detail(job): with everything the ad says, state(job): in words, title(job), apply(job): {email, phone, person}, inside(job): {people, company}, what the pipelines know, language(job), interview(job): its date, true without one, null if there is none}. Returns open(job, tab). */
export function applicationKit({make, dialog, title, apply, inside = () => ({people: [], company: {}}), language, interview = () => null, stage = () => '', applied = () => {}, detail = job => job, load = async () => {}, state = () => '', logo = () => ''}){
  let job = null, how = null, tab = 'apply', drafts = {}, contact = {...EMPTY}, options = {}, busy = null, started = 0, message = '', wrong = false, loading = false, known = {people: [], company: {}}, looking = false, asking = false, broken = false; // broken: the saved documents could not be loaded, so nothing may be saved over them
  const texts = new Map(), waits = {}; // the text of each CV, and what is about to be saved
  const pic = d => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('viewBox', '0 0 24 24'); e.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); e.append(p); return e };
  const button = (text, icon, run, props) => { const b = make('button', {type: 'button', ...props}, icon && pic(PATHS[icon]), text); b.addEventListener('click', run); return b };
  const tell = (text, bad = false) => { message = text; wrong = bad; const p = dialog.querySelector('.kfoot p'); if (p){ p.textContent = text; p.classList.toggle('bad', bad) } };
  const cvs = () => read('jobx-cvs') || [];
  /** The CV made for this kind of job: tech for tech, service for the rest. */
  const suited = () => { const all = cvs(), use = job.track === 'tech' ? 'field' : 'odd'; return (all.find(c => c.use === use) || all.find(c => c.use === 'all') || all[0])?.id || '' };
  /** [id, name, price in, price out]. A model that is in both lists keeps the name and the price from here. */
  const models = () => { const more = ((read('jobx-settings')?.llm || LLM_START).connections || []).flatMap(c => (c.models || []).map(m => [m.id, m.name || m.id.split('/').pop(), m.in, m.out])); return [...WRITERS, ...more.filter((m, i) => !WRITERS.some(w => w[0] === m[0]) && more.findIndex(x => x[0] === m[0]) === i)] };
  const priced = ([id, name, a, b]) => [id, a > 0 && b > 0 ? `${name} · ${about(tab, a, b)}` : name];
  const onPhone = () => /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  /** What the ad says, with what the reading of the ad found where the text itself has nothing. */
  function wayOf(which){
    const found = which.details?.way || howToApply([jobValue(which, 'text'), which.url].join('\n')), a = apply(which);
    return {...found, email: found.email || (!found.ignored?.includes(a.email) && a.email) || '', phone: found.phone || (a.phone !== found.whatsapp && a.phone) || '', person: found.person || (a.person ? {name: a.person, form: '', email: ''} : null)};
  }
  const plainName = n => String(n || '').toLowerCase().replace(/\s+/g, ' ').trim();
  /** The contact of the ad together with what was found about it, or the first person who recruits for the company. */
  const contactOfAd = () => { const found = known.people.find(p => p.named) || (how.person && known.people.find(p => plainName(p.name) === plainName(how.person.name))); return how.person || found ? {...found, ...Object.fromEntries(Object.entries(how.person || {}).filter(([, v]) => v))} : null };
  const others = () => { const mine = contactOfAd(); return nearby(known.people.filter(p => !p.named && !p.tie && (p.linkedin || p.xing) && plainName(p.name) !== plainName(mine?.name))).slice(0, 3) };
  /** People at the company who have something in common with the profile. They are only looked for after a click. The closest first. */
  const TIES = {school: p => `Studied at ${p.tie_at}.`, employer: p => `Worked at ${p.tie_at}.`, team: () => 'Similar work at the company.'}, NEAR = Object.keys(TIES), shared = kind => [...new Set((read('jobx-settings')?.profile?.[kind === 'school' ? 'education' : 'experience'] || []).map(e => String(e?.[kind === 'school' ? 'school' : 'company'] || '').trim()).filter(s => s.length > 2))].slice(0, 3);
  const referrals = () => known.people.filter(p => TIES[p.tie] && !p.named && (p.linkedin || p.xing)).sort((a, b) => NEAR.indexOf(a.tie) - NEAR.indexOf(b.tie)).slice(0, 8), whom = p => ({name: p.name, tie: p.tie, tie_at: p.tie_at, linkedin: p.linkedin, xing: p.xing});
  const sentTo = () => drafts.whatsapp?.options?.to;
  /** Where a message on LinkedIn or XING goes: the profile if it is known, else a search. */
  const profileOn = channel => sentTo() ? sentTo()[channel] : [contactOfAd(), ...others()].find(p => p?.[channel])?.[channel];
  /** The channel to start with: what the ad offers, else LinkedIn for tech and larger places, WhatsApp only if there is a mobile number. */
  const firstChannel = () => how.ways.includes('whatsapp') || isMobile(how.phone) ? 'whatsapp' : 'linkedin';
  const numberFor = (channel, {whatsapp, phone} = how) => channel === 'whatsapp' ? whatsapp || (isMobile(phone) ? phone : '') : whatsapp && isMobile(whatsapp) ? whatsapp : isMobile(phone) ? phone : '';
  /** A new guide has new questions and another project: what was ticked and noted for the old ones goes. */
  const freshOf = progress => progress && {...progress, ...Object.fromEntries(['done', 'known', 'answers'].map(k => [k, Object.fromEntries(Object.entries(progress[k] || {}).filter(([key]) => !/^(?:g\d+$|own\.)/.test(key)))]))};
  const start = kind => (read('jobx-settings')?.llm?.steps || LLM_START.steps).find(s => s.key === ROLE(kind))?.model || LLM_START.steps.find(s => s.key === ROLE(kind)).model;
  const opt = kind => options[kind] ||= {language: language(job), model: read('jobx-kit-models')?.[kind] || start(kind), tone: 'natural', length: kind === 'letter' ? 'medium' : 'short', points: '', cv: suited(), turn: 0, ...(kind === 'whatsapp' && {channel: drafts[kind] ? 'whatsapp' : firstChannel()}), ...drafts[kind]?.options};

  async function textOf(id){
    const cv = cvs().find(c => c.id === id);
    if (!cv) return '';
    if (!texts.has(id)) texts.set(id, await pdfText(cv.data).catch(() => { throw new Error('The selected CV could not be opened.') }));
    return texts.get(id);
  }
  /** Saved a second after the last change. */
  function keep(kind, content = drafts[kind], id = job.id){
    clearTimeout(waits[id + kind]);
    waits[id + kind] = setTimeout(async () => {
      try {
        // The guide may have been written meanwhile, on another device or with the review. A tick on a page from before must not delete it.
        if (kind === 'prep' && !content.doc) content = await arrived(id, content) || content;
        await window.jobx.drafts.keep(id, kind, content);
      } catch { tell('Changes could not be saved. Check the connection.', true) }
    }, 900);
  }
  const writing = () => document.activeElement?.matches?.('#kit :is([contenteditable],textarea,input:not([type=checkbox]))');
  /** The guide of a job if it is there by now, with what was ticked and noted here. It is shown at once if the window still shows that job. */
  async function arrived(id, here = drafts.prep){
    const {prep: there} = await window.jobx.drafts.of(id);
    if (!there?.doc) return null;
    const both = {...there, progress: here?.progress || there.progress};
    if (job?.id === id && !drafts.prep?.doc){ drafts.prep = both; delete options.prep; if (dialog.open && isPrep(tab) && !writing()) draw() }
    return both;
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && dialog.open && drafts.prep?.requested && !drafts.prep.doc) arrived(job.id).catch(() => {}) });
  /** On a phone the options stand above the page, so it goes down to what is being made. */
  const show = () => { if (matchMedia('(max-width:820px)').matches) dialog.querySelector('.kview')?.scrollIntoView({block: 'start'}) };
  async function create(){
    if (window.jobx?.public) return window.jobx.gate('kit');
    const kind = isPrep(tab) ? 'prep' : tab, about = job, o = opt(kind), way = how, mine = drafts, here = () => job?.id === about.id;
    busy = kind; started = Date.now(); tell(''); draw(); show();
    try {
      if (!o.cv && (kind === 'cv' || kind === 'prep')) throw new Error('Add a CV under Manage → Profile first.');
      const cv = await textOf(o.cv);
      if (cv.length < 80 && kind === 'cv') throw new Error('The selected CV contains no readable text. Export it as a PDF from Word or Google Docs.');
      if (!contact.name && !contact.email){ contact = {...contactOf(cv, read('jobx-settings')?.profile?.links || '')}; keep('contact', contact, '') }
      const turn = o.turn + 1, {doc, changes, missing, unsure, removed, model, instead, cost} = await window.jobx.api('kit', {kind, job: about.id, cv, language: o.language, model: o.model, tone: o.tone, length: o.length, points: o.points, channel: o.channel, turn, ...(o.to && {to: o.to})});
      const own = here() ? drafts : mine, made = {doc, changes, missing, unsure, removed, model, instead, cost, ...(kind === 'email' && {to: own.email?.to ?? way.email}), ...(kind === 'whatsapp' && {to: o.channel === own.whatsapp?.options?.channel && own.whatsapp.to || numberFor(o.channel, way)}), at: new Date().toISOString(), ...(kind === 'prep' && {progress: freshOf(own.prep?.progress)}), source: kind === 'cv' ? cv : undefined, options: {...o, turn}};
      if (!here()) await window.jobx.drafts.keep(about.id, kind, made); // the window shows another job by now
      else { drafts[kind] = made; options[kind] = {...made.options}; keep(kind) }
    } catch (error){ if (here()) tell(error.message, true) }
    if (!here()) return; // another job is open, which may be busy with something of its own
    busy = null;
    if (dialog.open){ draw(); if (tab === kind && drafts[kind]) show() }
  }

  // ---- What can be changed in place ----
  const at = (doc, path) => path.reduce((o, k) => o?.[k], doc);
  /** A text one can click and change. path: where it stands in the document. */
  const kindOf = id => isPrep(id) ? 'prep' : id;
  function field(path, tag = 'span', props = {}, doc = drafts[kindOf(tab)].doc, changed = () => keep(kindOf(tab))){
    const e = make(tag, {...props, spellcheck: true}, String(at(doc, path) ?? ''));
    e.contentEditable = 'plaintext-only';
    if (e.contentEditable !== 'plaintext-only') e.contentEditable = 'true';
    e.dataset.hint ||= 'Empty';
    e.addEventListener('paste', event => { event.preventDefault(); document.execCommand('insertText', false, event.clipboardData.getData('text/plain')) });
    e.addEventListener('keydown', event => { if (event.key === 'Enter' && tag !== 'p' && tag !== 'div'){ event.preventDefault(); e.blur() } });
    e.addEventListener('input', () => { at(doc, path.slice(0, -1))[path.at(-1)] = e.innerText.replace(/\n$/, ''); e.classList.remove('unsure', 'new'); changed() });
    return e;
  }
  const same = t => String(t).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  function mark(e, text, d){
    if (d.unsure?.includes(text)){ e.classList.add('unsure'); e.title = 'Contains something that is not in the CV or the profile. Please verify.' }
    else if (d.source && !(d.flat ||= same(d.source)).includes(same(text))) e.classList.add('new');
    return e;
  }
  const contactField = (key, props) => field([key], 'span', {...props, title: 'Used in every document'}, contact, () => keep('contact', contact, ''));
  const heading = (withLinks, line = '') => [make('div', {}, contactField('name', {className: 'kname'})), line, make('div', {className: 'khand'}, ...['town', 'phone', 'email'].map(k => { const e = contactField(k); e.dataset.hint = {town: 'Town', phone: 'Phone', email: 'Email'}[k]; return e }), ...(withLinks ? headOf({links: contact.links}).map(([t]) => make('span', {}, t)) : []))];

  function cvSheet(d){
    const {doc} = d, t = TITLES[d.options.language], part = (name, ...rows) => rows.length ? [make('h4', {}, t[name]), ...rows] : [];
    const points = path => at(doc, path).length > 0 && make('ul', {}, ...at(doc, path).map((p, i) => mark(field([...path, i], 'li', {}), p, d)));
    const dates = e => make('span', {}, span(e.from, e.to));
    return make('div', {className: 'sheet'}, ...heading(true, mark(field(['headline'], 'div', {className: 'kline'}), doc.headline, d)),
      ...part('summary', mark(field(['summary'], 'p'), doc.summary, d)),
      ...part('experience', ...doc.experience.flatMap((e, i) => [make('div', {className: 'krow'}, field(['experience', i, 'role']), dates(e)), make('div', {className: 'ksoft'}, [e.company, e.place].filter(Boolean).join(', ')), points(['experience', i, 'points'])])),
      ...part('projects', ...doc.projects.flatMap((e, i) => [make('div', {className: 'krow'}, field(['projects', i, 'name'])), e.tools && make('div', {className: 'ksoft'}, field(['projects', i, 'tools'])), points(['projects', i, 'points'])])),
      ...part('education', ...doc.education.flatMap((e, i) => [make('div', {className: 'krow'}, field(['education', i, 'degree']), dates(e)), make('div', {className: 'ksoft'}, e.school), e.note && field(['education', i, 'note'], 'p')])),
      ...part('skills', ...doc.skills.map((s, i) => { const line = make('div', {}, make('b', {}, `${s.group}: `)), e = field(['skills', i, 'text'], 'span', {}, {skills: doc.skills.map(x => ({text: x.items.join(', ')}))}, () => { s.items = e.innerText.split(',').map(x => x.trim()).filter(Boolean); keep('cv') }); line.append(e); return line })),
      ...part('languages', ...(doc.languages.length ? [make('div', {}, doc.languages.join(', '))] : [])), ...part('certificates', ...(doc.certificates.length ? [points(['certificates'])] : [])));
  }
  const today = lang => new Date().toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB', {day: 'numeric', month: 'long', year: 'numeric'});
  const channelOf = d => d.options.channel || 'whatsapp', byNumber = channel => channel === 'whatsapp' || channel === 'sms';
  function textSheet(d){
    const {doc} = d, body = doc.paragraphs.map((p, i) => { const e = field(['paragraphs', i], 'p'); if (d.unsure?.some(s => p.includes(s))){ e.classList.add('unsure'); e.title = 'Contains something that is not in the CV or the profile. Please verify.' } return e });
    const recipient = hint => { d.to ??= tab === 'email' ? how.email : numberFor(channelOf(d)); const e = field(['to'], 'span', {title: 'Click to edit'}, d); e.dataset.hint = hint; return e };
    if (tab === 'whatsapp') return make('div', {}, make('p', {className: 'kto'}, make('b', {}, 'To: '), byNumber(channelOf(d)) ? recipient('Add a mobile number') : [contactOfAd()?.name || others()[0]?.name || 'Recruiter', shortCompany(job.company)].filter(Boolean).join(', ')), make('div', {className: 'kbubble'}, ...body));
    if (tab === 'email') return make('div', {className: 'sheet'}, make('p', {className: 'kfirst'}, make('b', {}, 'To: '), recipient('Add an email address')), make('p', {}, make('b', {}, 'Subject: '), field(['subject'])), field(['greeting'], 'p'), ...body, field(['closing'], 'p'), make('p', {}, contact.name));
    return make('div', {className: 'sheet'}, ...heading(false), make('p', {style: 'margin-top:26px'}, job.company || ''), make('p', {style: 'text-align:right'}, [contact.town, today(d.options.language)].filter(Boolean).join(', ')), make('p', {}, make('b', {}, field(['subject']))), field(['greeting'], 'p'), ...body, field(['closing'], 'p'), make('p', {}, contact.name));
  }
  const plain = d => [tab !== 'whatsapp' && d.doc.greeting, ...d.doc.paragraphs, tab !== 'whatsapp' && [d.doc.closing, contact.name].filter(Boolean).join('\n')].filter(t => t && t.trim()).join('\n\n');

  function save(bytes, name){
    const url = URL.createObjectURL(new Blob([bytes], {type: 'application/pdf'}));
    make('a', {href: url, download: `${name.replace(/[^\p{L}\p{N} ._-]+/gu, '').replace(/\s+/g, ' ').trim()}.pdf`}).click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  function download(){
    const d = drafts[tab], who = job.company || title(job);
    if (tab === 'cv') save(cvPdf(whole(d.doc), contact, d.options.language), `CV ${contact.name} ${who}`);
    else save(letterPdf({...d.doc, paragraphs: d.doc.paragraphs.filter(p => p.trim())}, contact, job.company, [contact.town, today(d.options.language)].filter(Boolean).join(', ')), `${d.options.language === 'de' ? 'Anschreiben' : 'Cover Letter'} ${contact.name} ${who}`);
    tell('PDF downloaded.');
  }

  // ---- The window ----
  function select(label, list, value, set, wide){
    const e = make('select', {}, ...list.map(([v, t]) => new Option(t, v)));
    e.value = value;
    e.addEventListener('change', () => { set(e.value) });
    return make('label', {className: wide ? 'wide' : ''}, label, e);
  }
  function side(){
    const o = opt(tab), d = drafts[tab], known = models(), notes = (name, list, look, hint) => list?.length > 0 && make('div', {className: look || ''}, make('h3', {}, name), make('ul', {}, ...list.map(t => make('li', {}, t))), hint && make('p', {className: 'khint'}, hint));
    const points = make('textarea', {value: o.points, maxLength: 1500, placeholder: 'Optional'}); points.addEventListener('input', () => { o.points = points.value });
    const written = tab !== 'cv';
    return make('div', {className: 'kside'}, make('h3', {}, pic(PATHS.tune), 'Options'),
      select('Based on', cvs().map(c => [c.id, c.name]), o.cv, v => { o.cv = v }, true),
      select('Language', [['en', 'English'], ['de', 'German']], o.language, v => { o.language = v }),
      tab === 'whatsapp' && (o.to || referrals().length > 0) && select('Recipient', [['', contactOfAd()?.name || 'Recruiter'], ...[...referrals(), ...(o.to && !referrals().some(p => p.name === o.to.name) ? [o.to] : [])].map(p => [p.name, `${p.name} (Referral)`])], o.to?.name || '', v => { const p = referrals().find(x => x.name === v); o.to = p ? whom(p) : null; if (p) o.channel = p.linkedin ? 'linkedin' : 'xing'; message = ''; wrong = false; draw() }, true),
      tab === 'whatsapp' && select('Send Via', CHANNELS, o.channel, v => { o.channel = v; draw() }, true),
      select('Model', known.map(priced), known.some(([id]) => id === o.model) ? o.model : known[0][0], v => { o.model = v; localStorage.setItem('jobx-kit-models', JSON.stringify({...read('jobx-kit-models'), [tab]: v})) }, true),
      written && select('Tone', [['natural', 'Natural'], ['formal', 'Formal'], ['brief', 'Brief']], o.tone, v => { o.tone = v }),
      written && select('Length', [['short', 'Short'], ['medium', 'Medium'], ['long', 'Long']], o.length, v => { o.length = v }),
      tab !== 'cv' && make('label', {className: 'wide'}, 'Points to mention', points),
      d && notes('Please Verify', d.unsure, 'warn', 'Not found in the CV or the profile. Marked in yellow.'),
      d && notes('Changes', d.changes), d && notes('Requested, Not in the CV', d.missing, 'warn', 'Never added automatically.'), d && notes('Removed by the Fact Check', d.removed, 'warn'));
  }
  /** The options of the personal guide, folded in: they are rarely needed. */
  function guideOptions(){
    const o = opt('prep'), known = models(), notes = make('textarea', {value: o.points, maxLength: 1500, rows: 2, placeholder: 'What is known about the interview, for example "by video, two people"'}); notes.addEventListener('input', () => { o.points = notes.value });
    return make('details', {className: 'kopts'}, make('summary', {}, pic(PATHS.tune), 'Options'), make('div', {}, select('Based on', cvs().map(c => [c.id, c.name]), o.cv, v => { o.cv = v }), select('Interview Language', [['en', 'English'], ['de', 'German']], o.language, v => { o.language = v }), select('Model', known.map(([id, name, a, b]) => [id, a > 0 && b > 0 ? `${name} · ${about('prep', a, b)}` : name]), known.some(([id]) => id === o.model) ? o.model : known[0][0], v => { o.model = v; localStorage.setItem('jobx-kit-models', JSON.stringify({...read('jobx-kit-models'), prep: v})) }), make('label', {className: 'wide'}, 'Notes on the interview', notes)));
  }
  const settingsNow = () => read('jobx-settings') || {};
  const prep = preparation({make, pic, paths: PATHS, button, link, field, mark, api: (...a) => window.jobx.api(...a), draw: () => { if (dialog.open) draw() }, show: () => show(), root: () => dialog, job: () => detail(job), draft: () => drafts.prep, start: content => (drafts.prep = content), keep: () => keep('prep'),
    profile: () => settingsNow().profile || {}, know: (id, level) => { const s = settingsNow(), profile = s.profile || {}; localStorage.setItem('jobx-settings', JSON.stringify({...s, profile: {...profile, knowledge: {...profile.knowledge, levels: {...profile.knowledge?.levels, [id]: level}}}})) },
    create: () => create(), busy: () => busy === 'prep', generating: () => generating('prep'), options: guideOptions, price: () => { const m = models().find(([id]) => id === opt('prep').model); return m?.[2] > 0 ? `${m[1]}, about ${about('prep', m[2], m[3]).replace('< ', 'under ')}` : m?.[1] || '' },
    when: () => { const at = interview(job); return at instanceof Date && !isNaN(at) ? at : null }, reached: step => step === 'day' ? stage(job) === 'interview' : ['applied', 'interview'].includes(stage(job)), firm: () => known.company || {}, address: () => apply(job).address || known.company?.address || job.address || '', german: () => language(job) === 'de',
    person: () => { const p = contactOfAd(); return p && [[p.form, p.name].filter(Boolean).join(' '), p.phone || how.phone].filter(Boolean).join(', ') }, unlock: step => step === 'study' && button('Mark as Applied', 'check', () => { applied(job); draw() }, {className: 'main'})});
  function foot(){
    if (isPrep(tab)){
      const d = drafts.prep?.doc && drafts.prep, by = d && (d.model === 'claude' ? 'Personal guide written by Claude.' : `Personal guide created with ${models().find(([id]) => id === d.model)?.[1] || d.model}${d.cost ? `, $${(+d.cost).toFixed(3)}` : ''}.`);
      const out = [make('p', {className: wrong ? 'bad' : '', role: 'status'}, message || {gaps: 'Read from the ad and the profile. No model is used.', study: by || 'Ticks and notes are saved.', day: by || 'Ticks and notes are saved.'}[tab])];
      if (d && tab === 'study' && busy !== 'prep') out.push(button('Rewrite Guide', 'again', create), button('Copy Guide', 'copy', async () => { try { await navigator.clipboard.writeText(prep.text()); tell('Copied.') } catch { tell('Copying was blocked by the browser.', true) } }));
      return out;
    }
    if (tab === 'apply') return [make('p', {className: wrong ? 'bad' : '', role: 'status'}, message || 'Read automatically from the ad. Check the ad before applying.')];
    const d = drafts[tab], made = d && `Created with ${models().find(([id]) => id === d.model)?.[1] || d.model}${d.cost ? `, $${(+d.cost).toFixed(3)}` : ''}.${d.instead ? ` ${models().find(([id]) => id === d.instead.model)?.[1] || d.instead.model} was not available: ${d.instead.error}.` : ''}`;
    const out = [make('p', {className: wrong ? 'bad' : '', role: 'status'}, message || (d ? [made, hint(d)].filter(Boolean).join(' ') : ''))];
    if (!d || busy === tab) return out;
    const copy = async done => { try { await navigator.clipboard.writeText(plain(d)); tell(done) } catch { tell('Copying was blocked by the browser.', true) } };
    out.push(button('Regenerate', 'again', create));
    if (tab !== 'cv') out.push(button('Copy', 'copy', () => copy('Copied.')));
    if (tab === 'cv' || tab === 'letter') out.push(button('Download PDF', 'load', download, {className: 'main'}));
    else if (tab === 'email') out.push(link(onPhone() ? 'Open in Mail App' : 'Open in Gmail', 'open', () => wrote('email', d.to) || mailLink({to: d.to, subject: d.doc.subject, body: plain(d)}, onPhone())));
    else {
      const channel = channelOf(d), name = CHANNELS.find(c => c[0] === channel)?.[1];
      if (byNumber(channel)) out.push(link(`Open ${name}`, 'open', () => wrote(channel, d.to) || chatLink(channel, d.to, plain(d))));
      // These two take no text in an address, so it waits in the clipboard.
      else if (channel !== 'other') out.push(link(`Copy and Open ${name}`, 'open', () => { const profile = profileOn(channel); wrote(channel); copy(profile ? `Copied. The message can be pasted into the ${name} profile.` : `Copied. ${name} opens with a search, the message can be pasted there.`); return profile || peopleSearch(channel, sentTo() || how.person, job.company) }));
    }
    return out;
  }
  /** A page that seems to write itself while the model works. It shows the time that passed, not a made-up progress. */
  function generating(kind){
    const lines = kind === 'whatsapp' ? [88, 96, 72, 90, 40] : kind === 'cv' ? [38, 62, 0, 24, 96, 90, 94, 58, 0, 24, 92, 97, 70, 0, 24, 84, 60] : kind === 'email' ? [46, 34, 0, 95, 90, 97, 62, 0, 93, 80, 0, 26] : kind === 'prep' ? [30, 92, 74, 0, 58, 88, 80, 0, 62, 90, 71, 0, 54, 86, 78, 0, 40, 82] : [34, 0, 48, 0, 95, 91, 97, 88, 54, 0, 94, 90, 96, 40, 0, 92, 66, 0, 24];
    const time = make('span', {}, '0 s'), tick = setInterval(() => { if (!time.isConnected && Date.now() - started > 900) return clearInterval(tick); time.textContent = `${Math.round((Date.now() - started) / 1000)} s` }, 500);
    const page = make('div', {className: `kgen ${kind}`}, make('div', {className: 'kglow', ariaHidden: 'true'}, make('i'), make('i'), make('i')), make('div', {className: 'klines', ariaHidden: 'true'}, ...lines.map((w, i) => { const l = make('i', {className: w ? w < 30 ? 'khead1' : '' : 'gap'}); l.style.setProperty('--w', w + '%'); l.style.setProperty('--n', i); return l })), make('div', {className: 'kscan', ariaHidden: 'true'}));
    page.style.setProperty('--all', lines.length);
    return make('div', {className: 'kmaking', role: 'status'}, page, make('p', {}, pic(PATHS.make), make('b', {}, kind === 'prep' ? 'Writing the Personal Guide' : `Creating the ${WHAT[kind][0]}`), time), make('p', {className: 'ksmall'}, 'Usually 10 to 40 seconds. Other tabs can be used in the meantime.'));
  }
  /** What has to be known before this one is sent. */
  function hint(d){
    if (tab === 'whatsapp'){
      const now = opt(tab).channel, was = channelOf(d), name = id => CHANNELS.find(c => c[0] === id)?.[1], to = opt(tab).to?.name;
      return to !== d.options?.to?.name ? `Written for ${d.options?.to?.name || 'the contact of the job'}. Regenerate to adapt it${to ? ` to ${to}` : ''}.` : now !== was ? `Written for ${name(was)}. Regenerate to adapt it to ${name(now)}.` : byNumber(was) && !d.to ? 'The ad names no mobile number.' : was === 'whatsapp' && !how.ways.includes('whatsapp') ? 'The ad does not mention WhatsApp.' : '';
    }
    if (tab === 'email') return how.refused.includes('email') ? 'The ad does not accept applications by email.' : d.to ? 'The CV has to be attached before sending.' : 'The ad names no email address.';
    return 'Click any text to edit it.';
  }
  /** The address is made at the click, so it has the last changes. */
  function link(text, icon, address, look = 'main'){
    const a = make('a', {className: look, target: '_blank', rel: 'noopener', href: '#'}, pic(PATHS[icon]), text);
    a.addEventListener('click', () => { a.href = address() });
    return a;
  }
  /** A message was opened to be sent: it is noted for Insights → Contacts, with a reminder in a week. A name that is not known is the address or the recruiter. */
  const wrote = (channel, to = '') => { const p = contactOfAd(), name = tab === 'whatsapp' && sentTo() ? sentTo().name : channel === 'linkedin' || channel === 'xing' ? (p?.[channel] ? p : others().find(x => x[channel]) || p)?.name : p?.name; window.jobx?.outreach?.wrote(job.id, name || to || 'Recruiter', channel).catch(() => {}) };
  const go = (to, channel, person = null) => () => { tab = to; message = ''; wrong = false; if (channel) Object.assign(opt(to), {channel, to: person}); draw() };
  /** The first page: what the ad asks for, who can be written to, and its own words. */
  function applyView(){
    const {links, said, questions} = how, person = contactOfAd(), firm = known.company || {}, more = others(), company = shortCompany(job.company), row = (icon, name, text, badge, ...acts) => make('div', {className: 'kstep'}, make('span', {className: 'kicon'}, pic(PATHS[icon] || TABS.find(t => t[0] === icon)[2])), make('div', {}, make('b', {}, name, badge && make('i', {}, badge)), make('p', {}, text)), make('div', {className: 'kacts'}, ...acts.filter(Boolean)));
    const toAd = () => /^https?:/.test(job.url) && link('Open Ad', 'open', () => job.url, '');
    const steps = nextSteps(how).map((s, i) => row(s.go === 'ad' ? 'open' : s.go === 'message' ? 'whatsapp' : s.go || 'post', s.title, s.text, !i && 'Recommended',
      s.go === 'ad' ? toAd() : s.go === 'email' ? button('Write Email', null, go('email')) : s.go === 'message' ? button('Write Message', null, go('whatsapp', s.channel)) : s.go === 'call' && link('Call', 'call', () => `tel:+${international(how.phone)}`, ''), s.go === 'call' && isMobile(how.phone) && link('WhatsApp', 'whatsapp', () => chatLink('whatsapp', how.phone, ''), '')));
    const profiles = p => [p.linkedin && link('LinkedIn Profile', 'open', () => p.linkedin, ''), p.xing && link('XING Profile', 'open', () => p.xing, '')];
    const phone = person && (person.phone || (person.email && how.phone) || ''), chat = person && [person.whatsapp, how.whatsapp, phone].find(isMobile);
    const people = [person && row('person', [person.form, person.name].filter(Boolean).join(' '), ['Named in the ad as the contact.', person.headline && `${person.headline}.`, [person.email, phone].filter(Boolean).join(' · ')].filter(Boolean).join(' '), '',
        button('Write Message', null, go('whatsapp', chat ? 'whatsapp' : firstChannel())), ...profiles(person), !person.linkedin && !looking && link('Search on LinkedIn', 'open', () => peopleSearch('linkedin', person, job.company), ''), chat && link('WhatsApp', 'whatsapp', () => chatLink('whatsapp', chat, ''), ''), phone && link('Call', 'call', () => `tel:+${international(phone)}`, '')),
      person?.also && row('person', person.also, 'Named in the ad as the second contact.', '', link('Search on LinkedIn', 'open', () => peopleSearch('linkedin', {name: person.also}, job.company), '')),
      ...more.filter(p => plainName(p.name) !== plainName(person?.also)).map(p => row('person', p.name, [p.headline && `${p.headline}.`, `Found by a web search for recruiters of ${company}.`].filter(Boolean).join(' '), '', button('Write Message', null, go('whatsapp', p.linkedin ? 'linkedin' : 'xing')), ...profiles(p))),
      looking && make('div', {className: 'kstep klook', role: 'status'}, ring(), make('p', {}, 'Searching for work profiles and company pages.')),
      !person && !more.length && !looking && company && row('person', 'Recruiter', `The ad names no contact, and no recruiter of ${company} was found.`, '', button('Write Message', null, go('whatsapp', 'linkedin')), link('Search on LinkedIn', 'open', () => peopleSearch('linkedin', null, job.company), '')),
      ...links.filter(l => ![person, ...more].some(p => p && [p.linkedin, p.xing].includes(l)) && !(firm.links || []).includes(l)).map(l => row('person', /\/in\/|\/profile\//.test(l) ? 'Profile Linked in the Ad' : `${company || 'Company'} on ${/xing/.test(l) ? 'XING' : 'LinkedIn'}`, l.replace(/^https?:\/\/(?:www\.)?/, ''), '', link('Open', 'open', () => l, '')))].filter(Boolean);
    // Somebody inside who can pass an application on. Found only on request, and only for jobs of the own field. LinkedIn knows the own connections, jobx does not.
    const near = referrals(), ties = shared('school'), searches = [link('My Network on LinkedIn', 'open', () => networkSearch(job.company), ''), ...ties.map(s => link(`Alumni: ${s}`, 'open', () => sharedSearch(s, job.company), ''))];
    const inner = !window.jobx?.api || !company || job.track !== 'tech' ? [] : [
      ...near.map(p => row('person', p.name, [p.headline && `${p.headline.replace(/\.$/, '')}.`, TIES[p.tie](p)].filter(Boolean).join(' '), '', button('Write Message', null, go('whatsapp', p.linkedin ? 'linkedin' : 'xing', whom(p))), ...profiles(p))),
      asking ? make('div', {className: 'kstep klook', role: 'status'}, ring(), make('p', {}, 'Searching for alumni, former colleagues and similar roles.'))
        : known.searched ? row('firm', near.length ? 'More People' : 'No Public Profiles Found', `${near.length ? 'Found by a web search.' : `The web search found nobody at ${company} with a shared background.`} LinkedIn shows own connections and more alumni after signing in.`, '', ...searches)
        : row('firm', 'Find a Referral', `Alumni, former colleagues and people in similar roles at ${company}. A referral from inside can move an application forward.`, '', button('Find People', null, findReferrals, {className: 'main'}), ...searches)];
    // The company itself: LinkedIn first, then its website and the rest.
    const web = u => /^https?:\/\//.test(u || '') ? u : u && /^[\w-]+(?:\.[\w-]+)+/.test(u) ? `https://${u}` : '', named = [[/linkedin\.com/, 'LinkedIn'], [/xing\.com/, 'XING'], [/instagram\.com/, 'Instagram'], [/facebook\.com|fb\.com/, 'Facebook'], [/youtube\.com/, 'YouTube'], [/kununu\.com/, 'kununu'], [/tiktok\.com/, 'TikTok']];
    const pages = [...(firm.links || []).map(l => [named.find(([p]) => p.test(l))?.[1], web(l)]).filter(([n, l]) => n && l), ['Website', web(firm.website)], ['Career Page', web(firm.careers)]].filter(([, l]) => l).sort(([a], [b]) => (b === 'LinkedIn') - (a === 'LinkedIn') || (b === 'Website') - (a === 'Website') || (b === 'Career Page') - (a === 'Career Page')).filter(([n], i, all) => all.findIndex(x => x[0] === n) === i);
    const numbers = [firm.whatsapp && international(firm.whatsapp) && link('WhatsApp', 'whatsapp', () => chatLink('whatsapp', firm.whatsapp, ''), ''), firm.phone && international(firm.phone) && link('Call', 'call', () => `tel:+${international(firm.phone)}`, '')].filter(Boolean);
    const about = (pages.length || numbers.length) && row('firm', firm.name || job.company, [firm.about?.replace(/\.\s*$/, ''), firm.address, firm.phone, firm.email].filter(Boolean).join(' · '), '', ...pages.map(([n, l]) => link(n, 'open', () => l, '')), ...numbers);
    const quotes = (name, list) => list.length > 0 && [make('h3', {}, name), ...list.map(t => make('blockquote', {}, t))];
    return make('div', {className: 'kapply'}, make('h3', {}, 'Next Steps'), ...steps, ...(people.length ? [make('h3', {}, 'People to Contact'), ...people] : []), ...(inner.length ? [make('h3', {}, 'Referrals'), ...inner] : []), ...(about ? [make('h3', {}, 'Company'), about] : []), ...(quotes('What the Ad Says', said) || []), ...(quotes('For Questions', questions) || []));
  }
  let shownTab = null;
  function draw(){
    const d = drafts[tab], close = button('', 'close', () => dialog.close(), {ariaLabel: 'Close'}), kept = shownTab === tab ? dialog.querySelector('.kview')?.scrollTop : 0, now = stage(job), next = now === 'interview' ? 'day' : now === 'applied' ? 'study' : null;
    const item = ([id, name, d2]) => { const has = isPrep(id) ? id === 'study' && drafts.prep?.doc : drafts[id], b = make('button', {type: 'button', role: 'tab'}, busy === kindOf(id) && (!isPrep(id) || id === 'study') ? ring() : pic(d2), make('span', {}, name), has ? make('i', {title: 'Created'}) : id === next ? make('em', {}, 'Next') : ''); b.setAttribute('aria-selected', tab === id); b.dataset.tab = id; b.addEventListener('click', () => { tab = id; message = ''; wrong = false; draw(); const own = dialog.querySelector(`[data-tab="${id}"]`); own.focus(); own.scrollIntoView({block: 'nearest', inline: 'center'}) }); return b };
    const tabs = make('nav', {className: 'ktabs', role: 'tablist'}, ...GROUPS.map(([name, list]) => make('div', {role: 'presentation'}, make('h3', {role: 'presentation'}, name), ...list.map(item))));
    const view = make('div', {className: 'kview'}, tab === 'apply' ? applyView() : busy === tab ? generating(tab) : loading ? working('Loading', '') : broken ? make('div', {className: 'kempty'}, make('b', {}, 'Saved Documents Not Loaded'), 'Check the connection. Nothing was changed.', make('br'), button('Try Again', 'again', () => open(job, tab))) : isPrep(tab) ? prep.view(tab) : d ? (tab === 'cv' ? cvSheet(d) : textSheet(d))
      : make('div', {className: 'kempty'}, make('span', {className: 'kicon'}, pic(TABS.find(x => x[0] === tab)[2])), make('b', {}, WHAT[tab][0]), ABOUT[tab], make('br'), button(WHAT[tab][1], 'make', create, {disabled: !!busy})));
    const whole = tab === 'apply' || isPrep(tab) || broken, said = state(job);
    dialog.replaceChildren(make('div', {className: 'kbox'}, make('div', {className: 'khead'}, logo(job), make('div', {}, make('h2', {}, title(job)), make('p', {}, [job.company, job.remote ? 'Remote' : job.place].filter(Boolean).join(' · '))), said && make('span', {className: 'kstate'}, said), close), make('div', {className: whole ? 'kbody whole' : 'kbody'}, tabs, view, !whole && side()), make('div', {className: 'kfoot'}, ...foot())));
    if (kept) dialog.querySelector('.kview').scrollTop = kept;
    shownTab = tab;
  }
  /** One look for what is still missing. The answer is kept in the database, so the next time it is there at once. */
  async function look(which){
    try { const found = await window.jobx.api('contacts', {job: which.id}); if (job === which && found?.people) known = {people: found.people, searched: found.searched, company: {...known.company, ...found.company}} } catch { /* what is known already stays */ }
    if (job !== which) return;
    looking = false;
    if (dialog.open && (tab === 'apply' || (isPrep(tab) && !writing()))) draw();
  }
  async function findReferrals(){
    const which = job;
    asking = true; tell(''); draw();
    try { const found = await window.jobx.api('contacts', {job: which.id, referrals: true}); if (job === which && found?.people){ known = {...known, people: found.people, searched: found.searched}; if (!found.searched) tell('The search is not available right now.', true) } } catch (error){ if (job === which) tell(error.message, true) }
    if (job !== which) return;
    asking = false;
    if (dialog.open && tab === 'apply') draw();
  }
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close() });
  async function open(which, first = 'apply'){
    job = which; how = wayOf(which); tab = first === 'prep' ? 'day' : first; shownTab = null; prep.reset(); drafts = {}; options = {}; busy = null; message = ''; wrong = false; loading = true; known = inside(which); looking = !!window.jobx?.api; asking = false; broken = false;
    draw(); if (!dialog.open) dialog.showModal();
    look(which);
    try { const {contact: head, ...rest} = await window.jobx.drafts.of(which.id); if (job !== which) return; drafts = rest; if (head) contact = {...EMPTY, ...head} } catch { if (job === which) broken = true }
    if (job !== which) return;
    loading = false; options = {};
    draw();
    prep.open();
    load(which).then(() => { if (job === which && isPrep(tab) && dialog.open) draw() }).catch(() => {});
  }
  return open;
}
