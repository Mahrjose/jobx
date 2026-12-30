// The Application Kit: a CV, a cover letter, an email and a WhatsApp message for one job. The backend writes them (server/kit.js), here they are shown, changed, saved and downloaded.
// It never sends anything. "Open in Email" only opens the mail program with the text in it.
import {ring, working} from '/busy.js';
import {pdfText} from '/parse.js';
import {LLM_START, WRITERS} from '/llm-defaults.js';
import {TITLES, cvPdf, headOf, letterPdf, span} from '/write-pdf.js';

const TABS = [['cv', 'CV', 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5'], ['letter', 'Cover Letter', 'M4 4h16v16H4zM8 9h8M8 13h8M8 17h4'], ['email', 'Email', 'M3 6h18v13H3zM3 7l9 7 9-7'], ['whatsapp', 'WhatsApp', 'M4 5h16v11H9l-5 4z']];
const PATHS = {close: 'M6 6l12 12M18 6L6 18', make: 'M12 3l2.200 6.300L20.500 11l-6.300 2.200L12 19.500l-2.200-6.300L3.500 11l6.300-1.700z', again: 'M5 12a7 7 0 1 0 2-5M4 4v5h5', load: 'M12 4v11M7 10l5 5 5-5M5 20h14', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', open: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6'};
const WHAT = {cv: ['CV for This Job', 'Create CV'], letter: ['Cover Letter', 'Create Cover Letter'], email: ['Application Email', 'Create Email'], whatsapp: ['WhatsApp Message', 'Create Message']};
const ABOUT = {cv: 'Reorders and rewords the selected CV for this ad. Nothing is invented.', letter: 'Written from the CV, the profile and the ad. No input is required.', email: 'A short email that accompanies the CV.', whatsapp: 'A brief first message for informal employers.'};
const read = key => { try { return JSON.parse(localStorage.getItem(key)) } catch { return null } };
const EMPTY = {name: '', email: '', phone: '', town: '', links: []};

/** Name, email, phone, town and links from the text of a CV. They never go to a model. */
export function contactOf(text, more = ''){
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean), name = lines.slice(0, 6).find(l => /^[\p{L}][\p{L}.'’ -]{3,50}$/u.test(l) && l.split(/\s+/).length >= 2 && l.split(/\s+/).length <= 6 && !/curriculum|lebenslauf|resume|engineer|developer|student/i.test(l)) || '';
  const links = [...new Set(`${text}\n${more}`.match(/(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com\/in|github\.com)\/[\w%.-]+/gi)?.map(l => l.replace(/^(?:https?:\/\/)?(?:www\.)?/i, '').replace(/[.,]$/, '')) || [])];
  return {name, email: text.match(/[\w.+-]+@[\w-]+\.[\w.-]*\w/)?.[0] || '', phone: text.match(/\+\d[\d\s()/-]{7,}\d|\b0\d{2,5}[\s/-]?\d[\d\s-]{4,}\d/)?.[0].trim() || '', town: text.match(/\b(?:\d{5}\s+)?(Koblenz)\b/)?.[1] || '', links: links.filter((l, i) => links.findIndex(x => x.toLowerCase() === l.toLowerCase()) === i).slice(0, 3)};
}
/** German mobile numbers as WhatsApp wants them, or '' for a landline, where nobody would read it. */
export function mobileOf(phone){
  const n = String(phone || '').replace(/\(0\)/, '').replace(/[^\d+]/g, '').replace(/^\+/, '').replace(/^00/, '').replace(/^0/, '49');
  return /^491[567]\d{7,9}$/.test(n) ? n : '';
}

/** tools: {make, dialog, title(job), apply(job): {email, phone}, language(job)}. Returns open(job). */
export function applicationKit({make, dialog, title, apply, language}){
  let job = null, tab = 'cv', drafts = {}, contact = {...EMPTY}, options = {}, busy = null, message = '', wrong = false, loading = false;
  const texts = new Map(), waits = {}; // the text of each CV, and what is about to be saved
  const pic = d => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('viewBox', '0 0 24 24'); e.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); e.append(p); return e };
  const button = (text, icon, run, props) => { const b = make('button', {type: 'button', ...props}, icon && pic(PATHS[icon]), text); b.addEventListener('click', run); return b };
  const tell = (text, bad = false) => { message = text; wrong = bad; const p = dialog.querySelector('.kfoot p'); if (p){ p.textContent = text; p.classList.toggle('bad', bad) } };
  const cvs = () => read('jobx-cvs') || [];
  /** The CV made for this kind of job: tech for tech, service for the rest. */
  const suited = () => { const all = cvs(), use = job.track === 'tech' ? 'field' : 'odd'; return (all.find(c => c.use === use) || all.find(c => c.use === 'all') || all[0])?.id || '' };
  const models = () => [...new Map([...WRITERS, ...((read('jobx-settings')?.llm || LLM_START).connections || []).flatMap(c => (c.models || []).map(m => [m.id, m.name || m.id.split('/').pop()]))].map(([id, name]) => [id, name]).reverse()).entries()].reverse();
  const start = kind => (read('jobx-settings')?.llm?.steps || LLM_START.steps).find(s => s.key === (kind === 'cv' ? 'tailor' : 'write'))?.model || LLM_START.steps.find(s => s.key === (kind === 'cv' ? 'tailor' : 'write')).model;
  const opt = kind => options[kind] ||= {language: language(job), model: read('jobx-kit-models')?.[kind] || start(kind), tone: 'natural', length: kind === 'letter' ? 'medium' : 'short', points: '', cv: suited(), turn: 0, ...drafts[kind]?.options};

  async function textOf(id){
    const cv = cvs().find(c => c.id === id);
    if (!cv) return '';
    if (!texts.has(id)) texts.set(id, await pdfText(cv.data).catch(() => { throw new Error('The selected CV could not be opened.') }));
    return texts.get(id);
  }
  /** Saved a second after the last change. */
  function keep(kind, content = drafts[kind], id = job.id){
    clearTimeout(waits[id + kind]);
    waits[id + kind] = setTimeout(() => window.jobx.drafts.keep(id, kind, content).catch(() => tell('Changes could not be saved. Check the connection.', true)), 900);
  }
  async function create(){
    const kind = tab, about = job, o = opt(kind);
    busy = kind; tell(''); draw();
    try {
      if (!o.cv && kind === 'cv') throw new Error('Add a CV under Manage → Profile first.');
      const cv = await textOf(o.cv);
      if (cv.length < 80 && kind === 'cv') throw new Error('The selected CV contains no readable text. Export it as a PDF from Word or Google Docs.');
      if (!contact.name && !contact.email){ contact = {...contactOf(cv, read('jobx-settings')?.profile?.links || '')}; keep('contact', contact, '') }
      const turn = o.turn + 1, {doc, changes, missing, unsure, removed, model, cost} = await window.jobx.api('kit', {kind, job: about.id, cv, language: o.language, model: o.model, tone: o.tone, length: o.length, points: o.points, turn});
      const made = {doc, changes, missing, unsure, removed, model, cost, at: new Date().toISOString(), source: kind === 'cv' ? cv : undefined, options: {...o, turn}};
      if (job !== about) await window.jobx.drafts.keep(about.id, kind, made); // the window shows another job by now
      else { drafts[kind] = made; options[kind] = made.options; keep(kind) }
    } catch (error){ if (job === about) tell(error.message, true) }
    busy = null;
    if (job === about && dialog.open) draw();
  }

  // ---- What can be changed in place ----
  const at = (doc, path) => path.reduce((o, k) => o?.[k], doc);
  /** A text one can click and change. path: where it stands in the document. */
  function field(path, tag = 'span', props = {}, doc = drafts[tab].doc, changed = () => keep(tab)){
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
  function textSheet(d){
    const {doc} = d, body = doc.paragraphs.map((p, i) => { const e = field(['paragraphs', i], 'p'); if (d.unsure?.some(s => p.includes(s))){ e.classList.add('unsure'); e.title = 'Contains something that is not in the CV or the profile. Please verify.' } return e });
    if (tab === 'whatsapp') return make('div', {className: 'kbubble'}, ...body.map(e => { e.style.margin = 0; return e }));
    if (tab === 'email') return make('div', {className: 'sheet'}, make('p', {}, make('b', {}, 'Subject: '), field(['subject'])), field(['greeting'], 'p'), ...body, field(['closing'], 'p'), make('p', {}, contact.name));
    return make('div', {className: 'sheet'}, ...heading(false), make('p', {style: 'margin-top:26px'}, job.company || ''), make('p', {style: 'text-align:right'}, [contact.town, today(d.options.language)].filter(Boolean).join(', ')), make('p', {}, make('b', {}, field(['subject']))), field(['greeting'], 'p'), ...body, field(['closing'], 'p'), make('p', {}, contact.name));
  }
  const plain = d => [tab !== 'whatsapp' && d.doc.greeting, ...d.doc.paragraphs, tab !== 'whatsapp' && [d.doc.closing, contact.name].filter(Boolean).join('\n')].filter(t => t && t.trim()).join('\n\n');

  function save(bytes, name){
    const url = URL.createObjectURL(new Blob([bytes], {type: 'application/pdf'}));
    make('a', {href: url, download: `${name.replace(/[^\p{L}\p{N} ._-]+/gu, '').replace(/\s+/g, ' ').trim()}.pdf`}).click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  /** What was emptied in the window does not come into the file. */
  const full = doc => { const c = structuredClone(doc), some = l => l.filter(t => String(t).trim()); for (const k of ['experience', 'projects']) c[k] = c[k].map(e => ({...e, points: some(e.points)})).filter(e => (e.role ?? e.name).trim() || e.points.length); c.education = c.education.filter(e => e.degree.trim() || e.school.trim()); c.certificates = some(c.certificates); return c };
  function download(){
    const d = drafts[tab], who = job.company || title(job);
    if (tab === 'cv') save(cvPdf(full(d.doc), contact, d.options.language), `CV ${contact.name} ${who}`);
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
    return make('div', {className: 'kside'},
      select('Based on', cvs().map(c => [c.id, c.name]), o.cv, v => { o.cv = v }, true),
      select('Language', [['en', 'English'], ['de', 'German']], o.language, v => { o.language = v }),
      select('Model', known, known.some(([id]) => id === o.model) ? o.model : known[0][0], v => { o.model = v; localStorage.setItem('jobx-kit-models', JSON.stringify({...read('jobx-kit-models'), [tab]: v})) }),
      tab !== 'cv' && select('Tone', [['natural', 'Natural'], ['formal', 'Formal'], ['brief', 'Brief']], o.tone, v => { o.tone = v }),
      tab !== 'cv' && select('Length', [['short', 'Short'], ['medium', 'Medium'], ['long', 'Long']], o.length, v => { o.length = v }),
      tab !== 'cv' && make('label', {className: 'wide'}, 'Points to mention', points),
      d && notes('Please Verify', d.unsure, 'warn', 'Not found in the CV or the profile. Marked in yellow.'),
      d && notes('Changes', d.changes), d && notes('Requested, Not in the CV', d.missing, 'warn', 'Never added automatically.'), d && notes('Removed by the Fact Check', d.removed, 'warn'));
  }
  function foot(){
    const d = drafts[tab], a = apply(job), out = [make('p', {className: wrong ? 'bad' : '', role: 'status'}, message || (d ? `Click any text to edit it. Created with ${models().find(([id]) => id === d.model)?.[1] || d.model}${d.cost ? `, $${(+d.cost).toFixed(3)}` : ''}.` : ''))];
    if (!d || busy === tab) return out;
    out.push(button('Regenerate', 'again', create));
    if (tab !== 'cv') out.push(button('Copy', 'copy', async () => { try { await navigator.clipboard.writeText(plain(d)); tell('Copied.') } catch { tell('Copying was blocked by the browser.', true) } }));
    if (tab === 'cv' || tab === 'letter') out.push(button('Download PDF', 'load', download, {className: 'main'}));
    else {
      const mobile = mobileOf(a.phone), link = make('a', {className: 'main', target: '_blank', rel: 'noopener'}, pic(PATHS.open), tab === 'email' ? 'Open in Email' : 'Open in WhatsApp');
      // The address is made at the click, so it has the last changes.
      link.href = '#'; link.addEventListener('click', () => { link.href = tab === 'email' ? `mailto:${encodeURIComponent(a.email || '').replace('%40', '@')}?subject=${encodeURIComponent(d.doc.subject)}&body=${encodeURIComponent(plain(d))}` : `https://wa.me/${mobile}?text=${encodeURIComponent(plain(d))}` });
      out.push(link);
      if (!message) out[0].textContent = tab === 'email' ? (a.email ? `To ${a.email}, from the ad. Attach the CV before sending.` : 'The ad names no email address. Attach the CV before sending.') : mobile ? `To ${a.phone}, from the ad.` : 'The ad names no mobile number. The recipient is selected in WhatsApp.';
    }
    return out;
  }
  function draw(){
    const d = drafts[tab], close = button('', 'close', () => dialog.close(), {ariaLabel: 'Close'});
    const tabs = make('div', {className: 'ktabs', role: 'tablist'}, ...TABS.map(([id, name, d2]) => { const b = make('button', {type: 'button', role: 'tab'}, busy === id ? ring() : pic(d2), name, drafts[id] && make('i', {title: 'Created'})); b.setAttribute('aria-selected', tab === id); b.dataset.tab = id; b.addEventListener('click', () => { tab = id; message = ''; wrong = false; draw(); dialog.querySelector(`[data-tab="${id}"]`).focus() }); return b }));
    const view = make('div', {className: 'kview'}, busy === tab ? working(`Creating the ${WHAT[tab][0]}`, 'Usually 10 to 40 seconds. Other tabs can be used in the meantime.') : loading ? working('Loading', '') : d ? (tab === 'cv' ? cvSheet(d) : textSheet(d))
      : make('div', {className: 'kempty'}, make('b', {}, WHAT[tab][0]), ABOUT[tab], make('br'), button(WHAT[tab][1], 'make', create, {disabled: !!busy})));
    dialog.replaceChildren(make('div', {className: 'kbox'}, make('div', {className: 'khead'}, make('div', {}, make('h2', {}, 'Application Kit'), make('p', {}, [title(job), job.company].filter(Boolean).join(' · '))), close), tabs, make('div', {className: 'kbody'}, side(), view), make('div', {className: 'kfoot'}, ...foot())));
  }
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close() });
  return async function open(which){
    job = which; tab = 'cv'; drafts = {}; options = {}; busy = null; message = ''; wrong = false; loading = true;
    draw(); dialog.showModal();
    try { const {contact: head, ...rest} = await window.jobx.drafts.of(which.id); if (job !== which) return; drafts = rest; if (head) contact = {...EMPTY, ...head} } catch { if (job === which) tell('Saved documents could not be loaded.', true) }
    if (job !== which) return;
    loading = false; options = {};
    draw();
  };
}
